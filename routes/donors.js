import express from "express";
import { collections } from "../config/database.js";
import { BLOOD_GROUPS } from "../constants/user.js";
import { isValidLocation } from "../utils/locations.js";

const router = express.Router();

router.get("/search", async (req, res, next) => {
    try {
        const { bloodGroup, district, upazila } = req.query;
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 9);
        if (typeof bloodGroup !== "string" || !BLOOD_GROUPS.includes(bloodGroup)) return res.status(400).json({ success: false, message: "Please select a valid blood group." });
        if (typeof district !== "string" || typeof upazila !== "string" || !isValidLocation(district, upazila)) return res.status(400).json({ success: false, message: "Please select a valid district and upazila." });
        if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return res.status(400).json({ success: false, message: "Invalid pagination parameters." });
        const filter = { role: "donor", status: "active", bloodGroup, district, upazila };
        const projection = { _id: 0, name: 1, image: 1, bloodGroup: 1, district: 1, upazila: 1 };
        const [donors, totalItems] = await Promise.all([
            collections.users.find(filter, { projection }).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).toArray(),
            collections.users.countDocuments(filter)
        ]);
        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            success: true,
            data: {
                donors,
                pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
            }
        });
    } catch (error) {
        next(error);
    }
});

export default router;