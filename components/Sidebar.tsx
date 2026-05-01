"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import {
  HiOutlineFire,
  HiOutlineHeart,
  HiOutlineChatAlt2,
  HiOutlineSparkles,
  HiOutlineUser,
  HiOutlineShieldCheck,
  HiOutlineQuestionMarkCircle,
  HiOutlineCog,
} from "react-icons/hi";

const navItems = [
  { id: "discover", label: "Discover", icon: HiOutlineFire, path: "/" },
  { id: "likes", label: "Likes", icon: HiOutlineHeart, path: "/main/likes" },
  { id: "chat", label: "Chat", icon: HiOutlineChatAlt2, path: "/chat" },
  { id: "ai-help", label: "AI Assistant", icon: HiOutlineSparkles, path: "/ai-help" },
];

const extraItems = [
  { id: "privacy", label: "Privacy & Safety", icon: HiOutlineShieldCheck, path: "/privacy" },
  { id: "faq", label: "General FAQ", icon: HiOutlineQuestionMarkCircle, path: "/faq" },
];

const mobileNavItems = [
  ...navItems,
  { id: "profile", label: "Profile", icon: HiOutlineUser, path: "/profile" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { dbUser } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const isAdmin = dbUser?.role === "admin";

  useEffect(() => {
    const handleUnread = (e: Event) => setUnreadCount((e as CustomEvent).detail || 0);
    window.addEventListener("unread-update", handleUnread as EventListener);
    return () => window.removeEventListener("unread-update", handleUnread as EventListener);
  }, []);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-[240px] xl:w-[280px] h-screen overflow-y-auto p-5 xl:p-8 bg-[#0f0f14] border-r border-white/5 fixed left-0 top-0 z-50">
        <div className="mb-8 xl:mb-12 animate-fade-in">
          <Logo size="sm" />
        </div>
        
        <nav className="flex-1 space-y-1.5 xl:space-y-2 stagger-children">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.path}
                className={`flex items-center gap-3 xl:gap-4 px-4 xl:px-5 py-3 xl:py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 group ${
                  isActive 
                  ? "bg-primary/10 text-primary border border-primary/20" 
                  : "text-muted hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className={`w-5 h-5 transition-colors ${isActive ? "text-primary" : "text-muted group-hover:text-white"}`} />
                {item.label}
                {item.id === "chat" && unreadCount > 0 && (
                  <div className="ml-auto w-5 h-5 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center font-black animate-pulse">
                    {unreadCount}
                  </div>
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin/dashboard"
              className={`flex items-center gap-3 xl:gap-4 px-4 xl:px-5 py-3 xl:py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 group ${
                pathname.startsWith("/admin") 
                ? "bg-secondary/10 text-secondary border border-secondary/20" 
                : "text-muted hover:text-white hover:bg-white/5"
              }`}
            >
              <HiOutlineCog className="w-5 h-5" />
              Admin Panel
            </Link>
          )}
        </nav>

        <div className="mt-auto pt-6 xl:pt-8 border-t border-white/5 space-y-3 xl:space-y-4">
          <div className="space-y-1 mb-4">
            {extraItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.path}
                  className={`flex items-center gap-3 xl:gap-4 px-4 xl:px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-300 ${
                    pathname === item.path 
                    ? "text-white bg-white/5" 
                    : "text-muted hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <Link
            href="/profile"
            className={`flex items-center gap-3 xl:gap-4 px-4 xl:px-5 py-3 xl:py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 group ${
              pathname === "/profile" 
              ? "bg-white/10 text-white border border-white/20" 
              : "text-muted hover:text-white hover:bg-white/5"
            }`}
          >
            <HiOutlineUser className={`w-5 h-5 ${pathname === "/profile" ? "text-white" : "text-muted group-hover:text-white"}`} />
            Profile
          </Link>
        </div>
      </aside>

      {/* Mobile Bottom Tabbar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#0f0f14]/90 backdrop-blur-2xl flex items-center justify-around px-2 z-50 border-t border-white/5 safe-area-inset-bottom" style={{ paddingBottom: "env(safe-area-inset-bottom, 8px)" }}>
        {mobileNavItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.path}
              className={`flex flex-col items-center gap-1 py-3 px-3 rounded-2xl transition-all duration-300 min-w-[56px] ${
                isActive ? "text-primary" : "text-muted"
              }`}
            >
              <div className="relative">
                <Icon className="w-6 h-6" />
                {item.id === "chat" && unreadCount > 0 && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#0f0f14]" />
                )}
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
