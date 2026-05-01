import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";

const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";

export const authConfig = {
  pages: {
    signIn: "/login",
    newUser: "/signup",
  },
  providers: [
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  callbacks: {
    async signIn() {
        return true;
    },

    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        token.uid = account.providerAccountId;
        token.provider = account.provider;
      }

      if (user) {
        token.uid = user.id || token.uid;
        token.email = user.email || token.email;
        token.name = user.name || token.name;
        token.picture = user.image || token.picture;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.uid || token.sub || session.user.email || "") as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback-secret-for-development-only-do-not-use-in-prod-if-possible",
} satisfies NextAuthOptions;
