import { useEffect, useState } from "react";
import { zonedToUtc } from "@/lib/rules";

export function useCountdown(local: string, tz: string) {
  const target = zonedToUtc(local, tz).getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const d = Math.max(0, target - now);
  return { done: d === 0, days: Math.floor(d / 864e5), hours: Math.floor(d / 36e5) % 24, minutes: Math.floor(d / 6e4) % 60, seconds: Math.floor(d / 1e3) % 60 };
}
