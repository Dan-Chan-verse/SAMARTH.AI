/**
 * Samarth AI - Mock API Layer
 * All data is SIMULATED for demonstration purposes.
 * Replace with real backend endpoints when available.
 */

import * as storage from './storage.js';
import { supabase } from './supabase-client.js';

const API_DELAY = 300; // Simulated network latency

// ---- Utility ----
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ---- Mock Data Stores ----
const mockStores = {
  // Personnel profile
  profile: {
    id: 'personnel_001',
    displayName: 'Personnel #A7K9',
    rank: 'Havildar',
    unit: '12 INF DIV',
    joinedDate: '2020-03-15',
    avatar: null,
    preferences: {
      theme: 'system',
      language: 'en',
      notifications: true,
      crisisButtonVisible: true
    }
  },

  // Wearable vitals readings
  vitals: [],

  // Assessment results
  assessments: [],

  // Medical records
  medicalRecords: [],

  // Specialist consults
  consults: [],

  // Journal entries
  journal: [],

  // Counsellor data (for counsellor console)
  counsellorCases: [],

  // Unit aggregates (for unit dashboard)
  unitAggregates: [],

  // Consent settings
  consent: {
    wearable: true,
    healthConnect: true,
    assessments: true,
    medicalRecords: true,
    journal: false,
    location: false,
    shareWithCounsellor: true,
    shareWithCommand: false // NEVER true for individual data
  }
};

