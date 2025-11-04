import React, { useState, useRef } from 'react';
import axios from 'axios'; // MISSING IMPORT - This was causing the upload failure
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { useNavigate } from 'react-router-dom';

const FileUploadZone = ({ onFileUpload, isUploading, setIsUploading }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();


  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(file => 
      file.type === 'text/csv' || 
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'application/vnd.ms-excel' ||
      file.name.toLowerCase().endsWith('.csv') ||
      file.name.toLowerCase().endsWith('.xlsx') ||
      file.name.toLowerCase().endsWith('.xls')
    );
    
    if (validFiles.length > 0) {
      handleFileUpload(validFiles[0]);
    } else {
      alert('Please upload a CSV or Excel file only.');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (file) => {
    // Validate file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      alert('File size must be less than 50MB');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await axios.post('http://127.0.0.1:8000/api/files/upload/', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data' 
        },
        timeout: 100000 // timeout
      });
      
      console.log('Upload response:', response.data);
      // Pass the response data to parent component
      onFileUpload(response.data);

      // Navigate to cleaning interface with data
      navigate('/data-cleaning-interface', { state: { fileData: response.data } });
      
    } catch (error) {
      console.error('Upload error:', error);
      let errorMessage = 'Upload failed. Please try again.';
      
      if (error.response) {
        // Server responded with error status
        errorMessage = error.response.data.detail || `Server error: ${error.response.status}`;
      } else if (error.request) {
        // Request made but no response received
        errorMessage = 'No response from server. Please check your connection.';
      } else {
        // Something else happened
        errorMessage = error.message;
      }
      
      alert(errorMessage);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-surface rounded-xl border-2 border-dashed border-border p-12 text-center transition-all duration-300 hover:border-primary/50">
      <div
        className={`
          relative transition-all duration-300
          ${isDragOver ? 'scale-105 opacity-80' : 'scale-100 opacity-100'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Upload Icon */}
        <div className="flex justify-center mb-6">
          <div className={`
            w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300
            ${isDragOver ? 'bg-primary/20 text-primary' : 'bg-muted text-text-secondary'}
          `}>
            {isUploading ? (
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <Icon name="Upload" size={32} />
            )}
          </div>
        </div>

        {/* Upload Text */}
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-text-primary mb-2">
            {isUploading ? 'Processing your file...' : 'Upload your data file'}
          </h3>
          <p className="text-text-secondary mb-4">
            Drag and drop your CSV or Excel file here, or click to browse
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-text-secondary">
            <div className="flex items-center space-x-1">
              <Icon name="FileText" size={16} />
              <span>CSV</span>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="FileSpreadsheet" size={16} />
              <span>XLSX</span>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="HardDrive" size={16} />
              <span>Max 50MB</span>
            </div>
          </div>
        </div>

        {/* Browse Button */}
        <Button
          variant="default"
          size="lg"
          onClick={handleBrowseClick}
          disabled={isUploading}
          iconName="FolderOpen"
          iconPosition="left"
          className="px-8"
        >
          {isUploading ? 'Processing...' : 'Browse Files'}
        </Button>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Drag Overlay */}
        {isDragOver && (
          <div className="absolute inset-0 bg-primary/5 border-2 border-primary border-dashed rounded-xl flex items-center justify-center">
            <div className="text-primary font-medium">
              Drop your file here
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUploadZone;