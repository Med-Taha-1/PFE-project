const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/paraShopController");
const { protect, restrictTo } = require("../middleware/authMiddleware");
const { uploadParaShopImage } = require("../middleware/uploadMiddleware");

// Public
router.get("/nearest", ctrl.getNearest);
router.get("/search",  ctrl.search);
router.get("/",        ctrl.getAll);

// Parashop manager own shop CRUD
router.get(   "/me",                    protect, restrictTo("parashop_manager"), ctrl.getMyShop);
router.post(  "/me/ensure-shop",        protect, restrictTo("parashop_manager"), ctrl.ensureMyShop);
router.put(   "/me",                    protect, restrictTo("parashop_manager"), uploadParaShopImage, ctrl.updateMyShop);
router.patch( "/me/location",           protect, restrictTo("parashop_manager"), ctrl.setMyLocation);
router.delete("/me",                    protect, restrictTo("parashop_manager"), ctrl.deactivateMyShop);

router.get("/:id/image", ctrl.getImage);
router.get("/:id",       ctrl.getOne);

// Admin only
router.post(  "/",                  protect, restrictTo("admin"), uploadParaShopImage, ctrl.create);
router.put(   "/:id",               protect, restrictTo("admin"), uploadParaShopImage, ctrl.update);
router.delete("/:id",               protect, restrictTo("admin"), ctrl.remove);
router.patch( "/:id/toggle-active", protect, restrictTo("admin"), ctrl.toggleActive);

module.exports = router;
