import express from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { CHATBOT_SYSTEM_PROMPT, MAX_ASSISTANT_MESSAGE_LENGTH } from "../constants/chatbot.js";
import { validateChatbotMessages } from "../utils/chatbotValidation.js";

const router = express.Router();

const chatbotLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many chatbot requests. Please try again in a few minutes." }
});

const globalChatbotLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 60,
    keyGenerator: () => "bloodbond-chatbot",
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "The assistant has reached its temporary usage limit. Please try again later." }
});

router.post("/", chatbotLimiter, globalChatbotLimiter, async (req, res) => {
    res.set("Cache-Control", "no-store");

    const messages = validateChatbotMessages(req.body);
    if (!messages) return res.status(400).json({ success: false, message: "Invalid conversation messages." });
    if (!env.geminiApiKey) return res.status(503).json({ success: false, message: "The assistant is temporarily unavailable." });

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": env.geminiApiKey
            },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{ text: CHATBOT_SYSTEM_PROMPT }]
                },
                contents: messages.map(message => ({
                    role: message.role === "assistant" ? "model" : "user",
                    parts: [{ text: message.content }]
                })),
                generationConfig: {
                    temperature: 0.4,
                    maxOutputTokens: 1024
                }
            }),
            signal: AbortSignal.timeout(30000)
        });

        if (response.status === 429) return res.status(429).json({ success: false, message: "The AI service has reached its usage limit. Please try again later." });
        if (!response.ok) {
            console.error("Gemini request failed:", response.status);
            return res.status(502).json({ success: false, message: "The assistant is temporarily unavailable. Please try again later." });
        }

        const result = await response.json();
        const reply = result.candidates?.[0]?.content?.parts?.filter(part => !part.thought && typeof part.text === "string").map(part => part.text).join("\n").trim();
        if (!reply) return res.status(422).json({ success: false, message: "The assistant could not answer that question. Please try rephrasing it." });

        return res.status(200).json({
            success: true,
            data: { reply: reply.slice(0, MAX_ASSISTANT_MESSAGE_LENGTH) }
        });
    } catch (error) {
        if (error.name === "TimeoutError" || error.name === "AbortError") return res.status(504).json({ success: false, message: "The assistant took too long to respond. Please try again." });
        console.error("Chatbot request failed:", error.name);
        return res.status(502).json({ success: false, message: "Unable to connect to the assistant. Please try again later." });
    }
});

export default router;