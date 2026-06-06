import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { pharmacyAPI } from "../../api/pharmacy.api";
import { stockAPI } from "../../api/stock.api";
import { medicamentAPI } from "../../api/medicament.api";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { formatPrice } from "../../utils/helpers";

export default function PharmacyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { addToCart, removeFromCart, getCartCount } = useCart();
  const [pharmacy, setPharmacy] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSugg, setShowSugg] = useState(false);
  const [selectedSort, setSelectedSort] = useState("relevance");
  const suggTimeout = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    Promise.all([pharmacyAPI.getOne(id), stockAPI.getByPharmacy(id)])
      .then(([{ data: ph }, { data: st }]) => {
        setPharmacy(ph.pharmacy || ph);
        setStocks(st.stocks || st.data || st || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    const handle = (e) => { if (!searchRef.current?.contains(e.target)) setShowSugg(false); };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearch(val);
    clearTimeout(suggTimeout.current);
    if (val.length < 2) { setSuggestions([]); setShowSugg(false); return; }
    suggTimeout.current = setTimeout(async () => {
      try {
        const res = await medicamentAPI.search(val);
        const stockNames = new Set(stocks.map(s => s.medicament?.name?.toLowerCase()));
        const filtered = (res.data?.data || []).filter(m => stockNames.has(m.name.toLowerCase()));
        setSuggestions(filtered.length > 0 ? filtered : res.data?.data?.slice(0, 5) || []);
        setShowSugg(true);
      } catch { setSuggestions([]); }
    }, 250);
  };

  const selectSugg = (name) => {
    setSearch(name);
    setShowSugg(false);
    setSuggestions([]);
  };

  const handleAddToCart = (stock) => {
    if (!stock || !stock.medicament) {
      toast.error("Erreur: produit invalide");
      return;
    }
    try {
      addToCart(stock.medicament, stock, 1, "pharmacy");
      toast.success(`${stock.medicament.name} ajouté au panier`);
    } catch (err) {
      console.error("Error adding to cart:", err);
      toast.error("Erreur lors de l'ajout au panier");
    }
  };

  if (loading) return <LoadingSpinner />;

  let filtered = stocks.filter((s) =>
    s.medicament?.name?.toLowerCase().includes(search.toLowerCase())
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
          
          {/* Pharmacy Header Card */}
          {pharmacy && (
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
                    <img 
                      src={pharmacyAPI.getImage(pharmacy._id, pharmacy)} 
                      alt={pharmacy.name}
                      className="h-full w-full object-cover"
                      onError={(e) => { e.target.style.display = "none"; }} 
                    />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start gap-3 flex-wrap mb-2">
                      <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
                        {pharmacy.name}
                      </h1>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full mt-1 ${pharmacy.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {pharmacy.isActive ? '🟢 Ouverte' : '🔴 Fermée'}
                      </span>
                    </div>

                    <div className="space-y-2 text-gray-600">
                      <p className="flex items-center gap-2">
                        <span>📍</span> {pharmacy.address}
                      </p>
                      {pharmacy.phone && (
                        <p className="flex items-center gap-2">
                          <span>📞</span> {pharmacy.phone}
                        </p>
                      )}
                      <p className="flex items-center gap-2 font-semibold">
                        <span>💊</span> {stocks.length} médicaments disponibles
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
                      placeholder="Rechercher un médicament..."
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
                    {suggestions.map((m, idx) => (
                      <button 
                        key={m._id} 
                        className="w-full text-left px-5 py-3 hover:bg-gradient-light transition flex items-center gap-3 border-b border-gray-50 last:border-0 stagger-item"
                        onClick={() => selectSugg(m.name)}
                        style={{ animationDelay: `${idx * 0.05}s` }}
                      >
                        <span className="text-lg">💊</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">{m.name}</p>
                          <p className="text-xs text-gray-500 truncate">{m.category}</p>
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
                    <div className="text-7xl mb-4 animate-float-slow">💊</div>
                    <p className="text-lg font-medium">Aucun médicament trouvé</p>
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
                        {s.medicament?.image && (
                          <img 
                            src={medicamentAPI.getImage(s.medicament._id, s.medicament)} 
                            alt={s.medicament.name}
                            className="h-full w-full object-contain product-image p-2"
                            onError={(e) => { e.target.style.display = "none"; }} 
                          />
                        )}
                        {!s.medicament?.image && (
                          <div className="h-full flex items-center justify-center text-5xl animate-float-medium">💊</div>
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
                        {s.medicament?.name}
                      </h3>
                      <p className="text-xs text-gray-500 mb-2">{s.medicament?.category}</p>

                      {/* Prescription Badge */}
                      {s.medicament?.requiresPrescription && (
                        <div className="mb-2">
                          <span className="text-xs px-2 py-1 rounded-full bg-orange-100 text-orange-700 font-semibold">
                            📋 Ordonnance requise
                          </span>
                        </div>
                      )}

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
                            onClick={() => handleAddToCart(s)}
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

            {/* Cart Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                {!user ? (
                  <div className="rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm text-center h-fit">
                    <div className="text-5xl mb-4 animate-float-medium">🔐</div>
                    <p className="text-gray-900 font-bold mb-3 text-lg">Connectez-vous</p>
                    <p className="text-gray-600 text-sm mb-5">Créez un compte pour commander des médicaments</p>
                    <button 
                      onClick={() => navigate("/login")} 
                      className="btn-modern w-full py-3 rounded-xl bg-gradient-primary text-white font-bold hover:shadow-lg"
                    >
                      Se connecter
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm h-fit">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-2xl">🛒</span>
                      <h3 className="text-lg font-bold text-gray-900">Mon Panier</h3>
                    </div>
                    
                    <div className="bg-gradient-light rounded-xl p-4 mb-4">
                      <p className="text-4xl font-bold text-gradient-primary text-center">
                        {getCartCount()}
                      </p>
                      <p className="text-sm text-gray-600 text-center mt-1">article(s)</p>
                    </div>
                    
                    {getCartCount() > 0 ? (
                      <>
                        <p className="text-sm text-gray-600 mb-4 text-center">Consultez votre panier pour voir les détails</p>
                        <button
                          onClick={() => navigate("/panier")}
                          className="btn-modern w-full py-3 rounded-xl bg-gradient-primary text-white font-bold hover:shadow-lg"
                        >
                          Voir mon panier
                        </button>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-4">Panier vide</p>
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
