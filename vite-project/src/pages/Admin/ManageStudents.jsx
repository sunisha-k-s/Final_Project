import { useEffect, useState } from "react";
import axios from "../../api/axiosConfig";
import "../../styles/AdminDashboard.css";

function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const limit = 10;

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/admin/students?page=${page}&limit=${limit}`);
      setStudents(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error("Error fetching students:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [page]);

  const disableStudent = async (id) => {
    try {
      await axios.put(`/admin/students/${id}/disable`, {});
      fetchStudents();
    } catch (error) {
      console.error("Disable failed:", error);
    }
  };

  const deleteStudent = async (id) => {
    try {
      await axios.delete(`/admin/students/${id}`);
      fetchStudents();
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const openModal = async (id) => {
    try {
      const res = await axios.get(`/admin/students/${id}`);
      setSelectedStudent(res.data);
    } catch (error) {
      console.error("Error fetching details:", error);
    }
  };

  const closeModal = () => {
    setSelectedStudent(null);
  };

  const getCgpa = (student) => {
    const value = student?.cgpa ?? student?.academic_details?.cgpa;
    return value ?? "-";
  };

  const getInitials = (name) =>
    (name || "Student")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");

  const formatScore = (value) => {
    if (value === null || value === undefined || value === "") return "-";
    return Number(value) % 1 === 0 ? String(Number(value)) : Number(value).toFixed(1);
  };

  const formatQuizScores = (scores) => {
    if (!Array.isArray(scores) || scores.length === 0) return "No quiz history";
    return scores.join(", ");
  };

  const filtered = students
    .filter((s) => (s.name || "").toLowerCase().includes(search.toLowerCase()))
    .filter((s) => (filter === "all" ? true : s.status === filter));

  const activeStudents = students.filter((student) => student.status === "Active").length;
  const disabledStudents = students.filter((student) => student.status === "Disabled").length;

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="manage-container students-page">
      <section className="students-hero">
        <div>
          <p className="students-eyebrow">Admin Workspace</p>
          <h2 className="students-title">Manage Students</h2>
          <p className="students-subtitle">
            Review performance signals, search quickly, and inspect student records without leaving the table.
          </p>
        </div>

        <div className="students-hero-stats" aria-label="Student overview">
          <div className="students-stat-card accent-blue">
            <span>Total Students</span>
            <strong>{total}</strong>
          </div>
          <div className="students-stat-card accent-green">
            <span>Active</span>
            <strong>{activeStudents}</strong>
          </div>
          <div className="students-stat-card accent-amber">
            <span>Disabled</span>
            <strong>{disabledStudents}</strong>
          </div>
        </div>
      </section>

      <div className="students-toolbar">
        <div className="students-search-wrap">
          <input
            className="students-search-input"
            type="text"
            placeholder="Search by student name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="students-toolbar-actions">
          <select
            className="students-filter-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Disabled">Disabled</option>
          </select>

          <div className="students-toolbar-summary">
            Showing <strong>{filtered.length}</strong> of <strong>{total}</strong>
          </div>
        </div>
      </div>

      <div className="table-wrapper students-table-shell">
        {loading ? (
          <div className="students-empty-state">Loading students...</div>
        ) : (
          <table className="student-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>CGPA</th>
                <th>Resume</th>
                <th>Quiz Avg</th>
                <th>Interviews</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="no-data">
                    No students found
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="student-identity">
                        <div className="student-avatar">{getInitials(student.name)}</div>
                        <div>
                          <div className="student-name-cell">{student.name}</div>
                          <div className="student-meta-cell">ID #{student.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="student-email-cell">{student.email}</span>
                    </td>
                    <td>{formatScore(getCgpa(student))}</td>
                    <td>{formatScore(student.resume_score)}</td>
                    <td>{formatScore(student.quiz_avg)}</td>
                    <td>{student.interviews ?? "-"}</td>

                    <td>
                      <span
                        className={
                          student.status === "Active" ? "badge active" : "badge disabled"
                        }
                      >
                        {student.status}
                      </span>
                    </td>

                    <td className="actions">
                      <button
                        className="students-action-btn students-action-view"
                        onClick={() => openModal(student.id)}
                      >
                        View
                      </button>

                      <button
                        className="students-action-btn students-action-disable"
                        onClick={() => disableStudent(student.id)}
                      >
                        Disable
                      </button>

                      <button
                        className="students-action-btn students-action-delete"
                        onClick={() => deleteStudent(student.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="pagination students-pagination">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Prev
        </button>

        <span className="students-pagination-status">
          Page {page} of {totalPages}
        </span>

        <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          Next
        </button>
      </div>

      {selectedStudent && (
        <div className="student-modal-overlay" onClick={closeModal}>
          <div className="student-modal" onClick={(event) => event.stopPropagation()}>
            <div className="student-modal-header">
              <div className="student-modal-identity">
                <div className="student-modal-avatar">{getInitials(selectedStudent.name)}</div>
                <div>
                  <p className="student-modal-kicker">Student Details</p>
                  <h3>{selectedStudent.name}</h3>
                  <p>{selectedStudent.email}</p>
                </div>
              </div>

              <button className="student-modal-close" onClick={closeModal}>
                Close
              </button>
            </div>

            <div className="student-modal-metrics">
              <div className="student-metric-card">
                <span>CGPA</span>
                <strong>{formatScore(getCgpa(selectedStudent))}</strong>
              </div>
              <div className="student-metric-card">
                <span>Resume Score</span>
                <strong>{formatScore(selectedStudent.resume_score)}</strong>
              </div>
              <div className="student-metric-card">
                <span>Interviews</span>
                <strong>{selectedStudent.interviews ?? 0}</strong>
              </div>
            </div>

            <div className="student-modal-grid">
              <section className="student-detail-panel">
                <h4>Academic Profile</h4>
                <div className="student-detail-list">
                  <p>
                    <span>University</span>
                    <strong>{selectedStudent.university || "-"}</strong>
                  </p>
                  <p>
                    <span>College</span>
                    <strong>{selectedStudent.college || "-"}</strong>
                  </p>
                  <p>
                    <span>Course</span>
                    <strong>{selectedStudent.course || "-"}</strong>
                  </p>
                  <p>
                    <span>Branch</span>
                    <strong>{selectedStudent.branch || "-"}</strong>
                  </p>
                  <p>
                    <span>KTU ID</span>
                    <strong>{selectedStudent.ktu_id || "-"}</strong>
                  </p>
                  <p>
                    <span>Current Year</span>
                    <strong>{selectedStudent.current_year || "-"}</strong>
                  </p>
                  <p>
                    <span>Graduation Year</span>
                    <strong>{selectedStudent.graduation_year || "-"}</strong>
                  </p>
                </div>
              </section>

              <section className="student-detail-panel">
                <h4>Contact & Skills</h4>
                <div className="student-detail-list">
                  <p>
                    <span>Phone</span>
                    <strong>{selectedStudent.phone || "-"}</strong>
                  </p>
                  <p>
                    <span>Skills</span>
                    <strong>
                      {Array.isArray(selectedStudent.skills) && selectedStudent.skills.length > 0
                        ? selectedStudent.skills.join(", ")
                        : "-"}
                    </strong>
                  </p>
                </div>
              </section>

              <section className="student-detail-panel">
                <h4>Assessment Snapshot</h4>
                <div className="student-detail-list">
                  <p>
                    <span>Quiz Scores</span>
                    <strong>{formatQuizScores(selectedStudent.quiz_scores)}</strong>
                  </p>
                  <p>
                    <span>Resume Score</span>
                    <strong>{formatScore(selectedStudent.resume_score)}</strong>
                  </p>
                  <p>
                    <span>Total Interviews</span>
                    <strong>{selectedStudent.interviews ?? 0}</strong>
                  </p>
                </div>
              </section>

              <section className="student-detail-panel">
                <h4>Account Status</h4>
                <div className="student-detail-list">
                  <p>
                    <span>Status</span>
                    <strong>
                      <span className={selectedStudent.status === "Active" ? "badge-inline active" : "badge-inline disabled"}>
                        {selectedStudent.status || "Active"}
                      </span>
                    </strong>
                  </p>
                  <p>
                    <span>Student ID</span>
                    <strong>#{selectedStudent.id}</strong>
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageStudents;
