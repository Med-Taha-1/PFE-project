const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { uploadProfileImage } = require("../middleware/uploadMiddleware");

console.log("✅ Auth routes loaded");

// ==================== PUBLIC ROUTES ====================
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/confirm-oauth", authController.confirmOAuth);
router.get("/verify-email/:token", authController.verifyEmail);  // ✅ Cette route doit fonctionner
router.post("/forgot-password", authController.forgotPassword);
router.put("/reset-password/:token", authController.resetPassword);
router.get("/profile/:userId/image", authController.getProfileImage);

// ==================== PROTECTED ROUTES ====================
router.use(protect);

router.get("/me", authController.getMe);
router.patch("/update-me", authController.updateMe);
router.patch("/change-password", authController.changePassword);
router.post("/logout", authController.logout);
router.get("/sessions", authController.getActiveSessions);
router.post("/logout-all", authController.logoutAllDevices);
router.post("/upload-profile-image", uploadProfileImage, authController.uploadProfileImage);
router.delete("/profile-image", authController.deleteProfileImage);

module.exports = router;