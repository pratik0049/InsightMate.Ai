import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { toast } from 'react-hot-toast';

const SavedDashboards = ({
  savedDashboards = [],
  onLoad,
  onSave,
  onDelete,
  onClose,
  currentLayout,
  currentVisuals,
  currentFileId,
  files = [],
}) => {
  const [saveName, setSaveName] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  const handleSave = () => {
    if (!saveName.trim()) {
      toast.error('Please enter a name for your dashboard');
      return;
    }
    try {
      const dashboardData = {
        id: Date.now().toString(),
        name: saveName.trim(),
        timestamp: new Date().toISOString(),
        layout: currentLayout,
        visuals: currentVisuals,
        fileId: currentFileId,
        fileName: files.find((f) => f.id === currentFileId)?.filename,
      };
      onSave(dashboardData);
      setSaveName('');
      toast.success('Dashboard saved successfully');
    } catch (error) {
      toast.error('Failed to save dashboard');
      console.error('Error saving dashboard:', error);
    }
  };

  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: isExpanded ? '18rem' : '3rem', opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="bg-gray-800 border-l border-gray-700 flex flex-col h-full sticky top-0 overflow-hidden"
    >
      <div className={`flex justify-between items-center p-4 ${isExpanded ? '' : 'justify-center'}`}>
        {isExpanded && <h3 className="text-lg font-semibold text-white">Saved Dashboards</h3>}
        <div className="flex space-x-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-white flex-shrink-0"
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
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white flex-shrink-0"
            aria-label="Close panel"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="flex flex-col flex-1">
          {/* Save New Dashboard */}
          <div className="mb-6 bg-gray-700 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-gray-300 mb-2">Save Current Dashboard</h4>
            <div className="flex space-x-2 items-center">
              <label htmlFor="dashboard-name" className="sr-only">
                Dashboard name
              </label>
              <input
                id="dashboard-name"
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Dashboard name"
                className="min-w-0 flex-1 bg-gray-600 text-white px-3 py-2 rounded border border-gray-500 focus:outline-none focus:border-blue-500"
                aria-label="Enter dashboard name"
              />
              <button
                onClick={handleSave}
                disabled={!saveName.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap flex-shrink-0"
                aria-label="Save dashboard"
              >
                Save
              </button>
            </div>
          </div>

          {/* Saved Dashboards List */}
          <div className="flex-1 overflow-y-auto">
            <h4 className="text-sm font-medium text-gray-300 mb-2 px-4">History</h4>
            {!savedDashboards || !Array.isArray(savedDashboards) || savedDashboards.length === 0 ? (
              <div className="text-gray-400 text-sm text-center p-4">No saved dashboards yet</div>
            ) : (
              <div className="space-y-3 px-4">
                {savedDashboards.map((dashboard) => (
                  <div
                    key={dashboard.id}
                    className="bg-gray-700 p-3 rounded-lg hover:bg-gray-600 transition-colors group"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h5 className="font-medium text-white mb-1">{dashboard.name}</h5>
                        <div className="text-xs text-gray-400 space-y-1">
                          <div>
                            Created:{' '}
                            {dashboard.timestamp
                              ? format(new Date(dashboard.timestamp), 'MMM d, yyyy h:mm a')
                              : 'Unknown Date'}
                          </div>
                          <div>File: {dashboard.fileName || 'Unknown File'}</div>
                          <div>Charts: {dashboard.visuals?.length || 0}</div>
                        </div>
                      </div>
                      <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onLoad(dashboard)}
                          className="p-1 text-blue-400 hover:text-blue-300"
                          aria-label={`Load dashboard ${dashboard.name}`}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                          </svg>
                        </button>
                        <button
                          onClick={() => onDelete(dashboard.id)}
                          className="p-1 text-red-400 hover:text-red-300"
                          aria-label={`Delete dashboard ${dashboard.name}`}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default SavedDashboards;