import json
import subprocess
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
COBOL_EXECUTABLE = ROOT / "gift_order"

PRODUCTS = [
    {
        "id": "sunday-set",
        "name": "The Sunday Set",
        "description": "A slower kind of Sunday.",
        "price": 28000,
        "stock": 12,
    },
    {
        "id": "little-glow",
        "name": "Little Glow",
        "description": "A candle for any occasion.",
        "price": 22000,
        "stock": 15,
    },
    {
        "id": "pocketful-of-joy",
        "name": "Pocketful of Joy",
        "description": "Small box, big feelings.",
        "price": 18000,
        "stock": 20,
    },
]


def ensure_cobol_backend():
    if COBOL_EXECUTABLE.exists():
        return
    subprocess.run(
        ["cobc", "-x", "-o", str(COBOL_EXECUTABLE), str(ROOT / "gift_order.cob")],
        cwd=ROOT,
        check=True,
    )


def calculate_order(items):
    quantities = {"sunday-set": 0, "little-glow": 0, "pocketful-of-joy": 0}

    if not isinstance(items, list):
        raise ValueError("Items must be a list.")

    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each item must be an object.")
        product_id = item.get("id")
        quantity = item.get("quantity")
        if product_id not in quantities:
            raise ValueError("Unknown product.")
        if not isinstance(quantity, int) or isinstance(quantity, bool) or quantity < 0:
            raise ValueError("Quantities must be zero or a positive whole number.")
        quantities[product_id] = quantity

    cobol_input = (
        f"{quantities['sunday-set']:03d}"
        f"{quantities['little-glow']:03d}"
        f"{quantities['pocketful-of-joy']:03d}\n"
    )

    result = subprocess.run(
        [str(COBOL_EXECUTABLE)],
        input=cobol_input,
        text=True,
        capture_output=True,
        check=True,
        timeout=5,
    )
    fields = result.stdout.strip().split("|")
    if fields[0] == "ERROR":
        raise ValueError(fields[1].strip())
    if fields[0] != "OK" or len(fields) != 7:
        raise RuntimeError("COBOL returned an invalid result.")

    subtotals = [int(fields[index]) for index in range(1, 4)]
    return {
        "items": [
            {
                "id": product["id"],
                "name": product["name"],
                "description": product["description"],
                "quantity": quantities[product["id"]],
                "unitPrice": product["price"],
                "subtotal": subtotals[index],
            }
            for index, product in enumerate(PRODUCTS)
            if quantities[product["id"]] > 0
        ],
        "subtotal": int(fields[4]),
        "shipping": int(fields[5]),
        "total": int(fields[6]),
    }


class GiftServerHandler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/products":
            self.send_json(200, {"products": PRODUCTS})
            return
        if path == "/":
            path = "/index.html"

        relative = Path(path.lstrip("/"))
        file_path = (ROOT / relative).resolve()
        if ROOT not in file_path.parents and file_path != ROOT:
            self.send_error(403)
            return
        if not file_path.is_file():
            self.send_error(404)
            return

        content_types = {
            ".html": "text/html",
            ".css": "text/css",
            ".js": "text/javascript",
            ".cob": "text/plain",
            ".jpg": "image/jpeg",
        }
        body = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_types.get(file_path.suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if urlparse(self.path).path != "/api/order":
            self.send_json(404, {"error": "Not found."})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(content_length))
            result = calculate_order(body.get("items"))
            self.send_json(200, {"ok": True, "order": result})
        except json.JSONDecodeError:
            self.send_json(400, {"ok": False, "error": "Invalid JSON."})
        except (ValueError, RuntimeError, subprocess.TimeoutExpired) as error:
            self.send_json(400, {"ok": False, "error": str(error)})

    def log_message(self, format_string, *args):
        print("%s - %s" % (self.address_string(), format_string % args))


if __name__ == "__main__":
    ensure_cobol_backend()
    server = ThreadingHTTPServer(("0.0.0.0", 8000), GiftServerHandler)
    print("Gift Me Something API running at http://localhost:8000")
    server.serve_forever()
