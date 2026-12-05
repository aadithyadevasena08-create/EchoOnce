import {
  AttemptOutcome,
  DiningMode,
  PaymentAttempt,
  PaymentMethod,
} from '@/types/pos';

/**
 * Client for the EchoOnce payment API.
 *
 * In production the POS site proxies `/api/*` to the EchoOnce site (see
 * netlify.toml), so the default base is same-origin. Set
 * NEXT_PUBLIC_ECHOONCE_API_BASE (e.g. https://echoonce.netlify.app/api) to
 * call EchoOnce directly, such as during `next dev`.
 */
const API_BASE = (process.env.NEXT_PUBLIC_ECHOONCE_API_BASE || '/api').replace(
  /\/$/,
  ''
);

/** Raw attempt record as stored by EchoOnce. */
interface EchoAttempt {
  attempt_id: string;
  event_id: string | null;
  amount: number | null;
  currency: string | null;
  status: 'processed' | 'duplicate' | 'conflict' | 'failed' | 'invalid';
  http_status: number;
  message: string;
  timestamp: string;
  source?: string;
  order_id?: string;
  payment_method?: string;
  dining_mode?: string;
}

export interface PaymentMeta {
  orderId: string;
  paymentMethod: PaymentMethod;
  diningMode: DiningMode;
}

function mapOutcome(status: EchoAttempt['status']): AttemptOutcome {
  if (status === 'processed') return 'charged';
  if (status === 'duplicate') return 'duplicate';
  if (status === 'conflict') return 'conflict';
  return 'failed';
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return '';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  return new Date(iso).toLocaleDateString('en-IN');
}

function toPaymentAttempt(a: EchoAttempt): PaymentAttempt {
  return {
    attemptId: a.attempt_id,
    eventId: a.event_id ?? '—',
    orderId: a.order_id ?? '—',
    amountPaise: typeof a.amount === 'number' ? a.amount : 0,
    httpStatus: a.http_status,
    outcome: mapOutcome(a.status),
    diningMode: (a.dining_mode as DiningMode) ?? 'dine-in',
    paymentMethod: (a.payment_method as PaymentMethod) ?? 'upi',
    receivedAt: relativeTime(a.timestamp),
    note: a.message,
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T }> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  let body: T;
  try {
    body = (await res.json()) as T;
  } catch {
    throw new Error(`EchoOnce returned an unreadable response (HTTP ${res.status})`);
  }
  return { status: res.status, body };
}

/** Fetch attempts made by the POS, newest first. */
export async function fetchPosAttempts(): Promise<PaymentAttempt[]> {
  const { status, body } = await request<{ attempts?: EchoAttempt[]; message?: string }>(
    '/attempts'
  );
  if (status !== 200) throw new Error(body.message || `HTTP ${status}`);
  return (body.attempts ?? [])
    .filter((a) => a.source === 'pos')
    .reverse()
    .map(toPaymentAttempt);
}

/**
 * Send one payment event to EchoOnce. The idempotency key is the EchoOnce
 * event id, so re-sending the same key can never charge twice.
 */
export async function sendPayment(
  idempotencyKey: string,
  amountPaise: number,
  meta: PaymentMeta,
  simulateFailure = false
): Promise<PaymentAttempt> {
  const { status, body } = await request<{ status?: string; message?: string }>('/webhook', {
    method: 'POST',
    body: JSON.stringify({
      id: idempotencyKey,
      amount: amountPaise,
      currency: 'INR',
      simulate_failure: simulateFailure || undefined,
      source: 'pos',
      order_id: meta.orderId,
      payment_method: meta.paymentMethod,
      dining_mode: meta.diningMode,
    }),
  });
  return attemptFromResponse(idempotencyKey, amountPaise, meta, status, body);
}

/** Ask EchoOnce to retry the latest failed attempt for this key. */
export async function retryPayment(
  idempotencyKey: string,
  amountPaise: number,
  meta: PaymentMeta
): Promise<PaymentAttempt> {
  const { status, body } = await request<{ status?: string; message?: string }>('/retry', {
    method: 'POST',
    body: JSON.stringify({ event_id: idempotencyKey }),
  });
  return attemptFromResponse(idempotencyKey, amountPaise, meta, status, body);
}

function attemptFromResponse(
  idempotencyKey: string,
  amountPaise: number,
  meta: PaymentMeta,
  httpStatus: number,
  body: { status?: string; message?: string }
): PaymentAttempt {
  const message = body.message;
  // EchoOnce answers 200 for both a new charge and a duplicate; the body's
  // status field tells them apart.
  let outcome: AttemptOutcome;
  if (httpStatus === 200) {
    outcome = body.status === 'duplicate' ? 'duplicate' : 'charged';
  } else if (httpStatus === 409) {
    outcome = 'conflict';
  } else {
    outcome = 'failed';
  }
  return {
    attemptId: `att-${Date.now()}`,
    eventId: idempotencyKey,
    orderId: meta.orderId,
    amountPaise,
    httpStatus,
    outcome,
    diningMode: meta.diningMode,
    paymentMethod: meta.paymentMethod,
    receivedAt: 'Just now',
    note: message ?? `EchoOnce responded with HTTP ${httpStatus}`,
  };
}
