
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
        console.error("Get payout options error:", error);

        return res.status(500).json({
            message: "Failed to fetch payout options"
        });
    }
};

// Create a withdrawal request
const createWithdrawal = async (req, res) => {
    let session;

    try {
        const userId = req.userId;
        const { method, optionId, payoutDetails } = req.body;
        const idempotencyKey = req.headers["idempotency-key"];

        if (
            typeof method !== "string" ||
            !method.trim() ||
            typeof optionId !== "string" ||
            !optionId.trim() ||
            !payoutDetails
        ) {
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

        const cleanKey = idempotencyKey.trim();

        // Return an existing request for the same idempotency key
        const existingWithdrawal = await Withdrawal.findOne({
            userId,
            idempotencyKey: cleanKey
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

        if (selectedMethod.method !== "UPI") {
            return res.status(400).json({
                message: "This payout method is not available yet"
            });
        }

        if (
            typeof payoutDetails.upiId !== "string" ||
            !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(
                payoutDetails.upiId.trim()
            )
        ) {
            return res.status(400).json({
                message: "Please provide a valid UPI ID"
            });
        }

        const requiredVEs = selectedOption.requiredVEs;
        const currencyAmount = selectedOption.payoutValue;

        if (
            !Number.isSafeInteger(requiredVEs) ||
            requiredVEs <= 0 ||
            typeof currencyAmount !== "number" ||
            !Number.isFinite(currencyAmount) ||
            currencyAmount <= 0
        ) {
            return res.status(400).json({
                message: "Invalid payout configuration"
            });
        }

        session = await mongoose.startSession();

        let createdWithdrawal;
        let updatedBalance;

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

                const error = new Error(
                    existingUser
                        ? "Insufficient wallet balance"
                        : "User not found"
                );

                error.statusCode = existingUser ? 400 : 404;
                throw error;
            }

            const balanceAfter = user.walletBalance;
            const balanceBefore = balanceAfter + requiredVEs;

            const withdrawals = await Withdrawal.create(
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
                    idempotencyKey: cleanKey
                }],
                { session }
            );

            const withdrawal = withdrawals[0];

            // Record the wallet deduction in the ledger
            await Transaction.create(
                [{
                    userId,
                    type: "DEBIT",
                    amount: requiredVEs,
                    currency: "VES",
                    balanceBefore,
                    balanceAfter,
                    source: "WITHDRAWAL",
                    referenceId: withdrawal._id,
                    status: "COMPLETED",
                    description: `UPI withdrawal request: ₹${currencyAmount}`,
                    metadata: {
                        method,
                        optionId,
                        withdrawalId: withdrawal._id
                    }
                }],
                { session }
            );

            createdWithdrawal = withdrawal;
            updatedBalance = user.walletBalance;
        });

        return res.status(201).json({
            message: "Withdrawal request created successfully",
            withdrawal: createdWithdrawal,
            walletBalance: updatedBalance
        });

    } catch (error) {
        console.error("Create withdrawal error:", error);

        // Handle simultaneous duplicate requests
        if (error.code === 11000) {
            const existing = await Withdrawal.findOne({
                userId: req.userId,
                idempotencyKey:
                    req.headers["idempotency-key"]?.trim()
            });

            if (existing) {
                return res.status(200).json({
                    message: "Duplicate request. Existing withdrawal returned.",
                    withdrawal: existing
                });
            }
        }

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : "Failed to create withdrawal request"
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
        console.error("Get withdrawal history error:", error);

        return res.status(500).json({
            message: "Failed to fetch withdrawal history"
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
        console.error("Get all withdrawals error:", error);

        return res.status(500).json({
            message: "Failed to fetch withdrawal requests"
        });
    }
};

// ADMIN: Approve withdrawal with transaction reference
const approveWithdrawal = async (req, res) => {
    try {
        const { withdrawalId } = req.params;

        const {
            reviewNote = "",
            transactionReference
        } = req.body || {};

        if (!mongoose.isValidObjectId(withdrawalId)) {
            return res.status(400).json({
                message: "Invalid withdrawal ID"
            });
        }

        if (
            typeof transactionReference !== "string" ||
            !transactionReference.trim() ||
            transactionReference.trim().length > 150
        ) {
            return res.status(400).json({
                message: "A valid transaction reference is required"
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
        console.error("Approve withdrawal error:", error);

        return res.status(500).json({
            message: "Failed to approve withdrawal"
        });
    }
};

// ADMIN: Reject withdrawal request and refund VEs
const rejectWithdrawal = async (req, res) => {
    let session;

    try {
        const { withdrawalId } = req.params;
        const { rejectionReason } = req.body || {};

        if (!mongoose.isValidObjectId(withdrawalId)) {
            return res.status(400).json({
                message: "Invalid withdrawal ID"
            });
        }

        if (
            typeof rejectionReason !== "string" ||
            !rejectionReason.trim() ||
            rejectionReason.trim().length > 500
        ) {
            return res.status(400).json({
                message: "A valid rejection reason is required"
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

            const balanceAfter = user.walletBalance;
            const balanceBefore =
                balanceAfter - withdrawal.requiredVEs;

            // Record the refund in the ledger
            await Transaction.create(
                [{
                    userId: withdrawal.userId,
                    type: "CREDIT",
                    amount: withdrawal.requiredVEs,
                    currency: "VES",
                    balanceBefore,
                    balanceAfter,
                    source: "WITHDRAWAL_REFUND",
                    referenceId: withdrawal._id,
                    status: "COMPLETED",
                    description: `Refund for rejected withdrawal: ${withdrawal._id}`,
                    metadata: {
                        withdrawalId: withdrawal._id,
                        rejectionReason: rejectionReason.trim()
                    },
                    performedBy: req.userId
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
        console.error("Reject withdrawal error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : "Failed to reject withdrawal"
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
