# 03. Architecture

Diagrams are Mermaid and render on GitHub. If one does not show, open it in the GitHub web view or paste it into https://mermaid.live.

## 1. System context

```mermaid
flowchart LR
  C["Customer phone"] -->|browse and order| W["Order page: index.html"]
  F["Farmer phone"] -->|sign in, update stock and photos| FP["Farmer page: farmer.html"]
  A["B14 Hub admin"] -->|orders and insights| AP["Admin page: admin.html"]
  W --> S[("Supabase: Auth, Database, Storage")]
  FP --> S
  AP --> S
  W -->|order text| WA["WhatsApp"]
  WA --> A
```

## 2. Trust boundaries

Everything a visitor's browser does can be changed by that visitor. So the **only** place rules are trusted is the database.

```mermaid
flowchart TB
  subgraph Internet["Untrusted: public internet"]
    C["Customers and bots"]
  end
  subgraph Staff["Semi-trusted: staff phones and browsers"]
    F["Farmer"]
    A["Admin"]
  end
  subgraph Host["Vercel: static files only, no secrets"]
    P["index, farmer, admin, guide, config.js"]
  end
  subgraph Backend["Supabase: rules enforced here"]
    AU["Auth"]
    DB["Postgres with row level security"]
    ST["Storage bucket: product-images"]
  end
  P -.->|served to| C
  P -.->|served to| F
  C -->|read items, add a new order| DB
  F -->|token: own items and photos| DB
  F --> ST
  A -->|token: everything| DB
  F --> AU
  A --> AU
```

## 3. Customer order

```mermaid
sequenceDiagram
  actor Cu as Customer
  participant W as Order page
  participant DB as Supabase
  participant WA as WhatsApp
  actor Ad as Admin
  Cu->>W: open page
  W->>DB: read items (public key)
  DB-->>W: items with status, price, photos
  Cu->>W: choose items, fill details, tap send
  W->>W: check minimums, quantities, hours
  W->>WA: open chat with the order text
  W->>DB: save order with status new
  Ad->>WA: read order, confirm price and time
  Ad->>DB: set order to completed (signed in)
```

## 4. Farmer update and photo

```mermaid
sequenceDiagram
  actor Fa as Farmer
  participant P as Farmer page
  participant AU as Supabase Auth
  participant DB as Database
  participant ST as Storage
  Fa->>P: username and password
  P->>AU: sign in
  AU-->>P: token
  P->>DB: read my profile (role, seller code)
  Fa->>P: choose photo
  P->>P: shrink to about 900 px JPEG
  P->>ST: upload to folder named by seller code
  ST-->>P: allowed only for own folder
  Fa->>P: tap Save
  P->>DB: update my item (allowed only if seller code matches)
  DB-->>P: saved
```

## 5. Data model

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "has one"
  PROFILES ||--o{ ITEMS : "owns by seller code"
  ORDERS }o--o{ ITEMS : "lines point to item ids"
  PROFILES {
    uuid user_id PK
    text role
    text seller
    text display_name
  }
  ITEMS {
    text id PK
    text name
    text seller
    text category
    text kind
    numeric price
    int qty
    text status
    text description
    text images
    timestamptz updated_at
  }
  ORDERS {
    uuid id PK
    timestamptz created_at
    text name
    text phone
    jsonb items
    numeric total
    text status
    text note
  }
```

## 6. Who can do what (enforced by row level security)

| Action | Visitor (public key) | Farmer | Admin |
|---|---|---|---|
| Read items | Yes | Yes | Yes |
| Add or change items | No | Own seller code only | All |
| Remove items | No | No | Yes |
| Add a new order | Yes (status new only, size limits) | Yes | Yes |
| Read, change or delete orders | No | No | Yes |
| Read profiles | No | Own | All |
| Change roles | No | No | No (done in the Supabase dashboard) |
| Upload photos | No | Own folder only | Any folder |

## 7. Deployment and environments

```mermaid
flowchart LR
  Dev["Laptop: edit and test"] -->|git push| GH["GitHub private repo"]
  GH -->|main branch| VL["Vercel: live site"]
  GH -->|demo branch, blank config| VD["Vercel: portfolio demo"]
  VL --> SL[("Supabase live project")]
  VD -.->|demo mode, data stays in visitor browser| X["Visitor browser"]
```

## 8. Technology choices

| Choice | Why | Trade-off |
|---|---|---|
| Plain HTML, CSS, JavaScript | No build step, easy to host anywhere, easy to move | More hand-written code than a framework |
| Supabase | Auth, database, photo storage, security rules in one free service | Free projects can pause; a paid plan is needed for guarantees |
| WhatsApp for orders | Customers and farmers already use it | Order text is not verified until a human confirms |
| `public/` folder only is published | Docs, SQL and tests are never served | Must set the output directory (done in vercel.json) |
