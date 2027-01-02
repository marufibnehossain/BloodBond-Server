import { MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.mongodbUri);
const db = client.db("BloodBond");

export const connectDB = async () => {
    await client.connect();
    await db.command({ ping: 1 });
    console.log("MongoDB connected successfully");
    await collections.users.createIndex({ createdAt: -1, _id: -1 });
    await collections.users.createIndex({ status: 1, createdAt: -1, _id: -1 });
    await collections.donationRequests.createIndex({ requesterId: 1, createdAt: -1, _id: -1 });
    await collections.donationRequests.createIndex({ requesterId: 1, status: 1, createdAt: -1, _id: -1 });
    await collections.donationRequests.createIndex({ status: 1, createdAt: -1, _id: -1 });
    await collections.donationRequests.createIndex({ createdAt: -1, _id: -1 });
    await collections.users.createIndex({ role: 1, status: 1, bloodGroup: 1, district: 1, upazila: 1, name: 1, _id: 1 });
    await collections.fundings.createIndex({ stripeSessionId: 1 }, { unique: true });
    await collections.fundings.createIndex({ createdAt: -1, _id: -1 });
};

export const collections = {
    users: db.collection("user"),
    donationRequests: db.collection("donationRequests"),
    fundings: db.collection("fundings")
};

export { client, db };