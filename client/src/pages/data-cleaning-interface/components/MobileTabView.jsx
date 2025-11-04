import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import DataTable from './DataTable';
import TransformationExplanations from './TransformationExplanations';
import { motion } from 'framer-motion';

const MobileTabView = ({ 
  rawData, 
  cleanedData, 
  transformations,
  onSort,
  sortConfig 
}) => {
  const [activeTab, setActiveTab] = useState('raw');
  const [showExplanations, setShowExplanations] = useState(false);

  const tabs = [
    { id: 'raw', label: 'Raw Data', icon: 'FileText' },
    { id: 'cleaned', label: 'Cleaned Data', icon: 'Sparkles' }
  ];

  return (
    <div className="lg:hidden">
      {/* Tab Navigation */}
      <div className="flex bg-muted rounded-lg p-1 mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-md text-sm font-medium transition-smooth
              ${activeTab === tab.id
                ? 'bg-surface text-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
              }
            `}
          >
            <Icon name={tab.icon} size={16} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2 }}
        className="space-y-4"
      >
        {activeTab === 'raw' && (
          <DataTable
            data={rawData}
            title="Original Data"
            type="raw"
            onSort={onSort}
            sortConfig={sortConfig}
          />
        )}

        {activeTab === 'cleaned' && (
          <DataTable
            data={cleanedData}
            title="Cleaned Data"
            type="cleaned"
            onSort={onSort}
            sortConfig={sortConfig}
          />
        )}

        {/* Transformation Explanations Drawer */}
        <div className="bg-surface border border-border rounded-lg overflow-hidden">
          <button
            onClick={() => setShowExplanations(!showExplanations)}
            className="w-full p-4 flex items-center justify-between hover:bg-muted/30 transition-smooth"
          >
            <div className="flex items-center space-x-3">
              <Icon name="Zap" size={20} className="text-primary" />
              <div className="text-left">
                <h3 className="font-medium text-text-primary">
                  View Transformations
                </h3>
                <p className="text-sm text-text-secondary">
                  {transformations.length} AI operations performed
                </p>
              </div>
            </div>
            <Icon 
              name={showExplanations ? "ChevronUp" : "ChevronDown"} 
              size={20} 
              className="text-text-secondary" 
            />
          </button>

          {showExplanations && (
            <div className="border-t border-border">
              <TransformationExplanations transformations={transformations} />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default MobileTabView;