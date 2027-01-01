import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import StudentLookupBox from '../components/StudentLookupBox';
import RollSuggestInput from '../components/RollSuggestInput';
import SubmitSuccessModal from '../components/SubmitSuccessModal';
import { useUI } from '../context/UIContext';
import { apiRequest } from '../utils/api';
import { StatusBadge, formatDateTimeIST } from '../utils/formatters';

function TeacherContent() {
  const { tab } = useParams();
  const navigate = useNavigate();
  const { showToast, setLoading } = useUI();

  const activeTab = [
    'section-summary',
    'student-history',
    'audit-logs',
    'manage-students',
    'bus-students',
    'hostlers',
  ].includes(tab)
    ? tab
    : 'section';

  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [todayIST, setTodayIST] = useState('');
  const [currentData, setCurrentData] = useState(null);
  const [draftRecords, setDraftRecords] = useState([]);
  const [rosterSearch, setRosterSearch] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Bulk entry
  const [tSuffixInput, setTSuffixInput] = useState('');
  const [tBulkStatus, setTBulkStatus] = useState('PRESENT');
  const [tPreviewError, setTPreviewError] = useState('');
  const [tGeneratedRolls, setTGeneratedRolls] = useState([]);

  // Correction modal
  const [corrModal, setCorrModal] = useState(null);
  const [corrNewStatus, setCorrNewStatus] = useState('PRESENT');
  const [corrReason, setCorrReason] = useState('');
  const [submitSuccessData, setSubmitSuccessData] = useState(null);

  // Section summary
  const [sumSection, setSumSection] = useState('');
  const [sumStartDate, setSumStartDate] = useState('');
  const [sumEndDate, setSumEndDate] = useState('');
  const [sumSearch, setSumSearch] = useState('');
  const [summaryData, setSummaryData] = useState(null);

  // Student history
  const [studentDatalist, setStudentDatalist] = useState([]);
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyResult, setHistoryResult] = useState(null);
  const [historyError, setHistoryError] = useState('');

  // Audit logs
  const [auditSection, setAuditSection] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditDate, setAuditDate] = useState('');
  const [auditRoll, setAuditRoll] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);

  // Manage students / Bus / Hostlers
  const [msFee, setMsFee] = useState('');
  const [msCat, setMsCat] = useState('');
  const [msSearch, setMsSearch] = useState('');
  const [msSearchFocused, setMsSearchFocused] = useState(false);
  const [msStudents, setMsStudents] = useState([]);
  const [allottedLabel, setAllottedLabel] = useState('');
  const [msEdits, setMsEdits] = useState({});

  const [busSearch, setBusSearch] = useState('');
  const [busStudents, setBusStudents] = useState([]);

  const [hostelType, setHostelType] = useState('HOSTLERS');
  const [hostelSearch, setHostelSearch] = useState('');
  const [hostlers, setHostlers] = useState([]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest('/sections');
        const secs = res.data.sections || [];
        setSections(secs);
        setTodayIST(res.data.todayIST);
        setDateInput(res.data.todayIST);
        if (secs.length > 0) {
          setSelectedSection(secs[0].code);
          setSumSection(secs[0].code);
        }
        try {
          const stuRes = await apiRequest('/students');
          setStudentDatalist(stuRes.data.students || []);
        } catch {
          // non-blocking
        }
      } catch (err) {
        showToast(err.message, 'danger');
      }
    })();
  }, []);

  const loadSectionAttendance = async (secCode = selectedSection, dt = dateInput) => {
    if (!secCode) return;
    try {
      setLoading(true);
      const res = await apiRequest(
        `/attendance/section?sectionCode=${encodeURIComponent(secCode)}&date=${encodeURIComponent(dt)}`
      );
      setCurrentData(res.data);
      setDraftRecords(res.data.records.map((r) => ({ ...r })));
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedSection && dateInput && activeTab === 'section') {
      loadSectionAttendance(selectedSection, dateInput);
    }
  }, [selectedSection, activeTab]);

  const loadSectionSummary = async (secCode = sumSection) => {
    if (!secCode) return;
    const params = new URLSearchParams({ sectionCode: secCode });
    if (sumStartDate) params.set('startDate', sumStartDate);
    if (sumEndDate) params.set('endDate', sumEndDate);
    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/section-summary?${params.toString()}`);
      setSummaryData(res.data);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadStudentHistoryByRoll = async (roll) => {
    const q = String(roll || '').trim();
    if (!q) return;
    setHistoryQuery(q);
    setHistoryError('');
    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/student/${encodeURIComponent(q)}`);
      setHistoryResult(res.data);
    } catch (err) {
      setHistoryResult(null);
      setHistoryError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    const params = new URLSearchParams();
    if (auditSection) params.set('sectionCode', auditSection);
    if (auditAction) params.set('action', auditAction);
    if (auditDate) params.set('date', auditDate);
    if (auditRoll.trim()) params.set('rollNumber', auditRoll.trim().toUpperCase());
    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/audit-logs?${params.toString()}`);
      setAuditLogs(res.data.logs || []);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadManageStudents = async (searchOverride = undefined) => {
    const params = new URLSearchParams({ assignedOnly: 'true' });
    if (msFee) params.set('feeCategory', msFee);
    if (msCat) params.set('residenceType', msCat);
    const q = searchOverride !== undefined ? searchOverride : msSearch;
    if (q.trim()) params.set('search', q.trim());
    try {
      setLoading(true);
      const res = await apiRequest(`/students?${params.toString()}`);
      const allotted = res.data.allottedSections || [];
      setAllottedLabel(allotted.join(', '));
      const list = res.data.students || [];
      setMsStudents(list);
      const edits = {};
      list.forEach((s) => {
        edits[s._id] = {
          feeCategory: s.feeCategory || 'UNASSIGNED',
          residenceType: s.residenceType || 'UNASSIGNED',
          residenceNote: s.residenceNote || '',
        };
      });
      setMsEdits(edits);
    } catch (err) {
      showToast(err.message || 'Failed to load assigned students.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadBusStudents = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/students?assignedOnly=true&residenceType=BUS');
      setBusStudents(res.data.students || []);
    } catch (err) {
      showToast(err.message || 'Failed to load bus students.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadHostlers = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/students?assignedOnly=true&residenceType=HOSTLERS');
      setHostlers(res.data.students || []);
    } catch (err) {
      showToast(err.message || 'Failed to load hostlers.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'section-summary' && sumSection) loadSectionSummary(sumSection);
    else if (activeTab === 'audit-logs') loadAuditLogs();
    else if (activeTab === 'manage-students') loadManageStudents();
    else if (activeTab === 'bus-students') loadBusStudents();
    else if (activeTab === 'hostlers') loadHostlers();
  }, [activeTab]);

  const handleBulkPreview = async () => {
    if (!currentData || currentData.isFinalized || currentData.isReadOnly) return;
    setTPreviewError('');
    setTGeneratedRolls([]);
    if (!tSuffixInput.trim()) {
      setTPreviewError('Please enter at least one 2-character suffix (e.g., D3, D5) or le-01 for lateral entry.');
      return;
    }
    try {
      setLoading(true);
      const res = await apiRequest('/attendance/preview', {
        method: 'POST',
        body: { sectionCode: currentData.section.code, suffixInput: tSuffixInput, selectedStatus: tBulkStatus },
      });
      const rolls = res.data.enteredRollNumbers || res.data.generatedRollNumbers || [];
      setTGeneratedRolls(rolls);
      setTSuffixInput('');
      const rollSet = new Set(rolls);
      setDraftRecords((prev) => prev.map((rec) => (rollSet.has(rec.rollNumber) ? { ...rec, status: tBulkStatus } : rec)));
      showToast(`Applied ${tBulkStatus} to ${rolls.length} roll numbers. Review remaining students below.`, 'success');
    } catch (err) {
      setTPreviewError(err.message || 'Invalid suffix input.');
    } finally {
      setLoading(false);
    }
  };

  const markRemainingTeacher = (target) => {
    let updated = 0;
    setDraftRecords((prev) =>
      prev.map((r) => {
        if (r.status === 'NOT_MARKED') {
          updated += 1;
          return { ...r, status: target };
        }
        return r;
      })
    );
    showToast(
      updated > 0 ? `Marked ${updated} remaining students as ${target}.` : 'No Not Marked students remaining.',
      updated > 0 ? 'info' : 'warning'
    );
  };

  const handleSubmitTeacherAttendance = async () => {
    const notMarked = draftRecords.filter((r) => r.status === 'NOT_MARKED').length;
    if (notMarked > 0) {
      showToast(`${notMarked} student(s) are still Not Marked.`, 'warning');
      return;
    }
    try {
      setLoading(true);
      await apiRequest('/attendance/submit', {
        method: 'POST',
        body: {
          sectionCode: currentData.section.code,
          date: currentData.date,
          records: draftRecords.map((r) => ({ rollNumber: r.rollNumber, status: r.status })),
        },
      });
      setSubmitSuccessData({
        title: 'Attendance Submitted!',
        sectionCode: currentData.section.code,
        date: currentData.date,
        total: draftRecords.length,
        present: presentCount,
        absent: absentCount,
      });
      await loadSectionAttendance(currentData.section.code, currentData.date);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    if (!corrModal) return;
    try {
      setLoading(true);
      await apiRequest(`/attendance/${corrModal.attendanceId}/correct`, {
        method: 'PATCH',
        body: { newStatus: corrNewStatus, reason: corrReason.trim() },
      });
      setCorrModal(null);
      showToast('Attendance corrected and audit log recorded.', 'success');
      await loadSectionAttendance(currentData.section.code, currentData.date);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const presentCount = draftRecords.filter((r) => r.status === 'PRESENT').length;
  const absentCount = draftRecords.filter((r) => r.status === 'ABSENT').length;
  const notMarkedCount = draftRecords.filter((r) => r.status === 'NOT_MARKED').length;

  const visibleDraftRecords = draftRecords.filter((rec) => {
    const q = rosterSearch.trim().toLowerCase();
    return !q || rec.rollNumber.toLowerCase().includes(q) || (rec.name || '').toLowerCase().includes(q);
  });

  const filteredSummaryRecords = (summaryData?.records || []).filter((r) => {
    const q = sumSearch.trim().toLowerCase();
    return !q || r.rollNumber.toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q);
  });

  const filteredBus = busStudents.filter((s) => {
    const q = busSearch.trim().toLowerCase();
    return (
      !q ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.residenceNote || '').toLowerCase().includes(q)
    );
  });

  const filteredHostlers = hostlers.filter((s) => {
    const okType = hostelType === 'HOSTLERS' || s.residenceType === hostelType;
    const q = hostelSearch.trim().toLowerCase();
    const okSearch =
      !q ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.residenceNote || '').toLowerCase().includes(q);
    return okType && okSearch;
  });

  return (
    <>
      {activeTab === 'section' && (
        <>
          <div className="card mb-4">
            <div className="card-body d-flex flex-wrap gap-3 align-items-end">
              <div>
                <div className="form-label small fw-semibold mb-1">Your Allocated Class</div>
                <span className="badge text-bg-primary fs-6 py-2 px-3">
                  {sections.length > 0 ? sections.map((s) => `${s.code} (${s.year} Year)`).join(', ') : 'Not Allotted'}
                </span>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Date (IST)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dateInput}
                  max={todayIST}
                  onChange={(e) => setDateInput(e.target.value)}
                />
              </div>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => loadSectionAttendance(selectedSection, dateInput)}
              >
                <i className="bi bi-arrow-clockwise me-1" /> Load Attendance
              </button>
              <button
                className="btn btn-sm btn-success"
                onClick={() => {
                  if (!selectedSection) return showToast('No allotted section selected.', 'warning');
                  if (!dateInput) return showToast('Select a date first.', 'warning');
                  window.location.href = `/api/attendance/section/export/excel?${new URLSearchParams({
                    sectionCode: selectedSection,
                    date: dateInput,
                  }).toString()}`;
                }}
              >
                <i className="bi bi-file-earmark-excel me-1" /> Export
              </button>
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-md-3 col-6">
              <div className="stat-card">
                <div className="stat-label">Section Strength</div>
                <div className="stat-value text-primary">{draftRecords.length}</div>
              </div>
            </div>
            <div className="col-md-3 col-6">
              <div className="stat-card">
                <div className="stat-label">Present</div>
                <div className="stat-value text-success">{presentCount}</div>
              </div>
            </div>
            <div className="col-md-3 col-6">
              <div className="stat-card">
                <div className="stat-label">Absent</div>
                <div className="stat-value text-danger">{absentCount}</div>
              </div>
            </div>
            <div className="col-md-3 col-6">
              <div className="stat-card">
                <div className="stat-label">Status</div>
                <div className="fs-6 fw-bold mt-2">
                  {currentData?.isFinalized ? (
                    <>
                      <span className="badge text-bg-success">Finalized</span>{' '}
                      {currentData.isReadOnly && <span className="badge text-bg-secondary">Read Only</span>}
                    </>
                  ) : (
                    <>
                      <span className="badge text-bg-warning">Not Submitted</span>{' '}
                      {currentData?.isReadOnly && <span className="badge text-bg-secondary">Read Only</span>}
                    </>
                  )}
                </div>
                <div className="small text-muted">
                  {currentData
                    ? currentData.isHoliday
                      ? `Holiday: ${currentData.holidayReason}`
                      : currentData.isFutureDate
                        ? 'Future date attendance is not allowed'
                        : currentData.isPastDate
                          ? 'Past date attendance is read-only (contact HOD for corrections)'
                          : !currentData.withinTeacherWindow
                            ? 'Add/Edit locked outside 9:00 AM – 4:00 PM IST'
                            : currentData.isReadOnly
                              ? `Only allotted Class Teacher (${currentData.section.classTeacherName || 'None'}) can submit`
                              : currentData.isFinalized && currentData.submissionMeta
                                ? `By ${currentData.submissionMeta.submittedByName} (${currentData.submissionMeta.submittedByRole})`
                                : `${notMarkedCount} Not Marked • Allotted Class Teacher can submit`
                    : '-'}
                </div>
              </div>
            </div>
          </div>

          {currentData && !currentData.isFinalized && !currentData.isReadOnly && (
            <div className="card mb-4">
              <div className="card-header bg-white fw-bold">
                <i className="bi bi-pencil-square me-2 text-primary" />
                Quick Bulk Entry (2-Character Roll Suffixes)
              </div>
              <div className="card-body">
                <div className="row g-3 align-items-stretch">
                  <div className="col-lg-8 d-flex flex-column">
                    <label className="form-label fw-semibold small">
                      Enter last 2 characters separated by commas or new lines
                    </label>
                    <textarea
                      className="form-control font-monospace flex-grow-1"
                      rows="2"
                      placeholder="Example: 01, 02, D3, D5, E0 (or le-01, old-j1)"
                      value={tSuffixInput}
                      onChange={(e) => setTSuffixInput(e.target.value)}
                    />
                  </div>
                  <div className="col-lg-4 d-flex flex-column justify-content-between">
                    <div>
                      <label className="form-label fw-semibold small">Apply Status</label>
                      <div className="btn-group w-100 mb-2" role="group">
                        <input
                          type="radio"
                          className="btn-check"
                          name="tBulkStatus"
                          id="tBulkPresent"
                          checked={tBulkStatus === 'PRESENT'}
                          onChange={() => setTBulkStatus('PRESENT')}
                        />
                        <label className="btn btn-outline-success btn-sm" htmlFor="tBulkPresent">
                          <i className="bi bi-check-circle me-1" /> Present
                        </label>
                        <input
                          type="radio"
                          className="btn-check"
                          name="tBulkStatus"
                          id="tBulkAbsent"
                          checked={tBulkStatus === 'ABSENT'}
                          onChange={() => setTBulkStatus('ABSENT')}
                        />
                        <label className="btn btn-outline-danger btn-sm" htmlFor="tBulkAbsent">
                          <i className="bi bi-x-circle me-1" /> Absent
                        </label>
                      </div>
                    </div>
                    <button className="btn btn-primary btn-sm w-100 fw-semibold" onClick={handleBulkPreview}>
                      <i className="bi bi-eye me-1" /> Generate Roll Numbers &amp; Preview
                    </button>
                  </div>
                </div>
                {tPreviewError && <div className="alert alert-danger mt-2 py-2 small">{tPreviewError}</div>}
                {tGeneratedRolls.length > 0 && (
                  <div className="mt-2 p-2 bg-light rounded border">
                    <div className="fw-semibold small text-muted mb-1">
                      Generated Full Roll Numbers ({tGeneratedRolls.length}):
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {tGeneratedRolls.map((r) => (
                        <span key={r} className="roll-chip">
                          {r}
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
                {currentData ? `${currentData.section.code} Attendance (${currentData.date})` : 'Section Roster'}
              </span>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <RollSuggestInput
                  students={draftRecords}
                  placeholder="Search roll or name..."
                  wrapperStyle={{ width: '190px' }}
                  value={rosterSearch}
                  onChange={setRosterSearch}
                />
                {currentData && !currentData.isFinalized && !currentData.isReadOnly && (
                  <>
                    <button className="btn btn-sm btn-outline-success" onClick={() => markRemainingTeacher('PRESENT')}>
                      Confirm Remaining Present
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => markRemainingTeacher('ABSENT')}>
                      Confirm Remaining Absent
                    </button>
                    <button
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => {
                        setDraftRecords((prev) => prev.map((r) => ({ ...r, status: 'NOT_MARKED' })));
                        setTSuffixInput('');
                        setTPreviewError('');
                        setTGeneratedRolls([]);
                        showToast('Cleared all marks. All students reset to Not Marked.', 'info');
                      }}
                    >
                      Clear
                    </button>
                    <button
                      className="btn btn-sm btn-primary fw-semibold"
                      disabled={notMarkedCount > 0 || draftRecords.length === 0}
                      onClick={handleSubmitTeacherAttendance}
                    >
                      <i className="bi bi-check2-all me-1" /> Submit Attendance
                    </button>
                  </>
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
                      <th>Action</th>
                      <th>Name</th>
                      <th>Roll Number</th>
                      <th>Origin / Audit</th>
                      <th>#</th>
                    </tr>
                  ) : (
                    <tr>
                      <th>#</th>
                      <th>Roll Number</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Origin / Audit</th>
                      <th className="text-end">Action</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {sections.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        You have no allotted Class Teacher section yet. Ask HOD to allot a section.
                      </td>
                    </tr>
                  ) : visibleDraftRecords.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        No matching student found.
                      </td>
                    </tr>
                  ) : (
                    visibleDraftRecords.map((rec, idx) => {
                      const originCell = !currentData?.isFinalized ? (
                        <span className="text-muted small">Pending</span>
                      ) : rec.isModifiedByTeacher ? (
                        <>
                          <span className="badge text-bg-info text-dark">Modified by Teacher</span>
                          <div className="small text-muted mt-1">
                            {rec.lastModifiedByName} &bull; &ldquo;{rec.correctionReason}&rdquo;
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="badge text-bg-light border text-dark">
                            Submitted by {rec.submittedByRole}
                          </span>
                          <div className="small text-muted mt-1">{rec.submittedByName}</div>
                        </>
                      );

                      const actionCell = currentData?.isReadOnly ? (
                        <span className="badge text-bg-light border text-muted">
                          <i className="bi bi-lock me-1" /> Read Only
                        </span>
                      ) : currentData?.isFinalized ? (
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => {
                            setCorrModal(rec);
                            setCorrNewStatus(rec.status === 'PRESENT' ? 'ABSENT' : 'PRESENT');
                            setCorrReason('');
                          }}
                        >
                          <i className="bi bi-pencil me-1" /> Correct
                        </button>
                      ) : (
                        <div className="btn-group btn-group-sm">
                          <button
                            className={`btn ${rec.status === 'PRESENT' ? 'btn-success' : 'btn-outline-success'}`}
                            onClick={() =>
                              setDraftRecords((prev) =>
                                prev.map((r) => (r.rollNumber === rec.rollNumber ? { ...r, status: 'PRESENT' } : r))
                              )
                            }
                          >
                            Present
                          </button>
                          <button
                            className={`btn ${rec.status === 'ABSENT' ? 'btn-danger' : 'btn-outline-danger'}`}
                            onClick={() =>
                              setDraftRecords((prev) =>
                                prev.map((r) => (r.rollNumber === rec.rollNumber ? { ...r, status: 'ABSENT' } : r))
                              )
                            }
                          >
                            Absent
                          </button>
                        </div>
                      );

                      if (isMobile) {
                        return (
                          <tr key={rec.rollNumber}>
                            <td className="font-monospace fw-semibold">{rec.suffix || rec.rollNumber.slice(-2)}</td>
                            <td>
                              <StatusBadge status={rec.status} />
                            </td>
                            <td className="text-nowrap">{actionCell}</td>
                            <td className="text-nowrap">{rec.name || '-'}</td>
                            <td>
                              <span className="roll-chip">{rec.rollNumber}</span>
                            </td>
                            <td className="text-nowrap">{originCell}</td>
                            <td className="text-muted small">{idx + 1}</td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={rec.rollNumber}>
                          <td className="text-muted small">{idx + 1}</td>
                          <td>
                            <span className="roll-chip">{rec.rollNumber}</span>
                          </td>
                          <td>{rec.name || '-'}</td>
                          <td>
                            <StatusBadge status={rec.status} />
                          </td>
                          <td>{originCell}</td>
                          <td className="text-end">{actionCell}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'section-summary' && (
        <>
          <div className="card mb-4">
            <div className="card-body d-flex flex-wrap gap-3 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Section</label>
                <select
                  className="form-select form-select-sm"
                  value={sumSection}
                  onChange={(e) => setSumSection(e.target.value)}
                >
                  {sections.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">From Date (Optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={sumStartDate}
                  onChange={(e) => setSumStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">To Date (Optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={sumEndDate}
                  onChange={(e) => setSumEndDate(e.target.value)}
                />
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => loadSectionSummary(sumSection)}>
                <i className="bi bi-funnel me-1" /> Load All-Time Record
              </button>
              <button
                className="btn btn-sm btn-success"
                onClick={() => {
                  if (!sumSection) return showToast('Select a section first.', 'warning');
                  const params = new URLSearchParams({ sectionCode: sumSection });
                  if (sumStartDate) params.set('startDate', sumStartDate);
                  if (sumEndDate) params.set('endDate', sumEndDate);
                  window.location.href = `/api/attendance/section-summary/export/excel?${params.toString()}`;
                }}
              >
                <i className="bi bi-file-earmark-excel me-1" /> Export Excel
              </button>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  if (!summaryData?.records?.length) {
                    return showToast('Load a section record first before exporting.', 'warning');
                  }
                  const lines = ['Roll Number,Name,Present Days,Absent Days,Total Days,Attendance %'];
                  for (const r of summaryData.records) {
                    lines.push(
                      `"${r.rollNumber}","${(r.name || '').replace(/"/g, '""')}",${r.presentDays},${r.absentDays},${r.totalDays},${r.attendancePercentage}%`
                    );
                  }
                  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${summaryData.section.code}-all-time-attendance.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <i className="bi bi-filetype-csv me-1" /> Export CSV
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <span className="fw-bold">
                  {summaryData
                    ? `${summaryData.section.code} Cumulative Record (${
                        sumStartDate || sumEndDate ? `${sumStartDate || 'Start'} to ${sumEndDate || 'Today'}` : 'All Time'
                      })`
                    : 'Cumulative Attendance Summary'}
                </span>
                <span className="badge text-bg-light border text-dark ms-2">
                  {summaryData ? `${summaryData.totalWorkingDays} Working Day(s) Recorded` : '0 Working Days'}
                </span>
              </div>
              <RollSuggestInput
                students={summaryData?.records || []}
                placeholder="Search roll or name..."
                wrapperStyle={{ width: '210px' }}
                value={sumSearch}
                onChange={setSumSearch}
              />
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th className="text-success">Present Days</th>
                    <th className="text-danger">Absent Days</th>
                    <th>Total Days</th>
                    <th>Attendance %</th>
                    <th className="text-end">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSummaryRecords.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        No matching students found.
                      </td>
                    </tr>
                  ) : (
                    filteredSummaryRecords.map((r, i) => {
                      let pctClass = 'text-bg-success';
                      if (r.totalDays === 0) pctClass = 'text-bg-secondary';
                      else if (r.attendancePercentage < 65) pctClass = 'text-bg-danger';
                      else if (r.attendancePercentage < 75) pctClass = 'text-bg-warning';
                      return (
                        <tr key={r.rollNumber}>
                          <td className="text-muted small">{i + 1}</td>
                          <td>
                            <span className="roll-chip">{r.rollNumber}</span>
                          </td>
                          <td>{r.name || '-'}</td>
                          <td className="text-success fw-semibold">{r.presentDays}</td>
                          <td className="text-danger fw-semibold">{r.absentDays}</td>
                          <td className="fw-semibold">
                            {r.presentDays} / {r.totalDays}
                          </td>
                          <td>
                            <span className={`badge ${pctClass}`}>{r.attendancePercentage}%</span>
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => {
                                navigate('/teacher/student-history');
                                loadStudentHistoryByRoll(r.rollNumber);
                              }}
                            >
                              View Days
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'student-history' && (
        <>
          <div className="card mb-4 border-primary border-opacity-25">
            <div className="card-header bg-white fw-bold text-primary">
              <i className="bi bi-person-lines-fill me-2" /> Student Attendance History Lookup
            </div>
            <div className="card-body">
              <StudentLookupBox
                students={studentDatalist}
                value={historyQuery}
                onChange={setHistoryQuery}
                onLookupRoll={(roll) => loadStudentHistoryByRoll(roll)}
                onMultipleMatches={(matches) => {
                  setHistoryError('');
                  setHistoryResult({ multipleMatches: true, matches });
                }}
                onNotFound={(msg) => {
                  setHistoryResult(null);
                  setHistoryError(msg);
                }}
                placeholder="e.g. 24A31A4301 or student name"
                buttonLabel="Lookup History"
              />
            </div>
          </div>

          {historyError && <div className="alert alert-danger">{historyError}</div>}

          {!historyResult && !historyError && (
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center py-5 px-4">
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3"
                  style={{ width: '64px', height: '64px', fontSize: '1.75rem' }}
                >
                  <i className="bi bi-person-vcard" />
                </div>
                <h5 className="fw-bold mb-2">Lookup Student Attendance History</h5>
                <p className="text-muted small mx-auto mb-0" style={{ maxWidth: '460px' }}>
                  Enter a roll number or student name from your allotted class above to view their attendance summary
                  and daily records.
                </p>
              </div>
            </div>
          )}

          {historyResult?.multipleMatches && (
            <div className="card">
              <div className="card-header bg-white fw-bold">
                Select Matching Student ({historyResult.matches.length})
              </div>
              <div className="list-group list-group-flush">
                {historyResult.matches.map((m) => (
                  <button
                    key={m.rollNumber}
                    type="button"
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                    onClick={() => loadStudentHistoryByRoll(m.rollNumber)}
                  >
                    <div>
                      <span className="roll-chip me-2">{m.rollNumber}</span>
                      <strong>{m.name}</strong>
                    </div>
                    <span className="badge text-bg-primary">{m.sectionCode}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {historyResult && !historyResult.multipleMatches && (
            <>
              <div className="card mb-3">
                <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <div>
                    <h5 className="fw-bold mb-1">
                      {historyResult.student.rollNumber}{' '}
                      {historyResult.student.name ? `- ${historyResult.student.name}` : ''}
                    </h5>
                    <span className="badge text-bg-primary me-1">{historyResult.student.sectionCode}</span>
                    <span className="badge text-bg-light border text-dark">
                      {historyResult.student.year} Year
                    </span>
                  </div>
                  <div className="d-flex gap-4 text-center">
                    <div>
                      <div className="small text-muted">Classes</div>
                      <div className="fw-bold fs-5">{historyResult.summary.totalClasses}</div>
                    </div>
                    <div>
                      <div className="small text-success">Present</div>
                      <div className="fw-bold fs-5 text-success">{historyResult.summary.presentCount}</div>
                    </div>
                    <div>
                      <div className="small text-danger">Absent</div>
                      <div className="fw-bold fs-5 text-danger">{historyResult.summary.absentCount}</div>
                    </div>
                    <div>
                      <div className="small text-primary">Percentage</div>
                      <div className="fw-bold fs-5 text-primary">
                        {historyResult.summary.attendancePercentage}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Session</th>
                        <th>Status</th>
                        <th>Submitted By</th>
                        <th>Correction Info</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyResult.records.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center py-4 text-muted">
                            No attendance records found yet.
                          </td>
                        </tr>
                      ) : (
                        historyResult.records.map((r) => (
                          <tr key={r._id || r.date}>
                            <td className="fw-semibold">{r.date}</td>
                            <td>{r.session}</td>
                            <td>
                              <StatusBadge status={r.status} />
                            </td>
                            <td>
                              {r.submittedByName} ({r.submittedByRole})
                            </td>
                            <td>
                              {r.isModifiedByTeacher ? (
                                <span className="text-info-emphasis">Modified: {r.correctionReason}</span>
                              ) : (
                                '-'
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {activeTab === 'audit-logs' && (
        <>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap gap-2 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Section</label>
                <select
                  className="form-select form-select-sm"
                  value={auditSection}
                  onChange={(e) => setAuditSection(e.target.value)}
                >
                  <option value="">All</option>
                  {sections.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Action</label>
                <select
                  className="form-select form-select-sm"
                  value={auditAction}
                  onChange={(e) => setAuditAction(e.target.value)}
                >
                  <option value="">All Actions</option>
                  <option value="CREATE">CREATE</option>
                  <option value="CORRECTION">CORRECTION</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={auditDate}
                  onChange={(e) => setAuditDate(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Roll Number</label>
                <RollSuggestInput
                  students={studentDatalist}
                  placeholder="Optional roll no"
                  value={auditRoll}
                  onChange={setAuditRoll}
                  onKeyDown={(e) => e.key === 'Enter' && loadAuditLogs()}
                />
              </div>
              <button className="btn btn-sm btn-primary" onClick={loadAuditLogs}>
                Filter Logs
              </button>
            </div>
          </div>
          <div className="card">
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Timestamp (IST)</th>
                    <th>Action</th>
                    <th>Roll Number</th>
                    <th>Section</th>
                    <th>Date</th>
                    <th>Status Change</th>
                    <th>Performed By</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        No audit logs found.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((l) => (
                      <tr key={l._id}>
                        <td className="small">{formatDateTimeIST(l.timestamp)}</td>
                        <td>
                          <span className={`badge ${l.action === 'CORRECTION' ? 'text-bg-warning' : 'text-bg-secondary'}`}>
                            {l.action}
                          </span>
                        </td>
                        <td>
                          <span className="roll-chip">{l.rollNumber}</span>
                        </td>
                        <td>{l.sectionCode}</td>
                        <td>{l.date}</td>
                        <td className="small">
                          {l.previousStatus ? `${l.previousStatus} → ` : ''}
                          <strong>{l.newStatus}</strong>
                        </td>
                        <td className="small">
                          {l.performedByName} ({l.performedByRole})
                        </td>
                        <td className="small">{l.reason || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'manage-students' && (
        <>
          <div className="alert alert-info small mb-3">
            {allottedLabel ? (
              <>
                <i className="bi bi-shield-check me-1" /> Showing students from your allotted Class Teacher section(s):{' '}
                <strong>{allottedLabel}</strong>.
              </>
            ) : (
              <>
                <i className="bi bi-info-circle me-1" /> You are not currently allotted as Class Teacher for any section. Ask HOD to allot a section.
              </>
            )}
          </div>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap gap-2 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">PMS / Fee Type</label>
                <select className="form-select form-select-sm" value={msFee} onChange={(e) => setMsFee(e.target.value)}>
                  <option value="">All Fee Types</option>
                  <option value="PMS">PMS</option>
                  <option value="NON-PMS">NON-PMS</option>
                  <option value="NPMS">NPMS</option>
                  <option value="MANAGEMENT">Management</option>
                  <option value="UNASSIGNED">Unassigned</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Transport / Hostel</label>
                <select className="form-select form-select-sm" value={msCat} onChange={(e) => setMsCat(e.target.value)}>
                  <option value="">All Transport/Hostel</option>
                  <option value="BUS">Bus Students</option>
                  <option value="HOSTLERS">All Hostlers</option>
                  <option value="COLLEGE_HOSTEL">College Hostlers</option>
                  <option value="NON_COLLEGE_HOSTEL">Non-College Hostlers</option>
                  <option value="DAY_SCHOLAR">Day Scholars</option>
                  <option value="UNASSIGNED">Unassigned</option>
                </select>
              </div>
              <div className="position-relative" style={{ minWidth: '220px' }}>
                <label className="form-label small fw-semibold mb-1">Search</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Search roll or name..."
                  value={msSearch}
                  onChange={(e) => {
                    setMsSearch(e.target.value);
                    setMsSearchFocused(true);
                  }}
                  onFocus={() => setMsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setMsSearchFocused(false), 180)}
                  onKeyDown={(e) => e.key === 'Enter' && loadManageStudents()}
                  autoComplete="off"
                />
                {msSearchFocused && msSearch.trim() && (() => {
                  const q = msSearch.trim().toLowerCase();
                  const matches = msStudents
                    .filter(
                      (s) =>
                        s.rollNumber.toLowerCase().includes(q) ||
                        (s.name || '').toLowerCase().includes(q)
                    )
                    .slice(0, 10);
                  if (matches.length === 0) return null;
                  return (
                    <div
                      className="list-group position-absolute w-100 shadow mt-1"
                      style={{ zIndex: 1050, maxHeight: '240px', overflowY: 'auto' }}
                    >
                      {matches.map((s) => (
                        <button
                          key={s.rollNumber}
                          type="button"
                          className="list-group-item list-group-item-action py-2 px-2 d-flex justify-content-between align-items-center gap-2"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setMsSearch(s.rollNumber);
                            setMsSearchFocused(false);
                            loadManageStudents(s.rollNumber);
                          }}
                        >
                          <div className="text-truncate">
                            <span className="roll-chip me-1">{s.rollNumber}</span>
                            <span className="small fw-semibold">{s.name || '-'}</span>
                          </div>
                          <span className="badge text-bg-light border text-dark flex-shrink-0">{s.sectionCode}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => loadManageStudents()}>
                Filter
              </button>
            </div>
          </div>
          <div className="card">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>PMS / Fee Type</th>
                    <th>Bus / Hostel Type</th>
                    <th>Route / Hostel Note</th>
                    <th className="text-end">Save</th>
                  </tr>
                </thead>
                <tbody>
                  {msStudents.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        No assigned class students found.
                      </td>
                    </tr>
                  ) : (
                    msStudents.map((s, idx) => {
                      const edit = msEdits[s._id] || {
                        feeCategory: s.feeCategory || 'UNASSIGNED',
                        residenceType: s.residenceType || 'UNASSIGNED',
                        residenceNote: s.residenceNote || '',
                      };
                      const isBus = edit.residenceType === 'BUS';
                      const isHostler =
                        edit.residenceType === 'COLLEGE_HOSTEL' || edit.residenceType === 'NON_COLLEGE_HOSTEL';
                      return (
                        <tr key={s._id}>
                          <td className="text-muted small">{idx + 1}</td>
                          <td>
                            <span className="roll-chip">{s.rollNumber}</span>
                          </td>
                          <td>{s.name || '-'}</td>
                          <td>{s.sectionCode}</td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={edit.feeCategory}
                              onChange={(e) =>
                                setMsEdits((prev) => ({
                                  ...prev,
                                  [s._id]: { ...edit, feeCategory: e.target.value },
                                }))
                              }
                            >
                              <option value="UNASSIGNED">Unassigned</option>
                              <option value="PMS">PMS</option>
                              <option value="NON-PMS">NON-PMS</option>
                              <option value="NPMS">NPMS</option>
                              <option value="MANAGEMENT">Management</option>
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={edit.residenceType}
                              onChange={(e) =>
                                setMsEdits((prev) => ({
                                  ...prev,
                                  [s._id]: { ...edit, residenceType: e.target.value },
                                }))
                              }
                            >
                              <option value="UNASSIGNED">Unassigned</option>
                              <option value="BUS" disabled={isHostler}>
                                Bus Student{isHostler ? ' (Locked)' : ''}
                              </option>
                              <option value="COLLEGE_HOSTEL" disabled={isBus}>
                                College Hostler{isBus ? ' (Locked)' : ''}
                              </option>
                              <option value="NON_COLLEGE_HOSTEL" disabled={isBus}>
                                Non-College Hostler{isBus ? ' (Locked)' : ''}
                              </option>
                              <option value="DAY_SCHOLAR">Day Scholar</option>
                            </select>
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Bus No / Hostel Block..."
                              value={edit.residenceNote}
                              onChange={(e) =>
                                setMsEdits((prev) => ({
                                  ...prev,
                                  [s._id]: { ...edit, residenceNote: e.target.value },
                                }))
                              }
                            />
                          </td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={async () => {
                                try {
                                  await apiRequest(`/students/${s._id}`, {
                                    method: 'PATCH',
                                    body: edit,
                                  });
                                  showToast('Student details saved.', 'success');
                                  await loadManageStudents();
                                } catch (err) {
                                  showToast(err.message || 'Update failed.', 'danger');
                                }
                              }}
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'bus-students' && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Class Bus Students</div>
                <div className="stat-value text-primary">{busStudents.length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">II Year Bus</div>
                <div className="stat-value text-success">{busStudents.filter((s) => s.year === 'II').length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">III Year Bus</div>
                <div className="stat-value text-info">{busStudents.filter((s) => s.year === 'III').length}</div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <span className="fw-bold">
                <i className="bi bi-bus-front me-1 text-primary" /> Bus Students (Allotted Class)
              </span>
              <div className="d-flex flex-wrap gap-2">
                <RollSuggestInput
                  students={busStudents}
                  placeholder="Search roll, name, route..."
                  wrapperStyle={{ width: '210px' }}
                  value={busSearch}
                  onChange={setBusSearch}
                />
                <button
                  className="btn btn-sm btn-success"
                  onClick={() => {
                    const params = new URLSearchParams({ assignedOnly: 'true', residenceType: 'BUS' });
                    if (busSearch.trim()) params.set('search', busSearch.trim());
                    window.location.href = `/api/students/export/excel?${params.toString()}`;
                  }}
                >
                  <i className="bi bi-file-earmark-excel me-1" /> Export Excel
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>Bus Route / Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBus.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted">
                        No bus students found in your allotted class.
                      </td>
                    </tr>
                  ) : (
                    filteredBus.map((s, idx) => (
                      <tr key={s._id}>
                        <td className="text-muted small">{idx + 1}</td>
                        <td>
                          <span className="roll-chip">{s.rollNumber}</span>
                        </td>
                        <td>{s.name || '-'}</td>
                        <td>{s.sectionCode}</td>
                        <td className="small text-muted">{s.residenceNote || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'hostlers' && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Class Hostlers</div>
                <div className="stat-value text-primary">{hostlers.length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">College Hostel</div>
                <div className="stat-value text-success">
                  {hostlers.filter((s) => s.residenceType === 'COLLEGE_HOSTEL').length}
                </div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Non-College Hostel</div>
                <div className="stat-value text-warning">
                  {hostlers.filter((s) => s.residenceType === 'NON_COLLEGE_HOSTEL').length}
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <span className="fw-bold">
                <i className="bi bi-building me-1 text-primary" /> Hostlers (Allotted Class)
              </span>
              <div className="d-flex flex-wrap gap-2">
                <select
                  className="form-select form-select-sm"
                  style={{ width: '175px' }}
                  value={hostelType}
                  onChange={(e) => setHostelType(e.target.value)}
                >
                  <option value="HOSTLERS">All Hostlers</option>
                  <option value="COLLEGE_HOSTEL">College Hostlers</option>
                  <option value="NON_COLLEGE_HOSTEL">Non-College Hostlers</option>
                </select>
                <RollSuggestInput
                  students={hostlers}
                  placeholder="Search roll, name, hostel..."
                  wrapperStyle={{ width: '210px' }}
                  value={hostelSearch}
                  onChange={setHostelSearch}
                />
                <button
                  className="btn btn-sm btn-success"
                  onClick={() => {
                    const params = new URLSearchParams({ assignedOnly: 'true', residenceType: hostelType });
                    if (hostelSearch.trim()) params.set('search', hostelSearch.trim());
                    window.location.href = `/api/students/export/excel?${params.toString()}`;
                  }}
                >
                  <i className="bi bi-file-earmark-excel me-1" /> Export Excel
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>Hostel Type</th>
                    <th>Block / Room / Hostel Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHostlers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        No hostlers found in your allotted class.
                      </td>
                    </tr>
                  ) : (
                    filteredHostlers.map((s, idx) => (
                      <tr key={s._id}>
                        <td className="text-muted small">{idx + 1}</td>
                        <td>
                          <span className="roll-chip">{s.rollNumber}</span>
                        </td>
                        <td>{s.name || '-'}</td>
                        <td>{s.sectionCode}</td>
                        <td>
                          <span
                            className={`badge ${
                              s.residenceType === 'COLLEGE_HOSTEL' ? 'text-bg-success' : 'text-bg-warning'
                            }`}
                          >
                            {s.residenceType === 'COLLEGE_HOSTEL' ? 'College Hostler' : 'Non-College Hostler'}
                          </span>
                        </td>
                        <td className="small text-muted">{s.residenceNote || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {corrModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleCorrectionSubmit}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Correct Student Attendance</h5>
                    <button type="button" className="btn-close" onClick={() => setCorrModal(null)} />
                  </div>
                  <div className="modal-body">
                    <div className="mb-3">
                      <div className="small text-muted">Student Roll Number</div>
                      <div className="fw-bold fs-5 font-monospace">{corrModal.rollNumber}</div>
                    </div>
                    <div className="mb-3">
                      <div className="small text-muted">Current Status</div>
                      <div className="mt-1">
                        <StatusBadge status={corrModal.status} />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">New Status</label>
                      <select
                        className="form-select"
                        value={corrNewStatus}
                        onChange={(e) => setCorrNewStatus(e.target.value)}
                        required
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label fw-semibold">Correction Reason (Required for Audit)</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        minLength={3}
                        required
                        placeholder="e.g., Late entry approved by faculty / Medical excuse"
                        value={corrReason}
                        onChange={(e) => setCorrReason(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setCorrModal(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Save Correction
                    </button>
                  </div>
                </form>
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

export default function TeacherDashboard() {
  return (
    <AppShell allowedRoles={['TEACHER']} pageTitle="Teacher Attendance & Corrections">
      <TeacherContent />
    </AppShell>
  );
}
