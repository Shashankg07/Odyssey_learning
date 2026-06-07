import mongoose from "mongoose";
import { env, isProduction } from "./env.js";

export async function connectDb(uri = env.mongoUri) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: isProduction ? 10_000 : 5_000
  });
  return mongoose.connection;
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
