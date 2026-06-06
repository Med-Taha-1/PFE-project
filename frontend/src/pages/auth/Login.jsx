import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import MedicalBackground from "../../components/common/MedicalBackground";
import {
  bgStyle,
  logoStyle,
  inputStyle,
  btnStyle
} from "../../styles/authShared";

import {
  CrossIcon,
  MailIcon,
  LockIcon,
  EyeIcon,
  GoogleIcon,
  LinkedInIcon,
  OAuthBtn
} from "../../components/common/AuthIcons";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data } = await authAPI.login(form);

      login(data.user, data.token);

      toast.success(`Bienvenue ${data.user.name} !`);

      if (data.user.role === "admin") navigate("/admin");
      else if (data.user.role === "pharmacist") navigate("/pharmacist/dashboard");
      else if (data.user.role === "parashop_manager") navigate("/parashop/dashboard");
      else navigate("/");
    } catch (err) {
      console.error("Login error:", err);
      console.error("Error message:", err.message);
      console.error("Error response:", err.response?.data);
      console.error("Error status:", err.response?.status);
      toast.error(err.response?.data?.message || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden" style={bgStyle}>
      <MedicalBackground />

      <div className="w-full max-w-md relative z-10">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="h-11 w-11 rounded-xl flex items-center justify-center shadow-md" style={logoStyle}>
              <CrossIcon />
            </div>
            <span className="text-xl font-semibold" style={{ color: "#1a6fa3" }}>
              Pharma<span style={{ color: "#0e9e8e" }}>Connect</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Welcome back</h1>
          <p className="text-gray-400 mt-1 text-sm">Sign in to your account</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border" style={{ borderColor: "#e2eef7" }}>

          {/* Trust badge */}
          <div className="flex items-center gap-2 rounded-lg px-3 py-2 mb-6"
            style={{ background: "#edf7f5", border: "1px solid rgba(14,158,142,0.2)" }}>
            <span className="w-2 h-2 rounded-full" style={{ background: "#0e9e8e" }} />
            <span className="text-xs font-medium" style={{ color: "#0e9e8e" }}>
              Secure Authentication
            </span>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* EMAIL */}
            <div>
              <label className="text-xs font-semibold uppercase" style={{ color: "#6b8299" }}>
                Email address
              </label>

              <div className="relative mt-2">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">
                  <MailIcon />
                </span>

                <input
                  type="email"
                  className="w-full border rounded-lg py-2.5 pl-10 text-sm"
                  style={inputStyle}
                  placeholder="you@hospital.org"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="text-xs font-semibold uppercase" style={{ color: "#6b8299" }}>
                Password
              </label>

              <div className="relative mt-2">
                <span className="absolute left-3 top-1/2 -translate-y-1/2">
                  <LockIcon />
                </span>

                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full border rounded-lg py-2.5 pl-10 pr-10 text-sm"
                  style={inputStyle}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <EyeIcon show={showPassword} />
                </button>
              </div>
            </div>

            {/* FORGOT PASSWORD */}
            <div className="flex justify-end -mt-1">
              <Link
                to="/forgot-password"
                className="text-xs font-semibold hover:underline"
                style={{ color: "#1a6fa3" }}
              >
                Mot de passe oublié ?
              </Link>
            </div>

            {/* LOGIN BUTTON */}
            <button type="submit" disabled={loading} style={btnStyle}
              className="w-full py-2.5 rounded-lg text-white text-sm font-semibold">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* DIVIDER */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px" style={{ background: "#e2eef7" }} />
            <span className="text-xs text-gray-400">or continue with</span>
            <div className="flex-1 h-px" style={{ background: "#e2eef7" }} />
          </div>

          {/* OAUTH BUTTONS */}
          <div className="grid grid-cols-2 gap-3">
            <OAuthBtn icon={<GoogleIcon />} label="Google" provider="google" />
            <OAuthBtn icon={<LinkedInIcon />} label="LinkedIn" provider="linkedin" />
          </div>

          {/* REGISTER */}
          <p className="text-center text-sm text-gray-400 mt-6">
            New user?{" "}
            <Link to="/register" className="font-semibold" style={{ color: "#1a6fa3" }}>
              Create account
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
}