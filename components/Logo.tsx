import { HiOutlineFire } from "react-icons/hi";
import { useRouter } from "next/navigation";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  clickable?: boolean;
}

export default function Logo({ className = "", size = "md", showText = true, clickable = true }: LogoProps) {
  const router = useRouter();
  const sizeMap = {
    sm: {
      container: "w-8 h-8 rounded-lg",
      icon: "w-4 h-4",
      text: "text-lg",
      gap: "gap-2"
    },
    md: {
      container: "w-10 h-10 rounded-xl",
      icon: "w-5 h-5",
      text: "text-xl",
      gap: "gap-2.5"
    },
    lg: {
      container: "w-12 h-12 rounded-2xl",
      icon: "w-6 h-6",
      text: "text-3xl",
      gap: "gap-3"
    },
    xl: {
      container: "w-16 h-16 rounded-[1.5rem]",
      icon: "w-8 h-8",
      text: "text-5xl",
      gap: "gap-4"
    }
  };

  const s = sizeMap[size];

  return (
    <div 
      onClick={() => clickable && router.push("/")}
      className={`flex items-center ${s.gap} ${clickable ? "cursor-pointer" : ""} ${className}`}
    >
      <div 
        className={`flex items-center justify-center bg-gradient-to-br from-primary to-secondary text-white shadow-[0_0_20px_rgba(255,77,109,0.4)] shrink-0 ${s.container} ${clickable ? "transition-transform hover:scale-110" : ""}`}
      >
        <HiOutlineFire className={s.icon} />
      </div>
      {showText && (
        <span 
          className={`font-bold tracking-tight bg-gradient-to-r from-primary to-[#ff6f8a] bg-clip-text text-transparent ${s.text} ${clickable ? "transition-opacity hover:opacity-80" : ""}`}
        >
          Flaree
        </span>
      )}
    </div>
  );
}
