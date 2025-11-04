import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import Header from '../../components/ui/Header';
import ModelConfigPanel from './components/ModelConfigPanel';
import ModelTrainingPanel from './components/ModelTrainingPanel';
import ModelExplanationPanel from './components/ModelExplanationPanel';
import WorkflowProgress from './components/WorkflowProgress';

const ModelBuildingStudio = () => {
  const [currentStep, setCurrentStep] = useState('configure');
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState(['income', 'performance', 'experience']);
  const [hyperparameters, setHyperparameters] = useState({});
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState({
    progress: 0,
    currentEpoch: 0,
    currentBatch: 0,
    estimatedTime: 0
  });
  const [modelMetrics, setModelMetrics] = useState(null);
  const [activePanel, setActivePanel] = useState('config'); // For mobile tabs

  // Simulate training progress
  useEffect(() => {
    let interval;
    if (isTraining) {
      interval = setInterval(() => {
        setTrainingProgress(prev => {
          const newProgress = Math.min(prev.progress + Math.random() * 5, 100);
          const newEpoch = Math.floor((newProgress / 100) * 10) + 1;
          const newBatch = Math.floor(((newProgress % 10) / 10) * 256) + 1;
          const estimatedTime = Math.max(120 - (newProgress * 1.2), 0);

          if (newProgress >= 100) {
            setIsTraining(false);
            setCurrentStep('evaluate');
            setModelMetrics({
              accuracy: 0.864,
              f1Score: 0.847,
              precision: 0.823,
              recall: 0.871
            });
          }

          return {
            progress: newProgress,
            currentEpoch: newEpoch,
            currentBatch: newBatch,
            estimatedTime: Math.floor(estimatedTime)
          };
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTraining]);

  const handleAlgorithmChange = (algorithm) => {
    setSelectedAlgorithm(algorithm);
    setHyperparameters({});
  };

  const handleFeatureChange = (featureId, isSelected) => {
    setSelectedFeatures(prev => 
      isSelected 
        ? [...prev, featureId]
        : prev.filter(id => id !== featureId)
    );
  };

  const handleHyperparameterChange = (key, value) => {
    setHyperparameters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleTrainModel = () => {
    setIsTraining(true);
    setCurrentStep('train');
    setTrainingProgress({
      progress: 0,
      currentEpoch: 1,
      currentBatch: 1,
      estimatedTime: 120
    });
  };

  const mobileTabItems = [
    { id: 'config', label: 'Config', icon: 'Settings' },
    { id: 'training', label: 'Training', icon: 'Activity' },
    { id: 'explanation', label: 'Explain', icon: 'Brain' }
  ];

  return (
    <>
      <Helmet>
        <title>Model Building Studio - InsightMate AI</title>
        <meta name="description" content="Create, train, and evaluate machine learning models with comprehensive performance metrics and interpretability features." />
      </Helmet>

      <div className="min-h-screen bg-background">
        <Header />
        
        <div className="pt-16">
          {/* Workflow Progress */}
          <WorkflowProgress 
            currentStep={currentStep}
            isTraining={isTraining}
            trainingProgress={trainingProgress}
          />

          {/* Mobile Tab Navigation */}
          <div className="lg:hidden bg-surface border-b border-border">
            <div className="flex">
              {mobileTabItems.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActivePanel(tab.id)}
                  className={`
                    flex-1 flex items-center justify-center space-x-2 py-3 text-sm font-medium transition-smooth
                    ${activePanel === tab.id
                      ? 'text-primary border-b-2 border-primary bg-primary/5' :'text-text-secondary hover:text-text-primary'
                    }
                  `}
                >
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex h-[calc(100vh-200px)]">
            {/* Desktop Layout */}
            <div className="hidden lg:flex w-full">
              {/* Left Panel - Configuration */}
              <div className="w-1/4 min-w-[320px]">
                <ModelConfigPanel
                  selectedAlgorithm={selectedAlgorithm}
                  onAlgorithmChange={handleAlgorithmChange}
                  selectedFeatures={selectedFeatures}
                  onFeatureChange={handleFeatureChange}
                  hyperparameters={hyperparameters}
                  onHyperparameterChange={handleHyperparameterChange}
                  onTrainModel={handleTrainModel}
                  isTraining={isTraining}
                />
              </div>

              {/* Center Panel - Training Progress */}
              <div className="w-1/2">
                <ModelTrainingPanel
                  trainingProgress={trainingProgress}
                  isTraining={isTraining}
                  modelMetrics={modelMetrics}
                />
              </div>

              {/* Right Panel - Explanations */}
              <div className="w-1/4 min-w-[320px]">
                <ModelExplanationPanel
                  selectedFeatures={selectedFeatures}
                  modelMetrics={modelMetrics}
                />
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="lg:hidden w-full">
              {activePanel === 'config' && (
                <ModelConfigPanel
                  selectedAlgorithm={selectedAlgorithm}
                  onAlgorithmChange={handleAlgorithmChange}
                  selectedFeatures={selectedFeatures}
                  onFeatureChange={handleFeatureChange}
                  hyperparameters={hyperparameters}
                  onHyperparameterChange={handleHyperparameterChange}
                  onTrainModel={handleTrainModel}
                  isTraining={isTraining}
                />
              )}

              {activePanel === 'training' && (
                <ModelTrainingPanel
                  trainingProgress={trainingProgress}
                  isTraining={isTraining}
                  modelMetrics={modelMetrics}
                />
              )}

              {activePanel === 'explanation' && (
                <ModelExplanationPanel
                  selectedFeatures={selectedFeatures}
                  modelMetrics={modelMetrics}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ModelBuildingStudio;