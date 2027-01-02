# Voyago — Global Travel Booking Platform

A full-stack Online Travel Agency (OTA) portfolio platform for searching, comparing, and booking hotels and flights worldwide, built with **Next.js 16**, **ASP.NET Core 9**, and **PostgreSQL** using **Clean Architecture**, **DDD**, and **CQRS**.

> **Demo notice:** Voyago is a portfolio/demo platform. Reservations, payments, refunds, and flight e-tickets (`ETKT-...`) are simulated. Real credit cards, CVVs, and passport/ID numbers are never collected or stored.

## Live Demo

- **Frontend (Vercel):** https://voyago-lyart.vercel.app
- **Backend API (Render):** https://voyago-api-w4e6.onrender.com
- **API Health Check:** `https://voyago-api-w4e6.onrender.com/health/ready`

---

## Screenshots


| Homepage & Search | Hotel Search & Filters |
| :---: | :---: |
| ![Homepage](docs/screenshots/home.png) | ![Hotel Search](docs/screenshots/hotels.png) |

| Flight Search & Offers | Account Hub (`/dashboard`) |
| :---: | :---: |
| ![Flight Search](docs/screenshots/flights.png) | ![Account Hub](docs/screenshots/dashboard.png) |

| Admin Overview (`/admin`) | Hotel & Room Management |
| :---: | :---: |
| ![Admin Overview](docs/screenshots/admin-overview.png) | ![Admin Hotels](docs/screenshots/admin-hotels.png) |

---

## Features

### Hotel Booking
- Destination and property autocomplete with Turkish/English alias resolution and diacritic folding.
- Check-in/check-out date picker, occupancy selector, currency-aware price filters, star ratings, property types, hotel + active room amenity filtering, free cancellation filter, sorting, and pagination.
- Search cards prioritize and highlight matched amenity filters (with teal indicator) and summarize remaining amenities as a compact non-clickable `+N more` count.
- Property detail page with gallery, interactive map, room offers, meal/cancellation plans, and verified guest reviews.
- Checkout flow with default saved traveler autofill, guest capacity validation, special requests, and simulated payment/refund states (`Success`, `Failed`, `Pending`).

### Flight Booking
- One-way and round-trip search across cities or airports (IATA code, city name, or TR/EN alias).
- Passenger rules (`Adult 12+`, `Child 2–11`, `Infant <2`, max 9 travelers, `infants <= adults`) and cabin classes (`Economy`, `Premium Economy`, `Business`, `First Class`).
- Filtering by airline, currency-converted price, stops, UTC departure window, max duration, and checked baggage; sorting by price, duration, departure, and arrival.
- Server-side offer re-verification (`POST /api/flights/offers/verify`), 3-tier fare cancellation rules (`Basic`, `Standard`, `Flex`), and demo e-ticket generation (`ETKT-...`).

### Account Hub (`/dashboard`)
- Shared trips list uniting hotel and flight reservations with status filtering, payment completion, and cancellation/refund simulation.
- Saved travelers CRUD with default traveler selection and age/date-of-birth validation.
- Wishlist for saving hotels and destinations.
- Verified hotel reviews (1–5 stars + written review) restricted to confirmed stays, with edit/delete and moderation status display.
- Profile settings (`FirstName`, `LastName`, phone, DOB, preferred currency, language) and password updates.

### Admin Console (`/admin`)
Dedicated operations shell (`#0B3B59` rail, `#0E7C7B` accents, slide-over detail/edit drawers) protected by role-based authorization on both middleware and backend:
- **Overview:** Revenue (net/gross/refunded), booking counts by type and status, inventory/community snapshot, operational attention queue, and recent transactions.
- **Bookings:** Cross-user search/filtering, full reservation drawer, and admin cancellation with refund processing.
- **Payments & Refunds:** Transaction auditing, demo scenario tracking, failure reasons, and refund history.
- **Reviews Moderation:** Filter by status/rating, publish/hide with moderation notes, and delete with automatic hotel rating recalculation.
- **Users:** Role changes (`User` / `Admin`), account suspension/reactivation (revoking refresh tokens), self-lockout protection, and last-active-admin safeguard.
- **Hotels & Rooms:** Full CRUD for properties, room types, room/hotel amenities, gallery URLs with primary-image switching, and `Draft` / `Active` / `Inactive` publishing invariants.
- **Destinations:** CRUD and live `IsFeatured` curation synced directly with the homepage featured destinations grid.
- **Flight Catalog:** Airlines and airports CRUD with active/inactive toggles and city lookup.

### Globalization, Multi-Currency & UX
- Full **English (`en`) / Turkish (`tr`)** UI translations and backend `Accept-Language` error localization (`ErrorLocalizer`).
- **Turkish catalog & search localization** for cities, countries, airports, amenities, room names, bed configurations, and rate plans.
- Simulated multi-currency switcher (**`USD`**, **`EUR`**, **`GBP`**, **`TRY`**); backend stores and validates in `USD`, while frontend converts display values and filter budgets cleanly.
- Lightweight GPU-composited CSS transitions (`template.tsx` page enter, smooth drawer enter/exit, tactile checkbox/button states, sliding language pill, animated password show/hide toggle) with `prefers-reduced-motion` support.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack, `cacheComponents`, standalone output), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `react-hot-toast` |
| **Backend** | ASP.NET Core 9 Web API, MediatR (CQRS), FluentValidation, JWT Bearer + Refresh Token Rotation, Swagger/OpenAPI |
| **Database & ORM** | PostgreSQL 17 (Neon in production), Entity Framework Core 9 (Npgsql) |
| **Architecture** | Modular Monolith — Clean Architecture + DDD + CQRS, provider-independent abstractions (`IHotelOfferProvider`, `IFlightOfferProvider`, `IPaymentProvider`) |
| **Testing** | xUnit, `WebApplicationFactory`, Testcontainers (PostgreSQL 17), Playwright (Chromium) |
| **Containers & Orchestration** | Docker (multi-stage non-root builds), Kubernetes manifests + Kustomize (`k8s/`) |
| **Hosting (Portfolio Stack)** | Vercel (Frontend) + Render (Backend Docker) + Neon (Serverless PostgreSQL) |

---

## Project Structure

```text
travel-booking-app/
├── backend/
│   ├── Dockerfile
│   ├── TravelApp.sln
│   ├── src/
│   │   ├── TravelApp.Api/              # Controllers (public & Admin/), middleware, Program.cs
│   │   ├── TravelApp.Application/      # CQRS commands/queries, validators, DTOs, ports
│   │   ├── TravelApp.Domain/           # Aggregates, entities, value objects, enums, domain rules
│   │   └── TravelApp.Infrastructure/   # EF Core DbContext, migrations, repositories, mock providers, seeders
│   └── tests/
│       ├── TravelApp.Domain.UnitTests/
│       ├── TravelApp.Application.UnitTests/
│       └── TravelApp.Api.IntegrationTests/
├── frontend/
│   ├── Dockerfile
│   ├── playwright.config.ts
│   ├── e2e/                            # Playwright E2E specs
│   └── src/
│       ├── app/
│       │   ├── (auth)/                 # /login, /register + template.tsx
│       │   ├── (main)/                 # /, /hotels, /hotels/[id], /flights, /checkout/*, /dashboard
│       │   └── (admin)/admin/          # /admin, bookings, payments, reviews, users, hotels, destinations, flights
│       ├── components/                 # Shared UI (Navbar, SearchBar, DatePicker, HotelCard, PasswordInput, ...)
│       ├── features/                   # Domain modules (account, admin, auth, bookings, flights, hotels, preferences, reviews)
│       ├── lib/api-client.ts           # Fetch wrapper with refresh-token rotation & SSR internal base URL
│       └── middleware.ts               # Route protection for /dashboard, /checkout, and /admin
└── k8s/                                # Local/portable Kubernetes manifests (Kustomize)
    ├── namespace.yaml
    ├── configmap.yaml
    ├── secret.example.yaml
    ├── postgres.yaml
    ├── backend.yaml
    ├── frontend.yaml
    ├── ingress.yaml
    └── kustomization.yaml
```

---

## REST API Endpoints

### Health & Authentication
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | Public | Liveness probe (`healthy`) |
| `GET` | `/health/ready` | Public | Readiness probe (verifies PostgreSQL connectivity) |
| `POST` | `/api/auth/register` | Public | Register a new traveler account |
| `POST` | `/api/auth/login` | Public | Sign in and issue access + refresh tokens |
| `POST` | `/api/auth/refresh-token` | Public | Rotate refresh token and issue new access token |

### Public Catalog & Discovery
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/destinations` | Public | List/search destinations (`search`, `featuredOnly`, `limit`) |
| `GET` | `/api/destinations/{slug}` | Public | Get destination details by slug |
| `GET` | `/api/hotels/search` | Public | Search hotels with TR/EN location and amenity filtering |
| `GET` | `/api/hotels/{idOrSlug}` | Public | Get hotel details, gallery, amenities, and active rooms |
| `GET` | `/api/hotels/{hotelId}/room-offers` | Public | Get dynamic room offers for stay dates and occupancy |
| `GET` | `/api/flights/locations` | Public | City/airport autocomplete (`search`, `limit`) |
| `GET` | `/api/flights/airlines` | Public | List active airlines |
| `GET` | `/api/flights/search` | Public | Search flight offers with filters and sorting |
| `POST` | `/api/flights/offers/verify` | Public | Re-verify selected flight offer before checkout |
| `GET` | `/api/reviews/hotel/{hotelId}` | Public | Get paginated published reviews and rating summary |

### Account, Bookings & Social
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` / `PUT` | `/api/users/me` | User | Get or update profile and preferred currency |
| `PUT` | `/api/users/me/password` | User | Change password |
| `GET` / `POST` | `/api/saved-passengers` | User | List or create saved traveler |
| `PUT` / `DELETE` | `/api/saved-passengers/{id}` | User | Update or delete saved traveler |
| `GET` / `POST` | `/api/wishlist` | User | List or add hotel/destination to wishlist |
| `DELETE` | `/api/wishlist/{id}` | User | Remove wishlist item by ID |
| `DELETE` | `/api/wishlist/target` | User | Remove wishlist item by `itemType` and `targetId` |
| `POST` | `/api/bookings/hotel` | User | Create a pending hotel booking |
| `POST` | `/api/bookings/flight` | User | Create a pending flight booking |
| `GET` | `/api/bookings` | User | List authenticated user's bookings (`status` filter) |
| `GET` | `/api/bookings/{id}` | User | Get booking details (owner or admin) |
| `POST` | `/api/bookings/{id}/cancel` | User | Cancel booking and process simulated refund |
| `POST` | `/api/payments/checkout` | User | Execute simulated payment (`Success`, `Failed`, `Pending`) |
| `GET` | `/api/payments/{id}` | User | Get payment and refund details |
| `GET` | `/api/reviews/my` | User | List current user's reviews |
| `POST` | `/api/reviews` | User | Create verified review for a confirmed hotel booking |
| `PUT` / `DELETE` | `/api/reviews/{id}` | User | Edit or delete own review (admin may delete any) |
| `PATCH` | `/api/reviews/{id}/moderate` | Admin | Moderate review status and note |

### Admin Console (`/api/admin/*` — `Admin` Role Required)
| Area | Endpoints |
| :--- | :--- |
| **Overview** | `GET /api/admin/overview` |
| **Users** | `GET /api/admin/users`, `PATCH /api/admin/users/{id}` |
| **Bookings** | `GET /api/admin/bookings`, `GET /api/admin/bookings/{id}`, `POST /api/admin/bookings/{id}/cancel` |
| **Payments** | `GET /api/admin/payments` |
| **Reviews** | `GET /api/admin/reviews`, `PATCH /api/admin/reviews/{id}/moderate`, `DELETE /api/admin/reviews/{id}` |
| **Hotels & Rooms** | `GET /api/admin/hotels`, `GET /api/admin/hotels/amenities`, `GET/PUT /api/admin/hotels/{id}`, `POST /api/admin/hotels`, `PATCH /api/admin/hotels/{id}/status`, `POST /api/admin/hotels/{id}/rooms`, `PUT/DELETE /api/admin/hotels/{id}/rooms/{roomTypeId}`, `PATCH /api/admin/hotels/{id}/rooms/{roomTypeId}/active`, `POST /api/admin/hotels/{id}/images`, `PATCH /api/admin/hotels/{id}/images/{imageId}/primary`, `DELETE /api/admin/hotels/{id}/images/{imageId}` |
| **Destinations** | `GET/POST /api/admin/destinations`, `PUT /api/admin/destinations/{id}`, `PATCH /api/admin/destinations/{id}/featured` |
| **Flight Catalog** | `GET /api/admin/flights/cities`, `GET/POST /api/admin/flights/airlines`, `PUT /api/admin/flights/airlines/{id}`, `PATCH /api/admin/flights/airlines/{id}/active`, `GET/POST /api/admin/flights/airports`, `PUT /api/admin/flights/airports/{id}`, `PATCH /api/admin/flights/airports/{id}/active` |

---

## Local Development

### Prerequisites
- .NET 9 SDK
- Node.js 22+
- PostgreSQL 17 (local installation or Docker)

### 1. Backend API
Configure `ConnectionStrings:DefaultConnection` (User Secrets or environment variable), apply EF Core migrations, and run:

```powershell
# Optional: store local connection string via .NET User Secrets
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=travelapp;Username=postgres;Password=postgres" --project backend/src/TravelApp.Api

# Apply migrations
dotnet ef database update --project backend/src/TravelApp.Infrastructure --startup-project backend/src/TravelApp.Api

# Run API (Development mode automatically seeds catalog data and the demo admin account)
dotnet run --project backend/src/TravelApp.Api/TravelApp.Api.csproj
```

Default Development admin credentials (configurable via `SeedAdmin` in `appsettings.Development.json` or env vars):
- Email: `admin@voyago.demo`
- Password: `Admin123!`

### 2. Frontend
Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5012/api
```

Install dependencies and start the dev server:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Docker & Local Kubernetes (`k8s/`)

Build container images locally:

```powershell
docker build -t voyago-api:local ./backend
docker build --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:5012/api -t voyago-web:local ./frontend
```

Deploy to Docker Desktop Kubernetes:

```powershell
Copy-Item k8s/secret.example.yaml k8s/secret.yaml
# Edit k8s/secret.yaml with local passwords and a 32+ char JWT secret

kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -k k8s/
kubectl -n voyago get pods -w
```

Access via port-forwarding (two terminals):

```powershell
kubectl -n voyago port-forward svc/voyago-web 3000:3000
kubectl -n voyago port-forward svc/voyago-api 5012:8080
```

An optional `k8s/ingress.yaml` manifest is provided for `ingress-nginx` (`http://voyago.local`).

---

## Cloud Deployment (Portfolio Stack)

The live deployment uses managed PaaS services (Kubernetes manifests in `k8s/` remain portable for self-hosted/cloud clusters):

- **Database (Neon):** Serverless PostgreSQL 17 using Npgsql SSL connection format (`Ssl Mode=Require`).
- **Backend (Render):** Docker Web Service (`Root Directory: backend`, `PORT=8080`, `ASPNETCORE_URLS=http://+:8080`, `Http__UseHttpsRedirection=false`, `DOTNET_GCHeapHardLimitPercent=75`, `Database__AutoMigrate=true`, `Database__AutoSeed=true`, `Cors__AllowedOrigins=https://<app>.vercel.app`, strong `Jwt__SecretKey` and `SeedAdmin__Password`).
- **Frontend (Vercel):** Next.js project (`Root Directory: frontend`, `NEXT_PUBLIC_API_BASE_URL=https://<api>.onrender.com/api`).

---

## Testing

| Suite | Scope | Count |
| :--- | :--- | ---: |
| `TravelApp.Domain.UnitTests` | Aggregates, value objects, flight/hotel/user domain rules | 55 |
| `TravelApp.Application.UnitTests` | CQRS handlers, search, booking/payment, social, admin guards | 32 |
| `TravelApp.Api.IntegrationTests` | Full HTTP pipeline + PostgreSQL 17 (Testcontainers) | 5 |
| Playwright E2E (`frontend/e2e/`) | Navigation, i18n, auth/password toggle, amenities, admin console | 7 |

```powershell
# Backend unit tests
dotnet test backend/tests/TravelApp.Domain.UnitTests/TravelApp.Domain.UnitTests.csproj
dotnet test backend/tests/TravelApp.Application.UnitTests/TravelApp.Application.UnitTests.csproj

# Backend integration tests (requires Docker, or set TEST_POSTGRES_CONNECTION)
dotnet test backend/tests/TravelApp.Api.IntegrationTests/TravelApp.Api.IntegrationTests.csproj

# Frontend typecheck & lint
Set-Location frontend
npx tsc --noEmit
npm run lint

# Frontend Playwright E2E (start backend API + database first)
npx playwright install chromium
npm run test:e2e
```

---

## Security & Data Hygiene

- Password hashing, JWT authentication with refresh token rotation, and role-based authorization (`User`, `Admin`).
- Suspended accounts are blocked from logging in and have refresh tokens revoked immediately.
- Admin safeguards prevent self-demotion/self-suspension and removal of the last active administrator.
- Local secrets (`appsettings.Development.json`, `k8s/secret.yaml`, `.env*`, `.neon`) are excluded via `.gitignore`.
- No real payment card numbers, CVVs, or passport/ID documents are collected.

