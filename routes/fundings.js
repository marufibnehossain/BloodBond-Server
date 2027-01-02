import express from "express";
import { collections } from "../config/database.js";
import { stripe } from "../config/stripe.js";
import { env } from "../config/env.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { verifyUser } from "../middlewares/verifyUser.js";
import { verifyActiveUser } from "../middlewares/verifyActiveUser.js";
import { FUNDING_CURRENCY, MIN_FUNDING_AMOUNT, MAX_FUNDING_AMOUNT } from "../constants/funding.js";

const router = express.Router();

router.get("/", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const page = Number(req.query.page ?? 1);
        const limit = Number(req.query.limit ?? 10);
        if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return res.status(400).json({ success: false, message: "Invalid pagination parameters." });
        const filter = { status: "paid", currency: FUNDING_CURRENCY };
        const projection = { contributorName: 1, amount: 1, currency: 1, createdAt: 1 };
        const [fundings, summary] = await Promise.all([
            collections.fundings.find(filter, { projection }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
            collections.fundings.aggregate([
                { $match: filter },
                { $group: { _id: null, totalAmount: { $sum: "$amount" }, totalContributions: { $sum: 1 } } }
            ]).toArray()
        ]);
        const totals = summary[0] ?? { totalAmount: 0, totalContributions: 0 };
        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            success: true,
            data: {
                fundings: fundings.map(({ _id, ...funding }) => ({ id: _id.toString(), ...funding })),
                summary: { totalAmount: totals.totalAmount, totalContributions: totals.totalContributions, currency: FUNDING_CURRENCY },
                pagination: { page, limit, totalItems: totals.totalContributions, totalPages: Math.ceil(totals.totalContributions / limit) }
            }
        });
    } catch (error) {
        next(error);
    }
});

router.post("/checkout", verifyToken, verifyUser, verifyActiveUser, async (req, res, next) => {
    try {
        const { amount } = req.body ?? {};
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) || Object.keys(req.body).length !== 1 || !Number.isSafeInteger(amount) || amount < MIN_FUNDING_AMOUNT || amount > MAX_FUNDING_AMOUNT) return res.status(400).json({ success: false, message: "Contribution amount must be between $1 and $1,000." });
        const session = await stripe.checkout.sessions.create({
            mode: "payment",
            allowed_payment_method_types: ["card"],
            customer_email: req.currentUser.email,
            client_reference_id: req.currentUser._id.toString(),
            line_items: [{
                price_data: {
                    currency: FUNDING_CURRENCY,
                    product_data: { name: "BloodBond Contribution", description: "Support the BloodBond blood donation community." },
                    unit_amount: amount
                },
                quantity: 1
            }],
            metadata: {
                project: "bloodbond",
                contributorId: req.currentUser._id.toString(),
                contributorName: req.currentUser.name
            },
            success_url: `${env.clientUrl}/funding/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env.clientUrl}/funding/cancel`
        });
        if (!session.url) return res.status(502).json({ success: false, message: "Unable to initialize payment." });
        res.set("Cache-Control", "no-store");
        return res.status(201).json({ success: true, data: { checkoutUrl: session.url } });
    } catch (error) {
        next(error);
    }
});

router.get("/payment-status", verifyToken, verifyUser, async (req, res, next) => {
    try {
        const { sessionId } = req.query;
        if (typeof sessionId !== "string" || !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId) || sessionId.length > 255) return res.status(400).json({ success: false, message: "Invalid payment session." });
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.metadata?.project !== "bloodbond" || session.metadata?.contributorId !== req.currentUser._id.toString()) return res.status(404).json({ success: false, message: "Payment session was not found." });
        const funding = await collections.fundings.findOne({ stripeSessionId: session.id, status: "paid" });
        const status = funding ? "confirmed" : session.status === "expired" ? "expired" : session.payment_status === "paid" ? "processing" : "unpaid";
        res.set("Cache-Control", "no-store");
        return res.status(200).json({
            success: true,
            data: {
                status,
                amount: funding?.amount ?? session.amount_total,
                currency: session.currency,
                contributorName: funding?.contributorName ?? session.metadata.contributorName
            }
        });
    } catch (error) {
        if (error.code === "resource_missing") return res.status(404).json({ success: false, message: "Payment session was not found." });
        next(error);
    }
});

export default router;