import mongoose from "mongoose";

mongoose.set("bufferCommands", false);

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  mongoose.connection.once("connected", () =>
    console.log("Database Connected")
  );

  connectionPromise = mongoose
    .connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB_NAME || "quickshow",
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    })
    .catch((error) => {
      connectionPromise = null;
      console.error("MongoDB connection failed:", error.message);
      throw error;
    });

  return connectionPromise;
};

export default connectDB;
