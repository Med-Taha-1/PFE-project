const Order = require("../models/Order");
const Stock = require("../models/Stock");
const Medicament = require("../models/Medicament");
const { getFile, deleteFile, uploadFile } = require("../utils/minioService");
const { sendMinIOFileAsDownload } = require("../utils/minioDownloadHelper");
const path = require("path");

// ─────────────────────────────────────────────
// USER
// ─────────────────────────────────────────────

// POST /api/orders
exports.placeOrder = async (req, res) => {
  try {
    let { pharmacy, items, deliveryAddress } = req.body;

    // 🔴 FIX: Parse items if it's a JSON string (from FormData)
    if (typeof items === "string") {
      try {
        items = JSON.parse(items);
      } catch (parseErr) {
        return res.status(400).json({ message: "Invalid items format. Must be JSON array." });
      }
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order must have at least one item." });
    }

    let totalPrice = 0;
    let requiresPrescription = false;
    const enrichedItems = [];

    // ✅ VALIDATE ALL DATA FIRST
    for (const item of items) {
      // Populate medicament info for validation
      const stock = await Stock.findOne({
        medicament: item.medicament,
        pharmacy
      }).populate("medicament", "name requiresPrescription");

      if (!stock) {
        return res.status(404).json({
          message: `Medicament ${item.medicament} not found in this pharmacy.`
        });
      }

      if (stock.quantity < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${stock.medicament.name}". Available: ${stock.quantity}.`
        });
      }

      // ✅ CORRIGÉ: accéder à medicament via populate
      if (stock.medicament && stock.medicament.requiresPrescription) {
        requiresPrescription = true;
      }

      enrichedItems.push({
        medicament: item.medicament,
        quantity: item.quantity,
        price: stock.price
      });

      totalPrice += stock.price * item.quantity;
    }

    if (requiresPrescription && !req.file) {
      return res.status(400).json({
        message: "One or more items require a prescription. Please upload your ordonnance."
      });
    }

    // ✅ Create order FIRST
    const orderData = {
      user: req.user._id,
      pharmacy,
      items: enrichedItems,
      totalPrice: Math.round(totalPrice * 1000) / 1000,
      deliveryAddress,
      status: "pending",
      statusHistory: [{ status: "pending", note: "Order placed by user", changedAt: new Date() }]
    };

    let order;
    try {
      order = await Order.create(orderData);
    } catch (dbErr) {
      console.error("Order creation error:", dbErr);
      return res.status(500).json({ message: "Failed to create order: " + dbErr.message });
    }

    // 🔔 EMIT SOCKET EVENT FOR NEW ORDER
    if (req.app.io) {
      req.app.io.emit("order:created", {
        _id: order._id,
        orderNumber: order._id.toString().slice(-6),
        customerName: req.user.name || req.user.email,
        status: order.status,
        totalPrice: order.totalPrice,
        createdAt: order.createdAt
      });
    }

    // 🚨 CRITICAL FIX: DECREMENT STOCK FOR EACH ITEM IN ORDER
    try {
      for (const item of enrichedItems) {
        await Stock.findOneAndUpdate(
          { medicament: item.medicament, pharmacy },
          { $inc: { quantity: -item.quantity } },
          { new: true }
        );
      }
    } catch (stockErr) {
      console.error("Stock decrement error:", stockErr);
      // Delete the order if stock update fails to maintain consistency
      await Order.findByIdAndDelete(order._id);
      return res.status(500).json({ message: "Failed to update stock: " + stockErr.message });
    }

    // ✅ Upload PDF if exists
    if (req.file) {
      try {
        const ext = path.extname(req.file.originalname).toLowerCase();
        const filename = `ordonnance-${req.user._id}-${Date.now()}${ext}`;
        const objectName = `ordonnances/${filename}`;

        await uploadFile(
          process.env.MINIO_BUCKET_NAME,
          objectName,
          req.file.buffer,
          req.file.size,
          req.file.mimetype
        );

        // ✅ CORRIGÉ: store as string path
        order.ordonnance = objectName;
        await order.save();
      } catch (uploadErr) {
        console.error("PDF upload error:", uploadErr);
        return res.status(500).json({
          message: "Order created but ordonnance upload failed. Please upload it later.",
          orderId: order._id
        });
      }
    }

    await order.populate("pharmacy", "name address phone");
    await order.populate("items.medicament", "name requiresPrescription dosage");

    res.status(201).json(order);
  } catch (err) {
    console.error("placeOrder error:", err);
    res.status(500).json({ message: err.message });
  }
};

