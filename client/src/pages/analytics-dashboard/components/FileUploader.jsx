import React, { useCallback } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useDropzone } from 'react-dropzone';

const FileUploader = ({ onUpload }) => {
  const controls = useAnimation();

  const onDrop = useCallback((acceptedFiles) => {
    onUpload(acceptedFiles);
    controls.start({
      scale: [1, 1.05, 1],
      transition: { duration: 0.3 }
    });
  }, [onUpload, controls]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    multiple: true
  });

  const rootProps = getRootProps();

  return (
    <motion.div animate={controls} className="relative">
      <motion.div
        {...rootProps}
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className={`rounded-lg relative p-8 flex items-center justify-between gap-6 overflow-hidden
          transition-all duration-300
          ${isDragActive ? 'ring-2 ring-cyan-500/50 border-cyan-600/40 shadow-[0_0_25px_rgba(34,211,238,0.4)]' : 'border-2 border-slate-700/60 shadow-lg shadow-black/30'}
          bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-black/40 group cursor-pointer`}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-600/0 via-emerald-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="relative z-10 flex items-center gap-5 flex-1">
          <motion.div
            animate={{ scale: isDragActive ? 1.1 : 1, y: isDragActive ? -4 : 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="w-14 h-14 rounded-lg bg-gradient-to-br from-cyan-500/25 to-emerald-500/15 border border-cyan-600/40 flex items-center justify-center flex-shrink-0 backdrop-blur-sm"
          >
            <motion.svg 
              className="w-7 h-7 text-cyan-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              animate={{ y: isDragActive ? -6 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
            </motion.svg>
          </motion.div>
          
          <div className="flex-1">
            <div className="text-base font-semibold text-slate-100 tracking-tight">Upload your data</div>
            <div className="text-sm text-slate-400">CSV, XLSX or XLS • Up to 50 MB</div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 flex-shrink-0">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-medium shadow-lg shadow-cyan-900/40 hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Choose File
          </motion.button>
        </div>

        <input {...getInputProps()} />
      </motion.div>
    </motion.div>
  );
};

export default FileUploader;