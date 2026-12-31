import { USER_ROLES } from "../constants/user.js";

export const verifyRole = (...allowedRoles) => {
    if (!allowedRoles.length || allowedRoles.some(role => !USER_ROLES.includes(role))) {
        throw new Error("Invalid role configuration.");
    }

    return (req, res, next) => {
        if (!req.currentUser) {
            return res.status(401).json({ success: false, message: "Authentication is required." });
        }
        if (!allowedRoles.includes(req.currentUser.role)) {
            return res.status(403).json({ success: false, message: "You do not have permission to perform this action." });
        }
        next();
    };
};