import { collections } from "../config/database.js";
import { DONATION_STATUSES } from "../constants/donation.js";
import { formatDonationRequest } from "./donationRequest.js";

export const getDonationPagination = (query) => {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);
    const status = query.status ?? "all";
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) return null;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) return null;
    if (status !== "all" && !DONATION_STATUSES.includes(status)) return null;
    return { page, limit, status };
};

export const getPaginatedDonationRequests = async (filter, page, limit) => {
    const [requests, totalItems] = await Promise.all([
        collections.donationRequests.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
        collections.donationRequests.countDocuments(filter)
    ]);
    return {
        requests: requests.map(request => formatDonationRequest(request)),
        pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) }
    };
};