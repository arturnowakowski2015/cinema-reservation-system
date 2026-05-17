import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { store } from "@/store/store";
import MoviesPage from "@/pages/MoviesPage";
import HallsPage from "@/pages/HallsPage";
import SeatsPage from "@/pages/SeatsPage";
import ScreeningsPage from "@/pages/ScreeningsPage";
import CustomersPage from "@/pages/CustomersPage";
import ReservationsPage from "@/pages/ReservationsPage";
import TicketsPage from "@/pages/TicketsPage";

const nav = [
  { to: "/movies", label: "Movies" },
  { to: "/halls", label: "Halls" },
  { to: "/seats", label: "Seats" },
  { to: "/screenings", label: "Screenings" },
  { to: "/customers", label: "Customers" },
  { to: "/reservations", label: "Reservations" },
  { to: "/tickets", label: "Tickets" },
];

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-8">
          <div className="flex items-center gap-2" data-testid="app-logo">
            <span className="text-2xl">🎬</span>
            <h1 className="text-xl font-semibold tracking-tight">Cinema Admin</h1>
          </div>
          <nav className="flex gap-1 overflow-x-auto" data-testid="main-nav">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                data-testid={`nav-${n.label.toLowerCase()}`}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-sm font-medium transition ${
                    isActive
                      ? "bg-amber-500 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-6 py-8">{children}</main>
      <Toaster theme="dark" position="top-right" richColors />
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/movies" replace />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/halls" element={<HallsPage />} />
            <Route path="/seats" element={<SeatsPage />} />
            <Route path="/screenings" element={<ScreeningsPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/reservations" element={<ReservationsPage />} />
            <Route path="/tickets" element={<TicketsPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
