import { useEffect, useState } from "react";
import { paraOrderAPI } from "../../api/paraOrder.api";
import Badge from "../../components/common/Badge";
import Modal from "../../components/common/Modal";
import OrderTimeline from "../../components/orders/OrderTimeline";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { formatPrice, formatDate } from "../../utils/helpers";

const STATUS_LABELS = { all: "Toutes", pending: "En attente", approved: "Approuvées", in_transit: "En transit", delivered: "Livrées", refused: "Refusées", cancelled: "Annulées" };

export default function ParaOrdersManager() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("all");
  const [refusalReason, setRefusalReason] = useState("");
  const toast = useToast();

  const load = () => {
    setLoading(true);
    paraOrderAPI.getShopOrders()
      .then(({ data }) => setOrders(data.data || data.orders || data || []))
      .catch(() => toast.error("Erreur de chargement"))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const action = async (fn, id, body, msg) => {
    try {
      await fn(id, body);
      toast.success(msg);
      setSelected(null);
      setRefusalReason("");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const counts = {};
  let totalRevenue = 0;
  orders.forEach(o => { 
    counts[o.status] = (counts[o.status] || 0) + 1;
    if (o.status === "delivered") totalRevenue += o.totalPrice || 0;
  });

  const metricCards = [
    { label: "En attente", value: counts.pending || 0, emoji: "⏳", gradient: "linear-gradient(135deg, #fbbf24 0%, #f97316 100%)" },
    { label: "Approuvées", value: counts.approved || 0, emoji: "✅", gradient: "linear-gradient(135deg, #60a5fa 0%, #06b6d4 100%)" },
    { label: "En transit", value: counts.in_transit || 0, emoji: "🚚", gradient: "linear-gradient(135deg, #c084fc 0%, #ec4899 100%)" },
    { label: "Livrées", value: counts.delivered || 0, emoji: "📦", gradient: "linear-gradient(135deg, #4ade80 0%, #10b981 100%)" },
    { label: "Revenus", value: formatPrice(totalRevenue), emoji: "💰", gradient: "linear-gradient(135deg, #facc15 0%, #f97316 100%)" },
  ];

  return (
    <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Commandes Para Shop</h1>
        <p className="text-sm text-gray-500 mt-1">Gérez et traitez les commandes de vos clients</p>
      </div>

      {/* Gradient Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {metricCards.map((m) => (
          <div 
            key={m.label} 
            className="rounded-2xl p-5 text-white shadow-lg hover:shadow-xl transition transform hover:scale-105"
            style={{ background: m.gradient }}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/80 text-xs font-semibold uppercase tracking-wide">{m.label}</p>
                <p className="text-3xl font-black mt-2">{m.value}</p>
              </div>
              <span className="text-4xl opacity-30">{m.emoji}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        {Object.entries(STATUS_LABELS).map(([key, label]) => key !== "all" && (
          <div key={key} className="bg-white rounded-xl border border-gray-100 p-3 text-center">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="text-xl font-bold text-gray-800">{counts[key] || 0}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {Object.entries(STATUS_LABELS).map(([s, label]) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-2xl text-sm font-medium transition-colors ${filter === s ? "bg-orange-500 text-white" : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"}`}>
            {label} {s !== "all" && counts[s] ? `(${counts[s]})` : ""}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left py-3 px-4 font-medium text-gray-600">Client</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Date</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Articles</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Total</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Statut</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Aucune commande</td></tr>
              ) : filtered.map((o) => (
                <tr key={o._id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <p className="font-medium">{o.user?.name || "—"}</p>
                    <p className="text-xs text-gray-400">{o.user?.email}</p>
                  </td>
                  <td className="py-3 px-4 text-gray-500 text-xs">{formatDate(o.createdAt)}</td>
                  <td className="py-3 px-4 text-gray-500">{o.items?.length || 0} article(s)</td>
                  <td className="py-3 px-4 font-semibold">{formatPrice(o.totalPrice)}</td>
                  <td className="py-3 px-4"><Badge status={o.status} /></td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => setSelected(o)} className="text-blue-600 hover:underline text-xs">Détails</button>
                      {o.status === "pending" && (
                        <>
                          <button onClick={() => action(paraOrderAPI.approveOrder, o._id, {}, "✅ Commande approuvée")} className="text-green-600 hover:underline text-xs font-semibold">Approuver</button>
                          <button onClick={() => { setSelected(o); }} className="text-red-500 hover:underline text-xs">Refuser</button>
                        </>
                      )}
                      {o.status === "approved" && (
                        <button onClick={() => action(paraOrderAPI.dispatchOrder, o._id, {}, "🚚 En livraison")} className="text-blue-600 hover:underline text-xs font-semibold">Expédier</button>
                      )}
                      {o.status === "in_transit" && (
                        <button onClick={() => action(paraOrderAPI.deliverOrder, o._id, {}, "✅ Livrée")} className="text-gray-700 hover:underline text-xs font-semibold">Marquer livré</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={!!selected} onClose={() => { setSelected(null); setRefusalReason(""); }} title="Détails commande" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Badge status={selected.status} />
              <span className="text-xl font-bold text-gray-900">{formatPrice(selected.totalPrice)}</span>
            </div>

            <div className="bg-gray-50 rounded-xl p-3 text-sm">
              <p className="font-medium text-gray-700">Client: {selected.user?.name}</p>
              <p className="text-gray-500">{selected.user?.email}</p>
              {selected.user?.phone && <p className="text-gray-500">📞 {selected.user.phone}</p>}
            </div>

            <div>
              <p className="text-sm text-gray-500 mb-1">Adresse de livraison</p>
              <p className="text-sm bg-gray-50 p-2 rounded-xl">📍 {selected.deliveryAddress}</p>
            </div>

            {selected.customerNote && (
              <div>
                <p className="text-sm text-gray-500 mb-1">📝 Note du client</p>
                <p className="text-sm bg-yellow-50 p-2 rounded-xl border border-yellow-200 text-yellow-800">{selected.customerNote}</p>
              </div>
            )}

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Articles commandés</h3>
              <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                {selected.items?.map((i, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span>{i.product?.name} <span className="text-gray-400">× {i.quantity}</span></span>
                    <span className="font-medium">{formatPrice(i.price * i.quantity)}</span>
                  </div>
                ))}
                <div className="border-t border-gray-200 pt-2 flex justify-between font-bold">
                  <span>Total</span>
                  <span>{formatPrice(selected.totalPrice)}</span>
                </div>
              </div>
            </div>

            {selected.status === "pending" && (
              <div className="border-t pt-4 space-y-3">
                <p className="text-sm font-medium text-gray-700">Actions</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => action(paraOrderAPI.approveOrder, selected._id, {}, "✅ Commande approuvée")}
                    className="flex-1 py-2 rounded-xl text-sm font-semibold text-white"
                    style={{ background: "#059669" }}
                  >
                    ✅ Approuver
                  </button>
                  <button
                    onClick={() => action(paraOrderAPI.refuseOrder, selected._id, { reason: refusalReason }, "❌ Commande refusée")}
                    className="flex-1 py-2 rounded-xl text-sm font-semibold text-white"
                    style={{ background: "#dc2626" }}
                  >
                    ❌ Refuser
                  </button>
                </div>
                <input className="input" placeholder="Motif du refus (optionnel)" value={refusalReason} onChange={e => setRefusalReason(e.target.value)} />
              </div>
            )}

            {selected.status === "approved" && (
              <button
                onClick={() => action(paraOrderAPI.dispatchOrder, selected._id, {}, "🚚 Expédiée")}
                className="w-full py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "#2563eb" }}
              >
                🚚 Marquer comme expédiée
              </button>
            )}

            {selected.status === "in_transit" && (
              <button
                onClick={() => action(paraOrderAPI.deliverOrder, selected._id, {}, "✅ Livrée")}
                className="w-full py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "#374151" }}
              >
                ✅ Confirmer la livraison
              </button>
            )}

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Historique</h3>
              <OrderTimeline statusHistory={selected.statusHistory} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
