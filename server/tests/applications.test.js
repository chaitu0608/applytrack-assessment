import { describe, it, expect, beforeEach } from 'vitest';
import Application from '../src/models/Application.js';
import { api, registerUser } from './helpers.js';

let token;
const auth = (req) => req.set('Authorization', `Bearer ${token}`);
const create = (data) => auth(api().post('/api/applications')).send(data);

beforeEach(async () => {
  ({ token } = await registerUser());
});

describe('Applications API', () => {
  it('requires authentication', async () => {
    const res = await api().get('/api/applications');
    expect(res.status).toBe(401);
  });

  it('creates an application with defaults and stores it in MongoDB', async () => {
    const res = await create({ company: 'Frigga Cloud', role: 'SDE Intern' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ company: 'Frigga Cloud', role: 'SDE Intern', status: 'applied' });

    const inDb = await Application.findById(res.body._id);
    expect(inDb).not.toBeNull();
    expect(inDb.company).toBe('Frigga Cloud');
  });

  it('validates input: required fields, enums, URLs and unknown fields', async () => {
    expect((await create({ role: 'Intern' })).status).toBe(400);
    expect((await create({ company: 'X', role: 'Y', status: 'ghosted' })).status).toBe(400);
    expect((await create({ company: 'X', role: 'Y', jobUrl: 'not a url' })).status).toBe(400);
    expect((await create({ company: 'X', role: 'Y', user: 'someone-else' })).status).toBe(400);
  });

  it('lists with status filter, search, sort and pagination', async () => {
    await create({ company: 'Alpha', role: 'Backend', status: 'applied', appliedDate: '2026-01-01' });
    await create({ company: 'Beta', role: 'Frontend', status: 'interview', appliedDate: '2026-02-01' });
    await create({ company: 'Gamma', role: 'Backend', status: 'applied', appliedDate: '2026-03-01' });

    const all = await auth(api().get('/api/applications'));
    expect(all.body.total).toBe(3);
    expect(all.body.items.map((a) => a.company)).toEqual(['Gamma', 'Beta', 'Alpha']); // newest first

    const applied = await auth(api().get('/api/applications?status=applied'));
    expect(applied.body.total).toBe(2);

    const search = await auth(api().get('/api/applications?search=front'));
    expect(search.body.items.map((a) => a.company)).toEqual(['Beta']);

    const page2 = await auth(api().get('/api/applications?limit=2&page=2&sort=company'));
    expect(page2.body).toMatchObject({ total: 3, totalPages: 2, page: 2 });
    expect(page2.body.items.map((a) => a.company)).toEqual(['Gamma']);

    expect((await auth(api().get('/api/applications?status=bogus'))).status).toBe(400);
  });

  it('treats regex characters in search literally', async () => {
    await create({ company: 'C++ Corp', role: 'Dev' });
    const res = await auth(api().get(`/api/applications?search=${encodeURIComponent('C++')}`));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  it('updates and deletes an application', async () => {
    const { body: created } = await create({ company: 'Acme', role: 'Intern' });

    const upd = await auth(api().patch(`/api/applications/${created._id}`)).send({ status: 'offer', notes: 'Yay' });
    expect(upd.status).toBe(200);
    expect(upd.body).toMatchObject({ status: 'offer', notes: 'Yay', company: 'Acme' });

    expect((await auth(api().patch(`/api/applications/${created._id}`)).send({})).status).toBe(400);

    expect((await auth(api().delete(`/api/applications/${created._id}`))).status).toBe(204);
    expect(await Application.findById(created._id)).toBeNull();
    expect((await auth(api().get(`/api/applications/${created._id}`))).status).toBe(404);
  });

  it("does not let one user read, edit or delete another user's applications", async () => {
    const { body: mine } = await create({ company: 'Private', role: 'Secret' });
    const { token: otherToken } = await registerUser();
    const other = (req) => req.set('Authorization', `Bearer ${otherToken}`);

    expect((await other(api().get(`/api/applications/${mine._id}`))).status).toBe(404);
    expect((await other(api().patch(`/api/applications/${mine._id}`)).send({ status: 'rejected' })).status).toBe(404);
    expect((await other(api().delete(`/api/applications/${mine._id}`))).status).toBe(404);
    expect((await other(api().get('/api/applications'))).body.total).toBe(0);
  });

  it('does not let a PATCH change ownership, and leaves the record untouched on rejection', async () => {
    const { body: mine } = await create({ company: 'Private', role: 'Secret', status: 'applied' });
    const { token: otherToken, user: otherUser } = await registerUser();
    const other = (req) => req.set('Authorization', `Bearer ${otherToken}`);

    // The owner tries to hand the application to another account.
    const res = await auth(api().patch(`/api/applications/${mine._id}`)).send({ user: otherUser._id, status: 'offer' });
    expect(res.status).toBe(400);

    const inDb = await Application.findById(mine._id);
    expect(String(inDb.user)).toBe(String(mine.user));
    expect(inDb.status).toBe('applied'); // valid fields in the rejected body were not applied either

    expect((await other(api().get(`/api/applications/${mine._id}`))).status).toBe(404);

    // A cross-user PATCH is refused and does not modify the record.
    expect((await other(api().patch(`/api/applications/${mine._id}`)).send({ status: 'rejected' })).status).toBe(404);
    expect((await Application.findById(mine._id)).status).toBe('applied');
  });

  it('returns 400 for malformed ids', async () => {
    expect((await auth(api().get('/api/applications/not-an-id'))).status).toBe(400);
  });

  it('computes stats per status, response rate and upcoming follow-ups', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString();
    await create({ company: 'A', role: 'r', status: 'wishlist' });
    await create({ company: 'B', role: 'r', status: 'applied', followUpDate: tomorrow });
    await create({ company: 'C', role: 'r', status: 'interview' });
    await create({ company: 'D', role: 'r', status: 'rejected', followUpDate: tomorrow });

    const res = await auth(api().get('/api/applications/stats'));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
    expect(res.body.byStatus).toEqual({ wishlist: 1, applied: 1, interview: 1, offer: 0, rejected: 1 });
    expect(res.body.responseRate).toBe(67); // 2 of 3 submitted got a response
    expect(res.body.upcomingFollowUps.map((a) => a.company)).toEqual(['B']); // closed ones excluded
  });
});

describe('Date handling', () => {
  it('stores null dates as null, not as 1 Jan 1970', async () => {
    const res = await create({ company: 'A', role: 'r', appliedDate: null, followUpDate: null });
    expect(res.status).toBe(201);
    expect(res.body.appliedDate).toBeNull();
    expect(res.body.followUpDate).toBeNull();
  });

  it('clears a follow-up date when the form sends an empty string', async () => {
    const { body } = await create({ company: 'A', role: 'r', appliedDate: '2026-01-01', followUpDate: '2026-01-05' });
    const res = await auth(api().patch(`/api/applications/${body._id}`)).send({ followUpDate: '' });
    expect(res.status).toBe(200);
    expect(res.body.followUpDate).toBeNull();
  });

  it('rejects a follow-up before the applied date on create and on partial update', async () => {
    const bad = await create({ company: 'A', role: 'r', appliedDate: '2026-02-10', followUpDate: '2026-02-01' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details[0].field).toBe('followUpDate');

    const { body } = await create({ company: 'A', role: 'r', appliedDate: '2026-02-10', followUpDate: '2026-02-10' });
    const upd = await auth(api().patch(`/api/applications/${body._id}`)).send({ appliedDate: '2026-02-11' });
    expect(upd.status).toBe(400);
  });

  it('rejects a partial update moving followUpDate before the stored appliedDate, leaving the record unchanged', async () => {
    const { body } = await create({ company: 'A', role: 'r', appliedDate: '2026-02-10', followUpDate: '2026-02-15' });
    const before = await Application.findById(body._id);

    const upd = await auth(api().patch(`/api/applications/${body._id}`)).send({ followUpDate: '2026-02-01' });
    expect(upd.status).toBe(400);
    expect(upd.body.error.details[0].field).toBe('followUpDate');

    const after = await Application.findById(body._id);
    expect(after.appliedDate.toISOString()).toBe(before.appliedDate.toISOString());
    expect(after.followUpDate.toISOString()).toBe(before.followUpDate.toISOString());
  });

  it('includes a follow-up due today in the stats', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await create({ company: 'Today', role: 'r', appliedDate: today, followUpDate: today });
    const res = await auth(api().get('/api/applications/stats'));
    expect(res.body.upcomingFollowUps.map((a) => a.company)).toEqual(['Today']);
  });
});

describe('General API behaviour', () => {
  it('returns 413 for oversized bodies and 400 for malformed URLs, not 500', async () => {
    const big = await api().post('/api/auth/login').send({ email: 'a@b.co', password: 'x'.repeat(150 * 1024) });
    expect(big.status).toBe(413);
    expect((await auth(api().get('/api/applications/%E0%A4%A'))).status).toBe(400);
  });

  it('reports health and returns JSON 404s for unknown routes', async () => {
    expect((await api().get('/api/health')).body.status).toBe('ok');
    const res = await api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });

  it('handles malformed JSON bodies', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });
});
