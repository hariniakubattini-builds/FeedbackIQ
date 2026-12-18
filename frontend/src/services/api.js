const BASE_URL = import.meta.env.VITE_API_URL || '';

export function getToken() {
  return localStorage.getItem('feedbackiq_token') || sessionStorage.getItem('feedbackiq_token');
}

export function setToken(token, remember = true) {
  if (remember) {
    localStorage.setItem('feedbackiq_token', token);
    sessionStorage.removeItem('feedbackiq_token');
  } else {
    sessionStorage.setItem('feedbackiq_token', token);
    localStorage.removeItem('feedbackiq_token');
  }
}

export function clearToken() {
  localStorage.removeItem('feedbackiq_token');
  sessionStorage.removeItem('feedbackiq_token');
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;
  const token = getToken();

  const finalHeaders = { ...headers };
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: finalHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}
