"use client";

import Sidebar from "../../components/Sidebar";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useState } from "react";

export default function PrivacyPage() {
  const { user, getAuthHeaders } = useAuth();
  const [supportMessage, setSupportMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmitSupport = async () => {
    if (!supportMessage.trim()) return;
    if (!user) {
      toast.error("Please log in to contact support.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/user/support", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ uid: user.uid, message: supportMessage })
      });

      if (res.ok) {
        toast.success("Message sent! Our team will review it.");
        setSupportMessage("");
      } else {
        toast.error("Failed to send message.");
      }
    } catch (err) {
      toast.error("Connectivity error.");
    } finally {
      setSending(false);
    }
  };

  const sections = [
    {
      title: "Data Protection",
      content: "At Flaree, we take your privacy seriously. All your messages and personal data are encrypted and stored securely using industry-standard protocols."
    },
    {
      title: "How We Use Your Info",
      content: "Your data is primarily used to improve our AI matchmaking algorithm. We never sell your personal information to third parties."
    },
    {
      title: "Location Safety",
      content: "We use your location to find matches nearby, but we never share your exact coordinates. Your location is only shown as a general area to other users."
    },
    {
      title: "Reporting & Blocking",
      content: "You have full control over who can contact you. You can block or report any user instantly if you feel uncomfortable."
    }
  ];

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans">
      <Sidebar />
      <main className="flex-1 lg:ml-[280px] p-8 lg:p-12 overflow-y-auto pb-24 lg:pb-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 rounded-2xl bg-secondary/20 flex items-center justify-center border border-secondary/30 text-2xl">
              🛡️
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white tracking-tight">Privacy & Safety</h1>
              <p className="text-white/50 mt-1">Your safety is our top priority.</p>
            </div>
          </div>

          <div className="grid gap-8">
            {sections.map((section, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-white/20 transition-all group"
              >
                <h3 className="text-xl font-bold text-white mb-4 group-hover:text-secondary transition-colors">
                  {section.title}
                </h3>
                <p className="text-white/60 leading-relaxed">
                  {section.content}
                </p>
              </motion.div>
            ))}
          </div>

          <div className="mt-16 p-8 lg:p-12 rounded-[48px] bg-gradient-to-br from-primary/10 to-secondary/10 border border-white/5 text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors"></div>
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-3xl font-black text-white mb-4 tracking-tighter uppercase italic">Have questions?</h2>
              <p className="text-white/40 mb-10 font-bold text-sm uppercase tracking-widest">
                If you have any concerns about your privacy or account, our support team is available 24/7.
              </p>
              
              <div className="space-y-4">
                <textarea 
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Type your question or report here..."
                  className="w-full bg-[#1a1a24] border border-white/10 rounded-[32px] p-8 text-white outline-none focus:border-primary/50 transition-all min-h-[180px] resize-none shadow-inner"
                />
                
                <button 
                  onClick={handleSubmitSupport}
                  disabled={sending || !supportMessage.trim()}
                  className="w-full sm:w-auto px-12 py-5 rounded-2xl bg-white text-black font-black text-[10px] uppercase tracking-[0.3em] hover:scale-105 transition-all shadow-2xl disabled:opacity-50 disabled:hover:scale-100"
                >
                  {sending ? "Sending Transmission..." : "Send to Support"}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
