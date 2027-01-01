import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, getRoleDashboardPath } from '../utils/api';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [transitionUser, setTransitionUser] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await apiRequest('/auth/me', { skipAuthRedirect: true });
        if (active && me?.data?.user) {
          navigate(getRoleDashboardPath(me.data.user.role), { replace: true });
        }
      } catch {
        // Not logged in
      }
    })();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter both username/email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { identifier: identifier.trim(), password },
        skipAuthRedirect: true,
      });
      const user = res.data.user;
      setTransitionUser(user);
      setTimeout(() => {
        navigate(getRoleDashboardPath(user.role), { replace: true });
      }, 500);
    } catch (err) {
      setError(err.message || 'Login failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-light d-flex align-items-center justify-content-center min-vh-100 p-3">
      <div className="container" style={{ maxWidth: '440px' }}>
        <div className={`card shadow-sm border-0 login-card-anim ${transitionUser ? 'login-success-exit' : ''}`}>
          <div className="card-body p-4 p-md-5">
            <div className="text-center mb-4">
              <img
                src="/assets/pragati-logo.png"
                alt="Pragati University"
                className="img-fluid mb-3 d-inline-block"
                style={{ maxHeight: '54px', objectFit: 'contain', transform: 'translateX(-12px)' }}
              />
              <h4 className="fw-bold mb-1">Department of Artificial Intelligence</h4>
              <p className="text-muted small mb-0">Attendance Management System</p>
            </div>

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="identifier" className="form-label fw-semibold">
                  Username or Email
                </label>
                <div className="input-group">
                  <span className="input-group-text">
                    <i className="bi bi-person" />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    id="identifier"
                    placeholder="Enter username or Email"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label htmlFor="password" className="form-label fw-semibold">
                  Password
                </label>
                <PasswordInput
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  icon="bi-lock"
                />
              </div>

              <button
                type="submit"
                className={`btn w-100 py-2 fw-semibold ${transitionUser ? 'btn-success' : 'btn-primary'}`}
                disabled={submitting}
              >
                {transitionUser ? (
                  <>
                    <i className="bi bi-check-circle-fill me-1" /> Login Successful!
                  </>
                ) : submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <i className="bi bi-box-arrow-in-right me-1" /> Sign In
                  </>
                )}
              </button>
            </form>

            <hr className="my-4" />
            <div className="text-center small text-muted mb-1">
              Forgot username or password? Contact <strong>HOD</strong>.
            </div>
            <div className="text-center small text-muted">Authorized College Portal</div>
          </div>
        </div>
      </div>

      {transitionUser && (
        <div className="login-transition-overlay active">
          <div className="login-transition-check">
            <i className="bi bi-check-lg" />
          </div>
          <h4 className="fw-bold mb-1">Welcome, {transitionUser.name || transitionUser.username}</h4>
          <p className="text-white-50 mb-3">Opening {transitionUser.role} Dashboard...</p>
          <div className="spinner-border spinner-border-sm text-light" role="status" />
        </div>
      )}
    </div>
  );
}
