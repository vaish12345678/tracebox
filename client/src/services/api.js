import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

let memoryToken = null;
let onUnauthorizedHandler = null;

export function setAuthToken(token) {
  memoryToken = token || null;
}

export function getAuthToken() {
  return memoryToken;
}

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || API_BASE).replace(/\/$/, '');
