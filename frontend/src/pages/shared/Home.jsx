import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { useCart } from "../../hooks/useCart";
import Footer from "../../components/common/Footer";
import ChatbotWidget from "../../components/chatbot/ChatbotWidget";

const FEATURED_PRODUCTS = [
  { icon: "💊", name: "BioVits C 1000", category: "Vitamines", price: "12.500 TND", tag: "Bestseller", tagColor: "#d1fae5", tagText: "#065f46" },
  { icon: "🧴", name: "CeraVe Hydratant", category: "Skincare", price: "28.000 TND", tag: "Populaire", tagColor: "#dbeafe", tagText: "#1e40af" },
  { icon: "🌿", name: "Magnésium B6", category: "Compléments", price: "9.800 TND", tag: "Nouveau", tagColor: "#fde8d8", tagText: "#9a3412" },
  { icon: "☀️", name: "Sunscreen SPF50+", category: "Protection", price: "18.500 TND", tag: "Promo", tagColor: "#fef3c7", tagText: "#92400e" },
];

const STATS = [
  { value: "50+", label: "Pharmacies" },
  { value: "200+", label: "Produits" },
  { value: "24/7", label: "Disponible" },
  { value: "100%", label: "Certifié" },
];

// Pill/capsule SVG components for the animation
const FALLING_ITEMS = [
  { type: "capsule", color1: "#ef4444", color2: "#fca5a5", size: 36, left: "8%",  delay: "0s",   dur: "6s"  },
  { type: "round",   color1: "#3b82f6", color2: "#93c5fd", size: 28, left: "16%", delay: "1.2s", dur: "7s"  },
  { type: "oval",    color1: "#f59e0b", color2: "#fcd34d", size: 32, left: "24%", delay: "0.5s", dur: "8s"  },
  { type: "capsule", color1: "#8b5cf6", color2: "#c4b5fd", size: 40, left: "32%", delay: "2s",   dur: "6.5s"},
  { type: "tube",    color1: "#10b981", color2: "#6ee7b7", size: 44, left: "42%", delay: "0.8s", dur: "7.5s"},
  { type: "round",   color1: "#ec4899", color2: "#f9a8d4", size: 24, left: "52%", delay: "1.8s", dur: "6s"  },
  { type: "capsule", color1: "#0ea5e9", color2: "#7dd3fc", size: 38, left: "62%", delay: "0.3s", dur: "8.5s"},
  { type: "oval",    color1: "#f97316", color2: "#fdba74", size: 30, left: "70%", delay: "1.5s", dur: "7s"  },
  { type: "round",   color1: "#14b8a6", color2: "#5eead4", size: 26, left: "79%", delay: "2.5s", dur: "6.5s"},
  { type: "capsule", color1: "#a855f7", color2: "#d8b4fe", size: 42, left: "88%", delay: "0.9s", dur: "7.5s"},
  { type: "tube",    color1: "#ef4444", color2: "#fca5a5", size: 34, left: "4%",  delay: "3s",   dur: "8s"  },
  { type: "round",   color1: "#6366f1", color2: "#a5b4fc", size: 22, left: "47%", delay: "3.5s", dur: "6s"  },
];

