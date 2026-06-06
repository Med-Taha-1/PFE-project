/**
 * Standardized API response format
 * All API endpoints should use these functions for consistent responses
 */

/**
 * Success response
 * @param {*} data - Response data
 * @param {string} message - Optional success message
 * @param {object} meta - Optional metadata (pagination, etc.)
 * @returns {object} Standardized success response
 */
const successResponse = (data = null, message = "Success", meta = null) => {
  return {
    success: true,
    message,
    data,
    ...(meta && { meta }),
    timestamp: new Date().toISOString()
  };
};

/**
 * Error response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {*} details - Additional error details (development only)
 * @returns {object} Standardized error response
 */
const errorResponse = (message = "An error occurred", statusCode = 500, details = null) => {
  return {
    success: false,
    message,
    statusCode,
    ...(process.env.NODE_ENV === 'development' && details && { details }),
    timestamp: new Date().toISOString()
  };
};

/**
 * Paginated response with metadata
 * @param {array} data - Array of items
 * @param {number} total - Total count
 * @param {number} page - Current page (1-indexed)
 * @param {number} limit - Items per page
 * @param {string} message - Optional message
 * @returns {object} Standardized paginated response
 */
const paginatedResponse = (data, total, page = 1, limit = 10, message = "Success") => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    success: true,
    message,
    data,
    meta: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    },
    timestamp: new Date().toISOString()
  };
};

/**
 * Middleware to attach response functions to res object
 * Usage: app.use(responseHandler);
 * Then use: res.success(data), res.error(), res.paginated(), etc.
 */
const responseHandler = (req, res, next) => {
  res.success = (data = null, message = "Success", meta = null) => {
    return res.status(200).json(successResponse(data, message, meta));
  };

  res.created = (data = null, message = "Created") => {
    return res.status(201).json(successResponse(data, message));
  };

  res.error = (message = "An error occurred", statusCode = 500, details = null) => {
    return res.status(statusCode).json(errorResponse(message, statusCode, details));
  };

  res.badRequest = (message = "Bad Request", details = null) => {
    return res.status(400).json(errorResponse(message, 400, details));
  };

  res.unauthorized = (message = "Unauthorized", details = null) => {
    return res.status(401).json(errorResponse(message, 401, details));
  };

  res.forbidden = (message = "Forbidden", details = null) => {
    return res.status(403).json(errorResponse(message, 403, details));
  };

  res.notFound = (message = "Not Found", details = null) => {
    return res.status(404).json(errorResponse(message, 404, details));
  };

  res.conflict = (message = "Conflict", details = null) => {
    return res.status(409).json(errorResponse(message, 409, details));
  };

  res.paginated = (data, total, page = 1, limit = 10, message = "Success") => {
    return res.status(200).json(paginatedResponse(data, total, page, limit, message));
  };

  next();
};

module.exports = {
  successResponse,
  errorResponse,
  paginatedResponse,
  responseHandler
};
