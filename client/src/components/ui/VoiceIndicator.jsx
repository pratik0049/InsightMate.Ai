import React, { useState, useEffect } from 'react';
import Icon from '../AppIcon';

const VoiceIndicator = ({ 
  isRecording = false, 
  isProcessing = false, 
  isPlaying = false,
  onStartRecording,
  onStopRecording,
  onStopPlayback,
  className = ''
}) => {
  const [recordingDuration, setRecordingDuration] = useState(0);

  useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = () => {
    if (isRecording) return 'text-error';
    if (isProcessing) return 'text-warning';
    if (isPlaying) return 'text-primary';
    return 'text-text-secondary';
  };

  const getStatusText = () => {
    if (isRecording) return 'Recording...';
    if (isProcessing) return 'Processing...';
    if (isPlaying) return 'Playing';
    return 'Ready';
  };

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      {/* Voice Control Button */}
      <button
        onClick={isRecording ? onStopRecording : onStartRecording}
        disabled={isProcessing}
        className={`
          flex items-center justify-center w-12 h-12 rounded-full transition-smooth
          ${isRecording 
            ? 'bg-error text-white hover:bg-error/90' :'bg-primary text-white hover:bg-primary/90'
          }
          ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'hover-scale'}
        `}
      >
        {isProcessing ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <Icon 
            name={isRecording ? 'Square' : 'Mic'} 
            size={20} 
          />
        )}
      </button>

      {/* Status Display */}
      <div className="flex flex-col">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            isRecording ? 'bg-error animate-pulse' : isProcessing ?'bg-warning animate-pulse': isPlaying ?'bg-primary animate-pulse': 'bg-muted'
          }`} />
          <span className={`text-sm font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
        
        {isRecording && (
          <span className="text-xs text-text-secondary mt-1">
            {formatDuration(recordingDuration)}
          </span>
        )}
      </div>

      {/* Stop Playback Button */}
      {isPlaying && (
        <button
          onClick={onStopPlayback}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-muted hover:bg-accent/10 transition-smooth"
        >
          <Icon name="Square" size={14} />
        </button>
      )}

      {/* Visual Waveform Animation */}
      {isRecording && (
        <div className="flex items-center space-x-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="w-1 bg-error rounded-full animate-pulse"
              style={{
                height: `${Math.random() * 16 + 8}px`,
                animationDelay: `${i * 100}ms`,
                animationDuration: '600ms'
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default VoiceIndicator;