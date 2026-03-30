import React from "react";
import Button from "../../../components/UI/Button";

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

const InterviewCard = ({ interview, type }) => {
  const interviewTime = new Date(interview?.dateTime || `${interview?.date || ""}T${interview?.time_from || interview?.time || ""}`);
  const now = new Date();
  const msUntilStart = interviewTime.toString() !== "Invalid Date" ? interviewTime.getTime() - now.getTime() : null;

  const canJoin =
    type === "upcoming" &&
    interviewTime.toString() !== "Invalid Date" &&
    now >= new Date(interviewTime.getTime() - 10 * 60000);

  const trainerName = interview?.trainerName || interview?.trainer_name || interview?.trainer?.name || "Assigned Trainer";
  const meetingLink = interview?.meetLink || interview?.join_link || interview?.joinLink;
  const title = interview?.title || interview?.position || "Mock Interview";
  const statusLabel = interview?.status ? String(interview.status).toUpperCase() : (type === "upcoming" ? "SCHEDULED" : "COMPLETED");
  const countdownLabel =
    msUntilStart !== null && msUntilStart > 0
      ? `Starts in ${Math.ceil(msUntilStart / 60000)} min`
      : "Ready to Join";
  const waitingForTrainer = type === "upcoming" && !meetingLink;

  // Format time display with range or fallback to single time
  const timeDisplay = interview?.time_from && interview?.time_to 
    ? formatTimeRange(interview.time_from, interview.time_to)
    : interview?.time;

  return (
    <div className="interview-card">
      <h3>{title}</h3>

      <p><strong>Trainer:</strong> {trainerName}</p>
      <p>
        <strong>Date & Time:</strong>{" "}
        {interviewTime.toString() !== "Invalid Date"
          ? `${interviewTime.toLocaleDateString()} | ${timeDisplay}`
          : "-"}
      </p>

      <p><strong>Mode:</strong> Online (Jitsi)</p>

      <span className={`status ${type}`}>
        {statusLabel}
      </span>

      {meetingLink && (
        <p>
          <strong>Join Link:</strong>{" "}
          <a href={meetingLink} target="_blank" rel="noreferrer" className="join-link">
            Open Meeting Room
          </a>
        </p>
      )}

      {waitingForTrainer && (
        <p className="muted"><strong>Join Link:</strong> Waiting for trainer to start and allow the interview.</p>
      )}

      {type === "upcoming" && (
        <Button
          disabled={!canJoin || !meetingLink}
          onClick={() => meetingLink && window.open(meetingLink, "_blank")}
        >
          {canJoin ? "Join Interview" : waitingForTrainer ? "Waiting for Trainer" : countdownLabel}
        </Button>
      )}

      {type === "past" && (
        <Button variant="secondary">
          View Feedback
        </Button>
      )}
    </div>
  );
};

export default InterviewCard;
