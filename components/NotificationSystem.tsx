"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { useRouter, usePathname } from "next/navigation";

export default function NotificationSystem() {
  const { user, dbUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const lastUnreadCount = useRef<number>(0);
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  useEffect(() => {
    if (!user || !dbUser) return;

    const checkNotifications = async () => {
      try {
        const res = await fetch(`/api/notifications/unread?uid=${user.uid}`);
        if (res.ok) {
          const { unreadCount, latestSenderId } = await res.json();
          
          if (!isFirstLoad && unreadCount > lastUnreadCount.current) {
            if (!pathname.startsWith("/main/chat/")) {
              toast((t) => (
                <div 
                  className="flex flex-col gap-1 cursor-pointer"
                  onClick={() => {
                    toast.dismiss(t.id);
                    if (latestSenderId) {
                      router.push(`/main/chat/${latestSenderId}`);
                    } else {
                      router.push("/chat");
                    }
                  }}
                >
                  <p className="font-bold text-sm text-white">New Message! 💌</p>
                  <p className="text-xs text-white/60">You have {unreadCount} unread messages.</p>
                </div>
              ), {
                duration: 5000,
                style: {
                  background: "#1a1a24",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "16px",
                  padding: "12px 20px",
                }
              });
            }
          }
          
          lastUnreadCount.current = unreadCount;
          setIsFirstLoad(false);
          
          // Trigger a custom event for the sidebar to listen to
          window.dispatchEvent(new CustomEvent("unread-update", { detail: unreadCount }));
        }
      } catch (e) {
        console.error("Notification check failed", e);
      }
    };

    const interval = setInterval(checkNotifications, 10000); // Poll every 10s
    checkNotifications();

    return () => clearInterval(interval);
  }, [user, dbUser, pathname, router, isFirstLoad]);

  return null;
}
