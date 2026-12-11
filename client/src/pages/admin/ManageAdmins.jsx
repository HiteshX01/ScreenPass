import React, { useEffect, useState } from "react";
import { Trash2Icon, UserPlusIcon, ShieldCheckIcon } from "lucide-react";
import toast from "react-hot-toast";
import Title from "../../components/admin/Title";
import Loading from "../../components/Loading";
import { useAppContext } from "../../context/AppContext";

const ManageAdmins = () => {
    const { axios, getToken, user } = useAppContext();
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const fetchAdmins = async () => {
        try {
            const { data } = await axios.get("/api/admin/admins", {
                headers: { Authorization: `Bearer ${await getToken()}` },
            });
            if (data.success) {
                setAdmins(data.admins);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.role === "superadmin") {
            fetchAdmins();
        } else {
            setLoading(false);
        }
    }, [user]);

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
            const { data } = await axios.post(
                "/api/admin/create-admin",
                { name, email, password },
                { headers: { Authorization: `Bearer ${await getToken()}` } }
            );
            if (data.success) {
                toast.success(data.message);
                setName("");
                setEmail("");
                setPassword("");
                fetchAdmins();
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteAdmin = async (id, adminEmail) => {
        try {
            const { data } = await axios.delete(`/api/admin/admins/${id}`, {
                headers: { Authorization: `Bearer ${await getToken()}` },
            });
            if (data.success) {
                toast.success(`Removed ${adminEmail}`);
                setAdmins((prev) => prev.filter((a) => a._id !== id));
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        }
    };

    if (loading) return <Loading />;

    if (user?.role !== "superadmin") {
        return (
            <div className="mt-10 text-gray-400">
                Only the Super Admin can manage theater admins.
            </div>
        );
    }

    return (
        <>
            <Title text1="Manage" text2="Admins" />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6 max-w-5xl">
                {/* Create New Admin Form */}
                <form
                    onSubmit={handleCreateAdmin}
                    className="rounded-xl bg-primary/10 border border-primary/20 p-6 space-y-4 h-fit"
                >
                    <div className="flex items-center gap-2 text-lg font-medium">
                        <UserPlusIcon className="w-5 h-5 text-primary" />
                        <h2>Add New Admin</h2>
                    </div>
                    <p className="text-xs text-gray-400">
                        Create credentials for a theater manager. Regular admins can manage shows and view bookings, but cannot add other admins.
                    </p>

                    <div>
                        <label className="block text-sm text-gray-300 mb-1">Full Name</label>
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Theater Manager"
                            className="w-full px-3.5 py-2 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                        />
                    </div>

                    <div>
                        <label className="block text-sm text-gray-300 mb-1">Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="manager@quickshow.com"
                            className="w-full px-3.5 py-2 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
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
                            className="w-full px-3.5 py-2 rounded-lg bg-black/40 border border-gray-700 text-white text-sm focus:outline-none focus:border-primary"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-2.5 bg-primary hover:bg-primary-dull transition rounded-full text-sm font-medium cursor-pointer disabled:opacity-50"
                    >
                        {submitting ? "Creating..." : "Create Admin"}
                    </button>
                </form>

                {/* Existing Admins List */}
                <div className="rounded-xl bg-primary/10 border border-primary/20 p-6">
                    <div className="flex items-center gap-2 text-lg font-medium mb-4">
                        <ShieldCheckIcon className="w-5 h-5 text-primary" />
                        <h2>Admin Accounts ({admins.length})</h2>
                    </div>

                    <div className="space-y-3">
                        {admins.map((admin) => (
                            <div
                                key={admin._id}
                                className="flex items-center justify-between gap-3 p-3.5 rounded-lg bg-black/30 border border-white/10"
                            >
                                <div className="min-w-0">
                                    <p className="font-medium text-sm truncate">
                                        {admin.name}{" "}
                                        <span className="ml-1.5 text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                                            {admin.role === "superadmin" ? "Super Admin" : "Admin"}
                                        </span>
                                    </p>
                                    <p className="text-xs text-gray-400 truncate mt-0.5">{admin.email}</p>
                                </div>

                                {admin.role !== "superadmin" && (
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteAdmin(admin._id, admin.email)}
                                        className="p-2 text-gray-400 hover:text-red-400 transition cursor-pointer"
                                        title="Remove admin"
                                    >
                                        <Trash2Icon className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
};

export default ManageAdmins;
