
const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        type: {
            type: String,
            enum: ["CREDIT", "DEBIT"],
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 1
        },

        // Wallet currency
        currency: {
            type: String,
            default: "VES",
            uppercase: true,
            trim: true
        },

        // Wallet balance before and after this transaction
        balanceBefore: {
            type: Number,
            min: 0
        },

        balanceAfter: {
            type: Number,
            min: 0
        },

        // Example: REWARD, WITHDRAWAL, ADMIN_CREDIT
        source: {
            type: String,
            trim: true
        },

        // Related redemption or withdrawal document
        referenceId: {
            type: mongoose.Schema.Types.ObjectId
        },

        status: {
            type: String,
            enum: ["PENDING", "COMPLETED", "FAILED"],
            default: "COMPLETED"
        },

        description: {
            type: String,
            default: "",
            trim: true
        },

        // Additional non-sensitive transaction information
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        },

        // Admin who performed the wallet adjustment, if applicable
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

transactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);