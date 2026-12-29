import "dotenv/config";

export const env = {
    port: Number(process.env.PORT || 5000),
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
    nodeEnv: process.env.NODE_ENV || "development",
    mongodbUri: process.env.MONGODB_URI
};

if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not configured.");
}