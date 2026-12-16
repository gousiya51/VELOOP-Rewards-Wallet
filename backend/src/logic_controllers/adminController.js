

const mongoose = require("mongoose");

const User = require("../data_models/User");
const Withdrawal = require("../data_models/Withdrawal");
const Transaction = require("../data_models/Transaction");
const Redemption = require("../data_models/Redemption");

// 1. Admin Dashboard Statistics
const getDashboardStats = async (req, res) => {
    try {
        const [
            totalUsers,
            totalWithdrawals,
            pendingWithdrawals,
            approvedWithdrawals,
            rejectedWithdrawals,
            totalRedemptions,
            totalCredits,
            totalDebits
        ] = await Promise.all([
            User.countDocuments({ role: "USER" }),
            Withdrawal.countDocuments(),
            Withdrawal.countDocuments({ status: "PENDING" }),
            Withdrawal.countDocuments({ status: "APPROVED" }),
            Withdrawal.countDocuments({ status: "REJECTED" }),
            Redemption.countDocuments(),
            Transaction.aggregate([
                { $match: { type: "CREDIT" } },
                { $group: { _id: null, total: { $sum: "$amount" } } }
            ]),
            Transaction.aggregate([
                { $match: { type: "DEBIT" } },
                { $group: { _id: null, total: { $sum: "$amount" } } }
            ])
        ]);

        res.status(200).json({
            message: "Admin dashboard statistics fetched successfully",
            dashboard: {
                totalUsers,
                totalWithdrawals,
                pendingWithdrawals,
                approvedWithdrawals,
                rejectedWithdrawals,
                totalRedemptions,
                totalVEsCredited: totalCredits[0]?.total || 0,
                totalVEsDebited: totalDebits[0]?.total || 0
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch dashboard statistics",
            error: error.message
        });
    }
};

// 2. Get All Users
const getAllUsers = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const search = (req.query.search || "").trim();

        const filter = { role: "USER" };

        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                { name: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        const [users, totalUsers] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            User.countDocuments(filter)
        ]);

        res.status(200).json({
            message: "Users fetched successfully",
            pagination: {
                totalUsers,
                currentPage: page,
                totalPages: Math.ceil(totalUsers / limit),
                limit
            },
            users
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch users",
            error: error.message
        });
    }
};

// 3. Get Individual User Details
const getUserDetails = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({
            message: "User details fetched successfully",
            user
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch user details",
            error: error.message
        });
    }
};

// 4. Get Individual User Transaction History
const getUserTransactions = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const filter = { userId: user._id };

        const [transactions, totalTransactions] = await Promise.all([
            Transaction.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Transaction.countDocuments(filter)
        ]);

        res.status(200).json({
            message: "User transactions fetched successfully",
            user,
            pagination: {
                totalTransactions,
                currentPage: page,
                totalPages: Math.ceil(totalTransactions / limit),
                limit
            },
            transactions
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch user transactions",
            error: error.message
        });
    }
};

// 5. Get Individual User Withdrawal History
const getUserWithdrawals = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const filter = { userId: user._id };

        const [withdrawals, totalWithdrawals] = await Promise.all([
            Withdrawal.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Withdrawal.countDocuments(filter)
        ]);

        res.status(200).json({
            message: "User withdrawals fetched successfully",
            user,
            pagination: {
                totalWithdrawals,
                currentPage: page,
                totalPages: Math.ceil(totalWithdrawals / limit),
                limit
            },
            withdrawals
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch user withdrawals",
            error: error.message
        });
    }
};

// 6. Get Individual User Redemption History
const getUserRedemptions = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const filter = { userId: user._id };

        const [redemptions, totalRedemptions] = await Promise.all([
            Redemption.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),
            Redemption.countDocuments(filter)
        ]);

        res.status(200).json({
            message: "User redemptions fetched successfully",
            user,
            pagination: {
                totalRedemptions,
                currentPage: page,
                totalPages: Math.ceil(totalRedemptions / limit),
                limit
            },
            redemptions
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch user redemptions",
            error: error.message
        });
    }
};

// 7. Block or Unblock a User
const updateUserBlockStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isBlocked } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (typeof isBlocked !== "boolean") {
            return res.status(400).json({
                message: "isBlocked must be true or false"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.isBlocked = isBlocked;
        await user.save();

        res.status(200).json({
            message: isBlocked
                ? "User blocked successfully"
                : "User unblocked successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isBlocked: user.isBlocked
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update user status",
            error: error.message
        });
    }
};
// Helper function to adjust a user's wallet
const adjustUserWallet = async (req, res, type) => {
    try {
        const { userId } = req.params;
        const { amount, description } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Amount must be a positive whole number"
            });
        }

        const filter = {
            _id: userId,
            role: "USER"
        };

        const update = {
            $inc: {
                walletBalance: type === "CREDIT" ? amount : -amount
            }
        };

        if (type === "DEBIT") {
            filter.walletBalance = { $gte: amount };
        }

        const user = await User.findOneAndUpdate(
            filter,
            update,
            { new: true }
        );

        if (!user) {
            const existingUser = await User.findById(userId);

            if (!existingUser || existingUser.role !== "USER") {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            return res.status(400).json({
                message: "Insufficient wallet balance"
            });
        }

        const transaction = await Transaction.create({
            userId: user._id,
            type,
            amount,
            description: description || `Admin ${type.toLowerCase()}`
        });

        return res.status(200).json({
            message: `User wallet ${type.toLowerCase()} successful`,
            userId: user._id,
            walletBalance: user.walletBalance,
            transaction
        });

    } catch (error) {
        return res.status(500).json({
            message: "Wallet adjustment failed",
            error: error.message
        });
    }
};

const creditUserWallet = async (req, res) => {
    return adjustUserWallet(req, res, "CREDIT");
};

const debitUserWallet = async (req, res) => {
    return adjustUserWallet(req, res, "DEBIT");
};
// Export All Admin Functions
// Export All Admin Functions
module.exports = {
    getDashboardStats,
    getAllUsers,
    getUserDetails,
    getUserTransactions,
    getUserWithdrawals,
    getUserRedemptions,
    updateUserBlockStatus,
    creditUserWallet,
    debitUserWallet
};