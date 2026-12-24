
const mongoose = require("mongoose");
const User = require("../data_models/User");
const Transaction = require("../data_models/Transaction");

// 1. Get Wallet Balance
const getWalletBalance = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select(
            "name email walletBalance totalRewards"
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "Wallet balance fetched successfully",
            walletBalance: user.walletBalance,
            totalRewards: user.totalRewards
        });
    } catch (error) {
        console.error("Get wallet balance error:", error);

        return res.status(500).json({
            message: "Failed to fetch wallet balance"
        });
    }
};

// 2. Debit Wallet - Atomic Transaction
const debitRewards = async (req, res) => {
    let session;

    try {
        const { amount, description } = req.body;

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Amount must be a positive whole number"
            });
        }

        if (
            description !== undefined &&
            (typeof description !== "string" || description.length > 500)
        ) {
            return res.status(400).json({
                message: "Description must be a valid string"
            });
        }

        session = await mongoose.startSession();

        let updatedUser = null;
        let transaction = null;
        let userExists = true;

        await session.withTransaction(async () => {
            updatedUser = await User.findOneAndUpdate(
                {
                    _id: req.userId,
                    walletBalance: { $gte: amount }
                },
                {
                    $inc: {
                        walletBalance: -amount
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedUser) {
                const existingUser = await User.findById(req.userId)
                    .session(session);

                userExists = !!existingUser;
                return;
            }

            const balanceAfter = updatedUser.walletBalance;
            const balanceBefore = balanceAfter + amount;

            const transactions = await Transaction.create(
                [{
                    userId: updatedUser._id,
                    type: "DEBIT",
                    amount,
                    currency: "VES",
                    balanceBefore,
                    balanceAfter,
                    source: "WALLET_DEBIT",
                    status: "COMPLETED",
                    description: description?.trim() || "Wallet debit",
                    metadata: {}
                }],
                { session }
            );

            transaction = transactions[0];
        });

        if (!userExists) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (!updatedUser) {
            return res.status(400).json({
                message: "Insufficient wallet balance"
            });
        }

        return res.status(200).json({
            message: "Wallet debited successfully",
            walletBalance: updatedUser.walletBalance,
            transaction
        });

    } catch (error) {
        console.error("Debit wallet error:", error);

        return res.status(500).json({
            message: "Failed to debit wallet"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// 3. Get Transaction History with Pagination
const getTransactionHistory = async (req, res) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const filter = {
            userId: req.userId
        };

        const [transactions, totalTransactions] = await Promise.all([
            Transaction.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Transaction.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: "Transaction history fetched successfully",
            totalTransactions,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalTransactions / limit),
                limit
            },
            transactions
        });

    } catch (error) {
        console.error("Get transaction history error:", error);

        return res.status(500).json({
            message: "Failed to fetch transaction history"
        });
    }
};

module.exports = {
    getWalletBalance,
    debitRewards,
    getTransactionHistory
};