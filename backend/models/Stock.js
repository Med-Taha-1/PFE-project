const mongoose = require("mongoose");

const stockSchema = new mongoose.Schema(
  {
    medicament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicament",
      required: [true, "Medicament is required"]
    },

    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacy",
      required: [true, "Pharmacy is required"]
    },

    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [0, "Quantity cannot be negative"],
      default: 0
    },

    // Price can vary per pharmacy
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"]
    },

    // Alert when stock drops to or below this number
    lowStockThreshold: {
      type: Number,
      default: 10
    },

    // Expiry date of this batch
    expiryDate: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// 🔍 INDEXES FOR PERFORMANCE
// One stock entry per medicament per pharmacy
stockSchema.index({ medicament: 1, pharmacy: 1 }, { unique: true });

// Common queries
stockSchema.index({ pharmacy: 1, quantity: 1 });
stockSchema.index({ pharmacy: 1, expiryDate: 1 });
stockSchema.index({ quantity: 1, lowStockThreshold: 1 });
stockSchema.index({ createdAt: -1 });


// Virtual: is this medicament available in this pharmacy?
stockSchema.virtual("isAvailable").get(function () {
  return this.quantity > 0;
});

// Virtual: is stock running low?
stockSchema.virtual("isLowStock").get(function () {
  return this.quantity > 0 && this.quantity <= this.lowStockThreshold;
});

// Virtual: is this batch expired?
stockSchema.virtual("isExpired").get(function () {
  if (!this.expiryDate) return false;
  return new Date() > this.expiryDate;
});

stockSchema.set("toJSON", { virtuals: true });
stockSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Stock", stockSchema);