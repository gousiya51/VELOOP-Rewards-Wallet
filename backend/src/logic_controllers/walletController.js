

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

        res.status(200).json({
            message: "Wallet balance fetched successfully",
            walletBalance: user.walletBalance,
            totalRewards: user.totalRewards
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch wallet balance",
            error: error.message
        });
    }
};

// 2. Debit Rewards
const debitRewards = async (req, res) => {
    try {
        const { amount, description } = req.body;

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Amount must be a positive whole number"
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.walletBalance < amount) {
            return res.status(400).json({
                message: "Insufficient wallet balance"
            });
        }

        user.walletBalance -= amount;
        await user.save();

        const transaction = await Transaction.create({
            userId: user._id,
            type: "DEBIT",
            amount,
            description: description || "Wallet debit"
        });

        res.status(200).json({
            message: "Wallet debited successfully",
            walletBalance: user.walletBalance,
            transaction
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to debit wallet",
            error: error.message
        });
    }
};

// 3. Get Transaction History
const getTransactionHistory = async (req, res) => {
    try {
        const transactions = await Transaction.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "Transaction history fetched successfully",
            totalTransactions: transactions.length,
            transactions
        });

    } catch (error) {
        res.status(500).json({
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