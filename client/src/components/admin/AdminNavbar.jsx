import React from "react";
import { Link } from "react-router-dom";
import { assets } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";

const AdminNavbar = () => {
  const { adminProfile, logoutAdmin } = useAppContext();

  return (
    <div className="flex items-center justify-between px-6 md:px-10 h-16 border-b border-gray-300/30">
      <Link to="/">
        <img src={assets.logo} alt="logo" />
      </Link>
      {adminProfile?.source === "env" && (
        <div className="flex items-center gap-4">
          <p className="hidden text-sm text-gray-400 md:block">
            {adminProfile.identifier}
          </p>
          <button
            onClick={logoutAdmin}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-white transition hover:border-white/20"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminNavbar;
