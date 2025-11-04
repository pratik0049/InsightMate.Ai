import React, { useState, useEffect } from 'react';
import Icon from '../AppIcon';

const NotificationBanner = ({ 
  type = 'info', 
  title = '', 
  message = '', 
  isVisible = false,
  onClose,
  autoClose = true,
  autoCloseDelay = 5000,
  className = ''
}) => {
  const [show, setShow] = useState(isVisible);

  useEffect(() => {
    setShow(isVisible);
  }, [isVisible]);

  useEffect(() => {
    if (show && autoClose) {
      const timer = setTimeout(() => {
        handleClose();
      }, autoCloseDelay);

      return () => clearTimeout(timer);
    }
  }, [show, autoClose, autoCloseDelay]);

  const handleClose = () => {
    setShow(false);
    if (onClose) {
      setTimeout(onClose, 150); // Wait for animation to complete
    }
  };

  const getTypeConfig = () => {
    const configs = {
      success: {
        bgColor: 'bg-emerald-900/30',
        borderColor: 'border-emerald-600/40',
        textColor: 'text-emerald-400',
        icon: 'CheckCircle'
      },
      error: {
        bgColor: 'bg-rose-900/30',
        borderColor: 'border-rose-600/40',
        textColor: 'text-rose-400',
        icon: 'XCircle'
      },
      warning: {
        bgColor: 'bg-amber-900/30',
        borderColor: 'border-amber-600/40',
        textColor: 'text-amber-400',
        icon: 'AlertTriangle'
      },
      info: {
        bgColor: 'bg-cyan-900/30',
        borderColor: 'border-cyan-600/40',
        textColor: 'text-cyan-400',
        icon: 'Info'
      }
    };
    return configs[type] || configs.info;
  };

  const config = getTypeConfig();

  if (!show) return null;

  return (
    <div className={`
      fixed top-20 left-1/2 transform -translate-x-1/2 z-[1050] w-full max-w-md mx-auto
      animate-slide-in ${className}
    `}>
      <div className={`
        flex items-start space-x-3 p-4 rounded-lg border shadow-card
        ${config.bgColor} ${config.borderColor}
      `}>
        <Icon 
          name={config.icon} 
          size={20} 
          className={`flex-shrink-0 mt-0.5 ${config.textColor}`}
        />
        
        <div className="flex-1 min-w-0">
          {title && (
            <h4 className={`text-sm font-semibold ${config.textColor} mb-1`}>
              {title}
            </h4>
          )}
          {message && (
            <p className="text-sm text-slate-200">
              {message}
            </p>
          )}
        </div>

        <button
          onClick={handleClose}
          className="flex-shrink-0 p-1 rounded-md hover:bg-slate-700/40 transition-smooth"
        >
          <Icon name="X" size={16} className="text-slate-400 hover:text-slate-200" />
        </button>
      </div>
    </div>
  );
};

export default NotificationBanner;