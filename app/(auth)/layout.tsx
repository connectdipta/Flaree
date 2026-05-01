"use client";

import Lottie from "lottie-react";
import animationData from "@/public/Dating app Lottie JSON animation.json";
import Logo from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flaree-app min-h-screen grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-[1.1fr_0.9fr] bg-[#0f0f14] relative overflow-x-hidden">
      <div className="spark-layer" aria-hidden="true" />

      {/* Main Content Area */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-start lg:justify-center px-0 sm:px-6 lg:px-12 pt-4 sm:pt-6 lg:pt-0 pb-4 sm:pb-6 lg:pb-0 overflow-hidden">
        <div className="w-full max-w-md sm:max-w-lg lg:max-w-xl animate-view-in py-0">
          {children}
        </div>
      </div>

      {/* Right Side - Premium Lottie Animation Side */}
      <div className="hidden lg:flex sticky top-0 h-screen justify-center items-center bg-[linear-gradient(135deg,rgba(255,77,109,0.05),rgba(108,99,255,0.05))] border-l border-white/5 overflow-hidden">
        <div className="relative w-full h-full flex items-center justify-center">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,77,109,0.1),transparent_70%)]" />
          <Lottie
            animationData={animationData}
            loop={true}
            autoplay={true}
            style={{ width: "90%", maxWidth: "650px" }}
            className="drop-shadow-[0_0_80px_rgba(255,77,109,0.15)] relative z-10"
          />
        </div>
      </div>
    </div>
  );
}
