import re
import unittest
from pathlib import Path

import server


class OrderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server.ensure_cobol_backend()

    def test_order_id_has_storefront_format(self):
        order_id = server.generate_order_id()
        self.assertRegex(order_id, r"^GMS-[0-9A-F]{8}$")

    def test_catalog_product_order_is_calculated(self):
        order = server.calculate_order(
            [{"id": product["id"], "quantity": 1} for product in server.PRODUCTS]
        )

        self.assertEqual(
            [item["id"] for item in order["items"]],
            [product["id"] for product in server.PRODUCTS],
        )
        self.assertEqual(
            order["subtotal"],
            sum(product["price"] for product in server.PRODUCTS),
        )
        self.assertEqual(order["shipping"], 0)
        self.assertEqual(order["total"], order["subtotal"])

    def test_storefront_cards_match_api_catalog(self):
        markup = (Path(__file__).parent / "index.html").read_text()
        cards = re.findall(
            r'<article class="product-card" data-product-id="([^"]+)" data-stock="(\d+)">',
            markup,
        )

        self.assertEqual(
            cards,
            [(product["id"], str(product["stock"])) for product in server.PRODUCTS],
        )
        self.assertEqual(
            [(product["name"], product["price"], product["stock"]) for product in server.PRODUCTS],
            [
                ("Kuru Toga Mechanical Pencil", 13500, 20),
                ("ORIA Electric Screwdriver (SET)", 99800, 10),
                ("FNIRSI HS-02 Soldering Iron", 370000, 10),
                ("HIFIMAN HE400SE", 589900, 5),
                ("Axial SCX30 K10 RTR", 920000, 5),
                ("Arduino UNO Q 4GB", 800000, 5),
                ("Surron Light Bee X", 39000000, 2),
            ],
        )
        self.assertEqual(
            re.findall(r'<span class="product-price">(.*?)</span>', markup),
            ["₱135.00", "₱998.00", "₱3,700.00", "₱5,899.00", "₱9,200.00", "₱8,000.00", "₱390,000.00"],
        )
        self.assertEqual(
            re.findall(r'<img class="product-photo" src="([^"]+)"', markup),
            [product["image"] for product in server.PRODUCTS],
        )
        for product in server.PRODUCTS:
            self.assertIn(product["description"], markup)
        self.assertTrue(
            all((Path(__file__).parent / product["image"]).is_file() for product in server.PRODUCTS)
        )

    def test_about_cobol_sample_matches_catalog(self):
        markup = (Path(__file__).parent / "index.html").read_text()
        match = re.search(
            r'<pre aria-label="COBOL source code for the Gift Me Something storefront">'
            r"<code>(.*?)</code></pre>",
            markup,
            re.DOTALL,
        )
        self.assertIsNotNone(match)
        code = re.sub(r"<[^>]+>", "", match.group(1))

        for index, product in enumerate(server.PRODUCTS, start=1):
            self.assertIn(product["name"].upper(), code)
            self.assertIn(
                f"MOVE {product['price']} TO GIFT-PRICE-CENTAVOS({index})",
                code,
            )
            self.assertIn(
                f"MOVE {product['stock']} TO GIFT-STOCK({index})",
                code,
            )

    def test_cobol_rejects_new_product_over_stock(self):
        product = server.PRODUCTS[-1]

        with self.assertRaisesRegex(ValueError, re.escape(product["name"])):
            server.calculate_order(
                [{"id": product["id"], "quantity": product["stock"] + 1}]
            )

    def test_surron_price_fits_cobol_amount_fields(self):
        order = server.calculate_order(
            [{"id": "surron-light-bee-x", "quantity": 2}]
        )

        self.assertEqual(order["subtotal"], 78000000)
        self.assertEqual(order["shipping"], 0)
        self.assertEqual(order["total"], 78000000)

    def test_receipt_data_is_included_in_calculated_order(self):
        order = server.calculate_order(
            [{"id": "kuru-toga-mechanical-pencil", "quantity": 2}]
        )

        self.assertEqual(len(order["items"]), 1)
        self.assertEqual(order["items"][0]["quantity"], 2)
        self.assertEqual(order["items"][0]["unitPrice"], 13500)
        self.assertEqual(order["items"][0]["subtotal"], 27000)
        self.assertEqual(order["subtotal"], 27000)
        self.assertEqual(order["shipping"], 5000)
        self.assertEqual(order["total"], 32000)

    def test_checkout_receipt_markup_and_print_action_exist(self):
        markup = (Path(__file__).parent / "index.html").read_text()
        script = (Path(__file__).parent / "app.js").read_text()

        for data_attribute in (
            "data-payment-receipt-items",
            "data-payment-subtotal",
            "data-payment-shipping",
            "data-payment-receipt-total",
            "data-payment-print",
        ):
            self.assertIn(data_attribute, markup)
        self.assertIn("renderPaymentReceipt(order)", script)
        self.assertIn("window.print()", script)


if __name__ == "__main__":
    unittest.main()
