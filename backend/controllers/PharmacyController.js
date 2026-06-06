const Pharmacy = require("../models/Pharmacy");
const User = require("../models/User");
const { getFile, deleteFile } = require("../utils/minioService");
const { sendMinIOImageAsStream } = require("../utils/minioDownloadHelper");

// ─────────────────────────────────────────────
// PUBLIC
// ─────────────────────────────────────────────

// GET /api/pharmacies/nearest?lat=36.8&lng=10.18&maxDistance=5000
exports.getNearest = async (req, res) => {
  try {
    const { lat, lng, maxDistance = 10000 } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ message: "lat and lng query parameters are required." });
    }
    const pharmacies = await Pharmacy.find({
      isActive: true,
      location: {
        $nearSphere: {
          $geometry: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(maxDistance)
        }
      }
    }).select("-__v");

    const withDistance = pharmacies.map((p) => {
      const obj = p.toObject();
      obj.distanceMetres = haversineMetres(parseFloat(lat), parseFloat(lng), p.location.coordinates[1], p.location.coordinates[0]);
      return obj;
    });
    res.json({ count: withDistance.length, data: withDistance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/pharmacies/search?q=pharma  — for search autocomplete suggestions
exports.search = async (req, res) => {
  try {
    const { q = "", limit = 10 } = req.query;
    if (!q.trim()) return res.json({ data: [] });
    const pharmacies = await Pharmacy.find({
      isActive: true,
      $or: [
        { name: { $regex: q, $options: "i" } },
        { address: { $regex: q, $options: "i" } }
      ]
    }).select("name address location phone").limit(Number(limit));
    res.json({ data: pharmacies });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/pharmacies — list all
exports.getAll = async (req, res) => {
  try {
    const { search, active } = req.query;
    const filter = {};
    if (active !== undefined) filter.isActive = active === "true";
    if (search) filter.name = { $regex: search, $options: "i" };
    const pharmacies = await Pharmacy.find(filter).sort({ name: 1 });
    res.json({ count: pharmacies.length, data: pharmacies });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/pharmacies/:id
exports.getOne = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id);
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    res.json(pharmacy);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// PHARMACIST — manage their own pharmacy
// ─────────────────────────────────────────────

// GET /api/pharmacies/me/pharmacy
exports.getMyPharmacy = async (req, res) => {
  try {
    if (!req.user.pharmacy) return res.status(404).json({ message: "No pharmacy assigned to this account." });
    const pharmacy = await Pharmacy.findById(req.user.pharmacy);
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    res.json(pharmacy);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/pharmacies/me/pharmacy — pharmacist updates own pharmacy info
exports.updateMyPharmacy = async (req, res) => {
  try {
    if (!req.user.pharmacy) return res.status(400).json({ message: "No pharmacy assigned." });
    if (req.file?.minioPath) {
      const pharmacy = await Pharmacy.findById(req.user.pharmacy);
      if (pharmacy?.image) {
        try { await deleteFile(process.env.MINIO_BUCKET_NAME, pharmacy.image); } catch (e) {}
      }
      req.body.image = req.file.minioPath;
    }
    const pharmacy = await Pharmacy.findByIdAndUpdate(req.user.pharmacy, req.body, { new: true, runValidators: true });
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    res.json(pharmacy);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/pharmacies/me/location — pharmacist sets their pharmacy location on map
exports.setMyLocation = async (req, res) => {
  try {
    if (!req.user.pharmacy) return res.status(400).json({ message: "No pharmacy assigned to this account." });
    const { lat, lng } = req.body;
    if (!lat || !lng) return res.status(400).json({ message: "lat and lng are required." });
    const pharmacy = await Pharmacy.findByIdAndUpdate(
      req.user.pharmacy,
      { location: { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] } },
      { new: true }
    );
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    res.json({ message: "Location updated successfully.", pharmacy });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// ADMIN ONLY
// ─────────────────────────────────────────────

exports.create = async (req, res) => {
  try {
    if (req.file?.minioPath) req.body.image = req.file.minioPath;
    const pharmacy = await Pharmacy.create(req.body);
    res.status(201).json(pharmacy);
  } catch (err) {
    if (req.file?.minioPath) {
      try { await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath); } catch (e) {}
    }
    res.status(400).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    if (req.file?.minioPath) {
      const pharmacy = await Pharmacy.findById(req.params.id);
      if (pharmacy?.image) {
        try { await deleteFile(process.env.MINIO_BUCKET_NAME, pharmacy.image); } catch (e) {}
      }
      req.body.image = req.file.minioPath;
    }
    const pharmacy = await Pharmacy.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    res.json(pharmacy);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findByIdAndDelete(req.params.id);
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    if (pharmacy.image) {
      try { await deleteFile(process.env.MINIO_BUCKET_NAME, pharmacy.image); } catch (e) {}
    }
    res.json({ message: "Pharmacy deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleActive = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id);
    if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found." });
    pharmacy.isActive = !pharmacy.isActive;
    await pharmacy.save();
    res.json({ message: `Pharmacy ${pharmacy.isActive ? "activated" : "deactivated"}.`, pharmacy });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getImage = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.params.id);
    if (!pharmacy || !pharmacy.image) return res.status(404).json({ message: "Image not found." });
    const stream = await getFile(process.env.MINIO_BUCKET_NAME, pharmacy.image);
    const ext = pharmacy.image.split(".").pop().toLowerCase();
    const mimeTypes = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif" };
    sendMinIOImageAsStream(res, stream, mimeTypes[ext] || "image/png");
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// HELPER
// ─────────────────────────────────────────────
function haversineMetres(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
