const express = require("express");
const router = express.Router();

// City autocomplete / geocoding
router.get("/search", async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({
                message: "Enter at least 2 characters"
            });
        }

        const url =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorDetails = await response.text();
            console.error("Geocoding API error:", response.status, errorDetails);

            throw new Error(`Geocoding service unavailable: ${response.status}`);
        }

        const data = await response.json();
        res.json(data);

    } catch (error) {
        console.error("City search error:", error);

        res.status(500).json({
            message: error.message
        });
    }
});


// Current weather and forecast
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

        const url =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day` +
            `&hourly=temperature_2m,weather_code` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max` +
            `&timezone=auto&forecast_days=6`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorDetails = await response.text();

            console.error("Open-Meteo Status:", response.status);
            console.error("Open-Meteo Error:", errorDetails);

            throw new Error(`Weather service unavailable: ${response.status}`);
        }

        const data = await response.json();
        res.json(data);

    } catch (error) {
        console.error("Weather Route Error:", error);

        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
