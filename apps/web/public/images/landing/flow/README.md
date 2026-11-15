# Workflow carousel stickers

Eight individual PNG stickers generated with the built-in `image_gen` tool for the
landing-page step carousel. Each file has real alpha transparency; no rectangular
background is part of the artwork. The adjacent `.png.json` files record the exact
generation prompts, source files, and cleanup prompts where used.

1. `01-menu-setup.png`: editing a restaurant menu.
2. `02-table-qr.png`: placing a QR stand on a table.
3. `03-guest-order.png`: choosing and ordering food on a phone.
4. `04-team-receives-order.png`: a new order arriving on the staff tablet.
5. `05-kitchen-prepares.png`: a chef preparing the meal.
6. `06-staff-serves.png`: a server carrying the finished food.
7. `07-table-bill.png`: combining food and drinks into a single bill.
8. `08-payment-complete.png`: confirming payment at the terminal.

The QR pattern, menu, bill and terminal are explanatory illustrations, not working
controls or proof of a real order or payment. Carousel content, image paths and
accessible descriptions live in `apps/web/data/static/public-site.ts`.
