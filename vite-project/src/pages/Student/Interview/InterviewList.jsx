import React, { useEffect, useState } from "react";
import {
  getAvailableSlots,
  bookSlot,
  getMyInterviews,
} from "../../../api/interviewApi";
import InterviewCard from "../../../components/Student/Interview/InterviewCard";
import InterviewEmpty from "../../../components/Student/Interview/InterviewEmpty";
import "../../../styles/interview.css";

const InterviewList = () => {
  const [activeTab, setActiveTab] = useState("booked");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [bookedInterviews, setBookedInterviews] = useState([]);
  const [loading, setLoading] = useState(false);

  const formatTime = (t) => (t ? t.split(".")[0] : "");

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

  const loadData = async () => {
    try {
      const [available, booked] = await Promise.all([
        getAvailableSlots(),
        getMyInterviews(),
      ]);

      const uniqueBooked = Array.from(new Map((booked || []).map((i) => [i.id, i])).values());

      setAvailableSlots(available || []);
      setBookedInterviews(uniqueBooked);
    } catch (err) {
      console.error("Failed to load interviews", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      loadData();
    }, 10000);

    return () => clearInterval(intervalId);
  }, []);

  const handleBook = async (id) => {
    setLoading(true);
    try {
      await bookSlot(id);
      await loadData();
      setActiveTab("booked");
    } catch (err) {
      alert("Failed to book interview");
    } finally {
      setLoading(false);
    }
  };

  const isFutureSlot = (date, time) => {
    const slotDateTime = new Date(`${date}T${time}`);
    return slotDateTime > new Date();
  };

  const upcomingBooked = bookedInterviews.filter((i) => isFutureSlot(i.date, i.time));
  const upcomingAvailable = availableSlots.filter((slot) => isFutureSlot(slot.date, slot.time));

  return (
    <div className="page-container">
      <h2>Mock Interviews</h2>

      <div className="interview-tabs">
        <button
          className={activeTab === "booked" ? "active" : ""}
          onClick={() => setActiveTab("booked")}
        >
          My Interviews
        </button>
        <button
          className={activeTab === "available" ? "active" : ""}
          onClick={() => setActiveTab("available")}
        >
          Available Slots
        </button>
        <button onClick={loadData} className="secondary-btn" style={{ marginLeft: "auto" }}>
          Refresh
        </button>
      </div>

      {activeTab === "booked" && (
        <>
          {upcomingBooked.length === 0 ? (
            <InterviewEmpty type="upcoming" />
          ) : (
            <div className="card-grid">
              {upcomingBooked.map((i) => (
                <InterviewCard
                  key={i.id}
                  interview={{
                    id: i.id,
                    title: i.position || "Mock Interview",
                    trainerName: i.trainer_name,
                    date: i.date,
                    time: i.time,
                    dateTime: i.date && i.time ? new Date(`${i.date}T${i.time}`).toISOString() : null,
                    meetLink: i.join_link,
                    status: i.status,
                  }}
                  type="upcoming"
                />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "available" && (
        <>
          {upcomingAvailable.length === 0 ? (
            <InterviewEmpty type="past" />
          ) : (
            <div className="card-grid">
              {upcomingAvailable.map((slot) => (
                <div key={slot.id} className="interview-card">
                  <h3>{slot.position || "Interview Slot"}</h3>
                  <p><b>Date:</b> {slot.date}</p>
                  <p><b>Time:</b> {slot.time_from && slot.time_to ? formatTimeRange(slot.time_from, slot.time_to) : formatTime(slot.time)}</p>
                  <p><b>Trainer:</b> {slot.trainer_name || "Assigned Trainer"}</p>

                  <button
                    className="primary-btn"
                    disabled={loading}
                    onClick={() => handleBook(slot.id)}
                  >
                    {loading ? "Booking..." : "Book Slot"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default InterviewList;