// GET /api/orders/my
exports.getMyOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .populate("pharmacy", "name address phone")
      .populate("items.medicament", "name image dosage")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Order.countDocuments(filter);
    res.json({ total, page: Number(page), data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/orders/track/:id
exports.trackOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("pharmacy", "name address phone")
      .populate("items.medicament", "name dosage image")
      .select(
        "status statusHistory totalPrice deliveryAddress estimatedDelivery " +
        "approvedAt refusedAt inTransitAt deliveredAt cancelledAt refusalReason " +
        "ordonnance createdAt pharmacy items user"
      );

    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    // User can only track their own orders
    if (req.user.role === "user" && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    const allSteps = ["pending", "approved", "in_transit", "delivered"];
    const timeline = allSteps.map((step) => {
      const historyEntry = order.statusHistory.find((h) => h.status === step);
      return {
        step,
        label: stepLabel(step),
        completed: !!historyEntry,
        timestamp: historyEntry?.changedAt || null,
        note: historyEntry?.note || null
      };
    });

    res.json({
      orderId: order._id,
      currentStatus: order.status,
      currentLabel: stepLabel(order.status),
      isRefused: order.status === "refused",
      isCancelled: order.status === "cancelled",
      refusalReason: order.refusalReason,
      estimatedDelivery: order.estimatedDelivery,
      deliveryAddress: order.deliveryAddress,
      totalPrice: order.totalPrice,
      pharmacy: order.pharmacy,
      items: order.items,
      hasOrdonnance: !!order.ordonnance,
      timeline,
      statusHistory: order.statusHistory,
      createdAt: order.createdAt
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/orders/:id
exports.getOne = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email phone")
      .populate("pharmacy", "name address phone")
      .populate("items.medicament", "name requiresPrescription dosage image");

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (req.user.role === "user" && order.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (req.user.role === "pharmacist" && order.pharmacy._id.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/orders/:id/cancel
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user pharmacy");
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        message: `Cannot cancel an order with status "${order.status}".`
      });
    }

    order.pushStatus("cancelled", "Cancelled by user");
    order.cancelledAt = new Date();
    await order.save();

    // 📡 Emit socket event to notify admin/pharmacist
    req.app.io.emit("order:cancelled", {
      _id: order._id,
      orderNumber: order.orderNumber,
      user: order.user.name,
      pharmacy: order.pharmacy.name,
      status: "cancelled",
      totalPrice: order.totalPrice,
      cancelledAt: order.cancelledAt
    });

    res.json({ message: "Order cancelled.", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// PHARMACIST
// ─────────────────────────────────────────────

// GET /api/orders/pharmacy
exports.getPharmacyOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = { pharmacy: req.user.pharmacy };
    if (status) filter.status = status;

    const orders = await Order.find(filter)
      .populate("user", "name email phone")
      .populate("items.medicament", "name requiresPrescription dosage")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Order.countDocuments(filter);
    res.json({ total, page: Number(page), data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/orders/:id/approve
exports.approveOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      "items.medicament", "name requiresPrescription"
    );

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.pharmacy.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        message: `Cannot approve an order with status "${order.status}".`
      });
    }

    // ✅ CORRIGÉ: vérifier ordonnance
    const needsOrdonnance = order.items.some((i) => i.medicament && i.medicament.requiresPrescription);
    if (needsOrdonnance && !order.ordonnance) {
      return res.status(400).json({
        message: "This order requires an ordonnance but none was uploaded."
      });
    }

    // Deduct stock
    for (const item of order.items) {
      const stock = await Stock.findOne({
        medicament: item.medicament._id,
        pharmacy: order.pharmacy
      });

      if (!stock || stock.quantity < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${item.medicament.name}".`
        });
      }

      stock.quantity -= item.quantity;
      await stock.save();
    }

    order.pushStatus("approved", "Approved by pharmacist");
    order.approvedAt = new Date();
    await order.save();

    // 🔔 EMIT SOCKET EVENT FOR ORDER STATUS CHANGE
    if (req.app.io) {
      req.app.io.emit("order:status-changed", {
        _id: order._id,
        orderNumber: order._id.toString().slice(-6),
        status: "approved",
        updatedAt: order.updatedAt
      });
    }

    res.json({ message: "Order approved. Stock updated.", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/orders/:id/refuse
exports.refuseOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.pharmacy.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        message: `Cannot refuse an order with status "${order.status}".`
      });
    }

    order.pushStatus("refused", reason || "Refused by pharmacist");
    order.refusedAt = new Date();
    order.refusalReason = reason || null;
    await order.save();

    // 🔔 EMIT SOCKET EVENT FOR ORDER STATUS CHANGE
    if (req.app.io) {
      req.app.io.emit("order:status-changed", {
        _id: order._id,
        orderNumber: order._id.toString().slice(-6),
        status: "refused",
        updatedAt: order.updatedAt
      });
    }

    res.json({ message: "Order refused.", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/orders/:id/dispatch
exports.dispatchOrder = async (req, res) => {
  try {
    const { estimatedDelivery } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.pharmacy.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (order.status !== "approved") {
      return res.status(400).json({
        message: `Can only dispatch an approved order. Current: "${order.status}".`
      });
    }

    order.pushStatus("in_transit", "Out for delivery");
    order.inTransitAt = new Date();
    if (estimatedDelivery) order.estimatedDelivery = new Date(estimatedDelivery);
    await order.save();

    // 🔔 EMIT SOCKET EVENT FOR ORDER STATUS CHANGE
    if (req.app.io) {
      req.app.io.emit("order:status-changed", {
        _id: order._id,
        orderNumber: order._id.toString().slice(-6),
        status: "in_transit",
        updatedAt: order.updatedAt
      });
    }

    res.json({ message: "Order is now in transit.", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PATCH /api/orders/:id/deliver
exports.deliverOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ message: "Order not found." });

    if (order.pharmacy.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (order.status !== "in_transit") {
      return res.status(400).json({
        message: `Can only deliver an order in transit. Current: "${order.status}".`
      });
    }

    order.pushStatus("delivered", "Delivered successfully");
    order.deliveredAt = new Date();
    await order.save();

    // 🔔 EMIT SOCKET EVENT FOR ORDER STATUS CHANGE
    if (req.app.io) {
      req.app.io.emit("order:status-changed", {
        _id: order._id,
        orderNumber: order._id.toString().slice(-6),
        status: "delivered",
        updatedAt: order.updatedAt
      });
    }

    res.json({ message: "Order marked as delivered.", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────

// GET /api/orders
exports.getAllOrders = async (req, res) => {
  try {
    const { status, pharmacy, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (pharmacy) filter.pharmacy = pharmacy;

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .populate("pharmacy", "name address")
      .populate("items.medicament", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Order.countDocuments(filter);
    res.json({ total, page: Number(page), data: orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/orders/:id/ordonnance/download
exports.downloadOrdonnance = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || !order.ordonnance) {
      return res.status(404).json({ message: "Ordonnance not found." });
    }

    // Check access
    if (req.user.role === "user" && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }
    if (req.user.role === "pharmacist" && order.pharmacy.toString() !== req.user.pharmacy.toString()) {
      return res.status(403).json({ message: "Access denied." });
    }

    const stream = await getFile(process.env.MINIO_BUCKET_NAME, order.ordonnance);
    
    const ext = order.ordonnance.split(".").pop().toLowerCase();
    const mimeTypes = {
      pdf: "application/pdf",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif"
    };
    const mimeType = mimeTypes[ext] || "application/octet-stream";
    
    sendMinIOFileAsDownload(res, stream, `ordonnance-${order._id}.${ext}`, mimeType);
  } catch (err) {
    console.error("downloadOrdonnance error:", err);
    res.status(500).json({ message: err.message });
  }
};

// ─────────────────────────────────────────────
// HELPER
// ─────────────────────────────────────────────
function stepLabel(status) {
  const labels = {
    pending:    "Order placed",
    approved:   "Approved by pharmacy",
    in_transit: "Out for delivery",
    delivered:  "Delivered",
    refused:    "Refused by pharmacy",
    cancelled:  "Cancelled"
  };
  return labels[status] || status;
}