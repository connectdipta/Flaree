"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

export default function LikesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [admirers, setAdmirers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      fetchAdmirers();
    }
  }, [user, authLoading]);

  const fetchAdmirers = async () => {
    try {
      const res = await fetch(`/api/user/likes?uid=${user?.uid}`);
      if (res.ok) {
        const data = await res.json();
        setAdmirers(data.admirers);
      }
    } catch (err) {
      console.error("Failed to fetch admirers", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (otherUserId: string, action: "like" | "dislike") => {
    if (!user) return;

    try {
      const res = await fetch("/api/user/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentUid: user.uid,
          targetObjectId: otherUserId,
          action
        })
      });

      if (res.ok) {
        const data = await res.json();
        setAdmirers(prev => prev.filter(a => a._id !== otherUserId));

        if (action === "like" && data.isMatch) {
          Swal.fire({
            title: "It's a Match! 💖",
            text: `You and ${data.matchName} liked each other!`,
            icon: "success",
            background: "#1a1a24",
            color: "#fff",
            confirmButtonText: "Send a Message",
            confirmButtonColor: "#6c63ff",
            showCancelButton: true,
            cancelButtonText: "Keep Browsing",
            cancelButtonColor: "rgba(255,255,255,0.1)",
            customClass: {
              popup: "rounded-[32px] border border-white/10 backdrop-blur-xl"
            }
          }).then((result) => {
            if (result.isConfirmed) {
              router.push(`/main/chat/${otherUserId}`);
            }
          });
        } else {
          toast.success(action === "like" ? "Interest sent!" : "Passed");
        }
      }
    } catch (err) {
      toast.error("Action failed");
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen bg-[#0a0a0f] text-white">
        <Sidebar />
        <main className="flex-1 lg:ml-[280px] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0a0a0f] text-white overflow-hidden">
      <Sidebar />
      <main className="flex-1 lg:ml-[240px] xl:ml-[280px] relative overflow-x-hidden overflow-y-auto flex flex-col items-center p-4 sm:p-6 lg:p-6 xl:p-8 pb-24 lg:pb-8 min-w-0 w-full">
        <div className="spark-layer" />
        
        <div className="w-full z-10">
          <PageHeader 
            title="Likes" 
            description={`${admirers.length} people are interested in your profile`} 
          />
        </div>
        <div className="w-full flex-1 flex flex-col items-center justify-center">
          <AnimatePresence mode="popLayout">
            {admirers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 w-full max-w-6xl mx-auto">
                {admirers.map((admirer, idx) => (
                  <AdmirerCard 
                    key={admirer._id} 
                    admirer={admirer} 
                    idx={idx} 
                    handleAction={handleAction} 
                  />
                ))}
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center py-10 sm:py-20 text-center"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/5 flex items-center justify-center text-3xl sm:text-4xl mb-6">👻</div>
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">No new likes yet</h2>
                <p className="text-white/30 text-sm max-w-xs">Don&apos;t worry! Keep swiping and making your profile shine.</p>
                <button 
                  onClick={() => router.push("/")}
                  className="mt-8 px-8 py-4 rounded-full bg-white text-black font-bold text-xs uppercase tracking-widest hover:scale-105 transition-all"
                >
                  Go Swiping
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function AdmirerCard({ admirer, idx, handleAction }: { admirer: any, idx: number, handleAction: any }) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const photos = admirer.photos || [];

  useEffect(() => {
    if (photos.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % photos.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [photos]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ delay: idx * 0.05 }}
      className="group relative h-[360px] sm:h-[420px] lg:h-[450px] rounded-[28px] sm:rounded-[40px] overflow-hidden border border-white/5 bg-[#14141b] shadow-2xl"
    >
      <Image
        src={photos[currentPhotoIndex] || "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80"}
        alt={admirer.name}
        fill
        className="object-cover transition-transform duration-700 group-hover:scale-110"
        unoptimized
      />
      
      {/* Photo Indicators */}
      {photos.length > 1 && (
        <div className="absolute top-3 sm:top-4 left-3 sm:left-4 right-3 sm:right-4 z-10 flex gap-1">
          {photos.map((_: any, i: number) => (
            <div 
              key={i} 
              className={`h-1 flex-1 rounded-full transition-all ${i === currentPhotoIndex ? "bg-white" : "bg-white/20"}`}
            />
          ))}
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent p-6 sm:p-8 flex flex-col justify-end">
        <h2 className="text-2xl sm:text-3xl font-bold mb-1">{admirer.name}, {admirer.age}</h2>
        <p className="text-white/60 text-sm mb-4 line-clamp-1 italic">&quot;{admirer.bio || "No bio yet"}&quot;</p>
        
        <div className="flex gap-3 mt-2">
          <button
            onClick={() => handleAction(admirer._id, "dislike")}
            className="flex-1 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-white/10 backdrop-blur-xl border border-white/10 text-white font-bold text-xs uppercase tracking-widest hover:bg-white/20 transition-all"
          >
            Pass
          </button>
          <button
            onClick={() => handleAction(admirer._id, "like")}
            className="flex-1 py-3 sm:py-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-xs uppercase tracking-widest shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all"
          >
            Like Back
          </button>
        </div>
      </div>
    </motion.div>
  );
}
