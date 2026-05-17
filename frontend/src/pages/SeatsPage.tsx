import React, { useState } from "react";
import { toast } from "sonner";
import { useGetSeatsQuery, useCreateSeatMutation, useDeleteSeatMutation, useGetHallsQuery } from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Select, Table, Empty, ErrorBox } from "@/components/ui-kit";

export default function SeatsPage() {
  const [filterHall, setFilterHall] = useState("");
  const { data: seats = [], isLoading, error } = useGetSeatsQuery(filterHall ? Number(filterHall) : undefined);
  const { data: halls = [] } = useGetHallsQuery();
  const [createSeat, createState] = useCreateSeatMutation();
  const [deleteSeat] = useDeleteSeatMutation();
  const [form, setForm] = useState({ rowNumber: "", seatNumber: "", hallNumber: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSeat({
        rowNumber: Number(form.rowNumber),
        seatNumber: Number(form.seatNumber),
        hallNumber: Number(form.hallNumber),
      }).unwrap();
      toast.success("Seat created");
      setForm({ rowNumber: "", seatNumber: "", hallNumber: form.hallNumber });
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div data-testid="seats-page">
      <PageHeader title="Seats" subtitle="Seats belonging to halls.">
        <Select value={filterHall} onChange={(e) => setFilterHall(e.target.value)} data-testid="seat-filter-hall">
          <option value="">All halls</option>
          {halls.map((h) => <option key={h.number} value={h.number}>Hall #{h.number}</option>)}
        </Select>
      </PageHeader>
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <Label>Row</Label>
            <Input type="number" required min={1} value={form.rowNumber}
              onChange={(e) => setForm({ ...form, rowNumber: e.target.value })}
              data-testid="seat-row-input" className="w-full" />
          </div>
          <div>
            <Label>Seat #</Label>
            <Input type="number" required min={1} value={form.seatNumber}
              onChange={(e) => setForm({ ...form, seatNumber: e.target.value })}
              data-testid="seat-number-input" className="w-full" />
          </div>
          <div>
            <Label>Hall</Label>
            <Select required value={form.hallNumber}
              onChange={(e) => setForm({ ...form, hallNumber: e.target.value })}
              data-testid="seat-hall-select" className="w-full">
              <option value="">-- choose --</option>
              {halls.map((h) => <option key={h.number} value={h.number}>Hall #{h.number}</option>)}
            </Select>
          </div>
          <Button type="submit" disabled={createState.isLoading} data-testid="seat-submit-btn">Add Seat</Button>
        </form>
      </Card>

      {isLoading ? <Empty>Loading...</Empty> : seats.length === 0 ? <Empty>No seats yet.</Empty> : (
        <Table headers={["ID", "Hall", "Row", "Seat", "Actions"]}>
          {seats.map((s) => (
            <tr key={s.id} data-testid={`seat-row-${s.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{s.id}</td>
              <td className="px-4 py-3">Hall #{s.hallNumber}</td>
              <td className="px-4 py-3">{s.rowNumber}</td>
              <td className="px-4 py-3">{s.seatNumber}</td>
              <td className="px-4 py-3">
                <Button variant="danger" onClick={async () => {
                  try { await deleteSeat(s.id).unwrap(); toast.success("Deleted"); }
                  catch { toast.error("Delete failed"); }
                }} data-testid={`delete-seat-${s.id}`}>Delete</Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
