import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../../utils/axios';

const PageSize = 200;

const Cell = ({ value }) => (
  <div className="truncate max-w-[320px]" title={String(value)}>
    {String(value)}
  </div>
);

const ViewData = () => {
  const { fileId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initPreferCleaned = location.state?.preferCleaned || false;
  const [preferCleaned, setPreferCleaned] = useState(initPreferCleaned);
  const [hasCleaned, setHasCleaned] = useState(false);
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cleanedPath, setCleanedPath] = useState(null);

  const loadPage = async (p) => {
    setLoading(true);
    setError(null);
    const skip = p * PageSize;
    try {
      const url = preferCleaned
        ? `/api/files/cleaned-data/${fileId}?limit=${PageSize}&skip=${skip}`
        : `/api/files/data/${fileId}?limit=${PageSize}&skip=${skip}`;
      const resp = await api.get(url);
      setColumns(resp.data.columns || []);
      setRows(resp.data.data || []);
      setTotalRows(resp.data.total_rows || 0);
      setCleanedPath(resp.data.cleaned_file_path || null);
    } catch (e) {
      setError(e?.response?.data?.detail || e?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const probeCleaned = async () => {
    try {
      await api.get(`/api/files/cleaned-data/${fileId}?limit=1`);
      setHasCleaned(true);
    } catch {
      setHasCleaned(false);
    }
  };

  useEffect(() => {
    probeCleaned();
  }, [fileId]);

  useEffect(() => {
    setPage(0);
    loadPage(0);
  }, [fileId, preferCleaned]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(totalRows / PageSize)), [totalRows]);

  return (
    <div className="min-h-screen bg-black text-gray-100">
      <div className="sticky top-0 z-20 bg-black/70 backdrop-blur border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/data-cleaning-interface', { state: location.state })}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700"
            >
              ← Back
            </button>
            <div className="font-semibold">Data Viewer</div>
            <div className="text-sm text-gray-400">File ID: {fileId}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreferCleaned(false)}
              className={`px-3 py-1.5 rounded-md text-sm ${!preferCleaned ? 'bg-blue-600' : 'bg-gray-800 border border-gray-700 hover:bg-gray-700'}`}
            >Raw</button>
            <button
              onClick={() => hasCleaned && setPreferCleaned(true)}
              disabled={!hasCleaned}
              className={`px-3 py-1.5 rounded-md text-sm ${preferCleaned ? 'bg-blue-600' : 'bg-gray-800 border border-gray-700 hover:bg-gray-700'} ${!hasCleaned ? 'opacity-50 cursor-not-allowed' : ''}`}
            >Cleaned</button>
            {preferCleaned && cleanedPath && (
              <a
                href={`${api.defaults.baseURL}/api/files/download/${encodeURIComponent(cleanedPath)}`}
                target="_blank"
                rel="noreferrer"
                className="ml-2 px-3 py-1.5 rounded-md text-sm bg-emerald-600 hover:bg-emerald-500"
              >Download</a>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[96rem] mx-auto px-4 py-6">
        {error && (
          <div className="mb-3 p-3 rounded-lg bg-red-950/40 border border-red-800 text-red-300">{error}</div>
        )}
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm text-gray-400">{totalRows} rows • {columns.length} columns • page {page+1} of {totalPages}</div>
          <div className="flex items-center gap-2">
            <button onClick={() => loadPage(page)} className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 border border-gray-700">Refresh</button>
            <button onClick={() => page>0 && (setPage(page-1), loadPage(page-1))} className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 border border-gray-700" disabled={page===0}>Prev</button>
            <button onClick={() => page+1<totalPages && (setPage(page+1), loadPage(page+1))} className="px-3 py-1.5 rounded-md bg-gray-800 hover:bg-gray-700 border border-gray-700" disabled={page+1>=totalPages}>Next</button>
          </div>
        </div>

        <div className="rounded-xl border border-gray-800 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-900 sticky top-0">
              <tr>
                {columns.map((c) => (
                  <th key={c} className="px-3 py-2 text-left text-gray-300 border-r border-gray-800 whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-3 py-6 text-center text-gray-400">Loading…</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-3 py-6 text-center text-gray-400">No data</td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-black' : 'bg-gray-950'}>
                    {columns.map((c) => (
                      <td key={c} className="px-3 py-2 border-t border-gray-900 border-r border-gray-900"><Cell value={row[c]} /></td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ViewData;
