import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, RadialBarChart, RadialBar } from 'recharts';
// Map visualization
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip as LeafletTooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const Card = ({ children, className }) => (
  <div className={`bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg shadow-lg border border-slate-700 ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ children, className }) => (
  <div className={`border-b border-slate-700 ${className}`}>
    {children}
  </div>
);

const CardTitle = ({ children, className }) => (
  <h3 className={`text-lg font-bold text-white ${className}`}>
    {children}
  </h3>
);

const CardContent = ({ children, className }) => (
  <div className={className}>
    {children}
  </div>
);

const VisualizationCard = ({ visual = { type: 'bar', data: [], title: 'Chart', xLabel: '', yLabel: '', fileName: '' }, isFullscreen = false }) => {
  const containerRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Log and validate the visual data
  useEffect(() => {
    console.log('Rendering visualization:', {
      type: visual.type || visual.visualType,
      title: visual.title,
      data: visual.data,
      xField: visual.xField,
      yField: visual.yField,
      xLabel: visual.xLabel,
      yLabel: visual.yLabel
    });

    const chartType = visual.type || visual.visualType;

    // Skip strict data validation for table visual which uses visual.table
    if (chartType === 'table') {
      setError(null);
      return;
    }

    // Validate data
    if (!visual.data || !Array.isArray(visual.data)) {
      console.error('Invalid data format:', visual.data);
      setError('Invalid data format');
      return;
    }

    if (visual.data.length === 0) {
      console.error('No data available');
      setError('No data available');
      return;
    }

    // Validate data format
    const isValidData = visual.data.every(item => 
      item && typeof item === 'object' && 
      'name' in item && 
      'value' in item &&
      typeof item.value === 'number'
    );

    if (!isValidData) {
      console.error('Invalid data structure:', visual.data);
      setError('Invalid data structure');
      return;
    }

    // Clear error if data is valid
    setError(null);
  }, [visual]);

  const colorPalette = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981',
    '#06b6d4', '#6366f1', '#f97316', '#84cc16', '#0ea5e9'
  ];

  const getBarColor = (index) => {
    return colorPalette[index % colorPalette.length];
  };

  const formatValue = (value) => {
    if (typeof value !== 'number') return value;
    
    if (Math.abs(value) >= 1000000000) {
      return `${(value / 1000000000).toFixed(1)}B`;
    } else if (Math.abs(value) >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    } else if (Math.abs(value) >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    } else if (Number.isInteger(value)) {
      return value.toLocaleString();
    } else {
      return value.toFixed(1);
    }
  };

  const formatPercent = (value) => {
    if (typeof value !== 'number') return '0%';
    return `${(value * 100).toFixed(1)}%`;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-800 border border-gray-700 p-2 rounded shadow-lg">
          <p className="text-gray-300 font-medium mb-1">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-400">{entry.name}: </span>
              <span className="text-gray-200 font-medium">
                {formatValue(entry.value)}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const computeTotals = (data) => {
    try {
      const total = Array.isArray(data) ? data.reduce((sum, d) => sum + (Number(d.value) || 0), 0) : 0;
      return { total, safe: total > 0 };
    } catch {
      return { total: 0, safe: false };
    }
  };

  const asPercentOfTotal = (value, total) => {
    if (!total || total === 0) return '0%';
    return `${((value / total) * 100).toFixed(1)}%`;
  };

  const renderChart = () => {
    console.log('Rendering chart with data:', visual);
    
    if (!mounted) {
      console.log('Component not mounted yet');
      return null;
    }

    const chartTypeForRender = visual.type || visual.visualType;

    // Pre-filter out categories labeled as 'Unknown' or 'Error' (case-insensitive)
    const filteredData = Array.isArray(visual.data)
      ? visual.data.filter((item) => {
          try {
            const key = String(item?.name ?? '').trim().toLowerCase();
            return key !== 'unknown' && key !== 'error';
          } catch {
            return true;
          }
        })
      : [];

    // Table type renders from visual.table and doesn't require visual.data
    if (chartTypeForRender === 'table') {
      const cols = visual.table?.columns || [];
      const rows = visual.table?.rows || [];
      return (
        <div className="w-full h-full overflow-auto">
          {cols.length === 0 ? (
            <div className="flex h-full items-center justify-center text-slate-400">No table data</div>
          ) : (
            <table className="min-w-full text-sm text-left border border-gray-700">
              <thead className="bg-gray-900 sticky top-0">
                <tr>
                  {cols.map((c) => (
                    <th key={c} className="px-3 py-2 font-medium text-gray-200 border-b border-gray-700 whitespace-nowrap">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="odd:bg-gray-800/40 even:bg-gray-800/20">
                    {cols.map((c) => (
                      <td key={c} className="px-3 py-2 border-b border-gray-700 whitespace-nowrap">{String(row?.[c] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      );
    }

    if (!visual || !visual.data) {
      console.error('No visual or data provided');
      return (
        <div className="flex h-full items-center justify-center">
          <span className="text-red-400">No visualization data provided</span>
        </div>
      );
    }

    if (!Array.isArray(visual.data)) {
      console.error('Invalid data format:', visual.data);
      return (
        <div className="flex h-full items-center justify-center">
          <span className="text-red-400">Invalid visualization data format</span>
        </div>
      );
    }

    if (visual.data.length === 0 || filteredData.length === 0) {
      console.warn('No data available for visualization');
      return (
        <div className="flex h-full items-center justify-center">
          <span className="text-slate-400">No data available</span>
        </div>
      );
    }

    const margin = { top: 20, right: 30, left: 60, bottom: 60 };

    // Common chart components
    const CartesianChartComponents = () => (
      <>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
        <XAxis
          dataKey="name"
          tick={{ fill: '#cbd5e1', fontSize: 12 }}
          label={visual.xLabel ? { value: visual.xLabel, position: 'bottom', fill: '#cbd5e1', dy: 35 } : null}
          angle={-45}
          textAnchor="end"
          height={70}
          interval={0}
          tickLine={{ stroke: '#475569' }}
          axisLine={{ stroke: '#475569' }}
        />
        <YAxis
          tick={{ fill: '#cbd5e1', fontSize: 12 }}
          label={visual.yLabel ? { value: visual.yLabel, angle: -90, position: 'left', fill: '#cbd5e1', dx: -40 } : null}
          tickFormatter={formatValue}
          domain={["auto", "auto"]}
          allowDecimals
          tickCount={6}
          tickLine={{ stroke: '#475569' }}
          axisLine={{ stroke: '#475569' }}
        />
        <Tooltip 
          content={<CustomTooltip />}
          cursor={{ fill: 'rgba(255, 255, 255, 0.1)' }}
        />
        <Legend />
      </>
    );

    console.log('Chart type:', visual.type || visual.visualType);
    
  const chartType = visual.type || visual.visualType;
  console.log('Rendering chart of type:', chartType, 'with visual:', visual);
    
    const opts = visual.options || {};
    const showLabels = opts.showDataLabels !== false; // default ON like Power BI
    const showPercent = (chartType === 'pie')
      ? (opts.showPercentOfTotal !== false) // default ON for pie
      : Boolean(opts.showPercentOfTotal);    // default OFF for others unless enabled
  const { total, safe } = computeTotals(filteredData);

    switch (chartType) {
      case 'map': {
        // visual.data should be an array of { lat, lng, value, name?, legend? }
        const pointsRaw = Array.isArray(visual.data) ? visual.data.filter(p =>
          p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
        ) : [];
        const points = pointsRaw.map(p => ({ ...p, value: Number.isFinite(Number(p.value)) ? Number(p.value) : 1 }));
        if (points.length === 0) {
          return (
            <div className="flex h-full items-center justify-center">
              <span className="text-slate-400">No geospatial data available</span>
            </div>
          );
        }

        // Compute map center as average of lat/lng
        const avg = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
        const center = [avg(points.map(p => Number(p.lat))), avg(points.map(p => Number(p.lng)))];

        // Radius scaling (rough Power BI-like bubble sizing)
        const values = points.map(p => Number(p.value));
        const minV = Math.min(...values);
        const maxV = Math.max(...values);
        const scaleRadius = (v) => {
          if (!Number.isFinite(v)) return 4;
          if (maxV === minV) return 10; // single value
          // scale between 6 and 28 px radii
          const t = (v - minV) / (maxV - minV);
          return 6 + t * 22;
        };

        // Legend/category coloring if provided
        const hasLegend = Boolean(visual.legendField);
        const categories = hasLegend ? Array.from(new Set(points.map(p => p.legend).filter(Boolean))) : [];
        const colorFor = (legend) => {
          if (!hasLegend || !legend) return (visual.color || '#3b82f6');
          const idx = categories.indexOf(legend);
          return colorPalette[(idx >= 0 ? idx : 0) % colorPalette.length];
        };

        return (
          <div className="w-full h-[400px] relative">
            <div style={{ height: '100%', width: '100%', pointerEvents: 'auto' }} onClickCapture={(e) => { e.stopPropagation(); }}>
              <MapContainer 
                center={center} 
                zoom={2} 
                scrollWheelZoom={false} 
                dragging={true}
                style={{ height: '100%', width: '100%' }}
                onClick={(e) => { e.originalEvent?.stopPropagation(); }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {points.map((p, idx) => (
                  <CircleMarker
                    key={idx}
                    center={[Number(p.lat), Number(p.lng)]}
                    radius={scaleRadius(Number(p.value))}
                    pathOptions={{ color: colorFor(p.legend), fillColor: colorFor(p.legend), fillOpacity: 0.35 }}
                  >
                    {opts.showDataLabels !== false && Number.isFinite(Number(p.value)) ? (
                      <LeafletTooltip permanent direction="top" offset={[0, -2]} opacity={0.9} className="!bg-gray-900 !text-gray-100 !border !border-gray-700 !rounded">
                        <span style={{ fontSize: 11 }}>{formatValue(Number(p.value))}</span>
                      </LeafletTooltip>
                    ) : null}
                    <Popup>
                      <div className="text-sm">
                        <div className="font-medium">{p.name || `${Number(p.lat).toFixed(3)}, ${Number(p.lng).toFixed(3)}`}</div>
                        {Number.isFinite(Number(p.value)) ? (
                          <div>{visual?.yField ? `${visual.yField}:` : 'Count:'} {formatValue(Number(p.value))}</div>
                        ) : null}
                        {hasLegend && p.legend ? (
                          <div>Category: {String(p.legend)}</div>
                        ) : null}
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
            {hasLegend && categories.length > 0 && (
              <div className="absolute top-3 right-3 z-10 bg-gray-900/80 backdrop-blur-md border border-gray-700 rounded-md p-2 text-xs text-gray-200 shadow pointer-events-auto" style={{ pointerEvents: 'auto' }}>
                <div className="font-medium mb-1">{visual.legendField}</div>
                <div className="space-y-1 max-h-40 overflow-auto pr-1">
                  {categories.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 whitespace-nowrap">
                      <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: colorFor(c) }} />
                      <span className="text-gray-300">{String(c)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }
      case 'bar':
      case 'histogram':
        return (
          <div style={{ width: '100%', height: '100%', minHeight: '300px', position: 'relative' }}>
            <ResponsiveContainer>
              <BarChart data={filteredData} margin={{ top: 20, right: 30, left: 70, bottom: 70 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fill: '#cbd5e1', fontSize: 12 }} label={{ value: visual.xLabel || visual.xField, position: 'bottom', fill: '#cbd5e1', dy: 35 }} angle={-45} textAnchor="end" height={70} />
                <YAxis tick={{ fill: '#cbd5e1', fontSize: 12 }} label={{ value: visual.yLabel || visual.yField, angle: -90, position: 'left', fill: '#cbd5e1', dx: -40 }} tickFormatter={formatValue} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px', color: '#e2e8f0' }} formatter={(value) => [formatValue(value), visual.yLabel || visual.yField]} />
                <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                <Bar name={visual.yLabel || visual.yField || 'Value'} dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={60} fill={visual.color || colorPalette[0]} label={showLabels ? {
                  position: 'top',
                  content: ({ value, x, y }) => (
                    <text x={x} y={(y || 0) - 10} fill="#CBD5E1" textAnchor="middle" fontSize={12}>
                      {formatValue(value)}{showPercent && safe ? ` (${asPercentOfTotal(value, total)})` : ''}
                    </text>
                  )
                } : false}>
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={visual.color || getBarColor(index)} fillOpacity={0.8} stroke={visual.color || getBarColor(index)} strokeWidth={1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      case 'line':
        return (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={filteredData} margin={margin}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={colorPalette[0]} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={colorPalette[0]} stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianChartComponents />
                <Line type="monotone" dataKey="value" stroke={colorPalette[0]} strokeWidth={3} dot={{ fill: colorPalette[0], r: 4 }} activeDot={{ r: 8, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} label={showLabels ? {
                  position: 'top',
                  content: ({ value, x, y }) => (
                    <text x={x} y={(y || 0) - 10} fill="#CBD5E1" textAnchor="middle" fontSize={12}>
                      {formatValue(value)}{showPercent && safe ? ` (${asPercentOfTotal(value, total)})` : ''}
                    </text>
                  )
                } : false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        );
      case 'pie':
        return (
          <div className="w-full h-[400px]">
            <ResponsiveContainer width="100%" height="100%" debounce={1}>
              <PieChart margin={margin}>
                <Pie data={filteredData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} innerRadius={60} paddingAngle={2} isAnimationActive={false} label={showLabels ? ({ name, value, percent, x, y }) => {
                  const parts = [formatValue(value)];
                  if (showPercent) parts.push(`${(percent * 100).toFixed(1)}%`);
                  return (
                    <text x={x} y={y} fill="#CBD5E1" fontSize={12} textAnchor="middle" dominantBaseline="central">{parts.join(' ')}</text>
                  );
                } : false} labelLine={{ stroke: '#475569', strokeWidth: 1 }}>
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(index)} stroke="#1e293b" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} formatter={(value, name, props) => [
                  showPercent && props?.percent != null ? `${formatValue(value)} (${formatPercent(props.percent)})` : formatValue(value),
                  name
                ]} />
                <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ paddingLeft: '20px', color: '#cbd5e1' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        );
      case 'donut':
        return (
          <div className="w-full h-[400px]">
            <ResponsiveContainer width="100%" height="100%" debounce={1}>
              <PieChart margin={margin}>
                <Pie data={filteredData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} innerRadius={70} paddingAngle={2} isAnimationActive={false} label={showLabels ? ({ name, value, percent, x, y }) => {
                  const parts = [formatValue(value)];
                  if (showPercent) parts.push(`${(percent * 100).toFixed(1)}%`);
                  return (
                    <text x={x} y={y} fill="#CBD5E1" fontSize={12} textAnchor="middle" dominantBaseline="central">{parts.join(' ')}</text>
                  );
                } : false} labelLine={{ stroke: '#475569', strokeWidth: 1 }}>
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(index)} stroke="#1e293b" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} formatter={(value, name, props) => [
                  showPercent && props?.percent != null ? `${formatValue(value)} (${formatPercent(props.percent)})` : formatValue(value),
                  name
                ]} />
                <Legend layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{ paddingLeft: '20px', color: '#cbd5e1' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        );
      case 'area':
        return (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredData} margin={margin}>
                <defs>
                  <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={colorPalette[2]} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={colorPalette[2]} stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianChartComponents />
                <Area type="monotone" dataKey="value" stroke={colorPalette[2]} fill="url(#colorGradient)" strokeWidth={3} label={showLabels ? {
                  position: 'top',
                  content: ({ value, x, y }) => (
                    <text x={x} y={(y || 0) - 10} fill="#CBD5E1" textAnchor="middle" fontSize={12}>
                      {formatValue(value)}{showPercent && safe ? ` (${asPercentOfTotal(value, total)})` : ''}
                    </text>
                  )
                } : false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        );
      case 'scatter':
        return (
          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={margin}>
                <CartesianChartComponents />
                <Scatter data={filteredData} fill={colorPalette[4]}>
                  {filteredData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(index)} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        );
      case 'card': {
        const value = visual.data[0]?.value;
        const aggregateLabel = visual.aggregate ? ` (${visual.aggregate})` : '';
        return (
          <div className="flex flex-col items-center justify-center h-full p-4 bg-gradient-to-br from-gray-800 to-gray-900 rounded-lg shadow-lg border border-gray-700">
            <div className="text-gray-400 text-sm mb-2 font-medium">
              {visual.title || `${visual.yField}${aggregateLabel}`}
            </div>
            <div className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 text-center my-4">
              {typeof value === 'number' ? formatValue(value) : 'N/A'}
            </div>
            <div className="text-gray-400 text-sm mt-2">
              {visual.yLabel || visual.yField} {aggregateLabel}
            </div>
          </div>
        );
      }
      case 'gauge': {
        const v = Number(visual?.data?.[0]?.value ?? 0);
        const max = Number(visual?.options?.max ?? 100) || 100;
        const pct = Math.max(0, Math.min(100, (v / max) * 100));
        return (
          <div className="w-full h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="80%"
                innerRadius="60%"
                outerRadius="100%"
                startAngle={180}
                endAngle={180 - pct * 1.8}
                data={[{ name: visual.yLabel || visual.yField || 'Value', value: pct }]}
              >
                <RadialBar minAngle={5} clockWise dataKey="value" fill={visual.color || '#3b82f6'} cornerRadius={8} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', color: '#e2e8f0' }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        );
      }
      case 'table':
        // Already rendered earlier due to special-case handling
        return null;
      case 'selection':
        return (
          <div className="flex flex-col h-full p-4 bg-gradient-to-br from-slate-700 to-slate-800 rounded overflow-auto">
            <div className="text-slate-300 text-sm mb-3 font-medium">{visual.title}</div>
            <select className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
              {visual.data.map((item, index) => (
                <option key={index} value={item.value}>{item.name}</option>
              ))}
            </select>
            {visual.yLabel && (
              <div className="text-slate-300 text-sm mt-3 font-medium">{visual.yLabel}</div>
            )}
          </div>
        );
      default:
        return <div className="text-slate-400 p-4">Unsupported visual type: {visual.type}</div>;
    }
  };

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <div className="px-4 py-2 border-b border-gray-700 bg-gray-900">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold text-white truncate">
            {visual.title || `${visual.yField || ''} by ${visual.xField || ''}`}
          </h3>
          {visual.fileName && (
            <div className="text-sm text-gray-400 truncate ml-2">
              {visual.fileName}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 p-4 relative min-h-[200px]">
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center text-red-400">
            {error}
          </div>
        ) : mounted ? (
          <div className="w-full h-full">
            {renderChart()}
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            <div className="animate-pulse">Loading chart...</div>
          </div>
        )}
      </div>
      <div className="px-4 py-1.5 text-xs text-gray-400 border-t border-gray-700 bg-gray-900">
        <div className="flex justify-between items-center">
          <div className="truncate">
            {visual.type || visual.visualType || 'Unknown'}
          </div>
          <div className="truncate ml-2">
            {visual.xField || visual.xLabel} → {visual.yField || visual.yLabel}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisualizationCard;