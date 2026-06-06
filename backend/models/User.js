const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const crypto   = require("crypto");

const userSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, "Le nom est obligatoire"],
      trim:     true,
    },
    email: {
      type:     String,
      required: [true, "L'email est obligatoire"],
      unique:   true,
      lowercase: true,
    },
    password: {
      type:     String,
      required: [true, "Le mot de passe est obligatoire"],
      minlength: 6,
      select:   false,
    },
    role: {
      type:    String,
      enum:    ["user", "pharmacist", "parashop_manager", "admin"],
      default: "user",
    },

    // ── Pharmacy (pharmacist only) ──────────────────────────────────────────
    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "Pharmacy",
      default: null,
    },

    // ── ParaShop (parashop_manager only) ───────────────────────────────────
    paraShop: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "ParaShop",
      default: null,
    },

    phone:   { type: String },
    address: { type: String },

    // Profile picture (stored in MinIO)
    profileImage: { 
      type: String, 
      default: null 
    },

    // Account status
    isApproved: {
      type:    Boolean,
      default: true,            // auto-approved for "user"; admin can suspend
    },
    isVerified: {
      type:    Boolean,
      default: false,
    },

    // Email verification
    verificationToken: { type: String },

    // Password reset
    resetPasswordToken:  { type: String },
    resetPasswordExpire: { type: Date },

    // Active sessions (for logout & session management)
    activeSessions: [{
      sessionId: String,          // unique ID for each session
      loginTime: { type: Date, default: Date.now },
      expiresAt: Date,
      device: String,             // browser info (optional)
      ipAddress: String,          // IP (optional)
    }],
  },
  { timestamps: true }
);

// ── Hash password before save ─────────────────────────────────────────────────
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// ── Instance method: compare password ────────────────────────────────────────
userSchema.methods.matchPassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// ── Instance method: generate password reset token ───────────────────────────
userSchema.methods.getResetPasswordToken = function () {
  const raw   = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken  = crypto.createHash("sha256").update(raw).digest("hex");
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 min
  return raw;
};

// 🔍 INDEXES FOR PERFORMANCE
userSchema.index({ email: 1, role: 1 });
userSchema.index({ role: 1, isApproved: 1 });
userSchema.index({ createdAt: -1 });
// NOTE: email already has unique: true constraint, so no need for additional index

module.exports = mongoose.model("User", userSchema);