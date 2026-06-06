const mongoose = require("mongoose");

const pendingVerificationSchema = new mongoose.Schema(
  {
    // User data
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    phone: { type: String },
    address: { type: String },
    role: {
      type: String,
      enum: ["user", "pharmacist", "parashop_manager"],
      default: "user",
    },

    // Pharmacy draft data (only used for pharmacist)
    pharmacyName:    { type: String },
    pharmacyAddress: { type: String },
    pharmacyPhone:   { type: String },

    // ParaShop draft data (only used for parashop_manager)
    parashopName:    { type: String },
    parashopAddress: { type: String },
    parashopPhone:   { type: String },

    // Verification token
    verificationToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    
    // Expiry (tokens expire after 24 hours)
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // Auto-delete expired documents
    },
  },
  { timestamps: true }
);

// Note: password is stored in plaintext on the PendingVerification doc
// (transient, auto-deletes after 24h). It is hashed by the User model's
// pre("save") hook when the User is created on email verification.

module.exports = mongoose.model("PendingVerification", pendingVerificationSchema);
