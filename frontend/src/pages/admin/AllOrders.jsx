import { useEffect, useMemo, useState } from "react";
import { orderAPI } from "../../api/order.api";
import { paraOrderAPI } from "../../api/paraOrder.api";
import Badge from "../../components/common/Badge";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { formatPrice, formatDate, safeArray } from "../../utils/helpers";
import {
  StatChip,
  Avatar,
  ActionBtn,
  DetailStat,
  DetailRow,
  SearchInput,
  FilterPills,
} from "../../components/admin/AdminUI";

const STATUS_FILTERS = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "approved", label: "Approuvées" },
  { value: "in_transit", label: "En transit" },
  { value: "delivered", label: "Livrées" },
  { value: "refused", label: "Refusées" },
  { value: "cancelled", label: "Annulées" },
];

export default function AllOrders() {
  const [orders, setOrders] = useState([]);
  const [paraOrders, setParaOrders] = useState([]);
  const [tab, setTab] = useState("pharmacy");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [res1, res2] = await Promise.all([
          orderAPI.getAllOrders(),
          paraOrderAPI.getAllOrders(),
        ]);
        setOrders(safeArray(res1?.data));
        setParaOrders(safeArray(res2?.data));
      } catch (err) {
        console.error("Orders load error:", err);
        setOrders([]);
        setParaOrders([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const baseList = tab === "pharmacy" ? orders : paraOrders;

  const stats = useMemo(() => {
    const acc = { total: 0, pending: 0, approved: 0, in_transit: 0, delivered: 0, refused: 0, revenue: 0 };
    baseList.forEach((o) => {
      acc.total += 1;
      if (acc[o.status] !== undefined) acc[o.status] += 1;
      if (o.status === "delivered") acc.revenue += o.totalPrice || 0;
    });
    return acc;
  }, [baseList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseList.filter((o) => {
      const matchesStatus = filter === "all" || o.status === filter;
      const matchesSearch =
        !q ||
        (o.user?.name || "").toLowerCase().includes(q) ||
        (o.user?.email || "").toLowerCase().includes(q) ||
        (o._id || "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [baseList, filter, search]);

  const filterOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count: f.value === "all" ? baseList.length : baseList.filter((o) => o.status === f.value).length,
  }));

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Toutes les commandes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Suivez et auditez les commandes des pharmacies et des para shops
          </p>
        </div>
      </div>

      {/* SOURCE TABS */}
      <div className="flex gap-2 mb-5">
        <button
          onClick={() => { setTab("pharmacy"); setFilter("all"); }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
            tab === "pharmacy"
              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
          }`}
        >
          💊 Pharmacie <span className={`ml-1 ${tab === "pharmacy" ? "text-white/80" : "text-gray-400"}`}>({orders.length})</span>
        </button>
        <button
          onClick={() => { setTab("parashop"); setFilter("all"); }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
            tab === "parashop"
              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
          }`}
        >
          🧴 Para Shop <span className={`ml-1 ${tab === "parashop" ? "text-white/80" : "text-gray-400"}`}>({paraOrders.length})</span>
        </button>
      </div>

      {/* STAT CHIPS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <StatChip label="Total" value={stats.total} color="blue" icon="📦" />
        <StatChip label="En attente" value={stats.pending} color="amber" icon="⏳" />
        <StatChip label="Approuvées" value={stats.approved} color="indigo" icon="✅" />
        <StatChip label="En transit" value={stats.in_transit} color="purple" icon="🚚" />
        <StatChip label="Livrées" value={stats.delivered} color="emerald" icon="🎉" />
        <StatChip label="Refusées" value={stats.refused} color="red" icon="❌" />
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 mb-5">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par client, email ou ID…"
        />
        <FilterPills value={filter} onChange={setFilter} options={filterOptions} />
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="py-3 px-5 font-semibold">Commande</th>
                <th className="py-3 px-4 font-semibold">Client</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Total</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <div className="text-3xl mb-2">🔍</div>
                    Aucune commande trouvée
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                    <td className="py-3 px-5">
                      <div className="font-mono text-xs text-gray-500">#{o._id?.slice(-8).toUpperCase()}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {o.items?.length || 0} article{(o.items?.length || 0) > 1 ? "s" : ""}
                      </div>
                    </td>
                    <td className="px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={o.user?.name} email={o.user?.email} />
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white truncate">
                            {o.user?.name || "—"}
                          </div>
                          <div className="text-xs text-gray-500 truncate">{o.user?.email || "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-gray-500">{formatDate(o.createdAt)}</td>
                    <td className="px-4 font-semibold text-gray-900 dark:text-white">
                      {formatPrice(o.totalPrice)}
                    </td>
                    <td className="px-4"><Badge status={o.status} /></td>
                    <td className="px-4 text-right">
                      <ActionBtn onClick={() => setSelected({ ...o, _kind: tab })} color="blue">
                        Détails
                      </ActionBtn>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <span>
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""} sur {baseList.length}
          </span>
          {tab === "pharmacy" && stats.revenue > 0 && (
            <span>CA livré: <strong className="text-emerald-600">{formatPrice(stats.revenue)}</strong></span>
          )}
        </div>
      </div>

      {/* DETAILS MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Détails de la commande" size="lg">
        {selected && (
          <div className="space-y-6 text-gray-900">
            {/* Header */}
            <div className="flex items-center gap-4">
              <Avatar name={selected.user?.name} email={selected.user?.email} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xl truncate">{selected.user?.name || "Client"}</div>
                <div className="text-sm text-gray-500 truncate">{selected.user?.email}</div>
                <div className="text-xs font-mono text-gray-400 mt-1">
                  #{selected._id?.slice(-8).toUpperCase()}
                </div>
              </div>
              <Badge status={selected.status} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              <DetailStat label="Total" value={formatPrice(selected.totalPrice)} tone="blue" />
              <DetailStat label="Articles" value={selected.items?.length || 0} tone="indigo" />
              <DetailStat label="Source" value={selected._kind === "pharmacy" ? "Pharmacie" : "Para Shop"} tone="amber" />
            </div>

            {/* Info */}
            <div>
              <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">Informations</div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl divide-y divide-gray-200">
                <DetailRow label="Date" value={formatDate(selected.createdAt)} />
                <DetailRow label="Adresse de livraison" value={selected.deliveryAddress || "—"} />
                {selected.customerNote && <DetailRow label="Note client" value={selected.customerNote} />}
                {selected.refusalReason && <DetailRow label="Motif du refus" value={selected.refusalReason} />}
                <DetailRow label="ID" value={selected._id} mono />
              </div>
            </div>

            {/* Items */}
            {selected.items?.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">Articles</div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl divide-y divide-gray-200">
                  {selected.items.map((it, idx) => {
                    const name = it.medicament?.name || it.product?.name || "—";
                    return (
                      <div key={idx} className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{name}</div>
                          <div className="text-xs text-gray-500">Qté : {it.quantity}</div>
                        </div>
                        <div className="text-sm font-bold">{formatPrice((it.price || 0) * (it.quantity || 1))}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
