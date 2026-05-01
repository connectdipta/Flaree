"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { useSession } from "next-auth/react";
import { auth } from "@/lib/firebase";

export interface DbUser {
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
  photos?: string[];
  [key: string]: any;
}

interface AuthContextType {
  user: FirebaseUser | null;
  dbUser: DbUser | null;
  token: string | null;
  loading: boolean;
  refreshDbUser: () => Promise<void>;
  setDbUser: (user: DbUser) => void;
  getAuthHeaders: () => Record<string, string>;
}

type Identity = {
  uid?: string | null;
  email?: string | null;
  name?: string | null;
  image?: string | null;
  fallbackUser?: FirebaseUser | null;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbUser: null,
  token: null,
  loading: true,
  refreshDbUser: async () => {},
  setDbUser: () => {},
  getAuthHeaders: () => ({}),
});

const createSyntheticUser = ({ uid, email, name, image }: Identity): FirebaseUser => ({
  uid: uid || email || "",
  email: email || null,
  displayName: name || null,
  photoURL: image || null,
  emailVerified: true,
  isAnonymous: false,
  phoneNumber: null,
  metadata: {
    creationTime: "",
    lastSignInTime: "",
  },
  providerData: [],
  providerId: "nextauth",
  refreshToken: "",
  tenantId: null,
  delete: async () => {},
  getIdToken: async () => "",
  getIdTokenResult: async () => ({
    authTime: "",
    claims: {},
    expirationTime: "",
    issuedAtTime: "",
    signInProvider: null,
    signInSecondFactor: null,
    token: "",
  } as unknown as import("firebase/auth").IdTokenResult),
  reload: async () => {},
  toJSON: () => ({}),
} as unknown as FirebaseUser);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { data: session, status } = useSession();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  const clearSessionState = useCallback(() => {
    setUser(null);
    setDbUser(null);
    setToken(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("flaree_token");
    }
  }, []);

  const syncIdentity = useCallback(async (identity: Identity) => {
    const uid = identity.uid?.trim() || "";
    const email = identity.email?.trim() || "";

    if (!uid && !email) {
      clearSessionState();
      return;
    }

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await fetch(`${origin}/api/auth-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firebaseUid: uid || undefined, email: email || undefined }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        setDbUser(data.user);
        setToken(data.token || null);
        if (typeof window !== "undefined") {
          if (data.token) {
            localStorage.setItem("flaree_token", data.token);
          } else {
            localStorage.removeItem("flaree_token");
          }
        }

        const sourceUser = identity.fallbackUser || createSyntheticUser({
          uid: data.user.firebaseUid || uid,
          email: data.user.email || email,
          name: data.user.name || identity.name || null,
          image: data.user.photos?.[0] || identity.image || null,
        });

        setUser(sourceUser);
        return;
      }

      setDbUser(null);
      setToken(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("flaree_token");
      }
      setUser(identity.fallbackUser || createSyntheticUser({ uid, email, name: identity.name, image: identity.image }));
    } catch (error) {
      console.error("AuthContext sync error:", error);
      clearSessionState();
    }
  }, [clearSessionState]);

  const refreshDbUser = useCallback(async () => {
    if (user) {
      await syncIdentity({
        uid: user.uid,
        email: user.email,
        name: user.displayName,
        image: user.photoURL,
        fallbackUser: user,
      });
      return;
    }

    if (status === "authenticated" && session?.user) {
      await syncIdentity({
        uid: session.user.id,
        email: session.user.email,
        name: session.user.name,
        image: session.user.image,
      });
    }
  }, [session, status, syncIdentity, user]);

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
      setFirebaseReady(true);

      if (firebaseUser) {
        await syncIdentity({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName,
          image: firebaseUser.photoURL,
          fallbackUser: firebaseUser,
        });
        return;
      }

      if (status !== "authenticated") {
        clearSessionState();
      }
    });

    return () => unsubscribe();
  }, [clearSessionState, status, syncIdentity]);

  useEffect(() => {
    if (status === "loading") return;

    queueMicrotask(() => setSessionReady(true));

    if (status === "authenticated" && session?.user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void syncIdentity({
        uid: session.user.id,
        email: session.user.email,
        name: session.user.name,
        image: session.user.image,
      });
      return;
    }

    if (status === "unauthenticated" && !auth.currentUser) {
      clearSessionState();
    }
  }, [clearSessionState, session, status, syncIdentity]);

  useEffect(() => {
    if (!user || !dbUser) return;

    const reportActivity = async () => {
      try {
        const headers = getAuthHeaders();
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        fetch(`${origin}/api/user/heartbeat`, {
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
  }, [dbUser, getAuthHeaders, user]);

  const loading = useMemo(() => !(firebaseReady && sessionReady), [firebaseReady, sessionReady]);

  return (
    <AuthContext.Provider value={{ user, dbUser, token, loading, refreshDbUser, setDbUser, getAuthHeaders }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);