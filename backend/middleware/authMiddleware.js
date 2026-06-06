const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ─────────────────────────────────────────────
// PROTECT MIDDLEWARE
// ─────────────────────────────────────────────
exports.protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      console.warn("⚠️ protect: No token provided");
      return res.status(401).json({ message: "Non authentifié" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("✅ Token verified for user:", decoded.id);

    const user = await User.findById(decoded.id);

    if (!user) {
      console.warn("⚠️ protect: User not found in database:", decoded.id);
      return res.status(401).json({ message: "Utilisateur introuvable" });
    }

    // ─────────────────────────────────────────────
    // ADMIN BYPASS EVERYTHING
    // ─────────────────────────────────────────────
    const isAdmin = user.role === "admin";

    // ONLY NON-ADMIN USERS ARE CHECKED
    if (!isAdmin) {
      // suspension check
      if (!user.isApproved) {
        console.warn("⚠️ protect: Account suspended:", user.email);
        return res.status(403).json({ message: "Compte suspendu" });
      }

      // email verification check (IMPORTANT)
      if (!user.isVerified) {
        console.warn("⚠️ protect: Email not verified:", user.email);
        return res.status(403).json({ message: "Email non vérifié" });
      }
    }

    // ─────────────────────────────────────────────
    // SESSION VALIDATION
    // ─────────────────────────────────────────────
    const activeSession = user.activeSessions.find(
      (s) =>
        s.sessionId === decoded.sessionId &&
        new Date(s.expiresAt) > new Date()
    );

    if (!activeSession) {
      console.warn("⚠️ protect: Invalid or expired session for:", user.email);
      return res.status(401).json({
        message: "Session invalidée ou expirée. Veuillez vous reconnecter.",
      });
    }

    console.log("✅ User authenticated successfully:", user.email, "| Role:", user.role, "| ParaShop:", user.paraShop || "none");

    req.user = user;
    req.user.sessionId = decoded.sessionId;

    next();
  } catch (err) {
    console.error("❌ protect middleware error:", err.message);
    res.status(401).json({ message: "Token invalide ou expiré", error: err.message });
  }
};

// ─────────────────────────────────────────────
// ROLE RESTRICTION
// ─────────────────────────────────────────────
exports.restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Accès réservé aux rôles : ${roles.join(", ")}`,
    });
  }
  next();
};

// ─────────────────────────────────────────────
// PHARMACY ACCESS CONTROL
// ─────────────────────────────────────────────
exports.restrictToOwnPharmacy = (req, res, next) => {
  if (req.user.role === "admin") return next();

  const pharmacyId =
    req.params.pharmacyId ||
    req.params.id ||
    req.body.pharmacy;

  if (!pharmacyId) {
    return res.status(400).json({ message: "pharmacyId manquant" });
  }

  const userPharmacyId = req.user.pharmacy?.toString();
  const targetPharmacyId = pharmacyId.toString();

  if (userPharmacyId !== targetPharmacyId) {
    return res.status(403).json({
      message: "Accès refusé : pharmacie non autorisée",
    });
  }

  next();
};

// ─────────────────────────────────────────────
// PARASHOP ACCESS CONTROL
// ─────────────────────────────────────────────
exports.restrictToOwnParaShop = (req, res, next) => {
  try {
    // Verify user is authenticated (protect middleware should have run first)
    if (!req.user) {
      console.error("⚠️ restrictToOwnParaShop: req.user is undefined");
      return res.status(401).json({ message: "Utilisateur non authentifié" });
    }

    // Admin bypasses the check
    if (req.user.role === "admin") {
      console.log("✅ Admin bypass for restrictToOwnParaShop");
      return next();
    }

    // SPECIAL CASE: POST /parastock (stock creation) - paraShop is auto-populated in controller
    if (req.method === "POST" && (req.path === "/" || req.path.endsWith("/parastock"))) {
      console.log("✅ Stock creation route - paraShop will be auto-populated in controller");
      return next();
    }

    // Extract paraShopId from various sources
    const paraShopId =
      req.params.paraShopId ||
      req.params.id ||
      req.body.paraShop;

    if (!paraShopId) {
      console.warn("⚠️ restrictToOwnParaShop: paraShopId manquant");
      return res.status(400).json({ message: "paraShopId manquant" });
    }

    // If user doesn't have a paraShop, they can't access this resource
    if (!req.user.paraShop) {
      console.warn("⚠️ restrictToOwnParaShop: User has no paraShop assigned");
      return res.status(403).json({ message: "Vous n'avez pas de ParaShop assigné" });
    }

    const userParaShopId = req.user.paraShop.toString();
    const targetParaShopId = paraShopId.toString();

    console.log("🔍 ParaShop check: user=" + userParaShopId + " | target=" + targetParaShopId);

    if (userParaShopId !== targetParaShopId) {
      console.warn("⚠️ restrictToOwnParaShop: Mismatch - user can't access this shop");
      return res.status(403).json({
        message: "Accès refusé : parashop non autorisé",
      });
    }

    console.log("✅ ParaShop access granted");
    next();
  } catch (err) {
    console.error("❌ restrictToOwnParaShop error:", err.message);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};