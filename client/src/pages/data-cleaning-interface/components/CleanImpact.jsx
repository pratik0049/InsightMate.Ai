import React from 'react';
import { motion } from 'framer-motion';

const StatCard = ({ label, before, after, unit = '', showPercentage = false }) => {
  const delta = (before ?? 0) - (after ?? 0);
  const good = delta > 0;
  const percentReduction = before > 0 ? ((delta / before) * 100).toFixed(1) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={`rounded-xl p-4 border transition-all ${good ? 'border-emerald-600/40 bg-gradient-to-br from-emerald-900/30 to-emerald-900/10 shadow-[0_0_15px_rgba(16,185,129,0.15)]' : 'border-slate-700/40 bg-slate-800/30'}`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="text-sm font-medium text-slate-300">{label}</div>
        {good && <div className="text-xs px-2 py-1 bg-emerald-500/25 text-emerald-300 rounded-full font-medium">Cleaned ✓</div>}
      </div>
      
      <div className="space-y-2">
        <div className="flex items-baseline gap-2">
          <div className="text-3xl font-bold text-emerald-400">{after?.toLocaleString?.() ?? after}</div>
          <div className="text-xs text-slate-500">{unit}</div>
        </div>

        {good && (
          <div className="space-y-1 pt-2 border-t border-emerald-600/20">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Removed:</span>
              <span className="text-emerald-300 font-semibold">{delta.toLocaleString()} {unit}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Reduction:</span>
              <span className="text-emerald-300 font-semibold">{percentReduction}%</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Before:</span>
              <span className="text-slate-500">{before?.toLocaleString?.() ?? before} {unit}</span>
            </div>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {good && (
        <div className="mt-3 h-2 bg-emerald-900/40 rounded-full overflow-hidden border border-emerald-600/20">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (delta / before) * 100)}%` }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-500"
          />
        </div>
      )}
    </motion.div>
  );
};

const CleanImpact = ({ beforeProfile, afterProfile }) => {
  if (!beforeProfile || !afterProfile) return null;

  const missingBefore = Object.values(beforeProfile.missing_counts || {}).reduce((a, b) => a + b, 0);
  const missingAfter = Object.values(afterProfile.missing_counts || {}).reduce((a, b) => a + b, 0);

  const beforeCells = (beforeProfile.rows || 0) * (beforeProfile.columns || 1);
  const afterCells = (afterProfile.rows || 0) * (afterProfile.columns || 1);

  const nullPercentBefore = beforeCells > 0 ? (missingBefore / beforeCells) * 100 : 0;
  const nullPercentAfter = afterCells > 0 ? (missingAfter / afterCells) * 100 : 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="mt-6 space-y-4"
    >
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-emerald-400 flex items-center gap-2">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          Cleaning Impact
        </h3>
        <p className="text-sm text-slate-400 mt-1">Before & After comparison</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Null Values" before={missingBefore} after={missingAfter} unit="values" />
        <StatCard label="Null %" before={nullPercentBefore.toFixed(2)} after={nullPercentAfter.toFixed(2)} unit="%" />
        <StatCard label="Duplicate Rows" before={beforeProfile.duplicate_count} after={afterProfile.duplicate_count} unit="rows" />
        <StatCard label="Total Rows" before={beforeProfile.rows} after={afterProfile.rows} unit="rows" />
      </div>

      {/* Quality improvement summary */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="mt-6 p-4 rounded-xl bg-gradient-to-r from-emerald-900/25 to-cyan-900/15 border border-emerald-600/30"
      >
        <div className="text-sm text-slate-300">
          <strong className="text-emerald-400 flex items-center gap-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            Data Quality Summary
          </strong>
          <div className="mt-2 space-y-1.5 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-emerald-400 rounded-full"></span>
              Removed <strong className="text-emerald-400">{(missingBefore - missingAfter).toLocaleString()}</strong> null values
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-cyan-400 rounded-full"></span>
              Removed <strong className="text-cyan-400">{(beforeProfile.duplicate_count - afterProfile.duplicate_count).toLocaleString()}</strong> duplicate rows
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1 h-1 bg-yellow-400 rounded-full"></span>
              Null percentage reduced from <strong className="text-yellow-400">{nullPercentBefore.toFixed(2)}%</strong> to <strong className="text-emerald-400">{nullPercentAfter.toFixed(2)}%</strong>
            </div>
            {beforeProfile.rows !== afterProfile.rows && (
              <div className="flex items-center gap-2">
                <span className="w-1 h-1 bg-purple-400 rounded-full"></span>
                Dataset: <strong className="text-cyan-400">{beforeProfile.rows.toLocaleString()}</strong> → <strong className="text-emerald-400">{afterProfile.rows.toLocaleString()}</strong> rows
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CleanImpact;
