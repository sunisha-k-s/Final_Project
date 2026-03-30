import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Navbar.css";

const Navbar = ({ role = "student", userName = "Student" }) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const [displayName, setDisplayName] = useState(userName);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      setDisplayName(user.name);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("token_type");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const initials = displayName?.charAt(0)?.toUpperCase() || "U";

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <div className="logo">
          Career<span>Axis</span>
        </div>
      </div>

      <div className="navbar-right" ref={menuRef}>
        <button className="icon-btn" aria-label="Notifications">
          🔔
        </button>

        <button className="profile" onClick={() => setOpen(!open)}>
          <div className="avatar">{initials}</div>
          <span className="profile-name">{displayName}</span>
        </button>

        {open && (
          <div className="dropdown" role="menu" aria-label="Account menu">
            <div className="dropdown-header">
              <div className="dropdown-name">{displayName}</div>
              <div className="dropdown-role">{role}</div>
            </div>

            <Link to="/student/profile" className="menu-item" onClick={() => setOpen(false)}>
              Profile
            </Link>
            <Link to="/student/settings" className="menu-item" onClick={() => setOpen(false)}>
              Settings
            </Link>

            <div className="dropdown-divider" />
            <button className="menu-item logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
