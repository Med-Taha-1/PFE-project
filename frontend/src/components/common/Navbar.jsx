import { Link, useNavigate, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../hooks/useCart";
import { useState, useRef, useEffect } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { getCartCount } = useCart();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
    setMobileMenuOpen(false);
  };

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close mobile menu when navigating
  useEffect(() => {
    setMobileMenuOpen(false);
  }, []);

  const isLoggedIn = !!user;

  const navItems = [
    { to: "/", label: "Home", icon: "🏠", public: true },
    { to: "/pharmacies", label: "Pharmacies", icon: "🏥", public: true },

    ...(user?.role === "user"
      ? [
          { to: "/parashops", label: "Para Shop", icon: "🛍️" },
          { to: "/orders", label: "Commandes", icon: "📦" },
        ]
      : []),

    ...(user?.role === "pharmacist"
      ? [
          { to: "/pharmacist/dashboard", label: "Dashboard", icon: "📊" },
          { to: "/pharmacist/inventaire", label: "Inventaire", icon: "📋" },
          { to: "/pharmacist/orders", label: "Commandes", icon: "🛒" },
        ]
      : []),

    ...(user?.role === "parashop_manager"
      ? [
          { to: "/parashop/dashboard", label: "Dashboard", icon: "📊" },
          { to: "/parashop/stock", label: "Inventaire", icon: "📋" },
          { to: "/parashop/orders", label: "Commandes", icon: "🛒" },
        ]
      : []),

    ...(user?.role === "admin"
      ? [{ to: "/admin", label: "Admin", icon: "⚙️" }]
      : []),
  ];

  return (
    <>
      <style>{`
        .nav-link-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 500;
          color: #475569;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          text-decoration: none;
          border: 1.5px solid transparent;
          position: relative;
          overflow: hidden;
        }

        .nav-link-pill::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(94, 196, 168, 0.1));
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: 0;
        }

        .nav-link-pill:hover {
          background: rgba(59, 130, 246, 0.08);
          color: #1e40af;
          border-color: rgba(59, 130, 246, 0.3);
          transform: translateY(-2px);
        }

        .nav-link-pill.active {
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(94, 196, 168, 0.1));
          color: #1e40af;
          border-color: rgba(59, 130, 246, 0.4);
          font-weight: 600;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }

        .mobile-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 12px;
          text-decoration: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          font-weight: 500;
          position: relative;
          overflow: hidden;
        }

        .mobile-nav-item::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: rgba(255, 255, 255, 0.08);
          transition: left 0.3s ease;
          z-index: 0;
        }

        .mobile-nav-item:hover::before {
          left: 0;
        }

        .mobile-nav-item:active {
          transform: scale(0.96);
        }

        .mobile-nav-item > * {
          position: relative;
          z-index: 1;
        }

        .mobile-menu-backdrop {
          animation: slideDown 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .mobile-cart-badge {
          animation: pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        @keyframes pop {
          0% { transform: scale(0.6); opacity: 0; }
          50% { transform: scale(1.15); }
          100% { transform: scale(1); opacity: 1; }
        }

        .hamburger-icon {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .hamburger-open {
          transform: rotate(90deg);
        }

        .glow-effect {
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.15);
        }

        @media (max-width: 640px) {
          .nav-container {
            padding: 0 12px;
          }
        }
      `}</style>

      <nav
        className="sticky top-0 z-40 transition-all duration-300"
        style={{
          background: user?.role === "pharmacist" 
            ? "linear-gradient(135deg, rgba(37, 99, 235, 0.8), rgba(59, 130, 246, 0.75))"
            : user?.role === "parashop_manager"
            ? "linear-gradient(135deg, rgba(234, 88, 12, 0.8), rgba(249, 115, 22, 0.75))"
            : "linear-gradient(135deg, rgba(255, 255, 255, 0.85), rgba(248, 250, 252, 0.9))",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderBottom: user?.role === "pharmacist"
            ? "1.5px solid rgba(59, 130, 246, 0.25)"
            : user?.role === "parashop_manager"
            ? "1.5px solid rgba(249, 115, 22, 0.25)"
            : "1px solid rgba(0, 0, 0, 0.05)",
          boxShadow: user?.role === "pharmacist"
            ? "0 8px 32px rgba(59, 130, 246, 0.15)"
            : user?.role === "parashop_manager"
            ? "0 8px 32px rgba(249, 115, 22, 0.15)"
            : "0 4px 30px rgba(0, 0, 0, 0.06)",
        }}
      >
        {/* MOBILE - Hamburger + Logo + Cart */}
        <div className="md:hidden px-3 sm:px-4 flex items-center justify-between h-16 gap-2">
          {/* Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`p-2 rounded-lg transition-all hamburger-icon ${mobileMenuOpen ? 'hamburger-open' : ''} ${
              user?.role === "pharmacist" || user?.role === "parashop_manager"
                ? "text-white hover:bg-white/20 active:bg-white/30"
                : "text-gray-700 hover:bg-blue-100/50 active:bg-blue-100/70"
            }`}
          >
            {mobileMenuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>

          {/* Mobile Logo - Center */}
          <Link to="/" className="flex items-center gap-1.5 flex-1 justify-center">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center text-base font-bold shadow-lg"
              style={{
                background: user?.role === "pharmacist"
                  ? "linear-gradient(135deg, #ffffff, #e0e7ff)"
                  : user?.role === "parashop_manager"
                  ? "linear-gradient(135deg, #ffffff, #fed7aa)"
                  : "linear-gradient(135deg, #5ec4a8, #3b82f6)",
              }}
            >
              <span className={user?.role === "pharmacist" ? "text-blue-600" : user?.role === "parashop_manager" ? "text-orange-600" : "text-white"}>+</span>
            </div>
            <span className={`font-bold text-sm tracking-tight ${user?.role === "pharmacist" || user?.role === "parashop_manager" ? "text-white" : "text-gray-800"}`}>
              Pharma<span className={user?.role === "pharmacist" ? "text-blue-200" : user?.role === "parashop_manager" ? "text-orange-200" : "text-blue-500"}>Connect</span>
            </span>
          </Link>

          {/* Mobile Cart */}
          {user?.role === "user" && (
            <Link to="/panier" className={`relative flex items-center justify-center p-2.5 rounded-lg transition ${
              getCartCount() > 0 ? 'mobile-cart-badge' : ''
            }`}>
              <span className="text-xl">🛒</span>
              {getCartCount() > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full shadow-md">
                  {getCartCount()}
                </span>
              )}
            </Link>
          )}

          {/* Profile Icon for Mobile (if not cart user) */}
          {user && user?.role !== "user" && (
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={`p-2.5 rounded-lg transition ${
                user?.role === "pharmacist" || user?.role === "parashop_manager"
                  ? "text-white hover:bg-white/20"
                  : "text-gray-700 hover:bg-blue-50/80"
              }`}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                user?.role === "pharmacist"
                  ? "bg-white text-blue-600"
                  : "bg-gradient-to-r from-blue-500 to-teal-400 text-white"
              }`}>
                {user?.name?.charAt(0)}
              </div>
            </button>
          )}
        </div>

        {/* DESKTOP - Centered Layout */}
        <div className="hidden md:flex px-6 items-center justify-between h-16 gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center text-lg font-bold shadow-lg transition-transform group-hover:scale-105"
              style={{
                background: user?.role === "pharmacist"
                  ? "linear-gradient(135deg, #ffffff, #e0e7ff)"
                  : user?.role === "parashop_manager"
                  ? "linear-gradient(135deg, #ffffff, #fed7aa)"
                  : "linear-gradient(135deg, #5ec4a8, #3b82f6)",
              }}
            >
              <span className={user?.role === "pharmacist" ? "text-blue-600" : user?.role === "parashop_manager" ? "text-orange-600" : "text-white"}>+</span>
            </div>
            <span className={`font-bold text-lg tracking-tight ${user?.role === "pharmacist" || user?.role === "parashop_manager" ? "text-white" : "text-gray-800"}`}>
              Pharma<span className={user?.role === "pharmacist" ? "text-blue-200" : user?.role === "parashop_manager" ? "text-orange-200" : "text-blue-500"}>Connect</span>
            </span>
          </Link>

          {/* Nav Items - Centered */}
          {isLoggedIn && (
            <div className="flex items-center gap-1.5 flex-1 justify-center">
              {navItems
                .filter(item => !(user?.role === "pharmacist" && item.to === "/pharmacies") && !(user?.role === "parashop_manager" && item.to === "/pharmacies"))
                .map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => {
                      if (user?.role === "pharmacist") {
                        return `px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                          isActive 
                            ? "bg-white text-blue-600 shadow-lg scale-105"
                            : "text-white hover:bg-white/20 active:scale-95"
                        }`;
                      }
                      if (user?.role === "parashop_manager") {
                        return `px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                          isActive 
                            ? "bg-white text-orange-600 shadow-lg scale-105"
                            : "text-white hover:bg-white/20 active:scale-95"
                        }`;
                      }
                      return `nav-link-pill ${isActive ? "active" : ""}`;
                    }}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
            </div>
          )}

          {/* Right Side - Auth/Cart/Profile */}
          <div className="flex items-center gap-2.5 flex-shrink-0 ml-auto">
            {!isLoggedIn ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    user?.role === "pharmacist"
                      ? "text-white hover:bg-white/20"
                      : "text-gray-700 hover:bg-blue-100/50"
                  }`}
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2 rounded-lg text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl active:scale-95"
                  style={{ background: "linear-gradient(135deg, #3b82f6, #5ec4a8)" }}
                >
                  S'inscrire
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                {user?.role === "user" && (
                  <Link
                    to="/panier"
                    className="relative flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 border border-white/20 hover:bg-white/15 hover:border-blue-300/40 transition-all text-sm"
                  >
                    <span>🛒</span>
                    <span className={`font-semibold ${user?.role === "pharmacist" || user?.role === "parashop_manager" ? "text-white" : "text-gray-700"}`}>
                      Panier
                    </span>
                    {getCartCount() > 0 && (
                      <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full shadow-md">
                        {getCartCount()}
                      </span>
                    )}
                  </Link>
                )}

                <div ref={dropdownRef} className="relative">
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-lg border transition-all text-sm ${
                      user?.role === "pharmacist"
                        ? "bg-white/15 border-white/20 text-white hover:bg-white/25 active:scale-95"
                        : "bg-white/10 border-gray-200/50 hover:border-blue-300/40 hover:bg-blue-50/30"
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shadow-md ${
                      user?.role === "pharmacist"
                        ? "bg-white text-blue-600"
                        : "bg-gradient-to-r from-blue-500 to-teal-400 text-white"
                    }`}>
                      {user?.name?.charAt(0)}
                    </div>
                    <span className={`font-semibold ${user?.role === "pharmacist" || user?.role === "parashop_manager" ? "text-white" : "text-gray-700"}`}>
                      {user?.name?.split(" ")[0]}
                    </span>
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-3 w-52 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border border-white/20 p-2 z-50 animate-slide-in-up">
                      <div className="px-4 py-3 border-b border-gray-100/50">
                        <p className="font-semibold text-sm text-gray-900">{user.name}</p>
                        <p className="text-xs text-gray-500">{user?.role === "pharmacist" ? "🏥 Pharmacien" : user?.role === "parashop_manager" ? "🛍️ Para Manager" : "👤 Client"}</p>
                      </div>

                      <Link
                        to="/profile"
                        className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 rounded-lg transition"
                        onClick={() => setDropdownOpen(false)}
                      >
                        👤 Profil
                      </Link>

                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition font-medium"
                      >
                        🚪 Déconnexion
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className={`mobile-menu-backdrop md:hidden border-t py-4 px-3 space-y-1 ${
            user?.role === "pharmacist"
              ? "bg-gradient-to-b from-white/5 to-white/2 border-white/10"
              : user?.role === "parashop_manager"
              ? "bg-gradient-to-b from-white/5 to-white/2 border-white/10"
              : "bg-gradient-to-b from-blue-50/30 to-white/50 border-gray-100/30"
          }`}>
            {/* Mobile Nav Items */}
            {isLoggedIn && navItems
              .filter(item => !(user?.role === "pharmacist" && item.to === "/pharmacies") && !(user?.role === "parashop_manager" && item.to === "/pharmacies"))
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => {
                    const baseClass = "mobile-nav-item";
                    if (user?.role === "pharmacist") {
                      return `${baseClass} text-white ${isActive ? "bg-white/25 shadow-md" : "hover:bg-white/15"}`;
                    }
                    if (user?.role === "parashop_manager") {
                      return `${baseClass} text-white ${isActive ? "bg-white/25 shadow-md" : "hover:bg-white/15"}`;
                    }
                    return `${baseClass} text-gray-700 ${isActive ? "bg-blue-100/50 shadow-md" : "hover:bg-blue-100/30"}`;
                  }}
                >
                  {({ isActive }) => (
                    <>
                      <span className="text-lg">{item.icon}</span>
                      <span className="font-semibold">{item.label}</span>
                      {isActive && <div className="ml-auto text-base">✓</div>}
                    </>
                  )}
                </NavLink>
              ))}

            {/* Mobile Auth/Profile Divider */}
            <div className={`my-2.5 h-px ${
              user?.role === "pharmacist" || user?.role === "parashop_manager"
                ? "bg-white/10"
                : "bg-gray-200/40"
            }`}></div>

            {/* Mobile Auth/Profile */}
            <div className={`space-y-1 ${isLoggedIn ? 'pt-1' : ''}`}>
              {!isLoggedIn ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mobile-nav-item text-gray-700 hover:bg-blue-100/40"
                  >
                    <span className="text-lg">🔑</span>
                    <span className="font-semibold">Connexion</span>
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mobile-nav-item text-white font-semibold shadow-md"
                    style={{ background: "linear-gradient(135deg, #3b82f6, #5ec4a8)" }}
                  >
                    <span className="text-lg">✨</span>
                    <span>S'inscrire</span>
                  </Link>
                </>
              ) : (
                <>
                  <div className={`mobile-nav-item ${
                    user?.role === "pharmacist" || user?.role === "parashop_manager"
                      ? "text-white bg-white/10"
                      : "text-gray-700 bg-blue-100/30"
                  }`}>
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shadow-md ${
                      user?.role === "pharmacist"
                        ? "bg-white text-blue-600"
                        : user?.role === "parashop_manager"
                        ? "bg-white text-orange-600"
                        : "bg-gradient-to-r from-blue-500 to-teal-400 text-white"
                    }`}>
                      {user?.name?.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">{user.name}</p>
                      <p className={`text-xs ${user?.role === "pharmacist" || user?.role === "parashop_manager" ? "text-white/60" : "text-gray-500"}`}>
                        {user?.role === "pharmacist" ? "🏥 Pharmacien" : user?.role === "parashop_manager" ? "🛍️ Para Shop" : "👤 Client"}
                      </p>
                    </div>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`mobile-nav-item ${
                      user?.role === "pharmacist" || user?.role === "parashop_manager"
                        ? "text-white hover:bg-white/15"
                        : "text-gray-700 hover:bg-blue-100/40"
                    }`}
                  >
                    <span className="text-lg">👤</span>
                    <span className="font-semibold">Profil</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className={`w-full mobile-nav-item text-white hover:bg-red-500/15`}
                    style={{ 
                      background: user?.role === "pharmacist" || user?.role === "parashop_manager"
                        ? "rgba(239, 68, 68, 0.08)"
                        : "rgba(239, 68, 68, 0.08)"
                    }}
                  >
                    <span className="text-lg">🚪</span>
                    <span className="font-semibold" style={{ color: user?.role === "pharmacist" || user?.role === "parashop_manager" ? "#fecaca" : "#dc2626" }}>Déconnexion</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </>
  );
}