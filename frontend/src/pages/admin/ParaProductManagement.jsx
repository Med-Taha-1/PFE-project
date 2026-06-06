import { useEffect, useState } from "react";
import { paraProductAPI } from "../../api/paraProduct.api";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";

const CATEGORIES = [
  "Cosmétique",
  "Complément alimentaire",
  "Hygiène",
  "Bébé & Maternité",
  "Matériel médical",
  "Bien-être",
  "Solaire",
  "Capillaire",
  "Vétérinaire",
  "Autre",
];

export default function ParaProductManagement() {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
    brand: "",
    manufacturer: "",
    dosage: "",
    skinType: "",
    usage: "",
    warnings: "",
    isActive: true,
  });

  const [image, setImage] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await paraProductAPI.getAll({ limit: 1000, includeInactive: true });
      const safe = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.products)
        ? data.products
        : [];
      setProducts(safe);
    } catch (err) {
      console.error(err);
      setProducts([]);
      toast.error("Erreur chargement produits");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      category: "",
      description: "",
      brand: "",
      manufacturer: "",
      dosage: "",
      skinType: "",
      usage: "",
      warnings: "",
      isActive: true,
    });
    setImage(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p?.name || "",
      category: p?.category || "",
      description: p?.description || "",
      brand: p?.brand || "",
      manufacturer: p?.manufacturer || "",
      dosage: p?.dosage || "",
      skinType: p?.skinType || "",
      usage: p?.usage || "",
      warnings: p?.warnings || "",
      isActive: p?.isActive ?? true,
    });
    setImage(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (image) fd.append("image", image);

    try {
      if (editing) await paraProductAPI.update(editing._id, fd);
      else await paraProductAPI.create(fd);
      toast.success(editing ? "Mis à jour" : "Créé");
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce produit ?")) return;
    try {
      await paraProductAPI.remove(id);
      toast.success("Supprimé");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const filtered = (products || []).filter((p) =>
    (p?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Gestion paramédical
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Catalogue global des produits paramédicaux
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300 font-medium">
            {filtered.length} produit{filtered.length > 1 ? "s" : ""}
          </span>
          <button onClick={openCreate} className="btn-primary">
            + Ajouter
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="relative mb-6 max-w-md">
        <input
          type="text"
          className="input pl-10"
          placeholder="Rechercher par nom..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <svg
          className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
          />
        </svg>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-12 text-center">
          <div className="text-4xl mb-3">🧴</div>
          <p className="text-gray-500 dark:text-gray-400">
            Aucun produit trouvé
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((p) => (
            <ParaProductCard
              key={p._id}
              product={p}
              onEdit={() => openEdit(p)}
              onDelete={() => handleDelete(p._id)}
            />
          ))}
        </div>
      )}

      {/* MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier produit" : "Nouveau produit"}
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          {/* Basic info */}
          <div className="bg-emerald-50 p-3 rounded-lg">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">📋 Informations de base</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  className="input"
                  placeholder="ex: Crème hydratante Vichy"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                <select
                  className="input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  <option value="">— Choisir une catégorie —</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="input"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Brand / manufacturer */}
          <div className="bg-blue-50 p-3 rounded-lg">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🏭 Détails produit</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Marque</label>
                <input
                  className="input"
                  placeholder="ex: Vichy"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabricant</label>
                <input
                  className="input"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                <input
                  className="input"
                  placeholder="ex: 50ml"
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de peau</label>
                <input
                  className="input"
                  placeholder="ex: Peau sensible"
                  value={form.skinType}
                  onChange={(e) => setForm({ ...form, skinType: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mode d'emploi</label>
              <textarea
                className="input"
                rows={2}
                value={form.usage}
                onChange={(e) => setForm({ ...form, usage: e.target.value })}
              />
            </div>

            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Précautions</label>
              <textarea
                className="input"
                rows={2}
                value={form.warnings}
                onChange={(e) => setForm({ ...form, warnings: e.target.value })}
              />
            </div>
          </div>

          {/* Status */}
          <div className="bg-purple-50 p-3 rounded-lg">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">⚖️ Statut</h3>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              <span className="font-medium text-gray-700">Produit actif</span>
            </label>
          </div>

          {/* Image */}
          <div className="bg-indigo-50 p-3 rounded-lg">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🖼️ Image du produit</h3>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-2xl file:border-0 file:bg-blue-50 file:text-blue-600 file:cursor-pointer"
            />
            {image && <p className="text-xs text-green-600 mt-2">✓ {image.name}</p>}
          </div>

          <div className="flex gap-3">
            <button className="btn-primary flex-1">💾 Enregistrer</button>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary flex-1"
            >
              Annuler
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// PRODUCT CARD
// ─────────────────────────────────────────────
function ParaProductCard({ product, onEdit, onDelete }) {
  const [imgError, setImgError] = useState(false);
  const imgUrl = product?.image && !imgError ? paraProductAPI.getImage(product._id, product) : null;

  return (
    <div className="group bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-emerald-50 to-blue-50 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center overflow-hidden">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="text-5xl opacity-60">🧴</div>
        )}

        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {product.category && (
            <span className="text-[10px] uppercase tracking-wide font-semibold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
              {product.category}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-bold text-gray-900 dark:text-white leading-tight line-clamp-2 mb-2">
          {product.name}
        </h3>

        <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400 mb-4">
          {product.brand && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Marque:</span>
              <span className="truncate">{product.brand}</span>
            </div>
          )}
          {product.manufacturer && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Fabricant:</span>
              <span className="truncate">{product.manufacturer}</span>
            </div>
          )}
          {product.dosage && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Dosage:</span>
              <span className="truncate">{product.dosage}</span>
            </div>
          )}
        </div>

        {product.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">
            {product.description}
          </p>
        )}

        <div className="mt-auto flex gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={onEdit}
            className="flex-1 text-xs font-semibold py-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 transition"
          >
            ✏️ Modifier
          </button>
          <button
            onClick={onDelete}
            className="flex-1 text-xs font-semibold py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 transition"
          >
            🗑️ Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}
