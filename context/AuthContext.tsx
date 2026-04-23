"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "../lib/firebase";

interface AuthContextType {
  user: FirebaseUser | null;
  dbUser: any | null;
  token: string | null;
  loading: boolean;
  refreshDbUser: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbUser: null,
  token: null,
  loading: true,
  refreshDbUser: async () => {},
  getAuthHeaders: () => ({}),
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTokenAndUser = async (firebaseUser: FirebaseUser) => {
    try {
      // First try to get JWT token
      const tokenRes = await fetch("/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firebaseUid: firebaseUser.uid,
          email: firebaseUser.email,
        }),
      });

      if (tokenRes.ok) {
        const tokenData = await tokenRes.json();
        setToken(tokenData.token);
        setDbUser(tokenData.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("flaree_token", tokenData.token);
        }
        return;
      }

      // Common case for brand-new Firebase users: not yet present in MongoDB.
      if (tokenRes.status === 404) {
        setDbUser(null);
        setToken(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("flaree_token");
        }
        return;
      }

      // Fallback: user might not exist in DB yet (new signup)
      const res = await fetch(`/api/user/${firebaseUser.uid}`);
      if (res.ok) {
        const data = await res.json();
        setDbUser(data.user);
      } else {
        setDbUser(null);
      }
    } catch (err) {
      console.error("AuthContext fetch error:", err);
      setDbUser(null);
    }
  };

  const refreshDbUser = useCallback(async () => {
    if (user) await fetchTokenAndUser(user);
  }, [user]);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const storedToken = token || (typeof window !== "undefined" ? localStorage.getItem("flaree_token") : null);
    if (storedToken) {
      return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${storedToken}`,
      };
    }
    return { "Content-Type": "application/json" };
  }, [token]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchTokenAndUser(firebaseUser);
      } else {
        setDbUser(null);
        setToken(null);
        if (typeof window !== "undefined") {
          localStorage.removeItem("flaree_token");
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !dbUser) return;

    const reportActivity = async () => {
      try {
        const headers = getAuthHeaders();
        fetch("/api/user/heartbeat", {
          method: "POST",
          headers,
          body: JSON.stringify({ uid: user.uid }),
        });
      } catch {
        // Silent
      }
    };

    reportActivity();
    const interval = setInterval(reportActivity, 30000);
    return () => clearInterval(interval);
  }, [user, dbUser, getAuthHeaders]);

  return (
    <AuthContext.Provider value={{ user, dbUser, token, loading, refreshDbUser, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
