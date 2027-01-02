import express from "express";
import { collections } from "../config/database.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { verifyRole } from "../middlewares/verifyRole.js";
import { validateDonationRequest } from "../utils/donationValidation.js";
import { ObjectId } from "mongodb";
import { formatDonationRequest, canManageAllRequests, isRequestOwner } from "../utils/donationRequest.js";
import { getDonationPagination, getPaginatedDonationRequests } from "../utils/donationPagination.js";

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

router.get("/my-requests", verifyToken, verifyUser, verifyRole("donor"), async (req, res, next) => {
    try {
        const pagination = getDonationPagination(req.query);
        if (!pagination) return res.status(400).json({ success: false, message: "Invalid pagination or status filter." });
        const { page, limit, status } = pagination;
        const filter = { requesterId: req.currentUser._id };
        if (status !== "all") filter.status = status;
        const data = await getPaginatedDonationRequests(filter, page, limit);
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
});

router.get("/:id", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid donation request ID." });
        const request = await collections.donationRequests.findOne({ _id: new ObjectId(id) });
        if (!request) return res.status(404).json({ success: false, message: "Donation request was not found." });
        const isOwner = isRequestOwner(request, req.currentUser);
        const isManager = canManageAllRequests(req.currentUser);
        const isAssignedDonor = request.donor?.id.toString() === req.currentUser._id.toString();
        if (!isOwner && !isManager && !isAssignedDonor && request.status !== "pending") return res.status(403).json({ success: false, message: "You cannot access this donation request." });
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, data: formatDonationRequest(request, isOwner || isManager) });
    } catch (error) {
        next(error);
    }
});

router.patch("/:id", verifyToken, verifyUser, verifyRole("donor", "admin"), async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid donation request ID." });
        const validationError = validateDonationRequest(req.body);
        if (validationError) return res.status(400).json({ success: false, message: validationError });
        const isAdmin = req.currentUser.role === "admin";
        if (isAdmin && req.currentUser.status !== "active") return res.status(403).json({ success: false, message: "Your account cannot manage donation requests." });
        const filter = { _id: new ObjectId(id) };
        if (!isAdmin) filter.requesterId = req.currentUser._id;
        const existingRequest = await collections.donationRequests.findOne(filter);
        if (!existingRequest) return res.status(404).json({ success: false, message: "Donation request was not found or is not accessible." });
        if (existingRequest.status !== "pending") return res.status(409).json({ success: false, message: "Only pending donation requests can be edited." });
        const { recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime, requestMessage } = req.body;
        const updatedRequest = await collections.donationRequests.findOneAndUpdate(
            { ...filter, status: "pending" },
            {
                $set: {
                    recipientName: recipientName.trim(),
                    recipientDistrict,
                    recipientUpazila,
                    hospitalName: hospitalName.trim(),
                    fullAddress: fullAddress.trim(),
                    bloodGroup,
                    donationDate,
                    donationTime,
                    requestMessage: requestMessage.trim(),
                    updatedAt: new Date()
                }
            },
            { returnDocument: "after" }
        );
        if (!updatedRequest) return res.status(409).json({ success: false, message: "The donation request has changed. Refresh and try again." });
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, message: "Donation request updated successfully.", data: formatDonationRequest(updatedRequest) });
    } catch (error) {
        next(error);
    }
});

router.delete("/:id", verifyToken, verifyUser, verifyRole("donor", "admin"), async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid donation request ID." });
        const isAdmin = req.currentUser.role === "admin";
        if (isAdmin && req.currentUser.status !== "active") return res.status(403).json({ success: false, message: "Your account cannot manage donation requests." });
        const filter = { _id: new ObjectId(id) };
        if (!isAdmin) filter.requesterId = req.currentUser._id;
        const result = await collections.donationRequests.deleteOne({ ...filter, status: { $in: ["pending", "done", "canceled"] } });
        if (!result.deletedCount) {
            const existingRequest = await collections.donationRequests.findOne(filter, { projection: { status: 1 } });
            if (!existingRequest) return res.status(404).json({ success: false, message: "Donation request was not found or is not accessible." });
            return res.status(409).json({ success: false, message: "An in-progress donation request cannot be deleted." });
        }
        return res.status(200).json({ success: true, message: "Donation request deleted successfully.", data: { id } });
    } catch (error) {
        next(error);
    }
});

router.patch("/:id/status", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body ?? {};
        if (!ObjectId.isValid(id)) return res.status(400).json({ success: false, message: "Invalid donation request ID." });
        if (!["done", "canceled"].includes(status) || Object.keys(req.body ?? {}).length !== 1) return res.status(400).json({ success: false, message: "Invalid donation status update." });
        const filter = { _id: new ObjectId(id) };
        if (!canManageAllRequests(req.currentUser)) {
            if (req.currentUser.role !== "donor") return res.status(403).json({ success: false, message: "You cannot manage donation statuses." });
            filter.requesterId = req.currentUser._id;
        }
        const updatedRequest = await collections.donationRequests.findOneAndUpdate(
            { ...filter, status: "inprogress", "donor.id": { $exists: true, $ne: null } },
            { $set: { status, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
        if (!updatedRequest) {
            const existingRequest = await collections.donationRequests.findOne(filter, { projection: { status: 1 } });
            if (!existingRequest) return res.status(404).json({ success: false, message: "Donation request was not found or is not accessible." });
            return res.status(409).json({ success: false, message: "Only in-progress requests with an assigned donor can be completed or canceled." });
        }
        res.set("Cache-Control", "no-store");
        return res.status(200).json({ success: true, message: `Donation request marked as ${status}.`, data: formatDonationRequest(updatedRequest) });
    } catch (error) {
        next(error);
    }
});

export default router;