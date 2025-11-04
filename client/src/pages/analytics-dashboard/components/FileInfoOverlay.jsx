import React from 'react';

const FileInfoOverlay = ({ fileName, type, dataLength }) => {
  return (
    <div className="absolute top-0 left-0 w-full p-2 bg-gray-900 bg-opacity-75 backdrop-blur-sm z-10 transition-opacity duration-200 opacity-0 group-hover:opacity-100">
      <div className="flex items-center justify-between">
        <div className="text-xs text-gray-300 truncate">
          {fileName ? (
            <span className="flex items-center">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {fileName}
            </span>
          ) : 'No file'}
        </div>
        <div className="text-xs text-gray-400">
          {`${type || 'chart'} · ${dataLength} points`}
        </div>
      </div>
    </div>
  );
};

export default FileInfoOverlay;