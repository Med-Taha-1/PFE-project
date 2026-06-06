import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../hooks/useCart";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { paraOrderAPI } from "../../api/paraOrder.api";
import { orderAPI } from "../../api/order.api";
import { medicamentAPI } from "../../api/medicament.api";
import { paraProductAPI } from "../../api/paraProduct.api";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { formatPrice } from "../../utils/helpers";

export default function Panier() {
  // Animation styles
  const animationStyles = `
    @keyframes shipSail {
      0% {
        transform: translateX(-100%);
        opacity: 0;
      }
      10% {
        opacity: 1;
      }
      90% {
        opacity: 1;
      }
      100% {
        transform: translateX(calc(100% + 20px));
        opacity: 0;
      }
    }

    @keyframes shipBounce {
      0%, 100% {
        transform: translateY(0);
      }
      50% {
        transform: translateY(-10px);
      }
    }

    .ship-btn {
      appearance: none;
      border: 0;
      background: linear-gradient(135deg, #1a6fa3, #0e9e8e);
      position: relative;
      height: 56px;
      width: 100%;
      padding: 0;
      outline: none;
      cursor: pointer;
      border-radius: 12px;
      font-weight: bold;
      font-size: 16px;
      color: white;
      transition: all 0.3s ease;
      overflow: hidden;
    }

    .ship-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(26, 111, 163, 0.3);
    }

    .ship-btn:active:not(:disabled) {
      transform: translateY(0);
    }

    .ship-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .ship-btn-content {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 100%;
      width: 100%;
    }

    .ship-animation {
      position: absolute;
      top: 50%;
      left: -40px;
      width: 40px;
      height: 24px;
      transform: translateY(-50%);
      animation: shipSail 5s ease-in-out;
      font-size: 24px;
      z-index: 1;
    }

    .ship-icon {
      display: inline-block;
      animation: shipBounce 0.8s ease-in-out infinite;
    }
  `;
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { cartItems, removeFromCart, updateQuantity, clearCart, getCartTotal } = useCart();

  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);
  const [showShipAnimation, setShowShipAnimation] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [showSummary, setShowSummary] = useState(true);
  const [ordonnanceFile, setOrdonnanceFile] = useState(null);

  // Auto-detect location using geolocation API
  const handleAutoDetectLocation = () => {
    toast.dismiss();

    if (!navigator.geolocation) {
      toast.error("Géolocalisation non supportée par votre navigateur");
      return;
    }

    setDetectingLocation(true);
    let settled = false;

    const finish = () => {
      if (settled) return true;
      settled = true;
      setDetectingLocation(false);
      return false;
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (finish()) return;
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          if (!response.ok) throw new Error("Reverse geocoding failed");
          const data = await response.json();
          const fullAddress = data.address?.road
            ? `${data.address.road}, ${data.address.city || data.address.town || ''}, ${data.address.postcode || ''}`
            : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          setAddress(fullAddress);
        } catch (err) {
          console.error("Reverse geocoding error:", err);
          setAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
        toast.success("Localisation détectée avec succès !");
      },
      (error) => {
        if (finish()) return;
        console.error("Geolocation error:", error);
        let errorMsg = "Impossible de détecter votre localisation";
        if (error.code === 1) {
          errorMsg = "Permission refusée. Veuillez autoriser l'accès à votre localisation.";
        } else if (error.code === 2) {
          errorMsg = "Localisation indisponible. Veuillez entrer votre adresse manuellement.";
        } else if (error.code === 3) {
          errorMsg = "Délai d'attente dépassé. Veuillez réessayer.";
        }
        toast.error(errorMsg);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex-1 w-full min-h-screen flex items-center justify-center relative" style={{
        background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
      }}>
        <div className="absolute top-20 left-5 w-72 h-72 rounded-full opacity-8 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
        
        <div className="relative z-10 rounded-3xl border-2 border-gray-100/50 bg-white/80 backdrop-blur-sm p-10 text-center max-w-md animate-slide-in-up">
          <div className="text-7xl mb-4 animate-float-medium">🛒</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Panier vide</h2>
          <p className="text-gray-600 mb-6">Aucun produit dans votre panier pour le moment</p>
          <button
            onClick={() => navigate("/pharmacies")}
            className="btn-modern w-full py-3 rounded-xl bg-gradient-primary text-white font-bold text-lg hover:shadow-lg transition"
          >
            Découvrir les pharmacies
          </button>
        </div>
      </div>
    );
  }

  // Group items by order type
  const paraShopItems = cartItems.filter((item) => item.orderType === "parashop");
  const pharmacyItems = cartItems.filter((item) => item.orderType === "pharmacy");

  // Does any pharmacy item require a prescription?
  const requiresOrdonnance = pharmacyItems.some(
    (it) => it.product?.requiresPrescription === true
  );

  const handlePlaceOrder = async () => {
    if (!address.trim()) {
      toast.error("Veuillez entrer une adresse de livraison");
      return;
    }

    if (requiresOrdonnance && !ordonnanceFile) {
      toast.error("Un ou plusieurs médicaments nécessitent une ordonnance. Veuillez la téléverser (PDF).");
      return;
    }

    setPlacing(true);
    setShowShipAnimation(true);
    
    try {
      // Place para shop orders
      for (const item of paraShopItems) {
        const paraShopId = typeof item.stock.paraShop === "string" 
          ? item.stock.paraShop 
          : item.stock.paraShop?._id;

        if (!paraShopId) {
          throw new Error("ID de para shop manquant");
        }

        const orderData = {
          paraShop: paraShopId,
          items: [
            {
              product: item.product._id,
              quantity: item.quantity,
            },
          ],
          deliveryAddress: address,
          customerNote: note.trim() || null,
        };
        await paraOrderAPI.placeOrder(orderData);
      }

      // Place pharmacy orders (multipart so we can attach the ordonnance PDF)
      for (const item of pharmacyItems) {
        const pharmacyId = typeof item.stock.pharmacy === "string"
          ? item.stock.pharmacy
          : item.stock.pharmacy?._id;

        if (!pharmacyId) {
          throw new Error("ID de pharmacie manquant");
        }

        const fd = new FormData();
        fd.append("pharmacy", pharmacyId);
        fd.append(
          "items",
          JSON.stringify([
            { medicament: item.product._id, quantity: item.quantity },
          ])
        );
        fd.append("deliveryAddress", address);
        if (note.trim()) fd.append("customerNote", note.trim());
        // Only attach the PDF for the items that actually need it
        if (item.product?.requiresPrescription && ordonnanceFile) {
          fd.append("ordonnance", ordonnanceFile);
        }

        await orderAPI.placeOrder(fd);
      }

      toast.success("Commande(s) passée(s) avec succès!");
      clearCart();
      
      // Wait for animation to complete (5 seconds) before navigating
      setTimeout(() => {
        navigate("/orders");
      }, 5000);
      
    } catch (err) {
      console.error("Order error:", err);
      toast.error(err.response?.data?.message || "Erreur lors du placement de la commande");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="flex-1 w-full min-h-screen relative" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      {/* Floating background */}
      <div className="absolute top-20 left-5 w-72 h-72 rounded-full opacity-8 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute -bottom-10 right-5 w-96 h-96 rounded-full opacity-8 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="mb-10 animate-slide-in-down">
          <div className="flex items-center gap-3 mb-3">
            <div className="px-4 py-1.5 rounded-full text-xs font-bold tracking-wider" style={{ 
              background: "linear-gradient(135deg, #e8f4f8 0%, #f0faf8 100%)",
              color: "#0e6f5c"
            }}>
              🛒 MON PANIER
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-2 text-gray-900">
            Récapitulatif de votre commande
          </h1>
          <p className="text-gray-600 text-lg">
            {cartItems.length} article{cartItems.length > 1 ? 's' : ''} dans votre panier
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-5">
            
            {/* Para Shop Items */}
            {paraShopItems.length > 0 && (
              <div className="rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm card-product">
                <div className="flex items-center gap-2 mb-5">
                  <span className="text-2xl">💊</span>
                  <h2 className="text-xl font-bold text-gray-900">Para-Pharmacie</h2>
                  <span className="ml-auto text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {paraShopItems.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {paraShopItems.map((item, idx) => (
                    <CartItemRow
                      key={`parashop-${item.product._id}`}
                      item={item}
                      onUpdateQuantity={(qty) =>
                        updateQuantity(item.product._id, "parashop", qty)
                      }
                      onRemove={() => removeFromCart(item.product._id, "parashop")}
                      idx={idx}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Pharmacy Items */}
            {pharmacyItems.length > 0 && (
              <div className="rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm card-product">
                <div className="flex items-center gap-2 mb-5">
                  <span className="text-2xl">🏥</span>
                  <h2 className="text-xl font-bold text-gray-900">Pharmacie</h2>
                  <span className="ml-auto text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {pharmacyItems.length}
                  </span>
                </div>
                <div className="space-y-4">
                  {pharmacyItems.map((item, idx) => (
                    <CartItemRow
                      key={`pharmacy-${item.product._id}`}
                      item={item}
                      onUpdateQuantity={(qty) =>
                        updateQuantity(item.product._id, "pharmacy", qty)
                      }
                      onRemove={() => removeFromCart(item.product._id, "pharmacy")}
                      idx={idx}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Checkout Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border-2 border-gray-100/50 p-6 bg-white/80 backdrop-blur-sm card-product">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <span>📋</span> Résumé
              </h3>

              {/* Address Input */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-bold text-gray-700 flex items-center gap-2 flex-1">
                    <span>📍</span> Adresse de livraison
                  </label>
                  <button
                    onClick={handleAutoDetectLocation}
                    disabled={detectingLocation || placing}
                    className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white text-xs font-bold rounded-lg transition"
                  >
                    {detectingLocation ? "🔍 Détection..." : "📡 Auto"}
                  </button>
                </div>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Entrez votre adresse complète ou cliquez sur 'Auto'..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-gradient-primary focus:ring-2 focus:ring-blue-200 transition resize-none"
                  rows="3"
                />
              </div>

              {/* Order Note */}
              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                  <span>📝</span> Note de commande (optionnel)
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 500))}
                  placeholder="Ajoutez une note pour le livreur ou le commerçant (max 500 caractères)..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-gradient-primary focus:ring-2 focus:ring-blue-200 transition resize-none"
                  rows="2"
                />
                <p className="text-xs text-gray-500 mt-1">{note.length}/500</p>
              </div>

              {/* Ordonnance Upload (only when at least one med requires it) */}
              {requiresOrdonnance && (
                <div className="mb-6 p-4 rounded-xl border-2 border-amber-200 bg-amber-50">
                  <label className="block text-sm font-bold text-amber-900 mb-2 flex items-center gap-2">
                    <span>💊</span> Ordonnance requise
                  </label>
                  <p className="text-xs text-amber-800 mb-3">
                    Un ou plusieurs médicaments de votre panier nécessitent une ordonnance.
                    Veuillez téléverser une copie au format <strong>PDF</strong> (max 10 Mo).
                  </p>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.type !== "application/pdf") {
                        toast.error("Le fichier doit être un PDF.");
                        e.target.value = "";
                        return;
                      }
                      if (file && file.size > 10 * 1024 * 1024) {
                        toast.error("Le PDF dépasse 10 Mo.");
                        e.target.value = "";
                        return;
                      }
                      setOrdonnanceFile(file);
                    }}
                    className="block w-full text-xs text-gray-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-200 file:text-amber-900 hover:file:bg-amber-300 cursor-pointer"
                  />
                  {ordonnanceFile && (
                    <div className="mt-2 flex items-center justify-between text-xs text-amber-900 bg-white rounded-lg px-3 py-2 border border-amber-200">
                      <span className="truncate">📎 {ordonnanceFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setOrdonnanceFile(null)}
                        className="ml-2 text-red-600 hover:underline"
                      >
                        Retirer
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Order Summary */}
              <div className="space-y-3 mb-6 pb-6 border-b-2 border-gray-200">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Sous-total</span>
                  <span className="font-semibold">{formatPrice(getCartTotal())}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Frais de livraison</span>
                  <span className="font-semibold text-green-600">Gratuit</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Taxes</span>
                  <span className="font-semibold">Incluses</span>
                </div>
              </div>

              {/* Total */}
              <div className="mb-6">
                <div className="bg-gradient-light rounded-xl p-4 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-semibold">Total à payer</span>
                    <span className="text-3xl font-black bg-gradient-primary bg-clip-text text-transparent">
                      {formatPrice(getCartTotal())}
                    </span>
                  </div>
                </div>
              </div>

              {/* Checkout Button */}
              <style>{animationStyles}</style>
              <button
                onClick={handlePlaceOrder}
                disabled={placing || !address.trim() || (requiresOrdonnance && !ordonnanceFile)}
                className="ship-btn"
              >
                {showShipAnimation && (
                  <div className="ship-animation">🚢</div>
                )}
                <div className="ship-btn-content">
                  {placing ? (
                    <>
                      <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      <span>Traitement...</span>
                    </>
                  ) : (
                    <>
                      <span className="ship-icon">📦</span>
                      <span>Passer la commande</span>
                    </>
                  )}
                </div>
              </button>

              {/* Continue Shopping */}
              <button
                onClick={() => navigate("/pharmacies")}
                className="w-full py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-bold hover:border-gray-300 hover:bg-gray-50 transition"
              >
                Continuer les achats
              </button>

              {/* Trust badge */}
              <div className="mt-6 pt-4 border-t-2 border-gray-200">
                <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-1">
                  <span>🔒</span> Paiement sécurisé
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CartItemRow({ item, onUpdateQuantity, onRemove, idx }) {
  const [qty, setQty] = useState(item.quantity);

  const handleQtyChange = (newQty) => {
    if (newQty > 0) {
      setQty(newQty);
      onUpdateQuantity(newQty);
    }
  };

  const placeholderImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect fill='%23f0f0f0' width='80' height='80'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='%23999' text-anchor='middle' dy='.3em'%3E💊%3C/text%3E%3C/svg%3E";

  // `item.product.image` is just the MinIO object key (e.g. "medicaments/abc.jpg"),
  // NOT a fetchable URL. The catalog pages build the real URL via the matching
  // API helper — we must do the same here, picking the helper based on which
  // side of the marketplace this item came from.
  const imageUrl = item.product?.image
    ? item.orderType === "pharmacy"
      ? medicamentAPI.getImage(item.product._id, item.product)
      : paraProductAPI.getImage(item.product._id, item.product)
    : placeholderImage;

  return (
    <div 
      className="flex gap-4 pb-4 border-b border-gray-100 last:border-b-0 last:pb-0 stagger-item group hover:bg-gradient-light/50 p-3 rounded-lg transition"
      style={{ animationDelay: `${idx * 0.08}s` }}
    >
      {/* Product Image */}
      <div className="w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-gradient-light border-2 border-gray-100 group-hover:border-gray-300 transition product-image">
        <img
          src={imageUrl}
          alt={item.product.name}
          onError={(e) => {
            e.target.src = placeholderImage;
          }}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Product Details */}
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-gray-900 truncate">{item.product.name}</h4>
        <p className="text-sm text-gray-600 truncate">{item.product.brand || 'Marque'}</p>
        <p className="text-sm text-gradient-primary font-bold mt-1">
          {formatPrice(item.stock.price)} /unité
        </p>
      </div>

      {/* Quantity & Actions */}
      <div className="flex flex-col items-end gap-3">
        <div className="flex items-center gap-2 bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => handleQtyChange(Math.max(1, qty - 1))}
            className="px-2 py-1 text-sm text-gray-600 hover:text-gray-900 hover:bg-white rounded transition"
          >
            −
          </button>
          <span className="w-6 text-center text-sm font-bold text-gray-900">{qty}</span>
          <button
            onClick={() => handleQtyChange(qty + 1)}
            className="px-2 py-1 text-sm text-gray-600 hover:text-gray-900 hover:bg-white rounded transition"
          >
            +
          </button>
        </div>
        
        <button
          onClick={onRemove}
          className="text-xs text-red-500 hover:text-red-700 font-bold hover:bg-red-50 px-2 py-1 rounded transition"
        >
          ✕ Supprimer
        </button>
      </div>
    </div>
  );
}
