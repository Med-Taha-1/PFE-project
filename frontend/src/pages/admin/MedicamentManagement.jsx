import { useEffect, useState } from "react";
import { medicamentAPI } from "../../api/medicament.api";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";

export default function MedicamentManagement() {
  const toast = useToast();

  const [medicaments, setMedicaments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const CATEGORIES = [
    "Antibiotiques",
    "Antalgiques",
    "Antidiabétiques",
    "Antihypertenseurs",
  ];

  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
    manufacturer: "",
    dosage: "",
    sideEffects: "",
    requiresPrescription: false,
    isActive: true,
  });

  const [image, setImage] = useState(null);

  // ✅ SAFE LOAD (FIX MAP + API SHAPES)
  const load = async () => {
    setLoading(true);

    try {
      // Fetch the full catalog (default backend page size is only 20)
      const { data } = await medicamentAPI.getAll({ limit: 1000, includeInactive: true });

      const safeData = Array.isArray(data)
        ? data
        : Array.isArray(data?.medicaments)
        ? data.medicaments
        : Array.isArray(data?.data)
        ? data.data
        : [];

      setMedicaments(safeData);
    } catch (err) {
      console.error(err);
      setMedicaments([]);
      toast.error("Erreur chargement médicaments");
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
      manufacturer: "",
      dosage: "",
      sideEffects: "",
      requiresPrescription: false,
      isActive: true,
    });
    setImage(null);
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);

    setForm({
      name: m?.name || "",
      category: m?.category || "",
      description: m?.description || "",
      manufacturer: m?.manufacturer || "",
      dosage: m?.dosage || "",
      sideEffects: m?.sideEffects || "",
      requiresPrescription: m?.requiresPrescription || false,
      isActive: m?.isActive ?? true,
    });

    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const fd = new FormData();

    Object.entries(form).forEach(([k, v]) => {
      fd.append(k, v);
    });

    if (image) fd.append("image", image);

    try {
      if (editing) await medicamentAPI.update(editing._id, fd);
      else await medicamentAPI.create(fd);

      toast.success(editing ? "Mis à jour" : "Créé");
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce médicament ?")) return;

    try {
      await medicamentAPI.remove(id);
      toast.success("Supprimé");
      load();
    } catch {
      toast.error("Erreur");
    }
  };

  // Normalize a category string so "Antibiotique", "antibiotiques", "Antibiotique "
  // all collapse to the same root for comparison.
  const normalizeCat = (s) =>
    (s || "")
      .toLowerCase()
      .trim()
      .replace(/s\b/g, ""); // strip trailing s on each word

  // ✅ SAFE FILTER (prevents crash if name missing) + CATEGORY FILTER
  const filtered = (medicaments || []).filter((m) => {
    const matchesSearch = (m?.name || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    if (categoryFilter === "all") return matchesSearch;

    const medCat = normalizeCat(m?.category);
    const wanted = normalizeCat(categoryFilter);
    // bidirectional contains so "antibiotique" matches "antibiotiques" and vice-versa
    const matchesCategory =
      medCat === wanted || medCat.includes(wanted) || wanted.includes(medCat);

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex-1 p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Gestion médicaments
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Catalogue global des médicaments
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300 font-medium">
            {filtered.length} médicament{filtered.length > 1 ? "s" : ""}
          </span>
          <button onClick={openCreate} className="btn-primary">
            + Ajouter
          </button>
        </div>
      </div>

      {/* SEARCH + CATEGORY FILTER */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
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

        <select
          className="input sm:max-w-xs"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">Toutes les catégories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {categoryFilter !== "all" && (
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className="text-xs font-semibold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 px-3"
          >
            Réinitialiser
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-12 text-center">
          <div className="text-4xl mb-3">💊</div>
          <p className="text-gray-500 dark:text-gray-400">
            Aucun médicament trouvé
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((m) => (
            <MedicamentCard
              key={m._id}
              med={m}
              onEdit={() => openEdit(m)}
              onDelete={() => handleDelete(m._id)}
            />
          ))}
        </div>
      )}

      {/* MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier médicament" : "Nouveau médicament"}
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          {/* Basic Information */}
          <div className="bg-blue-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">📋 Informations de base</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du médicament *</label>
                <input
                  className="input"
                  placeholder="ex: Doliprane 500mg"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                <select
                  className="input"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  required
                >
                  <option value="">— Choisir une catégorie —</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="input"
                  placeholder="Description détaillée du médicament"
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Manufacturer & Dosage */}
          <div className="bg-green-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🏭 Détails du produit</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabricant</label>
                <input
                  className="input"
                  placeholder="ex: Sanofi"
                  value={form.manufacturer}
                  onChange={(e) =>
                    setForm({ ...form, manufacturer: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                <input
                  className="input"
                  placeholder="ex: 500mg"
                  value={form.dosage}
                  onChange={(e) =>
                    setForm({ ...form, dosage: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Effets secondaires</label>
              <textarea
                className="input"
                placeholder="Énumérez les effets secondaires courants"
                rows={2}
                value={form.sideEffects}
                onChange={(e) =>
                  setForm({ ...form, sideEffects: e.target.value })
                }
              />
            </div>
          </div>

          {/* Regulations & Status */}
          <div className="bg-purple-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">⚖️ Réglementations et statut</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.requiresPrescription}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      requiresPrescription: e.target.checked,
                    })
                  }
                />
                <span className="font-medium text-gray-700">Nécessite une ordonnance</span>
              </label>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      isActive: e.target.checked,
                    })
                  }
                />
                <span className="font-medium text-gray-700">Médicament actif</span>
              </label>
            </div>
          </div>

          {/* Image Upload */}
          <div className="bg-indigo-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🖼️ Image du médicament</h3>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-2xl file:border-0 file:bg-blue-50 file:text-blue-600 file:cursor-pointer"
            />
            {image && <p className="text-xs text-green-600 mt-2">✓ Image sélectionnée: {image.name}</p>}
          </div>

          <div className="flex gap-3">
            <button className="btn-primary flex-1">
              💾 Enregistrer
            </button>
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
// MEDICAMENT CARD
// ─────────────────────────────────────────────
function MedicamentCard({ med, onEdit, onDelete }) {
  const [imgError, setImgError] = useState(false);
  const imgUrl = med?.image && !imgError ? medicamentAPI.getImage(med._id, med) : null;

  return (
    <div className="group bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg transition overflow-hidden flex flex-col">
      {/* IMAGE */}
      <div className="relative aspect-[4/3] bg-gradient-to-br from-blue-50 to-emerald-50 dark:from-gray-800 dark:to-gray-900 flex items-center justify-center overflow-hidden">
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={med.name}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="text-5xl opacity-60">💊</div>
        )}

        {/* Badges over image */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {med.requiresPrescription && (
            <span className="text-[10px] uppercase tracking-wide font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
              Ordonnance
            </span>
          )}
        </div>
      </div>

      {/* BODY */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-gray-900 dark:text-white leading-tight line-clamp-2">
            {med.name}
          </h3>
        </div>

        <div className="space-y-1.5 text-xs text-gray-500 dark:text-gray-400 mb-4">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700 dark:text-gray-300">Catégorie:</span>
            <span className="truncate">{med.category || "—"}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700 dark:text-gray-300">Fabricant:</span>
            <span className="truncate">{med.manufacturer || "—"}</span>
          </div>
          {med.dosage && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Dosage:</span>
              <span className="truncate">{med.dosage}</span>
            </div>
          )}
        </div>

        {med.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4">
            {med.description}
          </p>
        )}

        {/* ACTIONS */}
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