/**
 * Comprehensive Skills Database for Professional Resume
 * Organized by categories for better classification
 */

export const SKILLS_DATABASE = {
  technical_skills: {
    label: 'Technical Skills',
    icon: '💻',
    skills: [
      // Programming Languages
      'Python', 'JavaScript', 'Java', 'C', 'C++', 'C#',
      'TypeScript', 'Ruby', 'PHP', 'Go', 'Rust', 'Kotlin',
      'Swift', 'Objective-C', 'R', 'MATLAB', 'Scala', 'Perl',
      'Groovy', 'Lua', 'Bash', 'Shell Scripting',

      // Web Technologies
      'HTML5', 'CSS3', 'HTML', 'CSS',
      'React', 'Vue.js', 'Angular', 'Svelte', 'Next.js',
      'REST API', 'GraphQL', 'SOAP', 'Webpack', 'Babel',
      'jQuery', 'Bootstrap', 'Tailwind CSS', 'Material UI',

      // Backend & Frameworks
      'Node.js', 'Express.js', 'Django', 'Flask', 'FastAPI',
      'Spring Boot', 'Spring Framework', 'Laravel', 'ASP.NET',
      'Ruby on Rails', 'Sinatra', 'Falcon', 'Tornado',

      // Databases
      'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Firebase',
      'Oracle Database', 'SQL Server', 'MariaDB', 'DynamoDB',
      'Elasticsearch', 'Cassandra', 'Redis', 'Memcached',
      'Neo4j', 'CouchDB', 'JSONB', 'SQLite',

      // Core Concepts
      'Data Structures', 'Algorithms', 'Object Oriented Programming',
      'Functional Programming', 'Problem Solving', 'Design Patterns',
      'SOLID Principles', 'MVC Architecture', 'Microservices',
      'OOPS', 'Recursion', 'Dynamic Programming',

      // Cloud & DevOps
      'AWS', 'Azure', 'Google Cloud Platform', 'Heroku',
      'EC2', 'S3', 'Lambda', 'RDS', 'VPC', 'CloudFormation',
      'Azure App Service', 'Azure SQL Database', 'GCP Compute',
      'Cloud Functions', 'Cloud Storage', 'Cloud Run',

      // Containerization
      'Docker', 'Kubernetes', 'Docker Compose',
      'Helm', 'Podman', 'Container Orchestration',

      // Tools & Platforms
      'Git', 'GitHub', 'GitLab', 'Bitbucket', 'SVN',
      'CI/CD Pipelines', 'Jenkins', 'GitHub Actions', 'GitLab CI',
      'AWS CodePipeline', 'CircleCI', 'Travis CI',
      'Linux', 'Windows Server', 'macOS',
      'Linux Basics', 'Terminal/CLI', 'Command Line',

      // Testing
      'Unit Testing', 'Integration Testing', 'Jest', 'Mocha',
      'Chai', 'Pytest', 'JUnit', 'Selenium', 'Cypress',
      'Test-Driven Development', 'TDD', 'E2E Testing',
      'API Testing', 'Performance Testing', 'Load Testing',

      // Security
      'Network Security', 'Cyber Security', 'Authentication',
      'OAuth', 'JWT', 'SSL/TLS', 'Data Encryption',
      'OWASP', 'Penetration Testing', 'Security Best Practices',

      // Machine Learning & AI
      'Machine Learning', 'Deep Learning', 'Artificial Intelligence',
      'Data Analysis', 'Computer Vision', 'Natural Language Processing',
      'TensorFlow', 'PyTorch', 'Scikit-learn', 'Pandas',
      'NumPy', 'Matplotlib', 'Scipy', 'Keras',

      // Other Technical Skills
      'Operating Systems', 'Computer Networks',
      'System Design', 'Distributed Systems',
      'Big Data', 'Hadoop', 'Spark', 'Hive',
      'Web Scraping', 'Regular Expressions', 'XML', 'JSON',
    ]
  },

  soft_skills: {
    label: 'Soft Skills',
    icon: '🤝',
    skills: [
      'Communication', 'Leadership', 'Team Collaboration',
      'Problem Solving', 'Time Management', 'Critical Thinking',
      'Creativity', 'Adaptability', 'Initiative',
      'Attention to Detail', 'Work Ethic', 'Reliability',
      'Conflict Resolution', 'Negotiation', 'Presentation Skills',
      'Active Listening', 'Interpersonal Skills', 'Empathy',
      'Patience', 'Enthusiasm', 'Analytical Thinking',
      'Decision Making', 'Planning', 'Organization',
      'Stress Management', 'Self-Motivation', 'Continuous Learning',
      'Mentoring', 'Coaching', 'Team Building',
      'Customer Service', 'Professional Development',
    ]
  },

  tools: {
    label: 'Tools & Software',
    icon: '🛠️',
    skills: [
      // Version Control
      'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Subversion', 'SVN',

      // IDEs & Editors
      'Visual Studio Code', 'IntelliJ IDEA', 'PyCharm',
      'Visual Studio', 'Sublime Text', 'Atom', 'Vim', 'Neovim',

      // Project Management
      'Jira', 'Trello', 'Asana', 'Monday.com', 'Notion',
      'Slack', 'Microsoft Teams', 'Confluence',

      // Database Tools
      'MySQL Workbench', 'pgAdmin', 'MongoDB Compass',
      'DBeaver', 'Sequel Pro', 'SQL Server Management Studio',

      // API Development
      'Postman', 'Insomnia', 'Swagger', 'Swagger UI',
      'Apiary', 'Thunder Client',

      // Design & Prototyping
      'Figma', 'Adobe XD', 'Sketch', 'InVision',
      'Adobe Photoshop', 'Adobe Illustrator', 'Gimp',

      // Documentation
      'Markdown', 'LaTeX', 'Sphinx', 'Jekyll',

      // Other Tools
      'NPM', 'Yarn', 'Maven', 'Gradle', 'Docker',
      'VirtualBox', 'Vagrant', 'Ansible', 'Terraform',
      'Log4j', 'SLF4J', 'New Relic', 'Datadog',
    ]
  },

  databases: {
    label: 'Databases & Data Stores',
    icon: '🗄️',
    skills: [
      // Relational
      'SQL', 'MySQL', 'PostgreSQL', 'Oracle Database',
      'SQL Server', 'MariaDB', 'SQLite', 'H2',

      // NoSQL
      'MongoDB', 'Firebase', 'DynamoDB', 'Cassandra',
      'CouchDB', 'Neo4j', 'Redis', 'Memcached',
      'Elasticsearch', 'Hbase', 'Couchbase',

      // Data Warehousing
      'BigQuery', 'Redshift', 'Snowflake', 'Apache Hive',
      'Apache Spark', 'Hadoop',
    ]
  },

  frameworks_libraries: {
    label: 'Frameworks & Libraries',
    icon: '📚',
    skills: [
      // Frontend
      'React', 'Vue.js', 'Angular', 'Next.js', 'Nuxt.js',
      'Svelte', 'Ember.js', 'Backbone.js', 'Aurelia',
      'Bootstrap', 'Tailwind CSS', 'Material UI', 'Ant Design',
      'Semantic UI', 'Foundation', 'Bulma', 'Sass',

      // Backend
      'Express.js', 'Django', 'Flask', 'FastAPI', 'Fastify',
      'Spring Boot', 'Spring Framework', 'Hibernate', 'JPA',
      'Laravel', 'Symfony', 'ASP.NET Core', 'ASP.NET',
      'Ruby on Rails', 'Sinatra', 'Falcon', 'Tornado',
      'Gin', 'Echo', 'Actix-web',

      // Mobile
      'React Native', 'Flutter', 'Swift', 'Kotlin',
      'Xamarin', 'Ionic', 'NativeScript',

      // Testing
      'Jest', 'Mocha', 'Chai', 'Pytest', 'JUnit',
      'TestNG', 'Selenium', 'Cypress', 'Playwright',
      'Appium', 'Espresso', 'XCTest',

      // Others
      'Lodash', 'Axios', 'jQuery', 'D3.js', 'Chart.js',
      'Three.js', 'Socket.io', 'Celery', 'RabbitMQ',
    ]
  },

  methodologies: {
    label: 'Methodologies & Practices',
    icon: '📋',
    skills: [
      'Agile', 'Scrum', 'Kanban', 'Lean', 'Waterfall',
      'Test-Driven Development', 'TDD', 'Behavior-Driven Development',
      'Continuous Integration', 'Continuous Deployment',
      'Continuous Delivery', 'DevOps', 'GitOps', 'Infrastructure as Code',
      'Pair Programming', 'Code Review', 'Design Reviews',
      'Refactoring', 'Documentation Driven Development',
      'Microservices Architecture', 'Serverless Architecture',
      'API-First Development'
    ]
  },

  languages: {
    label: 'Languages',
    icon: '🌍',
    skills: [
      'English', 'Spanish', 'French', 'German', 'Italian',
      'Portuguese', 'Russian', 'Chinese', 'Japanese',
      'Korean', 'Hindi', 'Tamil', 'Telugu', 'Kannada',
      'Malayalam', 'Bengali', 'Marathi', 'Gujarati',
      'Arabic', 'Dutch', 'Polish', 'Swedish', 'Turkish',
    ]
  },

  certifications_courses: {
    label: 'Certifications & Courses',
    icon: '🏆',
    skills: [
      // AWS
      'AWS Certified Solutions Architect', 'AWS Certified Developer',
      'AWS Certified SysOps Administrator', 'AWS Certified Cloud Practitioner',

      // Azure
      'Azure Certified Administrator', 'Azure Certified Developer',
      'Azure Architect', 'Azure Security Engineer',

      // Google Cloud
      'Google Cloud Certified Associate', 'Google Cloud Certified Professional',

      // Java
      'Oracle Certified Associate Java Programmer',
      'Oracle Certified Professional Java Programmer',

      // Others
      'Kubernetes Certified Application Developer',
      'Docker Certified Associate',
      'Certified Ethical Hacker',
      'SCRUM Master Certified',
      'PMP Certified',
      'Six Sigma Certification',
    ]
  }
};

