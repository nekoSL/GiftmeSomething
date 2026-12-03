       IDENTIFICATION DIVISION.
       PROGRAM-ID. GIFT-ORDER.

       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-INPUT             PIC X(9).
       01 WS-QTY-1             PIC 9(3) VALUE ZERO.
       01 WS-QTY-2             PIC 9(3) VALUE ZERO.
       01 WS-QTY-3             PIC 9(3) VALUE ZERO.
       01 WS-STOCK-1           PIC 9(3) VALUE 12.
       01 WS-STOCK-2           PIC 9(3) VALUE 15.
       01 WS-STOCK-3           PIC 9(3) VALUE 20.
       01 WS-PRICE-1           PIC 9(7) VALUE 28000.
       01 WS-PRICE-2           PIC 9(7) VALUE 22000.
       01 WS-PRICE-3           PIC 9(7) VALUE 18000.
       01 WS-SUBTOTAL-1        PIC 9(7) VALUE ZERO.
       01 WS-SUBTOTAL-2        PIC 9(7) VALUE ZERO.
       01 WS-SUBTOTAL-3        PIC 9(7) VALUE ZERO.
       01 WS-SUBTOTAL          PIC 9(7) VALUE ZERO.
       01 WS-SHIPPING          PIC 9(7) VALUE ZERO.
       01 WS-TOTAL             PIC 9(7) VALUE ZERO.
       01 WS-ERROR             PIC X(80) VALUE SPACES.

       PROCEDURE DIVISION.
       MAIN-PROCEDURE.
           MOVE SPACES TO WS-INPUT
           ACCEPT WS-INPUT

           IF WS-INPUT(1:3) IS NOT NUMERIC
              OR WS-INPUT(4:3) IS NOT NUMERIC
              OR WS-INPUT(7:3) IS NOT NUMERIC
               MOVE "Quantities must be whole numbers." TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           MOVE WS-INPUT(1:3) TO WS-QTY-1
           MOVE WS-INPUT(4:3) TO WS-QTY-2
           MOVE WS-INPUT(7:3) TO WS-QTY-3

           IF WS-QTY-1 > WS-STOCK-1
               MOVE "Sunday Set exceeds available stock." TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           IF WS-QTY-2 > WS-STOCK-2
               MOVE "Little Glow exceeds available stock." TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           IF WS-QTY-3 > WS-STOCK-3
               MOVE "Pocketful of Joy exceeds stock." TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           COMPUTE WS-SUBTOTAL-1 = WS-QTY-1 * WS-PRICE-1
           COMPUTE WS-SUBTOTAL-2 = WS-QTY-2 * WS-PRICE-2
           COMPUTE WS-SUBTOTAL-3 = WS-QTY-3 * WS-PRICE-3
           COMPUTE WS-SUBTOTAL =
               WS-SUBTOTAL-1 + WS-SUBTOTAL-2 + WS-SUBTOTAL-3

           IF WS-SUBTOTAL = ZERO
               MOVE "Add at least one product to the order." TO WS-ERROR
               PERFORM PRINT-ERROR
               STOP RUN
           END-IF

           IF WS-SUBTOTAL >= 50000
               MOVE ZERO TO WS-SHIPPING
           ELSE
               MOVE 5000 TO WS-SHIPPING
           END-IF

           COMPUTE WS-TOTAL = WS-SUBTOTAL + WS-SHIPPING

           DISPLAY "OK|" WS-SUBTOTAL-1 "|" WS-SUBTOTAL-2 "|"
                   WS-SUBTOTAL-3 "|" WS-SUBTOTAL "|" WS-SHIPPING "|"
                   WS-TOTAL
           STOP RUN.

       PRINT-ERROR.
           DISPLAY "ERROR|" WS-ERROR
           .
