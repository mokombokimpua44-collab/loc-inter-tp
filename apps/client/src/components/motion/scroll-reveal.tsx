"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = HTMLMotionProps<"div"> & {
  children: React.ReactNode;
  delay?: number;
  /** Légère translation verticale */
  y?: number;
};

/**
 * Apparition au scroll (haut / bas) — respecte prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 18,
  ...rest
}: Props) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn(className)}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px 0px -10% 0px" }}
      transition={{
        duration: reduce ? 0 : 0.45,
        delay: reduce ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