/**
 * Search skills by keyword (handles abbreviations)
 * @param {string} query - Search query
 * @returns {array} - Array of matching skills with their categories
 */
export const searchSkills = (query) => {
  if (!query.trim()) return [];

  const lowerQuery = query.toLowerCase();
  const results = [];
  const seen = new Set();

  Object.entries(SKILLS_DATABASE).forEach(([categoryKey, category]) => {
    category.skills.forEach((skill) => {
      const lowerSkill = skill.toLowerCase();

      // Check if skill starts with query or exact match
      if (lowerSkill.startsWith(lowerQuery) || lowerSkill.includes(lowerQuery)) {
        if (!seen.has(skill)) {
          results.push({
            skill,
            category: category.label,
            categoryKey,
            icon: category.icon
          });
          seen.add(skill);
        }
      }
    });
  });

  // Sort: exact matches first, then starts with, then contains
  results.sort((a, b) => {
    const aLower = a.skill.toLowerCase();
    const bLower = b.skill.toLowerCase();

    // Exact match gets highest priority
    if (aLower === lowerQuery) return -1;
    if (bLower === lowerQuery) return 1;

    // Starts with query gets second priority
    if (aLower.startsWith(lowerQuery) && !bLower.startsWith(lowerQuery)) return -1;
    if (!aLower.startsWith(lowerQuery) && bLower.startsWith(lowerQuery)) return 1;

    // Otherwise sort alphabetically
    return aLower.localeCompare(bLower);
  });

  return results.slice(0, 15); // Return top 15 results
};

