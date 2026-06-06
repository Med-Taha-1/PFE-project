import { useState } from "react";
import { Link } from "react-router-dom";
import Badge from "../common/Badge";
import Modal from "../common/Modal";
import { formatDate, formatPrice } from "../../utils/helpers";

export default function OrderCard({ order, onCancel, type = "pharmacy" }) {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await onCancel(order._id);
      setShowCancelModal(false);
    } catch (err) {
      console.error("Cancel error:", err);
    } finally {
      setCancelling(false);
    }
  };

  const canCancel = order.status === "pending" && onCancel;
  const displayName = type === "pharmacy" ? order.pharmacy?.name : order.paraShop?.name;

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-md transition-all">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Commande</p>
            <p className="font-bold text-gray-900 text-sm">#{order._id?.slice(-8).toUpperCase()}</p>
          </div>
          <Badge status={order.status}/>
        </div>
        <div className="space-y-1.5 mb-4">
          <p className="text-sm text-gray-600 flex justify-between">
            <span className="text-gray-400">{type === "pharmacy" ? "Pharmacie" : "Para Shop"}</span>
            <span className="font-medium">{displayName || "—"}</span>
          </p>
          <p className="text-sm text-gray-600 flex justify-between">
            <span className="text-gray-400">Date</span>
            <span className="font-medium">{formatDate(order.createdAt)}</span>
          </p>
          <p className="text-sm flex justify-between">
            <span className="text-gray-400">Total</span>
            <span className="font-bold text-gray-900">{formatPrice(order.totalPrice)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/orders/track/${order._id}`} className="btn-primary text-xs flex-1 justify-center">
            Suivre
          </Link>
          {canCancel && (
            <button
              onClick={() => setShowCancelModal(true)}
              className="text-xs px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-medium transition-colors"
            >
              Annuler
            </button>
          )}
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <Modal isOpen={showCancelModal} onClose={() => !cancelling && setShowCancelModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm mx-auto">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Annuler la commande?</h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir annuler cette commande? Cette action ne peut pas être annulée.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                disabled={cancelling}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-medium disabled:opacity-50"
              >
                Non, garder
              </button>
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium disabled:opacity-50"
              >
                {cancelling ? "Annulation..." : "Oui, annuler"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
