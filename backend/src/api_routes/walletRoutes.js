
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    getWalletBalance,
    debitRewards,
    getTransactionHistory
} = require("../logic_controllers/walletController");

// Get logged-in user's wallet
router.get("/", protect, getWalletBalance);

// Debit points from logged-in user's wallet
router.post("/debit", protect, debitRewards);

// Get logged-in user's transaction history
router.get("/transactions", protect, getTransactionHistory);

module.exports = router;