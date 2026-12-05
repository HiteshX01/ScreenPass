import Booking from "../models/Booking.js";
import releaseSeats from "./releaseSeats.js";

// Releases all unpaid bookings whose 10-minute hold window has expired.
export const cleanupExpiredBookings = async () => {
    const now = new Date();
    const expiredBookings = await Booking.find({
        isPaid: false,
        expiresAt: { $lte: now },
    }).select("_id");

    for (const item of expiredBookings) {
        const deleted = await Booking.findOneAndDelete({
            _id: item._id,
            isPaid: false,
        });
        if (deleted) {
            await releaseSeats(deleted.show, deleted.bookedSeats, deleted.user);
        }
    }
};
