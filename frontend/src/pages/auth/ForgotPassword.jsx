import { useState } from "react";
import { Link } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import { useToast } from "../../hooks/useToast";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle, inputStyle, btnStyle } from "../../styles/authShared";
import { CrossIcon, MailIcon } from "../../components/common/AuthIcons";

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setSent(true);
      toast.success("Email envoyé !");
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-800">Forgot your password?</h1>
          <p className="text-gray-400 mt-1 text-sm">We'll send you a reset link right away</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border" style={{ borderColor: "#e2eef7" }}>

          {/* ── Sent state ── */}
          {sent ? (
            <div className="text-center py-2">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: "rgba(14,158,142,0.1)", border: "2px solid rgba(14,158,142,0.25)" }}
              >
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="#0e9e8e" strokeWidth={2.5}>
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>

              <h2 className="text-lg font-bold text-gray-800 mb-2">Check your inbox</h2>
              <p className="text-sm text-gray-400 mb-1">
                We sent a reset link to
              </p>
              <p className="text-sm font-semibold mb-6" style={{ color: "#1a6fa3" }}>{email}</p>

              <div
                className="flex items-start gap-2 p-3 rounded-lg mb-6 text-left"
                style={{ background: "#edf7f5", border: "1px solid rgba(14,158,142,0.2)" }}
              >
                <span className="text-xs flex-shrink-0 mt-0.5" style={{ color: "#0e9e8e" }}>💡</span>
                <span className="text-xs" style={{ color: "#0e9e8e" }}>
                  Didn't receive it? Check your spam folder or wait a few minutes before trying again.
                </span>
              </div>

              <Link
                to="/login"
                style={btnStyle}
                className="inline-block w-full py-2.5 rounded-lg text-white text-sm font-semibold shadow-md text-center"
              >
                Back to Sign In
              </Link>
            </div>

          ) : (
            /* ── Form state ── */
            <>
              {/* Trust badge */}
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2 mb-6"
                style={{ background: "#edf7f5", border: "1px solid rgba(14,158,142,0.2)" }}
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: "#0e9e8e" }} />
                <span className="text-xs font-medium" style={{ color: "#0e9e8e" }}>
                  Reset link expires in 15 minutes for your security
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    className="block text-xs font-semibold uppercase tracking-wide mb-2"
                    style={{ color: "#6b8299" }}
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300">
                      <MailIcon />
                    </span>
                    <input
                      type="email"
                      className="w-full border rounded-lg py-2.5 pl-10 pr-3 text-sm text-gray-700 outline-none transition-all"
                      style={inputStyle}
                      placeholder="you@hospital.org"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={(e) => (e.target.style.borderColor = "#1a6fa3")}
                      onBlur={(e) => (e.target.style.borderColor = "#d4e4f0")}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={btnStyle}
                  className="w-full py-2.5 rounded-lg text-white text-sm font-semibold shadow-md disabled:opacity-60 transition-opacity"
                >
                  {loading ? "Sending…" : "Send Reset Link"}
                </button>
              </form>
            </>
          )}

          <p className="text-center text-sm text-gray-400 mt-6">
            <Link to="/login" className="font-semibold hover:underline" style={{ color: "#1a6fa3" }}>
              ← Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}