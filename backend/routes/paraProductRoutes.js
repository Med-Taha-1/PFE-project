const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/paraProductController");
const { protect, restrictTo } = require("../middleware/authMiddleware");
const { uploadProductImage } = require("../middleware/uploadMiddleware");

// Public
router.get("/",              ctrl.getAll);
router.get("/search",        ctrl.search);
router.get("/:id/image",     ctrl.getImage);
router.get("/:id/availability", ctrl.getAvailability);
router.get("/:id",           ctrl.getOne);

// Admin + parashop_manager
router.post(  "/", protect, restrictTo("admin", "parashop_manager"), uploadProductImage, ctrl.create);
router.put(   "/:id", protect, restrictTo("admin", "parashop_manager"), uploadProductImage, ctrl.update);
router.delete("/:id", protect, restrictTo("admin", "parashop_manager"), ctrl.remove);

module.exports = router;