// ---- Initialize with sample data ----
function initializeMockData() {
  // Generate 30 days of vitals
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    date.setHours(8, 0, 0, 0);

    // Base values with realistic variation
    const baseHR = 68 + Math.sin(i * 0.3) * 8 + (Math.random() - 0.5) * 6;
    const baseHRV = 45 + Math.cos(i * 0.2) * 12 + (Math.random() - 0.5) * 8;
    const baseSleep = 7 + Math.sin(i * 0.4) * 1.5 + (Math.random() - 0.5) * 0.8;

    mockStores.vitals.push({
      id: generateId('vital'),
      timestamp: date.toISOString(),
      date: date.toISOString().split('T')[0],
      heartRate: Math.round(Math.max(50, Math.min(100, baseHR))),
      hrv: Math.round(Math.max(15, Math.min(80, baseHRV))),
      spo2: 97 + Math.floor(Math.random() * 3),
      sleepHours: Number(Math.max(4.5, Math.min(9.5, baseSleep)).toFixed(1)),
      sleepQuality: Math.round(60 + Math.sin(i * 0.5) * 20 + (Math.random() - 0.5) * 15),
      steps: Math.round(6000 + Math.sin(i * 0.3) * 3000 + (Math.random() - 0.5) * 2000),
      skinTemp: Number((36.5 + (Math.random() - 0.5) * 0.6).toFixed(1)),
      source: i % 3 === 0 ? 'health_connect' : i % 2 === 0 ? 'wearable' : 'manual',
      synced: true
    });
  }

  // Sample assessments
  const assessmentTypes = ['GAD7', 'PHQ9', 'PSS10', 'COPSOQ'];
  assessmentTypes.forEach((type, idx) => {
    const date = new Date(now);
    date.setDate(date.getDate() - (idx * 7 + 2));
    mockStores.assessments.push({
      id: generateId('assessment'),
      type,
      date: date.toISOString().split('T')[0],
      timestamp: date.toISOString(),
      answers: generateMockAnswers(type),
      score: 0, // Will be calculated
      severity: '',
      suicideIdeationFlag: false
    });
  });

  // Calculate scores for assessments
  mockStores.assessments.forEach(a => {
    const result = calculateAssessmentScore(a.type, a.answers);
    a.score = result.score;
    a.severity = result.severity;
    a.suicideIdeationFlag = result.suicideIdeationFlag;
  });

  // Sample medical records
  mockStores.medicalRecords = [
    {
      id: generateId('medical'),
      type: 'annual_evaluation',
      date: '2025-11-15',
      timestamp: '2025-11-15T10:00:00Z',
      fileUrl: null,
      parsedData: {
        'Height': { value: 175, unit: 'cm', refRange: '160-190', flag: 'normal' },
        'Weight': { value: 78, unit: 'kg', refRange: '60-85', flag: 'normal' },
        'BMI': { value: 25.5, unit: '', refRange: '18.5-24.9', flag: 'high' },
        'Blood Pressure': { value: '132/84', unit: 'mmHg', refRange: '<120/80', flag: 'high' },
        'Pulse': { value: 72, unit: 'bpm', refRange: '60-100', flag: 'normal' },
        'Vision (R/L)': { value: '6/6', unit: '', refRange: '6/6', flag: 'normal' },
        'Hearing': { value: 'Normal', unit: '', refRange: 'Normal', flag: 'normal' }
      }
    },
    {
      id: generateId('medical'),
      type: 'blood_work',
      date: '2025-11-15',
      timestamp: '2025-11-15T10:30:00Z',
      fileUrl: null,
      parsedData: {
        'Hemoglobin': { value: 14.2, unit: 'g/dL', refRange: '13.5-17.5', flag: 'normal' },
        'WBC Count': { value: 7.8, unit: 'K/µL', refRange: '4.5-11.0', flag: 'normal' },
        'RBC Count': { value: 5.1, unit: 'M/µL', refRange: '4.5-5.9', flag: 'normal' },
        'Platelets': { value: 245, unit: 'K/µL', refRange: '150-450', flag: 'normal' },
        'Fasting Glucose': { value: 98, unit: 'mg/dL', refRange: '70-100', flag: 'normal' },
        'HbA1c': { value: 5.4, unit: '%', refRange: '<5.7', flag: 'normal' },
        'Vitamin D': { value: 32, unit: 'ng/mL', refRange: '30-100', flag: 'normal' },
        'Vitamin B12': { value: 420, unit: 'pg/mL', refRange: '200-900', flag: 'normal' }
      }
    },
    {
      id: generateId('medical'),
      type: 'lipid_profile',
      date: '2025-11-15',
      timestamp: '2025-11-15T10:30:00Z',
      fileUrl: null,
      parsedData: {
        'Total Cholesterol': { value: 198, unit: 'mg/dL', refRange: '<200', flag: 'normal' },
        'LDL Cholesterol': { value: 118, unit: 'mg/dL', refRange: '<100', flag: 'high' },
        'HDL Cholesterol': { value: 48, unit: 'mg/dL', refRange: '>40', flag: 'normal' },
        'Triglycerides': { value: 156, unit: 'mg/dL', refRange: '<150', flag: 'high' },
        'VLDL': { value: 31, unit: 'mg/dL', refRange: '2-30', flag: 'high' },
        'Chol/HDL Ratio': { value: 4.1, unit: '', refRange: '<5.0', flag: 'normal' }
      }
    }
  ];

  // Sample consults
  mockStores.consults = [
    {
      id: generateId('consult'),
      doctorId: 'doc_001',
      doctorName: 'Dr. Priya Sharma (Sample)',
      speciality: 'Psychiatry',
      mode: 'video',
      date: '2025-12-20',
      time: '14:00',
      anonymous: true,
      status: 'booked',
      isSample: true
    },
    {
      id: generateId('consult'),
      doctorId: 'doc_002',
      doctorName: 'Dr. Rajesh Kumar (Sample)',
      speciality: 'Clinical Psychology',
      mode: 'audio',
      date: '2025-12-15',
      time: '10:30',
      anonymous: false,
      status: 'completed',
      isSample: true
    }
  ];

  // Sample journal entries
  mockStores.journal = [
    {
      id: generateId('journal'),
      date: '2025-12-18',
      timestamp: '2025-12-18T20:30:00Z',
      content: 'Felt calmer after the breathing exercise. Sleep has been better this week. Still some anxiety about upcoming field exercise.'
    },
    {
      id: generateId('journal'),
      date: '2025-12-15',
      timestamp: '2025-12-15T19:00:00Z',
      content: 'Completed GAD-7 assessment. Score improved from last month. Grateful for the counsellor session last week.'
    }
  ];

  // Counsellor cases (anonymized)
  mockStores.counsellorCases = [
    {
      id: 'case_001',
      displayName: 'Personnel #A7K9',
      unit: '12 INF DIV',
      distressBand: 'watch',
      lastAssessment: '2025-12-18',
      trend: 'stable',
      consentGiven: true,
      notes: 'Referred by self. Good engagement with toolkit. Monitor sleep trends.'
    },
    {
      id: 'case_002',
      displayName: 'Personnel #B3M2',
      unit: '12 INF DIV',
      distressBand: 'needs_support',
      lastAssessment: '2025-12-19',
      trend: 'declining',
      consentGiven: true,
      notes: 'PHQ-9 item 9 positive. Crisis protocol activated. Follow-up scheduled.'
    },
    {
      id: 'case_003',
      displayName: 'Personnel #C9P1',
      unit: '12 INF DIV',
      distressBand: 'steady',
      lastAssessment: '2025-12-17',
      trend: 'improving',
      consentGiven: true,
      notes: 'Completed 8-week resilience program. Discharge planned.'
    }
  ];

  // Unit aggregates (minimum cohort 10)
  mockStores.unitAggregates = [
    {
      unitId: 'unit_12inf',
      unitName: '12 INF DIV',
      cohortSize: 156,
      distressDistribution: { steady: 98, watch: 42, needs_support: 16 },
      participationRate: 0.87,
      supportUtilisation: 0.34,
      trend: 'stable'
    },
    {
      unitId: 'unit_15eng',
      unitName: '15 ENGR REGT',
      cohortSize: 8, // Below minimum - should be suppressed
      distressDistribution: { steady: 5, watch: 2, needs_support: 1 },
      participationRate: 0.75,
      supportUtilisation: 0.25,
      trend: 'stable'
    }
  ];
}

