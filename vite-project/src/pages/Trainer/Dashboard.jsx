import React, { useState, useEffect } from "react";
import {
  getTrainerSlots,
  getAssignedStudents,
  getPastInterviews,
  submitFeedback,
  getAssignedStudentProfile,
  completeInterview,
} from "../../api/interviewApi";
import AssignedStudentCard from "../../components/Trainer/AssignedStudentCard";
import InterviewItem from "../../components/Trainer/InterviewItem";
import FeedbackModal from "../../components/Trainer/FeedbackModal";
import StudentProfileModal from "../../components/Trainer/StudentProfileModal";
import "../../styles/TrainerDashboard.css";
import { useNavigate, useSearchParams } from "react-router-dom";

const formatTime12Hour = (time) => {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const ampm = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${ampm}`;
};

const formatTimeRange = (timeFrom, timeTo) => {
  if (timeFrom && timeTo) {
    return `${formatTime12Hour(timeFrom)} to ${formatTime12Hour(timeTo)}`;
  }
  return "";
};

const TrainerDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const resolveTabFromQuery = (view) => {
    if (view === "interviews") return "Upcoming Interviews";
    if (view === "students") return "Assigned Students";
    if (view === "past") return "Past Interviews";
    return "Overview";
  };

  const resolveQueryFromTab = (tab) => {
    if (tab === "Upcoming Interviews") return "interviews";
    if (tab === "Assigned Students") return "students";
    if (tab === "Past Interviews") return "past";
    return "overview";
  };

  const [activeTab, setActiveTab] = useState(() =>
    resolveTabFromQuery(searchParams.get("view"))
  );
  const [search, setSearch] = useState("");

  const [stats, setStats] = useState({
    interviewsToday: 0,
    pendingInterviews: 0,
    completedInterviews: 0,
    assignedStudentsCount: 0,
  });

  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [assignedStudents, setAssignedStudents] = useState([]);
  const [pastInterviews, setPastInterviews] = useState([]);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedInterviewId, setSelectedInterviewId] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);

  const trainerName = "Trainer";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  const loadDashboardData = async () => {
    const [slotsData, studentsData, pastData] = await Promise.all([
      getTrainerSlots().catch(() => []),
      getAssignedStudents().catch(() => []),
      getPastInterviews().catch(() => []),
    ]);

    const slots = Array.isArray(slotsData) ? slotsData : [];
    const students = Array.isArray(studentsData) ? studentsData : [];
    const past = Array.isArray(pastData) ? pastData : [];

    const activeInterviews = slots.filter((i) => i?.status === "scheduled" || i?.status === "live");
    const pendingCount = slots.filter((i) => i?.status === "scheduled").length;

    setUpcomingInterviews(activeInterviews);
    setAssignedStudents(students);
    setPastInterviews(past);
    setStats({
      interviewsToday: activeInterviews.length,
      pendingInterviews: pendingCount,
      completedInterviews: past.length,
      assignedStudentsCount: students.length,
    });
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    const queryTab = resolveTabFromQuery(searchParams.get("view"));
    if (queryTab !== activeTab) {
      setActiveTab(queryTab);
    }
  }, [searchParams, activeTab]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const queryValue = resolveQueryFromTab(tab);
    if (queryValue === "overview") {
      setSearchParams({});
      return;
    }
    setSearchParams({ view: queryValue });
  };

  const filteredAssigned = assignedStudents.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q);
  });

  const handleFeedbackSubmit = async (interviewId, data) => {
    await submitFeedback(interviewId, data);
    setShowFeedbackModal(false);
    const updated = await getPastInterviews();
    setPastInterviews(Array.isArray(updated) ? updated : []);
  };

  const handleViewStudentProfile = async (student) => {
    try {
      const data = await getAssignedStudentProfile(student.student_id || student.id);
      setSelectedStudentProfile(data);
      setShowStudentModal(true);
    } catch (error) {
      alert(error?.response?.data?.detail || "Failed to load student profile");
    }
  };

  const handleMarkDone = async (interviewId) => {
    if (!interviewId) return;

    try {
      await completeInterview(interviewId);
      await loadDashboardData();
      setSelectedInterviewId(interviewId);
      setShowFeedbackModal(true);
    } catch (error) {
      alert(error?.response?.data?.detail || "Failed to mark interview as completed.");
    }
  };

  const moduleCards = [
    {
      title: "Upcoming Interviews",
      subtitle: "Track scheduled and live sessions",
      tab: "Upcoming Interviews",
      value: stats.interviewsToday,
      tone: "blue",
    },
    {
      title: "Assigned Students",
      subtitle: "Review active learners",
      tab: "Assigned Students",
      value: stats.assignedStudentsCount,
      tone: "teal",
    },
    {
      title: "Past Interviews",
      subtitle: "Complete pending scores and feedback",
      tab: "Past Interviews",
      value: stats.completedInterviews,
      tone: "orange",
    },
  ];

  const pendingFeedbackCount = pastInterviews.filter((item) => item?.score == null).length;
  const nextInterview = upcomingInterviews[0];

  return (
    <div className="trainer-dashboard-style">
      <section className="trainer-hero">
        <div>
          <p className="trainer-hero-label">Trainer Control Center</p>
          <h1 className="trainer-title">
            {greeting}, {trainerName}
          </h1>
          <p className="trainer-subtitle">
            Manage interviews, review students, and close feedback loops from one workspace.
          </p>
        </div>

        <div className="trainer-hero-actions">
          <button className="trainer-primary-btn" onClick={() => navigate("/trainer/interviews")}>
            Manage Interviews
          </button>
          <button className="trainer-secondary-btn" onClick={() => handleTabChange("Assigned Students")}>
            View Students
          </button>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card" style={{ "--bg": "#eff6ff", "--color": "#2563eb" }}>
          <p className="stat-title">Interviews Today</p>
          <h3 className="stat-value">{stats.interviewsToday}</h3>
        </div>

        <div className="stat-card" style={{ "--bg": "#fff7ed", "--color": "#ea580c" }}>
          <p className="stat-title">Pending</p>
          <h3 className="stat-value">{stats.pendingInterviews}</h3>
        </div>

        <div className="stat-card" style={{ "--bg": "#ecfeff", "--color": "#0f766e" }}>
          <p className="stat-title">Completed</p>
          <h3 className="stat-value">{stats.completedInterviews}</h3>
        </div>

        <div className="stat-card" style={{ "--bg": "#fefce8", "--color": "#a16207" }}>
          <p className="stat-title">Assigned Students</p>
          <h3 className="stat-value">{stats.assignedStudentsCount}</h3>
        </div>
      </div>

      <section className="trainer-modules-grid">
        {moduleCards.map((module) => (
          <button
            key={module.title}
            className={`trainer-module-card ${module.tone}`}
            onClick={() => handleTabChange(module.tab)}
          >
            <div>
              <p className="trainer-module-title">{module.title}</p>
              <p className="trainer-module-subtitle">{module.subtitle}</p>
            </div>
            <strong>{module.value}</strong>
          </button>
        ))}
      </section>

      <div className="tabs-row">
        {["Overview", "Upcoming Interviews", "Assigned Students", "Past Interviews"].map((tab) => (
          <button
            key={tab}
            className={`tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => handleTabChange(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Assigned Students" && (
        <div className="searchbar">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assigned students by name or email..."
          />
          <button className="filter-btn">Search</button>
        </div>
      )}

      {activeTab === "Overview" && (
        <div className="trainer-overview-grid">
          <div className="card tab-card overview-card">
            <h3>Next Interview</h3>
            {nextInterview ? (
              <div className="overview-note">
                <strong>{nextInterview.student_name || "Student"}</strong>
                <p>
                  {nextInterview.date || "Scheduled"} at {nextInterview.time_from && nextInterview.time_to ? formatTimeRange(nextInterview.time_from, nextInterview.time_to) : nextInterview.time || "--:--"}
                </p>
                <p>Status: {(nextInterview.status || "scheduled").toUpperCase()}</p>
              </div>
            ) : (
              <p className="muted">No upcoming interview in queue.</p>
            )}
          </div>

          <div className="card tab-card overview-card">
            <h3>Pending Feedback</h3>
            <div className="overview-note">
              <strong>{pendingFeedbackCount}</strong>
              <p>Interview records waiting for marks or suggestions.</p>
            </div>
            <button className="overview-action" onClick={() => handleTabChange("Past Interviews")}>
              Open Past Interviews
            </button>
          </div>
        </div>
      )}

      {activeTab === "Upcoming Interviews" && (
        <div className="tab-card card">
          <h3>Upcoming Interviews</h3>
          {upcomingInterviews.length === 0 ? (
            <p className="muted">No upcoming interviews assigned to you.</p>
          ) : (
            upcomingInterviews.map((it) => (
              <InterviewItem key={it.id} interview={it} onMarkDone={handleMarkDone} />
            ))
          )}
        </div>
      )}

      {activeTab === "Assigned Students" && (
        <div className="student-list">
          {filteredAssigned.length === 0 ? (
            <div className="card tab-card">No assigned students found.</div>
          ) : (
            filteredAssigned.map((s) => (
              <AssignedStudentCard
                key={s.id || s.student_id}
                student={s}
                onViewProfile={handleViewStudentProfile}
              />
            ))
          )}
        </div>
      )}

      {activeTab === "Past Interviews" && (
        <div className="tab-card card">
          <h3>Past Interviews</h3>

          {pastInterviews.length === 0 ? (
            <p className="muted">No past interviews available.</p>
          ) : (
            pastInterviews.map((p) => (
              <div key={p.id} className="past-card">
                <div className="past-header">
                  <div className="past-left">
                    <div className="avatar">
                      {(p.student_name || "NA")
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </div>

                    <div>
                      <div className="student-name">{p.student_name}</div>
                      <div className="past-date">{p.date}</div>
                      <div className="interview-type">{p.position}</div>
                    </div>
                  </div>

                  {p.score != null ? (
                    <div className="trainer-score-badge">Score: {p.score}</div>
                  ) : (
                    <div className="trainer-score-badge trainer-score-pending">Score: Pending</div>
                  )}
                </div>

                {p.feedback ? (
                  <div className="trainer-feedback-box">
                    <strong>Suggestions:</strong> {p.feedback}
                  </div>
                ) : (
                  <div className="trainer-feedback-box trainer-feedback-pending">
                    Suggestions not submitted yet.
                  </div>
                )}

                {p.score == null && (
                  <button
                    className="trainer-feedback-btn"
                    onClick={() => {
                      setSelectedInterviewId(p.id);
                      setShowFeedbackModal(true);
                    }}
                  >
                    Add Marks & Suggestions
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {showFeedbackModal && (
        <FeedbackModal
          interviewId={selectedInterviewId}
          onClose={() => setShowFeedbackModal(false)}
          onSubmit={handleFeedbackSubmit}
        />
      )}

      {showStudentModal && (
        <StudentProfileModal
          data={selectedStudentProfile}
          onClose={() => setShowStudentModal(false)}
        />
      )}
    </div>
  );
};

export default TrainerDashboard;
