import axios from 'axios';

const viteEnv = (import.meta as any).env as Record<string, string | undefined>;
const API_URL = viteEnv?.VITE_API_URL || process.env.API_URL || 'http://localhost:8000';

export const api = axios.create({ baseURL: `${API_URL}/api` });

/** The backend explains errors in `detail`; fall back to the given message. */
export const getErrorMessage = (error: unknown, fallback: string): string => {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : undefined;
  return typeof detail === 'string' ? detail : fallback;
};
