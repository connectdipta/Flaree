"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { signIn as nextAuthSignIn } from "next-auth/react";
import Link from "next/link";
import toast from "react-hot-toast";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const { user, dbUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const resolveUser = async (uid: string, loadId?: string) => {
    try {
      console.log("LoginPage: Resolving identity for UID:", uid);
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await fetch(`${origin}/api/user/${uid}?allowMissing=1`);

      if (!res.ok) {
        throw new Error("Failed to validate account. Please try again.");
      }

      const data = await res.json();
      console.log("LoginPage: Identity data received:", !!data.user);

      if (!data.user) {
        if (loadId) toast("Profile setup required.", { id: loadId });
        router.replace("/signup");
        return;
      }

      if (data.user.role === "admin") {
        if (loadId) toast.success("Administrator session initiated.", { id: loadId });
        router.replace("/admin/dashboard");
        return;
      }

      if (loadId) toast.success("Welcome back.", { id: loadId });
      router.replace("/");
    } catch (err: any) {
      if (loadId) toast.error(err.message || "Sign-in failed", { id: loadId });
      setLoading(false);
    }
  };

  // Handle already-authenticated users (AuthContext keeps this in sync)
  useEffect(() => {
    if (authLoading) return;
    if (!user) return;

    setLoading(true);

    if (dbUser) {
      if (dbUser.role === "admin") {
        router.replace("/admin/dashboard");
      } else {
        router.replace("/");
      }
      return;
    }

    // Firebase user exists but no DB profile yet
    router.replace("/signup");
  }, [user, dbUser, authLoading, router]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const loadId = toast.loading("Authenticating...");
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await resolveUser(userCredential.user.uid, loadId);
    } catch (err: any) {
      toast.error(err.message || "Authentication failed", { id: loadId });
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const loadId = toast.loading("Establishing Google connection...");

    try {
      await nextAuthSignIn("google", { callbackUrl: "/" });
    } catch (err: any) {
      console.error("Google Login Error:", err);
      toast.error(err.message || "Google login failed", { id: loadId });
      setLoading(false);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 flex items-center justify-center min-h-[100dvh]">
      <div className="w-full max-w-md mx-auto glass-panel p-6 sm:p-8 lg:p-10 rounded-3xl sm:rounded-[32px] relative z-10 shadow-2xl border border-white/10 backdrop-blur-2xl overflow-y-auto animate-view-in max-h-[calc(100dvh-2rem)]">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <Logo size="md" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-2 tracking-tighter font-cormorant">Login</h1>
          <p className="text-muted font-bold text-xs uppercase tracking-widest">Welcome back</p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="ml-1 text-xs font-black uppercase tracking-widest text-white/40">Credential Identity</label>
            <input 
              type="email" 
              placeholder="Email Address" 
              className="w-full bg-white/5 border-2 border-white/10 px-4 py-3 sm:px-5 sm:py-4 rounded-xl sm:rounded-2xl outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium placeholder:text-white/25" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
          </div>
          
          <div className="space-y-2">
            <label className="ml-1 text-xs font-black uppercase tracking-widest text-white/40">Secure Passkey</label>
            <input 
              type="password" 
              placeholder="Password" 
              className="w-full bg-white/5 border-2 border-white/10 px-4 py-3 sm:px-5 sm:py-4 rounded-xl sm:rounded-2xl outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium placeholder:text-white/25" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className="w-full py-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-primary to-[#ff6f8a] text-white font-black text-xs sm:text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-primary/30 mt-4"
          >
            Login
          </button>
        </form>

        <div className="flex items-center gap-4 my-6 text-white/10">
          <div className="flex-1 h-px bg-current" />
          <span className="text-xs font-black uppercase tracking-widest text-muted whitespace-nowrap">External Connect</span>
          <div className="flex-1 h-px bg-current" />
        </div>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-4 rounded-xl sm:rounded-2xl bg-white text-black font-black text-xs sm:text-sm uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-[1.02] transition-all group shadow-xl"
        >
          <svg className="w-5 h-5 group-hover:rotate-12 transition-transform" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Google Login
        </button>

        <p className="text-center mt-6 text-muted font-bold text-xs uppercase tracking-widest leading-relaxed">
          New to the ecosystem? <Link href="/signup" className="text-primary hover:underline ml-2">Create Account</Link>
        </p>

        {/* Professional Loading State */}
        {loading && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-xl flex items-center justify-center z-50 rounded-3xl sm:rounded-[32px] overflow-hidden">
            <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-2xl shadow-primary/40"></div>
          </div>
        )}
      </div>
    </div>
  );
}
