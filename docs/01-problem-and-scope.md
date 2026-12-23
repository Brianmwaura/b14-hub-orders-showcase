# 01. Problem and scope

## Problem statement

Small farmers in Kenya sell through WhatsApp Status, calls and walk-ins. Customers cannot easily see **what is available, how much, at what price, and until when they can order**. Farmers answer the same questions all day, orders are scattered across chats, and nobody can tell which products actually move. Farmers are often over 50 and need tools that are very simple.

B14 Hub wants to market the farmers' produce, bring them steady customers, and earn a commission, without changing how the farmers already sell.

## What we saw (from a real supplier chat, anonymised)

| Observation | Meaning for the design |
|---|---|
| Same "what is available, make your orders" message every 1 to 3 days | Availability should be visible without asking |
| Prices not posted; discovered by asking ("price tuu") | Show the price or say "price on request" |
| Stock named, no quantities ("in plenty") | Optional "how many left" |
| Late orders risk running out; delivery windows change | Show hours and a cut-off, flag outside hours |
| Orders by money amount for vegetables ("matumbo 200") | Vegetables are ordered by KES amount with a minimum |
| Supplier tests new offers (pre-boiled, pre-packed) | Pre-order status and easy item edits |
| Supplier needs about 10 steady customers to improve | Success measure: repeat weekly customers |

## Users

- **Customer:** households, then businesses and institutions. Wants to see stock and order in under two minutes on a phone.
- **Farmer (AK, EM):** updates stock in under two minutes with big buttons. Does not want to learn a new system.
- **B14 Hub admin (Brian):** confirms orders, tracks what sells, advises farmers, grows the customer base.

## Goals

1. Customers can see availability, price and photo, and send a clear order.
2. Farmers can keep stock and photos current without help.
3. Admin can see every order and which products complete most often.
4. The whole thing runs on free tools while there is no income.

## Success sentence (complete after the pilot)

This saves or earns **[amount]** for **AK, EM and B14 Hub**, measured by **repeat orders per week** (pilot target from AK: about 10 steady customers).

## Out of scope for now

Online payments (M-Pesa API), delivery routing, automatic commission maths, referral codes, a mobile app, accounts for customers. Money split with farmers is not decided yet and should be agreed in writing before real volume.

## Assumptions and constraints

- WhatsApp stays the confirmation channel. Collection point: Demo Pickup Point. Order hours 9:30 am to 6:30 pm unless B14 Hub confirms.
- No budget. Free tiers only. One developer.
- Farmers are named by initials only in documents.

## Risks at a glance

Order spam, weak passwords, hosting terms, database pausing, personal data of customers, and over-trusting AI-written code. See [04 Threat model](04-threat-model.md).
