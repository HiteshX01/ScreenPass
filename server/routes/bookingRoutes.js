import express from 'express';
import { cancelBooking, confirmBookingPayment, createBooking, getOccupiedSeats } from "../controllers/bookingController.js";
import { requireUser } from "../middleware/auth.js";

const bookingRouter = express.Router();

bookingRouter.post('/create', requireUser, createBooking);
bookingRouter.post('/confirm/:bookingId', requireUser, confirmBookingPayment);
bookingRouter.delete('/cancel/:bookingId', requireUser, cancelBooking);
// Public on purpose: the seat map is visible before login
bookingRouter.get('/seats/:showId', getOccupiedSeats);

export default bookingRouter;