import React, { useState } from "react";
import { toast } from "sonner";
import {
  useGetCustomersQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeleteCustomerMutation,
} from "@/store/api";
import { PageHeader, Card, Button, Input, Label, Table, Empty, ErrorBox } from "@/components/ui-kit";

export default function CustomersPage() {
  const { data: customers = [], isLoading, error } = useGetCustomersQuery();
  const [createCustomer, createState] = useCreateCustomerMutation();
  const [updateCustomer] = useUpdateCustomerMutation();
  const [deleteCustomer] = useDeleteCustomerMutation();

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
  const [editing, setEditing] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateCustomer({ id: editing, ...form }).unwrap();
        toast.success("Customer updated");
      } else {
        await createCustomer(form).unwrap();
        toast.success("Customer created");
      }
      setForm({ firstName: "", lastName: "", email: "" });
      setEditing(null);
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div data-testid="customers-page">
      <PageHeader title="Customers" subtitle="Registered cinema customers." />
      <ErrorBox error={error} />

      <Card className="mb-6">
        <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <Label>First Name</Label>
            <Input required value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              data-testid="customer-firstname-input" className="w-full" />
          </div>
          <div>
            <Label>Last Name</Label>
            <Input required value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              data-testid="customer-lastname-input" className="w-full" />
          </div>
          <div>
            <Label>Email</Label>
            <Input required type="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              data-testid="customer-email-input" className="w-full" />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={createState.isLoading} data-testid="customer-submit-btn">
              {editing ? "Update" : "Add"}
            </Button>
            {editing && <Button type="button" variant="ghost"
              onClick={() => { setEditing(null); setForm({ firstName: "", lastName: "", email: "" }); }}>
              Cancel
            </Button>}
          </div>
        </form>
      </Card>

      {isLoading ? <Empty>Loading...</Empty> : customers.length === 0 ? <Empty>No customers yet.</Empty> : (
        <Table headers={["ID", "Name", "Email", "Actions"]}>
          {customers.map((c) => (
            <tr key={c.id} data-testid={`customer-row-${c.id}`} className="hover:bg-zinc-900/50">
              <td className="px-4 py-3 text-zinc-500 font-mono text-xs">#{c.id}</td>
              <td className="px-4 py-3 font-medium">{c.firstName} {c.lastName}</td>
              <td className="px-4 py-3 text-zinc-400">{c.email}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => {
                    setEditing(c.id);
                    setForm({ firstName: c.firstName, lastName: c.lastName, email: c.email });
                  }} data-testid={`edit-customer-${c.id}`}>Edit</Button>
                  <Button variant="danger" onClick={async () => {
                    try { await deleteCustomer(c.id).unwrap(); toast.success("Deleted"); }
                    catch { toast.error("Delete failed"); }
                  }} data-testid={`delete-customer-${c.id}`}>Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
