
const express = require("express");
const router = express.Router();

const WeatherCache = require("../models/WeatherCache");

// ==========================================
// CACHE SETTINGS
// ==========================================

const WEATHER_CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const SEARCH_CACHE_TTL = 30 * 60 * 1000;  // 30 minutes
const STALE_CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

const weatherCache = new Map();
const searchCache = new Map();

const weatherRequests = new Map();
const searchRequests = new Map();

let apiBlockedUntil = 0;

// ==========================================
// IN-MEMORY CACHE CLEANUP
// ==========================================

function cleanCache(cache) {
    const now = Date.now();

    for (const [key, value] of cache.entries()) {
        if (value.expiresAt <= now) {
            cache.delete(key);
        }
    }
}

// ==========================================
// MONGODB PERSISTENT WEATHER CACHE
// ==========================================

async function getSavedWeather(cacheKey) {
    try {
        const saved = await WeatherCache.findOne({
            cacheKey,
            expiresAt: { $gt: new Date() }
        }).lean();

        if (!saved) {
            return null;
        }

        console.log("MongoDB weather cache hit:", cacheKey);

        return {
            data: saved.data,
            lastUpdated: saved.fetchedAt || saved.createdAt
        };

    } catch (error) {
        console.error("MongoDB cache read error:", error);
        return null;
    }
}

// Save fresh weather responses to MongoDB
async function saveWeather(cacheKey, data) {
    try {
        const now = new Date();

        await WeatherCache.findOneAndUpdate(
            { cacheKey },
            {
                $set: {
                    data,
                    fetchedAt: now,
                    expiresAt: new Date(
                        now.getTime() + STALE_CACHE_TTL
                    )
                }
            },
            {
                upsert: true,
                returnDocument: "after",
                setDefaultsOnInsert: true
            }
        );

        console.log("Weather saved to MongoDB:", cacheKey);

    } catch (error) {
        console.error("MongoDB cache save error:", error);
    }
}

// Return previously saved weather
async function sendSavedWeather(cacheKey, res) {
    const saved = await getSavedWeather(cacheKey);

    if (!saved) {
        return false;
    }

    res.json({
        ...saved.data,
        _cache: {
            isStale: true,
            lastUpdated: saved.lastUpdated
        }
    });

    return true;
}

// ==========================================
// NEARBY MONGODB CACHE FALLBACK
// ==========================================

async function sendNearbySavedWeather(latitude, longitude, res) {

    // First check exact coordinates
    const cacheKey =
        `${Number(latitude.toFixed(3))},${Number(longitude.toFixed(3))}`;

    const exactMatch = await sendSavedWeather(cacheKey, res);

    if (exactMatch) {
        return true;
    }

    try {
        // Find all valid saved weather records
        const savedRecords = await WeatherCache.find({
            expiresAt: { $gt: new Date() }
        })
            .select("cacheKey data fetchedAt createdAt")
            .lean();

        let nearest = null;
        let shortestDistance = Infinity;

        for (const record of savedRecords) {

            const [savedLat, savedLon] = record.cacheKey
                .split(",")
                .map(Number);

            if (
                !Number.isFinite(savedLat) ||
                !Number.isFinite(savedLon)
            ) {
                continue;
            }

            // Approximate distance in kilometres
            const latDiff = (savedLat - latitude) * 111;

            const lonDiff =
                (savedLon - longitude) *
                111 *
                Math.cos(latitude * Math.PI / 180);

            const distance = Math.sqrt(
                latDiff ** 2 + lonDiff ** 2
            );

            if (distance < shortestDistance) {
                shortestDistance = distance;
                nearest = record;
            }
        }

        // Use nearby saved weather only within 10 km
        if (nearest && shortestDistance <= 10) {

            console.log(
                "Nearby MongoDB weather cache hit:",
                nearest.cacheKey,
                "Distance:",
                shortestDistance.toFixed(2),
                "km"
            );

            res.json({
                ...nearest.data,
                _cache: {
                    isStale: true,
                    lastUpdated:
                        nearest.fetchedAt || nearest.createdAt,
                    nearby: true,
                    distanceKm: Number(shortestDistance.toFixed(2))
                }
            });

            return true;
        }

        return false;

    } catch (error) {
        console.error("Nearby cache lookup error:", error);
        return false;
    }
}

// ==========================================
// REUSABLE IN-MEMORY CACHED FETCH
// ==========================================

async function cachedFetch(url, key, cache, requests, ttl) {

    cleanCache(cache);

    // Check in-memory cache
    const cached = cache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
        console.log("Cache hit:", key);

        return {
            data: cached.data,
            fromCache: true
        };
    }

    // Reuse an already-running request
    if (requests.has(key)) {
        console.log("Reusing existing request:", key);
        return requests.get(key);
    }

    const request = (async () => {

        const response = await fetch(url, {
            signal: AbortSignal.timeout(15000)
        });

        if (!response.ok) {

            const errorDetails = await response.text();

            console.error("API Status:", response.status);
            console.error("API Error:", errorDetails);

            const error = new Error(
                response.status === 429
                    ? "Weather service daily request limit reached."
                    : `Weather service unavailable: ${response.status}`
            );

            error.status = response.status;
            error.retryAfter = response.headers.get("retry-after");

            throw error;
        }

        const data = await response.json();

        // Limit in-memory cache size
        if (cache.size >= 500) {
            const oldestKey = cache.keys().next().value;
            cache.delete(oldestKey);
        }

        cache.set(key, {
            data,
            expiresAt: Date.now() + ttl
        });

        console.log("API response cached:", key);

        return {
            data,
            fromCache: false
        };

    })();

    requests.set(key, request);

    try {
        return await request;
    } finally {
        requests.delete(key);
    }
}

// ==========================================
// CITY AUTOCOMPLETE / GEOCODING
// ==========================================

router.get("/search", async (req, res) => {

    try {

        const q = req.query.q;

        if (
            !q ||
            typeof q !== "string" ||
            q.trim().length < 2
        ) {
            return res.status(400).json({
                message: "Enter at least 2 characters"
            });
        }

        const query = q.trim().toLowerCase();

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;

        const result = await cachedFetch(
            url,
            query,
            searchCache,
            searchRequests,
            SEARCH_CACHE_TTL
        );

        return res.json(result.data);

    } catch (error) {

        console.error("City search error:", error);

        return res.status(error.status || 500).json({
            message: error.message || "City search unavailable"
        });
    }
});

// ==========================================
// CURRENT WEATHER AND FORECAST
// ==========================================

router.get("/", async (req, res) => {

    try {

        const { lat, lon } = req.query;

        const latitude = Number(lat);
        const longitude = Number(lon);

        // Validate coordinates
        if (
            lat === undefined ||
            lon === undefined ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            return res.status(400).json({
                message: "Valid latitude and longitude required"
            });
        }

        // Round coordinates for cache reuse
        const roundedLat = Number(latitude.toFixed(3));
        const roundedLon = Number(longitude.toFixed(3));

        const cacheKey = `${roundedLat},${roundedLon}`;

        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${roundedLat}&longitude=${roundedLon}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day` +
            `&hourly=temperature_2m,weather_code` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max` +
            `&timezone=auto&forecast_days=6`;

        // ======================================
        // CHECK IN-MEMORY CACHE FIRST
        // ======================================

        cleanCache(weatherCache);

        const memoryCached = weatherCache.get(cacheKey);

        if (memoryCached) {

            console.log("Weather memory cache hit:", cacheKey);

            return res.json(memoryCached.data);
        }

        // ======================================
        // HANDLE KNOWN API RATE LIMIT
        // ======================================

        if (Date.now() < apiBlockedUntil) {

            console.log("Open-Meteo is rate-limited.");

            const served = await sendNearbySavedWeather(
                latitude,
                longitude,
                res
            );

            if (served) {
                return;
            }

            return res.status(429).json({
                message:
                    "Weather service is temporarily rate-limited. No nearby saved weather is available for this location.",
                retryAfter: Math.ceil(
                    (apiBlockedUntil - Date.now()) / 1000
                )
            });
        }

        // ======================================
        // FETCH WEATHER
        // ======================================

        try {

            const result = await cachedFetch(
                url,
                cacheKey,
                weatherCache,
                weatherRequests,
                WEATHER_CACHE_TTL
            );

            // Save only fresh API responses
            if (!result.fromCache) {
                await saveWeather(cacheKey, result.data);
            }

            return res.json(result.data);

        } catch (error) {

            console.error(
                "Weather API request failed:",
                error.message
            );

            // ==================================
            // HANDLE RATE LIMIT
            // ==================================

            if (error.status === 429) {

                const retryAfterSeconds = Number(
                    error.retryAfter
                );

                if (
                    Number.isFinite(retryAfterSeconds) &&
                    retryAfterSeconds > 0
                ) {

                    apiBlockedUntil =
                        Date.now() + retryAfterSeconds * 1000;

                } else {

                    // Temporary cooldown if provider gives no retry time
                    apiBlockedUntil =
                        Date.now() + 5 * 60 * 1000;
                }
            }

            // ==================================
            // FALLBACK TO MONGODB CACHE
            // ==================================

            const shouldUseFallback =
                error.status === 429 ||
                (error.status && error.status >= 500) ||
                !error.status;

            if (shouldUseFallback) {

                const served = await sendNearbySavedWeather(
                    latitude,
                    longitude,
                    res
                );

                if (served) {
                    return;
                }
            }

            // ==================================
            // NO SAVED WEATHER AVAILABLE
            // ==================================

            if (error.status === 429) {

                return res.status(429).json({
                    message:
                        "Weather service daily request limit reached. No nearby saved weather is available for this location.",
                    retryAfter: error.retryAfter || null
                });
            }

            throw error;
        }

    } catch (error) {

        console.error("Weather Route Error:", error);

        return res.status(error.status || 500).json({
            message: error.message || "Weather service unavailable"
        });
    }
});

module.exports = router;
