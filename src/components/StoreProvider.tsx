"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { INITIAL_ORDERS, INITIAL_PRODUCTS } from "@/lib/catalog";
import {
  fetchActiveSales,
  fetchCategoriesFromSupabase,
  fetchProductsFromSupabase,
  fetchSiteSettings,
  fetchSubcategoriesFromSupabase,
} from "@/lib/supabase";
import { getSupabaseClient, isAdminEmail } from "@/lib/supabaseClient";
import { playPaperSlide, playShutterClick, playStampThud } from "@/lib/sound";
import type {
  CartItem,
  CategoryFolder,
  OrderRecord,
  OrderStatus,
  Product,
  ProfileRecord,
  SaleRule,
  SubFolder,
  UserSession,
} from "@/lib/types";

interface ToastMessage {
  id: string;
  text: string;
  tone?: "default" | "stamp";
}

interface StoreContextValue {
  products: Product[];
  folders: CategoryFolder[];
  subfolders: SubFolder[];
  sales: SaleRule[];
  snowfallEnabled: boolean;
  cart: CartItem[];
  orders: OrderRecord[];
  user: UserSession | null;
  profile: ProfileRecord | null;
  accessToken: string | null;
  isAdmin: boolean;
  isArchitect: boolean;
  authLoading: boolean;
  cartOpen: boolean;
  authOpen: boolean;
  soundEnabled: boolean;
  setCartOpen: (open: boolean) => void;
  setAuthOpen: (open: boolean) => void;
  toggleSound: () => void;
  playSound: (kind: "shutter" | "paper" | "stamp") => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshFolders: () => Promise<void>;
  refreshSubfolders: () => Promise<void>;
  refreshSiteSettings: () => Promise<void>;
  refreshSales: () => Promise<void>;
  addToCart: (item: CartItem) => void;
  updateQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  addProduct: (product: Product) => void;
  updateProductStock: (id: string, stock: number) => void;
  addOrder: (order: OrderRecord) => void;
  updateOrderStatus: (id: string, status: OrderStatus, trackingCode?: string) => void;
  setUser: (user: UserSession | null) => void;
  notify: (text: string, tone?: "default" | "stamp") => void;
  subtotal: number;
  cartCount: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEYS = {
  cart: "tarqroom_cart_v1",
  products: "tarqroom_products_v1",
  orders: "tarqroom_orders_v1",
  user: "tarqroom_user_v1",
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [folders, setFolders] = useState<CategoryFolder[]>([]);
  const [subfolders, setSubfolders] = useState<SubFolder[]>([]);
  const [sales, setSales] = useState<SaleRule[]>([]);
  const [snowfallEnabled, setSnowfallEnabled] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [user, setUserState] = useState<UserSession | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartOpen, setCartOpenState] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [catalogSource, setCatalogSource] = useState<"local" | "supabase">("local");

  const playSound = (kind: "shutter" | "paper" | "stamp") => {
    if (!soundEnabled) return;
    if (kind === "shutter") playShutterClick();
    if (kind === "paper") playPaperSlide();
    if (kind === "stamp") playStampThud();
  };

