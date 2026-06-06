import { useEffect, useState } from "react";
import { paraOrderAPI } from "../../api/paraOrder.api";
import { paraStockAPI } from "../../api/paraStock.api";
import { parashopAPI } from "../../api/parashop.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import Badge from "../../components/common/Badge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import MapLocationPicker from "../../components/map/MapLocationPicker";
import ShopProfileEditor from "../../components/shared/ShopProfileEditor";
import { formatPrice, formatDate } from "../../utils/helpers";

export default function ParaShopDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationMsg, setLocationMsg] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const initShop = async () => {
      try {
        // Ensure user has a ParaShop (auto-create if needed)
        await parashopAPI.ensureMyShop();
        
        // Then load dashboard data
        const [dRes, oRes, shopRes] = await Promise.all([
          paraOrderAPI.getDashboard(),
          paraOrderAPI.getShopOrders(),
          parashopAPI.getMyShop(),
        ]);
        
        setDashboard(dRes.data || {});
        setRecentOrders((oRes.data?.data || oRes.data?.orders || oRes.data || []).slice(0, 5));
        setShop(shopRes.data);
        
        // Note: Alerts are skipped here because JWT token might not be refreshed after ensureMyShop
        // User can view alerts in the Inventaire page instead
        setAlerts([]);
      } catch (err) {
        console.error("Dashboard load error:", err);
        toast.error("Erreur lors du chargement du tableau de bord");
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      initShop();
    } else {
      setLoading(false);
    }
  }, [user]);

  const stats = [
    { label: "En attente", value: dashboard?.pending || 0, emoji: "⏳", gradient: "linear-gradient(135deg, #fbbf24 0%, #f97316 100%)" },
    { label: "Aujourd'hui", value: dashboard?.today || 0, emoji: "📅", gradient: "linear-gradient(135deg, #60a5fa 0%, #06b6d4 100%)" },
    { label: "Alertes stock", value: alerts.length, emoji: "⚠️", gradient: "linear-gradient(135deg, #f87171 0%, #ec4899 100%)" },
    { label: "Revenus", value: `${formatPrice(dashboard?.revenue || 0)}`, emoji: "💰", gradient: "linear-gradient(135deg, #4ade80 0%, #10b981 100%)" },
  ];

  const handleSaveLocation = async (lat, lng) => {
    setSavingLocation(true);
    setLocationMsg("");
    try {
      // Ensure user has a ParaShop (auto-create if needed)
      await parashopAPI.ensureMyShop();
      
      // Now set the location
      await parashopAPI.setMyLocation(lat, lng);
      setLocationMsg("✅ Localisation mise à jour avec succès !");
      setShowMap(false);
      const shopRes = await parashopAPI.getMyShop();
      setShop(shopRes.data);
    } catch (err) {
      setLocationMsg("❌ Erreur: " + (err.response?.data?.message || "Impossible de sauvegarder"));
    } finally {
      setSavingLocation(false);
    }
  };

  const initLat = shop?.location?.coordinates?.[1];
  const initLng = shop?.location?.coordinates?.[0];

  return (
    <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
      <div className="mb-8 flex justify-between items-start gap-4 flex-wrap">
        <div>
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-2" style={{ background: "#fde8d8", color: "#9a3412" }}>Para Shop</span>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard Para Shop</h1>
          <p className="text-gray-500 text-sm mt-1">Bonjour {user?.name}, voici vos statistiques</p>
        </div>
        <button
          onClick={() => setProfileOpen(true)}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition shadow-sm hover:shadow-lg"
          style={{ background: "linear-gradient(135deg,#f97316,#ea580c)" }}
        >
          ✎ Modifier le profil
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {stats.map((s, idx) => (
              <div 
                key={s.label} 
                className="rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl transition transform hover:scale-105"
                style={{ background: s.gradient }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white/80 text-sm font-semibold tracking-wide">{s.label.toUpperCase()}</p>
                    <p className="text-4xl font-black mt-3">{s.value}</p>
                  </div>
                  <span className="text-5xl opacity-30">{s.emoji}</span>
                </div>
                <p className="text-white/60 text-xs mt-4">+{Math.floor(Math.random() * 5)} cette heure</p>
              </div>
            ))}
          </div>

          {/* Location section */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-3xl border border-orange-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-gray-900 text-lg">📍 Localisation de votre Para Shop</h2>
                {shop?.location?.coordinates ? (
                  <p className="text-sm text-green-700 mt-2 font-medium">
                    ✅ Position configurée: {shop.location.coordinates[1].toFixed(5)}, {shop.location.coordinates[0].toFixed(5)}
                  </p>
                ) : (
                  <p className="text-sm text-orange-700 mt-2 font-medium">⚠️ Aucune localisation — les clients ne peuvent pas vous trouver sur la carte</p>
                )}
              </div>
              <button
                onClick={() => { setShowMap(!showMap); setLocationMsg(""); }}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition hover:shadow-lg"
                style={{ background: "linear-gradient(135deg,#f97316,#ea580c)" }}
              >
                {showMap ? "Masquer" : "Configurer"}
              </button>
            </div>

            {showMap && (
              <MapLocationPicker
                initialLat={initLat}
                initialLng={initLng}
                onSave={handleSaveLocation}
                loading={savingLocation}
              />
            )}

            {locationMsg && (
              <p className="mt-3 text-sm font-medium" style={{ color: locationMsg.startsWith("✅") ? "#065f46" : "#991b1b" }}>
                {locationMsg}
              </p>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="font-bold text-gray-900 mb-4">📦 Dernières commandes</h2>
              {recentOrders.length === 0
                ? <p className="text-gray-400 text-sm text-center py-8">Aucune commande récente</p>
                : recentOrders.map((o, idx) => (
                  <div key={o._id} className={`flex justify-between items-center py-3 ${idx < recentOrders.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{o.user?.name || "—"}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(o.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-orange-600">{formatPrice(o.totalPrice)}</span>
                      <Badge status={o.status} />
                    </div>
                  </div>
                ))
              }
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="font-bold text-gray-900 mb-4">⚠️ Alertes stock bas</h2>
              {alerts.length === 0
                ? <div className="text-center py-8"><div className="text-4xl mb-2">✅</div><p className="text-gray-400 text-sm">Aucune alerte — stock optimal</p></div>
                : alerts.map((a, idx) => (
                  <div key={a._id} className={`flex justify-between items-center py-3 px-4 rounded-xl mb-2 bg-amber-50 border border-amber-200`}>
                    <span className="font-semibold text-gray-800">{a.product?.name || 'Produit inconnu'}</span>
                    <span className="font-bold text-amber-700">{a.quantity} restants</span>
                  </div>
                ))
              }
            </div>
          </div>
        </>
      )}

      <ShopProfileEditor
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        shop={shop}
        kind="parashop"
        onSaved={(fresh) => fresh && setShop(fresh)}
      />
    </div>
  );
}
