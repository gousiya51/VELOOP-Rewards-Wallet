
const mongoose = require("mongoose");

const withdrawalSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        method: {
            type: String,
            required: true
        },

        optionId: {
            type: String,
            required: true
        },

        currency: {
            type: String,
            required: true,
            uppercase: true
        },

        currencyAmount: {
            type: Number,
            required: true,
            min: 0.01
        },

        payoutAmount: {
            type: Number,
            required: true,
            min: 0.01
        },

        requiredVEs: {
            type: Number,
            required: true,
            min: 1
        },

        payoutDetails: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },

        status: {
            type: String,
            enum: [
                "PENDING",
                "PROCESSING",
                "APPROVED",
                "REJECTED",
                "CANCELLED"
            ],
            default: "PENDING"
        },

        rejectionReason: {
            type: String,
            default: ""
        },

        reviewNote: {
            type: String,
            default: ""
        },

        transactionReference: {
            type: String,
            default: ""
        },

        idempotencyKey: {
            type: String,
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

withdrawalSchema.index(
    { userId: 1, idempotencyKey: 1 },
    {
        unique: true,
        partialFilterExpression: {
            idempotencyKey: { $type: "string" }
        }
    }
);

module.exports = mongoose.model("Withdrawal", withdrawalSchema);
