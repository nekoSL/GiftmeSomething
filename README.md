# GiftmeSomething

## Shopping checkout

This project runs a local API and uses a compiled GnuCOBOL program for order
validation and calculations.

1. Install GnuCOBOL:
   `sudo apt-get install gnucobol`
2. Start the application:
   `python3 server.py`
3. Open `http://localhost:8000`

Available quantities can be selected on each product card. The shopping bag
posts the quantities to `/api/order`; the server validates the request,
invokes COBOL, and returns the final order calculation.

## API

The storefront is served by a Python `http.server` application in `server.py`.
It also provides JSON endpoints:

- `GET /api/products` returns the product catalog, including names, prices,
  and available stock.
- `POST /api/order` accepts an `items` array containing a product `id` and
  a whole-number `quantity`, for example:

  ```json
  {
    "items": [
      { "id": "sunday-set", "quantity": 1 },
      { "id": "little-glow", "quantity": 2 }
    ]
  }
  ```

Successful responses include each line's quantity and subtotal, the merchandise
subtotal, shipping cost, and final total. All amounts are represented as integer
centavo values. The API returns a `400` JSON response for invalid product IDs,
negative or non-integer quantities, quantities above stock, empty orders, or
malformed JSON.

## COBOL calculation

`gift_order.cob` is the calculation engine. The Python server compiles it to the
`gift_order` executable automatically at startup when needed. It receives three
fixed-width quantities: Sunday Set, Little Glow, and Pocketful of Joy.

COBOL checks that the quantities are numeric and in stock, rejects an empty
order, calculates each line subtotal, and computes shipping. Orders with a
subtotal of ₱500 or more receive free shipping; other orders receive ₱50
shipping. COBOL prints either an `OK|...` or `ERROR|...` pipe-delimited result.

## How the API and COBOL work together

1. The browser adds or removes quantities in `app.js`.
2. When the shopping bag is opened or an order is placed, the browser sends the
   cart to `POST /api/order`.
3. `server.py` checks the JSON structure and converts the three product
   quantities into the fixed-width input expected by COBOL.
4. The server starts the compiled COBOL executable and passes the quantities over
   standard input.
5. COBOL validates stock, performs the calculations, and prints the result over
   standard output.
6. Python parses that result, turns it into the catalog's item data and
   order summary, and returns it to the browser as JSON.
