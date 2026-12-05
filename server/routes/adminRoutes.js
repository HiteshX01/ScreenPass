import express from "express";
import { protectAdmin, protectSuperAdmin } from "../middleware/auth.js";
import { createAdmin, deleteAdmin, getAllBookings, getAllShows, getDashBoardData, isAdmin, listAdmins } from "../controllers/adminController.js";

const adminRouter = express.Router();
adminRouter.get('/is-admin', protectAdmin, isAdmin)
adminRouter.get('/dashboard', protectAdmin, getDashBoardData)
adminRouter.get('/all-shows', protectAdmin, getAllShows)
adminRouter.get('/all-bookings', protectAdmin, getAllBookings)

// Super Admin only routes (owner in .env)
adminRouter.get('/admins', protectSuperAdmin, listAdmins)
adminRouter.post('/create-admin', protectSuperAdmin, createAdmin)
adminRouter.delete('/admins/:id', protectSuperAdmin, deleteAdmin)

export default adminRouter