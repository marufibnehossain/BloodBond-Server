export const verifyActiveUser = (req, res, next) => {
    if (!req.currentUser) {
        return res.status(401).json({ success: false, message: "Authentication is required." });
    }
    if (req.currentUser.status !== "active") {
        return res.status(403).json({ success: false, message: "Your account is blocked from performing this action." });
    }
    next();
};