const ParaOrder  = require("../models/ParaOrder");
const ParaStock  = require("../models/ParaStock");

// ─── Helpers ─────────────────────────────────────────────────────────────────

function pushStatus(order, status, note = "") {
  order.statusHistory.push({ status, changedAt: new Date(), note });
  order.status = status;
}

function canManageShopData(user, paraShopId) {
  if (user.role === "admin") return true;
  return user.role === "parashop_manager" && user.paraShop?.toString() === paraShopId?.toString();
}

// ─── User endpoints ───────────────────────────────────────────────────────────

// POST /api/paraorders
exports.placeOrder = async (req, res) => {
  try {
    const { paraShop, items, deliveryAddress } = req.body;

    console.log("📦 Order request received:");
    console.log("   User:", req.user._id);
    console.log("   ParaShop:", paraShop);
    console.log("   Items:", items);
    console.log("   DeliveryAddress:", deliveryAddress);

    if (!items || items.length === 0)
      return res.status(400).json({ message: "La commande doit contenir au moins un produit" });

    // Validate stock + build items with price snapshot
    let totalPrice = 0;
    const resolvedItems = [];

    for (const item of items) {
      console.log(`\n🔍 Checking stock for product ${item.product} in shop ${paraShop}`);
      
      const stock = await ParaStock.findOne({
        product:  item.product,
        paraShop: paraShop,
      });

      console.log(`   Stock found: ${stock ? "YES" : "NO"}`);
      if (stock) {
        console.log(`   Stock qty: ${stock.quantity}, requested: ${item.quantity}`);
      }

      if (!stock || stock.quantity < item.quantity)
        return res.status(400).json({
          message: `Stock insuffisant pour le produit ${item.product}`,
        });

      if (stock.isExpired)
        return res.status(400).json({
          message: `Le produit ${item.product} est expiré`,
        });

      resolvedItems.push({
        product:  item.product,
        quantity: item.quantity,
        price:    stock.price,
      });
      totalPrice += stock.price * item.quantity;
    }

    console.log(`✅ Creating order with ${resolvedItems.length} items, total: ${totalPrice}`);

    const order = await ParaOrder.create({
      user: req.user._id,
      paraShop,
      items: resolvedItems,
      totalPrice,
      deliveryAddress,
      statusHistory: [{ status: "pending", changedAt: new Date(), note: "Commande créée" }],
    });

    console.log(`✅ Order created:`, order._id);

    res.status(201).json(order);
  } catch (err) {
    console.error("❌ Order error:", err.message);
    res.status(400).json({ message: err.message });
  }
};

