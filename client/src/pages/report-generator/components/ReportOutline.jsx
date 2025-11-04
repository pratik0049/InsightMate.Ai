import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const ReportOutline = ({ 
  sections, 
  onSectionUpdate, 
  onSectionReorder, 
  onSectionToggle,
  selectedTemplate,
  onTemplateChange 
}) => {
  const [draggedSection, setDraggedSection] = useState(null);

  // Simplified: keep a single default template for a cleaner UI
  const templates = [
    { id: 'standard', name: 'Standard Report', icon: 'FileText' }
  ];

  const handleDragStart = (e, sectionId) => {
    setDraggedSection(sectionId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, targetSectionId) => {
    e.preventDefault();
    if (draggedSection && draggedSection !== targetSectionId) {
      onSectionReorder(draggedSection, targetSectionId);
    }
    setDraggedSection(null);
  };

  const handleContentChange = (sectionId, field, value) => {
    onSectionUpdate(sectionId, { [field]: value });
  };

  return (
    <div className="h-full flex flex-col bg-black/90 border-r border-slate-800 text-white">
      {/* Header */}
      <div className="p-6 border-b border-slate-800">
        <h2 className="text-lg font-semibold text-white mb-1">Report Sections</h2>
        <p className="text-xs text-slate-400">Arrange and edit what appears in your report.</p>
      </div>

      {/* Sections List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sections.map((section, index) => (
          <div
            key={section.id}
            draggable
            onDragStart={(e) => handleDragStart(e, section.id)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, section.id)}
            className={`
              bg-black/80 border border-slate-800 rounded-lg transition-smooth
              ${draggedSection === section.id ? 'opacity-50' : 'hover:shadow-card'}
            `}
          >
            {/* Section Header */}
            <div className="flex items-center justify-between p-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Icon name="GripVertical" size={16} className="text-slate-400 cursor-move" />
                <span className="text-sm font-medium text-white">
                  {index + 1}. {section.title}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => onSectionToggle(section.id)}
                  className="p-1 rounded hover:bg-black/60 transition-smooth"
                >
                  <Icon 
                    name={section.expanded ? 'ChevronUp' : 'ChevronDown'} 
                    size={16} 
                    className="text-slate-400"
                  />
                </button>
              </div>
            </div>

            {/* Section Content */}
            {section.expanded && (
              <div className="p-3 space-y-3">
                {/* Content Type Selection */}
                <div className="flex items-center space-x-2">
                  <Icon name={section.icon} size={16} className="text-primary" />
                  <select
                    value={section.contentType}
                    onChange={(e) => handleContentChange(section.id, 'contentType', e.target.value)}
                    className="flex-1 text-xs bg-black border border-slate-700 text-white rounded px-2 py-1"
                  >
                    <option value="text">Text Content</option>
                    <option value="chart">Visualization</option>
                    <option value="table">Data Table</option>
                    <option value="mixed">Mixed Content</option>
                  </select>
                </div>

                {/* Content Input */}
                {section.contentType === 'text' && (
                  <textarea
                    value={section.content}
                    onChange={(e) => handleContentChange(section.id, 'content', e.target.value)}
                    placeholder={`Enter ${section.title.toLowerCase()} content...`}
                    className="w-full h-20 text-xs bg-black border border-slate-700 text-white rounded px-2 py-1 resize-none"
                  />
                )}

                {section.contentType === 'chart' && (
                  <div className="space-y-2">
                    <select
                      value={section.selectedChart}
                      onChange={(e) => handleContentChange(section.id, 'selectedChart', e.target.value)}
                      className="w-full text-xs bg-black border border-slate-700 text-white rounded px-2 py-1"
                    >
                      <option value="">Select visualization...</option>
                      <option value="sales-trend">Sales Trend Analysis</option>
                      <option value="performance-metrics">Performance Metrics</option>
                      <option value="user-demographics">User Demographics</option>
                      <option value="revenue-breakdown">Revenue Breakdown</option>
                    </select>
                  </div>
                )}

                {/* Auto-populate toggle only (remove AI generate for simplicity) */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={section.autoPopulate}
                      onChange={(e) => handleContentChange(section.id, 'autoPopulate', e.target.checked)}
                      className="w-3 h-3 text-primary"
                    />
                    <span className="text-xs text-slate-400">Auto-populate</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Removed add-section CTA to keep UI minimal */}
    </div>
  );
};

export default ReportOutline;