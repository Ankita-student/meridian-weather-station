
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, ".env") });

console.log("Mongo URI loaded:", !!process.env.MONGO_URI);

const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// Connect database
connectDB();

// API routes
app.use("/api/weather", require("./routes/weatherRoutes"));
app.use("/api/history", require("./routes/historyRoutes"));

// Serve frontend
app.use(express.static(path.join(__dirname, "../public")));

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
