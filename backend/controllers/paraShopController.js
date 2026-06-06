const ParaShop = require("../models/paraShop");
const { getFile, deleteFile } = require("../utils/minioService");
const { sendMinIOImageAsStream } = require("../utils/minioDownloadHelper");

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// DEBUG: GET ALL SHOPS IN DATABASE
exports.debugGetAll = async (req, res) => {
  try {
    console.log("\n🔴 ===== DEBUG: ALL PARASHOPS IN DATABASE =====");
    
    const allShops = await ParaShop.find();
    console.log(`📊 Total shops: ${allShops.length}`);
    
    if (allShops.length === 0) {
      console.log("⚠️  NO PARASHOPS FOUND IN DATABASE!");
    } else {
      allShops.forEach((s, i) => {
        console.log(`\n[${i}] Shop ID: ${s._id}`);
        console.log(`    Name: ${s.name}`);
        console.log(`    Active: ${s.isActive}`);
        console.log(`    Address: ${s.address}`);
      });
    }
    
    console.log("🔴 ===== END DEBUG =====\n");
    
    res.json({
      total: allShops.length,
      shops: allShops.map(s => ({
        _id: s._id,
        name: s.name,
        address: s.address,
        isActive: s.isActive,
        email: s.email,
        phone: s.phone,
        coordinates: s.location?.coordinates,
      }))
    });
  } catch (err) {
    console.error("❌ debugGetAll error:", err);
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops/nearest
exports.getNearest = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 5000 } = req.query;
    if (!lat || !lng) return res.status(400).json({ message: "lat et lng sont requis" });
    const shops = await ParaShop.find({
      isActive: true,
      location: {
        $nearSphere: {
          $geometry: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseFloat(maxDistance),
        },
      },
    });
    const data = shops.map((s) => ({
      ...s.toObject(),
      distanceMetres: Math.round(haversine(parseFloat(lat), parseFloat(lng), s.location.coordinates[1], s.location.coordinates[0])),
    }));
    res.json({ count: data.length, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops/search?q= — autocomplete suggestions
exports.search = async (req, res) => {
  try {
    const { q = "", limit = 10 } = req.query;
    if (!q.trim()) return res.json({ data: [] });
    const shops = await ParaShop.find({
      isActive: true,
      $or: [
        { name: { $regex: q, $options: "i" } },
        { address: { $regex: q, $options: "i" } }
      ]
    }).select("name address location phone").limit(Number(limit));
    res.json({ data: shops });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops
exports.getAll = async (req, res) => {
  try {
    // If query includes 'all=true', return all shops (for admin dashboard)
    // Otherwise, only return active shops (for public)
    const { all } = req.query;
    const filter = all === "true" ? {} : { isActive: true };
    
    console.log("📍 getAll called with filter:", filter);
    
    const shops = await ParaShop.find(filter);
    console.log(`✅ Found ${shops.length} para shops`);
    
    res.json({ count: shops.length, data: shops });
  } catch (err) {
    console.error("❌ getAll error:", err);
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops/:id
exports.getOne = async (req, res) => {
  try {
    const shop = await ParaShop.findById(req.params.id);
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    res.json(shop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops/me  [parashop_manager]
exports.getMyShop = async (req, res) => {
  try {
    if (!req.user.paraShop) return res.status(400).json({ message: "Aucun parashop associé à ce compte" });
    const shop = await ParaShop.findById(req.user.paraShop);
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    res.json(shop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/parashops/me/ensure-shop  [parashop_manager] — auto-create if missing
exports.ensureMyShop = async (req, res) => {
  try {
    const User = require("../models/User");
    let user = req.user;
    
    // If user already has a shop, verify it exists and return it
    if (user.paraShop) {
      const shop = await ParaShop.findById(user.paraShop);
      if (shop) {
        return res.json({ message: "Shop already exists", shop });
      }
      // Shop doesn't exist but user has ID - clear it and create new one
      await User.findByIdAndUpdate(user._id, { paraShop: null });
    }

    // Create a new ParaShop for this user
    const newShop = await ParaShop.create({
      name: user.name || "Para Shop",
      address: user.address || "À configurer",
      phone: user.phone || "",
      email: user.email,
      location: {
        type: "Point",
        coordinates: [0, 0] // Default location, can be updated
      },
      isActive: false // Will be activated after admin approval
    });

    // Associate user with the new shop
    const updatedUser = await User.findByIdAndUpdate(user._id, { paraShop: newShop._id }, { new: true });
    
    res.status(201).json({ 
      message: "ParaShop créé automatiquement", 
      shop: newShop,
      isNewShop: true 
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/parashops/me  [parashop_manager]
exports.updateMyShop = async (req, res) => {
  try {
    if (!req.user.paraShop) return res.status(400).json({ message: "Aucun parashop associé à ce compte" });
    if (req.file?.minioPath) {
      const shop = await ParaShop.findById(req.user.paraShop);
      if (shop?.image) {
        try { await deleteFile(process.env.MINIO_BUCKET_NAME, shop.image); } catch (e) {}
      }
      req.body.image = req.file.minioPath;
    }
    const allowed = ["name", "address", "phone", "email", "location", "openingHours", "image"];
    const updates = {};
    allowed.forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
    const shop = await ParaShop.findByIdAndUpdate(req.user.paraShop, updates, { new: true, runValidators: true });
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    res.json(shop);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/parashops/me/location  [parashop_manager] — set location via map
exports.setMyLocation = async (req, res) => {
  try {
    if (!req.user.paraShop) return res.status(400).json({ message: "Aucun parashop associé à ce compte" });
    const { lat, lng } = req.body;
    if (!lat || !lng) return res.status(400).json({ message: "lat and lng are required." });
    const shop = await ParaShop.findByIdAndUpdate(
      req.user.paraShop,
      { location: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] } },
      { new: true }
    );
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    res.json({ message: "Localisation mise à jour.", shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/parashops/me  [parashop_manager]
exports.deactivateMyShop = async (req, res) => {
  try {
    if (!req.user.paraShop) return res.status(400).json({ message: "Aucun parashop associé à ce compte" });
    const shop = await ParaShop.findById(req.user.paraShop);
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    shop.isActive = false;
    await shop.save();
    res.json({ message: "ParaShop désactivé", shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/parashops  [admin]
exports.create = async (req, res) => {
  try {
    if (req.file?.minioPath) req.body.image = req.file.minioPath;
    const shop = await ParaShop.create(req.body);
    res.status(201).json(shop);
  } catch (err) {
    if (req.file?.minioPath) {
      try { await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath); } catch (e) {}
    }
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/parashops/:id  [admin]
exports.update = async (req, res) => {
  try {
    if (req.file?.minioPath) {
      const shop = await ParaShop.findById(req.params.id);
      if (shop?.image) {
        try { await deleteFile(process.env.MINIO_BUCKET_NAME, shop.image); } catch (e) {}
      }
      req.body.image = req.file.minioPath;
    }
    const shop = await ParaShop.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    res.json(shop);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/parashops/:id  [admin]
exports.remove = async (req, res) => {
  try {
    const shop = await ParaShop.findByIdAndDelete(req.params.id);
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    if (shop.image) {
      try { await deleteFile(process.env.MINIO_BUCKET_NAME, shop.image); } catch (e) {}
    }
    res.json({ message: "ParaShop supprimé" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/parashops/:id/image
exports.getImage = async (req, res) => {
  try {
    const shop = await ParaShop.findById(req.params.id);
    if (!shop || !shop.image) return res.status(404).json({ message: "Image not found" });
    const stream = await getFile(process.env.MINIO_BUCKET_NAME, shop.image);
    const ext = shop.image.split(".").pop().toLowerCase();
    const mimeTypes = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif" };
    sendMinIOImageAsStream(res, stream, mimeTypes[ext] || "image/png");
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/parashops/:id/toggle-active  [admin]
exports.toggleActive = async (req, res) => {
  try {
    const shop = await ParaShop.findById(req.params.id);
    if (!shop) return res.status(404).json({ message: "ParaShop introuvable" });
    shop.isActive = !shop.isActive;
    await shop.save();
    res.json({ message: `ParaShop ${shop.isActive ? "activé" : "désactivé"}`, shop });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
