import { useState } from "react";
import { useNotifications } from "../../context/NotificationContext";
import { useNavigate } from "react-router-dom";

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { notifications, removeNotification } = useNotifications();
  const navigate = useNavigate();

  const handleNotificationClick = (notification) => {
    if (notification.actionType === "order") {
      navigate(`/admin/orders`);
    } else if (notification.actionType === "stock") {
      navigate(`/admin`);
    }
    removeNotification(notification.id);
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200 text-green-800";
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "error":
        return "bg-red-50 border-red-200 text-red-800";
      default:
        return "bg-blue-50 border-blue-200 text-blue-800";
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition"
      >
        🔔
        {notifications.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
            {notifications.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="p-3 font-semibold border-b dark:border-gray-800 flex justify-between items-center">
            Notifications
            {notifications.length > 0 && (
              <button
                onClick={() => {
                  notifications.forEach((n) =>
                    removeNotification(n.id)
                  );
                }}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Effacer tout
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-400">
              <p>Aucune notification</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`p-3 border-b last:border-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition ${getNotificationColor(
                    n.type
                  )}`}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-lg">{n.icon || "📬"}</span>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{n.title}</p>
                      <p className="text-xs mt-0.5 opacity-75">
                        {n.message}
                      </p>
                      <p className="text-xs mt-1 opacity-50">
                        {new Date(n.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeNotification(n.id);
                      }}
                      className="text-gray-400 hover:text-gray-600 text-xs"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}