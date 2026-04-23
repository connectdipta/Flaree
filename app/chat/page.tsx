"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "../../components/Sidebar";
import { useAuth } from "../../context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";

interface ChatPreview {
  _id: string;
  name: string;
  photos: string[];
  lastMessage?: string;
  lastMessageTime?: string | null;
  unreadCount?: number;
  lastMessageRead?: boolean;
  lastMessageByMe?: boolean;
  lastActive?: string;
}

export default function ChatPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
    if (user) {
      fetchChats(user.uid, false);

      const intervalId = setInterval(() => {
        fetchChats(user.uid, true);
      }, 8000);

      return () => clearInterval(intervalId);
    }
  }, [user, authLoading, router]);

  const fetchChats = async (uid: string, silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      const res = await fetch(`/api/chat/conversations?uid=${uid}`);
      const data = await res.json();
      if (data.conversations) {
        setChats(data.conversations);
      }
    } catch (err) {
      console.error("Fetch chats error:", err);
      toast.error("Failed to load messages");
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const isOnline = (lastActive: string | undefined | null) => {
    if (!lastActive) return false;
    const lastActiveDate = new Date(lastActive);
    const now = new Date();
    const diff = Math.abs(now.getTime() - lastActiveDate.getTime());
    // Consider online if active in the last 10 minutes
    return diff < 600000;
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0f0f14]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans">
      <Sidebar />

      <main className="flex-1 lg:ml-[280px] p-6 sm:p-12 pb-24 lg:pb-12">
        <div className="spark-layer" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <h1 className="text-5xl font-bold text-white mb-3 tracking-tight">
            Messages
          </h1>
          <p className="text-white/60 text-lg mb-12">
            {chats.length} active conversation{chats.length !== 1 ? "s" : ""}
          </p>

          {chats.length > 0 ? (
            <div className="space-y-4 max-w-2xl">
              <AnimatePresence>
                {chats.map((chat, idx) => (
                  <motion.div
                    key={chat._id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <Link href={`/main/chat/${chat._id}`}>
                      <div className="group relative flex items-center gap-4 p-4 rounded-3xl bg-white/5 border border-white/10 hover:border-white/30 hover:bg-white/10 transition-all cursor-pointer shadow-lg hover:shadow-xl">
                        {/* Avatar */}
                        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 flex-shrink-0">
                          <Image
                            src={
                              chat.photos?.[0] ||
                              "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=80&q=80"
                            }
                            alt={chat.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                          <div className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-[#0f0f14] z-10 ${isOnline(chat.lastActive) ? "bg-[#22c55e] shadow-[0_0_12px_rgba(34,197,94,0.8)]" : "bg-white/10"}`}></div>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <h2 className="text-xl font-bold text-white group-hover:text-primary transition-colors">
                            {chat.name}
                          </h2>
                          <div className="flex items-center gap-1">
                            {chat.lastMessageByMe && (
                              <span className={chat.lastMessageRead ? "text-blue-400" : "text-white/30"}>
                                {chat.lastMessageRead ? (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>
                                  </svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M20 6 9 17l-5-5"/>
                                  </svg>
                                )}
                              </span>
                            )}
                            <p className={`text-sm truncate ${chat.unreadCount && chat.unreadCount > 0 ? "text-white font-bold" : "text-white/50"}`}>
                              {chat.lastMessage || "Start a conversation"}
                            </p>
                          </div>
                        </div>
 
                        {/* Right side: Time & Badge */}
                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                          <div className="text-white/40 text-sm">
                            {chat.lastMessageTime
                              ? new Date(chat.lastMessageTime).toLocaleTimeString(
                                  [],
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )
                              : "Now"}
                          </div>
                          {chat.unreadCount && chat.unreadCount > 0 ? (
                            <div className="w-5 h-5 rounded-full bg-primary text-[10px] text-white flex items-center justify-center font-black animate-pulse shadow-lg shadow-primary/20">
                              {chat.unreadCount}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20 px-10 glass-panel rounded-[48px] max-w-md"
            >
              <motion.span
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-8xl block mb-6"
              >
                💬
              </motion.span>
              <h2 className="text-3xl font-bold text-white mb-3">No conversations yet</h2>
              <p className="text-white/60 text-lg mb-8">
                When you match with someone, your conversation will appear here!
              </p>
              <Link href="/main/matches">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold hover:shadow-lg hover:shadow-primary/40 transition-all"
                >
                  View Matches
                </motion.button>
              </Link>
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
