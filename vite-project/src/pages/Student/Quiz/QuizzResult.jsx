import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "@/styles/QuizStyles.css";

export default function QuizzResult() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const result = state?.result || {};
  const score = result?.score ?? state?.score ?? 0;
  const total = result?.total ?? state?.total ?? 0;
  const percentage = result?.percentage ?? (total > 0 ? (score / total) * 100 : 0);
  const quizTitle = state?.quizTitle || "Assessment";
  const timeSec = result?.total_time_seconds;

  const formatTime = (sec) => {
    if (!sec && sec !== 0) return "-";
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="quiz-result">
      <h2>Quiz Completed</h2>
      <p>{quizTitle}</p>

      <div className="result-card">
        <h3>Your Score</h3>
        <h1>{score} / {total}</h1>
        <p>{Number(percentage || 0).toFixed(2)}% Accuracy</p>
        <p>Time Taken: {formatTime(timeSec)}</p>
      </div>

      <button className="back-btn" onClick={() => navigate("/student/quiz")}>
        Back to Quizzes
      </button>
    </div>
  );
}
