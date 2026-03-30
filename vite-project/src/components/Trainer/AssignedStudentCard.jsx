// src/components/Trainer/AssignedStudentCard.jsx
import React from "react";

const AssignedStudentCard = ({ student, onViewProfile }) => {
  const name = student?.name || "Student";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="student-card">
      <div className="student-left">
        <div className="avatar">{initials || "ST"}</div>
        <div>
          <h4 className="student-name">{name}</h4>
          <p className="student-email">{student?.email || "-"}</p>
          <p className="student-current muted">Next: {student?.nextSession || student?.next_interview || "-"}</p>
        </div>
      </div>

      <div className="student-right">
        <button className="view-btn" style={{ marginTop: 10 }} onClick={() => onViewProfile?.(student)}>
          View Profile / Resume
        </button>
      </div>
    </div>
  );
};

export default AssignedStudentCard;
