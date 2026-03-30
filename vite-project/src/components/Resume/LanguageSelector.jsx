import React, { useState, useEffect, useRef } from 'react';
import { searchLanguages } from '../../utils/languagesDatabase';
import './LanguageSelector.css';

const LanguageSelector = ({ languages, onLanguagesChange }) => {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Handle input change
  const handleInputChange = (e) => {
    const value = e.target.value;
    setInputValue(value);
    setSelectedIndex(-1);

    if (value.trim()) {
      const results = searchLanguages(value);
      // Filter out already selected languages
      const filtered = results.filter(
        lang => !languages.includes(lang.name)
      );
      setSuggestions(filtered.slice(0, 12));
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Handle language selection
  const selectLanguage = (languageName) => {
    if (!languages.includes(languageName)) {
      onLanguagesChange([...languages, languageName]);
    }
    setInputValue('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!showSuggestions) {
      if (e.key === 'Enter' && inputValue.trim()) {
        const languageName = inputValue.trim();
        if (!languages.includes(languageName)) {
          selectLanguage(languageName);
        }
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          selectLanguage(suggestions[selectedIndex].name);
        } else if (inputValue.trim()) {
          selectLanguage(inputValue.trim());
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        break;
      default:
        break;
    }
  };

  // Remove language
  const removeLanguage = (languageName) => {
    onLanguagesChange(languages.filter(lang => lang !== languageName));
  };

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(e.target) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="language-selector-container">
      <div className="language-input-wrapper">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => inputValue && setShowSuggestions(true)}
          placeholder="Search and add languages (e.g., English, Hindi, Spanish)"
          className="language-input"
          autoComplete="off"
        />
        
        {showSuggestions && suggestions.length > 0 && (
          <div ref={suggestionsRef} className="language-suggestions">
            {suggestions.map((lang, index) => (
              <div
                key={lang.code}
                className={`language-suggestion-item ${
                  index === selectedIndex ? 'selected' : ''
                }`}
                onClick={() => selectLanguage(lang.name)}
              >
                <span className="language-name">{lang.name}</span>
                <span className="language-region">{lang.region}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {languages.length > 0 && (
        <div className="language-chips">
          {languages.map((lang) => (
            <div key={lang} className="language-chip">
              <span className="chip-text">{lang}</span>
              <button
                type="button"
                className="chip-remove"
                onClick={() => removeLanguage(lang)}
                title="Remove language"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSelector;