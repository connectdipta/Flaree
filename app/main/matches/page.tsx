"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Sidebar from "../../../components/Sidebar";
import PageHeader from "../../../components/PageHeader";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";

export default function MatchesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
    if (user) {
      fetchMatches(user.uid);
    }
  }, [user, authLoading, router]);

  const fetchMatches = async (uid: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/user/matches?uid=${uid}`);
      const data = await res.json();
      if (data.matches) {
        setMatches(data.matches);
      }
    } catch (err) {
      console.error("Fetch matches error:", err);
      toast.error("Failed to load matches");
    } finally {
      setLoading(false);
    }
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

      <main className="flex-1 lg:ml-[280px] p-4 sm:p-8 lg:p-12 pb-24 lg:pb-12">
        <div className="spark-layer" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <PageHeader 
            title="Matches" 
            description={`${matches.length} successful connections established`} 
          />
          <div className="h-6 sm:h-8" />

          {matches.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
              {matches.map((match, idx) => (
                <motion.div
                  key={match._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Link href={`/main/chat/${match._id}`}>
                    <div className="group relative aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#1a1a22] border border-white/10 hover:border-white/30 transition-all cursor-pointer shadow-lg hover:shadow-2xl hover:shadow-primary/20">
                      <Image
                        src={match.photos?.[0] || "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80"}
                        alt={match.name}
                        fill
                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                        unoptimized
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-4 sm:p-6 group-hover:from-black/90">
                        <h2 className="text-lg sm:text-2xl font-bold text-white mb-1">
                          {match.name}{" "}
                          <span className="font-light text-white/40 text-base sm:text-xl">
                            {match.age}
                          </span>
                        </h2>
                        <p className="text-white/70 text-xs sm:text-sm line-clamp-2 hidden sm:block">
                          {match.bio || "No bio yet"}
                        </p>

                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="mt-3 sm:mt-4 w-full py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-semibold text-xs sm:text-sm hover:shadow-lg hover:shadow-primary/40 transition-all"
                        >
                          Message
                        </motion.button>
                      </div>

                      <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-10">
                        <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500 shadow-lg shadow-green-500/50"></div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16 sm:py-20 px-8 sm:px-10 glass-panel rounded-[32px] sm:rounded-[48px] max-w-md mx-auto"
            >
              <motion.span
                animate={{ rotate: [0, -10, 10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="text-6xl sm:text-8xl block mb-6"
              >
                💝
              </motion.span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                No matches yet
              </h2>
              <p className="text-white/60 text-base sm:text-lg mb-8">
                Start swiping to find your perfect match!
              </p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push("/")}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold hover:shadow-lg hover:shadow-primary/40 transition-all"
              >
                Discover People
              </motion.button>
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
