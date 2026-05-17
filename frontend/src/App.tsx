import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useNavigate } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { store, useAppDispatch, useAppSelector } from "@/store/store";
import { logout } from "@/store/authSlice";
import ProtectedRoute from "@/components/ProtectedRoute";
import { Button } from "@/components/ui-kit";

import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import MoviesPage from "@/pages/MoviesPage";
import HallsPage from "@/pages/HallsPage";
import SeatsPage from "@/pages/SeatsPage";
import ScreeningsPage from "@/pages/ScreeningsPage";
import CustomersPage from "@/pages/CustomersPage";
import ReservationsPage from "@/pages/ReservationsPage";
import TicketsPage from "@/pages/TicketsPage";
import CustomerDashboard from "@/pages/CustomerDashboard";

const adminNav = [
  { to: "/movies", label: "Movies" },
  { to: "/halls", label: "Halls" },
  { to: "/seats", label: "Seats" },
  { to: "/screenings", label: "Screenings" },
  { to: "/customers", label: "Customers" },
  { to: "/reservations", label: "Reservations" },
  { to: "/tickets", label: "Tickets" },
];

const customerNav = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/catalog", label: "Catalog" },
  { to: "/my-reservations", label: "My Reservations" },
];

function Header() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const links = !user ? [] : user.role === "ROLE_ADMIN" ? adminNav : customerNav;

  return (
    <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-2" data-testid="app-logo">
          <span className="text-2xl">🎬</span>
          <h1 className="text-xl font-semibold tracking-tight">Cinema</h1>
          {user && (
            <span className="ml-2 text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase tracking-wider">
              {user.role === "ROLE_ADMIN" ? "Admin" : "Customer"}
            </span>
          )}
        </div>

        <nav className="flex gap-1 overflow-x-auto flex-1" data-testid="main-nav">
          {links.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-sm font-medium transition whitespace-nowrap ${
                  isActive ? "bg-amber-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-zinc-400 hidden md:inline" data-testid="user-email">{user.email}</span>
              <Button
                variant="secondary"
                onClick={() => {
                  dispatch(logout());
                  navigate("/login");
                }}
                data-testid="logout-btn"
              >
                Logout
              </Button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="text-sm text-zinc-300 hover:text-amber-400" data-testid="nav-login">Login</NavLink>
              <NavLink to="/register" className="text-sm bg-amber-500 text-zinc-950 px-3 py-1.5 rounded-md font-medium hover:bg-amber-400" data-testid="nav-register">Register</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Header />
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
      <Toaster theme="dark" position="top-right" richColors />
    </div>
  );
}

function RootRedirect() {
  const user = useAppSelector((s) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "ROLE_ADMIN" ? "/movies" : "/dashboard"} replace />;
}

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Customer routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute requireRole="ROLE_CUSTOMER"><CustomerDashboard /></ProtectedRoute>
            } />
            <Route path="/catalog" element={
              <ProtectedRoute requireRole="ROLE_CUSTOMER"><CustomerDashboard tab="catalog" /></ProtectedRoute>
            } />
            <Route path="/my-reservations" element={
              <ProtectedRoute requireRole="ROLE_CUSTOMER"><CustomerDashboard tab="reservations" /></ProtectedRoute>
            } />

            {/* Admin routes */}
            <Route path="/movies" element={<ProtectedRoute requireRole="ROLE_ADMIN"><MoviesPage /></ProtectedRoute>} />
            <Route path="/halls" element={<ProtectedRoute requireRole="ROLE_ADMIN"><HallsPage /></ProtectedRoute>} />
            <Route path="/seats" element={<ProtectedRoute requireRole="ROLE_ADMIN"><SeatsPage /></ProtectedRoute>} />
            <Route path="/screenings" element={<ProtectedRoute requireRole="ROLE_ADMIN"><ScreeningsPage /></ProtectedRoute>} />
            <Route path="/customers" element={<ProtectedRoute requireRole="ROLE_ADMIN"><CustomersPage /></ProtectedRoute>} />
            <Route path="/reservations" element={<ProtectedRoute requireRole="ROLE_ADMIN"><ReservationsPage /></ProtectedRoute>} />
            <Route path="/tickets" element={<ProtectedRoute requireRole="ROLE_ADMIN"><TicketsPage /></ProtectedRoute>} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
