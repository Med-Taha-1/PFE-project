import api from "../utils/axiosInstance";

export const paraStockAPI = {
  getByShop:      (paraShopId) => api.get(`/parastock/parashop/${paraShopId}`),
  getAlerts:      (paraShopId) => api.get(`/parastock/alerts/${paraShopId}`),
  create:         (data)       => api.post("/parastock", data),
  createOrUpdate: (data)       => api.post("/parastock", data),
  updateQuantity: (id, data)   => api.patch(`/parastock/${id}/quantity`, data),
  update:         (id, data)   => api.put(`/parastock/${id}`, data),
  remove:         (id)         => api.delete(`/parastock/${id}`),
};
