import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { useState } from "react";

import {
  HomeIcon,
  UsersIcon,
  BuildingStorefrontIcon,
  BeakerIcon,
  ShoppingCartIcon,
  BellIcon,
  SparklesIcon,
  ArrowRightOnRectangleIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";

const links = [
  { to: "/admin", label: "Dashboard", icon: HomeIcon, end: true },
  { to: "/admin/users", label: "Utilisateurs", icon: UsersIcon },
  { to: "/admin/pharmacies", label: "Pharmacies", icon: BuildingStorefrontIcon },
  { to: "/admin/parashops", label: "Para Shops", icon: BuildingStorefrontIcon },
  { to: "/admin/medicaments", label: "Médicaments", icon: BeakerIcon },
  { to: "/admin/paraproducts", label: "Paramédical", icon: BeakerIcon },
  { to: "/admin/orders", label: "Commandes", icon: ShoppingCartIcon },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { notifications, removeNotification } = useNotifications();

  const [dark, setDark] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900 transition-all">

        {/* SIDEBAR */}
        <aside className="w-64 min-h-screen bg-white dark:bg-gray-950 border-r border-gray-100 dark:border-gray-800 flex flex-col py-6 px-4 shadow-xl">

          {/* LOGO */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl flex items-center justify-center bg-gradient-to-tr from-blue-500 to-emerald-400 shadow-md">
                <SparklesIcon className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-gray-900 dark:text-white">
                Pharma<span className="text-blue-500">Connect</span>
              </span>
            </div>
          </div>

          {/* USER CARD */}
          {user && (
            <div className="mb-6 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 border dark:border-gray-700">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {user.name}
              </p>
              <p className="text-xs text-gray-500 capitalize">{user.role}</p>
            </div>
          )}

          {/* NAV */}
          <nav className="flex-1 space-y-1">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-blue-500 to-emerald-400 text-white shadow-md"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* LOGOUT */}
          <button
            onClick={handleLogout}
            className="mt-6 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
            Déconnexion
          </button>
        </aside>

        {/* MAIN */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* TOP BAR */}
          <div className="h-14 bg-white dark:bg-gray-950 border-b dark:border-gray-800 flex items-center justify-between px-6">

            <h1 className="text-sm font-semibold text-gray-700 dark:text-white">
              Admin Panel
            </h1>

            <div className="flex items-center gap-3">

              {/* DARK MODE TOGGLE */}
              <button
                onClick={() => setDark(!dark)}
                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                {dark ? (
                  <SunIcon className="w-5 h-5 text-yellow-400" />
                ) : (
                  <MoonIcon className="w-5 h-5 text-gray-600" />
                )}
              </button>

              {/* NOTIFICATIONS */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 relative"
                >
                  <BellIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  {notifications.length > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl shadow-lg z-50 max-h-96 overflow-hidden flex flex-col">
                    <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">Notifications</p>
                      {notifications.length > 0 && (
                        <button
                          onClick={() => {
                            notifications.forEach((n) => removeNotification(n.id));
                          }}
                          className="text-xs text-gray-500 hover:text-gray-700"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                    
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-gray-400">
                        <p className="text-sm">Aucune notification</p>
                      </div>
                    ) : (
                      <div className="overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className="p-3 border-b dark:border-gray-700 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition"
                          >
                            <div className="flex items-start gap-2">
                              <span className="text-lg">{n.icon || "📬"}</span>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{n.title}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{n.message}</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                  {new Date(n.timestamp).toLocaleTimeString()}
                                </p>
                              </div>
                              <button
                                onClick={() => removeNotification(n.id)}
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
            </div>
          </div>

          {/* PAGE CONTENT */}
          <div className="flex-1 p-6 bg-gray-50 dark:bg-gray-900">
            <Outlet />
          </div>

        </div>
      </div>
    </div>
  );
}