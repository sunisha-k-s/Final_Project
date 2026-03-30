import React, { useState, useEffect, useRef } from 'react';
import {
  getStudentRegistrationDetails,
  getResumeLanguages,
  enhanceProjectDescriptionWithAI,
  enhanceInternshipDescriptionWithAI,
  enhanceAchievementWithAI,
} from '../../services/studentServices';
import { searchSkills } from '../../utils/skillsDatabase';
import './ResumeCredentials.css';

// College name mapping for old abbreviated values
const COLLEGE_NAME_MAP = {
  'GECI': 'Government Engineering College Idukki',
  'geci': 'Government Engineering College Idukki',
};

const getFullCollegeName = (collegeName) => {
  return COLLEGE_NAME_MAP[collegeName] || collegeName;
};

const SKILL_BUCKETS = {
  technical: { label: 'Technical Skills', icon: '💻' },
  soft: { label: 'Soft Skills', icon: '🤝' },
  tools: { label: 'Tools', icon: '🛠️' },
};

const EMPTY_BUCKET_SKILLS = {
  technical: [],
  soft: [],
  tools: [],
};

const TECHNICAL_KEYS = new Set([
  'technical_skills',
  'frameworks_libraries',
  'databases',
  'methodologies',
]);

const mapCategoryToBucket = (categoryKey) => {
  if (categoryKey === 'soft_skills') return 'soft';
  if (categoryKey === 'tools') return 'tools';
  if (TECHNICAL_KEYS.has(categoryKey)) return 'technical';
  return 'technical';
};

