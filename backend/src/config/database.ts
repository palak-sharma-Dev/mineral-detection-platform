import mongoose from "mongoose";
import { config } from "./index";

export async function connectDatabase() {
  if (!config.mongoUri) {
    return;
  }

  mongoose.connection.on("error", () => {
    console.error("MongoDB connection error.");
  });

  try {
    await mongoose.connect(config.mongoUri, {
      autoIndex: true,
    });
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("MongoDB connection failed.");
    throw error;
  }
}
