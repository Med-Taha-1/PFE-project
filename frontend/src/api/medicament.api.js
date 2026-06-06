import api from "../utils/axiosInstance";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const medicamentAPI = {
  getAll:         (params)     => api.get("/medicaments", { params }),
  search:         (q)          => api.get("/medicaments", { params: { search: q, limit: 10 } }),
  getOne:         (id)         => api.get(`/medicaments/${id}`),
  getImage:       (id, medicament) => {
    const timestamp = medicament?.updatedAt ? new Date(medicament.updatedAt).getTime() : '';
    return `${API_BASE}/medicaments/${id}/image${timestamp ? `?t=${timestamp}` : ''}`;
  },
  getAvailability:(id)         => api.get(`/medicaments/${id}/availability`),
  create:         (formData)   => api.post("/medicaments", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  update:         (id, formData) => api.put(`/medicaments/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:         (id)         => api.delete(`/medicaments/${id}`),
};
