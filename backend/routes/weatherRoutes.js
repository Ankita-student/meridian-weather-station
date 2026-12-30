
const express = require("express");
const router = express.Router();

// ==========================================
// CACHE SETTINGS
// ==========================================

const WEATHER_CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const SEARCH_CACHE_TTL = 30 * 60 * 1000;  // 30 minutes

const weatherCache = new Map();
const searchCache = new Map();

const weatherRequests = new Map();
const searchRequests = new Map();

let apiBlockedUntil = 0;

// Remove expired cache entries
function cleanCache(cache) {
    const now = Date.now();

    for (const [key, value] of cache.entries()) {
        if (value.expiresAt <= now) {
            cache.delete(key);
        }
    }
}

// Reusable cached API request with duplicate-request protection
async function cachedFetch(url, key, cache, requests, ttl) {
    cleanCache(cache);

    // Return cached data if available
    const cached = cache.get(key);

    if (cached && cached.expiresAt > Date.now()) {
        console.log("Cache hit:", key);
        return cached.data;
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
                    ? "Weather service daily request limit reached. Please try again later."
                    : `Weather service unavailable: ${response.status}`
            );

            error.status = response.status;
            error.retryAfter = response.headers.get("retry-after");

            throw error;
        }

        const data = await response.json();

        // Keep cache size under control
        if (cache.size >= 500) {
            const oldestKey = cache.keys().next().value;
            cache.delete(oldestKey);
        }

        cache.set(key, {
            data,
            expiresAt: Date.now() + ttl
        });

        console.log("API response cached:", key);

        return data;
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

        if (!q || typeof q !== "string" || q.trim().length < 2) {
            return res.status(400).json({
                message: "Enter at least 2 characters"
            });
        }

        const query = q.trim().toLowerCase();

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;

        const data = await cachedFetch(
            url,
            query,
            searchCache,
            searchRequests,
            SEARCH_CACHE_TTL
        );

        return res.json(data);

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

        if (
            lat === undefined ||
            lon === undefined ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 ||
            longitude < -180 || longitude > 180
        ) {
            return res.status(400).json({
                message: "Valid latitude and longitude required"
            });
        }

        // Round coordinates to 3 decimal places for cache reuse
        const roundedLat = Number(latitude.toFixed(3));
        const roundedLon = Number(longitude.toFixed(3));

        const cacheKey = `${roundedLat},${roundedLon}`;

        // Avoid repeatedly contacting Open-Meteo during a known rate limit
        if (Date.now() < apiBlockedUntil) {
            return res.status(429).json({
                message: "Weather service is temporarily rate-limited. Please try again later."
            });
        }

        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${roundedLat}&longitude=${roundedLon}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day` +
            `&hourly=temperature_2m,weather_code` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max` +
            `&timezone=auto&forecast_days=6`;

        try {
            const data = await cachedFetch(
                url,
                cacheKey,
                weatherCache,
                weatherRequests,
                WEATHER_CACHE_TTL
            );

            return res.json(data);

        } catch (error) {
            if (error.status === 429) {
                const retryAfterSeconds = Number(error.retryAfter);

                // Respect Retry-After when supplied by Open-Meteo
                if (
                    Number.isFinite(retryAfterSeconds) &&
                    retryAfterSeconds > 0
                ) {
                    apiBlockedUntil = Date.now() +
                        retryAfterSeconds * 1000;
                }

                return res.status(429).json({
                    message: error.message,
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
