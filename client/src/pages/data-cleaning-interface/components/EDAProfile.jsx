import React from 'react';
import { motion } from 'framer-motion';

const EDAProfile = ({ profile }) => {
  if (!profile) return null;
  const topMissing = Object.entries(profile.missing_counts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Calculate metrics
  const rows = profile.rows || 0;
  const columns = profile.columns || 0;
  const totalCells = rows * columns;
  const duplicates = profile.duplicate_count || 0;
  const totalMissing = Object.values(profile.missing_counts || {}).reduce((a, b) => a + b, 0);
  const nullPercentage = totalCells > 0 ? ((totalMissing / totalCells) * 100).toFixed(2) : 0;
  const size = profile.size || totalCells;

  const containerVariants = {
    hidden: { opacity: 0, y: 12 },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.3,
        staggerChildren: 0.04,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { duration: 0.2 } },
  };

  // Stat card component
  const StatCard = ({ label, value, subtext, color = 'text-blue-400' }) => (
    <motion.div variants={itemVariants} className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/60 transition-all">
      <div className="text-xs text-slate-400 uppercase tracking-wide font-medium">{label}</div>
      <div className={`text-2xl font-bold mt-2 ${color}`}>{value}</div>
      {subtext && <div className="text-xs text-slate-500 mt-1">{subtext}</div>}
    </motion.div>
  );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Main Stats Grid */}
      <div className="bg-gradient-to-br from-slate-900/60 to-slate-900/40 border border-slate-700/50 rounded-xl p-6 backdrop-blur-sm">
        <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></span>
          Dataset Overview
        </h3>
        <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard label="Shape" value={`${rows}×${columns}`} subtext="rows × columns" color="text-cyan-400" />
          <StatCard label="Size" value={size.toLocaleString()} subtext="total cells" color="text-purple-400" />
          <StatCard label="Total Missing" value={totalMissing.toLocaleString()} subtext="null values" color="text-yellow-400" />
          <StatCard label="Null %" value={`${nullPercentage}%`} subtext="of total cells" color="text-orange-400" />
        </motion.div>
        
        <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="Duplicate Rows" value={duplicates.toLocaleString()} subtext="duplicates" color="text-rose-400" />
          <StatCard label="Rows" value={rows.toLocaleString()} color="text-emerald-400" />
          <StatCard label="Columns" value={columns} color="text-blue-400" />
        </motion.div>
      </div>

      {/* Missing & Data Types */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-slate-900/60 to-slate-900/40 border border-slate-700/50 rounded-xl p-6 backdrop-blur-sm">
          <h4 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></span>
            Top Missing Columns
          </h4>
          {topMissing.length === 0 ? (
            <div className="text-sm text-slate-400 flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
              No missing values detected
            </div>
          ) : (
            <ul className="space-y-2">
              {topMissing.map(([col, cnt]) => (
                <li key={col} className="flex items-center justify-between bg-slate-800/50 border border-slate-700/30 rounded-lg px-3 py-2 hover:bg-slate-800/70 hover:border-slate-600/50 transition-all">
                  <span className="truncate mr-4 text-sm text-slate-300">{col}</span>
                  <span className="text-yellow-400 font-semibold text-sm">{cnt}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-gradient-to-br from-slate-900/60 to-slate-900/40 border border-slate-700/50 rounded-xl p-6 backdrop-blur-sm">
          <h4 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full"></span>
            Data Types
          </h4>
          <ul className="space-y-2">
            {Object.entries(profile.dtypes || {}).map(([col, dt]) => (
              <li key={col} className="flex items-center justify-between bg-slate-800/50 border border-slate-700/30 rounded-lg px-3 py-2 hover:bg-slate-800/70 hover:border-slate-600/50 transition-all">
                <span className="truncate mr-4 text-sm text-slate-300">{col}</span>
                <span className="text-blue-400 text-xs font-medium bg-slate-900/50 px-2 py-1 rounded">{dt}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default EDAProfile;
