import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../context/AuthContext.jsx';
import { authApi } from '../api/applications.js';
import { TOKEN_KEY } from '../api/client.js';

vi.mock('../api/applications.js', () => ({ authApi: { me: vi.fn() } }));

function Probe() {
  const { user, loading, error, retry } = useAuth();
  if (loading) return <p>loading</p>;
  if (error) return <button onClick={retry}>retry</button>;
  return <p>{user ? user.name : 'signed out'}</p>;
}
const renderProbe = () => render(<AuthProvider><Probe /></AuthProvider>);

describe('<AuthProvider /> session restore', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.setItem(TOKEN_KEY, 'token');
  });

  it('keeps the session when the server is unreachable, and can retry', async () => {
    authApi.me.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce({ user: { name: 'Asha' } });
    renderProbe();
    await userEvent.click(await screen.findByRole('button', { name: 'retry' }));
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBe('token');
  });

  it('clears the session when the server rejects the token', async () => {
    authApi.me.mockRejectedValueOnce({ response: { status: 401 } });
    renderProbe();
    expect(await screen.findByText('signed out')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
