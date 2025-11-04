import React from 'react';
import { motion } from 'framer-motion';

/**
 * ThreeDCharacter
 * - Renders a 3D-style character/illustration image with glow and tilt
 * - If no src is provided, uses VITE_3D_CHAR_URL; if still missing, shows a decorative fallback
 */
const ThreeDCharacter = ({ src, size = 320, className = '' }) => {
  const envSrc = (import.meta?.env?.VITE_3D_CHAR_URL || '').trim();
  const imageSrc = src || envSrc || '';

  return (
    <div
      className={`relative select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Background glow */}
      <div className="absolute -inset-6 rounded-3xl bg-gradient-to-br from-cyan-500/15 via-blue-500/10 to-purple-500/15 blur-2xl" />

      {imageSrc ? (
        <motion.img
          src={imageSrc}
          alt="3D character"
          className="relative z-10 w-full h-full object-contain drop-shadow-[0_10px_30px_rgba(6,182,212,0.35)]"
          initial={{ rotateX: 0, rotateY: 0, scale: 0.96, opacity: 0 }}
          animate={{ rotateX: 6, rotateY: -8, scale: 1, opacity: 1 }}
          whileHover={{ rotateX: 0, rotateY: 0, scale: 1.02 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18, mass: 0.8 }}
          draggable={false}
        />
      ) : (
        // Fallback decorative 3D tile if no image URL is configured
        <motion.div
          className="relative z-10 w-full h-full rounded-2xl bg-gradient-to-br from-cyan-500/30 via-blue-500/30 to-purple-500/30 border border-cyan-400/30"
          initial={{ rotateX: 0, rotateY: 0, scale: 0.92, opacity: 0 }}
          animate={{ rotateX: 12, rotateY: -10, scale: 1, opacity: 1 }}
          whileHover={{ rotateX: 0, rotateY: 0, scale: 1.03 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18, mass: 0.8 }}
        >
          <div className="absolute inset-0 rounded-2xl backdrop-blur-[2px]" />
          <div className="absolute bottom-4 left-4 right-4 p-3 rounded-xl bg-black/30 border border-white/10">
            <div className="text-left">
              <div className="text-xs uppercase tracking-widest text-cyan-300/80">AI Analytics</div>
              <div className="text-sm text-white/90">Add a 3D character via VITE_3D_CHAR_URL</div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default ThreeDCharacter;
