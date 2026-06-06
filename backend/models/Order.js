const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  medicament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Medicament",
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"]
  },
  price: {
    type: Number,
    required: true
  }
});

// Each status change is recorded with a timestamp and optional note
const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ["pending", "approved", "refused", "in_transit", "delivered", "cancelled"]
  },
  changedAt: {
    type: Date,
    default: Date.now
  },
  note: {
    type: String,
    default: null
  }
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacy",
      required: true
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Order must have at least one item"
      }
    },

    totalPrice: {
      type: Number,
      required: true
    },

    status: {
      type: String,
      enum: ["pending", "approved", "refused", "in_transit", "delivered", "cancelled"],
      default: "pending"
    },

    // Full history of every status change
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },

    deliveryAddress: {
      type: String,
      required: [true, "Delivery address is required"]
    },

    customerNote: {
      type: String,
      default: null,
      maxlength: [500, "Note cannot exceed 500 characters"]
    },

    // ✅ CORRIGÉ: ordonnance as string (MinIO path) or null
    ordonnance: {
      type: String,
      default: null
    },

    refusalReason: {
      type: String,
      default: null
    },

    // Estimated delivery time set by pharmacist when dispatching
    estimatedDelivery: {
      type: Date,
      default: null
    },

    approvedAt:  { type: Date, default: null },
    refusedAt:   { type: Date, default: null },
    inTransitAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null }
  },
  { timestamps: true }
);

// 🔍 INDEXES FOR PERFORMANCE
orderSchema.index({ user: 1, status: 1, createdAt: -1 });
orderSchema.index({ pharmacy: 1, status: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

// Helper method to push a status change into history
orderSchema.methods.pushStatus = function (status, note = null) {
  this.status = status;
  this.statusHistory.push({ status, note, changedAt: new Date() });
};

module.exports = mongoose.model("Order", orderSchema);