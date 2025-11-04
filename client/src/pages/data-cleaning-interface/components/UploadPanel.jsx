import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../utils/axios';

const UploadPanel = ({ onUploaded }) => {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedFileName, setSelectedFileName] = useState(null);
  const [progress, setProgress] = useState(0);

  const onFile = async (file) => {
    if (!file) return;
    setError(null);
    setSelectedFileName(file.name);
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post('/api/files/upload/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });
      onUploaded?.(res.data);
      setSelectedFileName(res.data.filename || file.name);
    } catch (e) {
      console.error('Upload failed', e);
      setError(e?.friendlyMessage || e?.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 800);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files?.length) {
      onFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="mb-8">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`rounded-lg relative p-8 flex items-center justify-between gap-6 overflow-hidden
          transition-all duration-300
          ${dragOver ? 'ring-2 ring-cyan-500/50 border-cyan-600/40 shadow-[0_0_25px_rgba(34,211,238,0.4)]' : 'border-2 border-slate-700/60 shadow-lg shadow-black/30'}
          bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-black/40 group`}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-600/0 via-emerald-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="relative z-10 flex items-center gap-5 flex-1">
          <motion.div
            animate={{ scale: dragOver ? 1.1 : 1, y: dragOver ? -4 : 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="w-14 h-14 rounded-lg bg-gradient-to-br from-cyan-500/25 to-emerald-500/15 border border-cyan-600/40 flex items-center justify-center flex-shrink-0 backdrop-blur-sm"
          >
            <motion.svg 
              className="w-7 h-7 text-cyan-400" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              animate={{ y: dragOver ? -6 : 0 }}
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
          {selectedFileName && (
            <motion.div 
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 bg-emerald-600/20 border border-emerald-600/40 px-3 py-1.5 rounded-lg"
            >
              <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span className="text-sm font-medium text-emerald-300 truncate max-w-[10rem]" title={selectedFileName}>{selectedFileName}</span>
            </motion.div>
          )}
          
          <motion.button
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white font-medium shadow-lg shadow-cyan-900/40 hover:shadow-xl disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {uploading ? 'Uploading…' : 'Choose File'}
          </motion.button>
          
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(e) => onFile(e.target.files?.[0])}
            className="hidden"
          />
        </div>

        <AnimatePresence>
          {uploading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute left-0 right-0 bottom-0 h-1 bg-slate-800/50"
            >
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'easeOut', duration: 0.2 }}
                className="h-full bg-gradient-to-r from-cyan-500 via-emerald-400 to-emerald-500"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-3 rounded-lg bg-rose-600/20 border border-rose-600/40 text-rose-400 text-sm font-medium flex items-center gap-2"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4v2m0-12a9 9 0 110 18 9 9 0 010-18z" />
          </svg>
          {error}
        </motion.div>
      )}
    </div>
  );
};

export default UploadPanel;
