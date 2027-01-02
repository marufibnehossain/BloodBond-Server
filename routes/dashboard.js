import express from "express";
import { collections } from "../config/database.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { getDonationStatusCounts, getFundingSummary } from "../utils/dashboard.js";
import { ANALYTICS_PERIODS, getDonationAnalytics } from "../utils/donationAnalytics.js";

const router = express.Router();

router.use(verifyToken, verifyUser);

router.get("/stats", async (req, res, next) => {
    try {
        const user = req.currentUser;
        if (user.role === "donor") {
            const donationRequests = await getDonationStatusCounts({ requesterId: user._id });
            res.set("Cache-Control", "no-store");
            return res.status(200).json({
                success: true,
                data: { scope: "personal", donationRequests }
            });
        }
        if (user.status !== "active") return res.status(403).json({ success: false, message: "Your account is blocked from accessing management statistics." });
        if (!["admin", "volunteer"].includes(user.role)) return res.status(403).json({ success: false, message: "Access denied." });

        const [totalDonors, donationRequests, funding] = await Promise.all([
            collections.users.countDocuments({ role: "donor" }),
            getDonationStatusCounts(),
            getFundingSummary()
        ]);
        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            success: true,
            data: { scope: "management", totalDonors, donationRequests, funding }
        });
    } catch (error) {
        next(error);
    }
});

router.get("/donation-analytics", verifyActiveUser, verifyRole("admin", "volunteer"), async (req, res, next) => {
    try {
        const period = req.query.period ?? "weekly";
        if (typeof period !== "string" || !ANALYTICS_PERIODS.includes(period)) return res.status(400).json({ success: false, message: "Invalid analytics period." });
        const analytics = await getDonationAnalytics(period);
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, data: analytics });
    } catch (error) {
        next(error);
    }
});

export default router;