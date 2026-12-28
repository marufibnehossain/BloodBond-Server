import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import healthRoutes from "./routes/health.js";
import { notFound } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.disable("x-powered-by");
app.use(cors({
    origin: env.clientUrl,
    credentials: true
}));
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to the BloodBond API"
    });
});

app.use("/health", healthRoutes);
app.use(notFound);
app.use(errorHandler);

app.listen(env.port, "0.0.0.0", () => {
    console.log(`BloodBond server is running on port ${env.port}`);
});