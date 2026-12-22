import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dashboard from '../pages/Dashboard.jsx';
import { applicationsApi } from '../api/applications.js';

vi.mock('../api/applications.js', () => ({
  applicationsApi: { list: vi.fn(), stats: vi.fn(), update: vi.fn(), create: vi.fn(), remove: vi.fn() },
}));

const app = (company, status = 'applied') => ({ _id: company, company, role: 'Intern', status, appliedDate: '2026-01-01' });
const page = (items, extra = {}) => ({ items, total: items.length, totalPages: 1, ...extra });

beforeEach(() => {
  vi.resetAllMocks();
  applicationsApi.stats.mockResolvedValue({
    total: 0, responseRate: 0, upcomingFollowUps: [],
    byStatus: { wishlist: 0, applied: 0, interview: 0, offer: 0, rejected: 0 },
  });
});

describe('<Dashboard />', () => {
  it('ignores a slow response for an older filter', async () => {
    let resolveSlow;
    applicationsApi.list.mockImplementation(({ status }) => {
      if (status === 'applied') return new Promise((r) => { resolveSlow = r; });
      if (status === 'offer') return Promise.resolve(page([app('OfferCo', 'offer')]));
      return Promise.resolve(page([app('AnyCo')]));
    });
    render(<Dashboard />);
    await screen.findByText('AnyCo');

    const filter = screen.getByLabelText('Filter by status');
    await userEvent.selectOptions(filter, 'applied');
    await userEvent.selectOptions(filter, 'offer');
    await screen.findByText('OfferCo');

    resolveSlow(page([app('StaleCo')]));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText('OfferCo')).toBeInTheDocument();
    expect(screen.queryByText('StaleCo')).not.toBeInTheDocument();
  });

  it('steps back when the current page no longer exists', async () => {
    let moved = false;
    applicationsApi.update.mockImplementation(async () => { moved = true; });
    applicationsApi.list.mockImplementation(async (params) => {
      if (params.page === 2) return moved ? page([], { total: 10 }) : page([app('LastCo')], { total: 11, totalPages: 2 });
      return page([app('FirstCo')], moved ? { total: 10 } : { total: 11, totalPages: 2 });
    });
    render(<Dashboard />);
    await userEvent.click(await screen.findByRole('button', { name: /next/i }));
    await screen.findByText('LastCo');
    await userEvent.selectOptions(screen.getByLabelText('Change status for LastCo'), 'offer');

    await waitFor(() => expect(screen.getByText('FirstCo')).toBeInTheDocument());
  });
});
