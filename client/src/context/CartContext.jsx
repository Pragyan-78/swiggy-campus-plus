import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sc_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sc_favs') || '[]');
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [tracking, setTracking] = useState(null);

  useEffect(() => {
    localStorage.setItem('sc_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('sc_favs', JSON.stringify(favorites));
  }, [favorites]);

  const addItem = useCallback((meal) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.sku === meal.sku);
      if (existing) {
        return prev.map((i) => (i.sku === meal.sku ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          sku: meal.sku,
          name: meal.name,
          restaurantSlug: meal.restaurantSlug || meal.restaurant?.slug,
          restaurantName: meal.restaurant?.name || meal.restaurantName,
          basePrice: meal.basePrice,
          mrp: meal.mrp || meal.basePrice,
          diet: meal.diet,
          imageUrl: meal.imageUrl || '/images/rajma-chawal.jpg',
          quantity: 1,
        },
      ];
    });
  }, []);

  const decrement = useCallback((sku) => {
    setItems((prev) =>
      prev
        .map((i) => (i.sku === sku ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((sku) => {
    setItems((prev) => prev.filter((i) => i.sku !== sku));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleFavorite = useCallback((sku) => {
    setFavorites((prev) => (prev.includes(sku) ? prev.filter((x) => x !== sku) : [...prev, sku]));
  }, []);

  const getQty = useCallback((sku) => items.find((i) => i.sku === sku)?.quantity || 0, [items]);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.basePrice * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        favorites,
        cartOpen,
        setCartOpen,
        tracking,
        setTracking,
        addItem,
        decrement,
        removeItem,
        clearCart,
        toggleFavorite,
        getQty,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
