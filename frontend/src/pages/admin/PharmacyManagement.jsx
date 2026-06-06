import { useEffect, useMemo, useState } from "react";
import { pharmacyAPI } from "../../api/pharmacy.api";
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
  { value: "all", label: "Toutes" },
  { value: "active", label: "Actives" },
  { value: "inactive", label: "Inactives" },
];

const EMPTY_FORM = { name: "", address: "", phone: "", email: "", lat: "", lng: "" };

export default function PharmacyManagement() {
  const toast = useToast();
  const [pharmacies, setPharmacies] = useState([]);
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
      const { data } = await pharmacyAPI.getAll({ limit: 1000 });
      setPharmacies(safeArray(data));
    } catch (err) {
      console.error("Pharmacy load error:", err);
      setPharmacies([]);
      toast.error("Erreur chargement pharmacies");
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

  const openEdit = (p) => {
    setEditing(p);
    const [lng, lat] = p.location?.coordinates || [];
    setForm({
      name: p.name || "",
      address: p.address || "",
      phone: p.phone || "",
      email: p.email || "",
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
      if (editing) {
        await pharmacyAPI.update(editing._id, fd);
        toast.success("Pharmacie mise à jour");
      } else {
        await pharmacyAPI.create(fd);
        toast.success("Pharmacie créée");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    }
  };

  const toggleActive = async (id) => {
    try {
      await pharmacyAPI.toggleActive(id);
      toast.success("Statut mis à jour");
      load();
    } catch {
      toast.error("Erreur");
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Supprimer la pharmacie « ${name} » ?`)) return;
    try {
      await pharmacyAPI.remove(id);
      toast.success("Pharmacie supprimée");
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur suppression");
    }
  };

  const stats = useMemo(() => {
    const active = pharmacies.filter((p) => p.isActive).length;
    return {
      total: pharmacies.length,
      active,
      inactive: pharmacies.length - active,
      withLocation: pharmacies.filter((p) => p.location?.coordinates?.length === 2).length,
    };
  }, [pharmacies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pharmacies.filter((p) => {
      const matchesSearch =
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.address || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q);
      const matchesStatus =
        filter === "all" ||
        (filter === "active" && p.isActive) ||
        (filter === "inactive" && !p.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [pharmacies, search, filter]);

  const filterOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count:
      f.value === "all"
        ? pharmacies.length
        : f.value === "active"
        ? stats.active
        : stats.inactive,
  }));

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Gestion des pharmacies</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Créez, modifiez et activez/désactivez les pharmacies du réseau
          </p>
        </div>
      </div>

      {/* STAT CHIPS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatChip label="Total" value={stats.total} color="blue" icon="💊" />
        <StatChip label="Actives" value={stats.active} color="emerald" icon="✅" />
        <StatChip label="Inactives" value={stats.inactive} color="red" icon="🚫" />
        <StatChip label="Géolocalisées" value={stats.withLocation} color="indigo" icon="📍" />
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
                <th className="py-3 px-5 font-semibold">Pharmacie</th>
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
                    Aucune pharmacie trouvée
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={p.name} email={p.email} />
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white truncate">{p.name || "—"}</div>
                          <div className="text-xs text-gray-500 truncate">{p.email || "—"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 text-gray-600 dark:text-gray-400 max-w-xs truncate">{p.address || "—"}</td>
                    <td className="px-4 text-gray-600 dark:text-gray-400">{p.phone || "—"}</td>
                    <td className="px-4">
                      <StatusPill ok={p.isActive} okLabel="Active" koLabel="Inactive" />
                    </td>
                    <td className="px-4">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <ActionBtn onClick={() => setSelected(p)} color="blue">Détails</ActionBtn>
                        <ActionBtn onClick={() => openEdit(p)} color="slate">Modifier</ActionBtn>
                        <ActionBtn onClick={() => toggleActive(p._id)} color="amber">
                          {p.isActive ? "Désactiver" : "Activer"}
                        </ActionBtn>
                        <ActionBtn onClick={() => handleDelete(p._id, p.name)} color="red">Supprimer</ActionBtn>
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
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""} sur {pharmacies.length}
          </span>
        </div>
      </div>

      {/* DETAILS MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Détails de la pharmacie">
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
              <DetailStat label="Statut" value={selected.isActive ? "Active" : "Inactive"} tone={selected.isActive ? "emerald" : "red"} />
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
                {selected.createdAt && <DetailRow label="Créée le" value={formatDate(selected.createdAt)} />}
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
        title={editing ? "Modifier la pharmacie" : "Nouvelle pharmacie"}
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
