const User = require("../models/User");
const ParaShop = require("../models/paraShop");
const Pharmacy = require("../models/Pharmacy");
const PendingVerification = require("../models/PendingVerification");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const path = require("path");
const { deleteFile, getFile } = require("../utils/minioService");
const { sendMinIOImageAsStream } = require("../utils/minioDownloadHelper");

// Map file extension -> MIME type for image streaming
const getMimeFromPath = (objectPath) => {
  const ext = path.extname(objectPath || "").toLowerCase();
  const map = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
    ".svg": "image/svg+xml",
    ".avif": "image/avif",
    ".heic": "image/heic",
    ".heif": "image/heif",
    ".tif": "image/tiff",
    ".tiff": "image/tiff",
  };
  return map[ext] || "application/octet-stream";
};

// ================= EMAIL TRANSPORTER =================
// Gmail requires an *App Password* (16 chars) when 2-Step Verification is on.
// Generate one at https://myaccount.google.com/apppasswords and put it in
// EMAIL_PASS. EMAIL_USER must be the full Gmail address.
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: (process.env.EMAIL_PASS || "").replace(/\s+/g, ""), // strip spaces (Google shows app pwd with spaces)
  },
});

transporter.verify(function (error) {
  if (error) {
    console.log("❌ Email server error:", error.message);
    console.log("   → For Gmail, you need an App Password (not your normal password).");
    console.log("   → https://myaccount.google.com/apppasswords");
  } else {
    console.log("✅ Email server is ready (sending as " + process.env.EMAIL_USER + ")");
  }
});

