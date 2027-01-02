import { collections } from "../config/database.js";

export const getDonationStatusCounts = async (filter = {}) => {
    const results = await collections.donationRequests.aggregate([
        { $match: filter },
        { $group: { _id: "$status", count: { $sum: 1 } } }
    ]).toArray();

    const counts = { pending: 0, inprogress: 0, done: 0, canceled: 0 };
    for (const result of results) {
        if (Object.hasOwn(counts, result._id)) counts[result._id] = result.count;
    }
    return {
        ...counts,
        total: counts.pending + counts.inprogress + counts.done + counts.canceled
    };
};

export const getFundingSummary = async () => {
    const results = await collections.fundings.aggregate([
        { $match: { status: "paid", currency: "usd" } },
        { $group: { _id: null, totalAmount: { $sum: "$amount" }, totalContributions: { $sum: 1 } } }
    ]).toArray();

    return {
        totalAmount: results[0]?.totalAmount ?? 0,
        totalContributions: results[0]?.totalContributions ?? 0,
        currency: "usd"
    };
};