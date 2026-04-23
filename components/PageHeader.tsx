"use client";

import { motion } from "framer-motion";
import Logo from "./Logo";

interface PageHeaderProps {
  title: string;
  description: string;
}

export default function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <motion.header 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full pb-4 px-4 sm:px-8 flex flex-col items-start gap-1 z-20"
    >
      <div className="lg:hidden mb-4">
        <Logo size="sm" />
      </div>
      <div className="flex items-baseline gap-4">
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tighter font-cormorant">
          {title}
        </h1>
        <div className="h-1 w-12 bg-primary rounded-full mt-2 hidden sm:block" />
      </div>
      <p className="text-muted font-bold text-[10px] sm:text-xs uppercase tracking-[0.3em] ml-1 opacity-60">
        {description}
      </p>
    </motion.header>
  );
}
