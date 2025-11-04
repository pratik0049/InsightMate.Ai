import axios from 'axios';

// API base URL configuration
// Development: use empty baseURL so requests use their provided paths (e.g., '/api/...')
// This lets Vite proxy handle '/api' without duplicating '/api'.
// Production: use VITE_API_URL if provided (preferred in Vite). Also accept REACT_APP_API_URL for compatibility.
// Avoid hardcoding localhost in production; fall back to relative '/api' (empty baseURL) if none provided.
const isDev = import.meta.env.DEV;
const fromVite = (import.meta.env.VITE_API_URL || import.meta.env.REACT_APP_API_URL || '').trim();
const fromWindow = (typeof window !== 'undefined' && (window.REACT_APP_API_URL || window.API_URL)) ? (window.REACT_APP_API_URL || window.API_URL) : '';
const envUrl = (fromVite || fromWindow || '').trim();
const BASE_URL = isDev ? '' : (envUrl || '');
console.log('API Base URL:', BASE_URL, '(dev:', isDev, ')');

// Create axios instance with default config
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60 seconds
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false, // Disable credentials for CORS
});

// Add request interceptor to include authorization token
api.interceptors.request.use(
  (config) => {
    // Add token to Authorization header if it exists
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor (smart 401 handling)
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    try {
      const status = error.response?.status;
      const reqUrl = error.config?.url || '';
      const currentPath = window.location?.pathname || '/';
      const publicPaths = ['/', '/signin', '/signup'];
      const isAuthEndpoint = reqUrl.includes('/api/auth/');

      // Handle 401 - Unauthorized (token expired or invalid)
      if (status === 401) {
        // Never redirect for auth endpoints; let forms show server errors
        if (isAuthEndpoint) {
          return Promise.reject(error);
        }

        // Clear any stale auth
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        // Do not force-redirect if user is already on a public page
        if (!publicPaths.includes(currentPath)) {
          window.location.href = '/signin';
        }
      }

      if (error.response) {
        // Server responded with error status
        console.error('Server error response:', {
          status: error.response.status,
          data: error.response.data,
          headers: error.response.headers,
          url: error.config.url
        });
      } else if (error.request) {
        // Request was made but no response received
        console.error('Network error:', {
          url: error.config?.url,
          method: error.config?.method,
          baseURL: api.defaults.baseURL,
          message: 'Server is not responding. Please check if the backend server is running.'
        });
        
        // Add user-friendly error message
        error.friendlyMessage = 'Cannot connect to server. Please ensure the backend service is running.';
      } else {
        // Error in request configuration
        console.error('Request configuration error:', {
          message: error.message,
          config: error.config
        });
      }
    } catch (e) {
      // Fallback: never crash app due to interceptor error
      console.error('Interceptor error:', e);
    }
    return Promise.reject(error);
  }
);

export default api;