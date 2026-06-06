const { Client } = require('minio');

const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT) || 9000,
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
});

// Créer le bucket s'il n'existe pas
const initMinIO = async () => {
  try {
    const exists = await minioClient.bucketExists(process.env.MINIO_BUCKET_NAME);
    if (!exists) {
      await minioClient.makeBucket(process.env.MINIO_BUCKET_NAME, 'us-east-1');
      console.log(`✅ MinIO bucket '${process.env.MINIO_BUCKET_NAME}' créé`);
    } else {
      console.log(`✅ MinIO bucket '${process.env.MINIO_BUCKET_NAME}' existe déjà`);
    }
  } catch (err) {
    console.error('❌ Erreur MinIO:', err.message);
  }
};

module.exports = { minioClient, initMinIO };