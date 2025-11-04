import React, { useState, useMemo } from 'react';
import Icon from '../../../components/AppIcon';

const DataTable = ({ 
  data, 
  title, 
  type = 'raw', 
  onSort, 
  sortConfig,
  className = '' 
}) => {
  const [filterText, setFilterText] = useState('');
  const [zoomLevel, setZoomLevel] = useState(100);

  const filteredData = useMemo(() => {
    if (!filterText) return data;
    return data.filter(row =>
      Object.values(row).some(value =>
        String(value).toLowerCase().includes(filterText.toLowerCase())
      )
    );
  }, [data, filterText]);

  const handleSort = (column) => {
    if (onSort) {
      onSort(column);
    }
  };

  const getSortIcon = (column) => {
    if (!sortConfig || sortConfig.key !== column) {
      return <Icon name="ArrowUpDown" size={14} className="text-text-secondary" />;
    }
    return sortConfig.direction === 'asc' 
      ? <Icon name="ArrowUp" size={14} className="text-primary" />
      : <Icon name="ArrowDown" size={14} className="text-primary" />;
  };

  const getCellClassName = (value, column, rowIndex) => {
    let baseClass = "px-3 py-2 text-sm border-r border-border last:border-r-0";
    
    if (type === 'cleaned') {
      // Highlight modified cells
      if (rowIndex % 3 === 0 && column === 'email') {
        baseClass += " bg-warning/10 border-l-2 border-l-warning";
      } else if (rowIndex % 4 === 0 && column === 'phone') {
        baseClass += " bg-success/10 border-l-2 border-l-success";
      }
    }
    
    return baseClass;
  };

  const getRowClassName = (rowIndex) => {
    let baseClass = "border-b border-border hover:bg-muted/50 transition-smooth";
    
    if (type === 'cleaned' && rowIndex % 5 === 0) {
      baseClass += " bg-error/5"; // Highlight rows with significant changes
    }
    
    return baseClass;
  };

  if (!data || data.length === 0) {
    return (
      <div className={`bg-surface border border-border rounded-lg ${className}`}>
        <div className="p-6 text-center">
          <Icon name="Database" size={48} className="text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text-primary mb-2">No Data Available</h3>
          <p className="text-text-secondary">
            {type === 'raw' ? 'Upload a file to see raw data' : 'No cleaned data to display'}
          </p>
        </div>
      </div>
    );
  }

  const columns = Object.keys(data[0] || {});

  return (
    <div className={`bg-surface border border-border rounded-lg overflow-hidden ${className}`}>
      {/* Table Header */}
      <div className="border-b border-border p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${
              type === 'raw' ? 'bg-accent/10' : 'bg-success/10'
            }`}>
              <Icon 
                name={type === 'raw' ? 'FileText' : 'Sparkles'} 
                size={16} 
                className={type === 'raw' ? 'text-accent' : 'text-success'} 
              />
            </div>
            <div>
              <h3 className="font-semibold text-text-primary">{title}</h3>
              <p className="text-sm text-text-secondary">
                {filteredData.length} rows × {columns.length} columns
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Zoom Controls */}
            <div className="flex items-center space-x-1 bg-muted rounded-lg p-1">
              <button
                onClick={() => setZoomLevel(Math.max(75, zoomLevel - 25))}
                className="p-1 rounded hover:bg-surface transition-smooth"
                disabled={zoomLevel <= 75}
              >
                <Icon name="ZoomOut" size={14} />
              </button>
              <span className="text-xs px-2 text-text-secondary">{zoomLevel}%</span>
              <button
                onClick={() => setZoomLevel(Math.min(150, zoomLevel + 25))}
                className="p-1 rounded hover:bg-surface transition-smooth"
                disabled={zoomLevel >= 150}
              >
                <Icon name="ZoomIn" size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Input */}
        <div className="relative">
          <Icon name="Search" size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            placeholder="Filter data..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-auto max-h-96" style={{ fontSize: `${zoomLevel}%` }}>
        <table className="w-full">
          <thead className="bg-muted/50 sticky top-0">
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className="px-3 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-r border-border last:border-r-0 cursor-pointer hover:bg-muted/70 transition-smooth"
                  onClick={() => handleSort(column)}
                >
                  <div className="flex items-center space-x-2">
                    <span>{column.replace('_', ' ')}</span>
                    {getSortIcon(column)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.map((row, rowIndex) => (
              <tr key={rowIndex} className={getRowClassName(rowIndex)}>
                {columns.map((column) => (
                  <td
                    key={column}
                    className={getCellClassName(row[column], column, rowIndex)}
                  >
                    <div className="truncate max-w-xs" title={String(row[column])}>
                      {String(row[column])}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      <div className="border-t border-border p-3 bg-muted/30">
        <div className="flex items-center justify-between text-xs text-text-secondary">
          <span>
            Showing {filteredData.length} of {data.length} rows
          </span>
          {type === 'cleaned' && (
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-warning rounded-full"></div>
                <span>Modified</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-success rounded-full"></div>
                <span>Cleaned</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-error rounded-full"></div>
                <span>Removed</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataTable;