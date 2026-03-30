import React, { useEffect, useMemo, useState } from "react";
import "../../../styles/Analytics.css";
import { getStudentAnalytics } from "../../../api/studentAnalyticsApi";

const AnalyticsProgress = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analytics, setAnalytics] = useState({
    summary: {
      total_modules: 0,
      completed_modules: 0,
      avg_interview_score: 0,
      mock_interviews: 0,
      overall_progress: 0,
    },
    modules: [],
    interviews: [],
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await getStudentAnalytics();
        setAnalytics(data || {});
      } catch (err) {
        setError(err?.response?.data?.detail || "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const modules = analytics?.modules || [];
  const interviews = analytics?.interviews || [];
  const summary = analytics?.summary || {};

  const overallProgress = useMemo(() => {
    const value = Number(summary?.overall_progress || 0);
    if (Number.isNaN(value)) return 0;
    return Math.max(0, Math.min(100, value));
  }, [summary]);

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="analytics-header">
          <h2>Analytics & Progress</h2>
          <p>Loading your progress from database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      {/* Header */}
      <div className="analytics-header">
        <h2>Analytics & Progress</h2>
        <p>Visualize your performance and track your learning journey.</p>
        {error ? <p style={{ color: "#dc2626" }}>{error}</p> : null}
      </div>

      {/* Stat Cards */}
      <div className="analytics-cards">
        <div className="stat-card blue">
          <p>Total Modules</p>
          <h3>{summary.total_modules ?? 0}</h3>
        </div>
        <div className="stat-card green">
          <p>Completed</p>
          <h3>{summary.completed_modules ?? 0}</h3>
        </div>
        <div className="stat-card purple">
          <p>Avg Interview Score</p>
          <h3>{Number(summary.avg_interview_score ?? 0).toFixed(1)}%</h3>
        </div>
        <div className="stat-card orange">
          <p>Mock Interviews</p>
          <h3>{summary.mock_interviews ?? 0}</h3>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="analytics-box">
        <h4>Your Overall Progress</h4>
        <div className="analytics-progress-bar">
          <div className="analytics-progress-fill" style={{ width: `${overallProgress}%` }} />
        </div>
        <span className="analytics-progress-text">{overallProgress.toFixed(1)}% Completed</span>
      </div>

      {/* Module Progress */}
      <div className="analytics-box">
        <h4>Assessment Progress</h4>
        {modules.length === 0 ? <p>No assessment data available yet.</p> : null}
        {modules.map((mod, index) => (
          <div key={index} className="module-row">
            <span>{mod.name}</span>
            <div className="analytics-progress-bar analytics-progress-bar-small">
              <div
                className="analytics-progress-fill"
                style={{ width: `${Number(mod.progress || 0)}%` }}
              />
            </div>
            <span className="percent">{Number(mod.progress || 0).toFixed(1)}%</span>
          </div>
        ))}
      </div>

      {/* Mock Interview History */}
      <div className="analytics-box">
        <h4>Mock Interview History</h4>
        <table className="analytics-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Interview Type</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {interviews.length === 0 ? (
              <tr>
                <td colSpan="3">No mock interviews yet.</td>
              </tr>
            ) : null}
            {interviews.map((item, index) => (
              <tr key={index}>
                <td>{item.date || "-"}</td>
                <td>{item.type}</td>
                <td className="score">{item.score !== null && item.score !== undefined ? `${item.score}%` : "Pending"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AnalyticsProgress;
