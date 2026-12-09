const TOKEN_KEY = 'taskflow.token';

export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

let unauthorizedHandler = () => {};
/** Appelé quand une session existante est refusée (jeton expiré ou révoqué). */
export function onUnauthorized(fn) {
  unauthorizedHandler = fn;
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Construit la chaîne de requête en ignorant les valeurs vides. */
export function toQueryString(query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export async function request(path, { method = 'GET', body, query } = {}) {
  const token = tokenStore.get();
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (res.ok) return data;

  const error = data?.error ?? {};
  if (res.status === 401 && token && !path.startsWith('/auth/login')) unauthorizedHandler();
  throw new ApiError(
    res.status,
    error.code ?? 'HTTP_ERROR',
    error.message ?? `Erreur inattendue du serveur (${res.status}).`,
    error.fields,
  );
}

export const api = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
  updateProfile: (body) => request('/users/me', { method: 'PATCH', body }),
  changePassword: (body) => request('/users/me/password', { method: 'PUT', body }),
  contacts: () => request('/users/contacts'),

  dashboard: (scope) => request('/dashboard', { query: { scope } }),

  tasks: (query) => request('/tasks', { query }),
  task: (id) => request(`/tasks/${id}`),
  createTask: (body) => request('/tasks', { method: 'POST', body }),
  updateTask: (id, body) => request(`/tasks/${id}`, { method: 'PATCH', body }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
  comments: (id) => request(`/tasks/${id}/comments`),
  addComment: (id, body) => request(`/tasks/${id}/comments`, { method: 'POST', body }),

  projects: () => request('/projects'),
  project: (id) => request(`/projects/${id}`),
  createProject: (body) => request('/projects', { method: 'POST', body }),
  updateProject: (id, body) => request(`/projects/${id}`, { method: 'PATCH', body }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  addMember: (id, body) => request(`/projects/${id}/members`, { method: 'POST', body }),
  setMemberRole: (id, userId, role) => request(`/projects/${id}/members/${userId}`, { method: 'PATCH', body: { role } }),
  removeMember: (id, userId) => request(`/projects/${id}/members/${userId}`, { method: 'DELETE' }),
};
