const express = require("express");
const router  = express.Router();
const ctrl    = require("../controllers/paraOrderController");
const { protect, restrictTo } = require("../middleware/authMiddleware");

// Admin
router.get("/", protect, restrictTo("admin"), ctrl.getAllOrders);

// User
router.get(  "/my",          protect, restrictTo("user", "admin"),                         ctrl.getMyOrders);
router.get(  "/track/:id",   protect,                                                       ctrl.trackOrder);
router.post( "/",            protect, restrictTo("user"),                                   ctrl.placeOrder);
router.patch("/:id/cancel",  protect, restrictTo("user"),                                   ctrl.cancelOrder);

// Manager + Admin
router.get(  "/parashop",        protect, restrictTo("parashop_manager", "admin"), ctrl.getShopOrders);
router.get(  "/dashboard",       protect, restrictTo("parashop_manager", "admin"), ctrl.getDashboard);
router.get(  "/customers",       protect, restrictTo("parashop_manager", "admin"), ctrl.getShopCustomers);
router.patch("/:id/approve",     protect, restrictTo("parashop_manager", "admin"), ctrl.approveOrder);
router.patch("/:id/refuse",      protect, restrictTo("parashop_manager", "admin"), ctrl.refuseOrder);
router.patch("/:id/dispatch",    protect, restrictTo("parashop_manager", "admin"), ctrl.dispatchOrder);
router.patch("/:id/deliver",     protect, restrictTo("parashop_manager", "admin"), ctrl.deliverOrder);

// Admin or owner
router.get("/:id", protect, ctrl.getOne);

module.exports = router;