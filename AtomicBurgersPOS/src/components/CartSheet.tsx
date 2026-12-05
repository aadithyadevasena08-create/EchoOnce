'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  CreditCard,
  Smartphone,
  Banknote,
  CheckCircle2,
  RefreshCw,
  XCircle,
  Info,
} from 'lucide-react';
import { PaymentAttempt, PaymentMethod, SimulationMode } from '@/types/pos';
import { usePos } from '@/context/PosContext';
import { formatINR } from '@/utils/pricing';
import { DietaryBadge } from '@/components/DietaryBadge';

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
}

type SheetStep = 'cart' | 'checkout' | 'result';

export function CartSheet({ open, onClose }: CartSheetProps) {
  const router = useRouter();
  const {
    items,
    diningMode,
    setDiningMode,
    activeOrderId,
    activeIdempotencyKey,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    gst,
    total,
    submitDemoPayment,
    startFreshSessionKeys,
  } = usePos();

  const [step, setStep] = useState<SheetStep>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [simMode, setSimMode] = useState<SimulationMode>('normal');
  const [lastAttempt, setLastAttempt] = useState<PaymentAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    if (lastAttempt && lastAttempt.outcome !== 'failed') {
      startFreshSessionKeys();
    }
    setStep('cart');
    setLastAttempt(null);
    setSimMode('normal');
    onClose();
  };

  const handleSubmitPayment = async () => {
    if (items.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const attempt = await submitDemoPayment(paymentMethod, simMode);
      setLastAttempt(attempt);
      setStep('result');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrySameKey = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const attempt = await submitDemoPayment(paymentMethod, 'normal');
      setLastAttempt(attempt);
      setStep('result');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewLogs = () => {
    handleClose();
    router.push('/attempts');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Current order and idempotent demo checkout"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[430px] max-h-[90dvh] bg-[#1A1A1E] border-t border-[#2C2C34] rounded-t-3xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#2C2C34]">
          <div>
            <h2 className="text-base font-bold text-[#F6F4EF]">
              {step === 'cart' && 'Current Order'}
              {step === 'checkout' && 'Idempotent Demo Checkout'}
              {step === 'result' && 'Payment Attempt Result'}
            </h2>
            <p className="text-[11px] text-[#A1A09A]">
              {activeOrderId} • {diningMode === 'dine-in' ? 'Dine In' : 'Takeaway'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {step === 'cart' && items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#E5484D] hover:bg-[#E5484D]/10 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="w-10 h-10 rounded-full bg-[#222228] flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
              aria-label="Close order drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {step === 'cart' && items.length === 0 && (
            <div className="py-14 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-[#222228] border border-[#2C2C34] flex items-center justify-center text-[#706F6B] mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-[#F6F4EF]">
                Your order tray is empty
              </p>
              <p className="text-xs text-[#A1A09A] mt-1 max-w-[230px]">
                Select burgers, combos, or sides from the POS menu to build an order.
              </p>
            </div>
          )}

          {step === 'cart' && items.length > 0 && (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.cartKey}
                  className="p-3 rounded-2xl bg-[#16161A] border border-[#2C2C34] flex items-start gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <DietaryBadge dietary={item.product.dietary} />
                      <h3 className="text-[13px] font-semibold text-[#F6F4EF] truncate">
                        {item.product.name}
                      </h3>
                    </div>

                    {item.selectedModifiers.length > 0 && (
                      <p className="text-[11px] text-[#FF5A1F] mt-1">
                        + {item.selectedModifiers.map((m) => m.label).join(', ')}
                      </p>
                    )}

                    <p className="text-[12px] text-[#A1A09A] tabular-nums mt-1">
                      {formatINR(item.unitPrice)} each
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-1 bg-[#222228] border border-[#2C2C34] rounded-xl p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartKey, -1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
                        aria-label={`Decrease quantity of ${item.product.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-xs font-bold text-[#F6F4EF] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartKey, 1)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#F6F4EF] hover:bg-[#2C2C34] cursor-pointer"
                        aria-label={`Increase quantity of ${item.product.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-bold text-[#F6F4EF] tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        className="p-1 text-[#706F6B] hover:text-[#E5484D] cursor-pointer"
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 'checkout' && (
            <div className="space-y-4">
              {/* Demo Disclaimer */}
              <div className="p-3 rounded-xl bg-[#FF5A1F]/10 border border-[#FF5A1F]/30 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#FF5A1F] shrink-0 mt-0.5" />
                <p className="text-[12px] text-[#F6F4EF] leading-relaxed">
                  <strong>Frontend Demo:</strong> Demonstrates idempotent checkout states with a locked UUID. No real payment is processed.
                </p>
              </div>

              {/* Locked Idempotency Key */}
              <div className="p-3 rounded-xl bg-[#16161A] border border-[#2C2C34]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block mb-1">
                  Locked Idempotency-Key (UUID v4)
                </span>
                <p className="text-[11px] font-mono text-[#F6F4EF] break-all">
                  {activeIdempotencyKey}
                </p>
              </div>

              {/* Dining Mode Toggle */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A09A] mb-2">
                  Dining Option
                </p>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#16161A] border border-[#2C2C34]">
                  {(['dine-in', 'takeaway'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDiningMode(mode)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                        diningMode === mode
                          ? 'bg-[#FF5A1F] text-[#111113] font-bold'
                          : 'text-[#A1A09A] hover:text-[#F6F4EF]'
                      }`}
                    >
                      {mode === 'dine-in' ? 'Dine In' : 'Takeaway'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mock Tender Method */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A09A] mb-2">
                  Mock Tender Method
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'upi' as const, label: 'UPI', icon: Smartphone },
                    { id: 'card' as const, label: 'Card', icon: CreditCard },
                    { id: 'cash' as const, label: 'Cash', icon: Banknote },
                  ].map((m) => {
                    const IconComp = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`min-h-[52px] rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                          active
                            ? 'bg-[#FF5A1F]/14 border-[#FF5A1F] text-[#FF5A1F]'
                            : 'bg-[#16161A] border-[#2C2C34] text-[#A1A09A] hover:border-[#3B3B46]'
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                        <span className="text-xs font-semibold">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Simulator Outcome Mode */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A09A] mb-2">
                  Idempotency Simulator Mode
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'normal' as const, label: 'Normal (201)' },
                    { id: 'duplicate' as const, label: 'Dup (200)' },
                    { id: 'fail' as const, label: 'Fail (500)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSimMode(m.id)}
                      className={`min-h-[38px] px-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                        simMode === m.id
                          ? 'bg-[#F6F4EF] border-[#F6F4EF] text-[#111113] font-bold'
                          : 'bg-[#16161A] border-[#2C2C34] text-[#A1A09A] hover:text-[#F6F4EF]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bill Summary */}
              <div className="p-3.5 rounded-2xl bg-[#16161A] border border-[#2C2C34] space-y-2 text-xs">
                <div className="flex justify-between text-[#A1A09A]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#F6F4EF]">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#A1A09A]">
                  <span>GST (5%)</span>
                  <span className="tabular-nums text-[#F6F4EF]">{formatINR(gst)}</span>
                </div>
                <div className="pt-2 border-t border-[#2C2C34] flex justify-between text-sm font-bold">
                  <span className="text-[#F6F4EF]">Total</span>
                  <span className="text-[#FF5A1F] tabular-nums">{formatINR(total)}</span>
                </div>
              </div>
            </div>
          )}

          {step === 'result' && lastAttempt && (
            <div className="py-5 text-center space-y-4">
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto ${
                  lastAttempt.outcome === 'charged'
                    ? 'bg-[#4EA868]/15 border-[#4EA868]/40 text-[#4EA868]'
                    : lastAttempt.outcome === 'duplicate'
                      ? 'bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA]'
                      : 'bg-[#E5484D]/15 border-[#E5484D]/40 text-[#F87171]'
                }`}
              >
                {lastAttempt.outcome === 'charged' && <CheckCircle2 className="w-7 h-7" />}
                {lastAttempt.outcome === 'duplicate' && <RefreshCw className="w-7 h-7" />}
                {lastAttempt.outcome === 'failed' && <XCircle className="w-7 h-7" />}
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#FF5A1F]">
                  HTTP {lastAttempt.httpStatus} • {lastAttempt.outcome.toUpperCase()}
                </span>
                <h3 className="text-xl font-bold text-[#F6F4EF] mt-1 tabular-nums">
                  {lastAttempt.orderId} • {formatINR(lastAttempt.amountPaise / 100)}
                </h3>
                <p className="text-xs text-[#A1A09A] mt-1.5 leading-relaxed max-w-[300px] mx-auto">
                  {lastAttempt.note}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#16161A] border border-[#2C2C34] text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block mb-0.5">
                  Idempotency-Key Logged
                </span>
                <p className="text-[11px] font-mono text-[#F6F4EF] break-all">
                  {lastAttempt.eventId}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {step === 'cart' && items.length > 0 && (
          <div className="p-4 bg-[#141417] border-t border-[#2C2C34] pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#A1A09A]">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#F6F4EF]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#A1A09A]">
                <span>GST (5%)</span>
                <span className="tabular-nums text-[#F6F4EF]">{formatINR(gst)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1">
                <span className="text-[#F6F4EF]">Total</span>
                <span className="text-[#FF5A1F] tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#FF5A1F] hover:bg-[#E04810] text-[#111113] text-sm font-bold flex items-center justify-between transition cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 'checkout' && (
          <div className="p-4 bg-[#141417] border-t border-[#2C2C34] pb-[max(1rem,env(safe-area-inset-bottom))] flex gap-2.5">
            <button
              type="button"
              onClick={() => setStep('cart')}
              className="min-h-[48px] px-4 rounded-xl bg-[#222228] border border-[#2C2C34] text-xs font-semibold text-[#F6F4EF] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleSubmitPayment}
              disabled={submitting}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#FF5A1F] hover:bg-[#E04810] disabled:opacity-60 disabled:cursor-wait text-[#111113] text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>
                {submitting
                  ? 'Sending to EchoOnce…'
                  : `Submit Demo Payment • ${formatINR(total)}`}
              </span>
            </button>
          </div>
        )}

        {step === 'result' && lastAttempt && (
          <div className="p-4 bg-[#141417] border-t border-[#2C2C34] pb-[max(1rem,env(safe-area-inset-bottom))] flex gap-2.5">
            <button
              type="button"
              onClick={handleViewLogs}
              className="flex-1 min-h-[48px] rounded-xl bg-[#222228] border border-[#2C2C34] text-xs font-semibold text-[#F6F4EF] cursor-pointer"
            >
              View Attempt Logs
            </button>
            {lastAttempt.outcome === 'failed' ? (
              <button
                type="button"
                onClick={handleRetrySameKey}
                disabled={submitting}
                className="flex-1 min-h-[48px] rounded-xl bg-[#FF5A1F] disabled:opacity-60 disabled:cursor-wait text-[#111113] text-xs font-bold cursor-pointer"
              >
                {submitting ? 'Retrying…' : 'Retry (Same UUID)'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 min-h-[48px] rounded-xl bg-[#FF5A1F] text-[#111113] text-xs font-bold cursor-pointer"
              >
                New Order
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
