import { useEffect, useMemo, useState } from "react";
import { parashopAPI } from "../../api/parashop.api";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { safeArray, formatDate } from "../../utils/helpers";
import {
  StatChip,
  Avatar,
  StatusPill,
  ActionBtn,
  DetailStat,
  DetailRow,
  SearchInput,
  FilterPills,
} from "../../components/admin/AdminUI";

const STATUS_FILTERS = [
  { value: "all", label: "Tous" },
  { value: "active", label: "Actifs" },
  { value: "inactive", label: "Inactifs" },
];

const EMPTY_FORM = { name: "", address: "", phone: "", email: "", lat: "", lng: "" };

export default function ParaShopManagement() {
  const toast = useToast();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await parashopAPI.getAll({ all: "true" });
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.parashops)
        ? data.parashops
        : Array.isArray(data?.shops)
        ? data.shops
        : safeArray(data);
      setShops(list);
    } catch (err) {
      console.error("ParaShop load error:", err);
      setShops([]);
      toast.error("Erreur chargement parashops");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setImage(null);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    const [lng, lat] = s.location?.coordinates || [];
    setForm({
      name: s.name || "",
      address: s.address || "",
      phone: s.phone || "",
      email: s.email || "",
      lat: lat || "",
      lng: lng || "",
    });
    setImage(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("address", form.address);
    fd.append("phone", form.phone);
    fd.append("email", form.email);
    if (form.lat && form.lng) {
      fd.append("location[type]", "Point");
      fd.append("location[coordinates][0]", form.lng);
      fd.append("location[coordinates][1]", form.lat);
    }
    if (image) fd.append("image", image);
    try {
      if (editing) await parashopAPI.update(editing._id, fd);
      else await parashopAPI.create(fd);
      toast.success(editing ? "Para shop mis à jour" : "Para shop créé");
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const toggleActive = async (id) => {
    try {
      await parashopAPI.toggleActive(id);
      toast.success("Statut mis à jour");
      load();
    } catch {
      toast.error("Erreur");
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Supprimer le para shop « ${name} » ?`)) return;
    try {
      await parashopAPI.remove(id);
      toast.success("Para shop supprimé");
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const stats = useMemo(() => {
    const active = shops.filter((s) => s.isActive).length;
    return {
      total: shops.length,
      active,
      inactive: shops.length - active,
      withLocation: shops.filter((s) => s.location?.coordinates?.length === 2).length,
    };
  }, [shops]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      const matchesSearch =
        !q ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.address || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q);
      const matchesStatus =
        filter === "all" ||
        (filter === "active" && s.isActive) ||
        (filter === "inactive" && !s.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [shops, search, filter]);

  const filterOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count:
      f.value === "all" ? shops.length : f.value === "active" ? stats.active : stats.inactive,
  }));

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Gestion des Para Shops</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Créez, modifiez et activez/désactivez les parapharmacies du réseau
          </p>
        </div>
      </div>

      {/* STAT CHIPS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatChip label="Total" value={stats.total} color="blue" icon="🧴" />
        <StatChip label="Actifs" value={stats.active} color="emerald" icon="✅" />
        <StatChip label="Inactifs" value={stats.inactive} color="red" icon="🚫" />
        <StatChip label="Géolocalisés" value={stats.withLocation} color="indigo" icon="📍" />
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 mb-5">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom, adresse ou email…"
        />
        <FilterPills value={filter} onChange={setFilter} options={filterOptions} />
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="py-3 px-5 font-semibold">Para Shop</th>
                <th className="py-3 px-4 font-semibold">Adresse</th>
                <th className="py-3 px-4 font-semibold">Contact</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-500">
                    <div className="text-3xl mb-2">🔍</div>
                    Aucun para shop trouvé
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.name} email={s.email} />
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white truncate">{s.name || "—"}</div>
                          <div className="text-xs text-gray-500 truncate">{s.email || "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-gray-600 dark:text-gray-400 max-w-xs truncate">{s.address || "—"}</td>
                    <td className="px-4 text-gray-600 dark:text-gray-400">{s.phone || "—"}</td>
                    <td className="px-4">
                      <StatusPill ok={s.isActive} okLabel="Actif" koLabel="Inactif" />
                    </td>
                    <td className="px-4">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <ActionBtn onClick={() => setSelected(s)} color="blue">Détails</ActionBtn>
                        <ActionBtn onClick={() => openEdit(s)} color="slate">Modifier</ActionBtn>
                        <ActionBtn onClick={() => toggleActive(s._id)} color="amber">
                          {s.isActive ? "Désactiver" : "Activer"}
                        </ActionBtn>
                        <ActionBtn onClick={() => handleDelete(s._id, s.name)} color="red">Supprimer</ActionBtn>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <span>
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""} sur {shops.length}
          </span>
        </div>
      </div>

      {/* DETAILS MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Détails du para shop">
        {selected && (
          <div className="space-y-6 text-gray-900">
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} email={selected.email} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xl truncate">{selected.name || "—"}</div>
                <div className="text-sm text-gray-500 truncate">{selected.email || "—"}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <DetailStat label="Statut" value={selected.isActive ? "Actif" : "Inactif"} tone={selected.isActive ? "emerald" : "red"} />
              <DetailStat label="Téléphone" value={selected.phone || "—"} tone="blue" />
              <DetailStat label="Géoloc." value={selected.location?.coordinates?.length === 2 ? "Oui" : "Non"} tone="indigo" />
            </div>

            <div>
              <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">Informations</div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl divide-y divide-gray-200">
                <DetailRow label="Adresse" value={selected.address || "—"} />
                {selected.location?.coordinates?.length === 2 && (
                  <DetailRow
                    label="Coordonnées"
                    value={`${selected.location.coordinates[1]}, ${selected.location.coordinates[0]}`}
                    mono
                  />
                )}
                {selected.createdAt && <DetailRow label="Créé le" value={formatDate(selected.createdAt)} />}
                <DetailRow label="ID" value={selected._id} mono />
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">Actions</div>
              <div className="flex flex-wrap gap-2">
                <ActionBtn onClick={() => { setSelected(null); openEdit(selected); }} color="slate">Modifier</ActionBtn>
                <ActionBtn onClick={() => toggleActive(selected._id)} color="amber">
                  {selected.isActive ? "Désactiver" : "Activer"}
                </ActionBtn>
                <ActionBtn onClick={() => handleDelete(selected._id, selected.name)} color="red">Supprimer</ActionBtn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CREATE/EDIT MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Modifier le para shop" : "Nouveau para shop"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Nom *">
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </FormField>
          <FormField label="Adresse *">
            <input className="input" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Téléphone">
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </FormField>
            <FormField label="Email">
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Latitude">
              <input className="input" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} />
            </FormField>
            <FormField label="Longitude">
              <input className="input" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Image">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="block w-full text-sm text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </FormField>

          <div className="flex gap-3 pt-2">
            <button type="submit" className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition">
              {editing ? "Enregistrer" : "Créer"}
            </button>
            <button type="button" onClick={() => setModalOpen(false)} className="flex-1 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm transition">
              Annuler
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wide font-semibold text-gray-500 mb-1.5 px-1">{label}</span>
      {children}
    </label>
  );
}
