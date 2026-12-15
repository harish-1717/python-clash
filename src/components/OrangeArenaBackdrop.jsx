import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EMBERS = [
  { id: 1, left: '10%', top: '78%', size: 3, delay: 0, duration: 7 },
  { id: 2, left: '24%', top: '84%', size: 4, delay: 1.1, duration: 8.5 },
  { id: 3, left: '41%', top: '88%', size: 3, delay: 0.4, duration: 7.5 },
  { id: 4, left: '62%', top: '82%', size: 4, delay: 1.7, duration: 9 },
  { id: 5, left: '78%', top: '86%', size: 3, delay: 0.9, duration: 8 },
  { id: 6, left: '91%', top: '79%', size: 3, delay: 2.2, duration: 7.2 },
];

export default function OrangeArenaBackdrop() {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 bg-[#050608]"
    >
      {/* Subtle architectural grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Top warm orange-amber spotlight (secondary accent gradient) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={
          prefersReduced
            ? { opacity: 0.45 }
            : {
                opacity: [0.35, 0.55, 0.35],
                scale: [1, 1.06, 1],
              }
        }
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-48 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255,140,66,0.22) 0%, rgba(255,183,3,0.12) 45%, transparent 72%)',
        }}
      />

      {/* Bottom subtle ambient glow */}
      <div
        className="absolute -bottom-56 right-1/4 w-[520px] h-[340px] rounded-full blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(249,115,22,0.12) 0%, transparent 70%)',
        }}
      />

      {/* Subtle rising embers */}
      {!prefersReduced &&
        EMBERS.map((e) => (
          <motion.span
            key={e.id}
            style={{
              left: e.left,
              top: e.top,
              width: e.size,
              height: e.size,
              backgroundColor: '#FFB703',
            }}
            animate={{
              y: [0, -140],
              opacity: [0, 0.65, 0],
            }}
            transition={{
              duration: e.duration,
              delay: e.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            className="absolute rounded-full"
          />
        ))}
    </div>
  );
}
