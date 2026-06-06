const mongoose = require("mongoose");
const dotenv   = require("dotenv");
dotenv.config();

const User = require("./models/User");

async function seedAdmin() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ Connected to MongoDB");

  const existing = await User.findOne({ email: "admin@pharmacier.com" });
  if (existing) {
    console.log("⚠️  Admin already exists — skipping.");
    await mongoose.disconnect();
    return;
  }

  await User.create({
    name:       "Admin",
    email:      "admin@pharmacier.com",
    password:   "Admin1234!",
    role:       "admin",
    isApproved: true,
    isVerified: true,          // pas besoin de vérification email
  });

  console.log("🎉 Admin créé avec succès !");
  console.log("   Email : admin@pharmacier.com");
  console.log("   Mdp   : Admin1234!");
  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("❌ Erreur :", err.message);
  process.exit(1);
});