import React from 'react';

export default function SubmitSuccessModal({ data, onClose }) {
  if (!data) return null;

  return (
    <>
      <div className="submit-success-backdrop" onClick={onClose}>
        <div
          className="submit-success-box"
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          <div className="success-check-circle">
            <svg viewBox="0 0 52 52" className="success-check-svg">
              <circle className="success-check-ring" cx="26" cy="26" r="24" fill="none" />
              <path className="success-check-mark" fill="none" d="M14 27l7 7 17-17" />
            </svg>
          </div>

          <h4 className="fw-bold text-dark mb-1">
            {data.title || 'Submitted Successfully!'}
          </h4>
          <p className="text-muted small mb-3">
            {data.subtitle ||
              `Attendance for ${data.sectionCode} (${data.date}) has been recorded.`}
          </p>

          <div className="row g-2 mb-4">
            <div className="col-4">
              <div className="p-2 rounded-3 bg-light border">
                <div className="small text-muted fw-semibold">Total</div>
                <div className="fs-5 fw-bold text-primary">{data.total}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded-3 bg-success bg-opacity-10 border border-success border-opacity-25">
                <div className="small text-success fw-semibold">Present</div>
                <div className="fs-5 fw-bold text-success">{data.present}</div>
              </div>
            </div>
            <div className="col-4">
              <div className="p-2 rounded-3 bg-danger bg-opacity-10 border border-danger border-opacity-25">
                <div className="small text-danger fw-semibold">Absent</div>
                <div className="fs-5 fw-bold text-danger">{data.absent}</div>
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-success w-100 py-2" onClick={onClose}>
            <i className="bi bi-check2-circle me-1" /> Done
          </button>
        </div>
      </div>
    </>
  );
}
