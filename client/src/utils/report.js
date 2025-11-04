// Report context builder for data cleaning -> report generator
// Collects before/after metrics, transformation summary, and suggested visual insights

export function buildReportContext({ fileData, profileBefore, profileAfter, rawData, cleanedData, cleaningSuggestions, transformations }) {
  const safe = (v, d=0) => (typeof v === 'number' && !isNaN(v) ? v : d);

  const beforeRows = safe(profileBefore?.rows, Array.isArray(rawData) ? rawData.length : 0);
  const afterRows = safe(profileAfter?.rows, Array.isArray(cleanedData) && cleanedData.length ? cleanedData.length : beforeRows);

  const beforeCols = safe(profileBefore?.columns, Array.isArray(rawData) && rawData.length ? Object.keys(rawData[0] || {}).length : 0);
  const afterCols = safe(profileAfter?.columns, Array.isArray(cleanedData) && cleanedData.length ? Object.keys(cleanedData[0] || {}).length : beforeCols);

  const sumMissing = (missingCounts) => {
    if (!missingCounts || typeof missingCounts !== 'object') return 0;
    return Object.values(missingCounts).reduce((a, b) => a + (Number(b) || 0), 0);
  };

  const beforeMissing = sumMissing(profileBefore?.missing_counts);
  const afterMissing = sumMissing(profileAfter?.missing_counts);

  const beforeDup = safe(profileBefore?.duplicate_count, 0);
  const afterDup = safe(profileAfter?.duplicate_count, 0);

  const totalCellsBefore = beforeRows * Math.max(1, beforeCols);
  const totalCellsAfter = afterRows * Math.max(1, afterCols);

  const quality = (rows, cols, missing) => {
    const total = rows * Math.max(1, cols);
    if (!total) return 0;
    const nonNull = Math.max(0, total - missing);
    return Math.round((nonNull / total) * 100);
  };

  const qualityBefore = quality(beforeRows, beforeCols, beforeMissing);
  // Important: don't use || fallback here; 0 is a valid value for afterMissing
  const qualityAfter = quality(afterRows, afterCols, (afterMissing === undefined || afterMissing === null) ? beforeMissing : afterMissing);

  // Determine removed columns via key diff if possible
  const colSet = (row) => new Set(row ? Object.keys(row) : []);
  const removedColumns = (() => {
    if (Array.isArray(rawData) && rawData.length && Array.isArray(cleanedData) && cleanedData.length) {
      const beforeKeys = colSet(rawData[0]);
      const afterKeys = colSet(cleanedData[0]);
      return [...beforeKeys].filter(k => !afterKeys.has(k));
    }
    return [];
  })();

  // Suggestion summary
  const totalSuggestions = Array.isArray(cleaningSuggestions) ? cleaningSuggestions.length : 0;
  const highImpact = (cleaningSuggestions || []).filter(s => /high/i.test(s.priority || '')).length;
  const duplicateRemovals = (cleaningSuggestions || []).filter(s => /duplicate/i.test(s.suggestion || s.issue || '')).length;

  const impactBullets = (transformations || []).slice(0, 5).map(t => ({
    title: t.title,
    summary: t.summary,
    affectedRows: t.affectedRows,
    affectedColumns: t.affectedColumns,
  }));

  const metrics = {
    filename: fileData?.filename || 'Dataset',
    fileSizeBytes: typeof fileData?.size === 'number' ? fileData.size : undefined,
    shape: [beforeRows, beforeCols],
    before: {
      rows: beforeRows,
      columns: beforeCols,
      missing: beforeMissing,
      duplicates: beforeDup,
      quality: qualityBefore,
    },
    after: {
      rows: afterRows,
      columns: afterCols,
      // Respect zero: if afterMissing is 0, we must keep 0
      missing: (afterMissing === undefined || afterMissing === null) ? beforeMissing : afterMissing,
      duplicates: afterDup,
      quality: qualityAfter,
    },
    deltas: {
      rows_removed: Math.max(0, beforeRows - afterRows),
      columns_removed: Math.max(0, beforeCols - afterCols),
  // Respect zero: compute reduction against actual afterMissing
  missing_reduced: Math.max(0, beforeMissing - ((afterMissing === undefined || afterMissing === null) ? beforeMissing : afterMissing)),
      duplicates_removed: Math.max(0, beforeDup - afterDup),
      quality_improvement: Math.max(0, qualityAfter - qualityBefore),
    },
    removedColumns,
    totals: {
      suggestions: totalSuggestions,
      high_impact: highImpact,
      duplicate_resolutions: duplicateRemovals,
    }
  };

  const executiveSummary = `We processed ${metrics.filename} with ${metrics.before.rows} rows and ${metrics.before.columns} columns.\n` +
    `After cleaning, rows are ${metrics.after.rows} and columns are ${metrics.after.columns}. ` +
    `Data quality improved from ${metrics.before.quality}% to ${metrics.after.quality}% (${metrics.deltas.quality_improvement}% ↑). ` +
    `${metrics.deltas.missing_reduced} missing values were resolved and ${metrics.deltas.columns_removed} redundant columns were removed.`;

  const keyFindings = [
    `${metrics.deltas.quality_improvement}% improvement in data quality (non-null cell ratio)`,
    `${metrics.totals.suggestions} AI cleaning suggestions processed (${metrics.totals.high_impact} high-impact)`,
    `${metrics.deltas.rows_removed} rows filtered/removed (duplicates/outliers)`,
    `${metrics.deltas.columns_removed} columns removed: ${metrics.removedColumns.slice(0,5).join(', ') || 'N/A'}`,
  ];

  // Schema table rows from profileBefore
  const schemaRows = (() => {
    const dtypes = profileBefore?.dtypes || {};
    const missing = profileBefore?.missing_counts || {};
    const cols = Object.keys(dtypes);
    return cols.map(col => {
      const miss = Number(missing[col] || 0);
      const pct = (beforeRows && beforeRows > 0) ? Math.round((miss / beforeRows) * 100) : 0;
      return { column: col, dtype: String(dtypes[col]), missing: miss, missingPct: pct };
    });
  })();

  // Missing values before vs after by column (top 20 by before missing)
  const missingDelta = (() => {
    try {
      const before = profileBefore?.missing_counts || {};
      const after = (profileAfter?.missing_counts || before);
      const cols = Array.from(new Set([...
        Object.keys(before || {}), ...Object.keys(after || {})
      ]));
      const rows = cols.map(col => {
        const b = Number(before[col] || 0);
        const a = Number(after[col] || 0);
        const bp = beforeRows ? Math.round((b / (beforeRows)) * 100) : 0;
        const ap = afterRows ? Math.round((a / (afterRows)) * 100) : 0;
        return { column: col, before: b, after: a, delta: b - a, beforePct: bp, afterPct: ap };
      });
      return rows.sort((x, y) => y.before - x.before).slice(0, 20);
    } catch { return []; }
  })();

  // Numeric describe (approximate) computed on cleanedData if available else rawData (preview subset)
  const numericDescribe = (() => {
    const data = Array.isArray(cleanedData) && cleanedData.length ? cleanedData : (Array.isArray(rawData) ? rawData : []);
    if (!Array.isArray(data) || data.length === 0) return null;
    const cols = Object.keys(data[0] || {});
    // Determine numeric columns by coercion
    const isNumericCol = (values) => {
      let numericCount = 0, total = 0;
      for (const v of values) {
        if (v === null || v === undefined || v === '') continue;
        total += 1;
        const num = typeof v === 'number' ? v : Number(v);
        if (Number.isFinite(num)) numericCount += 1;
      }
      return total > 0 && (numericCount / total) >= 0.6; // at least 60% numeric
    };
    const numericCols = cols.filter(c => isNumericCol(data.map(r => r?.[c])));
    if (numericCols.length === 0) return null;

    const colNums = Object.fromEntries(numericCols.map(c => [c, data.map(r => {
      const v = r?.[c];
      const n = (typeof v === 'number') ? v : Number(v);
      return Number.isFinite(n) ? n : null;
    }).filter(v => v !== null)]));

    const stat = (arr, fn) => {
      try { return fn(arr); } catch { return null; }
    };
    const mean = arr => arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : null;
    const std = arr => {
      if (!arr.length) return null;
      const m = mean(arr);
      const v = arr.reduce((s,x)=>s+Math.pow(x-m,2),0) / arr.length;
      return Math.sqrt(v);
    };
    const quantile = (arr, q) => {
      if (!arr.length) return null;
      const a = [...arr].sort((x,y)=>x-y);
      const pos = (a.length - 1) * q;
      const base = Math.floor(pos);
      const rest = pos - base;
      return a[base] + (a[base+1] !== undefined ? rest * (a[base+1]-a[base]) : 0);
    };

    const headers = ['Metric', ...numericCols];
    const rows = [];
    const fmt = (v) => (v === null || v === undefined || Number.isNaN(v)) ? '—' : (Number.isInteger(v) ? v : Number(v).toFixed(2));
    const metrics = [
      ['count', (a)=>a.length],
      ['mean', mean],
      ['std', std],
      ['min', (a)=>a.length?Math.min(...a):null],
      ['25%', (a)=>quantile(a,0.25)],
      ['50%', (a)=>quantile(a,0.50)],
      ['75%', (a)=>quantile(a,0.75)],
      ['max', (a)=>a.length?Math.max(...a):null]
    ];
    for (const [name, fn] of metrics) {
      const row = [name];
      for (const c of numericCols) {
        const vals = (colNums[c] || []).filter(Number.isFinite);
        const val = stat(vals, fn);
        row.push(fmt(val));
      }
      rows.push(row);
    }
    return { headers, rows, columns: numericCols };
  })();

  // Transformations and AI suggestions summaries
  const transformationsBrief = (transformations || []).map(t => ({
    title: t.title,
    type: t.type,
    affectedColumns: t.affectedColumns,
    affectedRows: t.affectedRows,
    summary: t.summary
  }));

  const aiSuggestions = (cleaningSuggestions || []).map(s => {
    const field = s.field && s.field !== 'entire_dataset' ? `${s.field}: ` : '';
    const pr = s.priority ? ` [${String(s.priority).toUpperCase()}]` : '';
    return `${field}${s.suggestion || s.issue || ''}${pr}`.trim();
  });

  // Inconsistencies / outliers summary (derived heuristically from transformations + profiles)
  const issuesSummary = (() => {
    const outlierOps = (transformations || []).filter(t => /outlier/i.test(t.type || t.title || '')).length;
    const duplicateRemoved = Math.max(0, beforeDup - afterDup);
    const formatOps = (transformations || []).filter(t => /format|standard/i.test(t.type || t.title || '')).length;
    return {
      outlier_adjustments: outlierOps,
      duplicates_removed: duplicateRemoved,
      formatting_fixes: formatOps
    };
  })();

  // Detailed Issues Breakdown (Before vs After) for report sections
  const issuesBreakdown = (() => {
    try {
      const tlist = (transformations || []).map(t => ({
        type: String(t.type || '').toLowerCase(),
        title: String(t.title || '').toLowerCase(),
        affectedRows: Number(t.affectedRows || 0)
      }));
      const slist = (cleaningSuggestions || []).map(s => String((s.issue || '') + ' ' + (s.suggestion || '')).toLowerCase());

      const matchOutlier = (txt) => /outlier|winsor|cap|extreme|z-?score|iqr/.test(txt);
      const matchDtype = (txt) => /dtype|data\s*type|convert|cast|int|float|double|numeric|number|date|datetime|boolean|bool|string|text/.test(txt);
      const matchFormat = (txt) => /format|standardiz|yyyy|mm|dd|separator|decimal|whitespace|trim|pad/.test(txt);

      // Helper: compute outlier rows using IQR across numeric columns
      const computeOutliersIQR = (data) => {
        try {
          if (!Array.isArray(data) || data.length === 0) return 0;
          const cols = Object.keys(data[0] || {});
          const getNums = (arr, c) => arr.map(r => r?.[c]).map(v => (typeof v === 'number' ? v : Number(v))).filter(v => Number.isFinite(v));
          const isNumericCol = (vals) => vals.length > 0 && (vals.length >= Math.floor(0.6 * (data.length))) ;
          const numericCols = cols.filter(c => isNumericCol(getNums(data, c)));
          if (numericCols.length === 0) return 0;
          const quantile = (arr, q) => {
            if (!arr.length) return null;
            const a = [...arr].sort((x,y)=>x-y);
            const pos = (a.length - 1) * q;
            const base = Math.floor(pos);
            const rest = pos - base;
            return a[base] + (a[base+1] !== undefined ? rest * (a[base+1]-a[base]) : 0);
          };
          // mark row as outlier if any numeric column value is outside IQR bounds
          const outlierRowFlags = new Array(data.length).fill(false);
          for (const c of numericCols) {
            const valsAll = data.map(r => r?.[c]).map(v => (typeof v === 'number' ? v : Number(v)));
            const vals = valsAll.filter(v => Number.isFinite(v));
            if (!vals.length) continue;
            const q1 = quantile(vals, 0.25);
            const q3 = quantile(vals, 0.75);
            if (q1 === null || q3 === null) continue;
            const iqr = q3 - q1;
            const lo = q1 - 1.5 * iqr;
            const hi = q3 + 1.5 * iqr;
            valsAll.forEach((v, idx) => {
              if (Number.isFinite(v) && (v < lo || v > hi)) outlierRowFlags[idx] = true;
            });
          }
          return outlierRowFlags.reduce((a,b)=> a + (b ? 1 : 0), 0);
        } catch { return 0; }
      };

      let outliersBefore = tlist
        .filter(t => matchOutlier(t.type) || matchOutlier(t.title))
        .reduce((sum, t) => sum + (Number.isFinite(t.affectedRows) ? t.affectedRows : 0), 0);
      if (!outliersBefore) {
        outliersBefore = slist.filter(matchOutlier).length;
      }
      // Fallback: compute via IQR on rawData if still zero
      if (!outliersBefore) {
        outliersBefore = computeOutliersIQR(Array.isArray(rawData) ? rawData : []);
      }

      // After cleaning: prefer IQR on cleanedData if present; else assume reduced to zero
      let outliersAfter = computeOutliersIQR(Array.isArray(cleanedData) ? cleanedData : []);

      const dtypeBefore = tlist.filter(t => /data_validation/.test(t.type)).length
        || slist.filter(matchDtype).length;

      const formattingBefore = tlist.filter(t => /format_standardization/.test(t.type) || matchFormat(t.title)).length
        || slist.filter(matchFormat).length;

      return {
        outliers: { before: outliersBefore, after: outliersAfter || 0, change: (outliersAfter || 0) - (outliersBefore || 0) },
        dtype_mismatches: { before: dtypeBefore, after: 0, change: -Math.max(0, dtypeBefore) },
        formatting_errors: { before: formattingBefore, after: 0, change: -Math.max(0, formattingBefore) },
      };
    } catch {
      return {
        outliers: { before: 0, after: 0, change: 0 },
        dtype_mismatches: { before: 0, after: 0, change: 0 },
        formatting_errors: { before: 0, after: 0, change: 0 },
      };
    }
  })();

  function humanSize(bytes) {
    try {
      if (!bytes && bytes !== 0) return '—';
      const thresh = 1024;
      if (Math.abs(bytes) < thresh) return bytes + ' B';
      const units = ['KB','MB','GB','TB','PB'];
      let u = -1;
      do { bytes /= thresh; ++u; } while (Math.abs(bytes) >= thresh && u < units.length - 1);
      return bytes.toFixed(1) + ' ' + units[u];
    } catch { return '—'; }
  }

  return {
    metrics,
    executiveSummary,
    keyFindings,
    dataset: {
      filename: metrics.filename,
      shape: `${beforeRows} × ${beforeCols}`,
      rows: beforeRows,
      columns: beforeCols,
      size: humanSize(metrics.fileSizeBytes)
    },
    schema: schemaRows,
    missingSummary: missingDelta,
    numericDescribe,
    impactBullets,
    transformationsBrief,
    aiSuggestions,
    issuesSummary,
  issuesBreakdown,
    // Placeholder visualization choices (align with ReportPreview mock charts)
    selectedCharts: ['performance-metrics', 'revenue-breakdown'],
    // Optional: include dashboard insights if previously computed and stored
    dashboardInsights: (() => {
      try {
        const raw = localStorage.getItem('dashboard_insights');
        const parsed = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.insights)) return parsed.insights;
        return [];
      } catch { return []; }
    })()
  };
}

export function saveReportContext(ctx) {
  try {
    localStorage.setItem('report_context', JSON.stringify(ctx));
  } catch {}
}

export function loadReportContext() {
  try {
    const raw = localStorage.getItem('report_context');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
