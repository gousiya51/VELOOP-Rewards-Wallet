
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
            message: "Failed to fetch wallet balance",
            error: error.message
        });
    }
};


// 2. Debit Rewards - Atomic Transaction
const debitRewards = async (req, res) => {
    let session;

    try {
        const { amount, description } = req.body;

        // Validate amount
        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Amount must be a positive whole number"
            });
        }

        // Validate optional description
        if (
            description !== undefined &&
            typeof description !== "string"
        ) {
            return res.status(400).json({
                message: "Description must be a string"
            });
        }

        session = await mongoose.startSession();

        let updatedUser = null;
        let transaction = null;
        let userExists = true;

        await session.withTransaction(async () => {

            // Deduct only if sufficient balance exists.
            // This conditional update prevents concurrent overspending.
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

            // Create transaction in the same database transaction.
            const transactions = await Transaction.create(
                [{
                    userId: updatedUser._id,
                    type: "DEBIT",
                    amount,
                    description: description || "Wallet debit"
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
            message: "Failed to debit wallet",
            error: error.message
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


// 3. Get Transaction History
const getTransactionHistory = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Transaction history fetched successfully",
            totalTransactions: transactions.length,
            transactions
        });

    } catch (error) {
        console.error("Get transaction history error:", error);

        return res.status(500).json({
            message: "Failed to fetch transaction history",
            error: error.message
        });
    }
};


module.exports = {
    getWalletBalance,
    debitRewards,
    getTransactionHistory
};
