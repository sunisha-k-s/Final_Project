import React, { useEffect, useMemo, useState } from "react";
import "@/styles/QuizStyles.css";
import { useNavigate } from "react-router-dom";
import { fetchQuizzes } from "../../../api/quizApi";

export default function QuizList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [quizzes, setQuizzes] = useState([]);
  const [selectedExamType, setSelectedExamType] = useState("all");
  const [selectedCompany, setSelectedCompany] = useState("all");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchQuizzes({ limit: 100 });
        setQuizzes(data?.quizzes || []);
      } catch (err) {
        setError(err?.response?.data?.detail || "Failed to load assessments");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const filteredQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase();

    return quizzes.filter((quiz) => {
      if (selectedExamType !== "all" && (quiz.exam_type || "") !== selectedExamType) {
        return false;
      }

      if (selectedCompany !== "all" && (quiz.company || "") !== selectedCompany) {
        return false;
      }

      if (!q) return true;

      const hay = `${quiz.company} ${quiz.track} ${quiz.category} ${quiz.topic} ${quiz.difficulty}`.toLowerCase();
      return hay.includes(q);
    });
  }, [quizzes, search, selectedExamType, selectedCompany]);

  const practiceTests = useMemo(() => {
    const fixedOrder = ["Aptitude", "Logical Reasoning", "Verbal", "Technical"];
    const fromData = Array.from(new Set(quizzes.map((q) => q.exam_type).filter(Boolean)));
    const ordered = fixedOrder.filter((item) => fromData.includes(item));
    const extras = fromData.filter((item) => !fixedOrder.includes(item));
    return [...ordered, ...extras];
  }, [quizzes]);

  const companies = useMemo(() => {
    const priority = ["TCS", "Infosys", "Wipro", "Cognizant", "Accenture", "Capgemini"];
    const fromData = Array.from(new Set(quizzes.map((q) => q.company).filter(Boolean)));
    const ordered = priority.filter((item) => fromData.includes(item));
    const extras = fromData.filter((item) => !priority.includes(item)).sort();
    return [...ordered, ...extras];
  }, [quizzes]);

  return (
    <div className="quiz-page">
      <h1 className="quiz-title">Assessments</h1>
      <p className="quiz-subtitle">Choose from practice tests or company-wise assessments</p>

      <div className="assessment-structure-card">
        <h3 className="assessment-structure-title">Assessment Module</h3>

        <div className="assessment-section-block">
          <p className="assessment-section-title">1. Practice Tests</p>
          <div className="assessment-chip-row">
            <button
              className={`assessment-chip ${selectedExamType === "all" ? "active" : ""}`}
              onClick={() => setSelectedExamType("all")}
            >
              All
            </button>

            {practiceTests.map((testName) => (
              <button
                key={testName}
                className={`assessment-chip ${selectedExamType === testName ? "active" : ""}`}
                onClick={() => setSelectedExamType(testName)}
              >
                {testName}
              </button>
            ))}
          </div>
        </div>

        <div className="assessment-section-block">
          <p className="assessment-section-title">2. Company Assessments</p>
          <div className="assessment-chip-row">
            <button
              className={`assessment-chip ${selectedCompany === "all" ? "active" : ""}`}
              onClick={() => setSelectedCompany("all")}
            >
              All
            </button>

            {companies.map((companyName) => (
              <button
                key={companyName}
                className={`assessment-chip ${selectedCompany === companyName ? "active" : ""}`}
                onClick={() => setSelectedCompany(companyName)}
              >
                {companyName}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="assessment-search-wrap">
        <input
          className="assessment-search"
          placeholder="Search by company, category, topic..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? <p className="assessment-info-text">Loading assessments...</p> : null}
      {error ? <p className="assessment-error-text">{error}</p> : null}

      <h2 className="assessment-list-heading">Available Assessments</h2>

      <div className="topics-grid">
        {!loading && filteredQuizzes.length === 0 ? (
          <p className="assessment-info-text" style={{ gridColumn: "1 / -1" }}>No assessments found.</p>
        ) : null}

        {filteredQuizzes.map((q) => (
          <div className="topic-card" key={q.quiz_id}>
            <h3>{q.company} - {q.topic}</h3>
            <p>{q.category} | {q.exam_type} | {q.difficulty}</p>

            <span className="topic-badge">{q.total_questions} questions</span>

            <button
              className="start-btn"
              onClick={() => navigate(`/student/quiz/${q.quiz_id}`)}
            >
              Start Quiz
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
