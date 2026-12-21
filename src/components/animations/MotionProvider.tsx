"use client";

import React from "react";
import { MotionConfig } from "framer-motion";

/**
 * Respeita a preferência "Reduzir movimento" do sistema operacional em todas as animações framer-motion.
 */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
