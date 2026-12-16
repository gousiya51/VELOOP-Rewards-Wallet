

const jwt = require("jsonwebtoken");
const User = require("../data_models/User");

// Verify user login and account status
const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. Please login first."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId)
            .select("_id role isBlocked");

        if (!user) {
            return res.status(401).json({
                message: "User not found. Please login again."
            });
        }

        // Block access for blocked users
        if (user.role !== "ADMIN" && user.isBlocked === true) {
            return res.status(403).json({
                message: "Your account has been blocked. Please contact support."
            });
        }

        req.userId = user._id;
        req.userRole = user.role || "USER";

        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

// Allow only administrators
protect.adminOnly = (req, res, next) => {
    if (req.userRole !== "ADMIN") {
        return res.status(403).json({
            message: "Access denied. Admin only."
        });
    }

    next();
};

module.exports = protect;
