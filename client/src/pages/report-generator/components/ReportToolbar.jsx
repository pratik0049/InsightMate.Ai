import React, { useState } from 'react';

import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const ReportToolbar = ({ 
  onGeneratePDF, 
  onSaveDraft, 
  isGenerating, 
  branding, 
  onBrandingChange,
  exportSettings,
  onExportSettingsChange 
}) => {
  // Simplified toolbar – hide advanced panels by default
  const [showBrandingPanel, setShowBrandingPanel] = useState(false);
  const [showExportPanel, setShowExportPanel] = useState(false);

  const formatOptions = [
    { value: 'pdf', label: 'PDF Document' },
    { value: 'docx', label: 'Word Document' },
    { value: 'pptx', label: 'PowerPoint' }
  ];

  const qualityOptions = [
    { value: 'standard', label: 'Standard Quality' },
    { value: 'high', label: 'High Quality' },
    { value: 'print', label: 'Print Quality' }
  ];

  const orientationOptions = [
    { value: 'portrait', label: 'Portrait' },
    { value: 'landscape', label: 'Landscape' }
  ];

  return (
    <div className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 p-4 sticky top-16 z-10 text-slate-100">
      <div className="flex items-center justify-between">
        {/* Left Section - Formatting Tools */}
        <div className="flex items-center space-x-2">
          <Button
            variant={showBrandingPanel ? 'secondary' : 'ghost'}
            size="sm"
            iconName="Palette"
            iconPosition="left"
            onClick={() => setShowBrandingPanel(!showBrandingPanel)}
          >
            Branding
          </Button>
          <Button
            variant={showExportPanel ? 'secondary' : 'ghost'}
            size="sm"
            iconName="Settings"
            iconPosition="left"
            onClick={() => setShowExportPanel(!showExportPanel)}
          >
            Export
          </Button>
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            size="sm"
            iconName="Save"
            iconPosition="left"
            onClick={onSaveDraft}
          >
            Save Draft
          </Button>
          
          <Button
            variant="default"
            size="sm"
            iconName="Download"
            iconPosition="left"
            loading={isGenerating}
            onClick={onGeneratePDF}
          >
            {isGenerating ? 'Generating...' : 'Generate PDF'}
          </Button>
        </div>
      </div>

      {/* Branding Panel */}
      {showBrandingPanel && (
        <div className="mt-4 p-4 bg-slate-900/70 backdrop-blur-sm rounded-lg border border-slate-700">
          <h4 className="text-sm font-medium text-text-primary mb-3">Report Branding</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Report Title
              </label>
              <input
                type="text"
                value={branding.title}
                onChange={(e) => onBrandingChange({ ...branding, title: e.target.value })}
                placeholder="Enter report title"
                className="w-full text-sm bg-slate-900/60 border border-slate-700 rounded px-3 py-2 text-slate-100 placeholder-slate-500"
              />
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={branding.company}
                onChange={(e) => onBrandingChange({ ...branding, company: e.target.value })}
                placeholder="Enter company name"
                className="w-full text-sm bg-slate-900/60 border border-slate-700 rounded px-3 py-2 text-slate-100 placeholder-slate-500"
              />
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Primary Color
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="color"
                  value={branding.primaryColor}
                  onChange={(e) => onBrandingChange({ ...branding, primaryColor: e.target.value })}
                  className="w-8 h-8 rounded border border-border"
                />
                <input
                  type="text"
                  value={branding.primaryColor}
                  onChange={(e) => onBrandingChange({ ...branding, primaryColor: e.target.value })}
                  className="flex-1 text-sm bg-slate-900/60 border border-slate-700 rounded px-2 py-1 text-slate-100 placeholder-slate-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Settings Panel */}
      {showExportPanel && (
        <div className="mt-4 p-4 bg-slate-900/70 backdrop-blur-sm rounded-lg border border-slate-700 text-slate-100">
          <h4 className="text-sm font-medium text-text-primary mb-3">Export Settings</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Select
                label="Format"
                options={formatOptions}
                value={exportSettings.format}
                onChange={(value) => onExportSettingsChange({ ...exportSettings, format: value })}
              />
            </div>
            
            <div>
              <Select
                label="Quality"
                options={qualityOptions}
                value={exportSettings.quality}
                onChange={(value) => onExportSettingsChange({ ...exportSettings, quality: value })}
              />
            </div>
            
            <div>
              <Select
                label="Orientation"
                options={orientationOptions}
                value={exportSettings.orientation}
                onChange={(value) => onExportSettingsChange({ ...exportSettings, orientation: value })}
              />
            </div>
            
            <div className="flex items-end">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={exportSettings.includeCharts}
                  onChange={(e) => onExportSettingsChange({ 
                    ...exportSettings, 
                    includeCharts: e.target.checked 
                  })}
                  className="w-4 h-4 text-primary"
                />
                <span className="text-sm text-slate-200">Include Charts</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportToolbar;