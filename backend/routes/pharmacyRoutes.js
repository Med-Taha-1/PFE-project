const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/PharmacyController");
const { protect, restrictTo } = require("../middleware/authMiddleware");
const { uploadPharmacyImage } = require("../middleware/uploadMiddleware");

// ── Public ───────────────────────────────────────────
router.get("/nearest", ctrl.getNearest);
router.get("/search", ctrl.search);
router.get("/",        ctrl.getAll);
router.get("/:id/image", ctrl.getImage);
router.get("/:id",     ctrl.getOne);

// ── Pharmacist: manage own pharmacy ──────────────────
router.get("/me/pharmacy",  protect, restrictTo("pharmacist"), ctrl.getMyPharmacy);
router.put("/me/pharmacy",  protect, restrictTo("pharmacist"), uploadPharmacyImage, ctrl.updateMyPharmacy);
router.patch("/me/location", protect, restrictTo("pharmacist"), ctrl.setMyLocation);

// ── Admin only ───────────────────────────────────────
router.post(  "/",                  protect, restrictTo("admin"), uploadPharmacyImage, ctrl.create);
router.put(   "/:id",               protect, restrictTo("admin"), uploadPharmacyImage, ctrl.update);
router.delete("/:id",               protect, restrictTo("admin"), ctrl.remove);
router.patch( "/:id/toggle-active", protect, restrictTo("admin"), ctrl.toggleActive);

module.exports = router;
