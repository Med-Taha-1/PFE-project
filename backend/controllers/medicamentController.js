const Medicament = require("../models/Medicament");
const Stock = require("../models/Stock");
const { getFile, deleteFile } = require("../utils/minioService");
const { sendMinIOImageAsStream } = require("../utils/minioDownloadHelper");

// ✅ CORRIGÉ: fonction asynchrone pour vérifier si un pharmacien possède un médicament
async function assertPharmacistOwnsMedicament(req, medicamentId) {
  if (req.user.role !== "pharmacist") return true;
  if (!req.user.pharmacy) return false;

  const ownStock = await Stock.findOne({
    medicament: medicamentId,
    pharmacy: req.user.pharmacy,
  }).select("_id");

  return Boolean(ownStock);
}

// ─────────────────────────────────────────────
// PUBLIC
// ─────────────────────────────────────────────

// GET /api/medicaments
// Optional filters: ?search=doliprane&category=antibiotique&requiresPrescription=true
exports.getAll = async (req, res) => {
  try {
    const {
      search,
      category,
      requiresPrescription,
      includeInactive,
      page = 1,
      limit = 20,
    } = req.query;

    // Admin pages can opt-in to seeing inactive entries via ?includeInactive=true
    const filter = includeInactive === "true" ? {} : { isActive: true };

    if (category) filter.category = { $regex: category, $options: "i" };
    if (requiresPrescription !== undefined) {
      filter.requiresPrescription = requiresPrescription === "true";
    }
    if (search) {
      filter.$text = { $search: search };
    }

    const medicaments = await Medicament.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Medicament.countDocuments(filter);

    res.json({ total, page: Number(page), data: medicaments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/medicaments/:id
// Full medicament details — used when user clicks "consult"
exports.getOne = async (req, res) => {
  try {
    const medicament = await Medicament.findById(req.params.id);
    if (!medicament) {
      return res.status(404).json({ message: "Medicament not found." });
    }
    res.json(medicament);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/medicaments/:id/availability
// Shows which pharmacies have this medicament, their stock and price
exports.getAvailability = async (req, res) => {
  try {
    const stocks = await Stock.find({ medicament: req.params.id })
      .populate("pharmacy", "name address phone location isActive")
      .select("quantity price expiryDate isAvailable isLowStock isExpired pharmacy");

    // Only show active pharmacies with available (non-expired) stock
    const available = stocks.filter(
      (s) => s.pharmacy && s.pharmacy.isActive && s.isAvailable && !s.isExpired
    );

    res.json({
      medicamentId: req.params.id,
      availableIn: available.length,
      data: available
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// ADMIN + PHARMACIST (OWN DATA)
// ─────────────────────────────────────────────

// POST /api/medicaments
//
// Design:
// - Admin: maintains the global medicament catalog (no pharmacy / no stock).
// - Pharmacist: creates a Stock entry tied to their pharmacy. If a global
//   catalog entry with the same name already exists, it is reused; otherwise
//   the missing medicament is added to the global catalog first.
exports.create = async (req, res) => {
  let createdMedicamentId = null; // for rollback on Stock failure
  let createdNew = false;

  try {
    if (req.file?.minioPath) {
      req.body.image = req.file.minioPath;
    }

    // ---------- PHARMACIST FLOW ----------
    if (req.user.role === "pharmacist") {
      if (!req.user.pharmacy) {
        if (req.file?.minioPath) {
          try { await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath); } catch {}
        }
        return res.status(400).json({
          message: "No pharmacy is assigned to this pharmacist account.",
        });
      }

      const { price, quantity = 0, lowStockThreshold = 10, expiryDate = null } = req.body;
      if (price === undefined || price === "") {
        if (req.file?.minioPath) {
          try { await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath); } catch {}
        }
        return res.status(400).json({
          message: "price is required when a pharmacist adds a medicament.",
        });
      }

      // Reuse catalog entry if it already exists (case-insensitive match on name).
      let medicament = null;
      if (req.body.name) {
        medicament = await Medicament.findOne({
          name: { $regex: `^${escapeRegex(req.body.name)}$`, $options: "i" },
        });
      }

      if (!medicament) {
        // Build catalog payload (drop pharmacist-specific stock fields)
        const catalogPayload = { ...req.body };
        delete catalogPayload.price;
        delete catalogPayload.quantity;
        delete catalogPayload.lowStockThreshold;
        delete catalogPayload.expiryDate;

        medicament = await Medicament.create(catalogPayload);
        createdMedicamentId = medicament._id;
        createdNew = true;
      }

      // Prevent duplicate stock entry for the same pharmacy
      const existingStock = await Stock.findOne({
        medicament: medicament._id,
        pharmacy: req.user.pharmacy,
      });
      if (existingStock) {
        if (createdNew) await Medicament.findByIdAndDelete(medicament._id);
        if (req.file?.minioPath && createdNew) {
          try { await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath); } catch {}
        }
        return res.status(409).json({
          message: "This medicament is already in your pharmacy's stock.",
        });
      }

      await Stock.create({
        medicament: medicament._id,
        pharmacy: req.user.pharmacy,
        price,
        quantity,
        lowStockThreshold,
        expiryDate,
      });

      return res.status(201).json(medicament);
    }

    // ---------- ADMIN FLOW (global catalog) ----------
    const medicament = await Medicament.create(req.body);
    createdMedicamentId = medicament._id;
    return res.status(201).json(medicament);
  } catch (err) {
    // Rollback any artifacts created before the failure
    if (createdMedicamentId && createdNew) {
      try { await Medicament.findByIdAndDelete(createdMedicamentId); } catch {}
    }
    if (req.file?.minioPath) {
      try {
        await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath);
        console.log(`🗑️ Deleted orphaned image: ${req.file.minioPath}`);
      } catch (deleteErr) {
        console.error("Error deleting orphaned image:", deleteErr);
      }
    }

    // Duplicate catalog name -> 409 instead of 500
    if (err && err.code === 11000) {
      return res.status(409).json({ message: "A medicament with this name already exists." });
    }
    // Validation errors -> 400; everything else -> 500
    const status = err?.name === "ValidationError" ? 400 : 500;
    return res.status(status).json({ message: err.message });
  }
};

// Escape user input before using it in a RegExp
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// PUT /api/medicaments/:id
exports.update = async (req, res) => {
  try {
    const canUpdate = await assertPharmacistOwnsMedicament(req, req.params.id);
    if (!canUpdate)
      return res.status(403).json({ message: "Access denied. You can only update medicaments in your pharmacy." });

    // Whitelist: only accept fields that belong to the global Medicament catalog.
    // FormData submissions may contain extra fields (price/quantity/etc.) that
    // belong to Stock — silently ignore them here.
    const allowed = [
      "name",
      "description",
      "category",
      "manufacturer",
      "requiresPrescription",
      "dosage",
      "sideEffects",
      "isActive",
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    // Coerce checkbox/boolean strings coming from multipart/form-data
    if (typeof update.requiresPrescription === "string") {
      update.requiresPrescription = update.requiresPrescription === "true";
    }
    if (typeof update.isActive === "string") {
      update.isActive = update.isActive === "true";
    }

    // If new image uploaded, delete old one and update
    if (req.file?.minioPath) {
      const existing = await Medicament.findById(req.params.id).select("image");
      if (existing?.image) {
        try {
          await deleteFile(process.env.MINIO_BUCKET_NAME, existing.image);
        } catch (err) {
          console.error("Error deleting old image:", err.message);
        }
      }
      update.image = req.file.minioPath;
    }

    const medicament = await Medicament.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true, context: "query" }
    );
    if (!medicament) {
      return res.status(404).json({ message: "Medicament not found." });
    }
    return res.json(medicament);
  } catch (err) {
    console.error("UPDATE MEDICAMENT ERROR:", err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: "A medicament with this name already exists." });
    }
    const status = err?.name === "ValidationError" || err?.name === "CastError" ? 400 : 500;
    return res.status(status).json({ message: err.message });
  }
};

// DELETE /api/medicaments/:id
exports.remove = async (req, res) => {
  try {
    const canRemove = await assertPharmacistOwnsMedicament(req, req.params.id);
    if (!canRemove)
      return res.status(403).json({ message: "Access denied. You can only delete medicaments in your pharmacy." });

    if (req.user.role === "pharmacist") {
      await Stock.deleteOne({ medicament: req.params.id, pharmacy: req.user.pharmacy });

      const hasOtherStock = await Stock.exists({ medicament: req.params.id });
      if (hasOtherStock) {
        return res.json({ message: "Stock entry removed from your pharmacy. Medicament kept for other pharmacies." });
      }
    }

    const medicament = await Medicament.findByIdAndDelete(req.params.id);
    if (!medicament) {
      return res.status(404).json({ message: "Medicament not found." });
    }

    // Delete image from MinIO if exists
    if (medicament.image) {
      try {
        await deleteFile(process.env.MINIO_BUCKET_NAME, medicament.image);
      } catch (err) {
        console.error("Error deleting image:", err);
      }
    }

    // Also clean up all stock entries for this medicament
    await Stock.deleteMany({ medicament: req.params.id });
    res.json({ message: "Medicament and its stock entries deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/medicaments/:id/image
// Retrieve medicament image from MinIO
exports.getImage = async (req, res) => {
  try {
    const medicament = await Medicament.findById(req.params.id);
    if (!medicament || !medicament.image) {
      return res.status(404).json({ message: "Image not found." });
    }

    let stream;
    try {
      stream = await getFile(process.env.MINIO_BUCKET_NAME, medicament.image);
    } catch (minioErr) {
      // The DB has an image path but the object is missing in MinIO.
      // Treat as "not found" instead of 500 so the UI fallback kicks in
      // cleanly and the server log isn't spammed with stack traces.
      if (minioErr?.code === "NoSuchKey") {
        console.warn(
          `⚠️ Medicament ${medicament._id} references missing MinIO object: ${medicament.image}`
        );
        return res.status(404).json({ message: "Image not found in storage." });
      }
      throw minioErr;
    }

    // Detect mime type from file extension
    const ext = medicament.image.split(".").pop().toLowerCase();
    const mimeTypes = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      bmp: "image/bmp",
      svg: "image/svg+xml",
      avif: "image/avif",
      heic: "image/heic",
      heif: "image/heif",
      tif: "image/tiff",
      tiff: "image/tiff"
    };
    const mimeType = mimeTypes[ext] || "application/octet-stream";

    sendMinIOImageAsStream(res, stream, mimeType);
  } catch (err) {
    console.error("getImage error:", err);
    res.status(500).json({ message: err.message });
  }
};