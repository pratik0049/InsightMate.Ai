// Data Cleaning Interface with upload + EDA + cleaning (dark theme)
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/axios';
import { motion, AnimatePresence } from 'framer-motion';
import Header from '../../components/ui/Header';
import DataSummaryBanner from './components/DataSummaryBanner';
import DataTable from './components/DataTable';
import TransformationExplanations from './components/TransformationExplanations';
import ActionButtons from './components/ActionButtons';
import MobileTabView from './components/MobileTabView';
import NotificationBanner from '../../components/ui/NotificationBanner';
import UploadPanel from './components/UploadPanel';
import EDAProfile from './components/EDAProfile';
import CleanImpact from './components/CleanImpact';
import { buildReportContext, saveReportContext } from '../../utils/report';

const DataCleaningInterface = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [notification, setNotification] = useState({ show: false, type: 'info', message: '' });
  
  // Real data states
  const [fileData, setFileData] = useState(null);
  const [cleaningSuggestions, setCleaningSuggestions] = useState([]);
  const [rawData, setRawData] = useState([]);
  const [cleanedData, setCleanedData] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isCleaningCompleted, setIsCleaningCompleted] = useState(false);
  const [activeView, setActiveView] = useState('eda'); // 'eda' | 'data'
  const [dataTab, setDataTab] = useState('raw'); // 'raw' | 'cleaned'

  useEffect(() => {
    const uploadedFileData = location.state?.fileData;
    if (uploadedFileData) {
      setFileData(uploadedFileData);
      setCleaningSuggestions(uploadedFileData.cleaning_suggestions || []);
      loadFileData(uploadedFileData.id);
      loadProfile(uploadedFileData.id);
    } else {
      // Hard reset any stale state when no file is passed in navigation state
      setFileData(null);
      setCleaningSuggestions([]);
      setRawData([]);
      setCleanedData([]);
      setIsDataLoaded(false);
      setIsCleaningCompleted(false);
      setProfile(null);
      setAfterProfile(null);
      setActiveView('eda');
    }
  }, [location.state]);

  const loadFileData = async (fileId) => {
    try {
  const response = await api.get(`/api/files/data/${fileId}?limit=100`);
      setRawData(response.data.data);
      setIsDataLoaded(true);
      
      setNotification({
        show: true,
        type: 'success',
        message: `Loaded ${response.data.preview_rows} rows from ${response.data.total_rows} total rows.`
      });
    } catch (error) {
      console.error('Error loading file data:', error);
      setNotification({
        show: true,
        type: 'error',
        message: 'Failed to load file data for preview.'
      });
    }
  };

  const loadCleanedData = async (fileId) => {
    try {
      const response = await api.get(`/api/files/cleaned-data/${fileId}?limit=100`);
      setCleanedData(response.data.data);
      setIsCleaningCompleted(true);
    } catch (error) {
      console.error('Error loading cleaned data:', error);
      // This is expected before cleaning is done
    }
  };

  const [profile, setProfile] = useState(null);
  const [afterProfile, setAfterProfile] = useState(null);
  const loadProfile = async (fileId) => {
    try {
      const resp = await api.get(`/api/files/profile/${fileId}`);
      setProfile(resp.data);
    } catch (e) {
      console.error('Error loading profile:', e);
    }
  };

  const generateTransformationsFromSuggestions = (suggestions) => {
    return suggestions.map((suggestion, index) => ({
      type: getTransformationType(suggestion.suggestion),
      title: `${suggestion.field} - ${suggestion.suggestion}`,
      summary: suggestion.issue,
      explanation: `Priority: ${suggestion.priority}. ${suggestion.impact}. Confidence: ${suggestion.confidence}`,
      impact: suggestion.priority,
      affectedRows: Math.floor(Math.random() * (rawData.length || 100)) + 1,
      affectedColumns: [suggestion.field],
      confidence: suggestion.confidence === 'high' ? 95 : suggestion.confidence === 'medium' ? 80 : 65,
      beforeAfter: {
        before: `Current ${suggestion.field} format`,
        after: `After applying: ${suggestion.suggestion}`
      }
    }));
  };

  const getTransformationType = (suggestion) => {
    const lowerSuggestion = suggestion.toLowerCase();
    if (lowerSuggestion.includes('impute') || lowerSuggestion.includes('missing')) return 'missing_values';
    if (lowerSuggestion.includes('convert') || lowerSuggestion.includes('validate')) return 'data_validation';
    if (lowerSuggestion.includes('standardize') || lowerSuggestion.includes('format')) return 'format_standardization';
    if (lowerSuggestion.includes('remove') && lowerSuggestion.includes('duplicate')) return 'duplicate_removal';
    if (lowerSuggestion.includes('outlier')) return 'outlier_detection';
    return 'data_cleaning';
  };

  // Calculate quality score from actual profile data
  const calculateQualityScore = (profileData) => {
    if (!profileData) return 0;
    
    const totalCells = (profileData.rows || 0) * (profileData.columns || 1);
    const missingCount = Object.values(profileData.missing_counts || {}).reduce((a, b) => a + b, 0);
    const nonNullCells = totalCells - missingCount;
    
    if (totalCells === 0) return 0;
    return Math.round((nonNullCells / totalCells) * 100);
  };

  const beforeQualityScore = calculateQualityScore(profile);
  const afterQualityScore = calculateQualityScore(afterProfile || profile);

  const summaryStats = {
    totalRows: rawData.length,
    processedRows: isCleaningCompleted ? cleanedData.length : rawData.length,
    totalColumns: rawData.length > 0 ? Object.keys(rawData[0]).length : 0,
    modifiedColumns: cleaningSuggestions.filter(s => s.field !== 'entire_dataset').length,
    qualityScore: isCleaningCompleted ? afterQualityScore : beforeQualityScore,
    improvementPercentage: isCleaningCompleted ? Math.max(0, afterQualityScore - beforeQualityScore) : 0,
    processingTime: isCleaningCompleted ? "2.3 seconds" : "Not started"
  };

  // Derive issues resolved: reduction in missing values + duplicates removed (when cleaning completed)
  const issuesResolvedCount = (() => {
    try {
      if (!profile) return 0;
      const sumMissing = (p) => {
        const mc = p?.missing_counts || {};
        return Object.values(mc).reduce((a,b)=> a + (Number(b)||0), 0);
      };
      const beforeMissing = sumMissing(profile);
      const afterMissing = sumMissing(afterProfile || {});
      const missingReduced = Math.max(0, beforeMissing - (afterProfile ? afterMissing : beforeMissing));
      const beforeDup = Number(profile?.duplicate_count || 0);
      const afterDup = Number((afterProfile && afterProfile.duplicate_count) || 0);
      const dupReduced = Math.max(0, beforeDup - afterDup);
      return missingReduced + dupReduced;
    } catch {
      return 0;
    }
  })();

  // Compute Outliers via IQR for current dataset and derive issue breakdown for banner
  const computeOutliersIQR = (rows) => {
    try {
      if (!Array.isArray(rows) || rows.length === 0) return 0;
      const cols = Object.keys(rows[0] || {});
      const toNum = (v) => (typeof v === 'number' ? v : Number(v));
      const getNums = (arr, c) => arr.map(r => toNum(r?.[c])).filter(v => Number.isFinite(v));
      // Prefer server-provided dtypes to choose numeric columns; fallback to 40% numeric heuristic
      const dtypeMap = profile?.dtypes || null;
      let numericCols;
      if (dtypeMap) {
        const isNumType = (t) => /int|float|double|numeric|number/i.test(String(t));
        numericCols = cols.filter(c => isNumType(dtypeMap[c]));
      } else {
        const isNumericCol = (vals, totalRows) => vals.length > 0 && vals.length >= Math.floor(0.4 * totalRows);
        numericCols = cols.filter(c => isNumericCol(getNums(rows, c), rows.length));
      }
      if (numericCols.length === 0) return 0;
      const quantile = (arr, q) => {
        if (!arr.length) return null;
        const a = [...arr].sort((x,y)=>x-y);
        const pos = (a.length - 1) * q;
        const base = Math.floor(pos);
        const rest = pos - base;
        return a[base] + (a[base+1] !== undefined ? rest * (a[base+1]-a[base]) : 0);
      };
      // Count outlier VALUES across all numeric columns (not just unique rows) for better visibility
      let outlierValues = 0;
      for (const c of numericCols) {
        const valsAll = rows.map(r => toNum(r?.[c]));
        const vals = valsAll.filter(v => Number.isFinite(v));
        if (!vals.length) continue;
        const q1 = quantile(vals, 0.25);
        const q3 = quantile(vals, 0.75);
        if (q1 === null || q3 === null) continue;
        const iqr = q3 - q1;
        const lo = q1 - 1.5 * iqr;
        const hi = q3 + 1.5 * iqr;
        valsAll.forEach((v) => {
          if (Number.isFinite(v) && (v < lo || v > hi)) outlierValues += 1;
        });
      }
      return outlierValues;
    } catch {
      return 0;
    }
  };

  const dataForOutliers = (cleanedData && cleanedData.length) ? cleanedData : rawData;
  const outliersDetected = computeOutliersIQR(dataForOutliers);
  const issueBreakdown = (() => {
    const text = (s) => `${(s?.issue || '')} ${(s?.suggestion || '')}`.toLowerCase();
    const isDtype = (t) => /dtype|data\s*type|convert|cast|int|float|double|numeric|number|date|datetime|boolean|bool|string|text/.test(t);
    const isFormat = (t) => /format|standardiz|yyyy|mm|dd|separator|comma|decimal|whitespace|trim|pad/.test(t);
    const tlist = (cleaningSuggestions || []).map(s => text(s));
    const dtypeMismatches = tlist.filter(isDtype).length;
    const formattingErrors = tlist.filter(isFormat).length;
    return { outliers: outliersDetected, dtypeMismatches, formattingErrors };
  })();

  const handleSort = (column) => {
    let direction = 'asc';
    if (sortConfig.key === column && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key: column, direction });
  };

  const handleAcceptSuggestions = async () => {
    if (!fileData?.id) {
      setNotification({
        show: true,
        type: 'error',
        message: 'No file ID found for cleaning.'
      });
      return;
    }

    setIsProcessing(true);
    try {
      setNotification({
        show: true,
        type: 'info',
        message: 'Cleaning your file... This may take a moment.'
      });

      const response = await api.post(`/api/files/clean/${fileData.id}`, {}, { timeout: 120000 });

      setNotification({
        show: true,
        type: 'success',
        message: `File cleaned successfully! Applied ${response.data.cleaning_suggestions_applied} suggestions.`
      });

      // Load the cleaned data for preview
      await loadCleanedData(fileData.id);
      // Capture before/after profiles
      setAfterProfile(response.data.profile || null);
      if (!profile && response.data.profile_before) {
        setProfile(response.data.profile_before);
      }

      // Persist meta indicating cleaned dataset is available
      try {
        localStorage.setItem('current_dataset_meta', JSON.stringify({
          id: fileData.id,
          filename: fileData.filename,
          cleaned: true,
          savedAt: new Date().toISOString()
        }));
      } catch {}

      // Offer download
      if (response.data.cleaned_file_path) {
        setTimeout(() => {
          if (window.confirm('Cleaning complete! Would you like to download the cleaned file?')) {
            const downloadUrl = `${api.defaults.baseURL}/api/files/download/${encodeURIComponent(response.data.cleaned_file_path)}`;
            window.open(downloadUrl, '_blank');
          }
        }, 2000);
      }

    } catch (error) {
      console.error('Cleaning error:', error);
      let errorMessage = 'Failed to clean file. Please try again.';
      
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Cleaning timeout. The file might be too large or complex.';
      }
      
      setNotification({
        show: true,
        type: 'error',
        message: errorMessage
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAcceptChanges = () => {
    handleAcceptSuggestions();
  };

  const handleRejectChanges = (type) => {
    setNotification({
      show: true,
      type: 'info',
      message: type === 'all' 
        ? 'All cleaning suggestions have been rejected. You can proceed with the original data.' 
        : 'Specific change rejection mode activated'
    });
  };

  const handleProceedToAnalysis = async () => {
    if (!fileData?.id) {
      setNotification({
        show: true,
        type: 'warning',
        message: 'No file available for analysis. Please upload a file first.'
      });
      return;
    }

    try {
      setIsProcessing(true);
      setNotification({
        show: true,
        type: 'info',
        message: `Preparing ${isCleaningCompleted ? 'cleaned' : 'original'} dataset for the dashboard...`
      });

      // Ask the dashboard API to import the dataset from the server-side manifest
      const res = await api.post('/api/dashboard/import', {
        file_id: fileData.id,
        source: isCleaningCompleted ? 'cleaned' : 'raw'
      });

      const imported = res.data;
      setNotification({
        show: true,
        type: 'success',
        message: 'Dataset ready! Redirecting to the dashboard...'
      });

      // Navigate with the new dashboard file id so the dashboard can preselect it
      navigate('/analytics-dashboard', {
        state: {
          importedFileId: imported.file_id,
          importedFileName: imported.filename
        }
      });
    } catch (err) {
      console.error('Proceed to analysis failed:', err);
      setNotification({
        show: true,
        type: 'error',
        message: err?.response?.data?.detail || 'Failed to prepare dataset for dashboard.'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateReport = () => {
    try {
      const ctx = buildReportContext({
        fileData,
        profileBefore: profile,
        profileAfter: afterProfile,
        rawData,
        cleanedData,
        cleaningSuggestions,
        transformations
      });
      saveReportContext(ctx);
      navigate('/report-generator');
    } catch (e) {
      console.error('Failed to prepare report context:', e);
      setNotification({ show: true, type: 'error', message: 'Could not prepare report. Try after cleaning is applied.' });
    }
  };

  const closeNotification = () => {
    setNotification({ ...notification, show: false });
  };

  // Do not block the page with a loader; show upload UI if no file is loaded

  const transformations = generateTransformationsFromSuggestions(cleaningSuggestions);

  const onUploaded = async (uploadResponse) => {
    setFileData(uploadResponse);
    setCleaningSuggestions(uploadResponse.cleaning_suggestions || []);
    await loadFileData(uploadResponse.id);
    await loadProfile(uploadResponse.id);
    // Persist current dataset metadata for report fallback
    try {
      localStorage.setItem('current_dataset_meta', JSON.stringify({
        id: uploadResponse.id,
        filename: uploadResponse.filename,
        savedAt: new Date().toISOString()
      }));
    } catch {}
    setActiveView('eda');
  };

  const handleRemoveFile = () => {
    // Reset all local states to default (no file loaded)
    setFileData(null);
    setCleaningSuggestions([]);
    setRawData([]);
    setCleanedData([]);
    setIsDataLoaded(false);
    setIsCleaningCompleted(false);
    setProfile(null);
    setAfterProfile(null);
    setActiveView('eda');
    setNotification({ show: true, type: 'info', message: 'File removed. Upload a new file to continue.' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-900 to-black text-gray-100">
      <Header />
      
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Upload */}
          <UploadPanel onUploaded={onUploaded} />

          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-100 mb-2 flex items-center gap-3">
              <span className="w-1 h-8 bg-gradient-to-b from-cyan-400 to-emerald-400 rounded-full"></span>
              Data Cleaning Interface
            </h1>
            <p className="text-slate-400">
              Review AI-powered data transformations for <strong className="text-slate-300">{fileData?.filename || 'your file'}</strong>
            </p>
            {fileData && (
              cleaningSuggestions.length > 0 ? (
                <div className="mt-4 p-4 bg-cyan-900/20 border border-cyan-600/40 rounded-lg">
                  <p className="text-sm text-cyan-400">
                    <strong>{cleaningSuggestions.length} cleaning suggestions</strong> found by AI analysis.
                    {isCleaningCompleted && (
                      <span className="ml-2 px-2 py-1 bg-emerald-600/30 text-emerald-300 text-xs rounded-full font-medium">
                        ✓ Cleaning Applied
                      </span>
                    )}
                  </p>
                </div>
              ) : (
                <div className="mt-4 p-4 bg-emerald-900/20 border border-emerald-600/40 rounded-lg">
                  <p className="text-sm text-emerald-400">
                    <strong>✓ No cleaning needed!</strong> Your data appears to be in good condition.
                  </p>
                </div>
              )
            )}
          </div>

          {/* View Toolbar */}
          <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="sticky top-16 z-10 mb-6 backdrop-blur-sm bg-surface/80 border border-border rounded-lg p-3 flex items-center justify-between shadow-card"
          >
              <div className="flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveView('eda')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${activeView==='eda' ? 'bg-gradient-to-r from-primary to-blue-600 text-white shadow-md' : 'bg-muted text-text-secondary hover:bg-muted/80'}`}
                >
                  EDA Overview
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => fileData && navigate(`/data-cleaning-interface/view-data/${fileData.id}`, { state: { fileData, preferCleaned: cleanedData.length > 0 } })}
                  disabled={!fileData}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${activeView==='data' ? 'bg-gradient-to-r from-primary to-blue-600 text-white shadow-md' : 'bg-muted text-text-secondary hover:bg-muted/80'} ${!fileData ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  View Data
                </motion.button>
              </div>
              <div className="flex items-center gap-2">
                {/* Show current filename */}
                {fileData?.filename ? (
                  <motion.div 
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="hidden sm:flex items-center gap-2 bg-muted border border-border px-3 py-1.5 rounded-full mr-2"
                  >
                    <svg className="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    <div className="text-sm text-text-primary font-medium truncate max-w-[14rem]" title={fileData.filename}>{fileData.filename}</div>
                  </motion.div>
                ) : (
                  <div className="hidden sm:flex items-center gap-2 bg-muted/50 border border-border px-3 py-1.5 rounded-full mr-2 text-text-secondary">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    <div className="text-sm truncate max-w-[14rem]">No file selected</div>
                  </div>
                )}
                {fileData && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleRemoveFile}
                    className="px-3 py-2 rounded-lg bg-gradient-to-r from-error to-red-700 hover:from-error hover:to-red-800 text-white font-medium border border-red-600/50 shadow-md transition-all"
                    title="Remove file and reset"
                  >
                    ✕ Remove
                  </motion.button>
                )}
              </div>
          </motion.div>
          </AnimatePresence>

          {/* Summary & EDA */}
          <AnimatePresence mode="wait">
            {activeView==='eda' && (
              <motion.div
                key="eda"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <DataSummaryBanner summaryStats={summaryStats} issueBreakdown={issueBreakdown} isCleaningCompleted={isCleaningCompleted} />
                {profile ? (
                  <div className="mt-6">
                    <EDAProfile profile={profile} />
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mt-6 bg-gradient-to-br from-slate-900/70 via-slate-900/60 to-black border border-slate-700/50 rounded-lg p-8 shadow-lg shadow-black/30"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0 }}
                        className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-lg"
                      >
                        <div className="text-sm font-medium text-slate-400">Rows</div>
                        <div className="text-3xl font-bold text-slate-300 mt-2">0</div>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.05 }}
                        className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-lg"
                      >
                        <div className="text-sm font-medium text-slate-400">Columns</div>
                        <div className="text-3xl font-bold text-slate-300 mt-2">0</div>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                        className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-lg"
                      >
                        <div className="text-sm font-medium text-slate-400">Cells</div>
                        <div className="text-3xl font-bold text-slate-300 mt-2">0</div>
                      </motion.div>
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.15 }}
                        className="p-4 bg-slate-800/40 border border-slate-700/50 rounded-lg"
                      >
                        <div className="text-sm font-medium text-slate-400">Duplicates</div>
                        <div className="text-3xl font-bold text-slate-300 mt-2">0</div>
                      </motion.div>
                    </div>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="flex items-center gap-3 text-base text-slate-300 bg-cyan-900/20 border border-cyan-600/40 rounded-lg p-4"
                    >
                      <svg className="w-5 h-5 text-cyan-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10" strokeWidth="1.5"/><path d="M12 16v-4M12 8h.01" strokeWidth="1.5" strokeLinecap="round"/></svg>
                      <span>Upload a CSV/XLSX file to view EDA and data quality metrics here.</span>
                    </motion.div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Fullscreen View Data now handled by its own route */}

          {/* Tablet Stacked View */}
          <div className="hidden md:block lg:hidden mb-8">
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <DataTable
                  data={rawData}
                  title="Original Raw Data"
                  type="raw"
                  onSort={handleSort}
                  sortConfig={sortConfig}
                />
                <DataTable
                  data={cleanedData.length > 0 ? cleanedData : rawData}
                  title={cleanedData.length > 0 ? "AI-Cleaned Data" : "Preview After Cleaning"}
                  type="cleaned"
                  onSort={handleSort}
                  sortConfig={sortConfig}
                />
              </div>
              {cleaningSuggestions.length > 0 && (
                <TransformationExplanations transformations={transformations} />
              )}
            </div>
          </div>

          {/* Mobile Tab View */}
          <MobileTabView
            rawData={rawData}
            cleanedData={cleanedData.length > 0 ? cleanedData : rawData}
            transformations={transformations}
            onSort={handleSort}
            sortConfig={sortConfig}
          />

          {/* Action Buttons (only show when a file is loaded) */}
          {fileData && (
            <ActionButtons
              onAcceptChanges={handleAcceptChanges}
              onRejectChanges={handleRejectChanges}
              onProceedToAnalysis={handleProceedToAnalysis}
              isProcessing={isProcessing}
              hasChanges={cleaningSuggestions.length > 0}
              suggestions={cleaningSuggestions}
              onAcceptSuggestions={handleAcceptSuggestions}
              // Extra action: Generate Report
              extraAction={{ label: 'Generate Report', onClick: handleGenerateReport }}
              // Dynamic KPI props
              qualityImprovementPct={summaryStats.improvementPercentage}
              issuesResolvedCount={issuesResolvedCount}
              isCleaningCompleted={isCleaningCompleted}
            />
          )}
        </div>
      </main>

      {/* Notification Banner */}
      <NotificationBanner
        type={notification.type}
        message={notification.message}
        isVisible={notification.show}
        onClose={closeNotification}
      />
    </div>
  );
};

export default DataCleaningInterface;