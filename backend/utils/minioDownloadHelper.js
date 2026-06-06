/**
 * Send MinIO file as download response
 * @param {Response} res - Express response object
 * @param {Stream} fileStream - MinIO file stream
 * @param {string} filename - Filename to send to client
 * @param {string} mimeType - Content type
 */
const sendMinIOFileAsDownload = (res, fileStream, filename, mimeType = 'application/octet-stream') => {
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  
  fileStream.pipe(res);

  fileStream.on('error', (err) => {
    console.error('Stream error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to download file' });
    }
  });
};

/**
 * Send MinIO image as inline stream (display in browser)
 * @param {Response} res - Express response object
 * @param {Stream} fileStream - MinIO file stream
 * @param {string} mimeType - Content type (e.g., "image/png")
 */
const sendMinIOImageAsStream = (res, fileStream, mimeType = 'image/png') => {
  res.setHeader('Content-Type', mimeType);
  // Only set a default cache policy if the caller hasn't already chosen one.
  // (Profile avatar route disables caching to avoid stale images after re-upload.)
  if (!res.getHeader('Cache-Control')) {
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache 1 hour
  }

  fileStream.pipe(res);

  fileStream.on('error', (err) => {
    console.error('Stream error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to load image' });
    }
  });
};

module.exports = {
  sendMinIOFileAsDownload,
  sendMinIOImageAsStream
};
