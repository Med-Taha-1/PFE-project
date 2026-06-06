import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { orderAPI } from "../../api/order.api";
import { paraOrderAPI } from "../../api/paraOrder.api";
import OrderTimeline from "../../components/orders/OrderTimeline";
import Badge from "../../components/common/Badge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import { formatPrice, formatDate } from "../../utils/helpers";

export default function TrackOrder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        console.log("🔍 Fetching order:", id);
        
        // Try pharmacy order first
        try {
          console.log("📦 Trying pharmacy order API...");
          const { data } = await orderAPI.trackOrder(id, { suppressErrorLog: true });
          console.log("✅ Pharmacy order found");
          
          // Normalize pharmacy order response
          const normalizedOrder = {
            ...data,
            _id: data.orderId,
            status: data.currentStatus,
            label: data.currentLabel,
          };
          setOrder(normalizedOrder);
          return;
        } catch (pharmacyErr) {
          // If pharmacy order fails with 404, try para order
          if (pharmacyErr.response?.status === 404) {
            console.log("❌ Pharmacy order not found, trying para order...");
            try {
              console.log("📦 Trying para order API...");
              const { data } = await paraOrderAPI.trackOrder(id);
              console.log("✅ Para order found");
              
              // Normalize para order response
              const normalizedOrder = {
                ...data,
                _id: data.orderId,
                status: data.currentStatus,
                label: data.currentLabel,
              };
              setOrder(normalizedOrder);
              return;
            } catch (paraErr) {
              console.error("❌ Para order also not found:", paraErr.message);
              throw paraErr;
            }
          }
          throw pharmacyErr;
        }
      } catch (err) {
        console.error("❌ Track order error:", err.message);
        setOrder(null);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);

  if (loading) return <LoadingSpinner fullScreen />;

  if (!order) {
    return (
      <div className="flex-1 w-full min-h-screen relative overflow-hidden flex items-center justify-center" style={{
        background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
      }}>
        <div className="absolute top-10 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
        <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full opacity-10 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />
        
        <div className="relative z-10 rounded-3xl border-2 border-gray-100/50 p-8 text-center max-w-md bg-white/80 backdrop-blur-sm shadow-lg">
          <div className="text-6xl mb-4 animate-float-medium">🔍</div>
          <p className="text-lg font-bold text-gray-900 mb-2">Commande introuvable</p>
          <p className="text-gray-600 text-sm mb-6">Cette commande n'existe pas ou a été supprimée.</p>
          <button 
            onClick={() => navigate("/orders")} 
            className="w-full py-3 rounded-xl text-white font-bold text-sm hover:shadow-lg transition"
            style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }}
          >
            Retour à mes commandes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full min-h-screen relative overflow-hidden" style={{
      background: "linear-gradient(135deg, #f5f8fb 0%, #f0faf8 50%, #fafbfc 100%)"
    }}>
      
      {/* Floating background elements */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full opacity-10 blur-3xl drift-left" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
      <div className="absolute bottom-20 right-10 w-80 h-80 rounded-full opacity-10 blur-3xl drift-right" style={{ background: "linear-gradient(135deg, #0e9e8e, #1a6fa3)" }} />

      <div className="relative z-10 max-w-3xl mx-auto px-4 py-8">
        
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="mb-8 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition font-medium text-sm animate-slide-in-down"
        >
          ← Retour à mes commandes
        </button>

        {/* Header */}
        <div className="mb-8 animate-slide-in-down" style={{ animationDelay: "0.1s" }}>
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <p className="text-xs text-gray-500 font-medium">COMMANDE</p>
              <h1 className="text-4xl font-bold text-gray-900 mt-1">
                #{order._id?.slice(-8).toUpperCase()}
              </h1>
            </div>
            <Badge status={order.status} />
          </div>
          <p className="text-gray-600">Passée le {formatDate(order.createdAt)}</p>
        </div>

        {/* Order Info Cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-8 animate-slide-in-up" style={{ animationDelay: "0.2s" }}>
          {/* Delivery Address Card */}
          <div className="rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm card-product">
            <p className="text-xs text-gray-500 font-medium mb-2">📍 Adresse de livraison</p>
            <p className="text-sm font-semibold text-gray-900">{order.deliveryAddress}</p>
          </div>

          {/* Total Price Card */}
          <div className="rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm card-product">
            <p className="text-xs text-gray-500 font-medium mb-2">💰 Montant total</p>
            <p className="text-2xl font-bold" style={{ color: "#1a6fa3" }}>
              {formatPrice(order.totalPrice)}
            </p>
          </div>

          {/* Estimated Delivery Card */}
          {order.estimatedDelivery && (
            <div className="rounded-2xl border-2 border-gray-100/50 p-5 bg-white/80 backdrop-blur-sm card-product">
              <p className="text-xs text-gray-500 font-medium mb-2">🚚 Livraison estimée</p>
              <p className="text-sm font-semibold text-green-600">{formatDate(order.estimatedDelivery)}</p>
            </div>
          )}
        </div>

        {/* Timeline Section */}
        <div className="rounded-3xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm shadow-lg mb-8 animate-slide-in-up" style={{ animationDelay: "0.3s" }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-6 rounded" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            <h2 className="text-xl font-bold text-gray-900">Historique de suivi</h2>
          </div>
          <OrderTimeline statusHistory={order.statusHistory} />
        </div>

        {/* Items Section */}
        <div className="rounded-3xl border-2 border-gray-100/50 p-8 bg-white/80 backdrop-blur-sm shadow-lg mb-8 animate-slide-in-up" style={{ animationDelay: "0.4s" }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-6 rounded" style={{ background: "linear-gradient(135deg, #1a6fa3, #0e9e8e)" }} />
            <h2 className="text-xl font-bold text-gray-900">Articles commandés</h2>
            <span className="ml-auto text-sm font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-700">
              {order.items?.length || 0}
            </span>
          </div>
          <div className="space-y-3">
            {order.items?.map((item, i) => (
              <div 
                key={i} 
                className="flex justify-between items-center py-4 px-4 rounded-xl border border-gray-100/50 hover:bg-gray-50 transition stagger-item"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div>
                  <p className="font-semibold text-gray-900">{item.medicament?.name}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Quantité: <span className="font-medium text-gray-700">{item.quantity}</span>
                  </p>
                </div>
                <p className="text-lg font-bold" style={{ color: "#1a6fa3" }}>
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        {order.status === "pending" && (
          <div className="animate-slide-in-up" style={{ animationDelay: "0.5s" }}>
            <button
              onClick={async () => {
                if (confirm("Êtes-vous sûr de vouloir annuler cette commande ?")) {
                  try {
                    await orderAPI.cancelOrder(order._id);
                    window.location.reload();
                  } catch (err) {
                    alert("Impossible d'annuler la commande");
                  }
                }
              }}
              className="w-full py-3 rounded-xl text-white font-bold text-sm hover:shadow-lg transition border-2"
              style={{ background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", borderColor: "#fecaca" }}
            >
              ✕ Annuler la commande
            </button>
          </div>
        )}
      </div>
    </div>
  );
}