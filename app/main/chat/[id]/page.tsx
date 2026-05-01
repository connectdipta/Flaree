"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Sidebar from "../../../../components/Sidebar";
import { useAuth } from "../../../../context/AuthContext";
import { useRouter, useParams } from "next/navigation";
import toast from "react-hot-toast";
import { uploadToImgBB } from "../../../../lib/imgbb";
import Swal from "sweetalert2";
import { HiSparkles, HiPhotograph, HiEmojiHappy, HiArrowRight } from "react-icons/hi";

interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text: string;
  imageUrl?: string;
  read?: boolean;
  createdAt: string;
}

interface ChatPreview {
  _id: string;
  name: string;
  photos: string[];
  lastMessage?: string;
  lastMessageTime?: string | null;
  unreadCount?: number;
  lastActive?: string;
  lastMessageByMe?: boolean;
  lastMessageRead?: boolean;
}

interface MatchProfile {
  _id: string;
  name: string;
  photos: string[];
  bio?: string;
  interests?: string[];
  age?: number;
  gender?: string;
  job?: string;
  education?: string;
  lastActive?: string | null;
}

const CHAT_EMOJIS = [
  "😀",
  "😂",
  "😍",
  "🥰",
  "😘",
  "😎",
  "🤗",
  "🤔",
  "😭",
  "😡",
  "👍",
  "👎",
  "👏",
  "🙏",
  "❤️",
  "🔥",
  "✨",
  "🎉",
  "💯",
  "🌹",
  "💋",
  "😇",
  "😉",
  "😅",
];

export default function ChatPage() {
  const { user, dbUser, loading: authLoading, getAuthHeaders: authHeaders } = useAuth();
  const router = useRouter();
  const params = useParams();
  const matchId = params.id as string;

  const [match, setMatch] = useState<MatchProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [conversations, setConversations] = useState<ChatPreview[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [icebreakers, setIcebreakers] = useState<string[]>([
    "Mention a favorite synthwave artist 🎵",
    "Ask what their weekend plans are ✨",
    "Suggest meeting up for coffee ☕"
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const lastMessageSignatureRef = useRef("");
  const shouldScrollToBottomRef = useRef(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }

    if (user && matchId) {
      fetchConversation(user.uid, false);
      fetchConversations(user.uid);

      // Instant heartbeat when entering chat
      fetch("/api/user/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: user.uid }),
      }).catch(() => {});

      const intervalId = setInterval(() => {
        fetchConversation(user.uid, true);
        fetchConversations(user.uid);
      }, 8000);

      return () => clearInterval(intervalId);
    }
  }, [user, authLoading, router, matchId]);

  const fetchConversations = async (uid: string) => {
    try {
      const res = await fetch(`/api/chat/conversations?uid=${uid}`, { headers: authHeaders() });
      const data = await res.json();
      if (data.conversations) {
        setConversations((prev) => {
          const next = data.conversations;
          const prevSignature = prev.map((chat) => `${chat._id}:${chat.lastMessageTime}:${chat.unreadCount}`).join("|");
          const nextSignature = next.map((chat: ChatPreview) => `${chat._id}:${chat.lastMessageTime}:${chat.unreadCount}`).join("|");
          return prevSignature === nextSignature ? prev : next;
        });
      }
    } catch (err) {
      console.error("Fetch conversations error:", err);
    }
  };

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      shouldScrollToBottomRef.current = distanceFromBottom < 120;
    };

    handleScroll();
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const latestMessage = messages[messages.length - 1];
    const hadPreviousMessages = lastMessageSignatureRef.current !== "";

    if (
      !hadPreviousMessages ||
      shouldScrollToBottomRef.current ||
      (latestMessage && latestMessage.senderId !== match?._id)
    ) {
      messagesEndRef.current?.scrollIntoView({
        behavior: hadPreviousMessages ? "smooth" : "auto",
      });
    }

    lastMessageSignatureRef.current = latestMessage
      ? `${latestMessage._id}:${latestMessage.createdAt}:${messages.length}`
      : `empty:${messages.length}`;
  }, [messages, match?._id]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!showProfileModal || !match || !match.photos || match.photos.length <= 1) return;

    const interval = setInterval(() => {
      setActivePhotoIndex((prev) => (prev + 1) % match.photos.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [showProfileModal, match]);

  const nextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (match?.photos) {
      setActivePhotoIndex((prev) => (prev + 1) % match.photos.length);
    }
  };

  const prevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (match?.photos) {
      setActivePhotoIndex((prev) => (prev === 0 ? match.photos.length - 1 : prev - 1));
    }
  };

  const fetchConversation = async (uid: string, silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      const res = await fetch(`/api/chat/${matchId}?uid=${uid}`, { headers: authHeaders() });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load conversation");
      }

      setMatch((prev) => {
        const nextMatch = data.match || null;
        if (!prev || !nextMatch) return nextMatch;
        if (
          prev._id === nextMatch._id &&
          prev.lastActive === nextMatch.lastActive &&
          prev.photos?.[0] === nextMatch.photos?.[0]
        ) {
          return prev;
        }
        return nextMatch;
      });
      setMessages((prev) => {
        const nextMessages = data.messages || [];
        const prevSignature = prev.map((msg) => `${msg._id}:${msg.read}`).join("|");
        const nextSignature = nextMessages.map((msg: Message) => `${msg._id}:${msg.read}`).join("|");
        return prevSignature === nextSignature ? prev : nextMessages;
      });

      if (data.match && !silent && icebreakers.length === 3 && icebreakers[0].includes("synthwave")) {
        generateIcebreakers(data.match.name, data.match.bio || "");
      }
    } catch (err: any) {
      console.error("Fetch conversation error:", err);
      if (!silent) {
        toast.error(err.message || "Failed to load conversation");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const isOnline = (lastActive: string | Date | null | undefined) => {
    if (!lastActive) return false;
    const lastActiveDate = new Date(lastActive);
    const now = new Date();
    const diff = Math.abs(now.getTime() - lastActiveDate.getTime());
    // Consider online if active in the last 10 minutes
    return diff < 600000;
  };

  const generateIcebreakers = async (name: string, bio: string) => {
    try {
      const res = await fetch("/api/ai/icebreakers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bio })
      });
      if (res.ok) {
        const data = await res.json();
        setIcebreakers(data.icebreakers);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredConversations = conversations.filter(c => 
    c.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const canSendMessage = useMemo(
    () => Boolean(newMessage.trim() || imageFile),
    [newMessage, imageFile]
  );

  const handleBlockUser = async () => {
    if (!user || !matchId) return;

    const result = await Swal.fire({
      title: "Block User?",
      text: `Are you sure you want to block ${match?.name}? They will be permanently removed from your matches.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#3f3f46",
      confirmButtonText: "Yes, block them",
      background: "#1a1a24",
      color: "#fff",
      customClass: {
        popup: "rounded-[32px] border border-white/10",
        confirmButton: "rounded-xl px-6 py-3 font-bold",
        cancelButton: "rounded-xl px-6 py-3 font-bold"
      }
    });

    if (!result.isConfirmed) return;

    setBlocking(true);
    const loadId = toast.loading("Blocking user...");
    
    try {
      const res = await fetch("/api/user/action", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          currentUid: user.uid,
          targetObjectId: matchId,
          action: "block"
        })
      });

      if (!res.ok) throw new Error("Failed to block user");
      
      toast.success(`${match?.name} has been blocked.`, { id: loadId });
      router.push("/chat");
    } catch (err) {
      toast.error("Error blocking user", { id: loadId });
      setBlocking(false);
    }
  };

  const handleReportUser = async () => {
    if (!user || !match) return;

    const { value: formValues } = await Swal.fire({
      title: `Report ${match.name}`,
      html: `
        <div class="space-y-4 text-left">
          <label class="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">Primary Violation</label>
          <select id="swal-reason" class="w-full bg-[#1a1a24] text-white border border-white/10 rounded-xl p-3 outline-none focus:border-primary/50">
            <option value="Inappropriate Content">Inappropriate Content / Photos</option>
            <option value="Harassment">Harassment / Abusive behavior</option>
            <option value="Fake Profile">Fake Profile / Underage</option>
            <option value="Spam">Spam / Bot / Commercial</option>
            <option value="Other">Other Violation</option>
          </select>
          
          <label class="block text-[10px] font-black uppercase tracking-widest text-white/40 mb-2 mt-4">Security Briefing</label>
          <textarea id="swal-details" class="w-full bg-[#1a1a24] text-white border border-white/10 rounded-xl p-3 h-32 outline-none focus:border-primary/50 resize-none" placeholder="Provide specific details for the security team..."></textarea>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Submit Report",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#3f3f46",
      background: "#0f0f14",
      color: "#fff",
      customClass: {
        popup: "rounded-[40px] border border-white/10 shadow-2xl p-8",
        confirmButton: "rounded-2xl px-8 py-4 font-black uppercase text-xs tracking-widest",
        cancelButton: "rounded-2xl px-8 py-4 font-black uppercase text-xs tracking-widest"
      },
      preConfirm: () => {
        return {
          reason: (document.getElementById('swal-reason') as HTMLSelectElement).value,
          details: (document.getElementById('swal-details') as HTMLTextAreaElement).value
        };
      }
    });

    if (formValues) {
      const loadId = toast.loading("Encrypting and submitting report...");
      try {
        const res = await fetch("/api/user/report", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            reporterUid: user.uid,
            reportedUserId: match._id,
            reason: formValues.reason,
            details: formValues.details
          })
        });

        if (res.ok) {
          toast.success("Identity reported. Integrity team alerted.", { id: loadId });
          setShowProfileModal(false);
        } else {
          throw new Error("Failed to submit");
        }
      } catch (err) {
        toast.error("Security transmission failed", { id: loadId });
      }
    }
  };

  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(selected);
    setImageFile(selected);
    setPreviewUrl(objectUrl);
  };

  const clearSelectedImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAddEmoji = (emoji: string) => {
    setNewMessage((prev) => `${prev}${emoji}`);
    setShowEmojiPicker(false);
    messageInputRef.current?.focus();
  };

  const handleAIGenerateMessage = async () => {
    if (!match) return;
    setIsGenerating(true);
    const loadId = toast.loading("AI is crafting a message...");
    
    try {
      // Pass the last few messages for context
      const recentMessages = messages.slice(-5).map(m => ({
        role: m.senderId === dbUser?._id ? "user" : "model",
        text: m.text
      }));

      const res = await fetch("/api/ai/generate-reply", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ 
          matchName: match.name, 
          matchBio: match.bio,
          recentMessages
        })
      });

      if (res.ok) {
        const data = await res.json();
        setNewMessage(data.reply || "Hey! How's your day going? ✨");
        toast.success("AI message generated!", { id: loadId });
      } else {
        throw new Error("Failed to generate");
      }
    } catch (e) {
      console.error(e);
      toast.error("AI is resting right now.", { id: loadId });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || sending) return;
    if (!newMessage.trim() && !imageFile) return;

    try {
      setSending(true);

      let imageUrl = "";
      if (imageFile) {
        const uploaded = await uploadToImgBB(imageFile);
        if (!uploaded) {
          toast.error("Image upload failed");
          setSending(false);
          return;
        }
        imageUrl = uploaded;
      }

      const res = await fetch(`/api/chat/${matchId}`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          uid: user.uid,
          text: newMessage,
          imageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send message");
      }

      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      shouldScrollToBottomRef.current = true;
      setNewMessage("");
      clearSelectedImage();
    } catch (err: any) {
      console.error("Send message error:", err);
      toast.error(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const renderContent = (content: string) => {
    if (!content) return null;
    return content.split("\n").map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*)/g);
      const renderedLine = parts.map((part, j) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={j} className="text-secondary font-bold">{part.slice(2, -2)}</strong>;
        }
        return part;
      });

      return (
        <p key={i} className={line.trim().startsWith("*") || line.trim().startsWith("-") ? "ml-4 mb-1" : "mb-2 last:mb-0"}>
          {renderedLine}
        </p>
      );
    });
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0f0f14]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col lg:flex-row font-sans overflow-hidden">
      <Sidebar />

      <main className="flex-1 lg:ml-[280px] flex h-[100dvh] overflow-hidden">
        {/* Messages List Sidebar */}
        <div className="hidden md:flex w-80 lg:w-96 flex-col border-r border-white/5 bg-[#0a0a0f]/40 backdrop-blur-3xl">
          <div className="p-6 pb-4">
            <h1 className="text-2xl font-black text-white mb-6 tracking-tight">Messages</h1>
            <div className="relative">
              <input
                type="text"
                placeholder="Search matches..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-5 pl-11 text-sm text-white outline-none focus:border-primary/50 transition-all placeholder:text-white/20"
              />
              <svg className="w-4 h-4 text-white/20 absolute left-4 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
              </svg>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 space-y-1 custom-scrollbar">
            {filteredConversations.map((chat) => (
              <div
                key={chat._id}
                onClick={() => router.push(`/main/chat/${chat._id}`)}
                className={`flex items-center gap-4 p-4 rounded-3xl transition-all cursor-pointer group ${
                  matchId === chat._id 
                  ? "bg-primary/10 border border-primary/20" 
                  : "hover:bg-white/5 border border-transparent"
                }`}
              >
                <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/10 flex-shrink-0">
                  <Image
                    src={chat.photos?.[0] || "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=80&q=80"}
                    alt={chat.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                   <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#0a0a0f] z-10 ${isOnline(chat.lastActive) ? "bg-[#22c55e] shadow-[0_0_12px_rgba(34,197,94,0.8)]" : "bg-white/10"}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h2 className={`font-bold text-sm truncate ${matchId === chat._id ? "text-primary" : "text-white"}`}>
                      {chat.name}
                    </h2>
                    <span className="text-[10px] text-white/20 font-medium">
                      {chat.lastMessageTime ? new Date(chat.lastMessageTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {chat.lastMessageByMe && (
                      <span className={chat.lastMessageRead ? "text-blue-400" : "text-white/30"}>
                         {chat.lastMessageRead ? (
                           <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                             <path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>
                           </svg>
                         ) : (
                           <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                             <path d="M20 6 9 17l-5-5"/>
                           </svg>
                         )}
                      </span>
                    )}
                    <p className={`text-xs truncate ${(chat.unreadCount ?? 0) > 0 ? "text-white font-bold" : "text-white/40"}`}>
                      {chat.lastMessage || "No messages yet"}
                    </p>
                    {(chat.unreadCount ?? 0) > 0 && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-primary text-[9px] text-white flex items-center justify-center font-black">
                        {chat.unreadCount}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="flex-1 flex min-h-0 flex-col min-w-0 bg-gradient-to-br from-[#0f0f14] to-[#14141b] h-full relative overflow-hidden">
          {/* Header */}
          <div className="fixed top-0 left-0 right-0 lg:static z-50 border-b border-white/5 bg-[#0f0f14]/95 backdrop-blur-2xl p-3 sm:p-5 flex items-center justify-between">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-4 cursor-pointer hover:bg-white/5 p-2 rounded-2xl transition-all"
              onClick={() => setShowProfileModal(true)}
            >
              {match?.photos?.[0] && (
                <div className="relative w-11 h-11 rounded-full overflow-hidden border border-white/20">
                  <Image
                    src={match.photos[0]}
                    alt={match.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}
              <div>
                <h1 className="text-lg font-bold text-white flex items-center gap-2">
                  {match?.name}
                  <div className={`w-2 h-2 rounded-full ${isOnline(match?.lastActive) ? "bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.4)]" : "bg-white/20"}`} />
                </h1>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-wider">
                  {isOnline(match?.lastActive) ? "Online now" : "Offline"}
                </p>
              </div>
            </motion.div>

            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={blocking}
                onClick={handleBlockUser}
                className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border border-red-500/20 text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all"
              >
                Block
              </motion.button>
            </div>
        </div>

        {/* Messages */}
        <div
          ref={messagesContainerRef}
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 pt-20 lg:pt-6 pb-32 sm:pb-36"
        >
          <div className="spark-layer" />
          {messages.map((msg) => (
            <motion.div
              key={msg._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex ${
                msg.senderId === match?._id ? "justify-start" : "justify-end"
              }`}
            >
              <div
                className={`max-w-[85%] sm:max-w-md px-4 py-3 rounded-[24px] whitespace-pre-wrap shadow-xl ${
                  msg.senderId !== match?._id
                    ? "bg-gradient-to-br from-primary to-secondary text-white rounded-tr-sm"
                    : "bg-white/10 border border-white/10 text-white/90 rounded-tl-sm"
                }`}
              >
                {msg.text ? <div className="text-sm">{renderContent(msg.text)}</div> : null}
                {msg.imageUrl ? (
                  <div className="relative mt-2 w-52 h-52 rounded-xl overflow-hidden border border-white/20">
                    <Image
                      src={msg.imageUrl}
                      alt="Chat image"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2 mt-1">
                  <p
                    className={`text-[10px] ${
                      msg.senderId !== match?._id ? "text-white/60" : "text-white/30"
                    }`}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {msg.senderId !== match?._id && (
                    <div className="flex ml-1">
                      {msg.read ? (
                        <span className="text-[#3b82f6] flex items-center">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>
                          </svg>
                        </span>
                      ) : (
                        <span className="text-white/30 flex items-center">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5"/>
                          </svg>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="sticky bottom-0 border-t border-white/10 bg-[#0f0f14]/95 backdrop-blur-xl p-4 sm:p-6 pb-[calc(env(safe-area-inset-bottom,0px)+88px)] lg:pb-6">
          {previewUrl ? (
            <div className="mb-3 inline-flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3">
              <div className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/20">
                <Image src={previewUrl} alt="Selected" fill className="object-cover" unoptimized />
              </div>
              <button
                type="button"
                onClick={clearSelectedImage}
                className="rounded-lg bg-white/10 px-3 py-1 text-xs text-white hover:bg-white/20"
              >
                Remove
              </button>
            </div>
          ) : null}

          <div className="relative">
            {showEmojiPicker ? (
              <div className="absolute bottom-16 left-0 z-20 w-72 rounded-2xl border border-white/15 bg-[#171722] p-3 shadow-2xl">
                <div className="grid grid-cols-8 gap-2">
                  {CHAT_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleAddEmoji(emoji)}
                      className="h-8 w-8 rounded-lg text-lg hover:bg-white/10"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}


          <form onSubmit={handleSendMessage} className="flex items-center gap-1.5 sm:gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              disabled={isGenerating}
              onClick={handleAIGenerateMessage}
              title="Auto-generate AI Reply"
              className="flex-shrink-0 w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-secondary/10 border border-secondary/30 text-secondary hover:bg-secondary/30 transition-all text-lg sm:text-2xl shadow-[0_0_15px_rgba(108,99,255,0.2)] disabled:opacity-50"
            >
              <HiSparkles />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all text-lg sm:text-2xl"
            >
              <HiPhotograph />
            </motion.button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleSelectImage}
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              className="flex-shrink-0 w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all text-lg sm:text-2xl"
            >
              <HiEmojiHappy />
            </motion.button>
            <input
              ref={messageInputRef}
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Message..."
              className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-full px-4 sm:px-6 py-2 sm:py-3 text-xs sm:text-base text-white placeholder-white/40 focus:outline-none focus:border-white/30 transition-colors"
            />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              disabled={sending || !canSendMessage}
              className="flex-shrink-0 w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-gradient-to-r from-primary to-secondary text-white shadow-lg shadow-primary/40 hover:shadow-primary/60 transition-all text-lg sm:text-2xl disabled:opacity-50"
            >
              {sending ? "..." : <HiArrowRight />}
            </motion.button>
          </form>
          </div>
        </div>

        </div>
      </main>

      {/* Profile Detail Modal */}
      <AnimatePresence>
        {showProfileModal && match && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 sm:p-10"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-5xl h-full bg-[#0f0f14] rounded-[48px] border border-white/10 overflow-hidden flex flex-col md:flex-row relative"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowProfileModal(false)}
                className="absolute top-8 right-8 z-20 w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl flex items-center justify-center text-white text-2xl hover:bg-black/70 transition-all border border-white/10"
              >
                ✕
              </button>

              {/* Photos Column */}
              <div className="w-full md:w-1/2 h-2/3 md:h-full relative bg-black flex items-center justify-center group/photo">
                {match.photos?.[activePhotoIndex] && (
                  <Image 
                    src={match.photos[activePhotoIndex]} 
                    alt={match.name} 
                    fill 
                    className="object-cover" 
                    unoptimized 
                  />
                )}
                
                {/* Photo Navigation Click Zones */}
                {match.photos?.length > 1 && (
                  <>
                    <div 
                      onClick={prevPhoto}
                      className="absolute left-0 top-0 bottom-0 w-1/3 z-10 cursor-pointer"
                    />
                    <div 
                      onClick={nextPhoto}
                      className="absolute right-0 top-0 bottom-0 w-1/3 z-10 cursor-pointer"
                    />
                  </>
                )}
                
                {/* Photo Navigation Indicators */}
                <div className="absolute inset-x-0 bottom-10 flex justify-center gap-2 z-20">
                  {match.photos?.map((_, idx: number) => (
                    <button
                      key={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhotoIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all duration-300 ${activePhotoIndex === idx ? "w-8 bg-primary" : "w-2 bg-white/30"}`}
                    />
                  ))}
                </div>
              </div>

              {/* Details Column */}
              <div className="w-full md:w-1/2 h-1/3 md:h-full p-10 md:p-16 overflow-y-auto custom-scrollbar">
                <div className="mb-10">
                  <h2 className="text-5xl font-black text-white mb-2 tracking-tighter">
                    {match.name} <span className="text-white/20 font-light">{match.age}</span>
                  </h2>
                  <p className="text-secondary font-bold tracking-widest uppercase text-xs">
                    {match.gender} {match.job ? `• ${match.job}` : ""}
                  </p>
                  {match.education && (
                    <p className="text-white/40 text-[10px] font-bold tracking-widest uppercase mt-1">
                      {match.education}
                    </p>
                  )}
                </div>

                <div className="space-y-12">
                  <section>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-6">About</h3>
                    <p className="text-white/70 text-lg leading-relaxed italic">
                      &quot;{match.bio || "No bio available."}&quot;
                    </p>
                  </section>

                  <section>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-6">Interests</h3>
                    <div className="flex flex-wrap gap-3">
                      {match.interests?.map((interest: string) => (
                        <span 
                          key={interest}
                          className="px-5 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold"
                        >
                          {interest}
                        </span>
                      ))}
                    </div>
                  </section>

                  <section className="pt-8 border-t border-white/5">
                    <button 
                      onClick={handleReportUser}
                      className="w-full py-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-black uppercase tracking-[0.3em] hover:bg-red-500 hover:text-white transition-all"
                    >
                      Report {match.name}
                    </button>
                    <p className="text-center text-[10px] text-white/20 font-bold uppercase tracking-widest mt-4">
                      Flaree Security Protocol active
                    </p>
                  </section>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
