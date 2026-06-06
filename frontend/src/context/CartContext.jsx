import { createContext, useState, useCallback, useEffect } from "react";

export const CartContext = createContext();

export function CartProvider({ children }) {
  // Lazy-init from localStorage so the save-effect can never overwrite
  // the persisted cart with the empty initial state on mount (StrictMode-safe).
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem("cart");
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.error("Error loading cart:", err);
      return [];
    }
  });

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cartItems));
    } catch (err) {
      console.error("Error saving cart:", err);
    }
  }, [cartItems]);

  const addToCart = useCallback((product, stock, quantity = 1, orderType = "parashop") => {
    setCartItems((prev) => {
      // Check if item already in cart
      const existingItem = prev.find(
        (item) => item.product._id === product._id && item.orderType === orderType
      );

      if (existingItem) {
        // Update quantity
        return prev.map((item) =>
          item.product._id === product._id && item.orderType === orderType
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      // Add new item
      return [
        ...prev,
        {
          product,
          stock,
          quantity,
          orderType, // 'parashop' or 'pharmacy'
          addedAt: new Date().toISOString(),
        },
      ];
    });
  }, []);

  const removeFromCart = useCallback((productId, orderType) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.product._id === productId && item.orderType === orderType)
      )
    );
  }, []);

  const updateQuantity = useCallback((productId, orderType, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId, orderType);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.product._id === productId && item.orderType === orderType
          ? { ...item, quantity }
          : item
      )
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    console.log("🗑️ Clearing cart");
    setCartItems([]);
  }, []);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((total, item) => total + item.stock.price * item.quantity, 0);
  }, [cartItems]);

  const getCartCount = useCallback(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
