import api from "../utils/axiosInstance";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const paraProductAPI = {
  getAll:         (params)     => api.get("/paraproducts", { params }),
  search:         (q)          => api.get("/paraproducts/search", { params: { q } }),
  getOne:         (id)         => api.get(`/paraproducts/${id}`),
  getImage:       (id, product) => {
    const timestamp = product?.updatedAt ? new Date(product.updatedAt).getTime() : '';
    return `${API_BASE}/paraproducts/${id}/image${timestamp ? `?t=${timestamp}` : ''}`;
  },
  getAvailability:(id)         => api.get(`/paraproducts/${id}/availability`),
  create:         (formData)   => api.post("/paraproducts", formData, { headers: { "Content-Type": "multipart/form-data" } }),
  update:         (id, formData) => api.put(`/paraproducts/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } }),
  remove:         (id)         => api.delete(`/paraproducts/${id}`),
};
