# ☕ Smart Cafeteria Inventory (OOP & Event-Driven)

Smart inventory system for a cafeteria, built with **Node.js**, **Object-Oriented Programming (OOP)** and **Event-Driven Programming (EDP)**. It controls supplies, stock inflows and outflows, raises automatic alerts when a product reaches its minimum, and keeps a web dashboard that updates by itself, without reloading the page.

> Final project — Event-Driven Programming (IH050). SDG 9 (Industry, innovation and infrastructure) and SDG 13 (Climate action, by reducing wasted supplies).

## ✨ Features

- Full CRUD of supplies on **MySQL**, with **JSON** serialization.
- **Atomic** movement registration: a transaction with a row lock, so stock never goes negative even if two users discount at the same time.
- Automatic threshold alerts (created once, never duplicated, and resolved automatically when stock recovers).
- Audit trail in `logs/audit.json` for every data change and every error.
- Web dashboard with KPIs, table, history and chart (Chart.js) refreshed in real time through Server-Sent Events.
- Consumption statistics calculated in a **worker thread** (does not block the server).

## 🏗️ Architecture

Decoupled layered architecture **Model – Service – Event – View**, using ES Modules.

```
┌────────────────────┐   HTTP / JSON    ┌──────────────────────────────────────────────┐
│  public/ (View)    │ ───────────────▶ │  src/server.js  (thin routes + errors)       │
│  DOM events +      │ ◀─────────────── │            │                                 │
│  Chart.js          │   SSE (#11)      │            ▼                                 │
└────────────────────┘                  │  src/services/  (business, validation, TX)   │
                                        │            │ uses             │ emits        │
                                        │            ▼                  ▼              │
                                        │  src/models/ (OOP)     src/events/ (Event Bus)│
                                        │            │              │  │  │            │
                                        │            ▼              ▼  ▼  ▼            │
                                        │         MySQL   alertListener auditListener  │
                                        │                           uiListener (SSE)   │
                                        └──────────────────────────────────────────────┘
```

Services **do not know who listens** to their events: they only emit them. Alerts, audit and UI refresh are independent subscribers.

### Folder structure

```
cafeteria_inventory/
├── package.json
├── .env.example               # copy to .env with your credentials
├── .gitignore
├── README.md
├── databases/cafeteria_inventory.sql
├── logs/                      # audit.json is generated at runtime
├── tests/models.test.js
├── src/
│   ├── server.js              # Express, REST API, SSE and global exception handling
│   ├── config/                # database.js (MySQL pool) and constants.js (events, Sets)
│   ├── models/                # DomainEntity (abstract), Product, PerishableProduct,
│   │                          # PackagingProduct, Supplier, ProductFactory
│   ├── collections/           # Map (cache), Queue (audit), Stack (movements)
│   ├── events/                # AppEventEmitter (Singleton) and listeners/
│   ├── services/              # ProductService, AlertService, ReportService, StatsService
│   ├── workers/StatsWorker.js # worker_threads
│   └── utils/                 # Serializer, FileManager, Errors
└── public/                    # index.html, css/styles.css, js/app.js
```

### Class diagram (UML)

```mermaid
classDiagram
    class DomainEntity {
        <<abstract>>
        -id
        +id
        +toJSON()*
    }
    class Product {
        -name
        -category
        -unit
        -costPrice
        -currentStock
        -minStock
        -supplierId
        +isCritical() bool
        +applyMovement(type, qty)
        +suggestedReorder() int
        +describePolicy() string
        +toJSON()
        +toApi()
    }
    class PerishableProduct {
        +suggestedReorder() 1.5x min
    }
    class PackagingProduct {
        +suggestedReorder() 4x min
    }
    class Supplier {
        -name
        -contact
        -phone
        +toJSON()
    }
    class ProductFactory {
        +fromRow(row)$
        +fromInput(input)$
    }
    DomainEntity <|-- Product
    DomainEntity <|-- Supplier
    Product <|-- PerishableProduct
    Product <|-- PackagingProduct
    ProductFactory ..> Product : creates
```

### OOP concepts applied

| Concept | Where |
|---|---|
| Abstract class | `DomainEntity` (cannot be instantiated; `toJSON()` is abstract) |
| Inheritance | `Product` and `Supplier` extend `DomainEntity`; `PerishableProduct` and `PackagingProduct` extend `Product` |
| Polymorphism | `suggestedReorder()` and `describePolicy()` change per subclass; `ProductFactory` picks the class at runtime |
| Encapsulation | Native `#private` fields with validating getters/setters (non-negative stock, required name, etc.) |
| Data structures | `Map` (cache), `Queue` (FIFO audit), `Stack` (latest movements), `Set` (categories, movement types and SSE clients) |
| Serialization | `toJSON()` on the entities and the `Serializer` class (`/api/products/export`) |

