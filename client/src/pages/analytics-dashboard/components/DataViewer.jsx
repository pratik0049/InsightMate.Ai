import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../../utils/axios';

const DataViewer = ({ files = [], selectedFileId, onSelectFile, onRemoveSelectedFile }) => {
  const [data, setData] = useState(null);
  const [showData, setShowData] = useState(false);
  const [showColumns, setShowColumns] = useState(true);
  const [columns, setColumns] = useState([]);

  // Fetch columns when file selection changes
  useEffect(() => {
    if (selectedFileId) {
      // Silent column/data loading (no toasts)
      fetchColumns().catch(() => {});
      if (showData) {
        fetchData();
      }
    }
  }, [selectedFileId, showData]);

  const fetchColumns = async () => {
    try {
      const res = await api.get(`/api/dashboard/file/${selectedFileId}/columns`);
      console.log('Column data received:', res.data);
      setColumns(res.data.columns || []);
    } catch (error) {
      console.error('Fetch columns error:', error);
      setColumns([]);
      throw error; // Re-throw for toast handling
    }
  };

  const fetchData = async () => {
    try {
      const res = await api.get(`/api/dashboard/file/${selectedFileId}/data?limit=30`);
      setData(res.data.data);
    } catch (error) {
      console.error('Fetch data error:', error);
    }
  };

  if (!files.length) return null;

  const typeDotClass = (t) => {
    const tl = (t || '').toLowerCase();
    const isNumeric = tl === 'numeric' || tl === 'whole number' || tl === 'decimal number';
    const isDatetime = tl === 'datetime' || tl === 'date' || tl === 'time' || tl === 'timestamp';
    return isNumeric ? 'bg-green-400' : isDatetime ? 'bg-blue-400' : 'bg-yellow-400';
  };

  return (
    <div className="bg-gray-800/70 backdrop-blur-md border border-gray-700/50 p-6 rounded-xl mb-4 shadow-xl">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-white">Data Viewer</h2>
        <div className="flex items-center space-x-3">
          <select
            value={selectedFileId || ''}
            onChange={(e) => onSelectFile(e.target.value)}
            className="px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white font-medium backdrop-blur-sm hover:border-gray-500 transition-colors"
          >
            <option value="">Select a file</option>
            {files.map(file => (
              <option key={file.id} value={file.id}>
                {file.name} ({file.rowCount} rows)
              </option>
            ))}
          </select>
          {selectedFileId && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              title="Remove selected dataset"
              aria-label="Remove selected dataset"
              onClick={() => onRemoveSelectedFile && onRemoveSelectedFile(selectedFileId)}
              className="p-2.5 rounded-lg bg-gradient-to-r from-red-600/50 to-red-700/50 hover:from-red-600 hover:to-red-700 text-white border border-red-500/50 shadow-lg transition-all hover:shadow-red-500/30"
            >
              {/* X icon */}
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </motion.button>
          )}
          {selectedFileId && (
            <>
              <button 
                onClick={() => setShowData(!showData)} 
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white rounded-lg font-medium shadow-lg shadow-cyan-900/40 hover:shadow-xl transition-all"
              >
                {showData ? 'Hide Data' : 'View Data'}
              </button>
              <button 
                onClick={() => setShowColumns(!showColumns)} 
                className="px-4 py-2.5 bg-gradient-to-r from-slate-700 to-slate-600 hover:from-slate-600 hover:to-slate-500 text-white rounded-lg font-medium shadow-lg shadow-slate-900/40 hover:shadow-xl transition-all"
              >
                {showColumns ? 'Hide Columns' : 'View Columns'}
              </button>
            </>
          )}
        </div>
      </div>

      {selectedFileId && showColumns && (
        <div>
          <h3 className="text-md font-bold mb-3 text-white">Available Columns:</h3>
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {columns.map(col => (
              <li 
                key={col.name}
                className="p-3 bg-gray-700/50 backdrop-blur-sm rounded-lg border border-gray-600/50 flex items-center space-x-2 shadow-lg hover:border-gray-500/70 transition-colors"
              >
                <span className={`w-3 h-3 rounded-full shadow-md ${typeDotClass(col.type)}`} />
                <span className="text-gray-200">
                  {col.name}
                  <span className="text-xs text-gray-400 ml-1.5">({col.type})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showData && data && (
        <div className="overflow-auto max-h-96 mt-4 rounded-lg border border-gray-600/50 shadow-lg">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {columns.map(col => (
                  <th key={col.name} className="border border-gray-700/50 p-3 bg-gray-900/50 backdrop-blur-sm font-bold text-gray-200 text-sm">
                    {col.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr key={idx} className="odd:bg-gray-800/30 even:bg-gray-800/50 hover:bg-gray-700/40 transition-colors">
                  {columns.map(col => (
                    <td key={col.name} className="border border-gray-700/50 p-3 text-gray-300 text-sm">
                      {row[col.name]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DataViewer;