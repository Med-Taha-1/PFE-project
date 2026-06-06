import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api/auth.api";
import { useToast } from "../../hooks/useToast";
import MedicalBackground from "../../components/common/MedicalBackground";
import { bgStyle, logoStyle, inputStyle, btnStyle } from "../../styles/authShared";
import { CrossIcon, MailIcon, LockIcon, UserIcon, PhoneIcon, EyeIcon } from "../../components/common/AuthIcons";

function Field({ label, name, type = "text", placeholder, required, value, onChange, error }) {
  const [focused, setFocused] = useState(false);
  const icons = { text: <UserIcon />, email: <MailIcon />, tel: <PhoneIcon /> };
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#6b8299" }}>
        {label}{required && " *"}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300">
          {icons[type] || <UserIcon />}
        </span>
        <input
          type={type} name={name} placeholder={placeholder} value={value}
          onChange={onChange} required={required}
          className="w-full border rounded-lg py-2.5 pl-10 pr-3 text-sm text-gray-700 outline-none transition-all"
          style={{
            ...inputStyle,
            borderColor: error ? "#e05c5c" : focused ? "#1a6fa3" : "#d4e4f0",
            boxShadow: error ? "0 0 0 3px rgba(224,92,92,0.1)" : focused ? "0 0 0 3px rgba(26,111,163,0.1)" : "none",
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </div>
      {error && <p className="text-xs mt-1" style={{ color: "#e05c5c" }}>{error}</p>}
    </div>
  );
}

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

const ROLES = [
  { value: "user",             emoji: "🧑‍⚕️", label: "Patient" },
  { value: "pharmacist",       emoji: "💊",    label: "Pharmacist" },
  { value: "parashop_manager", emoji: "🏪",    label: "Para Manager" },
];

export default function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    address: "",
    role: "user",
    // Only used when role === 'pharmacist'
    pharmacyName: "",
    pharmacyAddress: "",
    pharmacyPhone: "",
    // Only used when role === 'parashop_manager'
    parashopName: "",
    parashopAddress: "",
    parashopPhone: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Le nom est obligatoire";
    if (!form.email.trim()) newErrors.email = "L'email est obligatoire";
    if (!form.password.trim()) newErrors.password = "Le mot de passe est obligatoire";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = "Email invalide";
    if (form.password && !/^(?=.*[A-Z])(?=.*\d)[A-Za-z\d]{8,}$/.test(form.password)) newErrors.password = "Min 8 caractères, 1 majuscule et 1 chiffre";
    if (form.role === "pharmacist") {
      if (!form.pharmacyName.trim()) newErrors.pharmacyName = "Le nom de la pharmacie est obligatoire";
      if (!form.pharmacyAddress.trim()) newErrors.pharmacyAddress = "L'adresse de la pharmacie est obligatoire";
    }
    if (form.role === "parashop_manager") {
      if (!form.parashopName.trim()) newErrors.parashopName = "Le nom du parashop est obligatoire";
      if (!form.parashopAddress.trim()) newErrors.parashopAddress = "L'adresse du parashop est obligatoire";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) { toast.error("Veuillez corriger les erreurs"); return; }
    setLoading(true);
    try {
      await authAPI.register(form);
      toast.success("Compte créé ! Vérifiez votre email pour activer votre compte.");
      navigate("/login", { state: { email: form.email } });
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur d'inscription");
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = ["Profile", "Role", "Security"];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative overflow-hidden" style={bgStyle}>
      <MedicalBackground />

      <div className="w-full max-w-lg relative z-10">
        {/* Logo */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="h-11 w-11 rounded-xl flex items-center justify-center shadow-md" style={logoStyle}>
              <CrossIcon />
            </div>
            <span className="text-xl font-semibold" style={{ color: "#1a6fa3" }}>
              Pharma<span style={{ color: "#0e9e8e" }}>Connect</span>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Create your account</h1>
          <p className="text-gray-400 mt-1 text-sm">Join thousands of healthcare professionals</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border" style={{ borderColor: "#e2eef7" }}>
          {/* Step indicator */}
          <div className="flex items-center mb-8">
            {[1, 2, 3].map((s, i) => (
              <div key={s} className="flex items-center" style={{ flex: s < 3 ? 1 : "none" }}>
                <div className="flex flex-col items-center">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all"
                    style={{
                      background: step > s ? "#0e9e8e" : step === s ? "rgba(26,111,163,0.1)" : "transparent",
                      border: step > s ? "none" : step === s ? "1.5px solid #1a6fa3" : "1.5px solid #d4e4f0",
                      color: step > s ? "#fff" : step === s ? "#1a6fa3" : "#6b8299",
                    }}
                  >
                    {step > s ? "✓" : s}
                  </div>
                  <span className="text-xs mt-1" style={{ color: "#6b8299" }}>{stepLabels[i]}</span>
                </div>
                {s < 3 && (
                  <div
                    className="flex-1 h-px mx-2 mb-4 transition-all"
                    style={{ background: step > s ? "#0e9e8e" : "#d4e4f0" }}
                  />
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit}>

            {/* ── Step 1: Profile ── */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Full name" name="name" placeholder="Sarah Mitchell" required value={form.name} onChange={handleChange} error={errors.name} />
                  <Field label="Phone" name="phone" type="tel" placeholder="+216 XX XXX XXX" value={form.phone} onChange={handleChange} error={errors.phone} />
                </div>
                <Field label="Email address" name="email" type="email" placeholder="you@hospital.org" required value={form.email} onChange={handleChange} error={errors.email} />
                <Field label="Address" name="address" placeholder="Your address" value={form.address} onChange={handleChange} error={errors.address} />
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  style={btnStyle}
                  className="w-full py-2.5 rounded-lg text-white text-sm font-semibold shadow-md mt-2"
                >
                  Continue →
                </button>
              </div>
            )}

            {/* ── Step 2: Role ── */}
            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: "#6b8299" }}>
                    Your role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLES.map((r) => (
                      <button
                        type="button"
                        key={r.value}
                        onClick={() => setForm((f) => ({ ...f, role: r.value }))}
                        className="flex flex-col items-center gap-1 py-4 rounded-xl border text-center transition-all"
                        style={{
                          borderColor: form.role === r.value ? "#1a6fa3" : "#d4e4f0",
                          background: form.role === r.value ? "rgba(26,111,163,0.06)" : "#fff",
                          boxShadow: form.role === r.value ? "0 0 0 3px rgba(26,111,163,0.1)" : "none",
                        }}
                      >
                        <span className="text-2xl">{r.emoji}</span>
                        <span className="text-xs font-semibold" style={{ color: form.role === r.value ? "#1a6fa3" : "#6b8299" }}>
                          {r.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                {/* ParaShop details (only for parashop_manager role) */}
                {form.role === "parashop_manager" && (
                  <div
                    className="space-y-3 p-4 rounded-xl border"
                    style={{ borderColor: "#fde0c4", background: "#fff7ed" }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">🏪</span>
                      <span className="text-sm font-semibold" style={{ color: "#c2410c" }}>
                        Informations de votre parashop
                      </span>
                    </div>
                    <Field
                      label="Nom du parashop"
                      name="parashopName"
                      placeholder="Para Shop Centrale"
                      required
                      value={form.parashopName}
                      onChange={handleChange}
                      error={errors.parashopName}
                    />
                    <Field
                      label="Adresse du parashop"
                      name="parashopAddress"
                      placeholder="12 Avenue Habib Bourguiba, Tunis"
                      required
                      value={form.parashopAddress}
                      onChange={handleChange}
                      error={errors.parashopAddress}
                    />
                    <Field
                      label="Téléphone (parashop)"
                      name="parashopPhone"
                      type="tel"
                      placeholder="+216 XX XXX XXX"
                      value={form.parashopPhone}
                      onChange={handleChange}
                      error={errors.parashopPhone}
                    />
                    <p className="text-xs" style={{ color: "#92400e" }}>
                      Votre parashop sera créé en attente. Il deviendra visible pour les patients dès qu'un administrateur approuvera votre compte.
                    </p>
                  </div>
                )}
                {/* Pharmacy details (only for pharmacist role) */}
                {form.role === "pharmacist" && (
                  <div
                    className="space-y-3 p-4 rounded-xl border"
                    style={{ borderColor: "#d4e4f0", background: "#f5fafe" }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">🏥</span>
                      <span className="text-sm font-semibold" style={{ color: "#1a6fa3" }}>
                        Informations de votre pharmacie
                      </span>
                    </div>
                    <Field
                      label="Nom de la pharmacie"
                      name="pharmacyName"
                      placeholder="Pharmacie Centrale"
                      required
                      value={form.pharmacyName}
                      onChange={handleChange}
                      error={errors.pharmacyName}
                    />
                    <Field
                      label="Adresse de la pharmacie"
                      name="pharmacyAddress"
                      placeholder="12 Avenue Habib Bourguiba, Tunis"
                      required
                      value={form.pharmacyAddress}
                      onChange={handleChange}
                      error={errors.pharmacyAddress}
                    />
                    <Field
                      label="Téléphone (pharmacie)"
                      name="pharmacyPhone"
                      type="tel"
                      placeholder="+216 XX XXX XXX"
                      value={form.pharmacyPhone}
                      onChange={handleChange}
                      error={errors.pharmacyPhone}
                    />
                    <p className="text-xs" style={{ color: "#6b8299" }}>
                      Votre pharmacie sera créée en attente. Elle deviendra visible pour les patients dès qu'un administrateur approuvera votre compte.
                    </p>
                  </div>
                )}
                <div className="flex gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-shrink-0 px-4 py-2.5 rounded-lg border text-sm font-medium"
                    style={{ borderColor: "#d4e4f0", color: "#6b8299" }}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (form.role === "pharmacist") {
                        const e = {};
                        if (!form.pharmacyName.trim()) e.pharmacyName = "Le nom de la pharmacie est obligatoire";
                        if (!form.pharmacyAddress.trim()) e.pharmacyAddress = "L'adresse de la pharmacie est obligatoire";
                        if (Object.keys(e).length) {
                          setErrors((prev) => ({ ...prev, ...e }));
                          toast.error("Complétez les informations de la pharmacie");
                          return;
                        }
                      }
                      if (form.role === "parashop_manager") {
                        const e = {};
                        if (!form.parashopName.trim()) e.parashopName = "Le nom du parashop est obligatoire";
                        if (!form.parashopAddress.trim()) e.parashopAddress = "L'adresse du parashop est obligatoire";
                        if (Object.keys(e).length) {
                          setErrors((prev) => ({ ...prev, ...e }));
                          toast.error("Complétez les informations du parashop");
                          return;
                        }
                      }
                      setStep(3);
                    }}
                    style={btnStyle}
                    className="flex-1 py-2.5 rounded-lg text-white text-sm font-semibold shadow-md"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 3: Security ── */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "#6b8299" }}>
                    Password *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300"><LockIcon /></span>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Min 8 chars, 1 uppercase, 1 digit"
                      value={form.password}
                      onChange={handleChange}
                      required
                      className="w-full border rounded-lg py-2.5 pl-10 pr-10 text-sm text-gray-700 outline-none transition-all"
                      style={{ ...inputStyle, borderColor: errors.password ? "#e05c5c" : "#d4e4f0" }}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
                    >
                      <EyeIcon show={showPassword} />
                    </button>
                  </div>
                  {errors.password && <p className="text-xs mt-1" style={{ color: "#e05c5c" }}>{errors.password}</p>}
                  <PasswordStrength password={form.password} />
                </div>

                <div
                  className="flex items-start gap-2 p-3 rounded-lg"
                  style={{ background: "#edf7f5", border: "1px solid rgba(14,158,142,0.2)" }}
                >
                  <span className="text-xs" style={{ color: "#0e9e8e" }}>🔒</span>
                  <span className="text-xs" style={{ color: "#0e9e8e" }}>
                    Your credentials will be verified by our medical team within 24 hours.
                  </span>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="flex-shrink-0 px-4 py-2.5 rounded-lg border text-sm font-medium"
                    style={{ borderColor: "#d4e4f0", color: "#6b8299" }}
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    style={btnStyle}
                    className="flex-1 py-2.5 rounded-lg text-white text-sm font-semibold shadow-md disabled:opacity-60"
                  >
                    {loading ? "Creating…" : "Create Account"}
                  </button>
                </div>
              </div>
            )}
          </form>

          <p className="text-center text-sm text-gray-400 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: "#1a6fa3" }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}