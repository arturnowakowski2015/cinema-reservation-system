import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { logout } from "./authSlice";
import type {
  AuthUser,
  CreateReservationPayload,
  Customer,
  Hall,
  LoginPayload,
  Movie,
  RegisterPayload,
  Reservation,
  ReservationStatus,
  Screening,
  Seat,
  TakenSeatsResponse,
  Ticket,
} from "@/types/api";
import type { RootState } from "./store";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8080";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${API_URL}/api`,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.user?.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

// Wrap baseQuery: on 401, force logout
const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extra
) => {
  const result = await rawBaseQuery(args, api, extra);
  if (result.error && result.error.status === 401) {
    api.dispatch(logout());
  }
  return result;
};

export const cinemaApi = createApi({
  reducerPath: "cinemaApi",
  baseQuery: baseQueryWithAuth,
  tagTypes: [
    "Movie",
    "Hall",
    "Seat",
    "Screening",
    "Customer",
    "Reservation",
    "Ticket",
    "TakenSeats",
    "Auth",
  ],
  endpoints: (b) => ({
    // ============ AUTH ============
    register: b.mutation<AuthUser, RegisterPayload>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),
    login: b.mutation<AuthUser, LoginPayload>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    getMe: b.query<AuthUser, void>({
      query: () => "/auth/me",
      providesTags: ["Auth"],
    }),

    // ============ MOVIES ============
    getMovies: b.query<Movie[], void>({
      query: () => "/movies",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Movie" as const, id })), { type: "Movie" as const, id: "LIST" }]
          : [{ type: "Movie" as const, id: "LIST" }],
    }),
    createMovie: b.mutation<Movie, Omit<Movie, "id">>({
      query: (body) => ({ url: "/movies", method: "POST", body }),
      invalidatesTags: [{ type: "Movie", id: "LIST" }],
    }),
    updateMovie: b.mutation<Movie, Movie>({
      query: ({ id, ...body }) => ({ url: `/movies/${id}`, method: "PUT", body }),
      invalidatesTags: (r, e, a) => [
        { type: "Movie" as const, id: a.id },
        { type: "Movie" as const, id: "LIST" },
      ],
    }),
    deleteMovie: b.mutation<void, number>({
      query: (id) => ({ url: `/movies/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Movie", id: "LIST" }],
    }),

    // ============ HALLS ============
    getHalls: b.query<Hall[], void>({
      query: () => "/halls",
      providesTags: (r) =>
        r
          ? [...r.map(({ number }) => ({ type: "Hall" as const, id: number })), { type: "Hall" as const, id: "LIST" }]
          : [{ type: "Hall" as const, id: "LIST" }],
    }),
    createHall: b.mutation<Hall, Hall>({
      query: (body) => ({ url: "/halls", method: "POST", body }),
      invalidatesTags: [{ type: "Hall", id: "LIST" }],
    }),
    deleteHall: b.mutation<void, number>({
      query: (number) => ({ url: `/halls/${number}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Hall", id: "LIST" }],
    }),

    // ============ SEATS ============
    getSeats: b.query<Seat[], number | undefined>({
      query: (hallNumber) => (hallNumber ? `/seats?hallNumber=${hallNumber}` : "/seats"),
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Seat" as const, id })), { type: "Seat" as const, id: "LIST" }]
          : [{ type: "Seat" as const, id: "LIST" }],
    }),
    createSeat: b.mutation<Seat, { rowNumber: number; seatNumber: number; hallNumber: number }>({
      query: (body) => ({ url: "/seats", method: "POST", body }),
      invalidatesTags: [{ type: "Seat", id: "LIST" }],
    }),
    deleteSeat: b.mutation<void, number>({
      query: (id) => ({ url: `/seats/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Seat", id: "LIST" }],
    }),

    // ============ SCREENINGS ============
    getScreenings: b.query<Screening[], void>({
      query: () => "/screenings",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Screening" as const, id })), { type: "Screening" as const, id: "LIST" }]
          : [{ type: "Screening" as const, id: "LIST" }],
    }),
    createScreening: b.mutation<Screening, { dateTime: string; movieId: number; hallNumber: number }>({
      query: (body) => ({ url: "/screenings", method: "POST", body }),
      invalidatesTags: [{ type: "Screening", id: "LIST" }],
    }),
    deleteScreening: b.mutation<void, number>({
      query: (id) => ({ url: `/screenings/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Screening", id: "LIST" }],
    }),

    // ============ CUSTOMERS (admin only) ============
    getCustomers: b.query<Customer[], void>({
      query: () => "/customers",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Customer" as const, id })), { type: "Customer" as const, id: "LIST" }]
          : [{ type: "Customer" as const, id: "LIST" }],
    }),
    deleteCustomer: b.mutation<void, number>({
      query: (id) => ({ url: `/customers/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    // ============ RESERVATIONS ============
    getReservations: b.query<Reservation[], void>({
      query: () => "/reservations",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Reservation" as const, id })), { type: "Reservation" as const, id: "LIST" }]
          : [{ type: "Reservation" as const, id: "LIST" }],
    }),
    getTakenSeats: b.query<TakenSeatsResponse, number>({
      query: (screeningId) => `/screenings/${screeningId}/seats/taken`,
      providesTags: ["TakenSeats"],
    }),

    createReservation: b.mutation<Reservation, CreateReservationPayload>({
      query: (body) => ({ url: "/reservations", method: "POST", body }),
      async onQueryStarted(arg, { dispatch, queryFulfilled, getState }) {
        const tempId = `temp-${Date.now()}`;
        const me = (getState() as RootState).auth.user;
        const optimistic: Reservation = {
          id: tempId,
          customerId: arg.customerId ?? me?.customerId ?? 0,
          customerFullName: me?.customerFullName ?? "...",
          screeningId: arg.screeningId,
          tickets: arg.tickets.map((t, i) => ({
            id: `temp-t-${i}`,
            seatId: t.seatId,
            reservationId: tempId,
            finalPrice: t.finalPrice,
          })),
          createdAt: new Date().toISOString(),
          status: "PENDING",
        };
        const patch = dispatch(
          cinemaApi.util.updateQueryData("getReservations", undefined, (draft) => {
            draft.unshift(optimistic);
          })
        );
        try {
          const { data: created } = await queryFulfilled;
          dispatch(
            cinemaApi.util.updateQueryData("getReservations", undefined, (draft) => {
              const idx = draft.findIndex((r) => r.id === tempId);
              if (idx !== -1) draft[idx] = created;
            })
          );
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: [{ type: "Reservation", id: "LIST" }, "TakenSeats"],
    }),

    updateReservationStatus: b.mutation<Reservation, { id: number | string; status: ReservationStatus }>({
      query: ({ id, status }) => ({
        url: `/reservations/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      async onQueryStarted({ id, status }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          cinemaApi.util.updateQueryData("getReservations", undefined, (draft) => {
            const r = draft.find((x) => x.id === id);
            if (r) r.status = status;
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (r, e, a) => [{ type: "Reservation" as const, id: a.id as number }, "TakenSeats"],
    }),

    deleteReservation: b.mutation<void, number | string>({
      query: (id) => ({ url: `/reservations/${id}`, method: "DELETE" }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          cinemaApi.util.updateQueryData("getReservations", undefined, (draft) => {
            const idx = draft.findIndex((r) => r.id === id);
            if (idx !== -1) draft.splice(idx, 1);
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: [{ type: "Reservation", id: "LIST" }, "TakenSeats"],
    }),

    // ============ TICKETS (admin) ============
    getTickets: b.query<Ticket[], void>({
      query: () => "/tickets",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Ticket" as const, id: id as number })), { type: "Ticket" as const, id: "LIST" }]
          : [{ type: "Ticket" as const, id: "LIST" }],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useGetMoviesQuery,
  useCreateMovieMutation,
  useUpdateMovieMutation,
  useDeleteMovieMutation,
  useGetHallsQuery,
  useCreateHallMutation,
  useDeleteHallMutation,
  useGetSeatsQuery,
  useCreateSeatMutation,
  useDeleteSeatMutation,
  useGetScreeningsQuery,
  useCreateScreeningMutation,
  useDeleteScreeningMutation,
  useGetCustomersQuery,
  useDeleteCustomerMutation,
  useGetReservationsQuery,
  useGetTakenSeatsQuery,
  useCreateReservationMutation,
  useUpdateReservationStatusMutation,
  useDeleteReservationMutation,
  useGetTicketsQuery,
} = cinemaApi;
