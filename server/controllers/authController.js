import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const getJwtSecret = () => process.env.JWT_SECRET || "screenpass-dev-secret";

const signToken = (user) =>
    jwt.sign(
        { userId: user._id.toString(), role: user.role },
        getJwtSecret(),
        { expiresIn: "7d" }
    );

const sanitizeUser = (user) => ({
    _id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
});

// POST /api/auth/register
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name?.trim() || !email?.trim() || !password) {
            return res.json({ success: false, message: "Name, email, and password are required" });
        }
        if (password.length < 6) {
            return res.json({ success: false, message: "Password must be at least 6 characters" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.json({ success: false, message: "An account with this email already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "user",
        });

        const token = signToken(user);
        res.json({ success: true, token, user: sanitizeUser(user) });
    } catch (error) {
        console.error("Register error:", error);
        res.json({ success: false, message: error.message });
    }
};

// POST /api/auth/login
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email?.trim() || !password) {
            return res.json({ success: false, message: "Email and password are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.json({ success: false, message: "Invalid email or password" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Invalid email or password" });
        }

        const token = signToken(user);
        res.json({ success: true, token, user: sanitizeUser(user) });
    } catch (error) {
        console.error("Login error:", error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.json({ success: true, user: sanitizeUser(user) });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// Ensures the fixed Super Admin from .env exists and has role 'superadmin'.
export const seedAdminUser = async () => {
    const email = (process.env.SUPER_ADMIN_EMAIL || process.env.ADMIN_EMAIL)?.trim().toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
    if (!email || !password) return;

    const hashedPassword = await bcrypt.hash(password, 10);
    const existing = await User.findOne({ email });
    if (existing) {
        existing.role = "superadmin";
        existing.password = hashedPassword;
        await existing.save();
        return;
    }

    await User.create({
        name: "Super Admin",
        email,
        password: hashedPassword,
        role: "superadmin",
    });
    console.log(`Synced superadmin account: ${email}`);
};
