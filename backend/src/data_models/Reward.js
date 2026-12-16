
const mongoose = require("mongoose");

const rewardSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },

    description: {
        type: String,
        required: true
    },

    rewardType: {
        type: String,
        enum: ["VOUCHER", "PRODUCT"],
        required: true
    },

    pointsRequired: {
        type: Number,
        required: true,
        min: 1
    },

    stock: {
        type: Number,
        default: 0,
        min: 0
    },

    isActive: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Reward", rewardSchema);
