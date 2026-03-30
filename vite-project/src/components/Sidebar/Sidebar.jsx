import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import "./Sidebar.css";

const Sidebar = ({ role = "student" }) => {
  const location = useLocation();

  const menus = {
    student: [
      { path: "/student/dashboard", label: "Dashboard", icon: "🏠" },
      { path: "/student/resume", label: "Resume Builder", icon: "📄" },
      { path: "/student/quizzes", label: "Assessments", icon: "📝" },
      { path: "/student/interviews", label: "Mock Interview", icon: "🎤" },
      { path: "/student/chatbot", label: "Chatbot", icon: "🤖" },
      { path: "/student/analytics", label: "Analytics", icon: "📊" },
    ],

    trainer: [
      { path: "/trainer/dashboard", label: "Overview", icon: "🏠" },
      {
        path: "/trainer/dashboard",
        search: "?view=interviews",
        matchView: "interviews",
        label: "Upcoming Interviews",
        icon: "🎤",
      },
      {
        path: "/trainer/dashboard",
        search: "?view=students",
        matchView: "students",
        label: "Assigned Students",
        icon: "👨‍🎓",
      },
      {
        path: "/trainer/dashboard",
        search: "?view=past",
        matchView: "past",
        label: "Past Interviews",
        icon: "📋",
      },
      { path: "/trainer/interviews", label: "Manage Interviews", icon: "📅" },
    ],

    admin: [
      { path: "/admin/dashboard", label: "Dashboard", icon: "🏠" },
      { path: "/admin/manage-students", label: "Students", icon: "👥" },
      { path: "/admin/manage-trainers", label: "Trainers", icon: "🧑‍🏫" },
      { path: "/admin/manage-assessments", label: "Assessments", icon: "📝" },
      { path: "/admin/system-stats", label: "Analytics", icon: "📈" },
    ],
  };

  const roleHeading = {
    student: { title: "Student Space", subtitle: "Learning modules" },
    trainer: { title: "Trainer Hub", subtitle: "Interview workflow" },
    admin: { title: "Admin Console", subtitle: "Platform control" },
  };

  const isMenuActive = (item, isActive) => {
    if (!item.matchView) {
      return isActive;
    }

    const currentView = new URLSearchParams(location.search).get("view");
    return location.pathname === item.path && currentView === item.matchView;
  };

  return (
    <aside className={`sidebar sidebar-${role}`}>
      <div className="sidebar-header">
        <p className="sidebar-heading">{roleHeading[role].title}</p>
        <p className="sidebar-subheading">{roleHeading[role].subtitle}</p>
      </div>

      <nav className="sidebar-menu">
        {menus[role].map((item, index) => (
          <NavLink
            key={index}
            to={`${item.path}${item.search || ""}`}
            className={({ isActive }) =>
              isMenuActive(item, isActive) ? "active" : ""
            }
          >
            <span className="icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
