import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { toast } from "sonner";
import { useLoginMutation } from "@/store/api";
import { useAppDispatch } from "@/store/store";
import { setCredentials } from "@/store/authSlice";
import { Button, Card, Input, Label, ErrorBox } from "@/components/ui-kit";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [login, { isLoading, error }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: { pathname?: string } } };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const user = await login({ email, password }).unwrap();
      dispatch(setCredentials(user));
      toast.success(`Welcome back, ${user.email}`);
      const from = location.state?.from?.pathname;
      navigate(from || (user.role === "ROLE_ADMIN" ? "/movies" : "/dashboard"));
    } catch {
      toast.error("Login failed");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16" data-testid="login-page">
      <h2 className="text-3xl font-semibold mb-2">Sign in</h2>
      <p className="text-zinc-400 mb-6">Welcome back to the cinema.</p>
      <ErrorBox error={error} />
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              data-testid="login-email-input" className="w-full" />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password}
              onChange={(e) => setPassword(e.target.value)}
              data-testid="login-password-input" className="w-full" />
          </div>
          <Button type="submit" disabled={isLoading} data-testid="login-submit-btn" className="w-full">
            {isLoading ? "Signing in..." : "Sign in"}
          </Button>
        </form>
        <p className="text-sm text-zinc-500 mt-4 text-center">
          New here?{" "}
          <Link to="/register" className="text-amber-400 hover:underline" data-testid="link-register">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
