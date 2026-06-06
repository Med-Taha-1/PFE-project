import { useEffect, useState } from "react";
import { paraStockAPI } from "../../api/paraStock.api";
import { paraProductAPI } from "../../api/paraProduct.api";
import { parashopAPI } from "../../api/parashop.api";
import { authAPI } from "../../api/auth.api";
import { useAuth } from "../../context/AuthContext";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { formatPrice } from "../../utils/helpers";

const CATEGORIES = ["Cosmétique","Complément alimentaire","Hygiène","Bébé & Maternité","Matériel médical","Bien-être","Solaire","Capillaire","Vétérinaire","Autre"];

// Extract a valid Mongo ObjectId from string | populated object | null
const extractId = (val) => {
  if (!val) return null;
  if (typeof val === "string" && /^[a-f0-9]{24}$/i.test(val)) return val;
  if (typeof val === "object") {
    const id = val._id || val.id;
    if (typeof id === "string" && /^[a-f0-9]{24}$/i.test(id)) return id;
  }
  return null;
};

export default function ParaStockManager() {
  const { user } = useAuth();
  const toast = useToast();

  const [stocks, setStocks] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  const [resolvedShopId, setResolvedShopId] = useState(extractId(user?.paraShop));
  const paraShopId = resolvedShopId;

  // CREATE NEW PRODUCT modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [image, setImage] = useState(null);
  const [form, setForm] = useState({
    name: "",
    category: "Cosmétique",
    description: "",
    brand: "",
    usage: "",
    quantity: "",
    price: "",
    lowStockThreshold: 10,
    expiryDate: "",
  });

  // STOCK modal (Stocker / Modifier on a unified row)
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockTarget, setStockTarget] = useState(null); // { row, mode: 'create' | 'edit' }
  const [stockForm, setStockForm] = useState({
    price: "",
    quantity: "",
    lowStockThreshold: 10,
    expiryDate: "",
  });

  // Refresh paraShop assignment from /auth/me on mount (handles stale localStorage)
  useEffect(() => {
    if (user?.role !== "parashop_manager") return;
    (async () => {
      try {
        // Best-effort: ensure draft shop exists for the user
        try { await parashopAPI.ensureMyShop(); } catch { /* non-blocking */ }
        const { data } = await authAPI.getMe();
        const freshUser = data?.user || data;
        const id = extractId(freshUser?.paraShop);
        if (id) {
          setResolvedShopId(id);
          localStorage.setItem("user", JSON.stringify(freshUser));
        }
      } catch (err) {
        console.error("getMe failed:", err);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  // Load stocks + catalog. Each request isolated so one failure doesn't kill the page.
  const load = async () => {
    setLoading(true);

    if (paraShopId) {
      try {
        const res = await paraStockAPI.getByShop(paraShopId);
        const data = res.data?.data || res.data || [];
        setStocks(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("stocks load failed:", err);
        setStocks([]);
        toast.error("Erreur chargement stocks");
      }
    } else {
      setStocks([]);
    }

    try {
      const res = await paraProductAPI.getAll({ limit: 1000 });
      const raw = res?.data;
      const data = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.products)
        ? raw.products
        : Array.isArray(raw?.results)
        ? raw.results
        : [];
      setCatalog(data);
    } catch (err) {
      console.error("catalog load failed:", err);
      toast.error("Erreur chargement catalogue");
      setCatalog([]);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paraShopId]);

  // ── Create new product (admin-style local creation) ─────────────────────
  const openCreate = () => {
    setForm({
      name: "",
      category: "Cosmétique",
      description: "",
      brand: "",
      usage: "",
      quantity: "",
      price: "",
      lowStockThreshold: 10,
      expiryDate: "",
    });
    setImage(null);
    setCreateModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      if (!paraShopId) {
        toast.error("ParaShop introuvable");
        return;
      }
      if (!form.name?.trim()) {
        toast.error("Nom requis");
        return;
      }
      if (!form.quantity || !form.price) {
        toast.error("Quantité et prix requis");
        return;
      }

      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("category", form.category);
      fd.append("description", form.description);
      fd.append("brand", form.brand);
      fd.append("usage", form.usage);
      if (image) fd.append("image", image);

      const res = await paraProductAPI.create(fd);
      const productId = res.data?._id || res.data?.product?._id;
      if (!productId) throw new Error("Création produit échouée");

      await paraStockAPI.create({
        product: productId,
        paraShop: paraShopId,
        quantity: parseInt(form.quantity, 10),
        price: parseFloat(form.price),
        lowStockThreshold: parseInt(form.lowStockThreshold, 10) || 10,
        expiryDate: form.expiryDate || undefined,
      });

      toast.success("✅ Produit créé et ajouté au stock");
      setCreateModalOpen(false);
      load();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur lors de la création");
    }
  };

  // ── Unified rows: stocked + catalog-only ────────────────────────────────
  const stockedProductIds = new Set(
    stocks.map((s) => s.product?._id).filter(Boolean)
  );

  const unifiedRows = [
    ...stocks.map((s) => ({
      _id: s._id,
      product: s.product,
      quantity: s.quantity,
      price: s.price,
      lowStockThreshold: s.lowStockThreshold,
      expiryDate: s.expiryDate,
      stocked: true,
    })),
    ...catalog
      .filter((p) => !stockedProductIds.has(p._id))
      .map((p) => ({
        _id: `catalog-${p._id}`,
        product: p,
        quantity: 0,
        price: null,
        lowStockThreshold: 0,
        expiryDate: null,
        stocked: false,
      })),
  ];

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

    if (!stockForm.price || stockForm.quantity === "") {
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
        if (!paraShopId) {
          toast.error("ParaShop introuvable. Veuillez vous reconnecter.");
          return;
        }
        await paraStockAPI.create({
          ...payload,
          product: row.product._id,
          paraShop: paraShopId,
        });
        toast.success("Stock créé");
      } else {
        await paraStockAPI.update(row._id, payload);
        toast.success("Stock mis à jour");
      }
      setStockModalOpen(false);
      setStockTarget(null);
      load();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur enregistrement stock");
    }
  };

  // ── Filter / sort ───────────────────────────────────────────────────────
  const filtered = unifiedRows.filter((r) => {
    const name = r.product?.name || "";
    const cat = r.product?.category || "";
    const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === "all" || cat === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "name":
        return (a.product?.name || "").localeCompare(b.product?.name || "");
      case "quantity":
        return (b.quantity || 0) - (a.quantity || 0);
      case "price":
        return (b.price || 0) - (a.price || 0);
      default:
        return 0;
    }
  });

  const categories = [
    "all",
    ...new Set(unifiedRows.map((r) => r.product?.category).filter(Boolean)),
  ];

  // Stats (stocked rows only)
  const totalProducts = stocks.length;
  const totalQuantity = stocks.reduce((sum, s) => sum + (s.quantity || 0), 0);
  const lowStockCount = stocks.filter(
    (s) => s.quantity <= (s.lowStockThreshold || 0)
  ).length;
  const totalValue = stocks.reduce(
    (sum, s) => sum + (s.price || 0) * (s.quantity || 0),
    0
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8 max-w-7xl mx-auto w-full">
      {/* HEADER */}
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">📋 Inventaire ParaShop</h1>
          <p className="text-gray-600">Catalogue complet des produits parapharmaceutiques</p>
        </div>
        <button
          onClick={openCreate}
          className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition"
        >
          ➕ Nouveau produit
        </button>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-blue-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Total produits</p>
          <p className="text-3xl font-bold text-blue-600">{totalProducts}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-green-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Quantité totale</p>
          <p className="text-3xl font-bold text-green-600">{totalQuantity}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-red-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Stock bas</p>
          <p className="text-3xl font-bold text-red-600">{lowStockCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md border-l-4 border-orange-500">
          <p className="text-sm font-semibold text-gray-600 mb-2">Valeur stock</p>
          <p className="text-3xl font-bold text-orange-600">{formatPrice(totalValue)}</p>
        </div>
      </div>

      {/* SEARCH & FILTER */}
      <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">🔍 Rechercher</label>
            <input
              type="text"
              placeholder="Nom du produit..."
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">📂 Catégorie</label>
            <select
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c === "all" ? "Toutes les catégories" : c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">↕️ Trier par</label>
            <select
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Nom (A-Z)</option>
              <option value="quantity">Quantité (décroissant)</option>
              <option value="price">Prix (décroissant)</option>
            </select>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-3">{sorted.length} produit(s) trouvé(s)</p>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        {sorted.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-50 to-pink-50">
                <tr>
                  <th className="px-4 py-4 text-left text-sm font-semibold text-gray-700 w-20">Image</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Produit</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Catégorie</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Quantité</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Seuil</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Prix</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Statut</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sorted.map((row) => {
                  const product = row.product || {};
                  const notStocked = row.stocked === false;
                  const isLowStock = !notStocked && row.quantity <= row.lowStockThreshold;

                  return (
                    <tr key={row._id} className={`hover:bg-gray-50 transition ${notStocked ? "bg-gray-50/60" : ""}`}>
                      <td className="px-4 py-3">
                        <ProductThumb product={product} />
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900">{product.name || "—"}</p>
                        <p className="text-sm text-gray-500">{product.brand || "—"}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-medium">
                          {product.category || "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {notStocked ? (
                          <span className="text-gray-400">—</span>
                        ) : (
                          <span className={`font-bold text-lg ${isLowStock ? "text-red-600" : "text-green-600"}`}>
                            {row.quantity}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center text-gray-700">
                        {notStocked ? <span className="text-gray-400">—</span> : row.lowStockThreshold}
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-gray-900">
                        {row.price ? formatPrice(row.price) : "—"}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {notStocked ? (
                          <span className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-xs font-semibold">
                            Non stocké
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
                            onClick={() => openStockModal(row)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition whitespace-nowrap"
                          >
                            Stocker
                          </button>
                        ) : (
                          <div className="flex gap-2 justify-center">
                            <button
                              onClick={() => openStockModal(row)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition whitespace-nowrap"
                            >
                              Modifier
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm("Supprimer ce stock ?")) return;
                                try {
                                  await paraStockAPI.remove(row._id);
                                  toast.success("Stock supprimé");
                                  load();
                                } catch (err) {
                                  toast.error(err.response?.data?.message || "Erreur");
                                }
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition whitespace-nowrap"
                            >
                              🗑️
                            </button>
                          </div>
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
            <p className="text-lg">Aucun produit trouvé</p>
          </div>
        )}
      </div>

      {/* MODAL: CREATE NEW PRODUCT */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="➕ Nouveau produit parapharmaceutique"
      >
        <form onSubmit={handleCreate} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="bg-orange-50 p-4 rounded-xl border border-orange-200">
            <h3 className="font-bold text-orange-900 mb-3">📝 Informations</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="Ex: Crème hydratante"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marque</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="Ex: L'Oréal"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Utilisation</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="Ex: Quotidien"
                  value={form.usage}
                  onChange={(e) => setForm({ ...form, usage: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                rows="2"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
            <h3 className="font-bold text-blue-900 mb-3">📦 Stock initial</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix (TND) *</label>
                <input
                  type="number"
                  step="0.001"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seuil bas</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  value={form.lowStockThreshold}
                  onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date d'expiration</label>
                <input
                  type="date"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-200">
            <label className="block text-sm font-medium text-gray-700 mb-1">Image (optionnel)</label>
            <input
              type="file"
              accept="image/*"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              onChange={(e) => setImage(e.target.files?.[0] || null)}
            />
            {image && <p className="text-sm text-green-600 mt-1">✅ {image.name}</p>}
          </div>

          <div className="flex gap-3 pt-2 border-t">
            <button type="submit" className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-xl font-semibold shadow-md">
              ✅ Créer
            </button>
            <button type="button" onClick={() => setCreateModalOpen(false)} className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold">
              Annuler
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: STOCK (Stocker / Modifier) */}
      <Modal
        isOpen={stockModalOpen}
        onClose={() => { setStockModalOpen(false); setStockTarget(null); }}
        title={stockTarget?.mode === "edit" ? "✏️ Modifier le stock" : "📦 Stocker le produit"}
      >
        <form onSubmit={handleStockSave} className="space-y-4">
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="text-sm text-gray-600">Produit</p>
            <p className="font-semibold text-gray-900">{stockTarget?.row?.product?.name || "—"}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix (TND) *</label>
              <input
                type="number"
                step="0.001"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                value={stockForm.price}
                onChange={(e) => setStockForm({ ...stockForm, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
              <input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                value={stockForm.quantity}
                onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Seuil bas</label>
              <input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                value={stockForm.lowStockThreshold}
                onChange={(e) => setStockForm({ ...stockForm, lowStockThreshold: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date d'expiration</label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                value={stockForm.expiryDate}
                onChange={(e) => setStockForm({ ...stockForm, expiryDate: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2 border-t">
            <button type="submit" className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-xl font-semibold shadow-md">
              ✅ Enregistrer
            </button>
            <button
              type="button"
              onClick={() => { setStockModalOpen(false); setStockTarget(null); }}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold"
            >
              Annuler
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Product thumbnail with graceful fallback ──────────────────────────────
function ProductThumb({ product }) {
  const [err, setErr] = useState(false);
  const url =
    product?._id && product?.image && !err
      ? paraProductAPI.getImage(product._id, product)
      : null;
  return (
    <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-orange-50 to-pink-50 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
      {url ? (
        <img
          src={url}
          alt={product?.name || ""}
          onError={() => setErr(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-2xl">🧴</span>
      )}
    </div>
  );
}