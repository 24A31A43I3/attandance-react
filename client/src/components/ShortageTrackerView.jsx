import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RollSuggestInput from './RollSuggestInput';
import { useUI } from '../context/UIContext';
import { ALL_SECTIONS, YEAR_SECTIONS_MAP, apiRequest } from '../utils/api';

export default function ShortageTrackerView({ allStudentsList = [] }) {
  const { showToast, setLoading } = useUI();
  const navigate = useNavigate();

  const [mode, setMode] = useState('75'); // 'above75' | '75' | '65' | 'consec3'
  const [year, setYear] = useState('');
  const [sectionCode, setSectionCode] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);

  const buildParams = () => {
    const params = new URLSearchParams();
    if (mode === 'consec3') {
      params.set('threshold', '100');
      params.set('minConsecutive', '3');
    } else if (mode === 'above75') {
      params.set('threshold', '75');
      params.set('direction', 'above');
    } else {
      params.set('threshold', mode);
      params.set('direction', 'below');
    }
    if (year) params.set('year', year);
    if (sectionCode) params.set('sectionCode', sectionCode);
    if (search.trim()) params.set('search', search.trim());
    return params;
  };

  const loadShortage = async () => {
    try {
      setLoading(true);
      const res = await apiRequest(`/hod/shortage?${buildParams().toString()}`);
      setData(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load shortage report.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShortage();
  }, [mode, year, sectionCode]);

  const handleExportExcel = () => {
    window.location.href = `/api/hod/shortage/export/excel?${buildParams().toString()}`;
  };

  const sectionOptions = year ? YEAR_SECTIONS_MAP[year] || [] : ALL_SECTIONS;
  const rows = data?.records || [];

  const titleText =
    mode === 'consec3'
      ? 'Absent 3+ Days in a Row'
      : mode === 'above75'
        ? 'Attendance Above 75%'
        : `Attendance Below ${mode}%`;

  return (
    <div className="card">
      <div className="card-header bg-white py-3">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h6 className="fw-bold mb-0">{titleText}</h6>
            <small className="text-muted">
              {data ? `${rows.length} student(s) found` : 'Loading...'}
            </small>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-success fw-semibold"
            onClick={handleExportExcel}
            disabled={rows.length === 0}
          >
            <i className="bi bi-file-earmark-excel me-1" /> Export Excel
          </button>
        </div>

        <div className="row g-2 align-items-end">
          <div className="col-md-3 col-6">
            <label className="form-label small fw-semibold mb-1">Show</label>
            <select
              className="form-select form-select-sm"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="above75">Above 75%</option>
              <option value="75">Below 75%</option>
              <option value="65">Below 65%</option>
              <option value="consec3">3+ Days Absent in a Row</option>
            </select>
          </div>
          <div className="col-md-2 col-6">
            <label className="form-label small fw-semibold mb-1">Year</label>
            <select
              className="form-select form-select-sm"
              value={year}
              onChange={(e) => {
                const yr = e.target.value;
                setYear(yr);
                if (yr && sectionCode && !(YEAR_SECTIONS_MAP[yr] || []).includes(sectionCode)) {
                  setSectionCode('');
                }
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
              value={sectionCode}
              onChange={(e) => setSectionCode(e.target.value)}
            >
              <option value="">All Sections</option>
              {sectionOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4 col-6">
            <label className="form-label small fw-semibold mb-1">Search</label>
            <RollSuggestInput
              students={allStudentsList}
              placeholder="Roll no or name..."
              value={search}
              onChange={setSearch}
              onKeyDown={(e) => e.key === 'Enter' && loadShortage()}
            />
          </div>
          <div className="col-md-1 col-12 d-grid">
            <button type="button" className="btn btn-sm btn-primary fw-semibold" onClick={loadShortage}>
              Go
            </button>
          </div>
        </div>
      </div>

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Roll No</th>
              <th>Name</th>
              <th>Section</th>
              <th className="text-center">Present / Total</th>
              <th className="text-center">{mode === 'consec3' ? 'Absent Streak' : 'Attendance'}</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {!data ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-4">
                  No students found for this filter.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={r.rollNumber}>
                  <td className="text-muted small">{idx + 1}</td>
                  <td>
                    <span className="roll-chip">{r.rollNumber}</span>
                  </td>
                  <td className="fw-semibold">{r.name}</td>
                  <td className="text-muted small fw-semibold">{r.sectionCode}</td>
                  <td className="text-center small">
                    {r.presentDays} / {r.workingDays}
                  </td>
                  <td className="text-center">
                    {mode === 'consec3' ? (
                      <span className="badge bg-danger-subtle text-danger">
                        {r.consecutiveAbsentDays} days
                      </span>
                    ) : (
                      <span
                        className={`badge ${
                          r.percentage >= 75
                            ? 'bg-success-subtle text-success'
                            : r.percentage < 65
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-warning-subtle text-warning-emphasis'
                        }`}
                      >
                        {r.percentage}%
                      </span>
                    )}
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => navigate(`/hod/roll-history?roll=${encodeURIComponent(r.rollNumber)}`)}
                    >
                      History
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
