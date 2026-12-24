import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { BagItem, Order, Product, UserProfile } from "../lib/types";
import { useCatalogStore } from "@/store/catalogStore";
import { isFirebaseConfigured } from "../lib/firebase";
import { MOCK_ORDERS, MOCK_USER } from "../lib/data/mockClient";
import {
  readCustomerProfile,
  readCustomerRecords,
  replaceCustomerRecords,
  saveCustomerProfile,
} from "../lib/services/firebaseCustomerData";

/* ————————————————————————————————————————————————
   MOVA · client store
   Customer state is isolated by Firebase UID and synced to
   owner-only Firestore paths. Guest state remains local. Orders
   are read from Firestore and are never client-created here.
   ———————————————————————————————————————————————— */

export interface Toast {
  id: string;
  message: string;
  hint?: string;
  kind: "success" | "neutral";
}

interface PersistedState {
  bag: BagItem[];
  wishlist: string[];
  savedForLater: string[];
  recentlyViewed: string[];
  orders: Order[];
  profile: UserProfile;
}

interface Overlays {
  searchOpen: boolean;
  bagOpen: boolean;
  curatorOpen: boolean;
  menuOpen: boolean;
}

type CustomerSyncStatus = "guest" | "loading" | "saving" | "synced" | "error";

interface ShopContextValue extends PersistedState {
  syncStatus: CustomerSyncStatus;
  syncError: string;
  retryCustomerSync: () => void;
  toasts: Toast[];
  overlays: Overlays;
  setOverlay: (key: keyof Overlays, open: boolean) => void;
  addToBag: (productId: string, colorId: string, size: string, qty?: number) => void;
  updateBagQty: (key: string, qty: number) => void;
  removeFromBag: (key: string) => void;
  moveBagToWishlist: (key: string) => void;
  moveWishlistToBag: (productId: string, size: string, colorId: string) => void;
  toggleWishlist: (productId: string) => void;
  saveForLater: (key: string) => void;
  moveSavedToBag: (productId: string, size: string, colorId: string) => void;
  removeSaved: (productId: string) => void;
  clearBag: () => void;
  isWishlisted: (id: string) => boolean;
  touchRecentlyViewed: (id: string) => void;
  placeOrder: (order: Order) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setAccountId: (uid: string | null, initialProfile?: Partial<UserProfile>) => void;
  pushToast: (message: string, hint?: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
  bagCount: number;
  bagSubtotal: number;
  wishlistCount: number;
}

const ShopContext = createContext<ShopContextValue | null>(null);

const STORAGE_KEY = "mova-state-v1";
const GUEST_STORAGE_KEY = `${STORAGE_KEY}:guest`;

const EMPTY_PROFILE: UserProfile = {
  firstName: "",
  lastName: "",
  email: "",
  savedSizes: [],
  addresses: [],
  preferences: { colors: [], occasions: [], categories: [], budget: "", styles: [] },
  newsletter: false,
};

const loadState = (key: string, isCustomerAccount: boolean): PersistedState => {
  if (isFirebaseConfigured && isCustomerAccount) {
    return {
      bag: [],
      wishlist: [],
      savedForLater: [],
      recentlyViewed: [],
      orders: [],
      profile: EMPTY_PROFILE,
    };
  }
  try {
    const raw = localStorage.getItem(key) ??
      (!isCustomerAccount && key === GUEST_STORAGE_KEY ? localStorage.getItem(STORAGE_KEY) : null);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      return {
        bag: parsed.bag ?? [],
        wishlist: parsed.wishlist ?? [],
        savedForLater: parsed.savedForLater ?? [],
        recentlyViewed: parsed.recentlyViewed ?? [],
        orders: isFirebaseConfigured ? [] : parsed.orders ?? (isCustomerAccount ? [] : MOCK_ORDERS),
        profile: isFirebaseConfigured
          ? EMPTY_PROFILE
          : { ...(isCustomerAccount ? EMPTY_PROFILE : MOCK_USER), ...parsed.profile },
      };
    }
  } catch {
    /* start with a clean account-scoped state */
  }
  return {
    bag: [],
    wishlist: [],
    savedForLater: [],
    recentlyViewed: [],
    orders: isFirebaseConfigured || isCustomerAccount ? [] : MOCK_ORDERS,
    profile: isFirebaseConfigured || isCustomerAccount ? EMPTY_PROFILE : MOCK_USER,
  };
};

