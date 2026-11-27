export const profile = {
  name: 'Jifith Joseph',
  firstName: 'Jifith',
  lastName: 'Joseph',
  roleTitle: 'Computer Science Engineer',
  roles: [
    'Computer Science Engineer',
    'Cybersecurity Enthusiast',
    'AI & ML Engineer',
  ],
  headline: 'Cybersecurity, Post-Quantum Cryptography & Machine Learning.',
  intro:
    'Designing quantum-resistant communication protocols, privacy-preserving machine learning systems, and dependable web software built from solid mathematical foundations.',
  manifesto:
    'Hey there! I’m Jifith, a Master’s student in Computer Science exploring cybersecurity, applied cryptography, and machine learning—passionate about turning ideas into thoughtful, dependable systems.',
  location: 'Kerala, India',
  email: 'jifithjoseph10@gmail.com',
  resumeUrl: '/CV.pdf',
  portrait: {
    src: '/images/jifith-portrait.webp',
    alt: 'Portrait of Jifith Joseph',
  },
  social: {
    github: 'https://github.com/JJifith',
    linkedin: 'https://www.linkedin.com/in/jifith-joseph/',
    instagram: 'https://www.instagram.com/jjifith/',
  },
  focusAreas: [
    {
      label: 'Primary Focus',
      value: 'Cybersecurity & Post-Quantum Cryptography',
    },
    {
      label: 'Core Domains',
      value: 'Machine Learning · Federated Learning · Cybersecurity',
    },
  ],
} as const;
