import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps extends HTMLMotionProps<'div'> {
  delay?: number;
  y?: number;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  y = 18,
  className,
  ...rest
}) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.5, delay, ease: EASE_OUT_EXPO }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

export const StaggerGrid: React.FC<HTMLMotionProps<'div'> & { stagger?: number }> = ({
  children,
  stagger = 0.045,
  className,
  ...rest
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.1 }}
    variants={{
      hidden: {},
      visible: { transition: { staggerChildren: stagger } },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className,
  ...rest
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 16 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, ease: EASE_OUT_EXPO },
      },
    }}
    className={className}
    {...rest}
  >
    {children}
  </motion.div>
);
