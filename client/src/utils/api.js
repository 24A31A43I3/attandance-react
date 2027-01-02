const API_BASE = '/api';

export async function apiRequest(path, options = {}) {
  const config = {
    method: options.method || 'GET',
    credentials: 'include',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  };

  if (options.body !== undefined) {
    config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
  }

  let response;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await fetch(`${API_BASE}${path}`, config);
      break;
    } catch (netErr) {
      if (attempt === 1) {
        const err = new Error(
          'Unable to reach the server. Please check your connection or verify the server is running, then try again.'
        );
        err.isNetworkError = true;
        err.cause = netErr;
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }

  if (options.rawResponse) {
    if (!response.ok) {
      const errData = await response.json().catch(() => ({ message: 'Request failed' }));
      const err = new Error(errData.message || 'Request failed');
      err.status = response.status;
      throw err;
    }
    return response;
  }

  const data = await response.json().catch(() => ({
    success: false,
    message: 'Unexpected server response',
  }));

  if (!response.ok) {
    if (response.status === 401 && !options.skipAuthRedirect) {
      window.location.hash = '#/';
    }
    const err = new Error(data.message || `HTTP Error ${response.status}`);
    err.status = response.status;
    err.details = data.details || null;
    throw err;
  }

  return data;
}

export function getRoleDashboardPath(role) {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'CR':
    case 'GR':
      return '/cr-gr';
    case 'TEACHER':
      return '/teacher';
    case 'HOD':
      return '/hod';
    case 'STUDENT':
      return '/student';
    default:
      return '/';
  }
}

export const ALL_SECTIONS = [
  'II-A', 'II-B', 'II-C',
  'III-A', 'III-B', 'III-C',
  'IV-A', 'IV-B', 'IV-C',
];

export const YEAR_SECTIONS_MAP = {
  II: ['II-A', 'II-B', 'II-C'],
  III: ['III-A', 'III-B', 'III-C'],
  IV: ['IV-A', 'IV-B', 'IV-C'],
};
