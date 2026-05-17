export type Role = "ROLE_ADMIN" | "ROLE_CUSTOMER";
export type ReservationStatus = "PENDING" | "PAID" | "CANCELLED";

export interface AuthUser {
  token: string;
  userId: number;
  email: string;
  role: Role;
  customerId: number | null;
  customerFullName: string | null;
}

export interface Movie {
  id: number;
  title: string;
  durationMinutes: number;
}

export interface Hall {
  number: number;
}

export interface Seat {
  id: number;
  rowNumber: number;
  seatNumber: number;
  hallNumber: number;
}

export interface Screening {
  id: number;
  dateTime: string;
  movieId: number;
  movieTitle: string;
  hallNumber: number;
}

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export interface Ticket {
  id: number | string;
  seatId: number;
  reservationId: number | string;
  finalPrice: number;
}

export interface Reservation {
  id: number | string;
  customerId: number;
  customerFullName: string;
  screeningId: number;
  tickets: Ticket[];
  createdAt: string;
  status: ReservationStatus;
}

export interface TakenSeatsResponse {
  takenSeatIds: number[];
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CreateReservationPayload {
  customerId?: number;
  screeningId: number;
  tickets: { seatId: number; finalPrice: number }[];
}
