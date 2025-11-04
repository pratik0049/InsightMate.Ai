import React from 'react';
import Icon from '../../../components/AppIcon';
import ProgressIndicator from '../../../components/ui/ProgressIndicator';
import { motion } from 'framer-motion';

const DataSummaryBanner = ({ summaryStats, issueBreakdown, isCleaningCompleted = false }) => {
  const {
    totalRows,
    processedRows,
    totalColumns,
    modifiedColumns,
    qualityScore,
    improvementPercentage,
    processingTime
  } = summaryStats;

  const completionPercentage = totalRows > 0 ? (processedRows / totalRows) * 100 : 0;
  const outliers = issueBreakdown?.outliers ?? 0;
  const dtypeMismatches = issueBreakdown?.dtypeMismatches ?? 0;
  const formattingErrors = issueBreakdown?.formattingErrors ?? 0;

  const improvementText = (() => {
    if ((improvementPercentage || 0) > 0) return `+${improvementPercentage}% improvement`;
    return isCleaningCompleted ? 'No improvement' : 'Pending';
  })();

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-black border border-slate-800 rounded-lg p-6 mb-6 shadow-lg shadow-black/30">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
      >
        <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-10 h-10 bg-emerald-500/15 rounded-lg border border-emerald-500/30">
            <Icon name="Sparkles" size={20} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Data Cleaning Summary</h2>
            <p className="text-sm text-slate-400">AI-powered transformations completed</p>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-sm text-slate-400 bg-slate-800/40 px-3 py-1.5 rounded-lg">
          <Icon name="Clock" size={16} />
          <span>Processed in {processingTime}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center p-4 bg-slate-800/30 border border-slate-700/50 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <div className="text-2xl font-bold text-cyan-400 mb-1">
            {(processedRows ?? 0).toLocaleString()}
          </div>
          <div className="text-sm text-slate-300">Rows Processed</div>
          <div className="text-xs text-slate-500 mt-1">
            of {(totalRows ?? 0).toLocaleString()} total
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-center p-4 bg-slate-800/30 border border-slate-700/50 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <div className="text-2xl font-bold text-amber-400 mb-1">
            {modifiedColumns}
          </div>
          <div className="text-sm text-slate-300">Columns Modified</div>
          <div className="text-xs text-slate-500 mt-1">
            of {(totalColumns ?? 0)} total
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center p-4 bg-slate-800/30 border border-slate-700/50 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <div className="text-2xl font-bold text-emerald-400 mb-1">
            {qualityScore}%
          </div>
          <div className="text-sm text-slate-300">Quality Score</div>
          <div className={`text-xs mt-1 ${ (improvementPercentage||0) > 0 ? 'text-emerald-400' : 'text-slate-400' }`}>
            {improvementText}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-center p-4 bg-slate-800/30 border border-slate-700/50 rounded-lg hover:bg-slate-800/50 transition-colors"
        >
          <div className="text-2xl font-bold text-purple-400 mb-1">
            {Math.round(completionPercentage)}%
          </div>
          <div className="text-sm text-slate-300">Completion</div>
          <div className="text-xs text-slate-500 mt-1">
            Processing status
          </div>
        </motion.div>
      </div>

      <div className="space-y-3">
        <ProgressIndicator
          value={processedRows}
          max={totalRows}
          label="Processing Progress"
          variant="default"
          className="mb-2"
        />
        
        {/* Issue Breakdown Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg border border-slate-700/50 bg-slate-800/30">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-slate-300">Outliers Detected</div>
              <Icon name="TrendingUp" size={16} className="text-rose-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-rose-400">{outliers}</div>
            <div className="text-xs text-slate-500 mt-1">Flagged for capping/removal</div>
          </div>
          <div className="p-4 rounded-lg border border-slate-700/50 bg-slate-800/30">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-slate-300">Data Type Mismatches</div>
              <Icon name="Type" size={16} className="text-amber-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-400">{dtypeMismatches}</div>
            <div className="text-xs text-slate-500 mt-1">Converted to correct types</div>
          </div>
          <div className="p-4 rounded-lg border border-slate-700/50 bg-slate-800/30">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium text-slate-300">Formatting Errors</div>
              <Icon name="AlignLeft" size={16} className="text-cyan-400" />
            </div>
            <div className="mt-2 text-2xl font-bold text-cyan-400">{formattingErrors}</div>
            <div className="text-xs text-slate-500 mt-1">Standardized across dataset</div>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
              <span className="text-slate-400">Cleaned Data</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
              <span className="text-slate-400">Modified Values</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-rose-500 rounded-full"></div>
              <span className="text-slate-400">Removed Duplicates</span>
            </div>
          </div>
          <div className="text-slate-500">
            Last updated: {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>
      </motion.div>
    </div>
  );
};

export default DataSummaryBanner;