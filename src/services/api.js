import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/gateway',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('eduassess_token');
  const authPath = String(config.url || '').includes('/auth-service/auth/login') || String(config.url || '').includes('/auth-service/auth/register');
  if (token && !authPath) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, error => {
  const status = error.response?.status;
  const requestUrl = String(error.config?.url || '');
  const authRequest = requestUrl.includes('/auth-service/auth/login') || requestUrl.includes('/auth-service/auth/register');
  if (status === 401 && !authRequest) {
    localStorage.removeItem('eduassess_token');
    localStorage.removeItem('eduassess_session');
    window.dispatchEvent(new Event('eduassess:session-expired'));
  }
  const responseMessage = error.response?.data?.message || error.response?.data;
  const message = status === 401 && !authRequest ? 'Your session has expired. Please sign in again.' : status === 401 && authRequest ? 'Invalid email or password.' : status === 403 ? 'You do not have permission for this action.' : status === 404 ? 'The requested resource was not found.' : status >= 500 ? 'The backend service is unavailable. Please try again.' : !error.response ? 'Cannot reach the API Gateway. Check that the backend services are running.' : (responseMessage || 'Request failed.');
  return Promise.reject(new Error(typeof message === 'string' ? message : 'Request failed.'));
});

export default api;
