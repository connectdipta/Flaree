import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export const authOptions = authConfig;
export default NextAuth(authConfig);
