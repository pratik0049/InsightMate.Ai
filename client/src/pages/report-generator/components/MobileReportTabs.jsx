import React from 'react';
import Icon from '../../../components/AppIcon';

const MobileReportTabs = ({ 
  activeTab, 
  onTabChange, 
  sections, 
  onSectionUpdate,
  onGeneratePDF,
  isGenerating 
}) => {
  const tabs = [
    { id: 'outline', label: 'Outline', icon: 'List' },
    { id: 'preview', label: 'Preview', icon: 'Eye' }
  ];

  return (
    <div className="md:hidden text-white">
      {/* Tab Navigation */}
      <div className="flex bg-black/90 border-b border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              flex-1 flex items-center justify-center space-x-2 py-3 px-4 text-sm font-medium transition-smooth
              ${activeTab === tab.id
                ? 'text-primary border-b-2 border-primary bg-black' :'text-slate-400 hover:text-white'
              }
            `}
          >
            <Icon name={tab.icon} size={16} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="h-[calc(100vh-8rem)] overflow-hidden">
        {activeTab === 'outline' && (
          <div className="h-full overflow-y-auto p-4 space-y-4">
            {sections.map((section, index) => (
              <div key={section.id} className="bg-card border border-border rounded-lg">
                <div className="p-3 border-b border-border">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-text-primary">
                      {index + 1}. {section.title}
                    </h4>
                    <Icon name={section.icon} size={16} className="text-primary" />
                  </div>
                </div>
                
                <div className="p-3 space-y-3">
                  <select
                    value={section.contentType}
                    onChange={(e) => onSectionUpdate(section.id, { contentType: e.target.value })}
                    className="w-full text-sm bg-muted border border-border rounded px-3 py-2"
                  >
                    <option value="text">Text Content</option>
                    <option value="chart">Visualization</option>
                    <option value="table">Data Table</option>
                  </select>
                  
                  {section.contentType === 'text' && (
                    <textarea
                      value={section.content}
                      onChange={(e) => onSectionUpdate(section.id, { content: e.target.value })}
                      placeholder={`Enter ${section.title.toLowerCase()} content...`}
                      className="w-full h-20 text-sm bg-muted border border-border rounded px-3 py-2 resize-none"
                    />
                  )}
                  
                  {section.contentType === 'chart' && (
                    <select
                      value={section.selectedChart}
                      onChange={(e) => onSectionUpdate(section.id, { selectedChart: e.target.value })}
                      className="w-full text-sm bg-muted border border-border rounded px-3 py-2"
                    >
                      <option value="">Select visualization...</option>
                      <option value="sales-trend">Sales Trend Analysis</option>
                      <option value="performance-metrics">Performance Metrics</option>
                      <option value="user-demographics">User Demographics</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
            
            {/* Generate Button for Mobile */}
            <div className="sticky bottom-0 bg-surface border-t border-border p-4">
              <button
                onClick={onGeneratePDF}
                disabled={isGenerating}
                className={`
                  w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-smooth
                  ${isGenerating
                    ? 'bg-muted text-text-secondary cursor-not-allowed' :'bg-primary text-white hover:bg-primary/90'
                  }
                `}
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Icon name="Download" size={16} />
                    <span>Generate PDF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
        
        {activeTab === 'preview' && (
          <div className="h-full overflow-y-auto p-4 bg-black">
            <div className="bg-black rounded-lg border border-slate-800 shadow-card p-6 space-y-6">
              {/* Mobile Preview Header */}
              <div className="text-center border-b border-slate-800 pb-4">
                <h1 className="text-xl font-bold text-text-primary mb-2">
                  Data Analysis Report
                </h1>
                <p className="text-sm text-text-secondary">
                  Generated on {new Date().toLocaleDateString()}
                </p>
              </div>
              
              {/* Mobile Preview Sections */}
              {sections.map((section, index) => (
                <div key={section.id} className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Icon name={section.icon} size={16} className="text-primary" />
                    <h3 className="text-base font-semibold text-white">
                      {index + 1}. {section.title}
                    </h3>
                  </div>
                  
                  <div className="ml-6">
                    {section.contentType === 'text' && (
                      <p className="text-sm text-white leading-relaxed">
                        {section.content || `This section will contain ${section.title.toLowerCase()} information.`}
                      </p>
                    )}
                    
                    {section.contentType === 'chart' && (
                      <div className="bg-black/70 rounded-lg p-4 h-32 flex items-center justify-center border border-slate-800">
                        <div className="text-center text-slate-400">
                          <Icon name="BarChart3" size={24} className="mx-auto mb-1" />
                          <p className="text-xs">Chart Preview</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MobileReportTabs;