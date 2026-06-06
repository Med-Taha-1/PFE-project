export const analyzeSystem = ({ users = [], orders = [], pharmacies = [] }) => {
  const totalUsers = users.length;
  const totalOrders = orders.length;

  const cancelled = orders.filter(o => o?.status === "cancelled").length;
  const pending = orders.filter(o => o?.status === "pending").length;
  const delivered = orders.filter(o => o?.status === "delivered").length;

  const inactivePharmacies = pharmacies.filter(p => !p?.isActive).length;

  // 🔥 SMART RISK SCORE (normalized SaaS formula)
  const cancellationRate = totalOrders ? cancelled / totalOrders : 0;
  const pendingRate = totalOrders ? pending / totalOrders : 0;
  const inactiveRate = pharmacies.length ? inactivePharmacies / pharmacies.length : 0;

  const riskScore = Math.min(
    100,
    Math.round(
      cancellationRate * 50 +
      pendingRate * 30 +
      inactiveRate * 20
    )
  );

  // 🧠 SYSTEM STATUS
  let status = "stable";
  if (riskScore > 40) status = "warning";
  if (riskScore > 70) status = "critical";

  // 📊 INSIGHTS ENGINE (more SaaS-like)
  const insights = [
    `👥 Users: ${totalUsers}`,
    `📦 Orders: ${totalOrders}`,
    `✅ Delivered: ${delivered}`,
    `⏳ Pending load: ${pending}`,
    `❌ Cancellation rate: ${(cancellationRate * 100).toFixed(1)}%`,
    inactivePharmacies > 0
      ? `⚠️ ${inactivePharmacies} inactive pharmacies detected`
      : "🏥 Pharmacy network is healthy",
  ];

  // 💡 SMART RECOMMENDATION ENGINE
  const recommendations = [];

  if (pendingRate > 0.3) {
    recommendations.push("⚡ Optimize order processing workflow");
  }

  if (cancellationRate > 0.2) {
    recommendations.push("📉 Investigate high cancellation causes");
  }

  if (inactivePharmacies > 2) {
    recommendations.push("🏥 Reactivate or replace inactive pharmacies");
  }

  if (recommendations.length === 0) {
    recommendations.push("🚀 System performance is optimal");
  }

  return {
    status,
    riskScore,
    insights,
    recommendations,
  };
};