// ================= REGISTER =================
exports.register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      address,
      role,
      pharmacyName,
      pharmacyAddress,
      pharmacyPhone,
      parashopName,
      parashopAddress,
      parashopPhone,
    } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Le nom est obligatoire" });
    }
    if (!email || email.trim() === "") {
      return res.status(400).json({ message: "L'email est obligatoire" });
    }
    if (!password || password.trim() === "") {
      return res.status(400).json({ message: "Le mot de passe est obligatoire" });
    }

    const allowedSignupRoles = ["user", "pharmacist", "parashop_manager"];
    const selectedRole = role || "user";
    if (!allowedSignupRoles.includes(selectedRole)) {
      return res.status(400).json({
        message: `Rôle invalide. Valeurs autorisées: ${allowedSignupRoles.join(", ")}`
      });
    }

    // Pharmacist / parashop_manager must provide their shop details upfront,
    // so admin approval immediately produces a usable Pharmacy / ParaShop.
    if (selectedRole === "pharmacist") {
      if (!pharmacyName || !pharmacyName.trim()) {
        return res.status(400).json({ message: "Le nom de la pharmacie est obligatoire" });
      }
      if (!pharmacyAddress || !pharmacyAddress.trim()) {
        return res.status(400).json({ message: "L'adresse de la pharmacie est obligatoire" });
      }
    }
    if (selectedRole === "parashop_manager") {
      if (!parashopName || !parashopName.trim()) {
        return res.status(400).json({ message: "Le nom du parashop est obligatoire" });
      }
      if (!parashopAddress || !parashopAddress.trim()) {
        return res.status(400).json({ message: "L'adresse du parashop est obligatoire" });
      }
    }

    const emailLower = email.toLowerCase();
    
    // Check if email already verified in User collection
    const userExists = await User.findOne({ email: emailLower });
    if (userExists) {
      return res.status(400).json({ message: "Cet email est déjà enregistré" });
    }

    // Check if email is already pending verification
    const pendingExists = await PendingVerification.findOne({ email: emailLower });
    if (pendingExists) {
      return res.status(400).json({ message: "Cet email a déjà une demande d'inscription en attente de vérification" });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: "Le mot de passe doit faire au moins 8 caractères, contenir une majuscule et un chiffre."
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    
    // Save to PendingVerification instead of User
    console.log("📝 Creating pending verification for email:", emailLower);
    await PendingVerification.create({
      name: name.trim(),
      email: emailLower,
      password,
      phone: phone || null,
      address: address || null,
      role: selectedRole,
      pharmacyName:    selectedRole === "pharmacist" ? pharmacyName.trim() : undefined,
      pharmacyAddress: selectedRole === "pharmacist" ? pharmacyAddress.trim() : undefined,
      pharmacyPhone:   selectedRole === "pharmacist" ? (pharmacyPhone || phone || "") : undefined,
      parashopName:    selectedRole === "parashop_manager" ? parashopName.trim() : undefined,
      parashopAddress: selectedRole === "parashop_manager" ? parashopAddress.trim() : undefined,
      parashopPhone:   selectedRole === "parashop_manager" ? (parashopPhone || phone || "") : undefined,
      verificationToken,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Expires in 24 hours
    });
    console.log("✅ Pending verification created:", emailLower);

    // Send verification email
    const verificationURL = `${process.env.BASE_URL}/verify-email/${verificationToken}`;
    let emailSent = true;
    let emailWarning = null;

    console.log("📧 Attempting to send verification email to:", emailLower);
    console.log("📧 Verification URL:", verificationURL);
    try {
      await transporter.sendMail({
        from: `"PharmaConnect" <${process.env.EMAIL_USER}>`,
        to: emailLower,
        subject: "Vérifiez votre compte PharmaConnect",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1e40af;">Bienvenue sur PharmaConnect</h2>
            <p>Cliquez sur le lien ci-dessous pour vérifier votre email et créer votre compte:</p>
            <a href="${verificationURL}" style="display: inline-block; background-color: #1e40af; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Vérifier mon compte</a>
            <p>Ou copiez ce lien dans votre navigateur:</p>
            <p>${verificationURL}</p>
            <p style="color: #999; font-size: 12px; margin-top: 20px;">Ce lien expire dans 24 heures.</p>
          </div>
        `
      });
      console.log("✅ Verification email sent to:", emailLower);
    } catch (mailError) {
      emailSent = false;
      emailWarning =
        "L'email de vérification n'a pas pu être envoyé. Contactez l'administrateur.";
      console.error("❌ REGISTER EMAIL ERROR:", mailError.message);
      console.error("   → Verification URL (manual fallback):", verificationURL);
    }

    res.status(201).json({
      success: true,
      message: "Enregistrement réussi! Vérifiez votre email pour confirmer votre compte.",
      data: {
        email: emailLower,
        role: selectedRole,
        requiresVerification: true,
      },
      emailSent,
      emailWarning,
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error.message, error);
    
    if (error.code === 11000) {
      return res.status(400).json({ message: "Cet email est déjà enregistré" });
    }
    
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages.join(", ") });
    }

    res.status(500).json({ message: "Erreur serveur lors de l'inscription", error: error.message });
  }
};

// ================= VERIFY EMAIL =================
// ================= VERIFY EMAIL =================
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    console.log("🔍 Verifying token:", token);
    
    // Find pending verification
    const pending = await PendingVerification.findOne({ verificationToken: token });

    if (!pending) {
      console.log("❌ Pending verification not found with token:", token);
      return res.status(400).json({ 
        message: "Lien de vérification invalide ou expiré",
        verified: false 
      });
    }

    // Check if token has expired
    if (pending.expiresAt < new Date()) {
      console.log("⏰ Token expired for:", pending.email);
      await PendingVerification.deleteOne({ _id: pending._id });
      return res.status(400).json({ 
        message: "Le lien de vérification a expiré. Veuillez vous réinscrire.",
        verified: false 
      });
    }

    // Create actual user account. Use User.create so the model's pre("save")
    // hook hashes the password exactly once. The password stored in
    // PendingVerification is plaintext (transient).
    console.log("✅ Creating verified user from pending verification:", pending.email);

    const newUser = await User.create({
      name: pending.name,
      email: pending.email,
      password: pending.password, // plaintext → User pre-save will bcrypt it
      phone: pending.phone || null,
      address: pending.address || null,
      role: pending.role,
      isApproved: pending.role === "user", // users auto-approved; pros wait for admin
      isVerified: true,
    });

    // Auto-create ParaShop (inactive draft) for parashop_manager role.
    // Activated when the admin approves the user.
    if (pending.role === "parashop_manager") {
      try {
        const newParaShop = await ParaShop.create({
          name: pending.parashopName || pending.name || "Para Shop",
          address: pending.parashopAddress || pending.address || "À configurer",
          phone: pending.parashopPhone || pending.phone || "",
          email: pending.email,
          location: {
            type: "Point",
            coordinates: [0, 0],
          },
          isActive: false,
        });
        newUser.paraShop = newParaShop._id;
        await newUser.save();
        console.log("✅ ParaShop (draft) created for:", pending.email);
      } catch (shopErr) {
        console.error("ParaShop creation error:", shopErr);
        // Continue even if ParaShop creation fails
      }
    }

    // Auto-create Pharmacy (inactive draft) for pharmacist role.
    // It will be activated when the admin approves the user.
    if (pending.role === "pharmacist") {
      try {
        const newPharmacy = await Pharmacy.create({
          name: pending.pharmacyName || pending.name || "Pharmacie",
          address: pending.pharmacyAddress || pending.address || "À configurer",
          phone: pending.pharmacyPhone || pending.phone || "",
          email: pending.email,
          location: {
            type: "Point",
            coordinates: [0, 0],
          },
          isActive: false,
          owner: newUser._id,
        });
        newUser.pharmacy = newPharmacy._id;
        await newUser.save();
        console.log("✅ Pharmacy (draft) created for:", pending.email);
      } catch (pharmErr) {
        console.error("Pharmacy creation error:", pharmErr);
        // Don't block account creation if Pharmacy fails — admin can fix it.
      }
    }

    // Delete the pending verification record
    await PendingVerification.deleteOne({ _id: pending._id });

    // 🔔 EMIT SOCKET EVENT FOR NEW USER REGISTRATION
    if (req.app.io) {
      req.app.io.emit("user:registered", {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt
      });
    }

    console.log("✅ Email verified and user account created:", pending.email);
    
    res.json({ 
      message: "Email vérifié avec succès. Votre compte est maintenant actif!",
      verified: true,
      email: pending.email,
      role: pending.role
    });

  } catch (error) {
    console.error("❌ Verification error:", error);
    res.status(500).json({ message: "Erreur lors de la vérification" });
  }
};

// ================= LOGIN =================
exports.login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    console.log("🔐 LOGIN ATTEMPT:", { email, rememberMe, userAgent: req.headers["user-agent"] });

    if (!email || !password) {
      return res.status(400).json({ message: "Email et mot de passe sont obligatoires" });
    }

    const getDashboardTarget = (u) => {
      if (u.role === "admin") return "admin_dashboard";
      if (u.role === "pharmacist") return "pharmacy_dashboard";
      if (u.role === "parashop_manager") return "parashop_dashboard";
      return "marketplace";
    };

    const user = await User.findOne({ email: email.toLowerCase() })
      .select("+password")
      .populate("pharmacy", "name address")
      .populate("paraShop", "name address");
      
    if (!user) {
      return res.status(400).json({ message: "Identifiants invalides" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "Veuillez vérifier votre email avant de vous connecter." });
    }

    if (!user.isApproved) {
      return res.status(403).json({ message: "Votre compte est en attente d'approbation administrateur." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Identifiants invalides" });
    }

    const sessionId = crypto.randomBytes(16).toString("hex");
    const expiresIn = rememberMe ? "7d" : "1d";
    const expiresInMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

    const token = jwt.sign(
      { id: user._id, role: user.role, sessionId },
      process.env.JWT_SECRET,
      { expiresIn }
    );

    user.activeSessions.push({
      sessionId,
      loginTime: new Date(),
      expiresAt: new Date(Date.now() + expiresInMs),
      device: req.headers["user-agent"] || "Unknown",
      ipAddress: req.ip || "Unknown",
    });

    if (user.activeSessions.length > 10) {
      user.activeSessions = user.activeSessions.slice(-10);
    }

    await user.save();

    const { password: _, verificationToken, resetPasswordToken, activeSessions, ...safeUser } = user.toObject();

    res.json({
      success: true,
      token,
      sessionId,
      user: safeUser,
      dashboardTarget: getDashboardTarget(user)
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error.message, error);
    res.status(500).json({ message: "Erreur serveur lors de la connexion" });
  }
};

// ================= GET ME =================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password -verificationToken -resetPasswordToken -resetPasswordExpire")
      .populate("pharmacy", "name address phone")
      .populate("paraShop", "name address phone");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ================= UPDATE ME =================
exports.updateMe = async (req, res) => {
  try {
    const { role, password, isApproved, isVerified, pharmacy, paraShop, ...allowed } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      allowed,
      { new: true, runValidators: true }
    ).select("-password -verificationToken -resetPasswordToken -resetPasswordExpire");

    res.json(user);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ================= CHANGE PASSWORD =================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select("+password");
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message: "New password must be at least 8 characters, contain one uppercase letter and one number."
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: "Password updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// ================= FORGOT PASSWORD =================
exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    const resetURL = `${process.env.BASE_URL}/reset-password/${resetToken}`;

    await transporter.sendMail({
      from: `"PharmaConnect" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "Password Reset - PharmaConnect",
      html: `
        <p>You requested a password reset.</p>
        <p>Click below to reset your password (valid for 15 minutes):</p>
        <a href="${resetURL}">${resetURL}</a>
        <p>If you didn't request this, ignore this email.</p>
      `
    });

    res.json({ message: "Password reset email sent." });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    res.status(500).json({ message: "Server error during password reset request" });
  }
};