  const setCartOpen = (open: boolean) => {
    if (open && !cartOpen && soundEnabled) playPaperSlide();
    setCartOpenState(open);
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) playShutterClick();
      return next;
    });
  };

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(STORAGE_KEYS.cart);
      const savedProducts = localStorage.getItem(STORAGE_KEYS.products);
      const savedOrders = localStorage.getItem(STORAGE_KEYS.orders);
      const savedUser = localStorage.getItem(STORAGE_KEYS.user);
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedProducts) setProducts(JSON.parse(savedProducts));
      if (savedOrders) setOrders(JSON.parse(savedOrders));
      if (savedUser) setUserState(JSON.parse(savedUser));
    } catch {
      // Ignore storage errors in restricted environments
    }
    setHydrated(true);
  }, []);

  const refreshProducts = async () => {
    const remoteProducts = await fetchProductsFromSupabase();
    if (remoteProducts && remoteProducts.length > 0) {
      setProducts(remoteProducts);
      setCatalogSource("supabase");
    }
  };

  const refreshFolders = async () => {
    const remoteFolders = await fetchCategoriesFromSupabase();
    setFolders(remoteFolders);
  };

  const refreshSubfolders = async () => {
    const remoteSubfolders = await fetchSubcategoriesFromSupabase();
    setSubfolders(remoteSubfolders);
  };

  const refreshSiteSettings = async () => {
    const settings = await fetchSiteSettings();
    setSnowfallEnabled(settings.snowfallEnabled);
  };

  const refreshSales = async () => {
    const activeSales = await fetchActiveSales();
    setSales(activeSales);
  };

  const loadProfileForUser = async (userId: string) => {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { data } = await sb
      .from("profiles")
      .select("id, email, username, level, current_xp, rank, special_role, created_at")
      .eq("id", userId)
      .maybeSingle();
    if (data) setProfile(data as ProfileRecord);
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await loadProfileForUser(user.id);
    }
  };

  useEffect(() => {
    let active = true;
    refreshProducts();
    refreshFolders();
    refreshSubfolders();
    refreshSiteSettings();
    refreshSales();

    const sb = getSupabaseClient();
    if (!sb) {
      setAuthLoading(false);
      return;
    }

    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      if (session?.user) {
        const u = session.user;
        const email = u.email ?? "";
        const prefix = email.split("@")[0] || "KEEPER";
        setAccessToken(session.access_token);
        setUserState({
          id: u.id,
          name:
            (u.user_metadata?.full_name as string | undefined) ||
            (u.user_metadata?.name as string | undefined) ||
            prefix,
          email,
          memberId: `TRQ-${u.id.slice(0, 5).toUpperCase()}`,
          provider: "google",
          signedInAt: u.created_at,
        });
        loadProfileForUser(u.id);
      }
      setAuthLoading(false);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        const u = session.user;
        const email = u.email ?? "";
        const prefix = email.split("@")[0] || "KEEPER";
        setAccessToken(session.access_token);
        setUserState({
          id: u.id,
          name:
            (u.user_metadata?.full_name as string | undefined) ||
            (u.user_metadata?.name as string | undefined) ||
            prefix,
          email,
          memberId: `TRQ-${u.id.slice(0, 5).toUpperCase()}`,
          provider: "google",
          signedInAt: u.created_at,
        });
        loadProfileForUser(u.id);
      } else {
        setAccessToken(null);
        setUserState(null);
        setProfile(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    const sb = getSupabaseClient();
    if (!sb) {
      notify("SUPABASE ENV NOT CONFIGURED", "stamp");
      return;
    }
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
    if (error) {
      notify(`SIGN-IN ERROR: ${error.message}`, "stamp");
    }
  };

  const signOut = async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut();
    }
    setAccessToken(null);
    setUserState(null);
    setProfile(null);
    notify("SIGNED OUT");
  };

  const isAdmin = isAdminEmail(user?.email);
  const isArchitect = !isAdmin && profile?.special_role === "architect";

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
      if (catalogSource === "local") {
        localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
      }
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
      if (user) {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEYS.user);
      }
    } catch {
      // Ignore quota errors
    }
  }, [cart, products, orders, user, hydrated]);

  const notify = (text: string, tone: "default" | "stamp" = "default") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const addToCart = (item: CartItem) => {
    if (!user) {
      notify("SIGN IN WITH GOOGLE TO ORDER", "stamp");
      setAuthOpen(true);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.key === item.key);
      if (existing) {
        return prev.map((c) =>
          c.key === item.key ? { ...c, qty: c.qty + item.qty } : c
        );
      }
      return [...prev, item];
    });
    notify(`SEALED IN ENVELOPE: ${item.title}`, "stamp");
    playSound("shutter");
    setCartOpenState(true);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const clearCart = () => setCart([]);

  const addProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
    notify(`PUBLISHED TO ARCHIVE: ${product.title}`, "stamp");
  };

  const updateProductStock = (id: string, stock: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, stock) } : p))
    );
  };

  const addOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
  };

  const updateOrderStatus = (
    id: string,
    status: OrderStatus,
    trackingCode?: string
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? { ...o, status, trackingCode: trackingCode ?? o.trackingCode }
          : o
      )
    );
  };

  const setUser = (nextUser: UserSession | null) => {
    setUserState(nextUser);
    if (nextUser) {
      playSound("stamp");
      notify(`MEMBER ${nextUser.memberId} INITIATED`, "stamp");
    } else {
      notify("SIGNED OUT");
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <StoreContext.Provider
      value={{
        products,
        folders,
        subfolders,
        sales,
        snowfallEnabled,
        cart,
        orders,
        user,
        profile,
        accessToken,
        isAdmin,
        isArchitect,
        authLoading,
        cartOpen,
        authOpen,
        soundEnabled,
        setCartOpen,
        setAuthOpen,
        toggleSound,
        playSound,
        signInWithGoogle,
        signOut,
        refreshProfile,
        refreshProducts,
        refreshFolders,
        refreshSubfolders,
        refreshSiteSettings,
        refreshSales,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        addProduct,
        updateProductStock,
        addOrder,
        updateOrderStatus,
        setUser,
        notify,
        subtotal,
        cartCount,
      }}
    >
      {children}
      {/* Toast stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] border shadow-2xl animate-fadeUp ${
              t.tone === "stamp"
                ? "bg-stamp text-bone border-stamp"
                : "bg-ink text-bone border-wire"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
