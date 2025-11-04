import React from 'react';
import Icon from '../../../components/AppIcon';

const QuickStatsPanel = ({ stats }) => {
  const defaultStats = {
    totalFiles: 12,
    totalRows: 45678,
    modelsBuilt: 8,
    reportsGenerated: 15,
    storageUsed: 2.4,
    storageLimit: 10
  };

  const currentStats = { ...defaultStats, ...stats };
  const storagePercentage = (currentStats.storageUsed / currentStats.storageLimit) * 100;

  const statItems = [
    {
      label: "Files Uploaded",
      value: currentStats.totalFiles.toLocaleString(),
      icon: "FileText",
      color: "text-primary",
      bgColor: "bg-primary/10"
    },
    {
      label: "Total Rows",
      value: currentStats.totalRows.toLocaleString(),
      icon: "Database",
      color: "text-secondary",
      bgColor: "bg-secondary/10"
    },
    {
      label: "Models Built",
      value: currentStats.modelsBuilt.toLocaleString(),
      icon: "Brain",
      color: "text-success",
      bgColor: "bg-success/10"
    },
    {
      label: "Reports Generated",
      value: currentStats.reportsGenerated.toLocaleString(),
      icon: "FileBarChart",
      color: "text-warning",
      bgColor: "bg-warning/10"
    }
  ];

  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <h3 className="text-lg font-semibold text-text-primary mb-6">Quick Stats</h3>
      
      {/* Stats Grid */}
      <div className="space-y-4 mb-6">
        {statItems.map((item, index) => (
          <div key={index} className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.bgColor}`}>
              <Icon name={item.icon} size={18} className={item.color} />
            </div>
            <div className="flex-1">
              <div className="text-lg font-semibold text-text-primary">
                {item.value}
              </div>
              <div className="text-sm text-text-secondary">
                {item.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Storage Usage */}
      <div className="pt-6 border-t border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-text-primary">Storage Used</span>
          <span className="text-sm text-text-secondary">
            {currentStats.storageUsed}GB / {currentStats.storageLimit}GB
          </span>
        </div>
        
        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 rounded-full ${
              storagePercentage > 80 ? 'bg-error' : 
              storagePercentage > 60 ? 'bg-warning' : 'bg-primary'
            }`}
            style={{ width: `${Math.min(storagePercentage, 100)}%` }}
          />
        </div>
        
        {storagePercentage > 80 && (
          <div className="flex items-center space-x-2 mt-2 p-2 bg-error/10 rounded-lg">
            <Icon name="AlertTriangle" size={16} className="text-error" />
            <span className="text-xs text-error">Storage almost full</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuickStatsPanel;