import React, { useEffect, useState } from "react";
import {
  createInterviewSlot,
  getTrainerNotifications,
} from "../../api/interviewApi";
import useAuth from "../../hooks/useAuth";
import "../../styles/TrainerManageInterviews.css";

const ManageInterviews = () => {
  const auth = useAuth();
  const user = auth?.user;
  const [notifications, setNotifications] = useState([]);
  const [showCreateSlot, setShowCreateSlot] = useState(false);
  const [slotDate, setSlotDate] = useState("");
  const [slotTimeFrom, setSlotTimeFrom] = useState("");
  const [slotTimeTo, setSlotTimeTo] = useState("");
  const [position, setPosition] = useState("");
  const [notes, setNotes] = useState("");

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleString();
  };

  const convertTo12Hour = (time24) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":").map(Number);
    const ampm = hours >= 12 ? "PM" : "AM";
    const hours12 = hours % 12 || 12;
    return `${hours12}:${String(minutes).padStart(2, "0")} ${ampm}`;
  };

  // Split time range into 30-minute slots
  const splitTimeslots = (timeFromStr, timeToStr) => {
    const [fromHour, fromMin] = timeFromStr.split(":").map(Number);
    const [toHour, toMin] = timeToStr.split(":").map(Number);

    const fromMinutes = fromHour * 60 + fromMin;
    const toMinutes = toHour * 60 + toMin;

    if (fromMinutes >= toMinutes) {
      throw new Error("Start time must be before end time.");
    }

    const slots = [];
    for (let i = fromMinutes; i < toMinutes; i += 30) {
      const slotStart = i;
      const slotEnd = Math.min(i + 30, toMinutes);

      if (slotStart < toMinutes) {
        const startHour = Math.floor(slotStart / 60);
        const startMin = slotStart % 60;
        const endHour = Math.floor(slotEnd / 60);
        const endMin = slotEnd % 60;

        slots.push({
          time_from: `${String(startHour).padStart(2, "0")}:${String(startMin).padStart(2, "0")}:00`,
          time_to: `${String(endHour).padStart(2, "0")}:${String(endMin).padStart(2, "0")}:00`,
        });
      }
    }
    return slots;
  };

  const loadNotifications = () => {
    if (!user) return;
    getTrainerNotifications().then(setNotifications).catch((err) => console.error(err));
  };

  const handleCreateSlot = async () => {
    if (!slotDate || !slotTimeFrom || !slotTimeTo || !position) {
      alert("Please fill Date, Time From, Time To, and Position.");
      return;
    }

    try {
      const slots = splitTimeslots(slotTimeFrom, slotTimeTo);

      // Create each 30-minute slot
      for (const slot of slots) {
        await createInterviewSlot({
          date: slotDate,
          time_from: slot.time_from,
          time_to: slot.time_to,
          position,
          notes,
        });
      }

      setSlotDate("");
      setSlotTimeFrom("");
      setSlotTimeTo("");
      setPosition("");
      setNotes("");
      setShowCreateSlot(false);
      loadNotifications();
      alert(`${slots.length} slot(s) created successfully.`);
    } catch (error) {
      console.error(error);
      alert(error?.message || "Failed to create slot.");
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  return (
    <div className="page trainer-manage-interviews">
      <div className="page-header">
        <div className="page-header-top">
          <h2>Interview Notifications</h2>
          <button className="create-slot-btn" onClick={() => setShowCreateSlot(true)}>
            + Create Slot
          </button>
        </div>
        <p className="notifications-subtitle">Live updates from your booked interview slots</p>
      </div>

      {showCreateSlot && (
        <>
          <div className="trainer-slot-modal-overlay" onClick={() => setShowCreateSlot(false)}></div>
          <div className="trainer-slot-modal" onClick={(event) => event.stopPropagation()}>
            <h3>Create New Interview Slot</h3>

            <label>Date *</label>
            <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} />

            <label>Time From *</label>
            <input type="time" value={slotTimeFrom} onChange={(e) => setSlotTimeFrom(e.target.value)} />

            <label>Time To *</label>
            <input type="time" value={slotTimeTo} onChange={(e) => setSlotTimeTo(e.target.value)} />
            <p style={{ fontSize: "0.85rem", color: "#666", margin: "4px 0 12px 0" }}>
              30-minute slots will be auto-created
            </p>

            <label>Position *</label>
            <select value={position} onChange={(e) => setPosition(e.target.value)}>
              <option value="">Select Position</option>
              <option value="HR Interview">HR Interview</option>
              <option value="Technical Interview">Technical Interview</option>
              <option value="Domain-Specific Interview">Domain-Specific Interview</option>
            </select>

            <label>Notes</label>
            <textarea
              placeholder="Optional notes for this slot"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            ></textarea>

            <div className="trainer-slot-modal-actions">
              <button className="notifications-refresh-btn" onClick={handleCreateSlot}>
                Create Slot
              </button>
              <button className="slot-cancel-btn" onClick={() => setShowCreateSlot(false)}>
                Cancel
              </button>
            </div>
          </div>
        </>
      )}

      <div className="notifications-panel card">
        <div className="notifications-toolbar">
          <h3>Notifications</h3>
          <div className="notifications-toolbar-right">
            <span className="notifications-count">{notifications.length}</span>
            <button onClick={loadNotifications} className="notifications-refresh-btn">
              Refresh
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="notifications-empty">
            <p>No notifications yet</p>
            <span>When students book a slot, updates will appear here.</span>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((n) => (
              <article key={n.id} className="notification-item">
                <div className="notification-dot" aria-hidden="true"></div>
                <div className="notification-content">
                  <p className="message">{n.message}</p>
                  <time className="meta" dateTime={n.created_at}>
                    {formatTime(n.created_at)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageInterviews;
