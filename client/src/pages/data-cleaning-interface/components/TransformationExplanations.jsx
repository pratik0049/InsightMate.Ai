import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';

const TransformationExplanations = ({ transformations }) => {
  const [expandedSections, setExpandedSections] = useState(new Set([0])); // First section expanded by default

  const toggleSection = (index) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSections(newExpanded);
  };

  const getTransformationIcon = (type) => {
    const iconMap = {
      'data_cleaning': 'Sparkles',
      'duplicate_removal': 'Copy',
      'format_standardization': 'AlignLeft',
      'missing_values': 'AlertCircle',
      'data_validation': 'CheckCircle',
      'outlier_detection': 'TrendingUp'
    };
    return iconMap[type] || 'Settings';
  };

  const getTransformationColor = (type) => {
    const colorMap = {
      'data_cleaning': 'text-primary',
      'duplicate_removal': 'text-error',
      'format_standardization': 'text-secondary',
      'missing_values': 'text-warning',
      'data_validation': 'text-success',
      'outlier_detection': 'text-accent'
    };
    return colorMap[type] || 'text-text-secondary';
  };

  const getBadgeColor = (impact) => {
    const colorMap = {
      'high': 'bg-error/10 text-error border-error/20',
      'medium': 'bg-warning/10 text-warning border-warning/20',
      'low': 'bg-success/10 text-success border-success/20'
    };
    return colorMap[impact] || 'bg-muted text-text-secondary border-border';
  };

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      <div className="border-b border-border p-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-lg">
            <Icon name="Zap" size={16} className="text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-text-primary">AI Transformations</h3>
            <p className="text-sm text-text-secondary">
              {transformations.length} operations performed
            </p>
          </div>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {transformations.map((transformation, index) => (
          <div key={index} className="border-b border-border last:border-b-0">
            <button
              onClick={() => toggleSection(index)}
              className="w-full p-4 text-left hover:bg-muted/30 transition-smooth focus:outline-none focus:bg-muted/50"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Icon 
                    name={getTransformationIcon(transformation.type)} 
                    size={16} 
                    className={getTransformationColor(transformation.type)} 
                  />
                  <div>
                    <h4 className="font-medium text-text-primary">
                      {transformation.title}
                    </h4>
                    <p className="text-sm text-text-secondary">
                      {transformation.summary}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getBadgeColor(transformation.impact)}`}>
                    {transformation.impact} impact
                  </span>
                  <Icon 
                    name={expandedSections.has(index) ? "ChevronUp" : "ChevronDown"} 
                    size={16} 
                    className="text-text-secondary" 
                  />
                </div>
              </div>
            </button>

            {expandedSections.has(index) && (
              <div className="px-4 pb-4 bg-muted/20">
                <div className="space-y-4">
                  <div>
                    <h5 className="text-sm font-medium text-text-primary mb-2">
                      Detailed Explanation
                    </h5>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {transformation.explanation}
                    </p>
                  </div>

                  {transformation.beforeAfter && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h6 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2">
                          Before
                        </h6>
                        <div className="bg-surface border border-border rounded p-3">
                          <code className="text-xs text-text-primary font-mono">
                            {transformation.beforeAfter.before}
                          </code>
                        </div>
                      </div>
                      <div>
                        <h6 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2">
                          After
                        </h6>
                        <div className="bg-success/5 border border-success/20 rounded p-3">
                          <code className="text-xs text-success font-mono">
                            {transformation.beforeAfter.after}
                          </code>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <div className="flex items-center space-x-4">
                      <span>Affected rows: {transformation.affectedRows}</span>
                      <span>Columns: {transformation.affectedColumns.join(', ')}</span>
                    </div>
                    <span>Confidence: {transformation.confidence}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-border p-4 bg-muted/30">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2 text-text-secondary">
            <Icon name="Info" size={14} />
            <span>All transformations are reversible</span>
          </div>
          <button className="text-primary hover:text-primary/80 transition-smooth">
            View transformation log
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransformationExplanations;