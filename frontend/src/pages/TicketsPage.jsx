import React from "react";
import { toast } from "sonner";
import { useGetTicketsQuery, useDeleteTicketMutation } from "@/store/api";
import { PageHeader, Table, Empty, ErrorBox, Button } from "@/components/ui-kit";

export default function TicketsPage() {
  const { data: tickets = [], isLoading, error } = useGetTicketsQuery();
  const [deleteTicket] = useDeleteTicketMutation();

  return (
    <div data-testid="tickets-page">
      <PageHeader title="Tickets" subtitle="All issued tickets (read-only listing, manage via Reservations)." />
      <ErrorBox error={error} />

      {isLoading ? <Empty>Loading...</Empty> : tickets.length === 0 ? <Empty>No tickets yet.</Empty> : (
        <Table headers={["ID", "Seat ID", "Reservation ID", "Price", "Actions"]}>
          {tickets.map((t) => (
            <tr key={t.id} data-testid={`ticket-row-${t.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{t.id}</td>
              <td className="px-4 py-3">{t.seatId}</td>
              <td className="px-4 py-3">{t.reservationId}</td>
              <td className="px-4 py-3 font-medium">{t.finalPrice.toFixed(2)} zł</td>
              <td className="px-4 py-3">
                <Button variant="danger" onClick={async () => {
                  try { await deleteTicket(t.id).unwrap(); toast.success("Deleted"); }
                  catch { toast.error("Delete failed"); }
                }} data-testid={`delete-ticket-${t.id}`}>Delete</Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
