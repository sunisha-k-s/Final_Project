// src/services/studentServices.js - UPDATED WITH AI FUNCTIONS
import axios from 'axios';

// Base URL - matches your backend
const API_BASE_URL = 'http://127.0.0.1:8000';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.status, error.message);
    
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// ========== AUTHENTICATION SERVICES ==========

// Register user
export const registerUser = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    return response.data;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

// Login user
export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);
    
    // Save token if returned
    if (response.data.access_token) {
      localStorage.setItem('token', response.data.access_token);
    } else if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    
    // Save user data if returned
    if (response.data.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    
    return response.data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Logout user
export const logoutUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  window.location.href = '/login';
};

// Check if user is authenticated
export const checkAuth = () => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  return !!token;
};

// Get current user from localStorage
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// ========== EXISTING RESUME SERVICES ==========

// Get student registration details (from /resume/primary-details endpoint)
export const getStudentRegistrationDetails = async () => {
  try {
    const response = await api.get('/resume/primary-details');
    return response.data;
  } catch (error) {
    console.error('Error fetching student registration details:', error);
    
    // If 404, it means student hasn't completed registration yet
    if (error.response?.status === 404) {
      throw new Error('Student data not found. Please complete registration first.');
    }
    
    throw error;
  }
};

// Get saved resume data (from /resume/ endpoint)
export const getSavedResumeData = async () => {
  try {
    const response = await api.get('/resume/');
    const resumes = response.data?.resumes || [];
    const latestResume = resumes.length > 0 ? resumes[resumes.length - 1] : null;

    return {
      ...response.data,
      resume: latestResume,
    };
  } catch (error) {
    console.error('Error fetching saved resume data:', error);
    
    // If 404, no resume exists yet (this is normal for new users)
    if (error.response?.status === 404) {
      return null; // Return null instead of throwing
    }
    
    throw error;
  }
};

// Resume metadata (skills/languages)
export const getResumeLanguages = async (query = '') => {
  try {
    const response = await api.get('/resume/metadata/languages', {
      params: { query },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching resume languages:', error);
    throw error;
  }
};

export const getResumeSkills = async (query = '', limit = 100) => {
  try {
    const response = await api.get('/resume/metadata/skills', {
      params: { query, limit },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching resume skills:', error);
    throw error;
  }
};

// Save or update resume data (to /resume/ endpoint)
export const saveResumeData = async (resumeData) => {
  try {
    // Try different payload formats
    let response;
    
    try {
      // First try: Send data directly
      response = await api.post('/resume/', resumeData);
    } catch (firstError) {
      if (firstError.response?.status === 422) {
        // If validation error, try wrapped format
        response = await api.post('/resume/', { resume: resumeData });
      } else {
        throw firstError;
      }
    }
    
    return response.data;
  } catch (error) {
    console.error('Error saving resume data:', error);
    throw error;
  }
};

// Update resume data (same as save - POST handles both)
export const updateResumeData = async (resumeData) => {
  return saveResumeData(resumeData);
};

// Delete resume data
export const deleteResumeData = async () => {
  try {
    const response = await api.delete('/resume/');
    return response.data;
  } catch (error) {
    console.error('Error deleting resume data:', error);
    throw error;
  }
};

// ========== NEW AI RESUME BUILDER SERVICES ==========

/**
 * Upload and parse job description file
 * @param {FormData} formData - Form data containing the file
 * @param {Function} onProgress - Progress callback
 * @returns {Promise} - Parsed job data
 */
export const uploadJobDescription = async (formData, onProgress) => {
  try {
    const response = await api.post('/resume/upload-jd', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error uploading job description:', error);
    throw error;
  }
};

/**
 * Analyze job match between student profile and job requirements
 * @param {Object} data - { job_title, job_description, student_data }
 * @returns {Promise} - Analysis results
 */
export const analyzeJobMatch = async (data) => {
  try {
    const response = await api.post('/resume/analyze-match', data);
    return response.data;
  } catch (error) {
    console.error('Error analyzing job match:', error);
    throw error;
  }
};

/**
 * Build AI-powered personalized resume
 * @param {Object} data - { job_title, job_description, student_data }
 * @returns {Promise} - AI-generated resume
 */
export const buildAIResume = async (data) => {
  try {
    const response = await api.post('/resume/build', data);
    return response.data;
  } catch (error) {
    console.error('Error building AI resume:', error);
    throw error;
  }
};

/**
 * Optimize existing resume with AI
 * @param {Object} data - { job_title, job_description, resume_data }
 * @returns {Promise} - Optimized resume
 */
export const optimizeResumeWithAI = async (data) => {
  try {
    const response = await api.post('/resume/build', {
      job_title: data.job_title,
      job_description: data.job_description,
      student_data: data.resume_data || data.student_data,
    });
    return response.data;
  } catch (error) {
    console.error('Error optimizing resume with AI:', error);
    throw error;
  }
};

/**
 * Extract keywords from job description
 * @param {string} jdText - Job description text
 * @returns {Promise} - Extracted keywords
 */
export const extractKeywordsFromJD = async (jdText) => {
  try {
    const response = await api.post('/resume/analyze-match', {
      job_description: jdText,
      student_data: {} // Empty student data just to extract keywords
    });
    return response.data;
  } catch (error) {
    console.error('Error extracting keywords:', error);
    throw error;
  }
};

/**
 * Get ATS score for resume
 * @param {Object} resumeData - Resume data
 * @param {Object} jobData - Job data
 * @returns {Promise} - ATS score and analysis
 */
export const getATSScore = async (resumeData, jobData) => {
  try {
    const response = await api.post('/resume/build', {
      job_title: jobData.job_title,
      job_description: jobData.job_description,
      student_data: resumeData
    });
    
    // Extract ATS score from response
    return {
      score: response.data.resume?.ats_analysis?.score || 0,
      matched_keywords: response.data.resume?.ats_analysis?.matched_keywords || [],
      missing_keywords: response.data.resume?.ats_analysis?.missing_keywords || [],
      recommendations: response.data.resume?.ats_analysis?.recommendations || []
    };
  } catch (error) {
    console.error('Error getting ATS score:', error);
    throw error;
  }
};

/**
 * Enhance project descriptions with AI
 * @param {Array} projects - List of projects
 * @param {Object} jobData - Job data for context
 * @returns {Promise} - Enhanced projects
 */
export const enhanceProjectsWithAI = async (projects, jobData) => {
  try {
    const response = await api.post('/resume/build', {
      job_title: jobData.job_title,
      job_description: jobData.job_description,
      student_data: {
        projects: projects
      }
    });
    
    return response.data.resume?.projects || projects;
  } catch (error) {
    console.error('Error enhancing projects:', error);
    throw error;
  }
};

/**
 * Enhance one project description with ATS keywords for resume preview
 * @param {Object} data - { title, description, technologies, job_title, required_skills }
 * @returns {Promise} - Enhanced description response
 */
export const enhanceProjectDescriptionWithAI = async (data) => {
  try {
    const response = await api.post('/resume/enhance-project-description', data);
    return response.data;
  } catch (error) {
    console.error('Error enhancing project description:', error);
    throw error;
  }
};

/**
 * Enhance one internship/work experience description with ATS keywords
 * @param {Object} data - { company, position, duration, description, job_title, required_skills }
 * @returns {Promise} - Enhanced description response
 */
export const enhanceInternshipDescriptionWithAI = async (data) => {
  try {
    const response = await api.post('/resume/enhance-internship-description', data);
    return response.data;
  } catch (error) {
    console.error('Error enhancing internship description:', error);
    throw error;
  }
};

/**
 * Enhance one achievement statement with ATS keywords
 * @param {Object} data - { achievement, job_title, required_skills, previous_enhanced_description, generation_count }
 * @returns {Promise} - Enhanced achievement response
 */
export const enhanceAchievementWithAI = async (data) => {
  try {
    const response = await api.post('/resume/enhance-achievement', data);
    return response.data;
  } catch (error) {
    console.error('Error enhancing achievement:', error);
    throw error;
  }
};

/**
 * Generate professional summary with AI
 * @param {Object} studentData - Student profile data
 * @param {Object} jobData - Job data
 * @returns {Promise} - Generated summary
 */
export const generateSummaryWithAI = async (studentData, jobData) => {
  try {
    const response = await api.post('/resume/build', {
      job_title: jobData.job_title,
      job_description: jobData.job_description,
      student_data: studentData
    });
    
    return response.data.resume?.professional_summary || studentData.summary;
  } catch (error) {
    console.error('Error generating summary:', error);
    throw error;
  }
};

// ========== PROFILE & SETTINGS SERVICES ==========

/**
 * Get current user profile data
 * @returns {Promise} - User profile data including academic details
 */
export const getCurrentUserWithProfile = async () => {
  try {
    const response = await api.get('/users/me');
    return response.data;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
};

/**
 * Update user profile (email, phone, skills)
 * @param {Object} data - { email, phone, skills }
 * @returns {Promise} - Update response
 */
export const updateUserProfile = async (data) => {
  try {
    const response = await api.put('/users/me/profile', data);
    return response.data;
  } catch (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
};

/**
 * Change user password
 * @param {Object} data - { old_password, new_password }
 * @returns {Promise} - Change password response
 */
export const changePassword = async (data) => {
  try {
    const response = await api.post('/users/me/change-password', data);
    return response.data;
  } catch (error) {
    console.error('Error changing password:', error);
    throw error;
  }
};

// ========== UTILITY FUNCTIONS ==========

// Test backend connection
export const testBackendConnection = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/`, { timeout: 5000 });
    return {
      connected: true,
      status: response.status,
      message: 'Backend is running',
      data: response.data
    };
  } catch (error) {
    return {
      connected: false,
      status: error.response?.status || 0,
      message: error.code === 'ECONNREFUSED' 
        ? 'Cannot connect to backend server. Make sure it\'s running on port 8000.'
        : error.message || 'Cannot connect to backend server'
    };
  }
};

// Get API base URL (export if needed elsewhere)
export const API_URL = API_BASE_URL;

// ========== EXPORT ALL SERVICES ==========
export default {
  // Auth
  registerUser,
  loginUser,
  logoutUser,
  checkAuth,
  getCurrentUser,
  
  // Resume (existing)
  getStudentRegistrationDetails,
  getSavedResumeData,
    getResumeLanguages,
    getResumeSkills,
  saveResumeData,
  updateResumeData,
  deleteResumeData,
  
  // NEW AI Resume Builder Services
  uploadJobDescription,
  analyzeJobMatch,
  buildAIResume,
  optimizeResumeWithAI,
  extractKeywordsFromJD,
  getATSScore,
  enhanceProjectsWithAI,
  enhanceProjectDescriptionWithAI,
  enhanceInternshipDescriptionWithAI,
  enhanceAchievementWithAI,
  generateSummaryWithAI,
  
  // Utility
  testBackendConnection,
  API_URL
};