const mongoose = require("mongoose");

const medicamentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Medicament name is required"],
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true
    },

    manufacturer: {
      type: String,
      trim: true
    },

    requiresPrescription: {
      type: Boolean,
      default: false
    },

    dosage: {
      type: String,
      trim: true
    },

    sideEffects: {
      type: String,
      trim: true
    },

    image: {
      type: String,
      default: null
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// 🔍 INDEXES FOR PERFORMANCE
// Global catalog: medicament names are unique across the whole catalog.
// Per-pharmacy availability is tracked via the Stock model, not here.
medicamentSchema.index({ name: 1 }, { unique: true });

// Search indexes
medicamentSchema.index({
  name: "text",
  description: "text",
  category: "text"
});

// Other common queries
medicamentSchema.index({ category: 1 });
medicamentSchema.index({ isActive: 1 });
medicamentSchema.index({ requiresPrescription: 1 });
medicamentSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Medicament", medicamentSchema);