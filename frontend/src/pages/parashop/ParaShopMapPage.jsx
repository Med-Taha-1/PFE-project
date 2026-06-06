import { useEffect, useState, useRef } from "react";
import { parashopAPI } from "../../api/parashop.api";
import ParaShopMap from "../../components/map/ParaShopMap";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ChatbotWidget from "../../components/chatbot/ChatbotWidget";
import { useGeolocation } from "../../hooks/useGeolocation";
import { Link } from "react-router-dom";

export default function ParaShopMapPage() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selected, setSelected] = useState(null);
  const { location } = useGeolocation();
  const suggTimeout = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    parashopAPI.getAll()
      .then(({ data }) => { const r = data?.data ?? data; setShops(Array.isArray(r) ? r : []); })
      .catch(() => setShops([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handle = (e) => { if (!searchRef.current?.contains(e.target)) setShowSuggestions(false); };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    setSelected(null);
    clearTimeout(suggTimeout.current);
    if (val.length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    suggTimeout.current = setTimeout(async () => {
      try {
        const res = await parashopAPI.search(val);
        setSuggestions(res.data?.data || []);
        setShowSuggestions(true);
      } catch { setSuggestions([]); }
    }, 250);
  };

  const handleSelect = (shop) => {
    setSearch(shop.name);
    setSelected(shop);
    setShowSuggestions(false);
  };

  const filtered = selected
    ? [selected]
    : shops.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.address?.toLowerCase().includes(search.toLowerCase())
      );

  const mapCenter = selected
    ? [selected.location.coordinates[1], selected.location.coordinates[0]]
    : location ? [location.lat, location.lng] : [36.8065, 10.1815];

  return (
    <div className="flex-1 w-full min-h-screen relative overflow-hidden" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      
      {/* Floating background elements */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full opacity-10 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10 px-4 py-8 max-w-7xl mx-auto w-full">
        
        {/* Header with modern design */}
        <div className="mb-10 animate-slide-in-down">
          <div className="flex items-center gap-3 mb-3">
            <div className="px-4 py-1.5 rounded-full text-xs font-bold tracking-wider" style={{ 
              background: "linear-gradient(135deg, #fef3e2 0%, #fde8d8 100%)",
              color: "#92400e"
            }}>
              🛍️ TROUVEZ UN PARA SHOP
            </div>
            <div className="h-0.5 flex-1" style={{ background: "linear-gradient(90deg, rgba(26, 111, 163, 0.2), transparent)" }} />
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-3 text-gray-900" style={{
            background: "linear-gradient(135deg, #ea580c 0%, #d97706 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text"
          }}>
            Para Shops près de vous
          </h1>
          
          <p className="text-gray-600 text-lg flex items-center gap-2">
            <span>Produits parapharmaceutiques • Livraison express</span>
            <span className="inline-block animate-float-slow">🛒</span>
          </p>
        </div>

        {/* Search Bar with enhanced design */}
        <div className="mb-8 relative max-w-2xl" ref={searchRef}>
          <div className="relative group">
            <div className="absolute inset-0 rounded-2xl blur opacity-30 group-hover:opacity-40 transition" style={{ background: "linear-gradient(135deg, #ea580c, #d97706)" }} />
            <div className="relative flex items-center bg-white rounded-2xl px-5 py-4 gap-3 border-2 border-gray-100 hover:border-gray-200 transition-all duration-300">
              <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                className="flex-1 text-base text-gray-700 placeholder-gray-400 bg-transparent outline-none"
                placeholder="Rechercher un para shop..."
                value={search}
                onChange={handleSearchChange}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              />
              {search && (
                <button 
                  onClick={() => { setSearch(""); setSelected(null); setSuggestions([]); setShowSuggestions(false); }} 
                  className="text-gray-400 hover:text-red-500 transition text-lg"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Suggestions dropdown with animation */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-50 w-full mt-3 bg-white rounded-2xl border-2 border-gray-100 shadow-2xl overflow-hidden animate-slide-in-up">
              {suggestions.map((s, idx) => (
                <button
                  key={s._id}
                  className="w-full text-left px-5 py-4 hover:bg-orange-50 transition flex items-start gap-3 border-b border-gray-50 last:border-0 stagger-item"
                  onClick={() => handleSelect(s)}
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <span className="text-orange-500 text-xl mt-0.5">🛍️</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-500 mt-1">{s.address}</p>
                    <span className={`text-xs font-semibold mt-1.5 inline-block px-2 py-0.5 rounded-full ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {s.isActive ? '✓ Ouvert' : '✗ Fermé'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main content layout */}
        <div className="grid lg:grid-cols-3 gap-6 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
          {/* Map section */}
          <div className="lg:col-span-2">
            <div 
              className="rounded-3xl overflow-hidden border-2 border-gray-100 shadow-2xl group relative hover:shadow-3xl transition-all duration-500"
              style={{ height: "560px" }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white via-transparent to-gray-50 pointer-events-none z-10" />
              {loading ? (
                <div className="h-full flex items-center justify-center">
                  <LoadingSpinner />
                </div>
              ) : (
                <ParaShopMap shops={filtered} center={mapCenter} zoom={selected ? 15 : 13} />
              )}
            </div>
          </div>

          {/* Para Shop List */}
          <div className="space-y-4 max-h-[560px] overflow-y-auto pr-2">
            <div className="flex items-center gap-2 px-2 mb-4">
              <div className="w-1 h-5 rounded" style={{ background: "linear-gradient(135deg, #ea580c, #d97706)" }} />
              <h2 className="font-bold text-gray-900">
                {selected ? "Détails sélectionnés" : "Para Shops disponibles"}
              </h2>
              <span className="ml-auto text-sm font-semibold text-gray-500">
                {filtered.length}
              </span>
            </div>

            {loading ? (
              <LoadingSpinner />
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <div className="text-6xl mb-4 animate-float-medium">🗺️</div>
                <p className="text-sm font-medium">Aucun para shop trouvé</p>
              </div>
            ) : (
              filtered.map((s, idx) => (
                <div 
                  key={s._id} 
                  className="stagger-item"
                  style={{ animationDelay: `${idx * 0.1}s` }}
                >
                  <div className="rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm card-product hover:border-orange-200 transition">
                    <h3 className="font-bold text-gray-900 text-sm mb-2">{s.name}</h3>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{s.address}</p>
                    {s.phone && <p className="text-xs text-gray-500 mb-3">📞 {s.phone}</p>}
                    <span className={`text-xs font-bold px-2 py-1 rounded-full inline-block mb-3 ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {s.isActive ? '✓ Ouvert' : '✗ Fermé'}
                    </span>
                    <Link 
                      to={`/parashops/${s._id}`} 
                      className="btn-modern block w-full text-center py-2.5 rounded-xl text-white font-bold text-sm hover:shadow-lg transition"
                      style={{ background: "linear-gradient(135deg, #ea580c, #d97706)" }}
                    >
                      Voir les produits →
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ChatbotWidget />
    </div>
  );
}
