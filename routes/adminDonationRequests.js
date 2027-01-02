import express from "express";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { getDonationPagination, getPaginatedDonationRequests } from "../utils/donationPagination.js";

const router = express.Router();

router.get("/", verifyToken, verifyUser, verifyActiveUser, verifyRole("admin", "volunteer"), async (req, res, next) => {
    try {
        const pagination = getDonationPagination(req.query);
        if (!pagination) return res.status(400).json({ success: false, message: "Invalid pagination or status filter." });
        const { page, limit, status } = pagination;
        const filter = status === "all" ? {} : { status };
        const data = await getPaginatedDonationRequests(filter, page, limit);
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
});

export default router;