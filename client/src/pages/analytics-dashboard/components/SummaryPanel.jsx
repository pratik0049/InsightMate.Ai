import React from 'react';
import { motion } from 'framer-motion';

const SummaryPanel = ({ summary, insights, correlations, trends, recommendations, onRefresh, isLoading }) => {

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-gray-800/70 backdrop-blur-md rounded-xl border border-gray-700/50 p-6 mt-4 space-y-6 shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">AI Insights</h2>
        {onRefresh && (
          <motion.button
            onClick={onRefresh}
            disabled={isLoading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-emerald-900/40 hover:shadow-xl transition-all"
          >
            {isLoading ? 'Getting insights…' : 'Get Insights'}
          </motion.button>
        )}
      </div>

      {/* Main Summary */}
      <div>
        {summary ? (
          <p className="text-gray-300 whitespace-pre-line">{summary}</p>
        ) : insights?.length > 0 ? null : (
          <p className="text-gray-400">No insights yet. Click "Get Insights" to generate AI insights for the charts on this dashboard.</p>
        )}
      </div>

      {/* Key Insights */}
      {insights?.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-2 text-white">Key Insights</h3>
          <ul className="list-decimal list-inside space-y-1">
            {insights.map((insight, index) => (
              <li key={index} className="text-gray-300">{insight}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Correlations */}
      {correlations?.length > 0 && (
        <div>
          <h3 className="text-lg font-bold mb-3 text-white">Correlations</h3>
          <div className="grid grid-cols-1 gap-3">
            {correlations.map((corr, index) => (
              <div
                key={index}
                className="bg-gray-700/50 backdrop-blur-sm p-4 rounded-lg flex justify-between items-center border border-gray-600/50 shadow-lg hover:border-gray-500/70 transition-all"
              >
                <span className="text-gray-200 font-medium">
                  {corr.fields[0]} ↔ {corr.fields[1]}
                </span>
                <span className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  Math.abs(corr.correlation) > 0.7 
                    ? 'bg-gradient-to-r from-green-500/20 to-green-600/20 text-green-300 border border-green-500/30'
                    : 'bg-gradient-to-r from-blue-500/20 to-blue-600/20 text-blue-300 border border-blue-500/30'
                }`}>
                  {(corr.correlation * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trends */}
      {trends?.length > 0 && (
        <div>
          <h3 className="text-lg font-bold mb-3 text-white">Trends</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {trends.map((trend, index) => (
              <div
                key={index}
                className="bg-gray-700/50 backdrop-blur-sm p-4 rounded-lg border border-gray-600/50 shadow-lg hover:border-gray-500/70 transition-all"
              >
                <div className="font-bold text-white mb-2 text-sm">{trend.field}</div>
                <div className="text-sm text-gray-300 space-y-1">
                  <p>Mean: <span className="text-blue-300 font-semibold">{trend.mean}</span></p>
                  <p>Trend: <span className="text-cyan-300 font-semibold">{trend.trend_direction}</span></p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {recommendations?.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-2 text-white">Recommendations</h3>
          <ul className="list-disc list-inside space-y-1">
            {recommendations.map((rec, index) => (
              <li key={index} className="text-gray-300">{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </motion.div>
  );
};

export default SummaryPanel;