import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Central axios instance. withCredentials lets the httpOnly auth cookie flow.
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Attach the JWT from localStorage (fallback for environments without cookies).
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize error messages for the UI.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Something went wrong';
    const details = error.response?.data?.error?.details;
    return Promise.reject({ message, details, status: error.response?.status });
  },
);

export default api;
