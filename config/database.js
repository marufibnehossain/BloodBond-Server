import { MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.mongodbUri);
const db = client.db("BloodBond");

export const connectDB = async () => {
    await client.connect();
    await db.command({ ping: 1 });
    console.log("MongoDB connected successfully");
};

export const collections = {
    users: db.collection("user"),
    donationRequests: db.collection("donationRequests"),
    fundings: db.collection("fundings")
};

export { client, db };