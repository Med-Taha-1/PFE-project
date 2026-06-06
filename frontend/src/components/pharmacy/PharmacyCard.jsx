import { Link } from "react-router-dom";

export default function PharmacyCard({ pharmacy }) {
  const isOpen = pharmacy.isOpen ?? true;
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 hover:shadow-md transition-all hover:-translate-y-0.5">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'linear-gradient(135deg,#d4f0e8,#a8e4d0)'}}>
            <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm leading-tight">{pharmacy.name}</h3>
            <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[160px]">{pharmacy.address}</p>
          </div>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${isOpen ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
          {isOpen ? "Ouvert" : "Fermé"}
        </span>
      </div>
      {pharmacy.phone && (
        <p className="text-xs text-gray-500 mb-3 flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
          {pharmacy.phone}
        </p>
      )}
      <Link to={`/pharmacies/${pharmacy._id}`} className="btn-primary text-xs w-full justify-center">
        Voir les stocks
      </Link>
    </div>
  );
}