function PillSVG({ type, color1, color2, size }) {
  if (type === "capsule") {
    const w = size * 2.2, h = size;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <linearGradient id={`cg-${color1}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color1} />
            <stop offset="100%" stopColor={color2} />
          </linearGradient>
        </defs>
        {/* Left half */}
        <rect x="0" y="0" width={w / 2} height={h} rx={h / 2} ry={h / 2} fill={color1} />
        {/* Right half */}
        <rect x={w / 2} y="0" width={w / 2} height={h} rx={h / 2} ry={h / 2} fill={color2} />
        {/* Shine */}
        <ellipse cx={w * 0.25} cy={h * 0.3} rx={w * 0.1} ry={h * 0.15} fill="rgba(255,255,255,0.35)" />
        <ellipse cx={w * 0.75} cy={h * 0.3} rx={w * 0.1} ry={h * 0.15} fill="rgba(255,255,255,0.25)" />
        {/* Dividing line */}
        <line x1={w / 2} y1="2" x2={w / 2} y2={h - 2} stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
      </svg>
    );
  }
  if (type === "round") {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <radialGradient id={`rg-${color1}`} cx="35%" cy="30%" r="60%">
            <stop offset="0%" stopColor={color2} />
            <stop offset="100%" stopColor={color1} />
          </radialGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill={`url(#rg-${color1})`} />
        <ellipse cx={size * 0.38} cy={size * 0.32} rx={size * 0.12} ry={size * 0.08} fill="rgba(255,255,255,0.45)" />
        <circle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
      </svg>
    );
  }
  if (type === "oval") {
    const w = size * 1.6, h = size;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <radialGradient id={`og-${color1}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor={color2} />
            <stop offset="100%" stopColor={color1} />
          </radialGradient>
        </defs>
        <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill={`url(#og-${color1})`} />
        <ellipse cx={w * 0.35} cy={h * 0.32} rx={w * 0.1} ry={h * 0.1} fill="rgba(255,255,255,0.4)" />
        <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="1" />
      </svg>
    );
  }
  if (type === "tube") {
    const w = size * 0.55, h = size * 2;
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <linearGradient id={`tg-${color1}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color1} />
            <stop offset="50%" stopColor={color2} />
            <stop offset="100%" stopColor={color1} />
          </linearGradient>
        </defs>
        {/* Cap */}
        <rect x={w * 0.1} y="0" width={w * 0.8} height={h * 0.12} rx="3" fill={color1} />
        {/* Body */}
        <rect x="0" y={h * 0.12} width={w} height={h * 0.76} rx="4" fill={`url(#tg-${color1})`} />
        {/* Bottom crimp */}
        <rect x={w * 0.05} y={h * 0.88} width={w * 0.9} height={h * 0.12} rx="3" fill={color1} />
        {/* Shine */}
        <rect x={w * 0.15} y={h * 0.15} width={w * 0.12} height={h * 0.65} rx="3" fill="rgba(255,255,255,0.3)" />
      </svg>
    );
  }
  return null;
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { addToCart } = useCart();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);

  const categories = [
    { id: "vitamins", label: "💊 Vitamines", color: "#ef4444" },
    { id: "skincare", label: "🧴 Cosmétiques", color: "#3b82f6" },
    { id: "supplements", label: "🌿 Compléments", color: "#f59e0b" },
    { id: "wellness", label: "☀️ Bien-être", color: "#8b5cf6" },
  ];

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      toast.warning("Veuillez entrer un terme de recherche");
      return;
    }
    if (user?.role === "user" || !user) {
      navigate(`/pharmacies?search=${encodeURIComponent(searchQuery)}`);
    } else {
      toast.info("Accédez à la recherche via la section patients");
    }
  };

  const handleCategoryClick = (categoryId) => {
    setSelectedCategory(categoryId);
    navigate(`/pharmacies?category=${categoryId}`);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const roleCards = {
    admin: [
      { icon: "⚙️", title: "Dashboard Admin", desc: "Gérez les utilisateurs, pharmacies et para shops.", link: "/admin", color: "teal" },
      { icon: "👥", title: "Utilisateurs", desc: "Consultez et gérez tous les comptes utilisateurs.", link: "/admin/users", color: "peach" },
      { icon: "🏥", title: "Pharmacies", desc: "Supervisez toutes les pharmacies enregistrées.", link: "/admin/pharmacies", color: "teal" },
    ],
    pharmacist: [
      { icon: "📊", title: "Dashboard", desc: "Aperçu de vos commandes et alertes stock.", link: "/pharmacist/dashboard", color: "teal" },
      { icon: "📦", title: "Stock", desc: "Gérez votre inventaire de médicaments.", link: "/pharmacist/stock", color: "peach" },
      { icon: "🛒", title: "Commandes", desc: "Traitez les commandes de vos patients.", link: "/pharmacist/orders", color: "teal" },
    ],
    parashop_manager: [
      { icon: "📊", title: "Dashboard", desc: "Aperçu de vos ventes et produits.", link: "/parashop/dashboard", color: "teal" },
      { icon: "�", title: "Inventaire", desc: "Gérez votre inventaire de produits.", link: "/parashop/stock", color: "peach" },
      { icon: "🛒", title: "Commandes", desc: "Traitez les commandes clients.", link: "/parashop/orders", color: "teal" },
    ],
    user: null,
  };

  const isUser = !user || user.role === "user";
  const roleSpecificCards = user ? roleCards[user.role] : null;

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1">

        {/* ── E-COMMERCE HERO WITH BACKGROUND IMAGE & FLOATING MEDICINE ── */}
        <section className="relative overflow-hidden min-h-screen flex items-center" style={{
          background: "linear-gradient(135deg, rgba(26,111,163,0.95), rgba(14,158,142,0.95))",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed'
        }}>
          
          {/* Floating medicament pills - scattered around */}
          <style>{`
            @keyframes float-circle {
              0%, 100% { transform: translateY(0px) translateX(0px) rotate(0deg); }
              25% { transform: translateY(-30px) translateX(20px) rotate(90deg); }
              50% { transform: translateY(0px) translateX(40px) rotate(180deg); }
              75% { transform: translateY(30px) translateX(20px) rotate(270deg); }
            }
            @keyframes float-orbit {
              0% { transform: rotate(0deg) translateX(120px) rotate(0deg); }
              100% { transform: rotate(360deg) translateX(120px) rotate(-360deg); }
            }
            @keyframes float-orbit-reverse {
              0% { transform: rotate(0deg) translateX(140px) rotate(0deg); }
              100% { transform: rotate(-360deg) translateX(140px) rotate(360deg); }
            }
            .floating-pill {
              position: absolute;
              filter: drop-shadow(0 4px 15px rgba(0,0,0,0.2));
            }
          `}</style>

          {/* Orbiting pills around left side */}
          <div className="absolute top-1/4 -left-20 w-80 h-80">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={`orbit-left-${i}`}
                className="floating-pill absolute"
                style={{
                  animation: `float-orbit ${8 + i * 2}s linear infinite`,
                  animationDelay: `${i * 2}s`,
                  opacity: 0.8
                }}
              >
                <PillSVG type={["capsule", "round", "oval", "tube"][i]} color1={["#ef4444", "#3b82f6", "#f59e0b", "#8b5cf6"][i]} color2={["#fca5a5", "#93c5fd", "#fcd34d", "#c4b5fd"][i]} size={32 + i * 4} />
              </div>
            ))}
          </div>

          {/* Orbiting pills around right side - reverse direction */}
          <div className="absolute top-1/3 -right-20 w-96 h-96">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={`orbit-right-${i}`}
                className="floating-pill absolute"
                style={{
                  animation: `float-orbit-reverse ${9 + i * 2.5}s linear infinite`,
                  animationDelay: `${i * 1.5}s`,
                  opacity: 0.7
                }}
              >
                <PillSVG type={["round", "oval", "tube", "capsule"][i]} color1={["#10b981", "#ec4899", "#0ea5e9", "#f97316"][i]} color2={["#6ee7b7", "#f9a8d4", "#7dd3fc", "#fdba74"][i]} size={28 + i * 5} />
              </div>
            ))}
          </div>

          {/* Top floating pills */}
          <div className="floating-pill top-20 left-1/3" style={{ animation: `float-circle 6s ease-in-out infinite`, animationDelay: "0s" }}>
            <PillSVG type="capsule" color1="#ef4444" color2="#fca5a5" size={40} />
          </div>
          <div className="floating-pill top-32 right-1/4" style={{ animation: `float-circle 7s ease-in-out infinite`, animationDelay: "1s" }}>
            <PillSVG type="round" color1="#3b82f6" color2="#93c5fd" size={32} />
          </div>
          <div className="floating-pill top-40 right-1/3" style={{ animation: `float-circle 8s ease-in-out infinite`, animationDelay: "2s" }}>
            <PillSVG type="oval" color1="#10b981" color2="#6ee7b7" size={36} />
          </div>

          {/* Bottom floating pills */}
          <div className="floating-pill bottom-32 left-1/4" style={{ animation: `float-circle 6.5s ease-in-out infinite reverse`, animationDelay: "1.5s" }}>
            <PillSVG type="tube" color1="#8b5cf6" color2="#c4b5fd" size={44} />
          </div>
          <div className="floating-pill bottom-40 right-1/3" style={{ animation: `float-circle 7.5s ease-in-out infinite reverse`, animationDelay: "0.5s" }}>
            <PillSVG type="capsule" color1="#f59e0b" color2="#fcd34d" size={38} />
          </div>

          {/* Dark overlay for text readability */}
          <div className="absolute inset-0 bg-black/40" />

          {/* Content */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 py-20 w-full">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              {/* Text Content */}
              <div className="animate-slide-in-left" style={{ animationDelay: "0.3s" }}>
                {user ? (
                  <>
                    <h1 className="text-5xl md:text-6xl font-black text-white mb-4 leading-tight drop-shadow-lg">
                      Bienvenue,<br />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-green-300 to-cyan-300">
                        {user.name}
                      </span>
                    </h1>
                    <p className="text-xl text-white/90 mb-8 drop-shadow-md leading-relaxed">
                      Explorez nos pharmacies partenaires, découvrez des produits de qualité et gérez vos commandes en toute facilité.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="inline-block px-4 py-2 rounded-full text-sm font-bold tracking-wider mb-6" style={{ 
                      background: "rgba(255,255,255,0.15)",
                      color: "#fff",
                      backdropFilter: "blur(10px)",
                      border: "1px solid rgba(255,255,255,0.25)"
                    }}>
                      💊 PHARMACIES & PARAPHARMACIE EN LIGNE
                    </div>

                    <h1 className="text-6xl md:text-7xl font-black text-white mb-6 leading-tight drop-shadow-lg">
                      Votre Santé<br />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-green-200 to-cyan-200">
                        Notre Priorité
                      </span>
                    </h1>
                    <p className="text-xl text-white/90 mb-10 drop-shadow-md leading-relaxed max-w-lg">
                      Découvrez 50+ pharmacies, 200+ produits de santé et bien-être. Commandez en ligne, recevez rapidement. Disponible 24/7 pour votre bien-être.
                    </p>
                    
                    <div className="flex gap-4 flex-wrap">
                      <Link 
                        to="/pharmacies" 
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-lg text-white hover:shadow-2xl transition transform hover:scale-105 drop-shadow-lg"
                        style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }}
                      >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        Trouver une pharmacie
                      </Link>
                      <Link 
                        to="/register" 
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-lg hover:shadow-2xl transition transform hover:scale-105 drop-shadow-lg"
                        style={{ background: "rgba(255,255,255,0.2)", color: "#fff", backdropFilter: "blur(10px)", border: "2px solid rgba(255,255,255,0.3)" }}
                      >
                        ✨ Créer un compte
                      </Link>
                    </div>
                  </>
                )}
              </div>

              {/* Right side feature cards */}
              {!user && (
                <div className="animate-slide-in-right" style={{ animationDelay: "0.3s" }}>
                  <div className="space-y-4">
                    {/* Feature Card 1 */}
                    <div className="rounded-3xl p-8 backdrop-blur-xl border border-white/30 hover:border-white/60 transition transform hover:scale-105" 
                      style={{ background: "rgba(255,255,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
                      <div className="flex items-start gap-4">
                        <div className="text-5xl">🏥</div>
                        <div>
                          <h3 className="text-2xl font-bold text-white mb-2">50+ Pharmacies</h3>
                          <p className="text-white/80 text-base">Localisez les pharmacies ouvertes 24/7 près de vous avec stocks en temps réel</p>
                        </div>
                      </div>
                    </div>

                    {/* Feature Card 2 */}
                    <div className="rounded-3xl p-8 backdrop-blur-xl border border-white/30 hover:border-white/60 transition transform hover:scale-105" 
                      style={{ background: "rgba(255,255,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
                      <div className="flex items-start gap-4">
                        <div className="text-5xl">🛍️</div>
                        <div>
                          <h3 className="text-2xl font-bold text-white mb-2">200+ Produits</h3>
                          <p className="text-white/80 text-base">Vitamines, cosmétiques et compléments alimentaires de qualité supérieure</p>
                        </div>
                      </div>
                    </div>

                    {/* Feature Card 3 */}
                    <div className="rounded-3xl p-8 backdrop-blur-xl border border-white/30 hover:border-white/60 transition transform hover:scale-105" 
                      style={{ background: "rgba(255,255,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.1)" }}>
                      <div className="flex items-start gap-4">
                        <div className="text-5xl">📦</div>
                        <div>
                          <h3 className="text-2xl font-bold text-white mb-2">Livraison Rapide</h3>
                          <p className="text-white/80 text-base">Commandez en ligne et suivez votre livraison en temps réel</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Search Bar at bottom - Show for all users */}
            <div className="mt-16 animate-slide-in-up" style={{ animationDelay: "0.5s" }}>
              {/* Main Search Bar */}
              <div className="relative group max-w-3xl mx-auto mb-8">
                <div className="absolute inset-0 rounded-2xl blur opacity-50 group-hover:opacity-70 transition" style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }} />
                <div className="relative flex items-center bg-white/95 rounded-2xl px-6 py-5 gap-3 border-2 border-white shadow-2xl backdrop-blur-sm">
                  <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    className="flex-1 text-lg text-gray-700 placeholder-gray-400 bg-transparent outline-none"
                    placeholder="Rechercher un médicament, pharmacie, produit..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                  <button 
                    onClick={handleSearch}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-bold text-base hover:shadow-lg transition"
                    style={{ background: "linear-gradient(135deg, #fbbf24, #f59e0b)" }}>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Rechercher
                  </button>
                </div>
              </div>

              {/* Quick Category Filters */}
              <div className="max-w-3xl mx-auto">
                <p className="text-white/80 text-sm font-medium mb-4 text-center">Parcourir par catégorie:</p>
                <div className="flex gap-3 justify-center flex-wrap">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategoryClick(cat.id)}
                      className={`px-5 py-2.5 rounded-xl font-bold text-sm transition transform hover:scale-105 ${
                        selectedCategory === cat.id
                          ? "text-white shadow-lg"
                          : "text-white/90 hover:text-white"
                      }`}
                      style={{
                        background: selectedCategory === cat.id 
                          ? "rgba(255, 255, 255, 0.3)"
                          : "rgba(255, 255, 255, 0.15)",
                        backdropFilter: "blur(10px)",
                        border: selectedCategory === cat.id 
                          ? "2px solid rgba(255, 255, 255, 0.5)"
                          : "1px solid rgba(255, 255, 255, 0.2)"
                      }}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── STATS BAR ── */}
        <section className="py-16" style={{
          background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
        }}>
          <div className="max-w-6xl mx-auto px-4">
            <div className="grid md:grid-cols-4 gap-6">
              {STATS.map((s, idx) => {
                const icons = ["🏥", "📦", "⏰", "✅"];
                return (
                  <div 
                    key={s.label} 
                    className="text-center animate-slide-in-up stagger-item rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm hover:border-blue-300 hover:shadow-lg transition"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div className="text-5xl mb-3">{icons[idx]}</div>
                    <p className="text-5xl font-bold mb-3" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                      {s.value}
                    </p>
                    <p className="text-base text-gray-600 font-semibold">{s.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── ROLE CARDS ── */}
        {roleSpecificCards && (
          <section className="px-4 py-12" style={{
            background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
          }}>
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-12">
                <div className="px-4 py-2 rounded-full text-xs font-bold tracking-wider inline-block mb-4" style={{ 
                  background: "linear-gradient(135deg, #e8f4fd 0%, #daedf7 100%)",
                  color: "#0c4a6e"
                }}>
                  ⚡ ACCÈS RAPIDE
                </div>
                <h2 className="text-4xl font-bold text-gray-900" style={{
                  background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text"
                }}>
                  Gérez votre plateforme
                </h2>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                {roleSpecificCards.map((item, idx) => (
                  <div 
                    key={item.title} 
                    className="rounded-3xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm card-product hover:border-blue-200 animate-slide-in-up stagger-item"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div className="text-5xl mb-4">{item.icon}</div>
                    <h3 className="font-bold text-gray-900 text-lg mb-2">{item.title}</h3>
                    <p className="text-gray-600 text-sm mb-6 leading-relaxed">{item.desc}</p>
                    <Link 
                      to={item.link} 
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold text-sm hover:shadow-lg transition"
                      style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
                    >
                      Accéder →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── FEATURED PRODUCTS SECTION ── */}
        {isUser && (
          <section className="relative overflow-hidden py-20" style={{ 
            background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
          }}>
            {/* Floating blobs */}
            <div className="absolute top-10 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full opacity-10 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

            {/* CSS keyframes for falling pills */}
            <style>{`
              @keyframes fall {
                0%   { transform: translateY(-120px) rotate(0deg);   opacity: 0; }
                10%  { opacity: 1; }
                90%  { opacity: 0.85; }
                100% { transform: translateY(340px) rotate(360deg);  opacity: 0; }
              }
              @keyframes sway {
                0%,100% { margin-left: 0px; }
                25%      { margin-left: 18px; }
                75%      { margin-left: -18px; }
              }
              .pill-fall {
                position: absolute;
                top: 0;
                animation: fall linear infinite, sway ease-in-out infinite;
                filter: drop-shadow(0 4px 12px rgba(0,0,0,0.15));
              }
            `}</style>

            {/* Falling pills */}
            {FALLING_ITEMS.map((item, i) => (
              <div key={i} className="pill-fall" style={{
                left: item.left,
                animationDuration: `${item.dur}, ${parseFloat(item.dur) * 1.3}s`,
                animationDelay: `${item.delay}, ${item.delay}`,
              }}>
                <PillSVG type={item.type} color1={item.color1} color2={item.color2} size={item.size} />
              </div>
            ))}

            {/* Content */}
            <div className="relative z-10 max-w-6xl mx-auto px-4 text-center">
              <div className="inline-block px-4 py-2 rounded-full text-xs font-bold tracking-wider mb-6" style={{ 
                background: "linear-gradient(135deg, #fef3e2 0%, #fde8d8 100%)",
                color: "#92400e"
              }}>
                🛍️ PRODUITS POPULAIRES
              </div>
              
              <h2 className="text-4xl font-bold text-gray-900 mb-3" style={{
                background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text"
              }}>
                Découvrez nos meilleures sélections
              </h2>
              <p className="text-gray-600 mb-12 max-w-md mx-auto text-base">
                Vitamines, soins, compléments alimentaires et produits de bien-être sélectionnés avec soin.
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                {FEATURED_PRODUCTS.map((p, idx) => (
                  <div 
                    key={p.name} 
                    className="rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm card-product hover:border-blue-200 hover:-translate-y-2 transition text-left animate-slide-in-up stagger-item flex flex-col justify-between"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div>
                      <div className="w-full h-20 rounded-xl flex items-center justify-center mb-3 text-4xl transition-transform hover:scale-110"
                        style={{ background: "linear-gradient(135deg, rgba(30,144,206,0.08), rgba(14,158,142,0.08))" }}>
                        {p.icon}
                      </div>
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold mb-2"
                        style={{ background: p.tagColor, color: p.tagText }}>{p.tag}</span>
                      <p className="text-xs text-gray-500 mb-1">{p.category}</p>
                      <h3 className="font-bold text-gray-900 text-sm leading-tight mb-2">{p.name}</h3>
                      <p className="font-bold text-base" style={{ color: "#1a6fa3" }}>{p.price}</p>
                    </div>
                    <button 
                      onClick={() => {
                        if (!user) {
                          toast.info("Connectez-vous pour ajouter au panier");
                          navigate("/login");
                        } else {
                          toast.info("Retrouvez ce produit dans nos pharmacies et parashops!");
                          navigate("/pharmacies");
                        }
                      }}
                      className="mt-4 w-full py-2 rounded-lg bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 transition"
                    >
                      + Panier
                    </button>
                  </div>
                ))}
              </div>

              <Link 
                to="/parashops" 
                className="inline-flex items-center gap-2 mt-12 px-8 py-4 rounded-2xl font-bold text-white hover:shadow-2xl transition transform hover:-translate-y-1"
                style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
              >
                Voir tous les produits →
              </Link>
            </div>
          </section>
        )}

        {/* ── HOW IT WORKS ── */}
        {!user && (
          <section className="py-20 px-4 relative overflow-hidden" style={{ 
            background: "linear-gradient(135deg, #ffffff 0%, #f5f8fb 100%)"
          }}>
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-5 blur-3xl" 
              style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            
            <div className="relative z-10 max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <div className="inline-block px-4 py-2 rounded-full text-xs font-bold tracking-wider mb-6" style={{ 
                  background: "linear-gradient(135deg, #e8f4fd 0%, #dce9f7 100%)",
                  color: "#1a6fa3"
                }}>
                  🚀 COMMENT ÇA MARCHE
                </div>
                
                <h2 className="text-4xl font-bold text-gray-900 mb-3">4 étapes simples pour commencer</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Notre plateforme est conçue pour être intuitive et facile à utiliser. Voici comment procéder.
                </p>
              </div>

              <div className="grid md:grid-cols-4 gap-6">
                {[
                  {
                    step: 1,
                    icon: "👤",
                    title: "Créez votre compte",
                    desc: "Inscrivez-vous gratuitement en quelques secondes avec votre email"
                  },
                  {
                    step: 2,
                    icon: "🔍",
                    title: "Recherchez",
                    desc: "Trouvez les médicaments et produits que vous cherchez"
                  },
                  {
                    step: 3,
                    icon: "🛒",
                    title: "Commandez",
                    desc: "Ajoutez au panier et procédez au paiement sécurisé"
                  },
                  {
                    step: 4,
                    icon: "📦",
                    title: "Recevez",
                    desc: "Suivez votre livraison en temps réel jusqu'à votre porte"
                  },
                ].map((item, idx) => (
                  <div 
                    key={idx} 
                    className="relative animate-slide-in-up stagger-item"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    {/* Connector line */}
                    {idx < 3 && (
                      <div className="hidden md:block absolute top-16 left-1/2 w-full h-1 bg-gradient-to-r from-blue-300 to-transparent" 
                        style={{ marginLeft: "20px" }} />
                    )}
                    
                    <div className="rounded-2xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm hover:border-blue-300 transition h-full text-center">
                      <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl"
                        style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}>
                        <span className="text-white text-2xl font-bold">{item.step}</span>
                      </div>
                      <div className="text-4xl mb-3">{item.icon}</div>
                      <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                      <p className="text-sm text-gray-600">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── SERVICES SECTION ── */}
        {!user && (
          <section className="py-20 px-4" style={{ 
            background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
          }}>
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <div className="inline-block px-4 py-2 rounded-full text-xs font-bold tracking-wider mb-6" style={{ 
                  background: "linear-gradient(135deg, #e8f4fd 0%, #dce9f7 100%)",
                  color: "#1a6fa3"
                }}>
                  ✨ NOS SERVICES
                </div>
                
                <h2 className="text-4xl font-bold text-gray-900 mb-3">Des services complets pour votre santé</h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Explorez toute la gamme de nos services et solutions pour un meilleur bien-être
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                {[
                  {
                    icon: "🏥",
                    title: "Localisateur de Pharmacies",
                    desc: "Trouvez les pharmacies ouvertes 24/7 près de vous avec cartographie en temps réel et informations de stock"
                  },
                  {
                    icon: "💊",
                    title: "Consultation de Stocks",
                    desc: "Vérifiez la disponibilité immédiate des médicaments dans les pharmacies partenaires"
                  },
                  {
                    icon: "🛍️",
                    title: "Parapharmacie en Ligne",
                    desc: "Large sélection de produits de santé, cosmétiques, vitamines et suppléments directement chez vous"
                  },
                  {
                    icon: "📦",
                    title: "Commande & Livraison",
                    desc: "Commandez en ligne et recevez rapidement vos articles à votre domicile"
                  },
                  {
                    icon: "🚚",
                    title: "Suivi en Temps Réel",
                    desc: "Suivez votre colis à chaque étape du processus de livraison"
                  },
                  {
                    icon: "🔐",
                    title: "Paiement Sécurisé",
                    desc: "Transactions protégées avec les dernières technologies de sécurité bancaire"
                  },
                ].map((service, idx) => (
                  <div 
                    key={idx} 
                    className="rounded-2xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm hover:border-blue-300 hover:-translate-y-2 transition animate-slide-in-up stagger-item"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div className="text-5xl mb-4">{service.icon}</div>
                    <h3 className="font-bold text-gray-900 mb-3 text-lg">{service.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{service.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── WHY PHARMACONNECT ── */}
        {!user && (
          <section className="relative overflow-hidden py-20" style={{ 
            background: "linear-gradient(135deg, #ffffff 0%, #f5f8fb 100%)"
          }}>
            {/* Floating blobs */}
            <div className="absolute top-20 left-5 w-56 h-56 rounded-full opacity-10 blur-3xl drift-left" 
              style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            <div className="absolute bottom-10 right-8 w-72 h-72 rounded-full opacity-10 blur-3xl drift-right" 
              style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />
            
            {/* Content */}
            <div className="relative z-10 max-w-6xl mx-auto px-4">
              <div className="text-center mb-16">
                <div className="inline-block px-4 py-2 rounded-full text-xs font-bold tracking-wider mb-6" style={{ 
                  background: "linear-gradient(135deg, #e8f4fd 0%, #dce9f7 100%)",
                  color: "#1a6fa3"
                }}>
                  ✨ POURQUOI NOUS CHOISIR
                </div>
                
                <h2 className="text-4xl font-bold text-gray-900 mb-3" style={{
                  background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text"
                }}>
                  PharmaConnect, votre partenaire de santé
                </h2>
                <p className="text-gray-600 max-w-lg mx-auto text-base">
                  Une plateforme complète qui connecte patients et professionnels de santé pour un accès facile aux médicaments et produits de bien-être.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6 mb-12">
                {[
                  { 
                    icon: "🗺️", 
                    title: "Pharmacies en temps réel", 
                    desc: "Localisez les pharmacies ouvertes 24/7 et consultez les stocks disponibles instantanément près de vous.",
                    color: "teal"
                  },
                  { 
                    icon: "🛍️", 
                    title: "Parapharmacie en ligne", 
                    desc: "Accédez à des milliers de produits de santé, cosmétiques, vitamines et compléments alimentaires.",
                    color: "peach"
                  },
                  { 
                    icon: "📦", 
                    title: "Suivi en temps réel", 
                    desc: "Commandez en ligne, payez en toute sécurité et suivez votre livraison en direct.",
                    color: "teal"
                  },
                ].map((f, idx) => (
                  <div 
                    key={f.title} 
                    className="rounded-2xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm hover:border-blue-200 transition animate-slide-in-up stagger-item"
                    style={{ animationDelay: `${idx * 0.1}s` }}
                  >
                    <div className="w-14 h-14 rounded-xl flex items-center justify-center mb-5 text-4xl"
                      style={{ background: "linear-gradient(135deg, rgba(30,144,206,0.08), rgba(14,158,142,0.08))" }}>
                      {f.icon}
                    </div>
                    <h3 className="font-bold text-gray-900 mb-3 text-lg">{f.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                ))}
              </div>

              {/* Trust & Security Section */}
              <div className="grid md:grid-cols-4 gap-4 mb-12 py-8 px-6 rounded-2xl bg-white/60 backdrop-blur-sm border border-gray-100/50">
                {[
                  { icon: "🔒", text: "100% Sécurisé" },
                  { icon: "✅", text: "Certifiés & Vérifiés" },
                  { icon: "🚚", text: "Livraison Rapide" },
                  { icon: "💬", text: "Support 24/7" },
                ].map((t, idx) => (
                  <div key={idx} className="text-center">
                    <div className="text-3xl mb-2">{t.icon}</div>
                    <p className="text-sm font-semibold text-gray-700">{t.text}</p>
                  </div>
                ))}
              </div>

              {/* Testimonials Section */}
              <div className="mb-16">
                <h3 className="text-2xl font-bold text-center text-gray-900 mb-8">Ce que nos utilisateurs disent</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  {[
                    { 
                      name: "Fatima B.", 
                      role: "Patient", 
                      comment: "Plateforme excellente! J'ai trouvé les médicaments que je cherchais en quelques secondes.", 
                      rating: 5,
                      avatar: "👩"
                    },
                    { 
                      name: "Dr. Mohamed L.", 
                      role: "Pharmacien", 
                      comment: "PharmaConnect a augmenté mes ventes de 40% et mes clients adorent la transparence des stocks.", 
                      rating: 5,
                      avatar: "👨‍⚕️"
                    },
                    { 
                      name: "Amira K.", 
                      role: "Gérant ParaShop", 
                      comment: "Interface intuitive et support client réactif. Je recommande vivement!", 
                      rating: 5,
                      avatar: "👩‍💼"
                    },
                  ].map((t, idx) => (
                    <div 
                      key={idx} 
                      className="rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm hover:border-blue-200 transition animate-slide-in-up stagger-item"
                      style={{ animationDelay: `${idx * 0.1}s` }}
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="text-4xl">{t.avatar}</div>
                        <div>
                          <h4 className="font-bold text-gray-900">{t.name}</h4>
                          <p className="text-xs text-gray-500">{t.role}</p>
                        </div>
                      </div>
                      <div className="flex gap-1 mb-3">
                        {[...Array(t.rating)].map((_, i) => (
                          <span key={i} className="text-yellow-400">⭐</span>
                        ))}
                      </div>
                      <p className="text-sm text-gray-600 italic">"{t.comment}"</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA Section */}
              <div className="relative rounded-3xl border-2 border-gray-100/50 p-12 text-center bg-white/80 backdrop-blur-sm overflow-hidden"
                style={{ boxShadow: "0 12px 32px rgba(0,0,0,0.08)" }}>
                {/* Gradient overlay */}
                <div className="absolute inset-0 opacity-5 pointer-events-none"
                  style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
                
                <div className="relative z-10">
                  <h3 className="text-3xl font-bold text-gray-900 mb-3">Commencez votre parcours</h3>
                  <p className="text-gray-600 mb-8 max-w-md mx-auto text-base">
                    Rejoignez des milliers d'utilisateurs qui font confiance à PharmaConnect pour leurs besoins en santé.
                  </p>
                  <div className="flex gap-4 justify-center flex-wrap">
                    <Link 
                      to="/register" 
                      className="px-8 py-3 rounded-xl font-bold text-white hover:shadow-2xl transition transform hover:-translate-y-1"
                      style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
                    >
                      Créer un compte gratuit
                    </Link>
                    <Link 
                      to="/login" 
                      className="px-8 py-3 rounded-xl font-bold border-2 border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                    >
                      Se connecter
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

      </main>
      {!user && <Footer />}
      <ChatbotWidget />
    </div>
  );
}