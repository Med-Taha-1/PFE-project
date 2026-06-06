import api from "../utils/axiosInstance";

export const stockAPI = {
  getByPharmacy: (pharmacyId) => api.get(`/stock/pharmacy/${pharmacyId}`),
  getAlerts:     (pharmacyId) => api.get(`/stock/alerts/${pharmacyId}`),
  create:        (data)       => api.post("/stock", data),
  updateQuantity:(id, data)   => api.patch(`/stock/${id}/quantity`, data),
  update:        (id, data)   => api.put(`/stock/${id}`, data),
  remove:        (id)         => api.delete(`/stock/${id}`),
};