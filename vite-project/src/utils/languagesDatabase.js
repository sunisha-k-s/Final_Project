/**
 * Language database with common languages worldwide
 */

export const LANGUAGES_DATABASE = [
  // Indian Regional Languages
  { name: 'Hindi', code: 'hi', region: 'Indian' },
  { name: 'Tamil', code: 'ta', region: 'Indian' },
  { name: 'Telugu', code: 'te', region: 'Indian' },
  { name: 'Kannada', code: 'kn', region: 'Indian' },
  { name: 'Malayalam', code: 'ml', region: 'Indian' },
  { name: 'Marathi', code: 'mr', region: 'Indian' },
  { name: 'Gujarati', code: 'gu', region: 'Indian' },
  { name: 'Bengali', code: 'bn', region: 'Indian' },
  { name: 'Punjabi', code: 'pa', region: 'Indian' },
  { name: 'Assamese', code: 'as', region: 'Indian' },
  { name: 'Odia', code: 'or', region: 'Indian' },
  { name: 'Urdu', code: 'ur', region: 'Indian' },

  // European Languages
  { name: 'English', code: 'en', region: 'European' },
  { name: 'French', code: 'fr', region: 'European' },
  { name: 'German', code: 'de', region: 'European' },
  { name: 'Spanish', code: 'es', region: 'European' },
  { name: 'Italian', code: 'it', region: 'European' },
  { name: 'Portuguese', code: 'pt', region: 'European' },
  { name: 'Dutch', code: 'nl', region: 'European' },
  { name: 'Swedish', code: 'sv', region: 'European' },
  { name: 'Norwegian', code: 'no', region: 'European' },
  { name: 'Danish', code: 'da', region: 'European' },
  { name: 'Polish', code: 'pl', region: 'European' },
  { name: 'Russian', code: 'ru', region: 'European' },
  { name: 'Ukrainian', code: 'uk', region: 'European' },
  { name: 'Czech', code: 'cs', region: 'European' },
  { name: 'Hungarian', code: 'hu', region: 'European' },
  { name: 'Romanian', code: 'ro', region: 'European' },
  { name: 'Greek', code: 'el', region: 'European' },
  { name: 'Turkish', code: 'tr', region: 'European' },

  // Asian Languages
  { name: 'Chinese (Mandarin)', code: 'zh', region: 'Asian' },
  { name: 'Japanese', code: 'ja', region: 'Asian' },
  { name: 'Korean', code: 'ko', region: 'Asian' },
  { name: 'Thai', code: 'th', region: 'Asian' },
  { name: 'Vietnamese', code: 'vi', region: 'Asian' },
  { name: 'Indonesian', code: 'id', region: 'Asian' },
  { name: 'Tagalog (Filipino)', code: 'tl', region: 'Asian' },

  // Middle Eastern Languages
  { name: 'Arabic', code: 'ar', region: 'Middle Eastern' },
  { name: 'Hebrew', code: 'he', region: 'Middle Eastern' },
  { name: 'Persian (Farsi)', code: 'fa', region: 'Middle Eastern' },

  // African Languages
  { name: 'Amharic', code: 'am', region: 'African' },
  { name: 'Swahili', code: 'sw', region: 'African' },
  { name: 'Zulu', code: 'zu', region: 'African' },
];

/**
 * Get all language names for dropdown
 */
export const getLanguageList = () => {
  return LANGUAGES_DATABASE.map((lang) => lang.name).sort();
};

/**
 * Search languages by name
 */
export const searchLanguages = (query) => {
  if (!query.trim()) {
    return [...LANGUAGES_DATABASE].sort((a, b) => a.name.localeCompare(b.name));
  }

  const lowerQuery = query.toLowerCase();
  return LANGUAGES_DATABASE.filter(
    (lang) =>
      lang.name.toLowerCase().includes(lowerQuery) ||
      lang.code.toLowerCase().includes(lowerQuery)
  ).sort((a, b) => {
    const aStartsWith = a.name.toLowerCase().startsWith(lowerQuery);
    const bStartsWith = b.name.toLowerCase().startsWith(lowerQuery);
    if (aStartsWith && !bStartsWith) return -1;
    if (!aStartsWith && bStartsWith) return 1;
    return a.name.localeCompare(b.name);
  });
};

/**
 * Get top languages by region
 */
export const getLanguagesByRegion = (region) => {
  return LANGUAGES_DATABASE.filter((lang) => lang.region === region).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
};
