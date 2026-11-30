"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageTransition({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressBar() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  if (reducedMotion) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 right-0 left-0 z-50 h-0.5 origin-left bg-linear-to-r from-electric-cyan via-electric-blue to-electric-cyan"
    />
  );
}

export function KineticHeadline({
  text,
  accentText,
  className,
}: {
  text: string;
  accentText?: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const words = text.split(" ");
  const accentWords = accentText ? accentText.split(" ") : [];

  if (reducedMotion) {
    return (
      <h1 className={className}>
        {text}
        {accentText ? (
          <>
            {" "}
            <span className="rp-gradient-text">{accentText}</span>
          </>
        ) : null}
      </h1>
    );
  }

  return (
    <h1
      aria-label={accentText ? `${text} ${accentText}` : text}
      className={className}
    >
      <span aria-hidden="true" className="inline">
        {words.map((word, idx) => (
          <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: "100%", rotateX: -28 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.08 + idx * 0.055,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
            </motion.span>
            {idx < words.length - 1 || accentWords.length > 0 ? "\u00A0" : ""}
          </span>
        ))}
        {accentWords.map((word, idx) => (
          <span key={`accent-${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="rp-gradient-text inline-block"
              initial={{ opacity: 0, y: "100%", rotateX: -28 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.08 + (words.length + idx) * 0.055,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {word}
            </motion.span>
            {idx < accentWords.length - 1 ? "\u00A0" : ""}
          </span>
        ))}
      </span>
    </h1>
  );
}

export function RevealOnScroll({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({
  children,
  className,
  onScroll = false,
}: {
  children: ReactNode;
  className?: string;
  onScroll?: boolean;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      {...(onScroll
        ? { whileInView: "visible", viewport: { once: true, amount: 0.12 } }
        : { animate: "visible" })}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.06,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.98 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { type: "spring", stiffness: 320, damping: 26 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveSurface({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}

export function SpotlightCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--rp-mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--rp-my", `${e.clientY - rect.top}px`);
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn("rp-spotlight-card", className)}
    >
      {children}
    </div>
  );
}

export function CountUpNumber({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: "some" });
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reducedMotion || value === 0) {
      setDisplay(value);
      return;
    }
    if (!isInView) return;
    setDisplay(0);
    motionVal.set(0);
    const controls = animate(motionVal, value, {
      duration: 0.75,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
      onComplete: () => setDisplay(value),
    });
    const fallbackTimer = window.setTimeout(() => setDisplay(value), 900);
    return () => {
      controls.stop();
      window.clearTimeout(fallbackTimer);
    };
  }, [isInView, motionVal, reducedMotion, value]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {reducedMotion ? value : display}
      {suffix}
    </span>
  );
}

export function AnimatedLineDraw({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <div aria-hidden="true" className={className} />;
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={cn("origin-left", className)}
    />
  );
}

export function ParallaxHeroMedia({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.03, 1.12]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={containerRef} className={cn("overflow-hidden", className)}>
      <motion.div style={{ y, scale }} className="h-full w-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}
