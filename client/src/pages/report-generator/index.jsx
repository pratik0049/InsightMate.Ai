import React, { useState, useEffect } from 'react';
import Header from '../../components/ui/Header';
import ReportPreview from './components/ReportPreview';
import ReportToolbar from './components/ReportToolbar';
import GenerationProgress from './components/GenerationProgress';
import NotificationBanner from '../../components/ui/NotificationBanner';
import api from '../../utils/axios';
import { loadReportContext, buildReportContext, saveReportContext } from '../../utils/report';

const ReportGenerator = () => {
  const [sections, setSections] = useState([
    {
      id: 'summary',
      title: 'Summary',
      icon: 'Briefcase',
      contentType: 'text',
      content: '',
      expanded: true,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'quality-overview',
      title: 'Before vs After (Quality & Shape)',
      icon: 'Database',
      contentType: 'table',
      content: '',
      expanded: true,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'issues-overview',
      title: 'Data Quality Issues (Before vs After)',
      icon: 'AlertTriangle',
      contentType: 'table',
      content: '',
      expanded: true,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'schema',
      title: 'Schema & Data Types',
      icon: 'Table',
      contentType: 'table',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'missing-values',
      title: 'Missing Values (Top Columns)',
      icon: 'CircleSlash',
      contentType: 'table',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'numeric-stats',
      title: 'Numeric Summary (describe)',
      icon: 'BarChart',
      contentType: 'table',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'transformations',
      title: 'Transformed Columns & Suggestions',
      icon: 'Wand2',
      contentType: 'table',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'ai-suggestions',
      title: 'AI Suggestions',
      icon: 'Sparkles',
      contentType: 'text',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'dashboard-insights',
      title: 'Dashboard Insights',
      icon: 'TrendingUp',
      contentType: 'text',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: ''
    },
    {
      id: 'charts',
      title: 'Charts',
      icon: 'BarChart3',
      contentType: 'chart',
      content: '',
      expanded: false,
      autoPopulate: true,
      selectedChart: 'performance-metrics'
    }
  ]);

  const [selectedTemplate, setSelectedTemplate] = useState('standard');
  const [zoom, setZoom] = useState(100);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [showProgress, setShowProgress] = useState(false);
  const [notification, setNotification] = useState(null);
  const [mobileActiveTab, setMobileActiveTab] = useState('preview');

  const [branding, setBranding] = useState({
    title: 'Data Analysis Report',
    company: 'InsightMate AI',
    primaryColor: '#06b6d4',
    logo: true
  });
  const [hasContext, setHasContext] = useState(false);

  const [exportSettings, setExportSettings] = useState({
    format: 'pdf',
    quality: 'high',
    orientation: 'portrait',
    includeCharts: true
  });

  const handleSectionUpdate = (sectionId, updates) => {
    setSections(prev => prev.map(section => 
      section.id === sectionId 
        ? { ...section, ...updates }
        : section
    ));
  };

  const handleSectionReorder = (draggedId, targetId) => {
    setSections(prev => {
      const draggedIndex = prev.findIndex(s => s.id === draggedId);
      const targetIndex = prev.findIndex(s => s.id === targetId);
      
      if (draggedIndex === -1 || targetIndex === -1) return prev;
      
      const newSections = [...prev];
      const [draggedSection] = newSections.splice(draggedIndex, 1);
      newSections.splice(targetIndex, 0, draggedSection);
      
      return newSections;
    });
  };

  const handleSectionToggle = (sectionId) => {
    setSections(prev => prev.map(section => 
      section.id === sectionId 
        ? { ...section, expanded: !section.expanded }
        : section
    ));
  };

  const simulateGeneration = async () => {
    const steps = [
      { id: 'preparing', duration: 1000 },
      { id: 'processing', duration: 1500 },
      { id: 'generating', duration: 2000 },
      { id: 'formatting', duration: 1200 },
      { id: 'finalizing', duration: 800 }
    ];

    let totalProgress = 0;
    const progressPerStep = 100 / steps.length;

    for (const step of steps) {
      setCurrentStep(step.id);
      
      const startProgress = totalProgress;
      const endProgress = totalProgress + progressPerStep;
      
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
          const newProgress = Math.min(prev + 2, endProgress);
          return newProgress;
        });
      }, step.duration / (progressPerStep / 2));

      await new Promise(resolve => setTimeout(resolve, step.duration));
      clearInterval(progressInterval);
      
      totalProgress = endProgress;
      setGenerationProgress(totalProgress);
    }
  };

  const handleGeneratePDF = async () => {
    setIsGenerating(true);
    setShowProgress(true);
    setGenerationProgress(0);

    try {
      // Brief progress animation
      await simulateGeneration();

      const el = document.getElementById('report-preview-root');
      if (!el) throw new Error('Report preview not found');

      // Lazy-load libs to keep initial bundle small
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf')
      ]);

      // Render element to canvas
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: '#0b1220',
        useCORS: true,
        allowTaint: false,
        logging: false
      });
      const imgData = canvas.toDataURL('image/png');

      // Create PDF and fit image to page width
      const pdf = new jsPDF('p', 'pt', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = pageWidth - 48; // 24pt margins each side
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // If taller than one page, scale down to fit one page to ensure visibility
      const finalHeight = Math.min(imgHeight, pageHeight - 48);
      const finalWidth = (canvas.width * finalHeight) / canvas.height;

      pdf.addImage(imgData, 'PNG', (pageWidth - finalWidth) / 2, 24, finalWidth, finalHeight);
      pdf.save(`${branding.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`);

      setNotification({
        type: 'success',
        title: 'Report Generated',
        message: 'Your PDF report has been generated and downloaded successfully.'
      });
    } catch (error) {
      console.error('PDF generation failed:', error);
      // Fallback: open print dialog so user can Save as PDF
      try {
        window.print();
      } catch {}
      setNotification({
        type: 'error',
        title: 'Generation Failed',
        message: 'Direct PDF download failed. Opened print dialog as a fallback.'
      });
    } finally {
      setIsGenerating(false);
      setShowProgress(false);
      setGenerationProgress(0);
      setCurrentStep('');
    }
  };

  const handleSaveDraft = () => {
    // Simulate saving draft
    const draftData = {
      sections,
      branding,
      exportSettings,
      template: selectedTemplate,
      savedAt: new Date().toISOString()
    };
    
    localStorage.setItem('report_draft', JSON.stringify(draftData));
    
    setNotification({
      type: 'success',
      title: 'Draft Saved',
      message: 'Your report draft has been saved successfully.'
    });
  };

  const handleCancelGeneration = () => {
    setIsGenerating(false);
    setShowProgress(false);
    setGenerationProgress(0);
    setCurrentStep('');
  };

  // Load context on component mount (no auto-fallback to prevent stale previews)
  useEffect(() => {
    // Do NOT auto-load draft sections to avoid showing stale report content
    try {
      const savedDraft = localStorage.getItem('report_draft');
      if (savedDraft) {
        const draftData = JSON.parse(savedDraft);
        // Only restore non-content preferences
        setBranding(draftData.branding || branding);
        setExportSettings(draftData.exportSettings || exportSettings);
        setSelectedTemplate(draftData.template || selectedTemplate);
      }
    } catch {}

    // Auto-populate ONLY if an explicit report_context exists (set via Generate Report button from Cleaning page)
    try {
      const ctx = loadReportContext();
      if (ctx && ctx.metrics) {
        setHasContext(true);
        // Build populated sections
        setSections((prev) => prev.map((s) => {
          if (s.id === 'summary') {
            return { ...s, contentType: 'text', content: ctx.executiveSummary, expanded: true };
          }
          if (s.id === 'quality-overview') {
            return {
              ...s,
              contentType: 'table',
              tableData: {
                headers: ['Metric', 'Before', 'After', 'Change'],
                rows: [
                  ['Rows', ctx.metrics.before.rows, ctx.metrics.after.rows, `-${ctx.metrics.deltas.rows_removed}`],
                  ['Columns', ctx.metrics.before.columns, ctx.metrics.after.columns, `-${ctx.metrics.deltas.columns_removed}`],
                  ['Missing Values', ctx.metrics.before.missing, ctx.metrics.after.missing, `-${ctx.metrics.deltas.missing_reduced}`],
                  ['Duplicates', ctx.metrics.before.duplicates || 0, ctx.metrics.after.duplicates || 0, `-${ctx.metrics.deltas.duplicates_removed || 0}`],
                  ['Quality (%)', ctx.metrics.before.quality, ctx.metrics.after.quality, `+${ctx.metrics.deltas.quality_improvement}`],
                ]
              },
              expanded: true
            };
          }
          if (s.id === 'schema') {
            const schemaRows = (ctx.schema || []); // show full list for clarity
            return {
              ...s,
              contentType: 'table',
              tableData: {
                headers: ['Column', 'Type', 'Missing', 'Missing %'],
                rows: schemaRows.map(r => [r.column, r.dtype, r.missing, `${r.missingPct}%`])
              },
              expanded: false
            };
          }
          if (s.id === 'issues-overview') {
            const ib = ctx.issuesBreakdown || {};
            const rows = [
              ['Outliers', ib.outliers?.before ?? 0, ib.outliers?.after ?? 0, String(ib.outliers?.change ?? 0)],
              ['Data Type Mismatches', ib.dtype_mismatches?.before ?? 0, ib.dtype_mismatches?.after ?? 0, String(ib.dtype_mismatches?.change ?? 0)],
              ['Formatting Errors', ib.formatting_errors?.before ?? 0, ib.formatting_errors?.after ?? 0, String(ib.formatting_errors?.change ?? 0)],
            ];
            return {
              ...s,
              contentType: 'table',
              tableData: {
                headers: ['Issue', 'Before', 'After', 'Change'],
                rows
              },
              expanded: true
            };
          }
          if (s.id === 'missing-values') {
            const rows = (ctx.missingSummary || []).map(r => [r.column, r.before, r.after, `-${Math.max(0, r.delta)}`, `${r.beforePct}%`, `${r.afterPct}%`]);
            return {
              ...s,
              contentType: 'table',
              tableData: {
                headers: ['Column', 'Missing (Before)', 'Missing (After)', 'Δ Missing', 'Before %', 'After %'],
                rows
              }
            };
          }
          if (s.id === 'numeric-stats') {
            if (ctx.numericDescribe && ctx.numericDescribe.headers && ctx.numericDescribe.rows) {
              return {
                ...s,
                contentType: 'table',
                tableData: {
                  headers: ctx.numericDescribe.headers,
                  rows: ctx.numericDescribe.rows
                }
              };
            }
            return s;
          }
          if (s.id === 'transformations') {
            const rows = (ctx.transformationsBrief || []).map(t => [t.title, (t.affectedColumns || []).join(', ') || '—', t.affectedRows ?? '—']);
            return {
              ...s,
              contentType: 'table',
              tableData: {
                headers: ['Transformation', 'Columns', 'Rows Affected'],
                rows: rows.length ? rows : [['—', '—', '—']]
              }
            };
          }
          if (s.id === 'ai-suggestions') {
            const bullets = Array.isArray(ctx.aiSuggestions) && ctx.aiSuggestions.length ? ctx.aiSuggestions : ctx.keyFindings || [];
            return { ...s, contentType: 'text', content: (bullets.length ? `• ${bullets.join('\n• ')}` : '—') };
          }
          if (s.id === 'dashboard-insights') {
            const insights = Array.isArray(ctx.dashboardInsights) ? ctx.dashboardInsights : [];
            const issues = ctx.issuesSummary ? `\n\nQuality fixes: outliers adjusted ${ctx.issuesSummary.outlier_adjustments}, duplicates removed ${ctx.issuesSummary.duplicates_removed}, formatting fixes ${ctx.issuesSummary.formatting_fixes}` : '';
            return { ...s, contentType: 'text', content: insights.length ? `• ${insights.join('\n• ')}${issues}` : (`No dashboard insights captured.${issues}`) };
          }
          if (s.id === 'charts') {
            return { ...s, contentType: 'chart', selectedChart: ctx.selectedCharts?.[0] || 'performance-metrics' };
          }
          return s;
        }));
        setBranding((b) => ({ ...b, title: `${ctx.metrics.filename} - Data Cleaning Report`, primaryColor: '#06b6d4' }));
      } else {
        setHasContext(false);
      }
    } catch (e) {
      console.warn('No report context found or failed to parse', e);
      setHasContext(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-900 to-black text-gray-100">
      <Header />
      
      <div className="pt-16 h-screen flex flex-col">
        {/* Toolbar */}
        <ReportToolbar
          onGeneratePDF={handleGeneratePDF}
          onSaveDraft={handleSaveDraft}
          isGenerating={isGenerating}
          branding={branding}
          onBrandingChange={setBranding}
          exportSettings={exportSettings}
          onExportSettingsChange={setExportSettings}
        />

        {/* Main Content: Preview only (left outline removed) */}
        <div className="flex-1 flex overflow-hidden">
          <div className="w-full">
            {!hasContext ? (
              <div className="h-full flex items-center justify-center p-12">
                <div className="max-w-xl text-center">
                  <h3 className="text-xl font-semibold text-slate-100 mb-2">No report yet</h3>
                  <p className="text-slate-400 mb-6">Generate a report from the Cleaned Data screen. Once you click “Generate Report” there, your report will appear here.</p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => window.location.href = '/data-cleaning-interface'}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-cyan-500 hover:from-cyan-500 hover:to-cyan-400 text-white border border-cyan-600/50 shadow-lg shadow-cyan-900/40 hover:shadow-xl transition-all"
                    >
                      Go to Cleaned Data
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <ReportPreview
                sections={sections}
                template={selectedTemplate}
                branding={branding}
                onZoomChange={setZoom}
                zoom={zoom}
              />
            )}
          </div>
        </div>
      </div>

      {/* Generation Progress Modal */}
      <GenerationProgress
        isVisible={showProgress}
        progress={generationProgress}
        currentStep={currentStep}
        onCancel={handleCancelGeneration}
      />

      {/* Notification Banner */}
      {notification && (
        <NotificationBanner
          type={notification.type}
          title={notification.title}
          message={notification.message}
          isVisible={true}
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  );
};

export default ReportGenerator;