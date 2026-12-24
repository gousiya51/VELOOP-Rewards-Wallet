
const mongoose = require("mongoose");

const User = require("../data_models/User");
const Reward = require("../data_models/Reward");
const Redemption = require("../data_models/Redemption");
const Transaction = require("../data_models/Transaction");

// 1. Add a New Reward (Admin)
const addReward = async (req, res) => {
    try {
        const {
            title,
            description,
            rewardType,
            pointsRequired,
            stock
        } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            typeof description !== "string" ||
            !description.trim()
        ) {
            return res.status(400).json({
                message: "Title and description are required"
            });
        }

        if (!["VOUCHER", "PRODUCT"].includes(rewardType)) {
            return res.status(400).json({
                message: "Reward type must be VOUCHER or PRODUCT"
            });
        }

        if (!Number.isSafeInteger(pointsRequired) || pointsRequired <= 0) {
            return res.status(400).json({
                message: "Points required must be a positive whole number"
            });
        }

        const rewardStock = stock === undefined ? 0 : stock;

        if (!Number.isSafeInteger(rewardStock) || rewardStock < 0) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number"
            });
        }

        const reward = await Reward.create({
            title: title.trim(),
            description: description.trim(),
            rewardType,
            pointsRequired,
            stock: rewardStock
        });

        return res.status(201).json({
            message: "Reward added successfully",
            reward
        });

    } catch (error) {
        console.error("Add reward error:", error);

        return res.status(500).json({
            message: "Failed to add reward"
        });
    }
};

// 2. Get All Active Rewards
const getRewards = async (req, res) => {
    try {
        const rewards = await Reward.find({
            isActive: true
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Rewards fetched successfully",
            rewards
        });

    } catch (error) {
        console.error("Get rewards error:", error);

        return res.status(500).json({
            message: "Failed to fetch rewards"
        });
    }
};

// 3. Redeem Reward - Atomic Wallet and Stock Update
const redeemReward = async (req, res) => {
    let session;

    try {
        const { rewardId } = req.body;

        if (
            !rewardId ||
            !mongoose.isValidObjectId(rewardId)
        ) {
            return res.status(400).json({
                message: "Valid reward ID is required"
            });
        }

        session = await mongoose.startSession();

        let result = null;
        let failure = null;

        await session.withTransaction(async () => {
            failure = null;
            result = null;

            const reward = await Reward.findOne({
                _id: rewardId,
                isActive: true
            }).session(session);

            if (!reward) {
                failure = {
                    status: 404,
                    message: "Reward not found or inactive"
                };
                return;
            }

            if (reward.stock <= 0) {
                failure = {
                    status: 400,
                    message: "Reward is out of stock"
                };
                return;
            }

            const user = await User.findOneAndUpdate(
                {
                    _id: req.userId,
                    walletBalance: {
                        $gte: reward.pointsRequired
                    }
                },
                {
                    $inc: {
                        walletBalance: -reward.pointsRequired
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!user) {
                const existingUser = await User.findById(req.userId)
                    .session(session);

                failure = existingUser
                    ? {
                        status: 400,
                        message: "Insufficient wallet balance"
                    }
                    : {
                        status: 404,
                        message: "User not found"
                    };

                return;
            }

            const updatedReward = await Reward.findOneAndUpdate(
                {
                    _id: rewardId,
                    isActive: true,
                    stock: { $gt: 0 }
                },
                {
                    $inc: {
                        stock: -1
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!updatedReward) {
                throw new Error("REWARD_STOCK_UPDATE_FAILED");
            }

            const balanceAfter = user.walletBalance;
            const balanceBefore =
                balanceAfter + reward.pointsRequired;

            const redemptions = await Redemption.create(
                [{
                    userId: user._id,
                    rewardId: reward._id,
                    rewardTitle: reward.title,
                    rewardType: reward.rewardType,
                    pointsSpent: reward.pointsRequired,
                    status: "SUCCESS"
                }],
                { session }
            );

            const redemption = redemptions[0];

            const transactions = await Transaction.create(
                [{
                    userId: user._id,
                    type: "DEBIT",
                    amount: reward.pointsRequired,
                    currency: "VES",
                    balanceBefore,
                    balanceAfter,
                    source: "REWARD",
                    referenceId: redemption._id,
                    status: "COMPLETED",
                    description: `Redeemed reward: ${reward.title}`,
                    metadata: {
                        rewardId: reward._id,
                        rewardTitle: reward.title,
                        rewardType: reward.rewardType
                    }
                }],
                { session }
            );

            result = {
                redemption,
                walletBalance: user.walletBalance,
                remainingStock: updatedReward.stock,
                transaction: transactions[0]
            };
        });

        if (failure) {
            return res.status(failure.status).json({
                message: failure.message
            });
        }

        return res.status(200).json({
            message: "Reward redeemed successfully",
            redemption: result.redemption,
            walletBalance: result.walletBalance,
            remainingStock: result.remainingStock
        });

    } catch (error) {
        console.error("Redeem reward error:", error);

        return res.status(500).json({
            message: "Failed to redeem reward"
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// 4. Get Logged-in User's Redemption History
const getMyRedemptions = async (req, res) => {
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

        const [redemptions, totalRedemptions] = await Promise.all([
            Redemption.find(filter)
                .populate("rewardId", "title description rewardType")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Redemption.countDocuments(filter)
        ]);

        return res.status(200).json({
            message: "Redemption history fetched successfully",
            totalRedemptions,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalRedemptions / limit),
                limit
            },
            redemptions
        });

    } catch (error) {
        console.error("Get redemption history error:", error);

        return res.status(500).json({
            message: "Failed to fetch redemption history"
        });
    }
};

module.exports = {
    addReward,
    getRewards,
    redeemReward,
    getMyRedemptions
};