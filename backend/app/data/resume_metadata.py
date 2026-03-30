"""Resume metadata used by frontend suggestions and validation."""

LANGUAGES_DATABASE = [
    {"name": "Hindi", "code": "hi", "region": "Indian"},
    {"name": "Tamil", "code": "ta", "region": "Indian"},
    {"name": "Telugu", "code": "te", "region": "Indian"},
    {"name": "Kannada", "code": "kn", "region": "Indian"},
    {"name": "Malayalam", "code": "ml", "region": "Indian"},
    {"name": "Marathi", "code": "mr", "region": "Indian"},
    {"name": "Gujarati", "code": "gu", "region": "Indian"},
    {"name": "Bengali", "code": "bn", "region": "Indian"},
    {"name": "Punjabi", "code": "pa", "region": "Indian"},
    {"name": "Assamese", "code": "as", "region": "Indian"},
    {"name": "Odia", "code": "or", "region": "Indian"},
    {"name": "Urdu", "code": "ur", "region": "Indian"},
    {"name": "English", "code": "en", "region": "European"},
    {"name": "French", "code": "fr", "region": "European"},
    {"name": "German", "code": "de", "region": "European"},
    {"name": "Spanish", "code": "es", "region": "European"},
    {"name": "Italian", "code": "it", "region": "European"},
    {"name": "Portuguese", "code": "pt", "region": "European"},
    {"name": "Dutch", "code": "nl", "region": "European"},
    {"name": "Swedish", "code": "sv", "region": "European"},
    {"name": "Norwegian", "code": "no", "region": "European"},
    {"name": "Danish", "code": "da", "region": "European"},
    {"name": "Polish", "code": "pl", "region": "European"},
    {"name": "Russian", "code": "ru", "region": "European"},
    {"name": "Ukrainian", "code": "uk", "region": "European"},
    {"name": "Czech", "code": "cs", "region": "European"},
    {"name": "Hungarian", "code": "hu", "region": "European"},
    {"name": "Romanian", "code": "ro", "region": "European"},
    {"name": "Greek", "code": "el", "region": "European"},
    {"name": "Turkish", "code": "tr", "region": "European"},
    {"name": "Chinese (Mandarin)", "code": "zh", "region": "Asian"},
    {"name": "Japanese", "code": "ja", "region": "Asian"},
    {"name": "Korean", "code": "ko", "region": "Asian"},
    {"name": "Thai", "code": "th", "region": "Asian"},
    {"name": "Vietnamese", "code": "vi", "region": "Asian"},
    {"name": "Indonesian", "code": "id", "region": "Asian"},
    {"name": "Tagalog (Filipino)", "code": "tl", "region": "Asian"},
    {"name": "Arabic", "code": "ar", "region": "Middle Eastern"},
    {"name": "Hebrew", "code": "he", "region": "Middle Eastern"},
    {"name": "Persian (Farsi)", "code": "fa", "region": "Middle Eastern"},
    {"name": "Amharic", "code": "am", "region": "African"},
    {"name": "Swahili", "code": "sw", "region": "African"},
    {"name": "Zulu", "code": "zu", "region": "African"},
]

SKILLS_DATABASE = {
    "technical_skills": {
        "label": "Technical Skills",
        "icon": "💻",
        "skills": [
            "Python", "JavaScript", "Java", "C", "C++", "C#", "TypeScript", "Ruby", "PHP", "Go", "Rust", "Kotlin",
            "Swift", "Objective-C", "R", "MATLAB", "Scala", "Perl", "Groovy", "Lua", "Bash", "Shell Scripting",
            "HTML5", "CSS3", "HTML", "CSS", "React", "Vue.js", "Angular", "Svelte", "Next.js", "REST API", "GraphQL",
            "SOAP", "Webpack", "Babel", "jQuery", "Bootstrap", "Tailwind CSS", "Material UI", "Node.js", "Express.js",
            "Django", "Flask", "FastAPI", "Spring Boot", "Spring Framework", "Laravel", "ASP.NET", "Ruby on Rails", "Sinatra",
            "SQL", "MySQL", "PostgreSQL", "MongoDB", "Firebase", "Oracle Database", "SQL Server", "MariaDB", "DynamoDB",
            "Elasticsearch", "Cassandra", "Redis", "Memcached", "Neo4j", "CouchDB", "SQLite", "Data Structures", "Algorithms",
            "Object Oriented Programming", "Problem Solving", "Design Patterns", "Microservices", "AWS", "Azure", "Google Cloud Platform",
            "Docker", "Kubernetes", "Git", "GitHub", "Jenkins", "GitHub Actions", "Linux", "Terminal/CLI", "Unit Testing",
            "Integration Testing", "Jest", "Pytest", "JUnit", "Selenium", "Cypress", "API Testing", "Machine Learning", "Deep Learning",
            "Artificial Intelligence", "Data Analysis", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "System Design",
            "Distributed Systems", "Big Data", "Hadoop", "Spark", "JSON", "XML"
        ]
    },
    "soft_skills": {
        "label": "Soft Skills",
        "icon": "🤝",
        "skills": [
            "Communication", "Leadership", "Team Collaboration", "Problem Solving", "Time Management", "Critical Thinking",
            "Creativity", "Adaptability", "Initiative", "Attention to Detail", "Work Ethic", "Reliability", "Negotiation",
            "Presentation Skills", "Active Listening", "Interpersonal Skills", "Empathy", "Decision Making", "Planning", "Organization",
            "Stress Management", "Self-Motivation", "Continuous Learning"
        ]
    },
    "certifications_courses": {
        "label": "Certifications & Courses",
        "icon": "🏆",
        "skills": [
            "AWS Certified Solutions Architect", "AWS Certified Developer", "AWS Certified SysOps Administrator",
            "AWS Certified Cloud Practitioner", "Azure Certified Administrator", "Azure Certified Developer", "Azure Architect",
            "Azure Security Engineer", "Google Cloud Certified Associate", "Google Cloud Certified Professional",
            "Oracle Certified Associate Java Programmer", "Oracle Certified Professional Java Programmer",
            "Kubernetes Certified Application Developer", "Docker Certified Associate", "Certified Ethical Hacker",
            "SCRUM Master Certified", "PMP Certified", "Six Sigma Certification"
        ]
    }
}


def get_language_names():
    return sorted([lang["name"] for lang in LANGUAGES_DATABASE])


def get_skill_names():
    names = []
    seen = set()
    for category in SKILLS_DATABASE.values():
        for skill in category["skills"]:
            if skill not in seen:
                seen.add(skill)
                names.append(skill)
    return sorted(names)
