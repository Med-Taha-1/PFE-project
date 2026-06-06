import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { authAPI } from "../../api/auth.api";
import { useToast } from "../../hooks/useToast";
import { motion, AnimatePresence } from "framer-motion";

export default function Profile() {
  const { user, login } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);

  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const [avatar, setAvatar] = useState(null);

  // PASSWORD
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // mock activity (you can connect backend later)
  const [activity] = useState([
    { text: "Login successful", time: "Now", type: "login" },
    { text: "Profile viewed", time: "Today", type: "view" },
    { text: "Order placed #1023", time: "2 days ago", type: "order" },
  ]);

  useEffect(() => {
    if (!user) return;

    setForm({
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
    });

    // Load avatar as blob URL if user has a profileImage stored in MinIO.
    // Cache-bust with the profileImage path so a newly uploaded image is
    // always fetched (instead of a stale cached response after re-login).
    let revokeUrl = null;
    if (user.profileImage && (user._id || user.id)) {
      authAPI
        .getProfileImage(user._id || user.id, { bust: user.profileImage })
        .then((res) => {
          const url = URL.createObjectURL(res.data);
          revokeUrl = url;
          setAvatar(url);
        })
        .catch(() => setAvatar(null));
    } else {
      setAvatar(null);
    }

    return () => {
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
    };
  }, [user]);

  // ---------------- PROFILE UPDATE ----------------
  const handleSave = async () => {
    setLoading(true);
    try {
      const { data } = await authAPI.updateMe(form);

      const token = localStorage.getItem("token");
      const updatedUser = data?.user || data;

      login(updatedUser, token);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      toast.success("Profil mis à jour");
      setEditOpen(false);
    } catch (err) {
      toast.error("Erreur mise à jour");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- PASSWORD ----------------
  const handlePassword = async (e) => {
    e.preventDefault();

    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.error("Passwords not matching");
    }

    try {
      await authAPI.changePassword(passwords);
      toast.success("Password updated");
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch {
      toast.error("Password error");
    }
  };

  // ---------------- UPLOAD AVATAR ----------------
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("profileImage", file);

    setUploading(true);

    try {
      const { data } = await authAPI.uploadProfileImage(formData);

      const token = localStorage.getItem("token");
      // Merge new profileImage path into existing user (backend returns
      // only { message, profileImage }, NOT a full user object).
      const updatedUser = {
        ...user,
        profileImage: data?.profileImage || data?.user?.profileImage,
      };

      login(updatedUser, token);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      // Show the freshly uploaded image (cache-busted blob URL via API).
      try {
        const res = await authAPI.getProfileImage(
          updatedUser._id || updatedUser.id,
          { bust: Date.now() }
        );
        setAvatar((prev) => {
          if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
          return URL.createObjectURL(res.data);
        });
      } catch {
        // ignore preview failure
      }

      toast.success("Image mise à jour");
    } catch (err) {
      const msg = err?.response?.data?.message || "Upload failed";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">

      {/* WHATSAPP STYLE HEADER */}
      <div className="relative bg-gradient-to-r from-blue-500 to-teal-400 rounded-3xl p-6 text-white shadow-lg">

        <div className="flex items-center gap-5">

          {/* AVATAR */}
          <div className="relative">
            <img
              src={
                avatar ||
                "https://ui-avatars.com/api/?name=" + user?.name
              }
              className="w-24 h-24 rounded-2xl border-4 border-white object-cover"
            />

            <button
              onClick={() => fileRef.current.click()}
              className="absolute bottom-0 right-0 bg-white text-blue-600 p-2 rounded-xl text-xs font-bold shadow"
            >
              📷
            </button>

            <input
              ref={fileRef}
              type="file"
              hidden
              onChange={handleUpload}
            />
          </div>

          {/* INFO */}
          <div>
            <h1 className="text-2xl font-bold">{user?.name}</h1>
            <p className="text-sm opacity-90">{user?.email}</p>
            <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
              {user?.role}
            </span>
          </div>

        </div>
      </div>

      {/* CONTENT GRID */}
      <div className="grid md:grid-cols-3 gap-6 mt-6">

        {/* LEFT - ACTIVITY */}
        <div className="bg-white rounded-2xl border p-5 shadow-sm">
          <h3 className="font-bold mb-4">Activity</h3>

          <div className="space-y-3">
            {activity.map((a, i) => (
              <div key={i} className="text-sm p-2 bg-gray-50 rounded-xl">
                <p className="font-medium">{a.text}</p>
                <p className="text-xs text-gray-400">{a.time}</p>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT MAIN */}
        <div className="md:col-span-2 space-y-6">

          {/* PROFILE CARD */}
          <div className="bg-white border rounded-2xl p-5 shadow-sm">

            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold">Profile</h3>

              <button
                onClick={() => setEditOpen(true)}
                className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm"
              >
                Edit
              </button>
            </div>

            <p className="text-sm text-gray-500">
              Phone: {user?.phone || "-"}
            </p>
            <p className="text-sm text-gray-500">
              Address: {user?.address || "-"}
            </p>

          </div>

          {/* SECURITY */}
          <form
            onSubmit={handlePassword}
            className="bg-white border rounded-2xl p-5 space-y-3"
          >
            <h3 className="font-bold">Security</h3>

            <input
              type="password"
              placeholder="Current password"
              className="input"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, currentPassword: e.target.value })
              }
            />

            <input
              type="password"
              placeholder="New password"
              className="input"
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, newPassword: e.target.value })
              }
            />

            <input
              type="password"
              placeholder="Confirm password"
              className="input"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({
                  ...passwords,
                  confirmPassword: e.target.value,
                })
              }
            />

            <button className="w-full bg-red-500 text-white py-2 rounded-xl">
              Change Password
            </button>
          </form>

        </div>
      </div>

      {/* MODAL EDIT */}
      <AnimatePresence>
        {editOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-white p-6 rounded-2xl w-[400px]"
            >

              <h3 className="font-bold mb-4">Edit Profile</h3>

              <input
                className="input mb-2"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />

              <input
                className="input mb-2"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
              />

              <input
                className="input mb-4"
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
              />

              <button
                onClick={handleSave}
                disabled={loading}
                className="w-full bg-blue-500 text-white py-2 rounded-xl"
              >
                Save
              </button>

              <button
                onClick={() => setEditOpen(false)}
                className="w-full mt-2 text-gray-500"
              >
                Cancel
              </button>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}