import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center">
        <div className="text-8xl mb-6">🏥</div>
        <h1 className="text-5xl font-bold text-gray-900 mb-2">404</h1>
        <p className="text-gray-500 mb-8">Page introuvable</p>
        <Link to="/" className="btn-primary">Retour à l'accueil</Link>
      </div>
    </div>
  );
}
