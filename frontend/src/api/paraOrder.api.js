import api from "../utils/axiosInstance";

export const paraOrderAPI = {
  getAllOrders:   (params)   => api.get("/paraorders", { params }),
  getMyOrders:   ()         => api.get("/paraorders/my"),
  getOne:        (id)       => api.get(`/paraorders/${id}`),
  trackOrder:    (id, config) => api.get(`/paraorders/track/${id}`, config),
  placeOrder:    (data)     => api.post("/paraorders", data),
  cancelOrder:   (id)       => api.patch(`/paraorders/${id}/cancel`),
  getShopOrders: ()         => api.get("/paraorders/parashop"),
  getDashboard:  ()         => api.get("/paraorders/dashboard"),
  getCustomers:  ()         => api.get("/paraorders/customers"),
  approveOrder:  (id, data) => api.patch(`/paraorders/${id}/approve`, data),
  refuseOrder:   (id, data) => api.patch(`/paraorders/${id}/refuse`, data),
  dispatchOrder: (id, data) => api.patch(`/paraorders/${id}/dispatch`, data),
  deliverOrder:  (id, data) => api.patch(`/paraorders/${id}/deliver`, data),
};