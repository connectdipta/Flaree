import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";

export function useHeartbeat() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const reportActivity = async () => {
      try {
        await fetch("/api/user/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid: user.uid }),
        });
      } catch (err) {
        console.error("Heartbeat error:", err);
      }
    };

    // Initial report
    reportActivity();

    // Report every 30 seconds
    const interval = setInterval(reportActivity, 30000);

    return () => clearInterval(interval);
  }, [user]);
}
