import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach Firebase auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error attaching auth token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: handle errors globally
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const { response, config } = error;

    if (response) {
      switch (response.status) {
        case 401:
          // Skip redirect for auth sync calls (login/signup) — those are non-blocking
          if (config?.url?.includes('/auth/login') || config?.url?.includes('/auth/signup')) {
            break;
          }
          // Token expired or invalid - clear stored token and redirect to login
          localStorage.removeItem('authToken');
          if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
            window.location.href = '/login';
          }
          break;

        case 403:
          console.error('Access forbidden. You may need to upgrade your plan.');
          break;

        case 429:
          console.error('Rate limit exceeded. Please try again later.');
          break;

        case 500:
          console.error('Server error. Please try again later.');
          break;

        default:
          break;
      }
    } else if (error.request) {
      console.error('Network error. Please check your connection.');
    }

    return Promise.reject(error);
  }
);

export default api;
