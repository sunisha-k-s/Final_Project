import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar/Navbar';
import '../../../src/styles/ProfileSettings.css';
import { FaEdit, FaSave, FaTimes, FaLinkedin, FaGithub, FaUser } from 'react-icons/fa';
import * as studentServices from '../../services/studentServices';

const Profile = () => {
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    skills: [],
    github_url: '',
    linkedin_url: '',
  });

  const [skillInput, setSkillInput] = useState('');

  // Fetch user data on mount
  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await studentServices.getCurrentUserWithProfile();
      
      setUserData(data);
      setFormData({
        email: data.email || '',
        phone: data.phone || '',
        skills: (Array.isArray(data.skills) ? data.skills : []) || [],
        github_url: data.github_url || '',
        linkedin_url: data.linkedin_url || '',
      });
    } catch (err) {
      console.error('Error fetching user data:', err);
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddSkill = () => {
    if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
      setFormData(prev => ({
        ...prev,
        skills: [...prev.skills, skillInput.trim()]
      }));
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      await studentServices.updateUserProfile({
        email: formData.email,
        phone: formData.phone,
        skills: formData.skills,
      });

      setSuccess('Profile updated successfully!');
      setEditMode(false);
      await fetchUserData();
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page-wrapper">
        <Navbar />
        <div className="profile-settings-container">
          <div className="loading">Loading profile...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page-wrapper">
      <Navbar />
      <div className="profile-settings-container">
        {/* Header */}
        <div className="ps-header">
          <div className="ps-header-content">
            <FaUser className="ps-header-icon" />
            <div>
              <h1>My Profile</h1>
              <p>View and manage your profile information</p>
            </div>
          </div>
          <button
            className={`ps-edit-btn ${editMode ? 'cancel' : ''}`}
            onClick={() => {
              if (editMode) {
                setFormData({
                  email: userData.email || '',
                  phone: userData.phone || '',
                  skills: (Array.isArray(userData.skills) ? userData.skills : []) || [],
                  github_url: userData.github_url || '',
                  linkedin_url: userData.linkedin_url || '',
                });
              }
              setEditMode(!editMode);
            }}
          >
            {editMode ? (
              <>
                <FaTimes /> Cancel
              </>
            ) : (
              <>
                <FaEdit /> Edit Profile
              </>
            )}
          </button>
        </div>

        {/* Messages */}
        {error && <div className="ps-error-message">{error}</div>}
        {success && <div className="ps-success-message">{success}</div>}

        {/* Main Content */}
        <div className="ps-content">
          {/* Left: Personal Info */}
          <div className="ps-section">
            <h2>Personal Information</h2>
            <div className="ps-info-row read-only">
              <label>Name</label>
              <div className="ps-info-value">{userData?.name}</div>
            </div>

            <div className="ps-info-row">
              <label>Email Address</label>
              {editMode ? (
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter email"
                />
              ) : (
                <div className="ps-info-value">{formData.email}</div>
              )}
            </div>

            <div className="ps-info-row">
              <label>Phone Number</label>
              {editMode ? (
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Enter phone number"
                />
              ) : (
                <div className="ps-info-value">{formData.phone || 'Not provided'}</div>
              )}
            </div>

            <hr className="ps-divider" />
            <h3>Account Status</h3>
            <div className="ps-info-row read-only">
              <label>User ID</label>
              <div className="ps-info-value">{userData?.id}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>Role</label>
              <div className="ps-info-value">
                <span className="ps-badge student">{userData?.role?.toUpperCase()}</span>
              </div>
            </div>
          </div>

          {/* Right: Academic Info */}
          <div className="ps-section">
            <h2>Academic Information</h2>
            <div className="ps-info-row read-only">
              <label>University</label>
              <div className="ps-info-value">{userData?.university}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>College</label>
              <div className="ps-info-value">{userData?.college}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>Course</label>
              <div className="ps-info-value">{userData?.course}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>Branch</label>
              <div className="ps-info-value">{userData?.branch}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>KTU ID</label>
              <div className="ps-info-value">{userData?.ktu_id || 'Not provided'}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>Current Year</label>
              <div className="ps-info-value">{userData?.current_year}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>Graduation Year</label>
              <div className="ps-info-value">{userData?.graduation_year}</div>
            </div>
            <div className="ps-info-row read-only">
              <label>CGPA</label>
              <div className="ps-info-value">{userData?.cgpa}</div>
            </div>
          </div>
        </div>

        {/* Skills Section */}
        <div className="ps-skills-section">
          <h2>Technical Skills</h2>
          {editMode ? (
            <div className="ps-skills-edit">
              <div className="ps-skill-input-group">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddSkill()}
                  placeholder="Add a skill and press Enter"
                />
                <button onClick={handleAddSkill} className="ps-add-skill-btn">Add</button>
              </div>
              <div className="ps-skills-list">
                {formData.skills.map((skill, idx) => (
                  <div key={idx} className="ps-skill-tag">
                    {skill}
                    <button onClick={() => handleRemoveSkill(skill)}>×</button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="ps-skills-list">
              {formData.skills.length > 0 ? (
                formData.skills.map((skill, idx) => (
                  <div key={idx} className="ps-skill-tag">
                    {skill}
                  </div>
                ))
              ) : (
                <p className="ps-no-data">No skills added yet</p>
              )}
            </div>
          )}
        </div>

        {/* Social Links Section */}
        <div className="ps-social-section">
          <h2>Social Profiles</h2>
          <div className="ps-social-links">
            <div className="ps-info-row">
              <label>
                <FaGithub /> GitHub Profile
              </label>
              {editMode ? (
                <input
                  type="url"
                  name="github_url"
                  value={formData.github_url}
                  onChange={handleInputChange}
                  placeholder="https://github.com/username"
                />
              ) : (
                formData.github_url ? (
                  <a href={formData.github_url} target="_blank" rel="noopener noreferrer" className="ps-link">
                    {formData.github_url}
                  </a>
                ) : (
                  <div className="ps-info-value">Not provided</div>
                )
              )}
            </div>

            <div className="ps-info-row">
              <label>
                <FaLinkedin /> LinkedIn Profile
              </label>
              {editMode ? (
                <input
                  type="url"
                  name="linkedin_url"
                  value={formData.linkedin_url}
                  onChange={handleInputChange}
                  placeholder="https://linkedin.com/in/username"
                />
              ) : (
                formData.linkedin_url ? (
                  <a href={formData.linkedin_url} target="_blank" rel="noopener noreferrer" className="ps-link">
                    {formData.linkedin_url}
                  </a>
                ) : (
                  <div className="ps-info-value">Not provided</div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {editMode && (
          <div className="ps-action-buttons">
            <button
              className="ps-save-btn"
              onClick={handleSaveProfile}
              disabled={loading}
            >
              <FaSave /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              className="ps-cancel-btn"
              onClick={() => {
                setEditMode(false);
                setFormData({
                  email: userData.email || '',
                  phone: userData.phone || '',
                  skills: (Array.isArray(userData.skills) ? userData.skills : []) || [],
                  github_url: userData.github_url || '',
                  linkedin_url: userData.linkedin_url || '',
                });
              }}
            >
              <FaTimes /> Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
