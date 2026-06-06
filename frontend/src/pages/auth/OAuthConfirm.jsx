import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../hooks/useToast";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle, btnStyle } from "../../styles/authShared";
import { CrossIcon } from "../../components/common/AuthIcons";

export default function OAuthConfirm() {
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState("user");
  const [oauthData, setOauthData] = useState(null);

  useEffect(() => {
    // Extract OAuth data from URL params
    const email = searchParams.get("email");
    const name = searchParams.get("name");
    const provider = searchParams.get("provider");

    if (!email || !name) {
      toast.error("Invalid OAuth session. Please try again.");
      navigate("/login");
      return;
    }

    setOauthData({ email, name, provider });
  }, []);

  const handleConfirm = async () => {
    if (!oauthData) return;
    
    setLoading(true);
    try {
      const { data } = await authAPI.confirmOAuth({
        email: oauthData.email,
        name: oauthData.name,
        provider: oauthData.provider,
        role,
      });

      login(data.user, data.token);
      toast.success(`Welcome, ${data.user.name}!`);

      if (role === "admin") navigate("/admin");
      else if (role === "pharmacist") navigate("/pharmacist/dashboard");
      else if (role === "parashop_manager") navigate("/parashop/dashboard");
      else navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  if (!oauthData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin w-8 h-8 mx-auto" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="#1a6fa3" strokeWidth="4" />
            <path className="opacity-75" fill="#1a6fa3" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          <p className="mt-4 text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-gray-800">Complete Your Profile</h1>
          <p className="text-gray-400 mt-1 text-sm">Select your account type to continue</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border" style={{ borderColor: "#e2eef7" }}>

          {/* User Info */}
          <div className="mb-6 p-4 rounded-lg" style={{ background: "#f0f9ff", border: "1px solid #d0e8ff" }}>
            <p className="text-sm font-medium text-gray-700">
              <span className="text-gray-500">Name:</span> {oauthData.name}
            </p>
            <p className="text-sm font-medium text-gray-700 mt-2">
              <span className="text-gray-500">Email:</span> {oauthData.email}
            </p>
            <p className="text-sm font-medium text-gray-700 mt-2">
              <span className="text-gray-500">Provider:</span>{" "}
              <span className="capitalize">{oauthData.provider}</span>
            </p>
          </div>

          {/* Role Selection */}
          <div className="mb-6">
            <label className="text-xs font-semibold uppercase" style={{ color: "#6b8299" }}>
              Account Type
            </label>

            <div className="space-y-2 mt-3">
              {/* User */}
              <label className="flex items-center p-3 border rounded-lg cursor-pointer transition"
                style={{
                  borderColor: role === "user" ? "#1a6fa3" : "#e2eef7",
                  background: role === "user" ? "#f0f9ff" : "transparent"
                }}>
                <input
                  type="radio"
                  value="user"
                  checked={role === "user"}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-4 h-4"
                />
                <div className="ml-3">
                  <p className="text-sm font-semibold text-gray-800">Patient</p>
                  <p className="text-xs text-gray-500">Browse and order medicines</p>
                </div>
              </label>

              {/* Pharmacist */}
              <label className="flex items-center p-3 border rounded-lg cursor-pointer transition"
                style={{
                  borderColor: role === "pharmacist" ? "#1a6fa3" : "#e2eef7",
                  background: role === "pharmacist" ? "#f0f9ff" : "transparent"
                }}>
                <input
                  type="radio"
                  value="pharmacist"
                  checked={role === "pharmacist"}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-4 h-4"
                />
                <div className="ml-3">
                  <p className="text-sm font-semibold text-gray-800">Pharmacist</p>
                  <p className="text-xs text-gray-500">Manage your pharmacy</p>
                </div>
              </label>

              {/* ParaShop Manager */}
              <label className="flex items-center p-3 border rounded-lg cursor-pointer transition"
                style={{
                  borderColor: role === "parashop_manager" ? "#1a6fa3" : "#e2eef7",
                  background: role === "parashop_manager" ? "#f0f9ff" : "transparent"
                }}>
                <input
                  type="radio"
                  value="parashop_manager"
                  checked={role === "parashop_manager"}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-4 h-4"
                />
                <div className="ml-3">
                  <p className="text-sm font-semibold text-gray-800">Para Shop Manager</p>
                  <p className="text-xs text-gray-500">Manage your para shop</p>
                </div>
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="flex-1 py-2.5 rounded-lg text-sm font-semibold border transition"
              style={{ borderColor: "#d4e4f0", color: "#1a6fa3" }}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg text-white text-sm font-semibold transition disabled:opacity-50"
              style={btnStyle}>
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Your account will be verified and ready to use immediately
          </p>
        </div>
      </div>
    </div>
  );
}
