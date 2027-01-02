import express from "express";
import { collections } from "../config/database.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { validateDonationRequest } from "../utils/donationValidation.js";

const router = express.Router();

router.post("/", verifyToken, verifyUser, verifyActiveUser, verifyRole("donor", "admin"), async (req, res, next) => {
    try {
        const validationError = validateDonationRequest(req.body);
        if (validationError) return res.status(400).json({ success: false, message: validationError });
        const { recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime, requestMessage } = req.body;
        const now = new Date();
        const donationRequest = {
            requesterId: req.currentUser._id,
            requesterName: req.currentUser.name,
            requesterEmail: req.currentUser.email,
            recipientName: recipientName.trim(),
            recipientDistrict,
            recipientUpazila,
            hospitalName: hospitalName.trim(),
            fullAddress: fullAddress.trim(),
            bloodGroup,
            donationDate,
            donationTime,
            requestMessage: requestMessage.trim(),
            status: "pending",
            donor: null,
            createdAt: now,
            updatedAt: now
        };
        const result = await collections.donationRequests.insertOne(donationRequest);
        res.set("Cache-Control", "no-store");
        return res.status(201).json({
            success: true,
            message: "Donation request created successfully.",
            data: {
                id: result.insertedId.toString(),
                status: donationRequest.status
            }
        });
    } catch (error) {
        next(error);
    }
});

export default router;