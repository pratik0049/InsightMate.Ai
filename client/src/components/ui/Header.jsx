import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Icon from '../AppIcon';
import api from '../../utils/axios';

const Header = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigationItems = [
    { path: '/data-cleaning-interface', label: 'Clean', icon: 'Sparkles' },
    { path: '/analytics-dashboard', label: 'Dashboard', icon: 'BarChart3' },
    { path: '/ai-q-a-interface', label: 'Q&A', icon: 'MessageCircle' },
    { path: '/report-generator', label: 'Report', icon: 'FileText' }
  ];

  const isActiveTab = (path) => location.pathname === path;

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleLogout = async () => {
    try {
      // Best-effort backend notification (stateless JWT)
      await api.post('/api/auth/logout');
    } catch (e) {
      // non-blocking
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/signin', { replace: true });
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-[1000] bg-gradient-to-br from-slate-950 via-black to-slate-950 border-b border-slate-800/60 shadow-2xl shadow-black/50 backdrop-blur-md">
        <div className="flex items-center justify-between h-16 px-6">
          {/* Logo */}
          <Link to="/data-cleaning-interface" className="flex items-center space-x-3 group">
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg shadow-lg shadow-cyan-500/50 group-hover:shadow-cyan-400/70 transition-shadow"
            >
              <Icon name="Zap" size={20} color="white" />
            </motion.div>
            <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent group-hover:from-cyan-300 group-hover:via-blue-300 group-hover:to-purple-300 transition-all">
              InsightMate AI
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navigationItems.map((item) => (
              <motion.div
                key={item.path}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  to={item.path}
                  className={`
                    relative flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300
                    ${isActiveTab(item.path)
                      ? 'text-cyan-300 bg-gradient-to-br from-cyan-900/40 to-blue-900/40 border border-cyan-600/60 shadow-lg shadow-cyan-500/30' 
                      : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/50 border border-transparent hover:border-cyan-600/30'
                    }
                  `}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                  {isActiveTab(item.path) && (
                    <motion.div 
                      layoutId="navbar-underline"
                      className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-6 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full" 
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              </motion.div>
            ))}
            {/* Logout Button */}
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="ml-2 relative flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 text-slate-300 hover:text-red-300 hover:bg-red-900/20 border border-transparent hover:border-red-600/40"
              title="Logout"
            >
              <Icon name="LogOut" size={16} />
              <span>Logout</span>
            </motion.button>
          </nav>

          {/* Mobile Menu Button */}
          <motion.button
            whileHover={{ scale: 1.05, rotate: 5 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleMobileMenu}
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-slate-800/50 hover:bg-slate-700/70 border border-slate-700/50 hover:border-cyan-600/40 text-cyan-400 transition-all"
          >
            <Icon name={isMobileMenuOpen ? 'X' : 'Menu'} size={20} />
          </motion.button>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="md:hidden absolute top-16 left-0 right-0 bg-gradient-to-b from-slate-900 to-black border-b border-slate-800/60 shadow-2xl shadow-black/50"
          >
            <nav className="px-6 py-4 space-y-2">
              {navigationItems.map((item) => (
                <motion.div
                  key={item.path}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`
                      flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all
                      ${isActiveTab(item.path)
                        ? 'text-cyan-300 bg-gradient-to-r from-cyan-900/40 to-blue-900/40 border border-cyan-600/60 shadow-lg shadow-cyan-500/20' 
                        : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/50 border border-transparent hover:border-cyan-600/30'
                      }
                    `}
                  >
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                  </Link>
                </motion.div>
              ))}
              {/* Mobile Logout */}
              <motion.div whileHover={{ x: 4 }} whileTap={{ scale: 0.95 }}>
                <button
                  onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}
                  className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-slate-300 hover:text-red-300 hover:bg-red-900/20 border border-transparent hover:border-red-600/40"
                >
                  <Icon name="LogOut" size={18} />
                  <span>Logout</span>
                </button>
              </motion.div>
            </nav>
          </motion.div>
        )}
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="md:hidden fixed inset-0 bg-black/40 z-[999] backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
};

export default Header;