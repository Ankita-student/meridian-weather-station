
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

// Retrieve previously saved weather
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
        // A cache-save failure should not break a successful response.
        console.error("MongoDB cache save error:", error);
    }
}

// Return previously saved weather with cache information
async function sendSavedWeather(cacheKey, res) {
    const saved = await getSavedWeather(cacheKey);

    if (!saved) {
        return false;
    }

    return res.json({
        ...saved.data,
        _cache: {
            isStale: true,
            lastUpdated: saved.lastUpdated
        }
    });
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
        // HANDLE KNOWN API RATE LIMIT
        // ======================================

        if (Date.now() < apiBlockedUntil) {
            console.log("Open-Meteo is rate-limited.");

            const served = await sendSavedWeather(cacheKey, res);

            if (served) {
                return;
            }

            return res.status(429).json({
                message: "Weather service is temporarily rate-limited. No saved weather is available for this location.",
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

            // Save only fresh API responses.
            // Do not refresh the saved timestamp for memory-cache hits.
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
                    // Avoid repeatedly calling a rate-limited API.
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
                const served = await sendSavedWeather(
                    cacheKey,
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
                    message: "Weather service daily request limit reached. No saved weather is available for this location.",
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
