import React, { useState } from "react";
import { toast } from "sonner";
import {
  useGetHallsQuery,
  useCreateHallMutation,
  useDeleteHallMutation,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Table, Empty, ErrorBox } from "@/components/ui-kit";

export default function HallsPage() {
  const { data: halls = [], isLoading, error } = useGetHallsQuery();
  const [createHall, createState] = useCreateHallMutation();
  const [deleteHall] = useDeleteHallMutation();
  const [number, setNumber] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      await createHall({ number: Number(number) }).unwrap();
      toast.success("Hall created");
      setNumber("");
    } catch {
      toast.error("Failed to create hall");
    }
  };

  return (
    <div data-testid="halls-page">
      <PageHeader title="Halls" subtitle="Cinema halls (identified by number)." />
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="flex gap-3 items-end">
          <div>
            <Label>Hall Number</Label>
            <Input
              data-testid="hall-number-input"
              type="number"
              required
              min={1}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={createState.isLoading} data-testid="hall-submit-btn">Add Hall</Button>
        </form>
      </Card>

      {isLoading ? (
        <Empty>Loading...</Empty>
      ) : halls.length === 0 ? (
        <Empty>No halls yet.</Empty>
      ) : (
        <Table headers={["Number", "Actions"]}>
          {halls.map((h) => (
            <tr key={h.number} data-testid={`hall-row-${h.number}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 font-medium">Hall #{h.number}</td>
              <td className="px-4 py-3">
                <Button variant="danger" onClick={async () => {
                  try { await deleteHall(h.number).unwrap(); toast.success("Deleted"); }
                  catch { toast.error("Delete failed"); }
                }} data-testid={`delete-hall-${h.number}`}>Delete</Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
