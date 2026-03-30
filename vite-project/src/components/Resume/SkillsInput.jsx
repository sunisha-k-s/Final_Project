import React, { useState, useRef, useEffect } from 'react';
import {
  searchSkills,
  expandAbbreviations,
  categorizeSkills,
  SKILLS_DATABASE,
  getAllCategories
} from '../../utils/skillsDatabase';
import './SkillsInput.css';

const SkillsInput = ({ value = {}, onChange, errors = {} }) => {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const suggestionsRef = useRef(null);

  // Normalize value to handle both object and string formats
  const skills = React.useMemo(() => {
    if (typeof value === 'string') {
      return value.split(',').map(s => s.trim()).filter(s => s);
    }
    return value || {};
  }, [value]);

  // Handle input change with search
  const handleInputChange = (e) => {
    const query = e.target.value;
    setInput(query);

    if (query.trim()) {
      // First try exact search, then try abbreviation expansion
      let results = searchSkills(query);
      if (results.length === 0) {
        results = expandAbbreviations(query);
      }
      setSuggestions(results);
      setShowSuggestions(results.length > 0 || query.trim().length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Add skill from suggestion
  const addSkill = (skill) => {
    if (typeof skills === 'string') {
      // Handle string format
      const skillsArray = skills.split(',').map(s => s.trim()).filter(s => s);
      if (!skillsArray.includes(skill)) {
        skillsArray.push(skill);
        onChange(skillsArray.join(', '));
      }
    } else {
      // Handle object format (categorized)
      const updatedSkills = { ...skills };
      const categorized = categorizeSkills([skill]);
      
      Object.entries(categorized).forEach(([catKey, catData]) => {
        if (!updatedSkills[catKey]) {
          updatedSkills[catKey] = {
            label: catData.label,
            icon: catData.icon,
            skills: []
          };
        }
        catData.skills.forEach(s => {
          if (!updatedSkills[catKey].skills.includes(s)) {
            updatedSkills[catKey].skills.push(s);
          }
        });
      });
      
      onChange(updatedSkills);
    }

    setInput('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Remove skill
  const removeSkill = (skillToRemove) => {
    if (typeof skills === 'string') {
      const skillsArray = skills.split(',').map(s => s.trim()).filter(s => s);
      const filtered = skillsArray.filter(s => s !== skillToRemove);
      onChange(filtered.join(', '));
    } else {
      const updatedSkills = { ...skills };
      Object.keys(updatedSkills).forEach(catKey => {
        updatedSkills[catKey].skills = updatedSkills[catKey].skills.filter(
          s => s !== skillToRemove
        );
      });
      onChange(updatedSkills);
    }
  };

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get display structure
  const getDisplaySkills = () => {
    if (typeof skills === 'string') {
      return { flat: skills.split(',').map(s => s.trim()).filter(s => s) };
    }
    return skills;
  };

  const displaySkills = getDisplaySkills();
  const isFlat = Array.isArray(displaySkills.flat);
  const selectedSkills = isFlat ? displaySkills.flat : [];

  // Filter suggestions by category
  const filteredSuggestions = activeCategory === 'all'
    ? suggestions
    : suggestions.filter(s => s.categoryKey === activeCategory);

  return (
    <div className="skills-input-container">
      <div className="skills-search-wrapper">
        <div className="search-input-group">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            onFocus={() => input && setShowSuggestions(true)}
            placeholder="Search skills (e.g., Python, React, Docker...)"
            className="skills-search-input"
          />
          <span className="search-icon">🔍</span>
        </div>

        {showSuggestions && filteredSuggestions.length > 0 && (
          <div className="suggestions-dropdown" ref={suggestionsRef}>
            <div className="suggestions-header">
              <span className="suggestions-count">
                {filteredSuggestions.length} Skills Matched
              </span>
              {suggestions.length > 0 && (
                <div className="category-filters">
                  <button
                    className={`filter-btn ${activeCategory === 'all' ? 'active' : ''}`}
                    onClick={() => setActiveCategory('all')}
                  >
                    All
                  </button>
                  {getAllCategories().map(cat => (
                    <button
                      key={cat.key}
                      className={`filter-btn ${activeCategory === cat.key ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat.key)}
                      title={cat.label}
                    >
                      {cat.icon} {cat.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="suggestions-list">
              {filteredSuggestions.map((suggestion, idx) => (
                <div
                  key={`${suggestion.skill}-${idx}`}
                  className="suggestion-item"
                  onClick={() => addSkill(suggestion.skill)}
                >
                  <span className="suggestion-icon">{suggestion.icon}</span>
                  <div className="suggestion-content">
                    <span className="suggestion-skill">{suggestion.skill}</span>
                    <span className="suggestion-category">{suggestion.category}</span>
                  </div>
                  <span className="add-icon">+</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {input && showSuggestions && filteredSuggestions.length === 0 && (
          <div className="no-results">
            <p>No skills found. You can still add "{input}" manually.</p>
            <button
              type="button"
              className="btn-add-custom"
              onClick={() => {
                addSkill(input);
                setInput('');
              }}
            >
              Add as Custom Skill
            </button>
          </div>
        )}
      </div>

      {/* Display Selected Skills by Category */}
      {!isFlat && Object.keys(displaySkills).length > 0 && (
        <div className="selected-skills-organized">
          {Object.entries(displaySkills).map(([catKey, catData]) =>
            catData.skills && catData.skills.length > 0 && (
              <div key={catKey} className="skill-category-section">
                <h4 className="category-title">
                  <span className="category-icon">{catData.icon}</span>
                  {catData.label}
                </h4>
                <div className="skills-chips">
                  {catData.skills.map(skill => (
                    <div key={skill} className="skill-chip">
                      <span className="chip-label">{skill}</span>
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => removeSkill(skill)}
                        title="Remove skill"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Display Selected Skills - Flat View */}
      {(isFlat || selectedSkills.length > 0) && (
        <div className="selected-skills-flat">
          <h4>Selected Skills ({selectedSkills.length})</h4>
          <div className="skills-chips">
            {selectedSkills.map(skill => (
              <div key={skill} className="skill-chip">
                <span className="chip-label">{skill}</span>
                <button
                  type="button"
                  className="chip-remove"
                  onClick={() => removeSkill(skill)}
                  title="Remove skill"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {errors.skills && (
        <div className="error-message">
          <span className="error-icon">⚠️</span> {errors.skills}
        </div>
      )}
    </div>
  );
};

export default SkillsInput;