// ---- Health Connect Payload Schema (Documented) ----
const HEALTH_CONNECT_SCHEMA = {
  description: 'Health Connect data types supported by Samarth AI',
  version: '1.0',
  dataTypes: [
    {
      name: 'heart_rate',
      displayName: 'Heart Rate',
      unit: 'bpm',
      fields: ['startTime', 'endTime', 'value', 'unit', 'deviceId'],
      example: {
        dataType: 'heart_rate',
        startTime: '2025-12-19T08:00:00Z',
        endTime: '2025-12-19T08:00:30Z',
        value: 72,
        unit: 'bpm',
        deviceId: 'watch_001'
      }
    },
    {
      name: 'heart_rate_variability',
      displayName: 'HRV (RMSSD)',
      unit: 'ms',
      fields: ['startTime', 'endTime', 'value', 'unit', 'deviceId'],
      example: {
        dataType: 'heart_rate_variability',
        startTime: '2025-12-19T06:00:00Z',
        endTime: '2025-12-19T06:05:00Z',
        value: 42,
        unit: 'ms',
        deviceId: 'watch_001'
      }
    },
    {
      name: 'oxygen_saturation',
      displayName: 'SpO₂',
      unit: '%',
      fields: ['startTime', 'endTime', 'value', 'unit', 'deviceId'],
      example: {
        dataType: 'oxygen_saturation',
        startTime: '2025-12-19T08:00:00Z',
        endTime: '2025-12-19T08:00:10Z',
        value: 98,
        unit: '%',
        deviceId: 'watch_001'
      }
    },
    {
      name: 'sleep_session',
      displayName: 'Sleep',
      unit: 'hours',
      fields: ['startTime', 'endTime', 'duration', 'stages', 'deviceId'],
      example: {
        dataType: 'sleep_session',
        startTime: '2025-12-18T22:30:00Z',
        endTime: '2025-12-19T06:15:00Z',
        duration: 7.75,
        stages: { awake: 0.5, light: 3.2, deep: 1.8, rem: 2.25 },
        deviceId: 'watch_001'
      }
    },
    {
      name: 'steps',
      displayName: 'Steps',
      unit: 'count',
      fields: ['startTime', 'endTime', 'value', 'unit', 'deviceId'],
      example: {
        dataType: 'steps',
        startTime: '2025-12-19T00:00:00Z',
        endTime: '2025-12-19T23:59:59Z',
        value: 8432,
        unit: 'count',
        deviceId: 'watch_001'
      }
    },
    {
      name: 'skin_temperature',
      displayName: 'Skin Temperature',
      unit: '°C',
      fields: ['startTime', 'endTime', 'value', 'unit', 'deviceId'],
      example: {
        dataType: 'skin_temperature',
        startTime: '2025-12-19T06:00:00Z',
        endTime: '2025-12-19T06:00:00Z',
        value: 36.4,
        unit: '°C',
        deviceId: 'watch_001'
      }
    }
  ]
};

// ---- Assessment Answer Generators ----
function generateMockAnswers(type) {
  switch (type) {
    case 'GAD7':
      // 7 items, 0-3 each
      return Array.from({ length: 7 }, () => Math.floor(Math.random() * 4));
    case 'PHQ9':
      // 9 items, 0-3 each. Item 9 (index 8) = suicide ideation
      const answers = Array.from({ length: 9 }, () => Math.floor(Math.random() * 4));
      // Occasionally set item 9 to non-zero for demo
      if (Math.random() < 0.15) answers[8] = Math.floor(Math.random() * 3) + 1;
      return answers;
    case 'PSS10':
      // 10 items, each response is 0-4.
      return Array.from({ length: 10 }, () => Math.floor(Math.random() * 5));
    case 'COPSOQ':
      // 25 items (short version), 0-4 each
      return Array.from({ length: 25 }, () => Math.floor(Math.random() * 5));
    default:
      return [];
  }
}

// ---- Assessment Scoring ----
function calculateAssessmentScore(type, answers) {
  let score = answers.reduce((sum, val) => sum + val, 0);
  let severity = '';
  let suicideIdeationFlag = false;

  switch (type) {
    case 'GAD7':
      if (score <= 4) severity = 'minimal';
      else if (score <= 9) severity = 'mild';
      else if (score <= 14) severity = 'moderate';
      else severity = 'severe';
      break;
    case 'PHQ9':
      if (score <= 4) severity = 'minimal';
      else if (score <= 9) severity = 'mild';
      else if (score <= 14) severity = 'moderate';
      else if (score <= 19) severity = 'moderately_severe';
      else severity = 'severe';
      suicideIdeationFlag = answers[8] > 0; // Item 9 (index 8)
      break;
    case 'PSS10':
      score = answers.reduce((sum, value, index) => sum + ([3, 4, 6, 7].includes(index) ? 4 - value : value), 0);
      severity = 'score_only_no_diagnostic_cutoff';
      break;
    case 'COPSOQ':
      // Mean score interpretation
      const mean = score / answers.length;
      if (mean <= 1.5) severity = 'low_stress';
      else if (mean <= 2.5) severity = 'moderate_stress';
      else severity = 'high_stress';
      break;
  }

  return { score, severity, suicideIdeationFlag };
}

// ---- API Functions ----

// Profile
export async function getProfile() {
  await delay(API_DELAY);
  return { ...mockStores.profile };
}

export async function fetchProfile(serviceId, authUserId = null) {
  const localProfile = await storage.getProfileForUser(authUserId) || await storage.getProfile(serviceId);
  if (!navigator.onLine || !authUserId) return localProfile;

  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('user_id', authUserId)
    .maybeSingle();

  if (error) {
    console.warn('Supabase profile read failed; using the local copy:', error.message);
    return localProfile ? { ...localProfile, sync_status: 'pending', sync_error: error.message } : null;
  }
  if (!data) {
    if (localProfile) return updateProfile(localProfile, authUserId);
    return null;
  }

  const profile = {
    authUserId: data.user_id,
    serviceId: data.service_id,
    displayName: data.display_name,
    unit: data.unit,
    role: data.role,
    dateOfBirth: data.date_of_birth || '',
    biologicalSex: data.biological_sex || '',
    heightCm: data.height_cm == null ? null : Number(data.height_cm),
    weightKg: data.weight_kg == null ? null : Number(data.weight_kg),
    medicalNotes: data.medical_notes || '',
    trustedContactName: data.trusted_contact_name || '',
    trustedContactPhone: data.trusted_contact_phone || '',
    updated_at: data.updated_at,
    sync_status: 'synced'
  };
  return storage.saveProfile(profile);
}

