const express = require("express");
const router = express.Router();

const ctrl = require("../controllers/stockController");

// ─────────────────────────────
// SAFE ROUTES (NO DESTRUCTURING)
// ─────────────────────────────

// Get stock by pharmacy
router.get("/pharmacy/:pharmacyId", ctrl.getByPharmacy);

// Alerts for low stock
router.get("/alerts/:pharmacyId", ctrl.getLowStockAlerts);

// Create stock
router.post("/", ctrl.create);

// Update stock
router.put("/:id", ctrl.update);

// Delete stock
router.delete("/:id", ctrl.remove);

// Update quantity
router.patch("/:id/quantity", ctrl.updateQuantity);

module.exports = router;