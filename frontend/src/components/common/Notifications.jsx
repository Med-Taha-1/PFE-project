import { useState } from "react";

export default function Notifications() {
  const [open, setOpen] = useState(false);

  const notifications = [
    { id: 1, text: "New order received", type: "success" },
    { id: 2, text: "System alert: High load", type: "warning" },
    { id: 3, text: "New user registered", type: "info" },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition"
      >
        🔔
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="p-3 font-semibold border-b dark:border-gray-800">
            Notifications
          </div>

          {notifications.map((n) => (
            <div
              key={n.id}
              className="p-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {n.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}