// GET /api/paraorders/my
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await ParaOrder.find({ user: req.user._id })
      .populate("paraShop", "name address")
      .populate("items.product", "name brand image category")
      .sort("-createdAt");
    res.json({ count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraorders/track/:id
exports.trackOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findOne({
      _id:  req.params.id,
      user: req.user._id,
    })
      .populate("paraShop", "name address phone")
      .populate("items.product", "name brand image category");
    
    if (!order) return res.status(404).json({ message: "Commande introuvable" });

    const steps = [
      { step: "pending",    label: "Commande passée" },
      { step: "approved",   label: "Approuvée par le parashop" },
      { step: "in_transit", label: "En cours de livraison" },
      { step: "delivered",  label: "Livrée" },
    ];

    const stepOrder = ["pending", "approved", "in_transit", "delivered"];
    const currentIdx = stepOrder.indexOf(order.status);

    const timeline = steps.map((s, i) => {
      const histEntry = order.statusHistory.find((h) => h.status === s.step);
      return {
        step:       s.step,
        label:      s.label,
        completed:  i <= currentIdx,
        timestamp:  histEntry ? histEntry.changedAt : null,
      };
    });

    const labels = {
      pending:    "En attente",
      approved:   "Approuvée",
      refused:    "Refusée",
      in_transit: "En cours de livraison",
      delivered:  "Livrée",
      cancelled:  "Annulée",
    };

    res.json({
      orderId:           order._id,
      currentStatus:     order.status,
      currentLabel:      labels[order.status] || order.status,
      estimatedDelivery: order.estimatedDelivery,
      deliveryAddress:   order.deliveryAddress,
      totalPrice:        order.totalPrice,
      paraShop:          order.paraShop,
      items:             order.items,
      timeline,
      statusHistory:     order.statusHistory,
      createdAt:         order.createdAt,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/paraorders/:id/cancel  [user]
exports.cancelOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findOne({ _id: req.params.id, user: req.user._id }).populate("user paraShop");
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    if (order.status !== "pending")
      return res.status(400).json({ message: "Seules les commandes en attente peuvent être annulées" });

    pushStatus(order, "cancelled", "Annulée par l'utilisateur");
    order.cancelledAt = new Date();
    await order.save();

    // 📡 Emit socket event to notify admin/shop manager
    req.app.io.emit("order:cancelled", {
      _id: order._id,
      orderNumber: order.orderNumber,
      user: order.user.name,
      shop: order.paraShop.name,
      status: "cancelled",
      totalPrice: order.totalPrice,
      cancelledAt: order.cancelledAt
    });

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Manager endpoints ────────────────────────────────────────────────────────

// GET /api/paraorders/parashop
exports.getShopOrders = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { paraShop: req.user.paraShop };
    if (status) filter.status = status;

    const orders = await ParaOrder.find(filter)
      .populate("user", "name email phone")
      .populate("items.product", "name brand category")
      .sort("-createdAt");

    res.json({ count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/paraorders/:id/approve  [manager+]
exports.approveOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    if (!canManageShopData(req.user, order.paraShop))
      return res.status(403).json({ message: "Accès refusé : commande hors de votre parashop" });
    if (order.status !== "pending")
      return res.status(400).json({ message: "La commande n'est plus en attente" });

    // Déduire le stock
    for (const item of order.items) {
      const stock = await ParaStock.findOne({
        product:  item.product,
        paraShop: order.paraShop,
      });
      if (!stock || stock.quantity < item.quantity)
        return res.status(400).json({ message: `Stock insuffisant pour le produit ${item.product}` });
      stock.quantity -= item.quantity;
      await stock.save();
    }

    pushStatus(order, "approved", "Approuvée par le manager");
    order.approvedAt = new Date();
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/paraorders/:id/refuse  [manager+]
exports.refuseOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    if (!canManageShopData(req.user, order.paraShop))
      return res.status(403).json({ message: "Accès refusé : commande hors de votre parashop" });
    if (!["pending"].includes(order.status))
      return res.status(400).json({ message: "Impossible de refuser cette commande" });

    pushStatus(order, "refused", req.body.reason || "");
    order.refusalReason = req.body.reason || "";
    order.refusedAt     = new Date();
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/paraorders/:id/dispatch  [manager+]
exports.dispatchOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    if (!canManageShopData(req.user, order.paraShop))
      return res.status(403).json({ message: "Accès refusé : commande hors de votre parashop" });
    if (order.status !== "approved")
      return res.status(400).json({ message: "La commande doit être approuvée d'abord" });

    pushStatus(order, "in_transit", "Mise en livraison");
    order.inTransitAt = new Date();
    if (req.body.estimatedDelivery)
      order.estimatedDelivery = new Date(req.body.estimatedDelivery);
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/paraorders/:id/deliver  [manager+]
exports.deliverOrder = async (req, res) => {
  try {
    const order = await ParaOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Commande introuvable" });
    if (!canManageShopData(req.user, order.paraShop))
      return res.status(403).json({ message: "Accès refusé : commande hors de votre parashop" });
    if (order.status !== "in_transit")
      return res.status(400).json({ message: "La commande n'est pas en transit" });

    const { receiverName, receiverPhone, nationalId, note } = req.body;
    if (!receiverName || !receiverPhone)
      return res.status(400).json({ message: "receiverName et receiverPhone sont requis pour confirmer la livraison" });

    pushStatus(order, "delivered", "Livraison confirmée");
    order.deliveredAt = new Date();
    order.deliveryConfirmation = {
      receiverName,
      receiverPhone,
      nationalId: nationalId || "",
      note: note || "",
      confirmedBy: req.user._id,
      confirmedAt: new Date(),
    };
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraorders/dashboard  [manager+]
exports.getDashboard = async (req, res) => {
  try {
    const shopFilter = req.user.role === "admin"
      ? (req.query.paraShop ? { paraShop: req.query.paraShop } : {})
      : { paraShop: req.user.paraShop };

    const orders = await ParaOrder.find(shopFilter).select("status totalPrice");

    const stats = {
      totalOrders: orders.length,
      pending: 0,
      approved: 0,
      refused: 0,
      inTransit: 0,
      delivered: 0,
      cancelled: 0,
      totalRevenue: 0,
    };

    orders.forEach((o) => {
      if (o.status === "pending") stats.pending += 1;
      if (o.status === "approved") stats.approved += 1;
      if (o.status === "refused") stats.refused += 1;
      if (o.status === "in_transit") stats.inTransit += 1;
      if (o.status === "delivered") {
        stats.delivered += 1;
        stats.totalRevenue += o.totalPrice;
      }
      if (o.status === "cancelled") stats.cancelled += 1;
    });

    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraorders/customers  [manager+]
// Returns delivered orders with end-user + delivery confirmation entered by manager.
exports.getShopCustomers = async (req, res) => {
  try {
    const shopFilter = req.user.role === "admin"
      ? (req.query.paraShop ? { paraShop: req.query.paraShop } : {})
      : { paraShop: req.user.paraShop };

    const orders = await ParaOrder.find({
      ...shopFilter,
      status: "delivered",
    })
      .populate("user", "name email phone")
      .populate("items.product", "name brand")
      .sort("-deliveredAt");

    const data = orders.map((o) => ({
      orderId: o._id,
      deliveredAt: o.deliveredAt,
      user: o.user,
      deliveryAddress: o.deliveryAddress,
      totalPrice: o.totalPrice,
      items: o.items,
      deliveryConfirmation: o.deliveryConfirmation || null,
    }));

    res.json({ count: data.length, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─── Admin endpoints ──────────────────────────────────────────────────────────

// GET /api/paraorders  [admin]
exports.getAllOrders = async (req, res) => {
  try {
    const { status, paraShop } = req.query;
    const filter = {};
    if (status)   filter.status   = status;
    if (paraShop) filter.paraShop = paraShop;

    const orders = await ParaOrder.find(filter)
      .populate("user",     "name email")
      .populate("paraShop", "name address")
      .populate("items.product", "name brand category")
      .sort("-createdAt");

    res.json({ count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/paraorders/:id  [admin+]
exports.getOne = async (req, res) => {
  try {
    const order = await ParaOrder.findById(req.params.id)
      .populate("user",     "name email phone")
      .populate("paraShop", "name address phone")
      .populate("items.product", "name brand category description");
    if (!order) return res.status(404).json({ message: "Commande introuvable" });

    const isOwner = order.user?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    const isShopManager = canManageShopData(req.user, order.paraShop?._id || order.paraShop);

    if (!isAdmin && !isOwner && !isShopManager)
      return res.status(403).json({ message: "Accès refusé" });

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};