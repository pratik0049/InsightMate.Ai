import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';

const SystemStatusIndicator = () => {
  const [systemStatus, setSystemStatus] = useState({
    overall: 'operational',
    lastUpdated: new Date(),
    services: [
      { name: 'File Upload', status: 'operational', responseTime: '120ms' },
      { name: 'Data Processing', status: 'operational', responseTime: '340ms' },
      { name: 'AI Models', status: 'operational', responseTime: '890ms' },
      { name: 'Report Generation', status: 'operational', responseTime: '1.2s' }
    ]
  });

  useEffect(() => {
    // Simulate status updates
    const interval = setInterval(() => {
      setSystemStatus(prev => ({
        ...prev,
        lastUpdated: new Date()
      }));
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const getStatusConfig = (status) => {
    const configs = {
      operational: {
        color: 'text-success',
        bgColor: 'bg-success',
        label: 'Operational',
        icon: 'CheckCircle'
      },
      degraded: {
        color: 'text-warning',
        bgColor: 'bg-warning',
        label: 'Degraded',
        icon: 'AlertTriangle'
      },
      outage: {
        color: 'text-error',
        bgColor: 'bg-error',
        label: 'Outage',
        icon: 'XCircle'
      }
    };
    return configs[status] || configs.operational;
  };

  const overallConfig = getStatusConfig(systemStatus.overall);

  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-text-primary">System Status</h3>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${overallConfig.bgColor}`} />
          <span className={`text-sm font-medium ${overallConfig.color}`}>
            {overallConfig.label}
          </span>
        </div>
      </div>

      {/* Overall Status */}
      <div className="flex items-center space-x-3 p-4 bg-success/5 rounded-lg mb-6">
        <Icon name={overallConfig.icon} size={20} className={overallConfig.color} />
        <div>
          <div className="text-sm font-medium text-text-primary">
            All systems operational
          </div>
          <div className="text-xs text-text-secondary">
            Last updated: {systemStatus.lastUpdated.toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Service Status */}
      <div className="space-y-3">
        {systemStatus.services.map((service, index) => {
          const serviceConfig = getStatusConfig(service.status);
          return (
            <div key={index} className="flex items-center justify-between py-2">
              <div className="flex items-center space-x-3">
                <div className={`w-2 h-2 rounded-full ${serviceConfig.bgColor}`} />
                <span className="text-sm text-text-primary">{service.name}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-text-secondary">
                  {service.responseTime}
                </span>
                <span className={`text-xs ${serviceConfig.color}`}>
                  {serviceConfig.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Status History Link */}
      <div className="mt-6 pt-4 border-t border-border">
        <button className="flex items-center space-x-2 text-sm text-primary hover:text-primary/80 transition-colors">
          <Icon name="ExternalLink" size={14} />
          <span>View Status History</span>
        </button>
      </div>
    </div>
  );
};

export default SystemStatusIndicator;