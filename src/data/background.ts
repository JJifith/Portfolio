import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ResearchItem,
  SkillGroup,
} from '@/types/portfolio';

export const experienceItems: ExperienceItem[] = [
  {
    id: 'duk-research-intern',
    role: 'Research Intern',
    organization: 'Digital University Kerala (KUDSIT)',
    location: 'Thiruvananthapuram, Kerala',
    period: 'June – July 2026',
    supervisor: 'School of Electronic Systems & Automation · Supervised by Dr. Sumit Datta',
    summary:
      'Explored quantum-resistant privacy preservation in federated healthcare machine learning by implementing and evaluating NTRU lattice encryption across collaborative training experiments.',
    highlights: [
      'Built an end-to-end NTRU lattice-encrypted federated learning pipeline with SignSGD and HMAC-SHA256 update verification.',
      'Resolved ciphertext sign wrap-around errors during encrypted aggregation and accelerated polynomial arithmetic using vectorized NumPy operations.',
      'Evaluated encrypted versus unencrypted training across 3 to 20 clients on both tabular breast cancer data and pediatric pneumonia chest X-rays.',
    ],
  },
];

export const researchItems: ResearchItem[] = [
  {
    id: 'icscc-2025',
    type: 'IEEE Conference Paper',
    title: 'TraceFusion: Precision AI for Missing and Wanted Person Detection',
    venueOrOrg: '11th International Conference on Smart Computing & Communications (IEEE ICSCC 2025), Kochi',
    period: '2025',
    supervisorOrAuthors:
      'Linsa Mathew, Jifith Joseph, George P. Kurias, Gokul Krishna A.U., Sharunmon R.',
    summary:
      'Automated face detection and matching pipeline pairing MTCNN face localization and InceptionResNetV1 identity embeddings with Flask and Firebase to flag matches in images and video streams.',
    highlights: [
      'Achieved 93%+ face localization across video and image frames and 87.1% overall person matching accuracy.',
      'Compares extracted facial embeddings via cosine similarity and triggers automated notifications on confirmed matches.',
    ],
    doi: '10.1109/ICSCC66177.2025.11233272',
    doiUrl: 'https://doi.org/10.1109/ICSCC66177.2025.11233272',
  },
  {
    id: 'ntru-fl-study',
    type: 'Research Work',
    title: 'Evaluation of NTRU-Based Secure Federated Learning for Medical Image Classification',
    venueOrOrg: 'Digital University Kerala (Research Internship Study)',
    period: '2026',
    supervisorOrAuthors: 'Jifith Joseph · Supervised by Dr. Sumit Datta',
    summary:
      'Experimental study demonstrating how NTRU lattice cryptography protects sensitive hospital model updates in federated learning while maintaining diagnostic accuracy.',
    highlights: [
      'Preserved 95.61%–96.49% diagnostic accuracy on tabular WDBC data and 86.22%–87.66% on PneumoniaMNIST chest X-rays.',
      'Reduced 20-client encrypted medical CNN computation from nearly 3 hours to 5.65 seconds through vectorized polynomial convolution.',
    ],
  },
];

export const educationItems: EducationItem[] = [
  {
    id: 'mtech-cet',
    degree: 'M.Tech in Computer Science and Engineering',
    institution: 'College of Engineering Trivandrum (CET), Trivandrum',
    university: 'APJ Abdul Kalam Technological University (KTU)',
    score: 'CGPA: 9.125',
    highlights: [
      'Focus across cybersecurity, applied cryptography, machine learning, and systems engineering.',
    ],
  },
  {
    id: 'btech-ajce',
    degree: 'B.Tech in Computer Science and Engineering',
    institution: 'Amal Jyothi College of Engineering, Kanjirappally',
    university: 'APJ Abdul Kalam Technological University (KTU)',
    period: '2021 – 2025',
    score: 'CGPA: 8.91',
    highlights: [
      'Honours in Security in Computing.',
      'Minors in Mathematics.',
      "Awarded the Manager's Medal across all 8 consecutive semesters.",
    ],
  },
  {
    id: 'school-cbse',
    degree: 'Higher Secondary (XII) & Secondary (X) · CBSE',
    institution: 'Little Flower Senior Secondary School, Guwahati',
    period: '2018 · 2020',
    score: 'Class XII: 94.6% · Class X: 92.4%',
  },
];

export const certifications: CertificationItem[] = [
  { title: 'Cloud Computing & Distributed Systems', provider: 'NPTEL — IIT Kanpur' },
  { title: 'Cyber Security and Privacy', provider: 'NPTEL — IIT Madras', date: 'Oct 2023' },
  { title: 'Dynamic Web Apps: React & Firebase', provider: 'Udemy', date: 'May 2024' },
  { title: 'Java Foundations', provider: 'Oracle Academy', date: 'Nov 2022' },
  { title: 'Database Foundations', provider: 'Oracle Academy', date: 'May 2023' },
  { title: 'Complete Web & Mobile Designer: UI/UX, Figma', provider: 'Udemy', date: 'Mar 2025' },
];

export const skillGroups: SkillGroup[] = [
  {
    domain: 'Programming Languages',
    summary: 'Core languages used for systems, data, and application development.',
    skills: ['Python', 'C', 'Java', 'SQL', 'PL/SQL'],
  },
  {
    domain: 'Web Development',
    summary: 'Building responsive interfaces, web backends, and relational databases.',
    skills: ['JavaScript', 'React', 'Flask', 'MySQL'],
  },
  {
    domain: 'AI and Machine Learning',
    summary: 'Training neural models, federated workflows, and quantitative analysis.',
    skills: ['PyTorch', 'Scikit-learn', 'Federated Learning', 'NumPy', 'Matplotlib'],
  },
  {
    domain: 'Systems and Security',
    summary: 'Operating-system privilege mechanisms and token-based access control.',
    skills: ['Linux Kernel Modules', 'JWT'],
  },
  {
    domain: 'Tools',
    summary: 'Source control and collaborative engineering workflows.',
    skills: ['Git'],
  },
];
