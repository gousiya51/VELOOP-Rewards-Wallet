

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

// API Routes
const userRoutes = require("./src/api_routes/userRoutes");
const walletRoutes = require("./src/api_routes/walletRoutes");
const rewardRoutes = require("./src/api_routes/rewardRoutes");
const payoutRoutes = require("./src/api_routes/payoutRoutes");
const adminRoutes = require("./src/api_routes/adminRoutes");

app.get("/api/admin/route-check", (req, res) => {
    console.log("DIAGNOSTIC ROUTE HIT!");

    return res.status(200).json({
        message: "Admin diagnostic route is working"
    });
});

// Mount Routes
app.use("/api/users", userRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/rewards", rewardRoutes);
app.use("/api/payout", payoutRoutes);
app.use("/api/admin", adminRoutes);
console.log(
    "REGISTERED ROUTES:",
    app.router.stack
        .filter(layer => layer.route)
        .map(layer => layer.route.path)
);
// Home Route
app.get("/", (req, res) => {
    res.send("Veloop Reward Backend is Running!");
});

// Test Route
app.get("/test", (req, res) => {
    res.send("Test route is working!");
});

// Start Server
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error(
            "Server could not start because MongoDB connection failed.",
            error.message
        );
    }
};

startServer();