## 🔔 Events

Central bus: `EventEmitter` as a **Singleton** (`src/events/AppEventEmitter.js`).

| # | Event | Where | Description |
|---|---|---|---|
| 01 | Timer / Polling | `public/js/app.js` | Sync every 15 s as a fallback |
| 02 | System Load | `public/js/app.js`, `server.js` | `DOMContentLoaded` and `system:ready` |
| 03 | Hotkeys | `public/js/app.js` | `Ctrl+S` new supply, `Ctrl+R` reload data |
| 04 | Cursor Tracking | `public/js/app.js` | Mouse coordinates over the header |
| 05 | Focus / Blur | `public/js/app.js` | Inventory search box |
| 06 | Object Destroy / Cleanup | `server.js` | On `SIGINT`/`SIGTERM`: closes SSE, flushes the audit queue and closes the MySQL pool |
| **08** | **Custom Alert / Threshold** | `ProductService` → `alertListener.js` | `stock:critical` is emitted when `current_stock <= min_stock`; the listener creates the alert without duplicating it. `stock:recovered` resolves it |
| **09** | **Unhandled Exception Handler** | `server.js` | `uncaughtException` and `unhandledRejection` are logged to the audit trail and the process **keeps running** |
| **10** | **CRUD Data Change (CDC)** | Services → `auditListener.js` | Every successful create, update, delete and movement is written to `logs/audit.json` through a FIFO queue |
| **11** | **GUI State / Render** | `uiListener.js` → `public/js/app.js` | The server notifies through SSE (`/api/events`) and the UI refreshes table, alerts and chart without reloading |
| 12 | Worker Thread Message | `StatsService` / `StatsWorker.js` | The secondary thread answers with `postMessage` when the calculation ends |

## 🚀 Installation

Requirements: **Node.js 18+** and **MySQL 8**.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create the database and import the schema with sample data:
   ```bash
   mysql -u <user> -p -e "CREATE DATABASE cafeteria_inventory"
   mysql -u <user> -p --default-character-set=utf8mb4 cafeteria_inventory
   ```
   and, inside the MySQL console, import the schema (in PowerShell the `<` operator does not work, which is why `source` is used):
   ```sql
   source databases/cafeteria_inventory.sql
   ```
3. Configure the environment variables:
   ```bash
   cp .env.example .env     # on Windows: copy .env.example .env
   ```
   and edit `.env` with your MySQL user and password. **The `.env` file is not committed to Git.**
4. Start the app:
   ```bash
   npm start        # production
   npm run dev      # with automatic reload (nodemon)
   ```
5. Open <http://localhost:3000>.

Unit tests for the models and data structures: `npm test`.

## 🌐 REST API

| Method | Route | Description |
|---|---|---|
| GET | `/api/summary` | Dashboard KPIs |
| GET / POST | `/api/products` | List / create a supply |
| GET / PUT / DELETE | `/api/products/:id` | Read / edit / delete |
| GET | `/api/products/export` | Download the inventory as JSON |
| GET | `/api/suppliers` | Suppliers |
| POST | `/api/movements` | Register an inflow/outflow (`product_id`, `type`, `quantity`, `reason`) |
| GET | `/api/movements` · `/history` · `/recent` | Weekly chart · history · latest movements (stack) |
| GET | `/api/stats/consumption?days=30` | Average consumption and remaining days of stock (worker thread) |
| GET | `/api/alerts` | Open alerts |
| PATCH | `/api/alerts/:id/resolve` | Resolve an alert |
| GET | `/api/events` | Server-Sent Events channel (Event #11) |

Errors: `400` invalid data, `404` not found and a generic `500` (the detail goes to the audit trail, not to the response).

## 🧪 Example flow

1. In the dashboard, register an **outflow** of 7 units of a supply with stock 10 and minimum 3.
2. `ProductService` validates and saves the movement in a transaction → emits `movement:registered` and `stock:critical`.
3. `alertListener` creates the alert, `auditListener` writes it to `logs/audit.json` and `uiListener` notifies the browsers through SSE.
4. Every open browser refreshes the table and the chart by itself.
