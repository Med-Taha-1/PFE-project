import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import { authAPI } from "../../api/auth.api";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle } from "../../styles/authShared";
import { CrossIcon } from "../../components/common/AuthIcons";

export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  // React 18 StrictMode runs effects twice in dev — guard so we only consume
  // the OAuth params, hit /auth/me, and toast "Welcome…" exactly once.
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const token = searchParams.get("token");
    const error = searchParams.get("error");

    if (error) {
      toast.error("OAuth sign-in failed. Please try again.");
      navigate("/login");
      return;
    }

    if (!token) {
      toast.error("Something went wrong. Please try again.");
      navigate("/login");
      return;
    }

    // Persist the JWT FIRST so the axios interceptor can attach it on /auth/me.
    // Then fetch the full user (with populated `pharmacy` / `paraShop`) — the
    // redirect URL only carries 4 fields and would leave us without a shop id,
    // which is what made the pharmacy dashboard hang on "Chargement…".
    localStorage.setItem("token", token);

    (async () => {
      try {
        const { data } = await authAPI.getMe();
        const fullUser = data?.user || data;

        if (!fullUser) throw new Error("Empty /auth/me response");

        login(fullUser, token);
        toast.success(`Welcome, ${fullUser.name || ""}!`);

        if (fullUser.role === "admin") navigate("/admin");
        else if (fullUser.role === "pharmacist") navigate("/pharmacist/dashboard");
        else if (fullUser.role === "parashop_manager") navigate("/parashop/dashboard");
        else navigate("/");
      } catch (err) {
        console.error("OAuth /auth/me failed:", err);
        // Token saved but /me failed — clean up and bounce back to login.
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        toast.error("Sign-in completed but session load failed. Please try again.");
        navigate("/login");
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={bgStyle}>
      <MedicalBackground />
      <div className="text-center relative z-10">
        <div className="h-11 w-11 rounded-xl flex items-center justify-center shadow-md mx-auto mb-4" style={logoStyle}>
          <CrossIcon />
        </div>
        <div className="flex items-center gap-2 text-sm" style={{ color: "#6b8299" }}>
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#1a6fa3" strokeWidth="4"/>
            <path className="opacity-75" fill="#1a6fa3" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
          Completing sign-in…
        </div>
      </div>
    </div>
  );
}