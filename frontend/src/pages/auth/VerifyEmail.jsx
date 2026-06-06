import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle, btnStyle } from "../../styles/authShared";
import { CrossIcon } from "../../components/common/AuthIcons";

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const verificationAttempted = useRef(false);

  useEffect(() => {
    if (verificationAttempted.current) return;
    verificationAttempted.current = true;
    const verify = async () => {
      try {
        const { data } = await authAPI.verifyEmail(token);
        setStatus("success");
        setMessage(data.message);
        setTimeout(() => navigate("/login"), 3000);
      } catch (err) {
        setStatus("error");
        setMessage(err.response?.data?.message || "Lien de vérification invalide");
      }
    };
    if (token) verify();
  }, [token, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden" style={bgStyle}>
      <MedicalBackground />

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl flex items-center justify-center shadow-md" style={logoStyle}>
              <CrossIcon />
            </div>
            <span className="text-xl font-semibold" style={{ color: "#1a6fa3" }}>
              Pharma<span style={{ color: "#0e9e8e" }}>Connect</span>
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-10 shadow-sm border text-center" style={{ borderColor: "#e2eef7" }}>

          {status === "loading" && (
            <>
              <div className="flex justify-center mb-4"><LoadingSpinner /></div>
              <h2 className="text-lg font-semibold text-gray-700 mb-1">Verifying your email</h2>
              <p className="text-sm text-gray-400">Just a moment…</p>
            </>
          )}

          {status === "success" && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: "rgba(14,158,142,0.1)", border: "2px solid rgba(14,158,142,0.25)" }}
              >
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="#0e9e8e" strokeWidth={2.5}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Email verified!</h2>
              <p className="text-sm text-gray-400 mb-1">{message}</p>
              <p className="text-xs text-gray-300 mb-6">Redirecting to login in 3 seconds…</p>
              <Link
                to="/login"
                style={btnStyle}
                className="inline-block px-6 py-2.5 rounded-lg text-white text-sm font-semibold shadow-md"
              >
                Sign in now
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{ background: "rgba(224,92,92,0.08)", border: "2px solid rgba(224,92,92,0.2)" }}
              >
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="#e05c5c" strokeWidth={2.5}>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Verification failed</h2>
              <p className="text-sm text-gray-400 mb-6">{message}</p>
              <Link
                to="/login"
                style={btnStyle}
                className="inline-block px-6 py-2.5 rounded-lg text-white text-sm font-semibold shadow-md"
              >
                Back to login
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}