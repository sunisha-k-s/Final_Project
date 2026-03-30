import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../../styles/AdminDashboard.css";

import {
  FaUsers,
  FaUserTie,
  FaClipboardList,
  FaChartPie,
  FaBell,
  FaTachometerAlt,
  FaSignOutAlt,
} from "react-icons/fa";
import { getAdminDashboard } from "../../api/adminApi";

export default function AdminDashboard() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await getAdminDashboard();
      setStats([
        {
          title: "Total Students",
          value: data?.students?.total ?? 0,
          className: "stat blue",
        },
        {
          title: "Active Students",
          value: data?.students?.active ?? 0,
          className: "stat green",
        },
        {
          title: "Total Trainers",
          value: data?.trainers?.total ?? 0,
          className: "stat purple",
        },
        {
          title: "Pending Trainer Approvals",
          value: data?.trainers?.pending ?? 0,
          className: "stat orange",
        },
      ]);
    } catch (error) {
      console.error("Dashboard error:", error);
      setStats([
        { title: "Total Students", value: 0, className: "stat blue" },
        { title: "Active Students", value: 0, className: "stat green" },
        { title: "Total Trainers", value: 0, className: "stat purple" },
        {
          title: "Pending Trainer Approvals",
          value: 0,
          className: "stat orange",
        },
      ]);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("token_type");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const navItems = [
    { label: "Dashboard", icon: <FaTachometerAlt />, route: "/admin/dashboard" },
    { label: "Students", icon: <FaUsers />, route: "/admin/manage-students" },
    { label: "Trainers", icon: <FaUserTie />, route: "/admin/manage-trainers" },
    { label: "Assessments", icon: <FaClipboardList />, route: "/admin/manage-assessments" },
    { label: "Analytics", icon: <FaChartPie />, route: "/admin/system-stats" },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <p className="brand-top">Career Axis</p>
          <h2>Admin Console</h2>
        </div>

        <nav className="admin-sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.route}
              className={`admin-nav-item ${location.pathname === item.route ? "active" : ""}`}
              onClick={() => navigate(item.route)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button className="admin-sidebar-logout" onClick={handleLogout}>
          <FaSignOutAlt />
          <span>Logout</span>
        </button>
      </aside>

      <main className="admin-main">
        <div className="admin-container">
          <div className="admin-header admin-topbar">
            <div>
              <h1 className="admin-title">Admin Dashboard</h1>
              <p className="admin-subtitle">
                Monitor system activity and manage platform operations
              </p>
            </div>

            <div className="admin-header-right">
              <button className="admin-notify-btn" aria-label="Notifications">
                <FaBell className="admin-icon" />
              </button>

              <div
                className="admin-profile"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                AD
              </div>

              {menuOpen && (
                <div className="profile-dropdown">
                  <button onClick={() => navigate("/admin/profile")}>Profile</button>
                  <button onClick={() => navigate("/settings")}>Settings</button>
                  <button className="logout-btn" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="stats-grid">
            {stats.map((item, index) => (
              <div key={index} className={`stats-card ${item.className}`}>
                <p className="stats-title">{item.title}</p>
                <h2 className="stats-value">{item.value}</h2>
              </div>
            ))}
          </div>

          <div className="overview-card">
            <h2 className="section-title">Platform Overview</h2>
            <p className="section-desc">
              View user activity, manage trainers and students, update modules, and monitor performance.
            </p>
          </div>

          <div className="features-grid">
            <div
              className="feature-card"
              onClick={() => navigate("/admin/manage-students")}
            >
              <FaUsers className="feature-icon purple-text" />
              <h3 className="feature-title">Manage Students</h3>
              <p className="feature-desc">Add, remove, or update student accounts</p>
            </div>

            <div
              className="feature-card"
              onClick={() => navigate("/admin/manage-trainers")}
            >
              <FaUserTie className="feature-icon green-text" />
              <h3 className="feature-title">Manage Trainers</h3>
              <p className="feature-desc">Approve or review trainer applications</p>
            </div>

            <div
              className="feature-card"
              onClick={() => navigate("/admin/manage-assessments")}
            >
              <FaClipboardList className="feature-icon blue-text" />
              <h3 className="feature-title">Manage Assessments</h3>
              <p className="feature-desc">Edit and assign assessments</p>
            </div>

            <div className="feature-card" onClick={() => navigate("/admin/system-stats")}>
              <FaChartPie className="feature-icon orange-text" />
              <h3 className="feature-title">System Analytics</h3>
              <p className="feature-desc">Track platform-wide performance</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
