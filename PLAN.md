# Samarth AI - Build Plan

## Assumptions
1. The flex banner PDF contains visual brand assets and messaging that align with the detailed requirements in the prompt
2. "Backend" in the user's request means a mock API layer (js/api.js) that simulates backend calls - real backend can replace it later
3. COPSOQ = Copenhagen Psychosocial Questionnaire (public domain items available)
4. Tele-MANAS 14416 is India's national mental health helpline
5. DPDP Act 2023 compliance means: consent-first, data minimization, right to erasure, no command access to individual data
6. "History page" = longitudinal trends/view for personnel app showing past assessments, vitals trends, consult history

## Sitemap
```
/
├── index.html                    # Public landing site
├── app.html                      # Personnel app (main)
├── counsellor.html               # Counsellor console
├── unit-dashboard.html           # Unit welfare dashboard
├── privacy.html                  # Privacy Centre (deep link from app)
├── css/
│   ├── variables.css             # CSS custom properties (themes, colors)
│   ├── base.css                  # Reset, typography, utilities
│   ├── components.css            # Reusable UI components
│   ├── landing.css               # Landing page styles
│   ├── app.css                   # Personnel app styles
│   ├── counsellor.css            # Counsellor console styles
│   ├── unit.css                  # Unit dashboard styles
│   └── print.css                 # Print styles for reports
├── js/
│   ├── api.js                    # Mock API layer (async, replaceable)
│   ├── scoring.js                # Transparent demo scoring model
│   ├── charts.js                 # Chart.js wrappers & configs
│   ├── i18n.js                   # English/Hindi translation scaffold
│   ├── pwa.js                    # Service worker registration, offline support
│   ├── utils.js                  # Helpers (date, formatting, validation)
│   ├── storage.js                # LocalStorage/IndexedDB wrapper
│   ├── views/
│   │   ├── landing.js            # Landing page interactions
│   │   ├── app.js                # Personnel app main controller
│   │   ├── vitals.js             # Daily vitals view
│   │   ├── distress.js           # Early Distress Indicator
│   │   ├── assessments.js        # GAD-7, PHQ-9, PCL-5, COPSOQ
│   │   ├── medical.js            # Medical records
│   │   ├── consults.js           # Specialist consults booking
│   │   ├── toolkit.js            # Resilience toolkit (breathing, soundscapes, journal)
│   │   ├── crisis.js             # Crisis screen (PHQ-9 item 9)
│   │   ├── privacy.js            # Privacy Centre
│   │   ├── history.js            # History/longitudinal view
│   │   ├── counsellor.js         # Counsellor console
│   │   └── unit.js               # Unit dashboard
│   └── main.js                   # App entry point, routing, theme init
├── sw.js                         # Service worker
├── manifest.json                 # PWA manifest
├── robots.txt
└── README.md
```

## Component List

### Landing Site (index.html)
- Hero section with SAMARTH 3D matrix background (pausable)
- Problem statement (with placeholder markers)
- How it works (3-step: Wearables + Clinical + Psychological → Early Insight → Confidential Support)
- Trust & Privacy section
- Audience tabs (Personnel, Families, Commanders, Clinicians)
- FAQ accordion
- "Request a Pilot" form (frontend only)
- Footer with disclaimer

### Personnel App (app.html)
- **Shell**: Top bar (logo, theme toggle, language toggle, profile, crisis button), Side nav (mobile drawer), Main content area
- **Daily Vitals**: Wearable sync simulation, Health Connect payload schema display, 24h/7d/30d charts, sync history, data-source badges
- **Early Distress Indicator**: Bands (Steady/Watch/Needs Support), confidence range, top 3 drivers, "what changed", permanent "Not a diagnosis" line
- **Assessments**: GAD-7, PHQ-9, PCL-5, COPSOQ with licensed/public-domain items, TODO placeholders, PHQ-9 item 9 → crisis screen
- **Medical Records**: Annual eval, blood work, lipid profile with reference ranges, mock upload/view
- **Specialist Consults**: Booking with sample doctors, slots, mode (audio/video/in-person), anonymous option
- **Resilience Toolkit**: Breathing circle animation, Web Audio API soundscapes, local-only journal
- **Crisis Button (always visible)**: Tele-MANAS 14416, Emergency 112, Unit Counsellor
- **Privacy Centre**: Per-source consent toggles, "who can see what", export/delete, command-never-sees-individual statement
- **History**: Longitudinal view of all assessments, vitals trends, consult history, medical records timeline