// ================= RESET PASSWORD =================
exports.resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/;
    if (!passwordRegex.test(req.body.password)) {
      return res.status(400).json({
        message: "Password must be at least 8 characters, contain one uppercase letter and one number."
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: "Password reset successful. You can now log in." });

  } catch (error) {
    res.status(500).json({ message: "Server error during password reset" });
  }
};

// ================= LOGOUT =================
exports.logout = async (req, res) => {
  try {
    const sessionId = req.user.sessionId;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.activeSessions = user.activeSessions.filter(s => s.sessionId !== sessionId);
    await user.save();

    res.json({ message: "Logged out successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error during logout" });
  }
};

// ================= GET ACTIVE SESSIONS =================
exports.getActiveSessions = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("activeSessions");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ 
      activeSessions: user.activeSessions.map(s => ({
        sessionId: s.sessionId,
        loginTime: s.loginTime,
        expiresAt: s.expiresAt,
        device: s.device,
        ipAddress: s.ipAddress,
        isCurrentSession: s.sessionId === req.user.sessionId
      }))
    });
  } catch (error) {
    res.status(500).json({ message: "Server error fetching sessions" });
  }
};

// ================= LOGOUT ALL DEVICES =================
exports.logoutAllDevices = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.activeSessions = [];
    await user.save();

    res.json({ message: "Logged out from all devices" });
  } catch (error) {
    res.status(500).json({ message: "Server error during logout" });
  }
};

