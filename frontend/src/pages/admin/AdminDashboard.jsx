import { useEffect, useState } from "react";
import { adminAPI } from "../../api/admin.api";
import { orderAPI } from "../../api/order.api";
import { pharmacyAPI } from "../../api/pharmacy.api";
import { formatDate, formatPrice } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Modal from "../../components/common/Modal";
import { useToast } from "../../hooks/useToast";

import Badge from "../../components/common/Badge";
import Skeleton from "../../components/common/Skeleton";
import AIInsightsPanel from "../../components/admin/AIInsightsPanel";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔥 SAFE NORMALIZER (fixes all API shape issues)
  const normalize = (res, fallbackKey) => {
    const data = res?.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[fallbackKey])) return data[fallbackKey];
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.orders)) return data.orders;
    if (Array.isArray(data?.users)) return data.users;
    if (Array.isArray(data?.pharmacies)) return data.pharmacies;

    return [];
  };

  useEffect(() => {
    Promise.allSettled([
      adminAPI.getAllUsers(),
      orderAPI.getAllOrders(),
      pharmacyAPI.getAll(),
    ])
      .then((results) => {
        // Handle each result individually
        const usersRes = results[0].status === "fulfilled" ? results[0].value : null;
        const ordersRes = results[1].status === "fulfilled" ? results[1].value : null;
        const pharmRes = results[2].status === "fulfilled" ? results[2].value : null;

        setUsers(usersRes ? normalize(usersRes, "users") : []);
        setOrders(ordersRes ? normalize(ordersRes, "orders") : []);
        setPharmacies(pharmRes ? normalize(pharmRes, "pharmacies") : []);

        // Log any failures
        if (results[0].status === "rejected") console.error("Failed to load users:", results[0].reason);
        if (results[1].status === "rejected") console.error("Failed to load orders:", results[1].reason);
        if (results[2].status === "rejected") console.error("Failed to load pharmacies:", results[2].reason);
      })
      .catch((err) => {
        console.error("Dashboard error:", err);
        setUsers([]);
        setOrders([]);
        setPharmacies([]);
      })
      .finally(() => setLoading(false));
  }, []);

  // 🔥 SAFE DATA (100% crash proof)
  const safeUsers = Array.isArray(users) ? users : [];
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safePharmacies = Array.isArray(pharmacies) ? pharmacies : [];

  const stats = [
    { label: "Users", value: safeUsers.length, color: "#3b82f6" },
    { label: "Pharmacies", value: safePharmacies.length, color: "#10b981" },
    { label: "Orders", value: safeOrders.length, color: "#8b5cf6" },
    {
      label: "Pending",
      value: safeOrders.filter((o) => o?.status === "pending").length,
      color: "#f59e0b",
    },
  ];

  const roleData = [
    { name: "Patients", value: safeUsers.filter((u) => u?.role === "user").length },
    { name: "Pharmacists", value: safeUsers.filter((u) => u?.role === "pharmacist").length },
    { name: "Parashop", value: safeUsers.filter((u) => u?.role === "parashop_manager").length },
    { name: "Admins", value: safeUsers.filter((u) => u?.role === "admin").length },
  ];

  const orderStatusData = [
    { name: "Pending", value: safeOrders.filter((o) => o?.status === "pending").length },
    { name: "Delivered", value: safeOrders.filter((o) => o?.status === "delivered").length },
    { name: "Cancelled", value: safeOrders.filter((o) => o?.status === "cancelled").length },
  ];

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-60 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold">Admin Analytics</h1>
        <p className="text-gray-500">Real-time platform insights</p>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="p-4 rounded-2xl bg-white shadow-sm border"
          >
            <p className="text-gray-500 text-sm">{s.label}</p>
            <p className="text-2xl font-bold" style={{ color: s.color }}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* AI INSIGHTS */}
      <AIInsightsPanel
        users={safeUsers}
        orders={safeOrders}
        pharmacies={safePharmacies}
      />

      {/* CHARTS */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* USERS PIE */}
        <div className="bg-white p-4 rounded-2xl border">
          <h2 className="font-semibold mb-3">Users Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={roleData} dataKey="value" outerRadius={90} label>
                {roleData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* ORDERS BAR */}
        <div className="bg-white p-4 rounded-2xl border">
          <h2 className="font-semibold mb-3">Orders Status</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={orderStatusData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* RECENT ORDERS */}
      <div className="bg-white p-4 rounded-2xl border">
        <h2 className="font-semibold mb-3">Recent Orders</h2>

        <div className="space-y-2">
          {safeOrders.slice(0, 5).map((o) => (
            <div
              key={o?._id}
              className="flex justify-between border-b py-2 text-sm"
            >
              <div>
                <p className="font-medium">{o?.user?.name || "—"}</p>
                <p className="text-gray-400">
                  {formatDate(o?.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span>{formatPrice(o?.totalPrice)}</span>
                <Badge status={o?.status} />
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}