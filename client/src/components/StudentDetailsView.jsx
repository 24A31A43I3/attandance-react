import React, { useEffect, useMemo, useState } from 'react';
import { useUI } from '../context/UIContext';
import { apiRequest } from '../utils/api';

function formatResidenceLabel(val) {
  if (val === 'BUS') return 'Bus Student';
  if (val === 'COLLEGE_HOSTEL') return 'College Hostler';
  if (val === 'NON_COLLEGE_HOSTEL') return 'Non-College Hostler';
  if (val === 'DAY_SCHOLAR') return 'Day Scholar';
  return 'Not Assigned';
}

export default function StudentDetailsView() {
  const { showToast, setLoading } = useUI();

  const [students, setStudents] = useState([]);
  const [sectionTeacherMap, setSectionTeacherMap] = useState({});
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [stuRes, secRes] = await Promise.all([
          apiRequest('/students'),
          apiRequest('/sections'),
        ]);
        setStudents(stuRes.data.students || []);
        const map = {};
        (secRes.data.sections || []).forEach((sec) => {
          map[sec.code] = sec.classTeacherName || 'Not Assigned';
        });
        setSectionTeacherMap(map);
      } catch (err) {
        showToast(err.message || 'Failed to load student details.', 'danger');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const searchSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || students.length === 0) return [];
    return students
      .filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(q) ||
          (s.name || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [search, students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const exact = students.find((s) => s.rollNumber.toLowerCase() === q);
    if (exact) return [exact];
    return students.filter(
      (s) =>
        s.rollNumber.toLowerCase().includes(q) ||
        (s.name || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const selectedStudent = filtered.length === 1 ? filtered[0] : null;

  const buildStudentFields = (stu) => [
    { label: 'Full Name', value: stu.name || '-' },
    { label: 'Roll Number', value: stu.rollNumber, mono: true },
    { label: 'Roll Suffix', value: stu.suffix || '-', mono: true },
    { label: 'Institutional Email', value: stu.email || `${stu.rollNumber.toLowerCase()}@pragati.ac.in` },
    { label: 'Year & Section', value: `${stu.year} Year — ${stu.sectionCode}` },
    { label: 'Class Teacher', value: sectionTeacherMap[stu.sectionCode] || 'Not Assigned' },
    {
      label: 'PMS / Fee Category',
      value: stu.feeCategory && stu.feeCategory !== 'UNASSIGNED' ? stu.feeCategory : 'Not Assigned',
    },
    { label: 'Transport / Hostel', value: formatResidenceLabel(stu.residenceType) },
    { label: 'Bus Route / Hostel Details', value: stu.residenceNote || '-' },
    { label: 'Account Status', value: stu.isActive !== false ? 'Active' : 'Inactive' },
  ];

  return (
    <>
      <div className="card mb-4 border-primary border-opacity-25">
        <div className="card-header bg-white fw-bold text-primary">
          <i className="bi bi-person-lines-fill me-2" />
          Student Details{selectedStudent ? ` — ${selectedStudent.rollNumber}` : ''}
        </div>
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-6 position-relative">
              <label className="form-label small fw-semibold text-secondary mb-1">
                Search by Roll No or Student Name
              </label>
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-light text-primary border-end-0">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="e.g. 24A31A43D3 or student name"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSearchFocused(true);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  autoComplete="off"
                />
                {search && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setSearch('')}
                    title="Clear"
                  >
                    <i className="bi bi-x-lg" />
                  </button>
                )}
              </div>
              {searchFocused && searchSuggestions.length > 0 && (
                <div
                  className="list-group position-absolute w-100 shadow mt-1"
                  style={{ zIndex: 1050, maxHeight: '260px', overflowY: 'auto' }}
                >
                  {searchSuggestions.map((s) => (
                    <button
                      key={s.rollNumber}
                      type="button"
                      className="list-group-item list-group-item-action py-2 px-3 d-flex justify-content-between align-items-center gap-2"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearch(s.rollNumber);
                        setSearchFocused(false);
                      }}
                    >
                      <div className="text-truncate">
                        <span className="roll-chip me-2">{s.rollNumber}</span>
                        <span className="small fw-semibold">{s.name || '-'}</span>
                      </div>
                      <span className="badge text-bg-light border text-dark flex-shrink-0">{s.sectionCode}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {!selectedStudent && (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5 px-4">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3"
              style={{ width: '64px', height: '64px', fontSize: '1.75rem' }}
            >
              <i className="bi bi-person-vcard-fill" />
            </div>
            <h5 className="fw-bold mb-2">Lookup Student Registered Details</h5>
            <p className="text-muted small mx-auto mb-0" style={{ maxWidth: '500px' }}>
              Start typing a roll number (e.g. <code>24A31A43D3</code>, <code>I3</code>) or student name above and
              select a student to view their registered profile.
            </p>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div className="card">
          <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-bold">
              <i className="bi bi-person-vcard me-1 text-primary" /> Registered Student Details
            </span>
            <span className="badge text-bg-light border text-muted">
              {selectedStudent.rollNumber} &bull; {selectedStudent.sectionCode}
            </span>
          </div>
          <div className="card-body">
            <div className="row g-3">
              {buildStudentFields(selectedStudent).map((f) => (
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
          </div>
        </div>
      )}
    </>
  );
}
