import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { parashopAPI } from "../../api/parashop.api";
import { paraStockAPI } from "../../api/paraStock.api";
import { paraProductAPI } from "../../api/paraProduct.api";
import ProductCard from "../../components/parashop/ProductCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../hooks/useCart";
import { formatPrice } from "../../utils/helpers";

export default function ParaShopDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { addToCart, getCartCount } = useCart();
  const searchRef = useRef(null);

  const [shop, setShop] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSugg, setShowSugg] = useState(false);
  const [selectedSort, setSelectedSort] = useState("relevance");
  const suggTimeout = useRef(null);

  useEffect(() => {
    const handle = (e) => { if (!searchRef.current?.contains(e.target)) setShowSugg(false); };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  // ✅ ADD TO CART
  const handleAddToCart = (product, stock) => {
    if (!product || !stock) {
      toast.error("Erreur: produit invalide");
      return;
    }
    try {
      addToCart(product, stock, 1, "parashop");
      toast.success(`${product.name} ajouté au panier`);
    } catch (err) {
      console.error("Error adding to cart:", err);
      toast.error("Erreur lors de l'ajout au panier");
    }
  };

  // ✅ FETCH DATA
  useEffect(() => {
    setLoading(true);
    
    Promise.all([
      parashopAPI.getOne(id),
      paraStockAPI.getByShop(id),
    ])
      .then(([shopRes, stockRes]) => {
        const shopData = shopRes?.data || shopRes;
        setShop(shopData);

        let finalStocksArray = [];
        const responseData = stockRes?.data;
        
        if (Array.isArray(responseData)) {
          finalStocksArray = responseData;
        }
        else if (responseData?.data && Array.isArray(responseData.data)) {
          finalStocksArray = responseData.data;
        }
        else if (responseData?.stocks && Array.isArray(responseData.stocks)) {
          finalStocksArray = responseData.stocks;
        }

        const validStocks = finalStocksArray.filter(s => s && s.product);
        setStocks(validStocks);
      })
      .catch((err) => {
        console.error("ParaShopDetail error:", err.message);
        toast.error("Erreur: " + (err.response?.data?.message || err.message));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    clearTimeout(suggTimeout.current);
    if (val.length < 2) { setSuggestions([]); setShowSugg(false); return; }
    suggTimeout.current = setTimeout(() => {
      const stockNames = new Set(stocks.map(s => s.product?.name?.toLowerCase()));
      const filtered = stocks
        .filter(s => s.product?.name?.toLowerCase().includes(val.toLowerCase()))
        .map(s => s.product);
      setSuggestions(filtered.length > 0 ? filtered : []);
      setShowSugg(true);
    }, 250);
  };

  const selectSugg = (name) => {
    setSearch(name);
    setShowSugg(false);
    setSuggestions([]);
  };

  if (loading) return <LoadingSpinner />;

  let filtered = stocks.filter((s) =>
    s.product?.name?.toLowerCase().includes(search.toLowerCase())
  );

  // Apply sorting
  if (selectedSort === "price-low") filtered.sort((a, b) => a.price - b.price);
  else if (selectedSort === "price-high") filtered.sort((a, b) => b.price - a.price);
  else if (selectedSort === "instock") filtered.sort((a, b) => b.quantity - a.quantity);

  return (
    <div className="flex-1 w-full min-h-screen relative" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      
      {/* Floating background effects */}
      <div className="absolute top-20 left-5 w-72 h-72 rounded-full opacity-8 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute -bottom-10 right-5 w-96 h-96 rounded-full opacity-8 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10">
        {/* Header Navigation */}
        <div className="px-4 py-4 border-b border-gray-200/50 bg-white/70 backdrop-blur-xl sticky top-0 z-20">
          <div className="max-w-7xl mx-auto flex items-center gap-3">
            <button 
              onClick={() => navigate(-1)} 
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition font-semibold group"
            >
              <svg className="w-5 h-5 group-hover:-translate-x-1 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Retour
            </button>
            <div className="h-0.5 w-12 bg-gradient-primary rounded-full" />
            <h2 className="text-sm font-bold text-gray-700 flex-1">Catalogue</h2>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          
          {/* Shop Header Card */}
          {shop && (
            <div className="mb-8 animate-slide-in-down">
              <div className="relative rounded-3xl overflow-hidden border-2 border-gray-100/50 p-6 md:p-8"
                style={{
                  background: "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(245,248,251,0.8) 100%)",
                  backdropFilter: "blur(10px)"
                }}>
                
                <div className="absolute inset-0 opacity-5" style={{
                  backgroundImage: "radial-gradient(circle at 20% 50%, #1a6fa3, transparent 50%)"
                }} />

                <div className="relative flex flex-col md:flex-row gap-6 items-start md:items-center">
                  <div className="h-24 w-24 md:h-32 md:w-32 rounded-2xl flex-shrink-0 overflow-hidden border-2 border-gray-100 shadow-lg animate-float-medium"
                    style={{ background: "linear-gradient(135deg, #e8f4f8, #f0faf8)" }}>
                    {shop.image && (
                      <img 
                        src={parashopAPI.getImage(shop._id, shop)} 
                        alt={shop.name}
                        className="h-full w-full object-cover"
                        onError={(e) => { e.target.style.display = "none"; }} 
                      />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start gap-3 flex-wrap mb-2">
                      <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                        {shop.name}
                      </h1>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full mt-1 ${shop.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {shop.isActive ? '🟢 Ouvert' : '🔴 Fermé'}
                      </span>
                    </div>

                    <div className="space-y-2 text-gray-600">
                      <p className="flex items-center gap-2">
                        <span>📍</span> {shop.address}
                      </p>
                      {shop.phone && (
                        <p className="flex items-center gap-2">
                          <span>📞</span> {shop.phone}
                        </p>
                      )}
                      <p className="flex items-center gap-2 font-semibold">
                        <span>🛍️</span> {stocks.length} produits disponibles
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-4 gap-6 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
            {/* Main Products Section */}
            <div className="lg:col-span-3 space-y-6">
              {/* Search Bar */}
              <div className="sticky top-20 z-20 relative" ref={searchRef}>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-primary rounded-2xl blur opacity-20 group-hover:opacity-30 transition" />
                  <div className="relative flex items-center bg-white rounded-2xl px-5 py-4 gap-3 border-2 border-gray-100 hover:border-gray-300 transition-all">
                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      className="flex-1 text-base text-gray-700 placeholder-gray-400 bg-transparent outline-none"
                      placeholder="Rechercher un produit..."
                      value={search}
                      onChange={handleSearch}
                      onFocus={() => suggestions.length > 0 && setShowSugg(true)}
                    />
                    {search && (
                      <button 
                        onClick={() => { setSearch(""); setSuggestions([]); setShowSugg(false); }} 
                        className="text-gray-400 hover:text-red-500 transition text-lg"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Suggestions */}
                {showSugg && suggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-3 bg-white rounded-2xl border-2 border-gray-100 shadow-2xl overflow-hidden animate-slide-in-up">
                    {suggestions.map((p, idx) => (
                      <button 
                        key={p._id} 
                        className="w-full text-left px-5 py-3 hover:bg-gradient-light transition flex items-center gap-3 border-b border-gray-50 last:border-0 stagger-item"
                        onClick={() => selectSugg(p.name)}
                        style={{ animationDelay: `${idx * 0.05}s` }}
                      >
                        <span className="text-lg">🛍️</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{p.name}</p>
                          <p className="text-xs text-gray-500 truncate">{p.category}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Sort Controls */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {[
                  { value: "relevance", label: "Pertinence" },
                  { value: "price-low", label: "Prix ↓" },
                  { value: "price-high", label: "Prix ↑" },
                  { value: "instock", label: "En stock" }
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedSort(opt.value)}
                    className={`px-4 py-2 rounded-full font-semibold text-sm whitespace-nowrap transition-all ${
                      selectedSort === opt.value
                        ? "bg-gradient-primary text-white shadow-lg"
                        : "bg-white border-2 border-gray-100 text-gray-700 hover:border-gray-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Products Grid */}
              <div className="grid sm:grid-cols-2 gap-4">
                {filtered.length === 0 ? (
                  <div className="col-span-full text-center py-16 text-gray-400">
                    <div className="text-7xl mb-4 animate-float-slow">🛍️</div>
                    <p className="text-lg font-medium">Aucun produit trouvé</p>
                  </div>
                ) : (
                  filtered.map((s, idx) => (
                    <div 
                      key={s._id} 
                      className="group card-product rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm hover:border-gray-200 stagger-item"
                      style={{ animationDelay: `${idx * 0.08}s` }}
                    >
                      {/* Product Image Container */}
                      <div className="relative mb-4 h-40 rounded-xl overflow-hidden bg-gradient-light border border-gray-100 group-hover:border-gray-300 transition">
                        {s.product?.image && (
                          <img 
                            src={paraProductAPI.getImage(s.product._id, s.product)} 
                            alt={s.product.name}
                            className="h-full w-full object-contain product-image p-2"
                            onError={(e) => { e.target.style.display = "none"; }} 
                          />
                        )}
                        {!s.product?.image && (
                          <div className="h-full flex items-center justify-center text-5xl animate-float-medium">🛍️</div>
                        )}
                        
                        {/* Stock badge */}
                        <div className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-bold ${
                          s.quantity > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {s.quantity > 0 ? `${s.quantity}x` : "Rupture"}
                        </div>
                      </div>

                      {/* Product Info */}
                      <h3 className="font-bold text-gray-900 mb-1 line-clamp-2 group-hover:text-gradient-primary transition">
                        {s.product?.name}
                      </h3>
                      <p className="text-xs text-gray-500 mb-2">{s.product?.category}</p>

                      {/* Price & Action */}
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xl font-bold text-gradient-primary">
                          {formatPrice(s.price)}
                        </p>
                        {!user ? (
                          <button 
                            onClick={() => {
                              toast.info("Connectez-vous pour ajouter au panier");
                              navigate("/login");
                            }}
                            className="btn-modern px-3 py-2 rounded-xl bg-gray-300 text-gray-700 text-sm font-bold hover:bg-gray-400 transition"
                          >
                            🔐 Panier
                          </button>
                        ) : s.quantity > 0 ? (
                          <button 
                            onClick={() => handleAddToCart(s.product, s)}
                            className="btn-modern px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-bold hover:bg-blue-800 hover:shadow-lg transition"
                          >
                            + Panier
                          </button>
                        ) : (
                          <button 
                            disabled
                            className="btn-modern px-4 py-2 rounded-xl bg-red-100 text-red-700 text-sm font-bold cursor-not-allowed opacity-60"
                          >
                            Rupture
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Sidebar - Cart Info */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-3xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm shadow-lg"
                style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.08)" }}>
                {!user ? (
                  <div className="text-center">
                    <div className="text-4xl mb-3 animate-float-medium">🔐</div>
                    <p className="text-gray-900 font-bold text-lg mb-3">Connectez-vous</p>
                    <p className="text-gray-600 text-sm mb-5">Créez un compte ou connectez-vous pour ajouter des produits au panier.</p>
                    <button 
                      onClick={() => navigate("/login")} 
                      className="w-full py-3 rounded-xl text-white font-bold text-sm hover:shadow-lg transition"
                      style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
                    >
                      Se connecter
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="text-4xl mb-3 animate-float-medium">🛒</div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Mon Panier</h3>
                    
                    <div className="rounded-2xl p-4 mb-4" style={{ background: "linear-gradient(135deg, rgba(26, 111, 163, 0.1), rgba(14, 158, 142, 0.1))" }}>
                      <p className="text-4xl font-bold text-gradient-primary">
                        {getCartCount()}
                      </p>
                      <p className="text-sm text-gray-600 font-medium">article(s) au panier</p>
                    </div>
                    
                    {getCartCount() > 0 ? (
                      <>
                        <p className="text-sm text-gray-600 mb-4">Consultez votre panier pour voir les détails et passer commande</p>
                        <button
                          onClick={() => navigate("/panier")}
                          className="w-full py-3 rounded-xl text-white font-bold text-sm hover:shadow-lg transition"
                          style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
                        >
                          Voir mon panier →
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-gray-500 mb-4">Panier vide - Commencez vos achats!</p>
                        <button
                          onClick={() => navigate("/parashops")}
                          className="w-full py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-bold text-sm hover:bg-gray-50 transition"
                        >
                          Continuer vos achats
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
