const mongoose = require("mongoose");

const paraStockSchema = new mongoose.Schema(
  {
    product: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "ParaProduct",
      required: true,
    },
    paraShop: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "ParaShop",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, "La quantité ne peut pas être négative"],
    },
    price: {
      type:     Number,
      required: [true, "Le prix est obligatoire"],
      min:      [0, "Le prix ne peut pas être négatif"],
    },
    lowStockThreshold: { type: Number, default: 10 },
    expiryDate:        { type: Date },
  },
  {
    timestamps:        true,
    toJSON:            { virtuals: true },
    toObject:          { virtuals: true },
  }
);

// Unicité : un produit par parashop
paraStockSchema.index({ product: 1, paraShop: 1 }, { unique: true });

// Virtuals calculés
paraStockSchema.virtual("isAvailable").get(function () {
  return this.quantity > 0;
});

paraStockSchema.virtual("isLowStock").get(function () {
  return this.quantity > 0 && this.quantity <= this.lowStockThreshold;
});

paraStockSchema.virtual("isExpired").get(function () {
  if (!this.expiryDate) return false;
  return Date.now() > this.expiryDate.getTime();
});

module.exports = mongoose.model("ParaStock", paraStockSchema);