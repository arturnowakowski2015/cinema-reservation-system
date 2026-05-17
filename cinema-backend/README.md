# Cinema Reservation System

Pełny system rezerwacji kina: **Spring Boot 3 (Java 17) + PostgreSQL** backend oraz **React 19 + Redux Toolkit + RTK Query** frontend z **optimistic updates** dla rezerwacji.

## Architektura

```
/app
├── cinema-backend/    # Spring Boot 3 + JPA + PostgreSQL
└── frontend/          # React + Redux Toolkit + RTK Query
```

## Encje (tłumaczenie z polskiego na angielski)

| PL          | EN          | Pola |
|-------------|-------------|------|
| Film        | Movie       | id, title, durationMinutes |
| Sala        | Hall        | number (PK) |
| Miejsce     | Seat        | id, rowNumber, seatNumber, hall |
| Seans       | Screening   | id, dateTime, movie, hall |
| Klient      | Customer    | id, firstName, lastName, email |
| Bilet       | Ticket      | id, seat, reservation, finalPrice |
| Rezerwacja  | Reservation | id, customer, screening, tickets[], createdAt, status |
| StatusRezerwacji | ReservationStatus | PENDING, PAID, CANCELLED |

## Endpointy REST

Wszystkie endpointy są pod prefixem `/api`. Pełny CRUD dla każdej encji.

### Auth — `/api/auth` (publiczne — bez logowania)
- `POST /api/auth/register` — `{ email, password (min 6), firstName, lastName }` → `{ token, userId, email, role, customerId, customerFullName }`. Tworzy User (ROLE_CUSTOMER) + Customer.
- `POST /api/auth/login` — `{ email, password }` → ten sam payload.
- `GET  /api/auth/me` — wymaga `Authorization: Bearer <token>`, zwraca dane zalogowanego użytkownika.

### Reguły dostępu (Spring Security)
- **Publiczne (GET bez logowania):** `/api/movies`, `/api/screenings`, `/api/halls`, `/api/seats`, `/api/screenings/{id}/seats/taken`
- **ROLE_ADMIN only:** wszystkie POST/PUT/DELETE na katalog (movies, halls, seats, screenings) + pełny dostęp do `/api/customers` i `/api/tickets`
- **Authenticated** (admin lub klient): `/api/reservations/**` — klient widzi i edytuje tylko swoje rezerwacje (filtrowanie w kontrolerze), admin widzi wszystkie. Tylko admin może oznaczyć rezerwację jako `PAID` lub edytować jej linki (customer/screening) przez `PUT`.

### Movies — `/api/movies`
- `GET    /api/movies`         — lista wszystkich filmów
- `GET    /api/movies/{id}`    — pojedynczy film
- `POST   /api/movies`         — utwórz `{ title, durationMinutes }`
- `PUT    /api/movies/{id}`    — aktualizuj
- `DELETE /api/movies/{id}`    — usuń

### Halls — `/api/halls`
- `GET    /api/halls`              — lista sal
- `GET    /api/halls/{number}`     — pojedyncza sala
- `POST   /api/halls`              — `{ number }`
- `PUT    /api/halls/{number}`     — (no-op, sala ma tylko numer)
- `DELETE /api/halls/{number}`     — usuń

### Seats — `/api/seats`
- `GET    /api/seats?hallNumber=1` — lista (opcjonalnie po sali)
- `GET    /api/seats/{id}`
- `POST   /api/seats`              — `{ rowNumber, seatNumber, hallNumber }`
- `PUT    /api/seats/{id}`
- `DELETE /api/seats/{id}`

### Screenings — `/api/screenings`
- `GET    /api/screenings`
- `GET    /api/screenings/{id}`
- `POST   /api/screenings`         — `{ dateTime, movieId, hallNumber }`
- `PUT    /api/screenings/{id}`
- `DELETE /api/screenings/{id}`

### Customers — `/api/customers`
- `GET    /api/customers`
- `GET    /api/customers/{id}`
- `POST   /api/customers`          — `{ firstName, lastName, email }`
- `PUT    /api/customers/{id}`
- `DELETE /api/customers/{id}`

### Reservations — `/api/reservations`
- `GET    /api/reservations`
- `GET    /api/reservations/{id}`
- `POST   /api/reservations`       — `{ customerId, screeningId, tickets: [{ seatId, finalPrice }] }`
  - **Validates** that seats: (a) are not duplicated in the same request, (b) belong to the screening's hall, (c) are not already booked by an active (non-CANCELLED) reservation. Returns `409 Conflict` on violation.
- `PUT    /api/reservations/{id}`
- `PATCH  /api/reservations/{id}/status`  — `{ status: "PAID" | "CANCELLED" | "PENDING" }`
  - **Validates** re-activation: if reservation was `CANCELLED` and you try to set it back to active, conflict check is re-run.
- `DELETE /api/reservations/{id}`

### Screening — taken seats helper
- `GET    /api/screenings/{id}/seats/taken` — returns `{ "takenSeatIds": [12, 35, ...] }` (active reservations only). Used by the frontend seat picker to disable unavailable seats.

### Tickets — `/api/tickets`
- `GET    /api/tickets`
- `GET    /api/tickets/{id}`
- `POST   /api/tickets`            — `{ seatId, reservationId, finalPrice }`
- `PUT    /api/tickets/{id}`
- `DELETE /api/tickets/{id}`

## Uruchomienie Backendu

### Wymagania
- Java 17+
- Maven 3.8+
- PostgreSQL 14+ (działający lokalnie)

### Krok 1 — utwórz bazę
```bash
createdb cinema
# lub przez psql:
psql -U postgres -c "CREATE DATABASE cinema;"
```

### Krok 2 — ustaw zmienne (opcjonalnie, defaulty w application.yml)
```bash
export DB_URL=jdbc:postgresql://localhost:5432/cinema
export DB_USER=postgres
export DB_PASSWORD=postgres
```

### Krok 3 — uruchom
```bash
cd cinema-backend
mvn spring-boot:run
```

Backend wystartuje na `http://localhost:8080`. Hibernate automatycznie utworzy tabele (`ddl-auto: update`).

### Test
```bash
curl http://localhost:8080/api/movies
curl -X POST http://localhost:8080/api/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Inception","durationMinutes":148}'
```

## Uruchomienie Frontendu

```bash
cd frontend
# Skonfiguruj URL backendu (default to localhost:8080)
echo "REACT_APP_API_URL=http://localhost:8080" >> .env
yarn install
yarn start
```

Frontend wystartuje na `http://localhost:3000`.

## Optimistic Updates

Frontend wykonuje optimistic updates w RTK Query dla operacji rezerwacji:
- **Tworzenie rezerwacji** (`createReservation`) — natychmiast pokazuje nową rezerwację w cache (tymczasowy ID), rollback w razie błędu API
- **Anulowanie/zmiana statusu** (`updateReservationStatus`) — natychmiast aktualizuje status w cache, rollback w razie błędu
- **Usunięcie rezerwacji** (`deleteReservation`) — natychmiast usuwa z cache, rollback w razie błędu

Implementacja w `frontend/src/store/api.js` z użyciem `onQueryStarted` + `dispatch(api.util.updateQueryData(...))`.
