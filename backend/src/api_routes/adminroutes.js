
const express = require("express");
const router = express.Router();
console.log("ADMIN ROUTES FILE LOADED");

const protect = require("../middleware/authMiddleware");

const {
    getDashboardStats,
    getAllUsers,
    getUserDetails,
    getUserTransactions,
    getUserWithdrawals,
    getUserRedemptions,
    updateUserBlockStatus,
    creditUserWallet,
    debitUserWallet
} = require("../logic_controllers/adminController");

const {
    getAllWithdrawals,
    approveWithdrawal,
    rejectWithdrawal
} = require("../logic_controllers/payoutController");

// Admin dashboard
router.get("/dashboard", protect, protect.adminOnly, getDashboardStats);

// All users
router.get("/users", protect, protect.adminOnly, getAllUsers);

// All withdrawal requests
router.get("/withdrawals", protect, protect.adminOnly, getAllWithdrawals);
console.log("ADMIN WITHDRAWALS ROUTE REGISTERED");
// Approve withdrawal
router.patch(
    "/withdrawals/:withdrawalId/approve",
    protect,
    protect.adminOnly,
    approveWithdrawal
);

// Reject withdrawal
router.patch(
    "/withdrawals/:withdrawalId/reject",
    protect,
    protect.adminOnly,
    rejectWithdrawal
);

// User transactions
router.get(
    "/users/:userId/transactions",
    protect,
    protect.adminOnly,
    getUserTransactions
);

// User withdrawals
router.get(
    "/users/:userId/withdrawals",
    protect,
    protect.adminOnly,
    getUserWithdrawals
);

// User redemptions
router.get(
    "/users/:userId/redemptions",
    protect,
    protect.adminOnly,
    getUserRedemptions
);

// Individual user details
router.get("/users/:userId", protect, protect.adminOnly, getUserDetails);

// Block / unblock user
router.patch(
    "/users/:userId/status",
    protect,
    protect.adminOnly,
    updateUserBlockStatus
);

// Credit wallet
router.patch(
    "/users/:userId/wallet/credit",
    protect,
    protect.adminOnly,
    creditUserWallet
);

// Debit wallet
router.patch(
    "/users/:userId/wallet/debit",
    protect,
    protect.adminOnly,
    debitUserWallet
);

module.exports = router;
