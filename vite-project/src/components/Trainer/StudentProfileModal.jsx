import React from "react";

const normalizeList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean).map((item) => String(item));
  return [String(value)];
};

const StudentProfileModal = ({ data, onClose }) => {
  if (!data) return null;

  const student = data.student || {};
  const profile = data.profile || {};
  const resume = data.resume || {};
  const technicalSkills = normalizeList(resume.technical_skills?.length ? resume.technical_skills : profile.skills);
  const tools = normalizeList(resume.tools);
  const certifications = normalizeList(resume.certifications);
  const achievements = normalizeList(resume.achievements);
  const languages = normalizeList(resume.languages);
  const internships = normalizeList(resume.internships);
  const quizAverage = data.quiz_avg ?? null;

  const renderChips = (items, emptyText = "Not added yet") => (
    items.length > 0 ? (
      <div className="trainer-profile-chip-list">
        {items.map((item) => (
          <span key={item} className="trainer-profile-chip">{item}</span>
        ))}
      </div>
    ) : (
      <p className="trainer-profile-empty">{emptyText}</p>
    )
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container trainer-profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="trainer-profile-header">
          <div>
            <p className="trainer-profile-eyebrow">Trainer Review Panel</p>
            <h2 className="trainer-profile-title">{student.name || "Student Profile"}</h2>
            <p className="trainer-profile-subtitle">Review academic details, skills, and resume highlights before the next session.</p>
          </div>
          <button className="trainer-profile-close" onClick={onClose}>Close</button>
        </div>

        <div className="trainer-profile-summary-grid">
          <div className="trainer-profile-summary-card accent-blue">
            <span className="trainer-profile-summary-label">Email</span>
            <strong>{student.email || "-"}</strong>
          </div>
          <div className="trainer-profile-summary-card accent-green">
            <span className="trainer-profile-summary-label">CGPA</span>
            <strong>{profile.cgpa ?? "-"}</strong>
          </div>
          <div className="trainer-profile-summary-card accent-purple">
            <span className="trainer-profile-summary-label">Quiz Average</span>
            <strong>{quizAverage !== null ? `${quizAverage}%` : "Not available"}</strong>
          </div>
          <div className="trainer-profile-summary-card accent-orange">
            <span className="trainer-profile-summary-label">Target Role</span>
            <strong>{resume.job_role || "Not set"}</strong>
          </div>
        </div>

        <div className="student-profile-grid trainer-profile-body-grid">
          <section className="trainer-profile-panel">
            <h4>Academic Profile</h4>
            <div className="trainer-profile-info-list">
              <p><span>University</span><strong>{profile.university || "-"}</strong></p>
              <p><span>College</span><strong>{profile.college || "-"}</strong></p>
              <p><span>Course</span><strong>{profile.course || "-"}</strong></p>
              <p><span>Branch</span><strong>{profile.branch || "-"}</strong></p>
              <p><span>Current Year</span><strong>{profile.current_year || "-"}</strong></p>
              <p><span>Graduation Year</span><strong>{profile.graduation_year || "-"}</strong></p>
            </div>
          </section>

          <section className="trainer-profile-panel">
            <h4>Resume Snapshot</h4>
            <div className="trainer-profile-info-list compact">
              <p><span>Domain</span><strong>{resume.domain || "-"}</strong></p>
              <p><span>Key Strength</span><strong>{resume.key_strength || "-"}</strong></p>
              <p><span>Phone</span><strong>{resume.phone || "-"}</strong></p>
              <p><span>Address</span><strong>{resume.address || "-"}</strong></p>
            </div>
          </section>
        </div>

        <div className="trainer-profile-sections">
          <section className="trainer-profile-panel">
            <h4>Technical Skills</h4>
            {renderChips(technicalSkills, "No skills added yet")}
          </section>

          <section className="trainer-profile-panel">
            <h4>Tools</h4>
            {renderChips(tools, "No tools added yet")}
          </section>

          <section className="trainer-profile-panel">
            <h4>Internships</h4>
            {renderChips(internships, "No internships added yet")}
          </section>

          <section className="trainer-profile-panel">
            <h4>Certifications</h4>
            {renderChips(certifications, "No certifications added yet")}
          </section>

          <section className="trainer-profile-panel">
            <h4>Achievements</h4>
            {renderChips(achievements, "No achievements added yet")}
          </section>

          <section className="trainer-profile-panel">
            <h4>Languages</h4>
            {renderChips(languages, "No languages added yet")}
          </section>
        </div>
      </div>
    </div>
  );
};

export default StudentProfileModal;
