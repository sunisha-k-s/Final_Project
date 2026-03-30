import React, { useState, useEffect } from "react";
import "@/styles/QuizStyles.css";
import { useParams, useNavigate } from "react-router-dom";
import { fetchQuizById, submitQuizAnswers } from "../../../api/quizApi";

export default function QuizzAttempt() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(900); // 15 mins default
  const [startedAt, setStartedAt] = useState(new Date().toISOString());

  // QUIZ STATES
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState({});

  useEffect(() => {
    const loadQuiz = async () => {
      try {
        setLoading(true);
        const data = await fetchQuizById(id);
        setQuiz(data);
        setQuestions(data?.questions || []);
        setStartedAt(new Date().toISOString());
      } catch (err) {
        setError(err?.response?.data?.detail || "Failed to load quiz");
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [id]);

  // TIMER RUNNER
  useEffect(() => {
    if (loading || questions.length === 0) return;
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, loading, questions.length]);

  const q = questions[index];

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleNext = () => {
    if (index < questions.length - 1) setIndex(index + 1);
    else handleSubmit();
  };

  const handlePrev = () => {
    if (index > 0) setIndex(index - 1);
  };

  const handleSubmit = async () => {
    try {
      const answers = questions.map((item) => ({
        question_id: item.question_id,
        selected_answer: selected[item.question_id] || "",
      }));

      const totalTimeSec = 900 - timeLeft;
      const result = await submitQuizAnswers(id, answers, startedAt, totalTimeSec);

      navigate("/student/quiz/result", {
        state: {
          result,
          quizTitle: `${quiz?.company || "Assessment"} - ${quiz?.topic || "Quiz"}`,
        },
      });
    } catch (err) {
      alert(err?.response?.data?.detail || "Failed to submit quiz");
    }
  };

  if (loading) return <div className="quiz-attempt"><p>Loading quiz...</p></div>;
  if (error) return <div className="quiz-attempt"><p style={{ color: "#dc2626" }}>{error}</p></div>;
  if (!q) return <div className="quiz-attempt"><p>No questions found.</p></div>;

  return (
    <div className="quiz-attempt">

      {/* TIMER */}
      <div
        style={{
          background: "#ffffff",
          color: timeLeft <= 60 ? "red" : "#4f46e5",
          fontWeight: "700",
          fontSize: "20px",
          padding: "12px",
          borderRadius: "8px",
          textAlign: "center",
          marginBottom: "20px",
          width: "220px",
          marginLeft: "auto",
          marginRight: "auto",
          boxShadow: "0 3px 8px rgba(0,0,0,0.1)"
        }}
      >
        ⏳ Time Left: {formatTime(timeLeft)}
      </div>

      <div className="quiz-header">
        <p>Question {index + 1} of {questions.length}</p>

        {/* Difficulty Badge */}
        <span
          className="difficulty-badge"
          style={{
            background:
              q.difficulty === "Easy"
                ? "#22c55e"
                : q.difficulty === "Medium"
                ? "#f59e0b"
                : "#ef4444",
            color: "white",
            padding: "6px 14px",
            borderRadius: "20px",
            fontSize: "14px"
          }}
        >
          {quiz?.difficulty || "Mixed"}
        </span>
      </div>

      <div className="question-box">{q.question}</div>

      <div className="options-list">
        {(q.options || []).map((opt, i) => (
          <div
            key={i}
            className={`option-card ${selected[q.question_id] === opt ? "selected" : ""}`}
            onClick={() => setSelected({ ...selected, [q.question_id]: opt })}
          >
            {opt}
          </div>
        ))}
      </div>

      <div className="attempt-nav">
        <button disabled={index === 0} onClick={handlePrev}>Previous</button>

        <button onClick={handleNext}>
          {index === questions.length - 1 ? "Submit Quiz" : "Next"}
        </button>
      </div>
    </div>
  );
}
