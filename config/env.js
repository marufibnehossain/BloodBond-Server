import "dotenv/config";

export const env = {
    port: Number(process.env.PORT || 5000),
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
    nodeEnv: process.env.NODE_ENV || "development",
    mongodbUri: process.env.MONGODB_URI,
    jwksUrl: process.env.JWKS_URL,
    jwtIssuer: process.env.JWT_ISSUER,
    jwtAudience: process.env.JWT_AUDIENCE,
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    geminiApiKey: process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
};

if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not configured.");
}

if (!env.jwksUrl) {
    throw new Error("JWKS_URL is required.");
}
if (!env.jwtIssuer) {
    throw new Error("JWT_ISSUER is required.");
}
if (!env.jwtAudience) {
    throw new Error("JWT_AUDIENCE is required.");
}