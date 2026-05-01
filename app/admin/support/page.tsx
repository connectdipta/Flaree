"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { HiMail, HiCheck, HiTrash } from "react-icons/hi";

export default function AdminSupportPage() {
  const { user, dbUser, loading, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const res = await fetch("/api/admin/support", { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          setTickets(data.tickets);
        }
      } catch (err) {
        toast.error("Failed to load support tickets");
      } finally {
        setLoadingTickets(false);
      }
    };

    if (!loading) {
      if (!user || !dbUser || dbUser.role !== "admin") {
        router.push("/");
      } else {
        fetchTickets();
      }
    }
  }, [user, dbUser, loading, router, getAuthHeaders]);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/support/${id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success(`Ticket marked as ${status}`);
        setTickets(prev => prev.map(t => t._id === id ? { ...t, status } : t));
      }
    } catch (err) {
      toast.error("Update failed");
    }
  };

  if (loading || loadingTickets) return (
    <div className="flex h-[80vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-12 animate-view-in">
      <header>
        <h1 className="text-5xl font-black text-white tracking-tighter mb-2 font-cormorant">Support Inbox</h1>
        <p className="text-muted font-bold text-xs uppercase tracking-[0.3em]">User Inquiries & Reports</p>
      </header>

      <div className="grid gap-6">
        {tickets.map((ticket) => (
          <div 
            key={ticket._id} 
            className={`glass-panel p-8 rounded-[32px] border-l-8 transition-all ${
              ticket.status === "pending" ? "border-amber-500 bg-amber-500/5" : "border-green-500 opacity-60"
            }`}
          >
            <div className="flex flex-col md:flex-row justify-between gap-6">
              <div className="space-y-4 flex-1">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <HiMail className="text-white/60" />
                  </div>
                  <div>
                    <p className="text-white font-bold">{ticket.user?.name || "Unknown User"}</p>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest">{ticket.user?.email}</p>
                  </div>
                  <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                    ticket.status === "pending" ? "bg-amber-500/20 text-amber-500" : "bg-green-500/20 text-green-500"
                  }`}>
                    {ticket.status}
                  </span>
                </div>
                <p className="text-white/80 leading-relaxed bg-black/20 p-6 rounded-2xl italic">
                  "{ticket.message}"
                </p>
                <p className="text-[10px] text-white/20 font-bold uppercase tracking-widest">
                  Received: {new Date(ticket.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex md:flex-col gap-3 justify-end">
                {ticket.status === "pending" && (
                  <button 
                    onClick={() => handleUpdateStatus(ticket._id, "closed")}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-[10px] uppercase tracking-widest transition-all"
                  >
                    <HiCheck /> Close
                  </button>
                )}
                <button 
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 font-bold text-[10px] uppercase tracking-widest transition-all"
                >
                  <HiTrash /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}

        {tickets.length === 0 && (
          <div className="p-32 text-center text-white/10 font-black text-xl uppercase tracking-[0.5em]">
            Inbox Empty
          </div>
        )}
      </div>
    </div>
  );
}
