import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const ContextualHelpResources = () => {
  const [activeCategory, setActiveCategory] = useState('getting-started');

  const helpCategories = {
    'getting-started': {
      title: 'Getting Started',
      icon: 'PlayCircle',
      resources: [
        {
          title: 'Quick Start Guide',
          description: 'Learn the basics in 5 minutes',
          type: 'guide',
          duration: '5 min read',
          icon: 'BookOpen'
        },
        {
          title: 'Upload Your First File',
          description: 'Step-by-step file upload tutorial',
          type: 'video',
          duration: '3 min watch',
          icon: 'Play'
        },
        {
          title: 'Data Format Requirements',
          description: 'Supported formats and best practices',
          type: 'article',
          duration: '2 min read',
          icon: 'FileText'
        }
      ]
    },
    'data-analysis': {
      title: 'Data Analysis',
      icon: 'BarChart3',
      resources: [
        {
          title: 'Natural Language Queries',
          description: 'How to ask questions about your data',
          type: 'guide',
          duration: '4 min read',
          icon: 'MessageSquare'
        },
        {
          title: 'Chart Types & Visualizations',
          description: 'Understanding different chart options',
          type: 'article',
          duration: '6 min read',
          icon: 'PieChart'
        },
        {
          title: 'Advanced Analytics Features',
          description: 'Statistical analysis and insights',
          type: 'video',
          duration: '8 min watch',
          icon: 'TrendingUp'
        }
      ]
    },
    'troubleshooting': {
      title: 'Troubleshooting',
      icon: 'HelpCircle',
      resources: [
        {
          title: 'Common Upload Issues',
          description: 'Fixing file format and size problems',
          type: 'faq',
          duration: '3 min read',
          icon: 'AlertCircle'
        },
        {
          title: 'Data Quality Problems',
          description: 'Handling missing or invalid data',
          type: 'guide',
          duration: '5 min read',
          icon: 'Shield'
        },
        {
          title: 'Performance Optimization',
          description: 'Tips for large datasets',
          type: 'article',
          duration: '4 min read',
          icon: 'Zap'
        }
      ]
    }
  };

  const getTypeIcon = (type) => {
    const icons = {
      guide: 'BookOpen',
      video: 'Play',
      article: 'FileText',
      faq: 'HelpCircle'
    };
    return icons[type] || 'FileText';
  };

  const getTypeColor = (type) => {
    const colors = {
      guide: 'text-primary',
      video: 'text-error',
      article: 'text-success',
      faq: 'text-warning'
    };
    return colors[type] || 'text-text-secondary';
  };

  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-text-primary">Help & Resources</h3>
        <Button variant="ghost" size="sm" iconName="ExternalLink">
          View All
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex space-x-1 mb-6 bg-muted rounded-lg p-1">
        {Object.entries(helpCategories).map(([key, category]) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={`
              flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200
              ${activeCategory === key 
                ? 'bg-surface text-primary shadow-sm' 
                : 'text-text-secondary hover:text-text-primary'
              }
            `}
          >
            <Icon name={category.icon} size={16} />
            <span className="hidden sm:inline">{category.title}</span>
          </button>
        ))}
      </div>

      {/* Resources List */}
      <div className="space-y-3">
        {helpCategories[activeCategory].resources.map((resource, index) => (
          <div
            key={index}
            className="flex items-start space-x-3 p-3 rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 cursor-pointer group"
          >
            <div className={`w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 ${getTypeColor(resource.type)}`}>
              <Icon name={getTypeIcon(resource.type)} size={16} />
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-text-primary group-hover:text-primary transition-colors">
                {resource.title}
              </h4>
              <p className="text-xs text-text-secondary mt-1 line-clamp-2">
                {resource.description}
              </p>
              <div className="flex items-center space-x-2 mt-2">
                <span className="text-xs text-text-secondary">
                  {resource.duration}
                </span>
                <div className={`w-1 h-1 rounded-full bg-text-secondary`} />
                <span className={`text-xs capitalize ${getTypeColor(resource.type)}`}>
                  {resource.type}
                </span>
              </div>
            </div>

            <Icon 
              name="ChevronRight" 
              size={16} 
              className="text-text-secondary group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100" 
            />
          </div>
        ))}
      </div>

      {/* Contact Support */}
      <div className="mt-6 pt-6 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium text-text-primary">Need more help?</h4>
            <p className="text-xs text-text-secondary">Get in touch with our support team</p>
          </div>
          <Button variant="outline" size="sm" iconName="MessageCircle">
            Contact
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ContextualHelpResources;