import express from "express";
import { ObjectId } from "mongodb";
import { stripe } from "../config/stripe.js";
import { env } from "../config/env.js";
import { collections } from "../config/database.js";
import { FUNDING_CURRENCY, MIN_FUNDING_AMOUNT, MAX_FUNDING_AMOUNT } from "../constants/funding.js";

const router = express.Router();

router.post("/", express.raw({ type: "application/json" }), async (req, res) => {
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
    } catch (error) {
        return res.status(400).json({ success: false, message: "Invalid webhook signature." });
    }

    if (!["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type)) return res.status(200).json({ received: true });

    try {
        const session = event.data.object;
        if (session.metadata?.project !== "bloodbond" || session.mode !== "payment" || session.payment_status !== "paid") return res.status(200).json({ received: true });
        const { contributorId, contributorName } = session.metadata;
        const amount = session.amount_total;
        if (!ObjectId.isValid(contributorId) || typeof contributorName !== "string" || !contributorName.trim() || session.client_reference_id !== contributorId || session.currency !== FUNDING_CURRENCY || !Number.isSafeInteger(amount) || amount < MIN_FUNDING_AMOUNT || amount > MAX_FUNDING_AMOUNT || typeof session.payment_intent !== "string") {
            console.error("Invalid BloodBond payment session:", session.id);
            return res.status(400).json({ success: false, message: "Invalid payment session data." });
        }
        await collections.fundings.updateOne(
            { stripeSessionId: session.id },
            {
                $setOnInsert: {
                    contributorId: new ObjectId(contributorId),
                    contributorName,
                    amount,
                    currency: session.currency,
                    stripeSessionId: session.id,
                    paymentIntentId: session.payment_intent,
                    status: "paid",
                    createdAt: new Date(event.created * 1000)
                }
            },
            { upsert: true }
        );
        return res.status(200).json({ received: true });
    } catch (error) {
        if (error.code === 11000) return res.status(200).json({ received: true });
        console.error("Stripe webhook processing failed:", error);
        return res.status(500).json({ success: false, message: "Unable to process payment." });
    }
});

export default router;