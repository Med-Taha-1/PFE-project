import api from "../utils/axiosInstance";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const pharmacyAPI = {
  // Public
  getAll:     (params) => api.get("/pharmacies", { params }),
  getNearest: (params) => api.get("/pharmacies/nearest", { params }),
  getOne:     (id)     => api.get(`/pharmacies/${id}`),
  search:     (q)      => api.get("/pharmacies/search", { params: { q } }),
  getImage:   (id, pharmacy) => {
    const timestamp = pharmacy?.updatedAt ? new Date(pharmacy.updatedAt).getTime() : '';
    return `${API_BASE}/pharmacies/${id}/image${timestamp ? `?t=${timestamp}` : ''}`;
  },

  // Pharmacist — own pharmacy
  getMyPharmacy:  ()         => api.get("/pharmacies/me/pharmacy"),
  updateMyPharmacy:(formData) => api.put("/pharmacies/me/pharmacy", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  setMyLocation:  (lat, lng) => api.patch("/pharmacies/me/location", { lat, lng }),

  // Admin
  create:      (formData) => api.post("/pharmacies", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  update:      (id, formData) => api.put(`/pharmacies/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:      (id) => api.delete(`/pharmacies/${id}`),
  toggleActive:(id) => api.patch(`/pharmacies/${id}/toggle-active`),
};
