# Changelog

## 2.17.0 — 31 Dec 2026 · rules that changed
- **GST & restaurant service** (More): checks menu rates against GST from 22 Sep 2025 (bakers’ wares, namkeen, chocolate, ice cream 5%; khakhra, pizza bread, chapati, roti, plain bread nil), warns on an 18% default and sets the ticked items, filling blank HSNs. Bill lines keep their rate, so old bills don’t change
- **Restaurant service**: dine-in (or every counter) bill at 5% without input tax credit under SAC 996331; the invoice shows the SAC and note, the HSN summary a restaurant-service row, and the Tally day book a separate sales ledger. Each order remembers whether it was billed this way
- **Delivery apps** (More): any number of apps with commission %, fixed fee and GST on fees; shown at the counter as order types, with an optional extra fee per order. Sales & profit shows orders, sales, app fees, net and net % per channel, with takeaway and dine-in apart
- **Customer data & privacy** (DPDP Act and 2025 Rules): consent for wishes and offers recorded with date and person; a privacy notice to send on WhatsApp; wishes and broadcasts skip those who said no, with an “only those who agreed” filter; a retention period with erasing of inactive customers; erasing a customer keeps amounts but removes their name, flat, phone and notes; a breach log with the 72-hour report deadline
- **Recalls**: started from a GRN or batch trace with every customer listed, a WhatsApp message and a tick once told; class, quantity recovered, FoSCoS date and action; open recalls show as a count under Quality & upkeep
- **Licences**: a “Doesn’t expire” option for FSSAI licences issued from 1 Apr 2026
- **Nutrition labels**: nutrition per 100 g and serve size on a menu item; labels print the table with % of the daily value per serve, with sugars, saturated fat and sodium in bold, larger type (labelling amendment in force 1 Jul 2026)

## 2.16.1 — 24 Dec 2026 · security fix
- Excel import and export now use SheetJS 0.20.3 from the SheetJS CDN, with an integrity check. The old 0.18.5 copy could be made to misbehave by a crafted .xlsx file (CVE-2023-30533, CVE-2024-22363); fixed versions are not published on npm

## 2.16.0 — 22 Oct 2026 · ERP gaps closed (from the SAP comparison)
- Sales: quotations (validity, WhatsApp, print, one tap to an order); standing orders made two days ahead with skip and pause; price lists by customer group; credit limits with management override; credit notes for returns (Tally Credit Note, less sales returns in the P&L); birthdays and anniversaries with greetings; WhatsApp broadcasts by customer group
- Buying: supplier bill against the GRN and PO rates, accepted or held; rate contracts used first on POs and flagged on GRNs; returnable crates and trays out with customers, outlets and suppliers; lot tracing from GRN to batches to customers (recall list) and back
- Production: next 7 days of finished goods and materials with the day each runs short and draft POs; keep-ready levels per weekday from an 8-week sales forecast; actual yield of semi-finished runs and labour (people × hours) on batches and work orders, shown in Analytics
- Quality & upkeep (new group): goods-receipt inspection with rejections onto a debit note; daily food-safety logs with corrective actions and a printable month; complaints with root cause and action; licences and certificates with expiry reminders; equipment with service schedules, breakdowns and repair costs
- Controls: approval limits for discounts, refunds, stock write-offs and buyer-approved POs, approved on the spot with an admin or management PIN and logged; audit trail of every change with who, when, device and what changed

## 2.15.0 — 20 Oct 2026 · analytics and report periods
- Analytics section (Reports & analytics): Overview, Sales, Production, Buying and Stock dashboards with trends against the previous period, and Explore for slicing sales lines, payments, production, purchases or stock movements by any dimension and measure, with filters, bar or line charts, a table with totals and shares, CSV download and saved views shared with the team
- Every report has a period picker: today, yesterday, this or last week, this or last month, quarter, this or last financial year, last 30 or 90 days, all time, or a custom from–to range (Cost & stock reports, Sales & profit, Analytics)

