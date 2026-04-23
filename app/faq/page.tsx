"use client";

import Sidebar from "../../components/Sidebar";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "How does the Flaree AI Match Score work?",
      a: "Our AI analyzes your interests, bio, and behavioral patterns to predict compatibility with other users. The higher the score, the more likely you are to have a meaningful connection!"
    },
    {
      q: "Is Flaree free to use?",
      a: "Yes! All core features of Flaree, including AI matchmaking and unlimited chatting, are completely free for all users."
    },
    {
      q: "How do I update my profile interests?",
      a: "Go to your Profile page and click on 'Edit Profile'. You can update your interests, bio, and photos at any time."
    },
    {
      q: "What should I do if I match with someone?",
      a: "Send them a message! If you're shy, use our ✨ AI Reply feature in the chat to get some great conversation starters."
    },
    {
      q: "Can I block someone I've matched with?",
      a: "Absolutely. Simply go to the chat with that person and click the 'Block' button in the top right corner. They will be immediately removed from your matches."
    }
  ];

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans">
      <Sidebar />
      <main className="flex-1 lg:ml-[280px] p-8 lg:p-12 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/30 text-2xl">
              ❓
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white tracking-tight">General FAQ</h1>
              <p className="text-white/50 mt-1">Common questions and helpful answers.</p>
            </div>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx}
                className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                  className="w-full p-6 text-left flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                  <span className="font-bold text-white pr-4">{faq.q}</span>
                  <span className={`text-primary transition-transform duration-300 ${openIndex === idx ? "rotate-180" : ""}`}>
                    ▼
                  </span>
                </button>
                <AnimatePresence>
                  {openIndex === idx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-6 pt-0 text-white/60 leading-relaxed border-t border-white/5 bg-white/[0.02]">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
