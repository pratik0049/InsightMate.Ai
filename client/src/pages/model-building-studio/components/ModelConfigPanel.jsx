import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';
import Input from '../../../components/ui/Input';

const ModelConfigPanel = ({ 
  selectedAlgorithm, 
  onAlgorithmChange,
  selectedFeatures,
  onFeatureChange,
  hyperparameters,
  onHyperparameterChange,
  onTrainModel,
  isTraining
}) => {
  const [expandedSections, setExpandedSections] = useState({
    algorithm: true,
    features: true,
    hyperparameters: true
  });

  const algorithmOptions = [
    { value: 'random_forest', label: 'Random Forest', description: 'Ensemble method with high accuracy' },
    { value: 'logistic_regression', label: 'Logistic Regression', description: 'Linear model for classification' },
    { value: 'svm', label: 'Support Vector Machine', description: 'Effective for high-dimensional data' },
    { value: 'xgboost', label: 'XGBoost', description: 'Gradient boosting with excellent performance' },
    { value: 'neural_network', label: 'Neural Network', description: 'Deep learning for complex patterns' }
  ];

  const availableFeatures = [
    { id: 'age', name: 'Age', type: 'numeric', importance: 0.85 },
    { id: 'income', name: 'Annual Income', type: 'numeric', importance: 0.92 },
    { id: 'education', name: 'Education Level', type: 'categorical', importance: 0.78 },
    { id: 'experience', name: 'Work Experience', type: 'numeric', importance: 0.81 },
    { id: 'location', name: 'Location', type: 'categorical', importance: 0.65 },
    { id: 'department', name: 'Department', type: 'categorical', importance: 0.73 },
    { id: 'performance', name: 'Performance Score', type: 'numeric', importance: 0.89 },
    { id: 'satisfaction', name: 'Job Satisfaction', type: 'numeric', importance: 0.76 }
  ];

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const getHyperparameterFields = () => {
    switch (selectedAlgorithm) {
      case 'random_forest':
        return [
          { key: 'n_estimators', label: 'Number of Trees', type: 'number', default: 100, min: 10, max: 1000 },
          { key: 'max_depth', label: 'Max Depth', type: 'number', default: 10, min: 1, max: 50 },
          { key: 'min_samples_split', label: 'Min Samples Split', type: 'number', default: 2, min: 2, max: 20 }
        ];
      case 'logistic_regression':
        return [
          { key: 'C', label: 'Regularization Strength', type: 'number', default: 1.0, min: 0.01, max: 100, step: 0.01 },
          { key: 'max_iter', label: 'Max Iterations', type: 'number', default: 1000, min: 100, max: 5000 }
        ];
      case 'svm':
        return [
          { key: 'C', label: 'Regularization Parameter', type: 'number', default: 1.0, min: 0.01, max: 100, step: 0.01 },
          { key: 'gamma', label: 'Kernel Coefficient', type: 'number', default: 0.001, min: 0.0001, max: 1, step: 0.0001 }
        ];
      case 'xgboost':
        return [
          { key: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.1, min: 0.01, max: 1, step: 0.01 },
          { key: 'max_depth', label: 'Max Depth', type: 'number', default: 6, min: 1, max: 20 },
          { key: 'n_estimators', label: 'Number of Estimators', type: 'number', default: 100, min: 10, max: 1000 }
        ];
      case 'neural_network':
        return [
          { key: 'hidden_layers', label: 'Hidden Layers', type: 'number', default: 2, min: 1, max: 10 },
          { key: 'neurons_per_layer', label: 'Neurons per Layer', type: 'number', default: 64, min: 8, max: 512 },
          { key: 'learning_rate', label: 'Learning Rate', type: 'number', default: 0.001, min: 0.0001, max: 0.1, step: 0.0001 }
        ];
      default:
        return [];
    }
  };

  return (
    <div className="h-full bg-surface border-r border-border overflow-y-auto">
      <div className="p-6 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary flex items-center">
          <Icon name="Settings" size={20} className="mr-2" />
          Model Configuration
        </h2>
      </div>

      <div className="p-6 space-y-6">
        {/* Algorithm Selection */}
        <div className="space-y-3">
          <button
            onClick={() => toggleSection('algorithm')}
            className="flex items-center justify-between w-full text-left"
          >
            <h3 className="text-sm font-medium text-text-primary">Algorithm Selection</h3>
            <Icon 
              name={expandedSections.algorithm ? 'ChevronUp' : 'ChevronDown'} 
              size={16} 
              className="text-text-secondary"
            />
          </button>
          
          {expandedSections.algorithm && (
            <div className="space-y-3">
              <Select
                options={algorithmOptions}
                value={selectedAlgorithm}
                onChange={onAlgorithmChange}
                placeholder="Choose an algorithm"
              />
              
              {selectedAlgorithm && (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Icon name="Info" size={16} className="text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-primary">Recommendation</p>
                      <p className="text-xs text-text-secondary mt-1">
                        {algorithmOptions.find(opt => opt.value === selectedAlgorithm)?.description}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Feature Selection */}
        <div className="space-y-3">
          <button
            onClick={() => toggleSection('features')}
            className="flex items-center justify-between w-full text-left"
          >
            <h3 className="text-sm font-medium text-text-primary">Feature Selection</h3>
            <Icon 
              name={expandedSections.features ? 'ChevronUp' : 'ChevronDown'} 
              size={16} 
              className="text-text-secondary"
            />
          </button>
          
          {expandedSections.features && (
            <div className="space-y-2">
              <div className="text-xs text-text-secondary mb-3">
                Select features to include in your model ({selectedFeatures.length} selected)
              </div>
              
              {availableFeatures.map((feature) => (
                <div key={feature.id} className="flex items-center justify-between p-2 hover:bg-muted rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      checked={selectedFeatures.includes(feature.id)}
                      onChange={(e) => onFeatureChange(feature.id, e.target.checked)}
                    />
                    <div>
                      <span className="text-sm font-medium text-text-primary">{feature.name}</span>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          feature.type === 'numeric' ?'bg-primary/10 text-primary' :'bg-secondary/10 text-secondary'
                        }`}>
                          {feature.type}
                        </span>
                        <span className="text-xs text-text-secondary">
                          Importance: {(feature.importance * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-12 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${feature.importance * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hyperparameters */}
        {selectedAlgorithm && (
          <div className="space-y-3">
            <button
              onClick={() => toggleSection('hyperparameters')}
              className="flex items-center justify-between w-full text-left"
            >
              <h3 className="text-sm font-medium text-text-primary">Hyperparameters</h3>
              <Icon 
                name={expandedSections.hyperparameters ? 'ChevronUp' : 'ChevronDown'} 
                size={16} 
                className="text-text-secondary"
              />
            </button>
            
            {expandedSections.hyperparameters && (
              <div className="space-y-4">
                {getHyperparameterFields().map((field) => (
                  <Input
                    key={field.key}
                    label={field.label}
                    type={field.type}
                    value={hyperparameters[field.key] || field.default}
                    onChange={(e) => onHyperparameterChange(field.key, e.target.value)}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    className="mb-2"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Train Model Button */}
        <div className="pt-4 border-t border-border">
          <Button
            variant="default"
            fullWidth
            loading={isTraining}
            disabled={!selectedAlgorithm || selectedFeatures.length === 0}
            onClick={onTrainModel}
            iconName="Play"
            iconPosition="left"
          >
            {isTraining ? 'Training Model...' : 'Train Model'}
          </Button>
          
          {selectedFeatures.length === 0 && (
            <p className="text-xs text-error mt-2">
              Please select at least one feature to train the model
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModelConfigPanel;