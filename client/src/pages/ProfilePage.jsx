import React, { useState } from 'react';
import AppShell from '../components/AppShell';
import PasswordInput from '../components/PasswordInput';
import { useUI } from '../context/UIContext';
import { apiRequest } from '../utils/api';
import { formatDateTimeIST } from '../utils/formatters';

function ProfileContent({ user, onUserUpdate }) {
  const { showToast, setLoading } = useUI();
  const [newUsername, setNewUsername] = useState(user.username || '');
  const [usernamePassword, setUsernamePassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await apiRequest('/auth/change-username', {
        method: 'PATCH',
        body: { newUsername: newUsername.trim().toLowerCase(), currentPassword: usernamePassword },
      });
      setUsernamePassword('');
      onUserUpdate(res.data.user);
      showToast('Username updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      showToast('New passwords do not match.', 'danger');
      return;
    }
    try {
      setLoading(true);
      await apiRequest('/auth/change-password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="row g-4">
      <div className="col-lg-5">
        <div className="card mb-4">
          <div className="card-header bg-white fw-bold">Account Details</div>
          <div className="card-body">
            <dl className="row mb-0">
              <dt className="col-sm-4 text-muted">Full Name</dt>
              <dd className="col-sm-8 fw-semibold">{user.name}</dd>
              <dt className="col-sm-4 text-muted">Username</dt>
              <dd className="col-sm-8 font-monospace">{user.username}</dd>
              <dt className="col-sm-4 text-muted">Email</dt>
              <dd className="col-sm-8">{user.email}</dd>
              <dt className="col-sm-4 text-muted">Role</dt>
              <dd className="col-sm-8">
                <span className="badge text-bg-primary">{user.role}</span>
              </dd>
              <dt className="col-sm-4 text-muted">Assigned Section</dt>
              <dd className="col-sm-8">{user.assignedSection || 'All / Department'}</dd>
              <dt className="col-sm-4 text-muted">Last Login</dt>
              <dd className="col-sm-8">{formatDateTimeIST(user.lastLoginAt)}</dd>
            </dl>
          </div>
        </div>

        {['TEACHER', 'HOD', 'ADMIN'].includes(user.role) && (
          <div className="card">
            <div className="card-header bg-white fw-bold">Change Username</div>
            <div className="card-body">
              <form onSubmit={handleUsernameSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">New Username</label>
                  <input
                    type="text"
                    className="form-control font-monospace"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    minLength={3}
                    maxLength={40}
                    required
                  />
                  <div className="form-text">Lowercase letters, numbers, ., _, - (3-40 chars).</div>
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Current Password</label>
                  <PasswordInput
                    id="usernameConfirmPassword"
                    value={usernamePassword}
                    onChange={(e) => setUsernamePassword(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-outline-primary">
                  <i className="bi bi-person-gear me-1" /> Update Username
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <div className="col-lg-7">
        <div className="card">
          <div className="card-header bg-white fw-bold">Change Password</div>
          <div className="card-body">
            <form onSubmit={handlePasswordSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold">Current Password</label>
                <PasswordInput
                  id="currentPassword"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">New Password</label>
                <PasswordInput
                  id="newPassword"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
                <div className="form-text">Minimum 8 characters, at least 1 letter and 1 number.</div>
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Confirm New Password</label>
                <PasswordInput
                  id="confirmNewPassword"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                <i className="bi bi-key me-1" /> Update Password
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="col-12">
        <div className="card">
          <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h6 className="fw-bold mb-1">
                <i className="bi bi-sliders text-primary me-2" /> Sidebar Layout
              </h6>
              <small className="text-muted">
                Pin frequently used pages to the top of your sidebar and reorder labels up or down.
              </small>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary fw-semibold"
              onClick={() => window.dispatchEvent(new Event('open-sidebar-manage'))}
            >
              <i className="bi bi-pin-angle me-1" /> Manage Sidebar
            </button>
          </div>
        </div>
      </div>

      {(user.role === 'HOD' || user.role === 'ADMIN') && (
        <div className="col-12">
          <div className="card">
            <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div>
                <h6 className="fw-bold mb-1">
                  <i className="bi bi-database-down text-success me-2" /> Database Backup Export
                </h6>
                <small className="text-muted">
                  Download a full JSON snapshot of sections, students, attendance, audit logs, holidays, and complaints (passwords excluded).
                </small>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-success fw-semibold"
                onClick={() => {
                  window.location.href = '/api/hod/backup/export';
                }}
              >
                <i className="bi bi-download me-1" /> Download Backup (.json)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AppShell pageTitle="Profile & Security">
      {(user, setUser) => <ProfileContent user={user} onUserUpdate={setUser} />}
    </AppShell>
  );
}
