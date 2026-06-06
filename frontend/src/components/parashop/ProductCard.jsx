export default function ProductCard({ product, stock, onAddToCart }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'linear-gradient(135deg,#fde8d8,#f8c9a8)'}}>
          <span className="text-2xl">✨</span>
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-gray-900 text-sm truncate">{product.name}</h3>
          <p className="text-xs text-gray-500">{product.brand || "Marque"}</p>
        </div>
      </div>
      {product.description && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-2">{product.description}</p>
      )}
      <div className="flex items-center justify-between">
        <span className="font-bold text-gray-900">{stock?.price ? `${stock.price} TND` : "—"}</span>
        {onAddToCart && (
          <button onClick={() => onAddToCart(product, stock)} className="btn-peach text-xs px-3 py-1.5">
            + Panier
          </button>
        )}
      </div>
    </div>
  );
}
