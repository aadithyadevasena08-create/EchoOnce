
from http.server import HTTPServer, BaseHTTPRequestHandler
import json

from processor import PaymentProcessor


processor = PaymentProcessor()


class PaymentServer(BaseHTTPRequestHandler):

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def send_json(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def do_GET(self):

        if self.path == "/health":
            self.send_json(200, {
                "status": "success",
                "message": "Payment processor is running"
            })

        elif self.path == "/attempts":
            self.send_json(200, {
                "status": "success",
                "attempts": processor.get_attempts()
            })

        elif self.path == "/events":
            self.send_json(200, {
                "status": "success",
                "events": processor.get_events()
            })

        elif self.path == "/summary":
            self.send_json(200, {
                "status": "success",
                "summary": processor.get_summary()
            })

        else:
            self.send_json(404, {
                "status": "error",
                "message": "Endpoint not found"
            })

    def do_POST(self):

        if self.path == "/webhook":

            content_length = int(
                self.headers.get("Content-Length", 0)
            )

            try:
                body = self.rfile.read(content_length)
                event = json.loads(body.decode())

                status, response = processor.process_event(event)

                self.send_json(status, response)

            except (json.JSONDecodeError, UnicodeDecodeError):
                self.send_json(400, {
                    "status": "error",
                    "message": "Invalid JSON"
                })

        elif self.path == "/retry":

            content_length = int(
                self.headers.get("Content-Length", 0)
            )

            try:
                body = self.rfile.read(content_length)
                data = json.loads(body.decode())

                event_id = data.get("event_id")

                if not isinstance(event_id, str) or not event_id.strip():
                    self.send_json(400, {
                        "status": "error",
                        "message": "Valid event_id is required"
                    })
                else:
                    status, response = processor.retry_event(
                        event_id.strip()
                    )
                    self.send_json(status, response)

            except (json.JSONDecodeError, UnicodeDecodeError):
                self.send_json(400, {
                    "status": "error",
                    "message": "Invalid JSON"
                })

        elif self.path == "/retry":
            content_length = int(self.headers.get("Content-Length", 0))

            try:
                body = self.rfile.read(content_length)
                data = json.loads(body.decode())

                event_id = data.get("event_id")

                if not isinstance(event_id, str) or not event_id.strip():
                    self.send_json(400, {
                        "status": "error",
                        "message": "Valid event_id is required"
                    })
                else:
                    status, response = processor.retry_event(
                        event_id.strip()
                    )
                    self.send_json(status, response)

            except (json.JSONDecodeError, UnicodeDecodeError):
                self.send_json(400, {
                    "status": "error",
                    "message": "Invalid JSON"
                })

        elif self.path == "/reset":

            self.send_json(200, processor.reset_data())

        else:
            self.send_json(404, {
                "status": "error",
                "message": "Endpoint not found"
            })


server = HTTPServer(("localhost", 8000), PaymentServer)

print("Payment processor running at http://localhost:8000")

server.serve_forever()
