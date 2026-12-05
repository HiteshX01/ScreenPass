import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import User from "../models/User.js";
import { cleanupExpiredBookings } from "../utils/bookingCleanup.js";

// API controller function to get User bookings
export const getUserBooking = async (req, res) => {
    try {
        await cleanupExpiredBookings();
        const userId = req.user.userId;

        const booking = await Booking.find({ user: userId })
            .populate({
                path: "show",
                populate: { path: "movie" },
            })
            .sort({ createdAt: -1 });

        res.json({ success: true, booking });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// API controller function to toggle favorite movie in MongoDB User document
export const updateFavorite = async (req, res) => {
    try {
        const { movieId } = req.body;
        const userId = req.user.userId;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const favorites = user.favorites || [];
        if (!favorites.includes(movieId)) {
            user.favorites = [...favorites, movieId];
        } else {
            user.favorites = favorites.filter((item) => item !== movieId);
        }

        await user.save();
        res.json({ success: true, message: "Favorite updated" });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getFavorites = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("favorites");
        const favorites = user?.favorites || [];

        const movies = favorites.length > 0
            ? await Movie.find({ _id: { $in: favorites } })
            : [];

        res.json({ success: true, movies });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};