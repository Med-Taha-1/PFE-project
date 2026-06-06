import { useEffect, useState } from "react";
import { medicamentAPI } from "../../api/medicament.api";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";

export default function MedicamentManager() {
  const toast = useToast();
  const [medicaments, setMedicaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    name: "", category: "", description: "", manufacturer: "", dosage: "", sideEffects: "",
    requiresPrescription: false, price: "", quantity: "", lowStockThreshold: 10, expiryDate: "", isActive: true
  });
  const [image, setImage] = useState(null);

  const load = () => {
    setLoading(true);
    medicamentAPI.getAll()
      .then(({ data }) => setMedicaments(data.data || data.medicaments || data || []))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", category: "", description: "", manufacturer: "", dosage: "", sideEffects: "", requiresPrescription: false, price: "", quantity: "", lowStockThreshold: 10, expiryDate: "", isActive: true });
    setImage(null);
    setModalOpen(true);
  };
  const openEdit = (m) => {
    setEditing(m);
    setForm({ name: m.name, category: m.category, description: m.description || "", manufacturer: m.manufacturer || "", dosage: m.dosage || "", sideEffects: m.sideEffects || "", requiresPrescription: m.requiresPrescription, price: m.stock?.price || "", quantity: m.stock?.quantity || "", lowStockThreshold: m.stock?.lowStockThreshold || 10, expiryDate: m.stock?.expiryDate ? m.stock.expiryDate.split('T')[0] : "", isActive: m.isActive ?? true });
    setImage(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("category", form.category);
    fd.append("description", form.description);
    fd.append("manufacturer", form.manufacturer);
    fd.append("dosage", form.dosage);
    fd.append("sideEffects", form.sideEffects);
    fd.append("requiresPrescription", form.requiresPrescription);
    fd.append("isActive", form.isActive);
    if (form.price) fd.append("price", form.price);
    if (form.quantity) fd.append("quantity", form.quantity);
    if (form.lowStockThreshold) fd.append("lowStockThreshold", form.lowStockThreshold);
    if (form.expiryDate) fd.append("expiryDate", form.expiryDate);
    if (image) fd.append("image", image);
    try {
      if (editing) await medicamentAPI.update(editing._id, fd);
      else await medicamentAPI.create(fd);
      toast.success(editing ? "Mis à jour" : "Médicament ajouté");
      setModalOpen(false);
      load();
    } catch (err) { toast.error(err.response?.data?.message || "Erreur"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce médicament ?")) return;
    try {
      await medicamentAPI.remove(id);
      toast.success("Supprimé");
      load();
    } catch (err) { toast.error(err.response?.data?.message || "Erreur"); }
  };

  const filtered = medicaments.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 max-w-7xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Médicaments</h1>
          <p className="text-sm text-gray-500 mt-1">Gérez votre catalogue de médicaments</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Ajouter un médicament</button>
      </div>

      <input type="text" className="input max-w-sm mb-5" placeholder="Rechercher un médicament..." value={search} onChange={(e) => setSearch(e.target.value)} />

      {loading ? <LoadingSpinner /> : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 font-medium text-gray-600">Médicament</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Catégorie</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Prix</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Stock</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Ordonnance</th>
                <th className="text-left py-3 px-4 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">
                  <div className="text-3xl mb-2">💊</div>
                  <p>Aucun médicament trouvé</p>
                  <button onClick={openCreate} className="mt-3 text-sm text-blue-600 hover:underline">Ajouter le premier médicament</button>
                </td></tr>
              ) : filtered.map((m) => (
                <tr key={m._id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium">{m.name}</td>
                  <td className="py-3 px-4 text-gray-500">{m.category}</td>
                  <td className="py-3 px-4">{m.stock?.price ? `${m.stock.price} TND` : <span className="text-gray-300">—</span>}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${m.stock?.quantity > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                      {m.stock?.quantity ?? 0} unités
                    </span>
                  </td>
                  <td className="py-3 px-4">{m.requiresPrescription ? "✅ Oui" : "Non"}</td>
                  <td className="py-3 px-4 flex gap-2">
                    <button onClick={() => openEdit(m)} className="text-blue-600 hover:underline text-xs">Modifier</button>
                    <button onClick={() => handleDelete(m._id)} className="text-red-500 hover:underline text-xs">Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Modifier médicament" : "Nouveau médicament"}>
        <form onSubmit={handleSave} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          {/* Basic Information */}
          <div className="bg-blue-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">📋 Informations de base</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du médicament *</label>
                <input type="text" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ex: Doliprane 500mg" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                <input type="text" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="ex: Analgésique, Antibiotique" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description détaillée du médicament" />
              </div>
            </div>
          </div>

          {/* Manufacturer & Dosage */}
          <div className="bg-green-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🏭 Détails du produit</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fabricant</label>
                <input type="text" className="input" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} placeholder="ex: Sanofi" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                <input type="text" className="input" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="ex: 500mg" />
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Effets secondaires</label>
              <textarea className="input" rows={2} value={form.sideEffects} onChange={(e) => setForm({ ...form, sideEffects: e.target.value })} placeholder="Énumérez les effets secondaires courants" />
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="bg-yellow-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">💰 Prix et Stock</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prix (TND) *</label>
                <input type="number" step="0.001" min="0" className="input" placeholder="0.000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required={!editing} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantité initiale</label>
                <input type="number" min="0" className="input" placeholder="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seuil de stock faible</label>
                <input type="number" min="0" className="input" placeholder="10" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date d'expiration</label>
                <input type="date" className="input" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Regulations & Status */}
          <div className="bg-purple-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">⚖️ Réglementations et statut</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="rx" checked={form.requiresPrescription} onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })} />
                <label htmlFor="rx" className="text-sm text-gray-700 font-medium">Nécessite une ordonnance</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="active" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                <label htmlFor="active" className="text-sm text-gray-700 font-medium">Médicament actif</label>
              </div>
            </div>
          </div>

          {/* Image Upload */}
          <div className="bg-indigo-50 p-3 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 text-sm mb-3">🖼️ Image du médicament</h3>
            <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-2xl file:border-0 file:bg-blue-50 file:text-blue-600 file:cursor-pointer" />
            {image && <p className="text-xs text-green-600 mt-2">✓ Image sélectionnée: {image.name}</p>}
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1">💾 Enregistrer</button>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Annuler</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
