import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import releaseSeats from "../utils/releaseSeats.js";
import { cleanupExpiredBookings } from "../utils/bookingCleanup.js";
import { calculateSeatsTotal } from "../utils/seatPricing.js";
import sendEmail from "../configs/nodeMailer.js";

const MAX_SEATS_PER_BOOKING = 5; // keep in sync with MAX_SEATS in client SeatLayout.jsx
const HOLD_DURATION_MS = 10 * 60 * 1000; // 10-minute seat hold window
// Seat ids become MongoDB field paths, so never allow "." or "$" in them.
const SEAT_ID_PATTERN = /^[A-Za-z0-9]{1,6}$/;

const isValidSeatSelection = (seats) =>
    Array.isArray(seats) &&
    seats.length > 0 &&
    seats.length <= MAX_SEATS_PER_BOOKING &&
    new Set(seats).size === seats.length &&
    seats.every((seat) => typeof seat === "string" && SEAT_ID_PATTERN.test(seat));

// Atomically lock seats: the update only matches if EVERY requested seat is still free.
// Check + write happen in one MongoDB operation, so two users can never both win a seat.
const lockSeats = async (showId, seats, userId) => {
    const seatsAreFree = {};
    const markSeatsTaken = {};
    for (const seat of seats) {
        seatsAreFree[`occupiedSeats.${seat}`] = { $exists: false };
        markSeatsTaken[`occupiedSeats.${seat}`] = userId;
    }

    return Show.findOneAndUpdate(
        { _id: showId, showDateTime: { $gt: new Date() }, ...seatsAreFree },
        { $set: markSeatsTaken },
        { new: true }
    ).populate("movie");
};

const sendConfirmationEmailIfConfigured = async (bookingId) => {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS || !process.env.SENDER_EMAIL) {
        return;
    }
    try {
        const populated = await Booking.findById(bookingId)
            .populate({ path: "show", populate: { path: "movie", model: "Movie" } })
            .populate("user", "name email");

        if (!populated?.user?.email || !populated?.show?.movie) return;

        await sendEmail({
            to: populated.user.email,
            subject: `Booking Confirmed: "${populated.show.movie.title}"`,
            body: `<div style="font-family: Arial, Helvetica, sans-serif; line-height: 1.5;">
                <h2>Hi ${populated.user.name},</h2>
                <p>Your booking for <strong style="color: #F84565;">"${populated.show.movie.title}"</strong> is confirmed.</p>
                <p>
                    <strong>Date:</strong> ${new Date(populated.show.showDateTime).toLocaleDateString("en-us", { timeZone: "Asia/Kolkata" })} <br/>
                    <strong>Time:</strong> ${new Date(populated.show.showDateTime).toLocaleTimeString("en-us", { timeZone: "Asia/Kolkata" })} <br/>
                    <strong>Seats:</strong> ${populated.bookedSeats.join(", ")}
                </p>
                <p>Enjoy the show!<br/>--ScreenPass Team--</p>
            </div>`,
        });
    } catch (err) {
        console.error("Confirmation email skipped/failed:", err.message);
    }
};

// POST /api/booking/create — locks seats for 10 minutes and creates an unpaid booking
export const createBooking = async (req, res) => {
    let userId;
    let showId;
    let selectedSeats;
    let seatsLocked = false;
    let booking = null;

    try {
        await cleanupExpiredBookings();

        userId = req.user.userId;
        ({ showId, selectedSeats } = req.body);

        if (typeof showId !== "string" || !isValidSeatSelection(selectedSeats)) {
            return res.json({ success: false, message: "Invalid show or seat selection" });
        }

        const show = await lockSeats(showId, selectedSeats, userId);
        if (!show) {
            const stillBookable = await Show.exists({ _id: showId, showDateTime: { $gt: new Date() } });
            return res.json({
                success: false,
                message: stillBookable
                    ? "Selected seats are not available"
                    : "This show is no longer available for booking",
            });
        }
        seatsLocked = true;

        const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);
        const totalAmount = calculateSeatsTotal(show.showPrice, selectedSeats);
        booking = await Booking.create({
            user: userId,
            show: showId,
            amount: totalAmount,
            bookedSeats: selectedSeats,
            isPaid: false,
            expiresAt,
        });

        const populatedBooking = await Booking.findById(booking._id).populate({
            path: "show",
            populate: { path: "movie" },
        });

        res.json({ success: true, bookingId: booking._id, booking: populatedBooking });
    } catch (error) {
        console.error(error.message);
        if (booking) {
            await Booking.findOneAndDelete({ _id: booking._id, isPaid: false }).catch(() => {});
        }
        if (seatsLocked) {
            await releaseSeats(showId, selectedSeats, userId).catch(() => {});
        }
        res.json({ success: false, message: error.message });
    }
};

// POST /api/booking/confirm/:bookingId — simulates payment confirmation within the 10-min hold
export const confirmBookingPayment = async (req, res) => {
    try {
        await cleanupExpiredBookings();

        const { bookingId } = req.params;
        const userId = req.user.userId;

        const paidBooking = await Booking.findOneAndUpdate(
            {
                _id: bookingId,
                user: userId,
                isPaid: false,
                expiresAt: { $gt: new Date() },
            },
            { $set: { isPaid: true } },
            { new: true }
        ).populate({
            path: "show",
            populate: { path: "movie" },
        });

        if (!paidBooking) {
            const existing = await Booking.findOne({ _id: bookingId, user: userId });
            if (existing?.isPaid) {
                return res.json({ success: true, booking: existing, message: "Booking already paid" });
            }
            return res.json({
                success: false,
                message: "Your 10-minute seat hold has expired. Please select seats again.",
            });
        }

        sendConfirmationEmailIfConfigured(paidBooking._id);

        res.json({
            success: true,
            booking: paidBooking,
            message: "Payment successful! Your tickets are confirmed.",
        });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// DELETE /api/booking/cancel/:bookingId — cancels an unpaid hold and frees seats immediately
export const cancelBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const userId = req.user.userId;

        const deleted = await Booking.findOneAndDelete({
            _id: bookingId,
            user: userId,
            isPaid: false,
        });

        if (!deleted) {
            return res.json({ success: false, message: "Unpaid booking not found" });
        }

        await releaseSeats(deleted.show, deleted.bookedSeats, deleted.user);
        res.json({ success: true, message: "Booking cancelled and seats released" });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getOccupiedSeats = async (req, res) => {
    try {
        await cleanupExpiredBookings();

        const { showId } = req.params;
        const showData = await Show.findById(showId);
        if (!showData) {
            return res.json({ success: false, message: "Show not found" });
        }

        const occupiedSeats = Object.keys(showData.occupiedSeats);
        res.json({ success: true, occupiedSeats });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};