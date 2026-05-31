"use client";

import { motion, useReducedMotion } from "framer-motion";

export function CatalogueHeroMotion({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 340,
        damping: 30,
      }}
    >
      {children}
    </motion.div>
  );
}
