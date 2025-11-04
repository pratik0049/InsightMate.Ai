// Central export for API base URL from environment
// Supports both Vite (VITE_API_URL) and CRA-style (REACT_APP_API_URL)
// Normalizes by removing any trailing slashes.
const raw = (import.meta?.env?.VITE_API_URL || import.meta?.env?.REACT_APP_API_URL || '').trim();
const API_BASE = raw.replace(/\/+$/, '');

export default API_BASE;
