import React from 'react';
import Icon from '../../../components/AppIcon';
import ProgressIndicator from '../../../components/ui/ProgressIndicator';

const GenerationProgress = ({ 
  isVisible, 
  progress, 
  currentStep, 
  onCancel 
}) => {
  const steps = [
    { id: 'preparing', label: 'Preparing content', icon: 'FileText' },
    { id: 'processing', label: 'Processing data', icon: 'Cpu' },
    { id: 'generating', label: 'Generating visualizations', icon: 'BarChart3' },
    { id: 'formatting', label: 'Formatting document', icon: 'Layout' },
    { id: 'finalizing', label: 'Finalizing PDF', icon: 'Download' }
  ];

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[1000]">
      <div className="bg-black rounded-lg border border-slate-800 shadow-modal p-6 w-full max-w-md mx-4 text-white">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Icon name="FileText" size={24} className="text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">
            Generating Report
          </h3>
          <p className="text-sm text-slate-400">
            Please wait while we create your professional report...
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <ProgressIndicator
            value={progress}
            max={100}
            showPercentage={true}
            variant="default"
            className="mb-4"
          />
        </div>

        {/* Steps */}
        <div className="space-y-3 mb-6">
          {steps.map((step, index) => {
            const isActive = step.id === currentStep;
            const isCompleted = steps.findIndex(s => s.id === currentStep) > index;
            
            return (
              <div
                key={step.id}
                className={`
                  flex items-center space-x-3 p-2 rounded-lg transition-smooth
                  ${isActive ? 'bg-primary/20' : ''}
                `}
              >
                <div className={`
                  w-6 h-6 rounded-full flex items-center justify-center
                  ${isCompleted 
                    ? 'bg-success text-white' 
                    : isActive 
                      ? 'bg-primary text-white' :'bg-black/70 text-slate-400 border border-slate-700'
                  }
                `}>
                  {isCompleted ? (
                    <Icon name="Check" size={14} />
                  ) : (
                    <Icon name={step.icon} size={14} />
                  )}
                </div>
                <span className={`
                  text-sm
                  ${isActive 
                    ? 'text-primary font-medium' 
                    : isCompleted 
                      ? 'text-success' :'text-slate-400'
                  }
                `}>
                  {step.label}
                </span>
                {isActive && (
                  <div className="ml-auto">
                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Cancel Button */}
        <div className="flex justify-center">
          <button
            onClick={onCancel}
            className="text-sm text-slate-400 hover:text-white transition-smooth"
          >
            Cancel Generation
          </button>
        </div>
      </div>
    </div>
  );
};

export default GenerationProgress;