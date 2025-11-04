import React from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const RecentFilesPanel = ({ recentFiles, onFileSelect, onAcceptChanges }) => {
  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Invalid Date';
    }
  };

  const getFileIcon = (filename) => {
    if (!filename) return 'File';
    const extension = filename.toLowerCase().split('.').pop();
    if (extension === 'csv') return 'FileText';
    if (['xlsx', 'xls'].includes(extension)) return 'FileSpreadsheet';
    return 'File';
  };

  const getFileTypeFromFilename = (filename) => {
    if (!filename) return 'unknown';
    return filename.toLowerCase().split('.').pop() || 'unknown';
  };

  if (!recentFiles || recentFiles.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-8 text-center">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <Icon name="Clock" size={24} className="text-text-secondary" />
        </div>
        <h3 className="text-lg font-semibold text-text-primary mb-2">
          No recent files
        </h3>
        <p className="text-text-secondary">
          Upload your first data file to get started with analysis
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-text-primary">Recent Files</h3>
        <Button variant="ghost" size="sm" iconName="MoreHorizontal" />
      </div>

      <div className="space-y-4">
        {recentFiles.map((file, index) => {
          const fileData = {
            id: file.id || file._id || index,
            name: file.filename || file.name || 'Unknown File',
            size: file.size || 0,
            rows: file.rows || 0,
            columns: file.columns || 0,
            lastModified: file.upload_date || file.lastModified || null,
            type: file.type || getFileTypeFromFilename(file.filename || file.name),
            cleaning_suggestions: file.cleaning_suggestions || [],
          };

          return (
            <div
              key={fileData.id}
              className="flex items-center space-x-4 p-4 rounded-lg border border-border hover:border-primary/30 hover:bg-primary/5 transition-all duration-200 cursor-pointer group"
              onClick={() => onFileSelect && onFileSelect(fileData)}
            >
              {/* File Icon */}
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Icon
                  name={getFileIcon(fileData.name)}
                  size={20}
                  className="text-primary"
                />
              </div>

              {/* File Info */}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium text-text-primary truncate group-hover:text-primary transition-colors">
                  {fileData.name}
                </h4>
                <div className="flex items-center space-x-3 mt-1 text-xs text-text-secondary">
                  <span>{formatFileSize(fileData.size)}</span>
                  {fileData.rows > 0 && (
                    <>
                      <span>•</span>
                      <span>{fileData.rows.toLocaleString()} rows</span>
                    </>
                  )}
                  {fileData.columns > 0 && (
                    <>
                      <span>•</span>
                      <span>{fileData.columns} columns</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-text-secondary mt-1">
                  Modified {formatDate(fileData.lastModified)}
                </p>
                {fileData.cleaning_suggestions.length > 0 && (
                  <div className="flex items-center mt-1 text-xs text-secondary">
                    <Icon name="Sparkles" size={14} className="mr-1" />
                    {fileData.cleaning_suggestions.length} cleaning suggestion
                    {fileData.cleaning_suggestions.length > 1 && 's'}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="sm"
                  iconName="Eye"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFileSelect && onFileSelect(fileData);
                  }}
                />
                {fileData.cleaning_suggestions.length > 0 && (
                  <Button
                    variant="default"
                    size="sm"
                    iconName="Download"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAcceptChanges && onAcceptChanges(fileData.id);
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {recentFiles.length > 5 && (
        <div className="mt-6 pt-4 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            fullWidth
            iconName="ChevronDown"
            iconPosition="right"
          >
            View All Files
          </Button>
        </div>
      )}
    </div>
  );
};

export default RecentFilesPanel;
