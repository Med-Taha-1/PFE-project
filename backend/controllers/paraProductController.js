const ParaProduct = require("../models/ParaProduct");
const ParaStock   = require("../models/ParaStock");
const { getFile, deleteFile } = require("../utils/minioService");
const { sendMinIOImageAsStream } = require("../utils/minioDownloadHelper");

// GET /api/paraproducts
exports.getAll = async (req, res) => {
  try {
    const { search, category, includeInactive, page = 1, limit = 20 } = req.query;
    // Admin pages can opt-in to seeing inactive entries via ?includeInactive=true
    const filter = includeInactive === "true" ? {} : { isActive: true };

    if (search)   filter.$text = { $search: search };
    if (category) filter.category = category;

    const skip     = (parseInt(page) - 1) * parseInt(limit);
    const products = await ParaProduct.find(filter).skip(skip).limit(parseInt(limit));
    const total    = await ParaProduct.countDocuments(filter);

    res.json({ total, page: parseInt(page), data: products });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraproducts/:id
exports.getOne = async (req, res) => {
  try {
    const product = await ParaProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Produit introuvable" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraproducts/:id/availability
exports.getAvailability = async (req, res) => {
  try {
    const stocks = await ParaStock.find({
      product:  req.params.id,
      quantity: { $gt: 0 },
    }).populate("paraShop", "name address phone location");

    const data = stocks.map((s) => ({
      paraShop:         s.paraShop,
      price:            s.price,
      quantity:         s.quantity,
      isLowStock:       s.isLowStock,
      isExpired:        s.isExpired,
    }));

    res.json({ count: data.length, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/paraproducts  [admin / parashop_manager]
exports.create = async (req, res) => {
  try {
    if (req.file?.minioPath) {
      req.body.image = req.file.minioPath;
    }
    // Coerce boolean strings from multipart/form-data
    if (typeof req.body.isActive === "string") {
      req.body.isActive = req.body.isActive === "true";
    }
    const product = await ParaProduct.create(req.body);
    return res.status(201).json(product);
  } catch (err) {
    if (req.file?.minioPath) {
      try {
        await deleteFile(process.env.MINIO_BUCKET_NAME, req.file.minioPath);
        console.log(`🗑️ Deleted orphaned image: ${req.file.minioPath}`);
      } catch (deleteErr) {
        console.error("Error deleting orphaned image:", deleteErr);
      }
    }
    console.error("CREATE PARAPRODUCT ERROR:", err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: "Un produit avec ce nom existe déjà." });
    }
    const status = err?.name === "ValidationError" || err?.name === "CastError" ? 400 : 500;
    return res.status(status).json({ message: err.message });
  }
};

// PUT /api/paraproducts/:id  [admin / parashop_manager]
exports.update = async (req, res) => {
  try {
    // Whitelist catalog fields only — stock-level fields belong to ParaStock.
    const allowed = [
      "name",
      "description",
      "category",
      "brand",
      "manufacturer",
      "dosage",
      "skinType",
      "usage",
      "warnings",
      "isActive",
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    if (typeof update.isActive === "string") {
      update.isActive = update.isActive === "true";
    }

    if (req.file?.minioPath) {
      const existing = await ParaProduct.findById(req.params.id).select("image");
      if (existing?.image) {
        try {
          await deleteFile(process.env.MINIO_BUCKET_NAME, existing.image);
        } catch (err) {
          console.error("Error deleting old image:", err.message);
        }
      }
      update.image = req.file.minioPath;
    }

    const product = await ParaProduct.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
      context: "query",
    });
    if (!product) return res.status(404).json({ message: "Produit introuvable" });
    return res.json(product);
  } catch (err) {
    console.error("UPDATE PARAPRODUCT ERROR:", err);
    if (err && err.code === 11000) {
      return res.status(409).json({ message: "Un produit avec ce nom existe déjà." });
    }
    const status = err?.name === "ValidationError" || err?.name === "CastError" ? 400 : 500;
    return res.status(status).json({ message: err.message });
  }
};

// DELETE /api/paraproducts/:id  [admin]
// Supprime aussi les entrées ParaStock associées
exports.remove = async (req, res) => {
  try {
    const product = await ParaProduct.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Produit introuvable" });
    if (product.image) {
      try {
        await deleteFile(process.env.MINIO_BUCKET_NAME, product.image);
      } catch (err) {
        console.error("Error deleting image:", err);
      }
    }
    await ParaStock.deleteMany({ product: req.params.id });
    res.json({ message: "Produit et stocks associés supprimés" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraproducts/:id/image
exports.getImage = async (req, res) => {
  try {
    const product = await ParaProduct.findById(req.params.id);
    if (!product || !product.image) {
      return res.status(404).json({ message: "Image not found" });
    }
    let stream;
    try {
      stream = await getFile(process.env.MINIO_BUCKET_NAME, product.image);
    } catch (minioErr) {
      if (minioErr?.code === "NoSuchKey") {
        console.warn(
          `⚠️ ParaProduct ${product._id} references missing MinIO object: ${product.image}`
        );
        return res.status(404).json({ message: "Image not found in storage." });
      }
      throw minioErr;
    }
    const ext = product.image.split(".").pop().toLowerCase();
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
// GET /api/paraproducts/search?q= — autocomplete suggestions
exports.search = async (req, res) => {
  try {
    const { q = "", limit = 10 } = req.query;
    if (!q.trim()) return res.json({ data: [] });
    const products = await require("../models/ParaProduct").find({
      isActive: true,
      $or: [
        { name: { $regex: q, $options: "i" } },
        { category: { $regex: q, $options: "i" } },
        { brand: { $regex: q, $options: "i" } }
      ]
    }).select("name category brand image").limit(Number(limit));
    res.json({ data: products });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
