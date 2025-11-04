import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import api from '../../utils/axios';
import { HTML5Backend } from 'react-dnd-html5-backend';
import DataView from './components/DataView';
import SavedDashboardsPanel from './components/SavedDashboardsPanel';
import { motion, AnimatePresence } from 'framer-motion';
import FileUploader from './components/FileUploader';
import DataViewer from './components/DataViewer';
import FilterSidebar from './components/FilterSidebar';
import VisualizationGrid from './components/VisualizationGrid';
import SummaryPanel from './components/SummaryPanel';
import { toast } from 'react-hot-toast';

const AnalyticsDashboard = () => {
  const location = useLocation();
  const [files, setFiles] = useState([]);
  const [selectedFileId, setSelectedFileId] = useState(null);
  const [columns, setColumns] = useState([]);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [visuals, setVisuals] = useState([]);
  const [layout, setLayout] = useState([]);
  const [viewMode, setViewMode] = useState('dashboard'); // 'dashboard' or 'data'
  const [fileData, setFileData] = useState(null);
  const [selectedVisual, setSelectedVisual] = useState(null);
  const [summaryData, setSummaryData] = useState({
    summary: '',
    insights: [],
    correlations: [],
    trends: [],
    recommendations: []
  });
  const [isGettingInsights, setIsGettingInsights] = useState(false);
  const [savedDashboards, setSavedDashboards] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeDashboard, setActiveDashboard] = useState(null);

  useEffect(() => {
    if (selectedFileId) {
      fetchColumns(selectedFileId);
    }
  }, [selectedFileId]);

  // Handle navigation from Data Cleaning: preselect imported file
  useEffect(() => {
    const importedFileId = location.state?.importedFileId;
    const importedFileName = location.state?.importedFileName;
    if (importedFileId) {
      // Seed files list if needed
      setFiles(prev => {
        const exists = prev.some(f => f.id === importedFileId);
        if (exists) return prev;
        return [
          ...prev,
          { id: importedFileId, name: importedFileName || 'Imported Dataset', columns: [], rowCount: undefined, columnCount: undefined }
        ];
      });
      setSelectedFileId(importedFileId);
      // Fetch columns immediately
      fetchColumns(importedFileId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset insights when visuals cleared
  useEffect(() => {
    if (visuals.length === 0) {
      setSummaryData({
        summary: '',
        insights: [],
        correlations: [],
        trends: [],
        recommendations: []
      });
    }
  }, [visuals]);

  const fetchFileData = async (fileId) => {
    try {
      const response = await api.get(`/api/dashboard/file/${fileId}/data?limit=30`);
      setFileData(response.data);
    } catch (error) {
      console.error('Error fetching file data:', error);
    }
  };

  const handleViewModeToggle = () => {
    if (viewMode === 'dashboard') {
      if (!selectedFileId) {
        toast.error('Please select a file first');
        return;
      }
      fetchFileData(selectedFileId);
      setViewMode('data');
    } else {
      setViewMode('dashboard');
    }
  };

  const handleUpload = async (uploadedFiles) => {
    const newFiles = [];
    for (let file of uploadedFiles) {
      // Validate file type
      if (!file.name.toLowerCase().match(/\.(csv|xlsx|xls)$/)) {
        // Silent validation error
        continue;
      }

      const formData = new FormData();
      formData.append('file', file);

      try {
        console.log('Uploading file:', file.name);
        const res = await api.post('/api/dashboard/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: () => {}
        });
        console.log('Upload response:', res.data);

        // Immediately fetch column data with types
        const columnsRes = await api.get(`/api/dashboard/file/${res.data.file_id}/columns`);
        console.log('Column data received:', columnsRes.data);

        if (!columnsRes.data || !Array.isArray(columnsRes.data.columns)) {
          throw new Error('Invalid column data received from server');
        }

        newFiles.push({
          id: res.data.file_id,
          name: file.name,
          columns: columnsRes.data.columns, // Store typed columns
          rowCount: res.data.row_count,
          columnCount: res.data.column_count
        });

      } catch (error) {
        // Provide a clear, user-friendly error toast while preserving console details for debugging
        const status = error?.response?.status;
        const detail = error?.response?.data?.detail
          || error?.response?.data?.message
          || (typeof error?.response?.data === 'string' ? error.response.data : null)
          || error?.friendlyMessage
          || error?.message
          || 'Unexpected error during upload.';

        console.error('Upload/column fetch error:', {
          file: file?.name,
          status,
          detail,
          url: error?.config?.url,
          data: error?.response?.data,
        });

        // Only show one toast per failing file to avoid noise
        const prefix = status ? `[${status}] ` : '';
        const where = error?.config?.url?.includes('/columns') ? 'Fetching columns failed' : 'Upload failed';
        // Use a compact error to help the user
        try { toast.error(`${where}: ${prefix}${detail}`); } catch (_) {}
      }
    }

    if (newFiles.length > 0) {
      // Update files list
      setFiles(prev => [...prev, ...newFiles]);
      
      // Set selected file and its columns
      const firstNewFile = newFiles[0];
      if (!selectedFileId) {
        setSelectedFileId(firstNewFile.id);
        setColumns(firstNewFile.columns); // Set columns immediately
      }

      // Log the state updates
      console.log('Updated state after file upload:', {
        newFiles,
        selectedFileId: firstNewFile.id,
        columns: firstNewFile.columns
      });
    }
  };

  const fetchColumns = async (fileId) => {
    if (!fileId) {
      console.warn('No file ID provided to fetchColumns');
      return;
    }

    console.log('Fetching columns for file:', fileId);
    const loadingId = toast.loading('Loading columns...');
    
    try {
      const res = await api.get(`/api/dashboard/file/${fileId}/columns`);
      console.log('Columns response:', res.data);
      
      if (!res.data || !Array.isArray(res.data.columns)) {
        throw new Error('Invalid column data received from server');
      }
      
      // Log column data before setting state
      console.log('Setting columns state with:', {
        count: res.data.columns.length,
        sample: res.data.columns[0],
        allColumns: res.data.columns
      });

      // Store columns with their types
      setColumns(res.data.columns);
      
      // Update the files array with the new column data
      setFiles(prev => prev.map(f => 
        f.id === fileId 
          ? { ...f, columns: res.data.columns }
          : f
      ));
      
    } catch (error) {
      console.error('Fetch columns error:', {
        error,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data
      });
      setColumns([]); // Reset columns on error
    }
  };

  const handleAddVisual = async (config) => {
    console.log('[AnalyticsDashboard] handleAddVisual called with:', config);
    
    if (!selectedFileId) {
      console.error('[AnalyticsDashboard] No file selected');
      toast.error('Please select a file first');
      return;
    }

    // Validate visualization type requirements
    if (config.visualType === 'scatter' && (!config.xField || !config.yField)) {
      toast.error('Scatter plots require both X and Y axis fields');
      return;
    }

    if (!config.xField && !config.yField && (config.visualType !== 'card' && config.visualType !== 'map')) {
      toast.error('Please select at least one field for visualization');
      return;
    }

    if (config.visualType === 'card' && !config.yField) {
      toast.error('Card visualization requires a Y-axis field');
      return;
    }

    console.log('[AnalyticsDashboard] Current selected file ID:', selectedFileId);
  // Silent visualization creation (no loading toast)
    
    const requestData = {
      ...config,
      file_id: selectedFileId,
      visualType: config.visualType || 'bar',
      xField: config.xField || null,
      yField: config.yField || null,
      title: config.title || 'New Visualization',
      aggregate: config.aggregate || 'sum',
      sort: config.sort || 'desc'
    };
    
    console.log('[AnalyticsDashboard] Making API request to /api/dashboard/visualize with:', requestData);
    
    try {
      // Donut uses server 'pie' data but renders as donut client-side
      const serverType = config.visualType === 'donut' ? 'pie' : config.visualType;

      // Map visual: build client-side from data preview (no server aggregation)
      if (config.visualType === 'map') {
        // Fetch more rows for a better map; cap to 1000 to keep it light
        let preview;
        try {
          preview = await api.get(`/api/dashboard/file/${selectedFileId}/data?limit=1000`);
        } catch (err) {
          const status = err?.response?.status;
          const detail = err?.response?.data?.detail
            || (typeof err?.response?.data === 'string' ? err.response.data : null)
            || err?.message
            || 'Failed to load dataset preview.';
          console.error('[Map] Preview load error:', { status, detail, fileId: selectedFileId, url: err?.config?.url });
          try { toast.error(`[${status || 'Error'}] ${detail}. If this is a saved dashboard after a server restart, please re-upload or re-import the dataset.`); } catch (_) {}
          return;
        }
        const rows = Array.isArray(preview.data?.data) ? preview.data.data : [];
        const latKey = config.latField;
        const lngKey = config.lngField;
        const valKey = config.yField || null; // optional size
        const legendKey = config.legendField || null; // optional legend
        const locationKey = config.locationField || null; // optional single-field location

        // Minimal country centroids for out-of-the-box COUNTRY mapping
        const COUNTRY_CENTROIDS = {
          'usa': [39.8283, -98.5795], 'united states': [39.8283, -98.5795], 'united states of america': [39.8283, -98.5795],
          'canada': [56.1304, -106.3468], 'mexico': [23.6345, -102.5528],
          'brazil': [-14.2350, -51.9253], 'argentina': [-38.4161, -63.6167],
          'uk': [55.3781, -3.4360], 'united kingdom': [55.3781, -3.4360], 'england': [52.3555, -1.1743], 'scotland': [56.4907, -4.2026],
          'ireland': [53.1424, -7.6921],
          'france': [46.2276, 2.2137], 'germany': [51.1657, 10.4515], 'spain': [40.4637, -3.7492], 'portugal': [39.3999, -8.2245],
          'italy': [41.8719, 12.5674], 'sweden': [60.1282, 18.6435], 'norway': [60.4720, 8.4689], 'denmark': [56.2639, 9.5018],
          'finland': [61.9241, 25.7482], 'netherlands': [52.1326, 5.2913], 'belgium': [50.5039, 4.4699], 'switzerland': [46.8182, 8.2275],
          'austria': [47.5162, 14.5501], 'poland': [51.9194, 19.1451], 'czech republic': [49.8175, 15.4730], 'czechia': [49.8175, 15.4730],
          'india': [20.5937, 78.9629], 'china': [35.8617, 104.1954], 'japan': [36.2048, 138.2529], 'south korea': [35.9078, 127.7669],
          'australia': [-25.2744, 133.7751], 'new zealand': [-40.9006, 174.8860],
          'south africa': [-30.5595, 22.9375], 'nigeria': [9.0820, 8.6753], 'egypt': [26.8206, 30.8025],
          'russia': [61.5240, 105.3188], 'turkey': [38.9637, 35.2433], 'israel': [31.0461, 34.8516], 'uae': [23.4241, 53.8478], 'united arab emirates': [23.4241, 53.8478],
          'singapore': [1.3521, 103.8198], 'malaysia': [4.2105, 101.9758], 'indonesia': [-0.7893, 113.9213], 'philippines': [12.8797, 121.7740],
          'thailand': [15.8700, 100.9925], 'vietnam': [14.0583, 108.2772],
          'chile': [-35.6751, -71.5430], 'peru': [-9.1900, -75.0152], 'colombia': [4.5709, -74.2973]
        };

        let pts = [];
        if (latKey && lngKey) {
          // Direct lat/lng usage
          pts = rows
            .map(r => ({
              lat: Number(r?.[latKey]),
              lng: Number(r?.[lngKey]),
              value: valKey ? Number(r?.[valKey]) : 1,
              legend: legendKey ? String(r?.[legendKey] ?? '') : undefined,
              name: r?.[config.xField] ?? undefined
            }))
            .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));
        } else if (locationKey) {
          // Aggregate by location then map to country centroids if possible
          const agg = new Map();
          for (const r of rows) {
            const key = String(r?.[locationKey] ?? '').trim();
            if (!key) continue;
            const v = valKey ? Number(r?.[valKey]) : 1;
            const curr = agg.get(key) || { value: 0, count: 0, sample: r };
            curr.value += Number.isFinite(v) ? v : 0;
            curr.count += 1;
            agg.set(key, curr);
          }
          const toLowerKey = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
          pts = Array.from(agg.entries()).map(([loc, info]) => {
            const ll = COUNTRY_CENTROIDS[toLowerKey(loc)];
            return ll ? {
              lat: ll[0],
              lng: ll[1],
              value: valKey ? info.value : info.count,
              legend: legendKey ? String(info.sample?.[legendKey] ?? '') : undefined,
              name: loc
            } : null;
          }).filter(Boolean);
        }

        const visualId = Date.now();
        const newVisual = {
          id: visualId,
          type: 'map',
          visualType: 'map',
          title: config.title || 'Map',
          xField: null,
          yField: config.yField || '',
          latField: latKey,
          lngField: lngKey,
          legendField: legendKey || '',
          data: pts,
          color: config.color || '#3b82f6',
          xLabel: 'Longitude',
          yLabel: 'Latitude',
          fileId: selectedFileId,
          options: { ...(config.options || {}), showLegend: Boolean(legendKey) }
        };
        const newLayout = { i: String(visualId), x: 0, y: Infinity, w: 8, h: 6, minW: 6, minH: 5, maxW: 12, maxH: 12 };
        setVisuals(prev => [...prev, newVisual]);
        setLayout(prev => [...prev, newLayout]);
        return;
      }

      if (config.visualType === 'table') {
        // Client-side table: fetch a small preview of the dataset
        const preview = await api.get(`/api/dashboard/file/${selectedFileId}/data?limit=100`);
        const rows = Array.isArray(preview.data?.data) ? preview.data.data : [];
        const cols = Array.isArray(rows) && rows.length > 0 ? Object.keys(rows[0]) : [];
        const visualId = Date.now();
        const newVisual = {
          id: visualId,
          type: 'table',
          visualType: 'table',
          title: config.title || 'Table',
          xField: null,
          yField: config.yField,
          aggregate: null,
          sort: null,
          data: [],
          table: { columns: cols, rows },
          color: '#005AE0',
          xLabel: '',
          yLabel: '',
          fileId: selectedFileId
        };
        const { w, h } = { w: 8, h: 6 };
        const newLayout = {
          i: visualId.toString(), x: 0, y: 0, w: Math.min(w, 12), h, minW: 4, minH: 4, maxW: 12, maxH: 12
        };
        setVisuals(prev => [...prev, newVisual]);
        setLayout(prev => [...prev, newLayout]);
        return;
      }

      const res = await api.post('/api/dashboard/visualize', { ...requestData, visualType: serverType });
      console.log('[AnalyticsDashboard] API Response:', {
        status: res.status,
        headers: res.headers,
        data: res.data
      });
      
      if (!res.data || typeof res.data !== 'object') {
        console.error('[AnalyticsDashboard] Invalid response format:', res.data);
        toast.error('Invalid response from server', { id: loadingId });
        return;
      }
      
      const { data } = res.data;
      console.log('[AnalyticsDashboard] Extracted data:', data);
      
      const selectedFile = files.find(f => f.id === selectedFileId);
      const visual = {
        id: Date.now(),
        type: config.visualType,
        visualType: config.visualType,
        data,
        title: config.title,
        xLabel: config.xField || '',
        yLabel: config.yField || '',
        fileName: selectedFile ? selectedFile.name : '',
        fileId: selectedFileId,
        options: config.options || {}
      };
      
      if (!Array.isArray(data)) {
        console.error('[AnalyticsDashboard] Data is not an array:', data);
        toast.error('Invalid data format received from server', { id: loadingId });
        return;
      }
      
      if (data.length === 0) {
        console.warn('[AnalyticsDashboard] Empty data array received');
        toast.error('No data available for this visualization. The selected fields might not contain any valid data.', { id: loadingId });
        return;
      }
      
      // Validate data format
      if (!data.every(item => 'name' in item && 'value' in item)) {
        console.error('[AnalyticsDashboard] Invalid data format:', data[0]);
        toast.error('Data format is invalid. Expected {name, value} pairs.', { id: loadingId });
        return;
      }
      
      // Validate numeric values
      if (!data.every(item => typeof item.value === 'number')) {
        console.error('[AnalyticsDashboard] Non-numeric values found:', data.find(item => typeof item.value !== 'number'));
        toast.error('Invalid numeric data. Please check the selected fields.', { id: loadingId });
        return;
      }
      const visualId = Date.now();
      const newVisual = {
        id: visualId,
        type: config.visualType,
        visualType: config.visualType,
        title: config.title || 'New Visual',
        xField: config.xField,
        yField: config.yField,
        aggregate: config.aggregate,
        sort: config.sort,
        data: data.map(item => ({
          name: String(item.name),
          value: Number(item.value)
        })),
        color: config.color || '#005AE0',
        xLabel: config.xField,
        yLabel: `${config.yField} ${config.aggregate ? `(${config.aggregate})` : ''}`,
        filters: config.filters || []
      };
      console.log('[AddVisual] New visual:', newVisual);
      const getDefaultSize = (type) => {
        switch (type) {
          case 'pie':
            return { w: 6, h: 4 }; // Square aspect ratio for pie charts
          case 'card':
            return { w: 3, h: 2 }; // Smaller size for number cards
          case 'bar':
          case 'line':
          case 'area':
          default:
            return { w: 6, h: 4 }; // Standard size for other charts
        }
      };

      // Calculate optimal position for new visualization
      const lastLayout = layout[layout.length - 1] || { x: 0, y: 0 };
      const nextX = (lastLayout.x + lastLayout.w) % 12;
      const nextY = nextX === 0 ? lastLayout.y + lastLayout.h : lastLayout.y;

      const { w, h } = getDefaultSize(config.visualType);
      const newLayout = {
        i: visualId.toString(),
        x: nextX,
        y: nextY,
        w: Math.min(w, 12),  // Ensure width doesn't exceed grid
        h: h,
        minW: 3,
        minH: 4,  // Increased minimum height for better visibility
        maxW: 12,
        maxH: 8
      };
      
      // Update state in a single batch to ensure consistency
      setVisuals(prev => [...prev, newVisual]);
      setLayout(prev => [...prev, newLayout]);
      // No success toast to reduce noise
    } catch (error) {
      // Silent error, keep console for debugging
      console.error('Failed to create visualization:', error);
      console.error('[AddVisual] Add visual error:', error);
    }
  };

  const handleUpdateVisual = (id, updates) => {
    setVisuals(prev => prev.map(v => v.id === id ? { ...v, ...updates } : v));
  };

  // Dashboard History Functions
  const fetchSavedDashboards = async () => {
    try {
      // Get from history endpoint
      const response = await api.get('/api/dashboard/history/list');
      if (response.data && response.data.dashboards && Array.isArray(response.data.dashboards)) {
        setSavedDashboards(response.data.dashboards);
      } else {
        setSavedDashboards([]); // Initialize as empty array if no dashboards
        console.warn('No dashboards found in response:', response.data);
      }
    } catch (error) {
      console.warn('Error loading saved dashboards:', error);
      setSavedDashboards([]); // Initialize as empty array on error
      toast.error('Failed to load saved dashboards');
    }
  };

  const handleSaveDashboard = async (dashboardData) => {
  // Silent save (no toasts here)
    try {
      const selectedFile = files.find(f => f.id === selectedFileId);
      const dashboard = {
        ...dashboardData,
        file_id: selectedFileId,
        fileId: selectedFileId, // duplicate key for compatibility
        fileName: selectedFile?.name || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Save to history endpoint
      const response = await api.post('/api/dashboard/history/save', dashboard);
      
      if (response.data) {
        setSavedDashboards(prev => Array.isArray(prev) ? [response.data, ...prev] : [response.data]);
        // No toast
      } else {
        throw new Error('No data received from server');
      }
    } catch (error) {
      console.error('Error saving dashboard:', error);
    }
  };

  const handleLoadDashboard = async (dashboard) => {
  // Silent load
    try {
      // Try to switch files and fetch columns, but don't block loading visuals/layout
      const dashFileId = dashboard.file_id || dashboard.fileId;
      const shouldFetch = !!dashFileId && (dashFileId !== selectedFileId || columns.length === 0);
      if (dashFileId && dashFileId !== selectedFileId) {
        // Seed files list with saved name if not present
        setFiles(prev => {
          const exists = prev.some(f => f.id === dashFileId);
          if (exists) return prev;
          return [
            ...prev,
            {
              id: dashFileId,
              name: dashboard.fileName || 'Saved Dataset',
              columns: []
            }
          ];
        });
        setSelectedFileId(dashFileId);
      }
      if (shouldFetch) {
        try {
          await fetchColumns(dashFileId);
        } catch (e) {
          console.warn('Columns not loaded; proceeding to load visuals as-is', e);
        }
      }

      setVisuals(dashboard.visuals || []);
      setLayout(dashboard.layout || []);
      setActiveDashboard(dashboard);
      // No toast
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  const handleUpdateDashboard = async (updates = {}) => {
    if (!activeDashboard?.id) {
      toast.error('No dashboard is currently loaded');
      return;
    }
    try {
      const selectedFile = files.find(f => f.id === selectedFileId);
      const payload = {
        name: updates.name ?? activeDashboard.name,
        timestamp: new Date().toISOString(),
        layout: layout,
        visuals: visuals,
        file_id: selectedFileId,
        fileId: selectedFileId,
        fileName: selectedFile?.name || activeDashboard.fileName || ''
      };

      const res = await api.put(`/api/dashboard/history/${activeDashboard.id}`, payload);
      const updated = res.data;
      setSavedDashboards(prev => prev.map(d => d.id === updated.id ? updated : d));
      setActiveDashboard(updated);
      // Show a single success toast for update
      toast.success('Dashboard updated successfully');
    } catch (error) {
      toast.error(`Failed to update dashboard: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleNewDashboard = (options = { keepDataset: true }) => {
    // Start a fresh dashboard; by default keep the current dataset selected
    setVisuals([]);
    setLayout([]);
    setActiveDashboard(null);
    // Optionally clear dataset selection
    if (options?.keepDataset === false) {
      setSelectedFileId(null);
      setColumns([]);
      setFileData(null);
    }
    setViewMode('dashboard');
    toast.success('Started a new dashboard');
  };

  const handleDeleteDashboard = async (dashboardId) => {
    try {
      await api.delete(`/api/dashboard/history/${dashboardId}`);
      setSavedDashboards(prev => prev.filter(d => d.id !== dashboardId));
      // Silent success
    } catch (error) {
      console.error('Failed to delete dashboard:', error);
    }
  };

  // Remove the currently selected dataset from the list and clear selection
  const handleRemoveSelectedFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
    if (selectedFileId === fileId) {
      setSelectedFileId(null);
      setColumns([]);
      setFileData(null);
    }
    toast.success('Dataset removed');
  };

  // Load saved dashboards on mount
  useEffect(() => {
    fetchSavedDashboards();
  }, []);

  const generateSummary = async () => {
    if (visuals.length === 0) {
      setSummaryData({
        summary: 'Add some visualizations to generate a summary.',
        insights: [],
        correlations: [],
        trends: [],
        recommendations: []
      });
      try { localStorage.removeItem('dashboard_insights'); } catch {}
      return;
    }

  // Keep insights generation silent to reduce toast noise
    setIsGettingInsights(true);
    try {
      // Only call visualization summary; file_id optional
      const chartsWithData = visuals
        .filter(v => Array.isArray(v.data) && v.data.length > 0)
        .map(v => {
          // For map charts, normalize the data to {name, value} format for API
          const vtype = (v.type || v.visualType || '').toLowerCase();
          let dataToSend = v.data;
          
          if (vtype === 'map') {
            // Normalize map data from {lat, lng, value, name, legend} to {name, value}
            dataToSend = v.data.map(point => ({
              name: point.name || `${point.lat}, ${point.lng}`,
              value: point.value || 1
            }));
          }
          
          return {
            type: v.type || v.visualType,
            title: v.title,
            data: dataToSend,
            xField: v.xField,
            yField: v.yField,
            aggregate: v.aggregate
          };
        });

      console.log('[Insights] Sending charts:', chartsWithData.map(c => ({ type: c.type, len: Array.isArray(c.data) ? c.data.length : 0 })));

      const visualSummaryRes = await api.post('/api/dashboard/visualization/summary?concise=1', {
        file_id: selectedFileId || undefined,
        visuals: chartsWithData
      });
      
      console.log('[Insights] Response:', visualSummaryRes.status, visualSummaryRes.data);
  const serverSummary = typeof visualSummaryRes.data?.summary === 'string' ? visualSummaryRes.data.summary : '';
  const serverInsights = Array.isArray(visualSummaryRes.data?.insights) ? visualSummaryRes.data.insights : [];

      // Client-side fallback: if server returns empty or only the generic fallback, compute concise insights locally
      const fallbackNeeded = serverInsights.length === 0 || (serverInsights.length === 1 && /No charts with data/i.test(serverInsights[0]));

      const localInsights = fallbackNeeded ? computeLocalConciseInsights(visuals) : serverInsights;

      const nextSummary = {
        summary: serverSummary,
        insights: localInsights,
        correlations: [],
        trends: [],
        recommendations: []
      };
      setSummaryData(nextSummary);
      // Persist insights and lightweight chart metadata for the report generator
      try {
        const chartMeta = chartsWithData.map(c => ({ type: c.type, title: c.title })).slice(0, 8);
        localStorage.setItem('dashboard_insights', JSON.stringify({
          summary: serverSummary,
          insights: localInsights,
          charts: chartMeta
        }));
      } catch {}
      // Persist insights for report generator to consume later
      try {
        localStorage.setItem('dashboard_insights', JSON.stringify(localInsights));
        const visualsSnapshot = visuals.map(v => ({
          id: v.id,
          type: v.type || v.visualType,
          title: v.title || (v.type || 'Chart'),
        }));
        localStorage.setItem('dashboard_visuals', JSON.stringify(visualsSnapshot));
      } catch {}
      
      // No toast
    } catch (error) {
      console.error('Failed to generate insights:', error);
      console.error('Summary error:', error);
      setSummaryData({
        summary: 'Unable to generate summary. Please try again.',
        insights: [],
        correlations: [],
        trends: [],
        recommendations: []
      });
      try { localStorage.removeItem('dashboard_insights'); } catch {}
    } finally {
      setIsGettingInsights(false);
    }
  };

  // --- Local concise insight generator (fallback when server cannot compute) ---
  const computeLocalConciseInsights = (visualsArray) => {
    try {
      const lines = [];
      visualsArray.forEach((v, idx) => {
        const vtype = String(v?.type || '').toLowerCase();
        const data = Array.isArray(v?.data) ? v.data : [];
        if (data.length === 0) return; // skip empty charts

        // Normalize to [name, value] numeric
        const items = data.map(p => {
          const name = String(p?.name ?? '');
          const valNum = typeof p?.value === 'number' ? p.value : Number(p?.value);
          return [name, Number.isFinite(valNum) ? valNum : null];
        });
        const itemsNum = items.filter(([, val]) => val !== null);
        const metric = (v?.yField && v?.aggregate) ? `${v.aggregate} ${v.yField}` : (v?.yField || v?.aggregate || 'value');

        const formatValue = (value) => {
          if (value == null || !Number.isFinite(value)) return 'N/A';
          const abs = Math.abs(value);
          if (abs >= 1_000_000_000) return `${(value/1_000_000_000).toFixed(1)}B`;
          if (abs >= 1_000_000) return `${(value/1_000_000).toFixed(1)}M`;
          if (abs >= 1_000) return `${(value/1_000).toFixed(1)}K`;
          return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(2);
        };

        const pct = (part, total) => total > 0 ? ((part/total)*100) : 0;

        if (vtype === 'bar' || vtype === 'histogram') {
          if (itemsNum.length === 0) return;
          if (itemsNum.length === 1) {
            const [n, val] = itemsNum[0];
            lines.push(`${idx+1}. ${metric} ${formatValue(val)} at ${n}`);
          } else if (itemsNum.length === 2) {
            const [[n1,v1],[n2,v2]] = itemsNum;
            if (v1 >= v2) {
              lines.push(`${idx+1}. ${n1} ${metric} ${formatValue(v1)} > ${n2} ${formatValue(v2)} (+${formatValue(v1 - v2)})`);
            } else {
              lines.push(`${idx+1}. ${n2} ${metric} ${formatValue(v2)} > ${n1} ${formatValue(v1)} (+${formatValue(v2 - v1)})`);
            }
          } else {
            const sorted = [...itemsNum].sort((a,b) => b[1]-a[1]);
            const [t1,t2] = [sorted[0], sorted[1]];
            lines.push(`${idx+1}. Highest ${metric} ${formatValue(t1[1])} at ${t1[0]} (+${formatValue(t1[1]-t2[1])} vs next)`);
          }
          return;
        }

        if (vtype === 'line' || vtype === 'area') {
          const series = itemsNum.map(([,val]) => val);
          if (series.length === 0) return;
          if (series.length >= 2) {
            const first = series[0];
            const last = series[series.length-1];
            const direction = last > first ? 'increasing' : (last < first ? 'decreasing' : 'flat');
            lines.push(`${idx+1}. ${metric} ${direction}; latest ${formatValue(last)}`);
          } else {
            lines.push(`${idx+1}. ${metric} latest ${formatValue(series[0])}`);
          }
          return;
        }

        if (vtype === 'pie') {
          const total = itemsNum.reduce((s, [,val]) => s + val, 0);
          if (itemsNum.length === 0 || total === 0) return;
          if (itemsNum.length === 1) {
            const [n,val] = itemsNum[0];
            lines.push(`${idx+1}. ${n} ${formatValue(val)} (${pct(val,total).toFixed(1)}%)`);
          } else if (itemsNum.length === 2) {
            const [[n1,v1],[n2,v2]] = itemsNum;
            if (v1 >= v2) {
              lines.push(`${idx+1}. ${n1} share > ${n2} by ${(pct(v1-v2,total)).toFixed(1)}pp`);
            } else {
              lines.push(`${idx+1}. ${n2} share > ${n1} by ${(pct(v2-v1,total)).toFixed(1)}pp`);
            }
          } else {
            const sorted = [...itemsNum].sort((a,b) => b[1]-a[1]);
            const [t1,t2] = [sorted[0], sorted[1]];
            lines.push(`${idx+1}. Largest share ${t1[0]} (${pct(t1[1], total).toFixed(1)}%), +${pct(t1[1]-t2[1], total).toFixed(1)}pp vs next`);
          }
          return;
        }

        if (vtype === 'card') {
          const val = itemsNum[0]?.[1];
          if (val == null) return;
          const valStr = Number.isInteger(val) ? val.toLocaleString() : Number(val).toFixed(2);
          lines.push(`${idx+1}. ${metric} is ${valStr}`);
          return;
        }

        if (vtype === 'map') {
          // For map, data has {lat, lng, value, name, legend}
          const mapData = Array.isArray(v?.data) ? v.data : [];
          if (mapData.length === 0) return;
          
          const mapValues = mapData.map(p => Number.isFinite(Number(p?.value)) ? Number(p.value) : 1).filter(Number.isFinite);
          if (mapValues.length === 0) return;
          
          const total = mapValues.reduce((s, v) => s + v, 0);
          const avg = total / mapValues.length;
          const max = Math.max(...mapValues);
          const min = Math.min(...mapValues);
          const maxPoint = mapData.find(p => Number(p?.value) === max);
          
          const formatValue = (value) => {
            if (value == null || !Number.isFinite(value)) return 'N/A';
            const abs = Math.abs(value);
            if (abs >= 1_000_000_000) return `${(value/1_000_000_000).toFixed(1)}B`;
            if (abs >= 1_000_000) return `${(value/1_000_000).toFixed(1)}M`;
            if (abs >= 1_000) return `${(value/1_000).toFixed(1)}K`;
            return Number.isInteger(value) ? value.toLocaleString() : value.toFixed(2);
          };
          
          if (mapData.length === 1) {
            const point = mapData[0];
            lines.push(`${idx+1}. 🗺️ Geographic data: ${point.name || 'Location'} with value ${formatValue(point.value)}`);
          } else {
            lines.push(`${idx+1}. 🗺️ ${mapData.length} geographic points; highest at ${maxPoint?.name || 'Peak'} (${formatValue(max)}), avg ${formatValue(avg)}`);
          }
          return;
        }
      });
      return lines.length ? lines : ['No charts with data available for insights'];
    } catch (e) {
      console.error('[Insights] Local fallback error:', e);
      return ['No charts with data available for insights'];
    }
  };

  const handleRemoveVisual = (id) => {
    setVisuals(prev => prev.filter(v => v.id !== id));
    setLayout(prev => prev.filter(l => l.i !== String(id)));
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-black text-white">
        <header className="bg-gray-900/95 backdrop-blur-md border-b border-gray-700/50 p-4 flex justify-between items-center shadow-lg sticky top-0 z-40">
          <div className="flex items-center space-x-6">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => window.location.href = '/data-cleaning-interface'}
              className="p-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:shadow-xl transition-all"
              title="Go back to Data Cleaning Interface"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </motion.button>
            <div className="flex flex-col">
              <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-emerald-400 to-blue-400 bg-clip-text text-transparent drop-shadow-2xl">
                Analytics Dashboard
              </h1>
              <p className="text-xs text-gray-400 mt-1 font-semibold tracking-widest">Advanced Data Insights & Visualization</p>
            </div>
            {selectedFileId && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleViewModeToggle}
                  className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white rounded-lg shadow-lg shadow-cyan-900/40 hover:shadow-xl transition-all transform hover:scale-105 flex items-center space-x-2 font-medium"
                >
                  {viewMode === 'dashboard' ? (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                      <span>View Data</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                      <span>View Dashboard</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-slate-700 to-slate-600 hover:from-slate-600 hover:to-slate-500 border border-slate-600/50 text-slate-200 hover:text-slate-100 transition-all font-medium shadow-lg">
            {isSidebarOpen ? 'Close Sidebar' : 'Open Sidebar'}
          </button>
        </header>

        <div className="flex relative">
          {isSidebarOpen && (
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              className="w-72 bg-gray-800/95 backdrop-blur-md border-r border-gray-700/50 shadow-2xl"
            >
              <div className="p-4">
                <FilterSidebar
                  isOpen={isSidebarOpen}
                  onClose={() => setIsSidebarOpen(false)}
                  columns={columns}
                  onAddVisual={handleAddVisual}
                  selectedVisual={selectedVisual}
                  onSelectVisual={setSelectedVisual}
                  onUpdateVisual={handleUpdateVisual}
                />
              </div>
            </motion.div>
          )}

          <main className="flex-1 p-6 space-y-6 bg-gradient-to-br from-gray-900/50 via-black/30 to-gray-950">
            {viewMode === 'dashboard' ? (
              <>
                <div className="bg-gray-800/60 backdrop-blur-md rounded-xl shadow-2xl border border-gray-700/50 p-6">
                  <FileUploader onUpload={handleUpload} />
                  {files.length > 0 && (
                    <DataViewer
                      files={files}
                      selectedFileId={selectedFileId}
                      onSelectFile={setSelectedFileId}
                      onRemoveSelectedFile={handleRemoveSelectedFile}
                    />
                  )}
                </div>
              </>
            ) : (
              <DataView 
                data={fileData?.data || []} 
                fileName={files.find(f => f.id === selectedFileId)?.name || ''}
                onBackToDashboard={() => setViewMode('dashboard')}
              />
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <VisualizationGrid
                visuals={visuals}
                layout={layout}
                onLayoutChange={setLayout}
                onUpdateVisual={handleUpdateVisual}
                onRemoveVisual={handleRemoveVisual}
                onSelectVisual={setSelectedVisual}
                selectedVisualId={selectedVisual?.id}
              />

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-xl p-0"
              >
                <SummaryPanel {...summaryData} onRefresh={generateSummary} isLoading={isGettingInsights} />
              </motion.div>
            </motion.div>
          </main>

          {/* Right Sidebar for Saved Dashboards */}
          <AnimatePresence>
            {showRightSidebar ? (
              <motion.div
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="shrink-0 z-30"
              >
                <SavedDashboardsPanel
                  savedDashboards={savedDashboards}
                  currentLayout={layout}
                  currentVisuals={visuals}
                  currentFileId={selectedFileId}
                  files={files}
                  onSave={handleSaveDashboard}
                  onUpdate={handleUpdateDashboard}
                  onNew={handleNewDashboard}
                  onLoad={handleLoadDashboard}
                  onDelete={handleDeleteDashboard}
                  activeDashboard={activeDashboard}
                  onClose={() => setShowRightSidebar(false)}
                />
              </motion.div>
            ) : (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                onClick={() => setShowRightSidebar(true)}
                className="fixed right-4 top-20 p-2 bg-gray-800 rounded-full shadow-lg hover:bg-gray-700 text-blue-400 z-50"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {!isSidebarOpen && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setIsSidebarOpen(true)}
            className="fixed left-4 top-4 p-2 bg-gray-800 rounded-full shadow-lg z-50"
          >
            <svg
              className="w-6 h-6 text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </motion.button>
        )}
      </div>
    </DndProvider>
  );
};

export default AnalyticsDashboard;