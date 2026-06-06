const mongoose = require("mongoose");

const paraProductSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, "Le nom du produit est obligatoire"],
      trim:     true,
    },
    description: { type: String },
    category: {
      type:     String,
      required: [true, "La catégorie est obligatoire"],
      enum: [
        "Cosmétique",
        "Complément alimentaire",
        "Hygiène",
        "Bébé & Maternité",
        "Matériel médical",
        "Bien-être",
        "Solaire",
        "Capillaire",
        "Vétérinaire",
        "Autre",
      ],
    },
    brand:       { type: String },          // marque (ex: Vichy, La Roche-Posay)
    manufacturer:{ type: String },
    dosage:      { type: String },          // utile pour compléments alimentaires
    skinType:    { type: String },          // utile pour cosmétiques
    usage:       { type: String },          // mode d'emploi
    warnings:    { type: String },          // précautions d'emploi
    image:       { type: String },
    isActive:    { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Index texte pour la recherche
paraProductSchema.index(
  { name: "text", description: "text", category: "text", brand: "text" },
  { name: "para_product_text_index" }
);

module.exports = mongoose.model("ParaProduct", paraProductSchema);