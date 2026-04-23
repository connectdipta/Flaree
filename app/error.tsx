"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import errorAnimation from "../public/Error 404.json";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0f0f14] flex flex-col items-center justify-center p-6">
      <div className="spark-layer" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 max-w-md w-full"
      >
        {/* Lottie Animation */}
        <div className="w-full h-64 mb-8">
          <Lottie
            animationData={errorAnimation}
            loop
            autoplay
            className="w-full h-full"
          />
        </div>

        {/* Content */}
        <div className="text-center">
          <h1 className="text-5xl font-bold text-white mb-4 tracking-tight">
            Oops! Something went wrong
          </h1>
          <p className="text-white/60 text-lg mb-8">
            {error.message || "An unexpected error occurred. Please try again."}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col gap-4 sm:flex-row">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={reset}
              className="flex-1 py-3 px-6 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold hover:shadow-lg hover:shadow-primary/40 transition-all"
            >
              Try Again
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.push("/")}
              className="flex-1 py-3 px-6 rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all"
            >
              Go Home
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
