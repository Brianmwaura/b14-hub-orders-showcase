# 02. Requirements

## Functional requirements

| ID | Role | Requirement |
|---|---|---|
| C1 | Customer | See products grouped as Vegetables, Poultry, Eggs, Sheep, each with status, price (or "price on request") and last-updated date |
| C2 | Customer | Turn a card over (tap the card or its icon) to read the farmer's description and see a photo (a labelled sample image until a real photo exists); tap the photo to see it larger in a popup |
| C3 | Customer | Order vegetables by KES amount (minimum shown) and other items by quantity |
| C4 | Customer | Choose collect (fixed collection point) or delivery (type the area) |
| C5 | Customer | Pick date and time; times outside 9:30 am to 6:30 pm are allowed but flagged for confirmation |
| C6 | Customer | Send the order as a ready-typed WhatsApp message; see why an order is rejected (minimum, quantity, out of stock) |
| C7 | Customer | Ask for more information through the WhatsApp icon |
| C8 | Customer | See farmers' changes (status, count, price, photos, text) within about a minute without reloading; a card they turned over stays turned and a number they are typing is never wiped |
| F1 | Farmer | Sign in with a username and password; change own password; sign out |
| F2 | Farmer | See only own products |
| F3 | Farmer | Set Available, Few left, Finished; set how many are left; set the price for items sold by number, or the smallest order in KES for items sold by amount; choose which way an item is sold |
| F4 | Farmer | Write a description and add one or more photos (take or choose), cropped to the slide shape with a preview before upload |
| F5 | Farmer | Add a new product in their own group |
| A1 | Admin | Sign in with a separate admin account |
| A2 | Admin | Add, edit, remove any product; add photos on a farmer's behalf |
| A3 | Admin | See all orders, change status (new, confirmed, completed, cancelled), record delivery fee and supplier cost, export to Excel (CSV) |
| A4 | Admin | See which products are moving, by product, group and farmer, from completed orders only |
| A5 | Admin | Read customer comments (without names or phones) ready to paste into an AI tool |
| S1 | System | No sign-up. Only B14 Hub creates accounts |
| S2 | System | The customer page contains no staff links |

## Non-functional requirements

| Area | Requirement |
|---|---|
| Usability | Farmer panel: large text and buttons, plain words, three actions to update a product |
| Mobile data | Pages are small; photos are shrunk before upload; no frameworks |
| Security | Rules enforced in the database; least privilege; no secrets in code; see 04 |
| Privacy | Collect only name, phone, place, order. Show a notice. Keep AI inputs free of names and phones |
| Availability | Aim: working during order hours; know what to do if the database pauses |
| Maintainability | Plain HTML, CSS and JavaScript; tests run with one command |
| Cost | Free tiers until income; know the point where that stops (see 07) |

## Acceptance criteria (examples)

- **Given** a farmer signed in as AK, **when** she opens the farmer page, **then** she sees only AK products and cannot open admin.
- **Given** an item with 3 left, **when** a customer asks for 4, **then** the order is refused with "Only 3 ... left".
- **Given** a farmer saves a new price, **when** a customer has the order page open, **then** within about a minute the new price and "updated" date show, without a reload.
- **Given** an item without a photo, **when** a customer turns the card, **then** a sample image labelled SAMPLE IMAGE shows.
- **Given** a visitor with only the public key, **when** they try to read orders or change an item, **then** the database refuses.

Each is covered by a test in [06](06-testing-and-release.md).
