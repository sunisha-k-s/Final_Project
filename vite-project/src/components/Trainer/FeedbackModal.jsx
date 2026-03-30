import React, { useState } from "react";

const FeedbackModal = ({ interviewId, onClose, onSubmit }) => {
  const [score, setScore] = useState(75);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    try {
      setSaving(true);
      setError("");
      await onSubmit(interviewId, { score: Number(score), feedback });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to submit feedback");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="feedback-overlay">
      <div className="feedback-modal">
        <h3>Submit Feedback</h3>

        <label>Score (0 - 100)</label>
        <input
          type="number"
          min="0"
          max="100"
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />

        <label>Feedback</label>
        <textarea
          placeholder="Write interview feedback..."
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />

        {error ? <p className="error-text">{error}</p> : null}

        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackModal;
