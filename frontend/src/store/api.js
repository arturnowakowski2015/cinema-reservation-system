import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8080";

export const cinemaApi = createApi({
  reducerPath: "cinemaApi",
  baseQuery: fetchBaseQuery({ baseUrl: `${API_URL}/api` }),
  tagTypes: [
    "Movie",
    "Hall",
    "Seat",
    "Screening",
    "Customer",
    "Reservation",
    "Ticket",
    "TakenSeats",
  ],
  endpoints: (b) => ({
    // ============ MOVIES ============
    getMovies: b.query({
      query: () => "/movies",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Movie", id })), { type: "Movie", id: "LIST" }]
          : [{ type: "Movie", id: "LIST" }],
    }),
    createMovie: b.mutation({
      query: (body) => ({ url: "/movies", method: "POST", body }),
      invalidatesTags: [{ type: "Movie", id: "LIST" }],
    }),
    updateMovie: b.mutation({
      query: ({ id, ...body }) => ({ url: `/movies/${id}`, method: "PUT", body }),
      invalidatesTags: (r, e, a) => [{ type: "Movie", id: a.id }, { type: "Movie", id: "LIST" }],
    }),
    deleteMovie: b.mutation({
      query: (id) => ({ url: `/movies/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Movie", id: "LIST" }],
    }),

    // ============ HALLS ============
    getHalls: b.query({
      query: () => "/halls",
      providesTags: (r) =>
        r
          ? [...r.map(({ number }) => ({ type: "Hall", id: number })), { type: "Hall", id: "LIST" }]
          : [{ type: "Hall", id: "LIST" }],
    }),
    createHall: b.mutation({
      query: (body) => ({ url: "/halls", method: "POST", body }),
      invalidatesTags: [{ type: "Hall", id: "LIST" }],
    }),
    deleteHall: b.mutation({
      query: (number) => ({ url: `/halls/${number}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Hall", id: "LIST" }],
    }),

    // ============ SEATS ============
    getSeats: b.query({
      query: (hallNumber) => (hallNumber ? `/seats?hallNumber=${hallNumber}` : "/seats"),
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Seat", id })), { type: "Seat", id: "LIST" }]
          : [{ type: "Seat", id: "LIST" }],
    }),
    createSeat: b.mutation({
      query: (body) => ({ url: "/seats", method: "POST", body }),
      invalidatesTags: [{ type: "Seat", id: "LIST" }],
    }),
    updateSeat: b.mutation({
      query: ({ id, ...body }) => ({ url: `/seats/${id}`, method: "PUT", body }),
      invalidatesTags: [{ type: "Seat", id: "LIST" }],
    }),
    deleteSeat: b.mutation({
      query: (id) => ({ url: `/seats/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Seat", id: "LIST" }],
    }),

    // ============ SCREENINGS ============
    getScreenings: b.query({
      query: () => "/screenings",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Screening", id })), { type: "Screening", id: "LIST" }]
          : [{ type: "Screening", id: "LIST" }],
    }),
    createScreening: b.mutation({
      query: (body) => ({ url: "/screenings", method: "POST", body }),
      invalidatesTags: [{ type: "Screening", id: "LIST" }],
    }),
    updateScreening: b.mutation({
      query: ({ id, ...body }) => ({ url: `/screenings/${id}`, method: "PUT", body }),
      invalidatesTags: [{ type: "Screening", id: "LIST" }],
    }),
    deleteScreening: b.mutation({
      query: (id) => ({ url: `/screenings/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Screening", id: "LIST" }],
    }),

    // ============ CUSTOMERS ============
    getCustomers: b.query({
      query: () => "/customers",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Customer", id })), { type: "Customer", id: "LIST" }]
          : [{ type: "Customer", id: "LIST" }],
    }),
    createCustomer: b.mutation({
      query: (body) => ({ url: "/customers", method: "POST", body }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),
    updateCustomer: b.mutation({
      query: ({ id, ...body }) => ({ url: `/customers/${id}`, method: "PUT", body }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),
    deleteCustomer: b.mutation({
      query: (id) => ({ url: `/customers/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),

    // ============ RESERVATIONS (with OPTIMISTIC UPDATES) ============
    getReservations: b.query({
      query: () => "/reservations",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Reservation", id })), { type: "Reservation", id: "LIST" }]
          : [{ type: "Reservation", id: "LIST" }],
    }),

    // Taken seats for a screening (used by the seat picker to grey out unavailable seats)
    getTakenSeats: b.query({
      query: (screeningId) => `/screenings/${screeningId}/seats/taken`,
      providesTags: ["TakenSeats"],
    }),

    // OPTIMISTIC create — insert temp record immediately, replace with server response,
    // rollback on error.
    createReservation: b.mutation({
      query: (body) => ({ url: "/reservations", method: "POST", body }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const tempId = `temp-${Date.now()}`;
        const optimistic = {
          id: tempId,
          customerId: arg.customerId,
          customerFullName: "...",
          screeningId: arg.screeningId,
          tickets: (arg.tickets || []).map((t, i) => ({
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
            draft.push(optimistic);
          })
        );
        try {
          const { data: created } = await queryFulfilled;
          // Replace temp record with real one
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
      invalidatesTags: (r, e, a) => [
        { type: "Reservation", id: "LIST" },
        "TakenSeats",
      ],
    }),

    // OPTIMISTIC status update — flip status immediately, rollback if API fails.
    updateReservationStatus: b.mutation({
      query: ({ id, status }) => ({
        url: `/reservations/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      async onQueryStarted({ id, status }, { dispatch, queryFulfilled }) {
        const patchList = dispatch(
          cinemaApi.util.updateQueryData("getReservations", undefined, (draft) => {
            const r = draft.find((x) => x.id === id);
            if (r) r.status = status;
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchList.undo();
        }
      },
      invalidatesTags: (r, e, a) => [{ type: "Reservation", id: a.id }, "TakenSeats"],
    }),

    // OPTIMISTIC delete — remove from list immediately, rollback if API fails.
    deleteReservation: b.mutation({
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

    // ============ TICKETS ============
    getTickets: b.query({
      query: () => "/tickets",
      providesTags: (r) =>
        r
          ? [...r.map(({ id }) => ({ type: "Ticket", id })), { type: "Ticket", id: "LIST" }]
          : [{ type: "Ticket", id: "LIST" }],
    }),
    createTicket: b.mutation({
      query: (body) => ({ url: "/tickets", method: "POST", body }),
      invalidatesTags: [{ type: "Ticket", id: "LIST" }],
    }),
    deleteTicket: b.mutation({
      query: (id) => ({ url: `/tickets/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Ticket", id: "LIST" }],
    }),
  }),
});

export const {
  useGetMoviesQuery,
  useCreateMovieMutation,
  useUpdateMovieMutation,
  useDeleteMovieMutation,
  useGetHallsQuery,
  useCreateHallMutation,
  useDeleteHallMutation,
  useGetSeatsQuery,
  useCreateSeatMutation,
  useUpdateSeatMutation,
  useDeleteSeatMutation,
  useGetScreeningsQuery,
  useCreateScreeningMutation,
  useUpdateScreeningMutation,
  useDeleteScreeningMutation,
  useGetCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
  useGetReservationsQuery,
  useGetTakenSeatsQuery,
  useCreateReservationMutation,
  useUpdateReservationStatusMutation,
  useDeleteReservationMutation,
  useGetTicketsQuery,
  useCreateTicketMutation,
  useDeleteTicketMutation,
} = cinemaApi;
