import api from "../utils/axiosInstance";

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  confirmOAuth: (data) => api.post("/auth/confirm-oauth", data),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),  // ✅ Changé: verify-email au lieu de verify
  forgotPassword: (data) => api.post("/auth/forgot-password", data),
  resetPassword: (token, data) => api.put(`/auth/reset-password/${token}`, data),
  getMe: () => api.get("/auth/me"),
  updateMe: (data) => api.patch("/auth/update-me", data),
  changePassword: (data) => api.patch("/auth/change-password", data),
  logout: () => api.post("/auth/logout"),
  getActiveSessions: () => api.get("/auth/sessions"),
  logoutAllDevices: () => api.post("/auth/logout-all"),
  uploadProfileImage: (formData) => api.post("/auth/upload-profile-image", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  }),
  deleteProfileImage: () => api.delete("/auth/profile-image"),
  getProfileImage: (userId, { bust } = {}) =>
    api.get(`/auth/profile/${userId}/image`, {
      responseType: "blob",
      params: bust ? { t: bust } : undefined,
    }),
};