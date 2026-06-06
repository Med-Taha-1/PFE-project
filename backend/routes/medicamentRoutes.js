const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/medicamentController");
const { protect, restrictTo } = require("../middleware/authMiddleware");
const { uploadMedicamentImage } = require("../middleware/uploadMiddleware");

// ── Public ───────────────────────────────────────────
router.get("/",                   ctrl.getAll);
router.get("/:id/image",          ctrl.getImage);
router.get("/:id/availability",   ctrl.getAvailability);
router.get("/:id",                ctrl.getOne);

// ── Admin + Pharmacist ───────────────────────────────
router.post(  "/",    protect, restrictTo("admin", "pharmacist"), uploadMedicamentImage, ctrl.create);
router.put(   "/:id", protect, restrictTo("admin", "pharmacist"), uploadMedicamentImage, ctrl.update);
router.delete("/:id", protect, restrictTo("admin", "pharmacist"), ctrl.remove);

module.exports = router;