import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { motion } from 'framer-motion';

// CleaningSuggestionsPanel Component
const CleaningSuggestionsPanel = ({ suggestions, onAccept }) => {
  return (
    <div className="mb-6 p-4 border border-border rounded-lg bg-muted/20">
      <h3 className="text-md font-semibold text-text-primary mb-2">Cleaning Suggestions</h3>
      <ul className="list-disc list-inside text-sm text-text-secondary mb-4">
        {suggestions.map((sug, index) => (
          <li key={index}>
            <strong>Field:</strong> {sug.field}, <strong>Issue:</strong> {sug.issue}, <strong>Suggestion:</strong> {sug.suggestion}
          </li>
        ))}
      </ul>
      <Button size="sm" variant="default" onClick={onAccept}>
        Accept All Suggestions
      </Button>
    </div>
  );
};

const ActionButtons = ({ 
  onAcceptChanges, 
  onRejectChanges, 
  onProceedToAnalysis,
  isProcessing = false,
  hasChanges = true,
  suggestions = [],
  onAcceptSuggestions = () => {},
  extraAction = null,
  // New dynamic metrics
  qualityImprovementPct = 0,
  issuesResolvedCount = 0,
  isCleaningCompleted = false
}) => {
  const [showRejectOptions, setShowRejectOptions] = useState(false);

  const handleAcceptChanges = () => {
    if (onAcceptChanges) {
      onAcceptChanges();
    }
  };

  const handleRejectAll = () => {
    if (onRejectChanges) {
      onRejectChanges('all');
    }
    setShowRejectOptions(false);
  };

  const handleRejectSpecific = () => {
    if (onRejectChanges) {
      onRejectChanges('specific');
    }
    setShowRejectOptions(false);
  };

  const handleProceedToAnalysis = () => {
    if (onProceedToAnalysis) {
      onProceedToAnalysis();
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: (i) => ({
      opacity: 1,
      scale: 1,
      transition: { delay: i * 0.08, duration: 0.3, ease: "easeOut" }
    })
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="bg-gradient-to-br from-slate-900/70 via-slate-900/50 to-black border border-slate-700/50 rounded-lg p-6 shadow-xl shadow-black/50 overflow-hidden relative"
    >
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-cyan-900/10 via-emerald-900/10 to-purple-900/10 opacity-50 pointer-events-none"></div>
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-100 mb-1">
              Review & Approve Changes
            </h3>
            <p className="text-sm text-slate-400">
              {hasChanges 
                ? 'Review the AI-powered transformations and decide how to proceed'
                : 'No changes detected in your data'
              }
            </p>
          </div>
          <motion.div 
            className="flex items-center space-x-2 text-sm text-emerald-400 bg-emerald-500/15 border border-emerald-600/30 px-3 py-2 rounded-lg"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          >
            <Icon name="Shield" size={16} />
            <span>All changes are reversible</span>
          </motion.div>
        </div>

        {/* Cleaning Suggestions Panel */}
        {suggestions.length > 0 && (
          <CleaningSuggestionsPanel
            suggestions={suggestions}
            onAccept={onAcceptSuggestions}
          />
        )}

        {hasChanges && (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div 
              custom={0}
              variants={itemVariants}
              className="text-center p-4 bg-gradient-to-br from-emerald-900/30 to-emerald-900/10 border border-emerald-600/40 rounded-lg hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300"
            >
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0 }}
              >
                <Icon name="CheckCircle" size={24} className="text-emerald-400 mx-auto mb-2" />
              </motion.div>
              <div className="text-sm font-medium text-slate-200">Quality Improved</div>
              <div className="text-xs text-slate-400">
                {isCleaningCompleted
                  ? ((Number.isFinite(qualityImprovementPct) && qualityImprovementPct > 0)
                      ? `+${qualityImprovementPct}% data quality`
                      : 'No improvement')
                  : (qualityImprovementPct > 0
                      ? `Est. +${qualityImprovementPct}% after cleaning`
                      : 'No change yet')}
              </div>
            </motion.div>

            <motion.div 
              custom={1}
              variants={itemVariants}
              className="text-center p-4 bg-gradient-to-br from-amber-900/30 to-amber-900/10 border border-amber-600/40 rounded-lg hover:shadow-lg hover:shadow-amber-500/10 transition-all duration-300"
            >
              <motion.div
                animate={{ rotate: [0, -5, 5, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: 0.2 }}
              >
                <Icon name="AlertTriangle" size={24} className="text-amber-400 mx-auto mb-2" />
              </motion.div>
              <div className="text-sm font-medium text-slate-200">Issues Resolved</div>
              <div className="text-xs text-slate-400">
                {isCleaningCompleted
                  ? `${(Number.isFinite(issuesResolvedCount) ? issuesResolvedCount : 0).toLocaleString()} data issues fixed`
                  : `${suggestions?.length || 0} issues identified`}
              </div>
            </motion.div>

            <motion.div 
              custom={2}
              variants={itemVariants}
              className="text-center p-4 bg-gradient-to-br from-cyan-900/30 to-cyan-900/10 border border-cyan-600/40 rounded-lg hover:shadow-lg hover:shadow-cyan-500/10 transition-all duration-300"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
              >
                <Icon name="Zap" size={24} className="text-cyan-400 mx-auto mb-2" />
              </motion.div>
              <div className="text-sm font-medium text-slate-200">Ready for Analysis</div>
              <div className="text-xs text-slate-400">Optimized dataset</div>
            </motion.div>
          </motion.div>
        )}

  {/* Action Buttons */}
  <div className="flex flex-col sm:flex-row gap-3">
          {hasChanges ? (
            <>
              <motion.div
                className="flex-1"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  variant="default"
                  size="lg"
                  onClick={handleAcceptChanges}
                  loading={isProcessing}
                  iconName="Check"
                  iconPosition="left"
                  className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:shadow-xl transition-all duration-200"
                >
                  Accept All Changes
                </Button>
              </motion.div>

              <div className="relative">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setShowRejectOptions(!showRejectOptions)}
                    iconName="X"
                    iconPosition="left"
                    className="w-full sm:w-auto border-2 border-rose-600/50 text-rose-400 hover:bg-rose-500/10 transition-all duration-200"
                  >
                    Reject Changes
                  </Button>
                </motion.div>

                {showRejectOptions && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-700 rounded-lg shadow-xl shadow-black/50 z-10 overflow-hidden backdrop-blur-sm"
                  >
                    <motion.button
                      onClick={handleRejectAll}
                      className="w-full px-4 py-3 text-left text-sm hover:bg-slate-800 transition-smooth flex items-center space-x-2"
                      whileHover={{ backgroundColor: "rgba(30, 41, 59, 0.6)" }}
                    >
                      <Icon name="XCircle" size={16} className="text-rose-400" />
                      <span className="text-slate-200">Reject All Changes</span>
                    </motion.button>
                    <motion.button
                      onClick={handleRejectSpecific}
                      className="w-full px-4 py-3 text-left text-sm hover:bg-slate-800 transition-smooth flex items-center space-x-2 border-t border-slate-700"
                      whileHover={{ backgroundColor: "rgba(30, 41, 59, 0.6)" }}
                    >
                      <Icon name="Edit" size={16} className="text-amber-400" />
                      <span className="text-slate-200">Reject Specific Changes</span>
                    </motion.button>
                  </motion.div>
                )}
              </div>

              <motion.div
                className="flex-1"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  variant="success"
                  size="lg"
                  onClick={handleProceedToAnalysis}
                  iconName="ArrowRight"
                  iconPosition="right"
                  className="w-full bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white shadow-lg shadow-cyan-900/40 hover:shadow-xl transition-all duration-200"
                >
                  Proceed to Analysis
                </Button>
              </motion.div>
              {extraAction && (
                <motion.div
                  className="flex-1"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={extraAction.onClick}
                    iconName="FileText"
                    iconPosition="left"
                    className="w-full border-2 border-cyan-600/50 text-cyan-300 hover:bg-cyan-500/10 transition-all duration-200"
                  >
                    {extraAction.label || 'Generate Report'}
                  </Button>
                </motion.div>
              )}
            </>
          ) : (
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
              <motion.div
                className="w-full"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  variant="default"
                  size="lg"
                  onClick={handleProceedToAnalysis}
                  iconName="ArrowRight"
                  iconPosition="right"
                  className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:shadow-xl transition-all duration-200"
                >
                  Continue to Analysis
                </Button>
              </motion.div>
              {extraAction && (
                <motion.div
                  className="w-full"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={extraAction.onClick}
                    iconName="FileText"
                    iconPosition="left"
                    className="w-full border-2 border-cyan-600/50 text-cyan-300 hover:bg-cyan-500/10 transition-all duration-200"
                  >
                    {extraAction.label || 'Generate Report'}
                  </Button>
                </motion.div>
              )}
            </div>
          )}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 p-4 bg-cyan-900/15 border border-cyan-600/30 rounded-lg"
        >
          <div className="flex items-start space-x-3">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            >
              <Icon name="Info" size={16} className="text-cyan-400 mt-0.5 flex-shrink-0" />
            </motion.div>
            <div className="text-sm text-slate-400">
              <p className="mb-1">
                <strong className="text-slate-300">Tip:</strong> You can always revert changes later from the analysis dashboard.
              </p>
              <p>
                Accepting changes will optimize your data for better analysis results and model performance.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default ActionButtons;
