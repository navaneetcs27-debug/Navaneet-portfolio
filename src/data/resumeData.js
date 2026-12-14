export const resumeData = {
  personal: {
    name: 'Navaneet',
    role: 'Full-Stack Developer',
    tagline: 'MERN Stack & Java Full-Stack Engineer',
    batch: 'B.Tech CSE · 2027 Batch',
    location: 'Prayagraj, Uttar Pradesh',
    phone: '+91-9731491112',
    email: 'navaneetkumara29@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/navaneet-941a36288',
    githubUrl: 'https://github.com/navaneetcs27-debug',
    leetcodeUrl: 'https://leetcode.com/u/NavaneetLeetcode2341/',
    availability: 'Open to Software Engineering & Full-Stack Internships / Roles',
  },

  resume: {
    // Set visible to false anytime to hide your resume from visitors.
    visible: true,
    // Optional external PDF link (e.g. Google Drive / hosted URL).
    // Leave empty ('') to use the PDF stored at public/resume.pdf.
    externalUrl: '',
    defaultFileName: 'Navaneet Resume.pdf',
  },

  summary:
    'Final-year B.Tech CSE student (2027 batch) with knowledge of MERN stack development, software engineering, and database management. Skilled in Java, JavaScript, React.js, Node.js, Express.js, MongoDB, SQL, and problem-solving. Experienced in developing web applications and working with REST APIs, with a strong interest in building scalable and efficient software solutions.',

  highlights: [
    { label: 'DSA Problems Solved', value: '150+', detail: 'LeetCode & coding platforms' },
    { label: 'IGNITE 2024', value: '2nd', detail: 'Technical Competition' },
    { label: 'Internships', value: '2', detail: 'MERN & Java Full-Stack' },
    { label: 'B.Tech CGPA', value: '7.20', detail: 'IILM University (2023–2027)' },
  ],

  education: [
    {
      institution: 'IILM University, Greater Noida',
      degree: 'B.Tech – Computer Science & Engineering',
      period: '2023 – 2027',
      scoreLabel: 'CGPA',
      score: '7.20 / 10',
      current: true,
    },
    {
      institution: 'Higher Secondary Education (Class XII)',
      degree: 'Senior Secondary Certificate',
      period: 'Completed',
      scoreLabel: 'Score',
      score: '65.6%',
      current: false,
    },
    {
      institution: 'Secondary Education (Class X)',
      degree: 'Secondary School Certificate',
      period: 'Completed',
      scoreLabel: 'Score',
      score: '65.83%',
      current: false,
    },
  ],

  experience: [
    {
      id: 'eduskills-mern',
      company: 'EduSkills Foundation',
      role: 'MERN Stack Developer Intern',
      period: 'Apr 2026 – Jun 2026',
      mode: 'Remote',
      stack: ['React.js', 'JavaScript', 'Node.js', 'Express.js', 'MongoDB', 'REST APIs'],
      bullets: [
        'Developed responsive web application features using React.js, JavaScript, Node.js, and Express.js.',
        'Built reusable frontend components and integrated REST APIs for application functionality.',
        'Implemented MongoDB CRUD operations and connected frontend components with backend services.',
        'Performed API testing, debugging, and troubleshooting to improve application performance.',
      ],
    },
    {
      id: 'eduskills-java',
      company: 'EduSkills Foundation',
      role: 'Java Full Stack Developer Intern',
      period: 'Jan 2026 – Mar 2026',
      mode: 'Remote',
      stack: ['Java', 'JavaScript', 'OOP', 'MVC', 'REST APIs', 'MySQL'],
      bullets: [
        'Developed application features using Java and JavaScript with a focus on full-stack development.',
        'Applied OOP concepts and MVC architecture to build modular and maintainable applications.',
        'Worked with REST APIs, MySQL, and CRUD operations for backend development and data management.',
        'Performed debugging and testing to improve application functionality and reliability.',
      ],
    },
  ],

  projects: [
    {
      id: 'ecommerce-platform',
      title: 'Modern E-Commerce Platform',
      year: '2026',
      category: 'Full-Stack MERN',
      shortDesc:
        'Full-stack e-commerce web application supporting product browsing, cart & wishlist workflows, JWT authentication, and order management.',
      tech: [
        'React.js',
        'JavaScript',
        'Node.js',
        'Express.js',
        'MongoDB',
        'REST APIs',
        'JWT',
        'Playwright',
        'Postman',
      ],
      liveDemoUrl: 'https://aura-ecommerce-puce.vercel.app/',
      githubUrl: '',
      highlights: [
        'Developed a full-stack e-commerce application featuring product browsing, cart, wishlist, authentication, and order management.',
        'Built reusable React components and backend services using Node.js, Express.js, and MongoDB.',
        'Implemented REST APIs, JWT-based authentication, and CRUD operations for application data management.',
        'Performed API testing and application workflow validation using Postman and Playwright to identify and debug issues.',
      ],
      architecture: [
        { layer: 'Frontend', detail: 'Reusable React.js UI components, cart/wishlist state & product catalog views' },
        { layer: 'Auth & Security', detail: 'JWT-based authentication & protected user order routes' },
        { layer: 'API & Database', detail: 'Express.js REST APIs with MongoDB CRUD persistence' },
        { layer: 'QA & Validation', detail: 'Endpoint verification via Postman & end-to-end flow checks with Playwright' },
      ],
    },
    {
      id: 'smart-traffic',
      title: 'Smart Traffic Management System',
      year: '2026',
      category: 'Computer Vision & Web',
      shortDesc:
        'Web-based traffic management system for automated vehicle counting, real-time traffic monitoring, and traffic-density analysis.',
      tech: ['Python', 'Flask', 'OpenCV', 'JavaScript', 'HTML', 'CSS', 'SQLite', 'REST APIs'],
      liveDemoUrl: 'https://navaneet-cs-23411348-traffic-manage.vercel.app/',
      githubUrl: '',
      highlights: [
        'Developed a web-based traffic management application for vehicle counting, traffic monitoring, and traffic-density analysis.',
        'Built backend services using Flask and integrated REST APIs with SQLite for data processing and storage.',
        'Connected frontend components with backend services to support traffic monitoring and application workflows.',
        'Performed debugging and functional testing to improve application reliability and performance.',
      ],
      architecture: [
        { layer: 'Vision Pipeline', detail: 'OpenCV-powered vehicle counting & traffic-density analysis' },
        { layer: 'Backend Service', detail: 'Python Flask server exposing REST APIs for traffic metrics' },
        { layer: 'Storage', detail: 'SQLite database for structured traffic logs and processed counts' },
        { layer: 'Dashboard UI', detail: 'HTML, CSS, and JavaScript frontend connected to live monitoring endpoints' },
      ],
    },
  ],

  skillCategories: [
    {
      id: 'languages',
      label: 'Programming Languages',
      items: ['Java', 'JavaScript', 'Python', 'C', 'SQL'],
    },
    {
      id: 'backend',
      label: 'Backend Development',
      items: ['Node.js', 'Express.js', 'REST API Development', 'Socket.IO', 'JWT', 'Passport.js'],
    },
    {
      id: 'frontend',
      label: 'Frontend Development',
      items: ['React.js', 'HTML5', 'CSS3', 'Bootstrap'],
    },
    {
      id: 'databases',
      label: 'Databases & ORM',
      items: ['MongoDB', 'MySQL', 'SQLite', 'Mongoose', 'Sequelize'],
    },
    {
      id: 'tools',
      label: 'Tools & Platforms',
      items: ['Git', 'GitHub', 'VS Code', 'MongoDB Atlas', 'Render'],
    },
  ],

  internshipCertificates: [
    {
      id: 'eduskills-mern-cert',
      experienceId: 'eduskills-mern',
      title: 'MERN full Stack Development With Project Virtual Internship',
      issuer: 'AICTE · EduSkills Academy (Ministry of Education & National Internship Portal)',
      recipient: 'Navaneet',
      institution: 'IILM University, Greater Noida',
      duration: '8 weeks',
      period: 'April – June 2026',
      certificateId: '46e980eb2d215e178bfe',
      grade: 'P',
      gradeLabel: 'Grade P (Pass)',
      signatories: 'Dr. Buddha Chandrasekhar (CCO, AICTE) & Shubhajit Jagadev (CEO, EduSkills)',
      fileUrl: '/certificates/eduskills-mern-cert.pdf',
    },
    {
      id: 'eduskills-java-cert',
      experienceId: 'eduskills-java',
      title: 'Java Full Stack Developer Virtual Internship',
      issuer: 'AICTE · EduSkills Academy (Ministry of Education & National Internship Portal)',
      recipient: 'Navaneet',
      institution: 'IILM University, Greater Noida',
      duration: '10 weeks',
      period: 'January – March 2026',
      certificateId: '4e5c959a94edd4380cec',
      grade: 'E',
      gradeLabel: 'Grade E (Excellent · 80–89%)',
      signatories: 'Dr. Buddha Chandrasekhar (CCO, AICTE) & Shubhajit Jagadev (CEO, EduSkills)',
      fileUrl: '/certificates/eduskills-java-cert.pdf',
    },
  ],

  nptelSummary:
    'These courses helped me gain a better understanding of online privacy, data security, social media platforms, and the structure and analysis of social networks.',

  nptelCertificates: [
    {
      id: 'nptel-privacy-security-2026',
      badgeLabel: 'NPTEL Online Certification · Elite',
      title: 'Privacy and Security in Online Social Media',
      issuer: 'NPTEL Online Certification (IIIT Hyderabad · Swayam · MoE, Govt. of India)',
      recipient: 'Navaneet',
      duration: '12 week course',
      period: 'Jul–Oct 2026',
      score: '63%',
      badge: '63% · Elite',
      breakdown: 'Online Assignments: 22.14/25 · Proctored Exam: 40.5/75',
      credits: '4 credits recommended · 28,451 registered',
      idLabel: 'Roll No',
      certificateId: 'NPTEL26CS141S1088504013',
      signatories:
        'Prof. Kishore Kothapalli (IIIT Hyderabad) & Prof. Andrew Thangaraj (NPTEL Coordinator, IIT Madras)',
      fileUrl: '/certificates/nptel-privacy-security-2026.pdf',
    },
    {
      id: 'nptel-social-networks-2026',
      badgeLabel: 'NPTEL Online Certification',
      title: 'Social Networks',
      issuer: 'NPTEL Online Certification (IIT Madras · Swayam · MoE, Govt. of India)',
      recipient: 'Navaneet',
      duration: '12 week course',
      period: 'Jul–Oct 2026',
      score: '55%',
      badge: '55% · Certified',
      breakdown: 'Online Assignments: 24.53/25 · Proctored Exam: 30/75',
      credits: '4 credits recommended · 5,696 registered',
      idLabel: 'Roll No',
      certificateId: 'NPTEL26CS135S988504013',
      signatories:
        'Prof. Andrew Thangaraj (IITM) & Prof. Vignesh Muthuvijayan (NPTEL Coordinator, IIT Madras)',
      fileUrl: '/certificates/nptel-social-networks-2026.pdf',
    },
  ],

  certifications: [
    {
      id: 'infosys-data-science',
      issuer: 'Infosys Springboard',
      title: 'Data Science',
      date: 'April 3, 2025',
      year: '2025',
      fileUrl: '',
    },
    {
      id: 'infosys-database-sql',
      issuer: 'Infosys Springboard',
      title: 'Database and SQL',
      date: 'November 20, 2024',
      year: '2024',
      fileUrl: '',
    },
    {
      id: 'infosys-java-fundamentals',
      issuer: 'Infosys Springboard',
      title: 'Java Programming Fundamentals',
      date: 'November 20, 2024',
      year: '2024',
      fileUrl: '',
    },
    {
      id: 'infosys-iot-201',
      issuer: 'Infosys Springboard',
      title: 'Internet of Things 201',
      date: 'November 15, 2024',
      year: '2024',
      fileUrl: '',
    },
    {
      id: 'infosys-python-fundamentals',
      issuer: 'Infosys Springboard',
      title: 'Python Fundamentals',
      date: 'October 11, 2024',
      year: '2024',
      fileUrl: '',
    },
    {
      id: 'infosys-programming-c',
      issuer: 'Infosys Springboard',
      title: 'Programming in C',
      date: 'June 6, 2024',
      year: '2024',
      fileUrl: '',
    },
    {
      id: 'dataflair-dsa',
      issuer: 'DataFlair',
      title: 'Data Structures',
      date: '2024',
      year: '2024',
      fileUrl: '',
    },
  ],

  achievements: [
    {
      title: '2nd Position – IGNITE 2024 Technical Competition',
      badge: 'Runner-Up',
      description: 'Awarded 2nd place in the IGNITE 2024 technical competition for technical problem-solving and implementation.',
    },
    {
      title: '150+ DSA Problems Solved',
      badge: 'Problem Solving',
      description: 'Solved 150+ Data Structures and Algorithms problems across LeetCode and other coding platforms.',
      url: 'https://leetcode.com/u/NavaneetLeetcode2341/',
      urlLabel: 'View LeetCode Profile',
    },
  ],
};
