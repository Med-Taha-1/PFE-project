import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000, // 10 second timeout
});

// Track refresh token requests to prevent multiple simultaneous refreshes
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor: attach token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Enable request cancellation support
  config.signal = config.signal || new AbortController().signal;
  console.log("📤 API Request:", config.method?.toUpperCase(), config.url, "| BaseURL:", api.defaults.baseURL);
  return config;
});

// Response interceptor: handle token refresh and errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Prevent infinite retry loops
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue the request to retry after token is refreshed
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem("refreshToken");
        if (refreshToken) {
          const response = await axios.post(
            `${import.meta.env.VITE_API_URL || "http://localhost:3000/api"}/auth/refresh`,
            { refreshToken },
            { timeout: 5000 }
          );

          const newToken = response.data.token;
          localStorage.setItem("token", newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          processQueue(null, newToken);
          isRefreshing = false;

          return api(originalRequest);
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Clear auth data and redirect to login
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        window.location.href = "/login";
        isRefreshing = false;
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    if (error.response?.status === 403) {
      console.error("❌ Forbidden:", error.response?.data?.message);
    } else if (error.response?.status === 404) {
      // Only log 404 if not marked as "expected"
      if (!error.config?.suppressErrorLog) {
        console.error("❌ Not Found:", error.response?.data?.message);
      }
    } else if (error.response?.status === 429) {
      console.error("❌ Too many requests. Please try again later.");
    } else if (error.code === 'ECONNABORTED') {
      console.error("❌ Request timeout - backend not responding");
    } else if (!error.response) {
      console.error("❌ Network error - cannot reach backend:", error.message);
    }

    return Promise.reject(error);
  }
);

export default api;