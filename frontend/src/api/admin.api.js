import api from "../utils/axiosInstance";

export const adminAPI = {
  getAllUsers: () => api.get("/admin/users"),

  getUser: (id) => api.get(`/admin/users/${id}`),

  assignRole: (id, data) =>
    api.patch(`/admin/users/${id}/role`, data),

  toggleApproval: (id) =>
    api.patch(`/admin/users/${id}/approve`),

  deleteUser: (id) =>
    api.delete(`/admin/users/${id}`),

  // ✅ correct function name
  forceVerifyUser: (id) =>
    api.patch(`/admin/users/${id}/force-verify`),
};