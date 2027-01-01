import React from 'react';

export function formatDateTimeIST(isoStr) {
  if (!isoStr) return '-';
  return new Date(isoStr).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDMY(isoDate) {
  const [y, m, d] = String(isoDate || '').split('-');
  return y && m && d ? `${d}/${m}/${y}` : isoDate;
}

export function StatusBadge({ status }) {
  if (status === 'PRESENT') {
    return (
      <span className="status-badge status-present">
        <i className="bi bi-check-circle-fill" /> Present
      </span>
    );
  }
  if (status === 'ABSENT') {
    return (
      <span className="status-badge status-absent">
        <i className="bi bi-x-circle-fill" /> Absent
      </span>
    );
  }
  return (
    <span className="status-badge status-not-marked">
      <i className="bi bi-hourglass-split" /> Not Marked
    </span>
  );
}

export function ComplaintStatusBadge({ status }) {
  if (status === 'RESOLVED') return <span className="badge text-bg-success">Resolved</span>;
  if (status === 'IN_REVIEW') return <span className="badge text-bg-warning">In Review</span>;
  if (status === 'REJECTED') return <span className="badge text-bg-danger">Rejected</span>;
  return <span className="badge text-bg-primary">Open</span>;
}
