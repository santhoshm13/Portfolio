import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export const CustomCursor: React.FC = () => {
  const shouldReduceMotion = useReducedMotion();
  const [mousePosition, setMousePosition] = useState({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only enable on devices that have a pointer (mouse)
    if (window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    let pointer: { x: number; y: number } | null = null;

    const showCursor = () => {
      if (!pointer) return;
      const target = document.elementFromPoint(pointer.x, pointer.y);
      setIsHovered(Boolean(target?.closest('a, button, [role="button"], .cursor-pointer')));
      setIsVisible(true);
    };

    const trackMouse = (event: MouseEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      setMousePosition(pointer);
      showCursor();
    };

    const hideWhileTyping = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable="true"]')) {
        setIsVisible(false);
      }
    };

    const leave = () => {
      pointer = null;
      setIsVisible(false);
    };

    window.addEventListener('mousemove', trackMouse);
    window.addEventListener('mousedown', trackMouse);
    window.addEventListener('wheel', trackMouse, { passive: true });
    window.addEventListener('scroll', showCursor, { capture: true, passive: true });
    document.addEventListener('input', hideWhileTyping);
    document.addEventListener('mouseleave', leave);

    return () => {
      window.removeEventListener('mousemove', trackMouse);
      window.removeEventListener('mousedown', trackMouse);
      window.removeEventListener('wheel', trackMouse);
      window.removeEventListener('scroll', showCursor, true);
      document.removeEventListener('input', hideWhileTyping);
      document.removeEventListener('mouseleave', leave);
    };
  }, []);

  if (shouldReduceMotion || !isVisible) {
    return null;
  }

  return (
    <>
      {/* Center dot */}
      <motion.div
        aria-hidden="true"
        className="cursor-decoration fixed top-0 left-0 w-2 h-2 bg-[#D7E2EA] rounded-full pointer-events-none z-[9999] mix-blend-difference hidden md:block"
        animate={{
          x: mousePosition.x - 4,
          y: mousePosition.y - 4,
          scale: isHovered ? 0 : 1,
        }}
        transition={{ type: 'spring', stiffness: 800, damping: 35 }}
      />
      {/* Outer follow circle */}
      <motion.div
        aria-hidden="true"
        className="cursor-decoration fixed top-0 left-0 rounded-full pointer-events-none z-[9998] border border-[#D7E2EA]/60 hidden md:block"
        animate={{
          x: mousePosition.x - (isHovered ? 24 : 14),
          y: mousePosition.y - (isHovered ? 24 : 14),
          width: isHovered ? 48 : 28,
          height: isHovered ? 48 : 28,
          backgroundColor: isHovered ? 'rgba(215, 226, 234, 0.15)' : 'rgba(215, 226, 234, 0)',
          borderColor: isHovered ? 'rgba(215, 226, 234, 0.9)' : 'rgba(215, 226, 234, 0.4)',
        }}
        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      />
    </>
  );
};
