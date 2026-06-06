import { useEffect, useState } from "react";
import { stockAPI } from "../../api/stock.api";
import { medicamentAPI } from "../../api/medicament.api";
import { authAPI } from "../../api/auth.api";
import { useAuth } from "../../context/AuthContext";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Modal from "../../components/common/Modal";
import { useToast } from "../../hooks/useToast";
import { formatPrice } from "../../utils/helpers";

export default function Inventaire() {
  const { user } = useAuth();
  const toast = useToast();

  const [stocks, setStocks] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  
  // Form state (create new medicament)
  const [modalOpen, setModalOpen] = useState(false);
  const [image, setImage] = useState(null);
  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
    manufacturer: "",
    dosage: "",
    sideEffects: "",
    requiresPrescription: false,
    quantity: "",
    price: "",
    lowStockThreshold: 10,
    expiryDate: "",
    isActive: true,
  });

  // Stock form state (for stocking a catalog med OR editing existing stock)
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockTarget, setStockTarget] = useState(null); // { row, mode: 'create' | 'edit' }
  const [stockForm, setStockForm] = useState({
    price: "",
    quantity: "",
    lowStockThreshold: 10,
    expiryDate: "",
  });

  // Extract a valid Mongo ObjectId (24-char hex) from whatever shape
  // `user.pharmacy` happens to be: string id, populated object, or null.
  const extractId = (val) => {
    if (!val) return null;
    if (typeof val === "string" && /^[a-f0-9]{24}$/i.test(val)) return val;
    if (typeof val === "object") {
      const id = val._id || val.id;
      if (typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) return id;
    }
    return null;
  };

  const [resolvedPharmacyId, setResolvedPharmacyId] = useState(
    extractId(user?.pharmacy)
  );
  const pharmacyId = resolvedPharmacyId;

  // Always refresh from /auth/me on mount for pharmacists — guarantees the
  // most up-to-date pharmacy assignment, even if localStorage is stale or
  // stored in an unexpected shape.
  useEffect(() => {
    if (user?.role !== "pharmacist") return;
    (async () => {
      try {
        const { data } = await authAPI.getMe();
        const freshUser = data?.user || data;
        const id = extractId(freshUser?.pharmacy);
        console.log("🏥 resolved pharmacyId from /auth/me:", id);
        if (id) {
          setResolvedPharmacyId(id);
          localStorage.setItem("user", JSON.stringify(freshUser));
        } else {
          console.warn("⚠️ /auth/me returned no pharmacy for this pharmacist");
        }
      } catch (err) {
        console.error("getMe failed:", err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  // Load this pharmacy's stocks AND the full global catalog so admin-created
  // medicaments still appear here (with a "Non stocké" badge if not stocked).
  // Each request is isolated so one failure doesn't break the whole page.
  const loadStocks = async () => {
    setLoading(true);

    // Stocks: only fetch if the pharmacist has a pharmacy assigned.
    if (pharmacyId) {
      try {
        const stocksRes = await stockAPI.getByPharmacy(pharmacyId);
        const stocksData = stocksRes.data?.data || stocksRes.data || [];
        setStocks(Array.isArray(stocksData) ? stocksData : []);
      } catch (err) {
        console.error("stocks load failed:", err);
        setStocks([]);
        toast.error("Erreur chargement stocks");
      }
    } else {
      console.warn("⚠️ No pharmacy assigned to this pharmacist — showing catalog only.");
      setStocks([]);
    }

    // Catalog (optional — failure shouldn't block stocks display)
    try {
      const catalogRes = await medicamentAPI.getAll({
        limit: 1000,
        includeInactive: true,
      });
      console.log("📦 catalog response:", catalogRes?.data);

      const raw = catalogRes?.data;
      const catalogData = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.medicaments)
        ? raw.medicaments
        : Array.isArray(raw?.results)
        ? raw.results
        : [];

      console.log(`📦 catalog parsed: ${catalogData.length} medicaments`);
      setCatalog(catalogData);
    } catch (err) {
      console.error("❌ catalog load failed:", err?.response?.status, err?.response?.data || err.message);
      toast.error("Erreur chargement catalogue");
      setCatalog([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    // Runs on mount and whenever the resolved pharmacy id changes.
    loadStocks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pharmacyId]);

  // Open create modal
  const openCreate = () => {
    setForm({
      name: "",
      category: "",
      description: "",
      manufacturer: "",
      dosage: "",
      sideEffects: "",
      requiresPrescription: false,
      quantity: "",
      price: "",
      lowStockThreshold: 10,
      expiryDate: "",
      isActive: true,
    });
    setImage(null);
    setModalOpen(true);
  };

  // Save medicament
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      if (!pharmacyId) {
        toast.error("Pharmacy introuvable");
        return;
      }

      if (!form.name?.trim() || !form.category?.trim()) {
        toast.error("Nom et catégorie requis");
        return;
      }

      if (!form.quantity || !form.price) {
        toast.error("Quantité et prix requis");
        return;
      }

      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("category", form.category.trim());
      fd.append("description", form.description);
      fd.append("manufacturer", form.manufacturer);
      fd.append("dosage", form.dosage);
      fd.append("sideEffects", form.sideEffects);
      fd.append("requiresPrescription", form.requiresPrescription);
      fd.append("isActive", form.isActive);
      fd.append("pharmacy", pharmacyId);
      fd.append("price", form.price);
      fd.append("quantity", form.quantity);
      fd.append("lowStockThreshold", form.lowStockThreshold || 10);
      if (form.expiryDate) fd.append("expiryDate", form.expiryDate);
      if (image) fd.append("image", image);

      await medicamentAPI.create(fd);
      toast.success("✅ Médicament créé avec succès");
      setModalOpen(false);
      loadStocks();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur lors de la création");
    }
  };

  // Merge stocks + catalog: stocked items keep their stock data; un-stocked
  // catalog items appear as pseudo-stock rows so the pharmacist sees the full
  // catalog at a glance.
  const stockedMedIds = new Set(
    stocks.map((s) => s.medicament?._id).filter(Boolean)
  );

  const unifiedRows = [
    ...stocks.map((s) => ({
      _id: s._id,
      medicament: s.medicament,
      quantity: s.quantity,
      price: s.price,
      lowStockThreshold: s.lowStockThreshold,
      expiryDate: s.expiryDate,
      stocked: true,
    })),
    ...catalog
      .filter((m) => !stockedMedIds.has(m._id))
      .map((m) => ({
        _id: `catalog-${m._id}`,
        medicament: m,
        quantity: 0,
        price: null,
        lowStockThreshold: 0,
        expiryDate: null,
        stocked: false,
      })),
  ];

  // Open the stock modal for either a fresh catalog row or an existing stock row
  const openStockModal = (row) => {
    setStockTarget({ row, mode: row.stocked ? "edit" : "create" });
    setStockForm({
      price: row.price ?? "",
      quantity: row.stocked ? row.quantity ?? "" : "",
      lowStockThreshold: row.stocked ? row.lowStockThreshold ?? 10 : 10,
      expiryDate: row.expiryDate
        ? new Date(row.expiryDate).toISOString().slice(0, 10)
        : "",
    });
    setStockModalOpen(true);
  };

  const handleStockSave = async (e) => {
    e.preventDefault();
    if (!stockTarget) return;
    const { row, mode } = stockTarget;

    if (!stockForm.price || !stockForm.quantity) {
      toast.error("Prix et quantité requis");
      return;
    }

    try {
      const payload = {
        price: Number(stockForm.price),
        quantity: Number(stockForm.quantity),
        lowStockThreshold: Number(stockForm.lowStockThreshold) || 10,
        expiryDate: stockForm.expiryDate || null,
      };

      if (mode === "create") {
        if (!pharmacyId) {
          toast.error(
            "Pharmacie introuvable. Veuillez vous reconnecter ou contacter l'administrateur."
          );
          return;
        }
        console.log("📤 creating stock:", {
          medicament: row.medicament._id,
          pharmacy: pharmacyId,
          ...payload,
        });
        await stockAPI.create({
          ...payload,
          medicament: row.medicament._id,
          pharmacy: pharmacyId,
        });
        toast.success("Stock créé");
      } else {
        await stockAPI.update(row._id, payload);
        toast.success("Stock mis à jour");
      }
      setStockModalOpen(false);
      setStockTarget(null);
      loadStocks();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur enregistrement stock");
    }
  };

  // Filter & Search
  const filtered = unifiedRows.filter((s) => {
    const medName = s.medicament?.name || "";
    const medCategory = s.medicament?.category || "";

    const matchesSearch = medName
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory =
      filterCategory === "all" || medCategory === filterCategory;

    return matchesSearch && matchesCategory;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "name":
        return (a.medicament?.name || "").localeCompare(
          b.medicament?.name || ""
        );
      case "quantity":
        return b.quantity - a.quantity;
      case "expiry":
        return (
          new Date(a.expiryDate || "9999-01-01") -
          new Date(b.expiryDate || "9999-01-01")
        );
      case "price":
        return b.price - a.price;
      default:
        return 0;
    }
  });

  // Get unique categories (from both stocked + catalog)
  const categories = [
    "all",
    ...new Set(
      unifiedRows.map((r) => r.medicament?.category).filter(Boolean)
    ),
  ];

  // Stats (stocked items only — catalog-only rows aren't "in stock")
  const totalMeds = stocks.length;
  const totalQuantity = stocks.reduce((sum, s) => sum + s.quantity, 0);
  const lowStockCount = stocks.filter(
    (s) => s.quantity <= s.lowStockThreshold
  ).length;
  const expiringCount = stocks.filter((s) => {
    if (!s.expiryDate) return false;
    const expiryDate = new Date(s.expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
  }).length;

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8 max-w-7xl mx-auto w-full">
      {/* HEADER */}
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              📋 Inventaire complet
            </h1>
            <p className="text-gray-600">Liste de tous les médicaments en stock</p>
          </div>
          <button
            onClick={openCreate}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition"
          >
            ➕ Ajouter médicament
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-blue-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Total médicaments</p>
          <p className="text-3xl font-bold text-blue-600">{totalMeds}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-green-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Quantité totale</p>
          <p className="text-3xl font-bold text-green-600">{totalQuantity}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-red-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Stock faible</p>
          <p className="text-3xl font-bold text-red-600">{lowStockCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-orange-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Expirant bientôt</p>
          <p className="text-3xl font-bold text-orange-600">{expiringCount}</p>
        </div>
      </div>

      {/* SEARCH & FILTER */}
      <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              🔍 Rechercher
            </label>
            <input
              type="text"
              placeholder="Nom du médicament..."
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              📂 Catégorie
            </label>
            <select
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "all" ? "Toutes les catégories" : cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              ↕️ Trier par
            </label>
            <select
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Nom (A-Z)</option>
              <option value="quantity">Quantité (décroissant)</option>
              <option value="expiry">Date expiration</option>
              <option value="price">Prix (décroissant)</option>
            </select>
          </div>
        </div>

        <p className="text-xs text-gray-500 mt-3">
          {sorted.length} médicament(s) trouvé(s)
        </p>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        {sorted.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-blue-50 to-blue-100">
                <tr>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700 w-20">
                    Image
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Médicament
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                    Catégorie
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Quantité
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Seuil min
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Prix
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Expiration
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Statut
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {sorted.map((stock) => {
                  const med = stock.medicament || {};
                  const notStocked = stock.stocked === false;
                  const isLowStock =
                    !notStocked && stock.quantity <= stock.lowStockThreshold;
                  const isExpiring =
                    stock.expiryDate &&
                    new Date(stock.expiryDate) - new Date() <
                      30 * 24 * 60 * 60 * 1000;

                  return (
                    <tr
                      key={stock._id}
                      className={`hover:bg-gray-50 transition ${
                        notStocked ? "bg-gray-50/60" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <MedThumb med={med} />
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {med.name || "—"}
                          </p>
                          <p className="text-sm text-gray-500">
                            {med.manufacturer || "—"}
                          </p>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-gray-700">
                        <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">
                          {med.category || "—"}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center">
                        {notStocked ? (
                          <span className="text-gray-400">—</span>
                        ) : (
                          <span
                            className={`font-bold text-lg ${
                              isLowStock ? "text-red-600" : "text-green-600"
                            }`}
                          >
                            {stock.quantity}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-center text-gray-700">
                        {notStocked ? <span className="text-gray-400">—</span> : stock.lowStockThreshold}
                      </td>

                      <td className="px-6 py-4 text-center font-semibold text-gray-900">
                        {stock.price ? formatPrice(stock.price) : "—"}
                      </td>

                      <td className="px-6 py-4 text-center">
                        {stock.expiryDate ? (
                          <span
                            className={`text-sm ${
                              isExpiring
                                ? "font-bold text-orange-600"
                                : "text-gray-700"
                            }`}
                          >
                            {new Date(stock.expiryDate).toLocaleDateString(
                              "fr-FR"
                            )}
                          </span>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-center">
                        {notStocked ? (
                          <span className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-semibold">
                            Non stocké
                          </span>
                        ) : isExpiring ? (
                          <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">
                            ⚠️ Expire
                          </span>
                        ) : isLowStock ? (
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold">
                            📉 Bas
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                            ✅ OK
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {notStocked ? (
                          <button
                            onClick={() => openStockModal(stock)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition whitespace-nowrap"
                          >
                            Stocker
                          </button>
                        ) : (
                          <button
                            onClick={() => openStockModal(stock)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition whitespace-nowrap"
                          >
                            Modifier
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 text-gray-400">
            <p className="text-lg">Aucun médicament trouvé</p>
          </div>
        )}
      </div>

      {/* MODAL: ADD MEDICAMENT */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="➕ Ajouter un nouveau médicament"
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          
          {/* SECTION 1: BASIC INFO (Blue) */}
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
            <h3 className="font-bold text-blue-900 mb-3">📝 Informations générales</h3>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Panadol"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Analgésique"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Description du médicament..."
                rows="2"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          {/* SECTION 2: DETAILS (Green) */}
          <div className="bg-green-50 p-4 rounded-xl border border-green-200">
            <h3 className="font-bold text-green-900 mb-3">🏭 Détails du produit</h3>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabricant</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Ex: Sanofi"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Ex: 500mg"
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Effets secondaires</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="Lister les effets secondaires..."
                rows="2"
                value={form.sideEffects}
                onChange={(e) => setForm({ ...form, sideEffects: e.target.value })}
              />
            </div>
          </div>

          {/* SECTION 3: PRICING & STOCK (Yellow) */}
          <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
            <h3 className="font-bold text-yellow-900 mb-3">💰 Prix et quantité</h3>
            
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix (TND) *</label>
                <input
                  type="number"
                  step="0.001"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="0.000"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="0"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Seuil stock faible</label>
              <input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="10"
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              />
            </div>
          </div>

          {/* SECTION 4: REGULATIONS (Purple) */}
          <div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
            <h3 className="font-bold text-purple-900 mb-3">⚖️ Réglementations</h3>
            
            <div className="flex items-center gap-3 mb-3">
              <input
                type="checkbox"
                id="requiresPrescription"
                className="w-4 h-4 rounded cursor-pointer"
                checked={form.requiresPrescription}
                onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
              />
              <label htmlFor="requiresPrescription" className="text-sm font-medium text-gray-700 cursor-pointer">
                Nécessite une ordonnance
              </label>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isActive"
                className="w-4 h-4 rounded cursor-pointer"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              <label htmlFor="isActive" className="text-sm font-medium text-gray-700 cursor-pointer">
                Médicament actif
              </label>
            </div>
          </div>

          {/* SECTION 5: EXPIRY & IMAGE (Indigo) */}
          <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
            <h3 className="font-bold text-indigo-900 mb-3">📅 Expiration et image</h3>
            
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Date d'expiration</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Image du médicament</label>
              <input
                type="file"
                accept="image/*"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                onChange={(e) => setImage(e.target.files?.[0] || null)}
              />
              {image && <p className="text-sm text-green-600 mt-1">✅ {image.name}</p>}
            </div>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-2 rounded-lg font-semibold transition"
            >
              💾 Créer le médicament
            </button>
            <button
              type="button"
              className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 rounded-lg font-semibold transition"
              onClick={() => setModalOpen(false)}
            >
              ✖ Annuler
            </button>
          </div>
        </form>
      </Modal>

      {/* STOCK MODAL: set price/quantity for a catalog med, or edit existing stock */}
      <Modal
        isOpen={stockModalOpen}
        onClose={() => {
          setStockModalOpen(false);
          setStockTarget(null);
        }}
        title={
          stockTarget?.mode === "edit"
            ? `Modifier le stock — ${stockTarget?.row?.medicament?.name || ""}`
            : `Stocker — ${stockTarget?.row?.medicament?.name || ""}`
        }
      >
        {stockTarget && (
          <form onSubmit={handleStockSave} className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-200">
              <MedThumb med={stockTarget.row.medicament} />
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">
                  {stockTarget.row.medicament?.name}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {stockTarget.row.medicament?.category}
                  {stockTarget.row.medicament?.manufacturer
                    ? ` · ${stockTarget.row.medicament.manufacturer}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prix (TND) *
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={stockForm.price}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, price: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantité *
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={stockForm.quantity}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, quantity: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Seuil stock faible
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={stockForm.lowStockThreshold}
                  onChange={(e) =>
                    setStockForm({
                      ...stockForm,
                      lowStockThreshold: e.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date d'expiration
                </label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={stockForm.expiryDate}
                  onChange={(e) =>
                    setStockForm({ ...stockForm, expiryDate: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-semibold transition"
              >
                {stockTarget.mode === "edit" ? "Enregistrer" : "Ajouter au stock"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStockModalOpen(false);
                  setStockTarget(null);
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold transition"
              >
                Annuler
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// Image thumbnail with graceful fallback
// ─────────────────────────────────────────────
function MedThumb({ med }) {
  const [err, setErr] = useState(false);
  const url = med?._id && med?.image && !err ? medicamentAPI.getImage(med._id, med) : null;
  return (
    <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
      {url ? (
        <img
          src={url}
          alt={med?.name || ""}
          onError={() => setErr(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xl opacity-70">💊</span>
      )}
    </div>
  );
}
