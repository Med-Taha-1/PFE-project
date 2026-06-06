export default function LoadingSpinner({ text = "Chargement..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-10 h-10 rounded-full border-4 border-gray-100 border-t-blue-500 animate-spin"/>
      <p className="text-sm text-gray-400 font-medium">{text}</p>
    </div>
  );
}
