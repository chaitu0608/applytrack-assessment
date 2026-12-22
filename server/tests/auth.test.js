import { describe, it, expect } from 'vitest';
import User from '../src/models/User.js';
import { api, registerUser } from './helpers.js';

describe('Auth API', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Chaitanya', email: 'Chai@Example.com', password: 'supersecret' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({ name: 'Chaitanya', email: 'chai@example.com' });
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: 'chai@example.com' }).select('+password');
    expect(stored.password).not.toBe('supersecret');
  });

  it('rejects invalid registration data with field-level details', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'nope', password: '123' });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('rejects duplicate emails with 409', async () => {
    await registerUser({ email: 'dup@test.dev' });
    const res = await api().post('/api/auth/register').send({ name: 'Other', email: 'dup@test.dev', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('logs in with correct credentials and rejects wrong ones', async () => {
    const { body } = await registerUser();
    const ok = await api().post('/api/auth/login').send({ email: body.email, password: body.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTypeOf('string');

    const bad = await api().post('/api/auth/login').send({ email: body.email, password: 'wrongpass' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.message).toBe('Invalid email or password');
  });

  it('returns the current user for a valid token and 401 otherwise', async () => {
    const { token } = await registerUser();
    const me = await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toMatch(/@test\.dev$/);

    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });

  it('rejects passwords beyond the 72 bytes bcrypt can actually compare', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Long', email: 'long@test.dev', password: 'a'.repeat(73) });
    expect(res.status).toBe(400);
  });
});
