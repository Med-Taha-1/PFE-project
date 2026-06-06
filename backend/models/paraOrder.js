const mongoose = require("mongoose");

const paraOrderSchema = new mongoose.Schema(
  {
    user: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
    },
    paraShop: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "ParaShop",
      required: true,
    },
    items: [
      {
        product: {
          type:     mongoose.Schema.Types.ObjectId,
          ref:      "ParaProduct",
          required: true,
        },
        quantity: { type: Number, required: true, min: 1 },
        price:    { type: Number, required: true }, // snapshot au moment de la commande
      },
    ],
    totalPrice: { type: Number, required: true },
    status: {
      type:    String,
      enum:    ["pending", "approved", "refused", "in_transit", "delivered", "cancelled"],
      default: "pending",
    },
    statusHistory: [
      {
        status:    { type: String },
        changedAt: { type: Date, default: Date.now },
        note:      { type: String },
      },
    ],
    deliveryAddress: { type: String, required: true },
    customerNote: { 
      type: String, 
      default: null,
      maxlength: [500, "Note cannot exceed 500 characters"]
    },
    refusalReason:   { type: String },
    estimatedDelivery: { type: Date },
    deliveryConfirmation: {
      receiverName:  { type: String },
      receiverPhone: { type: String },
      nationalId:    { type: String },
      note:          { type: String },
      confirmedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref:  "User",
      },
      confirmedAt:   { type: Date },
    },

    // Timestamps métier
    approvedAt:   { type: Date },
    refusedAt:    { type: Date },
    inTransitAt:  { type: Date },
    deliveredAt:  { type: Date },
    cancelledAt:  { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ParaOrder", paraOrderSchema);