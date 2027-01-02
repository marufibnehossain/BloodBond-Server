import { MAX_CHAT_MESSAGES, MAX_USER_MESSAGE_LENGTH, MAX_ASSISTANT_MESSAGE_LENGTH } from "../constants/chatbot.js";

export const validateChatbotMessages = body => {
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1) return null;

    const { messages } = body;
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > MAX_CHAT_MESSAGES || messages.length % 2 === 0) return null;

    const validatedMessages = [];
    for (let index = 0; index < messages.length; index++) {
        const message = messages[index];
        const expectedRole = index % 2 === 0 ? "user" : "assistant";
        if (!message || typeof message !== "object" || Array.isArray(message) || Object.keys(message).length !== 2 || message.role !== expectedRole || typeof message.content !== "string") return null;

        const content = message.content.trim();
        const maxLength = expectedRole === "user" ? MAX_USER_MESSAGE_LENGTH : MAX_ASSISTANT_MESSAGE_LENGTH;
        if (!content || content.length > maxLength) return null;
        validatedMessages.push({ role: expectedRole, content });
    }
    return validatedMessages;
};