## 2.14.1 — 20 Oct 2026 · simpler navigation
- Screens in four groups: Orders, Make, Stock and Buying (Buying split out of Stores); on a computer the sidebar shows them as headers that open and close, the current group always open, plus Reports & records
- Counts of what needs attention on many more tabs, chips and closed headers: red for overdue or owed (payments, late orders, low stock, expired pieces, overdue supplier bills, late POs, yesterday's day close, backup due), yellow for today's to-dos (deliveries, items to bake, work orders, incoming transfers, POs to approve)
- Phones get a Buying button in the bottom bar

## 2.14.0 — 19 Oct 2026 · good-to-haves
- Counter: split payment across UPI, cash and card (and when settling a table); split a table's bill by items, each guest paying their part
- Charges and discounts: delivery, packing and one-off charges on the counter and order form (taxed, on bills and invoices, own Tally ledger); custom % or ₹ discounts; coupons with % or ₹ off, minimum bill and end date (Business settings); orders import/export has a Discount ₹ column
- Allergens on materials, carried through every BOM level to menu items, with "may contain", food type and net quantity; printable product labels (2 or 3 across) from a batch or item with ingredients largest first, allergens, MRP, batch, made and best-before dates and FSSAI licence
- Reports: Profit & loss (sales, materials used from opening and closing stock, gross profit, monthly overheads, net profit); Stock value at period end by location at that day's cost; Reorder with suggested levels from 30-day use and supplier lead time, set in one go; price rises over an alert % in Buying and flagged on GRN lines; HSN-wise sales summary in Tax with CSV
- Suppliers have a lead time (also in the suppliers import)
- Purchase orders print as a document with both GSTINs, rates, tax and amount in words
- Security: PINs stored as salted hashes (older PINs converted automatically); removing a person removes their Drive folder access
- Sync health: every device with who used it last and when it last synced, quiet ones in red

## 2.13.0 — 19 Oct 2026 · import & export for every data type
- New templates and imports: Customers (phone, notes, advance held; customers can exist before their first order), Users & roles (role, Restaurant / ERP, location, email; admins and PINs stay in More → Users), Locations (kitchens and outlets), Payments (against order numbers, or advances), Purchase orders (draft or approved), GRNs (past purchases: add stock and become supplier bills) and Supplier payments (against chosen bills)
- Suppliers import adds credit days, other names and an opening balance with its date, shown as the first bill in the ledger (negative = an advance)
- New exports: Work orders, Stock-takes, Purchase returns, Day closes and Stock movements
- Re-importing an export skips payments, GRNs, POs and supplier payments already in the app; export-only columns (spend, balance, state) are ignored on import
- The Import & export screen lists masters first, then counts and transactions, then what the app records itself
- A customer's page shows their notes; saving a phone updates their customer record too

## 2.12.0 — 19 Oct 2026
- Backups: with cloud sync on, an admin's phone saves a full backup to the Drive folder every week, keeping the last four; admins are reminded when a week passes without one; restore from any of them in More → Backup
- Customer advances and credit: take an advance, use credit on unpaid orders, refund credit; refunds on cancelled or overpaid orders
- Day close (Orders): each person counts cash, UPI and card against what the app recorded for them, with opening float, paid-outs and short / over; past closes listed, printable
- Tax invoice (A4) and counter receipt (58 / 80 mm) from any order; invoice numbers per financial year and device; address, state, invoice prefix and HSN in Business settings, HSN per item; optional receipt after every counter sale
- Stock-take (Stores): count a location in one sheet, a reason per difference, saved as one ST-numbered stock-take with the value by reason; printable blank count sheet
- Pre-order details: delivery time slot, cake message, weight / size, flavour / theme and the advance to confirm; delivery run sorted by slot
- Purchase returns (Stores): debit notes against a GRN (up to what it brought in) or any supplier, with reason; stock off at cost, supplier balance reduced; Debit Note vouchers in the Tally day book and tax summary; undo
- Recipe versions: changing a recipe asks from when it applies (or marks it a correction); food cost and work-order standards use the recipe in force on the date; earlier recipes listed in the editor
- Supplier payments: tick the bills a payment is for; overpayment held as an advance; ageing buckets per supplier and in the table; bills due this week
- Numbering: with two or more phones each gets a letter (PA-58, PB-12), so offline phones never issue the same order, batch or document number
- Speed: screens reuse computed data until something changes; history is tidied daily (superseded changes older than 120 days dropped) and the device's Drive files are rewritten compactly

## 2.11.1 — 18 Oct 2026 · audit fixes
- Money: cancelling a paid order offers to refund it; a cancelled order with money on it, or one paid above its total, shows a refund button; deleting an order with money received is refused; a part payment above what's owed is refused instead of being cut down silently; Undo sale can't reverse twice
- Tax: orders saved before tax was switched on stay untaxed when ticked delivered or edited; repeat orders start fresh (no "bill sent", today's tax); bill summaries no longer invent a discount when the menu price rises later
- Counter: a double tap on Open table can't create two tabs
- WhatsApp reading: times ("7.30 pm") and weights ("1.5 kg") aren't read as dates; quantities pair with items in the order written; "do" means two only before an item; "sun dried tomato" stays an item; "here" is ignored
- Costing: undoing a purchase or GRN removes its money from the average and its price from "last price"; opening stock is valued at the material's own price; stock below zero no longer skews the average
- Stock: counts, wastage and lot discards apply to the location being viewed; a move can be reversed only once and not when it belongs to a document; a batch or GRN or transfer can't be undone twice; undoing a batch puts back pieces discarded from it; pieces past shelf life come off where they are; materials on open POs or work orders can't be deleted; best-before day still counts as usable; small quantities in work orders are entered in g / ml
- Purchasing: a PO can't list a material twice (older ones are counted per material); drafts count as on order, so the reorder banner and indent don't draft twice, and the indent no longer subtracts what's on order twice; supplier names match regardless of spaces and case; a supplier payment reverses only once; a GRN against a PO recalculates its amount when the quantity changes and is refused once the PO is closed or cancelled; a transfer can't be received above what was sent, or after it was undone; document numbers stay in sequence for prefixes ending in a digit
- Tally: customers or suppliers named like an account ledger (e.g. "Cash") get a suffix; party groups no longer depend on names containing "GST" or "Tax"; receipts of deleted orders stay with their customer
- Security: names with HTML in them can't run as code (location chips); switching into an admin or management login needs that person's PIN; a device that already holds a team's data can't "Start fresh" over the business settings
- Sync: a new or changed folder receives the device's whole history; restored backups are published to other devices; a lock check waits for the sync already running; editing locks renew rarely and keep their start time; open editors (PO, work orders, supplier payment) no longer lose typing when data syncs
- Imports: duplicate rows in stock or finished-goods counts are rejected; a blank unit on a new material means kg / L; a blank Keep ready no longer resets items to 0
- Offline: a new version always caches fresh files; the maskable icon is cached

## 2.11.0 — 18 Oct 2026
- Requirement calculator (Planning): any mix of menu items and semi-finished, typed in or pulled from an order, worked out through every BOM level into semi-finished to make and raw and packing materials. Net of stock and open POs (what to buy) or full quantity; whole runs or exact quantities; a by-product breakdown when combining products; print, share, copy or draft purchase orders. Nothing is recorded
- Batch card: one compact table per step (semi-finished made in the batch marked "from step n", stock shown on screen); the repeated "all materials" list is gone (a short list of materials used in more than one step remains on screen); the printed card is tightly spaced on a white page and the PDF is named after the card

## 2.10.0 — 18 Oct 2026
- Editing locks: opening a saved order, menu item, material, PO, work order, transfer receipt, batch, person or the business settings locks it for everyone else until it's saved or closed. Others see who is editing and since when (and a 🔒 line on the record's page); the admin can take over. Locks lapse 8 minutes after the editor's app goes quiet. Because devices sync about once a minute, saving also checks whether someone else saved the record after it was opened and asks before overwriting
- Day book in Tally's shape: Sales, Receipt, Purchase and Payment vouchers with ledger entries (party, sales/purchase, CGST/SGST per rate, round off, cash/bank), a Day Book view, Tally XML for ledgers (Sundry Debtors/Creditors with GSTIN, account ledgers) and for vouchers, and an Excel copy in Day Book columns. Ledger names are set once to match the Tally company
- Grid or lines on every list screen and the Customers and Menu drawers: Today, Payments, Delivery run, bake boards, BOM and Import & export gain table views; Planning, Finished goods and Reports gain card views. Tables in drawers sort and filter too

## 2.9.0 — 18 Oct 2026
- Purchase orders: raise, approve (admin or management; managers can raise but not approve), send to the supplier on WhatsApp, receive in one or more GRNs against the PO with a warning when the bill's rate differs, or close short. Planning's indent and a reorder banner draft POs per usual supplier for what's short after stock and anything already on order, rounded up to whole packs at each supplier's last price
- Suppliers & payables: what is owed to each supplier from their GRNs, overdue by credit days, ledger with running balance, payments (bank, UPI, cash, cheque with reference) that settle the oldest bills first, reversals, WhatsApp statements
- Work orders: created from Planning or a batch card; materials issued from the store (warned when the store shows less); completed with good and spoiled pieces, semi-finished runs and unused returns. The batch is recorded at what was really used, with variance against the BOM for the actual output by material, in quantity and value. Undoing the batch returns everything issued
- Costing: weighted average of stock on hand by default (or last purchase price in Business settings)
- Buying packs per material (bag of 50 kg, carton of 100) as units on POs and GRNs
- Material lots and expiry: GRN lines take a best-before date (filled from the material's usable days) and a lot number; stock is used oldest first; expired and expiring lots show a banner and a filter in Inventory and can be discarded
- Cost & stock reports: food cost, wastage, production variance, stock ageing, buying (spend by supplier and price movement), tax on sales against claimable tax on purchases, and a day-book CSV for the accountant
- GRNs, purchase orders, payables and work orders are available without ERP mode too, under Stores and Make

## 2.8.0 — 18 Oct 2026
- Planning screen: for any date, finished goods to make (suggested from pre-orders and kept-ready levels, or outlet needs in ERP; editable and saved for everyone), semi-finished to make level by level in whole runs, and the indent of raw and packing materials through every BOM level, as a purchase indent (shortfall) or a store issue (full quantity). Share, copy or print; print the whole day's plan
- Batch cards: pick a menu item or semi-finished material and type a batch size; every ingredient is recalculated at once, step by step with a total, cost and stock check. Semi-finished made in the batch or taken from stock. Print with tick boxes and sign-offs, share, or record the batch
- New batch: piece counts and semi-finished runs can be typed, and materials recalculate as you type
- Screens grouped into Orders, Make and Stores: one bottom-bar button each on phones (opens the screen used last, with a strip of the others on top), headed sections in the desktop sidebar
- Grid or lines switch on orders, batches, inventory, production, GRNs and transfers (inventory gains a table view). Every table sorts by any column and, when longer than a few rows, filters per column, with number comparisons such as "> 2 kg"
- BOM editor: + New material creates a material that isn't in inventory and adds it as a line
- Fixed: adding a line in a BOM (or any change in a drawer) jumped back to the top; drawers now keep their place and the cursor. Pages keep open cards and scroll positions in inner panes when they refresh
- Fixed: saving a material or menu item whose name already had a namesake (for example from an import or two devices) said it already exists; only a new or changed name is checked now, and a clash offers to open the existing record. Saving says "Changes saved"; saving from the BOM screen returns there
- Plan & explode moved from BOM to Planning

## 2.7.0 — 18 Oct 2026
- Fixed: Pick date on Today (and other date chips) didn't open on desktop browsers
- Mark as delivered: "Delivered, not paid yet" is now the first option
- Shelf life per menu item (default 30 days for cookies, 3 days for everything else). Unsold pieces are followed batch by batch (oldest sold first); anything past its shelf life raises a prompt when the app opens, and when it comes back after 30 minutes away, until each line is discarded or its count updated. Bake boards show a banner; batches show unsold pieces and the last good day
- Stock is now Inventory, with tabs for raw materials, packing and semi-finished, and categories within each (Dairy, Flour & grains, Boxes…)
- Upload a purchase invoice from a photo or PDF: text PDFs are read directly and photos or scanned pages by on-device text recognition (pdf.js and Tesseract, loaded on first use); optionally Claude (claude-opus-5-5) reads hard photos with an API key kept on that device only. Also from Excel, CSV or pasted lines: supplier item names are matched to inventory items (remembered for next time) or added as new, then a GRN opens filled in
- Upload BOM from Excel on the BOM screen: components and parents not found are matched to inventory or created before saving
- Checks before creating new records: customers (same flat or phone under another name, or a near-identical name), menu items, materials and suppliers (similar names), and new names in imports, are confirmed first

## 2.6.0 — 18 Oct 2026
- Help: every screen and module explained (setup, roles and modes, Counter, orders, payments, bake board, production, batches, BOM, stock, GRNs, transfers, finished goods, settings, import & export, backup, keys, fixes). Searchable; opens on the topic for the screen you're on; each topic links to its screen. In the sidebar and More
- Import & export by data type: Export (CSV) for menu items, materials, BOM, material stock, finished goods, suppliers, orders, customers, payments, batches, GRNs and transfers. Template download for each importable type, with notes and an example. Import (CSV or .xlsx) for menu items, materials, BOM (multilevel), stock counts, finished-goods counts, suppliers and orders, with a check screen listing what will be added, updated, skipped or rejected (by line) before anything changes. Admin only for import

## 2.5.0 — 18 Oct 2026
- Transfers have a receive step: sending takes stock off the sender and marks it in transit; the receiving location confirms what arrived line by line, with a note for anything short. Only received quantities count at the destination; shortfalls stay on the transfer and show as "Received short". The outlet bake board lists what's on the way with a Receive button, and pieces on the way aren't asked for twice
- Purchase tax per material (admin only, in the material editor): recoverable (kept out of stock cost) or not recoverable (added to the cost of stock, recipes and batches). GRN lines say which applies

## 2.4.0 — 18 Oct 2026
- ERP mode alongside Restaurant mode. The admin sets each person to Restaurant, ERP or both (Users & roles); people with both get a switch in the sidebar or More. While nobody has ERP, the app works exactly as before
- Locations: a central kitchen and any number of outlets (Business settings → Locations). Each device picks where it is; orders, batches and stock moves belong to that location
- Purchases as GRNs: supplier, invoice number, receiving location, items with quantity, amount and tax; adds stock at that location; undo keeps it in the list marked undone; spend by supplier
- Production (ERP home): per kitchen and day, what every outlet is short of (pre-orders + kept-ready levels − what it holds) less finished goods already at the kitchen; record a batch from it or send to an outlet
- Transfers: finished goods and materials from one location to another, suggested from what the outlet is short of; reversible
- Finished-goods stock by location, counted from the day ERP started: batches in, transfers, delivered orders out, with counts and wastage adjustments
- Outlet bake board in Restaurant mode: what's on hand at this outlet, pre-orders to hand over, kept-ready levels, what's short, and a message to ask the kitchen
- Tax: on/off, name, default rate, per-item and per-material rates, prices inclusive or exclusive, CGST + SGST split, GSTIN. Order messages, bill summaries, the order screen, the counter ticket and GRNs show it; old bills keep the rates they were made with
- Fixed: on desktop the sidebar covered the New-order button; a drawer could reappear after saving

## 2.3.0 — 18 Oct 2026
- Counter (first screen for admin, management, manager and counter): punch walk-in orders as Takeaway (paid by UPI, cash or card in one tap) or Dine-in at a table. A table keeps an open bill you can add to and settle later; busy tables show their running total. Swiggy and Zomato sales moved here. Menu search: type and press Enter to add. Replaces Quick sale
- Materials split into raw materials (RM), packing materials (PM) and semi-finished items. Stock filters by type; purchases and the shopping list cover RM and PM only
- Multilevel BOM: semi-finished items have their own recipe and yield and can use other semi-finished items. Menu BOMs can use any material. Costs roll up through every level; a recipe that would use itself is refused
- BOM screen: each item's full tree with quantity and cost at every level; Plan & explode turns a day's bake board into semi-finished runs to make (stock on hand used first) and raw and packing materials needed, with what's short and a buy list
- Batches can include prep runs of semi-finished items, suggested from the plan; stock moves record what was used and made, and the batch cost is the net cost of its pieces
- Undoing a batch keeps it in the register, marked undone, instead of deleting it
- Business settings: number of dine-in tables
- Excel export: material type and supplier on Stock, new BOM sheet

## 2.2.0 — 17 Oct 2026
- Desktop layout: on screens 1024 px and wider, a sidebar lists every screen the role can open, forms open as side drawers, and Orders and Batches show as tables with totals. Keys: N for a new order, / to search
- Batches: every recorded bake is now a numbered batch (e.g. PB-12) with its note, who made it, stock used and ingredient cost priced at the time. A new Batches screen lists them by period with pieces, spoiled pieces and cost per good piece. Spoiled pieces come off the bake board count. Batches go into the Excel export and the Sales & profit report
- More order types: Instagram, Bulk / event and Other join WhatsApp and Phone as pre-orders (bake board, delivery run, payments). The Orders list filters by channel, covering walk-in, Swiggy and Zomato sales too

## 2.1.0 — 17 Oct 2026
- Bill summary on every order: items with quantity, rate and amount, then Total, Discount and Total payable; copy marks the order “Bill summary sent”, flagged again if the order changes later

## 2.0.0 — 17 Oct 2026
Rebuilt on the agreed build specification.
- Event-based data: every change recorded with who and when; payments and stock as ledgers with reversals
- Six roles with their own home screens and module access; optional PINs for shared phones
- Bake board with pre-orders, par levels, bakes and counter sales; recipe-based stock deduction
- Order lifecycle (received to delivered, or cancelled) with full change history
- WhatsApp order import with confirm screen, unmatched-word checks and learnable short names
- Quick sale for walk-in, Swiggy and Zomato; delivery run by wing and floor
- Sync through a shared Google Drive folder (one file per phone), daily Excel copy, backup, Excel export
- Brand colour setting; red reserved for problems; festive border optional

## 1.0.0 — 17 Oct 2026
First standalone release (Bakery POS).
