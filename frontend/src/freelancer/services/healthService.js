import { apiRequest } from './apiClient.js';

export function checkBackendHealth(signal) {
  return apiRequest('/health', { signal });
}
