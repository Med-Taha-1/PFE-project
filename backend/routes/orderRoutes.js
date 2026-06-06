const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/orderController");
const { protect, restrictTo } = require("../middleware/authMiddleware");
const { receiveOrdonnance } = require("../middleware/uploadMiddleware");

// ── Admin ────────────────────────────────────────────
router.get("/",
  protect, restrictTo("admin"),
  ctrl.getAllOrders
);

// ── Pharmacist ───────────────────────────────────────
router.get("/pharmacy",
  protect, restrictTo("pharmacist", "admin"),
  ctrl.getPharmacyOrders
);

router.patch("/:id/approve",
  protect, restrictTo("pharmacist", "admin"),
  ctrl.approveOrder
);

router.patch("/:id/refuse",
  protect, restrictTo("pharmacist", "admin"),
  ctrl.refuseOrder
);

router.patch("/:id/dispatch",
  protect, restrictTo("pharmacist", "admin"),
  ctrl.dispatchOrder
);

router.patch("/:id/deliver",
  protect, restrictTo("pharmacist", "admin"),
  ctrl.deliverOrder
);

// ── User ─────────────────────────────────────────────
router.post("/",
  protect, restrictTo("user", "admin"),
  receiveOrdonnance,
  ctrl.placeOrder
);

router.get("/my",
  protect, restrictTo("user", "admin"),
  ctrl.getMyOrders
);

router.get("/track/:id",
  protect,
  ctrl.trackOrder
);

router.patch("/:id/cancel",
  protect, restrictTo("user", "admin"),
  ctrl.cancelOrder
);

// ── Shared ───────────────────────────────────────────
router.get("/:id", protect, ctrl.getOne);
router.get("/:id/ordonnance/download", protect, ctrl.downloadOrdonnance);

module.exports = router;