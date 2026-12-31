import express from "express";
import { verifyToken } from "../middlewares/verifyToken.js";

const router = express.Router();

router.get("/", verifyToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: "JWT verification successful.",
        data: {
            userId: req.user.sub,
            issuer: req.user.iss,
            audience: req.user.aud,
            issuedAt: req.user.iat,
            expiresAt: req.user.exp
        }
    });
});

export default router;