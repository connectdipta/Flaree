"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "../../components/Sidebar";
import toast from "react-hot-toast";

interface Message {
  id: string;
  role: "user" | "ai";
  content: string;
}

const topics = [
  { id: "getting-started", icon: "🔥", label: "Getting Started" },
  { id: "algorithm", icon: "❤️", label: "Algorithm & Matches" },
  { id: "privacy", icon: "🛡️", label: "Privacy & Safety" },
  { id: "account", icon: "⚙️", label: "Account Settings" },
  { id: "faq", icon: "❓", label: "General FAQ" },
];

const suggestedQuestions = [
  "How does the AI match score work?",
  "How do I pause my account?",
  "Can I filter out certain locations?",
  "Tips for a better bio?"
];

export default function AIHelpCenter() {
  const [activeTopic, setActiveTopic] = useState("getting-started");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "ai",
      content: "Hello! I'm your Flaree Intelligence Assistant. I can help you optimize your profile, understand our matchmaking algorithm, or resolve any issues."
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt: text, 
          systemPrompt: "You are Flaree Intelligence Assistant. Keep your answers extremely short (max 2-3 sentences), simple, and helpful. Use emojis and bullet points only when necessary. Avoid long explanations." 
        })
      });

      const data = await res.json();

      const aiText = data?.text || "I am having a temporary connection issue. Please try again. 🔥";
      setMessages(prev => [...prev, { id: Date.now().toString(), role: "ai", content: aiText }]);

      if (!res.ok) {
        toast.error("Intelligence service is currently degraded. Showing fallback response.");
      }
    } catch (error) {
      console.error(error);
      const fallbackMessage: Message = {
        id: Date.now().toString(),
        role: "ai",
        content: "I am temporarily offline right now. Please try again in a moment. 🔥",
      };
      setMessages(prev => [...prev, fallbackMessage]);
      toast.error("Failed to connect to Intelligence Assistant.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = (content: string) => {
    return content.split("\n").map((line, i) => {
      // Handle bold text
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const renderedLine = parts.map((part, j) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={j} className="text-secondary font-bold">{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      return (
        <p key={i} className={line.trim().startsWith("*") || line.trim().startsWith("-") ? "ml-4 mb-1" : "mb-3"}>
          {renderedLine}
        </p>
      );
    });
  };

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans w-full max-w-[100vw] overflow-x-hidden">
      <Sidebar />

      <main className="flex-1 lg:ml-[280px] flex overflow-hidden min-w-0 w-full">


        {/* Right Chat Interface */}
        <div className="flex-1 flex flex-col relative bg-[#13131a] pb-24 lg:pb-0 min-w-0 overflow-x-hidden">
          <div className="spark-layer" />
          
          {/* Mobile Header */}
          <div className="md:hidden p-4 border-b border-white/5 flex items-center gap-3 bg-[#0f0f14]">
             <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-secondary to-purple-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              </svg>
            </div>
            <span className="font-bold text-white">Intelligence Assistant</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6 scrollbar-hide">
            <AnimatePresence initial={false}>
              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-4`}
                >
                  {msg.role === "ai" && (
                    <div className="w-10 h-10 rounded-full bg-secondary/20 flex flex-shrink-0 items-center justify-center border border-secondary/30 text-secondary shadow-[0_0_15px_rgba(108,99,255,0.3)]">
                      ✨
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-4 sm:p-5 text-sm sm:text-base leading-relaxed shadow-lg whitespace-pre-wrap break-words min-w-0 overflow-hidden ${
                      msg.role === "user"
                      ? "bg-gradient-to-br from-primary to-pink-600 text-white rounded-br-sm"
                      : "bg-[#1a1a22] text-white/90 border border-secondary/20 rounded-tl-sm shadow-secondary/5"
                    }`}
                  >
                    {renderContent(msg.content)}
                  </div>
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start gap-4"
                >
                   <div className="w-10 h-10 rounded-full bg-secondary/20 flex flex-shrink-0 items-center justify-center border border-secondary/30 text-secondary animate-pulse">
                      ✨
                    </div>
                  <div className="bg-[#1a1a22] text-white border border-secondary/20 rounded-2xl rounded-tl-sm p-4 flex items-center gap-1.5 w-20 justify-center">
                    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} className="w-2 h-2 rounded-full bg-secondary"></motion.div>
                    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} className="w-2 h-2 rounded-full bg-secondary"></motion.div>
                    <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} className="w-2 h-2 rounded-full bg-secondary"></motion.div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 sm:p-8 pt-0 z-10">
            {/* Suggested Questions */}
            <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide no-scrollbar mb-2">
              {suggestedQuestions.map((q, i) => (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  key={i}
                  onClick={() => handleSend(q)}
                  className="whitespace-nowrap px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/80 text-xs sm:text-sm hover:bg-white/10 hover:border-white/20 transition-all font-medium"
                >
                  {q}
                </motion.button>
              ))}
            </div>

            {/* Input Area */}
            <div className="relative">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSend(input)}
                placeholder="Ask the Intelligence Assistant..."
                className="w-full bg-[#1a1a22] border border-white/10 rounded-2xl py-4 pl-5 pr-14 text-white placeholder-white/40 focus:outline-none focus:border-secondary/50 focus:shadow-[0_0_20px_rgba(108,99,255,0.2)] transition-all"
              />
              <button
                onClick={() => handleSend(input)}
                disabled={!input.trim() || isLoading}
                className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center rounded-xl bg-white/5 text-white/50 hover:bg-white/10 hover:text-white transition-all disabled:opacity-50"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
            <p className="text-center text-[10px] text-white/30 mt-3 font-medium uppercase tracking-wider">
              AI assistant responses may not always be 100% accurate.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
