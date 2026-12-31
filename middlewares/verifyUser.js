import { ObjectId } from "mongodb";
import { collections } from "../config/database.js";
import { USER_ROLES, USER_STATUSES } from "../constants/user.js";

export const verifyUser = async (req, res, next) => {
    const userId = req.user?.sub;

    if (typeof userId !== "string" || !userId.trim()) {
        return res.status(401).json({ success: false, message: "Authentication is required." });
    }

    try {
        const id = ObjectId.isValid(userId) ? new ObjectId(userId) : userId;
        const user = await collections.users.findOne({ _id: id }, {
            projection: { name: 1, email: 1, image: 1, bloodGroup: 1, district: 1, upazila: 1, role: 1, status: 1 }
        });

        if (!user) {
            return res.status(401).json({ success: false, message: "User account was not found." });
        }
        if (!USER_ROLES.includes(user.role) || !USER_STATUSES.includes(user.status)) {
            return res.status(403).json({ success: false, message: "Invalid account permissions." });
        }

        req.currentUser = user;
        next();
    } catch (error) {
        next(error);
    }
};