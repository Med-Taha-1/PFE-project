const multer = require("multer");
const path = require("path");
const { uploadFile } = require("../utils/minioService");

// File-size limit shared across upload types
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// Image filter: accepts any image/* MIME type (jpg, jpeg, png, webp, gif,
// svg, bmp, avif, heic, tiff, ...).
const imageFilter = (req, file, cb) => {
  if (!file.mimetype || !file.mimetype.startsWith("image/")) {
    return cb(new Error("Only image files are allowed."), false);
  }

  if (file.size > MAX_FILE_SIZE) {
    return cb(new Error("File size exceeds 5MB limit."), false);
  }

  cb(null, true);
};

// PDF/document filter: accepts any image/* OR application/pdf
const pdfFilter = (req, file, cb) => {
  const isImage = file.mimetype && file.mimetype.startsWith("image/");
  const isPdf = file.mimetype === "application/pdf";

  if (!isImage && !isPdf) {
    return cb(new Error("Only image or PDF files are allowed."), false);
  }

  if (file.size > MAX_FILE_SIZE) {
    return cb(new Error("File size exceeds 5MB limit."), false);
  }

  cb(null, true);
};

// Use memory storage - files are in memory, not on disk
const memoryStorage = multer.memoryStorage();

// Create multer instances with proper validation
const uploadMemory = multer({
  storage: memoryStorage,
  fileFilter: imageFilter,
  limits: { fileSize: MAX_FILE_SIZE }
});

const uploadPdfMemory = multer({
  storage: memoryStorage,
  fileFilter: pdfFilter,
  limits: { fileSize: MAX_FILE_SIZE }
});

// ==================== IMAGE UPLOADS ====================

// Medicament image upload
const uploadMedicamentImageMemory = uploadMemory.single("image");
exports.uploadMedicamentImage = (req, res, next) => {
  uploadMedicamentImageMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `medicament-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `medicaments/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};

// Pharmacy image upload
const uploadPharmacyImageMemory = uploadMemory.single("image");
exports.uploadPharmacyImage = (req, res, next) => {
  uploadPharmacyImageMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `pharmacy-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `pharmacies/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};

// Para-product image upload
const uploadParaProductImageMemory = uploadMemory.single("image");
exports.uploadParaProductImage = (req, res, next) => {
  uploadParaProductImageMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `paraproduct-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `paraproducts/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};

// Para-shop image upload
const uploadParaShopImageMemory = uploadMemory.single("image");
exports.uploadParaShopImage = (req, res, next) => {
  uploadParaShopImageMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `parashop-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `parashops/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};

// ==================== ORDONNANCE (PDF) UPLOAD ====================

// ✅ CORRIGÉ: upload direct to MinIO with PDF validation
const uploadOrdonnanceMemory = uploadPdfMemory.single("ordonnance");
exports.uploadOrdonnance = (req, res, next) => {
  uploadOrdonnanceMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `ordonnance-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `ordonnances/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};

// ==================== RECEIVE ORDONNANCE (NO UPLOAD) ====================
// ✅ CORRIGÉ: only receives file into memory without uploading with PDF validation
// Used by orderController.placeOrder to validate first, then upload if valid
const receiveOrdonnanceMemory = uploadPdfMemory.single("ordonnance");
exports.receiveOrdonnance = (req, res, next) => {
  receiveOrdonnanceMemory(req, res, (err) => {
    if (err) return next(err);
    // Just pass file buffer and metadata - NO UPLOAD YET
    // The controller will upload after validation
    next();
  });
};

// ==================== PROFILE IMAGE UPLOAD ====================

const uploadProfileImageMemory = uploadMemory.single("profileImage");
exports.uploadProfileImage = (req, res, next) => {
  uploadProfileImageMemory(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const ext = path.extname(req.file.originalname).toLowerCase();
      const filename = `profile-${req.user._id}-${Date.now()}${ext}`;
      const objectName = `profiles/${filename}`;

      await uploadFile(
        process.env.MINIO_BUCKET_NAME,
        objectName,
        req.file.buffer,
        req.file.size,
        req.file.mimetype
      );

      req.file.minioPath = objectName;
      next();
    } catch (err) {
      console.error("MinIO upload error:", err);
      next(err);
    }
  });
};
// Alias: uploadProductImage = uploadParaProductImage (used in paraProductRoutes)
exports.uploadProductImage = exports.uploadParaProductImage;
