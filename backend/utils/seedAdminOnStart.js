const User = require("../models/User");

/**
 * Crée l'admin par défaut si inexistant.
 * Appelé une fois après connectDB() dans server.js
 */
async function seedAdminOnStart() {
  try {
    const exists = await User.findOne({ email: "admin@pharmacier.com" });
    if (exists) return;

    await User.create({
      name:       "Admin",
      email:      "admin@pharmacier.com",
      password:   "Admin1234!",
      role:       "admin",
      isApproved: true,
      isVerified: true,
    });

    console.log("✅ Admin par défaut créé : admin@pharmacier.com / Admin1234!");
  } catch (err) {
    console.error("⚠️  seedAdminOnStart error:", err.message);
  }
}

module.exports = seedAdminOnStart;