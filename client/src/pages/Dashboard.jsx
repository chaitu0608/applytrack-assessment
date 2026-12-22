import { useCallback, useEffect, useState } from 'react';
import { applicationsApi } from '../api/applications.js';
import { parseError } from '../api/client.js';
import { useDebounce } from '../hooks.js';
import { STATUSES } from '../utils/constants.js';
import StatsBar from '../components/StatsBar.jsx';
import ApplicationList from '../components/ApplicationList.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Modal from '../components/Modal.jsx';

const PAGE_SIZE = 10;

export default function Dashboard() {
  const [filters, setFilters] = useState({ status: '', search: '', sort: 'newest', page: 1 });
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, object = edit
  const [formErrors, setFormErrors] = useState({ message: '', fields: {} });

  const search = useDebounce(filters.search);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1); // re-fetch with the current filters

  useEffect(() => {
    // Set when the filters change again before this request finishes, so a slow
    // response for old filters can't overwrite newer results.
    let stale = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = { sort: filters.sort, page: filters.page, limit: PAGE_SIZE };
        if (filters.status) params.status = filters.status;
        if (search.trim()) params.search = search.trim();
        const [list, s] = await Promise.all([applicationsApi.list(params), applicationsApi.stats()]);
        if (stale) return;
        setStats(s);
        if (filters.page > list.totalPages) {
          // The last item on this page was deleted or no longer matches the filter.
          setFilters((f) => ({ ...f, page: list.totalPages }));
          return;
        }
        setData(list);
      } catch (err) {
        if (!stale) setError(parseError(err).message);
      } finally {
        if (!stale) setLoading(false);
      }
    }

    load();
    return () => { stale = true; };
  }, [filters.status, filters.sort, filters.page, search, reloadKey]);

  // Auto-hide success messages.
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const updateFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value, page: key === 'page' ? value : 1 }));

  const openForm = (app = {}) => { setFormErrors({ message: '', fields: {} }); setEditing(app); };
  const closeForm = useCallback(() => setEditing(null), []);

  const handleSave = async (payload) => {
    try {
      if (editing._id) await applicationsApi.update(editing._id, payload);
      else await applicationsApi.create(payload);
      setNotice(editing._id ? 'Application updated' : 'Application added');
      setEditing(null);
      reload();
    } catch (err) {
      setFormErrors(parseError(err));
    }
  };

  const handleStatusChange = async (app, status) => {
    try {
      await applicationsApi.update(app._id, { status });
      setNotice(`${app.company} moved to ${status}`);
      reload();
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete ${app.role} at ${app.company}? This cannot be undone.`)) return;
    try {
      await applicationsApi.remove(app._id);
      setNotice('Application deleted');
      reload();
    } catch (err) {
      setError(parseError(err).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>My applications</h1>
        <button className="btn btn-primary" onClick={() => openForm()}>+ New application</button>
      </div>

      <StatsBar stats={stats} activeStatus={filters.status} onSelectStatus={(s) => updateFilter('status', s)} />

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search company, role or location…"
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          aria-label="Search applications"
        />
        <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={filters.sort} onChange={(e) => updateFilter('sort', e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
          <option value="updated">Recently updated</option>
        </select>
      </div>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {error && (
        <div className="alert alert-error" role="alert">
          {error} <button className="btn btn-ghost" onClick={reload}>Retry</button>
        </div>
      )}

      {loading && !data.items.length ? (
        <p className="muted center">Loading applications…</p>
      ) : (
        <ApplicationList items={data.items} onEdit={openForm} onDelete={handleDelete} onStatusChange={handleStatusChange} />
      )}

      {data.totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-ghost" disabled={filters.page <= 1} onClick={() => updateFilter('page', filters.page - 1)}>← Prev</button>
          <span className="muted">Page {filters.page} of {data.totalPages} · {data.total} total</span>
          <button className="btn btn-ghost" disabled={filters.page >= data.totalPages} onClick={() => updateFilter('page', filters.page + 1)}>Next →</button>
        </div>
      )}

      {editing && (
        <Modal title={editing._id ? 'Edit application' : 'New application'} onClose={closeForm}>
          <ApplicationForm
            initial={editing._id ? editing : null}
            onSubmit={handleSave}
            onCancel={closeForm}
            serverErrors={formErrors.fields}
            serverMessage={formErrors.message}
          />
        </Modal>
      )}
    </div>
  );
}
