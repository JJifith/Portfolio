import type { ProjectEntry } from '@/types/portfolio';

export const featuredProjects: ProjectEntry[] = [
  {
    id: 'quantumchat',
    indexLabel: '01',
    title: 'QuantumChat',
    subtitle: 'Hybrid Post-Quantum End-to-End Encrypted Messaging',
    category: ['security', 'fullstack'],
    tier: 'featured',
    period: 'May 2026',
    problem:
      'Today’s encrypted messaging relies on classical key exchanges that could be broken by future quantum computers—meaning attackers could record private conversations today and decrypt them later.',
    objective:
      'Build a real-time 1-to-1 and group chat platform where every session key combines classical elliptic-curve encryption with NIST-standardized post-quantum key encapsulation, so breaking one algorithm is never enough.',
    summary:
      'Real-time messaging platform pairing ML-KEM-768 (Kyber) post-quantum key encapsulation with classical ECDH P-256 and AES-256-GCM authenticated encryption, complete with live Man-in-the-Middle attack inspection.',
    implementation: [
      'Combines post-quantum ML-KEM-768 key encapsulation with ephemeral ECDH P-256 via HKDF-SHA256 key derivation so both layers must hold to read a message.',
      'Encrypts direct messages, group chats, and shared files up to 10 MB with AES-256-GCM using unique random nonces and integrity tags.',
      'Protects stored private keys with password-based PBKDF2-SHA256 wrapping (210,000 iterations) while streaming live delivery, presence, typing status, and read receipts over SignalR.',
      'Includes an interactive interception simulator demonstrating how any unauthorized party attempting to decrypt captured ciphertext fails integrity verification immediately.',
    ],
    contribution:
      'Designed and built the complete cryptography pipeline, real-time server, database schema, React client, and interactive interception simulator.',
    verifiedMetrics: [
      {
        label: 'Quantum Key Size',
        value: '1,184 B',
        context: 'Post-quantum ML-KEM-768 public key for key establishment',
      },
      {
        label: 'Encapsulated Key',
        value: '1,088 B',
        context: 'Compact encrypted key exchange payload sent per session',
      },
      {
        label: 'Message Encryption',
        value: 'AES-256-GCM',
        context: 'Locks content privacy and immediately detects tampering',
      },
      {
        label: 'Private Key Protection',
        value: '210,000 rounds',
        context: 'PBKDF2 key stretching defending stored credentials',
      },
    ],
    challenges: [
      'Keeping backend cryptographic key derivations and browser WebCrypto decryption synchronized down to every byte and encoding format.',
      'Delivering shared group keys safely so every group member receives a uniquely encrypted copy of the conversation secret.',
    ],
    limitations: [
      'Built and tested as a local application prototype rather than a publicly hosted messaging service.',
      'Uses session-scoped hybrid keys rather than per-message key ratcheting.',
    ],
    stack: ['C#', 'ASP.NET Core', 'SignalR', 'ML-KEM-768', 'ECDH P-256', 'AES-256-GCM', 'React', 'SQLite'],
    links: {
      github: 'https://github.com/JJifith/Hybrid-PQC-Messaging-App',
    },
    screenshots: [
      {
        src: '/images/projects/quantumchat-messaging.webp',
        alt: 'QuantumChat real-time encrypted conversation view between two users',
        caption: 'Encrypted 1-to-1 chat room with real-time delivery and key-exchange status.',
      },
      {
        src: '/images/projects/quantumchat-mitm.webp',
        alt: 'QuantumChat interception simulation showing scrambled ciphertext and blocked decryption',
        caption: 'Interception view showing scrambled payload and blocked unauthorized decryption.',
      },
      {
        src: '/images/projects/quantumchat-groups.webp',
        alt: 'QuantumChat multi-member encrypted group messaging room',
        caption: 'Group conversation view distributing an encrypted group key to each member.',
      },
    ],
    interactiveModule: 'pqc-inspector',
    sceneTheme: {
      id: 'quantumchat',
      accentLight: '170 77% 24%',
      accentDark: '173 66% 50%',
      washLight: '170 45% 94%',
      washDark: '173 45% 11%',
      label: 'SCENE 01 · QUANTUM-SAFE MESSAGING',
      motif: 'lattice',
    },
  },
  {
    id: 'ntru-fl',
    indexLabel: '02',
    title: 'NTRU-Based Secure Federated Learning',
    subtitle: 'Privacy-Preserving Medical AI Using Lattice Cryptography',
    category: ['security', 'research'],
    tier: 'featured',
    period: 'June – July 2026',
    problem:
      'Hospitals want to train AI models together without sharing sensitive patient scans or records, yet standard federated training updates can still leak private data or be broken by quantum computers.',
    objective:
      'Implement NTRU post-quantum lattice encryption inside a federated learning workflow, fix ciphertext wrap-around errors found in prior literature, and evaluate both tabular diagnostics and chest X-ray classification.',
    summary:
      'Research internship work at Digital University Kerala evaluating NTRU lattice encryption (N=401) and SignSGD federated training across 3 to 20 participating clients on breast cancer data and pediatric pneumonia X-rays.',
    implementation: [
      'Implemented the complete NTRU lattice encryption system from scratch—covering polynomial key generation, sparse sampling, encryption, and both symbolic and vectorized NumPy arithmetic.',
      'Identified why adding encrypted gradient votes directly modulo 3 flips signs (e.g. +2 wraps to -1) and resolved it using HMAC-SHA256 integrity checks, individual decryption at the aggregator, and layer-scaled decaying SignSGD.',
      'Benchmarked encrypted training against standard plaintext federated learning across 3, 5, 10, and 20 simulated hospital clients over 30 training rounds.',
    ],
    contribution:
      'Conducted the end-to-end experimental reproduction, mathematical bug fix, NumPy acceleration, medical image extension, and comparative analysis under Dr. Sumit Datta at Digital University Kerala.',
    verifiedMetrics: [
      {
        label: 'Breast Cancer Accuracy',
        value: '95.61% – 96.49%',
        context: 'Diagnostic accuracy preserved after full NTRU encryption on WDBC tabular records',
      },
      {
        label: 'Chest X-Ray Accuracy',
        value: '86.22% – 87.66%',
        context: 'Pneumonia detection rate on PneumoniaMNIST scans across 3 to 20 clients',
      },
      {
        label: 'Vectorized Speedup',
        value: 'Up to 2,071x',
        context: '20-client chest X-ray crypto runtime cut from ~3 hours to 5.65 seconds',
      },
      {
        label: 'Ciphertext Overhead',
        value: '2.05x – 2.17x',
        context: 'Encrypted update size stays roughly double unencrypted weights',
      },
    ],
    challenges: [
      'Eliminating silent sign-flip errors during encrypted gradient aggregation without breaking lattice noise bounds.',
      'Replacing slow symbolic polynomial math with vectorized array convolution so full 20-client experiments run in seconds instead of hours.',
    ],
    limitations: [
      'Evaluated in a multi-client local simulation measuring exact payload sizes and crypto compute time rather than live wide-area network latency.',
      'Aggregator holds individual decryption keys; threshold multi-party key splitting is an avenue for future work.',
    ],
    stack: ['Python', 'PyTorch', 'Federated Learning', 'NumPy', 'Scikit-learn', 'Matplotlib'],
    screenshots: [
      {
        src: '/images/projects/ntru-convergence.webp',
        alt: 'Training convergence curves comparing plain federated learning and NTRU-encrypted learning across 30 rounds',
        caption: 'Accuracy and loss progression over 30 rounds showing encrypted learning matching unencrypted baselines.',
      },
      {
        src: '/images/projects/ntru-overhead.webp',
        alt: 'Comparison chart of payload sizes and communication overhead across 3 to 20 clients',
        caption: 'Communication payload comparison showing ~2.1x overhead for quantum-resistant encryption.',
      },
    ],
    interactiveModule: 'ntru-explorer',
    sceneTheme: {
      id: 'ntru-fl',
      accentLight: '221 72% 40%',
      accentDark: '217 91% 65%',
      washLight: '221 60% 95%',
      washDark: '221 45% 12%',
      label: 'SCENE 02 · NTRU FEDERATED LEARNING',
      motif: 'matrix',
    },
  },
  {
    id: 'where-is-my-bus',
    indexLabel: '03',
    title: 'Where Is My Bus?',
    subtitle: 'Real-Time Regional Transit Tracking & Arrival Estimator',
    category: ['fullstack'],
    tier: 'featured',
    period: 'May 2026',
    problem:
      'Daily commuters on regional bus routes often have no way to check whether their bus has passed or how far away it is without installing expensive GPS hardware on every vehicle.',
    objective:
      'Turn any conductor’s or driver’s smartphone into a live location transmitter so passengers can search stops, inspect live bus positions, and see estimated arrival times.',
    summary:
      'Role-based transit web platform where authorized bus staff stream live smartphone GPS coordinates to passengers searching regional routes, stops, and estimated arrival times.',
    implementation: [
      'Designed separate authenticated views for administrators (fleet & timetable management), bus staff (one-tap live location streaming), and everyday commuters.',
      'Implemented stop-name autocomplete search and Haversine distance arrival estimates updated every 8 seconds.',
      'Integrated Google Maps embedding with clean coordinate fallback when map keys are absent.',
    ],
    contribution:
      'Built the REST backend, relational route schema, arrival estimator, role-based access control, and multi-role React interface.',
    verifiedMetrics: [
      {
        label: 'Refresh Cadence',
        value: 'Every 8 sec',
        context: 'Continuous GPS coordinate updates streamed from mobile devices',
      },
      {
        label: 'Route Coverage',
        value: '5 regional routes',
        context: 'Full stop-level timetables modeled for Kottayam corridors',
      },
      {
        label: 'Backend Routes',
        value: '16 endpoints',
        context: 'Covering passenger search, arrival times, staff auth, and fleet CRUD',
      },
    ],
    limitations: [
      'Arrival times estimate straight-line distance at urban average speeds rather than live road traffic telemetry.',
    ],
    stack: ['Python', 'JavaScript', 'React', 'JWT', 'SQLite'],
    links: {
      github: 'https://github.com/JJifith/Where-is-My-Bus',
    },
    screenshots: [
      {
        src: '/images/projects/bus-home.webp',
        alt: 'Where Is My Bus passenger home screen showing active buses on Kottayam routes',
        caption: 'Passenger home dashboard showing active buses and quick route lookup.',
      },
      {
        src: '/images/projects/bus-search.webp',
        alt: 'Where Is My Bus route and stop search screen with autocomplete suggestions',
        caption: 'Instant stop and bus-number search to check approaching vehicles.',
      },
      {
        src: '/images/projects/bus-location.webp',
        alt: 'Where Is My Bus staff console for broadcasting live mobile GPS coordinates',
        caption: 'Bus staff panel streaming live device coordinates during a trip.',
      },
      {
        src: '/images/projects/bus-admin.webp',
        alt: 'Where Is My Bus administrator console for managing buses, routes, and stops',
        caption: 'Admin portal for adding buses, stops, and route schedules.',
      },
    ],
    sceneTheme: {
      id: 'where-is-my-bus',
      accentLight: '186 76% 27%',
      accentDark: '186 72% 48%',
      washLight: '186 48% 94%',
      washDark: '186 42% 11%',
      label: 'SCENE 03 · LIVE TRANSIT TELEMETRY',
      motif: 'route',
    },
  },
  {
    id: 'tracefusion',
    indexLabel: '04',
    title: 'TraceFusion',
    subtitle: 'AI Face Detection & Matching for Missing-Person Identification',
    category: ['research', 'fullstack'],
    tier: 'featured',
    period: '2025 · IEEE ICSCC',
    problem:
      'Reviewing hours of CCTV footage or scattered community photographs manually during missing-person searches consumes critical time and misses fleeting appearances.',
    objective:
      'Build an automated vision pipeline that locates faces in video frames and photographs, compares them against registered missing-person records, and sends alerts on high-confidence matches.',
    summary:
      'Published at IEEE ICSCC 2025 (Kochi). Combines MTCNN face localization and InceptionResNetV1 facial embeddings inside a Flask and Firebase pipeline that alerts responders automatically when a match is found.',
    implementation: [
      'Uses MTCNN to locate and align faces reliably across uploaded photographs, recorded video clips, and live camera streams.',
      'Extracts 512-dimensional identity embeddings with InceptionResNetV1 and compares them via cosine similarity against missing-person profiles stored in Firebase.',
      'Dispatches automated mobile notifications with match details as soon as similarity exceeds the verification threshold.',
    ],
    contribution:
      'Co-authored the system design, pipeline integration, evaluation, and IEEE ICSCC 2025 paper ("TraceFusion: Precision AI for Missing and Wanted Person Detection").',
    verifiedMetrics: [
      {
        label: 'Face Localization',
        value: '93%+',
        context: 'Rate at which faces were successfully located across input frames via MTCNN',
      },
      {
        label: 'Match Accuracy',
        value: '87.1%',
        context: 'Overall end-to-end person identification accuracy across evaluated cases',
      },
      {
        label: 'Peer-Reviewed',
        value: 'IEEE ICSCC 2025',
        context: 'Published in proceedings of the 11th ICSCC conference (Kochi)',
      },
    ],
    limitations: [
      'Matching reliability depends on video lighting, camera angle, and clear facial visibility in input footage.',
    ],
    stack: ['Python', 'Flask', 'MTCNN', 'InceptionResNetV1', 'Firebase'],
    links: {
      doi: '10.1109/ICSCC66177.2025.11233272',
      doiUrl: 'https://doi.org/10.1109/ICSCC66177.2025.11233272',
    },
    interactiveModule: 'tracefusion-schematic',
    sceneTheme: {
      id: 'tracefusion',
      accentLight: '17 75% 36%',
      accentDark: '22 86% 58%',
      washLight: '20 60% 95%',
      washDark: '18 40% 11%',
      label: 'SCENE 04 · VISION MATCHING PIPELINE',
      motif: 'vision',
    },
  },
];

export const archiveProjects: ProjectEntry[] = [
  {
    id: 'kernel-auth',
    indexLabel: '05',
    title: 'Kernel-Based Login Authentication System',
    subtitle: 'OS-Level Two-Factor Verification Inside a Linux Kernel Module',
    category: ['security'],
    tier: 'archive',
    period: 'Systems Security',
    problem:
      'Standard login checks run in user space, leaving password handling and token logic closer to potential tampering if an attacker compromises user-level processes.',
    objective:
      'Shift authentication privilege directly into the Linux kernel alongside kernel-generated time-based one-time passwords (TOTP).',
    summary:
      'Enforces login verification inside a Linux Kernel Module instead of user space, pairing hashed password verification with kernel-generated TOTP derived from system time and an internal per-user secret.',
    implementation: [
      'Moves credential verification directly into a custom Linux Kernel Module (LKM) to harden access control.',
      'Generates time-based one-time passwords (TOTP) inside kernel space using system clock time and a kernel-managed per-user secret.',
      'Applies SHA-256 cryptographic hashing within the verification workflow.',
    ],
    contribution:
      'Designed and implemented the kernel-level authentication flow, TOTP verification logic, and SHA-256 credential protection.',
    limitations: [
      'Built as an offline systems security project rather than a distributed kernel package.',
    ],
    stack: ['C', 'Linux Kernel Modules', 'SHA-256', 'TOTP'],
    sceneTheme: {
      id: 'kernel-auth',
      accentLight: '170 77% 24%',
      accentDark: '173 66% 50%',
      washLight: '170 45% 94%',
      washDark: '173 45% 11%',
      label: 'ARCHIVE · KERNEL AUTHENTICATION',
      motif: 'lattice',
    },
  },
  {
    id: 'wc-fantasy-2026',
    indexLabel: '06',
    title: 'FIFA World Cup Fantasy 2026',
    subtitle: 'Full-Stack Tournament Fantasy Engine & Automated Scoring',
    category: ['fullstack'],
    tier: 'archive',
    period: 'June 2026',
    problem:
      'Running a fantasy football league requires strict squad budget enforcement, transfer windows, captain multipliers, and automated matchday point updates.',
    objective:
      'Build the complete relational backend, scoring scheduler, and interactive React squad manager for a World Cup tournament format.',
    summary:
      'Full-stack fantasy football application supporting 100M budget squad building, captain multipliers, chip boosters, live leaderboards, and automated matchday scoring.',
    implementation: [
      'Structured REST API covering player markets, squad transfers, boosters, match rounds, and live standings with JWT authentication.',
      'Scheduled automated match-score fetching with external search grounding fallback when primary sports feeds lag.',
    ],
    contribution:
      'Designed the relational database schema, scoring automation, REST API, and interactive squad management frontend.',
    limitations: [
      'Focused primarily on backend rules engine and API reliability with a lightweight frontend interface.',
    ],
    stack: ['JavaScript', 'React', 'SQL', 'JWT'],
    links: {
      github: 'https://github.com/JJifith/Fifa-World-Cup-Fantasy-2026',
    },
    sceneTheme: {
      id: 'wc-fantasy-2026',
      accentLight: '186 76% 27%',
      accentDark: '186 72% 48%',
      washLight: '186 48% 94%',
      washDark: '186 42% 11%',
      label: 'ARCHIVE · FANTASY SCORING ENGINE',
      motif: 'route',
    },
  },
];
