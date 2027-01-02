import { BLOOD_GROUPS } from "../constants/user.js";
import { DONATION_REQUEST_FIELDS } from "../constants/donation.js";
import { isValidLocation } from "./locations.js";
import { isValidDonationDateTime } from "./donationDate.js";

const isValidText = (value, min, max) => typeof value === "string" && value.trim().length >= min && value.trim().length <= max;

export const validateDonationRequest = (body) => {
    if (!body || typeof body !== "object" || Array.isArray(body)) return "Invalid donation request.";
    if (Object.keys(body).some(key => !DONATION_REQUEST_FIELDS.includes(key))) return "The request contains unauthorized fields.";
    if (!isValidText(body.recipientName, 2, 80)) return "Recipient name must contain 2 to 80 characters.";
    if (typeof body.recipientDistrict !== "string" || typeof body.recipientUpazila !== "string" || !isValidLocation(body.recipientDistrict, body.recipientUpazila)) return "Select a valid recipient district and upazila.";
    if (!isValidText(body.hospitalName, 2, 150)) return "Hospital name must contain 2 to 150 characters.";
    if (!isValidText(body.fullAddress, 5, 300)) return "Full address must contain 5 to 300 characters.";
    if (!BLOOD_GROUPS.includes(body.bloodGroup)) return "Select a valid blood group.";
    if (!isValidDonationDateTime(body.donationDate, body.donationTime)) return "Select a valid future donation date and time.";
    if (!isValidText(body.requestMessage, 10, 1000)) return "Request message must contain 10 to 1000 characters.";
    return null;
};