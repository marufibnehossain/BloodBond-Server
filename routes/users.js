import express from "express";
import { collections } from "../config/database.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { validateProfile } from "../utils/profileValidation.js";

const router = express.Router();

const profileProjection = {
    name: 1,
    email: 1,
    image: 1,
    bloodGroup: 1,
    district: 1,
    upazila: 1,
    role: 1,
    status: 1,
    createdAt: 1,
    updatedAt: 1
};

const formatProfile = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    image: user.image,
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

router.get("/me/profile", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const user = await collections.users.findOne({ _id: req.currentUser._id }, { projection: profileProjection });
        if (!user) return res.status(404).json({ success: false, message: "User profile was not found." });
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, data: formatProfile(user) });
    } catch (error) {
        next(error);
    }
});

router.patch("/me/profile", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const validationError = validateProfile(req.body);
        if (validationError) return res.status(400).json({ success: false, message: validationError });
        const { name, image, bloodGroup, district, upazila } = req.body;
        const updatedUser = await collections.users.findOneAndUpdate(
            { _id: req.currentUser._id },
            { $set: { name: name.trim(), image, bloodGroup, district, upazila, updatedAt: new Date() } },
            { returnDocument: "after", projection: profileProjection }
        );
        if (!updatedUser) return res.status(404).json({ success: false, message: "User profile was not found." });
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, message: "Profile updated successfully.", data: formatProfile(updatedUser) });
    } catch (error) {
        next(error);
    }
});

export default router;