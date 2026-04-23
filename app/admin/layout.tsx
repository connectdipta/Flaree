"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { auth } from "../../lib/firebase";
import { signOut } from "firebase/auth";
import { useState } from "react";
import Logo from "../../components/Logo";
import { HiChartBar, HiUsers, HiFlag, HiCog, HiLogout, HiMail, HiMenu, HiX } from "react-icons/hi";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { name: "Dashboard", path: "/admin/dashboard", icon: <HiChartBar /> },
    { name: "Users", path: "/admin/users", icon: <HiUsers /> },
    { name: "Reports", path: "/admin/reports", icon: <HiFlag /> },
    { name: "Support", path: "/admin/support", icon: <HiMail /> },
    { name: "Settings", path: "/admin/settings", icon: <HiCog /> },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <div className="spark-layer" />
      
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-white/10 bg-surface/60 backdrop-blur-xl sticky top-0 z-30">
        <div>
          <Logo size="sm" />
        </div>
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-white/5 text-white"
        >
          {mobileMenuOpen ? <HiX className="text-xl" /> : <HiMenu className="text-xl" />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface/95 backdrop-blur-xl border-b border-white/10 p-4 space-y-2 animate-slide-down sticky top-[57px] z-30">
          {links.map((link) => {
            const isActive = pathname === link.path;
            return (
              <Link 
                key={link.name} 
                href={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-5 py-3 rounded-xl transition-all ${
                  isActive 
                  ? "bg-primary text-white shadow-lg shadow-primary/30" 
                  : "text-muted hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="text-lg">{link.icon}</span>
                <span className="font-bold text-sm">{link.name}</span>
              </Link>
            );
          })}
          <button 
            onClick={() => {
              signOut(auth).then(() => window.location.href = "/login");
            }}
            className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold flex items-center justify-center gap-3 hover:bg-white/10 transition-all text-sm"
          >
            <HiLogout /> Sign Out
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-[280px] h-screen p-6 glass-panel border-r border-white/10 sticky top-0 z-20">
        <div className="mb-10 px-4">
          <Logo size="sm" />
          <p className="text-xs text-muted uppercase tracking-widest mt-2">Management Portal</p>
        </div>

        <nav className="flex-1 space-y-2">
          {links.map((link) => {
            const isActive = pathname === link.path;
            return (
              <Link 
                key={link.name} 
                href={link.path}
                className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all ${
                  isActive 
                  ? "bg-primary text-white shadow-lg shadow-primary/30" 
                  : "text-muted hover:text-white hover:bg-white/5"
                }`}
              >
                <span className="text-xl">{link.icon}</span>
                <span className="font-bold">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 pt-8 border-t border-white/10">
          <button 
            onClick={() => {
              signOut(auth).then(() => window.location.href = "/login");
            }}
            className="w-full p-4 rounded-2xl bg-white/5 border border-white/10 text-white font-bold flex items-center justify-center gap-3 hover:bg-white/10 transition-all"
          >
            <HiLogout className="text-xl" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-14 relative z-10 overflow-y-auto">
        <div className="animate-view-in">
          {children}
        </div>
      </main>
    </div>
  );
}
