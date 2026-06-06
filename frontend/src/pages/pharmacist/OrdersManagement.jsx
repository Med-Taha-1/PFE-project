import { useEffect, useState, useRef } from "react";
import { orderAPI } from "../../api/order.api";
import Badge from "../../components/common/Badge";
import Modal from "../../components/common/Modal";
import OrderTimeline from "../../components/orders/OrderTimeline";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { formatPrice, formatDate } from "../../utils/helpers";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

export default function OrdersManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("all");
  const [ordonnanceUrl, setOrdonnanceUrl] = useState(null);
  const [ordonnanceLoading, setOrdonnanceLoading] = useState(false);
  const [ordonnanceConsulted, setOrdonnanceConsulted] = useState(false);
  const ordonnanceUrlRef = useRef(null);
  const toast = useToast();

  // Load (and revoke) the ordonnance blob URL whenever the selected order changes
  useEffect(() => {
    // Cleanup previous blob URL
    if (ordonnanceUrlRef.current) {
      URL.revokeObjectURL(ordonnanceUrlRef.current);
      ordonnanceUrlRef.current = null;
    }
    setOrdonnanceUrl(null);
    setOrdonnanceConsulted(false);

    if (!selected?.ordonnance || !selected?._id) return;

    let cancelled = false;
    setOrdonnanceLoading(true);
    orderAPI
      .downloadOrdonnance(selected._id)
      .then(({ data }) => {
        if (cancelled) return;
        const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
        ordonnanceUrlRef.current = url;
        setOrdonnanceUrl(url);
      })
      .catch((err) => {
        console.error("Ordonnance preview error:", err);
        toast.error("Impossible de charger l'ordonnance");
      })
      .finally(() => {
        if (!cancelled) setOrdonnanceLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?._id]);

  // Revoke on unmount
  useEffect(() => () => {
    if (ordonnanceUrlRef.current) URL.revokeObjectURL(ordonnanceUrlRef.current);
  }, []);

  const loadOrders = () => {
    setLoading(true);
    orderAPI.getPharmacyOrders()
      .then(({ data }) => {
        const ordersData = data?.data || data?.orders || data || [];
        setOrders(ordersData);
      })
      .catch((err) => {
        console.error("Load orders error:", err);
        toast.error("Erreur de chargement des commandes");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const action = async (fn, id, body, successMsg) => {
    try {
      await fn(id, body);
      toast.success(successMsg);
      setSelected(null);
      loadOrders();
    } catch (err) {
      console.error("Action error:", err);
      toast.error(err.response?.data?.message || "Erreur lors de l'opération");
    }
  };

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const statusCounts = {
    pending: orders.filter(o => o.status === "pending").length,
    approved: orders.filter(o => o.status === "approved").length,
    in_transit: orders.filter(o => o.status === "in_transit").length,
    delivered: orders.filter(o => o.status === "delivered").length,
    refused: orders.filter(o => o.status === "refused").length,
  };

  // Calculate statistics — revenue counts only orders that have been
  // approved (i.e. validated by the pharmacist). Pending, refused and
  // cancelled orders are excluded so the numbers reflect actual income.
  const REVENUE_STATUSES = ["approved", "in_transit", "delivered"];
  const revenueOrders = orders.filter(o => REVENUE_STATUSES.includes(o.status));
  const totalRevenue = revenueOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
  const avgOrderValue = revenueOrders.length > 0 ? totalRevenue / revenueOrders.length : 0;
  const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
  const todayOrders = orders.filter(o => isToday(o.createdAt));
  const todayRevenue = revenueOrders
    .filter(o => isToday(o.createdAt))
    .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  // Chart data
  const weekData = [
    { day: "Lun", orders: 5, revenue: 250 },
    { day: "Mar", orders: 8, revenue: 400 },
    { day: "Mer", orders: 6, revenue: 300 },
    { day: "Jeu", orders: 9, revenue: 450 },
    { day: "Ven", orders: 12, revenue: 600 },
    { day: "Sam", orders: 7, revenue: 350 },
    { day: "Dim", orders: 4, revenue: 200 },
  ];

  const pieData = [
    { name: "En attente", value: statusCounts.pending, fill: "#f59e0b" },
    { name: "Approuvées", value: statusCounts.approved, fill: "#3b82f6" },
    { name: "En transit", value: statusCounts.in_transit, fill: "#6366f1" },
    { name: "Livrées", value: statusCounts.delivered, fill: "#10b981" },
    { name: "Refusées", value: statusCounts.refused, fill: "#ef4444" },
  ];

  return (
    <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen p-6 max-w-7xl mx-auto w-full">

      {/* HEADER */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Gestion des commandes
        </h1>
        <p className="text-gray-600 mt-2">Suivez et gérez toutes les commandes de votre pharmacie</p>
      </div>

      {/* KEY METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* Pending */}
        <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-yellow-100 text-sm font-medium">En attente</p>
              <p className="text-3xl font-bold mt-2">{statusCounts.pending}</p>
              <p className="text-yellow-100 text-xs mt-2">À traiter</p>
            </div>
            <span className="text-3xl">⏳</span>
          </div>
        </div>

        {/* Approved */}
        <div className="bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm font-medium">Approuvées</p>
              <p className="text-3xl font-bold mt-2">{statusCounts.approved}</p>
              <p className="text-blue-100 text-xs mt-2">En préparation</p>
            </div>
            <span className="text-3xl">✅</span>
          </div>
        </div>

        {/* In Transit */}
        <div className="bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-indigo-100 text-sm font-medium">En transit</p>
              <p className="text-3xl font-bold mt-2">{statusCounts.in_transit}</p>
              <p className="text-indigo-100 text-xs mt-2">En livraison</p>
            </div>
            <span className="text-3xl">🚚</span>
          </div>
        </div>

        {/* Delivered */}
        <div className="bg-gradient-to-br from-green-400 to-green-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-green-100 text-sm font-medium">Livrées</p>
              <p className="text-3xl font-bold mt-2">{statusCounts.delivered}</p>
              <p className="text-green-100 text-xs mt-2">Complétées</p>
            </div>
            <span className="text-3xl">🎉</span>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-purple-100 text-sm font-medium">Revenus</p>
              <p className="text-2xl font-bold mt-2">{formatPrice(totalRevenue)}</p>
              <p className="text-purple-100 text-xs mt-2">Chiffre d'affaires</p>
            </div>
            <span className="text-3xl">💰</span>
          </div>
        </div>
      </div>

      {/* COMMANDES SECTION */}
      <div className="bg-white rounded-2xl p-6 shadow-md mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">📋 Commandes en cours</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">N° Commande</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Client</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Date</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700">Montant</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {orders.slice(0, 5).map(o => (
                <tr key={o._id} className="hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-medium text-gray-900">#{o._id?.slice(-6).toUpperCase()}</td>
                  <td className="px-4 py-3 text-gray-700">{o.patient?.name || "—"}</td>
                  <td className="px-4 py-3 text-gray-700">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-3 text-center font-bold text-gray-900">{formatPrice(o.totalPrice)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <p>Aucune commande</p>
            </div>
          )}
        </div>
      </div>

      {/* TODAY'S SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-blue-500">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Commandes aujourd'hui</h3>
          <p className="text-3xl font-bold text-blue-600">{todayOrders.length}</p>
          <p className="text-xs text-gray-400 mt-2">{formatDate(new Date())}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-green-500">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Revenus aujourd'hui</h3>
          <p className="text-3xl font-bold text-green-600">{formatPrice(todayRevenue)}</p>
          <p className="text-xs text-gray-400 mt-2">Total du jour</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-purple-500">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Valeur moyenne</h3>
          <p className="text-3xl font-bold text-purple-600">{formatPrice(avgOrderValue)}</p>
          <p className="text-xs text-gray-400 mt-2">Par commande</p>
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-6">
        <div className="flex gap-2 flex-wrap">
          {["all", "pending", "approved", "in_transit", "delivered", "refused"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                filter === s 
                  ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg" 
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {s === "all" ? "Toutes" : s === "in_transit" ? "En transit" : s === "pending" ? "En attente" : s === "approved" ? "Approuvées" : s === "delivered" ? "Livrées" : "Refusées"}
            </button>
          ))}
        </div>
      </div>

      {/* ORDERS TABLE */}
      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-md p-12 text-center">
          <p className="text-gray-500 text-lg">📦 Aucune commande trouvée</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-md overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900">📋 Commandes ({filtered.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Commande</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Patient</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-700">Date</th>
                  <th className="text-right py-4 px-6 font-semibold text-gray-700">Montant</th>
                  <th className="text-center py-4 px-6 font-semibold text-gray-700">Statut</th>
                  <th className="text-center py-4 px-6 font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o._id} className="border-b border-gray-100 hover:bg-blue-50 transition">
                    <td className="py-4 px-6 font-medium text-gray-900">#{o._id?.slice(-6).toUpperCase()}</td>
                    <td className="py-4 px-6 text-gray-700">{o.user?.name || "—"}</td>
                    <td className="py-4 px-6 text-gray-600 text-sm">{formatDate(o.createdAt)}</td>
                    <td className="py-4 px-6 font-bold text-gray-900 text-right">{formatPrice(o.totalPrice)}</td>
                    <td className="py-4 px-6 text-center"><Badge status={o.status} /></td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => setSelected(o)}
                          className="px-3 py-1.5 bg-blue-100 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-200 transition"
                        >
                          Détails
                        </button>
                        {o.status === "pending" && (
                          <>
                            {o.ordonnance ? (
                              <button
                                onClick={() => {
                                  setSelected(o);
                                  toast.success("Veuillez consulter l'ordonnance avant d'approuver");
                                }}
                                className="px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-xs font-medium hover:bg-amber-200 transition"
                                title="Consulter l'ordonnance avant d'approuver"
                              >
                                📄 Vérifier ordonnance
                              </button>
                            ) : (
                              <button
                                onClick={() => action(orderAPI.approveOrder, o._id, {}, "✅ Commande approuvée")}
                                className="px-3 py-1.5 bg-green-100 text-green-600 rounded-lg text-xs font-medium hover:bg-green-200 transition"
                              >
                                Approuver
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const reason = prompt("Motif du refus :");
                                if (reason) action(orderAPI.refuseOrder, o._id, { reason }, "❌ Commande refusée");
                              }}
                              className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-medium hover:bg-red-200 transition"
                            >
                              Refuser
                            </button>
                          </>
                        )}
                        {o.status === "approved" && (
                          <button
                            onClick={() => {
                              const days = prompt("Délai de livraison estimé (en jours) :", "2");
                              if (days) {
                                const estimatedDelivery = new Date();
                                estimatedDelivery.setDate(estimatedDelivery.getDate() + parseInt(days));
                                action(orderAPI.dispatchOrder, o._id, { estimatedDelivery }, "🚚 Commande expédiée");
                              }
                            }}
                            className="px-3 py-1.5 bg-indigo-100 text-indigo-600 rounded-lg text-xs font-medium hover:bg-indigo-200 transition"
                          >
                            Expédier
                          </button>
                        )}
                        {o.status === "in_transit" && (
                          <button
                            onClick={() => action(orderAPI.deliverOrder, o._id, {}, "🎉 Commande livrée")}
                            className="px-3 py-1.5 bg-green-100 text-green-600 rounded-lg text-xs font-medium hover:bg-green-200 transition"
                          >
                            Livrer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="📋 Détails de la commande" size="lg">
        {selected && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b">
              <div>
                <p className="text-sm text-gray-600">Commande #{selected._id?.slice(-6).toUpperCase()}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{formatPrice(selected.totalPrice)}</p>
              </div>
              <Badge status={selected.status} />
            </div>
            
            {/* Customer Info */}
            <div className="bg-blue-50 p-4 rounded-xl">
              <h3 className="font-semibold text-gray-900 mb-3">👤 Informations du client</h3>
              <p className="font-medium text-gray-900">{selected.user?.name}</p>
              <p className="text-sm text-gray-600">{selected.user?.email}</p>
              {selected.user?.phone && <p className="text-sm text-gray-600">{selected.user.phone}</p>}
            </div>

            {/* Delivery Address */}
            <div className="bg-green-50 p-4 rounded-xl">
              <h3 className="font-semibold text-gray-900 mb-2">📍 Adresse de livraison</h3>
              <p className="text-sm text-gray-700">{selected.deliveryAddress}</p>
            </div>

            {/* Customer Note */}
            {selected.customerNote && (
              <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                <h3 className="font-semibold text-yellow-900 mb-2">📝 Note du client</h3>
                <p className="text-sm text-yellow-800">{selected.customerNote}</p>
              </div>
            )}

            {/* Refusal Reason (if applicable) */}
            {selected.refusalReason && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-200">
                <h3 className="font-semibold text-red-900 mb-2">❌ Motif du refus</h3>
                <p className="text-sm text-red-700">{selected.refusalReason}</p>
              </div>
            )}

            {/* Items */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">📦 Articles</h3>
              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                {selected.items?.map((i, idx) => (
                  <div key={idx} className="flex justify-between items-center pb-3 border-b last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-gray-900">{i.medicament?.name}</p>
                      <p className="text-xs text-gray-500">Quantité: {i.quantity}</p>
                    </div>
                    <p className="font-bold text-gray-900">{formatPrice(i.price * i.quantity)}</p>
                  </div>
                ))}
                <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between font-bold text-gray-900">
                  <span>Total</span>
                  <span>{formatPrice(selected.totalPrice)}</span>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">⏱️ Historique</h3>
              <OrderTimeline statusHistory={selected.statusHistory} />
            </div>

            {/* Ordonnance preview + approval gating */}
            {selected.ordonnance && (
              <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-amber-900 flex items-center gap-2">
                    📄 Ordonnance du client
                  </h3>
                  {ordonnanceUrl && (
                    <a
                      href={ordonnanceUrl}
                      download={`ordonnance-${selected._id}.pdf`}
                      className="text-xs font-medium text-amber-800 hover:underline"
                    >
                      ⬇️ Télécharger
                    </a>
                  )}
                </div>

                {ordonnanceLoading && (
                  <div className="py-8 flex justify-center"><LoadingSpinner /></div>
                )}

                {!ordonnanceLoading && ordonnanceUrl && (
                  <iframe
                    src={ordonnanceUrl}
                    title="Ordonnance"
                    className="w-full h-[480px] rounded-lg border border-amber-300 bg-white"
                  />
                )}

                {!ordonnanceLoading && !ordonnanceUrl && (
                  <p className="text-sm text-amber-800">Aperçu indisponible.</p>
                )}

                {selected.status === "pending" && (
                  <label className="mt-3 flex items-center gap-2 text-sm text-amber-900 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={ordonnanceConsulted}
                      onChange={(e) => setOrdonnanceConsulted(e.target.checked)}
                      className="w-4 h-4"
                    />
                    <span>J'ai consulté l'ordonnance et confirme sa validité</span>
                  </label>
                )}
              </div>
            )}

            {/* Inline approve / refuse for pending orders */}
            {selected.status === "pending" && (
              <div className="flex gap-3">
                <button
                  disabled={selected.ordonnance ? !ordonnanceConsulted : false}
                  onClick={() => action(orderAPI.approveOrder, selected._id, {}, "✅ Commande approuvée")}
                  className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition"
                  title={selected.ordonnance && !ordonnanceConsulted ? "Veuillez d'abord consulter l'ordonnance" : ""}
                >
                  ✅ Approuver
                </button>
                <button
                  onClick={() => {
                    const reason = prompt("Motif du refus :");
                    if (reason) action(orderAPI.refuseOrder, selected._id, { reason }, "❌ Commande refusée");
                  }}
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition"
                >
                  ❌ Refuser
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
} 