"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import Image from "next/image";

export default function AdminUsersPage() {
  const { user, dbUser, loading, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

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

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: "Terminate Account?",
      text: "Are you sure you want to terminate this account? This action is irreversible.",
      icon: "error",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#3f3f46",
      confirmButtonText: "Yes, terminate",
      background: "#0f0f14",
      color: "#fff",
      customClass: {
        popup: "rounded-[32px] border border-white/10 shadow-2xl",
        confirmButton: "rounded-xl px-6 py-3 font-bold",
        cancelButton: "rounded-xl px-6 py-3 font-bold"
      }
    });

    if (!result.isConfirmed) return;
    
    const loadId = toast.loading("Processing termination...");
    try {
      const res = await fetch(`/api/admin/users?id=${id}`, { 
        method: "DELETE",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        toast.success("Account successfully terminated.", { id: loadId });
        setUsers(users.filter(u => u._id !== id));
      } else {
        toast.error("Termination failed.", { id: loadId });
      }
    } catch (err) {
      toast.error("Network error during termination.", { id: loadId });
    }
  };

  if (loading || !dbUser || loadingUsers) return (
    <div className="flex h-[80vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-8 sm:space-y-12 animate-view-in p-2 sm:p-0">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
        <div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tighter mb-2 font-cormorant">User Repository</h1>
          <p className="text-muted font-bold text-xs uppercase tracking-[0.3em]">Identity Management System</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white/5 border border-white/10 px-4 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl text-white font-bold text-sm">
            Total: <span className="text-primary">{users.length}</span>
          </div>
        </div>
      </header>

      {/* Mobile Cards View */}
      <div className="block lg:hidden space-y-4">
        {users.map((user) => (
          <div key={user._id} className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 shrink-0">
                <Image 
                  src={user.photos?.[0] || "https://via.placeholder.com/100"} 
                  alt={user.name} 
                  fill
                  className="rounded-xl object-cover ring-2 ring-white/5" 
                  sizes="48px"
                  unoptimized
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-white text-lg truncate">{user.name}</div>
                <div className="text-xs text-muted truncate">{user.email}</div>
              </div>
              <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-wider border ${
                user.role === "admin" 
                ? "bg-primary/20 border-primary/30 text-primary" 
                : "bg-white/5 border-white/10 text-muted"
              }`}>
                {user.role}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/30 text-[10px] font-bold uppercase tracking-widest">
                {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
              </span>
              <button 
                onClick={() => handleDelete(user._id)}
                className="px-4 py-2 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white font-bold text-[10px] uppercase tracking-wider transition-all"
              >
                Terminate
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block glass-panel rounded-[40px] overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.5)] border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 border-b border-white/10">
                <th className="p-8 font-black uppercase text-[10px] tracking-[0.3em] text-white/40">Profile</th>
                <th className="p-8 font-black uppercase text-[10px] tracking-[0.3em] text-white/40">Email</th>
                <th className="p-8 font-black uppercase text-[10px] tracking-[0.3em] text-white/40">Role</th>
                <th className="p-8 font-black uppercase text-[10px] tracking-[0.3em] text-white/40">Joined</th>
                <th className="p-8 font-black uppercase text-[10px] tracking-[0.3em] text-white/40 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((user) => (
                <tr key={user._id} className="hover:bg-white/5 transition-all duration-300 group">
                  <td className="p-8">
                    <div className="flex items-center gap-6">
                      <div className="relative w-14 h-14 shrink-0 shadow-2xl group-hover:scale-105 transition-transform duration-500">
                        <Image 
                          src={user.photos?.[0] || "https://via.placeholder.com/100"} 
                          alt={user.name} 
                          fill
                          className="rounded-2xl object-cover ring-2 ring-white/5" 
                          sizes="56px"
                          unoptimized
                        />
                      </div>
                      <div>
                        <div className="font-black text-white text-xl tracking-tight">{user.name}</div>
                        <div className="text-xs font-bold text-muted uppercase tracking-widest mt-1">{user.age} yrs • {user.gender}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-8">
                    <span className="text-white/60 font-medium font-mono text-sm">{user.email}</span>
                  </td>
                  <td className="p-8">
                    <span className={`px-5 py-2 rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] border shadow-lg ${
                      user.role === "admin" 
                      ? "bg-primary/20 border-primary/30 text-primary shadow-primary/10" 
                      : "bg-white/5 border-white/10 text-muted"
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="p-8 text-white/40 text-xs font-bold tracking-widest">
                    {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).toUpperCase()}
                  </td>
                  <td className="p-8 text-right">
                    <button 
                      onClick={() => handleDelete(user._id)}
                      className="px-6 py-3 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white font-black text-[10px] uppercase tracking-[0.2em] transition-all active:scale-90"
                    >
                      Terminate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="p-32 text-center text-muted font-black text-xs uppercase tracking-[0.5em] opacity-20">System Empty</div>
          )}
        </div>
      </div>
    </div>
  );
}
