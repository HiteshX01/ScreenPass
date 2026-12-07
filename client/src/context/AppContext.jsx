import { createContext, useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const TOKEN_STORAGE_KEY = "screenpass_token";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
    const [isAdmin, setIsAdmin] = useState(false);
    const [shows, setShows] = useState([]);
    const [favoriteMovies, setFavoriteMovies] = useState([]);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const onAuthSuccessRef = useRef(null);

    const image_base_url = import.meta.env.VITE_TMDB_IMAGE_BASE_URL;
    const location = useLocation();
    const navigate = useNavigate();

    const getToken = async () => token;

    const openAuthModal = (onSuccess = null) => {
        onAuthSuccessRef.current = onSuccess;
        setShowAuthModal(true);
    };

    const closeAuthModal = () => {
        onAuthSuccessRef.current = null;
        setShowAuthModal(false);
    };

    const saveSession = (newToken, newUser) => {
        localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
        setToken(newToken);
        setUser(newUser);
        setIsAdmin(newUser?.role === "admin" || newUser?.role === "superadmin");
    };

    const logout = () => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
        setIsAdmin(false);
        setFavoriteMovies([]);
        toast.success("Logged out");
        if (location.pathname.startsWith("/admin")) {
            navigate("/admin");
        }
    };

    const login = async (email, password) => {
        const { data } = await axios.post("/api/auth/login", { email, password });
        if (data.success) {
            saveSession(data.token, data.user);
            setShowAuthModal(false);
            if (onAuthSuccessRef.current) {
                const cb = onAuthSuccessRef.current;
                onAuthSuccessRef.current = null;
                cb(data.user);
            }
        }
        return data;
    };

    const register = async (name, email, password) => {
        const { data } = await axios.post("/api/auth/register", { name, email, password });
        if (data.success) {
            saveSession(data.token, data.user);
            setShowAuthModal(false);
            if (onAuthSuccessRef.current) {
                const cb = onAuthSuccessRef.current;
                onAuthSuccessRef.current = null;
                cb(data.user);
            }
        }
        return data;
    };

    const fetchIsAdmin = async (activeToken = token) => {
        if (!activeToken) {
            setIsAdmin(false);
            return;
        }
        try {
            const { data } = await axios.get("/api/admin/is-admin", {
                headers: { Authorization: `Bearer ${activeToken}` },
            });
            setIsAdmin(Boolean(data.isAdmin));
        } catch {
            setIsAdmin(false);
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

    const fetchFavoriteMovies = async (activeToken = token) => {
        if (!activeToken) return;
        try {
            const { data } = await axios.get("/api/user/favorites", {
                headers: { Authorization: `Bearer ${activeToken}` },
            });
            if (data.success) {
                setFavoriteMovies(data.movies);
            }
        } catch (error) {
            console.error(error);
        }
    };

    // Restore user session from stored JWT on initial load
    useEffect(() => {
        const restoreSession = async () => {
            if (!token) {
                setAuthLoading(false);
                return;
            }
            try {
                const { data } = await axios.get("/api/auth/me", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (data.success) {
                    setUser(data.user);
                    setIsAdmin(data.user?.role === "admin" || data.user?.role === "superadmin");
                } else {
                    localStorage.removeItem(TOKEN_STORAGE_KEY);
                    setToken(null);
                    setUser(null);
                    setIsAdmin(false);
                }
            } catch {
                localStorage.removeItem(TOKEN_STORAGE_KEY);
                setToken(null);
                setUser(null);
                setIsAdmin(false);
            } finally {
                setAuthLoading(false);
            }
        };
        restoreSession();
    }, []);

    useEffect(() => {
        fetchShows();
    }, []);

    useEffect(() => {
        if (user && token) {
            fetchIsAdmin(token);
            fetchFavoriteMovies(token);
        } else {
            setIsAdmin(false);
            setFavoriteMovies([]);
        }
    }, [user, token]);

    const value = {
        axios,
        fetchIsAdmin,
        user,
        authLoading,
        getToken,
        login,
        register,
        logout,
        navigate,
        isAdmin,
        shows,
        favoriteMovies,
        fetchFavoriteMovies,
        image_base_url,
        showAuthModal,
        openAuthModal,
        closeAuthModal,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => useContext(AppContext);
