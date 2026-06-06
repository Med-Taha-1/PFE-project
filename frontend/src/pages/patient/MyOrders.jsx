import { useEffect, useState } from "react";
import { orderAPI } from "../../api/order.api";
import { paraOrderAPI } from "../../api/paraOrder.api";
import OrderCard from "../../components/orders/OrderCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [paraOrders, setParaOrders] = useState([]);
  const [tab, setTab] = useState("pharmacy");
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    Promise.all([
      orderAPI.getMyOrders(),
      paraOrderAPI.getMyOrders()
    ])
      .then(([{ data: o }, { data: p }]) => {
        const ordersData = o?.data || o?.orders || o || [];
        const paraOrdersData = p?.data || p?.orders || p || [];
        setOrders(ordersData);
        setParaOrders(paraOrdersData);
      })
      .catch((err) => {
        console.error("Error loading orders:", err);
        toast.error("Erreur lors du chargement des commandes");
      })
      .finally(() => setLoading(false));
  }, []);

  const cancelOrder = async (id) => {
    try {
      await orderAPI.cancelOrder(id);
      setOrders((prev) => prev.map((o) => o._id === id ? { ...o, status: "cancelled" } : o));
      toast.success("Commande annulée");
    } catch (err) {
      toast.error(err.response?.data?.message || "Impossible d'annuler");
    }
  };

  const cancelParaOrder = async (id) => {
    try {
      await paraOrderAPI.cancelOrder(id);
      setParaOrders((prev) => prev.map((o) => o._id === id ? { ...o, status: "cancelled" } : o));
      toast.success("Commande annulée");
    } catch (err) {
      toast.error(err.response?.data?.message || "Impossible d'annuler");
    }
  };

  const displayed = tab === "pharmacy" ? orders : paraOrders;

  return (
    <div className="flex-1 w-full min-h-screen relative" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      
      {/* Floating background elements */}
      <div className="absolute top-20 left-5 w-72 h-72 rounded-full opacity-8 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute -bottom-10 right-5 w-96 h-96 rounded-full opacity-8 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="mb-10 animate-slide-in-down">
          <div className="flex items-center gap-3 mb-3">
            <div className="px-4 py-1.5 rounded-full text-xs font-bold tracking-wider" style={{ 
              background: "linear-gradient(135deg, #e8f4f8 0%, #f0faf8 100%)",
              color: "#0e6f5c"
            }}>
              📦 MES COMMANDES
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-3 text-gray-900">
            Historique de vos commandes
          </h1>
          <p className="text-gray-600 text-lg">
            Suivez l'état de vos commandes en temps réel
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-8 flex gap-3 animate-slide-in-up" style={{ animationDelay: "0.1s" }}>
          {[
            { value: "pharmacy", label: "🏥 Pharmacie", count: orders.length },
            { value: "parashop", label: "💊 Para Shop", count: paraOrders.length }
          ].map(t => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`px-6 py-3 rounded-2xl font-bold transition-all group ${
                tab === t.value
                  ? "bg-gradient-primary text-white shadow-lg scale-105"
                  : "bg-white border-2 border-gray-100 text-gray-700 hover:border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span className={`inline-flex items-center gap-2 ${tab === t.value ? 'text-white' : 'text-gray-700'}`}>
                {t.label}
                <span className={`px-2.5 py-1 rounded-full text-sm font-bold ${
                  tab === t.value 
                    ? "bg-white/20 text-white" 
                    : "bg-gray-100 text-gray-700"
                }`}>
                  {t.count}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Orders Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <LoadingSpinner />
          </div>
        ) : displayed.length === 0 ? (
          <div className="animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
            <div className="rounded-3xl border-2 border-gray-100/50 p-12 bg-white/80 backdrop-blur-sm text-center card-product">
              <div className="text-7xl mb-4 animate-float-medium">📦</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Aucune commande</h3>
              <p className="text-gray-600 mb-8 text-lg">
                Vous n'avez pas encore passé de commande. Commencez à explorer maintenant!
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => window.location.href = "/pharmacies"}
                  className="btn-modern px-8 py-3 rounded-xl bg-gradient-primary text-white font-bold text-lg hover:shadow-lg"
                >
                  🏥 Explorer les pharmacies
                </button>
                <button
                  onClick={() => window.location.href = "/parashops"}
                  className="btn-modern px-8 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-bold text-lg hover:border-gray-300 hover:bg-gray-50"
                >
                  💊 Explorer les para shops
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
            {displayed.map((o, idx) => (
              <div
                key={o._id}
                className="stagger-item"
                style={{ animationDelay: `${0.15 + idx * 0.1}s` }}
              >
                <OrderCard
                  order={o}
                  type={tab}
                  onCancel={tab === "pharmacy" ? cancelOrder : cancelParaOrder}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}