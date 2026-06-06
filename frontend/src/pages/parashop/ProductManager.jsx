import { useEffect, useState } from "react";
import { paraProductAPI } from "../../api/paraProduct.api";
import { paraStockAPI } from "../../api/paraStock.api";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { useAuth } from "../../context/AuthContext";

const CATEGORIES = ["Cosmétique","Complément alimentaire","Hygiène","Bébé & Maternité","Matériel médical","Bien-être","Solaire","Capillaire","Vétérinaire","Autre"];

export default function ProductManager() {
  const toast = useToast();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", category: "Cosmétique", description: "", brand: "", usage: "", price: "", quantity: "" });
  const [image, setImage] = useState(null);

  const load = () => {
    setLoading(true);
    paraProductAPI.getAll()
      .then(({ data }) => setProducts(data.data || data.products || data || []))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", category: "Cosmétique", description: "", brand: "", usage: "", price: "", quantity: "" });
    setImage(null);
    setModalOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, category: p.category, description: p.description || "", brand: p.brand || "", usage: p.usage || "", price: "", quantity: "" });
    setImage(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("category", form.category);
    fd.append("description", form.description);
    fd.append("brand", form.brand);
    fd.append("usage", form.usage);
    if (image) fd.append("image", image);
    try {
      let productId;
      if (editing) {
        await paraProductAPI.update(editing._id, fd);
        productId = editing._id;
      } else {
        const res = await paraProductAPI.create(fd);
        productId = res.data._id;
      }
      // If price/quantity provided and user is parashop_manager, update stock
      if (user?.paraShop && (form.price || form.quantity)) {
        try {
          await paraStockAPI.createOrUpdate({
            product: productId,
            paraShop: user.paraShop,
            price: parseFloat(form.price) || 0,
            quantity: parseInt(form.quantity) || 0,
          });
        } catch (stockErr) {
          console.warn("Stock update error:", stockErr);
        }
      }
      toast.success(editing ? "Mis à jour" : "Créé avec succès");
      setModalOpen(false);
      load();
    } catch (err) { toast.error(err.response?.data?.message || "Erreur"); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce produit ?")) return;
    try {
      await paraProductAPI.remove(id);
      toast.success("Supprimé");
      load();
    } catch (err) { toast.error(err.response?.data?.message || "Erreur"); }
  };

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase()) ||
    (p.brand || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">📦 Mes Produits</h1>
          <p className="text-sm text-gray-500 mt-1">Gérez votre catalogue produits parapharmaceutiques</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Ajouter un produit</button>
      </div>

      <input type="text" className="input max-w-sm mb-6" placeholder="🔍 Rechercher par nom, catégorie, marque..." value={search} onChange={e => setSearch(e.target.value)} />

      {loading ? <LoadingSpinner /> : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.length === 0 ? (
            <div className="col-span-3 text-center py-16 text-gray-400">
              <div className="text-5xl mb-3">📦</div>
              <p className="text-lg">Aucun produit trouvé</p>
              <button onClick={openCreate} className="mt-4 text-sm text-blue-600 hover:underline font-semibold">Ajouter votre premier produit</button>
            </div>
          ) : filtered.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-lg transition-all hover:-translate-y-1">
              <img
                src={paraProductAPI.getImage(p._id, p)}
                alt={p.name}
                className="h-40 w-full object-cover rounded-xl mb-4 bg-gray-50"
                onError={(e) => { e.target.style.display = "none"; }}
              />
              <span className="text-xs font-semibold px-3 py-1 rounded-full inline-block mb-2" style={{ background: "#fde8d8", color: "#9a3412" }}>{p.category}</span>
              <h3 className="font-bold text-gray-900 mt-1 text-sm">{p.name}</h3>
              {p.brand && <p className="text-xs text-gray-500 mt-1">🏭 {p.brand}</p>}
              {p.description && <p className="text-xs text-gray-400 mt-2 line-clamp-2">{p.description}</p>}
              <div className="flex gap-2 mt-4">
                <button onClick={() => openEdit(p)} className="btn-secondary text-xs flex-1 py-2">✏️ Modifier</button>
                <button onClick={() => handleDelete(p._id)} className="text-xs px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 flex-1 font-medium">🗑️ Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Enhanced Modal with Color-Coded Sections */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Modifier le produit" : "Nouveau produit"} size="lg">
        <form onSubmit={handleSave} className="space-y-5">
          {/* Blue Section - Info de base */}
          <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-5">
            <h4 className="font-bold text-blue-900 mb-3">📝 Informations de base</h4>
            <div>
              <label className="label">Nom du produit *</label>
              <input type="text" className="input" placeholder="Ex: Crème hydratante" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="label">Catégorie *</label>
                <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Marque</label>
                <input type="text" className="input" placeholder="Ex: Bioderma" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Green Section - Description */}
          <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-5">
            <h4 className="font-bold text-green-900 mb-3">📄 Description</h4>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={2} placeholder="Décrivez les caractéristiques du produit..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="mt-4">
              <label className="label">Mode d'emploi</label>
              <textarea className="input" rows={2} placeholder="Comment utiliser ce produit..." value={form.usage} onChange={(e) => setForm({ ...form, usage: e.target.value })} />
            </div>
          </div>

          {/* Yellow Section - Prix et Stock */}
          <div className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-5">
            <h4 className="font-bold text-yellow-900 mb-3">💰 Prix et Stock</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Prix (TND) *</label>
                <input type="number" step="0.001" min="0" className="input" placeholder="0.000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
              </div>
              <div>
                <label className="label">Quantité en stock</label>
                <input type="number" min="0" className="input" placeholder="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
            </div>
          </div>

          {/* Purple Section - Image */}
          <div className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-5">
            <h4 className="font-bold text-purple-900 mb-3">🖼️ Image produit</h4>
            <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-purple-100 file:text-purple-700 file:cursor-pointer hover:file:bg-purple-200" />
            {image && <p className="text-xs text-purple-700 mt-2">✅ {image.name}</p>}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button type="submit" className="btn-primary flex-1 py-3">✅ {editing ? "Mettre à jour" : "Créer le produit"}</button>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1 py-3">Annuler</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
