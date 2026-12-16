import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  __retryCount?: number;
}

export const api = axios.create({
  baseURL,
  // Render's free instances can take just over 50 seconds to wake after inactivity.
  timeout: 70000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('talenttrail_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const isTransient =
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      status === 502 ||
      status === 503 ||
      status === 504;

    const method = (config?.method || 'get').toLowerCase();
    const canRetry = Boolean(config && isTransient && (method === 'get' || config.url?.includes('/ai/')));

    if (canRetry && config) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < 2) {
        config.__retryCount += 1;
        const delay = config.__retryCount * 500;
        await new Promise((resolve) => setTimeout(resolve, delay));
        return api(config);
      }
    }

    console.error('API Error:', error.message, config?.url);
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong') {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ECONNABORTED') {
      return 'Request took longer than expected. Please check your connection and try again.';
    }
    return (err.response?.data as { error?: string } | undefined)?.error || err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
