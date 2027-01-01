import React, { useMemo, useState } from 'react';

export default function StudentLookupBox({
  students = [],
  value,
  onChange,
  onLookupRoll,
  onMultipleMatches,
  onNotFound,
  label = 'Search by Roll Number or Student Name',
  placeholder = 'e.g. 24A31A43D3 or student name',
  buttonLabel = 'Lookup Roll History',
}) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    if (!q || students.length === 0) return [];
    return students
      .filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(q) ||
          (s.name || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [value, students]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const raw = String(value || '').trim();
    if (!raw) return;
    setFocused(false);

    if (students.length > 0) {
      const upper = raw.toUpperCase();
      const exact = students.find((s) => s.rollNumber.toUpperCase() === upper);
      if (exact) {
        onLookupRoll(exact.rollNumber);
        return;
      }

      const lower = raw.toLowerCase();
      const matches = students.filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(lower) ||
          (s.name || '').toLowerCase().includes(lower)
      );

      if (matches.length === 1) {
        onLookupRoll(matches[0].rollNumber);
        return;
      }
      if (matches.length > 1) {
        onMultipleMatches(matches);
        return;
      }
      if (onNotFound) {
        onNotFound(`No student found matching "${raw}".`);
        return;
      }
    }

    onLookupRoll(raw);
  };

  return (
    <form className="row g-2 align-items-end" onSubmit={handleSubmit}>
      <div className="col-md-6 position-relative">
        <label className="form-label small fw-semibold text-secondary mb-1">{label}</label>
        <div className="input-group input-group-sm">
          <span className="input-group-text bg-light text-primary border-end-0">
            <i className="bi bi-search" />
          </span>
          <input
            type="text"
            className="form-control border-start-0 ps-0"
            placeholder={placeholder}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setFocused(true);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            autoComplete="off"
            required
          />
          {value && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => onChange('')}
              title="Clear"
            >
              <i className="bi bi-x-lg" />
            </button>
          )}
        </div>
        {focused && suggestions.length > 0 && (
          <div
            className="list-group position-absolute w-100 shadow mt-1"
            style={{ zIndex: 1050, maxHeight: '260px', overflowY: 'auto' }}
          >
            {suggestions.map((s) => (
              <button
                key={s.rollNumber}
                type="button"
                className="list-group-item list-group-item-action py-2 px-3 d-flex justify-content-between align-items-center gap-2"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setFocused(false);
                  onChange(s.rollNumber);
                  onLookupRoll(s.rollNumber);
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
      <div className="col-md-auto">
        <button type="submit" className="btn btn-sm btn-primary fw-semibold px-3">
          <i className="bi bi-search me-1" /> {buttonLabel}
        </button>
      </div>
    </form>
  );
}
