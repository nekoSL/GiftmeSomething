import json
import subprocess
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
COBOL_EXECUTABLE = ROOT / "gift_order"
COBOL_SOURCE = ROOT / "gift_order.cob"


def generate_order_id():
    return f"GMS-{uuid.uuid4().hex[:8].upper()}"

PRODUCTS = [
    {
        "id": "kuru-toga-mechanical-pencil",
        "name": "Kuru Toga Mechanical Pencil",
        "description": "A unique gear rotates the lead as you write, keeping it sharp for a comfortable writing experience.",
        "price": 13500,
        "stock": 20,
        "image": "assets/kuru-toga-mechanical-pencil.jpg",
    },
    {
        "id": "oria-electric-screwdriver-set",
        "name": "ORIA Electric Screwdriver (SET)",
        "description": "A versatile, precise tool for repair and assembly tasks, particularly with electronics and small devices.",
        "price": 99800,
        "stock": 10,
        "image": "assets/oria-electric-screwdriver-set.jpg",
    },
    {
        "id": "fnirsi-hs-02-intelligent-soldering-iron",
        "name": "FNIRSI HS-02 Soldering Iron",
        "description": "Ideal for electronic component repair, jewellery repair, circuit board soldering, and micro soldering.",
        "price": 370000,
        "stock": 10,
        "image": "assets/fnirsi-hs-02-intelligent-soldering-iron.jpg",
    },
    {
        "id": "hifiman-he400se",
        "name": "HIFIMAN HE400SE",
        "description": "A go-to model for taking your first step into the world of planar sound.",
        "price": 589900,
        "stock": 5,
        "image": "assets/hifiman-he400se.jpg",
    },
    {
        "id": "axial-scx30-k10-rtr",
        "name": "Axial SCX30 K10 RTR",
        "description": "Conveniently small yet high-performance, whether you're adventuring indoors or on outdoor trails.",
        "price": 920000,
        "stock": 5,
        "image": "assets/axial-scx30-k10-rtr.jpg",
    },
    {
        "id": "arduino-uno-q-4gb",
        "name": "Arduino UNO Q 4GB",
        "description": 'The UNO Q 4GB features a unique "Split-Processing" design that allows you to manage tasks where they belong.',
        "price": 800000,
        "stock": 5,
        "image": "assets/arduino-uno-q-4gb.avif",
    },
    {
        "id": "surron-light-bee-x",
        "name": "Surron Light Bee X",
        "description": "Born with pure cross-country genes, love at first sight.",
        "price": 39000000,
        "stock": 2,
        "image": "assets/surron-light-bee-x.jpg",
    },
]


def ensure_cobol_backend():
    if (
        COBOL_EXECUTABLE.exists()
        and COBOL_EXECUTABLE.stat().st_mtime >= COBOL_SOURCE.stat().st_mtime
    ):
        return
    subprocess.run(
        ["cobc", "-x", "-o", str(COBOL_EXECUTABLE), str(COBOL_SOURCE)],
        cwd=ROOT,
        check=True,
    )


def calculate_order(items):
    quantities = {product["id"]: 0 for product in PRODUCTS}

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

    cobol_input = "".join(
        f"{quantities[product['id']]:03d}" for product in PRODUCTS
    ) + "\n"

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
    if fields[0] != "OK" or len(fields) != len(PRODUCTS) + 4:
        raise RuntimeError("COBOL returned an invalid result.")

    subtotals = [
        int(fields[index]) for index in range(1, len(PRODUCTS) + 1)
    ]
    subtotal_index = len(PRODUCTS) + 1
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
        "subtotal": int(fields[subtotal_index]),
        "shipping": int(fields[subtotal_index + 1]),
        "total": int(fields[subtotal_index + 2]),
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
            ".avif": "image/avif",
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
            result["orderId"] = generate_order_id()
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
