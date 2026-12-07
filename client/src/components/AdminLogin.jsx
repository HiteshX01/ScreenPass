import React, { useState } from "react";
import toast from "react-hot-toast";
import { LockIcon } from "lucide-react";
import { useAppContext } from "../context/AppContext";
import BrandLogo from "./BrandLogo";
import BlurCircle from "./BlurCircle";

const AdminLogin = () => {
    const { login, user, logout } = useAppContext();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        setSubmitting(true);
        try {
            const data = await login(email, password);
            if (!data.success) {
                toast.error(data.message || "Invalid credentials");
            } else if (data.user?.role !== "admin" && data.user?.role !== "superadmin") {
                toast.error("This account does not have theater admin access");
            } else {
                toast.success(data.user?.role === "superadmin" ? "Signed in as Super Admin" : "Signed in as Admin");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
            <BlurCircle top="-100px" left="-100px" />
            <BlurCircle bottom="-100px" right="-100px" />

            <div className="w-full max-w-md rounded-2xl bg-[#121216] border border-primary/25 p-8 shadow-2xl">
                <div className="flex flex-col items-center text-center mb-6">
                    <BrandLogo className="mb-4" />
                    <div className="flex items-center gap-2 text-primary text-sm font-medium">
                        <LockIcon className="w-4 h-4" />
                        <span>Theater Admin Portal</span>
                    </div>
                    <h1 className="text-2xl font-semibold mt-1">Admin Sign In</h1>
                </div>

                {user && user.role !== "admin" && user.role !== "superadmin" ? (
                    <div className="text-center space-y-4">
                        <p className="text-sm text-gray-400">
                            You are currently signed in as <span className="text-white">{user.email}</span>, which is a regular user account.
                        </p>
                        <button
                            type="button"
                            onClick={logout}
                            className="w-full py-2.5 bg-primary hover:bg-primary-dull transition rounded-full font-medium text-sm cursor-pointer"
                        >
                            Sign out to switch account
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm text-gray-300 mb-1">Admin Email</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin@screenpass.com"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-sm text-gray-300 mb-1">Password</label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter admin password"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 mt-2 bg-primary hover:bg-primary-dull transition rounded-full font-medium text-sm cursor-pointer disabled:opacity-50"
                        >
                            {submitting ? "Signing in..." : "Sign In"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default AdminLogin;
