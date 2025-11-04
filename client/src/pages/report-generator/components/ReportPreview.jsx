import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LabelList } from 'recharts';
import { loadReportContext } from '../../../utils/report';

const ReportPreview = ({ 
  sections, 
  template, 
  branding, 
  onZoomChange, 
  zoom = 100 
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 1; // Simplified single-page preview UI

  const mockChartData = {
    'sales-trend': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=200&fit=crop',
    'performance-metrics': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=200&fit=crop',
    'user-demographics': 'https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?w=400&h=200&fit=crop',
    'revenue-breakdown': 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=400&h=200&fit=crop'
  };

  const renderSectionContent = (section) => {
    switch (section.contentType) {
      case 'text':
        return (
          <div className="prose prose-sm prose-invert max-w-none">
            <p className="text-slate-100 leading-relaxed">
              {section.content || `This section will contain ${section.title.toLowerCase()} information. Content can be customized through the outline panel or auto-generated using AI assistance.`}
            </p>
          </div>
        );
      
      case 'chart':
        {
          // Load context to render Before vs After improvements
          const ctx = loadReportContext();
          const canRenderPerf = section.selectedChart === 'performance-metrics' && ctx && ctx.metrics;
          if (canRenderPerf) {
            const m = ctx.metrics;
            const data = [
              { metric: 'Quality (%)', Before: m.before.quality, After: m.after.quality },
              { metric: 'Missing Values', Before: m.before.missing, After: m.after.missing },
              { metric: 'Duplicates', Before: m.before.duplicates || 0, After: m.after.duplicates || 0 },
              { metric: 'Rows', Before: m.before.rows, After: m.after.rows },
              { metric: 'Columns', Before: m.before.columns, After: m.after.columns }
            ];
            return (
              <div className="space-y-3">
                <div className="bg-slate-800/50 rounded-lg p-4 h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0b1220', border: '1px solid #334155', color: '#e2e8f0' }} />
                      <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                      <Bar dataKey="Before" fill="#64748b" radius={[4,4,0,0]}>
                        <LabelList dataKey="Before" position="top" fill="#cbd5e1" fontSize={11} formatter={(v)=>String(v)} />
                      </Bar>
                      <Bar dataKey="After" fill="#06b6d4" radius={[4,4,0,0]}>
                        <LabelList dataKey="After" position="top" fill="#cbd5e1" fontSize={11} formatter={(v)=>String(v)} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-text-secondary text-center">
                  Figure {sections.indexOf(section) + 1}: Performance Metrics — Before vs After
                </p>
              </div>
            );
          }
          // Fallback: placeholder image or prompt
          return (
            <div className="space-y-3">
              <div className="bg-slate-800/50 rounded-lg p-4 h-48 flex items-center justify-center">
                {section.selectedChart && mockChartData[section.selectedChart] ? (
                  <img
                    src={mockChartData[section.selectedChart]}
                    alt={`${section.selectedChart} visualization`}
                    className="w-full h-full object-cover rounded"
                  />
                ) : (
                  <div className="text-center text-text-secondary">
                    <Icon name="BarChart3" size={32} className="mx-auto mb-2" />
                    <p className="text-sm">Generate a report from Cleaned Data to view charts</p>
                  </div>
                )}
              </div>
              {section.selectedChart && (
                <p className="text-xs text-text-secondary text-center">
                  Figure {sections.indexOf(section) + 1}: {section.selectedChart.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </p>
              )}
            </div>
          );
        }
      
      case 'table':
        // Dynamic before/after table support via section.tableData
        if (section.tableData?.headers && section.tableData?.rows) {
          return (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse text-slate-200">
                <thead>
                  <tr className="bg-slate-800/60">
                    {section.tableData.headers.map((h, i) => (
                      <th key={i} className="border border-border p-2 text-left text-slate-200">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {section.tableData.rows.map((r, ri) => (
                    <tr key={ri} className="odd:bg-slate-900/30 even:bg-slate-900/20">
                      {r.map((cell, ci) => (
                        <td key={ci} className={`border border-border p-2 bg-transparent ${ci === 3 && String(cell).startsWith('+') ? 'text-emerald-400' : ci === 3 && String(cell).startsWith('-') ? 'text-rose-400' : 'text-slate-200'}`}>
                          {String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        // Fallback static example
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse text-slate-200">
              <thead>
                <tr className="bg-slate-800/60">
                  <th className="border border-border p-2 text-left text-slate-200">Metric</th>
                  <th className="border border-border p-2 text-left text-slate-200">Before</th>
                  <th className="border border-border p-2 text-left text-slate-200">After</th>
                  <th className="border border-border p-2 text-left text-slate-200">Change</th>
                </tr>
              </thead>
              <tbody>
                <tr className="odd:bg-slate-900/30 even:bg-slate-900/20">
                  <td className="border border-border p-2">Rows</td>
                  <td className="border border-border p-2">—</td>
                  <td className="border border-border p-2">—</td>
                  <td className="border border-border p-2">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      
      default:
        return (
          <div className="text-text-secondary text-sm">
            Content will be displayed here based on the selected content type.
          </div>
        );
    }
  };

  return (
  <div className="h-full flex flex-col bg-gradient-to-b from-gray-950 via-gray-900 to-black">
      {/* Preview Controls */}
  <div className="flex items-center justify-between p-4 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 rounded-t-lg text-slate-100">
        <div className="flex items-center space-x-4">
          <h3 className="text-sm font-medium text-white">Preview</h3>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="xs"
              iconName="ZoomOut"
              onClick={() => onZoomChange(Math.max(50, zoom - 25))}
              disabled={zoom <= 50}
            />
            <span className="text-xs text-text-secondary min-w-[3rem] text-center">
              {zoom}%
            </span>
            <Button
              variant="ghost"
              size="xs"
              iconName="ZoomIn"
              onClick={() => onZoomChange(Math.min(200, zoom + 25))}
              disabled={zoom >= 200}
            />
          </div>
        </div>
        {/* Removed pagination controls for a cleaner UI */}
      </div>

      {/* Preview Content */}
      <div className="flex-1 overflow-auto p-6">
        <div 
          id="report-preview-root"
          className="bg-gradient-to-br from-slate-900/70 via-slate-900/60 to-black rounded-lg overflow-hidden border border-slate-700 w-full shadow-xl shadow-black/30"
          style={{ 
            // Fill available width/height; scale typography/content by zoom percent
            minHeight: 'calc(100vh - 16rem)',
            fontSize: `${zoom}%`
          }}
        >
          {/* Report Header */}
          <div className="p-8 border-b border-slate-700 bg-slate-900/80">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-100 mb-2">
                  {branding.title || 'Data Analysis Report'}
                </h1>
                <p className="text-slate-400">
                  Generated on {new Date().toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
              {branding.logo && (
                <div className="w-16 h-16 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Icon name="Zap" size={24} className="text-primary" />
                </div>
              )}
            </div>
            {/* Removed meta grid (Prepared by, Type, Version) to reduce clutter */}
          </div>

          {/* Report Sections */}
          <div className="p-8 space-y-8">
            {sections.map((section, index) => (
              <div key={section.id} className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Icon name={section.icon} size={16} className="text-primary" />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    {index + 1}. {section.title}
                  </h2>
                </div>
                
                <div className="ml-11">
                  {renderSectionContent(section)}
                </div>
              </div>
            ))}
          </div>

          {/* Report Footer */}
          <div className="p-8 border-t border-slate-700 bg-slate-900/80">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <div>
                <p className="text-slate-400">© {new Date().getFullYear()} InsightMate AI. All rights reserved.</p>
              </div>
              {/* Page number removed in simplified preview */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPreview;