
const mongoose = require("mongoose");

const weatherCacheSchema = new mongoose.Schema(
    {
        cacheKey: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        data: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },

        fetchedAt: {
            type: Date,
            default: Date.now
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Automatically remove expired weather cache records.
weatherCacheSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
    "WeatherCache",
    weatherCacheSchema
);
