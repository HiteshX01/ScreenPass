import jwt from "jsonwebtoken";
import User from "../models/User.js";

const getJwtSecret = () => process.env.JWT_SECRET || "screenpass-dev-secret";

const extractUserFromToken = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return null;
    }
    const token = authHeader.split(" ")[1];
    if (!token) return null;

    return jwt.verify(token, getJwtSecret());
};

// Blocks anonymous requests: sets req.user = { userId, role }
export const requireUser = (req, res, next) => {
    try {
        const decoded = extractUserFromToken(req);
        if (!decoded?.userId) {
            return res.status(401).json({ success: false, message: "Please sign in to continue" });
        }
        req.user = { userId: decoded.userId, role: decoded.role };
        next();
    } catch {
        return res.status(401).json({ success: false, message: "Session expired. Please sign in again" });
    }
};

// Requires an authenticated user whose DB role is 'admin' or 'superadmin'
export const protectAdmin = async (req, res, next) => {
    try {
        const decoded = extractUserFromToken(req);
        if (!decoded?.userId) {
            return res.status(401).json({ success: false, message: "Authentication required" });
        }

        const user = await User.findById(decoded.userId).select("role");
        if (!user || (user.role !== "admin" && user.role !== "superadmin")) {
            return res.status(403).json({ success: false, message: "You are not authorized - not an admin" });
        }

        req.user = { userId: user._id.toString(), role: user.role };
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: `Authorization failed: ${error.message}` });
    }
};

// Requires the fixed Super Admin defined in .env (role === 'superadmin')
export const protectSuperAdmin = async (req, res, next) => {
    try {
        const decoded = extractUserFromToken(req);
        if (!decoded?.userId) {
            return res.status(401).json({ success: false, message: "Authentication required" });
        }

        const user = await User.findById(decoded.userId).select("role email");
        if (!user || user.role !== "superadmin") {
            return res.status(403).json({ success: false, message: "Only the Super Admin can manage admins" });
        }

        req.user = { userId: user._id.toString(), role: user.role, email: user.email };
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: `Authorization failed: ${error.message}` });
    }
};