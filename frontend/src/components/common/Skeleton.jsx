export default function Skeleton({ className = "" }) {
  return (
    <div
      className={`relative overflow-hidden bg-[#0f172a] rounded-2xl ${className}`}
    >
      <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent" />
    </div>
  );
}