import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const GettingStartedGuide = () => {
  const [activeStep, setActiveStep] = useState(0);

  const workflowSteps = [
    {
      id: 1,
      title: "Upload Data",
      description: "Start by uploading your CSV or Excel file containing the data you want to analyze.",
      icon: "Upload",
      route: "/home-dashboard",
      color: "text-primary",
      bgColor: "bg-primary/10"
    },
    {
      id: 2,
      title: "Clean & Prepare",
      description: "Review and clean your data with AI-powered suggestions for better analysis results.",
      icon: "Sparkles",
      route: "/data-cleaning-interface",
      color: "text-secondary",
      bgColor: "bg-secondary/10"
    },
    {
      id: 3,
      title: "Explore Dashboard",
      description: "Ask questions in natural language and get instant visualizations and insights.",
      icon: "BarChart3",
      route: "/analytics-dashboard",
      color: "text-success",
      bgColor: "bg-success/10"
    },
    {
      id: 4,
      title: "Build Models",
      description: "Create machine learning models with automated feature selection and validation.",
      icon: "Brain",
      route: "/model-building-studio",
      color: "text-warning",
      bgColor: "bg-warning/10"
    },
    {
      id: 5,
      title: "AI Q&A",
      description: "Get detailed answers about your data through conversational AI interface.",
      icon: "MessageCircle",
      route: "/ai-q-a-interface",
      color: "text-error",
      bgColor: "bg-error/10"
    },
    {
      id: 6,
      title: "Generate Reports",
      description: "Create comprehensive PDF reports with insights, charts, and recommendations.",
      icon: "FileText",
      route: "/report-generator",
      color: "text-accent",
      bgColor: "bg-accent/10"
    }
  ];

  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-text-primary">Getting Started</h3>
        <div className="flex items-center space-x-2">
          <div className="text-xs text-text-secondary">
            Step {activeStep + 1} of {workflowSteps.length}
          </div>
          <div className="w-16 h-1 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${((activeStep + 1) / workflowSteps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Current Step Display */}
      <div className="mb-6">
        <div className={`
          w-16 h-16 rounded-xl flex items-center justify-center mb-4
          ${workflowSteps[activeStep].bgColor}
        `}>
          <Icon 
            name={workflowSteps[activeStep].icon} 
            size={24} 
            className={workflowSteps[activeStep].color}
          />
        </div>
        
        <h4 className="text-xl font-semibold text-text-primary mb-2">
          {workflowSteps[activeStep].title}
        </h4>
        
        <p className="text-text-secondary mb-4">
          {workflowSteps[activeStep].description}
        </p>

        <div className="flex items-center space-x-3">
          <Link to={workflowSteps[activeStep].route}>
            <Button variant="default" size="sm" iconName="ArrowRight" iconPosition="right">
              Get Started
            </Button>
          </Link>
          
          {activeStep < workflowSteps.length - 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveStep(activeStep + 1)}
              iconName="ChevronRight"
              iconPosition="right"
            >
              Next Step
            </Button>
          )}
        </div>
      </div>

      {/* Step Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {workflowSteps.map((step, index) => (
          <button
            key={step.id}
            onClick={() => setActiveStep(index)}
            className={`
              p-3 rounded-lg border text-left transition-all duration-200 hover:border-primary/30
              ${index === activeStep 
                ? 'border-primary/30 bg-primary/5' :'border-border hover:bg-muted/50'
              }
            `}
          >
            <div className="flex items-center space-x-2 mb-1">
              <Icon 
                name={step.icon} 
                size={16} 
                className={index === activeStep ? 'text-primary' : 'text-text-secondary'}
              />
              <span className={`
                text-sm font-medium
                ${index === activeStep ? 'text-primary' : 'text-text-primary'}
              `}>
                {step.title}
              </span>
            </div>
            <div className="text-xs text-text-secondary line-clamp-2">
              {step.description}
            </div>
          </button>
        ))}
      </div>

      {/* Quick Tips */}
      <div className="mt-6 pt-6 border-t border-border">
        <div className="flex items-start space-x-3 p-4 bg-primary/5 rounded-lg">
          <Icon name="Lightbulb" size={20} className="text-primary flex-shrink-0 mt-0.5" />
          <div>
            <h5 className="text-sm font-medium text-text-primary mb-1">Pro Tip</h5>
            <p className="text-sm text-text-secondary">
              Start with clean, well-structured data for the best AI insights. Our cleaning tool can help identify and fix common data issues automatically.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GettingStartedGuide;