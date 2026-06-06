const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    console.log("MONGO_URI used:", process.env.MONGO_URI);

    await mongoose.connect(process.env.MONGO_URI, {
      maxPoolSize: 10,
      minPoolSize: 5,
      maxIdleTimeMS: 45000,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      retryWrites: true,
      retryReads: true
    });

    console.log("MongoDB connected");
    console.log("Connected to database:", mongoose.connection.name);

    mongoose.connection.on('disconnected', () => {
      console.warn("⚠️  MongoDB disconnected");
    });

    mongoose.connection.on('error', (err) => {
      console.error("❌ MongoDB connection error:", err.message);
    });

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

module.exports = connectDB;
