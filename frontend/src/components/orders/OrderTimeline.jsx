import { formatDateTime, getStatusLabel } from "../../utils/helpers";

const stepColors = {
  pending: "#f59e0b",
  approved: "#10b981",
  in_transit: "#3b82f6",
  delivered: "#6b7280",
  refused: "#ef4444",
  cancelled: "#f97316",
};

const stepLabels = {
  pending: "Commande passée",
  approved: "Approuvée",
  in_transit: "En cours de livraison",
  delivered: "Livrée",
  refused: "Refusée",
  cancelled: "Annulée",
};

export default function OrderTimeline({ statusHistory = [], currentStatus }) {
  if (!statusHistory || statusHistory.length === 0) {
    return <p className="text-gray-400 text-sm">Aucun historique disponible</p>;
  }

  return (
    <div className="relative pl-2">
      <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-100"/>
      <div className="space-y-5">
        {statusHistory.map((entry, i) => (
          <div key={i} className="flex gap-4 items-start relative">
            <div className="w-6 h-6 rounded-full flex-shrink-0 z-10 flex items-center justify-center"
              style={{background: stepColors[entry.status] || "#d1d5db"}}>
              <div className="w-2 h-2 rounded-full bg-white"/>
            </div>
            <div className="flex-1 pb-1">
              <p className="text-sm font-semibold text-gray-900">
                {stepLabels[entry.status] || getStatusLabel(entry.status)}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(entry.changedAt)}</p>
              {entry.note && <p className="text-xs text-gray-500 mt-1 italic">"{entry.note}"</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
