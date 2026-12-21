"use client";

import confetti from "canvas-confetti";

export function firePurchaseConfetti() {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  confetti({
    particleCount: 90,
    spread: 70,
    origin: { y: 0.6 },
    colors: ["#2563eb", "#38bdf8", "#10b981", "#f59e0b"],
  });
}
