import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  clearStoredAdminSessionToken,
  getStoredAdminSessionToken,
  setStoredAdminSessionToken,
} from "../lib/adminSession";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;
export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminProfile, setAdminProfile] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRefreshKey, setAuthRefreshKey] = useState(0);
  const [shows, setShows] = useState([]);
  const [favoriteMovies, setFavoriteMovies] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;

  const navigate = useNavigate();

  const { user } = useUser();
  const { getToken } = useAuth();
  const location = useLocation();

  const getAdminSessionToken = () => getStoredAdminSessionToken();

  const getAuthHeaders = async () => {
    const headers = {};
    const adminSessionToken = getAdminSessionToken();

    if (adminSessionToken) {
      headers["x-admin-session"] = adminSessionToken;
    }

    try {
      const token = await getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error(error);
    }

    return headers;
  };

  const fetchIsAdmin = async () => {
    try {
      const { data } = await axios.get("/api/admin/is-admin", {
        headers: await getAuthHeaders(),
      });
      setIsAdmin(Boolean(data.isAdmin));
      setAdminProfile(data.admin || null);

      if (!data.isAdmin && location.pathname.startsWith("/admin")) {
        navigate("/");
        toast.error("You are not authorized to access admin dashboard");
      }
    } catch (error) {
      if (!user && getAdminSessionToken()) {
        clearStoredAdminSessionToken();
      }
      setIsAdmin(false);
      setAdminProfile(null);
      if (location.pathname.startsWith("/admin")) {
        navigate("/");
        toast.error("You are not authorized to access admin dashboard");
      }
      console.error(error);
    }
  };

  const fetchShows = async () => {
    try {
      const { data } = await axios.get("/api/show/all");
      if (data.success) {
        setShows(data.shows);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchFavoriteMovies = async () => {
    try {
      const { data } = await axios.get("/api/user/favorites", {
        headers: await getAuthHeaders(),
      });

      if (data.success) {
        setFavoriteMovies(data.movies);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchShows();
  }, []);

  useEffect(() => {
    if (user || getAdminSessionToken()) {
      fetchIsAdmin();
    } else {
      setIsAdmin(false);
      setAdminProfile(null);
    }

    if (user) {
      fetchFavoriteMovies();
    }
  }, [user, location.pathname]);

  const openAuthModal = () => setAuthModalOpen(true);
  const closeAuthModal = () => setAuthModalOpen(false);

  const loginAdmin = async (identifier, password) => {
    const { data } = await axios.post("/api/auth/admin/login", {
      identifier,
      password,
    });

    if (!data.success) {
      throw new Error(data.message || "Invalid admin credentials");
    }

    setStoredAdminSessionToken(data.token);
    setAdminProfile(data.admin);
    setIsAdmin(true);
    setAuthRefreshKey((value) => value + 1);
    return data;
  };

  const logoutAdmin = () => {
    clearStoredAdminSessionToken();
    setAdminProfile(null);
    setIsAdmin(false);
    setAuthRefreshKey((value) => value + 1);
    if (location.pathname.startsWith("/admin")) {
      navigate("/");
    }
  };

  const value = {
    axios,
    fetchIsAdmin,
    fetchShows,
    user,
    getToken,
    getAuthHeaders,
    navigate,
    isAdmin,
    adminProfile,
    shows,
    favoriteMovies,
    fetchFavoriteMovies,
    image_base_url,
    searchTerm,
    setSearchTerm,
    authModalOpen,
    authRefreshKey,
    openAuthModal,
    closeAuthModal,
    loginAdmin,
    logoutAdmin,
    isAuthenticated: Boolean(user || getAdminSessionToken()),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => useContext(AppContext);
