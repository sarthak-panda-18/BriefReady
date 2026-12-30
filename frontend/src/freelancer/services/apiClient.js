const API_BASE_URL = (import.meta.env.VITE_FREELANCER_API_URL || '/api/freelancer').replace(/\/$/, '');
const API_ROOT_URL = API_BASE_URL;

async function requestWithBase(baseUrl, endpoint, options = {}) {
  const { headers = {}, token, ...rest } = options;
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const response = await fetch(`${baseUrl}${normalizedEndpoint}`, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function apiRequest(endpoint, options = {}) {
  return requestWithBase(API_BASE_URL, endpoint, options);
}

export function rootApiRequest(endpoint, options = {}) {
  return requestWithBase(API_ROOT_URL, endpoint, options);
}

export { API_BASE_URL, API_ROOT_URL };
