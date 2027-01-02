import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import { useUI } from '../context/UIContext';
import { apiRequest } from '../utils/api';
import { ComplaintStatusBadge, StatusBadge, formatDateTimeIST } from '../utils/formatters';

function StudentContent() {
  const { tab } = useParams();
  const navigate = useNavigate();
  const { showToast, setLoading } = useUI();

  const activeTab = ['details', 'marks', 'complaints'].includes(tab) ? tab : 'attendance';

  const [student, setStudent] = useState(null);
  const [summary, setSummary] = useState({ presentCount: 0, absentCount: 0, totalMarked: 0, attendancePercentage: 0 });
  const [records, setRecords] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  const [complaints, setComplaints] = useState([]);
  const [compCategory, setCompCategory] = useState('ATTENDANCE_CORRECTION');
  const [compSubject, setCompSubject] = useState('');
  const [compDescription, setCompDescription] = useState('');
  const [submittingComp, setSubmittingComp] = useState(false);

  const loadMyAttendance = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/student-portal/my-attendance');
      setStudent(res.data.student);
      setSummary(res.data.summary);
      setRecords(res.data.records || []);
    } catch (err) {
      showToast(err.message || 'Failed to load attendance history.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadMyComplaints = async () => {
    try {
      const res = await apiRequest('/complaints/my');
      setComplaints(res.data.complaints || []);
    } catch (err) {
      showToast(err.message || 'Failed to load complaints.', 'danger');
    }
  };

  useEffect(() => {
    loadMyAttendance();
    loadMyComplaints();
  }, []);

  const filteredRecords = records.filter((r) => {
    const okStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const okDate = !dateFilter || r.date === dateFilter;
    return okStatus && okDate;
  });

  const formatResidence = (val) => {
    if (val === 'BUS') return 'Bus Student';
    if (val === 'COLLEGE_HOSTEL') return 'College Hostler';
    if (val === 'NON_COLLEGE_HOSTEL') return 'Non-College Hostler';
    if (val === 'DAY_SCHOLAR') return 'Day Scholar';
    return 'Not Assigned';
  };

  const handleSubmitComplaint = async (e) => {
    e.preventDefault();
    setSubmittingComp(true);
    try {
      await apiRequest('/complaints', {
        method: 'POST',
        body: {
          category: compCategory,
          subject: compSubject.trim(),
          description: compDescription.trim(),
        },
      });
      showToast('Complaint submitted to HOD & Admin.', 'success');
      setCompSubject('');
      setCompDescription('');
      await loadMyComplaints();
    } catch (err) {
      showToast(err.message || 'Failed to submit complaint.', 'danger');
    } finally {
      setSubmittingComp(false);
    }
  };

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Roll Number</div>
            <div className="stat-value text-primary fs-5">{student?.rollNumber || '-'}</div>
            <div className="small text-muted">
              Section: {student ? `${student.sectionCode} (${student.name || ''})` : '-'}
            </div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Present Days</div>
            <div className="stat-value text-success">{summary.presentCount}</div>
            <div className="small text-muted">Out of {summary.totalMarked} working days</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Absent Days</div>
            <div className="stat-value text-danger">{summary.absentCount}</div>
            <div className="small text-muted">Recorded absences</div>
          </div>
        </div>
        <div className="col-md-3 col-6">
          <div className="stat-card">
            <div className="stat-label">Attendance %</div>
            <div className="stat-value text-dark">{summary.attendancePercentage}%</div>
            <div className="small text-muted">Overall percentage</div>
          </div>
        </div>
      </div>

      {summary.totalMarked > 0 && (() => {
        const total = Number(summary.totalMarked) || 0;
        const present = Number(summary.presentCount) || 0;
        const pct = Number(summary.attendancePercentage) || 0;
        const isCritical = pct < 65;
        const isWarning = pct >= 65 && pct < 75;
        const daysNeeded =
          pct < 75 ? Math.max(0, Math.ceil((0.75 * total - present) / 0.25)) : 0;
        const daysCanMiss =
          pct >= 75 ? Math.max(0, Math.floor((present - 0.75 * total) / 0.75)) : 0;

        return (
          <div className="mb-4">
            {(isCritical || isWarning) && (
              <div
                className={`alert ${
                  isCritical ? 'alert-danger' : 'alert-warning'
                } d-flex align-items-center gap-2 py-2 px-3 mb-2`}
                role="alert"
              >
                <i className={`bi ${isCritical ? 'bi-exclamation-octagon-fill' : 'bi-exclamation-triangle-fill'} fs-5`} />
                <div className="small fw-semibold">
                  {isCritical
                    ? `Critical Attendance Warning: Your attendance is ${pct}% (below 65%). Contact your Class Teacher / HOD immediately.`
                    : `Low Attendance Warning: Your attendance is ${pct}% (below 75%). Please attend classes regularly.`}
                </div>
              </div>
            )}
            <div className="card border-0 shadow-sm">
              <div className="card-body py-2 px-3 d-flex align-items-center gap-2">
                <i
                  className={`bi ${
                    pct < 75 ? 'bi-graph-up-arrow text-primary' : 'bi-check-circle-fill text-success'
                  } fs-5`}
                />
                <div className="small">
                  {pct < 75 ? (
                    <>
                      You need <strong className="text-primary">{daysNeeded}</strong> consecutive present
                      day(s) to reach <strong>75%</strong> attendance.
                    </>
                  ) : (
                    <>
                      You can miss up to <strong className="text-success">{daysCanMiss}</strong> working
                      day(s) and still stay at or above <strong>75%</strong>.
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'attendance' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/student')}
          >
            <i className="bi bi-calendar-check me-1" /> My Attendance History
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'details' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/student/details')}
          >
            <i className="bi bi-person-vcard me-1" /> My Details
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'marks' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/student/marks')}
          >
            <i className="bi bi-award me-1" /> Marks History
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'complaints' ? 'active' : ''}`}
            type="button"
            onClick={() => {
              navigate('/student/complaints');
              loadMyComplaints();
            }}
          >
            <i className="bi bi-chat-left-text me-1" /> Complaint History
          </button>
        </li>
      </ul>

      {activeTab === 'attendance' && (
        <div className="card">
          <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-bold">
              <i className="bi bi-clock-history me-1 text-primary" /> Date-Wise Attendance Records
            </span>
            <div className="d-flex gap-2 flex-wrap">
              <select
                className="form-select form-select-sm"
                style={{ width: '150px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="PRESENT">Present Only</option>
                <option value="ABSENT">Absent Only</option>
              </select>
              <input
                type="date"
                className="form-control form-control-sm"
                style={{ width: '160px' }}
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setStatusFilter('ALL');
                  setDateFilter('');
                }}
              >
                Reset
              </button>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date (IST)</th>
                  <th>Status</th>
                  <th>Marked / Updated By</th>
                  <th>Remarks / Reason</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-4 text-muted">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec, idx) => {
                    const actor = rec.lastModifiedByName
                      ? `${rec.lastModifiedByName} (${rec.lastModifiedByRole || 'TEACHER'})`
                      : rec.submittedByName
                        ? `${rec.submittedByName} (${rec.submittedByRole || ''})`
                        : rec.submittedBy
                          ? `${rec.submittedBy.name} (${rec.submittedBy.role})`
                          : '-';
                    return (
                      <tr key={rec._id || `${rec.date}-${idx}`}>
                        <td className="font-monospace">{rec.date}</td>
                        <td>
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="small">{actor}</td>
                        <td className="small text-muted">{rec.lastCorrectionReason || '-'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'details' && (
        <div className="card">
          <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-bold">
              <i className="bi bi-person-vcard me-1 text-primary" /> My Registered Details
            </span>
            <span className="badge text-bg-light border text-muted">
              <i className="bi bi-lock-fill me-1" /> Read-Only (Contact Class Teacher / HOD for updates)
            </span>
          </div>
          <div className="card-body">
            {student ? (
              <div className="row g-3">
                {[
                  { label: 'Full Name', value: student.name || '-' },
                  { label: 'Roll Number', value: student.rollNumber, mono: true },
                  { label: 'Roll Suffix', value: student.suffix || '-', mono: true },
                  { label: 'Institutional Email', value: student.email || '-' },
                  { label: 'Year & Section', value: `${student.year} Year — ${student.sectionCode}` },
                  { label: 'Class Teacher', value: student.section?.classTeacher?.name || 'Not Assigned' },
                  {
                    label: 'PMS / Fee Category',
                    value: student.feeCategory && student.feeCategory !== 'UNASSIGNED' ? student.feeCategory : 'Not Assigned',
                  },
                  { label: 'Transport / Hostel', value: formatResidence(student.residenceType) },
                  { label: 'Bus Route / Hostel Details', value: student.residenceNote || '-' },
                  { label: 'Account Status', value: student.isActive ? 'Active' : 'Inactive' },
                ].map((f) => (
                  <div key={f.label} className="col-md-6">
                    <div className="p-3 bg-light rounded border h-100">
                      <div className="small text-muted fw-semibold text-uppercase mb-1" style={{ fontSize: '0.72rem' }}>
                        {f.label}
                      </div>
                      <div className={`fw-semibold ${f.mono ? 'font-monospace text-primary' : ''}`}>{f.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted small">Loading student details...</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'marks' && (
        <div className="card">
          <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-bold">
              <i className="bi bi-award me-1 text-primary" /> Academic Marks History
            </span>
            <span className="small text-muted">
              {student ? `Roll No: ${student.rollNumber} • Section: ${student.sectionCode}` : ''}
            </span>
          </div>
          <div className="card-body text-center py-5 text-muted">
            <i className="bi bi-journal-bookmark fs-1 d-block mb-2 text-primary opacity-50" />
            <h6 className="fw-bold text-dark">Marks History</h6>
            <p className="small mb-0">
              Internal &amp; semester marks will appear here once published by your department faculty.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card">
              <div className="card-header bg-white fw-bold">
                <i className="bi bi-send me-1 text-primary" /> Submit a Complaint to HOD &amp; Admin
              </div>
              <div className="card-body">
                <form onSubmit={handleSubmitComplaint}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Category</label>
                    <select
                      className="form-select form-select-sm"
                      value={compCategory}
                      onChange={(e) => setCompCategory(e.target.value)}
                      required
                    >
                      <option value="ATTENDANCE_CORRECTION">Attendance Correction</option>
                      <option value="FEE_OR_PMS">Fee / PMS Issue</option>
                      <option value="BUS_OR_HOSTEL">Bus / Hostel Issue</option>
                      <option value="ACADEMIC">Academic / Marks</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Subject</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      maxLength={120}
                      placeholder="Brief title of your issue..."
                      value={compSubject}
                      onChange={(e) => setCompSubject(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Details</label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="4"
                      maxLength={1000}
                      placeholder="Explain date, reason, or details..."
                      value={compDescription}
                      onChange={(e) => setCompDescription(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm w-100 fw-semibold" disabled={submittingComp}>
                    <i className="bi bi-send me-1" /> Submit Complaint
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card">
              <div className="card-header bg-white d-flex justify-content-between align-items-center">
                <span className="fw-bold">
                  <i className="bi bi-chat-left-dots me-1 text-primary" /> My Submitted Complaints
                </span>
                <button className="btn btn-sm btn-outline-secondary" onClick={loadMyComplaints}>
                  <i className="bi bi-arrow-clockwise" /> Refresh
                </button>
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Date</th>
                      <th>Category &amp; Subject</th>
                      <th>Status</th>
                      <th>HOD / Admin Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complaints.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center py-4 text-muted">
                          No complaints submitted yet.
                        </td>
                      </tr>
                    ) : (
                      complaints.map((c) => (
                        <tr key={c._id}>
                          <td className="small text-nowrap">{formatDateTimeIST(c.createdAt)}</td>
                          <td>
                            <span className="badge text-bg-light border text-dark mb-1">{c.category}</span>
                            <div className="fw-semibold small">{c.subject}</div>
                            <div className="small text-muted">{c.description}</div>
                          </td>
                          <td>
                            <ComplaintStatusBadge status={c.status} />
                          </td>
                          <td className="small">
                            {c.adminRemarks ? (
                              <div>{c.adminRemarks}</div>
                            ) : (
                              <span className="text-muted">Pending review</span>
                            )}
                            {c.resolvedByName && (
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                &mdash; {c.resolvedByName} ({c.resolvedByRole})
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function StudentDashboard() {
  return (
    <AppShell allowedRoles={['STUDENT', 'CR', 'GR']} pageTitle="Student Portal">
      <StudentContent />
    </AppShell>
  );
}
