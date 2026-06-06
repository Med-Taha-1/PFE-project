import Badge from "../common/Badge";
import { formatPrice, formatDate } from "../../utils/helpers";

export default function StockTable({ stocks = [], onEdit, onDelete }) {
  if (!stocks.length)
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-3">💊</div>
        <p className="text-gray-400 text-sm">Aucun médicament en stock</p>
      </div>
    );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            {["Médicament","Quantité","Prix","Expiration","Statut",...((onEdit||onDelete)?["Actions"]:[])].map(h => (
              <th key={h} className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stocks.map(s => (
            <tr key={s._id} className="border-b border-gray-50 hover:bg-blue-50/30 transition-colors">
              <td className="py-3.5 px-4 font-semibold text-gray-900">{s.medicament?.name || "—"}</td>
              <td className="py-3.5 px-4">
                <span className={s.isLowStock ? "text-orange-500 font-bold" : "text-gray-700"}>
                  {s.quantity}
                </span>
                {s.isLowStock && <span className="ml-1.5 text-xs bg-orange-50 text-orange-500 px-1.5 py-0.5 rounded-full">⚠ bas</span>}
              </td>
              <td className="py-3.5 px-4 font-medium" style={{color:'#3b82f6'}}>{formatPrice(s.price)}</td>
              <td className="py-3.5 px-4 text-gray-400">{formatDate(s.expiryDate)}</td>
              <td className="py-3.5 px-4"><Badge status={s.isAvailable ? "active" : "inactive"}/></td>
              {(onEdit || onDelete) && (
                <td className="py-3.5 px-4">
                  <div className="flex gap-3">
                    {onEdit && <button onClick={() => onEdit(s)} className="text-xs font-semibold hover:underline" style={{color:'#3b82f6'}}>Modifier</button>}
                    {onDelete && <button onClick={() => onDelete(s._id)} className="text-xs font-semibold text-red-500 hover:underline">Supprimer</button>}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
