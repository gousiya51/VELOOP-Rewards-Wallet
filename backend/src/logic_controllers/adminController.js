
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
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ]),

            Transaction.aggregate([
                { $match: { type: "DEBIT" } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ])
        ]);

        return res.status(200).json({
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
        console.error("Dashboard statistics error:", error);

        return res.status(500).json({
            message: "Failed to fetch dashboard statistics"
        });
    }
};


// 2. Get All Users
const getAllUsers = async (req, res) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const search = (req.query.search || "").trim();

        const filter = { role: "USER" };

        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                {
                    name: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                },
                {
                    email: {
                        $regex: escapedSearch,
                        $options: "i"
                    }
                }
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

        return res.status(200).json({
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
        console.error("Get all users error:", error);

        return res.status(500).json({
            message: "Failed to fetch users"
        });
    }
};


// 3. Get Individual User Details
const getUserDetails = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User details fetched successfully",
            user
        });

    } catch (error) {
        console.error("Get user details error:", error);

        return res.status(500).json({
            message: "Failed to fetch user details"
        });
    }
};


// 4. Get Individual User Transaction History
const getUserTransactions = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const filter = { userId: user._id };

        const [transactions, totalTransactions] = await Promise.all([
            Transaction.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Transaction.countDocuments(filter)
        ]);

        return res.status(200).json({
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
        console.error("Get user transactions error:", error);

        return res.status(500).json({
            message: "Failed to fetch user transactions"
        });
    }
};


// 5. Get Individual User Withdrawal History
const getUserWithdrawals = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const filter = { userId: user._id };

        const [withdrawals, totalWithdrawals] = await Promise.all([
            Withdrawal.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Withdrawal.countDocuments(filter)
        ]);

        return res.status(200).json({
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
        console.error("Get user withdrawals error:", error);

        return res.status(500).json({
            message: "Failed to fetch user withdrawals"
        });
    }
};


// 6. Get Individual User Redemption History
const getUserRedemptions = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        }).select("_id name email");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const filter = { userId: user._id };

        const [redemptions, totalRedemptions] = await Promise.all([
            Redemption.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Redemption.countDocuments(filter)
        ]);

        return res.status(200).json({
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
        console.error("Get user redemptions error:", error);

        return res.status(500).json({
            message: "Failed to fetch user redemptions"
        });
    }
};


// 7. Block or Unblock a User
const updateUserBlockStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isBlocked } = req.body;

        if (!mongoose.isValidObjectId(userId)) {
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

        return res.status(200).json({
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
        console.error("Update user block status error:", error);

        return res.status(500).json({
            message: "Failed to update user status"
        });
    }
};


// 8. Helper Function to Adjust a User's Wallet
// Wallet update and transaction ledger entry are atomic.
const adjustUserWallet = async (req, res, type) => {
    let session;

    try {
        const { userId } = req.params;
        const { amount, description } = req.body || {};

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Amount must be a positive whole number"
            });
        }

        if (
            description !== undefined &&
            (
                typeof description !== "string" ||
                description.length > 500
            )
        ) {
            return res.status(400).json({
                message: "Description must be a valid string"
            });
        }

        session = await mongoose.startSession();

        let updatedUser;
        let transaction;

        await session.withTransaction(async () => {
            const filter = {
                _id: userId,
                role: "USER"
            };

            if (type === "DEBIT") {
                filter.walletBalance = { $gte: amount };
            }

            updatedUser = await User.findOneAndUpdate(
                filter,
                {
                    $inc: {
                        walletBalance: type === "CREDIT"
                            ? amount
                            : -amount
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedUser) {
                const existingUser = await User.findById(userId)
                    .session(session);

                if (!existingUser || existingUser.role !== "USER") {
                    const error = new Error("User not found");
                    error.statusCode = 404;
                    throw error;
                }

                const error = new Error("Insufficient wallet balance");
                error.statusCode = 400;
                throw error;
            }

            const balanceAfter = updatedUser.walletBalance;

            const balanceBefore = type === "CREDIT"
                ? balanceAfter - amount
                : balanceAfter + amount;

            const transactions = await Transaction.create(
                [
                    {
                        userId: updatedUser._id,
                        type,
                        amount,
                        currency: "VES",
                        balanceBefore,
                        balanceAfter,
                        source: type === "CREDIT"
                            ? "ADMIN_CREDIT"
                            : "ADMIN_DEBIT",
                        status: "COMPLETED",
                        description: description?.trim() ||
                            `Admin ${type.toLowerCase()}`,
                        metadata: {
                            adminId: req.userId
                        },
                        performedBy: req.userId
                    }
                ],
                { session }
            );

            transaction = transactions[0];
        });

        return res.status(200).json({
            message: `User wallet ${type.toLowerCase()} successful`,
            userId: updatedUser._id,
            walletBalance: updatedUser.walletBalance,
            transaction
        });

    } catch (error) {
        console.error("Admin wallet adjustment error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : "Wallet adjustment failed"
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


// 9. Admin Credit User Wallet
const creditUserWallet = async (req, res) => {
    return adjustUserWallet(req, res, "CREDIT");
};


// 10. Admin Debit User Wallet
const debitUserWallet = async (req, res) => {
    return adjustUserWallet(req, res, "DEBIT");
};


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
