import api from './axiosInstance';
import { extractErrorMessage } from './responseNormalizer';

/**
 * Make API call with automatic retry on failure
 * Retries with exponential backoff for transient errors
 */
export const apiCallWithRetry = async (
  method,
  url,
  data = null,
  config = {},
  maxRetries = 3
) => {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      let response;

      switch (method.toUpperCase()) {
        case 'GET':
          response = await api.get(url, config);
          break;
        case 'POST':
          response = await api.post(url, data, config);
          break;
        case 'PUT':
          response = await api.put(url, data, config);
          break;
        case 'PATCH':
          response = await api.patch(url, data, config);
          break;
        case 'DELETE':
          response = await api.delete(url, config);
          break;
        default:
          throw new Error(`Unknown HTTP method: ${method}`);
      }

      return response;
    } catch (error) {
      lastError = error;

      // Don't retry for client errors (4xx) except 408 (timeout) and 429 (rate limit)
      const status = error.response?.status;
      if (status && status >= 400 && status < 500) {
        if (status !== 408 && status !== 429) {
          throw error;
        }
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s, etc.
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));

      console.log(`Retry attempt ${attempt + 1}/${maxRetries} for ${method.toUpperCase()} ${url}`);
    }
  }

  throw lastError;
};

/**
 * Safe API call wrapper with error handling
 * Returns { success, data, error }
 */
export const apiCall = async (
  method,
  url,
  data = null,
  config = {},
  withRetry = true
) => {
  try {
    const apiFn = withRetry
      ? () => apiCallWithRetry(method, url, data, config)
      : () => api[method.toLowerCase()](url, data, config);

    const response = await apiFn();
    return {
      success: true,
      data: response.data,
      status: response.status,
    };
  } catch (error) {
    const errorMessage = extractErrorMessage(error);
    console.error(`❌ API Error [${method} ${url}]:`, errorMessage);

    return {
      success: false,
      error: errorMessage,
      status: error.response?.status,
      data: error.response?.data,
    };
  }
};

/**
 * Custom hook for paginated API calls
 */
export const usePaginatedApi = (url, pageNumber = 1, pageSize = 10) => {
  const queryParams = `?page=${pageNumber}&limit=${pageSize}`;
  return apiCall('GET', `${url}${queryParams}`);
};

export default {
  apiCallWithRetry,
  apiCall,
  usePaginatedApi,
};
