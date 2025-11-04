import React from 'react';
import { motion } from 'framer-motion';

// Modern floating image cluster for the landing hero (top-right)
// Uses images from public/assets/images to avoid bundler imports.
const HeroFloatingImages = ({
  images = [
    { src: '/assets/images/human.jpg', alt: 'Data expert', top: 0, right: 0, width: { base: 140, md: 180 }, rotate: -4, z: 30, delay: 0 },
    { src: '/assets/images/p2.jpg', alt: 'Analytics view', top: 96, right: 112, width: { base: 110, md: 140 }, rotate: 6, z: 20, delay: 0.3 },
    { src: '/assets/images/photo1.jpg', alt: 'Team collaboration', top: 184, right: 8, width: { base: 120, md: 150 }, rotate: -8, z: 10, delay: 0.6 },
  ],
  className = '',
}) => {
  return (
    <div
      className={`block absolute top-28 md:top-24 right-2 sm:right-6 md:right-8 pointer-events-none z-30 ${className}`}
      style={{ transform: 'scale(0.78)', transformOrigin: 'top right' }}
      aria-hidden
    >
      {/* Subtle background glow */}
      <motion.div
        className="absolute -top-10 -right-10 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl"
        animate={{ opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {images.map((img, i) => (
        <motion.img
          key={img.src}
          src={img.src}
          alt={img.alt || 'InsightMate visual'}
          loading="lazy"
          style={{
            position: 'absolute',
            top: img.top,
            right: img.right,
            width: img.width?.base || 140,
            zIndex: img.z || 1,
            borderRadius: 16,
            boxShadow: '0 20px 40px rgba(6,182,212,0.25)',
            transform: `rotate(${img.rotate || 0}deg)`,
          }}
          className="rounded-2xl ring-1 ring-white/10 shadow-2xl object-cover"
          animate={{ y: [0, -12, 0], x: [0, 8, 0] }}
          transition={{ duration: 4.2 + i * 0.6, delay: img.delay || 0, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ scale: 1.03 }}
          onError={(e) => { e.currentTarget.src = '/assets/images/no_image.png'; }}
          onLoad={(e) => {
            // Upgrade width on md+ for crisper layout
            const wMd = img.width?.md;
            if (!wMd) return;
            const mq = window.matchMedia('(min-width: 768px)');
            const apply = () => { e.currentTarget.style.width = mq.matches ? `${wMd}px` : `${img.width.base}px`; };
            apply();
            if (mq.addEventListener) mq.addEventListener('change', apply);
            else if (mq.addListener) mq.addListener(apply);
          }}
        />
      ))}
    </div>
  );
};

export default HeroFloatingImages;
