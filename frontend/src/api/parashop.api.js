import api from "../utils/axiosInstance";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const parashopAPI = {
  // Public
  getAll:      (params)  => api.get("/parashops", { params }),
  getNearest:  (params)  => api.get("/parashops/nearest", { params }),
  getOne:      (id)      => api.get(`/parashops/${id}`),
  search:      (q)       => api.get("/parashops/search", { params: { q } }),
  getImage:    (id, shop) => {
    const timestamp = shop?.updatedAt ? new Date(shop.updatedAt).getTime() : '';
    return `${API_BASE}/parashops/${id}/image${timestamp ? `?t=${timestamp}` : ''}`;
  },

  // Parashop manager
  getMyShop:      ()         => api.get("/parashops/me"),
  ensureMyShop:   ()         => api.post("/parashops/me/ensure-shop"),
  updateMyShop:   (formData) => api.put("/parashops/me", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  setMyLocation:  (lat, lng) => api.patch("/parashops/me/location", { lat, lng }),
  deactivateMyShop: ()       => api.delete("/parashops/me"),

  // Admin
  create:      (formData)     => api.post("/parashops", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  update:      (id, formData) => api.put(`/parashops/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:      (id)           => api.delete(`/parashops/${id}`),
  toggleActive:(id)           => api.patch(`/parashops/${id}/toggle-active`),
};
