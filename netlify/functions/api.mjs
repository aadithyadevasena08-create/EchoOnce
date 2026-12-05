import { getStore } from "@netlify/blobs";

// Default seed data
const SEED_PROCESSED = {
  "evt_test_001": {
    "event_id": "evt_test_001",
    "amount": 49900,
    "currency": "INR",
    "status": "processed"
  },
  "evt_test_008": {
    "event_id": "evt_test_008",
    "amount": 123,
    "currency": "INR",
    "status": "processed"
  },
  "evt_retry_001": {
    "event_id": "evt_retry_001",
    "amount": 49900,
    "currency": "INR",
    "status": "processed"
  },
  "evt_1234": {
    "event_id": "evt_1234",
    "amount": 12345,
    "currency": "INR",
    "status": "processed"
  }
};

const SEED_ATTEMPTS = [
  {
    "attempt_id": "071ff945-7464-4dae-8d4e-769d902612d0",
    "event_id": "evt_test_001",
    "amount": 49900,
    "currency": "INR",
    "status": "processed",
    "http_status": 200,
    "message": "Payment processed successfully",
    "timestamp": "2026-11-22T08:15:53.822839+00:00"
  },
  {
    "attempt_id": "3d56facc-16dc-4920-991d-c9ac63104030",
    "event_id": "evt_test_001",
    "amount": 49900,
    "currency": "INR",
    "status": "duplicate",
    "http_status": 200,
    "message": "Duplicate event ignored. Nothing was charged again.",
    "timestamp": "2026-11-22T08:16:03.622332+00:00"
  },
  {
    "attempt_id": "035acc51-7873-4bff-89a1-3139ec866666",
    "event_id": "evt_test_008",
    "amount": 123,
    "currency": "INR",
    "status": "processed",
    "http_status": 200,
    "message": "Payment processed successfully",
    "timestamp": "2026-11-22T13:25:27.774821+00:00"
  },
  {
    "attempt_id": "3b4738a6-c4d5-4e24-9cff-5e185d17b493",
    "event_id": "evt_test_008",
    "amount": 123,
    "currency": "INR",
    "status": "duplicate",
    "http_status": 200,
    "message": "Duplicate event ignored. Nothing was charged again.",
    "timestamp": "2026-11-22T13:25:29.528894+00:00"
  },
  {
    "attempt_id": "23d6da98-650a-44f8-b773-fa54856fad31",
    "event_id": "evt_retry_001",
    "amount": 49900,
    "currency": "INR",
    "status": "failed",
    "http_status": 503,
    "message": "Simulated temporary processing failure",
    "timestamp": "2026-11-22T14:01:14.736674+00:00"
  },
  {
    "attempt_id": "bcfd1811-b22e-4df6-929e-4fe9f00b0262",
    "event_id": "evt_retry_001",
    "amount": 49900,
    "currency": "INR",
    "status": "processed",
    "http_status": 200,
    "message": "Payment processed successfully",
    "timestamp": "2026-11-22T14:02:44.807963+00:00"
  },
  {
    "attempt_id": "a0f3105a-4c11-4915-b010-4a1f592f2f0b",
    "event_id": "evt_retry_001",
    "amount": 49900,
    "currency": "INR",
    "status": "duplicate",
    "http_status": 200,
    "message": "Duplicate event ignored. Nothing was charged again.",
    "timestamp": "2026-11-22T14:02:47.489680+00:00"
  },
  {
    "attempt_id": "74b3d033-39fb-45c1-b4d4-4f4cbfe8cae0",
    "event_id": "evt_1234",
    "amount": 12345,
    "currency": "INR",
    "status": "processed",
    "http_status": 200,
    "message": "Payment processed successfully",
    "timestamp": "2026-11-24T14:57:44.822019+00:00"
  }
];

// In-memory fallback cache
let memoryProcessed = { ...SEED_PROCESSED };
let memoryAttempts = [...SEED_ATTEMPTS];

function getBlobStore() {
  try {
    return getStore({ name: "echoonce-data", consistency: "strong" });
  } catch {
    return null;
  }
}

