"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import { HiCheck, HiX, HiClock, HiExclamation } from "react-icons/hi";

export default function AdminReports() {
  const { user, dbUser, loading, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch("/api/admin/reports", { headers: getAuthHeaders() });
        const data = await res.json();
        setReports(data.reports || []);
      } catch (error) {
        console.error("Failed to load reports", error);
      } finally {
        setLoadingReports(false);
      }
    };

    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (dbUser && dbUser.role !== "admin") {
        router.push("/");
      } else if (dbUser && dbUser.role === "admin") {
        fetchReports();
      }
    }
  }, [user, dbUser, loading, router, getAuthHeaders]);

  const updateStatus = async (reportId: string, status: string) => {
    const loadId = toast.loading(`Setting status to ${status}...`);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        toast.success("Status updated successfully", { id: loadId });
        setReports(reports.map(r => r._id === reportId ? { ...r, status } : r));
      } else {
        toast.error("Failed to update status", { id: loadId });
      }
    } catch (error) {
      toast.error("An error occurred", { id: loadId });
    }
  };

  if (loading || !dbUser || loadingReports) return (
    <div className="flex h-[80vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-10 animate-view-in pb-12">
      <header>
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white mb-2 tracking-tighter font-cormorant">Incident Oversight</h1>
        <p className="text-muted font-bold text-xs uppercase tracking-[0.3em]">Reviewing system integrity reports</p>
      </header>

      <div className="grid grid-cols-1 gap-6">
        {reports.length === 0 ? (
          <div className="glass-panel p-20 rounded-[48px] text-center">
            <HiCheck className="text-6xl text-green-500 mx-auto mb-6 opacity-20" />
            <p className="text-white/40 font-bold uppercase tracking-widest text-sm">System clean. No reports found.</p>
          </div>
        ) : (
          reports.map((report) => (
            <div key={report._id} className="glass-panel p-4 sm:p-8 rounded-2xl sm:rounded-[40px] flex flex-col xl:flex-row gap-4 sm:gap-8 items-start xl:items-center relative overflow-hidden group">
              <div className={`absolute left-0 top-0 bottom-0 w-2 ${
                report.status === "pending" ? "bg-amber-500" : report.status === "resolved" ? "bg-green-500" : "bg-white/10"
              }`} />
              
              {/* Reported User */}
              <div className="flex items-center gap-6 min-w-[300px]">
                <div className="relative w-20 h-20 rounded-3xl overflow-hidden border border-white/10 flex-shrink-0">
                  <Image
                    src={report.reportedUser?.photos?.[0] || "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=80&q=80"}
                    alt="Reported"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white leading-tight mb-1">{report.reportedUser?.name || "Deleted User"}</h3>
                  <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">{report.reportedUser?.email || "No Email"}</p>
                  <span className="inline-block mt-2 px-3 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest">
                    {report.reason}
                  </span>
                </div>
              </div>

              {/* Details */}
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Internal Briefing</p>
                <p className="text-white/70 text-sm leading-relaxed italic">
                  &quot;{report.details || "No additional details provided."}&quot;
                </p>
                <div className="flex items-center gap-4 mt-4">
                   <div className="flex items-center gap-2 text-white/30 text-[10px] font-bold uppercase">
                     <HiExclamation /> Reporter: {report.reporter?.name || "Anonymous"}
                   </div>
                   <div className="flex items-center gap-2 text-white/30 text-[10px] font-bold uppercase">
                     <HiClock /> {new Date(report.createdAt).toLocaleDateString()}
                   </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 xl:flex-nowrap">
                <button
                  onClick={() => updateStatus(report._id, "resolved")}
                  className={`px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all ${
                    report.status === "resolved" ? "bg-green-500 text-white" : "bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white"
                  }`}
                >
                  <HiCheck className="text-lg" /> Resolved
                </button>
                <button
                  onClick={() => updateStatus(report._id, "dismissed")}
                  className={`px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all ${
                    report.status === "dismissed" ? "bg-white/20 text-white" : "bg-white/10 text-white/40 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  <HiX className="text-lg" /> Dismiss
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
