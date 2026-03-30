import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getQuizzes, deleteQuiz, disableQuiz } from "../../api/adminQuizApi";
import "../../styles/ManageAssessments.css";
import GenerateQuestionsModal from "./GenerateQuestionsModal";
import ViewQuestionModal from "./ViewQuestionModal";
import AddQuestionModal from "./AddQuestionModal";

export default function ManageAssessments() {
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [showQuestions, setShowQuestions] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  const [companyFilter, setCompanyFilter] = useState("");
  const [examTypeFilter, setExamTypeFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [quizzes, setQuizzes] = useState([]);

  const navigate = useNavigate();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const data = await getQuizzes();
      setQuizzes(data || []);
    } catch (error) {
      console.error("Error fetching quizzes:", error);
    }
  };

  const filteredQuizzes = quizzes.filter((quiz) => {
    return (
      (companyFilter === "" || quiz.company === companyFilter) &&
      (examTypeFilter === "" || quiz.exam_type === examTypeFilter) &&
      (difficultyFilter === "" || quiz.difficulty === difficultyFilter)
    );
  });

  const companyOptions = Array.from(new Set(quizzes.map((q) => q.company).filter(Boolean))).sort();
  const examTypeOptions = Array.from(new Set(quizzes.map((q) => q.exam_type).filter(Boolean))).sort();
  const activeCount = quizzes.filter((quiz) => (quiz.status || "Active") === "Active").length;
  const difficultyCount = Array.from(new Set(quizzes.map((quiz) => quiz.difficulty).filter(Boolean))).length;

  const formatValue = (value, fallback = "-") => value || fallback;

  return (
    <div className="admin-container assessments-page">
      <section className="assessments-hero">
        <div>
          <p className="assessments-eyebrow">Admin Workspace</p>
          <h2 className="assessments-title">Manage Assessments</h2>
          <p className="assessments-subtitle">
            Filter quiz inventory, manage question banks, and control active assessments from one review surface.
          </p>
        </div>

        <div className="assessments-hero-stats" aria-label="Assessment overview">
          <div className="assessments-stat-card accent-sky">
            <span>Total Assessments</span>
            <strong>{quizzes.length}</strong>
          </div>
          <div className="assessments-stat-card accent-emerald">
            <span>Active</span>
            <strong>{activeCount}</strong>
          </div>
          <div className="assessments-stat-card accent-amber">
            <span>Difficulty Levels</span>
            <strong>{difficultyCount}</strong>
          </div>
        </div>
      </section>

      <div className="assessments-filter-panel">
        <div className="filters assessments-filters">
          <select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)}>
            <option value="">All Companies</option>
            {companyOptions.map((company) => (
              <option key={company} value={company}>{company}</option>
            ))}
          </select>

          <select value={examTypeFilter} onChange={(e) => setExamTypeFilter(e.target.value)}>
            <option value="">All Practice Types</option>
            {examTypeOptions.map((examType) => (
              <option key={examType} value={examType}>{examType}</option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
          >
            <option value="">All Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="assessment-actions assessments-toolbar-actions">
          <button
            type="button"
            className="create-quiz-btn assessments-primary-btn"
            onClick={() => navigate("/admin/create-quiz")}
          >
            + Create Quiz
          </button>

          <button className="ai-generate-btn assessments-secondary-btn" onClick={() => setShowGenerateModal(true)}>
            Generate AI Questions
          </button>

          <div className="assessments-toolbar-summary">
            Showing <strong>{filteredQuizzes.length}</strong> of <strong>{quizzes.length}</strong>
          </div>
        </div>
      </div>

      <div className="assessments-table-shell">
        <table className="admin-table assessments-table">
          <thead>
            <tr>
              <th>Company</th>
              <th>Practice Type</th>
              <th>Category</th>
              <th>Topic</th>
              <th>Difficulty</th>
              <th>Total Questions</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredQuizzes.length > 0 ? (
              filteredQuizzes.map((quiz) => (
                <tr key={quiz.id}>
                  <td>
                    <div className="assessment-company-cell">
                      <span className="assessment-company-mark">{formatValue(quiz.company).slice(0, 2).toUpperCase()}</span>
                      <span>{formatValue(quiz.company)}</span>
                    </div>
                  </td>
                  <td>{formatValue(quiz.exam_type)}</td>
                  <td>{formatValue(quiz.category)}</td>
                  <td>{formatValue(quiz.topic)}</td>
                  <td>
                    <span className="assessment-difficulty-badge">{formatValue(quiz.difficulty)}</span>
                  </td>
                  <td>{quiz.totalQuestions || "-"}</td>
                  <td>
                    <span className="assessment-status-badge">{quiz.status || "Active"}</span>
                  </td>

                  <td className="actions assessments-actions-cell">
                    <button
                      className="assessment-row-btn assessment-row-view"
                      onClick={() => {
                        setSelectedQuiz(quiz);
                        setShowQuestions(true);
                      }}
                    >
                      View
                    </button>

                    <button
                      className="assessment-row-btn assessment-row-add"
                      onClick={() => {
                        setSelectedQuiz(quiz);
                        setShowAddQuestion(true);
                      }}
                    >
                      Add Question
                    </button>

                    <button
                      className="assessment-row-btn assessment-row-disable"
                      onClick={async () => {
                        try {
                          await disableQuiz(quiz.id);
                          fetchQuizzes();
                        } catch (error) {
                          console.error("Disable error:", error);
                        }
                      }}
                    >
                      Disable
                    </button>

                    <button
                      className="assessment-row-btn assessment-row-delete"
                      onClick={async () => {
                        try {
                          await deleteQuiz(quiz.id);
                          fetchQuizzes();
                        } catch (error) {
                          console.error("Delete error:", error);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="assessments-empty-state">No quizzes found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showQuestions && selectedQuiz && (
        <ViewQuestionModal quiz={selectedQuiz} onClose={() => setShowQuestions(false)} />
      )}

      {showAddQuestion && selectedQuiz && (
        <AddQuestionModal
          quiz={selectedQuiz}
          onClose={() => setShowAddQuestion(false)}
          onAdded={fetchQuizzes}
        />
      )}

      {showGenerateModal && (
        <GenerateQuestionsModal
          onClose={() => setShowGenerateModal(false)}
          onGenerated={fetchQuizzes}
        />
      )}
    </div>
  );
}
