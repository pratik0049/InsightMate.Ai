import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
// Toasts are intentionally not used here to reduce noise; success feedback is shown from parent on update.

const SavedDashboardsPanel = ({
  savedDashboards = [],
  onLoad,
  onSave,
  onUpdate,
  onNew,
  onDelete,
  onClose,
  currentLayout,
  currentVisuals,
  currentFileId,
  files = [],
  activeDashboard
}) => {
  const [saveName, setSaveName] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  React.useEffect(() => {
    if (activeDashboard?.name) {
      setSaveName(activeDashboard.name);
    } else {
      setSaveName('');
    }
  }, [activeDashboard?.id]);

  const handleSave = () => {
    if (!saveName.trim()) return;

    try {
      const dashboardData = {
        name: saveName.trim(),
        timestamp: new Date().toISOString(),
        layout: currentLayout,
        visuals: currentVisuals,
        fileId: currentFileId,
        fileName: files.find((f) => f.id === currentFileId)?.name || 'Unknown File',
      };

      onSave(dashboardData);
      setSaveName('');
    } catch (error) {
      console.error('Error saving dashboard:', error);
    }
  };

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: isExpanded ? '20rem' : '3rem', opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="bg-gradient-to-b from-gray-800/95 via-gray-850 to-gray-900/95 backdrop-blur-md border-l border-gray-700/50 flex flex-col h-full sticky top-0 overflow-hidden z-30 shadow-2xl"
    >
      <div className={`flex justify-between items-center p-4 sticky top-0 bg-gradient-to-r from-gray-800/95 to-gray-900/95 backdrop-blur-md border-b border-gray-700/50 ${isExpanded ? '' : 'justify-center'}`}>
        {isExpanded && (
          <div className="flex flex-col">
            <h3 className="text-lg font-black text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text tracking-tight">Dashboards</h3>
            <p className="text-xs text-gray-400 mt-0.5">History & Management</p>
          </div>
        )}
        <div className="flex space-x-2">
          {isExpanded && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onNew?.({ keepDataset: false })}
              className="text-emerald-400 hover:text-emerald-300 flex-shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all font-medium shadow-lg hover:shadow-emerald-500/20"
              aria-label="Start a new dashboard"
              title="Start a fresh dashboard"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-sm">New</span>
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-white flex-shrink-0 p-2 rounded-lg hover:bg-gray-700/50 transition-all"
            aria-label={isExpanded ? 'Collapse panel' : 'Expand panel'}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={isExpanded ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'}
              />
            </svg>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            className="text-gray-400 hover:text-white flex-shrink-0 p-2 rounded-lg hover:bg-gray-700/50 transition-all"
            aria-label="Close panel"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col flex-1"
          >
            {/* Save / Update Dashboard */}
            <div className="mb-4 bg-gradient-to-br from-cyan-500/10 to-emerald-500/10 p-4 rounded-lg sticky top-16 z-20 shadow-lg border border-cyan-500/30 backdrop-blur-sm">
              <h4 className="text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
                <span className="text-cyan-400">💾</span>Save Current
              </h4>
              <div className="flex flex-col space-y-3 items-stretch">
                <label htmlFor="dashboard-name" className="sr-only">
                  Dashboard name
                </label>
                <input
                  id="dashboard-name"
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Enter dashboard name"
                  className="w-full bg-gray-700/50 text-white px-4 py-2.5 rounded-lg border border-gray-600/50 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30 backdrop-blur-sm transition-all"
                  aria-label="Enter dashboard name"
                />
                <div className="flex flex-col space-y-2">
                  {activeDashboard?.id && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onUpdate?.({ name: saveName.trim() })}
                      disabled={!saveName.trim()}
                      className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-lg hover:shadow-lg shadow-emerald-900/40 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap font-bold transition-all text-sm"
                      aria-label="Update existing dashboard"
                    >
                      ↻ Update
                    </motion.button>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSave}
                    disabled={!saveName.trim()}
                    className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white rounded-lg hover:shadow-lg shadow-cyan-900/40 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap font-bold transition-all text-sm"
                    aria-label="Save as new dashboard"
                  >
                    + Save New
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Saved Dashboards List */}
            <div className="flex-1 overflow-y-auto">
              <h4 className="text-sm font-bold text-gray-200 mb-3 px-4 flex items-center gap-2">
                <span className="text-emerald-400">📊</span>History
              </h4>
              {!savedDashboards || !Array.isArray(savedDashboards) || savedDashboards.length === 0 ? (
                <div className="text-gray-400 text-sm text-center p-6 italic">
                  No saved dashboards yet
                </div>
              ) : (
                <div className="space-y-2 px-4 pb-4">
                  {savedDashboards.map((dashboard) => (
                    <motion.div
                      key={dashboard.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3 }}
                      className={`p-3 rounded-lg transition-all group border ${activeDashboard?.id === dashboard.id ? 'bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border-cyan-500/50 shadow-lg shadow-cyan-500/20' : 'bg-gray-700/30 hover:bg-gray-700/60 border-gray-700/50 hover:border-gray-600'}`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <h5 className="font-bold text-white mb-1.5 flex items-center space-x-2 truncate">
                            <span className="truncate">{dashboard.name}</span>
                            {activeDashboard?.id === dashboard.id && (
                              <span className="text-xs px-2 py-1 rounded-full bg-cyan-600 text-white font-bold whitespace-nowrap">Active</span>
                            )}
                          </h5>
                          <div className="text-xs text-gray-400 space-y-0.5">
                            <div className="truncate">
                              📅 {dashboard.updated_at || dashboard.timestamp
                                ? format(new Date(dashboard.updated_at || dashboard.timestamp), 'MMM d, yyyy h:mm a')
                                : 'Unknown'}
                            </div>
                            <div className="truncate">📁 {dashboard.fileName || 'Unknown'}</div>
                            <div>📊 {dashboard.visuals?.length || 0} chart{dashboard.visuals?.length !== 1 ? 's' : ''}</div>
                          </div>
                        </div>
                        <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => onLoad(dashboard)}
                            className="p-2 text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 rounded-lg transition-all"
                            aria-label={`Load dashboard ${dashboard.name}`}
                            title="Load this dashboard"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => onDelete(dashboard.id)}
                            className="p-2 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-all"
                            aria-label={`Delete dashboard ${dashboard.name}`}
                            title="Delete this dashboard"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default SavedDashboardsPanel;
