import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { orderAPI } from "../../api/order.api";
import { useToast } from "../../hooks/useToast";
import { useCart } from "../../hooks/useCart";
import { formatPrice } from "../../utils/helpers";

export default function PlaceOrder() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { clearCart } = useCart();
  const { cart = [], pharmacyId } = state || {};
  const [address, setAddress] = useState("");
  const [ordonnance, setOrdonnance] = useState(null);
  const [loading, setLoading] = useState(false);

  const total = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    formData.append("pharmacy", pharmacyId);
    formData.append("deliveryAddress", address);
    formData.append("items", JSON.stringify(
      cart.map((c) => ({ medicament: c.medicamentId, quantity: c.quantity, price: c.price }))
    ));
    formData.append("totalPrice", total);
    if (ordonnance) formData.append("ordonnance", ordonnance);
    try {
      await orderAPI.placeOrder(formData);
      toast.success("Commande passée !");
      
      // Clear cart immediately after successful order
      clearCart();
      
      // Navigate after a brief delay to ensure state updates
      setTimeout(() => {
        navigate("/orders");
      }, 300);
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 w-full min-h-screen relative overflow-hidden" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      
      {/* Floating background elements */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full opacity-10 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="mb-8 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition font-medium text-sm animate-slide-in-down"
        >
          ← Retour au panier
        </button>

        {/* Header */}
        <div className="mb-10 animate-slide-in-down" style={{ animationDelay: "0.1s" }}>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Passer une commande</h1>
          <p className="text-gray-600">Confirmez vos informations pour finaliser votre achat</p>
        </div>

        {/* Order Summary Card */}
        <div className="rounded-3xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm shadow-lg mb-8 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-6 rounded" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            <h2 className="text-xl font-bold text-gray-900">Récapitulatif</h2>
            <span className="ml-auto text-sm font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-700">
              {cart.length} article(s)
            </span>
          </div>

          <div className="space-y-3 mb-6">
            {cart.map((c, idx) => (
              <div 
                key={c.stockId} 
                className="flex justify-between items-center py-3 px-4 rounded-xl border border-gray-100/50 hover:bg-gray-50 transition stagger-item"
                style={{ animationDelay: `${idx * 0.1}s` }}
              >
                <div>
                  <p className="font-medium text-gray-900">{c.name}</p>
                  <p className="text-xs text-gray-500 mt-1">Quantité: {c.quantity}</p>
                </div>
                <p className="text-sm font-bold" style={{ color: "#1a6fa3" }}>
                  {formatPrice(c.price * c.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t-2 border-gray-100">
            <div className="flex justify-between items-center">
              <p className="text-lg font-bold text-gray-900">Total à payer</p>
              <p className="text-3xl font-bold" style={{ color: "#1a6fa3" }}>
                {formatPrice(total)}
              </p>
            </div>
          </div>
        </div>

        {/* Checkout Form */}
        <div className="rounded-3xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm shadow-lg animate-slide-in-up" style={{ animationDelay: "0.3s" }}>
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Delivery Address */}
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">
                📍 Adresse de livraison
              </label>
              <input
                type="text"
                placeholder="Entrez votre adresse complète"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-blue-500 focus:outline-none bg-white/50 text-gray-900 placeholder-gray-400 transition"
              />
            </div>

            {/* Prescription Upload */}
            <div>
              <label className="block text-sm font-bold text-gray-900 mb-3">
                📋 Ordonnance (optionnel)
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setOrdonnance(e.target.files[0])}
                  className="hidden"
                  id="ordonnance-input"
                />
                <label
                  htmlFor="ordonnance-input"
                  className="block w-full px-4 py-4 rounded-xl border-2 border-dashed border-gray-300 hover:border-blue-500 hover:bg-blue-50 transition cursor-pointer text-center"
                >
                  <div className="text-2xl mb-2">📁</div>
                  {ordonnance ? (
                    <div>
                      <p className="text-sm font-medium text-gray-900">{ordonnance.name}</p>
                      <p className="text-xs text-gray-500 mt-1">Cliquez pour changer</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-medium text-gray-900">Cliquez pour importer votre ordonnance</p>
                      <p className="text-xs text-gray-500 mt-1">Image ou PDF acceptés</p>
                    </div>
                  )}
                </label>
              </div>
            </div>

            {/* Trust Badge */}
            <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-start gap-3">
              <span className="text-lg mt-0.5">🔒</span>
              <div>
                <p className="text-sm font-medium text-green-900">Paiement sécurisé</p>
                <p className="text-xs text-green-700 mt-0.5">Vos données sont chiffrées et sécurisées</p>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || !cart.length || !address}
              className="w-full py-4 rounded-xl text-white font-bold text-base hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ 
                background: !loading && cart.length && address ? "linear-gradient(135deg, #1a6fa3, #0e9e8e)" : "linear-gradient(135deg, #d1d5db, #9ca3af)"
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Traitement en cours...
                </span>
              ) : (
                "✓ Confirmer la commande"
              )}
            </button>

            {/* Alternative Action */}
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-bold text-base hover:bg-gray-50 transition"
            >
              Retour au panier
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}