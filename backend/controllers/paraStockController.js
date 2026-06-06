const ParaStock = require("../models/ParaStock");

// ⚠️ DO NOT REMOVE `image`, `description`, `brand`, `usage` from this
// projection. The parashop manager UI shows the product thumbnail and details
// by reading `stock.product.image` etc. — dropping them makes the image
// disappear for every stocked row. Keep this list in sync with the UI.
const PRODUCT_FIELDS = "name category brand image description usage updatedAt";

/**
 * Permission check
 */
function canManageStock(user, paraShopId) {
  if (user.role === "admin") return true;

  return (
    user.role === "parashop_manager" &&
    user.paraShop?.toString() === paraShopId?.toString()
  );
}

/**
 * GET STOCKS BY SHOP
 * GET /api/parastock/parashop/:paraShopId
 */
exports.getByShop = async (req, res) => {
  try {
    const { available } = req.query;
    const paraShopId = req.params.paraShopId;

    const stocks = await ParaStock.find({
      paraShop: paraShopId,
    }).populate("product", PRODUCT_FIELDS);

    let data = stocks;

    if (available === "true") {
      data = stocks.filter((s) => s.isAvailable && !s.isExpired);
    }

    const response = {
      count: data.length,
      data,
    };
    
    res.json(response);
  } catch (err) {
    console.error("❌ getByShop error:", err);
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET ALERTS
 */
exports.getAlerts = async (req, res) => {
  try {
    const { paraShopId } = req.params;
    
    if (!paraShopId) {
      return res.status(400).json({ message: "paraShopId manquant" });
    }

    const stocks = await ParaStock.find({
      paraShop: paraShopId,
    }).populate("product", PRODUCT_FIELDS);

    const alerts = stocks
      .filter((s) => s.isLowStock || s.isExpired)
      .map((s) => ({
        stockId: s._id,
        product: s.product,
        quantity: s.quantity,
        isLowStock: s.isLowStock,
        isExpired: s.isExpired,
        expiryDate: s.expiryDate,
      }));

    res.json({
      count: alerts.length,
      data: alerts,
    });
  } catch (err) {
    console.error("getAlerts error:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

/**
 * CREATE STOCK
 * POST /api/parastock
 */
exports.create = async (req, res) => {
  try {
    const {
      product,
      quantity,
      price,
      paraShop,
      expiryDate,
      lowStockThreshold,
    } = req.body;

    // ✅ AUTO-POPULATE PARASHOP FOR MANAGERS
    let finalParaShop = paraShop;
    if (req.user.role === "parashop_manager" && req.user.paraShop) {
      finalParaShop = req.user.paraShop;
    }

    // ✅ VALIDATION
    if (!product || !finalParaShop) {
      return res.status(400).json({
        message: "product et paraShop sont obligatoires",
      });
    }

    // 🔥 CREATE WITH PROPER LINK
    const stock = await ParaStock.create({
      product,
      quantity: quantity || 0,
      price,
      paraShop: finalParaShop,
      expiryDate,
      lowStockThreshold,
    });

    await stock.populate("product", PRODUCT_FIELDS);
    res.status(201).json(stock);
  } catch (err) {
    console.error("❌ Stock creation error:", err.message);
    
    if (err.code === 11000) {
      console.warn("⚠️ Duplicate key error - product already in this shop");
      return res.status(400).json({
        message: "Ce produit existe déjà dans ce parashop",
      });
    }

    console.error("   Full error:", err);
    res.status(400).json({ message: err.message });
  }
};

/**
 * UPDATE QUANTITY
 */
exports.updateQuantity = async (req, res) => {
  try {
    const { change } = req.body;

    if (change === undefined) {
      return res.status(400).json({
        message: "Le champ 'change' est requis",
      });
    }

    const stock = await ParaStock.findById(req.params.id);
    if (!stock) {
      return res.status(404).json({ message: "Stock introuvable" });
    }

    if (!canManageStock(req.user, stock.paraShop)) {
      return res.status(403).json({
        message: "Accès refusé",
      });
    }

    const newQty = stock.quantity + parseInt(change);

    if (newQty < 0) {
      return res.status(400).json({
        message: "Stock insuffisant",
      });
    }

    stock.quantity = newQty;
    await stock.save();

    res.json({
      stock,
      alert: stock.isLowStock
        ? `Low stock: ${stock.quantity} left`
        : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * UPDATE STOCK
 */
exports.update = async (req, res) => {
  try {
    const allowed = ["price", "quantity", "lowStockThreshold", "expiryDate"];
    const updates = {};

    allowed.forEach((k) => {
      if (req.body[k] !== undefined) {
        updates[k] = req.body[k];
      }
    });

    const stock = await ParaStock.findById(req.params.id);

    if (!stock) {
      return res.status(404).json({ message: "Stock introuvable" });
    }

    if (!canManageStock(req.user, stock.paraShop)) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    Object.assign(stock, updates);
    await stock.save();
    await stock.populate("product", PRODUCT_FIELDS);

    res.json(stock);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

/**
 * DELETE STOCK
 */
exports.remove = async (req, res) => {
  try {
    const stock = await ParaStock.findById(req.params.id);

    if (!stock) {
      return res.status(404).json({ message: "Stock introuvable" });
    }

    if (!canManageStock(req.user, stock.paraShop)) {
      return res.status(403).json({ message: "Accès refusé" });
    }

    await stock.deleteOne();

    res.json({ message: "Entrée stock supprimée" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
