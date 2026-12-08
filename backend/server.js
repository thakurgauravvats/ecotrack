
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dns = require("node:dns");

// Use Google DNS for SRV lookups
dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to ECOTRACK Backend 🌱",
        status: "Server is running"
    });
});

// Health check route
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "ECOTRACK API is working",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

// Connect MongoDB and start server
async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI missing from .env file");
        }

        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("✅ MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(
                `🌱 ECOTRACK Backend running at http://localhost:${PORT}`
            );
        });
    } catch (error) {
        console.error("❌ Backend startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
