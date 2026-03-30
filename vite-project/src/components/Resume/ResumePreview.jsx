import React, { useRef } from 'react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import '../../pages/Student/Resume/Resume.css';

const ResumePreview = ({ resumeData, templateType, onBack }) => {
  const resumeRef = useRef();

  const toArray = (value) => {
    if (Array.isArray(value)) {
      return value.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
      return value.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return [];
  };

  const technicalSkills = toArray(resumeData.technical_skills);
  const toolSkills = toArray(resumeData.tools);
  const softSkills = toArray(resumeData.soft_skills);
  const fallbackSkills = toArray(resumeData.skills);

  const mergedSkillSet = new Set([
    ...technicalSkills,
    ...toolSkills,
    ...softSkills,
    ...fallbackSkills,
  ]);
  const hasAnySkills = mergedSkillSet.size > 0;

  // Format phone number
  const formatPhone = (phone) => {
    if (!phone) return '';
    return phone.replace(/(\d{10})/, '$1') || phone;
  };

  // Filter empty items
  const hasEducation = resumeData.education && resumeData.education.some(e => e.school);
  const hasProjects = resumeData.projects && resumeData.projects.some(p => p.title);
  const hasCertifications = resumeData.certifications && resumeData.certifications.some(c => c.name);
  const hasAchievements = resumeData.achievements && resumeData.achievements.length > 0;
  const hasLanguages = resumeData.languages && resumeData.languages.length > 0;

  const clampWords = (text, maxWords = 45) => {
    if (!text || typeof text !== 'string') return '';
    const words = text.trim().split(/\s+/);
    if (words.length <= maxWords) return text.trim();
    return `${words.slice(0, maxWords).join(' ')}...`;
  };

  const toBulletPoints = (text) => {
    if (!text || typeof text !== 'string') return [];

    return text
      .split(/\n+/)
      .flatMap((line) => line.split(/(?<=[.!?])\s+/))
      .map((point) => point.trim())
      .filter(Boolean);
  };

  const compactSummary = clampWords(resumeData.summary, 55);
  const compactObjective = clampWords(resumeData.job_objective, 32);

  const internshipItems = (resumeData.internships || [])
    .filter((internship) => internship && (internship.position || internship.title || internship.company || internship.description))
    .slice(0, 2)
    .map((internship) => ({
      ...internship,
      description:
        internship.use_enhanced_description && internship.enhanced_description
          ? internship.enhanced_description
          : (internship.description || ''),
    }));

  const projectItems = (resumeData.projects || [])
    .filter((project) => project && project.title)
    .slice(0, 2)
    .map((project) => ({
      ...project,
      description:
        project.use_enhanced_description && project.enhanced_description
          ? project.enhanced_description
          : (project.description || ''),
    }));

  const certificationItems = (resumeData.certifications || [])
    .filter((cert) => cert && cert.name)
    .slice(0, 2);

  const achievementItems = (resumeData.achievements || [])
    .filter(Boolean)
    .slice(0, 3)
    .flatMap((item) => toBulletPoints(String(item)))
    .slice(0, 8);

  const languageItems = (resumeData.languages || []).filter(Boolean).slice(0, 4);

  const downloadPDF = async () => {
    const element = resumeRef.current;
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    const imgX = (pdfWidth - imgWidth * ratio) / 2;
    const imgY = 10;
    
    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
    pdf.save(`${(resumeData.name || 'Resume').replace(/\s+/g, '_')}_Resume.pdf`);
  };

  return (
    <div className="resume-preview-container">
      <div className="section-header">
        <h2>Professional Resume Preview</h2>
        <p>ATS-Optimized Format - Ready to Download</p>
      </div>

      <div ref={resumeRef} className="resume-document professional-resume">
        <style>
          {`
            .professional-resume {
              width: 210mm;
              min-height: 297mm;
              max-height: 297mm;
              overflow: hidden;
              margin: 0 auto;
              background: white;
              padding: 12mm 15mm;
              font-family: 'Arial', 'Helvetica', sans-serif;
              color: #1a1a1a;
              box-shadow: 0 5px 25px rgba(0,0,0,0.15);
              line-height: 1.25;
              font-size: 10pt;
            }

            /* Header Section */
            .resume-header-section {
              text-align: center;
              margin-bottom: 8pt;
              padding-bottom: 6pt;
              border-bottom: 2pt solid #1f3552;
            }

            .resume-header-inner {
              display: block;
            }

            .resume-header-inner.with-photo {
              display: flex;
              align-items: flex-start;
              justify-content: space-between;
              text-align: left;
              gap: 10pt;
            }

            .resume-header-text {
              flex: 1;
            }

            .resume-profile-photo {
              width: 64pt;
              height: 76pt;
              object-fit: cover;
              border-radius: 4pt;
              border: 1pt solid #d1d5db;
            }

            .resume-full-name {
              font-size: 20pt;
              font-weight: 700;
              color: #1a1a1a;
              margin: 0 0 2pt 0;
              letter-spacing: 0.2px;
              font-family: 'Arial', sans-serif;
            }

            .resume-contact-line {
              font-size: 9pt;
              color: #303030;
              margin: 1pt 0;
              letter-spacing: 0;
            }

            .contact-divider {
              margin: 0 5pt;
              color: #666;
            }

            /* Section Styling */
            .resume-section {
              margin-bottom: 8pt;
              page-break-inside: avoid;
            }

            .resume-section-title {
              font-size: 11pt;
              font-weight: 700;
              color: #1a1a1a;
              text-transform: uppercase;
              border-bottom: 1.2pt solid #1f3552;
              padding-bottom: 3pt;
              margin-bottom: 5pt;
              letter-spacing: 0.8px;
              font-family: 'Arial', sans-serif;
            }

            .summary-text {
              font-size: 10pt;
              line-height: 1.28;
              color: #1a1a1a;
              text-align: justify;
              margin-bottom: 6pt;
            }

            /* Entry Styling */
            .resume-entry {
              margin-bottom: 7pt;
              page-break-inside: avoid;
            }

            .entry-header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 2pt;
            }

            .entry-title {
              font-weight: 700;
              font-size: 10pt;
              color: #1a1a1a;
            }

            .entry-date {
              font-weight: 600;
              font-size: 9pt;
              color: #555;
            }

            .entry-subtitle {
              font-style: italic;
              font-size: 9.5pt;
              color: #2c3e50;
              margin-bottom: 2pt;
            }

            .entry-details {
              font-size: 9.5pt;
              color: #333;
              margin-bottom: 1pt;
            }

            .entry-description {
              font-size: 9.5pt;
              line-height: 1.25;
              color: #1a1a1a;
              margin-left: 10pt;
              margin-bottom: 3pt;
            }

            .bullet-point {
              margin-bottom: 2pt;
            }

            /* Skills Section */
            .skills-compact {
              font-size: 9.5pt;
              line-height: 1.25;
              color: #1a1a1a;
            }

            .skills-line {
              margin-bottom: 2pt;
            }

            .skills-label {
              font-weight: 700;
              color: #1f3552;
            }

            /* Achievement/Certification styling */
            .achievement-item {
              font-size: 9.5pt;
              color: #1a1a1a;
              margin-bottom: 3pt;
              line-height: 1.25;
            }

            .achievement-bullet {
              margin-left: 8pt;
              margin-bottom: 2pt;
            }

            /* Languages */
            .language-item {
              display: inline-block;
              margin-right: 10pt;
              font-size: 9.5pt;
              color: #333;
              margin-bottom: 2pt;
            }

            /* Highlighting important text */
            .highlight {
              font-weight: 600;
              color: #2c3e50;
            }

            /* Print optimization */
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            @media print {
              .professional-resume {
                box-shadow: none;
                margin: 0;
                min-height: 297mm;
                max-height: 297mm;
                overflow: hidden;
                padding: 15mm 18mm;
              }
            }
          `}
        </style>

        {/* Header */}
        <div className="resume-header-section">
          <div className={`resume-header-inner ${templateType === 2 && resumeData.photo ? 'with-photo' : ''}`}>
            <div className="resume-header-text">
              <div className="resume-full-name">
                {(resumeData.name || 'Your Name').toUpperCase()}
              </div>
              <div className="resume-contact-line">
                {resumeData.email && <span>{resumeData.email}</span>}
                {resumeData.email && resumeData.phone && <span className="contact-divider">•</span>}
                {resumeData.phone && <span>{formatPhone(resumeData.phone)}</span>}
                {(resumeData.email || resumeData.phone) && resumeData.location && <span className="contact-divider">•</span>}
                {resumeData.location && <span>{resumeData.location}</span>}
              </div>
              {(resumeData.linkedin || resumeData.github) && (
                <div className="resume-contact-line">
                  {resumeData.linkedin && <span>LinkedIn: {resumeData.linkedin}</span>}
                  {resumeData.linkedin && resumeData.github && <span className="contact-divider">•</span>}
                  {resumeData.github && <span>GitHub: {resumeData.github}</span>}
                </div>
              )}
            </div>

            {templateType === 2 && resumeData.photo && (
              <img src={resumeData.photo} alt="Candidate" className="resume-profile-photo" />
            )}
          </div>
        </div>

        {/* Professional Summary */}
        {compactSummary && (
          <div className="resume-section">
            <div className="resume-section-title">Professional Summary</div>
            <div className="summary-text">
              {compactSummary}
            </div>
          </div>
        )}

        {/* Career Objective */}
        {compactObjective && (
          <div className="resume-section">
            <div className="resume-section-title">Career Objective</div>
            <div className="summary-text">
              {compactObjective}
            </div>
          </div>
        )}

        {/* Skills */}
        {hasAnySkills && (
          <div className="resume-section">
            <div className="resume-section-title">Skills</div>
            <div className="skills-compact">
              {technicalSkills.length > 0 && (
                <div className="skills-line">
                  <span className="skills-label">Technical:</span> {technicalSkills.join(', ')}
                </div>
              )}
              {toolSkills.length > 0 && (
                <div className="skills-line">
                  <span className="skills-label">Tools:</span> {toolSkills.join(', ')}
                </div>
              )}
              {softSkills.length > 0 && (
                <div className="skills-line">
                  <span className="skills-label">Soft Skills:</span> {softSkills.join(', ')}
                </div>
              )}
              {technicalSkills.length === 0 && toolSkills.length === 0 && softSkills.length === 0 && fallbackSkills.length > 0 && (
                <div className="skills-line">
                  <span className="skills-label">Technical:</span> {fallbackSkills.join(', ')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Internships/Experience - Moved to appear before Projects */}
        {internshipItems.length > 0 && (
          <div className="resume-section">
            <div className="resume-section-title">Experience & Internships</div>
            {internshipItems.map((internship, index) => (
                <div key={index} className="resume-entry">
                  <div className="entry-header">
                    <span className="entry-title">{internship.position || internship.title || 'Intern'}</span>
                    {internship.duration && <span className="entry-date">{internship.duration}</span>}
                  </div>
                  {internship.company && (
                    <div className="entry-subtitle">{internship.company}</div>
                  )}
                  {internship.description && (
                    <div className="entry-description">
                      {toBulletPoints(internship.description).map((point, i) => (
                        <div key={i} className="bullet-point">
                          • {point}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
            ))}
          </div>
        )}

        {/* Projects */}
        {projectItems.length > 0 && (
          <div className="resume-section">
            <div className="resume-section-title">Projects</div>
            {projectItems.map((project, index) => (
                <div key={index} className="resume-entry">
                  <div className="entry-header">
                    <span className="entry-title">{project.title}</span>
                  </div>
                  {project.technologies && (
                    <div className="entry-subtitle">
                      <span className="highlight">Tech Stack:</span> {project.technologies}
                    </div>
                  )}
                  {project.description && (
                    <div className="entry-description">
                      {toBulletPoints(project.description).map((point, i) => (
                        <div key={i} className="bullet-point">
                          • {point}
                        </div>
                      ))}
                    </div>
                  )}
                  {project.github && (
                    <div className="entry-details">
                      <span className="highlight">Repository:</span> {project.github}
                    </div>
                  )}
                </div>
            ))}
          </div>
        )}

        {/* Education */}
        {hasEducation && (
          <div className="resume-section">
            <div className="resume-section-title">Education</div>
            {resumeData.education.map((edu, index) => (
              edu.school && (
                <div key={index} className="resume-entry">
                  <div className="entry-header">
                    <span className="entry-title">{edu.school}</span>
                    <span className="entry-date">{edu.year || ''}</span>
                  </div>
                  <div className="entry-subtitle">
                    {edu.branch && edu.cgpa ? (
                      <span>{edu.branch} • CGPA: {edu.cgpa}</span>
                    ) : edu.branch ? (
                      <span>{edu.branch}</span>
                    ) : edu.cgpa ? (
                      <span>CGPA: {edu.cgpa}</span>
                    ) : null}
                  </div>
                </div>
              )
            ))}
          </div>
        )}

        {/* Certifications */}
        {certificationItems.length > 0 && (
          <div className="resume-section">
            <div className="resume-section-title">Certifications & Awards</div>
            {certificationItems.map((cert, index) => (
                <div key={index} className="resume-entry">
                  <div className="entry-header">
                    <span className="entry-title">{cert.name}</span>
                    <span className="entry-date">{cert.year || ''}</span>
                  </div>
                  {cert.organization && (
                    <div className="entry-subtitle">{cert.organization}</div>
                  )}
                </div>
            ))}
          </div>
        )}

        {/* Achievements */}
        {achievementItems.length > 0 && (
          <div className="resume-section">
            <div className="resume-section-title">Key Achievements</div>
            {achievementItems.map((achievement, index) => (
                <div key={index} className="achievement-item">
                  <div className="achievement-bullet">• {achievement}</div>
                </div>
            ))}
          </div>
        )}

        {/* Languages */}
        {languageItems.length > 0 && (
          <div className="resume-section">
            <div className="resume-section-title">Languages</div>
            <div>
              {languageItems.map((lang, index) => (
                <span key={index} className="language-item">
                  {lang}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="preview-actions">
        <button className="back-btn" onClick={onBack}>
          ← Back to Editing
        </button>
        <button className="download-btn" onClick={downloadPDF}>
          ⬇ Download as PDF
        </button>
      </div>
    </div>
  );
};

export default ResumePreview;