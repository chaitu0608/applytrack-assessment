import client from './client.js';

// Thin wrappers around the REST endpoints so components never build URLs.
export const applicationsApi = {
  list: (params) => client.get('/applications', { params }).then((r) => r.data),
  stats: () => client.get('/applications/stats').then((r) => r.data),
  create: (data) => client.post('/applications', data).then((r) => r.data),
  update: (id, data) => client.patch(`/applications/${id}`, data).then((r) => r.data),
  remove: (id) => client.delete(`/applications/${id}`),
};

export const authApi = {
  login: (data) => client.post('/auth/login', data).then((r) => r.data),
  register: (data) => client.post('/auth/register', data).then((r) => r.data),
  me: () => client.get('/auth/me').then((r) => r.data),
};
