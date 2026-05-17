import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { useRegisterMutation } from "@/store/api";
import { useAppDispatch } from "@/store/store";
import { setCredentials } from "@/store/authSlice";
import { Button, Card, Input, Label, ErrorBox } from "@/components/ui-kit";

export default function RegisterPage() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [register, { isLoading, error }] = useRegisterMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = await register(form).unwrap();
      dispatch(setCredentials(user));
      toast.success("Account created. Welcome!");
      navigate("/dashboard");
    } catch {
      toast.error("Registration failed");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16" data-testid="register-page">
      <h2 className="text-3xl font-semibold mb-2">Create your account</h2>
      <p className="text-zinc-400 mb-6">Reserve cinema tickets in seconds.</p>
      <ErrorBox error={error} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fn">First Name</Label>
              <Input id="fn" required value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                data-testid="register-firstname-input" className="w-full" />
            </div>
            <div>
              <Label htmlFor="ln">Last Name</Label>
              <Input id="ln" required value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                data-testid="register-lastname-input" className="w-full" />
            </div>
          </div>
          <div>
            <Label htmlFor="em">Email</Label>
            <Input id="em" type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              data-testid="register-email-input" className="w-full" />
          </div>
          <div>
            <Label htmlFor="pw">Password (min 6 chars)</Label>
            <Input id="pw" type="password" required minLength={6} value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              data-testid="register-password-input" className="w-full" />
          </div>
          <Button type="submit" disabled={isLoading} data-testid="register-submit-btn" className="w-full">
            {isLoading ? "Creating..." : "Create account"}
          </Button>
        </form>
        <p className="text-sm text-zinc-500 mt-4 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-amber-400 hover:underline" data-testid="link-login">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
