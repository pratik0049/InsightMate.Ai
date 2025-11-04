import React, { useState, useEffect } from 'react';
import { Responsive, WidthProvider } from 'react-grid-layout';
import VisualizationCard from './VisualizationCard';
import { motion, AnimatePresence } from 'framer-motion';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import './VisualizationGrid.css';

const ResponsiveGridLayout = WidthProvider(Responsive);

// Generate perfect grid layout - no overlapping
const generatePerfectLayout = (visuals) => {
  if (!Array.isArray(visuals) || visuals.length === 0) {
    return [];
  }

  const layouts = [];
  const GRID_COLS = 12;
  
  // Calculate optimal grid based on count
  let colsPerChart, rowsPerChart;
  
  if (visuals.length === 1) {
    colsPerChart = 12; rowsPerChart = 8;
  } else if (visuals.length === 2) {
    colsPerChart = 6; rowsPerChart = 6;
  } else if (visuals.length === 3) {
    colsPerChart = 4; rowsPerChart = 6;
  } else if (visuals.length === 4) {
    colsPerChart = 6; rowsPerChart = 4;
  } else if (visuals.length <= 6) {
    colsPerChart = 4; rowsPerChart = 4;
  } else if (visuals.length <= 9) {
    colsPerChart = 4; rowsPerChart = 3;
  } else {
    colsPerChart = 3; rowsPerChart = 3;
  }

  // Calculate how many charts fit per row
  const chartsPerRow = Math.floor(GRID_COLS / colsPerChart);
  
  visuals.forEach((visual, index) => {
    if (!visual?.id) return;

    const row = Math.floor(index / chartsPerRow);
    const col = index % chartsPerRow;
    
    // Adjust size based on chart type
    let w = colsPerChart;
    let h = rowsPerChart;
    
    switch (visual.type) {
      case 'card':
        w = Math.min(3, colsPerChart);
        h = Math.min(2, rowsPerChart);
        break;
      case 'pie':
        w = Math.min(6, colsPerChart);
        h = Math.min(6, rowsPerChart);
        break;
      case 'bar':
        w = Math.min(6, colsPerChart);
        h = Math.min(4, rowsPerChart);
        break;
      case 'line':
      case 'area':
        w = Math.min(6, colsPerChart);
        h = Math.min(4, rowsPerChart);
        break;
    }

    layouts.push({
      i: visual.id.toString(),
      x: col * colsPerChart,
      y: row * rowsPerChart,
      w: w,
      h: h,
      minW: 2,
      maxW: 12,
      minH: 2,
      maxH: 10
    });
  });

  return layouts;
};

const VisualizationGrid = ({ visuals = [], layout: providedLayout, onLayoutChange, onUpdateVisual, onRemoveVisual, onSelectVisual, selectedVisualId }) => {
  const [mounted, setMounted] = useState(false);
  const [resizing, setResizing] = useState(null);
  const [layout, setLayout] = useState([]);

  // Initialize layout
  useEffect(() => {
    setMounted(true);
    if (providedLayout && providedLayout.length > 0) {
      setLayout(providedLayout);
    } else if (visuals.length > 0) {
      const newLayout = generatePerfectLayout(visuals);
      setLayout(newLayout);
      if (onLayoutChange) onLayoutChange(newLayout);
    }
  }, []);

  // Update layout when visuals change
  useEffect(() => {
    if (!mounted || visuals.length === 0) return;

    const currentIds = new Set(layout.map(l => l.i));
    const visualIds = new Set(visuals.map(v => v.id.toString()));
    
    // Check if we need to regenerate (new charts added/removed)
    const needsRegenerate = 
      currentIds.size !== visualIds.size ||
      [...visualIds].some(id => !currentIds.has(id)) ||
      [...currentIds].some(id => !visualIds.has(id));

    if (needsRegenerate) {
      const newLayout = generatePerfectLayout(visuals);
      setLayout(newLayout);
      if (onLayoutChange) onLayoutChange(newLayout);
    }
  }, [visuals.length, mounted]);

  const handleLayoutChange = (newLayout) => {
    if (!resizing && newLayout && newLayout.length > 0) {
      setLayout(newLayout);
      if (onLayoutChange) onLayoutChange(newLayout);
    }
  };

  const handleDragStop = (newLayout) => {
    setLayout(newLayout);
    if (onLayoutChange) onLayoutChange(newLayout);
  };

  const handleResizeStart = (layout, oldItem, newItem, placeholder, e, element) => {
    setResizing(newItem.i);
    element.style.zIndex = '1000';
    
    const sizeIndicator = document.createElement('div');
    sizeIndicator.className = 'resize-indicator';
    sizeIndicator.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(59, 130, 246, 0.9);
      color: white;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 700;
      pointer-events: none;
      z-index: 10001;
      white-space: nowrap;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    sizeIndicator.textContent = `${newItem.w} × ${newItem.h}`;
    element.appendChild(sizeIndicator);
  };

  const handleResize = (layout, oldItem, newItem, placeholder, e, element) => {
    const indicator = element.querySelector('.resize-indicator');
    if (indicator) {
      indicator.textContent = `${newItem.w} × ${newItem.h}`;
    }
  };

  const handleResizeStop = (newLayout, oldItem, newItem, placeholder, e, element) => {
    element.style.zIndex = '';
    
    const indicator = element.querySelector('.resize-indicator');
    if (indicator) {
      indicator.style.opacity = '0';
      setTimeout(() => indicator.remove(), 200);
    }
    
    setResizing(null);
    setLayout(newLayout);
    if (onLayoutChange) onLayoutChange(newLayout);
  };

  if (!mounted || visuals.length === 0) {
    return (
      <div className="bg-gray-900 p-4 rounded-lg min-h-screen">
        <h2 className="text-xl font-semibold text-white mb-6">Dashboard</h2>
        <div className="text-gray-400 text-center py-12">
          No visualizations to display
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 p-4 rounded-lg min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-white">Dashboard</h2>
        <div className="text-sm text-gray-400 bg-gray-800 px-3 py-1 rounded">
          {visuals.length} chart{visuals.length !== 1 ? 's' : ''}
        </div>
      </div>
      
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <ResponsiveGridLayout
            className="layout"
            layouts={{ lg: layout }}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480 }}
            cols={{ lg: 12, md: 10, sm: 6, xs: 4 }}
            rowHeight={100}
            width={1200}
            containerPadding={[16, 16]}
            margin={[16, 16]}
            onLayoutChange={handleLayoutChange}
            onDragStop={handleDragStop}
            onResizeStart={handleResizeStart}
            onResize={handleResize}
            onResizeStop={handleResizeStop}
            isDraggable={true}
            isResizable={true}
            useCSSTransforms={true}
            compactType="vertical"
            preventCollision={false}
            resizeHandles={['se', 'sw', 'ne', 'nw']}
            draggableHandle=".drag-handle"
            draggableCancel=".no-drag"
          >
            {visuals.map(visual => {
              if (!visual?.id) return null;
              const visualId = visual.id.toString();
              const layoutItem = layout.find(l => l.i === visualId);
              
              return (
                <div 
                  key={visualId}
                  data-grid={layoutItem}
                  className="visualization-item"
                  onClick={() => onSelectVisual?.(visual)}
                  style={{
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, rgba(31, 41, 55, 0.8), rgba(17, 24, 39, 0.8))',
                    borderRadius: '12px',
                    boxShadow: selectedVisualId === visual.id 
                      ? '0 8px 16px rgba(0, 0, 0, 0.3), 0 0 24px rgba(34, 197, 94, 0.4)' 
                      : '0 8px 16px rgba(0, 0, 0, 0.3), 0 0 20px rgba(59, 130, 246, 0.1)',
                    border: selectedVisualId === visual.id 
                      ? '2px solid rgba(34, 197, 94, 0.6)' 
                      : '1px solid rgba(75, 85, 99, 0.5)',
                    backdropFilter: 'blur(4px)',
                    cursor: 'pointer',
                    transition: 'all 200ms ease',
                  }}
                >
                  <div 
                    className="drag-handle"
                    style={{
                      cursor: 'move',
                      padding: '12px',
                      background: 'linear-gradient(90deg, rgba(59, 130, 246, 0.15), rgba(34, 197, 94, 0.05))',
                      borderBottom: '1px solid rgba(75, 85, 99, 0.5)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ color: '#e5e7eb', fontSize: '13px', fontWeight: '600', letterSpacing: '0.5px' }}>
                      {visual.title || visual.type?.toUpperCase() || 'CHART'}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#6b7280', fontSize: '10px' }}>⋮⋮</span>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onRemoveVisual && onRemoveVisual(visual.id); }}
                        aria-label="Remove chart"
                        title="Remove chart"
                        className="no-drag"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.15))',
                          color: '#fca5a5',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          cursor: 'pointer',
                          fontSize: '18px',
                          lineHeight: '1',
                          transform: 'translateZ(0)',
                          transition: 'all 200ms ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(239, 68, 68, 0.4), rgba(220, 38, 38, 0.3))';
                          e.currentTarget.style.boxShadow = '0 0 12px rgba(239, 68, 68, 0.3)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.15))';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div style={{ 
                    height: 'calc(100% - 44px)',
                    overflow: 'auto',
                    padding: '12px'
                  }}>
                    <VisualizationCard 
                      visual={visual}
                      onUpdate={updates => onUpdateVisual?.(visual.id, updates)}
                    />
                  </div>
                </div>
              );
            })}
          </ResponsiveGridLayout>
        </motion.div>
      </AnimatePresence>

      <style jsx>{`
        .layout {
          background: transparent;
        }
        .react-grid-item {
          transition: all 200ms ease;
          transition-property: left, top, width, height;
        }
        .react-grid-item.resizing {
          transition: none;
          z-index: 1000;
          opacity: 0.9;
        }
        .react-grid-item.react-draggable-dragging {
          transition: none;
          z-index: 1000;
          opacity: 0.8;
        }
        .react-grid-item > .react-resizable-handle {
          position: absolute;
          width: 20px;
          height: 20px;
          background-color: rgba(59, 130, 246, 0.3);
          border: 2px solid rgba(59, 130, 246, 0.6);
        }
        .react-grid-item > .react-resizable-handle::after {
          content: "";
          position: absolute;
          right: 3px;
          bottom: 3px;
          width: 5px;
          height: 5px;
          border-right: 2px solid rgba(59, 130, 246, 0.9);
          border-bottom: 2px solid rgba(59, 130, 246, 0.9);
        }
        .react-grid-item:hover > .react-resizable-handle {
          background-color: rgba(59, 130, 246, 0.5);
        }
        .react-grid-placeholder {
          background: rgba(59, 130, 246, 0.2) !important;
          border: 2px dashed rgba(59, 130, 246, 0.5) !important;
          border-radius: 8px !important;
          transition: all 200ms ease !important;
        }
      `}</style>
    </div>
  );
};

export default VisualizationGrid;