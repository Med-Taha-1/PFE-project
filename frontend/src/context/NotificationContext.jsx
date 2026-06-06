import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { socket } from "../socket/socket";

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  // Debug: Confirm provider is initialized
  useEffect(() => {
    console.log("✅ NotificationProvider initialized");
  }, []);

  // Add notification
  const addNotification = useCallback((notification) => {
    const id = Date.now();
    const newNotification = {
      id,
      timestamp: new Date(),
      ...notification,
    };

    setNotifications((prev) => [newNotification, ...prev]);

    // Auto-remove after 10 seconds
    setTimeout(() => {
      setNotifications((prev) =>
        prev.filter((n) => n.id !== id)
      );
    }, 10000);

    return id;
  }, []);

  // Remove notification
  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Clear all
  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  // Listen to socket events
  useEffect(() => {
    // Debug: Log connection status
    socket.on("connect", () => {
      console.log("✅ Socket connected:", socket.id);
    });

    socket.on("disconnect", () => {
      console.log("❌ Socket disconnected");
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
    });

    // New order placed
    socket.on("order:created", (data) => {
      console.log("📦 Order created event received:", data);
      addNotification({
        type: "success",
        title: "Nouvelle commande",
        message: `Commande #${data.orderNumber || data._id?.slice(-6)} créée par ${data.customerName || "un client"}`,
        icon: "📦",
        actionType: "order",
        actionId: data._id,
      });
    });

    // Order status changed
    socket.on("order:status-changed", (data) => {
      console.log("🔄 Order status changed event received:", data);
      addNotification({
        type: "info",
        title: "Statut de commande",
        message: `Commande #${data.orderNumber || data._id?.slice(-6)} - ${data.status}`,
        icon: "🔄",
        actionType: "order",
        actionId: data._id,
      });
    });

    // Order cancelled
    socket.on("order:cancelled", (data) => {
      console.log("❌ Order cancelled event received:", data);
      addNotification({
        type: "error",
        title: "Commande annulée",
        message: `Commande #${data.orderNumber || data._id?.slice(-6)} annulée par ${data.user || "le client"}`,
        icon: "❌",
        actionType: "order",
        actionId: data._id,
      });
    });

    // New user registered
    socket.on("user:registered", (data) => {
      console.log("👤 User registered event received:", data);
      addNotification({
        type: "success",
        title: "Nouvel utilisateur",
        message: `${data.name || data.email} s'est inscrit`,
        icon: "👤",
        actionType: "user",
        actionId: data._id,
      });
    });

    // Stock alert
    socket.on("stock:alert", (data) => {
      console.log("⚠️ Stock alert event received:", data);
      addNotification({
        type: "warning",
        title: "Alerte Stock",
        message: `Stock bas pour ${data.medicamentName} à ${data.pharmacyName}`,
        icon: "⚠️",
        actionType: "stock",
        actionId: data._id,
      });
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
      socket.off("order:created");
      socket.off("order:status-changed");
      socket.off("order:cancelled");
      socket.off("user:registered");
      socket.off("stock:alert");
    };
  }, [addNotification]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        addNotification,
        removeNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  
  // Return a safe default if context is not available
  if (!context) {
    console.warn("useNotifications called outside NotificationProvider, returning defaults");
    return {
      notifications: [],
      addNotification: () => {},
      removeNotification: () => {},
      clearAll: () => {},
    };
  }
  return context;
};
