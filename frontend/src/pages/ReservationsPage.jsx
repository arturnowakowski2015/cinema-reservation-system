import React, { useState } from "react";
import { toast } from "sonner";
import {
  useGetReservationsQuery,
  useCreateReservationMutation,
  useUpdateReservationStatusMutation,
  useDeleteReservationMutation,
  useGetCustomersQuery,
  useGetScreeningsQuery,
  useGetSeatsQuery,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Select, Table, Empty, ErrorBox } from "@/components/ui-kit";

const statusColors = {
  PENDING: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  PAID: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  CANCELLED: "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30",
};

export default function ReservationsPage() {
  const { data: reservations = [], isLoading, error } = useGetReservationsQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const { data: screenings = [] } = useGetScreeningsQuery();
  const { data: seats = [] } = useGetSeatsQuery();

  const [createReservation, createState] = useCreateReservationMutation();
  const [updateStatus] = useUpdateReservationStatusMutation();
  const [deleteReservation] = useDeleteReservationMutation();

  const [form, setForm] = useState({
    customerId: "",
    screeningId: "",
    tickets: [{ seatId: "", finalPrice: "" }],
  });

  const addTicket = () => setForm({ ...form, tickets: [...form.tickets, { seatId: "", finalPrice: "" }] });
  const removeTicket = (i) => setForm({ ...form, tickets: form.tickets.filter((_, idx) => idx !== i) });
  const setTicket = (i, key, val) => {
    const next = [...form.tickets];
    next[i] = { ...next[i], [key]: val };
    setForm({ ...form, tickets: next });
  };

  const submit = async (e) => {
    e.preventDefault();
    const payload = {
      customerId: Number(form.customerId),
      screeningId: Number(form.screeningId),
      tickets: form.tickets.map((t) => ({
        seatId: Number(t.seatId),
        finalPrice: Number(t.finalPrice),
      })),
    };
    try {
      await createReservation(payload).unwrap();
      toast.success("Reservation created (optimistic)");
      setForm({ customerId: "", screeningId: "", tickets: [{ seatId: "", finalPrice: "" }] });
    } catch {
      toast.error("Reservation rolled back");
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await updateStatus({ id, status }).unwrap();
      toast.success(`Status → ${status}`);
    } catch {
      toast.error("Rolled back");
    }
  };

  const remove = async (id) => {
    try {
      await deleteReservation(id).unwrap();
      toast.success("Reservation deleted (optimistic)");
    } catch {
      toast.error("Rolled back");
    }
  };

  return (
    <div data-testid="reservations-page">
      <PageHeader
        title="Reservations"
        subtitle="Create/cancel reservations with RTK Query optimistic updates."
      />
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Customer</Label>
              <Select required value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                data-testid="reservation-customer-select" className="w-full">
                <option value="">-- choose --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.firstName} {c.lastName} ({c.email})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Screening</Label>
              <Select required value={form.screeningId}
                onChange={(e) => setForm({ ...form, screeningId: e.target.value })}
                data-testid="reservation-screening-select" className="w-full">
                <option value="">-- choose --</option>
                {screenings.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.movieTitle} — Hall #{s.hallNumber} — {new Date(s.dateTime).toLocaleString()}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Tickets (seats)</Label>
              <Button type="button" variant="ghost" onClick={addTicket} data-testid="add-ticket-btn">+ Add ticket</Button>
            </div>
            <div className="space-y-2">
              {form.tickets.map((t, i) => (
                <div key={i} className="grid grid-cols-[1fr_140px_auto] gap-2">
                  <Select required value={t.seatId}
                    onChange={(e) => setTicket(i, "seatId", e.target.value)}
                    data-testid={`ticket-seat-${i}`}>
                    <option value="">-- seat --</option>
                    {seats.map((s) => (
                      <option key={s.id} value={s.id}>
                        Hall #{s.hallNumber} · Row {s.rowNumber} · Seat {s.seatNumber}
                      </option>
                    ))}
                  </Select>
                  <Input type="number" step="0.01" required placeholder="Price"
                    value={t.finalPrice}
                    onChange={(e) => setTicket(i, "finalPrice", e.target.value)}
                    data-testid={`ticket-price-${i}`} />
                  {form.tickets.length > 1 && (
                    <Button type="button" variant="ghost" onClick={() => removeTicket(i)}>×</Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={createState.isLoading} data-testid="reservation-submit-btn">
            Create Reservation
          </Button>
        </form>
      </Card>

      {isLoading ? <Empty>Loading...</Empty> : reservations.length === 0 ? <Empty>No reservations yet.</Empty> : (
        <Table headers={["ID", "Customer", "Screening", "Tickets", "Status", "Created", "Actions"]}>
          {reservations.map((r) => (
            <tr key={r.id} data-testid={`reservation-row-${r.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{r.id}</td>
              <td className="px-4 py-3 font-medium">{r.customerFullName}</td>
              <td className="px-4 py-3 text-zinc-400">#{r.screeningId}</td>
              <td className="px-4 py-3 text-zinc-400">{r.tickets?.length || 0}</td>
              <td className="px-4 py-3">
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${statusColors[r.status] || ""}`} data-testid={`status-${r.id}`}>
                  {r.status}
                </span>
              </td>
              <td className="px-4 py-3 text-zinc-500 text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2 flex-wrap">
                  {r.status !== "PAID" && (
                    <Button variant="primary" onClick={() => changeStatus(r.id, "PAID")} data-testid={`pay-${r.id}`}>
                      Mark Paid
                    </Button>
                  )}
                  {r.status !== "CANCELLED" && (
                    <Button variant="secondary" onClick={() => changeStatus(r.id, "CANCELLED")} data-testid={`cancel-${r.id}`}>
                      Cancel
                    </Button>
                  )}
                  <Button variant="danger" onClick={() => remove(r.id)} data-testid={`delete-reservation-${r.id}`}>
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
