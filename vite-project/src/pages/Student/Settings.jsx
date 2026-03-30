import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar/Navbar';
import '../../../src/styles/ProfileSettings.css';
import { FaCog, FaLock, FaBell, FaShieldAlt, FaTrash, FaEye, FaEyeSlash } from 'react-icons/fa';
import * as studentServices from '../../services/studentServices';

const Settings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [passwordData, setPasswordData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });

  const [preferences, setPreferences] = useState({
    email_notifications: true,
    quiz_reminders: true,
    interview_notifications: true,
    weekly_summary: false,
    profile_visibility: 'private', // 'public' or 'private'
  });

  // Load preferences from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('user_preferences');
    if (saved) {
      setPreferences(JSON.parse(saved));
    }
  }, []);

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePreferenceChange = (key) => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        [key]: typeof prev[key] === 'boolean' ? !prev[key] : prev[key]
      };
      localStorage.setItem('user_preferences', JSON.stringify(updated));
      return updated;
    });
  };

  const handleProfileVisibilityChange = (value) => {
    setPreferences(prev => {
      const updated = {
        ...prev,
        profile_visibility: value
      };
      localStorage.setItem('user_preferences', JSON.stringify(updated));
      return updated;
    });
  };

  const handleChangePassword = async () => {
    try {
      // Validation
      if (!passwordData.old_password || !passwordData.new_password) {
        setError('Please fill in all password fields');
        return;
      }

      if (passwordData.new_password !== passwordData.confirm_password) {
        setError('New passwords do not match');
        return;
      }

      if (passwordData.new_password.length < 6) {
        setError('Password must be at least 6 characters long');
        return;
      }

      if (passwordData.old_password === passwordData.new_password) {
        setError('New password must be different from current password');
        return;
      }

      setLoading(true);
      setError(null);
      
      await studentServices.changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
      });

      setSuccess('Password changed successfully!');
      setPasswordData({
        old_password: '',
        new_password: '',
        confirm_password: '',
      });
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Password change error:', err);
      setError(err.message || 'Failed to change password');
      setSuccess(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadData = () => {
    const userData = {
      profile: localStorage.getItem('user'),
      preferences: localStorage.getItem('user_preferences'),
      timestamp: new Date().toISOString(),
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `user-data-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = () => {
    if (window.confirm('Are you sure you want to delete your account? This cannot be undone.')) {
      setError('Account deletion feature coming soon. Please contact admin.');
    }
  };

  return (
    <div className="profile-page-wrapper">
      <Navbar />
      <div className="profile-settings-container">
        {/* Header */}
        <div className="ps-header">
          <div className="ps-header-content">
            <FaCog className="ps-header-icon" />
            <div>
              <h1>Settings</h1>
              <p>Manage your account preferences and security</p>
            </div>
          </div>
        </div>

        {/* Messages */}
        {error && <div className="ps-error-message">{error}</div>}
        {success && <div className="ps-success-message">{success}</div>}

        <div className="ps-settings-content">
          {/* Left Column: Security & Password */}
          <div className="ps-settings-panel">
            <div className="ps-panel-title">
              <FaLock /> Security & Password
            </div>

            <div className="ps-settings-group">
              <label>Current Password</label>
              <div className="ps-password-input-group">
                <input
                  type={showPasswords.old ? 'text' : 'password'}
                  name="old_password"
                  value={passwordData.old_password}
                  onChange={handlePasswordChange}
                  placeholder="Enter current password"
                />
                <button
                  className="ps-password-toggle"
                  onClick={() => setShowPasswords(prev => ({ ...prev, old: !prev.old }))}
                >
                  {showPasswords.old ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <div className="ps-settings-group">
              <label>New Password</label>
              <div className="ps-password-input-group">
                <input
                  type={showPasswords.new ? 'text' : 'password'}
                  name="new_password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange}
                  placeholder="Enter new password"
                />
                <button
                  className="ps-password-toggle"
                  onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                >
                  {showPasswords.new ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <div className="ps-settings-group">
              <label>Confirm New Password</label>
              <div className="ps-password-input-group">
                <input
                  type={showPasswords.confirm ? 'text' : 'password'}
                  name="confirm_password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordChange}
                  placeholder="Confirm new password"
                />
                <button
                  className="ps-password-toggle"
                  onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                >
                  {showPasswords.confirm ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <button
              className="ps-btn ps-btn-primary"
              onClick={handleChangePassword}
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </div>

          {/* Right Column: Notifications & Privacy */}
          <div className="ps-settings-panel">
            <div className="ps-panel-title">
              <FaBell /> Notification Preferences
            </div>

            <div className="ps-preference-item">
              <div className="ps-preference-label">
                <span>Email Notifications</span>
                <small>Receive general updates via email</small>
              </div>
              <label className="ps-toggle">
                <input
                  type="checkbox"
                  checked={preferences.email_notifications}
                  onChange={() => handlePreferenceChange('email_notifications')}
                />
                <span className="ps-toggle-slider"></span>
              </label>
            </div>

            <div className="ps-preference-item">
              <div className="ps-preference-label">
                <span>Quiz Reminders</span>
                <small>Get notified about upcoming quizzes</small>
              </div>
              <label className="ps-toggle">
                <input
                  type="checkbox"
                  checked={preferences.quiz_reminders}
                  onChange={() => handlePreferenceChange('quiz_reminders')}
                />
                <span className="ps-toggle-slider"></span>
              </label>
            </div>

            <div className="ps-preference-item">
              <div className="ps-preference-label">
                <span>Interview Notifications</span>
                <small>Receive alerts about mock interviews</small>
              </div>
              <label className="ps-toggle">
                <input
                  type="checkbox"
                  checked={preferences.interview_notifications}
                  onChange={() => handlePreferenceChange('interview_notifications')}
                />
                <span className="ps-toggle-slider"></span>
              </label>
            </div>

            <div className="ps-preference-item">
              <div className="ps-preference-label">
                <span>Weekly Summary</span>
                <small>Receive a weekly progress summary</small>
              </div>
              <label className="ps-toggle">
                <input
                  type="checkbox"
                  checked={preferences.weekly_summary}
                  onChange={() => handlePreferenceChange('weekly_summary')}
                />
                <span className="ps-toggle-slider"></span>
              </label>
            </div>
          </div>
        </div>

        {/* Privacy & Security Section */}
        <div className="ps-settings-panel ps-full-width">
          <div className="ps-panel-title">
            <FaShieldAlt /> Privacy & Security
          </div>

          <div className="ps-privacy-section">
            <div className="ps-privacy-item">
              <h3>Profile Visibility</h3>
              <p>Control who can view your profile</p>
              <div className="ps-radio-group">
                <label className="ps-radio-option">
                  <input
                    type="radio"
                    name="visibility"
                    value="private"
                    checked={preferences.profile_visibility === 'private'}
                    onChange={(e) => handleProfileVisibilityChange(e.target.value)}
                  />
                  <span>Private</span>
                  <small>Only you and admins can view</small>
                </label>

                <label className="ps-radio-option">
                  <input
                    type="radio"
                    name="visibility"
                    value="public"
                    checked={preferences.profile_visibility === 'public'}
                    onChange={(e) => handleProfileVisibilityChange(e.target.value)}
                  />
                  <span>Public</span>
                  <small>Trainers and other students can view</small>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="ps-danger-zone">
          <h2>Danger Zone</h2>
          <p>These actions are irreversible. Proceed with caution.</p>

          <div className="ps-danger-actions">
            <button className="ps-danger-btn secondary" onClick={handleDownloadData}>
              <FaTrash /> Download My Data
            </button>

            <button className="ps-danger-btn" onClick={handleDeleteAccount}>
              <FaTrash /> Delete Account Permanently
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
