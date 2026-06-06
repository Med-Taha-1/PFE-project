import { Link } from "react-router-dom";

export default function ParaShopCard({ shop }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'linear-gradient(135deg,#fde8d8,#f8c9a8)'}}>
          <span className="text-lg">🛍️</span>
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight truncate">{shop.name}</h3>
          <p className="text-xs text-gray-400 mt-0.5 truncate">{shop.address}</p>
        </div>
      </div>
      {shop.description && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{shop.description}</p>
      )}
      <Link to={`/parashops/${shop._id}`} className="btn-peach text-xs w-full justify-center">
        Voir les produits
      </Link>
    </div>
  );
}
