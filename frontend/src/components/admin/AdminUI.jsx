// Shared building blocks for admin pages, matching the look of UserManagement.

export function StatChip({ label, value, color = "blue", icon }) {
  const colors = {
    blue: "from-blue-500/10 to-blue-500/5 text-blue-700 dark:text-blue-300 border-blue-500/20",
    purple: "from-purple-500/10 to-purple-500/5 text-purple-700 dark:text-purple-300 border-purple-500/20",
    emerald: "from-emerald-500/10 to-emerald-500/5 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    amber: "from-amber-500/10 to-amber-500/5 text-amber-700 dark:text-amber-300 border-amber-500/20",
    slate: "from-slate-500/10 to-slate-500/5 text-slate-700 dark:text-slate-300 border-slate-500/20",
    red: "from-red-500/10 to-red-500/5 text-red-700 dark:text-red-300 border-red-500/20",
    indigo: "from-indigo-500/10 to-indigo-500/5 text-indigo-700 dark:text-indigo-300 border-indigo-500/20",
  };
  return (
    <div className={`bg-gradient-to-br ${colors[color] || colors.blue} border rounded-2xl p-4 flex items-center justify-between`}>
      <div>
        <div className="text-xs uppercase tracking-wide opacity-70 font-medium">{label}</div>
        <div className="text-2xl font-bold mt-1">{value}</div>
      </div>
      <div className="text-2xl opacity-80">{icon}</div>
    </div>
  );
}

export function Avatar({ name, email, size = "md" }) {
  const seed = (name || email || "?").trim();
  const initials = seed
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const colors = [
    "from-blue-500 to-cyan-400",
    "from-emerald-500 to-teal-400",
    "from-purple-500 to-pink-400",
    "from-amber-500 to-orange-400",
    "from-rose-500 to-red-400",
    "from-indigo-500 to-blue-400",
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  const gradient = colors[Math.abs(hash) % colors.length];
  const sizeClass = size === "lg" ? "h-14 w-14 text-lg" : "h-9 w-9 text-xs";
  return (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} text-white font-bold flex items-center justify-center shrink-0 shadow-sm`}>
      {initials || "?"}
    </div>
  );
}

export function StatusPill({ ok, okLabel, koLabel, okColor = "emerald" }) {
  const okClasses =
    okColor === "blue"
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
        ok ? okClasses : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          ok ? (okColor === "blue" ? "bg-blue-500" : "bg-emerald-500") : "bg-gray-400"
        }`}
      />
      {ok ? okLabel : koLabel}
    </span>
  );
}

export function ActionBtn({ children, onClick, color = "blue", type = "button", disabled }) {
  const colors = {
    blue:
      "bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 dark:border-blue-800",
    amber:
      "bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 dark:border-amber-800",
    emerald:
      "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50 dark:border-emerald-800",
    red:
      "bg-red-50 text-red-700 hover:bg-red-100 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 dark:border-red-800",
    slate:
      "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200 dark:bg-slate-900/30 dark:text-slate-300 dark:hover:bg-slate-900/50 dark:border-slate-800",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${colors[color] || colors.blue}`}
    >
      {children}
    </button>
  );
}

export function DetailStat({ label, value, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    amber: "bg-amber-50 border-amber-200 text-amber-700",
    red: "bg-red-50 border-red-200 text-red-700",
    gray: "bg-gray-100 border-gray-200 text-gray-600",
    indigo: "bg-indigo-50 border-indigo-200 text-indigo-700",
  };
  return (
    <div className={`rounded-xl border px-3 py-3 text-center ${tones[tone] || tones.blue}`}>
      <div className="text-[10px] uppercase tracking-wide font-semibold opacity-70">{label}</div>
      <div className="text-sm font-bold mt-1 truncate">{value}</div>
    </div>
  );
}

export function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2.5">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span
        className={`text-sm text-gray-900 font-medium text-right truncate min-w-0 ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Rechercher..." }) {
  return (
    <div className="relative flex-1 max-w-md">
      <input
        className="input pl-10"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <svg
        className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
      </svg>
    </div>
  );
}

export function FilterPills({ value, onChange, options }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
            value === o.value
              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
          }`}
        >
          {o.label}
          {typeof o.count === "number" && (
            <span className={`ml-1.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full text-[10px] font-bold ${
              value === o.value ? "bg-white/25 text-white" : "bg-gray-100 text-gray-600"
            }`}>
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
