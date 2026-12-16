

const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    getPayoutOptions,
    createWithdrawal,
    getWithdrawalHistory,
    getAllWithdrawals,
    approveWithdrawal,
    rejectWithdrawal
} = require("../logic_controllers/payoutController");

// User routes
router.get("/options", protect, getPayoutOptions);
router.post("/withdraw", protect, createWithdrawal);
router.get("/history", protect, getWithdrawalHistory);

// Admin routes
router.get(
    "/admin/withdrawals",
    protect,
    protect.adminOnly,
    getAllWithdrawals
);

router.patch(
    "/admin/withdrawals/:withdrawalId/approve",
    protect,
    protect.adminOnly,
    approveWithdrawal
);

router.patch(
    "/admin/withdrawals/:withdrawalId/reject",
    protect,
    protect.adminOnly,
    rejectWithdrawal
);

module.exports = router;
