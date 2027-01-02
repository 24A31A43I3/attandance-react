import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';

const QUICK_PAGES = [
  { label: 'Overview & Summary', to: '/hod', icon: 'bi-graph-up-arrow' },
  { label: 'Shortage Tracker (< 75%)', to: '/hod/shortage', icon: 'bi-exclamation-triangle' },
  { label: 'All Present (Day)', to: '/hod/day-records', icon: 'bi-check2-square' },
  { label: 'Roll No History', to: '/hod/roll-history', icon: 'bi-person-vcard' },
  { label: 'Student Details', to: '/hod/student-details', icon: 'bi-person-lines-fill' },
  { label: 'All-Time Record', to: '/hod/all-time-record', icon: 'bi-file-earmark-spreadsheet' },
  { label: 'Audit History', to: '/hod/audit-history', icon: 'bi-shield-check' },
  { label: 'Student Complaints', to: '/hod/complaints', icon: 'bi-chat-left-text' },
  { label: 'Teachers & CR/GR', to: '/hod/manage-staff', icon: 'bi-person-plus' },
  { label: 'Holidays & Working Days', to: '/hod/holidays', icon: 'bi-calendar-x' },
];

export default function QuickSearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [students, setStudents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 40);
    if (!loaded) {
      apiRequest('/students')
        .then((res) => {
          setStudents(res.data.students || []);
          setLoaded(true);
        })
        .catch(() => {});
    }
  }, [open, loaded]);

  const matchedPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_PAGES.slice(0, 6);
    return QUICK_PAGES.filter((p) => p.label.toLowerCase().includes(q));
  }, [query]);

  const matchedStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    for (const s of students) {
      if (
        (s.rollNumber || '').toLowerCase().includes(q) ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.sectionCode || '').toLowerCase().includes(q)
      ) {
        out.push(s);
        if (out.length >= 8) break;
      }
    }
    return out;
  }, [query, students]);

  if (!open) return null;

  const go = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 2000 }}
      onClick={onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered"
        style={{ maxWidth: '580px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content shadow-lg border-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex align-items-center gap-2 bg-white">
            <i className="bi bi-search text-primary fs-5" />
            <input
              ref={inputRef}
              type="text"
              className="form-control border-0 shadow-none p-0 fs-6"
              placeholder="Search roll no, student name, section, or jump to page..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose();
              }}
            />
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
              Esc
            </button>
          </div>
          <div className="p-2" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {matchedStudents.length > 0 && (
              <div className="mb-2">
                <div className="small text-muted fw-bold text-uppercase px-2 py-1">Students</div>
                {matchedStudents.map((s) => (
                  <div
                    key={s.rollNumber}
                    className="d-flex align-items-center justify-content-between gap-2 px-2 py-2 rounded-2 hover-bg-light"
                    style={{ borderBottom: '1px solid #f1f5f9' }}
                  >
                    <div className="text-truncate">
                      <span className="roll-chip me-2">{s.rollNumber}</span>
                      <span className="fw-semibold small">{s.name}</span>
                      <span className="badge text-bg-light border text-dark ms-2">{s.sectionCode}</span>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary py-0 px-2"
                        onClick={() => go(`/hod/roll-history?roll=${encodeURIComponent(s.rollNumber)}`)}
                      >
                        History
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary py-0 px-2"
                        onClick={() => go(`/hod/student-details?roll=${encodeURIComponent(s.rollNumber)}`)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="small text-muted fw-bold text-uppercase px-2 py-1">Quick Jump</div>
              {matchedPages.length === 0 ? (
                <div className="small text-muted px-2 py-2">No matching pages.</div>
              ) : (
                matchedPages.map((p) => (
                  <button
                    key={p.to}
                    type="button"
                    className="btn w-100 text-start d-flex align-items-center gap-2 px-2 py-2 border-0"
                    onClick={() => go(p.to)}
                  >
                    <i className={`bi ${p.icon} text-primary`} />
                    <span className="fw-semibold small">{p.label}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
