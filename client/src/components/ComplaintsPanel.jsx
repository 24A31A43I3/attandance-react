import React, { useEffect, useState } from 'react';
import { ALL_SECTIONS, apiRequest } from '../utils/api';
import { useUI } from '../context/UIContext';
import { ComplaintStatusBadge, formatDateTimeIST } from '../utils/formatters';
import RollSuggestInput from './RollSuggestInput';

export default function ComplaintsPanel() {
  const { showToast } = useUI();
  const [statusFilter, setStatusFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState({ total: 0, open: 0, inReview: 0, resolved: 0 });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(null);
  const [editStatus, setEditStatus] = useState('OPEN');
  const [editRemarks, setEditRemarks] = useState('');

  const loadComplaints = async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (sectionFilter) params.set('sectionCode', sectionFilter);
    if (search.trim()) params.set('search', search.trim());

    try {
      setLoading(true);
      const res = await apiRequest(`/complaints?${params.toString()}`);
      setCounts(res.data.counts || { total: 0, open: 0, inReview: 0, resolved: 0 });
      setComplaints(res.data.complaints || []);
    } catch (err) {
      showToast(err.message || 'Failed to load complaints.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, [statusFilter, sectionFilter]);

  const handleSaveUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/complaints/${editing._id}`, {
        method: 'PATCH',
        body: { status: editStatus, adminRemarks: editRemarks.trim() },
      });
      setEditing(null);
      showToast('Complaint updated.', 'success');
      await loadComplaints();
    } catch (err) {
      showToast(err.message || 'Failed to update complaint.', 'danger');
    }
  };

  return (
    <>
      <div className="row g-3 mb-3">
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Total Complaints</div>
            <div className="stat-value text-primary">{counts.total}</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Open</div>
            <div className="stat-value text-danger">{counts.open}</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">In Review</div>
            <div className="stat-value text-warning">{counts.inReview}</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Resolved</div>
            <div className="stat-value text-success">{counts.resolved}</div>
          </div>
        </div>
      </div>

      <div className="card mb-3">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-3 col-6">
              <label className="form-label small fw-semibold">Status</label>
              <select
                className="form-select form-select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div className="col-md-3 col-6">
              <label className="form-label small fw-semibold">Section</label>
              <select
                className="form-select form-select-sm"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
              >
                <option value="">All Sections</option>
                {ALL_SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4 col-8">
              <label className="form-label small fw-semibold">Search</label>
              <RollSuggestInput
                students={complaints.map((c) => ({
                  rollNumber: c.rollNumber || c.studentRollNumber || '',
                  name: c.studentName || c.name || '',
                  sectionCode: c.sectionCode || '',
                }))}
                placeholder="Roll no, student name, or subject..."
                value={search}
                onChange={setSearch}
                onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
              />
            </div>
            <div className="col-md-2 col-4">
              <button className="btn btn-sm btn-primary w-100 fw-semibold" onClick={loadComplaints}>
                Filter
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Submitted</th>
                <th>Student</th>
                <th>Category &amp; Complaint</th>
                <th>Status</th>
                <th>Remarks</th>
                <th className="text-end">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    Loading complaints...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    No complaints found.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c._id}>
                    <td className="small text-nowrap">{formatDateTimeIST(c.createdAt)}</td>
                    <td>
                      <span className="roll-chip">{c.rollNumber}</span>
                      <div className="small fw-semibold mt-1">{c.studentName || '-'}</div>
                      <div className="small text-muted">{c.sectionCode}</div>
                    </td>
                    <td>
                      <span className="badge text-bg-light border text-dark mb-1">{c.category}</span>
                      <div className="fw-semibold small">{c.subject}</div>
                      <div className="small text-muted">{c.description}</div>
                    </td>
                    <td>
                      <ComplaintStatusBadge status={c.status} />
                    </td>
                    <td className="small">
                      {c.adminRemarks ? <div>{c.adminRemarks}</div> : <span className="text-muted">-</span>}
                      {c.resolvedByName && (
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          &mdash; {c.resolvedByName} ({c.resolvedByRole})
                        </div>
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => {
                          setEditing(c);
                          setEditStatus(c.status);
                          setEditRemarks(c.adminRemarks || '');
                        }}
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleSaveUpdate}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Update Student Complaint</h5>
                    <button type="button" className="btn-close" onClick={() => setEditing(null)} />
                  </div>
                  <div className="modal-body">
                    <div className="mb-2 small text-muted">
                      {editing.rollNumber} ({editing.sectionCode}) &mdash; {editing.subject}
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Status</label>
                      <select
                        className="form-select form-select-sm"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        required
                      >
                        <option value="OPEN">Open</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="REJECTED">Rejected</option>
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">HOD / Admin Remarks</label>
                      <textarea
                        className="form-control form-control-sm"
                        rows="3"
                        maxLength={500}
                        placeholder="Add action taken or remarks visible to the student..."
                        value={editRemarks}
                        onChange={(e) => setEditRemarks(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-primary fw-semibold">
                      Save Update
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}
    </>
  );
}
