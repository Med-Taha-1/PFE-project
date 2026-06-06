import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import { pharmacyAPI } from "../../api/pharmacy.api";
import { parashopAPI } from "../../api/parashop.api";
import { useToast } from "../../hooks/useToast";

/**
 * ShopProfileEditor
 *
 * Single modal used by both the pharmacist dashboard and the parashop manager
 * dashboard to let the owner edit their public-facing shop profile (name,
 * address, phone) and upload a cover photo that patients see on the public
 * detail page (/pharmacie/:id or /parashop/:id).
 *
 * The backend already accepts a multipart payload on PUT /pharmacies/me/pharmacy
 * and PUT /parashops/me — we just send it.
 */
export default function ShopProfileEditor({ isOpen, onClose, shop, kind, onSaved }) {
  const toast = useToast();
  const isPharmacy = kind === "pharmacy";

  const [form, setForm] = useState({ name: "", address: "", phone: "" });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [saving, setSaving] = useState(false);

  // Sync local form whenever a new shop is loaded (or modal re-opens).
  useEffect(() => {
    if (!isOpen) return;
    setForm({
      name: shop?.name || "",
      address: shop?.address || "",
      phone: shop?.phone || "",
    });
    setImageFile(null);
    setImagePreview(null);
  }, [isOpen, shop]);

  // Build a preview URL when the user picks a new file. Revoke it on unmount /
  // when a new file replaces the old one — otherwise we leak object URLs.
  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const existingImageUrl = shop?._id && shop?.image
    ? isPharmacy
      ? pharmacyAPI.getImage(shop._id, shop)
      : parashopAPI.getImage(shop._id, shop)
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.address.trim()) {
      toast.error("Nom et adresse sont obligatoires");
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      fd.append("address", form.address.trim());
      fd.append("phone", form.phone.trim());
      if (imageFile) fd.append("image", imageFile);

      const { data } = isPharmacy
        ? await pharmacyAPI.updateMyPharmacy(fd)
        : await parashopAPI.updateMyShop(fd);

      toast.success("✅ Profil mis à jour");
      // Pass the fresh shop back so the dashboard can update its header.
      onSaved?.(data?.pharmacy || data?.shop || data);
      onClose?.();
    } catch (err) {
      console.error("Shop profile save error:", err);
      toast.error(err.response?.data?.message || "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const accent = isPharmacy ? "#1a6fa3" : "#f97316";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isPharmacy ? "🏥 Modifier ma pharmacie" : "🏪 Modifier mon parashop"}
    >
      <form onSubmit={handleSubmit} className="space-y-5 max-h-[70vh] overflow-y-auto pr-2">
        {/* Image picker with live preview + fallback to current saved photo */}
        <div className="flex flex-col items-center gap-3">
          <div
            className="h-32 w-32 rounded-2xl overflow-hidden border-2 shadow-sm flex items-center justify-center"
            style={{ borderColor: accent + "33", background: "#f5f8fb" }}
          >
            {imagePreview ? (
              <img src={imagePreview} alt="Aperçu" className="h-full w-full object-cover" />
            ) : existingImageUrl ? (
              <img
                src={existingImageUrl}
                alt={shop?.name || ""}
                className="h-full w-full object-cover"
                onError={(e) => { e.currentTarget.style.display = "none"; }}
              />
            ) : (
              <span className="text-5xl">{isPharmacy ? "🏥" : "🏪"}</span>
            )}
          </div>

          <label
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white cursor-pointer transition shadow-sm hover:shadow"
            style={{ background: accent }}
          >
            {imageFile ? "Changer la photo" : "📸 Choisir une photo"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </label>
          {imageFile && (
            <p className="text-xs text-gray-500 truncate max-w-full">
              {imageFile.name} ({Math.round(imageFile.size / 1024)} Ko)
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Nom *
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
            style={{ '--tw-ring-color': accent }}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Adresse *
          </label>
          <input
            type="text"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Téléphone
          </label>
          <input
            type="tel"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
            placeholder="+216 XX XXX XXX"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>

        <div className="flex gap-3 pt-3 border-t">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 px-6 py-3 text-white rounded-xl font-semibold shadow-md disabled:opacity-60"
            style={{ background: accent }}
          >
            {saving ? "Enregistrement…" : "✅ Enregistrer"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-xl font-semibold"
          >
            Annuler
          </button>
        </div>
      </form>
    </Modal>
  );
}
