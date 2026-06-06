import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import { useToast } from "../../hooks/useToast";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle, inputStyle, btnStyle } from "../../styles/authShared";
import { CrossIcon, LockIcon, EyeIcon } from "../../components/common/AuthIcons";

function PasswordStrength({ password }) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["transparent", "#e05c5c", "#e09c3c", "#1a6fa3", "#0e9e8e"];
  if (!password) return null;
  return (
    <div className="mt-2">
      <div className="h-1 rounded-full overflow-hidden" style={{ background: "#e2eef7" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${score * 25}%`, background: colors[score] }} />
      </div>
      <p className="text-xs mt-1" style={{ color: colors[score] }}>{labels[score]}</p>
    </div>
  );
}

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error("Les mots de passe ne correspondent pas"); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword(token, { password: form.password });
      toast.success("Mot de passe réinitialisé !");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Lien invalide ou expiré");
    } finally {
      setLoading(false);
    }
  };

  const mismatch = form.confirm && form.password !== form.confirm;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden" style={bgStyle}>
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
          <h1 className="text-2xl font-bold text-gray-800">Reset your password</h1>
          <p className="text-gray-400 mt-1 text-sm">Choose a new secure password</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border" style={{ borderColor: "#e2eef7" }}>
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* New password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#6b8299" }}>
                New password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300"><LockIcon /></span>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full border rounded-lg py-2.5 pl-10 pr-10 text-sm text-gray-700 outline-none transition-all"
                  style={inputStyle}
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  onFocus={(e) => (e.target.style.borderColor = "#1a6fa3")}
                  onBlur={(e) => (e.target.style.borderColor = "#d4e4f0")}
                  required
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                  <EyeIcon show={showPassword} />
                </button>
              </div>
              <PasswordStrength password={form.password} />
            </div>

            {/* Confirm password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#6b8299" }}>
                Confirm password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300"><LockIcon /></span>
                <input
                  type={showConfirm ? "text" : "password"}
                  className="w-full border rounded-lg py-2.5 pl-10 pr-10 text-sm text-gray-700 outline-none transition-all"
                  style={{ ...inputStyle, borderColor: mismatch ? "#e05c5c" : "#d4e4f0" }}
                  placeholder="Repeat password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                  onFocus={(e) => (e.target.style.borderColor = mismatch ? "#e05c5c" : "#1a6fa3")}
                  onBlur={(e) => (e.target.style.borderColor = mismatch ? "#e05c5c" : "#d4e4f0")}
                  required
                />
                <button type="button" tabIndex={-1} onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
                  <EyeIcon show={showConfirm} />
                </button>
              </div>
              {mismatch && <p className="text-xs mt-1" style={{ color: "#e05c5c" }}>Passwords do not match</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              style={btnStyle}
              className="w-full py-2.5 rounded-lg text-white text-sm font-semibold shadow-md disabled:opacity-60"
            >
              {loading ? "Resetting…" : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}