// ================= UPLOAD PROFILE IMAGE =================
exports.uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.profileImage) {
      try {
        await deleteFile(process.env.MINIO_BUCKET_NAME, user.profileImage);
      } catch (err) {
        console.warn("Could not delete old profile image:", err.message);
      }
    }

    user.profileImage = req.file.minioPath;
    await user.save();

    res.json({
      message: "Profile image updated successfully",
      profileImage: user.profileImage
    });
  } catch (error) {
    console.error("UPLOAD PROFILE IMAGE ERROR:", error);
    res.status(500).json({ message: "Server error during profile image upload" });
  }
};

// ================= GET PROFILE IMAGE =================
exports.getProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    
    if (!user || !user.profileImage) {
      return res.status(404).json({ message: "Profile image not found" });
    }

    const fileStream = await getFile(
      process.env.MINIO_BUCKET_NAME,
      user.profileImage
    );

    // Disable caching so a freshly uploaded avatar replaces the old one
    // immediately (the URL is stable per user, so default caching causes
    // stale images after re-upload).
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    sendMinIOImageAsStream(res, fileStream, getMimeFromPath(user.profileImage));
  } catch (error) {
    console.error("GET PROFILE IMAGE ERROR:", error);
    res.status(500).json({ message: "Server error fetching profile image" });
  }
};