async function loadData() {
  const store = getBlobStore();
  if (!store) {
    return { processed: memoryProcessed, attempts: memoryAttempts };
  }

  try {
    let processed = await store.get("processed", { type: "json", consistency: "strong" });
    if (!processed) {
      processed = { ...SEED_PROCESSED };
      await store.setJSON("processed", processed);
    }

    let attempts = await store.get("attempts", { type: "json", consistency: "strong" });
    if (!attempts) {
      attempts = [...SEED_ATTEMPTS];
      await store.setJSON("attempts", attempts);
    }

    memoryProcessed = processed;
    memoryAttempts = attempts;
    return { processed, attempts };
  } catch (err) {
    console.warn("Netlify Blobs error, using in-memory store:", err);
    return { processed: memoryProcessed, attempts: memoryAttempts };
  }
}

async function saveData(processed, attempts) {
  memoryProcessed = processed;
  memoryAttempts = attempts;

  const store = getBlobStore();
  if (store) {
    try {
      await Promise.all([
        store.setJSON("processed", processed),
        store.setJSON("attempts", attempts)
      ]);
    } catch (err) {
      console.warn("Netlify Blobs save error:", err);
    }
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store"
    }
  });
}

export default async (req, context) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  const url = new URL(req.url);
  let pathname = url.pathname;

  // Normalize paths: remove /api or /.netlify/functions/api prefix if present
  pathname = pathname.replace(/^(\/\.netlify\/functions)?\/api/, "");
  if (!pathname.startsWith("/")) pathname = "/" + pathname;
  if (pathname === "" || pathname === "/") pathname = "/health";

  const { processed, attempts } = await loadData();

  // Optional client metadata (e.g. from the Atomic Burgers POS). Only short
  // strings from a fixed set of keys are kept, so callers can't bloat storage.
  const META_KEYS = ["source", "order_id", "payment_method", "dining_mode"];
  const pickMeta = (obj) => {
    const meta = {};
    if (!obj || typeof obj !== "object") return meta;
    for (const key of META_KEYS) {
      const value = obj[key];
      if (typeof value === "string" && value.trim()) {
        meta[key] = value.trim().slice(0, 64);
      }
    }
    return meta;
  };

  // Helper to record an attempt
  let currentMeta = {};
  const recordAttempt = (eventId, amount, currency, status, httpStatus, message) => {
    const attempt = {
      attempt_id: crypto.randomUUID(),
      event_id: eventId,
      amount,
      currency,
      status,
      http_status: httpStatus,
      message,
      timestamp: new Date().toISOString(),
      ...currentMeta
    };
    attempts.push(attempt);
    return attempt;
  };

  // Helper for processing payment event
  const processEvent = (event) => {
    currentMeta = pickMeta(event);
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      recordAttempt(null, null, null, "invalid", 400, "Event must be a JSON object");
      return [400, { status: "error", message: "Event must be a JSON object" }];
    }

    const eventId = typeof event.id === "string" ? event.id.trim() : "";
    const amount = event.amount;
    const currency = event.currency;

    if (!eventId) {
      recordAttempt(null, amount, currency, "invalid", 400, "Valid event ID is required");
      return [400, { status: "error", message: "Valid event ID is required" }];
    }

    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) {
      recordAttempt(eventId, amount, currency, "invalid", 400, "Amount must be a positive integer in paise");
      return [400, { status: "error", message: "Amount must be a positive integer in paise" }];
    }

    if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) {
      recordAttempt(eventId, amount, currency, "invalid", 400, "Currency must be a valid three-letter uppercase code");
      return [400, { status: "error", message: "Currency must be a valid three-letter uppercase code" }];
    }

    // Check idempotency
    if (processed[eventId]) {
      const original = processed[eventId];
      if (original.amount !== amount || original.currency !== currency) {
        const message = "Event ID already exists with different payment details";
        recordAttempt(eventId, amount, currency, "conflict", 409, message);
        return [409, { status: "conflict", message }];
      }

      const message = "Duplicate event ignored. Nothing was charged again.";
      recordAttempt(eventId, amount, currency, "duplicate", 200, message);
      return [200, {
        status: "duplicate",
        message,
        event_id: eventId,
        original_result: original
      }];
    }

    if (event.simulate_failure === true) {
      const message = "Simulated temporary processing failure";
      recordAttempt(eventId, amount, currency, "failed", 503, message);
      return [503, {
        status: "failed",
        message,
        event_id: eventId,
        retryable: true
      }];
    }

    const result = {
      event_id: eventId,
      amount,
      currency,
      status: "processed",
      ...currentMeta
    };

    processed[eventId] = result;
    const message = "Payment processed successfully";
    recordAttempt(eventId, amount, currency, "processed", 200, message);

    return [200, {
      status: "success",
      message,
      event: result
    }];
  };

  // GET Handlers
  if (req.method === "GET") {
    if (pathname === "/health") {
      let blobStatus = "unknown";
      let blobError = null;
      try {
        const store = getBlobStore();
        if (store) {
          await store.setJSON("test_ping", { ok: true });
          const val = await store.get("test_ping", { type: "json" });
          blobStatus = val?.ok ? "connected" : "failed_read";
        } else {
          blobStatus = "no_store_instance";
        }
      } catch (err) {
        blobStatus = "error";
        blobError = err.message || String(err);
      }

      return jsonResponse({
        status: "success",
        message: "Payment processor is running",
        blobs: {
          status: blobStatus,
          error: blobError
        }
      });
    }

    if (pathname === "/attempts") {
      return jsonResponse({
        status: "success",
        attempts
      });
    }

    if (pathname === "/events") {
      return jsonResponse({
        status: "success",
        events: processed
      });
    }

    if (pathname === "/summary") {
      const successfulEvents = Object.values(processed);
      const totalAmount = successfulEvents.reduce((sum, e) => sum + (e.amount || 0), 0);
      const duplicateAttempts = attempts.filter(a => a.status === "duplicate").length;
      const failedAttempts = attempts.filter(a => ["invalid", "conflict", "failed"].includes(a.status)).length;

      return jsonResponse({
        status: "success",
        summary: {
          total_processed_events: successfulEvents.length,
          total_successful_amount: totalAmount,
          duplicate_attempts: duplicateAttempts,
          failed_attempts: failedAttempts,
          total_attempts: attempts.length
        }
      });
    }

    return jsonResponse({ status: "error", message: `Endpoint ${pathname} not found` }, 404);
  }

  // POST Handlers
  if (req.method === "POST") {
    let body = {};
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ status: "error", message: "Invalid JSON" }, 400);
    }

    if (pathname === "/webhook") {
      const [statusCode, response] = processEvent(body);
      await saveData(processed, attempts);
      return jsonResponse(response, statusCode);
    }

    if (pathname === "/retry") {
      const eventId = typeof body.event_id === "string" ? body.event_id.trim() : "";
      if (!eventId) {
        return jsonResponse({ status: "error", message: "Valid event_id is required" }, 400);
      }

      // Find the latest failed attempt for this event
      const failedAttempt = [...attempts].reverse().find(
        a => a.event_id === eventId && a.status === "failed"
      );

      if (!failedAttempt) {
        return jsonResponse({ status: "error", message: "No retryable failed attempt found" }, 404);
      }

      const retryEventData = {
        id: failedAttempt.event_id,
        amount: failedAttempt.amount,
        currency: failedAttempt.currency,
        ...pickMeta(failedAttempt)
      };

      const [statusCode, response] = processEvent(retryEventData);
      await saveData(processed, attempts);
      return jsonResponse(response, statusCode);
    }

    if (pathname === "/reset") {
      await saveData({}, []);
      return jsonResponse({
        status: "success",
        message: "All test data has been reset"
      });
    }

    return jsonResponse({ status: "error", message: `Endpoint ${pathname} not found` }, 404);
  }

  return jsonResponse({ status: "error", message: "Method not allowed" }, 405);
};
