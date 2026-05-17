import React from "react";
import { toast } from "sonner";
import { useGetCustomersQuery, useDeleteCustomerMutation } from "@/store/api";
import { PageHeader, Table, Empty, ErrorBox, Button } from "@/components/ui-kit";

export default function CustomersPage() {
  const { data: customers = [], isLoading, error } = useGetCustomersQuery();
  const [deleteCustomer] = useDeleteCustomerMutation();

  return (
    <div data-testid="customers-page">
      <PageHeader title="Customers" subtitle="Registered cinema customers (admin only — view & remove)." />
      <ErrorBox error={error} />

      {isLoading ? <Empty>Loading...</Empty> : customers.length === 0 ? <Empty>No customers yet.</Empty> : (
        <Table headers={["ID", "Name", "Email", "Actions"]}>
          {customers.map((c) => (
            <tr key={c.id} data-testid={`customer-row-${c.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{c.id}</td>
              <td className="px-4 py-3 font-medium">{c.firstName} {c.lastName}</td>
              <td className="px-4 py-3 text-zinc-400">{c.email}</td>
              <td className="px-4 py-3">
                <Button variant="danger" onClick={async () => {
                  try { await deleteCustomer(c.id).unwrap(); toast.success("Deleted"); }
                  catch { toast.error("Delete failed"); }
                }} data-testid={`delete-customer-${c.id}`}>Delete</Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
