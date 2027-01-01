import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import ComplaintsPanel from '../components/ComplaintsPanel';
import PasswordInput from '../components/PasswordInput';
import { useUI } from '../context/UIContext';
import { ALL_SECTIONS, apiRequest } from '../utils/api';

function AdminContent({ currentUser }) {
  const { tab } = useParams();
  const navigate = useNavigate();
  const { showToast, setLoading } = useUI();

  const activeTab = ['students', 'complaints'].includes(tab) ? tab : 'users';

  // Users state
  const [roleFilter, setRoleFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [uName, setUName] = useState('');
  const [uUsername, setUUsername] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [uRole, setURole] = useState('TEACHER');
  const [uSection, setUSection] = useState('II-A');

  // Edit user modal
  const [editUser, setEditUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');

  // Students state
  const [studentSection, setStudentSection] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [sSection, setSSection] = useState('II-A');
  const [sSuffix, setSSuffix] = useState('');
  const [sName, setSName] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState('');

  const loadUsers = async (rf = roleFilter) => {
    const qs = rf ? `?role=${encodeURIComponent(rf)}` : '';
    try {
      setLoading(true);
      const res = await apiRequest(`/users${qs}`);
      setUsers(res.data.users || []);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    const params = new URLSearchParams();
    if (studentSection) params.set('sectionCode', studentSection);
    if (studentSearch.trim()) params.set('search', studentSearch.trim());
    try {
      setLoading(true);
      const res = await apiRequest(`/students?${params.toString()}`);
      setStudentCount(res.data.count);
      setStudents((res.data.students || []).slice(0, 250));
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') loadUsers(roleFilter);
    else if (activeTab === 'students') loadStudents();
  }, [activeTab, roleFilter]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await apiRequest('/users', {
        method: 'POST',
        body: {
          name: uName.trim(),
          username: uUsername.trim(),
          email: uEmail.trim(),
          password: uPassword,
          role: uRole,
          assignedSection: uRole === 'CR' || uRole === 'GR' ? uSection : null,
        },
      });
      setShowCreateUserModal(false);
      setUName('');
      setUUsername('');
      setUEmail('');
      setUPassword('');
      showToast('User created successfully.', 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveUserEdit = async (e) => {
    e.preventDefault();
    if (!editUser) return;
    if (editPassword && editPassword.length < 8) {
      showToast('Password must be at least 8 characters.', 'warning');
      return;
    }
    const payload = {
      name: editName.trim(),
      email: editEmail.trim().toLowerCase(),
      username: editUsername.trim().toLowerCase(),
    };
    if (editPassword) payload.password = editPassword;

    try {
      setLoading(true);
      await apiRequest(`/users/${editUser._id}`, { method: 'PATCH', body: payload });
      setEditUser(null);
      showToast('User details updated.', 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Failed to update user details.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleUser = async (u) => {
    try {
      setLoading(true);
      await apiRequest(`/users/${u._id}`, { method: 'PATCH', body: { isActive: !u.isActive } });
      showToast('User status updated.', 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Permanently delete ${u.name} (${u.role})?`)) return;
    try {
      setLoading(true);
      const res = await apiRequest(`/users/${u._id}`, { method: 'DELETE' });
      showToast(res.message || 'User deleted.', 'success');
      await loadUsers();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleResetStudentPwd = async (s) => {
    if (!window.confirm(`Reset password for ${s.rollNumber} (${s.name || s.rollNumber}) back to default student password?`)) return;
    try {
      setLoading(true);
      const res = await apiRequest(`/hod/students/${encodeURIComponent(s.rollNumber)}/reset-password`, {
        method: 'PATCH',
      });
      showToast(res.message || `Password for ${s.rollNumber} reset to default.`, 'success');
    } catch (err) {
      showToast(err.message || 'Password reset failed.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await apiRequest('/students', {
        method: 'POST',
        body: { sectionCode: sSection, suffix: sSuffix.trim().toUpperCase(), name: sName.trim() },
      });
      setShowAddStudentModal(false);
      setSSuffix('');
      setSName('');
      showToast('Student registered successfully.', 'success');
      await loadStudents();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleImportStudents = async (e) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(importJson);
      setLoading(true);
      const res = await apiRequest('/students/import', { method: 'POST', body: { students: parsed } });
      setShowImportModal(false);
      showToast(
        `Imported ${res.data.insertedCount} new student(s) (${res.data.alreadyExistedCount} already existed).`,
        'success'
      );
      await loadStudents();
    } catch (err) {
      showToast(err.message || 'Invalid JSON format.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'users' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/admin')}
          >
            User Accounts &amp; Roles
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'students' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/admin/students')}
          >
            Student Registry
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link fw-semibold ${activeTab === 'complaints' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('/admin/complaints')}
          >
            <i className="bi bi-chat-left-text me-1" /> Student Complaints
          </button>
        </li>
      </ul>

      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span className="fw-bold">Registered System Users</span>
            <div className="d-flex gap-2">
              <select
                className="form-select form-select-sm"
                style={{ width: '160px' }}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="ADMIN">ADMIN</option>
                <option value="HOD">HOD</option>
                <option value="TEACHER">TEACHER</option>
                <option value="CR">CR</option>
                <option value="GR">GR</option>
                <option value="STUDENT">STUDENT</option>
              </select>
              <button className="btn btn-sm btn-primary" onClick={() => setShowCreateUserModal(true)}>
                <i className="bi bi-person-plus me-1" /> Create User
              </button>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Section</th>
                  <th>Status</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="fw-semibold">{u.name}</td>
                    <td className="font-monospace small">{u.username}</td>
                    <td className="small">{u.email}</td>
                    <td>
                      <span className="badge text-bg-primary">{u.role}</span>
                    </td>
                    <td>{u.assignedSection || '-'}</td>
                    <td>
                      {u.isActive ? (
                        <span className="badge text-bg-success">Active</span>
                      ) : (
                        <span className="badge text-bg-secondary">Inactive</span>
                      )}
                    </td>
                    <td className="text-end text-nowrap">
                      {u._id !== currentUser._id ? (
                        <>
                          <button
                            className="btn btn-sm btn-outline-primary me-1"
                            onClick={() => {
                              setEditUser(u);
                              setEditName(u.name || '');
                              setEditEmail(u.email || '');
                              setEditUsername(u.username || '');
                              setEditPassword('');
                            }}
                            title="Edit Name, Email, Username & Password"
                          >
                            <i className="bi bi-pencil" /> Edit
                          </button>
                          <button
                            className={`btn btn-sm ${u.isActive ? 'btn-outline-warning' : 'btn-outline-success'} me-1`}
                            onClick={() => handleToggleUser(u)}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteUser(u)}
                            title="Delete User"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </>
                      ) : (
                        <span className="small text-muted">Current Admin</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap gap-2 align-items-end">
              <div>
                <label className="form-label small fw-semibold mb-1">Section</label>
                <select
                  className="form-select form-select-sm"
                  value={studentSection}
                  onChange={(e) => setStudentSection(e.target.value)}
                >
                  <option value="">All 9 Sections</option>
                  {ALL_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold mb-1">Search</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Roll number or name"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadStudents()}
                />
              </div>
              <button className="btn btn-sm btn-primary" onClick={loadStudents}>
                Load Students
              </button>
              <button className="btn btn-sm btn-outline-primary ms-auto" onClick={() => setShowAddStudentModal(true)}>
                <i className="bi bi-plus-circle me-1" /> Register Student
              </button>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowImportModal(true)}>
                <i className="bi bi-upload me-1" /> Bulk Import JSON
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header bg-white fw-bold">
              Students (<span>{studentCount}</span>)
            </div>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Suffix</th>
                    <th>Year</th>
                    <th>Section</th>
                    <th>Name</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => (
                    <tr key={s._id}>
                      <td className="text-muted small">{i + 1}</td>
                      <td>
                        <span className="roll-chip">{s.rollNumber}</span>
                      </td>
                      <td className="font-monospace">{s.suffix}</td>
                      <td>{s.year}</td>
                      <td>{s.sectionCode}</td>
                      <td>{s.name || '-'}</td>
                      <td className="text-end text-nowrap">
                        <button
                          className="btn btn-sm btn-outline-warning"
                          onClick={() => handleResetStudentPwd(s)}
                          title="Reset to default student password"
                        >
                          <i className="bi bi-key" /> Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'complaints' && <ComplaintsPanel />}

      {showCreateUserModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleCreateUser}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Create User Account</h5>
                    <button type="button" className="btn-close" onClick={() => setShowCreateUserModal(false)} />
                  </div>
                  <div className="modal-body">
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Full Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        value={uName}
                        onChange={(e) => setUName(e.target.value)}
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Username</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        value={uUsername}
                        onChange={(e) => setUUsername(e.target.value)}
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Email</label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        required
                        value={uEmail}
                        onChange={(e) => setUEmail(e.target.value)}
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Password (min 8 chars, letter+number)</label>
                      <PasswordInput
                        id="uPassword"
                        value={uPassword}
                        onChange={(e) => setUPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Role</label>
                      <select
                        className="form-select form-select-sm"
                        value={uRole}
                        onChange={(e) => setURole(e.target.value)}
                        required
                      >
                        <option value="TEACHER">TEACHER</option>
                        <option value="CR">CR</option>
                        <option value="GR">GR</option>
                        <option value="HOD">HOD</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </div>
                    {(uRole === 'CR' || uRole === 'GR') && (
                      <div className="mb-2">
                        <label className="form-label small fw-semibold">Assigned Section (CR/GR)</label>
                        <select
                          className="form-select form-select-sm"
                          value={uSection}
                          onChange={(e) => setUSection(e.target.value)}
                        >
                          {ALL_SECTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowCreateUserModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Create User
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}

      {editUser && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleSaveUserEdit}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Edit User Details</h5>
                    <button type="button" className="btn-close" onClick={() => setEditUser(null)} />
                  </div>
                  <div className="modal-body">
                    <p className="mb-3 small text-muted">
                      Editing <strong>{editUser.name}</strong> ({editUser.role})
                    </p>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        minLength={2}
                        maxLength={100}
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Username</label>
                      <input
                        type="text"
                        className="form-control font-monospace"
                        minLength={3}
                        maxLength={40}
                        required
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                      />
                      <div className="form-text">Lowercase letters, numbers, ., _, - (3-40 chars).</div>
                    </div>
                    <div className="mb-2">
                      <label className="form-label fw-semibold">
                        New Password <span className="text-muted fw-normal">(Optional)</span>
                      </label>
                      <PasswordInput
                        id="adminCredNewPassword"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        minLength={8}
                        placeholder="Leave blank to keep current password"
                      />
                      <div className="form-text">Minimum 8 characters if changing password.</div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary fw-semibold">
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}

      {showAddStudentModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleAddStudent}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Register Student</h5>
                    <button type="button" className="btn-close" onClick={() => setShowAddStudentModal(false)} />
                  </div>
                  <div className="modal-body">
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Section</label>
                      <select
                        className="form-select form-select-sm"
                        value={sSection}
                        onChange={(e) => setSSection(e.target.value)}
                        required
                      >
                        {ALL_SECTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">2-Character Suffix</label>
                      <input
                        type="text"
                        className="form-control form-control-sm font-monospace"
                        maxLength={2}
                        required
                        placeholder="e.g. D3"
                        value={sSuffix}
                        onChange={(e) => setSSuffix(e.target.value)}
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Student Name (Optional)</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={sName}
                        onChange={(e) => setSName(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddStudentModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Register
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}

      {showImportModal && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-lg modal-dialog-centered">
              <div className="modal-content">
                <form onSubmit={handleImportStudents}>
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Bulk Import Students (JSON Array)</h5>
                    <button type="button" className="btn-close" onClick={() => setShowImportModal(false)} />
                  </div>
                  <div className="modal-body">
                    <p className="small text-muted">
                      Provide a JSON array of objects with <code>sectionCode</code>, <code>suffix</code> (or{' '}
                      <code>rollNumber</code>), and optional <code>name</code>.
                    </p>
                    <textarea
                      className="form-control font-monospace"
                      rows="7"
                      required
                      placeholder='[{"sectionCode":"III-A","suffix":"01","name":"A. Student"}]'
                      value={importJson}
                      onChange={(e) => setImportJson(e.target.value)}
                    />
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowImportModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Import Students
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" />
        </>
      )}
    </>
  );
}

export default function AdminDashboard() {
  return (
    <AppShell allowedRoles={['ADMIN']} pageTitle="Admin Console">
      {(user) => <AdminContent currentUser={user} />}
    </AppShell>
  );
}
