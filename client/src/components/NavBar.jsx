import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { MenuIcon, TicketPlus, XIcon } from "lucide-react";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useAppContext } from "../context/AppContext";

const NavBar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useUser();
  const navigate = useNavigate();
  const {
    favoriteMovies,
    isAdmin,
    adminProfile,
    searchTerm,
    setSearchTerm,
    openAuthModal,
    logoutAdmin,
  } = useAppContext();

  return (
    <div className="fixed top-0 left-0 z-50 w-full flex items-center justify-between px-6 md:px-16 lg:px-35 py-5">
      {/* Logo */}
      <Link to="/" className="max-md:flex-1">
        <img src={assets.logo} alt="" className="w-36 h-auto" />
      </Link>

      {/* Middle Links */}
      <div
        className={`max-md:absolute max-md:top-0 max-md:left-0 max-md:font-medium max-md:text-lg z-50 flex flex-col md:flex-row items-center max-md:justify-center gap-8 min-md:px-8 py-3 max-md:h-screen min-md:rounded-full backdrop-blur bg-black/70 md:bg-white/10 md:border border-gray-300/20 overflow-hidden transition-[width] duration-300 ${
          isOpen ? "max-md:w-full" : "max-md:w-0"
        }`}
      >
        <XIcon
          className="md:hidden absolute top-6 right-6 w-6 h-6 cursor-pointer"
          onClick={() => setIsOpen(false)}
        />

        <Link
          to="/"
          onClick={() => {
            scrollTo(0, 0);
            setIsOpen(false);
          }}
        >
          Home
        </Link>

        <Link
          to="/movies"
          onClick={() => {
            scrollTo(0, 0);
            setIsOpen(false);
          }}
        >
          Movies
        </Link>

        <Link
          to="/"
          onClick={() => {
            scrollTo(0, 0);
            setIsOpen(false);
          }}
        >
          Theaters
        </Link>

        <Link
          to="/"
          onClick={() => {
            scrollTo(0, 0);
            setIsOpen(false);
          }}
        >
          Releases
        </Link>

        {favoriteMovies.length > 0 && (
          <Link
            to="/favorite"
            onClick={() => {
              scrollTo(0, 0);
              setIsOpen(false);
            }}
          >
            Favorites
          </Link>
        )}
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-6">
        {/* 🔍 Search Input */}
        <div className="hidden md:block">
          <input
            type="text"
            placeholder="Search movies..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              navigate("/movies");
            }}
            className="px-4 py-1.5 rounded-full bg-white/10 text-white placeholder-gray-400 outline-none border border-gray-300/20 focus:border-primary transition w-52"
          />
        </div>

        {!user ? (
          adminProfile ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/admin")}
                className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white transition hover:border-white/30"
              >
                Admin
              </button>
              <button
                onClick={logoutAdmin}
                className="rounded-full bg-primary px-4 py-1.5 text-sm font-medium transition hover:bg-primary-dull"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="px-4 py-1 sm:px-7 sm-py-2 bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer"
            >
              Login
            </button>
          )
        ) : (
          <UserButton>
            {!isAdmin && (
              <UserButton.MenuItems>
                <UserButton.Action
                  label="My Bookings"
                  labelIcon={<TicketPlus width={15} />}
                  onClick={() => navigate("/my-bookings")}
                />
              </UserButton.MenuItems>
            )}
          </UserButton>
        )}
      </div>

      {/* Mobile Menu Button */}
      <MenuIcon
        className="max-md:ml-4 md:hidden w-8 h-8 cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      />
    </div>
  );
};

export default NavBar;
