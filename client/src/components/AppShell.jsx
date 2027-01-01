import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';

export default function AppShell({ allowedRoles = [], pageTitle = 'Dashboard', children }) {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/auth/me');
        const u = res.data.user;
        if (!active) return;
        if (allowedRoles.length > 0 && !allowedRoles.includes(u.role)) {
          navigate('/unauthorized', { replace: true });
          return;
        }
        setUser(u);
      } catch {
        // apiRequest redirects to #/ on 401
      } finally {
        if (active) setAuthChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [allowedRoles.join(','), navigate]);

  if (!authChecked || !user) {
    return (
      <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  const navGroups = [];
  if (user.role === 'ADMIN') {
    navGroups.push({
      heading: 'Administration',
      items: [
        { to: '/admin', end: true, icon: 'bi-shield-lock', label: 'User Accounts & Roles' },
        { to: '/admin/complaints', icon: 'bi-chat-left-text', label: 'Student Complaints' },
        { to: '/hod', icon: 'bi-bar-chart-line', label: 'Dept. Analytics' },
      ],
    });
  }
  if (user.role === 'STUDENT') {
    navGroups.push({
      heading: 'Student Portal',
      items: [
        { to: '/student', end: true, icon: 'bi-calendar-check', label: 'My Attendance' },
        { to: '/student/details', icon: 'bi-person-vcard', label: 'My Details' },
        { to: '/student/marks', icon: 'bi-award', label: 'Marks History' },
        { to: '/student/complaints', icon: 'bi-chat-left-text', label: 'Complaint History' },
      ],
    });
  }
  if (user.role === 'CR' || user.role === 'GR') {
    navGroups.push({
      heading: 'Attendance',
      items: [
        { to: '/cr-gr', end: true, icon: 'bi-clipboard-check', label: `Section ${user.assignedSection}` },
        { to: '/student', icon: 'bi-calendar-check', label: 'My Attendance & Complaints' },
      ],
    });
  }
  if (user.role === 'TEACHER') {
    navGroups.push({
      heading: 'Allocated Class',
      items: [{ to: '/teacher', end: true, icon: 'bi-journal-check', label: 'Class Attendance' }],
    });
    navGroups.push({
      heading: 'Records & Audit',
      items: [
        { to: '/teacher/section-summary', icon: 'bi-bar-chart-steps', label: 'Section All-Time Record' },
        { to: '/teacher/student-history', icon: 'bi-person-lines-fill', label: 'Student History' },
        { to: '/teacher/audit-logs', icon: 'bi-shield-check', label: 'Audit History' },
      ],
    });
    navGroups.push({
      heading: 'Class Management',
      items: [
        { to: '/teacher/manage-students', icon: 'bi-people-fill', label: 'Manage Students' },
        { to: '/teacher/bus-students', icon: 'bi-bus-front', label: 'Bus Students' },
        { to: '/teacher/hostlers', icon: 'bi-building', label: 'Hostlers' },
      ],
    });
  }
  if (user.role === 'HOD') {
    navGroups.push({
      heading: 'Dashboard',
      items: [{ to: '/hod', end: true, icon: 'bi-graph-up-arrow', label: 'Overview & Summary' }],
    });
    navGroups.push({
      heading: 'Reports & Lookup',
      items: [
        { to: '/hod/day-records', icon: 'bi-check2-square', label: 'All Present (Day)' },
        { to: '/hod/roll-history', icon: 'bi-person-vcard', label: 'Roll No History' },
        { to: '/hod/student-details', icon: 'bi-person-lines-fill', label: 'Student Details' },
        { to: '/hod/all-time-record', icon: 'bi-file-earmark-spreadsheet', label: 'All-Time Record' },
        { to: '/hod/daily-reports', icon: 'bi-calendar3', label: 'Daily Reports' },
        { to: '/hod/audit-history', icon: 'bi-shield-check', label: 'Audit History' },
      ],
    });
    navGroups.push({
      heading: 'Management',
      items: [
        { to: '/hod/manage-staff', icon: 'bi-person-plus', label: 'Teachers & CR/GR' },
        { to: '/hod/manage-sections', icon: 'bi-diagram-3', label: 'Class Teachers & Data' },
        { to: '/hod/manage-students', icon: 'bi-people-fill', label: 'Manage Students' },
        { to: '/hod/bus-students', icon: 'bi-bus-front', label: 'Bus Students' },
        { to: '/hod/hostlers', icon: 'bi-building', label: 'Hostlers' },
        { to: '/hod/holidays', icon: 'bi-calendar-x', label: 'Holidays & Working Days' },
        { to: '/hod/complaints', icon: 'bi-chat-left-text', label: 'Student Complaints' },
      ],
    });
  }
  navGroups.push({
    heading: 'Account',
    items: [{ to: '/profile', icon: 'bi-person-circle', label: 'Profile & Security' }],
  });

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', skipAuthRedirect: true });
    } finally {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'show' : ''}`}>
        <div className="sidebar-brand flex-shrink-0">
          <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
            <div className="bg-white rounded-3 px-2 py-2 shadow-sm flex-grow-1 text-center">
              <img
                src="/assets/pragati-logo.png"
                alt="Pragati University"
                className="img-fluid"
                style={{ maxHeight: '40px', objectFit: 'contain' }}
              />
            </div>
            <button
              className="btn btn-sm btn-outline-light d-lg-none"
              onClick={() => setSidebarOpen(false)}
              type="button"
            >
              <i className="bi bi-x-lg" />
            </button>
          </div>
          <div>
            <h6 className="text-white mb-0">AI Dept. Attendance</h6>
            <small className="text-light opacity-75">II, III &amp; IV Year Portal</small>
          </div>
        </div>

        <nav className="sidebar-nav flex-column">
          {navGroups.map((group) => (
            <React.Fragment key={group.heading}>
              <div className="sidebar-section-label">{group.heading}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={Boolean(item.end)}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <i className={`bi ${item.icon}`} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </React.Fragment>
          ))}
        </nav>

        <div className="p-3 border-top border-light border-opacity-10 flex-shrink-0">
          <div className="small text-light opacity-75 mb-1">Signed in as</div>
          <div className="fw-semibold text-white text-truncate">{user.name}</div>
          <div className="small text-warning mb-2">
            {user.role}
            {user.assignedSection ? ` (${user.assignedSection})` : ''}
          </div>
          <button className="btn btn-outline-light btn-sm w-100" onClick={handleLogout} type="button">
            <i className="bi bi-box-arrow-right me-1" /> Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-backdrop show" onClick={() => setSidebarOpen(false)} />}

      <div className="main-wrapper">
        <header className="topbar">
          <div className="d-flex align-items-center gap-2 gap-sm-3 flex-grow-1" style={{ minWidth: 0 }}>
            <button
              className="btn btn-outline-secondary btn-sm d-lg-none flex-shrink-0"
              onClick={() => setSidebarOpen(true)}
              type="button"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <div style={{ minWidth: 0, flex: '1 1 auto' }}>
              <h5 className="mb-0 fw-bold text-truncate">{pageTitle}</h5>
              <small className="text-muted d-block text-truncate">Department of Artificial Intelligence</small>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 gap-sm-3 flex-shrink-0">
            <span className="badge text-bg-light border text-dark d-none d-md-inline-block">
              <i className="bi bi-clock me-1" /> IST (Asia/Kolkata)
            </span>
            <Link to="/profile" className="btn btn-sm btn-outline-primary text-nowrap">
              <i className="bi bi-person me-1" />
              {user.username}
            </Link>
          </div>
        </header>

        <main className="content-area dashboard-enter">
          {typeof children === 'function' ? children(user, setUser) : children}
        </main>
      </div>
    </div>
  );
}
