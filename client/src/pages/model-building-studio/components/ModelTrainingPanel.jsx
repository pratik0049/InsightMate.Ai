import React from 'react';
import Icon from '../../../components/AppIcon';
import ProgressIndicator from '../../../components/ui/ProgressIndicator';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ModelTrainingPanel = ({ 
  trainingProgress, 
  isTraining, 
  modelMetrics, 
  trainingHistory,
  confusionMatrix 
}) => {
  const accuracyData = [
    { epoch: 1, training: 0.65, validation: 0.62 },
    { epoch: 2, training: 0.72, validation: 0.68 },
    { epoch: 3, training: 0.78, validation: 0.74 },
    { epoch: 4, training: 0.83, validation: 0.79 },
    { epoch: 5, training: 0.87, validation: 0.82 },
    { epoch: 6, training: 0.89, validation: 0.84 },
    { epoch: 7, training: 0.91, validation: 0.85 },
    { epoch: 8, training: 0.92, validation: 0.86 }
  ];

  const lossData = [
    { epoch: 1, training: 0.85, validation: 0.88 },
    { epoch: 2, training: 0.72, validation: 0.76 },
    { epoch: 3, training: 0.61, validation: 0.67 },
    { epoch: 4, training: 0.52, validation: 0.59 },
    { epoch: 5, training: 0.45, validation: 0.53 },
    { epoch: 6, training: 0.39, validation: 0.48 },
    { epoch: 7, training: 0.35, validation: 0.44 },
    { epoch: 8, training: 0.32, validation: 0.42 }
  ];

  const mockConfusionMatrix = [
    { actual: 'Class A', predicted: 'Class A', value: 85 },
    { actual: 'Class A', predicted: 'Class B', value: 12 },
    { actual: 'Class A', predicted: 'Class C', value: 3 },
    { actual: 'Class B', predicted: 'Class A', value: 8 },
    { actual: 'Class B', predicted: 'Class B', value: 92 },
    { actual: 'Class B', predicted: 'Class C', value: 5 },
    { actual: 'Class C', predicted: 'Class A', value: 2 },
    { actual: 'Class C', predicted: 'Class B', value: 7 },
    { actual: 'Class C', predicted: 'Class C', value: 88 }
  ];

  const getStatusColor = (value, threshold = 0.8) => {
    if (value >= threshold) return 'text-success';
    if (value >= threshold - 0.1) return 'text-warning';
    return 'text-error';
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-full bg-surface overflow-y-auto">
      <div className="p-6 border-b border-border">
        <h2 className="text-lg font-semibold text-text-primary flex items-center">
          <Icon name="Activity" size={20} className="mr-2" />
          Training Progress & Metrics
        </h2>
      </div>

      <div className="p-6 space-y-6">
        {/* Training Status */}
        {isTraining && (
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                <span className="text-sm font-medium text-primary">Training in Progress</span>
              </div>
              <span className="text-xs text-text-secondary">
                ETA: {formatTime(trainingProgress.estimatedTime || 120)}
              </span>
            </div>
            
            <ProgressIndicator
              value={trainingProgress.progress || 45}
              max={100}
              label="Overall Progress"
              variant="default"
              className="mb-3"
            />
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-text-secondary">Current Epoch:</span>
                <span className="ml-2 font-medium text-text-primary">
                  {trainingProgress.currentEpoch || 5}/10
                </span>
              </div>
              <div>
                <span className="text-text-secondary">Batch:</span>
                <span className="ml-2 font-medium text-text-primary">
                  {trainingProgress.currentBatch || 128}/256
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Performance Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-primary">Accuracy</span>
              <Icon name="Target" size={16} className="text-success" />
            </div>
            <div className="text-2xl font-bold text-success">86.4%</div>
            <div className="text-xs text-text-secondary mt-1">
              +2.3% from last run
            </div>
          </div>

          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-primary">F1 Score</span>
              <Icon name="Award" size={16} className="text-primary" />
            </div>
            <div className="text-2xl font-bold text-primary">0.847</div>
            <div className="text-xs text-text-secondary mt-1">
              Balanced performance
            </div>
          </div>

          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-primary">Precision</span>
              <Icon name="Crosshair" size={16} className="text-warning" />
            </div>
            <div className="text-2xl font-bold text-warning">0.823</div>
            <div className="text-xs text-text-secondary mt-1">
              Low false positives
            </div>
          </div>

          <div className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-primary">Recall</span>
              <Icon name="Search" size={16} className="text-secondary" />
            </div>
            <div className="text-2xl font-bold text-secondary">0.871</div>
            <div className="text-xs text-text-secondary mt-1">
              Good detection rate
            </div>
          </div>
        </div>

        {/* Training History Charts */}
        <div className="space-y-6">
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center">
              <Icon name="TrendingUp" size={16} className="mr-2" />
              Accuracy Over Time
            </h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={accuracyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="epoch" 
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="#6B7280"
                    fontSize={12}
                    domain={[0.5, 1]}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="training" 
                    stroke="#005AE0" 
                    strokeWidth={2}
                    name="Training"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="validation" 
                    stroke="#F9A826" 
                    strokeWidth={2}
                    name="Validation"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center">
              <Icon name="TrendingDown" size={16} className="mr-2" />
              Loss Over Time
            </h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lossData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="epoch" 
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="training" 
                    stroke="#EF4444" 
                    strokeWidth={2}
                    name="Training Loss"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="validation" 
                    stroke="#F59E0B" 
                    strokeWidth={2}
                    name="Validation Loss"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Model Summary */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="text-sm font-medium text-text-primary mb-4 flex items-center">
            <Icon name="FileText" size={16} className="mr-2" />
            Model Summary
          </h3>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-text-secondary">Algorithm:</span>
                <span className="font-medium text-text-primary">Random Forest</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Features:</span>
                <span className="font-medium text-text-primary">6 selected</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Training Time:</span>
                <span className="font-medium text-text-primary">2m 34s</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-text-secondary">Dataset Size:</span>
                <span className="font-medium text-text-primary">10,247 samples</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Train/Val Split:</span>
                <span className="font-medium text-text-primary">80/20</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Cross Validation:</span>
                <span className="font-medium text-text-primary">5-fold</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelTrainingPanel;