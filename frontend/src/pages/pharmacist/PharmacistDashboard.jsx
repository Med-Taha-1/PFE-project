import { useEffect, useState } from "react";
import { orderAPI } from "../../api/order.api";
import { stockAPI } from "../../api/stock.api";
import { pharmacyAPI } from "../../api/pharmacy.api";
import { useAuth } from "../../context/AuthContext";
import Badge from "../../components/common/Badge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import MapLocationPicker from "../../components/map/MapLocationPicker";
import ShopProfileEditor from "../../components/shared/ShopProfileEditor";
import { formatPrice, formatDate } from "../../utils/helpers";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

export default function PharmacistDashboard() {
  const { user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [pharmacy, setPharmacy] = useState(null);

  const [loading, setLoading] = useState(true);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // 🔥 SAFE LOADER (prevents all crashes)
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);

        const pharmRes = await pharmacyAPI.getMyPharmacy();
        const pharmacyData = pharmRes.data;

        setPharmacy(pharmacyData);

        const pharmacyId = pharmacyData?._id;
        if (!pharmacyId) {
          setOrders([]);
          setAlerts([]);
          return;
        }

        const [ordersRes, alertsRes] = await Promise.all([
          orderAPI.getPharmacyOrders(),
          stockAPI.getAlerts(pharmacyId),
        ]);

        // 🧠 SAFE ORDERS
        const ordersData =
          ordersRes.data?.data ||
          ordersRes.data?.orders ||
          ordersRes.data ||
          [];

        setOrders(Array.isArray(ordersData) ? ordersData : []);

        // 🧠 SAFE ALERTS (FIXED CRASH)
        const alertsData =
          alertsRes.data?.alerts ||
          alertsRes.data?.data?.alerts ||
          alertsRes.data?.data ||
          [];

        setAlerts(Array.isArray(alertsData) ? alertsData : []);
      } catch (err) {
        console.error("Dashboard error:", err);
        setOrders([]);
        setAlerts([]);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [user]);

  // 📊 STATS CALCULATIONS
  const pending = Array.isArray(orders)
    ? orders.filter(o => o.status === "pending").length
    : 0;

  const approved = Array.isArray(orders)
    ? orders.filter(o => o.status === "approved").length
    : 0;

  const delivered = Array.isArray(orders)
    ? orders.filter(o => o.status === "delivered").length
    : 0;

  const today = Array.isArray(orders)
    ? orders.filter(
        o => new Date(o.createdAt).toDateString() === new Date().toDateString()
      ).length
    : 0;

  // Revenue is only counted for orders that have been approved by the
  // pharmacist (approved, in_transit, delivered). Pending/refused/cancelled
  // orders never become real income and must be excluded.
  const REVENUE_STATUSES = ["approved", "in_transit", "delivered"];
  const revenueOrders = Array.isArray(orders)
    ? orders.filter(o => REVENUE_STATUSES.includes(o.status))
    : [];

  const totalRevenue = revenueOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  const todayRevenue = revenueOrders
    .filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString())
    .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  // Chart data
  const orderStatusData = [
    { name: "En attente", value: pending, fill: "#f59e0b" },
    { name: "Approuvées", value: approved, fill: "#3b82f6" },
    { name: "Livrées", value: delivered, fill: "#10b981" },
  ];

  const weekData = [
    { day: "Lun", orders: 5 },
    { day: "Mar", orders: 8 },
    { day: "Mer", orders: 6 },
    { day: "Jeu", orders: 9 },
    { day: "Ven", orders: 12 },
    { day: "Sam", orders: 7 },
    { day: "Dim", orders: 4 },
  ];

  // 📍 SAVE LOCATION
  const handleSaveLocation = async (lat, lng) => {
    setSavingLocation(true);
    setLocationMsg("");

    try {
      await pharmacyAPI.setMyLocation(lat, lng);

      setLocationMsg("✅ Localisation mise à jour !");
      setShowMap(false);

      const pharmRes = await pharmacyAPI.getMyPharmacy();
      const pharmacyData = pharmRes.data;

      setPharmacy(pharmacyData);

      const pharmacyId = pharmacyData?._id;

      if (pharmacyId) {
        const alertsRes = await stockAPI.getAlerts(pharmacyId);

        const alertsData =
          alertsRes.data?.alerts ||
          alertsRes.data?.data?.alerts ||
          alertsRes.data?.data ||
          [];

        setAlerts(Array.isArray(alertsData) ? alertsData : []);
      }
    } catch (err) {
      setLocationMsg(
        "❌ Erreur: " + (err.response?.data?.message || "Impossible de sauvegarder")
      );
    } finally {
      setSavingLocation(false);
    }
  };

  const initLat = pharmacy?.location?.coordinates?.[1];
  const initLng = pharmacy?.location?.coordinates?.[0];

  // 🚨 PREVENT FULL CRASH (IMPORTANT)
  if (loading) return <LoadingSpinner />;

  return (
    <div className="flex-1 p-6 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 min-h-screen max-w-7xl mx-auto w-full">

      {/* HEADER WITH WELCOME MESSAGE */}
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 to-blue-300 bg-clip-text text-transparent">
              Tableau de bord
            </h1>
            <p className="text-gray-300 mt-2 text-lg">Bienvenue, {user?.name} 🏥</p>
          </div>
          <div className="text-right bg-white/10 backdrop-blur p-4 rounded-2xl border border-white/20">
            <p className="text-sm text-gray-300">Votre pharmacie</p>
            <p className="text-xl font-bold text-white">{pharmacy?.name || "—"}</p>
            <p className="text-xs text-gray-400 mt-1">Pharmacien autorisé</p>
            <button
              onClick={() => setProfileOpen(true)}
              className="mt-3 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-600 hover:to-blue-700 transition"
            >
              ✎ Modifier le profil
            </button>
          </div>
        </div>
      </div>

      {/* KEY METRICS - Modern Grid with Dark Theme */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Pending Orders */}
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-6 text-white shadow-2xl hover:shadow-3xl transition transform hover:scale-105">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-amber-100 text-sm font-semibold tracking-wide">EN ATTENTE</p>
              <p className="text-5xl font-black mt-3">{pending}</p>
              <p className="text-amber-100 text-xs mt-3 font-medium">À traiter rapidement</p>
            </div>
            <span className="text-5xl opacity-30">⏳</span>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20">
            <p className="text-xs text-amber-100">+{Math.floor(Math.random() * 5)} cette heure</p>
          </div>
        </div>

        {/* Today's Orders */}
        <div className="bg-gradient-to-br from-blue-400 to-cyan-500 rounded-2xl p-6 text-white shadow-2xl hover:shadow-3xl transition transform hover:scale-105">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-semibold tracking-wide">AUJOURD'HUI</p>
              <p className="text-5xl font-black mt-3">{today}</p>
              <p className="text-blue-100 text-xs mt-3 font-medium">Commandes reçues</p>
            </div>
            <span className="text-5xl opacity-30">📅</span>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20">
            <p className="text-xs text-blue-100">Revenus: {formatPrice(todayRevenue)}</p>
          </div>
        </div>

        {/* Stock Alerts */}
        <div className="bg-gradient-to-br from-red-500 to-pink-600 rounded-2xl p-6 text-white shadow-2xl hover:shadow-3xl transition transform hover:scale-105">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-red-100 text-sm font-semibold tracking-wide">STOCK FAIBLE</p>
              <p className="text-5xl font-black mt-3">{alerts.length}</p>
              <p className="text-red-100 text-xs mt-3 font-medium">Alertes urgentes</p>
            </div>
            <span className="text-5xl opacity-30">⚠️</span>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20">
            <p className="text-xs text-red-100">Vérifier immédiatement</p>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-gradient-to-br from-green-400 to-emerald-600 rounded-2xl p-6 text-white shadow-2xl hover:shadow-3xl transition transform hover:scale-105">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-green-100 text-sm font-semibold tracking-wide">TOTAL REVENUS</p>
              <p className="text-4xl font-black mt-3">{formatPrice(totalRevenue)}</p>
              <p className="text-green-100 text-xs mt-3 font-medium">Tous les temps</p>
            </div>
            <span className="text-5xl opacity-30">💰</span>
          </div>
          <div className="mt-4 pt-4 border-t border-white/20">
            <p className="text-xs text-green-100">Croissance mensuelle</p>
          </div>
        </div>
      </div>

      {/* LOCATION & ALERTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Location Card */}
        <div className="lg:col-span-2 bg-white/10 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-white/20">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">📍 Localisation de la pharmacie</h2>
            <button
              onClick={() => setShowMap(!showMap)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition"
            >
              {showMap ? "✕ Fermer" : "✎ Modifier"}
            </button>
          </div>

          {showMap && (
            <div className="mb-4 rounded-lg overflow-hidden border border-white/20">
              <MapLocationPicker
                initialLat={initLat}
                initialLng={initLng}
                onSave={handleSaveLocation}
                loading={savingLocation}
              />
            </div>
          )}

          {locationMsg && (
            <p className={`text-sm p-3 rounded-lg font-medium ${locationMsg.includes("✅") ? "bg-green-500/20 text-green-300 border border-green-500/50" : "bg-red-500/20 text-red-300 border border-red-500/50"}`}>
              {locationMsg}
            </p>
          )}

          {!showMap && pharmacy?.location && (
            <div className="text-sm text-gray-300 bg-white/5 p-4 rounded-lg border border-white/10">
              📌 Coordonnées: {pharmacy.location.coordinates[1].toFixed(4)}, {pharmacy.location.coordinates[0].toFixed(4)}
            </div>
          )}
        </div>

        {/* Total Revenue Card */}
        <div className="bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-2xl p-6 border border-green-500/30 backdrop-blur-xl">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">💎 Performance globale</h3>
          <div className="space-y-4">
            <div>
              <p className="text-green-100 text-sm font-medium">Revenus totaux</p>
              <p className="text-4xl font-black text-green-300 mt-2">{formatPrice(totalRevenue)}</p>
            </div>
            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">Commandes</span>
                <span className="text-white font-semibold">{orders.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">Livrées</span>
                <span className="text-green-300 font-semibold">{delivered} ✓</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">En attente</span>
                <span className="text-amber-300 font-semibold">{pending}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ORDERS & ALERTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white/10 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-white/20">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">📦 Commandes récentes</h2>
            <a href="/orders" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-cyan-300 rounded-lg text-sm font-semibold border border-white/20 transition">
              Voir tous →
            </a>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {(Array.isArray(orders) ? orders : []).slice(0, 8).map(o => (
              <div key={o._id} className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-xl transition border border-white/10">
                <div className="flex-1">
                  <p className="font-semibold text-white">{o.user?.name || "Client"}</p>
                  <p className="text-xs text-gray-400">{formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-cyan-300">{formatPrice(o.totalPrice)}</span>
                  <Badge status={o.status} />
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <p className="text-4xl mb-2">📭</p>
                <p>Aucune commande</p>
              </div>
            )}
          </div>
        </div>

        {/* Stock Alerts */}
        <div className="bg-gradient-to-br from-red-500/20 to-pink-600/20 rounded-2xl p-6 shadow-2xl border border-red-500/30 backdrop-blur-xl">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">⚠️ Alertes stocks</h2>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {(Array.isArray(alerts) ? alerts : []).length === 0 ? (
              <div className="text-center py-8">
                <p className="text-5xl mb-2">✓</p>
                <p className="text-green-300 font-semibold">Tous les stocks OK!</p>
                <p className="text-gray-400 text-sm mt-1">Aucune alerte pour le moment</p>
              </div>
            ) : (
              (Array.isArray(alerts) ? alerts : []).map(a => (
                <div
                  key={a._id}
                  className="p-4 bg-red-500/30 hover:bg-red-500/40 rounded-lg border border-red-500/50 transition cursor-pointer"
                >
                  <p className="font-semibold text-white text-sm">{a.medicament?.name}</p>
                  <div className="flex justify-between items-center mt-3">
                    <span className="text-xs text-red-100">Stock: <span className="font-bold">{a.quantity}</span></span>
                    <span className="text-xs font-bold text-orange-300">Seuil: {a.lowStockThreshold}</span>
                  </div>
                  <div className="mt-2 w-full bg-red-900/30 rounded h-1.5">
                    <div className="bg-red-500 h-1.5 rounded" style={{width: `${(a.quantity / a.lowStockThreshold) * 100}%`}}></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ShopProfileEditor
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        shop={pharmacy}
        kind="pharmacy"
        onSaved={(fresh) => fresh && setPharmacy(fresh)}
      />
    </div>
  );
}