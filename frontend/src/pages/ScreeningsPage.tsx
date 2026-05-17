import React, { useState } from "react";
import { toast } from "sonner";
import {
  useGetScreeningsQuery,
  useCreateScreeningMutation,
  useDeleteScreeningMutation,
  useGetMoviesQuery,
  useGetHallsQuery,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Select, Table, Empty, ErrorBox } from "@/components/ui-kit";

export default function ScreeningsPage() {
  const { data: screenings = [], isLoading, error } = useGetScreeningsQuery();
  const { data: movies = [] } = useGetMoviesQuery();
  const { data: halls = [] } = useGetHallsQuery();
  const [createScreening, createState] = useCreateScreeningMutation();
  const [deleteScreening] = useDeleteScreeningMutation();
  const [form, setForm] = useState({ dateTime: "", movieId: "", hallNumber: "" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createScreening({
        dateTime: form.dateTime,
        movieId: Number(form.movieId),
        hallNumber: Number(form.hallNumber),
      }).unwrap();
      toast.success("Screening created");
      setForm({ dateTime: "", movieId: "", hallNumber: "" });
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div data-testid="screenings-page">
      <PageHeader title="Screenings" subtitle="Scheduled movie screenings (movie + hall + datetime)." />
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <Label>Date / Time</Label>
            <Input type="datetime-local" required value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              data-testid="screening-datetime-input" className="w-full" />
          </div>
          <div>
            <Label>Movie</Label>
            <Select required value={form.movieId}
              onChange={(e) => setForm({ ...form, movieId: e.target.value })}
              data-testid="screening-movie-select" className="w-full">
              <option value="">-- choose --</option>
              {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </Select>
          </div>
          <div>
            <Label>Hall</Label>
            <Select required value={form.hallNumber}
              onChange={(e) => setForm({ ...form, hallNumber: e.target.value })}
              data-testid="screening-hall-select" className="w-full">
              <option value="">-- choose --</option>
              {halls.map((h) => <option key={h.number} value={h.number}>Hall #{h.number}</option>)}
            </Select>
          </div>
          <Button type="submit" disabled={createState.isLoading} data-testid="screening-submit-btn">Add</Button>
        </form>
      </Card>

      {isLoading ? <Empty>Loading...</Empty> : screenings.length === 0 ? <Empty>No screenings scheduled.</Empty> : (
        <Table headers={["ID", "Movie", "Hall", "Date/Time", "Actions"]}>
          {screenings.map((s) => (
            <tr key={s.id} data-testid={`screening-row-${s.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{s.id}</td>
              <td className="px-4 py-3 font-medium">{s.movieTitle}</td>
              <td className="px-4 py-3">Hall #{s.hallNumber}</td>
              <td className="px-4 py-3 text-zinc-400">{new Date(s.dateTime).toLocaleString()}</td>
              <td className="px-4 py-3">
                <Button variant="danger" onClick={async () => {
                  try { await deleteScreening(s.id).unwrap(); toast.success("Deleted"); }
                  catch { toast.error("Delete failed"); }
                }} data-testid={`delete-screening-${s.id}`}>Delete</Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