export async function updateProfile(profileData, authUserId = null) {
  const pendingProfile = await storage.saveProfile({
    ...profileData,
    authUserId,
    sync_status: 'pending',
    updated_at: new Date().toISOString()
  });
  if (!navigator.onLine) {
    return { ...pendingProfile, sync_error: 'This browser is offline. Reconnect to the internet and save again.' };
  }
  if (!authUserId) return { ...pendingProfile, sync_error: 'Sign-in is required for database sync.' };

  const row = {
    user_id: authUserId,
    service_id: pendingProfile.serviceId,
    display_name: pendingProfile.displayName || '',
    unit: pendingProfile.unit,
    role: pendingProfile.role,
    date_of_birth: pendingProfile.dateOfBirth || null,
    biological_sex: pendingProfile.biologicalSex || null,
    height_cm: pendingProfile.heightCm,
    weight_kg: pendingProfile.weightKg,
    medical_notes: pendingProfile.medicalNotes || '',
    trusted_contact_name: pendingProfile.trustedContactName || '',
    trusted_contact_phone: pendingProfile.trustedContactPhone || '',
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('user_profiles')
    .upsert(row, { onConflict: 'user_id' })
    .select('*')
    .single();

  if (error) {
    console.warn('Supabase profile save failed; profile remains local and pending:', error.message);
    return { ...pendingProfile, sync_error: error.message };
  }
  return storage.saveProfile({ ...pendingProfile, updated_at: data.updated_at, sync_status: 'synced' });
}

// Vitals
export async function getVitals(range = '30d') {
  await delay(API_DELAY);
  const now = new Date();
  let cutoff = new Date(now);
  if (range === '24h') cutoff.setHours(cutoff.getHours() - 24);
  else if (range === '7d') cutoff.setDate(cutoff.getDate() - 7);
  else if (range === '30d') cutoff.setDate(cutoff.getDate() - 30);
  else cutoff.setFullYear(cutoff.getFullYear() - 1);

  const filtered = mockStores.vitals.filter(v => new Date(v.timestamp) >= cutoff);
  return [...filtered].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

export async function getLatestVitals() {
  await delay(API_DELAY);
  const sorted = [...mockStores.vitals].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return sorted[0] || null;
}

export async function syncVitals() {
  await delay(API_DELAY * 3); // Simulate sync time
  // Generate new reading
  const now = new Date();
  const lastVital = mockStores.vitals[mockStores.vitals.length - 1];
  const baseHR = lastVital ? lastVital.heartRate : 70;
  const baseHRV = lastVital ? lastVital.hrv : 45;

  const newVital = {
    id: generateId('vital'),
    timestamp: now.toISOString(),
    date: now.toISOString().split('T')[0],
    heartRate: Math.round(Math.max(50, Math.min(100, baseHR + (Math.random() - 0.5) * 10))),
    hrv: Math.round(Math.max(15, Math.min(80, baseHRV + (Math.random() - 0.5) * 10))),
    spo2: 96 + Math.floor(Math.random() * 4),
    sleepHours: Number((6.5 + Math.random() * 2).toFixed(1)),
    sleepQuality: Math.round(50 + Math.random() * 40),
    steps: Math.round(4000 + Math.random() * 6000),
    skinTemp: Number((36.3 + Math.random() * 0.8).toFixed(1)),
    source: 'health_connect',
    synced: true
  };

  mockStores.vitals.push(newVital);
  // Keep only last 90 days
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  mockStores.vitals = mockStores.vitals.filter(v => new Date(v.timestamp) >= cutoff);

  return { success: true, reading: newVital, count: mockStores.vitals.length };
}

export async function getHealthConnectSchema() {
  await delay(API_DELAY);
  return HEALTH_CONNECT_SCHEMA;
}

// Assessments
export async function getAssessments() {
  await delay(API_DELAY);
  return [...mockStores.assessments].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function getAssessmentById(id) {
  await delay(API_DELAY);
  return mockStores.assessments.find(a => a.id === id) || null;
}

export async function submitAssessment(type, answers) {
  await delay(API_DELAY);
  const result = calculateAssessmentScore(type, answers);
  const assessment = {
    id: generateId('assessment'),
    type,
    date: new Date().toISOString().split('T')[0],
    timestamp: new Date().toISOString(),
    answers,
    ...result
  };
  mockStores.assessments.unshift(assessment);
  return assessment;
}

export function getAssessmentQuestions(type) {
  // Returns question definitions for each assessment
  const questions = {
    GAD7: [
      'Feeling nervous, anxious, or on edge',
      'Not being able to stop or control worrying',
      'Worrying too much about different things',
      'Trouble relaxing',
      'Being so restless that it is hard to sit still',
      'Becoming easily annoyed or irritable',
      'Feeling afraid as if something awful might happen'
    ],
    PHQ9: [
      'Little interest or pleasure in doing things',
      'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much',
      'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself — or that you are a failure or have let yourself or your family down',
      'Trouble concentrating on things, such as reading the newspaper or watching television',
      'Moving or speaking so slowly that other people could have noticed. Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual',
      'Thoughts that you would be better off dead, or of hurting yourself in some way'
    ],
    PSS10: [
      'In the last month, how often have you been upset because of something that happened unexpectedly?',
      'In the last month, how often have you felt that you were unable to control the important things in your life?',
      'In the last month, how often have you felt nervous and stressed?',
      'In the last month, how often have you felt confident about your ability to handle your personal problems?',
      'In the last month, how often have you felt that things were going your way?',
      'In the last month, how often have you found that you could not cope with all the things that you had to do?',
      'In the last month, how often have you been able to control irritations in your life?',
      'In the last month, how often have you felt that you were on top of things?',
      'In the last month, how often have you been angered because of things that were outside of your control?',
      'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?'
    ],
    COPSOQ: [
      'Do you have to work very fast?',
      'Do you have to do the same things over and over again?',
      'Is your work unevenly distributed so it piles up?',
      'Do you have enough time for your work tasks?',
      'Do you have the possibility to decide for yourself how to do your work?',
      'Do you have a large degree of influence on the decisions concerning your work?',
      'Can you choose when to take a break?',
      'Is your work meaningful?',
      'Do you feel that the work you do is important?',
      'Do you feel motivated and engaged in your work?',
      'Is there a good atmosphere between you and your colleagues?',
      'Do you get help and support from your colleagues?',
      'Do you get help and support from your immediate superior?',
      'Does your immediate superior give you feedback on your work?',
      'Are you treated fairly at your workplace?',
      'Are you satisfied with your work prospects?',
      'Are you satisfied with your physical working conditions?',
      'Are you satisfied with your psychological working conditions?',
      'Do you have the possibility of learning new things through your work?',
      'Can you use your skills in your work?',
      'Does your work give you the opportunity to develop your skills?',
      'Is your work emotionally demanding?',
      'Does your work put you in emotionally disturbing situations?',
      'Do you have to hide your feelings in your work?',
      'Do you feel burnt out because of your work?'
    ]
  };

  return questions[type] || [];
}

export function getAssessmentOptions(type) {
  if (type === 'PSS10') {
    return [
      { value: 0, label: 'Never' },
      { value: 1, label: 'Almost never' },
      { value: 2, label: 'Sometimes' },
      { value: 3, label: 'Fairly often' },
      { value: 4, label: 'Very often' }
    ];
  }
  if (type === 'COPSOQ') {
    return [
      { value: 0, label: 'Not at all' },
      { value: 1, label: 'A little bit' },
      { value: 2, label: 'Moderately' },
      { value: 3, label: 'Quite a bit' },
      { value: 4, label: 'Extremely' }
    ];
  }
  // GAD7, PHQ9
  return [
    { value: 0, label: 'Not at all' },
    { value: 1, label: 'Several days' },
    { value: 2, label: 'More than half the days' },
    { value: 3, label: 'Nearly every day' }
  ];
}

// Medical Records
export async function getMedicalRecords() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return [];

  const { data, error } = await supabase
    .from('medical_records')
    .select('id, record_type, test_date, extracted_data, prediction, processing_status, model_name, created_at')
    .eq('user_id', user.id)
    .order('test_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    console.warn('Could not load saved medical records:', error.message);
    return [];
  }
  return data.map(record => ({
    id: record.id,
    type: record.record_type,
    date: record.test_date,
    timestamp: record.created_at,
    parsedData: record.extracted_data || {},
    prediction: record.prediction,
    processingStatus: record.processing_status,
    modelName: record.model_name
  }));
}

export async function uploadMedicalRecord(file, type, testDate) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', type);
  formData.append('testDate', testDate);

  const { data, error } = await supabase.functions.invoke('process-medical-record', {
    body: formData
  });
  if (error) {
    let message = error.message || 'Medical report processing failed.';
    try {
      const body = await error.context?.json();
      if (body?.error) message = body.error;
    } catch (_) {
      // Keep the Functions client message when the response has no JSON body.
    }
    throw new Error(message);
  }
  return data?.record;
}

function generateMockMedicalData(type) {
  // Return mock parsed data based on type
  const templates = {
    annual_evaluation: {
      'Height': { value: 170 + Math.floor(Math.random() * 20), unit: 'cm', refRange: '160-190', flag: 'normal' },
      'Weight': { value: 65 + Math.floor(Math.random() * 25), unit: 'kg', refRange: '60-85', flag: 'normal' },
      'BMI': { value: Number((20 + Math.random() * 8).toFixed(1)), unit: '', refRange: '18.5-24.9', flag: Math.random() > 0.5 ? 'normal' : 'high' },
      'Blood Pressure': { value: `${110 + Math.floor(Math.random() * 30)}/${70 + Math.floor(Math.random() * 20)}`, unit: 'mmHg', refRange: '<120/80', flag: Math.random() > 0.7 ? 'high' : 'normal' },
      'Pulse': { value: 60 + Math.floor(Math.random() * 20), unit: 'bpm', refRange: '60-100', flag: 'normal' }
    },
    blood_work: {
      'Hemoglobin': { value: Number((12 + Math.random() * 5).toFixed(1)), unit: 'g/dL', refRange: '13.5-17.5', flag: 'normal' },
      'WBC Count': { value: Number((4 + Math.random() * 7).toFixed(1)), unit: 'K/µL', refRange: '4.5-11.0', flag: 'normal' },
      'Fasting Glucose': { value: 80 + Math.floor(Math.random() * 30), unit: 'mg/dL', refRange: '70-100', flag: 'normal' },
      'HbA1c': { value: Number((4.5 + Math.random() * 1.5).toFixed(1)), unit: '%', refRange: '<5.7', flag: 'normal' }
    },
    lipid_profile: {
      'Total Cholesterol': { value: 160 + Math.floor(Math.random() * 60), unit: 'mg/dL', refRange: '<200', flag: 'normal' },
      'LDL Cholesterol': { value: 80 + Math.floor(Math.random() * 60), unit: 'mg/dL', refRange: '<100', flag: Math.random() > 0.5 ? 'high' : 'normal' },
      'HDL Cholesterol': { value: 35 + Math.floor(Math.random() * 30), unit: 'mg/dL', refRange: '>40', flag: Math.random() > 0.3 ? 'normal' : 'low' },
      'Triglycerides': { value: 80 + Math.floor(Math.random() * 120), unit: 'mg/dL', refRange: '<150', flag: Math.random() > 0.6 ? 'normal' : 'high' }
    }
  };
  return templates[type] || {};
}

// Specialist Consults
export async function getConsults() {
  await delay(API_DELAY);
  return [...mockStores.consults].sort((a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date));
}

export async function bookConsult(data) {
  await delay(API_DELAY);
  const consult = {
    id: generateId('consult'),
    ...data,
    timestamp: new Date().toISOString(),
    status: 'booked'
  };
  mockStores.consults.unshift(consult);
  return consult;
}

export async function getSampleDoctors() {
  await delay(API_DELAY);
  return [
    { id: 'doc_001', name: 'Dr. Priya Sharma (Sample)', speciality: 'Psychiatry', modes: ['video', 'audio'], languages: ['English', 'Hindi'] },
    { id: 'doc_002', name: 'Dr. Rajesh Kumar (Sample)', speciality: 'Clinical Psychology', modes: ['audio', 'in_person'], languages: ['English', 'Hindi'] },
    { id: 'doc_003', name: 'Dr. Anita Desai (Sample)', speciality: 'Counselling Psychology', modes: ['video', 'in_person'], languages: ['English', 'Hindi', 'Marathi'] },
    { id: 'doc_004', name: 'Dr. Vikram Singh (Sample)', speciality: 'Psychiatry', modes: ['video', 'audio', 'in_person'], languages: ['English', 'Hindi', 'Punjabi'] }
  ];
}

export async function getAvailableSlots(doctorId, date) {
  await delay(API_DELAY);
  // Generate mock slots for the date
  const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00'];
  // Randomly mark some as unavailable
  return slots.map(time => ({
    time,
    available: Math.random() > 0.3
  }));
}

// Journal
export async function getJournalEntries() {
  await delay(API_DELAY);
  return [...mockStores.journal].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function saveJournalEntry(content) {
  await delay(API_DELAY);
  const entry = {
    id: generateId('journal'),
    date: new Date().toISOString().split('T')[0],
    timestamp: new Date().toISOString(),
    content
  };
  mockStores.journal.unshift(entry);
  return entry;
}

export async function deleteJournalEntry(id) {
  await delay(API_DELAY);
  const idx = mockStores.journal.findIndex(e => e.id === id);
  if (idx >= 0) {
    mockStores.journal.splice(idx, 1);
    return { success: true };
  }
  return { success: false };
}

// Counsellor
export async function getCounsellorCases() {
  await delay(API_DELAY);
  // Only return cases with consent
  return mockStores.counsellorCases.filter(c => c.consentGiven);
}

export async function getCounsellorCaseDetail(id) {
  await delay(API_DELAY);
  const c = mockStores.counsellorCases.find(c => c.id === id);
  if (!c) return null;
  // Include more detail for the selected case
  return {
    ...c,
    vitalsTrend: await getVitals('30d'),
    assessments: mockStores.assessments,
    notes: c.notes
  };
}

export async function saveCounsellorNotes(caseId, notes) {
  await delay(API_DELAY);
  const idx = mockStores.counsellorCases.findIndex(c => c.id === caseId);
  if (idx >= 0) {
    mockStores.counsellorCases[idx].notes = notes;
    return { success: true };
  }
  return { success: false };
}

// Unit Dashboard
export async function getUnitAggregates(unitId) {
  await delay(API_DELAY);
  let aggregates = mockStores.unitAggregates;
  if (unitId) {
    aggregates = aggregates.filter(u => u.unitId === unitId);
  }
  // Enforce minimum cohort size of 10
  return aggregates.filter(u => u.cohortSize >= 10);
}

// Consent / Privacy
export async function getConsentSettings() {
  await delay(API_DELAY);
  return { ...mockStores.consent };
}

export async function updateConsentSettings(settings) {
  await delay(API_DELAY);
  mockStores.consent = { ...mockStores.consent, ...settings };
  return { ...mockStores.consent };
}

export async function exportUserData() {
  await delay(API_DELAY * 2);
  // Compile all user data
  const data = {
    profile: mockStores.profile,
    vitals: mockStores.vitals,
    assessments: mockStores.assessments,
    medicalRecords: mockStores.medicalRecords,
    consults: mockStores.consults,
    journal: mockStores.journal,
    consent: mockStores.consent,
    exportedAt: new Date().toISOString(),
    disclaimer: 'ALL DATA IS SIMULATED FOR DEMONSTRATION PURPOSES ONLY'
  };
  return data;
}

export async function deleteUserData() {
  await delay(API_DELAY * 2);
  // Reset to initial state
  mockStores.vitals = [];
  mockStores.assessments = [];
  mockStores.medicalRecords = [];
  mockStores.consults = [];
  mockStores.journal = [];
  mockStores.consent = {
    wearable: true,
    healthConnect: true,
    assessments: true,
    medicalRecords: true,
    journal: false,
    location: false,
    shareWithCounsellor: true,
    shareWithCommand: false
  };
  initializeMockData();
  return { success: true };
}

// Initialize on load
initializeMockData();

// Export schema for documentation
export { HEALTH_CONNECT_SCHEMA };
