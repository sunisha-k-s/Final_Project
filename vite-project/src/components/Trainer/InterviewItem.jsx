// src/components/Trainer/InterviewItem.jsx
import React from "react";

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

const InterviewItem = ({ interview, onMarkDone }) => {
  const studentName = interview?.studentName || interview?.student?.name || "Student";
  
  // Build time display with range support
  let timeDisplay = "";
  if (interview?.time_from && interview?.time_to) {
    timeDisplay = formatTimeRange(interview.time_from, interview.time_to);
  } else if (interview?.time) {
    timeDisplay = interview.time;
  }
  
  const displayTime = interview?.displayTime || `${interview?.date || ""} ${timeDisplay || ""}`.trim();
  const meetingLink = interview?.meetingLink || interview?.join_link;
  const status = interview?.status || "scheduled";
  const position = interview?.position || "Mock Interview";
  const notes = interview?.notes || "";
  const dateTime = interview?.dateTime ? new Date(interview.dateTime) : null;
  const formattedDateTime =
    dateTime && dateTime.toString() !== "Invalid Date"
      ? `${dateTime.toLocaleDateString()} | ${timeDisplay || dateTime.toLocaleTimeString()}`
      : displayTime || "Time TBD";
  const roomId = meetingLink ? meetingLink.split("/").pop() : null;
  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="student-card" style={{ alignItems: "center" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div className="avatar">{initials || "ST"}</div>
        <div>
          <div style={{ fontWeight: 700, color: "#1f2937", marginBottom: 2 }}>
            {position}
          </div>
          <div className="student-name">{studentName}</div>
          <div className="muted">{formattedDateTime}</div>
          {notes ? <div className="muted">Notes: {notes}</div> : null}
          {meetingLink ? <div className="muted">Room ID: {roomId}</div> : null}
        </div>
      </div>

      <div style={{ textAlign: "right", minWidth: 200 }}>
        <div className="muted">Status: <strong>{status}</strong></div>
        <div style={{ marginTop: 8, display: "flex", gap: 8, justifyContent: "flex-end" }}>
          {meetingLink ? (
            <a href={meetingLink} className="view-btn" target="_blank" rel="noreferrer">
              Join
            </a>
          ) : null}
          <button
            className="view-btn"
            disabled={status === "completed"}
            onClick={() => onMarkDone && onMarkDone(interview?.id)}
          >
            {status === "completed" ? "Completed" : "Mark Done"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterviewItem;
