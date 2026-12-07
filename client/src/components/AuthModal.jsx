import React, { useState } from "react";
import { XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const AuthModal = () => {
    const { showAuthModal, closeAuthModal, login, register } = useAppContext();
    const [mode, setMode] = useState("login"); // 'login' | 'register'
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!showAuthModal) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        setSubmitting(true);
        try {
            const data =
                mode === "login"
                    ? await login(email, password)
                    : await register(name, email, password);

            if (data.success) {
                toast.success(mode === "login" ? "Welcome back!" : "Account created!");
                setName("");
                setEmail("");
                setPassword("");
            } else {
                toast.error(data.message || "Authentication failed");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            onClick={closeAuthModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md rounded-2xl bg-[#121216] border border-primary/25 p-7 shadow-2xl"
            >
                <button
                    type="button"
                    onClick={closeAuthModal}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
                    aria-label="Close"
                >
                    <XIcon className="w-5 h-5" />
                </button>

                <h2 className="text-2xl font-semibold">
                    {mode === "login" ? "Sign in to ScreenPass" : "Create your account"}
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                    {mode === "login"
                        ? "Enter your email and password to continue"
                        : "Quick sign up with email & password to book tickets"}
                </p>

                <div className="flex gap-2 mt-5 p-1 rounded-lg bg-white/5 border border-white/10">
                    <button
                        type="button"
                        onClick={() => setMode("login")}
                        className={`flex-1 py-2 text-sm font-medium rounded-md transition cursor-pointer ${
                            mode === "login" ? "bg-primary text-white" : "text-gray-400 hover:text-white"
                        }`}
                    >
                        Login
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("register")}
                        className={`flex-1 py-2 text-sm font-medium rounded-md transition cursor-pointer ${
                            mode === "register" ? "bg-primary text-white" : "text-gray-400 hover:text-white"
                        }`}
                    >
                        Register
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    {mode === "register" && (
                        <div>
                            <label className="block text-sm text-gray-300 mb-1">Full Name</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="John Doe"
                                className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                            />
                        </div>
                    )}

                    <div>
                        <label className="block text-sm text-gray-300 mb-1">Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-gray-300 mb-1">Password</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            className="w-full px-3.5 py-2.5 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 mt-2 bg-primary hover:bg-primary-dull transition rounded-full font-medium text-sm cursor-pointer disabled:opacity-50"
                    >
                        {submitting
                            ? "Please wait..."
                            : mode === "login"
                            ? "Login"
                            : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AuthModal;
