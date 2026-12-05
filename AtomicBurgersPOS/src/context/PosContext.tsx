'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  CartItem,
  DiningMode,
  PaymentAttempt,
  PaymentMethod,
  PosSettings,
  Product,
  ProductModifier,
  SimulationMode,
} from '@/types/pos';
import { fetchPosAttempts, retryPayment, sendPayment } from '@/lib/echoonce';
import {
  buildCartKey,
  calculateGST,
  calculateSubtotal,
  calculateTotal,
  calculateUnitPrice,
} from '@/utils/pricing';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateOrderId(): string {
  return `ORD-${Math.floor(8413 + Math.random() * 580)}`;
}

interface PosContextValue {
  items: CartItem[];
  diningMode: DiningMode;
  setDiningMode: (mode: DiningMode) => void;
  attempts: PaymentAttempt[];
  attemptsLoading: boolean;
  attemptsError: string | null;
  refreshAttempts: () => Promise<void>;
  activeOrderId: string;
  activeIdempotencyKey: string;
  hasSeenWelcome: boolean;
  markWelcomeSeen: () => void;
  settings: PosSettings;
  updateSettings: (partial: Partial<PosSettings>) => void;
  addToCart: (
    product: Product,
    quantity?: number,
    modifiers?: ProductModifier[]
  ) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  submitDemoPayment: (
    paymentMethod: PaymentMethod,
    mode: SimulationMode
  ) => Promise<PaymentAttempt>;
  retryFailedAttempt: (attempt: PaymentAttempt) => Promise<PaymentAttempt>;
  startFreshSessionKeys: () => void;
  resetDemoSession: () => void;
  summary: {
    totalChargedPaise: number;
    duplicatesBlocked: number;
    failedCount: number;
  };
  itemCount: number;
  subtotal: number;
  gst: number;
  total: number;
}

const PosContext = createContext<PosContextValue | null>(null);

const DEFAULT_SETTINGS: PosSettings = {
  compactCards: false,
  reducedMotion: false,
};

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [diningMode, setDiningMode] = useState<DiningMode>('dine-in');
  const [attempts, setAttempts] = useState<PaymentAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState<boolean>(true);
  const [attemptsError, setAttemptsError] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string>(() => generateOrderId());
  const [activeIdempotencyKey, setActiveIdempotencyKey] = useState<string>(() =>
    generateUUID()
  );
  const [hasSeenWelcome, setHasSeenWelcome] = useState<boolean>(false);
  const [settings, setSettings] = useState<PosSettings>(DEFAULT_SETTINGS);

  const markWelcomeSeen = () => setHasSeenWelcome(true);

  const addToCart = (
    product: Product,
    quantity = 1,
    modifiers: ProductModifier[] = []
  ) => {
    const cartKey = buildCartKey(product.id, modifiers);
    const unitPrice = calculateUnitPrice(product.price, modifiers);

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.cartKey === cartKey);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + quantity,
        };
        return next;
      }
      return [
        ...prev,
        {
          cartKey,
          product,
          quantity,
          selectedModifiers: modifiers,
          unitPrice,
        },
      ];
    });
  };

  const updateQuantity = (cartKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (cartKey: string) => {
    setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(() => calculateSubtotal(items), [items]);
  const gst = useMemo(() => calculateGST(subtotal), [subtotal]);
  const total = useMemo(() => calculateTotal(subtotal, gst), [subtotal, gst]);
  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const summary = useMemo(() => {
    let totalChargedPaise = 0;
    let duplicatesBlocked = 0;
    let failedCount = 0;
    for (const att of attempts) {
      if (att.outcome === 'charged') totalChargedPaise += att.amountPaise;
      else if (att.outcome === 'duplicate') duplicatesBlocked += 1;
      else failedCount += 1;
    }
    return { totalChargedPaise, duplicatesBlocked, failedCount };
  }, [attempts]);

  const startFreshSessionKeys = () => {
    setActiveOrderId(generateOrderId());
    setActiveIdempotencyKey(generateUUID());
  };

  const refreshAttempts = useCallback(async () => {
    setAttemptsLoading(true);
    try {
      setAttempts(await fetchPosAttempts());
      setAttemptsError(null);
    } catch (err) {
      setAttemptsError(err instanceof Error ? err.message : String(err));
    } finally {
      setAttemptsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAttempts();
  }, [refreshAttempts]);

  const networkFailure = (
    err: unknown,
    paymentMethod: PaymentMethod,
    amountPaise: number,
    eventId = activeIdempotencyKey,
    orderId = activeOrderId
  ): PaymentAttempt => ({
    attemptId: `att-${Date.now()}`,
    eventId,
    orderId,
    amountPaise,
    httpStatus: 0,
    outcome: 'failed',
    diningMode,
    paymentMethod,
    receivedAt: 'Just now',
    note: `Could not reach EchoOnce: ${
      err instanceof Error ? err.message : String(err)
    }. Safe to retry with the same Idempotency-Key.`,
  });

  /**
   * Sends the current order to EchoOnce. `duplicate` mode simulates a
   * double-tap: the same Idempotency-Key is sent twice and the second
   * response (a blocked duplicate) is returned. `fail` mode asks EchoOnce to
   * simulate a temporary processor failure.
   */
  const submitDemoPayment = async (
    paymentMethod: PaymentMethod,
    mode: SimulationMode
  ): Promise<PaymentAttempt> => {
    const amountPaise = Math.round(total * 100);
    const meta = { orderId: activeOrderId, paymentMethod, diningMode };

    let attempt: PaymentAttempt;
    try {
      attempt = await sendPayment(
        activeIdempotencyKey,
        amountPaise,
        meta,
        mode === 'fail'
      );
      if (mode === 'duplicate' && attempt.outcome === 'charged') {
        attempt = await sendPayment(activeIdempotencyKey, amountPaise, meta);
      }
    } catch (err) {
      attempt = networkFailure(err, paymentMethod, amountPaise);
    }

    if (attempt.outcome === 'charged' || attempt.outcome === 'duplicate') {
      setItems([]);
    }
    refreshAttempts();
    return attempt;
  };

  const retryFailedAttempt = async (
    failedAttempt: PaymentAttempt
  ): Promise<PaymentAttempt> => {
    const meta = {
      orderId: failedAttempt.orderId,
      paymentMethod: failedAttempt.paymentMethod,
      diningMode: failedAttempt.diningMode,
    };
    let attempt: PaymentAttempt;
    try {
      attempt = await retryPayment(
        failedAttempt.eventId,
        failedAttempt.amountPaise,
        meta
      );
    } catch (err) {
      attempt = networkFailure(
        err,
        failedAttempt.paymentMethod,
        failedAttempt.amountPaise,
        failedAttempt.eventId,
        failedAttempt.orderId
      );
    }
    refreshAttempts();
    return attempt;
  };

  const updateSettings = (partial: Partial<PosSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const resetDemoSession = () => {
    setItems([]);
    setDiningMode('dine-in');
    refreshAttempts();
    setSettings(DEFAULT_SETTINGS);
    startFreshSessionKeys();
  };

  const value: PosContextValue = {
    items,
    diningMode,
    setDiningMode,
    attempts,
    attemptsLoading,
    attemptsError,
    refreshAttempts,
    activeOrderId,
    activeIdempotencyKey,
    hasSeenWelcome,
    markWelcomeSeen,
    settings,
    updateSettings,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart,
    submitDemoPayment,
    retryFailedAttempt,
    startFreshSessionKeys,
    resetDemoSession,
    summary,
    itemCount,
    subtotal,
    gst,
    total,
  };

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error('usePos must be used within PosProvider');
  return ctx;
}
