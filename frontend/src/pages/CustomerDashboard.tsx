import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, Link } from "react-router-dom";
import {
  useGetMoviesQuery,
  useGetScreeningsQuery,
  useGetSeatsQuery,
  useGetTakenSeatsQuery,
  useGetReservationsQuery,
  useCreateReservationMutation,
  useUpdateReservationStatusMutation,
} from "@/store/api";
import { useAppSelector } from "@/store/store";
import { PageHeader, Card, Button, Input, Label, Select, Table, Empty, ErrorBox, Badge } from "@/components/ui-kit";
import type { Reservation, Screening } from "@/types/api";

type Tab = "overview" | "catalog" | "reservations";

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  PAID: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  CANCELLED: "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30",
};

interface BookDialogProps {
  screening: Screening;
  onClose: () => void;
}

function BookDialog({ screening, onClose }: BookDialogProps) {
  const { data: allSeats = [] } = useGetSeatsQuery(screening.hallNumber);
  const { data: taken } = useGetTakenSeatsQuery(screening.id);
  const [createReservation, { isLoading }] = useCreateReservationMutation();
  const [tickets, setTickets] = useState([{ seatId: "", finalPrice: "25" }]);

  const takenSet = useMemo(() => new Set(taken?.takenSeatIds || []), [taken]);
  const chosen = useMemo(
    () => new Set(tickets.map((t) => Number(t.seatId)).filter(Boolean)),
    [tickets]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReservation({
        screeningId: screening.id,
        tickets: tickets.map((t) => ({ seatId: Number(t.seatId), finalPrice: Number(t.finalPrice) })),
      }).unwrap();
      toast.success("Reservation created!");
      onClose();
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" data-testid="book-dialog">
      <Card className="w-full max-w-xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-semibold">{screening.movieTitle}</h3>
            <p className="text-sm text-zinc-400">
              Hall #{screening.hallNumber} · {new Date(screening.dateTime).toLocaleString()}
            </p>
          </div>
          <Button variant="ghost" onClick={onClose} data-testid="close-book-dialog">×</Button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Pick seats</Label>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setTickets([...tickets, { seatId: "", finalPrice: "25" }])}
                data-testid="book-add-ticket"
              >
                + Add seat
              </Button>
            </div>
            {allSeats.length === 0 ? (
              <p className="text-amber-400 text-sm">No seats configured for this hall yet.</p>
            ) : (
              <div className="space-y-2">
                {tickets.map((t, i) => (
                  <div key={i} className="grid grid-cols-[1fr_120px_auto] gap-2">
                    <Select required value={t.seatId}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[i] = { ...next[i], seatId: e.target.value };
                        setTickets(next);
                      }}
                      data-testid={`book-seat-${i}`}>
                      <option value="">-- seat --</option>
                      {allSeats.map((s) => {
                        const isTaken = takenSet.has(s.id);
                        const isChosenElsewhere = chosen.has(s.id) && Number(t.seatId) !== s.id;
                        const disabled = isTaken || isChosenElsewhere;
                        return (
                          <option key={s.id} value={s.id} disabled={disabled}>
                            Row {s.rowNumber} · Seat {s.seatNumber}
                            {isTaken ? " — taken" : ""}
                          </option>
                        );
                      })}
                    </Select>
                    <Input type="number" step="0.01" required placeholder="Price" value={t.finalPrice}
                      onChange={(e) => {
                        const next = [...tickets];
                        next[i] = { ...next[i], finalPrice: e.target.value };
                        setTickets(next);
                      }}
                      data-testid={`book-price-${i}`} />
                    {tickets.length > 1 && (
                      <Button type="button" variant="ghost" onClick={() => setTickets(tickets.filter((_, idx) => idx !== i))}>×</Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <Button type="submit" disabled={isLoading || allSeats.length === 0} data-testid="book-submit-btn" className="w-full">
            {isLoading ? "Booking..." : "Confirm booking"}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default function CustomerDashboard({ tab }: { tab?: "catalog" | "reservations" } = {}) {
  const location = useLocation();
  const user = useAppSelector((s) => s.auth.user);
  const { data: movies = [], error: moviesErr } = useGetMoviesQuery();
  const { data: screenings = [], error: scrErr } = useGetScreeningsQuery();
  const { data: reservations = [], error: resErr } = useGetReservationsQuery();
  const [cancelReservation] = useUpdateReservationStatusMutation();

  const [bookingScreening, setBookingScreening] = useState<Screening | null>(null);

  // Determine active tab from props or URL
  const currentTab: Tab = tab
    ? tab === "catalog" ? "catalog" : "reservations"
    : location.pathname === "/catalog" ? "catalog"
    : location.pathname === "/my-reservations" ? "reservations"
    : "overview";

  // Upcoming screenings (dateTime in future)
  const upcoming = useMemo(() => {
    const now = Date.now();
    return [...screenings]
      .filter((s) => new Date(s.dateTime).getTime() > now)
      .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
  }, [screenings]);

  const myReservations = reservations; // backend already filters to current customer

  const activeReservations = useMemo(
    () => myReservations.filter((r) => r.status !== "CANCELLED"),
    [myReservations]
  );

  const cancel = async (r: Reservation) => {
    try {
      await cancelReservation({ id: r.id, status: "CANCELLED" }).unwrap();
      toast.success("Reservation cancelled");
    } catch (err: any) {
      toast.error(err?.data?.error || "Failed");
    }
  };

  return (
    <div data-testid="customer-dashboard">
      {currentTab === "overview" && (
        <>
          <PageHeader
            title={`Hello, ${user?.customerFullName || user?.email}`}
            subtitle="Your cinema at a glance."
          />
          <ErrorBox error={moviesErr || scrErr || resErr} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <p className="text-zinc-400 text-xs uppercase tracking-wider">Movies in catalog</p>
              <p className="text-3xl font-bold mt-2" data-testid="stat-movies">{movies.length}</p>
            </Card>
            <Card>
              <p className="text-zinc-400 text-xs uppercase tracking-wider">Upcoming screenings</p>
              <p className="text-3xl font-bold mt-2 text-amber-400" data-testid="stat-upcoming">{upcoming.length}</p>
            </Card>
            <Card>
              <p className="text-zinc-400 text-xs uppercase tracking-wider">Your active reservations</p>
              <p className="text-3xl font-bold mt-2 text-emerald-400" data-testid="stat-reservations">{activeReservations.length}</p>
            </Card>
          </div>

          <h3 className="text-lg font-semibold mb-3">Next screenings</h3>
          {upcoming.length === 0 ? <Empty>No upcoming screenings yet.</Empty> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {upcoming.slice(0, 6).map((s) => (
                <Card key={s.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold" data-testid={`upcoming-${s.id}`}>{s.movieTitle}</p>
                    <p className="text-sm text-zinc-400">
                      Hall #{s.hallNumber} · {new Date(s.dateTime).toLocaleString()}
                    </p>
                  </div>
                  <Button onClick={() => setBookingScreening(s)} data-testid={`book-${s.id}`}>Book</Button>
                </Card>
              ))}
            </div>
          )}

          {upcoming.length > 0 && (
            <p className="mt-4 text-sm">
              <Link to="/catalog" className="text-amber-400 hover:underline">See full catalog →</Link>
            </p>
          )}
        </>
      )}

      {currentTab === "catalog" && (
        <>
          <PageHeader title="Catalog" subtitle="All upcoming screenings — pick one to book." />
          <ErrorBox error={scrErr} />
          {upcoming.length === 0 ? <Empty>No screenings available.</Empty> : (
            <Table headers={["Movie", "Hall", "Date / Time", "Action"]}>
              {upcoming.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/50" data-testid={`catalog-row-${s.id}`}>
                  <td className="px-4 py-3 font-medium">{s.movieTitle}</td>
                  <td className="px-4 py-3 text-zinc-400">Hall #{s.hallNumber}</td>
                  <td className="px-4 py-3 text-zinc-400">{new Date(s.dateTime).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <Button onClick={() => setBookingScreening(s)} data-testid={`catalog-book-${s.id}`}>Book</Button>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}

      {currentTab === "reservations" && (
        <>
          <PageHeader title="My Reservations" subtitle="History of your bookings." />
          <ErrorBox error={resErr} />
          {myReservations.length === 0 ? <Empty>No reservations yet — browse the catalog!</Empty> : (
            <Table headers={["ID", "Screening", "Tickets", "Total", "Status", "Created", "Actions"]}>
              {myReservations.map((r) => {
                const total = r.tickets.reduce((sum, t) => sum + t.finalPrice, 0);
                const screening = screenings.find((s) => s.id === r.screeningId);
                return (
                  <tr key={r.id} className="hover:bg-zinc-900/50" data-testid={`my-reservation-${r.id}`}>
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{r.id}</td>
                    <td className="px-4 py-3">
                      {screening ? (
                        <>
                          <div className="font-medium">{screening.movieTitle}</div>
                          <div className="text-xs text-zinc-500">
                            Hall #{screening.hallNumber} · {new Date(screening.dateTime).toLocaleString()}
                          </div>
                        </>
                      ) : <span className="text-zinc-500">Screening #{r.screeningId}</span>}
                    </td>
                    <td className="px-4 py-3 text-zinc-400">{r.tickets.length}</td>
                    <td className="px-4 py-3 font-medium">{total.toFixed(2)} zł</td>
                    <td className="px-4 py-3">
                      <Badge className={statusColors[r.status]}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      {r.status !== "CANCELLED" && (
                        <Button variant="danger" onClick={() => cancel(r)} data-testid={`cancel-my-${r.id}`}>Cancel</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </>
      )}

      {bookingScreening && (
        <BookDialog screening={bookingScreening} onClose={() => setBookingScreening(null)} />
      )}
    </div>
  );
}
