import React from 'react';
import Icon from '../../../components/AppIcon';

const WorkflowProgress = ({ currentStep, isTraining, trainingProgress }) => {
  const steps = [
    { id: 'configure', label: 'Configure', icon: 'Settings', description: 'Set up model parameters' },
    { id: 'train', label: 'Train', icon: 'Play', description: 'Train the model' },
    { id: 'evaluate', label: 'Evaluate', icon: 'BarChart3', description: 'Review performance' },
    { id: 'explain', label: 'Explain', icon: 'Brain', description: 'Understand predictions' },
    { id: 'deploy', label: 'Deploy', icon: 'Rocket', description: 'Export model' }
  ];

  const getStepStatus = (stepId, index) => {
    const currentIndex = steps.findIndex(step => step.id === currentStep);
    
    if (index < currentIndex) return 'completed';
    if (index === currentIndex) return 'active';
    return 'pending';
  };

  const getStepClasses = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-success text-white border-success';
      case 'active':
        return 'bg-primary text-white border-primary';
      case 'pending':
        return 'bg-muted text-text-secondary border-border';
      default:
        return 'bg-muted text-text-secondary border-border';
    }
  };

  const getConnectorClasses = (status) => {
    return status === 'completed' ? 'bg-success' : 'bg-border';
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-surface border-b border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-text-primary">Model Building Workflow</h2>
        
        {isTraining && (
          <div className="flex items-center space-x-3 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              <span className="text-primary font-medium">Training in Progress</span>
            </div>
            <span className="text-text-secondary">
              ETA: {formatTime(trainingProgress?.estimatedTime || 120)}
            </span>
          </div>
        )}
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between relative">
        {steps.map((step, index) => {
          const status = getStepStatus(step.id, index);
          const isLast = index === steps.length - 1;

          return (
            <div key={step.id} className="flex flex-col items-center relative">
              {/* Step Circle */}
              <div className={`
                relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 transition-smooth
                ${getStepClasses(status)}
              `}>
                {status === 'completed' ? (
                  <Icon name="Check" size={20} />
                ) : status === 'active' && isTraining ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Icon name={step.icon} size={20} />
                )}
              </div>

              {/* Step Label */}
              <div className="mt-3 text-center">
                <div className={`text-sm font-medium ${
                  status === 'active' ? 'text-primary' : 
                  status === 'completed'? 'text-success' : 'text-text-secondary'
                }`}>
                  {step.label}
                </div>
                <div className="text-xs text-text-secondary mt-1 max-w-20">
                  {step.description}
                </div>
              </div>

              {/* Connector Line */}
              {!isLast && (
                <div className={`
                  absolute top-6 left-12 w-full h-0.5 transition-smooth
                  ${getConnectorClasses(status)}
                `} 
                style={{ 
                  width: 'calc(100vw / 5 - 48px)',
                  transform: 'translateX(0px)'
                }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Training Progress Bar */}
      {isTraining && trainingProgress && (
        <div className="mt-6 bg-muted rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-text-primary">Training Progress</span>
            <span className="text-sm text-text-secondary">
              {trainingProgress.progress || 45}%
            </span>
          </div>
          
          <div className="w-full bg-background rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300 ease-out rounded-full"
              style={{ width: `${trainingProgress.progress || 45}%` }}
            />
          </div>
          
          <div className="flex items-center justify-between mt-2 text-xs text-text-secondary">
            <span>Epoch {trainingProgress.currentEpoch || 5}/10</span>
            <span>Batch {trainingProgress.currentBatch || 128}/256</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowProgress;