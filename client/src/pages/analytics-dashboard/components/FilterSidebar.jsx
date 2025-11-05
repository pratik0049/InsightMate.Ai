import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';

// Chart type configurations
const VISUAL_TYPES = [
  { value: 'card', label: 'Card', icon: '�' },
  { value: 'line', label: 'Line', icon: '📈' },
  { value: 'bar', label: 'Bar', icon: '📊' },
  { value: 'area', label: 'Area', icon: '�' },
  { value: 'pie', label: 'Pie', icon: '🥧' },
  { value: 'donut', label: 'Donut', icon: '🍩' },
  { value: 'scatter', label: 'Scatter', icon: '💫' },
  { value: 'histogram', label: 'Histogram', icon: '�' },
  { value: 'gauge', label: 'Gauge', icon: '🧭' },
  { value: 'table', label: 'Table', icon: '🧮' },
  { value: 'map', label: 'Map (Bubbles)', icon: '🗺️' },
  { value: 'selection', label: 'Selection Field', icon: '📋' }
];

const AGGREGATES = [
  { value: 'count', label: 'Count' },
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' }
];

const SORTS = [
  { value: 'asc', label: 'Ascending' },
  { value: 'desc', label: 'Descending' }
];

const getValidFieldsForChartType = (chartType = 'bar', columns = []) => {
  // Define valid numeric types
  const numericTypes = ['numeric', 'whole number', 'decimal number', 'number'];
  const categoricalTypes = ['categorical', 'text', 'string'];
  const dateTypes = ['datetime', 'date', 'timestamp'];
  const allTypes = [...numericTypes, ...categoricalTypes, ...dateTypes];

  // Define chart type requirements
  const validTypes = {
    bar: {
      x: [...categoricalTypes, ...dateTypes],
      y: numericTypes
    },
    line: {
      x: [...dateTypes, ...categoricalTypes],
      y: numericTypes
    },
    pie: {
      x: categoricalTypes,
      y: numericTypes
    },
    scatter: {
      x: [...numericTypes, ...dateTypes],
      y: numericTypes
    },
    selection: {
      x: allTypes,
      y: allTypes
    },
    area: {
      x: [...dateTypes, ...categoricalTypes],
      y: numericTypes
    },
    histogram: {
      x: numericTypes,
      y: numericTypes
    },
    card: {
      x: [],
      y: numericTypes
    }
  };

  const allFields = Array.isArray(columns) ? columns : [];
  const recommendedX = validTypes[chartType]?.x || [];
  const recommendedY = validTypes[chartType]?.y || [];

  const xFields = allFields.map(col => ({
    ...col,
    recommended: recommendedX.includes(col.type)
  }));
  const yFields = allFields.map(col => ({
    ...col,
    recommended: recommendedY.includes(col.type)
  }));

  return {
    xFields,
    yFields,
    validTypes: validTypes[chartType] || { x: [], y: [] }
  };
};

const Toast = ({ message, type, onClose }) => {
  const bgColor = type === 'error' ? 'bg-red-500' : 'bg-green-500';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50 }}
      className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2`}
    >
      <span>{message}</span>
      <button onClick={onClose} className="text-white hover:text-gray-200">
        ✕
      </button>
    </motion.div>
  );
};

const FilterSidebar = ({ isOpen, onClose, columns = [], onAddVisual, selectedVisual, onSelectVisual, onUpdateVisual }) => {
  const [visualType, setVisualType] = useState('bar');
  const [title, setTitle] = useState('');
  const [xField, setXField] = useState('');
  const [yField, setYField] = useState('');
  const [latField, setLatField] = useState('');
  const [lngField, setLngField] = useState('');
  const [legendField, setLegendField] = useState('');
  const [locationField, setLocationField] = useState('');
  const [aggregate, setAggregate] = useState('sum');
  const [sort, setSort] = useState('asc');
  const [color, setColor] = useState('#005AE0');
  const [toast, setToast] = useState(null);
  const [showDataLabels, setShowDataLabels] = useState(true);
  const [showPercentOfTotal, setShowPercentOfTotal] = useState(false);

  const chartRequiresXField = (type) => !['card','gauge','table','map'].includes(type);

  // When a visual is selected, populate the form with its data
  React.useEffect(() => {
    if (selectedVisual) {
      setTitle(selectedVisual.title || '');
      setVisualType(selectedVisual.type || selectedVisual.visualType || 'bar');
      setXField(selectedVisual.xField || '');
      setYField(selectedVisual.yField || '');
      setAggregate(selectedVisual.aggregate || 'sum');
      setSort(selectedVisual.sort || 'asc');
      setColor(selectedVisual.color || '#005AE0');
      
      // For map
      if ((selectedVisual.type || selectedVisual.visualType) === 'map') {
        setLatField(selectedVisual.latField || '');
        setLngField(selectedVisual.lngField || '');
        setLegendField(selectedVisual.legendField || '');
        setLocationField(selectedVisual.locationField || '');
      }
      
      setShowDataLabels(selectedVisual.options?.showDataLabels !== false);
      setShowPercentOfTotal(selectedVisual.options?.showPercentOfTotal === true);
    }
  }, [selectedVisual?.id]);

  const fieldData = useMemo(() => {
    try {
      if (!columns || !Array.isArray(columns) || columns.length === 0) {
        return {
          allFields: [],
          xAxisFields: [],
          yAxisFields: [],
          categoricalFields: [],
          numericFields: []
        };
      }

      // Separate all fields by type
      const categoricalFields = [];
      const numericFields = [];
      const allFields = [];

      columns.forEach(col => {
        if (!col || !col.name || !col.type) return;

        const fieldObj = {
          name: col.name,
          type: String(col.type).toLowerCase(),
          dtype: col.dtype ? String(col.dtype) : undefined,
          displayName: `${col.name} (${col.dtype ? col.dtype : col.type})`
        };

        allFields.push(fieldObj);

        // Categorize by type
        const lowerType = fieldObj.type;
        if (['numeric', 'whole number', 'decimal number', 'number'].includes(lowerType)) {
          numericFields.push(fieldObj);
        } else if (['categorical', 'text', 'string', 'datetime', 'date', 'timestamp'].includes(lowerType)) {
          categoricalFields.push(fieldObj);
        }
      });

      // Get X and Y fields based on chart type
      let xAxisFields = [];
      let yAxisFields = [];

      switch (visualType) {
        case 'bar':
          xAxisFields = categoricalFields;
          yAxisFields = numericFields;
          break;
        case 'line':
        case 'area':
          xAxisFields = [...categoricalFields].filter(f => ['datetime', 'date', 'timestamp'].includes(f.type));
          if (xAxisFields.length === 0) xAxisFields = categoricalFields;
          yAxisFields = numericFields;
          break;
        case 'pie':
        case 'donut':
          xAxisFields = categoricalFields;
          yAxisFields = numericFields;
          break;
        case 'scatter':
          xAxisFields = numericFields;
          yAxisFields = numericFields;
          break;
        case 'histogram':
          xAxisFields = numericFields;
          yAxisFields = numericFields;
          break;
        case 'card':
        case 'gauge':
        case 'table':
          xAxisFields = [];
          yAxisFields = numericFields;
          break;
        case 'map':
          // For map, we use numeric fields for lat/lng and size (y)
          xAxisFields = [];
          yAxisFields = numericFields;
          break;
        case 'selection':
        default:
          xAxisFields = allFields;
          yAxisFields = allFields;
          break;
      }

      return {
        allFields,
        xAxisFields: xAxisFields.length > 0 ? xAxisFields : allFields,
        yAxisFields: yAxisFields.length > 0 ? yAxisFields : allFields,
        categoricalFields,
        numericFields
      };
    } catch (err) {
      console.error('[FilterSidebar] Error processing fields:', err);
      return {
        allFields: [],
        xAxisFields: [],
        yAxisFields: [],
        categoricalFields: [],
        numericFields: []
      };
    }
  }, [visualType, columns]);

  React.useEffect(() => {
    try {
      if (!columns || columns.length === 0) {
        setXField('');
        setYField('');
        return;
      }

      // Auto-select first available fields based on chart type
      const getFirstField = (fields) => {
        return fields && fields.length > 0 ? fields[0].name : '';
      };

      if (chartRequiresXField(visualType)) {
        const xFields = fieldData.xAxisFields || [];
        setXField(getFirstField(xFields));
      } else {
        setXField('');
      }

      const yFields = fieldData.yAxisFields || [];
      setYField(getFirstField(yFields));

      // Auto-detect lat/lng for map
      if (visualType === 'map') {
        const numerics = fieldData.yAxisFields || [];
        const pickByName = (candidates) => {
          const lower = candidates.map(f => f.name.toLowerCase());
          const find = (names) => {
            for (const n of names) {
              const idx = lower.indexOf(n);
              if (idx !== -1) return candidates[idx].name;
            }
            return '';
          };
          return find;
        };
        const findIn = pickByName(numerics);
        setLatField(findIn(['lat','latitude','y']) || (numerics[0]?.name || ''));
        setLngField(findIn(['lng','lon','longitude','long','x']) || (numerics[1]?.name || numerics[0]?.name || ''));
        // Auto-pick first categorical as legend if available (optional)
        const cats = fieldData.categoricalFields || [];
        setLegendField(cats[0]?.name || '');
        // Auto-pick location field candidate (COUNTRY > CITY > STATE/REGION > TERRITORY)
        const namesLower = (cats || []).map(c => c.name.toLowerCase());
        const prefer = (...keys) => {
          for (const k of keys) {
            const i = namesLower.indexOf(k);
            if (i !== -1) return cats[i].name;
          }
          return '';
        };
        const loc = prefer('country','city','state','region','territory');
        setLocationField(loc);
      } else {
        setLatField('');
        setLngField('');
        setLegendField('');
        setLocationField('');
      }
    } catch (err) {
      console.error('[FilterSidebar] Error in useEffect:', err);
      setXField('');
      setYField('');
      setLatField('');
      setLngField('');
    }
  }, [columns, visualType, fieldData]);

  // Get field type validations
  const validations = useMemo(() => 
    getValidFieldsForChartType(visualType, columns),
    [visualType, columns]
  );

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleVisualTypeChange = (type) => {
    setVisualType(type);
    
    // Reset fields
    setXField('');
    setYField('');
    setLatField('');
    setLngField('');
    setLegendField('');
  setLocationField('');
  setAggregate('sum');
    
    // Auto-select fields based on chart type
    const { xFields, yFields } = getValidFieldsForChartType(type, columns);
    
    if (chartRequiresXField(type)) {
      const recommendedX = xFields.find(f => f.recommended);
      if (recommendedX) setXField(recommendedX.name);
    }
    
    const recommendedY = yFields.find(f => f.recommended);
    if (recommendedY) setYField(recommendedY.name);

    // Defaults for labels based on chart type
    // Power BI-like: Pie shows labels/percent by default; others off by default
    if (type === 'pie' || type === 'donut') {
      setShowDataLabels(true);
      setShowPercentOfTotal(true);
    } else {
      setShowDataLabels(true); // default ON for other charts like Power BI
      setShowPercentOfTotal(false);
    }
  };

  const getFieldTypeIcon = (type) => {
    if (!type) return '📋';
    switch(type.toLowerCase()) {
      case 'numeric':
      case 'whole number':
      case 'decimal number': return '🔢';
      case 'datetime': return '📅';
      case 'categorical': return '📊';
      case 'text': return '📝';
      default: return '📋';
    }
  };

  const getFieldTypeColor = (type) => {
    if (!type) return 'text-gray-400';
    switch(type.toLowerCase()) {
      case 'numeric':
      case 'whole number':
      case 'decimal number': return 'text-green-400';
      case 'datetime': return 'text-blue-400';
      case 'categorical': return 'text-purple-400';
      case 'text': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  const handleAdd = () => {
    // Validation with specific messages
    if (!title.trim()) {
      showToast('Please provide a title for the visualization', 'error');
      return;
    }

    if (chartRequiresXField(visualType) && !xField) {
      const fieldType = (validations?.validTypes?.x || []).join(' or ');
      showToast(`Please select a ${fieldType} field for X-axis`, 'error');
      return;
    }
    
    // For map, Y (size) is optional like Power BI
    if (visualType !== 'map' && !yField) {
      const fieldType = (validations?.validTypes?.y || []).join(' or ');
      showToast(`Please select a ${fieldType} field for Y-axis`, 'error');
      return;
    }

    // Validate field compatibility
  const xFieldType = columns.find(c => c.name === xField)?.type;
    const yFieldType = columns.find(c => c.name === yField)?.type;

    const xValidTypes = (validations?.validTypes?.x || []).map(v => String(v).toLowerCase());
    const yValidTypes = (validations?.validTypes?.y || []).map(v => String(v).toLowerCase());

    if (chartRequiresXField(visualType) && !xValidTypes.includes(String(xFieldType).toLowerCase())) {
      showToast(`Selected X-axis field type (${xFieldType}) is not suitable for ${visualType} chart`, 'error');
      return;
    }

    if (visualType !== 'map' && !yValidTypes.includes(String(yFieldType).toLowerCase())) {
      showToast(`Selected Y-axis field type (${yFieldType}) is not suitable for ${visualType} chart`, 'error');
      return;
    }

    const config = {
      visualType,
      title: title.trim(),
      xField,
      yField,
      aggregate: aggregate || 'sum',
      sort: sort || 'desc',
      color: color || '#005AE0',
      filters: [],
      fieldTypes: {
        x: xFieldType,
        y: yFieldType
      },
      options: {
        showDataLabels,
        showPercentOfTotal
      }
    };

    // Special validation for map
    if (visualType === 'map') {
      // Accept either (lat,lng) OR a single textual location field
      const hasLatLng = Boolean(latField) && Boolean(lngField);
      const hasLocation = Boolean(locationField);
      if (!hasLatLng && !hasLocation) {
        showToast('Select Latitude & Longitude OR a single Location field (e.g., COUNTRY)', 'error');
        return;
      }
      if (hasLatLng) {
        const latType = columns.find(c => c.name === latField)?.type?.toLowerCase();
        const lngType = columns.find(c => c.name === lngField)?.type?.toLowerCase();
        const numericSet = ['numeric','whole number','decimal number','number'];
        if (!numericSet.includes(latType) || !numericSet.includes(lngType)) {
          showToast('Latitude and Longitude must be numeric fields', 'error');
          return;
        }
      }
      config.latField = latField;
      config.lngField = lngField;
      if (legendField) config.legendField = legendField; // optional
      if (locationField) config.locationField = locationField; // optional single-field location
    }

    // If editing an existing visual, update it instead
    if (selectedVisual) {
      if (typeof onUpdateVisual !== 'function') {
        showToast('Configuration error: Cannot update visualization', 'error');
        return;
      }

      try {
        onUpdateVisual(selectedVisual.id, {
          title: config.title,
          color: config.color,
          aggregate: config.aggregate,
          sort: config.sort,
          options: config.options,
          visualType: config.visualType,
          xField: config.xField,
          yField: config.yField,
          latField: config.latField,
          lngField: config.lngField,
          legendField: config.legendField,
          locationField: config.locationField
        });
        showToast('Visualization updated successfully!', 'success');
        onSelectVisual?.(null); // Deselect after updating
        return;
      } catch (error) {
        console.error('[FilterSidebar] Error:', error);
        showToast('Failed to update visualization', 'error');
        return;
      }
    }
    
    if (typeof onAddVisual !== 'function') {
      showToast('Configuration error: Cannot add visualization', 'error');
      return;
    }

    try {
      onAddVisual(config);
      showToast('Visualization added successfully!', 'success');
      
      setTitle('');
      setXField('');
      setYField('');
      setAggregate('sum');
      setSort('asc');
      setColor('#005AE0');
    } catch (error) {
      console.error('[FilterSidebar] Error:', error);
      showToast('Failed to add visualization', 'error');
    }
  };

  

  return (
    <>
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
      
      <motion.div
        initial={{ x: -300 }}
        animate={{ x: isOpen ? 0 : -300 }}
        className="w-full bg-gradient-to-b from-gray-800/95 via-gray-850 to-gray-900/95 backdrop-blur-md overflow-y-auto shadow-2xl scrollbar-dark overscroll-contain h-full border-r border-gray-700/50"
      >
        <div className="sticky top-0 bg-gradient-to-r from-gray-800/95 to-gray-900/95 backdrop-blur-md p-6 border-b border-gray-700/50 shadow-lg">
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <h2 className="text-lg font-black bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent tracking-tight">Create Visualization</h2>
              <p className="text-xs text-gray-400 mt-1">Configure your chart</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-all p-2 rounded-lg hover:bg-gray-700/50"
              aria-label="Close sidebar"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </motion.button>
          </div>
        </div>
        
        <div className="p-6 space-y-6">
          {/* Title Input */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-cyan-400">📝</span>
              Visualization Title
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Enter title"
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent backdrop-blur-sm transition-all shadow-lg hover:border-gray-500/70"
            />
          </motion.div>

          {/* Chart Type */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-emerald-400">📊</span>
              Chart Type
            </label>
            <select
              value={visualType}
              onChange={e => handleVisualTypeChange(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent backdrop-blur-sm transition-all shadow-lg hover:border-gray-500/70"
            >
              {VISUAL_TYPES.map(t => (
                <option key={t.value} value={t.value}>
                  {t.icon} {t.label}
                </option>
              ))}
            </select>
          </motion.div>

          {/* Axis Section */}
          {chartRequiresXField(visualType) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
                <span className="text-blue-400">📈</span>
                X-Axis (Categorical)
              </label>
              <div className="bg-gray-900/50 rounded-lg border-2 border-cyan-500/30 p-4 backdrop-blur-sm hover:border-cyan-500/50 transition-colors">
                <select
                  value={xField}
                  onChange={e => setXField(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700/70 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm"
                  disabled={!fieldData.xAxisFields || fieldData.xAxisFields.length === 0}
                >
                  <option value="">Select categorical field</option>
                  {fieldData.xAxisFields && fieldData.xAxisFields.map(col => (
                    <option key={col.name} value={col.name}>
                      {getFieldTypeIcon(col.type)} {col.name}
                    </option>
                  ))}
                </select>
                {xField && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-3 flex items-center gap-2 text-sm p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20"
                  >
                    <span className={getFieldTypeColor(columns.find(c => c.name === xField)?.type)}>
                      {getFieldTypeIcon(columns.find(c => c.name === xField)?.type)}
                    </span>
                    <span className="text-gray-200 font-medium">{xField}</span>
                    <span className="text-gray-500 text-xs">
                      ({columns.find(c => c.name === xField)?.dtype || columns.find(c => c.name === xField)?.type})
                    </span>
                  </motion.div>
                )}
              </div>
              {(!fieldData.xAxisFields || fieldData.xAxisFields.length === 0) && (
                <p className="mt-2 text-xs text-yellow-400 font-medium">
                  ⚠️ No categorical fields available
                </p>
              )}
            </motion.div>
          )}

          {/* Values Section */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-purple-400">📊</span>
              {visualType === 'map' ? 'Bubble Size (Optional)' : 'Y-Axis (Numeric)'}
            </label>
            <div className="bg-gray-900/50 rounded-lg border-2 border-emerald-500/30 p-4 backdrop-blur-sm hover:border-emerald-500/50 transition-colors">
              <select
                value={yField}
                onChange={e => setYField(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700/70 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 backdrop-blur-sm"
                disabled={!fieldData.yAxisFields || fieldData.yAxisFields.length === 0}
              >
                <option value="">{visualType === 'map' ? 'None (equal-sized)' : 'Select numeric field'}</option>
                {fieldData.yAxisFields && fieldData.yAxisFields.map(col => (
                  <option key={col.name} value={col.name}>
                    {getFieldTypeIcon(col.type)} {col.name}
                  </option>
                ))}
              </select>
              {yField && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-3 flex items-center gap-2 text-sm p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20"
                >
                  <span className={getFieldTypeColor(columns.find(c => c.name === yField)?.type)}>
                    {getFieldTypeIcon(columns.find(c => c.name === yField)?.type)}
                  </span>
                  <span className="text-gray-200 font-medium">{yField}</span>
                  <span className="text-gray-500 text-xs">
                    ({columns.find(c => c.name === yField)?.dtype || columns.find(c => c.name === yField)?.type})
                  </span>
                </motion.div>
              )}
            </div>
            {(!fieldData.yAxisFields || fieldData.yAxisFields.length === 0) && (
              <p className="mt-2 text-xs text-yellow-400 font-medium">
                ⚠️ No numeric fields available
              </p>
            )}
          </motion.div>

          {/* Map-specific fields */}
          {visualType === 'map' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-1 gap-4 p-4 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-lg border border-blue-500/30"
            >
              <div>
                <label className="block text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
                  <span>🗺️</span>Location (Optional)
                </label>
                <select
                  value={locationField}
                  onChange={(e) => setLocationField(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">None (use Lat/Lng)</option>
                  {fieldData.categoricalFields && fieldData.categoricalFields.map(col => (
                    <option key={col.name} value={col.name}>{col.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
                  <span>📍</span>Latitude
                </label>
                <select
                  value={latField}
                  onChange={(e) => setLatField(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select latitude field</option>
                  {fieldData.yAxisFields && fieldData.yAxisFields.map(col => (
                    <option key={col.name} value={col.name}>{col.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
                  <span>📍</span>Longitude
                </label>
                <select
                  value={lngField}
                  onChange={(e) => setLngField(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select longitude field</option>
                  {fieldData.yAxisFields && fieldData.yAxisFields.map(col => (
                    <option key={col.name} value={col.name}>{col.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-200 mb-2 flex items-center gap-2">
                  <span>🎨</span>Legend (Optional)
                </label>
                <select
                  value={legendField}
                  onChange={(e) => setLegendField(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">None</option>
                  {fieldData.categoricalFields && fieldData.categoricalFields.map(col => (
                    <option key={col.name} value={col.name}>{col.name}</option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}

          {/* Aggregate Function */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-yellow-400">📊</span>
              Aggregate
            </label>
            <select
              value={aggregate}
              onChange={(e) => setAggregate(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition-all shadow-lg hover:border-gray-500/70"
            >
              {AGGREGATES.map((agg) => (
                <option key={agg.value} value={agg.value}>
                  {agg.label}
                </option>
              ))}
            </select>
          </motion.div>

          {/* Sort Order */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-blue-400">🔄</span>
              Sort Order
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition-all shadow-lg hover:border-gray-500/70"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </motion.div>

          {/* Color Picker */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-pink-400">🎨</span>
              Chart Color
            </label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-full h-12 p-1 bg-gray-700/50 border border-gray-600/50 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500 shadow-lg hover:border-gray-500/70 transition-all"
            />
          </motion.div>

          {/* Data Labels Options */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <label className="block text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
              <span className="text-emerald-400">📋</span>
              Display Options
            </label>
            <div className="bg-gray-900/50 rounded-lg border-2 border-emerald-500/30 p-4 space-y-3 backdrop-blur-sm">
              <label className="flex items-center gap-3 text-gray-200 hover:text-white cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={showDataLabels}
                  onChange={(e) => setShowDataLabels(e.target.checked)}
                  className="form-checkbox h-5 w-5 text-cyan-500 rounded bg-gray-700 border-gray-600"
                />
                <span className="font-medium">Show values on chart</span>
              </label>
              <label className={`flex items-center gap-3 transition-colors ${showDataLabels ? 'text-gray-200 hover:text-white cursor-pointer' : 'text-gray-500 cursor-not-allowed'}`}>
                <input
                  type="checkbox"
                  checked={showPercentOfTotal}
                  onChange={(e) => setShowPercentOfTotal(e.target.checked)}
                  disabled={!showDataLabels}
                  className="form-checkbox h-5 w-5 text-emerald-500 rounded bg-gray-700 border-gray-600 disabled:opacity-50"
                />
                <span className="font-medium">Also show % of total</span>
              </label>
            </div>
          </motion.div>

          {/* Add/Update Button */}
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAdd}
            className={`w-full py-4 px-4 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 shadow-lg transform text-center font-bold ${
              selectedVisual
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white focus:ring-emerald-500 hover:shadow-xl hover:shadow-emerald-900/60'
                : 'bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white focus:ring-cyan-500 hover:shadow-xl hover:shadow-cyan-900/60'
            }`}
          >
            {selectedVisual ? '✓ Update Visualization' : '+ Add Visualization'}
          </motion.button>
        </div>
      </motion.div>
    </>
  );
};

export default FilterSidebar;