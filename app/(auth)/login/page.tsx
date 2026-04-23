"use client";

import { useEffect, useState } from "react";
import { auth } from "../../../lib/firebase";
import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";
import Link from "next/link";
import toast from "react-hot-toast";
import Logo from "../../../components/Logo";
import { useAuth } from "../../../context/AuthContext";

export default function LoginPage() {
  const { user, dbUser, loading: authLoading } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

    const createGoogleProvider = () => {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return provider;
    };

    const shouldFallbackToRedirect = (code?: string) => {
      return [
        "auth/popup-blocked",
        "auth/cancelled-popup-request",
        "auth/popup-closed-by-user",
      ].includes(code || "");
    };

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const completeLoginFlow = async (uid: string, loadId?: string) => {
    const res = await fetch(`/api/user/${uid}?allowMissing=1`);

    if (!res.ok) {
      throw new Error("Failed to validate account");
    }

    const data = await res.json();

    if (!data.user) {
      if (loadId) toast("Profile setup required. Complete signup.", { id: loadId });
      window.location.href = "/signup";
      return;
    }

    if (data.user?.role === "admin") {
      if (loadId) toast.success("Administrator session initiated.", { id: loadId });
      window.location.href = "/admin/dashboard";
      return;
    }

    if (loadId) toast.success("Identity verified.", { id: loadId });
    window.location.href = "/";
  };

  useEffect(() => {
    let disposed = false;

    const handleRedirectAuth = async () => {
      try {
        const result = await getRedirectResult(auth);
        if (!result?.user) return;
        const loadId = toast.loading("Finalizing sign-in...");
        await completeLoginFlow(result.user.uid, loadId);
      } catch (err: any) {
        toast.error(err?.message || "Google sign-in failed");
      }
    };

    const continueIfAuthenticated = async () => {
      const current = auth.currentUser;
      if (!current || disposed || redirecting) return;
      setRedirecting(true);
      const loadId = toast.loading("Resuming authenticated session...");
      await completeLoginFlow(current.uid, loadId);
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser || disposed || redirecting) return;
      setRedirecting(true);
      const loadId = toast.loading("Completing Google sign-in...");
      await completeLoginFlow(firebaseUser.uid, loadId);
    });

    handleRedirectAuth();
    continueIfAuthenticated();

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [redirecting]);

  useEffect(() => {
    if (authLoading || redirecting) return;
    if (!user) return;

    setRedirecting(true);

    if (dbUser) {
      if (dbUser.role === "admin") {
        window.location.href = "/admin/dashboard";
      } else {
        window.location.href = "/";
      }
      return;
    }

    window.location.href = "/signup";
  }, [user, dbUser, authLoading, redirecting]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const loadId = toast.loading("Authenticating...");
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await completeLoginFlow(userCredential.user.uid, loadId);
    } catch (err: any) {
      toast.error(err.message || "Authentication failed", { id: loadId });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    const loadId = toast.loading("Establishing Google connection...");
    const isLocalhost =
      typeof window !== "undefined" &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1");

    try {
      const provider = createGoogleProvider();

      if (isLocalhost) {
        // On localhost: use popup (fast, convenient for development)
        const userCredential = await signInWithPopup(auth, provider);
        await completeLoginFlow(userCredential.user.uid, loadId);
      } else {
        // On production: always use redirect (popups are blocked in deployed envs)
        toast.loading("Redirecting to Google...", { id: loadId });
        await signInWithRedirect(auth, provider);
        // Page will reload after redirect returns — handled in useEffect above
      }
    } catch (err: any) {
      console.error("Google Login Error:", err);
      toast.error(err.message || "Google login failed", { id: loadId });
      setLoading(false);
    }
  };

  return (
    <div className="w-full relative py-8">
      <div className="spark-layer" />

      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full glass-panel p-6 sm:p-8 rounded-3xl sm:rounded-[2rem] relative z-10 animate-view-in shadow-2xl border border-white/10">
        <div className="text-center mb-6 sm:mb-8">
          <div className="flex justify-center mb-4 sm:mb-5">
            <Logo size="md" />
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-2 sm:mb-2.5 tracking-tighter font-cormorant">Login</h1>
          <p className="text-muted font-bold text-[9px] sm:text-[10px] uppercase tracking-[0.25em]">Welcome back</p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-3.5 sm:space-y-4">
          <div className="space-y-1.5">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40 ml-4">Credential Identity</label>
            <input 
              type="email" 
              placeholder="Email Address" 
              className="w-full bg-white/5 border-2 border-white/10 p-3.5 sm:p-4 rounded-[16px] sm:rounded-[20px] outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40 ml-4">Secure Passkey</label>
            <input 
              type="password" 
              placeholder="Password" 
              className="w-full bg-white/5 border-2 border-white/10 p-3.5 sm:p-4 rounded-[16px] sm:rounded-[20px] outline-none focus:border-primary transition-all text-sm sm:text-base text-white font-medium" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-[#ff6f8a] text-white font-black text-[10px] uppercase tracking-[0.15em] hover:scale-[1.02] active:scale-95 transition-all shadow-2xl shadow-primary/30 mt-2"
          >
            Login
          </button>
        </form>

        <div className="flex items-center gap-4 sm:gap-6 my-6 sm:my-8 text-white/10">
          <div className="flex-1 h-px bg-current" />
          <span className="text-[9px] font-black uppercase tracking-widest text-muted whitespace-nowrap">External Connect</span>
          <div className="flex-1 h-px bg-current" />
        </div>

        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-4 sm:py-5 rounded-[18px] sm:rounded-[24px] bg-white text-black font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 sm:gap-4 hover:scale-[1.02] transition-all group shadow-xl"
        >
          <svg className="w-5 h-5 group-hover:rotate-12 transition-transform" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Google Login
        </button>

        <p className="text-center mt-6 sm:mt-8 text-muted font-bold text-[9px] sm:text-[10px] uppercase tracking-widest">
          New to the ecosystem? <Link href="/signup" className="text-primary hover:underline ml-2">Create Account</Link>
        </p>

        {/* Professional Loading State */}
        {loading && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 rounded-[28px] sm:rounded-[40px] lg:rounded-[48px]">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
    </div>
  );
}
