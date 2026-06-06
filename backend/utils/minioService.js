const { minioClient } = require('../config/minio');
const { Readable } = require('stream');

/**
 * Upload file to MinIO
 * @param {string} bucketName - MinIO bucket name
 * @param {string} objectName - Path/name in bucket (e.g., "ordonnances/file.pdf")
 * @param {Buffer|Stream} fileData - File content
 * @param {number} fileSize - File size in bytes
 * @param {string} mimeType - Content type (e.g., "application/pdf")
 */
const uploadFile = async (bucketName, objectName, fileData, fileSize, mimeType = 'application/octet-stream') => {
  try {
    const metadata = {
      'Content-Type': mimeType
    };

    // Convert Buffer to Stream if needed
    const stream = Buffer.isBuffer(fileData) ? Readable.from(fileData) : fileData;

    await minioClient.putObject(
      bucketName,
      objectName,
      stream,
      fileSize,
      metadata
    );

    console.log(`✅ File uploaded: ${bucketName}/${objectName}`);
    return { success: true, objectName };
  } catch (err) {
    console.error(`❌ Upload error: ${err.message}`);
    throw err;
  }
};

/**
 * Get file from MinIO
 * @param {string} bucketName - MinIO bucket name
 * @param {string} objectName - Path/name in bucket
 */
const getFile = async (bucketName, objectName) => {
  try {
    const stream = await minioClient.getObject(bucketName, objectName);
    console.log(`✅ File retrieved: ${bucketName}/${objectName}`);
    return stream;
  } catch (err) {
    console.error(`❌ Download error: ${err.message}`);
    throw err;
  }
};

/**
 * Delete file from MinIO
 * @param {string} bucketName - MinIO bucket name
 * @param {string} objectName - Path/name in bucket
 */
const deleteFile = async (bucketName, objectName) => {
  try {
    await minioClient.removeObject(bucketName, objectName);
    console.log(`✅ File deleted: ${bucketName}/${objectName}`);
    return { success: true };
  } catch (err) {
    console.error(`❌ Delete error: ${err.message}`);
    throw err;
  }
};

/**
 * Generate presigned URL (for sharing)
 * @param {string} bucketName - MinIO bucket name
 * @param {string} objectName - Path/name in bucket
 * @param {number} expiry - Expiry time in seconds (default: 24 hours)
 */
const getPresignedUrl = async (bucketName, objectName, expiry = 86400) => {
  try {
    const url = await minioClient.presignedGetObject(bucketName, objectName, expiry);
    console.log(`✅ Presigned URL generated: ${objectName}`);
    return url;
  } catch (err) {
    console.error(`❌ Presigned URL error: ${err.message}`);
    throw err;
  }
};

module.exports = {
  uploadFile,
  getFile,
  deleteFile,
  getPresignedUrl
};