const ResumeCredentials = ({ initialData, templateType, onNext, onBack, loading }) => {
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    summary: '',
    skills: '',
    technical_skills: [],
    tools: [],
    soft_skills: [],
    categorized_skills: EMPTY_BUCKET_SKILLS,
    photo: initialData?.photo || null,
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
    internships: [{
      company: '',
      position: '',
      duration: '',
      description: '',
      enhanced_description: '',
      use_enhanced_description: false,
    }],
    certifications: [{
      name: '',
      organization: '',
      year: ''
    }],
    achievements: [''],
    languages: ['']
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [hasFetchedData, setHasFetchedData] = useState(false);
  const [languageOptions, setLanguageOptions] = useState([]);
  const [skillQuery, setSkillQuery] = useState('');
  const [selectedSkillsByCategory, setSelectedSkillsByCategory] = useState(EMPTY_BUCKET_SKILLS);
  const [enhancingProjectIndex, setEnhancingProjectIndex] = useState(null);
  const [projectEnhancements, setProjectEnhancements] = useState({});
  const [projectEnhancementCounts, setProjectEnhancementCounts] = useState({});
  const [showEnhancedPreview, setShowEnhancedPreview] = useState({});
  const [enhancingInternshipIndex, setEnhancingInternshipIndex] = useState(null);
  const [internshipEnhancements, setInternshipEnhancements] = useState({});
  const [internshipEnhancementCounts, setInternshipEnhancementCounts] = useState({});
  const [showInternshipEnhancedPreview, setShowInternshipEnhancedPreview] = useState({});
  const [enhancingAchievementIndex, setEnhancingAchievementIndex] = useState(null);
  const [achievementEnhancements, setAchievementEnhancements] = useState({});
  const [achievementEnhancementCounts, setAchievementEnhancementCounts] = useState({});
  const [showAchievementEnhancedPreview, setShowAchievementEnhancedPreview] = useState({});
  const initializedRef = useRef(false);

  const isValidIndianMobile = (phone) => {
    const digitsOnly = phone.replace(/\D/g, '');

    if (digitsOnly.length === 10) {
      return /^\d{10}$/.test(digitsOnly);
    }

    if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
      return /^\d{10}$/.test(digitsOnly.slice(1));
    }

    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      return /^\d{10}$/.test(digitsOnly.slice(2));
    }

    return false;
  };

  const isValidUrl = (value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (error) {
      return false;
    }
  };

  const isValidLinkedInUrl = (value) => {
    if (!isValidUrl(value)) {
      return false;
    }

    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    const validHosts = ['linkedin.com', 'www.linkedin.com', 'in.linkedin.com'];
    const validPathPrefixes = ['/in/', '/pub/', '/company/', '/school/'];

    return validHosts.includes(host) && validPathPrefixes.some((prefix) => parsed.pathname.startsWith(prefix));
  };

  const isValidGitHubUrl = (value) => {
    if (!isValidUrl(value)) {
      return false;
    }

    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    if (!['github.com', 'www.github.com'].includes(host)) {
      return false;
    }

    const pathParts = parsed.pathname.split('/').filter(Boolean);
    return pathParts.length >= 1;
  };

  // Fetch data on mount
  useEffect(() => {
    if (initializedRef.current) {
      return;
    }
    initializedRef.current = true;

    fetchStudentData();
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    try {
      const languagesRes = await getResumeLanguages('');

      setLanguageOptions(languagesRes?.language_names || []);
    } catch (metadataError) {
      console.error('Error fetching resume metadata:', metadataError);
    }
  };

  // Fetch student registration data
  const fetchStudentData = async () => {
    try {
      setIsLoading(true);
      setLoadError('');
      
      const studentData = await getStudentRegistrationDetails();
      
      if (studentData) {
        setHasFetchedData(true);
        // Map registration data to form data
        const skillsArray = typeof studentData.profile?.skills === 'string' 
          ? studentData.profile.skills.split(',').map(s => s.trim())
          : Array.isArray(studentData.profile?.skills) 
            ? studentData.profile.skills 
            : [];

        setFormData(prev => ({
          ...prev,
          name: studentData.user?.name || '',
          email: studentData.user?.email || '',
          phone: studentData.resume?.phone || '',
          summary: studentData.resume?.key_strength || '',
          skills: skillsArray.join(', '),
          technical_skills: studentData.resume?.technical_skills || skillsArray,
          tools: studentData.resume?.tools || [],
          education: [{
            school: getFullCollegeName(studentData.profile?.college) || '',
            branch: studentData.profile?.course || '',
            cgpa: studentData.profile?.cgpa?.toString() || '',
            year: studentData.profile?.graduation_year?.toString() || ''
          }],
          projects: (studentData.resume?.projects || [{
            title: '',
            technologies: '',
            description: '',
            github: '',
            enhanced_description: '',
            use_enhanced_description: false,
          }]).map((project) => ({
            ...project,
            enhanced_description: project?.enhanced_description || '',
            use_enhanced_description: Boolean(project?.use_enhanced_description),
          })),
          internships: studentData.resume?.internships || [{
            company: '',
            position: '',
            duration: '',
            description: '',
            enhanced_description: '',
            use_enhanced_description: false,
          }],
          certifications: studentData.resume?.certifications || [{
            name: '',
            organization: '',
            year: ''
          }],
          achievements: studentData.resume?.achievements || [''],
          languages: studentData.resume?.languages || ['']
        }));

        const mergedTechnical = Array.from(
          new Set([
            ...(studentData.resume?.technical_skills || []),
            ...skillsArray,
          ].filter(Boolean))
        );

        const seeded = {
          ...EMPTY_BUCKET_SKILLS,
          technical: mergedTechnical,
          tools: studentData.resume?.tools || [],
        };
        setSelectedSkillsByCategory(seeded);
      }
    } catch (error) {
      console.error('Error fetching student data:', error);
      setLoadError('Could not load your profile data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle text input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handlePhotoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Please upload JPG, PNG, or WEBP image only');
      return;
    }

    const maxSizeInBytes = 2 * 1024 * 1024;
    if (file.size > maxSizeInBytes) {
      setPhotoError('Photo size must be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        photo: reader.result,
      }));
      setPhotoError('');
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({
      ...prev,
      photo: null,
    }));
    setPhotoError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle array field change (education, projects, etc.)
  const handleArrayChange = (section, index, field, value) => {
    setFormData(prev => {
      const updated = [...prev[section]];
      updated[index] = {
        ...updated[index],
        [field]: value
      };
      return {
        ...prev,
        [section]: updated
      };
    });

    // Keep enhancement in sync with manual edits.
    if (section === 'projects' && field === 'description') {
      setProjectEnhancements((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setShowEnhancedPreview((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }

    if (section === 'internships' && field === 'description') {
      setInternshipEnhancements((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setShowInternshipEnhancedPreview((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }

    const errorKey = `${section}_${index}_${field}`;
    if (errors[errorKey]) {
      setErrors((prev) => ({
        ...prev,
        [errorKey]: ''
      }));
    }
  };

  // Add new item to array field
  const addArrayItem = (section) => {
    const templates = {
      education: { school: '', branch: '', cgpa: '', year: '' },
      projects: { title: '', technologies: '', description: '', github: '', enhanced_description: '', use_enhanced_description: false },
      internships: { company: '', position: '', duration: '', description: '', enhanced_description: '', use_enhanced_description: false },
      certifications: { name: '', organization: '', year: '' },
      achievements: '',
      languages: ''
    };
    
    setFormData(prev => ({
      ...prev,
      [section]: [...prev[section], templates[section]]
    }));
  };

  // Remove item from array field
  const removeArrayItem = (section, index) => {
    setFormData(prev => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index)
    }));

    if (section === 'projects') {
      setProjectEnhancements((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setProjectEnhancementCounts((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setShowEnhancedPreview((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
    }

    if (section === 'internships') {
      setInternshipEnhancements((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setInternshipEnhancementCounts((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setShowInternshipEnhancedPreview((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
    }

    if (section === 'achievements') {
      setAchievementEnhancements((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setAchievementEnhancementCounts((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
      setShowAchievementEnhancedPreview((prev) => {
        const next = {};
        Object.entries(prev).forEach(([key, value]) => {
          const keyIndex = Number(key);
          if (keyIndex < index) next[keyIndex] = value;
          if (keyIndex > index) next[keyIndex - 1] = value;
        });
        return next;
      });
    }
  };

  // Handle array string field change
  const handleArrayStringChange = (section, index, value) => {
    setFormData(prev => {
      const updated = [...prev[section]];
      updated[index] = value;
      return {
        ...prev,
        [section]: updated
      };
    });

    if (section === 'achievements') {
      setAchievementEnhancements((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
      setShowAchievementEnhancedPreview((prev) => {
        if (!(index in prev)) {
          return prev;
        }
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }
  };

  // Enhance project description with AI
  const enhanceProjectDescription = async (index, isRegenerate = false) => {
    const project = formData.projects[index];
    if (!project.description.trim()) {
      alert('Please enter a project description first');
      return;
    }

    setEnhancingProjectIndex(index);
    try {
      const data = await enhanceProjectDescriptionWithAI({
        title: project.title || 'Project',
        description: project.description,
        technologies: project.technologies ? project.technologies.split(',').map(t => t.trim()) : [],
        job_title: formData.job_role || 'Software Developer',
        required_skills: formData.technical_skills || [],
        previous_enhanced_description: isRegenerate ? (projectEnhancements[index] || project.enhanced_description || '') : '',
        generation_count: (projectEnhancementCounts[index] || 0) + 1,
      });

      if (data.success) {
        setProjectEnhancements(prev => ({
          ...prev,
          [index]: data.enhanced_description
        }));
        setProjectEnhancementCounts(prev => ({
          ...prev,
          [index]: (prev[index] || 0) + 1,
        }));
        setShowEnhancedPreview(prev => ({
          ...prev,
          [index]: true,
        }));
      }
    } catch (error) {
      console.error('Error enhancing project:', error);
      alert('Failed to enhance project description. Please try again.');
    } finally {
      setEnhancingProjectIndex(null);
    }
  };

  const acceptEnhancedDescription = (index) => {
    const enhanced = projectEnhancements[index];
    if (!enhanced) return;

    setFormData((prev) => {
      const updatedProjects = [...(prev.projects || [])];
      updatedProjects[index] = {
        ...updatedProjects[index],
        enhanced_description: enhanced,
        use_enhanced_description: true,
      };

      return {
        ...prev,
        projects: updatedProjects,
      };
    });

    setShowEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  const keepOriginalDescription = (index) => {
    setFormData((prev) => {
      const updatedProjects = [...(prev.projects || [])];
      updatedProjects[index] = {
        ...updatedProjects[index],
        use_enhanced_description: false,
      };

      return {
        ...prev,
        projects: updatedProjects,
      };
    });

    setShowEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  const enhanceInternshipDescription = async (index, isRegenerate = false) => {
    const internship = formData.internships[index];
    if (!internship.description.trim()) {
      alert('Please enter an internship description first');
      return;
    }

    setEnhancingInternshipIndex(index);
    try {
      const data = await enhanceInternshipDescriptionWithAI({
        company: internship.company || 'Company',
        position: internship.position || 'Intern',
        duration: internship.duration || '',
        description: internship.description,
        job_title: formData.job_role || 'Software Developer',
        required_skills: formData.technical_skills || [],
        previous_enhanced_description: isRegenerate ? (internshipEnhancements[index] || internship.enhanced_description || '') : '',
        generation_count: (internshipEnhancementCounts[index] || 0) + 1,
      });

      if (data.success) {
        setInternshipEnhancements((prev) => ({
          ...prev,
          [index]: data.enhanced_description,
        }));
        setInternshipEnhancementCounts((prev) => ({
          ...prev,
          [index]: (prev[index] || 0) + 1,
        }));
        setShowInternshipEnhancedPreview((prev) => ({
          ...prev,
          [index]: true,
        }));
      }
    } catch (error) {
      console.error('Error enhancing internship:', error);
      alert('Failed to enhance internship description. Please try again.');
    } finally {
      setEnhancingInternshipIndex(null);
    }
  };

  const acceptEnhancedInternshipDescription = (index) => {
    const enhanced = internshipEnhancements[index];
    if (!enhanced) return;

    setFormData((prev) => {
      const updated = [...(prev.internships || [])];
      updated[index] = {
        ...updated[index],
        enhanced_description: enhanced,
        use_enhanced_description: true,
      };
      return {
        ...prev,
        internships: updated,
      };
    });

    setShowInternshipEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  const keepOriginalInternshipDescription = (index) => {
    setFormData((prev) => {
      const updated = [...(prev.internships || [])];
      updated[index] = {
        ...updated[index],
        use_enhanced_description: false,
      };
      return {
        ...prev,
        internships: updated,
      };
    });

    setShowInternshipEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  const enhanceAchievement = async (index, isRegenerate = false) => {
    const achievement = (formData.achievements[index] || '').trim();
    if (!achievement) {
      alert('Please enter an achievement first');
      return;
    }

    setEnhancingAchievementIndex(index);
    try {
      const data = await enhanceAchievementWithAI({
        achievement,
        job_title: formData.job_role || 'Software Developer',
        required_skills: formData.technical_skills || [],
        previous_enhanced_description: isRegenerate ? (achievementEnhancements[index] || '') : '',
        generation_count: (achievementEnhancementCounts[index] || 0) + 1,
      });

      if (data.success) {
        setAchievementEnhancements((prev) => ({
          ...prev,
          [index]: data.enhanced_achievement,
        }));
        setAchievementEnhancementCounts((prev) => ({
          ...prev,
          [index]: (prev[index] || 0) + 1,
        }));
        setShowAchievementEnhancedPreview((prev) => ({
          ...prev,
          [index]: true,
        }));
      }
    } catch (error) {
      console.error('Error enhancing achievement:', error);
      alert('Failed to enhance achievement. Please try again.');
    } finally {
      setEnhancingAchievementIndex(null);
    }
  };

  const acceptEnhancedAchievement = (index) => {
    const enhanced = achievementEnhancements[index];
    if (!enhanced) return;

    handleArrayStringChange('achievements', index, enhanced);
    setShowAchievementEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  const keepOriginalAchievement = (index) => {
    setShowAchievementEnhancedPreview((prev) => ({
      ...prev,
      [index]: false,
    }));
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
    if (formData.phone.trim() && !isValidIndianMobile(formData.phone)) {
      newErrors.phone = 'Enter a valid 10-digit phone number';
    }
    if (formData.linkedin.trim() && !isValidLinkedInUrl(formData.linkedin.trim())) {
      newErrors.linkedin = 'Enter a valid LinkedIn URL such as https://www.linkedin.com/in/yourprofile';
    }
    if (formData.github.trim() && !isValidGitHubUrl(formData.github.trim())) {
      newErrors.github = 'Enter a valid GitHub URL such as https://github.com/yourusername';
    }
    if (!formData.education[0]?.school) newErrors.education = 'At least one education entry required';

    formData.projects.forEach((project, index) => {
      if (project.github?.trim() && !isValidGitHubUrl(project.github.trim())) {
        newErrors[`projects_${index}_github`] = 'Enter a valid GitHub repository/profile URL';
      }
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = () => {
    const uniqueTechnicalSkills = Array.from(new Set((selectedSkillsByCategory.technical || []).filter(Boolean)));
    const uniqueSoftSkills = Array.from(new Set((selectedSkillsByCategory.soft || []).filter(Boolean)));
    const uniqueTools = Array.from(new Set((selectedSkillsByCategory.tools || []).filter(Boolean)));
    const projectsWithPreviewEnhancement = (formData.projects || []).map((project, index) => ({
      ...project,
      enhanced_description: projectEnhancements[index] || project.enhanced_description || '',
      use_enhanced_description: Boolean(project.use_enhanced_description),
    }));
    const internshipsWithPreviewEnhancement = (formData.internships || []).map((internship, index) => ({
      ...internship,
      enhanced_description: internshipEnhancements[index] || internship.enhanced_description || '',
      use_enhanced_description: Boolean(internship.use_enhanced_description),
    }));

    if (validateForm()) {
      onNext({
        ...formData,
        projects: projectsWithPreviewEnhancement,
        internships: internshipsWithPreviewEnhancement,
        technical_skills: uniqueTechnicalSkills,
        tools: uniqueTools,
        soft_skills: uniqueSoftSkills,
        categorized_skills: selectedSkillsByCategory,
        skills: uniqueTechnicalSkills.join(', '),
      });
    }
  };

  const handleSkillSuggestionClick = (skill, categoryKey) => {
    const bucket = mapCategoryToBucket(categoryKey);
    const current = selectedSkillsByCategory[bucket] || [];

    if (!current.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setSelectedSkillsByCategory((prev) => ({
        ...prev,
        [bucket]: [...(prev[bucket] || []), skill],
      }));
    }

    setSkillQuery('');
  };

  const removeSelectedSkill = (bucket, skill) => {
    setSelectedSkillsByCategory((prev) => ({
      ...prev,
      [bucket]: (prev[bucket] || []).filter((item) => item !== skill),
    }));
  };

  const skillSuggestions = skillQuery.trim()
    ? searchSkills(skillQuery).slice(0, 12)
    : [];

  return (
    <div className="resume-credentials-container">
      {isLoading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <p>Loading your profile information...</p>
        </div>
      )}
      
      {loadError && (
        <div className="error-banner">
          <p>⚠️ {loadError}</p>
          <button onClick={fetchStudentData} className="btn-retry">Retry</button>
        </div>
      )}

      <div className="credentials-form">
        <h2>📋 Complete Your Profile Information</h2>
        <p className="subtitle">All fields marked with * are required</p>

        {/* BASIC INFORMATION */}
        <section className="form-section">
          <h3>👤 Basic Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter your full name"
                className={errors.name ? 'error' : ''}
                readOnly={hasFetchedData}
              />
              {errors.name && <span className="error-msg">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                className={errors.email ? 'error' : ''}
                readOnly={hasFetchedData}
              />
              {errors.email && <span className="error-msg">{errors.email}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter your phone number"
                className={errors.phone ? 'error' : ''}
                readOnly={hasFetchedData}
              />
              {errors.phone && <span className="error-msg">{errors.phone}</span>}
            </div>

            <div className="form-group">
              <label>Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="City, State"
                readOnly={hasFetchedData}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>LinkedIn URL</label>
              <input
                type="url"
                name="linkedin"
                value={formData.linkedin}
                onChange={handleInputChange}
                placeholder="https://linkedin.com/in/yourprofile"
                className={errors.linkedin ? 'error' : ''}
                readOnly={hasFetchedData}
              />
              {errors.linkedin && <span className="error-msg">{errors.linkedin}</span>}
            </div>

            <div className="form-group">
              <label>GitHub/Portfolio URL</label>
              <input
                type="url"
                name="github"
                value={formData.github}
                onChange={handleInputChange}
                placeholder="https://github.com/yourprofile"
                className={errors.github ? 'error' : ''}
                readOnly={hasFetchedData}
              />
              {errors.github && <span className="error-msg">{errors.github}</span>}
            </div>
          </div>

          {templateType === 2 && (
            <div className="photo-upload-panel">
              <label className="photo-upload-label">Resume Photo</label>
              <p className="photo-upload-help">
                Upload a professional headshot for the With Photo template.
              </p>

              <div className="photo-upload-content">
                {formData.photo ? (
                  <div className="photo-preview-wrap">
                    <img src={formData.photo} alt="Resume profile" className="photo-preview-image" />
                    <button type="button" className="btn-remove-inline" onClick={handleRemovePhoto}>
                      Remove Photo
                    </button>
                  </div>
                ) : (
                  <div className="photo-upload-empty">No photo selected</div>
                )}

                <div className="photo-upload-actions">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    onChange={handlePhotoUpload}
                  />
                </div>
              </div>

              {photoError && <span className="error-msg">{photoError}</span>}
            </div>
          )}

          <div className="form-group full-width">
            <label>Skills (categorized)</label>
            <small style={{ color: '#666', marginBottom: '10px', display: 'block' }}>
              Type letters to see matching skills, then click to add.
            </small>
            <input
              type="text"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              placeholder="Type a skill (e.g., py, react, communication, figma)"
            />

            {skillSuggestions.length > 0 && (
              <div className="quick-suggestions">
                {skillSuggestions.map((item) => (
                  <button
                    key={`${item.categoryKey}-${item.skill}`}
                    type="button"
                    className="btn-add"
                    style={{ marginRight: '8px', marginTop: '8px', padding: '6px 10px' }}
                    onClick={() => handleSkillSuggestionClick(item.skill, item.categoryKey)}
                    title={`${item.category}`}
                  >
                    {item.skill}
                  </button>
                ))}
              </div>
            )}

            {Object.entries(SKILL_BUCKETS).map(([bucketKey, meta]) => {
              const selected = selectedSkillsByCategory[bucketKey] || [];
              if (selected.length === 0) return null;

              return (
                <div key={bucketKey} style={{ marginTop: '10px' }}>
                  <label style={{ fontWeight: 600 }}>
                    {meta.icon} {meta.label}
                  </label>
                  <div className="quick-suggestions" style={{ marginTop: '6px' }}>
                    {selected.map((skill) => (
                      <button
                        key={`${bucketKey}-${skill}`}
                        type="button"
                        className="btn-remove-inline"
                        style={{ marginRight: '8px', marginTop: '8px', padding: '6px 10px' }}
                        onClick={() => removeSelectedSkill(bucketKey, skill)}
                        title="Click to remove"
                      >
                        {skill} ✕
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* EDUCATION */}
        <section className="form-section">
          <div className="section-header">
            <h3>🎓 Education *</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('education')}
              className="btn-add"
            >
              + Add Education
            </button>
          </div>

          {formData.education.map((edu, index) => (
            <div key={index} className="array-item">
              <div className="item-number">Education {index + 1}</div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>School/University *</label>
                  <input
                    type="text"
                    value={edu.school}
                    onChange={(e) => handleArrayChange('education', index, 'school', e.target.value)}
                    placeholder="Enter school/university name"
                    readOnly={hasFetchedData && index === 0}
                  />
                </div>

                <div className="form-group">
                  <label>Course/Branch *</label>
                  <input
                    type="text"
                    value={edu.branch}
                    onChange={(e) => handleArrayChange('education', index, 'branch', e.target.value)}
                    placeholder="e.g., B.Tech Computer Science"
                    readOnly={hasFetchedData && index === 0}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>CGPA/GPA</label>
                  <input
                    type="text"
                    value={edu.cgpa}
                    onChange={(e) => handleArrayChange('education', index, 'cgpa', e.target.value)}
                    placeholder="e.g., 3.8"
                    readOnly={hasFetchedData && index === 0}
                  />
                </div>

                <div className="form-group">
                  <label>Graduation Year</label>
                  <input
                    type="text"
                    value={edu.year}
                    onChange={(e) => handleArrayChange('education', index, 'year', e.target.value)}
                    placeholder="e.g., 2024"
                    readOnly={hasFetchedData && index === 0}
                  />
                </div>
              </div>

              {formData.education.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeArrayItem('education', index)}
                  className="btn-remove"
                >
                  ✕ Remove
                </button>
              )}
            </div>
          ))}
          {errors.education && <span className="error-msg">{errors.education}</span>}
        </section>

        {/* PROJECTS */}
        <section className="form-section">
          <div className="section-header">
            <h3>💻 Projects</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('projects')}
              className="btn-add"
            >
              + Add Project
            </button>
          </div>

          {formData.projects.map((project, index) => (
            <div key={index} className="array-item">
              <div className="item-number">Project {index + 1}</div>

              <div className="form-group full-width">
                <label>Project Title</label>
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) => handleArrayChange('projects', index, 'title', e.target.value)}
                  placeholder="Enter project title"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Technologies Used</label>
                  <input
                    type="text"
                    value={project.technologies}
                    onChange={(e) => handleArrayChange('projects', index, 'technologies', e.target.value)}
                    placeholder="e.g., React, Node.js, MongoDB"
                  />
                </div>

                <div className="form-group">
                  <label>GitHub Link</label>
                  <input
                    type="url"
                    value={project.github}
                    onChange={(e) => handleArrayChange('projects', index, 'github', e.target.value)}
                    placeholder="https://github.com/..."
                    className={errors[`projects_${index}_github`] ? 'error' : ''}
                  />
                  {errors[`projects_${index}_github`] && (
                    <span className="error-msg">{errors[`projects_${index}_github`]}</span>
                  )}
                </div>
              </div>

              <div className="form-group full-width">
                <label>Project Description</label>
                <textarea
                  value={project.description}
                  onChange={(e) => handleArrayChange('projects', index, 'description', e.target.value)}
                  placeholder="Describe your project..."
                  rows="2"
                />
                
                {project.description.trim() && (
                  <div className="enhancement-controls">
                    <button
                      type="button"
                      onClick={() => enhanceProjectDescription(index, Boolean(projectEnhancements[index] || project.enhanced_description))}
                      className="btn-enhance"
                      disabled={enhancingProjectIndex === index}
                    >
                      {enhancingProjectIndex === index
                        ? '⏳ Generating ATS version...'
                        : (projectEnhancements[index] || project.enhanced_description)
                          ? '✨ Regenerate ATS version'
                          : '✨ Generate ATS version for Resume Preview'}
                    </button>
                  </div>
                )}

                {showEnhancedPreview[index] && projectEnhancements[index] && (
                  <div className="enhancement-preview">
                    <div className="preview-header">
                      <h4>✨ AI-Enhanced Preview (ATS-Friendly)</h4>
                      <p className="preview-subtitle">Original vs Enhanced Version</p>
                    </div>

                    <div className="preview-comparison">
                      <div className="preview-item original">
                        <label className="preview-label">📝 Original</label>
                        <p className="preview-text">{project.description}</p>
                      </div>

                      <div className="preview-item enhanced">
                        <label className="preview-label">✨ Enhanced (ATS-Optimized)</label>
                        <p className="preview-text">{projectEnhancements[index]}</p>
                      </div>
                    </div>

                    <div className="preview-actions">
                      <button
                        type="button"
                        onClick={() => acceptEnhancedDescription(index)}
                        className="btn-accept"
                      >
                        ✓ Accept Enhanced Version
                      </button>
                      <button
                        type="button"
                        onClick={() => keepOriginalDescription(index)}
                        className="btn-cancel"
                      >
                        Keep Original
                      </button>
                      <button
                        type="button"
                        onClick={() => enhanceProjectDescription(index, true)}
                        className="btn-regenerate"
                        disabled={enhancingProjectIndex === index}
                      >
                        🔁 Regenerate (new wording)
                      </button>
                    </div>
                  </div>
                )}

                {!showEnhancedPreview[index] && (projectEnhancements[index] || project.enhanced_description) && (
                  <div className="enhancement-note">
                    ATS-friendly version is ready. Click Regenerate to get a different wording or generate again to review.
                  </div>
                )}
              </div>

              {formData.projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeArrayItem('projects', index)}
                  className="btn-remove"
                >
                  ✕ Remove
                </button>
              )}
            </div>
          ))}
        </section>

        {/* INTERNSHIPS */}
        <section className="form-section">
          <div className="section-header">
            <h3>🏢 Internships/Work Experience</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('internships')}
              className="btn-add"
            >
              + Add Experience
            </button>
          </div>

          {formData.internships.map((internship, index) => (
            <div key={index} className="array-item">
              <div className="item-number">Experience {index + 1}</div>

              <div className="form-row">
                <div className="form-group">
                  <label>Company Name</label>
                  <input
                    type="text"
                    value={internship.company}
                    onChange={(e) => handleArrayChange('internships', index, 'company', e.target.value)}
                    placeholder="Company name"
                  />
                </div>

                <div className="form-group">
                  <label>Position/Role</label>
                  <input
                    type="text"
                    value={internship.position}
                    onChange={(e) => handleArrayChange('internships', index, 'position', e.target.value)}
                    placeholder="Job title"
                  />
                </div>
              </div>

              <div className="form-group full-width">
                <label>Duration (e.g., Jan 2023 - Jun 2023)</label>
                <input
                  type="text"
                  value={internship.duration}
                  onChange={(e) => handleArrayChange('internships', index, 'duration', e.target.value)}
                  placeholder="Duration"
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  value={internship.description}
                  onChange={(e) => handleArrayChange('internships', index, 'description', e.target.value)}
                  placeholder="What did you do?"
                  rows="2"
                />

                {internship.description.trim() && (
                  <div className="enhancement-controls">
                    <button
                      type="button"
                      onClick={() => enhanceInternshipDescription(index, Boolean(internshipEnhancements[index] || internship.enhanced_description))}
                      className="btn-enhance"
                      disabled={enhancingInternshipIndex === index}
                    >
                      {enhancingInternshipIndex === index
                        ? '⏳ Generating ATS version...'
                        : (internshipEnhancements[index] || internship.enhanced_description)
                          ? '✨ Regenerate ATS version'
                          : '✨ Generate ATS version for Resume Preview'}
                    </button>
                  </div>
                )}

                {showInternshipEnhancedPreview[index] && internshipEnhancements[index] && (
                  <div className="enhancement-preview">
                    <div className="preview-header">
                      <h4>✨ AI-Enhanced Preview (ATS-Friendly)</h4>
                      <p className="preview-subtitle">Original vs Enhanced Version</p>
                    </div>

                    <div className="preview-comparison">
                      <div className="preview-item original">
                        <label className="preview-label">📝 Original</label>
                        <p className="preview-text">{internship.description}</p>
                      </div>

                      <div className="preview-item enhanced">
                        <label className="preview-label">✨ Enhanced (ATS-Optimized)</label>
                        <p className="preview-text">{internshipEnhancements[index]}</p>
                      </div>
                    </div>

                    <div className="preview-actions">
                      <button
                        type="button"
                        onClick={() => acceptEnhancedInternshipDescription(index)}
                        className="btn-accept"
                      >
                        ✓ Accept Enhanced Version
                      </button>
                      <button
                        type="button"
                        onClick={() => keepOriginalInternshipDescription(index)}
                        className="btn-cancel"
                      >
                        Keep Original
                      </button>
                      <button
                        type="button"
                        onClick={() => enhanceInternshipDescription(index, true)}
                        className="btn-regenerate"
                        disabled={enhancingInternshipIndex === index}
                      >
                        🔁 Regenerate (new wording)
                      </button>
                    </div>
                  </div>
                )}

                {!showInternshipEnhancedPreview[index] && (internshipEnhancements[index] || internship.enhanced_description) && (
                  <div className="enhancement-note">
                    ATS-friendly internship version is ready. Click Regenerate to get a different wording.
                  </div>
                )}
              </div>

              {formData.internships.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeArrayItem('internships', index)}
                  className="btn-remove"
                >
                  ✕ Remove
                </button>
              )}
            </div>
          ))}
        </section>

        {/* CERTIFICATIONS */}
        <section className="form-section">
          <div className="section-header">
            <h3>🏆 Certifications</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('certifications')}
              className="btn-add"
            >
              + Add Certification
            </button>
          </div>

          {formData.certifications.map((cert, index) => (
            <div key={index} className="array-item">
              <div className="item-number">Certification {index + 1}</div>

              <div className="form-row">
                <div className="form-group">
                  <label>Certification Name</label>
                  <input
                    type="text"
                    value={cert.name}
                    onChange={(e) => handleArrayChange('certifications', index, 'name', e.target.value)}
                    placeholder="Certification name"
                  />
                </div>

                <div className="form-group">
                  <label>Issued By</label>
                  <input
                    type="text"
                    value={cert.organization}
                    onChange={(e) => handleArrayChange('certifications', index, 'organization', e.target.value)}
                    placeholder="Organization name"
                  />
                </div>

                <div className="form-group">
                  <label>Year</label>
                  <input
                    type="text"
                    value={cert.year}
                    onChange={(e) => handleArrayChange('certifications', index, 'year', e.target.value)}
                    placeholder="Year"
                  />
                </div>
              </div>

              {formData.certifications.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeArrayItem('certifications', index)}
                  className="btn-remove"
                >
                  ✕ Remove
                </button>
              )}
            </div>
          ))}
        </section>

        {/* LANGUAGES */}
        <section className="form-section">
          <div className="section-header">
            <h3>🌐 Languages</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('languages')}
              className="btn-add"
            >
              + Add Language
            </button>
          </div>

          <div className="form-group full-width">
            {formData.languages.map((language, index) => (
              <div key={index} className="language-item">
                <input
                  type="text"
                  value={language}
                  list="resume-language-options"
                  onChange={(e) => handleArrayStringChange('languages', index, e.target.value)}
                  placeholder="Language name"
                />
                {formData.languages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeArrayItem('languages', index)}
                    className="btn-remove-inline"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <datalist id="resume-language-options">
          {languageOptions.map((lang) => (
            <option key={lang} value={lang} />
          ))}
        </datalist>

        {/* ACHIEVEMENTS */}
        <section className="form-section">
          <div className="section-header">
            <h3>⭐ Achievements</h3>
            <button 
              type="button"
              onClick={() => addArrayItem('achievements')}
              className="btn-add"
            >
              + Add Achievement
            </button>
          </div>

          <div className="form-group full-width">
            {formData.achievements.map((achievement, index) => (
              <div key={index} className="achievement-item">
                <textarea
                  value={achievement}
                  onChange={(e) => handleArrayStringChange('achievements', index, e.target.value)}
                  placeholder="Describe your achievement"
                  rows="2"
                />

                {achievement.trim() && (
                  <div className="enhancement-controls">
                    <button
                      type="button"
                      onClick={() => enhanceAchievement(index, Boolean(achievementEnhancements[index]))}
                      className="btn-enhance"
                      disabled={enhancingAchievementIndex === index}
                    >
                      {enhancingAchievementIndex === index
                        ? '⏳ Generating ATS version...'
                        : achievementEnhancements[index]
                          ? '✨ Regenerate ATS version'
                          : '✨ Generate ATS version for Resume Preview'}
                    </button>
                  </div>
                )}

                {showAchievementEnhancedPreview[index] && achievementEnhancements[index] && (
                  <div className="enhancement-preview">
                    <div className="preview-header">
                      <h4>✨ AI-Enhanced Preview (ATS-Friendly)</h4>
                      <p className="preview-subtitle">Original vs Enhanced Version</p>
                    </div>

                    <div className="preview-comparison">
                      <div className="preview-item original">
                        <label className="preview-label">📝 Original</label>
                        <p className="preview-text">{achievement}</p>
                      </div>

                      <div className="preview-item enhanced">
                        <label className="preview-label">✨ Enhanced (ATS-Optimized)</label>
                        <p className="preview-text">{achievementEnhancements[index]}</p>
                      </div>
                    </div>

                    <div className="preview-actions">
                      <button
                        type="button"
                        onClick={() => acceptEnhancedAchievement(index)}
                        className="btn-accept"
                      >
                        ✓ Accept Enhanced Version
                      </button>
                      <button
                        type="button"
                        onClick={() => keepOriginalAchievement(index)}
                        className="btn-cancel"
                      >
                        Keep Original
                      </button>
                      <button
                        type="button"
                        onClick={() => enhanceAchievement(index, true)}
                        className="btn-regenerate"
                        disabled={enhancingAchievementIndex === index}
                      >
                        🔁 Regenerate (new wording)
                      </button>
                    </div>
                  </div>
                )}

                {!showAchievementEnhancedPreview[index] && achievementEnhancements[index] && (
                  <div className="enhancement-note">
                    ATS-friendly achievement version is ready. Click Regenerate to get a different wording.
                  </div>
                )}
                {formData.achievements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeArrayItem('achievements', index)}
                    className="btn-remove"
                  >
                    ✕ Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ACTION BUTTONS */}
        <div className="action-buttons">
          <button 
            type="button"
            onClick={onBack}
            className="btn btn-back"
            disabled={loading}
          >
            ← Back
          </button>
          <button 
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? '⏳ Processing...' : 'Continue to AI Resume Builder →'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResumeCredentials;