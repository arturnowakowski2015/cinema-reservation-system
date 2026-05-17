# Cinema Reservation System — PRD

## Original problem statement (PL)
User dostarczył encje JPA (Film, Sala, Miejsce, Seans, Bilet, Rezerwacja) w języku polskim i poprosił o:
1. Dopisanie endpointów (REST CRUD)
2. Frontend React z Redux + RTK Query
3. Optimistic updates
4. Tłumaczenie zmiennych na angielski
5. Integrację z bazą **PostgreSQL**
6. Pełny CRUD

## Architecture

```
/app
├── cinema-backend/  Spring Boot 3 (Java 17) + Spring Data JPA + Spring Security + JWT + PostgreSQL
└── frontend/        React 19 + TypeScript + Redux Toolkit + RTK Query + Tailwind
```

Entity translation:
- Film → **Movie** (title, durationMinutes)
- Sala → **Hall** (number PK)
- Miejsce → **Seat** (rowNumber, seatNumber, hall)
- Seans → **Screening** (dateTime, movie, hall)
- Klient → **Customer** (firstName, lastName, email)
- Bilet → **Ticket** (seat, reservation, finalPrice)
- Rezerwacja → **Reservation** (customer, screening, tickets, createdAt, status)
- StatusRezerwacji → **ReservationStatus** (PENDING, PAID, CANCELLED)

## What was implemented (2026-01)

### Backend Spring Boot (`/app/cinema-backend`)
- pom.xml — Spring Boot 3.3.4, Java 17, Spring Web, Spring Data JPA, PostgreSQL driver, Lombok, Validation
- application.yml — PostgreSQL config (env-driven), Hibernate ddl-auto=update
- Entities (8): Movie, Hall, Seat, Screening, Customer, Ticket, Reservation, ReservationStatus
- Repositories (7) — Spring Data JPA. `TicketRepository` has custom JPQL queries for screening-level conflict detection.
- DTOs (8) — clean API contracts, breaks JPA circular refs
- EntityMapper — Entity ↔ DTO
- Controllers (8 — added `ScreeningSeatsController`) — Full CRUD for all entities under `/api/*`
- CorsConfig — open CORS for dev
- GlobalExceptionHandler — clean 400/404/409 responses with `SeatUnavailableException`
- **Seat availability validation** (prevents double-booking):
  - `POST /api/reservations` — rejects duplicate seats, wrong-hall seats, and seats already booked by active (non-CANCELLED) reservations → `409 Conflict`
  - `POST /api/tickets` — same checks for direct ticket creation
  - `PATCH /api/reservations/{id}/status` — re-activating a CANCELLED reservation re-runs the conflict check
  - `GET /api/screenings/{id}/seats/taken` — returns taken seat IDs for the frontend picker

### Frontend React (`/app/frontend`)
- Redux Toolkit + react-redux installed
- `src/store/store.js` — store with RTK Query middleware
- `src/store/api.js` — RTK Query API slice covering ALL 7 entities (~29 endpoints) + `getTakenSeats`
- **Optimistic updates** for `createReservation`, `updateReservationStatus`, `deleteReservation` with rollback on error. All reservation mutations also invalidate the `TakenSeats` tag so the picker refreshes.
- 7 pages: Movies, Halls, Seats, Screenings, Customers, Reservations, Tickets — full CRUD UI
- **ReservationsPage** seat picker:
  - Selecting a screening filters seats to that screening's hall
  - Taken seats are visually disabled in the dropdown with "— taken" suffix
  - Seats already chosen in another ticket of the same form are also disabled
  - Submit button disabled until screening picked & seats exist; client-side guard before submit
  - Server `409 Conflict` errors are surfaced via toast
- Custom UI kit, dark theme with amber accents, sonner toasts, friendly error messaging
- All interactive elements have unique `data-testid`

### Documentation
- `/app/cinema-backend/README.md` — full endpoint reference + run instructions for both Spring Boot and React

## How to run

### Backend
```bash
createdb cinema   # or via psql
cd /app/cinema-backend
mvn spring-boot:run
# starts on http://localhost:8080
```

### Frontend
```bash
cd /app/frontend
yarn install
yarn start
# starts on http://localhost:3000 (in container: preview URL)
```

Frontend reads `REACT_APP_API_URL` (default `http://localhost:8080`).

## Status
- ✅ Frontend kompiluje się czysto w TypeScript (`No issues found`), live na preview URL
- ✅ Pełna migracja JSX → TSX zakończona
- ✅ JWT auth (Spring Security + jjwt) zaimplementowany w backendzie
- ✅ Auth slice + ProtectedRoute + Login/Register/CustomerDashboard w TS
- ⚠️ Backend Spring Boot dostarczony jako pliki źródłowe — uruchom lokalnie (Java/Maven/PostgreSQL nie w kontenerze)

## Implementacja JWT + TypeScript + Customer Dashboard (sesja 3, 2026-01)

### Backend
- `pom.xml` + `spring-boot-starter-security` + `jjwt 0.12.6`
- `User` entity (email/passwordHash/role/customer 1:1) + `Role` enum + `UserRepository`
- `JwtService` (HS256, 24h expiry) + `JwtAuthFilter` (Bearer header) + `SecurityConfig` (stateless, role-based)
- `AuthController` (`/register`, `/login`, `/me`) + `AuthService` (BCrypt) + `AdminSeeder` (CommandLineRunner)
- `ReservationController` — filtruje listę po zalogowanym Customer; tylko admin może `PUT` lub `PAID`
- Endpoint security:
  - Public GET: `/api/movies`, `/api/screenings`, `/api/halls`, `/api/seats`, `/api/screenings/{id}/seats/taken`
  - Admin POST/PUT/DELETE na katalog + pełne `customers` + `tickets`
  - Authenticated `reservations` (ownership w kontrolerze)

### Frontend
- `tsconfig.json`, `@types/react`, `@types/react-dom`, `@types/node` zainstalowane, `react-app-env.d.ts` z deklaracjami CSS i `NodeJS.ProcessEnv`
- `types/api.ts` — wszystkie DTO/interfejsy
- `store/authSlice.ts` — JWT/user w localStorage (persistencja)
- `store/store.ts` — typed `useAppDispatch`/`useAppSelector`
- `store/api.ts` — RTK Query z `prepareHeaders` (Bearer), 401 → auto-logout
- `components/ProtectedRoute.tsx` — wymaga roli lub redirect na login
- `App.tsx` — routing z RootRedirect (admin → /movies, customer → /dashboard), Header pokazuje email + Logout
- `pages/LoginPage.tsx` + `pages/RegisterPage.tsx`
- `pages/CustomerDashboard.tsx` — 3 widoki: Overview (statystyki + nadchodzące), Catalog (lista seansów), My Reservations (z możliwością anulowania) + `BookDialog` modal do rezerwacji
- Wszystkie admin pages przepisane w TS

## Next Action Items / Backlog
- P1: Live integration test once user runs Spring Boot locally
- P2: Seat availability check inside Reservation creation (prevent double-booking)
- P2: Pagination on lists when records grow
- P2: Auth (JWT) — currently no authorization
- P3: Customer dashboard view (their reservations)
- P3: Hall layout visual seat picker
