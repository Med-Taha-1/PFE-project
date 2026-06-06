export const formatDate = (date) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("fr-TN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatDateTime = (date) => {
  if (!date) return "—";
  return new Date(date).toLocaleString("fr-TN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatPrice = (price) => {
  if (price == null) return "—";
  return `${Number(price).toFixed(3)} TND`;
};

export const getStatusLabel = (status) => {
  const labels = {
    pending: "En attente",
    approved: "Approuvée",
    refused: "Refusée",
    in_transit: "En transit",
    delivered: "Livrée",
    cancelled: "Annulée",
  };
  return labels[status] || status;
};

export const getRoleLabel = (role) => {
  const labels = {
    user: "Patient",
    pharmacist: "Pharmacien",
    parashop_manager: "Gérant Parapharmacie",
    admin: "Administrateur",
  };
  return labels[role] || role;
};

export const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${import.meta.env.VITE_API_URL?.replace("/api", "")}${path}`;
};

/* =========================
   ✅ ADD THIS ONLY (FIX)
   ========================= */

// Prevents .map / .filter crashes everywhere
export const safeArray = (data) => {
  if (!data) return [];

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.pharmacies)) return data.pharmacies;
  if (Array.isArray(data?.parashops)) return data.parashops;
  if (Array.isArray(data?.medicaments)) return data.medicaments;
  if (Array.isArray(data?.users)) return data.users;

  // fallback for APIs that return { data: [] }
  if (Array.isArray(data?.data)) return data.data;

  return [];
};