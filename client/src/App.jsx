import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UIProvider } from './context/UIContext';
import PwaInstallButton from './components/PwaInstallButton';
import LoginPage from './pages/LoginPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import ProfilePage from './pages/ProfilePage';
import StudentDashboard from './pages/StudentDashboard';
import CrGrDashboard from './pages/CrGrDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import HodDashboard from './pages/HodDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <UIProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/:tab" element={<StudentDashboard />} />

          <Route path="/cr-gr" element={<CrGrDashboard />} />

          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/:tab" element={<TeacherDashboard />} />

          <Route path="/hod" element={<HodDashboard />} />
          <Route path="/hod/:tab" element={<HodDashboard />} />

          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/:tab" element={<AdminDashboard />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
      <PwaInstallButton />
    </UIProvider>
  );
}
