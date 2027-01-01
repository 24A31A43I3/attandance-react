import React, { useEffect, useState } from 'react';
import AppShell from '../components/AppShell';
import SubmitSuccessModal from '../components/SubmitSuccessModal';
import { useUI } from '../context/UIContext';
import { apiRequest } from '../utils/api';
import { StatusBadge } from '../utils/formatters';

function CrGrContent({ user }) {
  const { showToast, setLoading } = useUI();
  const [date, setDate] = useState(null);
  const [sectionData, setSectionData] = useState(null);
  const [roster, setRoster] = useState([]);
  const [isFinalized, setIsFinalized] = useState(false);
  const [isEditingOneTime, setIsEditingOneTime] = useState(false);

  const [suffixInput, setSuffixInput] = useState('');
  const [bulkStatus, setBulkStatus] = useState('PRESENT');
  const [previewError, setPreviewError] = useState('');
  const [generatedRolls, setGeneratedRolls] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitSuccessData, setSubmitSuccessData] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const loadSectionAttendance = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/section?sectionCode=${encodeURIComponent(user.assignedSection)}`);
      const data = res.data;
      setSectionData(data);
      setDate(data.date);
      const locked = (data.isFinalized && !data.allowDevResubmission) || Boolean(data.isHoliday);
      setIsFinalized(locked);
      setRoster(
        data.records.map((r) => ({
          studentId: r.studentId,
          rollNumber: r.rollNumber,
          suffix: r.suffix,
          name: r.name,
          status: r.status,
        }))
      );
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSectionAttendance();
  }, [user.assignedSection]);

  const presentCount = roster.filter((r) => r.status === 'PRESENT').length;
  const absentCount = roster.filter((r) => r.status === 'ABSENT').length;
  const notMarkedCount = roster.filter((r) => r.status === 'NOT_MARKED').length;

  const handlePreview = async () => {
    setPreviewError('');
    if (!suffixInput.trim()) {
      setPreviewError('Please enter at least one 2-character roll suffix.');
      return;
    }
    try {
      setLoading(true);
      const res = await apiRequest('/attendance/preview', {
        method: 'POST',
        body: { sectionCode: user.assignedSection, suffixInput, selectedStatus: bulkStatus },
      });
      const rolls = res.data.enteredRollNumbers || [];
      const enteredSet = new Set(rolls);
      const nextRoster = roster.map((s) => (enteredSet.has(s.rollNumber) ? { ...s, status: bulkStatus } : s));
      setRoster(nextRoster);
      setGeneratedRolls(rolls);
      setSuffixInput('');
      const rem = nextRoster.filter((r) => r.status === 'NOT_MARKED').length;
      showToast(`Applied ${bulkStatus} to ${rolls.length} student(s). ${rem} student(s) remain Not Marked.`, 'success');
    } catch (err) {
      setGeneratedRolls([]);
      setPreviewError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const markRemaining = (target) => {
    let count = 0;
    setRoster((prev) =>
      prev.map((r) => {
        if (r.status === 'NOT_MARKED') {
          count += 1;
          return { ...r, status: target };
        }
        return r;
      })
    );
    showToast(`Marked ${count} remaining student(s) as ${target}.`, 'info');
  };

  const clearMarks = () => {
    setRoster((prev) => prev.map((r) => ({ ...r, status: 'NOT_MARKED' })));
    setSuffixInput('');
    setPreviewError('');
    setGeneratedRolls([]);
    showToast('Cleared all marks. Every student is now Not Marked.', 'info');
  };

  const handleFinalize = async () => {
    setShowConfirmModal(false);
    try {
      setLoading(true);
      const endpoint = isEditingOneTime ? '/attendance/cr-gr-edit' : '/attendance/submit';
      const method = isEditingOneTime ? 'PATCH' : 'POST';
      await apiRequest(endpoint, {
        method,
        body: {
          sectionCode: user.assignedSection,
          date,
          records: roster.map((r) => ({ rollNumber: r.rollNumber, status: r.status })),
        },
      });
      const wasOneTime = isEditingOneTime;
      setIsEditingOneTime(false);
      setSubmitSuccessData({
        title: wasOneTime ? 'One-Time Edit Saved!' : 'Attendance Submitted!',
        subtitle: wasOneTime
          ? `Your one-time edit for ${user.assignedSection} (${date}) is saved and permanently locked.`
          : `Attendance for ${user.assignedSection} (${date}) has been finalized and saved.`,
        sectionCode: user.assignedSection,
        date,
        total: roster.length,
        present: presentCount,
        absent: absentCount,
      });
      await loadSectionAttendance();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const filtered = roster.filter((r) => {
    const q = search.trim().toLowerCase();
    const okSearch = !q || r.rollNumber.toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q);
    const okFilter = statusFilter === 'ALL' || r.status === statusFilter;
    return okSearch && okFilter;
  });

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Assigned Section</div>
            <div className="stat-value text-primary">{sectionData?.section?.code || user.assignedSection}</div>
            <div className="small text-muted">Date (IST): {date || '-'}</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Present</div>
            <div className="stat-value text-success">{presentCount}</div>
            <div className="small text-muted">Confirmed Present</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Absent</div>
            <div className="stat-value text-danger">{absentCount}</div>
            <div className="small text-muted">Confirmed Absent</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Not Marked</div>
            <div className="stat-value text-warning">{notMarkedCount}</div>
            <div className="small text-muted">Must be 0 to finalize</div>
          </div>
        </div>
      </div>

      {sectionData?.isFinalized && sectionData?.allowDevResubmission && (
        <div className="alert alert-warning mb-4">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div>
              <i className="bi bi-wrench-adjustable me-2" />
              <strong>Development Mode:</strong> Today&apos;s attendance was already submitted, but re-submission is temporarily unlocked for testing.
            </div>
            <span className="badge text-bg-dark">Dev Mode</span>
          </div>
        </div>
      )}

      {sectionData?.isHoliday && (
        <div className="alert alert-warning mb-4">
          <i className="bi bi-calendar-x me-2" />
          <strong>Holiday ({sectionData.holidayReason}):</strong> Attendance cannot be submitted on a holiday.
        </div>
      )}

      {!sectionData?.isHoliday && !sectionData?.allowDevResubmission && sectionData?.isFinalized && (
        <div className={`alert ${sectionData.canCrGrOneTimeEdit || isEditingOneTime ? 'alert-warning' : 'alert-info'} mb-4`}>
          {isEditingOneTime ? (
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <i className="bi bi-exclamation-triangle-fill me-2" />
                <strong>One-Time Edit Mode:</strong> Update Present/Absent below and click <strong>Save One-Time Edit</strong>. This is your only edit for today.
              </div>
              <button
                type="button"
                className="btn btn-sm btn-success fw-semibold"
                onClick={() => setShowConfirmModal(true)}
                disabled={notMarkedCount > 0}
              >
                <i className="bi bi-check2-all me-1" /> Save One-Time Edit
              </button>
            </div>
          ) : sectionData.canCrGrOneTimeEdit ? (
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div>
                <i className="bi bi-pencil-square me-2" />
                <strong>Attendance Submitted:</strong> You have a <strong>one-time edit</strong> option remaining for today. After saving this edit, you cannot modify it again.
              </div>
              <button
                type="button"
                className="btn btn-sm btn-primary fw-semibold"
                onClick={() => {
                  setIsEditingOneTime(true);
                  setIsFinalized(false);
                }}
              >
                <i className="bi bi-pencil me-1" /> Edit Attendance (1 Time Only)
              </button>
            </div>
          ) : (
            <div>
              <i className="bi bi-lock-fill me-2" />
              <strong>Attendance Locked{sectionData.crGrEditUsed ? ' (One-Time Edit Used)' : ''}:</strong>{' '}
              {sectionData.submissionMeta
                ? `Submitted by ${sectionData.submissionMeta.submittedByName} (${sectionData.submissionMeta.submittedByRole}). `
                : ''}
              Contact your Class Teacher for any corrections.
            </div>
          )}
        </div>
      )}

      {!isFinalized && !isEditingOneTime && (
        <div className="card mb-4">
          <div className="card-header bg-white">
            <span className="fw-bold">
              <i className="bi bi-pencil-square me-2 text-primary" />
              Step 1: Enter 2-Character Roll Number Suffixes
            </span>
          </div>
          <div className="card-body">
            <div className="row g-3 align-items-stretch">
              <div className="col-lg-8 d-flex flex-column">
                <label className="form-label fw-semibold">Enter last 2 characters separated by commas or new lines</label>
                <textarea
                  className="form-control font-monospace flex-grow-1"
                  rows="3"
                  placeholder="Example: D3, D5, D6, D7, D8, D9, E0, E2, E5"
                  value={suffixInput}
                  onChange={(e) => setSuffixInput(e.target.value)}
                />
              </div>
              <div className="col-lg-4 d-flex flex-column justify-content-between">
                <div>
                  <label className="form-label fw-semibold">Apply Status to Entered Suffixes</label>
                  <div className="btn-group w-100 mb-2" role="group">
                    <input
                      type="radio"
                      className="btn-check"
                      name="bulkStatus"
                      id="bulkPresent"
                      checked={bulkStatus === 'PRESENT'}
                      onChange={() => setBulkStatus('PRESENT')}
                    />
                    <label className="btn btn-outline-success" htmlFor="bulkPresent">
                      <i className="bi bi-check-circle me-1" /> Present
                    </label>
                    <input
                      type="radio"
                      className="btn-check"
                      name="bulkStatus"
                      id="bulkAbsent"
                      checked={bulkStatus === 'ABSENT'}
                      onChange={() => setBulkStatus('ABSENT')}
                    />
                    <label className="btn btn-outline-danger" htmlFor="bulkAbsent">
                      <i className="bi bi-x-circle me-1" /> Absent
                    </label>
                  </div>
                </div>
                <button className="btn btn-primary w-100 fw-semibold" onClick={handlePreview}>
                  <i className="bi bi-eye me-1" /> Generate Roll Numbers &amp; Preview
                </button>
              </div>
            </div>
            <div className="form-text mt-2">
              Enter 2-character suffixes (e.g., <code>01, D3, J8</code>). For lateral-entry (<code>25A35A43xx</code> /{' '}
              <code>26A35A43xx</code>), enter <code>le-01, le-02</code> or <code>le01, le02</code>. For previous-batch students (e.g.,{' '}
              <code>23A31A43J1</code>), enter <code>old-j1</code> or <code>oldj1</code>. Remaining students stay{' '}
              <strong>Not Marked</strong> for explicit review.
            </div>
            {previewError && <div className="alert alert-danger mt-3">{previewError}</div>}
            {generatedRolls.length > 0 && (
              <div className="mt-3 p-3 bg-light rounded border">
                <div className="fw-semibold small text-muted mb-2">
                  Generated Full Roll Numbers Preview ({generatedRolls.length}):
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {generatedRolls.map((rn) => (
                    <span key={rn} className="roll-chip">
                      {rn}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-bold">
            <i className="bi bi-people-fill me-2 text-primary" />
            Step 2: Review All {roster.length} Registered Students
          </span>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search roll or name..."
              style={{ width: '190px' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="form-select form-select-sm"
              style={{ width: '150px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="NOT_MARKED">Not Marked</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
            </select>
            {!isFinalized && !isEditingOneTime && (
              <>
                <button className="btn btn-sm btn-outline-success" onClick={() => markRemaining('PRESENT')}>
                  Confirm Remaining Present
                </button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => markRemaining('ABSENT')}>
                  Confirm Remaining Absent
                </button>
                <button className="btn btn-sm btn-outline-secondary" onClick={clearMarks}>
                  <i className="bi bi-arrow-counterclockwise me-1" /> Clear
                </button>
              </>
            )}
            {(!isFinalized || isEditingOneTime) && (
              <button
                className="btn btn-sm btn-primary fw-semibold"
                disabled={isFinalized || notMarkedCount > 0 || roster.length === 0}
                onClick={() => setShowConfirmModal(true)}
              >
                <i className="bi bi-check2-all me-1" /> {isEditingOneTime ? 'Save One-Time Edit' : 'Finalize & Submit'}
              </button>
            )}
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              {isMobile ? (
                <tr>
                  <th>Suffix</th>
                  <th>Status</th>
                  {!isFinalized && <th className="text-start">Action</th>}
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>#</th>
                </tr>
              ) : (
                <tr>
                  <th>#</th>
                  <th>Roll Number</th>
                  <th>Suffix</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  {!isFinalized && <th className="text-end">Action</th>}
                </tr>
              )}
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-4 text-muted">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                filtered.map((student, idx) => {
                  const actionCell = !isFinalized && (
                    <td className={`${isMobile ? 'text-start' : 'text-end'} text-nowrap`}>
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className={`btn ${student.status === 'PRESENT' ? 'btn-success' : 'btn-outline-success'}`}
                          onClick={() =>
                            setRoster((prev) =>
                              prev.map((r) => (r.rollNumber === student.rollNumber ? { ...r, status: 'PRESENT' } : r))
                            )
                          }
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          className={`btn ${student.status === 'ABSENT' ? 'btn-danger' : 'btn-outline-danger'}`}
                          onClick={() =>
                            setRoster((prev) =>
                              prev.map((r) => (r.rollNumber === student.rollNumber ? { ...r, status: 'ABSENT' } : r))
                            )
                          }
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                  );

                  if (isMobile) {
                    return (
                      <tr key={student.rollNumber}>
                        <td className="font-monospace fw-semibold">{student.suffix}</td>
                        <td>
                          <StatusBadge status={student.status} />
                        </td>
                        {actionCell}
                        <td className="text-nowrap">{student.name || '-'}</td>
                        <td>
                          <span className="roll-chip">{student.rollNumber}</span>
                        </td>
                        <td className="text-muted small">{idx + 1}</td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={student.rollNumber}>
                      <td className="text-muted small">{idx + 1}</td>
                      <td>
                        <span className="roll-chip">{student.rollNumber}</span>
                      </td>
                      <td className="font-monospace fw-semibold">{student.suffix}</td>
                      <td>{student.name || '-'}</td>
                      <td>
                        <StatusBadge status={student.status} />
                      </td>
                      {actionCell}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showConfirmModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    {isEditingOneTime ? 'Confirm One-Time Edit' : 'Confirm Attendance Submission'}
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setShowConfirmModal(false)} />
                </div>
                <div className="modal-body">
                  <p className="mb-2">
                    Are you sure you want to {isEditingOneTime ? 'save this one-time edit' : 'finalize attendance'} for{' '}
                    <strong>{user.assignedSection}</strong>?
                  </p>
                  <ul className="list-group mb-3">
                    <li className="list-group-item d-flex justify-content-between">
                      <span>Total Students</span>
                      <strong>{roster.length}</strong>
                    </li>
                    <li className="list-group-item d-flex justify-content-between text-success">
                      <span>Present</span>
                      <strong>{presentCount}</strong>
                    </li>
                    <li className="list-group-item d-flex justify-content-between text-danger">
                      <span>Absent</span>
                      <strong>{absentCount}</strong>
                    </li>
                  </ul>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowConfirmModal(false)}>
                    Cancel
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleFinalize}>
                    Confirm &amp; Save
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}
      <SubmitSuccessModal data={submitSuccessData} onClose={() => setSubmitSuccessData(null)} />
    </>
  );
}

export default function CrGrDashboard() {
  return (
    <AppShell allowedRoles={['CR', 'GR']} pageTitle="CR / GR Attendance Submission">
      {(user) => <CrGrContent user={user} />}
    </AppShell>
  );
}
