"use client";

import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { HiShieldCheck, HiShieldExclamation, HiUserGroup } from "react-icons/hi";
import Image from "next/image";

export default function AdminSettings() {
  const { user, dbUser, loading, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch("/api/admin/users", { headers: getAuthHeaders() });
        const data = await res.json();
        if (res.ok) {
          setUsers(data.users);
        } else {
          toast.error("Failed to fetch users");
        }
      } catch (err) {
        toast.error("Network error");
      } finally {
        setLoadingUsers(false);
      }
    };

    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (dbUser && dbUser.role !== "admin") {
        router.push("/");
      } else if (dbUser && dbUser.role === "admin") {
        fetchUsers();
      }
    }
  }, [user, dbUser, loading, router, getAuthHeaders]);

  const handleUpdateRole = async (targetUid: string, role: "admin" | "user") => {
    if (!confirm(`Are you sure you want to change this user's role to ${role.toUpperCase()}?`)) return;

    setUpdating(targetUid);
    const loadId = toast.loading(`Updating user role to ${role}...`);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ targetUid, role })
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(`User role successfully changed to ${role}`, { id: loadId });
        // Update local state to reflect change instantly
        setUsers(users.map(u => u.firebaseUid === targetUid ? { ...u, role } : u));
      } else {
        throw new Error(data.error || "Failed to update role");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred", { id: loadId });
    } finally {
      setUpdating(null);
    }
  };

  if (loading || !dbUser || loadingUsers) return (
    <div className="flex h-[80vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-12 animate-view-in pb-12">
      <header>
        <h1 className="text-6xl font-black text-white mb-2 tracking-tighter font-cormorant">Global Settings</h1>
        <p className="text-muted font-bold text-xs uppercase tracking-[0.3em]">System Configuration & Maintenance</p>
      </header>

      <div className="glass-panel p-6 sm:p-10 rounded-[40px] shadow-xl border-t-4 border-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 pointer-events-none"></div>
        <div className="flex items-center gap-4 mb-8 relative">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary">
            <HiUserGroup className="text-2xl" />
          </div>
          <div>
            <h3 className="text-2xl font-black text-white tracking-tight">Access Control & Role Management</h3>
            <p className="text-sm font-medium text-white/50 mt-1">Directly promote or demote user accounts below.</p>
          </div>
        </div>

        <div className="space-y-4 relative">
          {users.map((u) => (
            <div key={u._id} className="bg-surface/50 border border-white/5 p-4 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface transition-colors">
              <div className="flex items-center gap-4">
                <div className="relative w-12 h-12 shrink-0">
                  <Image 
                    src={u.photos?.[0] || "https://via.placeholder.com/100"} 
                    alt={u.name} 
                    fill
                    className="rounded-full object-cover ring-2 ring-white/10" 
                    sizes="48px"
                    unoptimized
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-lg">{u.name}</span>
                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border ${
                      u.role === "admin" ? "bg-primary/20 border-primary/30 text-primary" : "bg-white/5 border-white/10 text-muted"
                    }`}>
                      {u.role || "user"}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-white/30 truncate max-w-[200px] sm:max-w-none">{u.firebaseUid}</div>
                  <div className="text-xs text-muted truncate">{u.email}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {u.role !== "admin" ? (
                  <button
                    onClick={() => handleUpdateRole(u.firebaseUid, "admin")}
                    disabled={updating === u.firebaseUid}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-primary/10 text-primary hover:bg-primary hover:text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all disabled:opacity-50"
                  >
                    <HiShieldCheck className="text-sm" /> Make Admin
                  </button>
                ) : (
                  <button
                    onClick={() => handleUpdateRole(u.firebaseUid, "user")}
                    disabled={updating === u.firebaseUid || u.firebaseUid === user?.uid}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white font-black uppercase tracking-widest text-[10px] rounded-xl transition-all disabled:opacity-50"
                    title={u.firebaseUid === user?.uid ? "You cannot demote yourself" : ""}
                  >
                    <HiShieldExclamation className="text-sm" /> Demote to User
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
