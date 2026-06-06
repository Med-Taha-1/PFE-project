const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");
const session = require("express-session");
const passport = require("passport");

dotenv.config();

// ============== GLOBAL ASYNC ERROR HANDLERS ==============
// Without these, any unhandled promise rejection (e.g. nodemailer SMTP
// auth failures, MinIO stream errors) will terminate the Node process
// in Node 16+, taking down the whole server.
process.on("unhandledRejection", (reason) => {
  console.error("⚠️  UNHANDLED PROMISE REJECTION:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("⚠️  UNCAUGHT EXCEPTION:", err);
});

// 🔍 REQUIRED ENV VARIABLES
const requiredEnvVars = [
  "MONGO_URI",
  "JWT_SECRET",
  "MINIO_ENDPOINT",
  "MINIO_ACCESS_KEY",
  "MINIO_SECRET_KEY",
  "MINIO_BUCKET_NAME",
  "EMAIL_USER",
  "EMAIL_PASS",
  "BASE_URL",
  "FRONTEND_URL",
  "SESSION_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET"
];

const missingVars = requiredEnvVars.filter(
  (v) => !process.env[v]
);

if (missingVars.length > 0) {
  console.error("❌ MISSING ENV VARIABLES:");
  missingVars.forEach((v) => console.error(" - " + v));
  process.exit(1);
}

console.log("✅ All required environment variables are set");

// DB
connectDB();

// MinIO
const { initMinIO } = require("./config/minio");
initMinIO();

// Passport
require("./config/passport");

const app = express();

// ================= SECURITY =================
// Allow images / static resources to be loaded cross-origin (the SPA on
// localhost:5173/5174 needs to embed <img> tags pointing at this API).
// Default helmet sets Cross-Origin-Resource-Policy: same-origin which
// breaks cross-origin <img> loads.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// ================= CORS =================
// Accept multiple frontend origins (Vite picks 5174 if 5173 is busy).
const allowedOrigins = (
  process.env.FRONTEND_URL ||
  "http://localhost:5173,http://localhost:5174,capacitor://localhost"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin tools (no Origin header) and any whitelisted origin
      // For development, allow all origins to support mobile testing
      if (isDev) {
        return cb(null, true);
      }
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// ================= RATE LIMIT =================
const isDev = process.env.NODE_ENV === "development" || !process.env.NODE_ENV;

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 100,
  message: "Too many requests. Please try again later.",
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 200 : 10,
  message: "Too many login attempts. Please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isDev
});

// ================= BODY =================
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ================= SESSION =================
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

app.use(passport.initialize());
app.use(passport.session());

// ================= GLOBAL API LIMIT =================
app.use("/api/", generalLimiter);

// ================= STATIC =================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================= HEALTH =================
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "API running",
    time: new Date().toISOString()
  });
});

// ================= REQUEST LOGGING (DEBUG) =================
app.use((req, res, next) => {
  console.log(`📨 [${new Date().toISOString()}] ${req.method} ${req.path} | Origin: ${req.headers.origin || 'none'}`);
  next();
});

// ================= ROUTES =================
console.log("Loading routes...");

app.use("/api/auth", authLimiter, require("./routes/authRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/pharmacies", require("./routes/pharmacyRoutes"));
app.use("/api/medicaments", require("./routes/medicamentRoutes"));
app.use("/api/stock", require("./routes/stockRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/parashops", require("./routes/paraShopRoutes"));
app.use("/api/paraproducts", require("./routes/paraProductRoutes"));
app.use("/api/parastock", require("./routes/paraStockRoutes"));
app.use("/api/paraorders", require("./routes/paraOrderRoutes"));
app.use("/api/chatbot", require("./routes/chatbotRoutes"));
app.use("/api/oauth", require("./routes/oauthRoutes"));
console.log("✅ Routes loaded");

// ================= ROOT =================
app.get("/", (req, res) => {
  res.json({
    message: "API running",
    endpoints: "/api"
  });
});

// ================= EMAIL VERIFY =================
app.get("/verify-email/:token", async (req, res) => {
  try {
    const User = require("./models/User");
    const { token } = req.params;

    const user = await User.findOne({ verificationToken: token });

    if (!user)
      return res.status(400).json({ message: "Invalid token" });

    if (user.isVerified)
      return res.status(400).json({ message: "Already verified" });

    user.isVerified = true;
    user.verificationToken = undefined;

    await user.save();

    res.json({ message: "Email verified successfully" });
  } catch (err) {
    res.status(500).json({ message: "Verification error" });
  }
});

// ================= 404 =================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl
  });
});

// ================= ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error("Server error on", req.method, req.originalUrl, "→", err);

  // Multer (file upload) errors: usually "File too large", "Unexpected field", etc.
  if (err && err.name === "MulterError") {
    return res.status(400).json({ success: false, message: err.message });
  }

  // File-filter rejections from our upload middleware (bad mime type, etc.)
  // these are plain Error instances thrown from the fileFilter callback.
  if (
    err &&
    typeof err.message === "string" &&
    /allowed|MIME|file size|exceeds/i.test(err.message)
  ) {
    return res.status(400).json({ success: false, message: err.message });
  }

  // Mongoose validation / cast errors
  if (err && (err.name === "ValidationError" || err.name === "CastError")) {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err && err.code === 11000) {
    return res.status(409).json({ success: false, message: "Duplicate value." });
  }

  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : "Server error"
  });
});

// ================= SOCKET =================
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true
  }
});

app.io = io;

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// ================= START =================
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Allowed frontend origins: ${allowedOrigins.join(", ")}`);
  console.log(`🔌 Socket.io ready`);
});