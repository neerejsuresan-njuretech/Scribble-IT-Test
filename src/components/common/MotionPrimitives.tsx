import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const ENTERPRISE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const FadeInView: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.22, delay, ease: ENTERPRISE_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

export const AnimatedPanel: React.FC<{
  children: React.ReactNode;
  panelKey: string;
  className?: string;
}> = ({ children, panelKey, className = '' }) => (
  <AnimatePresence mode="wait">
    <motion.div
      key={panelKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: ENTERPRISE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  </AnimatePresence>
);

export const StaggerList: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    initial="hidden"
    animate="visible"
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: 0.035,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 8 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.2, ease: ENTERPRISE_EASE },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);
