       IDENTIFICATION DIVISION.
       PROGRAM-ID. GIFT-ORDER.

       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-INPUT             PIC X(21).
       01 WS-PRODUCT-TABLE.
          05 WS-PRODUCT OCCURS 7 TIMES.
             10 WS-PRODUCT-NAME PIC X(40).
             10 WS-PRODUCT-STOCK PIC 9(3).
             10 WS-PRODUCT-PRICE PIC 9(9).
             10 WS-PRODUCT-QTY PIC 9(3).
             10 WS-PRODUCT-SUBTOTAL PIC 9(9).
       01 WS-INDEX             PIC 99 VALUE ZERO.
       01 WS-INPUT-START       PIC 99 VALUE ZERO.
       01 WS-SUBTOTAL          PIC 9(9) VALUE ZERO.
       01 WS-SHIPPING          PIC 9(7) VALUE ZERO.
       01 WS-TOTAL             PIC 9(9) VALUE ZERO.
       01 WS-ERROR             PIC X(80) VALUE SPACES.

       PROCEDURE DIVISION.
       MAIN-PROCEDURE.
           PERFORM INITIALIZE-PRODUCTS
           MOVE SPACES TO WS-INPUT
           ACCEPT WS-INPUT

           PERFORM VARYING WS-INDEX FROM 1 BY 1
               UNTIL WS-INDEX > 7
               COMPUTE WS-INPUT-START =
                   ((WS-INDEX - 1) * 3) + 1
               IF WS-INPUT(WS-INPUT-START:3) IS NOT NUMERIC
                   MOVE "Quantities must be whole numbers."
                       TO WS-ERROR
                   PERFORM PRINT-ERROR
                   STOP RUN
               END-IF

               MOVE WS-INPUT(WS-INPUT-START:3)
                   TO WS-PRODUCT-QTY(WS-INDEX)
               IF WS-PRODUCT-QTY(WS-INDEX) >
                   WS-PRODUCT-STOCK(WS-INDEX)
                   MOVE SPACES TO WS-ERROR
                   STRING FUNCTION TRIM(
                       WS-PRODUCT-NAME(WS-INDEX))
                       DELIMITED BY SIZE
                       " exceeds available stock."
                       DELIMITED BY SIZE
                       INTO WS-ERROR
                   END-STRING
                   PERFORM PRINT-ERROR
                   STOP RUN
               END-IF

               COMPUTE WS-PRODUCT-SUBTOTAL(WS-INDEX) =
                   WS-PRODUCT-QTY(WS-INDEX) *
                   WS-PRODUCT-PRICE(WS-INDEX)
               ADD WS-PRODUCT-SUBTOTAL(WS-INDEX)
                   TO WS-SUBTOTAL
           END-PERFORM

           IF WS-SUBTOTAL = ZERO
               MOVE "Add at least one product to the order."
                   TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           IF WS-SUBTOTAL >= 50000
               MOVE ZERO TO WS-SHIPPING
           ELSE
               MOVE 5000 TO WS-SHIPPING
           END-IF

           COMPUTE WS-TOTAL = WS-SUBTOTAL + WS-SHIPPING

           DISPLAY "OK|" WITH NO ADVANCING
           PERFORM VARYING WS-INDEX FROM 1 BY 1
               UNTIL WS-INDEX > 7
               DISPLAY WS-PRODUCT-SUBTOTAL(WS-INDEX) "|"
                   WITH NO ADVANCING
           END-PERFORM
           DISPLAY WS-SUBTOTAL "|" WS-SHIPPING "|" WS-TOTAL
           STOP RUN.

       INITIALIZE-PRODUCTS.
           INITIALIZE WS-PRODUCT-TABLE
           MOVE "Kuru Toga Mechanical Pencil"
               TO WS-PRODUCT-NAME(1)
           MOVE 20 TO WS-PRODUCT-STOCK(1)
           MOVE 13500 TO WS-PRODUCT-PRICE(1)
           MOVE "ORIA Electric Screwdriver (SET)"
               TO WS-PRODUCT-NAME(2)
           MOVE 10 TO WS-PRODUCT-STOCK(2)
           MOVE 99800 TO WS-PRODUCT-PRICE(2)
           MOVE "FNIRSI HS-02 Soldering Iron"
               TO WS-PRODUCT-NAME(3)
           MOVE 10 TO WS-PRODUCT-STOCK(3)
           MOVE 370000 TO WS-PRODUCT-PRICE(3)
           MOVE "HIFIMAN HE400SE" TO WS-PRODUCT-NAME(4)
           MOVE 5 TO WS-PRODUCT-STOCK(4)
           MOVE 589900 TO WS-PRODUCT-PRICE(4)
           MOVE "Axial SCX30 K10 RTR" TO WS-PRODUCT-NAME(5)
           MOVE 5 TO WS-PRODUCT-STOCK(5)
           MOVE 920000 TO WS-PRODUCT-PRICE(5)
           MOVE "Arduino UNO Q 4GB" TO WS-PRODUCT-NAME(6)
           MOVE 5 TO WS-PRODUCT-STOCK(6)
           MOVE 800000 TO WS-PRODUCT-PRICE(6)
           MOVE "Surron Light Bee X" TO WS-PRODUCT-NAME(7)
           MOVE 2 TO WS-PRODUCT-STOCK(7)
           MOVE 39000000 TO WS-PRODUCT-PRICE(7)
           .

       PRINT-ERROR.
           DISPLAY "ERROR|" WS-ERROR
           .
