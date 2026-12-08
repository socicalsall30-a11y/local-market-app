"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Countdown for the "Resend OTP" button (30 seconds by default).
export function useCountdown(defaultSeconds = 30) {
  const [left, setLeft] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const start = useCallback(
    (from: number = defaultSeconds) => {
      if (timer.current) clearInterval(timer.current);
      setLeft(from);
      timer.current = setInterval(() => {
        setLeft((p) => {
          if (p <= 1) {
            if (timer.current) clearInterval(timer.current);
            timer.current = null;
            return 0;
          }
          return p - 1;
        });
      }, 1000);
    },
    [defaultSeconds]
  );

  useEffect(() => clear, []);

  return { left, start, running: left > 0 };
}
