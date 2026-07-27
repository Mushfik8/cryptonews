import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import PublicSite from './systems/PublicSite'
import AdminDashboard from './systems/AdminDashboard'
import Login from './systems/Login'

// Protected Route Wrapper for Admin
function AdminLayout() {
  const token = localStorage.getItem('adminToken')
  
  if (!token) {
    return <Navigate to="/login" replace />
  }
  
  return <Outlet />
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false)

  return (
    <BrowserRouter>
      <div className={darkMode ? 'dark' : ''}>
        <Routes>
          {/* Public Site */}
          <Route path="/" element={<PublicSite darkMode={darkMode} setDarkMode={setDarkMode} />} />
          
          {/* Admin Login */}
          <Route path="/login" element={<Login />} />
          
          {/* Protected Admin Routes */}
          <Route element={<AdminLayout />}>
            <Route path="/admin/*" element={<AdminDashboard />} />
          </Route>
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
