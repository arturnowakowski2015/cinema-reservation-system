import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  useGetReservationsQuery,
  useCreateReservationMutation,
  useUpdateReservationStatusMutation,
  useDeleteReservationMutation,
  useGetCustomersQuery,
  useGetScreeningsQuery,
  useGetSeatsQuery,
  useGetTakenSeatsQuery,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Select, Table, Empty, ErrorBox, Badge } from "@/components/ui-kit";

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 border border-amber-500/30",
  PAID: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30",
  CANCELLED: "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30",
};

export default function ReservationsPage() {
  const { data: reservations = [], isLoading, error } = useGetReservationsQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const { data: screenings = [] } = useGetScreeningsQuery();
  const { data: allSeats = [] } = useGetSeatsQuery(undefined);
  const [createReservation, createState] = useCreateReservationMutation();
  const [updateStatus] = useUpdateReservationStatusMutation();
  const [deleteReservation] = useDeleteReservationMutation();

  const [form, setForm] = useState({
    customerId: "",
    screeningId: "",
    tickets: [{ seatId: "", finalPrice: "" }],
  });

  const selectedScreening = useMemo(
    () => screenings.find((s) => String(s.id) === String(form.screeningId)),
    [screenings, form.screeningId]
  );

  const { data: takenData } = useGetTakenSeatsQuery(
    form.screeningId ? Number(form.screeningId) : (0 as number),
    { skip: !form.screeningId }
  );
  const takenSeatIds = useMemo(() => new Set(takenData?.takenSeatIds || []), [takenData]);

  const eligibleSeats = useMemo(() => {
    if (!selectedScreening) return [];
    return allSeats.filter((s) => s.hallNumber === selectedScreening.hallNumber);
  }, [allSeats, selectedScreening]);

  const chosenInForm = useMemo(
    () => new Set(form.tickets.map((t) => Number(t.seatId)).filter(Boolean)),
    [form.tickets]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.tickets.some((t) => takenSeatIds.has(Number(t.seatId)))) {
      toast.error("Some selected seats are already taken.");
      return;
    }
    try {
      await createReservation({
        customerId: Number(form.customerId),
        screeningId: Number(form.screeningId),
        tickets: form.tickets.map((t) => ({ seatId: Number(t.seatId), finalPrice: Number(t.finalPrice) })),
      }).unwrap();
      toast.success("Reservation created");
      setForm({ customerId: "", screeningId: "", tickets: [{ seatId: "", finalPrice: "" }] });
    } catch (err: any) {
      toast.error(err?.data?.error || "Rolled back");
    }
  };

  return (
    <div data-testid="reservations-page">
      <PageHeader title="Reservations" subtitle="All reservations across all customers (admin view)." />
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
                onChange={(e) => setForm({ ...form, screeningId: e.target.value, tickets: [{ seatId: "", finalPrice: "" }] })}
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
              <Button type="button" variant="ghost"
                onClick={() => setForm({ ...form, tickets: [...form.tickets, { seatId: "", finalPrice: "" }] })}
                disabled={!form.screeningId}
                data-testid="add-ticket-btn">+ Add ticket</Button>
            </div>
            {!form.screeningId ? (
              <div className="text-sm text-zinc-500 italic py-3 px-4 bg-zinc-950 border border-dashed border-zinc-800 rounded-md">
                Select a screening first.
              </div>
            ) : (
              <div className="space-y-2">
                {form.tickets.map((t, i) => (
                  <div key={i} className="grid grid-cols-[1fr_140px_auto] gap-2">
                    <Select required value={t.seatId}
                      onChange={(e) => {
                        const next = [...form.tickets];
                        next[i] = { ...next[i], seatId: e.target.value };
                        setForm({ ...form, tickets: next });
                      }}
                      data-testid={`ticket-seat-${i}`}>
                      <option value="">-- seat --</option>
                      {eligibleSeats.map((s) => {
                        const isTaken = takenSeatIds.has(s.id);
                        const isChosenElsewhere = chosenInForm.has(s.id) && Number(t.seatId) !== s.id;
                        const disabled = isTaken || isChosenElsewhere;
                        return (
                          <option key={s.id} value={s.id} disabled={disabled}>
                            Row {s.rowNumber} · Seat {s.seatNumber}{isTaken ? " — taken" : ""}
                          </option>
                        );
                      })}
                    </Select>
                    <Input type="number" step="0.01" required placeholder="Price" value={t.finalPrice}
                      onChange={(e) => {
                        const next = [...form.tickets];
                        next[i] = { ...next[i], finalPrice: e.target.value };
                        setForm({ ...form, tickets: next });
                      }}
                      data-testid={`ticket-price-${i}`} />
                    {form.tickets.length > 1 && (
                      <Button type="button" variant="ghost"
                        onClick={() => setForm({ ...form, tickets: form.tickets.filter((_, idx) => idx !== i) })}>×</Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button type="submit" disabled={createState.isLoading || !form.screeningId} data-testid="reservation-submit-btn">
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
                <Badge className={statusColors[r.status] || ""}>{r.status}</Badge>
              </td>
              <td className="px-4 py-3 text-zinc-500 text-xs">{r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2 flex-wrap">
                  {r.status !== "PAID" && (
                    <Button variant="primary" onClick={async () => {
                      try { await updateStatus({ id: r.id, status: "PAID" }).unwrap(); toast.success("Marked PAID"); }
                      catch (err: any) { toast.error(err?.data?.error || "Failed"); }
                    }} data-testid={`pay-${r.id}`}>Mark Paid</Button>
                  )}
                  {r.status !== "CANCELLED" && (
                    <Button variant="secondary" onClick={async () => {
                      try { await updateStatus({ id: r.id, status: "CANCELLED" }).unwrap(); toast.success("Cancelled"); }
                      catch (err: any) { toast.error(err?.data?.error || "Failed"); }
                    }} data-testid={`cancel-${r.id}`}>Cancel</Button>
                  )}
                  <Button variant="danger" onClick={async () => {
                    try { await deleteReservation(r.id).unwrap(); toast.success("Deleted"); }
                    catch { toast.error("Failed"); }
                  }} data-testid={`delete-reservation-${r.id}`}>Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
