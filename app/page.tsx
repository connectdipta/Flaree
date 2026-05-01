"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "../components/Sidebar";
import SwipeCard from "../components/SwipeCard";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

interface DiscoverProfile {
  _id: string;
  firebaseUid: string;
  name: string;
  age: number;
  bio?: string;
  photos: string[];
  interests?: string[];
}

export default function Home() {
  const { user, dbUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const [potentialMatches, setPotentialMatches] = useState<DiscoverProfile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }

    if (!authLoading && user && !dbUser) {
      router.replace("/signup");
      return;
    }

    if (user && dbUser) {
      fetchMatches(user.uid);
    }
  }, [user, dbUser, authLoading, router]);

  if (!authLoading && (!user || !dbUser)) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0f0f14]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const fetchMatches = async (uid: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/discover?uid=${uid}`);

      if (!res.ok) {
        if (res.status === 404) {
          router.replace("/signup");
          return;
        }
        throw new Error("Failed to fetch discover profiles");
      }

      const data = await res.json();
      if (data.users) {
        setPotentialMatches(data.users);
        setCurrentIndex(0);
      }
    } catch (err) {
      console.error("Discover fetch error:", err);
      toast.error("Failed to load profiles");
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (direction: "left" | "right" | "up") => {
    const currentProfile = potentialMatches[currentIndex];
    if (!currentProfile || !user) return;

    try {
      const action = direction === "left" ? "dislike" : direction === "right" ? "like" : "superlike";
      
      const res = await fetch("/api/user/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentUid: user.uid,
          targetUid: currentProfile.firebaseUid,
          action,
        }),
      });

      const data = await res.json();

      if (data.isMatch) {
        Swal.fire({
          title: "It's a Match! 🎉",
          text: `You and ${currentProfile.name} have liked each other.`,
          imageUrl: currentProfile.photos?.[0],
          imageWidth: 200,
          imageHeight: 200,
          imageAlt: "Match Photo",
          confirmButtonText: "Send a Message",
          showCancelButton: true,
          cancelButtonText: "Keep Swiping",
          confirmButtonColor: "#ff4d6d",
          cancelButtonColor: "#3f3f46",
          background: "#1a1a24",
          color: "#fff",
          customClass: {
            popup: "rounded-[32px] border border-white/10 shadow-2xl",
            confirmButton: "rounded-2xl px-8 py-4 font-bold",
            cancelButton: "rounded-2xl px-8 py-4 font-bold",
            image: "rounded-3xl border-4 border-primary/20"
          }
        }).then((result) => {
          if (result.isConfirmed) {
            router.push(`/main/chat/${currentProfile._id}`);
          }
        });
        setCurrentIndex(prev => prev + 1);
      } else {
        if (direction === "left") toast.success("Profile passed");
        else if (direction === "right") toast.success("Profile liked");
        else toast.success("Super like sent!");
        setCurrentIndex(prev => prev + 1);
      }
    } catch (err) {
      console.error("Swipe error:", err);
      toast.error("Failed to process action");
    }
  };

  const refreshDiscovery = async () => {
    if (!user) return;
    const loadId = toast.loading("Refreshing profiles...");
    try {
      await fetchMatches(user.uid);
      toast.success("Profiles refreshed.", { id: loadId });
    } catch {
      toast.error("Could not refresh profiles", { id: loadId });
    }
  };

  const currentProfile = potentialMatches[currentIndex];

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0f0f14]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans w-full max-w-[100vw] overflow-x-hidden">
      <Sidebar />
      
      <main className="flex-1 lg:ml-[240px] xl:ml-[280px] relative overflow-x-hidden overflow-y-auto flex flex-col items-center p-4 sm:p-6 lg:p-6 xl:p-8 pb-24 lg:pb-8 min-w-0 w-full">
        <div className="spark-layer" />
        
        <div className="w-full z-10">
          <PageHeader title="Discovery" description="Finding potential connections in your area" />
        </div>

        <div className="flex-1 w-full flex items-center justify-center py-2 sm:py-4 lg:py-6">
        
        <AnimatePresence mode="wait">
          {currentProfile ? (
            <motion.div
              key={currentProfile._id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[460px] flex flex-col gap-3 sm:gap-5 lg:gap-8 items-center"
            >
              <div className="relative w-full aspect-[3/4.2]">
                <SwipeCard
                  profile={currentProfile}
                  onSwipe={handleSwipe}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 sm:gap-4 lg:gap-6 justify-center">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSwipe("left")}
                  className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/50 text-lg sm:text-xl lg:text-2xl hover:bg-white/10 hover:text-red-400 transition-all shadow-lg"
                  aria-label="Dislike"
                >
                  ✕
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSwipe("up")}
                  className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 flex items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white shadow-2xl shadow-cyan-500/40 transition-all font-bold text-lg sm:text-xl lg:text-2xl"
                  aria-label="Super Like"
                >
                  ⭐
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSwipe("right")}
                  className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 flex items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-pink-500 text-white shadow-2xl shadow-red-500/40 transition-all text-lg sm:text-xl lg:text-2xl"
                  aria-label="Like"
                >
                  ❤️
                </motion.button>
              </div>

              {/* Progress */}
              <div className="text-center text-white/30 text-[10px] sm:text-xs font-bold uppercase tracking-widest">
                {currentIndex + 1} / {potentialMatches.length}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-8 sm:py-12 lg:py-16 px-5 sm:px-8 lg:px-10 glass-panel rounded-[24px] sm:rounded-[32px] lg:rounded-[48px] max-w-sm w-full mx-auto shadow-2xl border border-white/5"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-full bg-primary/10 flex items-center justify-center text-3xl sm:text-4xl lg:text-5xl mb-4 sm:mb-6 lg:mb-8 mx-auto"
              >
                ❤️
              </motion.div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-white mb-3 sm:mb-4 tracking-tighter uppercase italic">The End!</h2>
              <p className="text-white/40 text-[10px] sm:text-xs lg:text-sm mb-6 sm:mb-8 lg:mb-10 leading-relaxed font-bold uppercase tracking-widest">
                No new profiles in your area. Try expanding your horizons.
              </p>
              <div className="space-y-2 sm:space-y-3 lg:space-y-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => router.push("/profile")}
                  className="w-full py-3 sm:py-4 lg:py-5 rounded-xl sm:rounded-2xl bg-white text-black font-black text-[9px] sm:text-[10px] lg:text-xs uppercase tracking-[0.15em] lg:tracking-[0.2em] shadow-xl hover:shadow-2xl transition-all"
                >
                  Refine Preferences
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={refreshDiscovery}
                  className="w-full py-3 sm:py-4 lg:py-5 rounded-xl sm:rounded-2xl bg-white/5 border border-white/10 text-white font-black text-[9px] sm:text-[10px] lg:text-xs uppercase tracking-[0.15em] lg:tracking-[0.2em] hover:bg-white/10 transition-all"
                >
                  Refresh Page
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
