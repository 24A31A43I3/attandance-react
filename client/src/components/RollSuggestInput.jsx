import React, { useMemo, useState } from 'react';

export default function RollSuggestInput({
  students = [],
  value,
  onChange,
  onSelectStudent,
  onKeyDown,
  placeholder = 'Search roll or name...',
  className = 'form-control form-control-sm',
  wrapperStyle = undefined,
  required = false,
  pickMode = 'roll',
}) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const q = String(value || '').trim().toLowerCase();
    if (!q || !students || students.length === 0) return [];
    const seen = new Set();
    const out = [];
    for (const s of students) {
      const roll = s.rollNumber || '';
      if (!roll || seen.has(roll)) continue;
      const name = s.name || s.studentName || '';
      if (roll.toLowerCase().includes(q) || name.toLowerCase().includes(q)) {
        seen.add(roll);
        out.push({
          rollNumber: roll,
          name,
          sectionCode: s.sectionCode || '',
          raw: s,
        });
        if (out.length >= 10) break;
      }
    }
    return out;
  }, [value, students]);

  return (
    <div className="position-relative" style={wrapperStyle}>
      <input
        type="text"
        className={className}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setFocused(true);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        onKeyDown={onKeyDown}
        autoComplete="off"
        required={required}
      />
      {focused && suggestions.length > 0 && (
        <div
          className="list-group position-absolute w-100 shadow mt-1"
          style={{ zIndex: 1050, maxHeight: '240px', overflowY: 'auto', minWidth: '240px' }}
        >
          {suggestions.map((s) => (
            <button
              key={s.rollNumber}
              type="button"
              className="list-group-item list-group-item-action py-2 px-2 d-flex justify-content-between align-items-center gap-2"
              onMouseDown={(e) => {
                e.preventDefault();
                setFocused(false);
                const picked = pickMode === 'roll' ? s.rollNumber : s.raw;
                onChange(s.rollNumber);
                if (onSelectStudent) onSelectStudent(picked, s);
              }}
            >
              <div className="text-truncate">
                <span className="roll-chip me-1">{s.rollNumber}</span>
                <span className="small fw-semibold">{s.name || '-'}</span>
              </div>
              {s.sectionCode && (
                <span className="badge text-bg-light border text-dark flex-shrink-0">
                  {s.sectionCode}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
