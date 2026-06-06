import api from "../utils/axiosInstance";

export const orderAPI = {
  getAllOrders:   (params)   => api.get("/orders", { params }),
  getPharmacyOrders: ()     => api.get("/orders/pharmacy"),
  getMyOrders:   ()         => api.get("/orders/my"),
  getOne:        (id)       => api.get(`/orders/${id}`),
  trackOrder:    (id, config) => api.get(`/orders/track/${id}`, config),
  placeOrder:    (formData) => api.post("/orders", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  cancelOrder:   (id)       => api.patch(`/orders/${id}/cancel`),
  approveOrder:  (id, data) => api.patch(`/orders/${id}/approve`, data),
  refuseOrder:   (id, data) => api.patch(`/orders/${id}/refuse`, data),
  dispatchOrder: (id, data) => api.patch(`/orders/${id}/dispatch`, data),
  deliverOrder:  (id, data) => api.patch(`/orders/${id}/deliver`, data),
  downloadOrdonnance: (id)  => api.get(`/orders/${id}/ordonnance/download`, {
    responseType: "blob",
  }),
};