import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // MISSING IMPORT - This was also missing
import Header from '../../components/ui/Header';
import FileUploadZone from './components/FileUploadZone';
import RecentFilesPanel from './components/RecentFilesPanel';
import GettingStartedGuide from './components/GettingStartedGuide';
import QuickStatsPanel from './components/QuickStatsPanel';
import SystemStatusIndicator from './components/SystemStatusIndicator';
import ContextualHelpResources from './components/ContextualHelpResources';
import NotificationBanner from '../../components/ui/NotificationBanner';
import Icon from '../../components/AppIcon';

const HomeDashboard = () => {
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [recentFiles, setRecentFiles] = useState([]);
  const [userStats, setUserStats] = useState({});

  // Mock recent files data
  useEffect(() => {
    const mockRecentFiles = [
      {
        id: 1,
        name: "sales_data_2024.csv",
        size: 2048576,
        rows: 15420,
        columns: 12,
        lastModified: "2025-01-28T10:30:00Z",
        type: "csv"
      },
      {
        id: 2,
        name: "customer_analytics.xlsx",
        size: 5242880,
        rows: 8750,
        columns: 18,
        lastModified: "2025-01-27T14:15:00Z",
        type: "xlsx"
      },
      {
        id: 3,
        name: "inventory_report.csv",
        size: 1536000,
        rows: 3200,
        columns: 8,
        lastModified: "2025-01-26T09:45:00Z",
        type: "csv"
      },
      {
        id: 4,
        name: "marketing_campaigns.xlsx",
        size: 3145728,
        rows: 6890,
        columns: 15,
        lastModified: "2025-01-25T16:20:00Z",
        type: "xlsx"
      },
      {
        id: 5,
        name: "financial_summary.csv",
        size: 1024000,
        rows: 2100,
        columns: 10,
        lastModified: "2025-01-24T11:30:00Z",
        type: "csv"
      }
    ];

    setRecentFiles(mockRecentFiles);
    
    // Mock user stats
    setUserStats({
      totalFiles: 12,
      totalRows: 45678,
      modelsBuilt: 8,
      reportsGenerated: 15,
      storageUsed: 2.4,
      storageLimit: 10
    });
  }, []);

  const handleFileUpload = async (uploadResponse) => {
    // This function now receives the upload response, not the file
    try {
      // Add to recent files
      const newFile = {
        id: uploadResponse.id,
        name: uploadResponse.filename,
        size: uploadResponse.size,
        lastModified: uploadResponse.upload_date,
        type: uploadResponse.filename.split('.').pop().toLowerCase(),
        cleaning_suggestions: uploadResponse.cleaning_suggestions || []
      };

      setRecentFiles(prev => [newFile, ...prev.slice(0, 4)]);
      
      setNotification({ 
        type: 'success', 
        title: 'Upload Successful', 
        message: `${uploadResponse.filename} ready for cleaning. Found ${uploadResponse.cleaning_suggestions?.length || 0} cleaning suggestions.`
      });
      
      // Navigate to cleaning interface with the upload data
      setTimeout(() => {
        navigate('/data-cleaning-interface', { 
          state: { 
            fileData: uploadResponse 
          } 
        });
      }, 2000);
      
    } catch (error) {
      console.error('Error processing upload response:', error);
      setNotification({ 
        type: 'error', 
        title: 'Processing Error', 
        message: 'File uploaded but failed to process. Please try again.' 
      });
    }
  };

  // Accept Changes function
  const handleAcceptChanges = async (fileId) => {
    try {
      setNotification({ 
        type: 'info', 
        title: 'Processing', 
        message: 'Cleaning your file...' 
      });

      const response = await axios.post(`http://127.0.0.1:8000/api/files/clean/${fileId}`, {}, {
        timeout: 60000 // 60 second timeout for cleaning
      });
      
      console.log('Cleaned file:', response.data.cleaned_file_path);
      
      setNotification({ 
        type: 'success', 
        title: 'File Cleaned', 
        message: 'Your cleaned file is ready for download.' 
      });
      
      // Create download link (you might need to adjust this based on your backend setup)
      const downloadUrl = `http://127.0.0.1:8000/api/files/download/${encodeURIComponent(response.data.cleaned_file_path)}`;
      
      // Open in new tab or trigger download
      window.open(downloadUrl, '_blank');
      
    } catch (error) {
      console.error('Cleaning error:', error);
      let errorMessage = 'Failed to clean file. Please try again.';
      
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout. The file might be too large or complex.';
      }
      
      setNotification({ 
        type: 'error', 
        title: 'Cleaning Failed', 
        message: errorMessage 
      });
    }
  };

  const handleFileSelect = (file) => {
    setNotification({
      type: 'info',
      title: 'File Selected',
      message: `Opening ${file.name} for analysis...`
    });
    
    setTimeout(() => {
      navigate('/data-cleaning-interface', { state: { selectedFile: file } });
    }, 1000);
  };

  const closeNotification = () => {
    setNotification(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Notification Banner */}
      {notification && (
        <NotificationBanner
          type={notification.type}
          title={notification.title}
          message={notification.message}
          isVisible={!!notification}
          onClose={closeNotification}
          autoClose={notification.type !== 'error'} // Auto close success/info notifications
          autoCloseDelay={5000}
        />
      )}

      {/* Main Content */}
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-text-primary mb-2">
              Welcome to InsightMate AI
            </h1>
            <p className="text-lg text-text-secondary">
              Transform your data into actionable insights with AI-powered analysis
            </p>
          </div>

          {/* Main Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* File Upload Zone */}
              <FileUploadZone 
                onFileUpload={handleFileUpload}
                isUploading={isUploading}
                setIsUploading={setIsUploading}
              />

              {/* Recent Files Panel */}
              <RecentFilesPanel 
                recentFiles={recentFiles}
                onFileSelect={handleFileSelect}
                onAcceptChanges={handleAcceptChanges}
              />

              {/* Getting Started Guide - Mobile */}
              <div className="lg:hidden">
                <GettingStartedGuide />
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-6">
              {/* Getting Started Guide - Desktop */}
              <div className="hidden lg:block">
                <GettingStartedGuide />
              </div>

              {/* Quick Stats */}
              <QuickStatsPanel stats={userStats} />

              {/* System Status */}
              <SystemStatusIndicator />

              {/* Help Resources */}
              <ContextualHelpResources />
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Smart Data Cleaning",
                description: "AI-powered data quality assessment and automated cleaning suggestions",
                icon: "Sparkles",
                color: "text-secondary"
              },
              {
                title: "Natural Language Queries",
                description: "Ask questions about your data in plain English and get instant insights",
                icon: "MessageCircle",
                color: "text-primary"
              },
              {
                title: "AutoML Models",
                description: "Build machine learning models without coding using automated workflows",
                icon: "Brain",
                color: "text-success"
              },
              {
                title: "Interactive Reports",
                description: "Generate comprehensive PDF reports with charts and recommendations",
                icon: "FileText",
                color: "text-warning"
              }
            ].map((feature, index) => (
              <div key={index} className="bg-surface rounded-xl border border-border p-6 hover:border-primary/30 hover:shadow-card transition-all duration-200">
                <div className={`w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-4`}>
                  <Icon name={feature.icon} size={24} className={feature.color} />
                </div>
                <h3 className="text-lg font-semibold text-text-primary mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-text-secondary">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomeDashboard;