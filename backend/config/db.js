import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("DB CONNECTED");
  } catch (err) {
    console.error("DB CONNECTION FAILED:", err.message);
    process.exit(1);
  }
};
