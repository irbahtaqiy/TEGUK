"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { CartItem, SavedRecipeCard } from "@/lib/types";

interface CartContextValue {
  tableCode: string;
  tableToken: string;
  items: CartItem[];
  customerName: string;
  savedRecipes: SavedRecipeCard[];
  addItem: (item: CartItem) => void;
  updateQty: (clientId: string, delta: number) => void;
  removeItem: (clientId: string) => void;
  clearCart: () => void;
  setCustomerName: (name: string) => void;
  saveRecipeCard: (card: SavedRecipeCard) => void;
  deleteRecipeCard: (id: string) => void;
  itemCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const SAVED_RECIPES_KEY = "kala_saved_recipes_v1";
const GUEST_NAME_KEY = "kala_guest_name_v1";

export function TableCartProvider({
  tableCode,
  tableToken,
  children,
}: {
  tableCode: string;
  tableToken: string;
  children: React.ReactNode;
}) {
  const storageKey = `kala_cart_${tableCode}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [customerName, setCustomerNameState] = useState("");
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipeCard[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(storageKey);
      if (rawCart) setItems(JSON.parse(rawCart));
      const rawName = localStorage.getItem(GUEST_NAME_KEY);
      if (rawName) setCustomerNameState(rawName);
      const rawRecipes = localStorage.getItem(SAVED_RECIPES_KEY);
      if (rawRecipes) setSavedRecipes(JSON.parse(rawRecipes));
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore quota errors.
    }
  }, [hydrated, items, storageKey]);

  const setCustomerName = (name: string) => {
    setCustomerNameState(name);
    try {
      localStorage.setItem(GUEST_NAME_KEY, name);
    } catch {
      // Ignore storage errors.
    }
  };

  const addItem = (incoming: CartItem) => {
    setItems((prev) => {
      const match = prev.find(
        (existing) =>
          existing.itemType === incoming.itemType &&
          existing.title === incoming.title &&
          JSON.stringify(existing.summaryLines) === JSON.stringify(incoming.summaryLines)
      );
      if (match) {
        return prev.map((entry) =>
          entry.clientId === match.clientId
            ? { ...entry, quantity: Math.min(20, entry.quantity + incoming.quantity) }
            : entry
        );
      }
      return [...prev, incoming];
    });
  };

  const updateQty = (clientId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.clientId === clientId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (clientId: string) => {
    setItems((prev) => prev.filter((item) => item.clientId !== clientId));
  };

  const clearCart = () => setItems([]);

  const saveRecipeCard = (card: SavedRecipeCard) => {
    setSavedRecipes((prev) => {
      const next = [card, ...prev.filter((c) => c.id !== card.id)].slice(0, 16);
      try {
        localStorage.setItem(SAVED_RECIPES_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors.
      }
      return next;
    });
  };

  const deleteRecipeCard = (id: string) => {
    setSavedRecipes((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(SAVED_RECIPES_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors.
      }
      return next;
    });
  };

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    return {
      tableCode,
      tableToken,
      items,
      customerName,
      savedRecipes,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      setCustomerName,
      saveRecipeCard,
      deleteRecipeCard,
      itemCount,
      subtotal,
    };
  }, [tableCode, tableToken, items, customerName, savedRecipes]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useTableCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useTableCart harus dipakai di dalam TableCartProvider.");
  }
  return ctx;
}
