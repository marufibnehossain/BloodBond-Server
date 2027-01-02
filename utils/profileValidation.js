import { BLOOD_GROUPS } from "../constants/user.js";
import { isValidLocation } from "./locations.js";

const PROFILE_FIELDS = ["name", "image", "bloodGroup", "district", "upazila"];

const isValidAvatarUrl = (value) => {
    if (typeof value !== "string" || value.length > 2048) return false;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname === "i.ibb.co" && !url.username && !url.password && !url.port;
    } catch {
        return false;
    }
};

export const validateProfile = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Invalid profile information.";
    if (Object.keys(body).some(key => !PROFILE_FIELDS.includes(key))) return "The request contains fields that cannot be updated.";
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 80) return "Name must contain 2 to 80 characters.";
    if (!isValidAvatarUrl(body.image)) return "A valid profile image is required.";
    if (!BLOOD_GROUPS.includes(body.bloodGroup)) return "Select a valid blood group.";
    if (typeof body.district !== "string" || typeof body.upazila !== "string" || !isValidLocation(body.district, body.upazila)) return "Select a valid district and upazila.";
    return null;
};