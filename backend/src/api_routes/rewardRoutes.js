
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    getRewards,
    redeemReward,
    getMyRedemptions
} = require("../logic_controllers/rewardController");

// Get available rewards (login required)
router.get("/", protect, getRewards);

// Redeem a reward (login required)
router.post("/redeem", protect, redeemReward);

// Get logged-in user's redemption history
router.get("/my-redemptions", protect, getMyRedemptions);

module.exports = router;
