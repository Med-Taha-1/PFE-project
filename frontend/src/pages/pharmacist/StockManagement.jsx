import { useEffect, useState } from "react";
import { stockAPI } from "../../api/stock.api";
import { medicamentAPI } from "../../api/medicament.api";
import { useAuth } from "../../context/AuthContext";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function StockManagement() {
  const { user } = useAuth();
  const toast = useToast();

  const [stocks, setStocks] = useState([]);
  const [medicaments, setMedicaments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [createMedMode, setCreateMedMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const [form, setForm] = useState({
    medicament: "",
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
  const [image, setImage] = useState(null);

  const pharmacyId = user?.pharmacy?._id;

  // ─────────────────────────────
  // LOAD DATA
  // ─────────────────────────────
  const load = async () => {
    try {
      if (!pharmacyId) return;

      setLoading(true);

      const [stockRes, medicamentRes] = await Promise.all([
        stockAPI.getByPharmacy(pharmacyId),
        medicamentAPI.getAll(),
      ]);

      const stocksData =
        stockRes.data?.data ||
        stockRes.data ||
        [];

      const medicamentsData =
        medicamentRes.data?.data ||
        medicamentRes.data ||
        [];

      setStocks(Array.isArray(stocksData) ? stocksData : []);
      setMedicaments(Array.isArray(medicamentsData) ? medicamentsData : []);

    } catch (err) {
      console.error(err);
      toast.error("Erreur chargement stock");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pharmacyId) load();
  }, [pharmacyId]);

  // ─────────────────────────────
  // OPEN CREATE
  // ─────────────────────────────
  const openCreate = () => {
    setEditing(null);
    setCreateMedMode(false);

    setForm({
      medicament: "",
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

  // ─────────────────────────────
  // OPEN EDIT
  // ─────────────────────────────
  const openEdit = (s) => {
    setEditing(s);
    setCreateMedMode(false);

    setForm({
      medicament: s.medicament?._id || "",
      name: "",
      category: "",
      quantity: s.quantity,
      price: s.price,
      lowStockThreshold: s.lowStockThreshold,
    });

    setModalOpen(true);
  };

  // ─────────────────────────────
  // SAVE (🔥 FIXED 100%)
  // ─────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      if (!pharmacyId) {
        toast.error("Pharmacy introuvable");
        return;
      }

      // 🟢 CREATE MEDICAMENT MODE
      if (createMedMode) {
        if (!form.name?.trim() || !form.category?.trim()) {
          toast.error("Nom et catégorie requis");
          return;
        }

        // Use FormData for image upload - backend will create medicament + stock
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
        toast.success("Médicament et stock créés");
      }
      // 🟢 SELECT MEDICAMENT MODE
      else {
        if (!form.medicament) {
          toast.error("Sélectionner un médicament");
          return;
        }

        let payload = {
          medicament: form.medicament,
          pharmacy: pharmacyId,
          quantity: Number(form.quantity),
          price: Number(form.price),
          lowStockThreshold: Number(form.lowStockThreshold || 10),
        };

        if (form.expiryDate) payload.expiryDate = form.expiryDate;

        if (editing) {
          await stockAPI.update(editing._id, payload);
          toast.success("Stock mis à jour");
        } else {
          await stockAPI.create(payload);
          toast.success("Stock ajouté");
        }
      }

      setModalOpen(false);
      load();

    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Erreur serveur");
    }
  };

  // ─────────────────────────────
  // DELETE
  // ─────────────────────────────
  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce stock ?")) return;

    try {
      await stockAPI.remove(id);
      toast.success("Supprimé");
      load();
    } catch (err) {
      toast.error("Erreur suppression");
    }
  };

  // Statistics
  const totalStock = stocks.reduce((sum, s) => sum + s.quantity, 0);
  const lowStockCount = stocks.filter(s => s.quantity <= s.lowStockThreshold).length;
  
  // NEW METRICS: Expiring soon and Recently added
  const now = new Date();
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const expiringCount = stocks.filter(s => {
    if (!s.medicament?.expiryDate) return false;
    const expiryDate = new Date(s.medicament.expiryDate);
    return expiryDate <= thirtyDaysFromNow && expiryDate >= now;
  }).length;
  
  const recentlyAddedCount = stocks.filter(s => {
    if (!s.createdAt) return false;
    const createdDate = new Date(s.createdAt);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return createdDate >= sevenDaysAgo;
  }).length;

  const categoryData = {};
  stocks.forEach(s => {
    const cat = s.medicament?.category || "Sans catégorie";
    categoryData[cat] = (categoryData[cat] || 0) + s.quantity;
  });

  const pieData = Object.entries(categoryData).map(([name, value]) => ({ name, value }));
  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  // Filtered stocks
  const filtered = stocks.filter(s => {
    const matchSearch = s.medicament?.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                       s.medicament?.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCategory = filterCategory === "all" || s.medicament?.category === filterCategory;
    return matchSearch && matchCategory;
  });

  const categories = ["all", ...new Set(stocks.map(s => s.medicament?.category).filter(Boolean))];

  if (loading) return <LoadingSpinner />;

  // ─────────────────────────────
  // UI
  // ─────────────────────────────
  return (
    <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen p-6">

      {/* HEADER */}
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
              Gestion du stock
            </h1>
            <p className="text-gray-500 mt-2">Gérez votre inventaire pharmaceutique</p>
          </div>
          <button onClick={openCreate} className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition">
            + Ajouter un stock
          </button>
        </div>
      </div>

      {/* KEY METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition border-l-4 border-blue-500">
          <p className="text-gray-600 text-sm font-medium mb-2">Stock total</p>
          <p className="text-3xl font-bold text-blue-600">{totalStock.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-2">unités en stock</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition border-l-4 border-red-500">
          <p className="text-gray-600 text-sm font-medium mb-2">Stock faible</p>
          <p className="text-3xl font-bold text-red-600">{lowStockCount}</p>
          <p className="text-xs text-gray-400 mt-2">médicaments alertés</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition border-l-4 border-orange-500">
          <p className="text-gray-600 text-sm font-medium mb-2">Expiration proche</p>
          <p className="text-3xl font-bold text-orange-600">{expiringCount}</p>
          <p className="text-xs text-gray-400 mt-2">dans 30 jours</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-md hover:shadow-lg transition border-l-4 border-green-500">
          <p className="text-gray-600 text-sm font-medium mb-2">Récemment ajoutés</p>
          <p className="text-3xl font-bold text-green-600">{recentlyAddedCount}</p>
          <p className="text-xs text-gray-400 mt-2">dans 7 jours</p>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-md">
          <h2 className="text-xl font-bold text-gray-900 mb-4">📊 Stock par catégorie</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={pieData.slice(0, 6)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip contentStyle={{ backgroundColor: "#f3f4f6", border: "1px solid #e5e7eb" }} />
              <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-md">
          <h2 className="text-xl font-bold text-gray-900 mb-4">📈 Distribution</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-400">Aucune donnée</div>
          )}
        </div>
      </div>

      {/* SEARCH & FILTER */}
      <div className="bg-white rounded-2xl p-6 shadow-md mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <input 
            type="text" 
            placeholder="🔍 Rechercher un médicament..." 
            className="input flex-1" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select 
            className="input md:w-48"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat === "all" ? "Toutes catégories" : cat}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-gray-500 mt-2">{filtered.length} médicament(s) trouvé(s)</p>
      </div>

      {/* MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier stock" : "Ajouter stock"}
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">

          {/* MEDICAMENT SELECTION OR CREATION */}
          <div className="bg-blue-50 p-3 rounded-lg">
            {!createMedMode ? (
              <>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sélectionner ou créer un médicament</label>
                <select
                  className="input"
                  value={form.medicament}
                  onChange={(e) =>
                    setForm({ ...form, medicament: e.target.value })
                  }
                  required={!createMedMode}
                >
                  <option value="" disabled>
                    Sélectionner médicament
                  </option>

                  {medicaments.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setCreateMedMode(true)}
                  className="text-blue-600 text-sm font-medium mt-2 hover:underline"
                >
                  + Créer un nouveau médicament
                </button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-800 text-sm">📋 Créer un nouveau médicament</h3>
                  <button
                    type="button"
                    onClick={() => setCreateMedMode(false)}
                    className="text-red-500 text-sm hover:underline"
                  >
                    ✕ Annuler
                  </button>
                </div>

                {/* Basic Information */}
                <div className="bg-white p-3 rounded border border-gray-200 space-y-3">
                  <h4 className="text-xs font-semibold text-gray-600">Informations de base</h4>
                  <input
                    className="input"
                    placeholder="Nom du médicament *"
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    required
                  />

                  <input
                    className="input"
                    placeholder="Catégorie *"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    required
                  />

                  <textarea
                    className="input"
                    placeholder="Description"
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                  />
                </div>

                {/* Product Details */}
                <div className="bg-white p-3 rounded border border-gray-200 space-y-3">
                  <h4 className="text-xs font-semibold text-gray-600">Détails du produit</h4>
                  <input
                    className="input"
                    placeholder="Fabricant"
                    value={form.manufacturer}
                    onChange={(e) =>
                      setForm({ ...form, manufacturer: e.target.value })
                    }
                  />

                  <input
                    className="input"
                    placeholder="Dosage"
                    value={form.dosage}
                    onChange={(e) =>
                      setForm({ ...form, dosage: e.target.value })
                    }
                  />

                  <textarea
                    className="input"
                    placeholder="Effets secondaires"
                    rows={2}
                    value={form.sideEffects}
                    onChange={(e) =>
                      setForm({ ...form, sideEffects: e.target.value })
                    }
                  />
                </div>

                {/* Regulations */}
                <div className="bg-white p-3 rounded border border-gray-200 space-y-2">
                  <h4 className="text-xs font-semibold text-gray-600 mb-2">Réglementations</h4>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.requiresPrescription}
                      onChange={(e) =>
                        setForm({ ...form, requiresPrescription: e.target.checked })
                      }
                    />
                    <span>Nécessite une ordonnance</span>
                  </label>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm({ ...form, isActive: e.target.checked })
                      }
                    />
                    <span>Médicament actif</span>
                  </label>
                </div>

                {/* Image */}
                <div className="bg-white p-3 rounded border border-gray-200">
                  <h4 className="text-xs font-semibold text-gray-600 mb-2">Image du médicament</h4>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImage(e.target.files[0])}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-600 file:cursor-pointer"
                  />
                  {image && <p className="text-xs text-green-600 mt-2">✓ {image.name}</p>}
                </div>
              </div>
            )}
          </div>

          {/* STOCK INFORMATION (Always shown) */}
          <div className="bg-yellow-50 p-3 rounded-lg">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">💰 Stock et Prix</h3>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
                <input
                  type="number"
                  className="input"
                  placeholder="0"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm({ ...form, quantity: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix (TND) *</label>
                <input
                  type="number"
                  step="0.001"
                  className="input"
                  placeholder="0.000"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seuil stock faible</label>
                <input
                  type="number"
                  className="input"
                  placeholder="10"
                  value={form.lowStockThreshold}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      lowStockThreshold: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date d'expiration</label>
                <input
                  type="date"
                  className="input"
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm({ ...form, expiryDate: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-2 pt-2">
            <button className="btn-primary flex-1" type="submit">
              💾 Enregistrer
            </button>

            <button
              type="button"
              className="btn-secondary flex-1"
              onClick={() => setModalOpen(false)}
            >
              Annuler
            </button>
          </div>

        </form>
      </Modal>

    </div>
  );
}