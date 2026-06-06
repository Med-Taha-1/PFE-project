import { createContext, useContext, useState, useEffect, useRef } from "react";
import { authAPI } from "../api/auth.api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    // Prevent multiple bootstrap calls
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    const bootstrap = async () => {
      try {
        // ✅ 1. FIRST: try localStorage user (fast reload fix)
        const storedUser = localStorage.getItem("user");

        if (storedUser && !token) {
          setUser(JSON.parse(storedUser));
          setLoading(false);
          return;
        }

        // ❌ no token → stop
        if (!token) {
          setUser(null);
          setLoading(false);
          return;
        }

        // ✅ 2. fetch current user from backend
        const { data } = await authAPI.getMe();

        // 🔥 SAFE normalization (FIX CRITICAL BUG)
        const safeUser = data?.user || data || null;

        setUser(safeUser);

        // optional sync localStorage
        if (safeUser) {
          localStorage.setItem("user", JSON.stringify(safeUser));
        }
      } catch (err) {
        console.error("Auth bootstrap error:", err.response?.status);

        // cleanup invalid session
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const login = (userData, jwt) => {
    localStorage.setItem("token", jwt);
    localStorage.setItem("user", JSON.stringify(userData));

    setToken(jwt);
    setUser(userData);
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error("Logout error:", err);
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  };

  const isRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        isRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};