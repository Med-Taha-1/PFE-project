import { useEffect, useState } from "react";
import { adminAPI } from "../../api/admin.api";
import { pharmacyAPI } from "../../api/pharmacy.api";
import Badge from "../../components/common/Badge";
import Modal from "../../components/common/Modal";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { useToast } from "../../hooks/useToast";
import { formatDate } from "../../utils/helpers";

export default function UserManagement() {
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");

  // Pharmacy picker (used when promoting / approving a pharmacist)
  const [pharmacyPicker, setPharmacyPicker] = useState(null); // { userId, role, onPick }
  const [pharmacies, setPharmacies] = useState([]);
  const [pharmaciesLoaded, setPharmaciesLoaded] = useState(false);

  // ─────────────────────────────────────────────
  // LOAD USERS
  // ─────────────────────────────────────────────
  const load = async () => {
    try {
      const { data } = await adminAPI.getAllUsers();

      const list =
        data?.data ||
        data?.users ||
        (Array.isArray(data) ? data : []);

      setUsers(list);
    } catch (err) {
      console.error(err);
      setUsers([]);
      toast.error("Erreur chargement utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ──────────────────────────────
  // PHARMACY LIST (lazy)
  // ──────────────────────────────
  const ensurePharmaciesLoaded = async () => {
    if (pharmaciesLoaded) return;
    try {
      const { data } = await pharmacyAPI.getAll({ limit: 1000 });
      const list = data?.data || data?.pharmacies || (Array.isArray(data) ? data : []);
      setPharmacies(list);
      setPharmaciesLoaded(true);
    } catch (err) {
      console.error(err);
      toast.error("Erreur chargement pharmacies");
    }
  };

  // ──────────────────────────────
  // ROLE ASSIGN
  // ──────────────────────────────
  const assignRole = async (id, role) => {
    // Pharmacist needs a pharmacy — open the picker.
    if (role === "pharmacist") {
      await ensurePharmaciesLoaded();
      setPharmacyPicker({
        userId: id,
        role,
        onPick: async (pharmacyId) => {
          await submitAssignRole(id, { role, pharmacyId });
        },
      });
      return;
    }

    // Parashop manager keeps the simple prompt for now.
    if (role === "parashop_manager") {
      const paraShopId = prompt("Enter paraShop ID:");
      if (!paraShopId) return toast.error("paraShopId requis");
      return submitAssignRole(id, { role, paraShopId: paraShopId.trim() });
    }

    return submitAssignRole(id, { role });
  };

  const submitAssignRole = async (id, payload) => {
    try {
      await adminAPI.assignRole(id, payload);
      toast.success("Rôle mis à jour");
      setPharmacyPicker(null);
      load();
    } catch (err) {
      console.error(err?.response?.data || err);
      toast.error(err?.response?.data?.message || "Erreur rôle");
    }
  };

  // ─────────────────────────────
  // TOGGLE APPROVAL
  // ─────────────────────────────
  const toggleApproval = async (id) => {
    const target = users.find((u) => u._id === id);

    // Approving a pharmacist that has no pharmacy → force the role-assign flow
    // so the admin must pick a pharmacy. This enforces the invariant
    // "every approved pharmacist has a pharmacy".
    if (target && !target.isApproved && target.role === "pharmacist" && !target.pharmacy) {
      toast.error("Choisissez une pharmacie pour ce pharmacien.");
      return assignRole(id, "pharmacist");
    }

    try {
      await adminAPI.toggleApproval(id);
      toast.success("Statut mis à jour");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Erreur statut");
    }
  };

  // ─────────────────────────────────────────────
  // TOGGLE EMAIL VERIFICATION (🔥 NEW FEATURE)
  // ─────────────────────────────────────────────
  const toggleVerification = async (id) => {
    try {
      await adminAPI.forceVerifyUser(id);
      toast.success("Vérification mise à jour");
      load();
    } catch (err) {
      console.error(err);
      toast.error("Erreur vérification");
    }
  };

  // ─────────────────────────────────────────────
  // DELETE USER
  // ─────────────────────────────────────────────
  const deleteUser = async (id) => {
    if (!confirm("Supprimer cet utilisateur ?")) return;

    try {
      await adminAPI.deleteUser(id);
      toast.success("Utilisateur supprimé");
      setSelected(null);
      load();
    } catch {
      toast.error("Erreur suppression");
    }
  };

  // ─────────────────────────────────────────────
  // FILTER + ROLE FILTER
  // ─────────────────────────────────────────────
  const [roleFilter, setRoleFilter] = useState("all");

  const filtered = users.filter((u) => {
    const matchesSearch =
      (u?.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u?.email || "").toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || u?.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Stats for the header chips
  const stats = users.reduce(
    (acc, u) => {
      acc.total += 1;
      if (u?.role === "admin") acc.admin += 1;
      else if (u?.role === "pharmacist") acc.pharmacist += 1;
      else if (u?.role === "parashop_manager") acc.para += 1;
      else acc.patient += 1;
      return acc;
    },
    { total: 0, admin: 0, pharmacist: 0, para: 0, patient: 0 }
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-6 max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Gestion des utilisateurs
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Gérez les comptes, rôles et vérifications
          </p>
        </div>
      </div>

      {/* STAT CHIPS */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        <StatChip label="Total" value={stats.total} color="blue" icon="👥" />
        <StatChip label="Admins" value={stats.admin} color="purple" icon="🛡️" />
        <StatChip label="Pharmaciens" value={stats.pharmacist} color="emerald" icon="💊" />
        <StatChip label="Gérants Para" value={stats.para} color="amber" icon="🧴" />
        <StatChip label="Patients" value={stats.patient} color="slate" icon="👤" />
      </div>

      {/* FILTERS */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <input
            className="input pl-10"
            placeholder="Rechercher par nom ou email..."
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
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">Tous les rôles</option>
          <option value="admin">Admin</option>
          <option value="pharmacist">Pharmacien</option>
          <option value="parashop_manager">Gérant Para</option>
          <option value="user">Patient</option>
        </select>
      </div>

      {/* TABLE CARD */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="py-3 px-5 font-semibold">Utilisateur</th>
                <th className="py-3 px-4 font-semibold">Rôle</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-500">
                    <div className="text-3xl mb-2">🔍</div>
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition"
                  >
                    {/* Name + email + avatar */}
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={u?.name} email={u?.email} />
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 dark:text-white truncate">
                            {u?.name || "—"}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {u?.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4">
                      <Badge status={u?.role} />
                    </td>

                    <td className="px-4">
                      <StatusPill ok={u?.isApproved} okLabel="Actif" koLabel="Suspendu" />
                    </td>

                    <td className="px-4">
                      <StatusPill
                        ok={u?.isVerified}
                        okLabel="Vérifié"
                        koLabel="Non vérifié"
                        okColor="blue"
                      />
                    </td>

                    <td className="px-4">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <ActionBtn onClick={() => setSelected(u)} color="blue">
                          Détails
                        </ActionBtn>
                        <ActionBtn onClick={() => toggleApproval(u._id)} color="amber">
                          {u?.isApproved ? "Suspendre" : "Activer"}
                        </ActionBtn>
                        <ActionBtn onClick={() => toggleVerification(u._id)} color="emerald">
                          {u?.isVerified ? "Dévérifier" : "Vérifier"}
                        </ActionBtn>
                        <ActionBtn onClick={() => deleteUser(u._id)} color="red">
                          Supprimer
                        </ActionBtn>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
          <span>
            {filtered.length} résultat{filtered.length > 1 ? "s" : ""} sur {users.length}
          </span>
        </div>
      </div>

      {/* MODAL */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Détails utilisateur">
        {selected && (
          <div className="space-y-6 text-gray-900">
            {/* Identity */}
            <div className="flex items-center gap-4">
              <Avatar name={selected.name} email={selected.email} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-xl text-gray-900 truncate">
                  {selected.name || "Sans nom"}
                </div>
                <div className="text-sm text-gray-500 truncate">
                  {selected.email}
                </div>
              </div>
            </div>

            {/* Status row */}
            <div className="grid grid-cols-3 gap-3">
              <DetailStat label="Rôle" value={roleLabel(selected.role)} tone="blue" />
              <DetailStat
                label="Compte"
                value={selected.isApproved ? "Actif" : "Suspendu"}
                tone={selected.isApproved ? "emerald" : "red"}
              />
              <DetailStat
                label="Email"
                value={selected.isVerified ? "Vérifié" : "Non vérifié"}
                tone={selected.isVerified ? "emerald" : "gray"}
              />
            </div>

            {/* Info list */}
            <div>
              <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">
                Informations
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl divide-y divide-gray-200">
                <DetailRow label="Inscrit le" value={formatDate(selected.createdAt)} />
                <DetailRow label="Identifiant" value={selected._id} mono />
                {selected.phone && <DetailRow label="Téléphone" value={selected.phone} />}
                {selected.pharmacy && (
                  <DetailRow
                    label="Pharmacie"
                    value={selected.pharmacy?.name || selected.pharmacy}
                  />
                )}
                {selected.paraShop && (
                  <DetailRow
                    label="Para Shop"
                    value={selected.paraShop?.name || selected.paraShop}
                  />
                )}
              </div>
            </div>

            {/* Role changer */}
            <div>
              <label className="block text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">
                Changer le rôle
              </label>
              <select
                className="input"
                value={selected.role}
                onChange={(e) => {
                  const role = e.target.value;
                  assignRole(selected._id, role);
                  setSelected({ ...selected, role });
                }}
              >
                <option value="user">Patient</option>
                <option value="pharmacist">Pharmacien</option>
                <option value="parashop_manager">Gérant Para</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {/* Action buttons */}
            <div>
              <div className="text-xs uppercase tracking-wide font-semibold text-gray-500 mb-2 px-1">
                Actions
              </div>
              <div className="flex flex-wrap gap-2">
                <ActionBtn onClick={() => toggleApproval(selected._id)} color="amber">
                  {selected.isApproved ? "Suspendre" : "Activer"}
                </ActionBtn>
                <ActionBtn onClick={() => toggleVerification(selected._id)} color="emerald">
                  {selected.isVerified ? "Dévérifier" : "Vérifier"}
                </ActionBtn>
                <ActionBtn onClick={() => deleteUser(selected._id)} color="red">
                  Supprimer
                </ActionBtn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* PHARMACY PICKER MODAL */}
      <Modal
        isOpen={!!pharmacyPicker}
        onClose={() => setPharmacyPicker(null)}
        title="Choisir une pharmacie"
      >
        {pharmacyPicker && (
          <PharmacyPicker
            pharmacies={pharmacies}
            onCancel={() => setPharmacyPicker(null)}
            onConfirm={(pharmacyId) => pharmacyPicker.onPick(pharmacyId)}
          />
        )}
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────
// PHARMACY PICKER
// ─────────────────────────────────────────────
function PharmacyPicker({ pharmacies, onCancel, onConfirm }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState("");

  const filtered = (pharmacies || []).filter((p) =>
    (p?.name || "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <input
        type="text"
        placeholder="Rechercher une pharmacie…"
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="max-h-72 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-sm text-gray-500">
            Aucune pharmacie trouvée
          </div>
        ) : (
          filtered.map((p) => (
            <label
              key={p._id}
              className={`flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50 ${
                picked === p._id ? "bg-blue-50" : ""
              }`}
            >
              <input
                type="radio"
                name="pharmacy"
                value={p._id}
                checked={picked === p._id}
                onChange={() => setPicked(p._id)}
              />
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{p.name || "—"}</p>
                <p className="text-xs text-gray-500 truncate">
                  {p.address?.street || p.address || "—"}
                </p>
              </div>
            </label>
          ))
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={!picked}
          onClick={() => onConfirm(picked)}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-2 rounded-lg font-semibold transition"
        >
          Confirmer
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg font-semibold transition"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SMALL UI BUILDING BLOCKS
// ─────────────────────────────────────────────

function roleLabel(role) {
  switch (role) {
    case "admin": return "Admin";
    case "pharmacist": return "Pharmacien";
    case "parashop_manager": return "Gérant Para";
    case "user": return "Patient";
    default: return role || "—";
  }
}

function StatChip({ label, value, color = "blue", icon }) {
  const colors = {
    blue: "from-blue-500/10 to-blue-500/5 text-blue-700 dark:text-blue-300 border-blue-500/20",
    purple: "from-purple-500/10 to-purple-500/5 text-purple-700 dark:text-purple-300 border-purple-500/20",
    emerald: "from-emerald-500/10 to-emerald-500/5 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    amber: "from-amber-500/10 to-amber-500/5 text-amber-700 dark:text-amber-300 border-amber-500/20",
    slate: "from-slate-500/10 to-slate-500/5 text-slate-700 dark:text-slate-300 border-slate-500/20",
  };
  return (
    <div
      className={`bg-gradient-to-br ${colors[color]} border rounded-2xl p-4 flex items-center justify-between`}
    >
      <div>
        <div className="text-xs uppercase tracking-wide opacity-70 font-medium">{label}</div>
        <div className="text-2xl font-bold mt-1">{value}</div>
      </div>
      <div className="text-2xl opacity-80">{icon}</div>
    </div>
  );
}

function Avatar({ name, email, size = "md" }) {
  const seed = (name || email || "?").trim();
  const initials = seed
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  // Deterministic color from string
  const colors = [
    "from-blue-500 to-cyan-400",
    "from-emerald-500 to-teal-400",
    "from-purple-500 to-pink-400",
    "from-amber-500 to-orange-400",
    "from-rose-500 to-red-400",
    "from-indigo-500 to-blue-400",
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  const gradient = colors[Math.abs(hash) % colors.length];
  const sizeClass = size === "lg" ? "h-14 w-14 text-lg" : "h-9 w-9 text-xs";
  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} text-white font-bold flex items-center justify-center shrink-0 shadow-sm`}
    >
      {initials || "?"}
    </div>
  );
}

function StatusPill({ ok, okLabel, koLabel, okColor = "emerald" }) {
  const okClasses =
    okColor === "blue"
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${
        ok ? okClasses : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          ok ? (okColor === "blue" ? "bg-blue-500" : "bg-emerald-500") : "bg-gray-400"
        }`}
      />
      {ok ? okLabel : koLabel}
    </span>
  );
}

function ActionBtn({ children, onClick, color = "blue" }) {
  const colors = {
    blue:
      "bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 dark:border-blue-800",
    amber:
      "bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 dark:border-amber-800",
    emerald:
      "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:hover:bg-emerald-900/50 dark:border-emerald-800",
    red:
      "bg-red-50 text-red-700 hover:bg-red-100 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 dark:border-red-800",
  };
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition whitespace-nowrap ${colors[color]}`}
    >
      {children}
    </button>
  );
}

function DetailStat({ label, value, tone = "blue" }) {
  const tones = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-700",
    amber: "bg-amber-50 border-amber-200 text-amber-700",
    red: "bg-red-50 border-red-200 text-red-700",
    gray: "bg-gray-100 border-gray-200 text-gray-600",
  };
  return (
    <div className={`rounded-xl border px-3 py-3 text-center ${tones[tone]}`}>
      <div className="text-[10px] uppercase tracking-wide font-semibold opacity-70">
        {label}
      </div>
      <div className="text-sm font-bold mt-1 truncate">{value}</div>
    </div>
  );
}

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2.5">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span
        className={`text-sm text-gray-900 font-medium text-right truncate min-w-0 ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}