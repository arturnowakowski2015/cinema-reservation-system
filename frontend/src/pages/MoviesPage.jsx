import React, { useState } from "react";
import { toast } from "sonner";
import {
  useGetMoviesQuery,
  useCreateMovieMutation,
  useUpdateMovieMutation,
  useDeleteMovieMutation,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Table, Empty, ErrorBox } from "@/components/ui-kit";

export default function MoviesPage() {
  const { data: movies = [], isLoading, error } = useGetMoviesQuery();
  const [createMovie, createState] = useCreateMovieMutation();
  const [updateMovie] = useUpdateMovieMutation();
  const [deleteMovie] = useDeleteMovieMutation();

  const [form, setForm] = useState({ title: "", durationMinutes: "" });
  const [editing, setEditing] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const payload = { title: form.title, durationMinutes: Number(form.durationMinutes) };
    try {
      if (editing) {
        await updateMovie({ id: editing, ...payload }).unwrap();
        toast.success("Movie updated");
      } else {
        await createMovie(payload).unwrap();
        toast.success("Movie created");
      }
      setForm({ title: "", durationMinutes: "" });
      setEditing(null);
    } catch (err) {
      toast.error("Operation failed");
    }
  };

  const startEdit = (m) => {
    setEditing(m.id);
    setForm({ title: m.title, durationMinutes: String(m.durationMinutes) });
  };

  const remove = async (id) => {
    try {
      await deleteMovie(id).unwrap();
      toast.success("Movie deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div data-testid="movies-page">
      <PageHeader title="Movies" subtitle="Catalogue of films played at the cinema." />
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-[1fr_180px_auto_auto] gap-3 items-end">
          <div>
            <Label>Title</Label>
            <Input
              data-testid="movie-title-input"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full"
            />
          </div>
          <div>
            <Label>Duration (min)</Label>
            <Input
              data-testid="movie-duration-input"
              type="number"
              required
              min={1}
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              className="w-full"
            />
          </div>
          <Button type="submit" disabled={createState.isLoading} data-testid="movie-submit-btn">
            {editing ? "Update" : "Add"}
          </Button>
          {editing && (
            <Button type="button" variant="ghost" onClick={() => { setEditing(null); setForm({ title: "", durationMinutes: "" }); }}>
              Cancel
            </Button>
          )}
        </form>
      </Card>

      {isLoading ? (
        <Empty>Loading...</Empty>
      ) : movies.length === 0 ? (
        <Empty>No movies yet — add your first one above.</Empty>
      ) : (
        <Table headers={["ID", "Title", "Duration", "Actions"]}>
          {movies.map((m) => (
            <tr key={m.id} data-testid={`movie-row-${m.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{m.id}</td>
              <td className="px-4 py-3 font-medium">{m.title}</td>
              <td className="px-4 py-3 text-zinc-400">{m.durationMinutes} min</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => startEdit(m)} data-testid={`edit-movie-${m.id}`}>Edit</Button>
                  <Button variant="danger" onClick={() => remove(m.id)} data-testid={`delete-movie-${m.id}`}>Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
