const express = require("express");
const router = express.Router();

const SearchHistory = require("../models/SearchHistory");

// Save a city search
router.post("/", async (req, res) => {
    try {
        const { city, country, latitude, longitude } = req.body;

        if (!city) {
            return res.status(400).json({
                message: "City is required"
            });
        }

        const history = await SearchHistory.create({
            city,
            country,
            latitude,
            longitude
        });

        res.status(201).json({
            message: "Search saved successfully",
            history
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// Get previous searches
router.get("/", async (req, res) => {
    try {
        const history = await SearchHistory
            .find()
            .sort({ searchedAt: -1 })
            .limit(20);

        res.json(history);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;