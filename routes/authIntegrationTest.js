import express from "express";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";

const router = express.Router();

const sendResponse = (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            name: req.currentUser.name,
            role: req.currentUser.role,
            status: req.currentUser.status
        }
    });
};

router.use(verifyToken, verifyUser);
router.get("/profile", sendResponse);
router.get("/admin", verifyActiveUser, verifyRole("admin"), sendResponse);
router.get("/management", verifyActiveUser, verifyRole("admin", "volunteer"), sendResponse);
router.get("/create-request", verifyActiveUser, verifyRole("donor", "admin"), sendResponse);
router.get("/active", verifyActiveUser, sendResponse);

export default router;