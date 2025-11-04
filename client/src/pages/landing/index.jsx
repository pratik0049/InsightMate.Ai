import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../../components/AppIcon';

// Project Logo Component
const ProjectLogo = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  return (
    <motion.div
      whileHover={{ scale: 1.1, rotate: 5 }}
      whileTap={{ scale: 0.95 }}
      className={`${sizeClasses[size]} bg-gradient-to-br from-cyan-500 via-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-2xl shadow-cyan-500/50 relative overflow-hidden`}
    >
      {/* Animated gradient background */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 opacity-0"
      />
      {/* Icon */}
      <motion.div
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="relative z-10"
      >
        <Icon name="Brain" size={size === 'sm' ? 14 : size === 'md' ? 20 : size === 'lg' ? 32 : 48} color="white" />
      </motion.div>
    </motion.div>
  );
};

const Landing = () => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [activeFeature, setActiveFeature] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Typewriter subtitle in hero
  const phrases = useMemo(() => [
    'AI Data Cleaning',
    'No‑Code Analytics',
    'Insights in Minutes'
  ], []);
  const [typedText, setTypedText] = useState('');
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Animated stats
  const statsTargets = useMemo(() => ([
    { label: 'Data Teams', value: 1200 },
    { label: 'Files Cleaned', value: 48000 },
    { label: 'Models Built', value: 3200 },
    { label: 'Reports Generated', value: 91000 },
  ]), []);
  const [stats, setStats] = useState(statsTargets.map(() => 0));

  const typedTimerRef = useRef(null);
  const statsStartedRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Typewriter effect
  useEffect(() => {
    const current = phrases[phraseIndex % phrases.length];
    const baseSpeed = 90;
    const delta = isDeleting ? baseSpeed / 2 : baseSpeed;

    typedTimerRef.current = setTimeout(() => {
      const nextText = isDeleting
        ? current.substring(0, typedText.length - 1)
        : current.substring(0, typedText.length + 1);
      setTypedText(nextText);

      if (!isDeleting && nextText === current) {
        // Pause, then start deleting
        setTimeout(() => setIsDeleting(true), 900);
      } else if (isDeleting && nextText === '') {
        setIsDeleting(false);
        setPhraseIndex((i) => (i + 1) % phrases.length);
      }
    }, delta);

    return () => clearTimeout(typedTimerRef.current);
  }, [typedText, isDeleting, phraseIndex, phrases]);

  // Animate stats when entering viewport
  useEffect(() => {
    const onScroll = () => {
      const statsEl = document.getElementById('stats');
      if (!statsEl || statsStartedRef.current) return;
      const rect = statsEl.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.85) {
        statsStartedRef.current = true;
        const duration = 1200;
        const startTime = performance.now();
        const animate = (now) => {
          const p = Math.min(1, (now - startTime) / duration);
          setStats(statsTargets.map((t) => Math.floor(t.value * p)));
          if (p < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    };
    window.addEventListener('scroll', onScroll);
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [statsTargets]);

  const features = [
    {
      icon: 'BarChart3',
      title: 'Smart Data Cleaning',
      description: 'AI-powered data quality improvements with instant insights',
      color: 'cyan'
    },
    {
      icon: 'Download',
      title: 'Download Cleaned Data',
      description: 'Export cleaned results instantly in CSV, Excel, or JSON',
      color: 'emerald'
    },
    {
      icon: 'MessageCircle',
      title: 'Intelligent Q&A',
      description: 'Ask questions about your data and get instant answers',
      color: 'pink'
    },
    {
      icon: 'FileText',
      title: 'Auto Reports',
      description: 'Generate professional reports with one click',
      color: 'emerald'
    },
    {
      icon: 'TrendingUp',
      title: 'Analytics Dashboard',
      description: 'Real-time visualization and predictive analytics',
      color: 'blue'
    },
    {
      icon: 'Zap',
      title: 'Lightning Fast',
      description: 'Process millions of rows in seconds',
      color: 'yellow'
    }
  ];

  const testimonials = [
    { name: 'Sarah Chen', role: 'Data Analyst', text: 'InsightMate saved us 20 hours per week on data cleaning!' },
    { name: 'Marcus Johnson', role: 'ML Engineer', text: 'The model building studio is incredibly intuitive and powerful.' },
    { name: 'Emma Rodriguez', role: 'Business Manager', text: 'Finally, non-technical team can work with data directly!' }
  ];

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Scroll progress bar */}
      <div
        className="fixed left-0 top-0 h-0.5 z-[60] bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500"
        style={{ width: `${Math.min(100, (scrollY / (document.body.scrollHeight - window.innerHeight)) * 100 || 0)}%` }}
      />
      {/* Animated background gradient orbs */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute top-20 left-10 w-96 h-96 bg-cyan-600 rounded-full opacity-10 blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-600 rounded-full opacity-10 blur-3xl animate-pulse" />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-blue-600 rounded-full opacity-5 blur-3xl" />
      </div>

      {/* Mouse follow glow */}
      <motion.div
        animate={{
          x: mousePosition.x - 128,
          y: mousePosition.y - 128
        }}
        transition={{ type: 'spring', stiffness: 200, damping: 30 }}
        className="fixed w-64 h-64 bg-cyan-500 rounded-full opacity-0 blur-3xl pointer-events-none -z-10 mix-blend-screen"
      />

      {/* Navigation */}
      <header className={`${scrollY > 10 
        ? 'fixed top-0 left-0 right-0 z-50 bg-black/70 border-b border-slate-800/60 shadow-[0_10px_30px_rgba(0,0,0,0.35)]' 
        : 'fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-black/80 via-black/60 to-transparent border-b border-slate-800/40'
      } backdrop-blur-xl transition-colors duration-300`}>
        <div className="max-w-7xl mx-auto px-4">
          <nav className="mt-2 flex items-center justify-between h-14 px-4 rounded-2xl border border-slate-800/60 bg-slate-950/40 backdrop-blur-xl shadow-[0_0_30px_rgba(34,211,238,0.08)]">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <ProjectLogo size="sm" />
            <div className="flex flex-col">
              <span className="text-lg font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent group-hover:from-cyan-300 group-hover:via-blue-300 group-hover:to-purple-300 transition-all">
                InsightMate
              </span>
              <span className="text-xs text-cyan-400/70 font-semibold">AI Analytics</span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center space-x-3">
            <motion.a 
              whileHover={{ y: -2 }}
              href="#features" 
              className="relative group px-3 py-1.5 rounded-xl text-slate-300 hover:text-white bg-slate-900/20 border border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900/40 transition-colors"
            >
              Features
              <span className="pointer-events-none absolute left-3 right-3 -bottom-[2px] h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.a>
            <motion.a 
              whileHover={{ y: -2 }}
              href="#how-it-works" 
              className="relative group px-3 py-1.5 rounded-xl text-slate-300 hover:text-white bg-slate-900/20 border border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900/40 transition-colors"
            >
              How It Works
              <span className="pointer-events-none absolute left-3 right-3 -bottom-[2px] h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.a>
            <motion.a 
              whileHover={{ y: -2 }}
              href="#contact" 
              className="relative group px-3 py-1.5 rounded-xl text-slate-300 hover:text-white bg-slate-900/20 border border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900/40 transition-colors"
            >
              Contact
              <span className="pointer-events-none absolute left-3 right-3 -bottom-[2px] h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </motion.a>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-slate-900/40 border border-slate-800 text-slate-300 hover:text-white hover:border-cyan-500/50 hover:bg-slate-900/60 transition-colors duration-300 shadow-sm"
            aria-label="Open menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/signin"
                className="px-5 py-2.5 rounded-xl bg-slate-900/40 backdrop-blur-md border border-slate-800 text-slate-200 hover:text-white hover:border-cyan-500/50 hover:bg-slate-900/60 transition-colors duration-300 shadow-sm hover:shadow-[0_0_30px_rgba(34,211,238,0.15)]"
              >
                Sign In
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/signup"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold transition-colors duration-300 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-400/30"
              >
                Register
              </Link>
            </motion.div>
          </div>
          </nav>
        </div>

        {/* Mobile sheet */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            >
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                className="absolute right-0 top-0 h-full w-72 bg-slate-950 border-l border-slate-800 p-6 flex flex-col gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <ProjectLogo size="sm" />
                    <span className="font-semibold">InsightMate</span>
                  </div>
                  <button onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-slate-800">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
                <a href="#features" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-900 text-slate-300">Features</a>
                <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-900 text-slate-300">How It Works</a>
                <a href="#contact" onClick={() => setMobileOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-900 text-slate-300">Contact</a>
                <div className="mt-2 border-t border-slate-800 pt-4 flex gap-2">
                  <Link
                    to="/signin"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800 text-slate-200 hover:text-white hover:border-cyan-500/50 hover:bg-slate-900/70 transition-colors duration-300 text-center"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white transition-colors duration-300 text-center shadow-md shadow-cyan-500/20"
                  >
                    Register
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
  </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        {/* Hero background image (photo1.jpg) */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="/assets/images/photo1.jpg"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover opacity-25"
            onError={(e) => { e.currentTarget.src = '/assets/images/no_image.png'; }}
          />
          {/* Dark overlay for readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70" />
        </div>

  <div className="relative z-10 max-w-6xl mx-auto px-6 text-center md:pr-[420px] lg:pr-[480px]">
          

          {/* Main Headline with background image frame */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
          >
            <div className="relative inline-block">
              <h1 className="text-6xl md:text-7xl font-black mb-4 leading-tight">
                <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent">
                  InsightMate AI
                </span>
              </h1>
              <p className="text-2xl md:text-3xl font-bold mb-6">
                <span className="text-white/80">Your Intelligent </span>
                <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 bg-clip-text text-transparent">{typedText}</span>
                <span className="text-white/80"> Partner</span>
                <span className="ml-2 inline-block w-1.5 h-6 md:h-7 bg-cyan-300 align-middle animate-pulse" />
              </p>
            </div>
          </motion.div>

          {/* Project Description */}
          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-lg text-slate-300 mb-4 max-w-3xl mx-auto leading-relaxed"
          >
            Transform raw data into actionable insights with AI-powered analysis, automatic data cleaning, 
            intelligent , and real-time analytics—all without a single line of code.
          </motion.p>

          {/* Key Features Highlight */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4 mb-12"
          >
            {['🧠 AI-Powered', '⚡ Lightning Fast', '🎯 No Coding', '📊 Real-time'].map((badge, i) => (
              <motion.span
                key={i}
                whileHover={{ scale: 1.1 }}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 text-cyan-300 text-sm font-medium"
              >
                {badge}
              </motion.span>
            ))}
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/signup"
                className="px-8 py-4 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-bold text-lg transition shadow-2xl shadow-cyan-500/30"
              >
                Start Free Trial
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/signin"
                className="px-8 py-4 rounded-lg border-2 border-cyan-500/50 hover:border-cyan-400 text-cyan-400 hover:text-cyan-300 font-bold text-lg transition"
              >
                Sign In
              </Link>
            </motion.div>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="mt-20"
          >
            <svg className="w-6 h-6 mx-auto text-cyan-400 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </motion.div>
        </div>

  {/* Static image (top-right) with hover animation and glow */}
  <div className="hidden md:block absolute right-8 top-24 z-20 group">
    <motion.div
      initial={{ y: 0, rotate: 0, scale: 1 }}
      whileHover={{ y: -4, rotate: 1.5, scale: 1.04 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="relative"
    >
      {/* Soft glow */}
      <div className="absolute -inset-4 rounded-3xl bg-cyan-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <img
        src="/assets/images/human.jpg"
        alt="InsightMate user"
        className="w-[320px] lg:w-[360px] max-w-[40vw] rounded-2xl border-2 border-cyan-400/40 shadow-2xl shadow-cyan-500/30 object-cover ring-1 ring-cyan-300/10 group-hover:ring-cyan-300/30 transition-shadow duration-300"
        onError={(e) => { e.currentTarget.src = '/assets/images/no_image.png'; }}
      />
    </motion.div>
  </div>

  
      </section>

      

      {/* Features Section */}
      <section id="features" className="relative py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-20"
          >
            <h2 className="text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Powerful Features
              </span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Everything you need to work with data like a pro
            </p>
          </motion.div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -10, scale: 1.02 }}
                className="relative group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity blur-xl" />
                <div className="relative bg-slate-900/50 backdrop-blur-md border border-slate-800 group-hover:border-cyan-500/50 rounded-2xl p-8 transition-all">
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br from-${feature.color}-500/30 to-${feature.color}-600/30 flex items-center justify-center mb-4`}>
                    <Icon name={feature.icon} size={24} color={`#06b6d4`} />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative py-32 px-6 bg-gradient-to-b from-black via-slate-950 to-black">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-24"
          >
            <h2 className="text-5xl font-bold mb-6">
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                How InsightMate Works
              </span>
            </h2>
            <p className="text-xl text-slate-400 max-w-2xl mx-auto">
              Simple, intuitive, and powerful. Get insights in just 4 easy steps.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { 
                num: '01', 
                title: 'Upload Data', 
                desc: 'Import CSV, Excel, or JSON files instantly',
                icon: 'Upload',
                color: 'from-cyan-500 to-blue-500'
              },
              { 
                num: '02', 
                title: 'AI Analysis', 
                desc: 'Our AI analyzes data quality and patterns',
                icon: 'Brain',
                color: 'from-blue-500 to-purple-500'
              },
              { 
                num: '03', 
                title: 'Auto Clean', 
                desc: 'Apply intelligent cleaning suggestions',
                icon: 'Sparkles',
                color: 'from-purple-500 to-pink-500'
              },
              { 
                num: '04', 
                title: 'Get Insights', 
                desc: 'View dashboards and export reports',
                icon: 'TrendingUp',
                color: 'from-pink-500 to-cyan-500'
              }
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.15 }}
                whileHover={{ y: -8 }}
                className="relative group"
              >
                {/* Card */}
                <div className="bg-gradient-to-br from-slate-900/60 to-slate-950/60 backdrop-blur-md border border-slate-800 group-hover:border-cyan-500/50 rounded-2xl p-8 h-full transition-all duration-300">
                  {/* Step Number */}
                  <div className={`text-5xl font-black mb-4 bg-gradient-to-r ${step.color} bg-clip-text text-transparent opacity-20 group-hover:opacity-40 transition`}>
                    {step.num}
                  </div>

                  {/* Icon */}
                  <motion.div 
                    whileHover={{ scale: 1.2, rotate: 10 }}
                    className={`w-16 h-16 rounded-xl bg-gradient-to-br ${step.color} flex items-center justify-center mb-6 shadow-lg shadow-cyan-500/20`}
                  >
                    <Icon name={step.icon} size={32} color="white" />
                  </motion.div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold text-white mb-3">{step.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed mb-4">{step.desc}</p>

                  {/* Divider Line for desktop */}
                  {index < 3 && (
                    <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-gradient-to-r from-cyan-500/50 to-transparent" />
                  )}
                </div>

                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 via-blue-500/0 to-purple-500/0 group-hover:from-cyan-500/10 group-hover:to-purple-500/10 rounded-2xl blur-xl transition-all duration-300 -z-10" />
              </motion.div>
            ))}
          </div>

          {/* Bottom CTA */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="text-center mt-20"
          >
            <p className="text-slate-400 text-lg mb-6">Ready to transform your data?</p>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/signup"
                className="inline-block px-10 py-4 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-bold text-lg transition shadow-2xl shadow-cyan-500/30"
              >
                Get Started Now
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      

      {/* Stats band */}
      <section id="stats" className="py-16 px-6 bg-gradient-to-r from-slate-950 via-black to-slate-950 border-t border-b border-slate-800/40">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {statsTargets.map((s, i) => (
            <div key={s.label} className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/60">
              <div className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                {(() => {
                  const digits = String(s.value).replace('-', '').length;
                  const denom = Math.pow(10, Math.max(0, digits - 1));
                  const val = denom ? (stats[i] / denom) : stats[i];
                  return `${val.toFixed(1)}+`;
                })()}
              </div>
              <div className="mt-1 text-slate-400 text-sm">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative py-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.h3 initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} className="text-4xl font-bold mb-10">
            <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Loved by data teams</span>
          </motion.h3>
          <Carousel testimonials={testimonials} />
        </div>
      </section>

      

      {/* Contact Section */}
      <section id="contact" className="relative py-32 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="bg-gradient-to-br from-slate-900/80 via-slate-900/50 to-slate-950 backdrop-blur-xl border border-slate-800/60 rounded-3xl p-12 text-center relative overflow-hidden"
          >
            {/* Background glow */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl -z-10" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl -z-10" />

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl font-bold mb-6"
            >
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                Get In Touch
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-slate-400 text-lg mb-12 max-w-2xl mx-auto"
            >
              Have questions about InsightMate? Our support team is here to help you succeed with AI-powered analytics.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid md:grid-cols-3 gap-6 mb-12"
            >
              <motion.div
                whileHover={{ scale: 1.08, y: -5 }}
                className="bg-slate-800/40 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 hover:border-cyan-500/30 transition cursor-pointer group"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center group-hover:from-cyan-500/40 group-hover:to-blue-500/40 transition">
                    <Icon name="Mail" size={24} color="#06b6d4" />
                  </div>
                </div>
                <h4 className="text-white font-bold mt-4 mb-2">Email</h4>
                <p className="text-slate-400 text-sm">support@insightmate.ai</p>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.08, y: -5 }}
                className="bg-slate-800/40 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 hover:border-cyan-500/30 transition cursor-pointer group"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center group-hover:from-cyan-500/40 group-hover:to-blue-500/40 transition">
                    <Icon name="Phone" size={24} color="#06b6d4" />
                  </div>
                </div>
                <h4 className="text-white font-bold mt-4 mb-2">Phone</h4>
                <p className="text-slate-400 text-sm">+1 (555) 123-4567</p>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.08, y: -5 }}
                className="bg-slate-800/40 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50 hover:border-cyan-500/30 transition cursor-pointer group"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center group-hover:from-cyan-500/40 group-hover:to-blue-500/40 transition">
                    <Icon name="MapPin" size={24} color="#06b6d4" />
                  </div>
                </div>
                <h4 className="text-white font-bold mt-4 mb-2">Location</h4>
                <p className="text-slate-400 text-sm">Pune, Maharashtra</p>
              </motion.div>
            </motion.div>

            {/* Contact Form */}
            <motion.form
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="space-y-4 max-w-lg mx-auto"
              onSubmit={(e) => {
                e.preventDefault();
                alert('Thank you for reaching out! We will get back to you soon.');
              }}
            >
              <div className="grid md:grid-cols-2 gap-4">
                <motion.input
                  whileFocus={{ scale: 1.02 }}
                  type="text"
                  placeholder="Your Name"
                  className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition"
                />
                <motion.input
                  whileFocus={{ scale: 1.02 }}
                  type="email"
                  placeholder="Your Email"
                  className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition"
                />
              </div>
              <motion.textarea
                whileFocus={{ scale: 1.02 }}
                placeholder="Your Message"
                rows="5"
                className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition resize-none"
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                className="w-full px-8 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-bold transition shadow-lg shadow-cyan-500/20"
              >
                Send Message
              </motion.button>
            </motion.form>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/40 bg-gradient-to-t from-black via-slate-950 to-slate-900/50 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            {/* Brand Column */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <div className="flex items-center space-x-3 mb-4">
                <ProjectLogo size="sm" />
                <div>
                  <h3 className="text-white font-bold">InsightMate</h3>
                  <p className="text-xs text-cyan-400/70">AI Analytics</p>
                </div>
              </div>
              <p className="text-slate-400 text-sm">
                Transform your data into actionable insights with intelligent AI analytics.
              </p>
            </motion.div>

            {/* Product Links */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <h4 className="text-white font-bold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#features" className="hover:text-cyan-400 transition">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-cyan-400 transition">How It Works</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Pricing</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Security</a></li>
              </ul>
            </motion.div>

            {/* Company Links */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h4 className="text-white font-bold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="/" className="hover:text-cyan-400 transition">About</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Blog</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Careers</a></li>
                <li><a href="#contact" className="hover:text-cyan-400 transition">Contact</a></li>
              </ul>
            </motion.div>

            {/* Legal Links */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <h4 className="text-white font-bold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="/" className="hover:text-cyan-400 transition">Privacy Policy</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Terms of Service</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Cookies</a></li>
                <li><a href="/" className="hover:text-cyan-400 transition">Compliance</a></li>
              </ul>
            </motion.div>
          </div>

          {/* Bottom Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="border-t border-slate-800/40 pt-8 flex flex-col md:flex-row items-center justify-between text-slate-400 text-sm"
          >
            <p>&copy; 2025 InsightMate AI. All rights reserved. | Powered by cutting-edge AI technology</p>
            <div className="flex space-x-6 mt-6 md:mt-0">
              <a href="/" className="hover:text-cyan-400 transition">Twitter</a>
              <a href="/" className="hover:text-cyan-400 transition">LinkedIn</a>
              <a href="/" className="hover:text-cyan-400 transition">GitHub</a>
              <a href="/" className="hover:text-cyan-400 transition">Discord</a>
            </div>
          </motion.div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

// Lightweight testimonials carousel
const Carousel = ({ testimonials }) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % testimonials.length), 3500);
    return () => clearInterval(id);
  }, [testimonials.length]);
  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl bg-slate-900/50 border border-slate-800 rounded-2xl p-8"
        >
          <p className="text-slate-300 text-lg leading-relaxed">“{testimonials[index].text}”</p>
          <div className="mt-4 text-sm text-slate-500">— {testimonials[index].name}, {testimonials[index].role}</div>
        </motion.div>
      </AnimatePresence>
      <div className="mt-6 flex justify-center gap-2">
        {testimonials.map((_, i) => (
          <span key={i} className={`w-2 h-2 rounded-full ${i === index ? 'bg-cyan-400' : 'bg-slate-700'}`} />
        ))}
      </div>
    </div>
  );
};
