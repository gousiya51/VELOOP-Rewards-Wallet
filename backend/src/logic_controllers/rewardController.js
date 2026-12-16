

const mongoose = require("mongoose");

const User = require("../data_models/User");
const Reward = require("../data_models/Reward");
const Redemption = require("../data_models/Redemption");
const Transaction = require("../data_models/Transaction");

// 1. Add a new reward (Admin)
const addReward = async (req, res) => {
    try {
        const {
            title,
            description,
            rewardType,
            pointsRequired,
            stock
        } = req.body;

        if (!title || !description || !rewardType ||
            !pointsRequired) {
            return res.status(400).json({
                message: "Please provide all required reward details"
            });
        }

        const reward = await Reward.create({
            title,
            description,
            rewardType,
            pointsRequired,
            stock: stock ?? 0
        });

        return res.status(201).json({
            message: "Reward added successfully",
            reward
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error adding reward",
            error: error.message
        });
    }
};

// 2. Get all active rewards
const getRewards = async (req, res) => {
    try {
        const rewards = await Reward.find({
            isActive: true
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Rewards fetched successfully",
            totalRewards: rewards.length,
            rewards
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching rewards",
            error: error.message
        });
    }
};

// 3. Redeem a reward
const redeemReward = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { rewardId } = req.body;
        const userId = req.userId;

        if (!rewardId) {
            return res.status(400).json({
                message: "Reward ID is required"
            });
        }

        let result;

        await session.withTransaction(async () => {
            const user = await User.findById(userId).session(session);

            if (!user) {
                throw new Error("User not found");
            }

            const reward = await Reward.findOne({
                _id: rewardId,
                isActive: true
            }).session(session);

            if (!reward) {
                throw new Error("Reward not found or inactive");
            }

            if (reward.stock <= 0) {
                throw new Error("Reward is out of stock");
            }

            if (user.walletBalance < reward.pointsRequired) {
                throw new Error("Insufficient wallet balance");
            }

            user.walletBalance -= reward.pointsRequired;
            reward.stock -= 1;

            await user.save({ session });
            await reward.save({ session });

            const redemption = await Redemption.create([{
                userId: user._id,
                rewardId: reward._id,
                rewardTitle: reward.title,
                rewardType: reward.rewardType,
                pointsSpent: reward.pointsRequired,
                status: "SUCCESS"
            }], { session });

            await Transaction.create([{
                userId: user._id,
                type: "DEBIT",
                amount: reward.pointsRequired,
                description: `Redeemed: ${reward.title}`
            }], { session });

            result = {
                redemption: redemption[0],
                walletBalance: user.walletBalance,
                remainingStock: reward.stock
            };
        });

        return res.status(200).json({
            message: "Reward redeemed successfully",
            ...result
        });
    } catch (error) {
        return res.status(400).json({
            message: error.message || "Error redeeming reward"
        });
    } finally {
        await session.endSession();
    }
};

// 4. Get logged-in user's redemption history
const getMyRedemptions = async (req, res) => {
    try {
        const redemptions = await Redemption.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Redemption history fetched successfully",
            totalRedemptions: redemptions.length,
            redemptions
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching redemption history",
            error: error.message
        });
    }
};

module.exports = {
    addReward,
    getRewards,
    redeemReward,
    getMyRedemptions
};
