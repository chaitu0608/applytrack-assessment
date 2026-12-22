import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApplicationForm, { validateApplication } from '../components/ApplicationForm.jsx';

describe('validateApplication', () => {
  const base = { company: 'Acme', role: 'Intern', jobUrl: '', appliedDate: '2026-01-10', followUpDate: '' };

  it('accepts valid input', () => {
    expect(validateApplication(base)).toEqual({});
  });

  it('flags missing required fields, bad URLs and follow-up before applied date', () => {
    const errors = validateApplication({ ...base, company: ' ', role: '', jobUrl: 'acme.com', followUpDate: '2026-01-01' });
    expect(Object.keys(errors).sort()).toEqual(['company', 'followUpDate', 'jobUrl', 'role']);
  });
});

describe('<ApplicationForm />', () => {
  it('shows errors and does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn();
    render(<ApplicationForm onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: /add application/i }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
  });

  it('submits a clean payload when the form is valid', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ApplicationForm onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.type(screen.getByLabelText(/company/i), 'Frigga Cloud');
    await userEvent.type(screen.getByLabelText(/^role/i), 'SDE Intern');
    await userEvent.selectOptions(screen.getByLabelText(/status/i), 'interview');
    await userEvent.click(screen.getByRole('button', { name: /add application/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ company: 'Frigga Cloud', role: 'SDE Intern', status: 'interview' });
  });

  it('pre-fills values when editing and shows server-side errors', () => {
    render(
      <ApplicationForm
        initial={{ _id: '1', company: 'Acme', role: 'Dev', status: 'offer', appliedDate: '2026-02-01T00:00:00.000Z' }}
        onSubmit={() => {}}
        onCancel={() => {}}
        serverErrors={{ role: 'Role is too long' }}
        serverMessage="Validation failed"
      />
    );
    expect(screen.getByLabelText(/company/i)).toHaveValue('Acme');
    expect(screen.getByLabelText(/applied on/i)).toHaveValue('2026-02-01');
    expect(screen.getByText('Role is too long')).toBeInTheDocument();
    expect(screen.getByText('Validation failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});
