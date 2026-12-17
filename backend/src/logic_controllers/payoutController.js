
const mongoose = require("mongoose");

const User = require("../data_models/User");
const Transaction = require("../data_models/Transaction");
const Withdrawal = require("../data_models/Withdrawal");

const { payoutMethods } = require("../config/payoutConfig");

// Get available payout options
const getPayoutOptions = async (req, res) => {
    try {
        return res.status(200).json({
            message: "Payout options fetched successfully",
            payoutMethods
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

// Create a withdrawal request
const createWithdrawal = async (req, res) => {
    let session;

    try {
        session = await mongoose.startSession();

        const userId = req.userId;
        const { method, optionId, payoutDetails } = req.body;
        const idempotencyKey = req.headers["idempotency-key"];

        if (!method || !optionId || !payoutDetails) {
            return res.status(400).json({
                message: "Method, optionId and payoutDetails are required"
            });
        }

        if (
            typeof idempotencyKey !== "string" ||
            idempotencyKey.trim().length < 8 ||
            idempotencyKey.length > 100
        ) {
            return res.status(400).json({
                message: "A valid Idempotency-Key header is required"
            });
        }

        if (
            typeof payoutDetails !== "object" ||
            Array.isArray(payoutDetails) ||
            Object.keys(payoutDetails).length === 0
        ) {
            return res.status(400).json({
                message: "Valid payout details are required"
            });
        }

        const existingWithdrawal = await Withdrawal.findOne({
            userId,
            idempotencyKey: idempotencyKey.trim()
        });

        if (existingWithdrawal) {
            return res.status(200).json({
                message: "Duplicate request. Existing withdrawal returned.",
                withdrawal: existingWithdrawal
            });
        }

        const selectedMethod = payoutMethods.find(
            item => item.method === method
        );

        if (!selectedMethod) {
            return res.status(400).json({
                message: "Invalid payout method"
            });
        }

        const selectedOption = selectedMethod.options.find(
            item => item.optionId === optionId
        );

        if (!selectedOption || selectedOption.enabled === false) {
            return res.status(400).json({
                message: "Invalid or unavailable payout option"
            });
        }

        if (
            selectedMethod.method === "UPI" &&
            (
                typeof payoutDetails.upiId !== "string" ||
                !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(
                    payoutDetails.upiId.trim()
                )
            )
        ) {
            return res.status(400).json({
                message: "Please provide a valid UPI ID"
            });
        }

        if (selectedMethod.method !== "UPI") {
            return res.status(400).json({
                message: "This payout method is not available yet"
            });
        }

        const requiredVEs = selectedOption.requiredVEs;
        const currencyAmount = selectedOption.payoutValue;

        let createdWithdrawal;

        await session.withTransaction(async () => {
            const user = await User.findOneAndUpdate(
                {
                    _id: userId,
                    walletBalance: { $gte: requiredVEs }
                },
                {
                    $inc: {
                        walletBalance: -requiredVEs
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!user) {
                const existingUser = await User.findById(userId)
                    .session(session);

                if (!existingUser) {
                    const error = new Error("User not found");
                    error.statusCode = 404;
                    throw error;
                }

                const error = new Error("Insufficient wallet balance");
                error.statusCode = 400;
                throw error;
            }

            const withdrawal = await Withdrawal.create(
                [{
                    userId,
                    method,
                    optionId,
                    currency: selectedMethod.currency,
                    currencyAmount,
                    payoutAmount: currencyAmount,
                    requiredVEs,
                    payoutDetails: {
                        upiId: payoutDetails.upiId.trim()
                    },
                    status: "PENDING",
                    idempotencyKey: idempotencyKey.trim()
                }],
                { session }
            );

            await Transaction.create(
                [{
                    userId,
                    type: "DEBIT",
                    amount: requiredVEs,
                    description: `UPI withdrawal request: ₹${currencyAmount}`
                }],
                { session }
            );

            createdWithdrawal = withdrawal[0];
        });

        const updatedUser = await User.findById(userId);

        return res.status(201).json({
            message: "Withdrawal request created successfully",
            withdrawal: createdWithdrawal,
            walletBalance: updatedUser.walletBalance
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// Get withdrawal history for logged-in user
const getWithdrawalHistory = async (req, res) => {
    try {
        const withdrawals = await Withdrawal.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Withdrawal history fetched successfully",
            totalWithdrawals: withdrawals.length,
            withdrawals
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

// ADMIN: Get all withdrawal requests
const getAllWithdrawals = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = {};

        if (status) {
            const allowedStatuses = [
                "PENDING",
                "PROCESSING",
                "APPROVED",
                "REJECTED",
                "CANCELLED"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid withdrawal status"
                });
            }

            filter.status = status;
        }

        const withdrawals = await Withdrawal.find(filter)
            .populate("userId", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "All withdrawal requests fetched successfully",
            totalWithdrawals: withdrawals.length,
            withdrawals
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

// ADMIN: Approve withdrawal with UPI transaction reference
const approveWithdrawal = async (req, res) => {
    try {
        const { withdrawalId } = req.params;

        const {
            reviewNote = "",
            transactionReference
        } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(withdrawalId)) {
            return res.status(400).json({
                message: "Invalid withdrawal ID"
            });
        }

        if (
            typeof transactionReference !== "string" ||
            !transactionReference.trim()
        ) {
            return res.status(400).json({
                message: "UPI transaction reference is required"
            });
        }

        if (
            typeof reviewNote !== "string" ||
            reviewNote.length > 500
        ) {
            return res.status(400).json({
                message: "Invalid review note"
            });
        }

        const withdrawal = await Withdrawal.findOneAndUpdate(
            {
                _id: withdrawalId,
                status: "PENDING"
            },
            {
                $set: {
                    status: "APPROVED",
                    reviewNote: reviewNote.trim(),
                    transactionReference: transactionReference.trim(),
                    reviewedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!withdrawal) {
            return res.status(404).json({
                message: "Withdrawal not found or already reviewed"
            });
        }

        return res.status(200).json({
            message: "Withdrawal approved and transaction reference saved successfully",
            withdrawal
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};

// ADMIN: Reject withdrawal request and refund VEs
const rejectWithdrawal = async (req, res) => {
    let session;

    try {
        const { withdrawalId } = req.params;
        const { rejectionReason } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(withdrawalId)) {
            return res.status(400).json({
                message: "Invalid withdrawal ID"
            });
        }

        if (
            typeof rejectionReason !== "string" ||
            !rejectionReason.trim()
        ) {
            return res.status(400).json({
                message: "Rejection reason is required"
            });
        }

        session = await mongoose.startSession();

        let rejectedWithdrawal;
        let updatedBalance;

        await session.withTransaction(async () => {
            const withdrawal = await Withdrawal.findOneAndUpdate(
                {
                    _id: withdrawalId,
                    status: "PENDING"
                },
                {
                    $set: {
                        status: "REJECTED",
                        rejectionReason: rejectionReason.trim(),
                        reviewedAt: new Date()
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!withdrawal) {
                const error = new Error(
                    "Withdrawal not found or already reviewed"
                );
                error.statusCode = 404;
                throw error;
            }

            const user = await User.findByIdAndUpdate(
                withdrawal.userId,
                {
                    $inc: {
                        walletBalance: withdrawal.requiredVEs
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!user) {
                const error = new Error("Withdrawal user not found");
                error.statusCode = 404;
                throw error;
            }

            await Transaction.create(
                [{
                    userId: withdrawal.userId,
                    type: "CREDIT",
                    amount: withdrawal.requiredVEs,
                    description: `Refund for rejected withdrawal: ${withdrawal._id}`
                }],
                { session }
            );

            rejectedWithdrawal = withdrawal;
            updatedBalance = user.walletBalance;
        });

        return res.status(200).json({
            message: "Withdrawal rejected and VEs refunded successfully",
            withdrawal: rejectedWithdrawal,
            walletBalance: updatedBalance
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    getPayoutOptions,
    createWithdrawal,
    getWithdrawalHistory,
    getAllWithdrawals,
    approveWithdrawal,
    rejectWithdrawal
};
