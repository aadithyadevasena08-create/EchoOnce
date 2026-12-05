'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { usePos } from '@/context/PosContext';
import { AttemptOutcome } from '@/types/pos';
import { formatINR } from '@/utils/pricing';
import { BottomNav } from '@/components/BottomNav';

type FilterTab = 'All' | 'Charged' | 'Duplicate' | 'Failed';

export default function AttemptsPage() {
  const {
    attempts,
    attemptsLoading,
    attemptsError,
    refreshAttempts,
    summary,
    retryFailedAttempt,
  } = usePos();
  const [filter, setFilter] = useState<FilterTab>('All');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  useEffect(() => {
    refreshAttempts();
  }, [refreshAttempts]);

  const handleRetry = async (item: (typeof attempts)[number]) => {
    setRetryingId(item.attemptId);
    try {
      await retryFailedAttempt(item);
    } finally {
      setRetryingId(null);
    }
  };

  const filteredAttempts = useMemo(() => {
    return attempts.filter((item) => {
      if (filter === 'All') return true;
      if (filter === 'Charged') return item.outcome === 'charged';
      if (filter === 'Duplicate') return item.outcome === 'duplicate';
      if (filter === 'Failed')
        return item.outcome === 'failed' || item.outcome === 'conflict';
      return true;
    });
  }, [attempts, filter]);

  const outcomeConfig = (outcome: AttemptOutcome, httpStatus: number) => {
    if (outcome === 'charged' || httpStatus === 201) {
      return {
        label: `CHARGED (${httpStatus})`,
        pill: 'bg-[#4EA868]/15 text-[#4EA868] border-[#4EA868]/40',
        icon: CheckCircle2,
      };
    }
    if (outcome === 'duplicate' || httpStatus === 200) {
      return {
        label: `DUPLICATE (${httpStatus})`,
        pill: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/40',
        icon: RefreshCw,
      };
    }
    if (outcome === 'conflict' || httpStatus === 409) {
      return {
        label: `CONFLICT (${httpStatus})`,
        pill: 'bg-[#E5A024]/15 text-[#FBBF24] border-[#E5A024]/40',
        icon: AlertTriangle,
      };
    }
    return {
      label: `FAILED (${httpStatus})`,
      pill: 'bg-[#E5484D]/15 text-[#F87171] border-[#E5484D]/40',
      icon: XCircle,
    };
  };

  return (
    <div className="flex-1 flex flex-col min-h-dvh bg-[#111113]">
      <header className="sticky top-0 z-20 bg-[#111113]/95 backdrop-blur-md border-b border-[#2C2C34] pt-[max(0.75rem,env(safe-area-inset-top))] px-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-lg font-bold text-[#F6F4EF]">
              Payment Attempt Logs
            </h1>
            <p className="text-xs text-[#A1A09A]">
              Live from EchoOnce · idempotent event inspector
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#1A1A1E] border border-[#2C2C34] text-xs font-semibold text-[#F6F4EF] tabular-nums">
            {attempts.length} events
          </span>
        </div>

        {/* Processor Summary Bar */}
        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-[#1A1A1E] border border-[#2C2C34] mb-3">
          <div className="text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block">
              Charged
            </span>
            <span className="text-sm font-bold text-[#4EA868] tabular-nums">
              {formatINR(summary.totalChargedPaise / 100)}
            </span>
          </div>
          <div className="text-center border-x border-[#2C2C34]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block">
              Duplicates
            </span>
            <span className="text-sm font-bold text-[#60A5FA] tabular-nums">
              {summary.duplicatesBlocked}
            </span>
          </div>
          <div className="text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block">
              Failed
            </span>
            <span className="text-sm font-bold text-[#F87171] tabular-nums">
              {summary.failedCount}
            </span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(['All', 'Charged', 'Duplicate', 'Failed'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[#FF5A1F] text-[#111113] font-bold'
                    : 'bg-[#1A1A1E] border border-[#2C2C34] text-[#A1A09A] hover:text-[#F6F4EF]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 p-4 space-y-3 pb-24">
        {attemptsError && (
          <div className="p-3 rounded-xl bg-[#E5484D]/10 border border-[#E5484D]/40 text-xs text-[#F87171] flex items-center justify-between gap-3">
            <span>Couldn&apos;t load attempts from EchoOnce: {attemptsError}</span>
            <button
              type="button"
              onClick={() => refreshAttempts()}
              className="shrink-0 font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
        {attemptsLoading && attempts.length === 0 ? (
          <p className="py-16 text-center text-xs text-[#A1A09A]">
            Loading attempts from EchoOnce…
          </p>
        ) : filteredAttempts.length === 0 ? (
          <div className="py-16 text-center rounded-2xl bg-[#1A1A1E] border border-[#2C2C34] px-4">
            <p className="text-sm font-semibold text-[#F6F4EF]">
              No {filter.toLowerCase()} payment attempts
            </p>
            <p className="text-xs text-[#A1A09A] mt-1">
              Submit a demo payment from the POS tray to inspect idempotent events here.
            </p>
          </div>
        ) : (
          filteredAttempts.map((item) => {
            const cfg = outcomeConfig(item.outcome, item.httpStatus);
            const StatusIcon = cfg.icon;
            const amountRupees = item.amountPaise / 100;

            return (
              <article
                key={item.attemptId}
                className="p-4 rounded-2xl bg-[#1A1A1E] border border-[#2C2C34] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${cfg.pill}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{cfg.label}</span>
                  </span>
                  <span className="text-[11px] text-[#706F6B]">
                    {item.receivedAt}
                  </span>
                </div>

                {/* Idempotency Key UUID */}
                <div className="p-2.5 rounded-xl bg-[#16161A] border border-[#2C2C34]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#706F6B] block mb-0.5">
                    Idempotency-Key (Event UUID)
                  </span>
                  <p className="text-[11px] font-mono text-[#F6F4EF] break-all select-all">
                    {item.eventId}
                  </p>
                </div>

                {/* Amount, Order & HTTP Details */}
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-[#706F6B] block">
                      Amount
                    </span>
                    <span className="text-sm font-bold text-[#FF5A1F] tabular-nums">
                      {formatINR(amountRupees)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-[#706F6B] block">
                      Order Ref
                    </span>
                    <span className="text-xs font-semibold text-[#F6F4EF] font-mono">
                      {item.orderId}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-semibold uppercase text-[#706F6B] block">
                      HTTP Status
                    </span>
                    <span className="text-xs font-bold text-[#F6F4EF] tabular-nums">
                      {item.httpStatus}
                    </span>
                  </div>
                </div>

                {item.note && (
                  <p className="text-[11px] text-[#A1A09A] leading-relaxed pt-2 border-t border-[#2C2C34]">
                    {item.note}
                  </p>
                )}

                {item.outcome === 'failed' && (
                  <button
                    type="button"
                    onClick={() => handleRetry(item)}
                    disabled={retryingId !== null}
                    className="disabled:opacity-60 disabled:cursor-wait w-full min-h-[40px] rounded-xl bg-[#222228] hover:bg-[#2C2C34] border border-[#3B3B46] text-xs font-semibold text-[#F6F4EF] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    <span>
                      {retryingId === item.attemptId
                        ? 'Retrying…'
                        : 'Retry with Same Idempotency-Key'}
                    </span>
                  </button>
                )}
              </article>
            );
          })
        )}
      </main>

      <BottomNav />
    </div>
  );
}