/**
 * Get all skills in a category
 * @param {string} categoryKey - Category key from SKILLS_DATABASE
 * @returns {array} - Array of skills in the category
 */
export const getSkillsByCategory = (categoryKey) => {
  return SKILLS_DATABASE[categoryKey]?.skills || [];
};

/**
 * Get all categories
 * @returns {array} - Array of category objects
 */
export const getAllCategories = () => {
  return Object.entries(SKILLS_DATABASE).map(([key, category]) => ({
    key,
    label: category.label,
    icon: category.icon,
    count: category.skills.length
  }));
};

/**
 * Categorize a list of skills
 * @param {array} skills - Array of skill names
 * @returns {object} - Skills grouped by category
 */
export const categorizeSkills = (skills) => {
  const categorized = {};

  skills.forEach((skill) => {
    Object.entries(SKILLS_DATABASE).forEach(([categoryKey, category]) => {
      if (category.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
        if (!categorized[categoryKey]) {
          categorized[categoryKey] = {
            label: category.label,
            icon: category.icon,
            skills: []
          };
        }
        categorized[categoryKey].skills.push(skill);
      }
    });
  });

  return categorized;
};

/**
 * Check if a skill exists in database
 * @param {string} skill - Skill name
 * @returns {boolean}
 */
export const isValidSkill = (skill) => {
  const lowerSkill = skill.toLowerCase();
  return Object.values(SKILLS_DATABASE).some((category) =>
    category.skills.some((s) => s.toLowerCase() === lowerSkill)
  );
};

/**
 * Common abbreviations mapping
 */
export const SKILL_ABBREVIATIONS = {
  py: 'Python',
  js: 'JavaScript',
  ts: 'TypeScript',
  cpp: 'C++',
  cs: 'C#',
  java: 'Java',
  sql: 'SQL',
  html: 'HTML5',
  css: 'CSS3',
  nosql: 'MongoDB',
  ml: 'Machine Learning',
  ai: 'Artificial Intelligence',
  oop: 'Object Oriented Programming',
  dsa: ['Data Structures', 'Algorithms'],
  'ci/cd': ['Continuous Integration', 'Continuous Deployment'],
  db: 'Databases',
  api: 'REST API',
  ux: 'User Experience',
  ui: 'User Interface',
  oops: 'Object Oriented Programming',
};

/**
 * Expand abbreviations in skill name
 * @param {string} query - Skill query
 * @returns {array} - Original query plus expanded results
 */
export const expandAbbreviations = (query) => {
  const results = searchSkills(query);

  // Check if query matches an abbreviation
  const expansion = SKILL_ABBREVIATIONS[query.toLowerCase()];
  if (expansion) {
    if (Array.isArray(expansion)) {
      expansion.forEach((exp) => {
        const matches = searchSkills(exp);
        results.push(...matches);
      });
    } else {
      const matches = searchSkills(expansion);
      results.push(...matches);
    }
  }

  // Remove duplicates
  const seen = new Set();
  return results.filter((item) => {
    if (seen.has(item.skill)) return false;
    seen.add(item.skill);
    return true;
  });
};
