
import threading
import re
import uuid
from datetime import datetime, timezone

from storage import PaymentStorage


class PaymentProcessor:

    def __init__(self):
        self.storage = PaymentStorage()
        self.processed_events = self.storage.load_processed()
        self.lock = threading.Lock()

    def record_attempt(self, event_id, amount, currency, status, http_status, message):
        attempt = {
            "attempt_id": str(uuid.uuid4()),
            "event_id": event_id,
            "amount": amount,
            "currency": currency,
            "status": status,
            "http_status": http_status,
            "message": message,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

        self.storage.add_attempt(attempt)

    def process_event(self, event):

        if not isinstance(event, dict):
            self.record_attempt(
                None, None, None, "invalid", 400,
                "Event must be a JSON object"
            )
            return 400, {
                "status": "error",
                "message": "Event must be a JSON object"
            }

        event_id = event.get("id")
        amount = event.get("amount")
        currency = event.get("currency")

        if not isinstance(event_id, str) or not event_id.strip():
            self.record_attempt(
                None, amount, currency, "invalid", 400,
                "Valid event ID is required"
            )
            return 400, {
                "status": "error",
                "message": "Valid event ID is required"
            }

        event_id = event_id.strip()

        if isinstance(amount, bool) or not isinstance(amount, int) or amount <= 0:
            self.record_attempt(
                event_id, amount, currency, "invalid", 400,
                "Amount must be a positive integer in paise"
            )
            return 400, {
                "status": "error",
                "message": "Amount must be a positive integer in paise"
            }

        if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency):
            self.record_attempt(
                event_id, amount, currency, "invalid", 400,
                "Currency must be a valid three-letter uppercase code"
            )
            return 400, {
                "status": "error",
                "message": "Currency must be a valid three-letter uppercase code"
            }

        with self.lock:

            if event_id in self.processed_events:

                original = self.processed_events[event_id]

                if (
                    original["amount"] != amount
                    or original["currency"] != currency
                ):
                    message = "Event ID already exists with different payment details"

                    self.record_attempt(
                        event_id, amount, currency, "conflict", 409, message
                    )

                    return 409, {
                        "status": "conflict",
                        "message": message
                    }

                message = "Duplicate event ignored. Nothing was charged again."

                self.record_attempt(
                    event_id, amount, currency, "duplicate", 200, message
                )

                return 200, {
                    "status": "duplicate",
                    "message": message,
                    "event_id": event_id,
                    "original_result": original
                }

            if event.get("simulate_failure") is True:
                message = "Simulated temporary processing failure"

                self.record_attempt(
                    event_id,
                    amount,
                    currency,
                    "failed",
                    503,
                    message
                )

                return 503, {
                    "status": "failed",
                    "message": message,
                    "event_id": event_id,
                    "retryable": True
                }
            if event.get("simulate_failure") is True:
                message = "Simulated temporary processing failure"

                self.record_attempt(
                    event_id,
                    amount,
                    currency,
                    "failed",
                    503,
                    message
                )

                return 503, {
                    "status": "failed",
                    "message": message,
                    "event_id": event_id,
                    "retryable": True
                }
            result = {
                "event_id": event_id,
                "amount": amount,
                "currency": currency,
                "status": "processed"
            }

            self.storage.save_processed(event_id, result)
            self.processed_events[event_id] = result

            message = "Payment processed successfully"

            self.record_attempt(
                event_id, amount, currency, "processed", 200, message
            )

            return 200, {
                "status": "success",
                "message": message,
                "event": result
            }
        

    def retry_event(self, event_id):
        attempts = self.storage.load_attempts()

        failed_attempt = next(
            (
                attempt for attempt in reversed(attempts)
                if attempt["event_id"] == event_id
                and attempt["status"] == "failed"
            ),
            None
        )

        if not failed_attempt:
            return 404, {
                "status": "error",
                "message": "No retryable failed attempt found"
            }

        event = {
            "id": failed_attempt["event_id"],
            "amount": failed_attempt["amount"],
            "currency": failed_attempt["currency"]
        }

        return self.process_event(event)
    
    def retry_event(self, event_id):
        attempts = self.storage.load_attempts()

        failed_attempt = next(
            (
                attempt for attempt in reversed(attempts)
                if attempt["event_id"] == event_id
                and attempt["status"] == "failed"
            ),
            None
        )

        if not failed_attempt:
            return 404, {
                "status": "error",
                "message": "No retryable failed attempt found"
            }

        event = {
            "id": failed_attempt["event_id"],
            "amount": failed_attempt["amount"],
            "currency": failed_attempt["currency"]
        }

        return self.process_event(event)

    def get_attempts(self):
        return self.storage.load_attempts()

    def get_events(self):
        return self.processed_events

    def get_summary(self):
        attempts = self.storage.load_attempts()

        successful_events = list(self.processed_events.values())

        total_amount = sum(
            event["amount"] for event in successful_events
        )

        duplicate_attempts = sum(
            1 for attempt in attempts
            if attempt["status"] == "duplicate"
        )

        failed_attempts = sum(
            1 for attempt in attempts
            if attempt["status"] in ["invalid", "conflict", "failed"]
        )

        return {
            "total_processed_events": len(successful_events),
            "total_successful_amount": total_amount,
            "duplicate_attempts": duplicate_attempts,
            "failed_attempts": failed_attempts,
            "total_attempts": len(attempts)
        }

    def reset_data(self):
        with self.lock:
            self.storage.write_json(
                self.storage.processed_file, {}
            )

            self.storage.write_json(
                self.storage.attempts_file, []
            )

            self.processed_events.clear()

        return {
            "status": "success",
            "message": "All test data has been reset"
        }
