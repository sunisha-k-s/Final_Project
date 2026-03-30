import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getActivity, getOverview, getPerformance } from "../../api/adminAnalyticsApi";
import "../../styles/AdminDashboard.css";
import {
	FaBell,
	FaChartLine,
	FaClipboardList,
	FaSignOutAlt,
	FaTachometerAlt,
	FaUserTie,
	FaUsers,
} from "react-icons/fa";

export default function SystemStats() {
	const [stats, setStats] = useState(null);
	const [menuOpen, setMenuOpen] = useState(false);
	const navigate = useNavigate();
	const location = useLocation();

	useEffect(() => {
		const fetchAnalytics = async () => {
			try {
				const [overviewRes, performanceRes, activityRes] = await Promise.allSettled([
					getOverview(),
					getPerformance(),
					getActivity(),
				]);

				const overview = overviewRes.status === "fulfilled" ? overviewRes.value : {};
				const performance = performanceRes.status === "fulfilled" ? performanceRes.value : {};
				const activity = activityRes.status === "fulfilled" ? activityRes.value : {};

				setStats({ overview, performance, activity });
			} catch (err) {
				console.error("Failed to load analytics:", err);
				setStats({ overview: {}, performance: {}, activity: {} });
			}
		};

		fetchAnalytics();
	}, []);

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
		{ label: "Analytics", icon: <FaChartLine />, route: "/admin/system-stats" },
	];

	if (!stats) {
		return (
			<div className="admin-shell">
				<main className="admin-main">
					<div className="admin-container">Loading analytics...</div>
				</main>
			</div>
		);
	}

	const overview = stats.overview || {};
	const performance = stats.performance || {};
	const activity = stats.activity || {};

	const kpiCards = [
		{ title: "Total Students", value: overview.total_students ?? 0, className: "blue" },
		{ title: "Interviews", value: overview.interviews_this_month ?? 0, className: "green" },
		{ title: "Chatbot Usage", value: overview.chatbot_queries ?? 0, className: "orange" },
		{ title: "Quiz Attempts", value: performance.quiz_attempts ?? 0, className: "purple" },
	];

	const insights = [
		{
			label: "Average Quiz Score",
			value: `${Number(performance.avg_quiz_score ?? 0).toFixed(1)}%`,
		},
		{
			label: "Interview Completion",
			value: `${Number(performance.interview_completion_rate ?? 0).toFixed(0)}%`,
		},
		{
			label: "Resume Completion",
			value: `${Number(performance.resume_completion_rate ?? 0).toFixed(0)}%`,
		},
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
							<h1 className="admin-title">System Analytics</h1>
							<p className="admin-subtitle">Track engagement, outcomes, and platform health in one place</p>
						</div>
						<div className="admin-header-right">
							<button className="admin-notify-btn" aria-label="Notifications">
								<FaBell className="admin-icon" />
							</button>
							<div className="admin-profile" onClick={() => setMenuOpen(!menuOpen)}>AD</div>
							{menuOpen && (
								<div className="profile-dropdown">
									<button onClick={() => navigate("/admin/profile")}>Profile</button>
									<button onClick={() => navigate("/settings")}>Settings</button>
									<button className="logout-btn" onClick={handleLogout}>Logout</button>
								</div>
							)}
						</div>
					</div>

					<div className="stats-grid">
						{kpiCards.map((card) => (
							<div key={card.title} className={`stats-card ${card.className}`}>
								<h3>{card.title}</h3>
								<p className="stats-value">{card.value}</p>
							</div>
						))}
					</div>

					<div className="analytics-module-grid">
						<section className="analytics-panel">
							<h3>Performance Highlights</h3>
							<div className="analytics-list">
								{insights.map((item) => (
									<div key={item.label} className="analytics-list-row">
										<span>{item.label}</span>
										<strong>{item.value}</strong>
									</div>
								))}
							</div>
						</section>

						<section className="analytics-panel">
							<h3>User Activity Snapshot</h3>
							<div className="analytics-list">
								<div className="analytics-list-row">
									<span>Active Students</span>
									<strong>{activity.active_students ?? 0}</strong>
								</div>
								<div className="analytics-list-row">
									<span>Disabled Students</span>
									<strong>{activity.disabled_students ?? 0}</strong>
								</div>
								<div className="analytics-list-row">
									<span>Active Trainers</span>
									<strong>{activity.active_trainers ?? 0}</strong>
								</div>
							</div>
						</section>

						<section className="analytics-panel analytics-panel-wide">
							<h3>Module Health</h3>
							<p className="module-health-desc">
								Analytics is currently driven by available backend metrics. As interviews, quizzes, and chatbot events grow,
								this panel reflects live platform trends and operational health.
							</p>
							<div className="health-bar-wrap">
								<div className="health-bar-track">
									<div className="health-bar-fill" style={{ width: `${Math.min(100, Number(performance.avg_quiz_score ?? 0))}%` }} />
								</div>
								<span className="health-bar-label">Platform readiness: {Number(performance.avg_quiz_score ?? 0).toFixed(0)}%</span>
							</div>
						</section>
					</div>
				</div>
			</main>
		</div>
	);
}
