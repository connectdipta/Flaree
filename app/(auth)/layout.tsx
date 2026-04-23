"use client";

import Lottie from "lottie-react";
import animationData from "../../public/Dating app Lottie JSON animation.json";
import Link from "next/link";
import Logo from "../../components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flaree-app min-h-screen grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-[1.2fr_0.8fr] bg-[#0f0f14] relative overflow-x-hidden">
      <div className="spark-layer" aria-hidden="true" />

      {/* Main Content Area */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12 xl:p-16">

        {/* The Form Content (Login / Signup) */}
        <div className="w-full max-w-xs sm:max-w-sm lg:max-w-md animate-view-in">
          {children}
        </div>
      </div>

      {/* Right Side - Static Layout & Static Lottie Animation */}
      <div className="hidden lg:flex sticky top-0 justify-center items-center bg-[linear-gradient(135deg,rgba(255,77,109,0.08),rgba(108,99,255,0.08))] border-l border-white/10 overflow-hidden">
        <Lottie
          animationData={animationData}
          loop={true}
          autoplay={true}
          style={{ width: "85%", maxWidth: "580px" }}
          className="drop-shadow-[0_0_50px_rgba(255,77,109,0.2)]"
        />
      </div>
    </div>
  );
}
