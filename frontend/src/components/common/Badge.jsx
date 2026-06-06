const config = {
  pending:   { label: "En attente",  bg: "#fef3c7", color: "#92400e" },
  confirmed: { label: "Confirmé",    bg: "#d1fae5", color: "#065f46" },
  preparing: { label: "En préparation", bg: "#dbeafe", color: "#1e40af" },
  ready:     { label: "Prêt",        bg: "#d1fae5", color: "#065f46" },
  delivered: { label: "Livré",       bg: "#d1fae5", color: "#065f46" },
  cancelled: { label: "Annulé",      bg: "#fee2e2", color: "#991b1b" },
  admin:     { label: "Admin",       bg: "#ede9fe", color: "#5b21b6" },
  pharmacist:{ label: "Pharmacien",  bg: "#d4f0e8", color: "#065f46" },
  parashop_manager: { label: "Para Manager", bg: "#fde8d8", color: "#9a3412" },
  user:      { label: "Patient",     bg: "#dbeafe", color: "#1e40af" },
  active:    { label: "Actif",       bg: "#d1fae5", color: "#065f46" },
  inactive:  { label: "Inactif",     bg: "#fee2e2", color: "#991b1b" },
  approved:  { label: "Approuvé",    bg: "#d1fae5", color: "#065f46" },
  refused:   { label: "Refusé",      bg: "#fee2e2", color: "#991b1b" },
  in_transit: { label: "En transit", bg: "#dbeafe", color: "#1e40af" },
};

export default function Badge({ status }) {
  const c = config[status] || { label: status, bg: "#f3f4f6", color: "#374151" };
  return (
    <span className="inline-flex items-center px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap"
      style={{ background: c.bg, color: c.color }}>
      {c.label}
    </span>
  );
}
