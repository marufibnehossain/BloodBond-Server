import express from "express";
import { ObjectId } from "mongodb";
import { collections } from "../config/database.js";
import { USER_STATUSES } from "../constants/user.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";

const router = express.Router();

router.use(verifyToken, verifyUser, verifyActiveUser, verifyRole("admin"));

const userProjection = {
    name: 1,
    email: 1,
    image: 1,
    bloodGroup: 1,
    role: 1,
    status: 1,
    createdAt: 1
};

const formatUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image,
    bloodGroup: user.bloodGroup,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt
});

router.get("/", async (req, res, next) => {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        const status = req.query.status ?? "all";

        if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) return res.status(400).json({ success: false, message: "Invalid page number." });
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) return res.status(400).json({ success: false, message: "Invalid page limit." });
        if (status !== "all" && !USER_STATUSES.includes(status)) return res.status(400).json({ success: false, message: "Invalid account status filter." });

        const filter = status === "all" ? {} : { status };
        const skip = (page - 1) * limit;
        const [users, totalItems, totalUsers, activeUsers, blockedUsers] = await Promise.all([
            collections.users.find(filter, { projection: userProjection }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).toArray(),
            collections.users.countDocuments(filter),
            collections.users.countDocuments({}),
            collections.users.countDocuments({ status: "active" }),
            collections.users.countDocuments({ status: "blocked" })
        ]);

        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            success: true,
            data: {
                users: users.map(formatUser),
                pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
                summary: { totalUsers, activeUsers, blockedUsers }
            }
        });
    } catch (error) {
        next(error);
    }
});

router.patch("/:id/status", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body ?? {};

        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
        if (!USER_STATUSES.includes(status) || Object.keys(req.body ?? {}).length !== 1) return res.status(400).json({ success: false, message: "Invalid account status update." });
        if (id.toLowerCase() === req.currentUser._id.toString()) return res.status(403).json({ success: false, message: "You cannot change your own account status." });

        const updatedUser = await collections.users.findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: { status, updatedAt: new Date() } },
            { returnDocument: "after", projection: userProjection }
        );

        if (!updatedUser) return res.status(404).json({ success: false, message: "User was not found." });
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, message: `User ${status === "active" ? "unblocked" : "blocked"} successfully.`, data: formatUser(updatedUser) });
    } catch (error) {
        next(error);
    }
});

router.patch("/:id/role", async (req, res, next) => {
    try {
        const { id } = req.params;
        const { role } = req.body ?? {};

        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid user ID." });
        if (!["volunteer", "admin"].includes(role) || Object.keys(req.body ?? {}).length !== 1) return res.status(400).json({ success: false, message: "Invalid role update." });
        if (id.toLowerCase() === req.currentUser._id.toString()) return res.status(403).json({ success: false, message: "You cannot change your own role." });

        const allowedCurrentRoles = role === "volunteer" ? ["donor"] : ["donor", "volunteer"];
        const updatedUser = await collections.users.findOneAndUpdate(
            { _id: new ObjectId(id), role: { $in: allowedCurrentRoles } },
            { $set: { role, updatedAt: new Date() } },
            { returnDocument: "after", projection: userProjection }
        );

        if (!updatedUser) {
            const existingUser = await collections.users.findOne({ _id: new ObjectId(id) }, { projection: { _id: 1 } });
            if (!existingUser) return res.status(404).json({ success: false, message: "User was not found." });
            return res.status(409).json({ success: false, message: "This role transition is not permitted." });
        }

        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, message: `User promoted to ${role} successfully.`, data: formatUser(updatedUser) });
    } catch (error) {
        next(error);
    }
});

export default router;