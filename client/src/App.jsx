import React from "react";
import NavBar from "./components/NavBar.jsx";
import Home from "./pages/Home";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import SeatLayout from "./pages/SeatLayout";
import MyBookings from "./pages/MyBookings";
import Favorite from "./pages/Favorite";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Footer from "./components/Footer.jsx";
import Layout from "./pages/admin/Layout.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import AddShows from "./pages/admin/AddShows.jsx";
import ListShows from "./pages/admin/ListShows.jsx";
import ListBookings from "./pages/admin/ListBookings.jsx";
import { useAppContext } from "./context/AppContext.jsx";
import Loading from "./components/Loading.jsx";
import AuthModal from "./components/AuthModal.jsx";

const App = () => {
  const isAdminRoute = useLocation().pathname.startsWith("/admin");
  const { isAdmin, isAuthenticated, openAuthModal } = useAppContext();
  return (
    <React.Fragment>
      <Toaster />
      {!isAdminRoute && <NavBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movies/:id" element={<MovieDetails />} />
        <Route
          path="/movies/:id/:date"
          element={isAdmin ? <Navigate to="/movies" replace /> : <SeatLayout />}
        />
        <Route
          path="/my-bookings"
          element={isAdmin ? <Navigate to="/" replace /> : <MyBookings />}
        />
        <Route path="/loading/:nextUrl" element={<Loading />} />
        <Route path="/favorite" element={<Favorite />} />

        <Route
          path="/admin/*"
          element={
            isAdmin ? (
              <Layout />
            ) : (
              <div className="min-h-screen flex items-center justify-center px-6">
                <div className="max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
                  <p className="text-xs uppercase tracking-[0.35em] text-primary/80">
                    Admin Access
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold">
                    {isAuthenticated ? "Admin access required" : "Sign in your way"}
                  </h2>
                  <p className="mt-3 text-sm text-gray-400">
                    {isAuthenticated
                      ? "This account is signed in but does not have admin access."
                      : "Use the QuickShow manual flow, or the separate Clerk flow from the login modal."}
                  </p>
                  <button
                    onClick={openAuthModal}
                    className="mt-6 rounded-full bg-primary px-6 py-3 font-medium transition hover:bg-primary-dull"
                  >
                    {isAuthenticated ? "Switch account" : "Open login options"}
                  </button>
                </div>
              </div>
            )
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="add-shows" element={<AddShows />} />
          <Route path="list-shows" element={<ListShows />} />
          <Route path="list-bookings" element={<ListBookings />} />
        </Route>
      </Routes>
      {!isAdminRoute && <Footer />}
      <AuthModal />
    </React.Fragment>
  );
};

export default App;