### Counsellor Console (counsellor.html)
- Opt-in referred personnel list
- Trend view per personnel
- Triage list (sorted by distress band)
- Private notes (counsellor-only)
- No unit-command access

### Unit Welfare Dashboard (unit-dashboard.html)
- Aggregated trends (distress bands distribution over time)
- Participation rate
- Support utilisation
- Minimum cohort size = 10 (suppress smaller groups)
- No names, no individual data

## Data Models (Mock API)

```typescript
// Wearable vitals
interface VitalsReading {
  timestamp: string;
  heartRate: number;        // bpm
  hrv: number;              // RMSSD ms
  spo2: number;             // %
  sleepHours: number;
  sleepQuality: number;     // 0-100
  steps: number;
  skinTemp: number;         // °C
  source: 'wearable' | 'health_connect' | 'manual';
}

// Health Connect payload schema (documented)
interface HealthConnectPayload {
  dataType: 'heart_rate' | 'hrv' | 'spo2' | 'sleep' | 'steps' | 'skin_temperature';
  startTime: string;
  endTime: string;
  value: number;
  unit: string;
  deviceId: string;
}

// Assessments
interface AssessmentResult {
  id: string;
  type: 'GAD7' | 'PHQ9' | 'PCL5' | 'COPSOQ';
  date: string;
  answers: number[];        // item responses
  score: number;
  severity: string;
  // PHQ-9 item 9 flag
  suicideIdeationFlag: boolean;
}

// Medical records
interface MedicalRecord {
  id: string;
  type: 'annual_evaluation' | 'blood_work' | 'lipid_profile';
  date: string;
  fileUrl?: string;         // mock
  parsedData: Record<string, { value: number; unit: string; refRange: string; flag?: 'low' | 'high' | 'normal' }>;
}

// Specialist consult
interface ConsultBooking {
  id: string;
  doctorId: string;
  doctorName: string;
  speciality: string;
  mode: 'audio' | 'video' | 'in_person';
  date: string;
  time: string;
  anonymous: boolean;
  status: 'booked' | 'completed' | 'cancelled';
  isSample: boolean;
}

// Distress score
interface DistressScore {
  score: number;            // 0-100
  band: 'steady' | 'watch' | 'needs_support';
  confidence: [number, number]; // e.g., [0.65, 0.85]
  drivers: Array<{ factor: string; contribution: number; plainLanguage: string }>;
  weeklyChange: string;     // "HRV down 12%, sleep fragmented"
  disclaimer: "Not a diagnosis.";
}

// Counsellor view
interface CounsellorPersonnel {
  id: string;               // anonymized
  displayName: string;      // "Personnel #A7"
  distressBand: 'steady' | 'watch' | 'needs_support';
  lastAssessment: string;
  trend: 'improving' | 'stable' | 'declining';
  consentGiven: boolean;
  notes: string;            // counsellor private
}

// Unit aggregate
interface UnitAggregate {
  unitId: string;
  cohortSize: number;       // >= 10 only
  distressDistribution: Record<'steady'|'watch'|'needs_support', number>;
  participationRate: number;
  supportUtilisation: number;
  trend: 'improving' | 'stable' | 'declining';
}
```

## Scoring Model (Transparent Demo)
```javascript
// js/scoring.js
function score(vitals, assessments, medical) {
  // Weighted factors (documented, adjustable)
  // 1. HRV trend (weight 0.25)
  // 2. Sleep quality & duration (0.20)
  // 3. Resting HR trend (0.15)
  // 4. PHQ-9 score (0.20)
  // 5. GAD-7 score (0.10)
  // 6. PCL-5 score (0.10)
  // Returns { score, band, confidence, drivers[], weeklyChange }
}
```

## Acceptance Checklist
- [ ] No console errors
- [ ] Lighthouse Accessibility ≥ 90
- [ ] Every button wired
- [ ] Every form validated
- [ ] All views reachable by keyboard
- [ ] Reduced motion respected
- [ ] PWA installs, works offline
- [ ] English/Hindi toggle works
- [ ] Light/dark theme works
- [ ] Mobile-first (360px)
- [ ] All data labeled "simulated"
- [ ] Crisis resources verified (Tele-MANAS 14416, 112)
- [ ] DPDP spirit compliance visible
- [ ] "Not a diagnosis" permanent
- [ ] Minimum cohort 10 enforced