import request from 'supertest';
import app from '../src/app.js';

export const api = () => request(app);

let counter = 0;
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}@test.dev`, password: 'password123', ...overrides };
  const res = await api().post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user, body };
}
