import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import HodManagementTabs from '../components/HodManagementTabs';
import StudentDetailsView from '../components/StudentDetailsView';
import StudentLookupBox from '../components/StudentLookupBox';
import RollSuggestInput from '../components/RollSuggestInput';
import ShortageTrackerView from '../components/ShortageTrackerView';
import { useUI } from '../context/UIContext';
import { ALL_SECTIONS, YEAR_SECTIONS_MAP, apiRequest } from '../utils/api';
import { StatusBadge, formatDMY, formatDateTimeIST } from '../utils/formatters';

function getYearCardTheme(year) {
  if (year === 'II') {
    return {
      cardStyle: { borderTop: '4px solid #16a34a' },
      titleStyle: { color: '#15803d' },
      badgeStyle: { backgroundColor: '#16a34a', color: '#fff' },
      pillStyle: { backgroundColor: '#dcfce7', color: '#166534' },
    };
  }
  if (year === 'III') {
    return {
      cardStyle: { borderTop: '4px solid #2563eb' },
      titleStyle: { color: '#1d4ed8' },
      badgeStyle: { backgroundColor: '#2563eb', color: '#fff' },
      pillStyle: { backgroundColor: '#dbeafe', color: '#1e40af' },
    };
  }
  return {
    cardStyle: { borderTop: '4px solid #7c3aed' },
    titleStyle: { color: '#6d28d9' },
    badgeStyle: { backgroundColor: '#7c3aed', color: '#fff' },
    pillStyle: { backgroundColor: '#ede9fe', color: '#5b21b6' },
  };
}

