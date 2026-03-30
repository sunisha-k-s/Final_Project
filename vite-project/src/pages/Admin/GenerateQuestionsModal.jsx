import React, { useEffect, useMemo, useState } from "react";
import {
  generateAIQuestions,
  getQuizzes,
} from "../../api/adminQuizApi";
import "../../styles/ManageAssessments.css";

export default function GenerateQuestionsModal({ onClose, onGenerated }) {
  const [company, setCompany] = useState("");
  const [examType, setExamType] = useState("Aptitude");
  const [category, setCategory] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [count, setCount] = useState(5);
  const [quizMeta, setQuizMeta] = useState([]);

  const track = useMemo(() => {
    const row = quizMeta.find((item) => item.company === company && item.track);
    return row?.track || "Software Engineer";
  }, [company, quizMeta]);

  const companies = useMemo(
    () => Array.from(new Set(quizMeta.map((item) => item.company).filter(Boolean))).sort(),
    [quizMeta]
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          quizMeta
            .filter((item) => item.company === company && item.exam_type === examType)
            .map((item) => item.category)
            .filter(Boolean)
        )
      ).sort(),
    [quizMeta, company, examType]
  );

  const topics = useMemo(
    () =>
      Array.from(
        new Set(
          quizMeta
            .filter(
              (item) =>
                item.company === company &&
                item.exam_type === examType &&
                item.category === category
            )
            .map((item) => item.topic)
            .filter(Boolean)
        )
      ).sort(),
    [quizMeta, company, examType, category]
  );

  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const data = await getQuizzes();
        const normalized = Array.isArray(data) ? data : [];
        setQuizMeta(normalized);

        if (normalized[0]?.company) {
          setCompany(normalized[0].company);
        }
      } catch (error) {
        console.error("Failed to load assessment metadata", error);
      }
    };

    loadMetadata();
  }, []);

  useEffect(() => {
    if (!categories.includes(category)) {
      setCategory(categories[0] || "");
    }
  }, [categories, category]);

  useEffect(() => {
    if (!topics.includes(topic)) {
      setTopic(topics[0] || "");
    }
  }, [topics, topic]);

  const handleGenerate = async () => {
    if (!difficulty || !company || !examType || !category || !topic) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const data = {
        company,
        track,
        exam_type: examType,
        category,
        topic,
        difficulty,
        count: Number(count),
      };

      await generateAIQuestions(data);
      alert("AI Questions Generated Successfully");
      if (onGenerated) onGenerated();
      onClose();
    } catch (error) {
      console.error("Error generating questions:", error);
      alert("Failed to generate questions");
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>Generate AI Questions</h3>

        <label>Company</label>
        <select onChange={(e) => setCompany(e.target.value)} value={company}>
          {companies.length === 0 ? <option value="">No companies found</option> : null}
          {companies.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <label>Practice Test Type</label>
        <select onChange={(e) => setExamType(e.target.value)} value={examType}>
          <option value="Aptitude">Aptitude</option>
          <option value="Logical Reasoning">Logical Reasoning</option>
          <option value="Verbal">Verbal</option>
          <option value="Technical">Technical</option>
        </select>

        <label>Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          disabled={categories.length === 0}
        >
          {categories.length === 0 ? <option value="">No categories available</option> : null}
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <label>Topic</label>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={topics.length === 0}
        >
          {topics.length === 0 ? <option value="">No topics available</option> : null}
          {topics.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>

        <label>Difficulty</label>
        <select onChange={(e) => setDifficulty(e.target.value)} value={difficulty}>
          <option value="">Select Difficulty</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <label>No. of Questions</label>
        <input
          type="number"
          value={count}
          min="1"
          onChange={(e) => setCount(e.target.value)}
        />

        <div className="modal-actions">
          <button onClick={handleGenerate}>Generate</button>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
