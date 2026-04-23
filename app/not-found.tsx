"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import errorAnimation from "../public/Error 404.json";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false });

export default function NotFound() {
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
            404
          </h1>
          <p className="text-white/60 text-lg mb-2">Page Not Found</p>
          <p className="text-white/40 text-base mb-8">
            The page you're looking for doesn't exist or has been removed.
          </p>

          {/* Action Button */}
          <Link href="/">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-primary to-secondary text-white font-bold hover:shadow-lg hover:shadow-primary/40 transition-all"
            >
              Back to Discover
            </motion.button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
