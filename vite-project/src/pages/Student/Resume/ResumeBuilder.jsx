import React, { useState, useEffect } from 'react';
import ResumeTemplates from '../../../components/Resume/ResumeTemplates';
import ResumeCredentials from '../../../components/Resume/ResumeCredentials';
import ResumePreview from '../../../components/Resume/ResumePreview';
import AIJobAnalyzer from '../../../components/Resume/AIJobAnalyzer';
import AIResumeOptimizer from '../../../components/Resume/AIResumeOptimizer';
import { 
  getStudentRegistrationDetails, 
  getSavedResumeData,
  saveResumeData,
  checkAuth,
  testBackendConnection,
  API_URL,
  analyzeJobMatch,
  buildAIResume,
  uploadJobDescription
} from '../../../services/studentServices';
import './Resume.css';

const ResumeBuilder = () => {
  // Existing state
  const [step, setStep] = useState('template'); // 'template', 'credentials', 'job-input', 'objective-select', 'preview', 'ai-optimize'
  const [templateType, setTemplateType] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dataSource, setDataSource] = useState('');
  const [showDebug, setShowDebug] = useState(false);

  // New AI-related state
  const [jobInput, setJobInput] = useState({
    jobTitle: '',
    jobDescription: '',
    useJD: true // true = use JD, false = use job title
  });
  const [jdFile, setJdFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [jobAnalysis, setJobAnalysis] = useState(null);
  const [aiOptimizedResume, setAiOptimizedResume] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [objectiveBuildCount, setObjectiveBuildCount] = useState(0);
  const [objectiveSuggestions, setObjectiveSuggestions] = useState([]);
  const [selectedObjective, setSelectedObjective] = useState('');
  const [customObjective, setCustomObjective] = useState('');

  // Existing resume data state
  const [resumeData, setResumeData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    summary: '',
    job_objective: '',
    skills: '',
    photo: null,
    education: [{
      school: '',
      branch: '',
      cgpa: '',
      year: ''
    }],
    projects: [{
      title: '',
      technologies: '',
      description: '',
      github: '',
      enhanced_description: '',
      use_enhanced_description: false,
    }],
    certifications: [{
      name: '',
      organization: '',
      year: ''
    }],
    achievements: [], // New field for AI optimization
    technical_skills: [] // New field for better organization
  });

  // Check authentication and fetch data on component mount
  useEffect(() => {
    if (!checkAuth()) {
      setError('Please login to access the resume builder');
      setLoading(false);
      return;
    }

    fetchStudentData();
  }, []);

  // Fetch student data from backend
  const fetchStudentData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Try to get saved resume data first
      let savedData = null;
      try {
        savedData = await getSavedResumeData();
      } catch (err) {
        console.log('No saved resume data found, fetching registration data...');
      }

      if (savedData && savedData.resume) {
        // Load saved resume data
        setResumeData(prev => ({
          ...prev,
          ...savedData.resume,
          // Ensure arrays exist
          technical_skills: savedData.resume.technical_skills || [],
          achievements: savedData.resume.achievements || []
        }));
        setDataSource('saved');
        console.log('Loaded saved resume data');
      } else {
        // Fetch fresh registration data from database
        const studentData = await getStudentRegistrationDetails();

        if (!studentData) {
          throw new Error('No student data found');
        }

        // Map registration data to resume data format
        const mappedResumeData = mapRegistrationToResume(studentData);
        setResumeData(mappedResumeData);
        setDataSource('registration');
        console.log('Loaded fresh registration data');
      }

    } catch (err) {
      console.error('Failed to fetch student data:', err);
      handleFetchError(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle fetch errors
  const handleFetchError = (err) => {
    let errorMessage = 'Failed to load your data. ';

    if (err.response) {
      switch (err.response.status) {
        case 401:
          errorMessage = 'Session expired. Please login again.';
          setTimeout(() => {
            window.location.href = '/login';
          }, 2000);
          break;
        case 404:
          errorMessage = 'Student data not found. Please complete your registration first.';
          break;
        case 500:
          errorMessage = 'Server error. Please try again later.';
          break;
        default:
          errorMessage = err.response.data?.message || errorMessage;
      }
    } else if (err.request) {
      errorMessage = 'Cannot connect to server. Please check your internet connection.';
    } else {
      errorMessage = err.message || errorMessage;
    }

    setError(errorMessage);
  };

  // Map registration data to resume format
  const mapRegistrationToResume = (studentData) => {
    const profile = studentData?.profile || {};
    const resume = studentData?.resume || {};
    const user = studentData?.user || {};

    const resumeSkillsRaw = resume.technical_skills || [];
    const profileSkillsRaw = profile.skills || [];

    const resumeSkills = typeof resumeSkillsRaw === 'string'
      ? resumeSkillsRaw.split(',').map((item) => item.trim()).filter(Boolean)
      : Array.isArray(resumeSkillsRaw)
        ? resumeSkillsRaw.filter(Boolean)
        : [];

    const profileSkills = typeof profileSkillsRaw === 'string'
      ? profileSkillsRaw.split(',').map((item) => item.trim()).filter(Boolean)
      : Array.isArray(profileSkillsRaw)
        ? profileSkillsRaw.filter(Boolean)
        : [];

    const skillsArray = Array.from(new Set([...resumeSkills, ...profileSkills]));

    return {
      name: user.name || studentData.fullName || studentData.name || '',
      email: user.email || studentData.email || '',
      phone: resume.phone || studentData.phone || studentData.mobile || '',
      location: resume.address || studentData.location || studentData.address || '',
      linkedin: studentData.linkedin || studentData.linkedInUrl || '',
      github: studentData.github || studentData.githubUrl || studentData.portfolio || '',
      job_objective: resume.job_role || resume.domain || studentData.job_objective || profile.jobRole || studentData.targetRole || '',
      summary: resume.key_strength || studentData.summary || studentData.bio || studentData.about ||
        `A passionate ${profile.branch || studentData.branch || 'software'} student with ${(profile.cgpa || studentData.cgpa) ? `a CGPA of ${profile.cgpa || studentData.cgpa}` : 'strong academic background'}.`,
      skills: skillsArray.join(', '),
      technical_skills: skillsArray,
      photo: studentData.photo || studentData.profilePhoto || studentData.avatar || null,
      education: [{
        school: profile.college || profile.university || studentData.college || studentData.university || studentData.institution || '',
        branch: profile.course || profile.branch || studentData.branch || studentData.course || studentData.department || '',
        cgpa: profile.cgpa?.toString() || studentData.cgpa?.toString() || studentData.gpa?.toString() || '',
        year: profile.graduation_year?.toString() ||
          studentData.graduationYear?.toString() ||
          studentData.passingYear?.toString() ||
          studentData.yearOfGraduation?.toString() || ''
      }],
      projects: Array.isArray(studentData.projects) && studentData.projects.length > 0
        ? studentData.projects.map((project) => ({
          title: project.title || project.name || '',
          technologies: Array.isArray(project.technologies)
            ? project.technologies.join(', ')
            : (project.technologies || ''),
          description: project.description || '',
          github: project.github || '',
          enhanced_description: project.enhanced_description || '',
          use_enhanced_description: Boolean(project.use_enhanced_description),
        }))
        : [{
          title: '',
          technologies: '',
          description: '',
          github: '',
          enhanced_description: '',
          use_enhanced_description: false,
        }],
      certifications: Array.isArray(resume.certifications) && resume.certifications.length > 0
        ? resume.certifications
        : [{ name: '', organization: '', year: '' }],
      achievements: Array.isArray(resume.achievements) && resume.achievements.length > 0
        ? resume.achievements
        : [''],
      languages: Array.isArray(resume.languages) && resume.languages.length > 0
        ? resume.languages
        : [''],
      internships: Array.isArray(resume.internships) && resume.internships.length > 0
        ? resume.internships
        : [{ company: '', position: '', duration: '', description: '' }]
    };
  };

  // Handle template selection
  const handleTemplateSelect = (templateId) => {
    setTemplateType(templateId);
    // Show credentials step after template selection
    setStep('credentials');
  };

  // Handle back navigation
  const handleBack = () => {
    switch (step) {
      case 'credentials':
        setStep('template');
        break;
      case 'job-input':
        setStep('credentials');
        break;
      case 'objective-select':
        setStep('job-input');
        break;
      case 'preview':
        if (objectiveSuggestions.length > 0 && aiOptimizedResume) {
          setStep('objective-select');
        } else {
          setStep('job-input');
        }
        break;
      case 'ai-optimize':
        setStep('preview');
        break;
      default:
        setStep('template');
    }
  };

// Handle preview with save - moved save logic to credentials step
  const handlePreview = async () => {
    try {
      setStep('preview');
    } catch (err) {
      console.error('Error:', err);
    }
  };

  // Handle credentials completion
  const handleCredentialsComplete = async (credentialsData) => {
    try {
      const uniqueTechnicalSkills = Array.from(new Set((credentialsData.technical_skills || []).filter(Boolean)));
      const uniqueSoftSkills = Array.from(new Set((credentialsData.soft_skills || []).filter(Boolean)));
      const uniqueTools = Array.from(new Set((credentialsData.tools || []).filter(Boolean)));
      const allPersistedSkills = Array.from(new Set([...uniqueTechnicalSkills, ...uniqueSoftSkills]));

      // Update resume data with credentials
      setResumeData({
        ...credentialsData,
        technical_skills: allPersistedSkills,
        soft_skills: uniqueSoftSkills,
        tools: uniqueTools,
        skills: allPersistedSkills.join(', '),
      });

      // Transform credentials to match backend SaveResumeRequest schema
      const payload = {
        phone: credentialsData.phone || '',
        address: credentialsData.location || '',
        technical_skills: allPersistedSkills,
        key_strength: credentialsData.summary || '',
        job_role: credentialsData.job_objective || '',
        domain: credentialsData.job_objective || '',
        tools: uniqueTools,
        internships: (credentialsData.internships || []).filter(
          item => item.company || item.position || item.description
        ),
        certifications: (credentialsData.certifications || []).filter(
          item => item.name || item.organization || item.year
        ),
        achievements: (credentialsData.achievements || []).filter(Boolean),
        languages: (credentialsData.languages || []).filter(Boolean)
      };

      // Save to backend
      await saveResumeData(payload);

      // Move to job input step
      setStep('job-input');
    } catch (err) {
      console.error('Failed to save credentials - Full error:', err);
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to save profile data';
      alert(`Error: ${errorMsg}`);
    }
  };

  // ============ NEW AI FUNCTIONS ============

  // Handle job description file upload
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setJdFile(file);
    setAiLoading(true);
    setAiError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const result = await uploadJobDescription(formData, (progress) => {
        setUploadProgress(progress);
      });

      if (result.success && result.parsed_data) {
        // Auto-fill job description with parsed data
        setJobInput({
          ...jobInput,
          jobDescription: result.parsed_data.job_description || jobInput.jobDescription,
          jobTitle: result.parsed_data.job_title || jobInput.jobTitle
        });

        // Also set the analysis with parsed data
        setJobAnalysis({
          job_title: result.parsed_data.job_title,
          required_skills: result.parsed_data.required_skills || [],
          responsibilities: result.parsed_data.responsibilities || [],
          experience_level: result.parsed_data.experience_level || '',
          industry: result.parsed_data.industry || ''
        });
      }
    } catch (err) {
      setAiError('Failed to upload and parse JD file');
      console.error('Upload error:', err);
    } finally {
      setAiLoading(false);
      setUploadProgress(0);
    }
  };

  // Analyze job match
  const handleAnalyzeJob = async () => {
    if (!jobInput.jobTitle && !jobInput.jobDescription) {
      setAiError('Please enter Job Title or upload Job Description');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      const result = await analyzeJobMatch({
        job_title: jobInput.jobTitle,
        job_description: jobInput.jobDescription,
        student_data: {
          summary: resumeData.summary,
          technical_skills: (resumeData.technical_skills && resumeData.technical_skills.length > 0)
            ? resumeData.technical_skills
            : (resumeData.skills || '').split(',').map(s => s.trim()).filter(s => s),
          projects: resumeData.projects,
          achievements: resumeData.achievements,
          education: resumeData.education
        }
      });

      if (result.success && result.analysis) {
        setJobAnalysis(result.analysis);
      }
    } catch (err) {
      setAiError(err.message || 'Job analysis failed');
    } finally {
      setAiLoading(false);
    }
  };

  // Build AI-powered resume
  const handleBuildAIResume = async () => {
    if (!jobInput.jobTitle && !jobInput.jobDescription) {
      setAiError('Please provide job details first');
      return;
    }

    setAiLoading(true);
    setAiError('');

    try {
      const nextObjectiveBuildCount = objectiveBuildCount + 1;
      setObjectiveBuildCount(nextObjectiveBuildCount);

      // Prepare student data for AI
      const studentDataForAI = {
        name: resumeData.name,
        email: resumeData.email,
        phone: resumeData.phone,
        summary: resumeData.summary,
        previous_objective: resumeData.job_objective || '',
        previous_objective_suggestions: objectiveSuggestions,
        objective_generation_count: nextObjectiveBuildCount,
        technical_skills: (resumeData.technical_skills && resumeData.technical_skills.length > 0)
          ? resumeData.technical_skills
          : (resumeData.skills || '').split(',').map(s => s.trim()).filter(s => s),
        projects: resumeData.projects.map(p => ({
          name: p.title,
          description: (p.use_enhanced_description && p.enhanced_description)
            ? p.enhanced_description
            : p.description,
          technologies: p.technologies ? p.technologies.split(',').map(t => t.trim()) : []
        })),
        achievements: resumeData.achievements,
        education: resumeData.education,
        certifications: resumeData.certifications
      };

      const result = await buildAIResume({
        job_title: jobInput.jobTitle,
        job_description: jobInput.jobDescription,
        student_data: studentDataForAI
      });

      if (result.success && result.resume) {
        setAiOptimizedResume(result.resume);

        // Update resume data with AI-optimized content
        const updatedResumeData = { ...resumeData };

        // Update summary if AI generated one
        if (result.resume.professional_summary) {
          updatedResumeData.summary = result.resume.professional_summary;
        }

        // Update objective using AI-generated objective or target title from JD
        if (result.resume.career_objective) {
          updatedResumeData.job_objective = result.resume.career_objective;
        } else if (result.resume.target_job?.title) {
          updatedResumeData.job_objective = `Seeking a ${result.resume.target_job.title} role to contribute with strong technical and problem-solving skills.`;
        } else if (jobInput.jobTitle) {
          updatedResumeData.job_objective = `Seeking a ${jobInput.jobTitle} role to contribute with strong technical and problem-solving skills.`;
        }

        // Update skills with prioritized order
        if (result.resume.skills?.technical_skills) {
          updatedResumeData.technical_skills = result.resume.skills.technical_skills;
          updatedResumeData.skills = result.resume.skills.technical_skills.join(', ');
        }

        // Update projects with enhanced descriptions
        if (result.resume.projects && result.resume.projects.length > 0) {
          const existingProjects = Array.isArray(resumeData.projects) ? resumeData.projects : [];

          updatedResumeData.projects = result.resume.projects.map((p, index) => {
            const existing = existingProjects[index] || {};
            const aiDescription = p.description || '';
            const originalDescription = existing.description || aiDescription;
            const preservedEnhanced = existing.enhanced_description || '';
            const inferredEnhanced = (!preservedEnhanced && aiDescription && aiDescription !== originalDescription)
              ? aiDescription
              : '';

            return {
              title: p.name || p.title || existing.title || '',
              description: originalDescription,
              technologies: Array.isArray(p.technologies)
                ? p.technologies.join(', ')
                : (existing.technologies || ''),
              github: existing.github || '',
              enhanced_description: preservedEnhanced || inferredEnhanced,
              use_enhanced_description: Boolean(existing.use_enhanced_description) || Boolean(inferredEnhanced && !existing.description),
            };
          });
        }

        // Update achievements
        if (result.resume.achievements && result.resume.achievements.length > 0) {
          updatedResumeData.achievements = result.resume.achievements;
        }

        setResumeData(updatedResumeData);

        const generatedSuggestions = Array.isArray(result.resume.objective_suggestions)
          ? result.resume.objective_suggestions.filter(item => typeof item === 'string' && item.trim())
          : [];

        const fallbackObjective = updatedResumeData.job_objective || '';
        const suggestionOptions = generatedSuggestions.length > 0
          ? generatedSuggestions
          : (fallbackObjective ? [fallbackObjective] : []);

        setObjectiveSuggestions(suggestionOptions);
        setSelectedObjective(suggestionOptions[0] || fallbackObjective);
        setCustomObjective(suggestionOptions[0] || fallbackObjective);

        // Move to objective selection before preview
        setStep('objective-select');
      }
    } catch (err) {
      setAiError(err.message || 'AI resume building failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleObjectivePick = (objectiveText) => {
    setSelectedObjective(objectiveText);
    setCustomObjective(objectiveText);
  };

  const handleContinueToPreview = () => {
    const finalObjective = (customObjective || selectedObjective || '').trim();
    if (!finalObjective) {
      setAiError('Please select or enter an objective before continuing');
      return;
    }

    setResumeData((prev) => ({
      ...prev,
      job_objective: finalObjective,
    }));

    setStep('preview');
  };



  // Render loading state
  if (loading) {
    return (
      <div className="resume-builder-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Fetching your data from database...</p>
          <small>Connecting to: {API_URL || 'http://127.0.0.1:8000'}</small>
        </div>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div className="resume-builder-container">
        <div className="error-fullscreen">
          <div className="error-content">
            <h2>Unable to Load Resume Builder</h2>
            <p className="error-text">{error}</p>
            <div className="error-actions">
              <button onClick={fetchStudentData} className="retry-btn">
                Retry
              </button>
              <button
                onClick={() => window.location.href = '/login'}
                className="login-btn"
              >
                Go to Login
              </button>
              <button
                onClick={() => window.location.href = '/register'}
                className="register-btn"
              >
                Register
              </button>
            </div>
            <div className="debug-info">
              <p><strong>Debug Info:</strong></p>
              <p>Backend URL: {API_URL || 'http://127.0.0.1:8000'}</p>
              <button onClick={() => testBackendConnection()} className="test-btn">
                Test Connection
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="resume-builder-container">
      <div className="resume-header">
        <h1>CareerAxis AI Resume Builder</h1>
        <p>Create an ATS-optimized resume tailored to your dream job</p>

        {dataSource && (
          <div className={`data-source-message ${dataSource}`}>
            <p>
              {dataSource === 'saved' ? '📁 Loaded saved resume' : '✅ Loaded from registration'}
              {resumeData.name && ` - Welcome, ${resumeData.name}!`}
            </p>
          </div>
        )}
      </div>

      {/* Step 1: Template Selection */}
      {step === 'template' && (
        <ResumeTemplates onSelectTemplate={handleTemplateSelect} />
      )}

      {/* Step 2: Credentials/Profile Information */}
      {step === 'credentials' && (
        <ResumeCredentials
          initialData={resumeData}
          templateType={templateType}
          onNext={handleCredentialsComplete}
          onBack={handleBack}
          loading={loading}
        />
      )}

      {/* Step 3: Job Input & AI Analysis */}
      {step === 'job-input' && (
        <AIJobAnalyzer
          jobInput={jobInput}
          setJobInput={setJobInput}
          jdFile={jdFile}
          onFileUpload={handleFileUpload}
          onClearFile={() => setJdFile(null)}
          uploadProgress={uploadProgress}
          loading={aiLoading}
          error={aiError}
          jobAnalysis={jobAnalysis}
          onBuildResume={handleBuildAIResume}
          onBack={handleBack}
        />
      )}

      {/* Step 4: Objective Selection */}
      {step === 'objective-select' && (
        <div className="objective-selection-container">
          <div className="analyzer-header">
            <h2>Select Career Objective</h2>
            <p className="subtitle">Choose the Gemini-enhanced objective you want on your resume before preview.</p>
          </div>

          {aiError && (
            <div className="error-message">{aiError}</div>
          )}

          <div className="objective-suggestions-grid">
            {objectiveSuggestions.map((objectiveText, index) => (
              <button
                key={`${index}-${objectiveText.slice(0, 20)}`}
                type="button"
                className={`objective-card ${selectedObjective === objectiveText ? 'selected' : ''}`}
                onClick={() => handleObjectivePick(objectiveText)}
              >
                <span className="objective-card-index">Option {index + 1}</span>
                <p>{objectiveText}</p>
              </button>
            ))}
          </div>

          <div className="objective-editor-section">
            <label htmlFor="custom-objective">Selected objective (editable)</label>
            <textarea
              id="custom-objective"
              value={customObjective}
              onChange={(e) => setCustomObjective(e.target.value)}
              placeholder="Edit objective or write your own..."
              rows={4}
            />
          </div>

          <div className="objective-actions">
            <button className="back-btn" onClick={handleBack}>Back</button>
            <button
              className="preview-btn"
              onClick={handleBuildAIResume}
              disabled={aiLoading}
            >
              {aiLoading ? 'Regenerating...' : 'Regenerate Suggestions'}
            </button>
            <button className="download-btn" onClick={handleContinueToPreview}>
              Continue to Preview
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Resume Preview */}
      {step === 'preview' && (
        <>
          <ResumePreview
            resumeData={resumeData}
            templateType={templateType}
            onBack={handleBack}
          />

          {/* AI Re-optimize Button in Preview */}
          {aiOptimizedResume && (
            <div className="preview-actions">
              <button
                className="ai-optimize-btn"
                onClick={() => setStep('ai-optimize')}
              >
                🤖 View AI Analysis
              </button>
            </div>
          )}
        </>
      )}

      {/* Step 6: AI Optimization Results (Optional) */}
      {step === 'ai-optimize' && aiOptimizedResume && (
        <AIResumeOptimizer
          aiResume={aiOptimizedResume}
          onBack={handleBack}
          onApply={() => setStep('preview')}
        />
      )}
    </div>
  );
};

export default ResumeBuilder;