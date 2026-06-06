const mongoose = require("mongoose");

const daySchema = new mongoose.Schema(
  {
    open:  { type: String, default: null },
    close: { type: String, default: null },
  },
  { _id: false }
);

const paraShopSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, "Le nom du parashop est obligatoire"],
      trim:     true,
    },
    address: {
      type:     String,
      required: [true, "L'adresse est obligatoire"],
    },
    phone: { type: String },
    email: { type: String },
    location: {
      type: {
        type:    String,
        enum:    ["Point"],
        default: "Point",
      },
      // [longitude, latitude]
      coordinates: { type: [Number], required: true },
    },
    openingHours: {
      monday:    { type: daySchema, default: {} },
      tuesday:   { type: daySchema, default: {} },
      wednesday: { type: daySchema, default: {} },
      thursday:  { type: daySchema, default: {} },
      friday:    { type: daySchema, default: {} },
      saturday:  { type: daySchema, default: {} },
      sunday:    { type: daySchema, default: {} },
    },
    isActive: { type: Boolean, default: true },
    image:    { type: String },
  },
  { timestamps: true }
);

// Index géospatial obligatoire pour $nearSphere
paraShopSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("ParaShop", paraShopSchema);