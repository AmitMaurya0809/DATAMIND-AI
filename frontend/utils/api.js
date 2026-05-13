// frontend/src/utils/api.js
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — add session header if needed
api.interceptors.request.use(config => {
  const sessionId = localStorage.getItem('dm_session_id');
  if (sessionId) config.headers['x-session-id'] = sessionId;
  return config;
});

// Response interceptor — global error handling
api.interceptors.response.use(
  res => res,
  err => {
    if (err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK') {
      console.error('Backend not reachable. Is the server running on port 4000?');
    }
    return Promise.reject(err);
  }
);

export const queryAPI = {
  // Submit a natural language query
  submit: (data) => api.post('/query', data),

  // Upload a CSV file
  uploadCSV: (formData) =>
    api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    }),

  // Chat history
  getHistory: (sessionId) => api.get(`/history/sessions/${sessionId}`),
  getSessions: () => api.get('/history/sessions'),
  deleteSession: (sessionId) => api.delete(`/history/sessions/${sessionId}`),

  // Auth / session
  createSession: () => api.post('/auth/session'),
  getSession: (id) => api.get(`/auth/session/${id}`),

  // Health
  health: () => api.get('/health', { baseURL: API_BASE }),
};

export default api;
