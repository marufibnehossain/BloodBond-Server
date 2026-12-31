import { createRemoteJWKSet, jwtVerify, errors } from "jose";
import { env } from "../config/env.js";

const JWKS = createRemoteJWKSet(new URL(env.jwksUrl));

export const verifyToken = async (req, res, next) => {
    const authorization = req.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({ success: false, message: "Authentication token is required." });
    }

    try {
        const { payload } = await jwtVerify(match[1], JWKS, {
            issuer: env.jwtIssuer,
            audience: env.jwtAudience,
            algorithms: ["EdDSA"],
            requiredClaims: ["sub", "iat", "exp"]
        });

        if (typeof payload.sub !== "string" || !payload.sub.trim()) {
            return res.status(401).json({ success: false, message: "Invalid token identity." });
        }

        req.user = payload;
        next();
    } catch (error) {
        if (error instanceof errors.JWTExpired) {
            return res.status(401).json({ success: false, message: "Authentication token has expired." });
        }
        if (error instanceof errors.JOSEError && !(error instanceof errors.JWKSTimeout)) {
            return res.status(401).json({ success: false, message: "Invalid authentication token." });
        }
        console.error("JWT verification failed:", error instanceof Error ? error.name : "Unknown error");
        return res.status(503).json({ success: false, message: "Authentication service is temporarily unavailable." });
    }
};