// ================= DELETE PROFILE IMAGE =================
exports.deleteProfileImage = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.profileImage) {
      return res.status(404).json({ message: "No profile image to delete" });
    }

    await deleteFile(process.env.MINIO_BUCKET_NAME, user.profileImage);

    user.profileImage = null;
    await user.save();

    res.json({ message: "Profile image deleted successfully" });
  } catch (error) {
    console.error("DELETE PROFILE IMAGE ERROR:", error);
    res.status(500).json({ message: "Server error deleting profile image" });
  }
};

// ================= CONFIRM OAUTH =================
exports.confirmOAuth = async (req, res) => {
  try {
    const { email, name, provider, role } = req.body;

    if (!email || !name || !provider) {
      return res.status(400).json({ message: "Email, name, and provider are required" });
    }

    const allowedRoles = ["user", "pharmacist", "parashop_manager"];
    const selectedRole = role || "user";
    if (!allowedRoles.includes(selectedRole)) {
      return res.status(400).json({ 
        message: `Invalid role. Allowed: ${allowedRoles.join(", ")}`
      });
    }

    const emailLower = email.toLowerCase();

    // Check if user already exists
    const userExists = await User.findOne({ email: emailLower });
    if (userExists) {
      return res.status(400).json({ message: "This email is already registered" });
    }

    // Create new OAuth user
    console.log("📝 Creating OAuth user:", emailLower, "with role:", selectedRole);
    
    const user = await User.create({
      name: name.trim(),
      email: emailLower,
      password: "oauth_" + crypto.randomBytes(16).toString("hex"),
      role: selectedRole,
      isVerified: true,
      isApproved: selectedRole === "user", // Users auto-approved, pharmacists/parashop need admin approval
      authProvider: provider,
    });

    // Auto-create ParaShop for parashop_manager role
    if (selectedRole === "parashop_manager") {
      try {
        const newParaShop = await ParaShop.create({
          name: name || "Para Shop",
          address: "À configurer",
          phone: "",
          email: emailLower,
          location: {
            type: "Point",
            coordinates: [0, 0]
          },
          isActive: false
        });
        user.paraShop = newParaShop._id;
        await user.save();
        console.log("✅ ParaShop created for:", emailLower);
      } catch (shopErr) {
        console.error("❌ ParaShop creation error:", shopErr);
        // Continue even if ParaShop creation fails
      }
    }

    // Generate token (sessionId MUST be in the JWT — protect middleware
    // looks it up against user.activeSessions on every request).
    const sessionId = crypto.randomBytes(16).toString("hex");
    const token = jwt.sign(
      { id: user._id, role: user.role, sessionId },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Add session
    user.activeSessions.push({
      sessionId,
      loginTime: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      device: req.headers["user-agent"] || "Unknown",
      ipAddress: req.ip || "Unknown",
    });

    await user.save();

    // 🔔 EMIT SOCKET EVENT FOR NEW USER REGISTRATION
    if (req.app.io) {
      req.app.io.emit("user:registered", {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        provider,
        createdAt: user.createdAt
      });
    }

    const { password: _, verificationToken, resetPasswordToken, activeSessions, ...safeUser } = user.toObject();

    console.log("✅ OAuth user created successfully:", emailLower);

    res.status(201).json({
      success: true,
      message: `Welcome, ${user.name}!`,
      token,
      user: safeUser,
    });

  } catch (error) {
    console.error("❌ CONFIRM OAUTH ERROR:", error.message, error);
    
    if (error.code === 11000) {
      return res.status(400).json({ message: "This email is already registered" });
    }

    res.status(500).json({ message: "Server error during OAuth confirmation" });
  }
};