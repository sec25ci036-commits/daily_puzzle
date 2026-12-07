import axios from 'axios';

export const TOKEN_KEY = 'dp_token';

const api = axios.create({ baseURL: `${import.meta.env.VITE_API_URL || ''}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any axios error into a friendly string (and optional field errors)
export function getError(err) {
  const data = err.response?.data;
  return {
    message: data?.error || (err.request ? 'Cannot reach the server. Is it running?' : 'Something went wrong.'),
    fields: data?.details || {},
  };
}

export default api;
