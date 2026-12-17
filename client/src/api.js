/** An API error carrying the server's message and per-field errors, e.g. { value: 'Please enter a glucose value.' }. */
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(method, url, body) {
  const res = await fetch(`/api${url}`, {
    method,
    credentials: 'include', // send the httpOnly login cookie
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || 'Something went wrong. Please try again.', data.errors);
  return data;
}

export const api = {
  me: () => request('GET', '/auth/me'),
  register: (body) => request('POST', '/auth/register', body),
  login: (body) => request('POST', '/auth/login', body),
  logout: () => request('POST', '/auth/logout'),

  listReadings: ({ page = 1, limit = 10, from, to } = {}) => {
    const params = new URLSearchParams({ page, limit });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return request('GET', `/readings?${params}`);
  },
  createReading: (body) => request('POST', '/readings', body),
  updateReading: (id, body) => request('PUT', `/readings/${id}`, body),
  deleteReading: (id) => request('DELETE', `/readings/${id}`),

  reports: (date) => request('GET', `/reports?date=${date}`),
};
