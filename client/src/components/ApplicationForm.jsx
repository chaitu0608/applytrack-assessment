import { useState } from 'react';
import FormField from './FormField.jsx';
import { STATUSES } from '../utils/constants.js';
import { toInputDate, todayInputDate } from '../utils/format.js';

const EMPTY = {
  company: '', role: '', status: 'applied', location: '', jobUrl: '',
  salary: '', appliedDate: '', followUpDate: '', notes: '',
};

// Client-side checks mirror the server rules so users get instant feedback.
// The server still validates everything - this is only for UX.
export function validateApplication(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  if (!values.role.trim()) errors.role = 'Role is required';
  if (values.jobUrl && !/^https?:\/\/\S+$/i.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Job URL must start with http:// or https://';
  }
  if (values.followUpDate && values.appliedDate && values.followUpDate < values.appliedDate) {
    errors.followUpDate = 'Follow-up cannot be before the applied date';
  }
  return errors;
}

export default function ApplicationForm({ initial, onSubmit, onCancel, serverErrors = {}, serverMessage = '' }) {
  const [values, setValues] = useState(() =>
    initial
      ? { ...EMPTY, ...initial, appliedDate: toInputDate(initial.appliedDate), followUpDate: toInputDate(initial.followUpDate) }
      : { ...EMPTY, appliedDate: todayInputDate() }
  );
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const allErrors = { ...serverErrors, ...errors };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateApplication(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    // Send only fields the API knows about.
    const payload = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, values[k]]));
    setSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {serverMessage && <div className="alert alert-error span-2" role="alert">{serverMessage}</div>}
      <FormField label="Company *" name="company" value={values.company} onChange={handleChange} error={allErrors.company} autoFocus />
      <FormField label="Role *" name="role" value={values.role} onChange={handleChange} error={allErrors.role} />
      <FormField label="Status" name="status" as="select" value={values.status} onChange={handleChange} error={allErrors.status}>
        {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </FormField>
      <FormField label="Location" name="location" value={values.location} onChange={handleChange} error={allErrors.location} placeholder="Remote, Pune…" />
      <FormField label="Job URL" name="jobUrl" value={values.jobUrl} onChange={handleChange} error={allErrors.jobUrl} placeholder="https://…" />
      <FormField label="Salary / stipend" name="salary" value={values.salary} onChange={handleChange} error={allErrors.salary} />
      <FormField label="Applied on" name="appliedDate" type="date" value={values.appliedDate} onChange={handleChange} error={allErrors.appliedDate} />
      <FormField label="Follow up on" name="followUpDate" type="date" value={values.followUpDate} onChange={handleChange} error={allErrors.followUpDate} />
      <div className="span-2">
        <FormField label="Notes" name="notes" as="textarea" rows={3} value={values.notes} onChange={handleChange} error={allErrors.notes} placeholder="Contacts, interview rounds, prep…" />
      </div>
      <div className="form-actions span-2">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add application'}
        </button>
      </div>
    </form>
  );
}
