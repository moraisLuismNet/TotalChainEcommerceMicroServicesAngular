# TotalChainEcommerceMicroServicesAngular

Frontend SPA for the TotalChain e-commerce platform, built with **Angular 20**, **PrimeNG 17**, and **Bootstrap 5**. Communicates with nine backend microservices via direct HTTP calls (no API Gateway).

## Key Features

### For General Users
- **Product Catalog** — Browse hierarchical categories, subcategories, references, and products with search and pagination.
- **Shopping Cart** — Add/remove products, update quantities, real-time stock tracking with cross-component sync via Observable.
- **Stripe Payment** — Full checkout flow: create Stripe Checkout session, redirect, confirm payment on return.
- **Order History** — View past orders with expandable detail lines.
- **WhatsApp Notifications** — Receive automated shipment status updates (order confirmed, in transit, delivered).
- **Email Notifications** — Receive order confirmation via Brevo.
- **Shipment Tracking** — View shipment status with progress bar and interactive Leaflet map (origin/destination markers).
- **Responsive Design** — Mobile-first layout with adaptive navbar and responsive tables.

### For Administrators
- **CRUD Management** — Full create/read/update/delete for categories, subcategories, references, and products.
- **Cart Oversight** — View all user carts with details; enable/disable carts.
- **Order Management** — View all orders across users with search by email, ID, payment method, or date.
- **User Management** — List and delete registered users.
- **Kardex (Stock Ledger)** — Track stock movements with PrimeNG table, pagination, sorting, search, and manual entry/exit dialogs.
- **Audit Logs** — View entity change history captured by the AuditInterceptor with role-based column visibility.
- **WhatsApp Messages** — View queued and sent WhatsApp notifications; link WhatsApp session via QR code.
- **Email Messages** — View sent emails with delivery status.
- **Shipment Management** — View all shipments with tracking numbers, statuses, and map visualization.

## Technology Stack

| Category | Technology |
|----------|------------|
| Framework | Angular 20.1.7 (Standalone Components) |
| Build | Angular CLI 20 + Vite + esbuild |
| UI Library | PrimeNG 17 (Table, Dialog, ConfirmDialog, InputNumber, Button, Tooltip, Toast, Messages, Card, ProgressSpinner, Dropdown, Password, InputText) |
| CSS | Bootstrap 5.3.3, Bootstrap Icons, custom CSS |
| Icons | PrimeIcons 7 |
| Auth | JWT (`jwt-decode` v4), manual Bearer token in headers |
| State Mgmt | RxJS BehaviorSubject (`CartService`, `UserService`, `StockService`) |
| Payments | Stripe Checkout (redirect flow) |
| Maps | Leaflet 1.9.4 (CDN) with geocoded origin/destination markers |
| Storage | `sessionStorage` (user session), `localStorage` (per-user cart cache) |
| Forms | Template-driven forms (`ngForm`) with PrimeNG components |
| HTTP | `provideHttpClient(withInterceptorsFromDi())` — token added manually per service |
| Testing | Karma + Jasmine |
| TypeScript | 5.8.3, strict mode, ES2022 target |

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                    AppComponent                      │
│          <app-navbar> + <router-outlet>              │
├──────────────────────────────────────────────────────┤
│                    EcommerceComponent (shell)         │
│  ┌──────┬──────┬──────┬──────┬──────┬──────┬──────┐  │
│  │  Cat │ Sub  │ Ref  │ Prod │ Cart  │Order │ ...  │  │
│  │ CRUD │ CRUD │ CRUD │ CRUD │Detail │      │      │  │
│  └──────┴──────┴──────┴──────┴──────┴──────┴──────┘  │
├──────────────────────────────────────────────────────┤
│              17 Angular Services (HTTP)               │
│  ┌──────┬──────┬──────┬──────┬──────┬──────┬──────┐  │
│  │ Cat  │SubCat│ Ref  │ Prod │ Cart │Order │ Ship │  │
│  │ Srv  │ Srv  │ Srv  │ Srv  │ Srv  │ Srv  │ Srv  │  │
│  └──────┴──────┴──────┴──────┴──────┴──────┴──────┘  │
├──────────────────────────────────────────────────────┤
│          Nine Backend Microservices (HTTP)            │
│  5001  5002  5003  5004  5005  5006  5007  5008  5009│
│  Prod  Shop  User  Audit Kard  Mail  Msg   Pay   Ship│
└──────────────────────────────────────────────────────┘
```

All 17 services call the backend via the URLs defined in `environment.ts`:

| Env Variable            | Port | Microservice      |
|-------------------------|------|-------------------|
| `authApiUrl`            | 5003 | Auth/Users        |
| `productsApiUrl`        | 5001 | Products          |
| `shopingsApiUrl`        | 5002 | Shopings (Cart)   |
| `auditLogsApiUrl`       | 5004 | AuditLogs         |
| `emailsApiUrl`          | 5005 | *(unused)*        |
| `kardexApiUrl`          | 5006 | Kardex            |
| `mailsApiUrl`           | 5007 | Mails             |
| `messagesApiUrl`        | 5008 | Messages (WSP)    |
| `paymentsApiUrl`        | 5009 | Payments (Stripe) |
| `shipmentsApiUrl`       | 5010 | Shipments         |

## Routes

All routes are lazy-loaded standalone components (no `canActivate` guards — role enforcement is UI-based via `UserService.isAdmin()`):

| Route | Component | Access |
|-------|-----------|--------|
| `/login` | `LoginComponent` | Public |
| `/register` | `RegisterComponent` | Public |
| `/all-products` | `ListproductsComponent` | Public |
| `/list-products/:subCategoryId` | `ListproductsComponent` | Public |
| `/list-categories` | `ListCategoriesComponent` | Public |
| `/list-subcategories/:categoryId` | `ListsubcategoriesComponent` | Public |
| `/list-references/:subCategoryId` | `ListreferencesComponent` | Public |
| `/cart-details` | `CartDetailsComponent` | Auth |
| `/payment/success` | `PaymentSuccessComponent` | Auth |
| `/payment/cancel` | `PaymentCancelComponent` | Auth |
| `/categories` | `CategoriesComponent` | Admin |
| `/subcategories` | `SubCategoriesComponent` | Admin |
| `/references` | `ReferencesComponent` | Admin |
| `/products` | `ProductsComponent` | Admin |
| `/carts` | `CartsComponent` | Auth (own) / Admin (all) |
| `/orders` | `OrdersComponent` | Auth |
| `/admin-orders` | `AdminOrdersComponent` | Admin |
| `/users` | `UsersComponent` | Admin |
| `/audit-logs` | `AuditLogsComponent` | Admin |
| `/kardex` | `KardexComponent` | Admin |
| `/messages` | `MessagesComponent` | Admin |
| `/mails` | `MailsComponent` | Admin |
| `/shipments` | `ShipmentsComponent` | Auth (own) / Admin (all) |

## Project Structure

```
src/
├── app/
│   ├── app.component.ts/html          # Root: <app-navbar> + <router-outlet>, platform detection, keyboard shortcuts
│   ├── app.routes.ts                  # All routes (lazy-loaded standalone components)
│   ├── guards/
│   │   └── auth-guard.service.ts      # JWT decode, role check, token retrieval (injected as service, not route guard)
│   ├── interfaces/                    # IApiResponse, ILogin, IRegister, IUserSession, IMessage
│   ├── services/
│   │   ├── app.service.ts             # Auth endpoints (login, register)
│   │   ├── user.service.ts            # User state (email$, role$, name$, isAdmin(), logout())
│   │   └── message.service.ts         # WhatsApp status/QR endpoints
│   ├── shared/
│   │   ├── navbar/                    # Responsive Bootstrap navbar (guest/user/admin menus + cart badge)
│   │   ├── login/                     # Login form with PrimeNG inputs + password strength
│   │   ├── register/                  # Registration form with Name, Address, Phone, Email, password + strength meter
│   │   ├── footer/                    # Application footer (standalone component)
│   │   └── utils/
│   │       └── api-response.utils.ts  # ApiResponseUtils: extractData / extractItem for normalized responses
│   └── ecommerce/
│       ├── ecommerce.component.*      # Shell: <router-outlet>, OnPush change detection
│       ├── ecommerce.interface.ts     # All domain interfaces: ICategory, ISubCategory, IReference, IProduct,
│       │                              #   ICart, ICartDetail, IOrder, IOrderDetail, IUser, IAuditLog,
│       │                              #   IKardexMovement, IMessage, IMailMessage, IShipment, IApiResponse
│       ├── services/                  # 14 HTTP service classes
│       │   ├── categories.service.ts      → Products API (5001)
│       │   ├── subcategories.service.ts   → Products API (5001)
│       │   ├── references.service.ts      → Products API (5001)
│       │   ├── products.service.ts        → Products API (5001)
│       │   ├── stock.service.ts           → RxJS Subject (in-memory state only)
│       │   ├── cart.service.ts            → Shopings API (5002) + localStorage per user
│       │   ├── cart-detail.service.ts     → Shopings API (5002) + Products API (5001)
│       │   ├── order.service.ts           → Shopings API (5002) + Payments API (5009)
│       │   ├── users.service.ts           → Users API (5003)
│       │   ├── audit-logs.service.ts      → AuditLogs API (5004)
│       │   ├── kardex.service.ts          → Kardex API (5006)
│       │   ├── messages.service.ts        → Messages API (5008)
│       │   ├── mails.service.ts           → Mails API (5007)
│       │   └── shipments.service.ts       → Shipments API (5010)
│       ├── categories/                # Admin CRUD — PrimeNG Table + Dialog + ConfirmDialog
│       ├── subcategories/             # Admin CRUD — linked to category
│       ├── references/                # Admin CRUD — linked to subcategory
│       ├── products/                  # Admin CRUD — delete disabled when stock ≠ 0, ImageProduct preview
│       ├── list-categories/           # Public — card layout, search, pagination, nav to subcategories
│       ├── list-subcategories/        # Public — browse by category
│       ├── list-references/           # Public — browse by subcategory
│       ├── list-products/             # Public — product grid, search, pagination, cart add/remove
│       ├── carts/                     # Admin: all carts with enable/disable. User: own cart with details
│       ├── cart-details/              # Cart detail with quantity +/-, total, Stripe checkout initiation
│       ├── orders/                    # User's orders with expandable details
│       ├── admin-orders/              # All orders with search (email, ID, payment method, date)
│       ├── users/                     # List users, delete with confirmation
│       ├── audit-logs/                # Entity change history, search by entity name/ID/action
│       ├── kardex/                    # Stock movement table + dialog for entry/exit
│       ├── messages/                  # WhatsApp messages + QR code session linking
│       ├── mails/                     # Email viewer with role-based column visibility
│       ├── shipments/                 # Shipments with progress bar + Leaflet map
│       ├── payment-success/           # Stripe return — confirms payment, shows order ID
│       └── payment-cancel/            # Stripe cancel — cancels order, offers retry
├── environments/
│   ├── environment.ts                 # API URLs, Stripe publishable key (production)
│   └── environment.development.ts     # Same as production (development)
```

## Services Layer

Auth token is attached manually in every HTTP call via `AuthGuard.getToken()`:

```typescript
private getHeaders(): HttpHeaders {
  return new HttpHeaders({ Authorization: `Bearer ${this.authGuard.getToken()}` });
}
```

All responses are normalized through `ApiResponseUtils`:
- `extractData<T>(response)` — handles `{ $values, data, ... }` wrappers → returns `T[]`
- `extractItem<T>(response)` — handles `{ data: T }` → returns `T`

## Payment Flow

```
CartDetailsComponent
  → createCheckoutSession(userEmail)           → POST /api/payment/create-checkout-session
  → redirect to Stripe Checkout URL
  → User pays on Stripe
  → Stripe redirects to /payment/success?session_id={id}
  → PaymentSuccessComponent.confirmPayment()    → POST /api/payment/confirm
    → Backend: creates order, marks paid, creates shipment, sends email, fires WhatsApp
  → Syncs cart state
```

## Setup & Installation

### Prerequisites
- Node.js 18+
- npm 9+
- All nine backend microservices running on `localhost:5001`–`5010` (see backend README)

### Installation

```bash
cd TotalChainEcommerceMicroServicesAngular
npm install
```

### Configuration

API URLs are in `src/environments/environment.ts` (same file for dev and production):

```typescript
export const environment = {
  authApiUrl: "http://localhost:5003/api/",
  productsApiUrl: "http://localhost:5001/api/",
  shopingsApiUrl: "http://localhost:5002/api/",
  auditLogsApiUrl: "http://localhost:5004/api/",
  kardexApiUrl: "http://localhost:5006/api/",
  mailsApiUrl: "http://localhost:5007/api/",
  messagesApiUrl: "http://localhost:5008/api/",
  paymentsApiUrl: "http://localhost:5009/api/",
  shipmentsApiUrl: "http://localhost:5010/api/",
  stripePublishableKey: "pk_test_51Sf4ekKa83u5j4F8..."
};
```

### Running

```bash
npm start        # ng serve -o  → http://localhost:4200
npm run build    # ng build     → dist/angulare-commerce-ds
npm test         # ng test      → Karma + Jasmine
```

## Admin & User Roles

- **User** role (default on registration): browses products, manages own cart, views own orders and shipments.
- **Admin** role (set manually in DB): full CRUD access, cart oversight, all orders, user management, kardex, audit logs, WhatsApp/email views, all shipments.
- Role-based UI is enforced in the Navbar (menu visibility) and individual components (`userService.isAdmin()` checks). Route-level `canActivate` guards are not used.

## Screenshots

| | | |
| :---: | :---: | :---: |
| <kbd><img src="img/01.png" width="60%" height="90%" alt="01"></kbd> | <kbd><img src="img/02.png" width="60%" height="90%" alt="02"></kbd> | <kbd><img src="img/03.png" width="90%" height="90%" alt="03"></kbd> |
| <kbd><img src="img/04.png" width="80%" height="90%" alt="04"></kbd> | <kbd><img src="img/05.png" width="60%" height="90%" alt="05"></kbd> | <kbd><img src="img/06.png" width="90%" height="90%" alt="06"></kbd> |
| <kbd><img src="img/07.png" width="90%" height="90%" alt="07"></kbd> | <kbd><img src="img/08.png" width="60%" height="90%" alt="08"></kbd> | <kbd><img src="img/09.png" width="90%" height="90%" alt="09"></kbd> |
| <kbd><img src="img/10.png" width="90%" height="90%" alt="10"></kbd> | <kbd><img src="img/11.png" width="90%" height="90%" alt="11"></kbd> | <kbd><img src="img/12.png" width="60%" height="90%" alt="12"></kbd> |
| <kbd><img src="img/13.png" width="90%" height="90%" alt="13"></kbd> | <kbd><img src="img/14.png" width="90%" height="90%" alt="14"></kbd> | <kbd><img src="img/15.png" width="60%" height="90%" alt="15"></kbd> |
| <kbd><img src="img/16.png" width="90%" height="90%" alt="16"></kbd> | <kbd><img src="img/17.png" width="90%" height="90%" alt="17"></kbd> | <kbd><img src="img/18.png" width="60%" height="90%" alt="18"></kbd> |
| <kbd><img src="img/19.png" width="90%" height="90%" alt="19"></kbd> | <kbd><img src="img/20.png" width="90%" height="90%" alt="20"></kbd> | <kbd><img src="img/21.png" width="60%" height="90%" alt="21"></kbd> |
| <kbd><img src="img/22.png" width="90%" height="90%" alt="22"></kbd> | <kbd><img src="img/23.png" width="90%" height="90%" alt="23"></kbd> | <kbd><img src="img/24.png" width="60%" height="90%" alt="24"></kbd> |
| <kbd><img src="img/25.png" width="90%" height="90%" alt="25"></kbd> | <kbd><img src="img/26.png" width="90%" height="90%" alt="26"></kbd> | <kbd><img src="img/27.png" width="60%" height="90%" alt="27"></kbd> |
| <kbd><img src="img/28.png" width="90%" height="90%" alt="28"></kbd> |

[DeepWiki moraisLuismNet/TotalChainEcommerceMicroServicesAngular](https://deepwiki.com/moraisLuismNet/TotalChainEcommerceMicroServicesAngular)
