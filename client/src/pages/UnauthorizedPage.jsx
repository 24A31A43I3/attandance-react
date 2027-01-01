import React from 'react';
import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <div className="bg-light d-flex align-items-center justify-content-center min-vh-100 p-3">
      <div className="card shadow-sm border-0 text-center p-4 p-md-5" style={{ maxWidth: '480px' }}>
        <div className="text-danger mb-3">
          <i className="bi bi-shield-exclamation display-3" />
        </div>
        <h3 className="fw-bold mb-2">403 - Unauthorized Access</h3>
        <p className="text-muted mb-4">
          Your account role does not have permission to view this page or perform this operation.
        </p>
        <div className="d-flex gap-2 justify-content-center">
          <Link to="/" className="btn btn-primary">
            Go to My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
