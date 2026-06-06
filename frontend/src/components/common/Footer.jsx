import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100 mt-auto">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-xs sm:text-sm text-gray-500">
            <span className="font-semibold text-gray-700">Liens rapides</span>
            <div className="flex flex-wrap gap-3 sm:gap-4">
              <Link to="/" className="hover:text-gray-900 transition-colors">Accueil</Link>
              <Link to="/pharmacies" className="hover:text-gray-900 transition-colors">Pharmacies</Link>
              <Link to="/parashops" className="hover:text-gray-900 transition-colors">Para Shop</Link>
              <Link to="/orders" className="hover:text-gray-900 transition-colors">Commandes</Link>
              <Link to="/login" className="hover:text-gray-900 transition-colors">Compte</Link>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 whitespace-nowrap">
            © {new Date().getFullYear()} PharmaConnect. Tous droits réservés.
          </p>
        </div>
      </div>
    </footer>
  );
}
