import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

// Stock helpers shared by product cards, detail page and cart.
export function isAvailable(product) {
  if (!product || product.inStock === false) return false;
  return typeof product.stockCount !== 'number' || product.stockCount > 0;
}

export function maxQty(product) {
  return typeof product.stockCount === 'number' ? Math.max(1, product.stockCount) : 20;
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('ml_react_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('ml_react_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // options.silent: add without opening the cart drawer (used by "Buy it now").
  const addToCart = (product, quantity = 1, options = {}) => {
    if (!isAvailable(product)) return;
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, ...product, quantity: Math.min(maxQty(product), item.quantity + quantity) }
            : item
        );
      }
      return [...prev, { ...product, quantity: Math.min(maxQty(product), quantity) }];
    });
    if (!options.silent) setIsCartOpen(true);
  };

  const removeFromCart = (productId) => {
    setCartItems(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems(prev =>
      prev.map(item =>
        item.id === productId ? { ...item, quantity: Math.min(maxQty(item), quantity) } : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  // Delivery is quoted after the order (paid separately via a payment link),
  // and the final price, coupon and GST are always worked out by the server at checkout.
  const grandTotal = subtotal;

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);
  const toggleCart = () => setIsCartOpen(prev => !prev);

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    totalItems,
    subtotal,
    grandTotal,
    isCartOpen,
    openCart,
    closeCart,
    toggleCart
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
