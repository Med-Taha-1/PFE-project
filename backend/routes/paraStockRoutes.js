const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/paraStockController");
const { protect, restrictTo, restrictToOwnParaShop } = require("../middleware/authMiddleware");

// Public
router.get("/parashop/:paraShopId", ctrl.getByShop);

// Manager + Admin
router.get(   "/alerts/:paraShopId", protect, restrictTo("parashop_manager", "admin"), restrictToOwnParaShop, ctrl.getAlerts);
router.post(  "/",                   protect, restrictTo("parashop_manager", "admin"), restrictToOwnParaShop, ctrl.create);
router.patch( "/:id/quantity",       protect, restrictTo("parashop_manager", "admin"), ctrl.updateQuantity);
router.put(   "/:id",                protect, restrictTo("parashop_manager", "admin"), ctrl.update);
router.delete("/:id",                protect, restrictTo("parashop_manager", "admin"), ctrl.remove);

module.exports = router;