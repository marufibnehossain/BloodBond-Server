import { Router } from "express";
import { db } from "../config/database.js";

const router = Router();

router.get("/", async (req, res) => {
    try {
        await db.command({ ping: 1 });
        res.status(200).json({
            success: true,
            message: "BloodBond server is running",
            data: {
                status: "healthy",
                database: "connected",
                timestamp: new Date().toISOString()
            }
        });
    } catch {
        res.status(503).json({
            success: false,
            message: "Database connection is unavailable.",
            data: {
                status: "unhealthy",
                database: "unavailable"
            }
        });
    }
});

export default router;