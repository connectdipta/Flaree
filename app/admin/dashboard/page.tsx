"use client";

import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from "recharts";

export default function AdminDashboard() {
  const { user, dbUser, loading, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("/api/admin/stats", { headers: getAuthHeaders() });
        const data = await res.json();
        setStats(data);
      } catch (error) {
        console.error("Failed to load stats", error);
      } finally {
        setLoadingStats(false);
      }
    };

    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (dbUser && dbUser.role !== "admin") {
        router.push("/");
      } else if (dbUser && dbUser.role === "admin") {
        fetchStats();
      }
    }
  }, [user, dbUser, loading, router, getAuthHeaders]);

  if (loading || !dbUser || loadingStats) return (
    <div className="flex h-[80vh] items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-12 animate-view-in pb-12">
      <header>
        <h1 className="text-6xl font-black text-white mb-2 tracking-tighter font-cormorant">Executive Briefing</h1>
        <p className="text-muted font-bold text-xs uppercase tracking-[0.3em]">Welcome back, Commander {dbUser.name.split(" ")[0]}</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
        <div className="glass-panel p-10 rounded-[40px] shadow-xl border-l-8 border-primary relative overflow-hidden group">
          <div className="absolute inset-0 bg-primary/5 group-hover:bg-primary/10 transition-colors"></div>
          <p className="relative text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-6">Aggregate Population</p>
          <div className="relative flex items-baseline gap-4">
            <h3 className="text-6xl font-black tracking-tighter text-white">{stats?.totalUsers || 0}</h3>
            <span className="text-green-400 text-xs font-black uppercase tracking-widest">Active</span>
          </div>
        </div>
        
        <div className="glass-panel p-10 rounded-[40px] shadow-xl border-l-8 border-secondary relative overflow-hidden group">
           <div className="absolute inset-0 bg-secondary/5 group-hover:bg-secondary/10 transition-colors"></div>
          <p className="relative text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-6">Interaction Nodes (Matches)</p>
          <div className="relative flex items-baseline gap-4">
            <h3 className="text-6xl font-black tracking-tighter text-white">{stats?.totalMatches || 0}</h3>
            <span className="text-green-400 text-xs font-black uppercase tracking-widest">Pairs</span>
          </div>
        </div>
        
        <div className="glass-panel p-10 rounded-[40px] shadow-xl border-l-8 border-pink-500 relative overflow-hidden group">
          <div className="absolute inset-0 bg-pink-500/5 group-hover:bg-pink-500/10 transition-colors"></div>
          <p className="relative text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-6">Global Transmissions</p>
          <div className="relative flex items-baseline gap-4">
            <h3 className="text-6xl font-black tracking-tighter text-white">{stats?.totalMessages || 0}</h3>
            <span className="text-pink-400 text-xs font-black uppercase tracking-widest">Messages</span>
          </div>
        </div>

        <div className="glass-panel p-10 rounded-[40px] shadow-xl border-l-8 border-amber-500 relative overflow-hidden group">
          <div className="absolute inset-0 bg-amber-500/5 group-hover:bg-amber-500/10 transition-colors"></div>
          <p className="relative text-[10px] font-black uppercase tracking-[0.2em] text-white/40 mb-6">Security Flags (Pending)</p>
          <div className="relative flex items-baseline gap-4">
            <h3 className="text-6xl font-black tracking-tighter text-white">{stats?.totalReports || 0}</h3>
            <span className="text-amber-400 text-xs font-black uppercase tracking-widest">Reports</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
        <div className="glass-panel p-10 rounded-[48px] shadow-2xl">
          <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary mb-10">User Growth Velocity</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.chartData || []}>
                <defs>
                  <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff4d6d" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#ff4d6d" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a22', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', color: '#fff' }}
                  itemStyle={{ color: '#ff4d6d' }}
                />
                <Area type="monotone" dataKey="users" stroke="#ff4d6d" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-10 rounded-[48px] shadow-2xl">
          <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-secondary mb-10">System Interactions</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.chartData || []}>
                 <defs>
                  <linearGradient id="colorInteractions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6c63ff" stopOpacity={1}/>
                    <stop offset="95%" stopColor="#6c63ff" stopOpacity={0.2}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a22', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', color: '#fff' }}
                  itemStyle={{ color: '#6c63ff' }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                />
                <Bar dataKey="interactions" fill="url(#colorInteractions)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10">
        <div className="glass-panel p-10 rounded-[48px] shadow-2xl">
          <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-green-400 mb-10">Infrastructure Integrity</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { label: "MongoDB Clusters", status: "Operational", color: "text-green-400" },
              { label: "Firebase Auth Gateway", status: "Operational", color: "text-green-400" },
              { label: "ImgBB Asset CDN", status: "High Performance", color: "text-green-400" },
              { label: "AI Match Processing", status: "Real-time", color: "text-primary" }
            ].map((item, idx) => (
              <div key={idx} className="flex justify-between items-center p-6 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all">
                <span className="font-black text-xs uppercase tracking-widest text-white/80">{item.label}</span>
                <span className={`px-5 py-2 bg-white/5 border border-white/10 ${item.color} text-[10px] font-black uppercase tracking-widest rounded-xl`}>
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
