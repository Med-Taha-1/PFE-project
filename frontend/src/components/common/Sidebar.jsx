import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  HomeIcon,
  UsersIcon,
  BuildingStorefrontIcon,
  BeakerIcon,
  ShoppingCartIcon,
  ChartBarIcon,
  CubeIcon,
  ClipboardDocumentListIcon,
  MapPinIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";

const adminLinks = [
  { to: "/admin", label: "Dashboard", icon: HomeIcon, end: true },
  { to: "/admin/users", label: "Utilisateurs", icon: UsersIcon },
  { to: "/admin/pharmacies", label: "Pharmacies", icon: BuildingStorefrontIcon },
  { to: "/admin/parashops", label: "Para Shops", icon: BuildingStorefrontIcon },
  { to: "/admin/medicaments", label: "Médicaments", icon: BeakerIcon },
  { to: "/admin/paraproducts", label: "Paramédical", icon: BeakerIcon },
  { to: "/admin/orders", label: "Commandes", icon: ShoppingCartIcon },
];

const pharmacistLinks = [
  { to: "/pharmacist/dashboard", label: "Dashboard", icon: HomeIcon },
  { to: "/pharmacist/stock", label: "Stock", icon: CubeIcon },
  { to: "/pharmacist/orders", label: "Commandes", icon: ClipboardDocumentListIcon },
  { to: "/pharmacist/medicaments", label: "Médicaments", icon: BeakerIcon },
];

const parashopLinks = [
  { to: "/parashop/dashboard", label: "Dashboard", icon: ChartBarIcon },
  { to: "/parashop/stock", label: "Inventaire", icon: CubeIcon },
  { to: "/parashop/orders", label: "Commandes", icon: ClipboardDocumentListIcon },
];

const userLinks = [
  { to: "/", label: "Accueil", icon: HomeIcon, end: true },
  { to: "/pharmacies", label: "Pharmacies", icon: MapPinIcon },
  { to: "/parashops", label: "Para Shops", icon: BuildingStorefrontIcon },
  { to: "/orders", label: "Mes commandes", icon: ClipboardDocumentListIcon },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  const links =
    user?.role === "admin"
      ? adminLinks
      : user?.role === "pharmacist"
      ? pharmacistLinks
      : user?.role === "parashop_manager"
      ? parashopLinks
      : user?.role === "user"
      ? userLinks
      : [];

  if (!links.length) return null;

  const handleLogout = () => {
    if (window.confirm("Êtes-vous sûr de vouloir vous déconnecter ?")) {
      logout();
    }
  };

  return (
    <aside className="w-64 min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 border-r border-slate-700 flex flex-col py-6 px-3 shadow-xl">
      {/* Logo/Brand */}
      <div className="mb-8 px-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center">
            <span className="text-white font-bold text-lg">💊</span>
          </div>
          <div>
            <p className="text-white font-bold text-lg">Pharma</p>
            <p className="text-blue-300 text-xs">Connect</p>
          </div>
        </div>
      </div>

      {/* User Profile Card */}
      {user && (
        <div className="mb-6 px-3">
          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl border border-blue-400 shadow-lg">
            <div className="w-10 h-10 rounded-lg bg-white bg-opacity-20 flex items-center justify-center flex-shrink-0 backdrop-blur">
              <span className="text-white text-sm font-bold uppercase">{user.name?.charAt(0)}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-blue-100 capitalize">{user.role === "pharmacist" ? "🏥 Pharmacien" : user.role === "admin" ? "👑 Admin" : user.role}</p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Menu */}
      <nav className="flex-1 space-y-1">
        <p className="text-xs font-bold text-blue-300 uppercase tracking-widest px-3 mb-3">Menu</p>
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/50"
                  : "text-gray-300 hover:bg-slate-700 hover:text-white"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-5 w-5 flex-shrink-0 ${isActive ? "text-white" : "text-gray-400"}`} />
                <span>{label}</span>
                {isActive && <div className="ml-auto w-2 h-2 rounded-full bg-white"></div>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="space-y-2 border-t border-slate-700 pt-4">
        <button className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-gray-300 hover:bg-slate-700 hover:text-white transition-all">
          <Cog6ToothIcon className="h-5 w-5 text-gray-400" />
          <span>Paramètres</span>
        </button>
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-all"
        >
          <ArrowRightOnRectangleIcon className="h-5 w-5" />
          <span>Déconnecter</span>
        </button>
      </div>
    </aside>
  );
}
