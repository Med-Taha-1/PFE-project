/**
 * Normalize API responses to a consistent format
 * Handles various response structures from different endpoints
 */

export const normalizeResponse = (response) => {
  if (!response || !response.data) {
    return [];
  }

  const { data } = response;

  // If data is already an array
  if (Array.isArray(data)) {
    return data;
  }

  // Check common data property names
  const commonDataProps = ['data', 'items', 'results', 'records', 'list'];
  for (const prop of commonDataProps) {
    if (Array.isArray(data[prop])) {
      return data[prop];
    }
  }

  // If it's a single object with expected structure, return as array
  if (data._id) {
    return [data];
  }

  return [];
};

/**
 * Extract pagination metadata from API response
 */
export const extractPagination = (response) => {
  if (!response || !response.data) {
    return { page: 1, limit: 10, total: 0 };
  }

  const { data } = response;

  return {
    page: data.page || 1,
    limit: data.limit || 10,
    total: data.total || data.count || 0,
  };
};

/**
 * Get total count from response
 */
export const getCount = (response) => {
  if (!response || !response.data) {
    return 0;
  }

  const { data } = response;
  return data.count || data.total || 0;
};

/**
 * Check if response indicates success
 */
export const isSuccessResponse = (response) => {
  if (!response) return false;

  const { data, status } = response;

  // Check explicit success flag
  if (data.success !== undefined) {
    return data.success === true;
  }

  // Check status code
  if (status && status >= 200 && status < 300) {
    return true;
  }

  return false;
};

/**
 * Extract error message from API error response
 */
export const extractErrorMessage = (error) => {
  if (!error) {
    return "An unknown error occurred";
  }

  // Axios error with response
  if (error.response?.data) {
    const { message, error: errorMsg, msg } = error.response.data;
    return message || errorMsg || msg || "An error occurred";
  }

  // Error message property
  if (error.message) {
    return error.message;
  }

  return "An unknown error occurred";
};

export default {
  normalizeResponse,
  extractPagination,
  getCount,
  isSuccessResponse,
  extractErrorMessage,
};