export function ShopProvider({ children }: { children: ReactNode }) {
  const [accountId, setAccountIdState] = useState<string | null>(null);
  const [storageKey, setStorageKey] = useState(GUEST_STORAGE_KEY);
  const [hydratedAccountId, setHydratedAccountId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<CustomerSyncStatus>("guest");
  const [syncError, setSyncError] = useState("");
  const [syncRevision, setSyncRevision] = useState(0);
  const [syncRetryRevision, setSyncRetryRevision] = useState(0);
  const accountIdRef = useRef<string | null>(null);
  const accountInitialProfileRef = useRef<Partial<UserProfile>>({});
  const syncGenerationRef = useRef(0);
  const cloudSyncQueue = useRef<Promise<void>>(Promise.resolve());
  const [state, setState] = useState<PersistedState>(() => loadState(GUEST_STORAGE_KEY, false));
  const catalogProducts = useCatalogStore((s) => s.products);
  const catalogStatus = useCatalogStore((s) => s.catalogStatus);
  const getPublishedProduct = useCallback(
    (productId: string) => catalogProducts.find((product) => product.id === productId && product.status === "published"),
    [catalogProducts]
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [overlays, setOverlays] = useState<Overlays>({
    searchOpen: false,
    bagOpen: false,
    curatorOpen: false,
    menuOpen: false,
  });
  const toastId = useRef(0);

  const setAccountId = useCallback((uid: string | null, initialProfile?: Partial<UserProfile>) => {
    if (accountIdRef.current === uid) {
      if (uid && initialProfile) {
        accountInitialProfileRef.current = { ...accountInitialProfileRef.current, ...initialProfile };
        setState((current) => ({ ...current, profile: { ...current.profile, ...initialProfile } }));
      }
      return;
    }
    accountIdRef.current = uid;
    syncGenerationRef.current += 1;
    accountInitialProfileRef.current = uid ? (initialProfile ?? {}) : {};
    setAccountIdState(uid);
    setHydratedAccountId(null);
    const nextKey = uid ? `${STORAGE_KEY}:customer:${uid}` : GUEST_STORAGE_KEY;
    const initialState = loadState(nextKey, uid !== null);
    setState({
      ...initialState,
      profile: { ...initialState.profile, ...(uid ? accountInitialProfileRef.current : {}) },
    });
    setStorageKey(nextKey);
    setSyncStatus(uid ? "loading" : "guest");
    setSyncError("");
  }, []);

  const retryCustomerSync = useCallback(() => {
    const uid = accountIdRef.current;
    if (!uid) return;
    setSyncError("");
    if (hydratedAccountId === uid) {
      setSyncStatus("saving");
      setSyncRetryRevision((revision) => revision + 1);
      return;
    }
    setHydratedAccountId(null);
    setSyncStatus("loading");
    setSyncRevision((revision) => revision + 1);
  }, [hydratedAccountId]);

  useEffect(() => {
    const nextKey = accountId ? `${STORAGE_KEY}:customer:${accountId}` : GUEST_STORAGE_KEY;
    let active = true;
    setHydratedAccountId(null);
    const initialState = loadState(nextKey, accountId !== null);
    setState({
      ...initialState,
      profile: { ...initialState.profile, ...(accountId ? accountInitialProfileRef.current : {}) },
    });
    setStorageKey(nextKey);

    if (!accountId) {
      setSyncStatus("guest");
      setSyncError("");
      return () => { active = false; };
    }

    setSyncStatus("loading");
    setSyncError("");
    void Promise.all([
      readCustomerRecords<BagItem>(accountId, "cart"),
      readCustomerRecords<{ productId: string }>(accountId, "wishlist"),
      readCustomerRecords<{ productId: string }>(accountId, "savedForLater"),
      readCustomerRecords<{ productId: string; position?: number }>(accountId, "recentlyViewed"),
      readCustomerRecords<Order>(accountId, "orders"),
      readCustomerRecords<UserProfile["addresses"][number]>(accountId, "addresses"),
      readCustomerProfile(accountId),
    ]).then(([remoteBag, remoteWishlist, remoteSavedForLater, remoteRecentlyViewed, remoteOrders, remoteAddresses, remoteProfile]) => {
      if (!active || accountIdRef.current !== accountId) return;
      setState((current) => ({
        ...current,
        bag: remoteBag.map(({ id, ...item }) => ({ ...item, key: item.key || id }) as BagItem),
        wishlist: remoteWishlist.map((item) => item.productId || item.id),
        savedForLater: remoteSavedForLater.map((item) => item.productId || item.id),
        recentlyViewed: [...remoteRecentlyViewed]
          .sort((a, b) => (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER))
          .map((item) => item.productId || item.id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
          .slice(0, 8),
        orders: remoteOrders.map(({ id, ...order }) => ({ ...order, id }) as Order),
        profile: {
          ...current.profile,
          ...(remoteProfile ?? {}),
          addresses: remoteAddresses.map(({ id, ...address }) => ({ ...address, id }) as UserProfile["addresses"][number]),
        },
      }));
      setHydratedAccountId(accountId);
      setSyncStatus("synced");
    }).catch(() => {
      if (!active || accountIdRef.current !== accountId) return;
      setHydratedAccountId(null);
      setSyncStatus("error");
      setSyncError("We couldn't load your saved account data. Your cloud data has been left untouched. Check your connection and retry.");
    });

    return () => { active = false; };
  }, [accountId, syncRevision]);

  useEffect(() => {
    // With Firebase enabled, only the guest basket may use browser storage.
    // The previous customer storage key can remain selected for one render
    // after sign-out, so key-checking prevents account data leaking locally.
    if (isFirebaseConfigured && (accountId || storageKey !== GUEST_STORAGE_KEY)) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        ...state,
        ...(isFirebaseConfigured ? { orders: [], profile: EMPTY_PROFILE } : {}),
      }));
    } catch {
      /* storage unavailable */
    }
  }, [state, storageKey, accountId]);

  useEffect(() => {
    if (!accountId || hydratedAccountId !== accountId) return;

    const uid = accountId;
    const generation = ++syncGenerationRef.current;
    const bagSnapshot = state.bag.map((item) => ({ id: item.key, ...item }));
    const wishlistSnapshot = state.wishlist.map((productId) => ({ id: productId, productId }));
    const savedForLaterSnapshot = state.savedForLater.map((productId) => ({ id: productId, productId }));
    const recentlyViewedSnapshot = state.recentlyViewed.slice(0, 8).map((productId, position) => ({ id: productId, productId, position }));
    const addressSnapshot = state.profile.addresses.map((address) => ({ ...address }));
    setSyncStatus("saving");
    setSyncError("");

    // Coalesce rapid cart and browsing changes into one Firestore sync.
    const timer = window.setTimeout(() => {
      const syncTask = cloudSyncQueue.current.catch(() => undefined).then(async () => {
        if (accountIdRef.current !== uid || syncGenerationRef.current !== generation) return;
        await Promise.all([
          replaceCustomerRecords(uid, "cart", bagSnapshot),
          replaceCustomerRecords(uid, "wishlist", wishlistSnapshot),
          replaceCustomerRecords(uid, "savedForLater", savedForLaterSnapshot),
          replaceCustomerRecords(uid, "recentlyViewed", recentlyViewedSnapshot),
          replaceCustomerRecords(uid, "addresses", addressSnapshot),
          saveCustomerProfile(uid, state.profile),
        ]);
        if (accountIdRef.current === uid && syncGenerationRef.current === generation) {
          setSyncStatus("synced");
          setSyncError("");
        }
      });

      cloudSyncQueue.current = syncTask.catch(() => {
        if (accountIdRef.current === uid && syncGenerationRef.current === generation) {
          setSyncStatus("error");
          setSyncError("Some changes could not be saved to your account. Check your connection and use Retry sync. Your account data has not been copied to this device.");
        }
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [accountId, hydratedAccountId, syncRetryRevision, state.bag, state.wishlist, state.savedForLater, state.recentlyViewed, state.profile]);
  const setOverlay = useCallback((key: keyof Overlays, open: boolean) => {
    setOverlays((o) => ({ ...o, [key]: open }));
  }, []);

  const pushToast = useCallback(
    (message: string, hint?: string, kind: Toast["kind"] = "success") => {
      const id = `t${++toastId.current}`;
      setToasts((t) => [...t, { id, message, hint, kind }]);
      window.setTimeout(() => {
        setToasts((t) => t.filter((x) => x.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const lastSyncErrorRef = useRef("");
  useEffect(() => {
    if (syncStatus === "error" && syncError && lastSyncErrorRef.current !== syncError) {
      lastSyncErrorRef.current = syncError;
      pushToast("Account sync needs attention", "Your latest changes may not be saved. Open Account and retry sync.", "neutral");
    } else if (syncStatus !== "error") {
      lastSyncErrorRef.current = "";
    }
  }, [syncStatus, syncError, pushToast]);

  /* ——— Bag ——— */

  const addToBag = useCallback(
    (productId: string, colorId: string, size: string, qty = 1) => {
      const product = getPublishedProduct(productId);
      if (!product) {
        pushToast(catalogStatus === "loading" ? "Catalogue is still syncing" : "This piece is not currently available", catalogStatus === "loading" ? "Please try again in a moment." : "Refresh the collection and check availability again.", "neutral");
        return;
      }
      if (!product.sizes.includes(size) || !product.colors.some((color) => color.id === colorId)) return;
      const safeQty = Number.isFinite(qty) ? Math.min(5, Math.max(1, Math.floor(qty))) : 1;
      const key = `${productId}|${colorId}|${size}`;
      setState((s) => {
        const existing = s.bag.find((i) => i.key === key);
        const bag = existing
          ? s.bag.map((i) =>
              i.key === key ? { ...i, qty: Math.min(i.qty + safeQty, 5) } : i
            )
          : [...s.bag, { key, productId, colorId, size, qty: safeQty }];
        return { ...s, bag };
      });
      pushToast(
        "Added to your bag",
        `${product.name} · size ${size}`,
        "success"
      );
    },
    [getPublishedProduct, pushToast, catalogStatus]
  );

  const updateBagQty = useCallback((key: string, qty: number) => {
    const safeQty = Number.isFinite(qty) ? Math.min(5, Math.floor(qty)) : 1;
    setState((s) => ({
      ...s,
      bag:
        safeQty <= 0
          ? s.bag.filter((i) => i.key !== key)
          : s.bag.map((i) => (i.key === key ? { ...i, qty: safeQty } : i)),
    }));
  }, []);

  const removeFromBag = useCallback((key: string) => {
    setState((s) => ({ ...s, bag: s.bag.filter((i) => i.key !== key) }));
  }, []);

  const moveBagToWishlist = useCallback(
    (key: string) => {
      setState((s) => {
        const item = s.bag.find((i) => i.key === key);
        if (!item) return s;
        return {
          ...s,
          bag: s.bag.filter((i) => i.key !== key),
          wishlist: s.wishlist.includes(item.productId)
            ? s.wishlist
            : [...s.wishlist, item.productId],
        };
      });
      pushToast("Saved to your collection", undefined, "neutral");
    },
    [pushToast]
  );

  const saveForLater = useCallback(
    (key: string) => {
      setState((s) => {
        const item = s.bag.find((i) => i.key === key);
        if (!item) return s;
        return {
          ...s,
          bag: s.bag.filter((i) => i.key !== key),
          savedForLater: s.savedForLater.includes(item.productId)
            ? s.savedForLater
            : [...s.savedForLater, item.productId],
        };
      });
      pushToast("Saved for later", undefined, "neutral");
    },
    [pushToast]
  );

  const moveSavedToBag = useCallback(
    (productId: string, size: string, colorId: string) => {
      const product = getPublishedProduct(productId);
      if (!product) return;
      const key = `${productId}|${colorId}|${size}`;
      setState((s) => {
        const existing = s.bag.find((i) => i.key === key);
        return {
          ...s,
          savedForLater: s.savedForLater.filter((id) => id !== productId),
          bag: existing
            ? s.bag.map((i) =>
                i.key === key ? { ...i, qty: Math.min(i.qty + 1, 5) } : i
              )
            : [...s.bag, { key, productId, colorId, size, qty: 1 }],
        };
      });
      pushToast("Back in your bag", `${product.name} · size ${size}`);
    },
    [getPublishedProduct, pushToast]
  );

  const removeSaved = useCallback((productId: string) => {
    setState((s) => ({
      ...s,
      savedForLater: s.savedForLater.filter((id) => id !== productId),
    }));
  }, []);

  const clearBag = useCallback(() => {
    setState((s) => ({ ...s, bag: [] }));
  }, []);

  /* ——— Wishlist ——— */

  const toggleWishlist = useCallback(
    (productId: string) => {
      const product = getPublishedProduct(productId);
      setState((s) => {
        const has = s.wishlist.includes(productId);
        return {
          ...s,
          wishlist: has
            ? s.wishlist.filter((id) => id !== productId)
            : [...s.wishlist, productId],
        };
      });
      if (product) {
        const willAdd = !state.wishlist.includes(productId);
        if (willAdd)
          pushToast(
            "Saved to your collection",
            product.name,
            "neutral"
          );
        else pushToast("Removed from your collection", product.name, "neutral");
      }
    },
    [getPublishedProduct, pushToast, state.wishlist]
  );

  const moveWishlistToBag = useCallback(
    (productId: string, size: string, colorId: string) => {
      const product = getPublishedProduct(productId);
      if (!product) return;
      const key = `${productId}|${colorId}|${size}`;
      setState((s) => {
        const existing = s.bag.find((i) => i.key === key);
        return {
          ...s,
          wishlist: s.wishlist.filter((id) => id !== productId),
          bag: existing
            ? s.bag.map((i) =>
                i.key === key ? { ...i, qty: Math.min(i.qty + 1, 5) } : i
              )
            : [...s.bag, { key, productId, colorId, size, qty: 1 }],
        };
      });
      pushToast("Moved to your bag", `${product.name} · size ${size}`);
    },
    [getPublishedProduct, pushToast]
  );

  const isWishlisted = useCallback(
    (id: string) => state.wishlist.includes(id),
    [state.wishlist]
  );

  /* ——— Discovery ——— */

  const touchRecentlyViewed = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      recentlyViewed: [id, ...s.recentlyViewed.filter((x) => x !== id)].slice(0, 8),
    }));
  }, []);

  /* ——— Orders & profile ——— */

  const placeOrder = useCallback((order: Order) => {
    setState((s) => ({ ...s, orders: [order, ...s.orders], bag: [] }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  }, []);

  const bagCount = useMemo(
    () => state.bag.reduce((n, i) => n + i.qty, 0),
    [state.bag]
  );

  const bagSubtotal = useMemo(
    () =>
      state.bag.reduce((sum, i) => {
        const p = getPublishedProduct(i.productId);
        return sum + (p ? p.price * i.qty : 0);
      }, 0),
    [state.bag, getPublishedProduct]
  );

  const value: ShopContextValue = {
    ...state,
    syncStatus,
    syncError,
    retryCustomerSync,
    toasts,
    overlays,
    setOverlay,
    addToBag,
    updateBagQty,
    removeFromBag,
    moveBagToWishlist,
    moveWishlistToBag,
    toggleWishlist,
    saveForLater,
    moveSavedToBag,
    removeSaved,
    clearBag,
    isWishlisted,
    touchRecentlyViewed,
    placeOrder,
    updateProfile,
    setAccountId,
    pushToast,
    dismissToast,
    bagCount,
    bagSubtotal,
    wishlistCount: state.wishlist.length,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}

export function useProduct(productId: string): Product | undefined {
  return useCatalogStore((s) => s.products.find((product) => product.id === productId && product.status === "published"));
}
