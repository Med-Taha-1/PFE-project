const User = require("../models/User");
const Pharmacy = require("../models/Pharmacy");
const ParaShop = require("../models/paraShop");

// ─────────────────────────────
// GET ALL USERS
// ─────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .populate("pharmacy", "name")
      .populate("paraShop", "name");

    res.json({ count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────
// GET ONE USER
// ─────────────────────────────
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("pharmacy", "name address")
      .populate("paraShop", "name address");

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────
// ASSIGN ROLE
// ─────────────────────────────
exports.assignRole = async (req, res) => {
  try {
    const { role, pharmacyId, paraShopId } = req.body;

    const allowedRoles = [
      "user",
      "pharmacist",
      "parashop_manager",
      "admin",
    ];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: `Rôle invalide`,
      });
    }

    const user = await User.findById(req.params.id);
    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    user.role = role;

    // reset relations
    user.pharmacy = null;
    user.paraShop = null;

    if (role === "pharmacist") {
      if (!pharmacyId) {
        return res.status(400).json({
          message: "pharmacyId requis pour pharmacien",
        });
      }
      user.pharmacy = pharmacyId;
    }

    if (role === "parashop_manager") {
      if (!paraShopId) {
        return res.status(400).json({
          message: "paraShopId requis pour gérant para",
        });
      }
      user.paraShop = paraShopId;
    }

    if (["pharmacist", "parashop_manager", "admin"].includes(role)) {
      user.isApproved = true;
    }

    await user.save();

    // Activate the linked Pharmacy / ParaShop on role assignment so they
    // appear on public listings.
    try {
      if (role === "pharmacist" && user.pharmacy) {
        await Pharmacy.findByIdAndUpdate(user.pharmacy, { isActive: true });
      }
      if (role === "parashop_manager" && user.paraShop) {
        await ParaShop.findByIdAndUpdate(user.paraShop, { isActive: true });
      }
    } catch (mirrorErr) {
      console.error("assignRole mirror error:", mirrorErr);
    }

    res.json({
      message: "Rôle mis à jour",
      user,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// ─────────────────────────────
// FORCE EMAIL VERIFICATION (ADMIN BYPASS)
// ─────────────────────────────
exports.forceVerifyUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    user.isVerified = true;
    user.verificationToken = null;

    await user.save();

    res.json({
      message: "Utilisateur vérifié par admin",
      user,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────
// TOGGLE APPROVAL
// ─────────────────────────────
exports.toggleApproval = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    const willApprove = !user.isApproved;

    // Invariant: an approved pharmacist MUST have a pharmacy attached, and an
    // approved parashop_manager MUST have a paraShop attached. Otherwise the
    // pharmacist UI breaks (no pharmacy to manage stock against).
    if (willApprove) {
      if (user.role === "pharmacist" && !user.pharmacy) {
        return res.status(400).json({
          message:
            "Impossible d'approuver: aucun pharmacie n'est attachée. Utilisez 'Changer le rôle' pour assigner une pharmacie.",
        });
      }
      if (user.role === "parashop_manager" && !user.paraShop) {
        return res.status(400).json({
          message:
            "Impossible d'approuver: aucun parashop n'est attaché. Utilisez 'Changer le rôle' pour assigner un parashop.",
        });
      }
    }

    user.isApproved = willApprove;
    await user.save();

    // Mirror the approval onto the linked Pharmacy / ParaShop so they appear
    // (or disappear) on the public-facing lists at the same time.
    try {
      if (user.role === "pharmacist" && user.pharmacy) {
        await Pharmacy.findByIdAndUpdate(user.pharmacy, { isActive: willApprove });
      }
      if (user.role === "parashop_manager" && user.paraShop) {
        await ParaShop.findByIdAndUpdate(user.paraShop, { isActive: willApprove });
      }
    } catch (mirrorErr) {
      console.error("approval mirror error:", mirrorErr);
    }

    res.json({
      message: "Statut mis à jour",
      user,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────
// DELETE USER
// ─────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user)
      return res.status(404).json({ message: "Utilisateur introuvable" });

    res.json({ message: "Utilisateur supprimé" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};