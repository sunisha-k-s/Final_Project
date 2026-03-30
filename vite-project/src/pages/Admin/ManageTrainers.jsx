import React, { useEffect, useState } from "react";
import "../../styles/AdminDashboard.css";
import {
  getPendingTrainers,
  getApprovedTrainers,
  approveTrainer,
  rejectTrainer,
  disableTrainer,
} from "../../api/adminApi";

const ManageTrainers = () => {
  const [tab, setTab] = useState("pending");
  const [pendingTrainers, setPendingTrainers] = useState([]);
  const [approvedTrainers, setApprovedTrainers] = useState([]);

  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchTrainers();
  }, []);

  const fetchTrainers = async () => {
    try {
      const pending = await getPendingTrainers();
      const approved = await getApprovedTrainers();

      setPendingTrainers(Array.isArray(pending) ? pending : pending?.data || []);
      setApprovedTrainers(Array.isArray(approved) ? approved : approved?.data || []);
    } catch (err) {
      console.error("Error fetching trainers", err);
    }
  };

  const handleApprove = async (id) => {
    await approveTrainer(id);
    fetchTrainers();
  };

  const handleReject = async (id) => {
    await rejectTrainer(id);
    fetchTrainers();
  };

  const handleDisable = async (id) => {
    await disableTrainer(id);
    fetchTrainers();
  };

  const handleView = (trainer) => {
    setSelectedTrainer(trainer);
    setShowModal(true);
  };

  const trainers = tab === "pending" ? pendingTrainers : approvedTrainers;
  const totalTrainers = pendingTrainers.length + approvedTrainers.length;

  const getInitials = (name) =>
    (name || "Trainer")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");

  const getStatus = (trainer) => {
    if (tab === "approved" || trainer?.is_approved) {
      return "Approved";
    }
    return trainer?.status || "Pending";
  };

  const getExpertise = (trainer) =>
    trainer?.trainer_details?.expertise || trainer?.expertise || "Not provided";

  return (
    <div className="manage-trainers-container trainers-page">
      <section className="trainers-hero">
        <div>
          <p className="trainers-eyebrow">Admin Workspace</p>
          <h2 className="trainers-title">Manage Trainers</h2>
          <p className="trainers-subtitle">
            Review pending approvals, track active mentors, and inspect trainer records from one screen.
          </p>
        </div>

        <div className="trainers-hero-stats" aria-label="Trainer overview">
          <div className="trainers-stat-card accent-orange">
            <span>Total Trainers</span>
            <strong>{totalTrainers}</strong>
          </div>
          <div className="trainers-stat-card accent-amber">
            <span>Pending</span>
            <strong>{pendingTrainers.length}</strong>
          </div>
          <div className="trainers-stat-card accent-green">
            <span>Approved</span>
            <strong>{approvedTrainers.length}</strong>
          </div>
        </div>
      </section>

      <div className="trainers-toolbar">
        <div className="trainer-tabs trainers-tabs-panel">
          <button
            className={`trainer-tab-btn ${tab === "pending" ? "is-active" : ""}`}
            onClick={() => setTab("pending")}
          >
            Pending Approval
          </button>

          <button
            className={`trainer-tab-btn ${tab === "approved" ? "is-active" : ""}`}
            onClick={() => setTab("approved")}
          >
            Approved Trainers
          </button>
        </div>

        <div className="trainers-toolbar-summary">
          Showing <strong>{trainers.length}</strong> {tab === "pending" ? "pending" : "approved"} trainer{trainers.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="table-wrapper trainers-table-shell">
        <table className="trainers-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Expertise</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {trainers.length === 0 && (
              <tr>
                <td colSpan="5" className="trainers-empty-state">
                  No trainers found
                </td>
              </tr>
            )}

            {trainers.map((trainer) => (
              <tr key={trainer.id}>
                <td>
                  <div className="trainer-identity">
                    <div className="trainer-avatar">{getInitials(trainer.name)}</div>
                    <div>
                      <div className="trainer-name-cell">{trainer.name}</div>
                      <div className="trainer-meta-cell">ID #{trainer.id}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="trainer-email-cell">{trainer.email}</span>
                </td>

                <td>{getExpertise(trainer)}</td>

                <td>
                  <span className={getStatus(trainer) === "Approved" ? "status-approved trainer-status-badge" : "status-pending trainer-status-badge"}>
                    {getStatus(trainer)}
                  </span>
                </td>

                <td className="trainer-actions-cell">
                  <button className="trainer-action-btn trainer-action-view" onClick={() => handleView(trainer)}>
                    View
                  </button>

                  {tab === "pending" && (
                    <>
                      <button
                        className="trainer-action-btn trainer-action-approve"
                        onClick={() => handleApprove(trainer.id)}
                      >
                        Approve
                      </button>

                      <button
                        className="trainer-action-btn trainer-action-reject"
                        onClick={() => handleReject(trainer.id)}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {tab === "approved" && (
                    <button
                      className="trainer-action-btn trainer-action-disable"
                      onClick={() => handleDisable(trainer.id)}
                    >
                      Disable
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && selectedTrainer && (
        <div className="trainer-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="trainer-modal-box" onClick={(event) => event.stopPropagation()}>
            <div className="trainer-modal-header">
              <div className="trainer-modal-identity">
                <div className="trainer-modal-avatar">{getInitials(selectedTrainer.name)}</div>
                <div>
                  <p className="trainer-modal-kicker">Trainer Profile</p>
                  <h3>{selectedTrainer.name}</h3>
                  <p>{selectedTrainer.email}</p>
                </div>
              </div>

              <button className="trainer-modal-close" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>

            <div className="trainer-modal-metrics">
              <div className="trainer-metric-card">
                <span>Status</span>
                <strong>{getStatus(selectedTrainer)}</strong>
              </div>
              <div className="trainer-metric-card">
                <span>Expertise</span>
                <strong>{getExpertise(selectedTrainer)}</strong>
              </div>
            </div>

            <div className="trainer-modal-details">
              <div className="trainer-detail-panel">
                <h4>Contact</h4>
                <div className="trainer-detail-list">
                  <p>
                    <span>Name</span>
                    <strong>{selectedTrainer.name}</strong>
                  </p>
                  <p>
                    <span>Email</span>
                    <strong>{selectedTrainer.email}</strong>
                  </p>
                </div>
              </div>

              <div className="trainer-detail-panel">
                <h4>Approval Summary</h4>
                <div className="trainer-detail-list">
                  <p>
                    <span>Current Status</span>
                    <strong>{getStatus(selectedTrainer)}</strong>
                  </p>
                  <p>
                    <span>Specialization</span>
                    <strong>{getExpertise(selectedTrainer)}</strong>
                  </p>
                </div>
              </div>
            </div>

            <button className="trainer-modal-footer-close" onClick={() => setShowModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageTrainers;
