import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { connectDB } from "./config/database.js";
import healthRoutes from "./routes/health.js";
import { notFound } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import userRoutes from "./routes/users.js";
import adminUserRoutes from "./routes/adminUsers.js";
import donationRequestRoutes from "./routes/donationRequests.js";
import adminDonationRequestRoutes from "./routes/adminDonationRequests.js";
import donorRoutes from "./routes/donors.js";
import fundingRoutes from "./routes/fundings.js";
import stripeWebhookRoutes from "./routes/stripeWebhook.js";
import dashboardRoutes from "./routes/dashboard.js";
import chatbotRoutes from "./routes/chatbot.js";

const app = express();
if (env.nodeEnv === "production") app.set("trust proxy", 1);

app.disable("x-powered-by");
app.use(cors({
    origin: env.clientUrl,
    credentials: true
}));
app.use("/webhooks/stripe", stripeWebhookRoutes);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to the BloodBond API"
    });
});

app.use("/health", healthRoutes);
app.use("/users", userRoutes);
app.use("/admin/users", adminUserRoutes);
app.use("/donation-requests", donationRequestRoutes);
app.use("/admin/donation-requests", adminDonationRequestRoutes);
app.use("/donors", donorRoutes);
app.use("/fundings", fundingRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/chatbot", chatbotRoutes);
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();
        app.listen(env.port, "0.0.0.0", () => {
            console.log(`BloodBond server is running on port ${env.port}`);
        });
    } catch (error) {
        console.error("Failed to start BloodBond server:", error);
        process.exit(1);
    }
};

startServer();