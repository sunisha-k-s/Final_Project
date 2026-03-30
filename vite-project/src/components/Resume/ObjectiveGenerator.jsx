import React, { useState, useEffect } from 'react';
import './ObjectiveGenerator.css';

const ObjectiveGenerator = ({ jobTitle, skills = [], achievements = [], onSelectObjective }) => {
  const [objectives, setObjectives] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [inputSkills, setInputSkills] = useState('');
  const [processedSkills, setProcessedSkills] = useState([]);

  // Update processed skills when skills prop changes
  useEffect(() => {
    const skillList = Array.isArray(skills) 
      ? skills.filter(s => s && s.trim())
      : skills ? skills.split(',').map(s => s.trim()).filter(s => s) : [];
    setProcessedSkills(skillList);
    // Clear objectives when skills change to force regeneration
    setObjectives([]);
    setSelectedId(null);
  }, [skills]);

  const handleAddSkill = () => {
    if (inputSkills.trim()) {
      const newSkills = inputSkills.split(',').map(s => s.trim()).filter(s => s);
      setProcessedSkills([...processedSkills, ...newSkills]);
      setInputSkills('');
      setObjectives([]); // Clear objectives when skills are added
    }
  };

  const removeSkill = (skillToRemove) => {
    setProcessedSkills(processedSkills.filter(s => s !== skillToRemove));
    setObjectives([]); // Clear objectives when skills are removed
  };

  const generateObjectives = async () => {
    if (!jobTitle.trim()) {
      setError('Please enter a job title');
      return;
    }

    if (processedSkills.length === 0) {
      setError('Please add at least one skill to generate unique objectives');
      return;
    }

    setLoading(true);
    setError('');
    setObjectives([]);

    try {
      console.log('Sending to API:', {
        job_title: jobTitle,
        technical_skills: processedSkills,
        achievements: Array.isArray(achievements) ? achievements : []
      });

      const response = await fetch(
        'http://localhost:8000/resume/generate-objectives',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            job_title: jobTitle,
            student_data: {
              technical_skills: processedSkills,
              achievements: Array.isArray(achievements) ? achievements : achievements.split(',').map(a => a.trim()).filter(a => a)
            }
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to generate objectives');
      }

      const data = await response.json();
      console.log('API Response:', data);
      
      if (data.success && data.objectives) {
        setObjectives(data.objectives);
      } else {
        setError(data.message || 'Failed to generate objectives');
      }
    } catch (err) {
      console.error('Objective generation error:', err);
      setError(err.message || 'Error generating objectives');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (objective) => {
    setSelectedId(objective.id);
    if (onSelectObjective) {
      onSelectObjective(objective.text);
    }
  };

  return (
    <div className="objective-generator">
      <div className="generator-header">
        <h3>🎯 AI Career Objective Generator</h3>
        <p>Generate unique career objectives tailored to your target job role and skills</p>
      </div>

      <div className="generator-input-section">
        <div className="input-info">
          <div className="info-box">
            <strong>Job Title:</strong>
            <span>{jobTitle || '❌ Not specified'}</span>
          </div>
        </div>

        {/* Skills Input Section */}
        <div className="skills-section">
          <label>Your Technical Skills:</label>
          <div className="skills-input-group">
            <input
              type="text"
              value={inputSkills}
              onChange={(e) => setInputSkills(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
              placeholder="e.g., Python, React, AWS (comma separated)"
              className="skills-input"
            />
            <button onClick={handleAddSkill} className="add-skill-btn">
              + Add
            </button>
          </div>

          {processedSkills.length > 0 ? (
            <div className="skills-display">
              {processedSkills.map((skill, idx) => (
                <span key={idx} className="skill-badge">
                  {skill}
                  <button 
                    className="remove-skill"
                    onClick={() => removeSkill(skill)}
                    title="Remove skill"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <div className="no-skills-message">
              ⚠️ Add your skills above to generate unique objectives
            </div>
          )}
        </div>

        <button 
          onClick={generateObjectives} 
          disabled={loading || !jobTitle.trim() || processedSkills.length === 0}
          className="generate-btn"
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Generating...
            </>
          ) : (
            <>✨ Generate Unique Objectives</>
          )}
        </button>

        {error && <div className="error-message">{error}</div>}
      </div>

      {objectives.length > 0 && (
        <div className="objectives-list">
          <h4>Select an objective:</h4>
          <div className="objectives-grid">
            {objectives.map((objective) => (
              <div
                key={objective.id}
                className={`objective-card ${selectedId === objective.id ? 'selected' : ''}`}
                onClick={() => handleSelect(objective)}
              >
                <div className="objective-badge">{objective.id}</div>
                <div className="objective-text">{objective.text}</div>
                <div className="objective-action">
                  {selectedId === objective.id ? (
                    <span className="check-mark">✓ Selected</span>
                  ) : (
                    <span className="select-text">Click to select</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {objectives.length === 0 && !loading && (
        <div className="no-objectives">
          <p>💡 Enter your job title and skills above, then click "Generate Unique Objectives" to see AI-powered suggestions tailored to your profile</p>
        </div>
      )}
    </div>
  );
};

export default ObjectiveGenerator;