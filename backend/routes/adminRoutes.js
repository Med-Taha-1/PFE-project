const express = require("express");
const router = express.Router();
const adminCtrl = require("../controllers/adminController");
const { protect, restrictTo } = require("../middleware/authMiddleware");

// admin only
router.use(protect, restrictTo("admin"));

router.get("/users", adminCtrl.getAllUsers);
router.get("/users/:id", adminCtrl.getUser);

router.patch("/users/:id/role", adminCtrl.assignRole);
router.patch("/users/:id/approve", adminCtrl.toggleApproval);

// ✅ THIS IS THE MISSING ROUTE (FIX 404 ERROR)
router.patch("/users/:id/force-verify", adminCtrl.forceVerifyUser);

router.delete("/users/:id", adminCtrl.deleteUser);

module.exports = router;