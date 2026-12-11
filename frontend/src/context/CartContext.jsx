import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api } from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);
const GUEST_KEY = "oceanbrew_guest_cart";
const EMPTY_CART = { items: [], subtotal_paise: 0, total_paise: 0, count: 0 };

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && Number.isInteger(Number(item.product_id)))
      .map((item) => ({
        id: `guest-${item.product_id}`,
        product_id: Number(item.product_id),
        name: String(item.name || "Item"),
        price_paise: Number(item.price_paise) || 0,
        image_url: item.image_url || null,
        quantity: Math.min(20, Math.max(1, Number(item.quantity) || 1)),
        is_available: item.is_available !== false,
      }));
  } catch {
    return [];
  }
}

function guestSummary(items) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price_paise) * item.quantity,
    0
  );
  return {
    items,
    subtotal_paise: subtotal,
    total_paise: subtotal,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

function writeGuestCart(items) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(items));
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const mergeGuard = useRef({ userId: null, started: false });

  const loadGuest = useCallback(() => {
    const items = readGuestCart();
    setCart(guestSummary(items));
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    if (!user || user.role !== "customer") return;
    const data = await api("/api/cart");
    setCart(data);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;

    if (user?.role === "customer") {
      let active = true;
      setLoading(true);

      const guard = mergeGuard.current;
      const isNewUser = guard.userId !== user.id || !guard.started;
      if (isNewUser) {
        mergeGuard.current = { userId: user.id, started: true };
      }

      const sync = async () => {
        try {
          const guestItems = isNewUser ? readGuestCart() : [];
          let data;

          if (guestItems.length) {
            data = await api("/api/cart/merge", {
              method: "POST",
              body: { items: guestItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity })) },
            });
            localStorage.removeItem(GUEST_KEY);
          } else {
            data = await api("/api/cart");
          }

          if (active) setCart(data);
        } catch {
          if (active) setCart(EMPTY_CART);
        } finally {
          if (active) setLoading(false);
        }
      };

      sync();
      return () => {
        active = false;
      };
    }

    mergeGuard.current = { userId: null, started: false };
    loadGuest();
    return undefined;
  }, [user, authLoading, loadGuest]);

  const add = useCallback(async (product, quantity = 1) => {
    if (!product?.is_available) throw new Error(`${product?.name || "This item"} is out of stock`);
    if (user?.role === "admin") throw new Error("Admin accounts cannot place customer orders.");

    if (!user) {
      const items = readGuestCart();
      const existing = items.find((item) => item.product_id === product.id);
      let nextItems;

      if (existing) {
        nextItems = items.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: Math.min(20, item.quantity + quantity) }
            : item
        );
      } else {
        nextItems = [
          ...items,
          {
            product_id: product.id,
            name: product.name,
            price_paise: product.price_paise,
            image_url: product.image_url,
            quantity: Math.min(20, Math.max(1, quantity)),
            is_available: Boolean(product.is_available),
          },
        ];
      }

      writeGuestCart(nextItems);
      setCart(guestSummary(readGuestCart()));
      return;
    }

    const data = await api("/api/cart", {
      method: "POST",
      body: { product_id: product.id, quantity },
    });
    setCart(data);
  }, [user]);

  const updateQty = useCallback(async (item, quantity) => {
    const next = Math.max(1, Math.min(20, Number(quantity) || 1));

    if (!user) {
      const items = readGuestCart().map((row) =>
        row.product_id === item.product_id ? { ...row, quantity: next } : row
      );
      writeGuestCart(items);
      setCart(guestSummary(readGuestCart()));
      return;
    }

    const data = await api(`/api/cart/${item.id}`, {
      method: "PATCH",
      body: { quantity: next },
    });
    setCart(data);
  }, [user]);

  const remove = useCallback(async (item) => {
    if (!user) {
      const items = readGuestCart().filter((row) => row.product_id !== item.product_id);
      writeGuestCart(items);
      setCart(guestSummary(readGuestCart()));
      return;
    }

    const data = await api(`/api/cart/${item.id}`, { method: "DELETE" });
    setCart(data);
  }, [user]);

  const clear = useCallback(async () => {
    if (!user) {
      localStorage.removeItem(GUEST_KEY);
      setCart(EMPTY_CART);
      return;
    }
    const data = await api("/api/cart", { method: "DELETE" });
    setCart(data);
  }, [user]);

  const value = useMemo(
    () => ({
      cart,
      loading,
      add,
      updateQty,
      remove,
      clear,
      refresh,
      isGuestCart: !user,
    }),
    [cart, loading, add, updateQty, remove, clear, refresh, user]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
