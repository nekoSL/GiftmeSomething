# GiftmeSomething

## Shopping checkout

This project runs a local API and uses a compiled GnuCOBOL program for order
validation and calculations.

1. Install GnuCOBOL:
   `sudo apt-get install gnucobol`
2. Start the application:
   `python3 server.py`
3. Open `http://localhost:8000`

Click a product image to view its details and add it to your bag. Quantities can
also be adjusted on each product card or with the `−` and `+` controls in the
shopping bag. Changes are checked against available stock, and the bag requests
an updated order calculation from `/api/order`. After a successful calculation,
**Place order** shows the GCash payment QR image at `assets/payment-qr.jpg`, the
order ID, amount due, and an itemized receipt. The receipt lists each purchased
item's quantity, unit price, and line subtotal, followed by the merchandise
subtotal, shipping cost, and final total. The **Print receipt** button opens the
browser print dialog. Payment is not verified automatically.

## API

The storefront is served by a Python `http.server` application in `server.py`.
It also provides JSON endpoints:

- `GET /api/products` returns the product catalog, including names,
  descriptions, image paths, prices, and available stock. Prices are integer
  centavo values.
- `POST /api/order` accepts an `items` array containing a product `id` and
  a whole-number `quantity`, for example:

  ```json
  {
    "items": [
      { "id": "kuru-toga-mechanical-pencil", "quantity": 1 },
      { "id": "oria-electric-screwdriver-set", "quantity": 1 },
      { "id": "fnirsi-hs-02-intelligent-soldering-iron", "quantity": 1 },
      { "id": "hifiman-he400se", "quantity": 1 },
      { "id": "axial-scx30-k10-rtr", "quantity": 1 },
      { "id": "arduino-uno-q-4gb", "quantity": 1 },
      { "id": "surron-light-bee-x", "quantity": 1 }
    ]
  }
  ```

Successful `POST /api/order` responses have this shape:

```json
{
  "ok": true,
  "order": {
    "items": [
      {
        "id": "kuru-toga-mechanical-pencil",
        "name": "Kuru Toga Mechanical Pencil",
        "description": "A unique gear rotates the lead as you write.",
        "quantity": 2,
        "unitPrice": 13500,
        "subtotal": 27000
      }
    ],
    "subtotal": 27000,
    "shipping": 5000,
    "total": 32000,
    "orderId": "GMS-DB6FE5CD"
  }
}
```

The successful response includes each purchased line's name, description,
quantity, unit price, and subtotal; the merchandise subtotal, shipping cost,
final total, and storefront order ID. All amounts are integer centavo values.
The browser uses these fields to render the payment summary and itemized receipt.
The API returns a `400` JSON response for invalid product IDs, negative or
non-integer quantities, quantities above stock, empty orders, or malformed JSON.

## COBOL calculation

`gift_order.cob` is the calculation engine. The Python server compiles it to the
`gift_order` executable automatically at startup when needed. It receives a
twenty-one-digit input line with one three-digit, fixed-width quantity per product.

COBOL checks that the quantities are numeric and in stock, rejects an empty
order, calculates each line subtotal, and computes shipping. Orders with a
subtotal of ₱500 or more receive free shipping; other orders receive ₱50
shipping. COBOL prints either an `OK|...` or `ERROR|...` pipe-delimited result.
The result supplies the line and order totals consumed by `server.py`; receipt
rendering, dates, and printing remain presentation concerns handled by the
browser and do not alter the COBOL calculation contract.

## How the API and COBOL work together

1. The browser adds or removes quantities in `app.js`, including from the
   product popup and shopping bag controls.
2. When the shopping bag is opened, its quantities change, or an order is
   placed, the browser sends the full cart to `POST /api/order`.
3. `server.py` checks the JSON structure and converts the product
   quantities into the fixed-width input expected by COBOL.
4. The server starts the compiled COBOL executable and passes the quantities over
   standard input.
5. COBOL validates stock, performs the calculations, and prints the result over
   standard output.
6. Python parses that result, turns it into the catalog's item data and
   order summary, and returns it to the browser as JSON.

## Tests

Run the checkout tests with:

```sh
python3 -m unittest -v test_server
```
