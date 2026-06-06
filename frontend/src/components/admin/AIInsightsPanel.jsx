import { analyzeSystem } from "../../utils/adminAI";

export default function AIInsightsPanel({ users, orders, pharmacies }) {
  const ai = analyzeSystem({ users, orders, pharmacies });

  return (
    <div className="relative overflow-hidden rounded-2xl p-5 border border-white/10 bg-gradient-to-r from-[#0f172a] to-[#111827] text-white shadow-xl">

      {/* glow background */}
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,#22d3ee,transparent_40%)]" />

      <div className="relative">

        <h2 className="text-sm font-bold text-cyan-400 mb-2">
          🧠 AI SYSTEM MONITOR
        </h2>

        <div className="text-xs space-y-1 text-gray-300">
          {ai.insights.map((i, idx) => (
            <p key={idx}>• {i}</p>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between">

          <span className={`text-xs px-2 py-1 rounded-lg font-bold
            ${ai.status === "stable" && "bg-green-500/20 text-green-400"}
            ${ai.status === "warning" && "bg-yellow-500/20 text-yellow-400"}
            ${ai.status === "critical" && "bg-red-500/20 text-red-400"}
          `}>
            {ai.status.toUpperCase()}
          </span>

          <span className="text-xs text-gray-400">
            Risk: {ai.riskScore}%
          </span>

        </div>
      </div>
    </div>
  );
}