import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const ModelExplanationPanel = ({ selectedFeatures, modelMetrics }) => {
  const [selectedExplanation, setSelectedExplanation] = useState('feature_importance');
  const [expandedFeature, setExpandedFeature] = useState(null);

  const featureImportanceData = [
    { feature: 'Annual Income', importance: 0.342, impact: 'High' },
    { feature: 'Performance Score', importance: 0.287, impact: 'High' },
    { feature: 'Work Experience', importance: 0.198, impact: 'Medium' },
    { feature: 'Education Level', importance: 0.156, impact: 'Medium' },
    { feature: 'Job Satisfaction', importance: 0.089, impact: 'Low' },
    { feature: 'Department', importance: 0.067, impact: 'Low' }
  ];

  const shapValues = [
    { feature: 'Annual Income', positive: 0.23, negative: -0.12, net: 0.11 },
    { feature: 'Performance Score', positive: 0.19, negative: -0.08, net: 0.11 },
    { feature: 'Work Experience', positive: 0.15, negative: -0.09, net: 0.06 },
    { feature: 'Education Level', positive: 0.12, negative: -0.07, net: 0.05 },
    { feature: 'Job Satisfaction', positive: 0.08, negative: -0.05, net: 0.03 },
    { feature: 'Department', positive: 0.06, negative: -0.04, net: 0.02 }
  ];

  const predictionBreakdown = [
    { category: 'Positive Factors', value: 0.68, color: '#10B981' },
    { category: 'Negative Factors', value: 0.22, color: '#EF4444' },
    { category: 'Neutral Factors', value: 0.10, color: '#6B7280' }
  ];

  const explanationTypes = [
    { id: 'feature_importance', label: 'Feature Importance', icon: 'BarChart3' },
    { id: 'shap_values', label: 'SHAP Values', icon: 'Activity' },
    { id: 'prediction_breakdown', label: 'Prediction Breakdown', icon: 'PieChart' },
    { id: 'model_behavior', label: 'Model Behavior', icon: 'Brain' }
  ];

  const getImpactColor = (impact) => {
    switch (impact) {
      case 'High': return 'text-error';
      case 'Medium': return 'text-warning';
      case 'Low': return 'text-success';
      default: return 'text-text-secondary';
    }
  };

  const getShapColor = (value) => {
    return value > 0 ? '#10B981' : '#EF4444';
  };

  const renderFeatureImportance = () => (
    <div className="space-y-4">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={featureImportanceData} layout="horizontal">
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis 
              type="number" 
              stroke="#6B7280"
              fontSize={12}
              domain={[0, 0.4]}
            />
            <YAxis 
              type="category" 
              dataKey="feature" 
              stroke="#6B7280"
              fontSize={12}
              width={120}
            />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              formatter={(value) => [`${(value * 100).toFixed(1)}%`, 'Importance']}
            />
            <Bar dataKey="importance" fill="#005AE0" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        {featureImportanceData.map((item, index) => (
          <div 
            key={index}
            className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-accent/5 cursor-pointer transition-smooth"
            onClick={() => setExpandedFeature(expandedFeature === index ? null : index)}
          >
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-primary rounded-full" />
              <span className="text-sm font-medium text-text-primary">{item.feature}</span>
            </div>
            
            <div className="flex items-center space-x-3">
              <span className="text-sm text-text-secondary">
                {(item.importance * 100).toFixed(1)}%
              </span>
              <span className={`text-xs px-2 py-1 rounded-full ${
                item.impact === 'High' ? 'bg-error/10 text-error' :
                item.impact === 'Medium'? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'
              }`}>
                {item.impact}
              </span>
              <Icon 
                name={expandedFeature === index ? 'ChevronUp' : 'ChevronDown'} 
                size={16} 
                className="text-text-secondary"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderShapValues = () => (
    <div className="space-y-4">
      <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
        <div className="flex items-start space-x-2">
          <Icon name="Info" size={16} className="text-primary mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-primary">SHAP Explanation</p>
            <p className="text-xs text-text-secondary mt-1">
              SHAP values show how each feature contributes to individual predictions. Positive values push the prediction higher, negative values lower.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {shapValues.map((item, index) => (
          <div key={index} className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-text-primary">{item.feature}</span>
              <span className={`text-sm font-bold ${item.net > 0 ? 'text-success' : 'text-error'}`}>
                {item.net > 0 ? '+' : ''}{item.net.toFixed(3)}
              </span>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-success">Positive Impact</span>
                <span className="text-success">+{item.positive.toFixed(3)}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="h-full bg-success rounded-full"
                  style={{ width: `${(item.positive / 0.25) * 100}%` }}
                />
              </div>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-error">Negative Impact</span>
                <span className="text-error">{item.negative.toFixed(3)}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="h-full bg-error rounded-full"
                  style={{ width: `${(Math.abs(item.negative) / 0.25) * 100}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPredictionBreakdown = () => (
    <div className="space-y-4">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={predictionBreakdown}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {predictionBreakdown.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              formatter={(value) => [`${(value * 100).toFixed(1)}%`, 'Contribution']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {predictionBreakdown.map((item, index) => (
          <div key={index} className="flex items-center justify-between p-3 bg-surface border border-border rounded-lg">
            <div className="flex items-center space-x-3">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm font-medium text-text-primary">{item.category}</span>
            </div>
            <span className="text-sm text-text-secondary">
              {(item.value * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderModelBehavior = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-surface border border-border rounded-lg p-4">
          <h4 className="text-sm font-medium text-text-primary mb-3 flex items-center">
            <Icon name="TrendingUp" size={16} className="mr-2" />
            Decision Boundaries
          </h4>
          <p className="text-xs text-text-secondary mb-3">
            The model creates clear decision boundaries based on feature combinations:
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-success rounded-full" />
              <span>High income + High performance → 94% confidence</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-warning rounded-full" />
              <span>Medium experience + Good education → 78% confidence</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-error rounded-full" />
              <span>Low satisfaction + Poor performance → 23% confidence</span>
            </div>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-lg p-4">
          <h4 className="text-sm font-medium text-text-primary mb-3 flex items-center">
            <Icon name="AlertTriangle" size={16} className="mr-2" />
            Model Limitations
          </h4>
          <div className="space-y-2 text-xs text-text-secondary">
            <p>• May not capture complex non-linear relationships</p>
            <p>• Performance may vary with different data distributions</p>
            <p>• Requires regular retraining with new data</p>
            <p>• Feature importance may change over time</p>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-lg p-4">
          <h4 className="text-sm font-medium text-text-primary mb-3 flex items-center">
            <Icon name="CheckCircle" size={16} className="mr-2" />
            Recommendations
          </h4>
          <div className="space-y-2 text-xs text-text-secondary">
            <p>• Monitor model performance regularly</p>
            <p>• Consider feature engineering for better results</p>
            <p>• Validate predictions on new data samples</p>
            <p>• Document model assumptions and limitations</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderExplanationContent = () => {
    switch (selectedExplanation) {
      case 'feature_importance':
        return renderFeatureImportance();
      case 'shap_values':
        return renderShapValues();
      case 'prediction_breakdown':
        return renderPredictionBreakdown();
      case 'model_behavior':
        return renderModelBehavior();
      default:
        return renderFeatureImportance();
    }
  };

  return (
    <div className="h-full bg-surface border-l border-border overflow-y-auto">
      <div className="p-6 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary flex items-center">
          <Icon name="Brain" size={20} className="mr-2" />
          Model Explanations
        </h2>
      </div>

      <div className="p-6 space-y-6">
        {/* Explanation Type Selector */}
        <div className="grid grid-cols-2 gap-2">
          {explanationTypes.map((type) => (
            <button
              key={type.id}
              onClick={() => setSelectedExplanation(type.id)}
              className={`
                flex items-center space-x-2 p-3 rounded-lg text-sm font-medium transition-smooth
                ${selectedExplanation === type.id
                  ? 'bg-primary text-white' :'bg-muted text-text-secondary hover:text-text-primary hover:bg-accent/10'
                }
              `}
            >
              <Icon name={type.icon} size={16} />
              <span className="text-xs">{type.label}</span>
            </button>
          ))}
        </div>

        {/* Explanation Content */}
        <div className="min-h-[400px]">
          {renderExplanationContent()}
        </div>

        {/* Export Options */}
        <div className="pt-4 border-t border-border space-y-3">
          <h3 className="text-sm font-medium text-text-primary">Export Explanations</h3>
          <div className="grid grid-cols-1 gap-2">
            <Button
              variant="outline"
              size="sm"
              iconName="Download"
              iconPosition="left"
              fullWidth
            >
              Download SHAP Report
            </Button>
            <Button
              variant="outline"
              size="sm"
              iconName="FileText"
              iconPosition="left"
              fullWidth
            >
              Generate Explanation PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelExplanationPanel;