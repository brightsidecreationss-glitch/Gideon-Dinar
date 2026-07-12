const BASE = '/api';

async function handle(res) {
  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const message = (body && body.error) || res.statusText;
    throw new Error(message);
  }
  return body;
}

function get(path) {
  return fetch(`${BASE}${path}`).then(handle);
}

function send(method, path, body) {
  const isForm = body instanceof FormData;
  return fetch(`${BASE}${path}`, {
    method,
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  }).then(handle);
}

export const courses = {
  list: (archived) => get(`/courses${archived ? `?archived=${archived}` : ''}`),
  get: (id) => get(`/courses/${id}`),
  create: (data) => send('POST', '/courses', data),
  update: (id, data) => send('PUT', `/courses/${id}`, data),
  remove: (id) => send('DELETE', `/courses/${id}`),
  duplicate: (id, data) => send('POST', `/courses/${id}/duplicate`, data),
};

export const students = {
  listByCourse: (courseId, q) => get(`/students/course/${courseId}${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  create: (data) => send('POST', '/students', data),
  update: (id, data) => send('PUT', `/students/${id}`, data),
  remove: (id) => send('DELETE', `/students/${id}`),
  importCsv: (courseId, file) => {
    const form = new FormData();
    form.append('file', file);
    return send('POST', `/students/course/${courseId}/import`, form);
  },
};

export const materials = {
  listByCourse: (courseId, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return get(`/materials/course/${courseId}${qs ? `?${qs}` : ''}`);
  },
  create: (data) => send('POST', '/materials', data),
  update: (id, data) => send('PUT', `/materials/${id}`, data),
  remove: (id) => send('DELETE', `/materials/${id}`),
};

export const assignments = {
  listByCourse: (courseId) => get(`/assignments/course/${courseId}`),
  get: (id) => get(`/assignments/${id}`),
  create: (data) => send('POST', '/assignments', data),
  update: (id, data) => send('PUT', `/assignments/${id}`, data),
  remove: (id) => send('DELETE', `/assignments/${id}`),
};

export const grades = {
  forAssignment: (assignmentId) => get(`/grades/assignment/${assignmentId}`),
  upsert: (data) => send('PUT', '/grades', data),
  sheet: (courseId) => get(`/grades/course/${courseId}/sheet`),
};

export const readings = {
  listByCourse: (courseId, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return get(`/readings/course/${courseId}${qs ? `?${qs}` : ''}`);
  },
  create: (data) => send('POST', '/readings', data),
  update: (id, data) => send('PUT', `/readings/${id}`, data),
  remove: (id) => send('DELETE', `/readings/${id}`),
};

export const dashboard = {
  get: () => get('/dashboard'),
};

export function exportUrl(path) {
  return `${BASE}/exports${path}`;
}
