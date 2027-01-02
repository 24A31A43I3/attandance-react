import React, { useEffect, useState } from 'react';
import ComplaintsPanel from './ComplaintsPanel';
import PasswordInput from './PasswordInput';
import RollSuggestInput from './RollSuggestInput';
import { useUI } from '../context/UIContext';
import { ALL_SECTIONS, apiRequest } from '../utils/api';

export default function HodManagementTabs({ activeTab, onOverviewRefresh }) {
  const { showToast, setLoading } = useUI();

  // Staff & CR/GR
  const [allStudents, setAllStudents] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [htName, setHtName] = useState('');
  const [htUsername, setHtUsername] = useState('');
  const [htEmail, setHtEmail] = useState('');
  const [htPassword, setHtPassword] = useState('');
  const [hrRole, setHrRole] = useState('CR');
  const [hrRollNumber, setHrRollNumber] = useState('');
  const [hrName, setHrName] = useState('');
  const [hrPassword, setHrPassword] = useState('');

  // Edit staff modal
  const [editStaff, setEditStaff] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');

  // Class Teachers & Section Data
  const [sectionsList, setSectionsList] = useState([]);
  const [allotSelections, setAllotSelections] = useState({});
  const [manageSecCode, setManageSecCode] = useState('II-A');
  const [manageSecStudents, setManageSecStudents] = useState([]);
  const [manageSecSearch, setManageSecSearch] = useState('');
  const [secNameEdits, setSecNameEdits] = useState({});

  // Manage Students
  const [msSection, setMsSection] = useState('');
  const [msFee, setMsFee] = useState('');
  const [msCat, setMsCat] = useState('');
  const [msSearch, setMsSearch] = useState('');
  const [msSearchFocused, setMsSearchFocused] = useState(false);
  const [msStudents, setMsStudents] = useState([]);
  const [msEdits, setMsEdits] = useState({});

  // Bus Students & Hostlers
  const [busSection, setBusSection] = useState('');
  const [busSearch, setBusSearch] = useState('');
  const [busStudents, setBusStudents] = useState([]);

  const [hostelType, setHostelType] = useState('HOSTLERS');
  const [hostelSection, setHostelSection] = useState('');
  const [hostelSearch, setHostelSearch] = useState('');
  const [hostlers, setHostlers] = useState([]);

  // Holidays
  const [holidays, setHolidays] = useState([]);
  const [holDate, setHolDate] = useState('');
  const [holType, setHolType] = useState('HOLIDAY');
  const [holReason, setHolReason] = useState('');

  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/hod/staff');
      setStaffUsers(res.data.users || []);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadManageSectionStudents = async (secCode = manageSecCode) => {
    const res = await apiRequest(`/students?sectionCode=${encodeURIComponent(secCode)}`);
    const list = res.data.students || [];
    setManageSecStudents(list);
    const edits = {};
    list.forEach((s) => {
      edits[s._id] = s.name || '';
    });
    setSecNameEdits(edits);
  };

  const loadSectionsManagement = async () => {
    try {
      setLoading(true);
      const [secRes, staffRes] = await Promise.all([apiRequest('/sections'), apiRequest('/hod/staff')]);
      const secs = secRes.data.sections || [];
      setSectionsList(secs);
      setStaffUsers(staffRes.data.users || []);
      const sel = {};
      secs.forEach((s) => {
        sel[s.code] = s.classTeacher || '';
      });
      setAllotSelections(sel);
      await loadManageSectionStudents(manageSecCode);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadManageStudents = async (searchOverride = undefined) => {
    const params = new URLSearchParams();
    if (msSection) params.set('sectionCode', msSection);
    if (msFee) params.set('feeCategory', msFee);
    if (msCat) params.set('residenceType', msCat);
    const q = searchOverride !== undefined ? searchOverride : msSearch;
    if (q.trim()) params.set('search', q.trim());
    try {
      setLoading(true);
      const res = await apiRequest(`/students?${params.toString()}`);
      const list = res.data.students || [];
      setMsStudents(list);
      const edits = {};
      list.forEach((s) => {
        edits[s._id] = {
          feeCategory: s.feeCategory || 'UNASSIGNED',
          residenceType: s.residenceType || 'UNASSIGNED',
          residenceNote: s.residenceNote || '',
        };
      });
      setMsEdits(edits);
    } catch (err) {
      showToast(err.message || 'Failed to load students.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadBusStudents = async () => {
    const params = new URLSearchParams({ residenceType: 'BUS' });
    if (busSection) params.set('sectionCode', busSection);
    try {
      setLoading(true);
      const res = await apiRequest(`/students?${params.toString()}`);
      setBusStudents(res.data.students || []);
    } catch (err) {
      showToast(err.message || 'Failed to load bus students.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadHostlers = async () => {
    const params = new URLSearchParams({ residenceType: 'HOSTLERS' });
    if (hostelSection) params.set('sectionCode', hostelSection);
    try {
      setLoading(true);
      const res = await apiRequest(`/students?${params.toString()}`);
      setHostlers(res.data.students || []);
    } catch (err) {
      showToast(err.message || 'Failed to load hostlers.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const res = await apiRequest('/hod/holidays');
      setHolidays(res.data.holidays || []);
    } catch (err) {
      showToast(err.message || 'Failed to load holidays.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'manage-staff') loadStaff();
    else if (activeTab === 'manage-sections') loadSectionsManagement();
    else if (activeTab === 'manage-students') loadManageStudents();
    else if (activeTab === 'bus-students') loadBusStudents();
    else if (activeTab === 'hostlers') loadHostlers();
    else if (activeTab === 'holidays') loadHolidays();
  }, [activeTab]);

  useEffect(() => {
    apiRequest('/students')
      .then((res) => setAllStudents(res.data.students || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === 'manage-students') loadManageStudents();
  }, [msSection, msFee, msCat]);

  useEffect(() => {
    if (activeTab === 'bus-students') loadBusStudents();
  }, [busSection]);

  useEffect(() => {
    if (activeTab === 'hostlers') loadHostlers();
  }, [hostelSection]);

  useEffect(() => {
    if (activeTab === 'manage-sections') loadManageSectionStudents(manageSecCode);
  }, [manageSecCode]);

  const activeTeachers = staffUsers.filter((u) => u.role === 'TEACHER' && u.isActive);

  const filteredSecStudents = manageSecStudents.filter((s) => {
    const q = manageSecSearch.trim().toLowerCase();
    return !q || s.rollNumber.toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
  });

  const filteredBus = busStudents.filter((s) => {
    const q = busSearch.trim().toLowerCase();
    return (
      !q ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.residenceNote || '').toLowerCase().includes(q)
    );
  });

  const filteredHostlers = hostlers.filter((s) => {
    const okType = hostelType === 'HOSTLERS' || s.residenceType === hostelType;
    const q = hostelSearch.trim().toLowerCase();
    const okSearch =
      !q ||
      s.rollNumber.toLowerCase().includes(q) ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.residenceNote || '').toLowerCase().includes(q);
    return okType && okSearch;
  });

  return (
    <>
      {activeTab === 'manage-staff' && (
        <>
          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              <div className="card h-100">
                <div className="card-header bg-white fw-bold">
                  <i className="bi bi-person-plus-fill me-1 text-primary" /> Add New Teacher
                </div>
                <div className="card-body">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        setLoading(true);
                        await apiRequest('/hod/staff/teacher', {
                          method: 'POST',
                          body: {
                            name: htName.trim(),
                            username: htUsername.trim().toLowerCase(),
                            email: htEmail.trim().toLowerCase(),
                            password: htPassword,
                          },
                        });
                        setHtName('');
                        setHtUsername('');
                        setHtEmail('');
                        setHtPassword('');
                        showToast('Teacher account created successfully.', 'success');
                        await loadStaff();
                      } catch (err) {
                        showToast(err.message, 'danger');
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Full Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        required
                        placeholder="e.g., Prof. Anita"
                        value={htName}
                        onChange={(e) => setHtName(e.target.value)}
                      />
                    </div>
                    <div className="row g-2 mb-2">
                      <div className="col-sm-6">
                        <label className="form-label small fw-semibold">Username</label>
                        <input
                          type="text"
                          className="form-control form-control-sm font-monospace"
                          required
                          placeholder="e.g., teacher4"
                          value={htUsername}
                          onChange={(e) => setHtUsername(e.target.value)}
                        />
                      </div>
                      <div className="col-sm-6">
                        <label className="form-label small fw-semibold">Email</label>
                        <input
                          type="email"
                          className="form-control form-control-sm"
                          required
                          placeholder="teacher4@pragati.ac.in"
                          value={htEmail}
                          onChange={(e) => setHtEmail(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Password (min 8 chars, letter + number)</label>
                      <PasswordInput
                        id="htPassword"
                        value={htPassword}
                        onChange={(e) => setHtPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-sm btn-primary">
                      <i className="bi bi-plus-circle me-1" /> Create Teacher Account
                    </button>
                  </form>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card h-100">
                <div className="card-header bg-white fw-bold">
                  <i className="bi bi-award-fill me-1 text-primary" /> Assign CR / GR by Student Roll Number
                </div>
                <div className="card-body">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        setLoading(true);
                        const res = await apiRequest('/hod/staff/assign-rep', {
                          method: 'POST',
                          body: {
                            role: hrRole,
                            rollNumber: hrRollNumber.trim().toUpperCase(),
                            name: hrName.trim(),
                            password: hrPassword,
                          },
                        });
                        setHrRollNumber('');
                        setHrName('');
                        setHrPassword('');
                        showToast(res.message, 'success');
                        await loadStaff();
                      } catch (err) {
                        showToast(err.message, 'danger');
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    <div className="row g-2 mb-2">
                      <div className="col-sm-4">
                        <label className="form-label small fw-semibold">Role</label>
                        <select
                          className="form-select form-select-sm"
                          value={hrRole}
                          onChange={(e) => setHrRole(e.target.value)}
                          required
                        >
                          <option value="CR">CR (Class Rep)</option>
                          <option value="GR">GR (Girls Rep)</option>
                        </select>
                      </div>
                      <div className="col-sm-8">
                        <label className="form-label small fw-semibold">Student Roll Number</label>
                        <RollSuggestInput
                          students={allStudents}
                          className="form-control form-control-sm font-monospace"
                          required
                          placeholder="e.g., 24A31A43D3"
                          value={hrRollNumber}
                          onChange={setHrRollNumber}
                          onSelectStudent={(_r, s) => {
                            setHrRollNumber(s.rollNumber);
                            if (s.name) setHrName(s.name);
                          }}
                        />
                      </div>
                    </div>
                    <div className="mb-2">
                      <label className="form-label small fw-semibold">Student Name (Optional if registered)</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Auto-filled from student list if left blank"
                        value={hrName}
                        onChange={(e) => setHrName(e.target.value)}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Login Password (min 8 chars, letter + number)</label>
                      <PasswordInput
                        id="hrPassword"
                        value={hrPassword}
                        onChange={(e) => setHrPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-sm btn-success">
                      <i className="bi bi-check2-circle me-1" /> Assign CR / GR Account
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header bg-white fw-bold">
              Department Teachers, CR &amp; GR Accounts (Section-Wise Order)
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Username (Login ID)</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Section</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staffUsers.map((u) => (
                    <tr key={u._id}>
                      <td className="fw-semibold">{u.name}</td>
                      <td className="font-monospace small">{u.username}</td>
                      <td className="small">{u.email}</td>
                      <td>
                        <span className="badge text-bg-primary">{u.role}</span>
                      </td>
                      <td>{u.displaySection || u.assignedSection || 'Not Allotted'}</td>
                      <td>
                        {u.isActive ? (
                          <span className="badge text-bg-success">Active</span>
                        ) : (
                          <span className="badge text-bg-secondary">Inactive</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        <button
                          className="btn btn-sm btn-outline-primary me-1"
                          onClick={() => {
                            setEditStaff(u);
                            setEditName(u.name || '');
                            setEditEmail(u.email || '');
                            setEditUsername(u.username || '');
                            setEditNewPassword('');
                          }}
                          title="Edit Name, Email, Username & Password"
                        >
                          <i className="bi bi-pencil" /> Edit
                        </button>
                        <button
                          className={`btn btn-sm ${u.isActive ? 'btn-outline-warning' : 'btn-outline-success'} me-1`}
                          onClick={async () => {
                            try {
                              setLoading(true);
                              await apiRequest(`/hod/staff/${u._id}/status`, {
                                method: 'PATCH',
                                body: { isActive: !u.isActive },
                              });
                              showToast('Account status updated.', 'success');
                              await loadStaff();
                            } catch (err) {
                              showToast(err.message, 'danger');
                            } finally {
                              setLoading(false);
                            }
                          }}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={async () => {
                            const msg =
                              u.role === 'CR' || u.role === 'GR'
                                ? `Remove ${u.role} access for ${u.name}? They will only have Student access with the default student password.`
                                : `Permanently delete ${u.name} (${u.role})?`;
                            if (!window.confirm(msg)) return;
                            try {
                              setLoading(true);
                              const res = await apiRequest(`/hod/staff/${u._id}`, { method: 'DELETE' });
                              showToast(res.message || 'Account deleted.', 'success');
                              await loadStaff();
                            } catch (err) {
                              showToast(err.message || 'Delete failed.', 'danger');
                            } finally {
                              setLoading(false);
                            }
                          }}
                          title="Delete Account"
                        >
                          <i className="bi bi-trash" />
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

      {activeTab === 'manage-sections' && (
        <>
          <div className="card mb-4">
            <div className="card-header bg-white fw-bold d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>
                <i className="bi bi-person-badge me-1 text-primary" /> Allot Class Teacher to Each Section (9 Sections)
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary fw-semibold"
                onClick={() => {
                  window.location.href = '/api/hod/backup/export';
                }}
              >
                <i className="bi bi-database-down me-1" /> Download Backup (.json)
              </button>
            </div>
            <div className="card-body">
              <div className="row g-3">
                {sectionsList.map((sec) => (
                  <div key={sec.code} className="col-md-4">
                    <div className="card h-100">
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h5 className="fw-bold mb-0">{sec.code}</h5>
                          <span className="badge text-bg-light border text-dark">{sec.registeredCount} Students</span>
                        </div>
                        <div className="small text-muted mb-2">
                          Current Class Teacher: <strong>{sec.classTeacherName || 'Not Allotted'}</strong>
                        </div>
                        <div className="input-group input-group-sm">
                          <select
                            className="form-select"
                            value={allotSelections[sec.code] ?? ''}
                            onChange={(e) =>
                              setAllotSelections((prev) => ({ ...prev, [sec.code]: e.target.value }))
                            }
                          >
                            <option value="">-- Any Teacher (Unassigned) --</option>
                            {activeTeachers.map((t) => {
                              const allottedSec = sectionsList.find(
                                (x) =>
                                  String(x.classTeacher || '') === String(t._id) &&
                                  x.code !== sec.code
                              );
                              return (
                                <option
                                  key={t._id}
                                  value={t._id}
                                  disabled={Boolean(allottedSec)}
                                >
                                  {t.name} ({t.username})
                                  {allottedSec ? ` — Allotted: ${allottedSec.code}` : ''}
                                </option>
                              );
                            })}
                          </select>
                          <button
                            className="btn btn-primary"
                            onClick={async () => {
                              try {
                                setLoading(true);
                                const res = await apiRequest(
                                  `/hod/sections/${encodeURIComponent(sec.code)}/allot-teacher`,
                                  {
                                    method: 'PATCH',
                                    body: { teacherId: allotSelections[sec.code] || null },
                                  }
                                );
                                showToast(res.message, 'success');
                                await loadSectionsManagement();
                                onOverviewRefresh?.();
                              } catch (err) {
                                showToast(err.message, 'danger');
                              } finally {
                                setLoading(false);
                              }
                            }}
                          >
                            Allot
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="fw-bold">
                <i className="bi bi-people-fill me-1 text-primary" /> Manage Section Student Names
              </span>
              <div className="d-flex gap-2">
                <select
                  className="form-select form-select-sm"
                  style={{ width: '130px' }}
                  value={manageSecCode}
                  onChange={(e) => setManageSecCode(e.target.value)}
                >
                  {ALL_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <RollSuggestInput
                  students={manageSecStudents}
                  wrapperStyle={{ width: '180px' }}
                  placeholder="Search roll or name..."
                  value={manageSecSearch}
                  onChange={setManageSecSearch}
                />
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSecStudents.map((s, i) => (
                    <tr key={s._id}>
                      <td className="text-muted small">{i + 1}</td>
                      <td>
                        <span className="roll-chip">{s.rollNumber}</span>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={secNameEdits[s._id] ?? s.name ?? ''}
                          onChange={(e) =>
                            setSecNameEdits((prev) => ({ ...prev, [s._id]: e.target.value }))
                          }
                        />
                      </td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={async () => {
                            try {
                              setLoading(true);
                              await apiRequest(`/students/${s._id}`, {
                                method: 'PATCH',
                                body: { name: (secNameEdits[s._id] ?? '').trim() },
                              });
                              showToast('Student record updated.', 'success');
                            } catch (err) {
                              showToast(err.message, 'danger');
                            } finally {
                              setLoading(false);
                            }
                          }}
                        >
                          Save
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

      {activeTab === 'manage-students' && (
        <div className="card">
          <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center">
            <span className="fw-bold">
              <i className="bi bi-people-fill me-1 text-primary" /> Manage Students (Fee, Bus &amp; Hostel Categories)
            </span>
            <div className="d-flex flex-wrap gap-2">
              <select
                className="form-select form-select-sm"
                style={{ width: '130px' }}
                value={msSection}
                onChange={(e) => setMsSection(e.target.value)}
              >
                <option value="">All Sections</option>
                {ALL_SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                className="form-select form-select-sm"
                style={{ width: '140px' }}
                value={msFee}
                onChange={(e) => setMsFee(e.target.value)}
              >
                <option value="">All Fee Types</option>
                <option value="PMS">PMS</option>
                <option value="NON-PMS">NON-PMS</option>
                <option value="NPMS">NPMS</option>
                <option value="MANAGEMENT">Management</option>
                <option value="UNASSIGNED">Unassigned</option>
              </select>
              <select
                className="form-select form-select-sm"
                style={{ width: '170px' }}
                value={msCat}
                onChange={(e) => setMsCat(e.target.value)}
              >
                <option value="">All Transport/Hostel</option>
                <option value="BUS">Bus Students</option>
                <option value="HOSTLERS">All Hostlers</option>
                <option value="COLLEGE_HOSTEL">College Hostlers</option>
                <option value="NON_COLLEGE_HOSTEL">Non-College Hostlers</option>
                <option value="DAY_SCHOLAR">Day Scholars</option>
                <option value="UNASSIGNED">Unassigned</option>
              </select>
              <div className="position-relative" style={{ width: '220px' }}>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Search roll or name..."
                  value={msSearch}
                  onChange={(e) => {
                    setMsSearch(e.target.value);
                    setMsSearchFocused(true);
                  }}
                  onFocus={() => setMsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setMsSearchFocused(false), 180)}
                  onKeyDown={(e) => e.key === 'Enter' && loadManageStudents()}
                  autoComplete="off"
                />
                {msSearchFocused && msSearch.trim() && (() => {
                  const q = msSearch.trim().toLowerCase();
                  const matches = msStudents
                    .filter(
                      (s) =>
                        s.rollNumber.toLowerCase().includes(q) ||
                        (s.name || '').toLowerCase().includes(q)
                    )
                    .slice(0, 10);
                  if (matches.length === 0) return null;
                  return (
                    <div
                      className="list-group position-absolute w-100 shadow mt-1"
                      style={{ zIndex: 1050, maxHeight: '240px', overflowY: 'auto' }}
                    >
                      {matches.map((s) => (
                        <button
                          key={s.rollNumber}
                          type="button"
                          className="list-group-item list-group-item-action py-2 px-2 d-flex justify-content-between align-items-center gap-2"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setMsSearch(s.rollNumber);
                            setMsSearchFocused(false);
                            loadManageStudents(s.rollNumber);
                          }}
                        >
                          <div className="text-truncate">
                            <span className="roll-chip me-1">{s.rollNumber}</span>
                            <span className="small fw-semibold">{s.name || '-'}</span>
                          </div>
                          <span className="badge text-bg-light border text-dark flex-shrink-0">{s.sectionCode}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <button className="btn btn-sm btn-primary" onClick={() => loadManageStudents()}>
                Filter
              </button>
            </div>
          </div>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Roll Number</th>
                  <th>Name</th>
                  <th>Section</th>
                  <th>PMS / Fee Type</th>
                  <th>Bus / Hostel Type</th>
                  <th>Route / Hostel Note</th>
                  <th className="text-end">Save / Reset</th>
                </tr>
              </thead>
              <tbody>
                {msStudents.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-4 text-muted">
                      No matching students found.
                    </td>
                  </tr>
                ) : (
                  msStudents.map((s, idx) => {
                    const edit = msEdits[s._id] || {
                      feeCategory: s.feeCategory || 'UNASSIGNED',
                      residenceType: s.residenceType || 'UNASSIGNED',
                      residenceNote: s.residenceNote || '',
                    };
                    const isBus = edit.residenceType === 'BUS';
                    const isHostler =
                      edit.residenceType === 'COLLEGE_HOSTEL' || edit.residenceType === 'NON_COLLEGE_HOSTEL';
                    return (
                      <tr key={s._id}>
                        <td className="text-muted small">{idx + 1}</td>
                        <td>
                          <span className="roll-chip">{s.rollNumber}</span>
                        </td>
                        <td>{s.name || '-'}</td>
                        <td>{s.sectionCode}</td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            value={edit.feeCategory}
                            onChange={(e) =>
                              setMsEdits((prev) => ({
                                ...prev,
                                [s._id]: { ...edit, feeCategory: e.target.value },
                              }))
                            }
                          >
                            <option value="UNASSIGNED">Unassigned</option>
                            <option value="PMS">PMS</option>
                            <option value="NON-PMS">NON-PMS</option>
                            <option value="NPMS">NPMS</option>
                            <option value="MANAGEMENT">Management</option>
                          </select>
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            value={edit.residenceType}
                            onChange={(e) =>
                              setMsEdits((prev) => ({
                                ...prev,
                                [s._id]: { ...edit, residenceType: e.target.value },
                              }))
                            }
                          >
                            <option value="UNASSIGNED">Unassigned</option>
                            <option value="BUS" disabled={isHostler}>
                              Bus Student{isHostler ? ' (Locked)' : ''}
                            </option>
                            <option value="COLLEGE_HOSTEL" disabled={isBus}>
                              College Hostler{isBus ? ' (Locked)' : ''}
                            </option>
                            <option value="NON_COLLEGE_HOSTEL" disabled={isBus}>
                              Non-College Hostler{isBus ? ' (Locked)' : ''}
                            </option>
                            <option value="DAY_SCHOLAR">Day Scholar</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Bus No / Hostel Block..."
                            value={edit.residenceNote}
                            onChange={(e) =>
                              setMsEdits((prev) => ({
                                ...prev,
                                [s._id]: { ...edit, residenceNote: e.target.value },
                              }))
                            }
                          />
                        </td>
                        <td className="text-end text-nowrap">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={async () => {
                              try {
                                await apiRequest(`/students/${s._id}`, { method: 'PATCH', body: edit });
                                showToast('Student details updated.', 'success');
                                await loadManageStudents();
                              } catch (err) {
                                showToast(err.message || 'Update failed.', 'danger');
                              }
                            }}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-sm btn-outline-warning ms-1"
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  `Reset password for ${s.rollNumber} (${s.name || s.rollNumber}) back to default student password?`
                                )
                              )
                                return;
                              try {
                                setLoading(true);
                                const res = await apiRequest(
                                  `/hod/students/${encodeURIComponent(s.rollNumber)}/reset-password`,
                                  { method: 'PATCH' }
                                );
                                showToast(
                                  res.message || `Password for ${s.rollNumber} reset to default.`,
                                  'success'
                                );
                              } catch (err) {
                                showToast(err.message || 'Password reset failed.', 'danger');
                              } finally {
                                setLoading(false);
                              }
                            }}
                            title="Reset to default student password"
                          >
                            <i className="bi bi-key" /> Reset
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'bus-students' && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Total Bus Students</div>
                <div className="stat-value text-primary">{busStudents.length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">II Year Bus</div>
                <div className="stat-value text-success">{busStudents.filter((s) => s.year === 'II').length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">III Year Bus</div>
                <div className="stat-value text-info">{busStudents.filter((s) => s.year === 'III').length}</div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <span className="fw-bold">
                <i className="bi bi-bus-front me-1 text-primary" /> Bus Students Directory
              </span>
              <div className="d-flex flex-wrap gap-2">
                <select
                  className="form-select form-select-sm"
                  style={{ width: '130px' }}
                  value={busSection}
                  onChange={(e) => setBusSection(e.target.value)}
                >
                  <option value="">All Sections</option>
                  {ALL_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <RollSuggestInput
                  students={busStudents}
                  wrapperStyle={{ width: '200px' }}
                  placeholder="Search roll, name, route..."
                  value={busSearch}
                  onChange={setBusSearch}
                />
                <button
                  className="btn btn-sm btn-success"
                  onClick={() => {
                    const params = new URLSearchParams({ residenceType: 'BUS' });
                    if (busSection) params.set('sectionCode', busSection);
                    if (busSearch.trim()) params.set('search', busSearch.trim());
                    window.location.href = `/api/students/export/excel?${params.toString()}`;
                  }}
                >
                  <i className="bi bi-file-earmark-excel me-1" /> Export Excel
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>Bus Route / Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBus.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-4 text-muted">
                        No bus students found. Assign students via Manage Students.
                      </td>
                    </tr>
                  ) : (
                    filteredBus.map((s, idx) => (
                      <tr key={s._id}>
                        <td className="text-muted small">{idx + 1}</td>
                        <td>
                          <span className="roll-chip">{s.rollNumber}</span>
                        </td>
                        <td>{s.name || '-'}</td>
                        <td>{s.sectionCode}</td>
                        <td className="small text-muted">{s.residenceNote || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'hostlers' && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Total Hostlers</div>
                <div className="stat-value text-primary">{hostlers.length}</div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">College Hostel</div>
                <div className="stat-value text-success">
                  {hostlers.filter((s) => s.residenceType === 'COLLEGE_HOSTEL').length}
                </div>
              </div>
            </div>
            <div className="col-md-4 col-6">
              <div className="stat-card">
                <div className="stat-label">Non-College Hostel</div>
                <div className="stat-value text-warning">
                  {hostlers.filter((s) => s.residenceType === 'NON_COLLEGE_HOSTEL').length}
                </div>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center">
              <span className="fw-bold">
                <i className="bi bi-building me-1 text-primary" /> Hostlers Directory
              </span>
              <div className="d-flex flex-wrap gap-2">
                <select
                  className="form-select form-select-sm"
                  style={{ width: '175px' }}
                  value={hostelType}
                  onChange={(e) => setHostelType(e.target.value)}
                >
                  <option value="HOSTLERS">All Hostlers</option>
                  <option value="COLLEGE_HOSTEL">College Hostlers</option>
                  <option value="NON_COLLEGE_HOSTEL">Non-College Hostlers</option>
                </select>
                <select
                  className="form-select form-select-sm"
                  style={{ width: '130px' }}
                  value={hostelSection}
                  onChange={(e) => setHostelSection(e.target.value)}
                >
                  <option value="">All Sections</option>
                  {ALL_SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <RollSuggestInput
                  students={hostlers}
                  wrapperStyle={{ width: '190px' }}
                  placeholder="Search roll, name, hostel..."
                  value={hostelSearch}
                  onChange={setHostelSearch}
                />
                <button
                  className="btn btn-sm btn-success"
                  onClick={() => {
                    const params = new URLSearchParams({ residenceType: hostelType });
                    if (hostelSection) params.set('sectionCode', hostelSection);
                    if (hostelSearch.trim()) params.set('search', hostelSearch.trim());
                    window.location.href = `/api/students/export/excel?${params.toString()}`;
                  }}
                >
                  <i className="bi bi-file-earmark-excel me-1" /> Export Excel
                </button>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Name</th>
                    <th>Section</th>
                    <th>Hostel Type</th>
                    <th>Block / Room / Hostel Note</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHostlers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-4 text-muted">
                        No hostlers found. Assign students via Manage Students.
                      </td>
                    </tr>
                  ) : (
                    filteredHostlers.map((s, idx) => (
                      <tr key={s._id}>
                        <td className="text-muted small">{idx + 1}</td>
                        <td>
                          <span className="roll-chip">{s.rollNumber}</span>
                        </td>
                        <td>{s.name || '-'}</td>
                        <td>{s.sectionCode}</td>
                        <td>
                          <span
                            className={`badge ${
                              s.residenceType === 'COLLEGE_HOSTEL' ? 'text-bg-success' : 'text-bg-warning'
                            }`}
                          >
                            {s.residenceType === 'COLLEGE_HOSTEL' ? 'College Hostler' : 'Non-College Hostler'}
                          </span>
                        </td>
                        <td className="small text-muted">{s.residenceNote || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'holidays' && (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card">
              <div className="card-header bg-white fw-bold">
                <i className="bi bi-calendar-event me-1 text-primary" /> Set Holiday or Working Day
              </div>
              <div className="card-body">
                <p className="small text-muted">
                  Sundays are automatically holidays. Declare any extra holiday (excluded from working days across all
                  portals) or mark a Sunday as a working day.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiRequest('/hod/holidays', {
                        method: 'POST',
                        body: { date: holDate, type: holType, reason: holReason.trim() },
                      });
                      showToast('Date rule saved.', 'success');
                      setHolDate('');
                      setHolType('HOLIDAY');
                      setHolReason('');
                      await loadHolidays();
                    } catch (err) {
                      showToast(err.message || 'Failed to save date rule.', 'danger');
                    }
                  }}
                >
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Date (IST)</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      required
                      value={holDate}
                      onChange={(e) => setHolDate(e.target.value)}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Day Type</label>
                    <select
                      className="form-select form-select-sm"
                      value={holType}
                      onChange={(e) => setHolType(e.target.value)}
                    >
                      <option value="HOLIDAY">Holiday (Not a Working Day)</option>
                      <option value="WORKING_DAY">Working Day (Override Sunday)</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Reason / Occasion</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., Sankranti, Republic Day, Special Class"
                      maxLength={200}
                      value={holReason}
                      onChange={(e) => setHolReason(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm w-100 fw-semibold">
                    <i className="bi bi-check2-circle me-1" /> Save Date Rule
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card">
              <div className="card-header bg-white fw-bold">
                <i className="bi bi-list-check me-1 text-primary" /> Declared Holidays &amp; Working-Day Overrides
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Reason</th>
                      <th>Set By</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holidays.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted">
                          No holiday or working-day overrides set yet.
                        </td>
                      </tr>
                    ) : (
                      holidays.map((h) => (
                        <tr key={h._id}>
                          <td className="font-monospace fw-semibold">{h.date}</td>
                          <td>
                            <span className={`badge ${h.type === 'HOLIDAY' ? 'text-bg-danger' : 'text-bg-success'}`}>
                              {h.type === 'HOLIDAY' ? 'Holiday' : 'Working Day'}
                            </span>
                          </td>
                          <td className="small">{h.reason || '-'}</td>
                          <td className="small text-muted">{h.createdByName || '-'}</td>
                          <td className="text-end">
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={async () => {
                                try {
                                  await apiRequest(`/hod/holidays/${h._id}`, { method: 'DELETE' });
                                  showToast('Override removed.', 'success');
                                  await loadHolidays();
                                } catch (err) {
                                  showToast(err.message || 'Failed to remove override.', 'danger');
                                }
                              }}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'complaints' && <ComplaintsPanel />}

      {editStaff && (
        <>
          <div className="modal fade show d-block" tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (editNewPassword && editNewPassword.length < 8) {
                      showToast('Password must be at least 8 characters.', 'warning');
                      return;
                    }
                    const payload = {
                      name: editName.trim(),
                      email: editEmail.trim().toLowerCase(),
                      username: editUsername.trim().toLowerCase(),
                    };
                    if (editNewPassword) payload.newPassword = editNewPassword;
                    try {
                      setLoading(true);
                      const res = await apiRequest(`/hod/staff/${editStaff._id}/credentials`, {
                        method: 'PATCH',
                        body: payload,
                      });
                      setEditStaff(null);
                      showToast(res.message || 'Staff details updated.', 'success');
                      await loadStaff();
                    } catch (err) {
                      showToast(err.message || 'Failed to update staff details.', 'danger');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <div className="modal-header">
                    <h5 className="modal-title fw-bold">Edit Staff Details</h5>
                    <button type="button" className="btn-close" onClick={() => setEditStaff(null)} />
                  </div>
                  <div className="modal-body">
                    <p className="mb-3 small text-muted">
                      Editing <strong>{editStaff.name}</strong> ({editStaff.role})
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
                        id="hodCredNewPassword"
                        value={editNewPassword}
                        onChange={(e) => setEditNewPassword(e.target.value)}
                        minLength={8}
                        placeholder="Leave blank to keep current password"
                      />
                      <div className="form-text">Minimum 8 characters if changing password.</div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setEditStaff(null)}>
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
    </>
  );
}