function HodContent() {
  const { tab } = useParams();
  const [searchParams] = useSearchParams();
  const { showToast, setLoading } = useUI();

  const activeTab = [
    'day-records',
    'shortage',
    'roll-history',
    'student-details',
    'all-time-record',
    'daily-reports',
    'audit-history',
    'manage-staff',
    'manage-sections',
    'manage-students',
    'bus-students',
    'hostlers',
    'holidays',
    'complaints',
  ].includes(tab)
    ? tab
    : 'overview';

  // Top filter bar state (used in overview & day-records)
  const [dateFilter, setDateFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');

  // Overview data
  const [overviewData, setOverviewData] = useState(null);
  const [filteredSections, setFilteredSections] = useState(null);
  const [briefing, setBriefing] = useState(null);

  // Roster modal
  const [rosterModal, setRosterModal] = useState(null);
  const [rosterModalFilter, setRosterModalFilter] = useState('ALL');

  // Day records
  const [dayStatusFilter, setDayStatusFilter] = useState('ALL');
  const [dayRollSearch, setDayRollSearch] = useState('');
  const [dayRecordsData, setDayRecordsData] = useState(null);

  // Roll history
  const [allStudentsList, setAllStudentsList] = useState([]);
  const [rollQuery, setRollQuery] = useState('');
  const [rollResult, setRollResult] = useState(null);
  const [rollError, setRollError] = useState('');
  const [hodCorrModal, setHodCorrModal] = useState(null);
  const [hodCorrStatus, setHodCorrStatus] = useState('PRESENT');
  const [hodCorrReason, setHodCorrReason] = useState('');
  const [bulkEditModal, setBulkEditModal] = useState(null);
  const [bulkStartDate, setBulkStartDate] = useState('');
  const [bulkEndDate, setBulkEndDate] = useState('');
  const [bulkStatus, setBulkStatus] = useState('PRESENT');
  const [bulkReason, setBulkReason] = useState('');

  // All-Time Record (3-Tab Preview)
  const [yearExportSelect, setYearExportSelect] = useState('III');
  const [yearExportStart, setYearExportStart] = useState('');
  const [yearExportEnd, setYearExportEnd] = useState('');
  const [yearPreviewData, setYearPreviewData] = useState([]);
  const [yearPreviewTab, setYearPreviewTab] = useState(0);

  // Daily Reports
  const [dailyStartDate, setDailyStartDate] = useState('');
  const [dailyEndDate, setDailyEndDate] = useState('');
  const [dailyYearFilter, setDailyYearFilter] = useState('');
  const [dailySectionFilter, setDailySectionFilter] = useState('');
  const [dailyRecords, setDailyRecords] = useState([]);

  // Audit History
  const [auditYear, setAuditYear] = useState('');
  const [auditSection, setAuditSection] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditStatus, setAuditStatus] = useState('');
  const [auditRole, setAuditRole] = useState('');
  const [auditDate, setAuditDate] = useState('');
  const [auditRoll, setAuditRoll] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiRequest('/health');
        const today = res.todayIST;
        setDateFilter(today);
        setDailyStartDate(today);
        setDailyEndDate(today);
      } catch {
        // ignore
      }
      try {
        const stuRes = await apiRequest('/students');
        setAllStudentsList(stuRes.data.students || []);
      } catch {
        // non-blocking autocomplete
      }
    })();
  }, []);

  const getFilterParams = (dt = dateFilter, yr = yearFilter, sec = sectionFilter) => {
    const p = new URLSearchParams();
    if (dt) p.set('date', dt);
    if (yr) p.set('year', yr);
    if (sec) p.set('sectionCode', sec);
    return p;
  };

  const loadOverview = async (dt = dateFilter) => {
    if (!dt) return;
    try {
      setLoading(true);
      const [res, briefRes] = await Promise.all([
        apiRequest(`/hod/overview?date=${encodeURIComponent(dt)}`),
        apiRequest(`/hod/briefing?date=${encodeURIComponent(dt)}`).catch(() => null),
      ]);
      setOverviewData(res.data);
      if (briefRes?.data) setBriefing(briefRes.data);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const openFilteredSectionsView = async (yr, sec, dt = dateFilter) => {
    if (!yr && !sec) {
      setFilteredSections(null);
      await loadOverview(dt);
      return;
    }
    const params = new URLSearchParams({ date: dt });
    if (yr) params.set('year', yr);
    if (sec) params.set('sectionCode', sec);
    try {
      setLoading(true);
      const res = await apiRequest(`/hod/overview?${params.toString()}`);
      setFilteredSections(res.data.sections || []);
    } catch (err) {
      showToast(err.message || 'Failed to load section overview.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dateFilter && activeTab === 'overview') {
      if (yearFilter || sectionFilter) openFilteredSectionsView(yearFilter, sectionFilter, dateFilter);
      else loadOverview(dateFilter);
    }
  }, [dateFilter, activeTab]);

  const openSectionRosterModal = async (sectionCode) => {
    try {
      setLoading(true);
      const res = await apiRequest(
        `/attendance/section?sectionCode=${encodeURIComponent(sectionCode)}&date=${encodeURIComponent(dateFilter)}`
      );
      setRosterModal(res.data);
      setRosterModalFilter('ALL');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadDayRecords = async () => {
    if (!dateFilter) return;
    const params = getFilterParams();
    if (dayStatusFilter && dayStatusFilter !== 'ALL') params.set('status', dayStatusFilter);
    if (dayRollSearch.trim()) params.set('search', dayRollSearch.trim().toUpperCase());
    try {
      setLoading(true);
      const res = await apiRequest(`/hod/attendance-records?${params.toString()}`);
      setDayRecordsData(res.data);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qRoll = searchParams.get('roll');
    if (activeTab === 'roll-history' && qRoll) {
      lookupRollHistory(qRoll);
    }
  }, [activeTab, searchParams]);

  const lookupRollHistory = async (roll) => {
    const q = String(roll || '').trim();
    if (!q) return;
    setRollQuery(q);
    setRollError('');
    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/student/${encodeURIComponent(q)}`);
      setRollResult(res.data);
    } catch (err) {
      setRollResult(null);
      setRollError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadHodYearAllTimePreview = async (yr = yearExportSelect) => {
    const sectionCodes = ['A', 'B', 'C'].map((l) => `${yr}-${l}`);
    try {
      setLoading(true);
      const responses = await Promise.all(
        sectionCodes.map((sectionCode) => {
          const params = new URLSearchParams({ sectionCode });
          if (yearExportStart) params.set('startDate', yearExportStart);
          if (yearExportEnd) params.set('endDate', yearExportEnd);
          return apiRequest(`/attendance/section-summary?${params.toString()}`);
        })
      );
      setYearPreviewData(responses.map((r, i) => ({ code: sectionCodes[i], data: r.data })));
      setYearPreviewTab(0);
    } catch (err) {
      showToast(err.message || 'Failed to load year-wise preview.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadDailyReport = async (
    sDate = dailyStartDate,
    eDate = dailyEndDate,
    yr = dailyYearFilter,
    sec = dailySectionFilter
  ) => {
    const params = new URLSearchParams();
    if (sDate) params.set('startDate', sDate);
    if (eDate) params.set('endDate', eDate);
    if (yr) params.set('year', yr);
    if (sec) params.set('sectionCode', sec);
    try {
      setLoading(true);
      const res = await apiRequest(`/hod/daily-report?${params.toString()}`);
      setDailyRecords(res.data.records || []);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadHodAuditLogs = async (overrides = {}) => {
    const yr = overrides.year ?? auditYear;
    const sec = overrides.section ?? auditSection;
    const act = overrides.action ?? auditAction;
    const st = overrides.status ?? auditStatus;
    const rl = overrides.role ?? auditRole;
    const dt = overrides.date ?? auditDate;
    const rn = overrides.roll ?? auditRoll;

    const params = new URLSearchParams({ limit: '500' });
    if (yr) params.set('year', yr);
    if (sec) params.set('sectionCode', sec);
    if (act) params.set('action', act);
    if (st) params.set('status', st);
    if (rl) params.set('performedByRole', rl);
    if (dt) params.set('date', dt);
    if (rn.trim()) params.set('rollNumber', rn.trim().toUpperCase());

    try {
      setLoading(true);
      const res = await apiRequest(`/attendance/audit-logs?${params.toString()}`);
      setAuditLogs(res.data.logs || []);
    } catch (err) {
      showToast(err.message || 'Failed to load audit logs.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'day-records' && dateFilter) loadDayRecords();
    else if (activeTab === 'all-time-record') loadHodYearAllTimePreview();
    else if (activeTab === 'daily-reports' && dailyStartDate) loadDailyReport();
    else if (activeTab === 'audit-history') loadHodAuditLogs();
  }, [activeTab]);

  const allowedOverviewSections = yearFilter ? YEAR_SECTIONS_MAP[yearFilter] || [] : ALL_SECTIONS;
  const allowedDailySections = dailyYearFilter ? YEAR_SECTIONS_MAP[dailyYearFilter] || [] : ALL_SECTIONS;

  const allSections = overviewData?.sections || [];
  const iiSecs = allSections.filter((s) => s.year === 'II');
  const iiiSecs = allSections.filter((s) => s.year === 'III');
  const ivSecs = allSections.filter((s) => s.year === 'IV');

  const calcYearStats = (secs) => {
    const total = secs.reduce((a, s) => a + s.totalStudents, 0);
    const pres = secs.reduce((a, s) => a + s.presentCount, 0);
    const abs = secs.reduce((a, s) => a + s.absentCount, 0);
    const fin = secs.filter((s) => s.isFinalized).length;
    const pct = total > 0 ? Number(((pres / total) * 100).toFixed(2)) : 0;
    return { total, pres, abs, fin, pct };
  };

  const iiStats = calcYearStats(iiSecs);
  const iiiStats = calcYearStats(iiiSecs);
  const ivStats = calcYearStats(ivSecs);

  const renderSectionCards = (secs) => (
    <div className="row g-3">
      {secs.map((sec) => {
        const theme = getYearCardTheme(sec.year);
        return (
          <div key={sec.code} className="col-md-4 col-sm-6">
            <div
              className="card section-card-clickable h-100"
              style={theme.cardStyle}
              onClick={() => openSectionRosterModal(sec.code)}
            >
              <div className="card-body py-3 px-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <h5 className="fw-bold mb-0" style={theme.titleStyle}>
                    {sec.code}
                  </h5>
                  {sec.isFinalized ? (
                    <span className="badge" style={theme.badgeStyle}>
                      {sec.attendancePercentage}%
                    </span>
                  ) : (
                    <span className="badge text-bg-warning">Pending</span>
                  )}
                </div>
                <div className="small text-muted text-truncate mb-2">
                  Strength: {sec.totalStudents}
                  {sec.classTeacherName && (
                    <>
                      {' '}
                      &bull; <strong>{sec.classTeacherName}</strong>
                    </>
                  )}
                </div>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 my-2">
                  <div className="px-2 py-1 rounded-2 d-inline-flex align-items-baseline gap-1" style={theme.pillStyle}>
                    <span className="small fw-semibold">Present:</span>
                    <span className="fs-5 fw-bold lh-1">{sec.presentCount}</span>
                  </div>
                  <div className="d-flex gap-2 small">
                    <span className="text-danger fw-semibold">Absent: {sec.absentCount}</span>
                    <span className="text-muted">Not Marked: {sec.notMarkedCount}</span>
                  </div>
                </div>
                <div className="d-flex justify-content-between align-items-center gap-2 small text-muted mt-2 pt-2 border-top">
                  <span className="text-truncate">
                    {sec.submittedByName ? `Submitted by ${sec.submittedByName}` : 'Not submitted yet'}
                  </span>
                  <span className="text-primary text-nowrap">
                    <i className="bi bi-eye me-1" />
                    Absentees
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const isMgmtTab = [
    'manage-staff',
    'manage-sections',
    'manage-students',
    'bus-students',
    'hostlers',
    'holidays',
    'complaints',
  ].includes(activeTab);

  return (
    <>
      {(activeTab === 'overview' || activeTab === 'day-records') && (
        <div className="card mb-4">
          <div className="card-body d-flex flex-wrap gap-3 align-items-end">
            <div>
              <label className="form-label small fw-semibold mb-1">Date (IST)</label>
              <input
                type="date"
                className="form-control form-control-sm"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label small fw-semibold mb-1">Year</label>
              <select
                className="form-select form-select-sm"
                value={yearFilter}
                onChange={(e) => {
                  const yr = e.target.value;
                  setYearFilter(yr);
                  const allowed = yr ? YEAR_SECTIONS_MAP[yr] || [] : ALL_SECTIONS;
                  const nextSec = allowed.includes(sectionFilter) ? sectionFilter : '';
                  setSectionFilter(nextSec);
                  if (activeTab === 'overview') openFilteredSectionsView(yr, nextSec);
                }}
              >
                <option value="">All Years (II, III &amp; IV)</option>
                <option value="II">II Year</option>
                <option value="III">III Year</option>
                <option value="IV">IV Year</option>
              </select>
            </div>
            <div>
              <label className="form-label small fw-semibold mb-1">Section</label>
              <select
                className="form-select form-select-sm"
                value={sectionFilter}
                onChange={(e) => {
                  const sec = e.target.value;
                  let yr = yearFilter;
                  if (sec.startsWith('II-')) yr = 'II';
                  else if (sec.startsWith('III-')) yr = 'III';
                  else if (sec.startsWith('IV-')) yr = 'IV';
                  setYearFilter(yr);
                  setSectionFilter(sec);
                  if (activeTab === 'overview') openFilteredSectionsView(yr, sec);
                }}
              >
                <option value="">{yearFilter ? `All ${yearFilter} Year Sections` : 'All 9 Sections'}</option>
                {allowedOverviewSections.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                if (activeTab === 'day-records') loadDayRecords();
                else openFilteredSectionsView(yearFilter, sectionFilter);
              }}
            >
              <i className="bi bi-funnel me-1" /> Apply
            </button>
            <div className="ms-auto d-flex gap-2">
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  window.location.href = `/api/hod/export/csv?${getFilterParams().toString()}`;
                }}
              >
                <i className="bi bi-filetype-csv me-1" /> Export CSV
              </button>
              <button
                className="btn btn-sm btn-success"
                onClick={() => {
                  window.location.href = `/api/hod/export/excel?${getFilterParams().toString()}`;
                }}
              >
                <i className="bi bi-file-earmark-excel me-1" /> Export Excel
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'overview' && !filteredSections && (
        <>
          {briefing && (
            <div className="card border-0 shadow-sm mb-3" style={{ background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)', borderLeft: '4px solid #2563eb' }}>
              <div className="card-body py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="small fw-bold text-primary">
                  <i className="bi bi-sun-fill me-1 text-warning" /> Morning Briefing ({formatDMY(briefing.date)})
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <span
                    className={`badge rounded-pill px-3 py-2 ${
                      briefing.pendingSectionsCount > 0
                        ? 'bg-warning text-dark'
                        : 'bg-success text-white'
                    }`}
                  >
                    <i className={`bi ${briefing.pendingSectionsCount > 0 ? 'bi-hourglass-split' : 'bi-check-circle-fill'} me-1`} />
                    {briefing.pendingSectionsCount > 0
                      ? `${briefing.pendingSectionsCount} Section(s) Pending`
                      : 'All Sections Submitted'}
                  </span>
                </div>
              </div>
            </div>
          )}
          <div className="row g-3 mb-4">
            <div className="col-lg-3 col-md-6">
              <div className="stat-card h-100">
                <div className="stat-label">Department Strength</div>
                <div className="stat-value text-primary">{overviewData?.department?.totalDepartmentStrength || 0}</div>
                <div className="small text-muted">Registered Students</div>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="stat-card h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="stat-label">II Year Present</div>
                  <span className="badge text-bg-success">{iiStats.pct}%</span>
                </div>
                <div className="d-flex align-items-baseline gap-2 mt-1">
                  <span className="stat-value text-success">{iiStats.pres}</span>
                  <span className="small text-muted">/ {iiStats.total}</span>
                </div>
                <div className="small text-muted">
                  {iiStats.fin} / 3 finalized &bull; Absent: {iiStats.abs}
                </div>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="stat-card h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="stat-label">III Year Present</div>
                  <span className="badge text-bg-primary">{iiiStats.pct}%</span>
                </div>
                <div className="d-flex align-items-baseline gap-2 mt-1">
                  <span className="stat-value text-primary">{iiiStats.pres}</span>
                  <span className="small text-muted">/ {iiiStats.total}</span>
                </div>
                <div className="small text-muted">
                  {iiiStats.fin} / 3 finalized &bull; Absent: {iiiStats.abs}
                </div>
              </div>
            </div>
            <div className="col-lg-3 col-md-6">
              <div className="stat-card h-100">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="stat-label">IV Year Present</div>
                  <span className="badge" style={{ backgroundColor: '#7c3aed', color: '#fff' }}>
                    {ivStats.pct}%
                  </span>
                </div>
                <div className="d-flex align-items-baseline gap-2 mt-1">
                  <span className="stat-value" style={{ color: '#7c3aed' }}>
                    {ivStats.pres}
                  </span>
                  <span className="small text-muted">/ {ivStats.total}</span>
                </div>
                <div className="small text-muted">
                  {ivStats.fin} / 3 finalized &bull; Absent: {ivStats.abs}
                </div>
              </div>
            </div>
          </div>

          <ul className="nav nav-tabs mb-3">
            <li className="nav-item">
              <button className="nav-link active fw-semibold" type="button">
                Section-Wise Overview
              </button>
            </li>
          </ul>
          {renderSectionCards(allSections)}
        </>
      )}

      {activeTab === 'overview' && filteredSections && renderSectionCards(filteredSections)}

      {activeTab === 'shortage' && <ShortageTrackerView allStudentsList={allStudentsList} />}

      {activeTab === 'day-records' && (
        <>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap gap-2 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Status Filter</label>
                <select
                  className="form-select form-select-sm"
                  value={dayStatusFilter}
                  onChange={(e) => setDayStatusFilter(e.target.value)}
                >
                  <option value="PRESENT">Present Students Only</option>
                  <option value="ABSENT">Absent Students Only</option>
                  <option value="ALL">All Marked Students</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Search Roll / Name</label>
                <RollSuggestInput
                  students={allStudentsList}
                  placeholder="e.g., 24A31A43D3 or name"
                  value={dayRollSearch}
                  onChange={setDayRollSearch}
                  onKeyDown={(e) => e.key === 'Enter' && loadDayRecords()}
                />
              </div>
              <button className="btn btn-sm btn-primary" onClick={loadDayRecords}>
                Load Records
              </button>
              <div className="ms-auto small text-muted fw-semibold">
                {dayRecordsData
                  ? `${dayRecordsData.date}: ${dayRecordsData.totalCount} record(s) (Present: ${dayRecordsData.presentCount}, Absent: ${dayRecordsData.absentCount})`
                  : ''}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Submitted / Modified By</th>
                  </tr>
                </thead>
                <tbody>
                  {!dayRecordsData || dayRecordsData.records.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">
                        No attendance records found for the selected filters.
                      </td>
                    </tr>
                  ) : (
                    dayRecordsData.records.map((r, i) => (
                      <tr key={r._id || `${r.rollNumber}-${i}`}>
                        <td className="text-muted small">{i + 1}</td>
                        <td>
                          <a
                            href="#/hod/roll-history"
                            className="roll-chip text-decoration-none"
                            onClick={(e) => {
                              e.preventDefault();
                              window.location.hash = '#/hod/roll-history';
                              lookupRollHistory(r.rollNumber);
                            }}
                          >
                            {r.rollNumber}
                          </a>
                        </td>
                        <td>{r.name || '-'}</td>
                        <td>{r.sectionCode}</td>
                        <td>{r.date}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="small">
                          {r.isModifiedByTeacher
                            ? `Teacher Correction: ${r.correctionReason}`
                            : `${r.submittedByName} (${r.submittedByRole})`}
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

      {activeTab === 'roll-history' && (
        <>
          <div className="card mb-4 border-primary border-opacity-25">
            <div className="card-header bg-white fw-bold text-primary">
              <i className="bi bi-person-vcard-fill me-2" /> Roll Number Attendance Lookup
            </div>
            <div className="card-body">
              <StudentLookupBox
                students={allStudentsList}
                value={rollQuery}
                onChange={setRollQuery}
                onLookupRoll={(roll) => lookupRollHistory(roll)}
                onMultipleMatches={(matches) => {
                  setRollError('');
                  setRollResult({ multipleMatches: true, matches });
                }}
                onNotFound={(msg) => {
                  setRollResult(null);
                  setRollError(msg);
                }}
                buttonLabel="Lookup Roll History"
              />
            </div>
          </div>

          {rollError && <div className="alert alert-danger">{rollError}</div>}

          {!rollResult && !rollError && (
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center py-5 px-4">
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3"
                  style={{ width: '64px', height: '64px', fontSize: '1.75rem' }}
                >
                  <i className="bi bi-person-lines-fill" />
                </div>
                <h5 className="fw-bold mb-2">Lookup Any Student&apos;s Attendance History</h5>
                <p className="text-muted small mx-auto mb-0" style={{ maxWidth: '500px' }}>
                  Start typing a roll number (e.g. <code>24A31A43D3</code>, <code>I3</code>) or student name above to
                  view their complete day-by-day attendance record, percentage, and past HOD/Teacher modifications.
                </p>
              </div>
            </div>
          )}

          {rollResult?.multipleMatches && (
            <div className="card">
              <div className="card-header bg-white fw-bold">
                Select Matching Student ({rollResult.matches.length})
              </div>
              <div className="list-group list-group-flush">
                {rollResult.matches.map((m) => (
                  <button
                    key={m.rollNumber}
                    type="button"
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                    onClick={() => lookupRollHistory(m.rollNumber)}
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

          {rollResult && !rollResult.multipleMatches && (
            <>
              <div className="card mb-3">
                <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <div>
                    <h5 className="fw-bold mb-1">
                      {rollResult.student.rollNumber}{' '}
                      {rollResult.student.name ? `- ${rollResult.student.name}` : ''}
                    </h5>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="badge text-bg-primary">{rollResult.student.sectionCode}</span>
                      <span className="badge text-bg-light border text-dark">{rollResult.student.year} Year</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary fw-semibold"
                        onClick={() => {
                          const recs = rollResult.records || [];
                          const dates = recs.map((x) => x.date).filter(Boolean).sort();
                          setBulkStartDate(dates[0] || dateFilter || '');
                          setBulkEndDate(dates[dates.length - 1] || dateFilter || '');
                          setBulkStatus('PRESENT');
                          setBulkReason('');
                          setBulkEditModal(rollResult.student);
                        }}
                      >
                        <i className="bi bi-calendar-range me-1" /> Bulk Edit Dates
                      </button>
                    </div>
                  </div>
                  <div className="d-flex gap-4 text-center">
                    <div>
                      <div className="small text-muted">Total Days</div>
                      <div className="fw-bold fs-5">{rollResult.summary.totalClasses}</div>
                    </div>
                    <div>
                      <div className="small text-success">Present</div>
                      <div className="fw-bold fs-5 text-success">{rollResult.summary.presentCount}</div>
                    </div>
                    <div>
                      <div className="small text-danger">Absent</div>
                      <div className="fw-bold fs-5 text-danger">{rollResult.summary.absentCount}</div>
                    </div>
                    <div>
                      <div className="small text-primary">Percentage</div>
                      <div className="fw-bold fs-5 text-primary">{rollResult.summary.attendancePercentage}%</div>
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
                        <th className="text-end">Modify</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rollResult.records.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center py-4 text-muted">
                            No attendance records found for this roll number yet.
                          </td>
                        </tr>
                      ) : (
                        rollResult.records.map((r) => (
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
                              {r.correctionReason ? (
                                <span className="text-info-emphasis">
                                  Modified ({r.lastModifiedByRole || 'TEACHER'}): {r.correctionReason}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="text-end">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                onClick={() => {
                                  setHodCorrModal({
                                    ...r,
                                    rollNumber: rollResult.student.rollNumber,
                                  });
                                  setHodCorrStatus(r.status === 'PRESENT' ? 'ABSENT' : 'PRESENT');
                                  setHodCorrReason('');
                                }}
                              >
                                <i className="bi bi-pencil-square me-1" /> Modify
                              </button>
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

      {activeTab === 'student-details' && <StudentDetailsView />}

      {activeTab === 'all-time-record' && (
        <>
          <div className="card mb-3 border-success border-opacity-25">
            <div className="card-header bg-white fw-bold text-success">
              <i className="bi bi-file-earmark-excel me-1" /> Year-Wise All-Time Attendance Export (3 Section Tabs in 1
              Excel)
            </div>
            <div className="card-body d-flex flex-wrap gap-3 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Year</label>
                <select
                  className="form-select form-select-sm"
                  value={yearExportSelect}
                  onChange={(e) => {
                    const yr = e.target.value;
                    setYearExportSelect(yr);
                    loadHodYearAllTimePreview(yr);
                  }}
                >
                  <option value="II">II Year (II-A, II-B, II-C)</option>
                  <option value="III">III Year (III-A, III-B, III-C)</option>
                  <option value="IV">IV Year (IV-A, IV-B, IV-C)</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">From Date (Optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={yearExportStart}
                  onChange={(e) => setYearExportStart(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">To Date (Optional)</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={yearExportEnd}
                  onChange={(e) => setYearExportEnd(e.target.value)}
                />
              </div>
              <button
                className="btn btn-sm btn-primary fw-semibold"
                onClick={() => loadHodYearAllTimePreview(yearExportSelect)}
              >
                <i className="bi bi-funnel me-1" /> Apply
              </button>
              <button
                className="btn btn-sm btn-success fw-semibold"
                onClick={() => {
                  const params = new URLSearchParams({ year: yearExportSelect });
                  if (yearExportStart) params.set('startDate', yearExportStart);
                  if (yearExportEnd) params.set('endDate', yearExportEnd);
                  window.location.href = `/api/hod/export/year-all-time/excel?${params.toString()}`;
                }}
              >
                <i className="bi bi-download me-1" /> Download Year Excel (3 Tabs)
              </button>
            </div>
          </div>

          {yearPreviewData.length > 0 && (
            <>
              <ul className="nav nav-tabs mb-3">
                {yearPreviewData.map((sec, idx) => (
                  <li key={sec.code} className="nav-item">
                    <button
                      type="button"
                      className={`nav-link fw-semibold ${yearPreviewTab === idx ? 'active' : ''}`}
                      onClick={() => setYearPreviewTab(idx)}
                    >
                      {sec.code}
                    </button>
                  </li>
                ))}
              </ul>
              {(() => {
                const active = yearPreviewData[yearPreviewTab];
                if (!active) return null;
                const workingDates = active.data.workingDates || [];
                const records = active.data.records || [];
                return (
                  <div className="card">
                    <div className="card-header bg-light fw-bold text-center">
                      CAI-{active.code}{' '}
                      <span className="small fw-normal text-muted ms-2">
                        ({workingDates.length} working day(s), {records.length} students)
                      </span>
                    </div>
                    <div className="table-responsive">
                      <table className="table table-sm table-hover align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>S.No</th>
                            <th>Roll No</th>
                            <th>Name</th>
                            {workingDates.map((d) => (
                              <th key={d} className="text-center text-nowrap">
                                {formatDMY(d)}
                              </th>
                            ))}
                            <th className="text-center text-nowrap">Present / Working Days</th>
                            <th className="text-center text-nowrap">Absent Days</th>
                            <th className="text-center">Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {records.length === 0 ? (
                            <tr>
                              <td colSpan={6 + workingDates.length} className="text-center py-4 text-muted">
                                No students found.
                              </td>
                            </tr>
                          ) : (
                            records.map((rec, rIdx) => (
                              <tr key={rec.rollNumber}>
                                <td className="text-muted small">{rIdx + 1}</td>
                                <td>
                                  <span className="roll-chip">{rec.rollNumber}</span>
                                </td>
                                <td className="text-nowrap">{rec.name || '-'}</td>
                                {workingDates.map((d) => {
                                  const st = rec.dailyStatuses ? rec.dailyStatuses[d] : null;
                                  if (st === 'PRESENT') {
                                    return (
                                      <td key={d} className="text-center">
                                        <span className="badge text-bg-success">P</span>
                                      </td>
                                    );
                                  }
                                  if (st === 'ABSENT') {
                                    return (
                                      <td key={d} className="text-center">
                                        <span className="badge text-bg-danger">AB</span>
                                      </td>
                                    );
                                  }
                                  return (
                                    <td key={d} className="text-center text-muted">
                                      -
                                    </td>
                                  );
                                })}
                                <td className="text-center fw-semibold text-nowrap">
                                  {rec.presentDays} / {rec.totalDays}
                                </td>
                                <td className="text-center text-danger fw-semibold">{rec.absentDays}</td>
                                <td className="text-center fw-bold">{rec.attendancePercentage}%</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </>
      )}

      {activeTab === 'daily-reports' && (
        <>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap gap-2 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Start Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dailyStartDate}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDailyStartDate(v);
                    loadDailyReport(v, dailyEndDate, dailyYearFilter, dailySectionFilter);
                  }}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">End Date</label>
                <input
                  type="date"
                  className="form-control form-control-sm"
                  value={dailyEndDate}
                  onChange={(e) => {
                    const v = e.target.value;
                    setDailyEndDate(v);
                    loadDailyReport(dailyStartDate, v, dailyYearFilter, dailySectionFilter);
                  }}
                />
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Year</label>
                <select
                  className="form-select form-select-sm"
                  value={dailyYearFilter}
                  onChange={(e) => {
                    const yr = e.target.value;
                    setDailyYearFilter(yr);
                    const allowed = yr ? YEAR_SECTIONS_MAP[yr] || [] : ALL_SECTIONS;
                    const nextSec = allowed.includes(dailySectionFilter) ? dailySectionFilter : '';
                    setDailySectionFilter(nextSec);
                    loadDailyReport(dailyStartDate, dailyEndDate, yr, nextSec);
                  }}
                >
                  <option value="">All Years (II, III &amp; IV)</option>
                  <option value="II">II Year</option>
                  <option value="III">III Year</option>
                  <option value="IV">IV Year</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Section</label>
                <select
                  className="form-select form-select-sm"
                  value={dailySectionFilter}
                  onChange={(e) => {
                    const sec = e.target.value;
                    setDailySectionFilter(sec);
                    loadDailyReport(dailyStartDate, dailyEndDate, dailyYearFilter, sec);
                  }}
                >
                  <option value="">
                    {dailyYearFilter ? `All ${dailyYearFilter} Year Sections` : 'All 9 Sections'}
                  </option>
                  {allowedDailySections.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => loadDailyReport()}>
                <i className="bi bi-funnel me-1" /> Apply / Load
              </button>
              <div className="btn-group btn-group-sm ms-lg-auto" role="group">
                {['today', 'yesterday', '7days', 'month'].map((range) => (
                  <button
                    key={range}
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      const istNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
                      const fmt = (d) =>
                        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
                          d.getDate()
                        ).padStart(2, '0')}`;
                      const end = new Date(istNow);
                      const start = new Date(istNow);
                      if (range === 'yesterday') {
                        start.setDate(start.getDate() - 1);
                        end.setDate(end.getDate() - 1);
                      } else if (range === '7days') {
                        start.setDate(start.getDate() - 6);
                      } else if (range === 'month') {
                        start.setDate(1);
                      }
                      const sStr = fmt(start);
                      const eStr = fmt(end);
                      setDailyStartDate(sStr);
                      setDailyEndDate(eStr);
                      loadDailyReport(sStr, eStr, dailyYearFilter, dailySectionFilter);
                    }}
                  >
                    {range === 'today'
                      ? 'Today'
                      : range === 'yesterday'
                        ? 'Yesterday'
                        : range === '7days'
                          ? 'Last 7 Days'
                          : 'This Month'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Section</th>
                    <th>Year</th>
                    <th>Total Marked</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Attendance %</th>
                    <th>Teacher Corrections</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyRecords.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        No attendance records found for this range.
                      </td>
                    </tr>
                  ) : (
                    dailyRecords.map((r, i) => (
                      <tr key={`${r.date}-${r.sectionCode}-${i}`}>
                        <td className="fw-semibold">{r.date}</td>
                        <td>{r.sectionCode}</td>
                        <td>{r.year}</td>
                        <td>{r.totalMarked}</td>
                        <td className="text-success fw-semibold">{r.presentCount}</td>
                        <td className="text-danger fw-semibold">{r.absentCount}</td>
                        <td>
                          <span className="badge text-bg-primary">{r.attendancePercentage}%</span>
                        </td>
                        <td>{r.teacherCorrections}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'audit-history' && (
        <>
          <div className="card mb-3">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <span className="fw-bold">
                <i className="bi bi-shield-check me-1 text-primary" /> Department Audit History
              </span>
              <span className="small text-muted">Showing {auditLogs.length} audit log(s)</span>
            </div>
            <div className="card-body">
              <div className="row g-2 align-items-end">
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Year</label>
                  <select
                    className="form-select form-select-sm"
                    value={auditYear}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditYear(v);
                      loadHodAuditLogs({ year: v });
                    }}
                  >
                    <option value="">All Years</option>
                    <option value="II">II Year</option>
                    <option value="III">III Year</option>
                    <option value="IV">IV Year</option>
                  </select>
                </div>
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Section</label>
                  <select
                    className="form-select form-select-sm"
                    value={auditSection}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditSection(v);
                      loadHodAuditLogs({ section: v });
                    }}
                  >
                    <option value="">All Sections</option>
                    {ALL_SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Action</label>
                  <select
                    className="form-select form-select-sm"
                    value={auditAction}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditAction(v);
                      loadHodAuditLogs({ action: v });
                    }}
                  >
                    <option value="">All Actions</option>
                    <option value="CREATE">Initial Submit</option>
                    <option value="CORRECTION">Modified / Corrected</option>
                  </select>
                </div>
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Status Marked</label>
                  <select
                    className="form-select form-select-sm"
                    value={auditStatus}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditStatus(v);
                      loadHodAuditLogs({ status: v });
                    }}
                  >
                    <option value="">All Statuses</option>
                    <option value="PRESENT">Present</option>
                    <option value="ABSENT">Absent</option>
                  </select>
                </div>
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Changed By Role</label>
                  <select
                    className="form-select form-select-sm"
                    value={auditRole}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditRole(v);
                      loadHodAuditLogs({ role: v });
                    }}
                  >
                    <option value="">All Roles</option>
                    <option value="HOD">HOD</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="CR">CR</option>
                    <option value="GR">GR</option>
                    <option value="ADMIN">Admin</option>
                    <option value="SYSTEM">System (Auto-Absent)</option>
                  </select>
                </div>
                <div className="col-md-2 col-6">
                  <label className="form-label small fw-semibold mb-1">Attendance Date</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={auditDate}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAuditDate(v);
                      loadHodAuditLogs({ date: v });
                    }}
                  />
                </div>
                <div className="col-md-3 col-8">
                  <label className="form-label small fw-semibold mb-1">Roll Number</label>
                  <RollSuggestInput
                    students={allStudentsList}
                    placeholder="e.g. 24A31A43D3"
                    value={auditRoll}
                    onChange={setAuditRoll}
                    onKeyDown={(e) => e.key === 'Enter' && loadHodAuditLogs()}
                  />
                </div>
                <div className="col-md-auto col-4 d-flex gap-2">
                  <button className="btn btn-sm btn-primary fw-semibold" onClick={() => loadHodAuditLogs()}>
                    <i className="bi bi-funnel me-1" /> Apply Filter
                  </button>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => {
                      setAuditYear('');
                      setAuditSection('');
                      setAuditAction('');
                      setAuditStatus('');
                      setAuditRole('');
                      setAuditDate('');
                      setAuditRoll('');
                      loadHodAuditLogs({
                        year: '',
                        section: '',
                        action: '',
                        status: '',
                        role: '',
                        date: '',
                        roll: '',
                      });
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Time (IST)</th>
                    <th>Roll No</th>
                    <th>Section</th>
                    <th>Att. Date</th>
                    <th>Action</th>
                    <th>Status Change</th>
                    <th>By</th>
                    <th>Reason / Note</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="text-center py-4 text-muted">
                        No matching audit logs found.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log._id}>
                        <td className="small text-muted">{formatDateTimeIST(log.timestamp)}</td>
                        <td>
                          <span className="roll-chip">{log.rollNumber}</span>
                        </td>
                        <td>{log.sectionCode}</td>
                        <td className="small">{log.date}</td>
                        <td>
                          <span
                            className={`badge ${
                              log.action === 'CORRECTION' ? 'text-bg-info text-dark' : 'text-bg-secondary'
                            }`}
                          >
                            {log.action === 'CORRECTION' ? 'Modified' : 'Initial'}
                          </span>
                        </td>
                        <td className="text-nowrap">
                          {log.previousStatus && (
                            <>
                              <StatusBadge status={log.previousStatus} />
                              <i className="bi bi-arrow-right mx-1" />
                            </>
                          )}
                          <StatusBadge status={log.newStatus} />
                        </td>
                        <td className="small">
                          <strong>{log.performedByName}</strong>
                          <span className="badge text-bg-light border text-dark ms-1">{log.performedByRole}</span>
                        </td>
                        <td className="small">{log.reason || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {isMgmtTab && <HodManagementTabs activeTab={activeTab} onOverviewRefresh={() => loadOverview()} />}

      {rosterModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    {rosterModal.section.code} Attendance Roster ({rosterModal.date})
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setRosterModal(null)} />
                </div>
                <div className="modal-body">
                  <div className="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="d-flex gap-3 small text-muted">
                      <span>
                        Total: <strong>{rosterModal.counts.total}</strong>
                      </span>
                      <span className="text-success">
                        Present: <strong>{rosterModal.counts.present}</strong>
                      </span>
                      <span className="text-danger">
                        Absent: <strong>{rosterModal.counts.absent}</strong>
                      </span>
                      <span className="text-warning">
                        Not Marked: <strong>{rosterModal.counts.notMarked}</strong>
                      </span>
                    </div>
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className={`btn ${rosterModalFilter === 'ALL' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setRosterModalFilter('ALL')}
                      >
                        All ({rosterModal.counts.total})
                      </button>
                      <button
                        type="button"
                        className={`btn ${
                          rosterModalFilter === 'PRESENT' ? 'btn-success' : 'btn-outline-success'
                        }`}
                        onClick={() => setRosterModalFilter('PRESENT')}
                      >
                        Present ({rosterModal.counts.present})
                      </button>
                      <button
                        type="button"
                        className={`btn ${rosterModalFilter === 'ABSENT' ? 'btn-danger' : 'btn-outline-danger'}`}
                        onClick={() => setRosterModalFilter('ABSENT')}
                      >
                        Absent ({rosterModal.counts.absent})
                      </button>
                    </div>
                  </div>
                  <div className="table-responsive">
                    <table className="table table-sm table-hover align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>#</th>
                          <th>Roll Number</th>
                          <th>Name</th>
                          <th>Status</th>
                          <th>Origin / Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const list =
                            rosterModalFilter === 'ALL'
                              ? rosterModal.records
                              : rosterModal.records.filter((r) => r.status === rosterModalFilter);
                          if (list.length === 0) {
                            return (
                              <tr>
                                <td colSpan="5" className="text-center py-4 text-muted">
                                  No students match this filter.
                                </td>
                              </tr>
                            );
                          }
                          return list.map((r, i) => (
                            <tr key={r.rollNumber}>
                              <td className="text-muted small">{i + 1}</td>
                              <td>
                                <span className="roll-chip">{r.rollNumber}</span>
                              </td>
                              <td>{r.name || '-'}</td>
                              <td>
                                <StatusBadge status={r.status} />
                              </td>
                              <td className="small text-muted">
                                {r.isModifiedByTeacher
                                  ? `Corrected by ${r.lastModifiedByName}: ${r.correctionReason}`
                                  : r.submittedByName
                                    ? `${r.submittedByName} (${r.submittedByRole})`
                                    : '-'}
                              </td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}

      {hodCorrModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      setLoading(true);
                      await apiRequest(`/attendance/${hodCorrModal._id}/correct`, {
                        method: 'PATCH',
                        body: { newStatus: hodCorrStatus, reason: hodCorrReason.trim() },
                      });
                      const roll = hodCorrModal.rollNumber;
                      setHodCorrModal(null);
                      showToast('Past attendance modified and logged.', 'success');
                      await lookupRollHistory(roll);
                      await loadOverview();
                    } catch (err) {
                      showToast(err.message || 'Failed to modify attendance.', 'danger');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">HOD Past Attendance Modification</h5>
                    <button type="button" className="btn-close" onClick={() => setHodCorrModal(null)} />
                  </div>
                  <div className="modal-body">
                    <p className="small text-muted mb-2">
                      Student: <strong className="font-monospace">{hodCorrModal.rollNumber}</strong> &bull; Date:{' '}
                      <strong>{hodCorrModal.date}</strong>
                    </p>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Current Status</label>
                      <div>
                        <StatusBadge status={hodCorrModal.status} />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">New Status</label>
                      <select
                        className="form-select form-select-sm"
                        value={hodCorrStatus}
                        onChange={(e) => setHodCorrStatus(e.target.value)}
                        required
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Reason (e.g., Medical Certificate)</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        minLength={3}
                        maxLength={300}
                        placeholder="Medical certificate submitted / HOD approval"
                        required
                        value={hodCorrReason}
                        onChange={(e) => setHodCorrReason(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setHodCorrModal(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-primary fw-semibold">
                      Save Modification
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}

      {bulkEditModal && (
        <>
          <div className="modal show d-block" tabIndex={-1} style={{ zIndex: 1055 }}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      setLoading(true);
                      const res = await apiRequest(
                        `/attendance/student/${encodeURIComponent(bulkEditModal.rollNumber)}/bulk-correct`,
                        {
                          method: 'PATCH',
                          body: {
                            startDate: bulkStartDate,
                            endDate: bulkEndDate,
                            newStatus: bulkStatus,
                            reason: bulkReason.trim(),
                          },
                        }
                      );
                      const targetRoll = bulkEditModal.rollNumber;
                      setBulkEditModal(null);
                      showToast(res.message || 'Bulk attendance updated.', 'success');
                      await lookupRollHistory(targetRoll);
                    } catch (err) {
                      showToast(err.message || 'Failed to update date range.', 'danger');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">
                      <i className="bi bi-calendar-range text-primary me-2" />
                      Bulk Edit Multiple Days
                    </h5>
                    <button type="button" className="btn-close" onClick={() => setBulkEditModal(null)} />
                  </div>
                  <div className="modal-body">
                    <div className="mb-3 small text-muted">
                      Student: <strong className="text-dark">{bulkEditModal.rollNumber}</strong>
                      {bulkEditModal.name ? ` — ${bulkEditModal.name}` : ''}
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label small fw-semibold">From Date</label>
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          required
                          value={bulkStartDate}
                          onChange={(e) => setBulkStartDate(e.target.value)}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-semibold">To Date</label>
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          required
                          value={bulkEndDate}
                          onChange={(e) => setBulkEndDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">New Status</label>
                      <select
                        className="form-select form-select-sm"
                        value={bulkStatus}
                        onChange={(e) => setBulkStatus(e.target.value)}
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="ABSENT">ABSENT</option>
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Reason</label>
                      <div className="d-flex flex-wrap gap-1 mb-2">
                        {['Medical Certificate', 'OD / Event', 'Sports / NSS'].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className="btn btn-sm btn-outline-secondary py-0 px-2"
                            onClick={() => setBulkReason(preset)}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        minLength={3}
                        maxLength={300}
                        placeholder="e.g., Medical certificate submitted"
                        required
                        value={bulkReason}
                        onChange={(e) => setBulkReason(e.target.value)}
                      />
                    </div>
                    <div className="small text-muted mt-2">
                      Updates all recorded working days in this date range and logs every change in Audit History.
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setBulkEditModal(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-sm btn-primary fw-semibold">
                      Apply to Date Range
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

export default function HodDashboard() {
  return (
    <AppShell allowedRoles={['HOD', 'ADMIN']} pageTitle="HOD Department Analytics">
      <HodContent />
    </AppShell>
  );
}
