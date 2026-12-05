import bcrypt from "bcryptjs"
import User from "../models/User.js"
import Booking from "../models/Booking.js"
import Show from "../models/Show.js"


// APiI to check if user is admin
export const isAdmin = async (req,res)=>{
    res.json({success:true , isAdmin:true})
}

// API to get dashboard data
export const getDashBoardData = async(req,res)=>{
    try {
        const bookings = await Booking.find({isPaid: true})
        const activeShows = await Show.find({showDateTime: {$gte: new Date()}}).populate('movie');

        const totalUser = await User.countDocuments();

        const dashboardData = {
            // Named totalBookings to match what Dashboard.jsx reads
            totalBookings : bookings.length,
            totalRevenue : bookings.reduce((acc,booking)=> acc + booking.amount,0),
            activeShows,
            totalUser,
        }
        res.json({success:true , dashboardData})
    } catch (error) {
        console.error(error);
        res.json({success:false , message:error.message})
    }
}

//API to get all shows
export const getAllShows = async (req, res)=>{
    try {
        const shows = await Show.find({showDateTime: {$gte: new Date()}}).populate('movie').sort({showDateTime:1}).lean()

        // occupiedSeats also contains seats that are only HELD for unpaid bookings,
        // so sales and earnings must come from PAID bookings only.
        const showIds = shows.map(show => show._id.toString())
        const paidStats = await Booking.aggregate([
            { $match: { isPaid: true, show: { $in: showIds } } },
            { $group: {
                _id: '$show',
                seatsSold: { $sum: { $size: '$bookedSeats' } },
                earnings: { $sum: '$amount' },
            } }
        ])
        const statsByShow = new Map(paidStats.map(stat => [stat._id, stat]))

        const showsWithStats = shows.map(show => {
            const stats = statsByShow.get(show._id.toString())
            return {
                ...show,
                seatsSold: stats?.seatsSold ?? 0,
                earnings: stats?.earnings ?? 0,
            }
        })

        res.json({success:true , shows: showsWithStats})
    } catch (error) {
        console.error(error);
        res.json({success:false , message:error.message})
        
    }
}

// API to get all bookings
export const getAllBookings = async (req, res)=>{
    try {
        const bookings = await Booking.find({}).populate('user').populate({
            path: "show",
            populate: {path: "movie"}
        }).sort({createdAt:-1})
        res.json({success:true ,bookings})
        
    } catch (error) {
        console.error(error);
        res.json({success:false , message:error.message})
        
    }
}

// Super Admin only: list all created admins
export const listAdmins = async (req, res) => {
    try {
        const admins = await User.find({ role: { $in: ['admin', 'superadmin'] } })
            .select('name email role createdAt')
            .sort({ createdAt: -1 });
        res.json({ success: true, admins });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// Super Admin only: create a new admin (or promote an existing user)
export const createAdmin = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name?.trim() || !email?.trim() || !password) {
            return res.json({ success: false, message: "Name, email, and password are required" });
        }
        if (password.length < 6) {
            return res.json({ success: false, message: "Password must be at least 6 characters" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });

        if (existing) {
            if (existing.role === 'superadmin') {
                return res.json({ success: false, message: "Cannot modify the Super Admin account" });
            }
            if (existing.role === 'admin') {
                return res.json({ success: false, message: "An admin with this email already exists" });
            }
            existing.role = 'admin';
            existing.name = name.trim();
            existing.password = await bcrypt.hash(password, 10);
            await existing.save();
            return res.json({
                success: true,
                message: "Admin account created",
                admin: { _id: existing._id, name: existing.name, email: existing.email, role: existing.role },
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const admin = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: 'admin',
        });

        res.json({
            success: true,
            message: "Admin account created",
            admin: { _id: admin._id, name: admin.name, email: admin.email, role: admin.role },
        });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// Super Admin only: revoke an admin account
export const deleteAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const target = await User.findById(id);
        if (!target) {
            return res.json({ success: false, message: "Admin not found" });
        }
        if (target.role === 'superadmin') {
            return res.json({ success: false, message: "Cannot remove the Super Admin account" });
        }
        await User.findByIdAndDelete(id);
        res.json({ success: true, message: "Admin removed" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};