/**
 * Samarth AI - Personnel App View Controller
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from '../pwa.js';
import * as api from '../api.js';
import * as storage from '../storage.js';
import { score, getBandConfig, getScoringDocumentation } from '../scoring.js';
import { createVitalsChart, createAssessmentHistoryChart, createDriversChart, destroyChart, registerChart } from '../charts.js';
import { formatDate, formatRelativeTime, formatBPM, formatHRV, formatSpO2, formatTemperature, formatSteps, getStatusColor, getStatusBgColor } from '../utils.js';
import { supabase } from '../supabase-client.js';

// Make available globally
window.api = api;
window.score = score;
window.getBandConfig = getBandConfig;
window.formatDate = formatDate;
window.formatRelativeTime = formatRelativeTime;
window.formatBPM = formatBPM;
window.formatHRV = formatHRV;
window.formatSpO2 = formatSpO2;
window.formatTemperature = formatTemperature;
window.formatSteps = formatSteps;
window.getStatusColor = getStatusColor;
window.getStatusBgColor = getStatusBgColor;
window.showToast = showToast;

// ---- App State ----
const state = {
    currentView: 'dashboard',
    vitals: [],
    assessments: [],
    medicalRecords: [],
    medicalRecordsLoaded: false,
    consults: [],
    journal: [],
    consent: {},
    currentVitalsRange: '24h',
    currentVitalsMetric: 'heartRate',
    vitalsChart: null,
    driversChart: null,
    assessmentHistoryChart: null,
    distressGauge: null,
    breathingActive: false,
    breathingPattern: 'box',
    breathingCycle: 0,
    soundscapeContext: null,
    activeSoundscape: null
};

// ---- View Management ----
function showView(viewName) {
    const views = ['dashboard', 'vitals', 'distress', 'assessments', 'medical', 'consults', 'toolkit', 'history', 'privacy', 'profile'];

    views.forEach(v => {
        const section = document.getElementById(`view-${v}`);
        if (section) section.classList.add('hidden');
    });

    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        targetView.classList.remove('hidden');
        targetView.classList.add('animate-tab-entry');
    }

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        const btnView = btn.id.replace('nav-', '');
        if (btnView === viewName) {
            btn.classList.add('active');
            btn.className = 'nav-btn active w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 bg-saffron-500/10 text-saffron-400 border border-saffron-500/30 shadow-sm';
        } else if (['dashboard', 'vitals', 'distress'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        } else if (['assessments'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        } else if (['medical', 'consults'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        } else if (['toolkit', 'history'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        } else if (['privacy'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        } else if (['profile'].includes(btnView)) {
            btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
        }
    });

    state.currentView = viewName;
    loadViewData(viewName);
}

async function loadViewData(viewName) {
    try {
        switch (viewName) {
            case 'dashboard': await loadDashboard(); break;
            case 'vitals': await loadVitalsView(); break;
            case 'distress': await loadDistressView(); break;
            case 'assessments': await loadAssessmentsView(); break;
            case 'medical': await loadMedicalView(); break;
            case 'consults': await loadConsultsView(); break;
            case 'toolkit': await loadToolkitView(); break;
            case 'history': await loadHistoryView(); break;
            case 'privacy': await loadPrivacyView(); break;
            case 'profile': await loadProfileView(); break;
        }
    } catch (error) {
        console.error(`Failed to load ${viewName}:`, error);
        showToast('Failed to load view', 'error');
    }
}

// ---- Data Loading ----
async function loadAllData() {
    const [vitals, assessments, medicalRecords, consults, journal, consent] = await Promise.all([
        api.getVitals('30d'),
        api.getAssessments(),
        api.getMedicalRecords(),
        api.getConsults(),
        api.getJournalEntries(),
        api.getConsentSettings()
    ]);

    state.vitals = vitals;
    state.assessments = assessments;
    state.medicalRecords = medicalRecords;
    state.medicalRecordsLoaded = true;
    state.consults = consults;
    state.journal = journal;
    state.consent = consent;

    return { vitals, assessments, medicalRecords, consults, journal, consent };
}

// ---- Dashboard ----
async function loadDashboard() {
    if (state.vitals.length === 0) await loadAllData();

    const latestVital = state.vitals[state.vitals.length - 1];
    if (latestVital) {
        updateElement('stat-hr', formatBPM(latestVital.heartRate));
        updateElement('stat-hrv', formatHRV(latestVital.hrv));
        updateElement('stat-sleep', latestVital.sleepHours.toFixed(1));
        updateElement('stat-spo2', formatSpO2(latestVital.spo2));
    }

    updateDistressBand('dashboard-distress-band');
}

function updateDistressBand(bandId) {
    const result = score(state.vitals, state.assessments, state.medicalRecords);
    const bandConfig = getBandConfig(result.band);

    const bandEl = document.getElementById(bandId);
    const confidenceEl = document.getElementById('dashboard-confidence');

    if (bandEl) {
        bandEl.className = `glass-panel border rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 ${getBandBorderClass(result.band)}`;
        const iconEl = bandEl.querySelector('i.fa-solid');
        const labelEl = bandEl.querySelector('h3');

        if (iconEl) {
            iconEl.className = `fa-solid ${getBandIcon(result.band)} text-2xl shrink-0`;
            iconEl.parentElement.className = `w-14 h-14 rounded-2xl ${getBandIconBg(result.band)} flex items-center justify-center`;
        }
        if (labelEl) {
            labelEl.innerHTML = `Current Status: <span class="${getBandTextColor(result.band)}">${bandConfig.label}</span>`;
        }
    }

    if (confidenceEl) {
        confidenceEl.textContent = `${Math.round(result.confidence[0] * 100)}–${Math.round(result.confidence[1] * 100)}%`;
    }

    return result;
}

function getBandBorderClass(band) {
    const classes = {
        steady: 'border border-emerald-500/30',
        watch: 'border border-saffron-500/30',
        needs_support: 'border border-rose-500/30'
    };
    return classes[band] || classes.steady;
}

function getBandIcon(band) {
    const icons = {
        steady: 'fa-circle-check',
        watch: 'fa-eye',
        needs_support: 'fa-triangle-exclamation'
    };
    return icons[band] || icons.steady;
}

function getBandIconBg(band) {
    const bgs = {
        steady: 'bg-emerald-500/20 text-emerald-400',
        watch: 'bg-saffron-500/20 text-saffron-400',
        needs_support: 'bg-rose-500/20 text-rose-400'
    };
    return bgs[band] || bgs.steady;
}

function getBandTextColor(band) {
    const colors = {
        steady: 'text-emerald-400',
        watch: 'text-saffron-400',
        needs_support: 'text-rose-400'
    };
    return colors[band] || colors.steady;
}

// ---- Vitals View ----
async function loadVitalsView() {
    if (state.vitals.length === 0) await loadAllData();

    initVitalsTabs();
    initMetricSelector();
    renderVitalsChart();
    renderSyncHistory();
    renderHealthConnectSchema();
}

function initVitalsTabs() {
    document.querySelectorAll('.vitals-range-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.vitals-range-btn').forEach(b => {
                b.className = 'vitals-range-btn px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition-all';
            });
            btn.className = 'vitals-range-btn px-4 py-2 rounded-lg text-sm font-medium bg-saffron-500 text-white transition-all';
            state.currentVitalsRange = btn.id.replace('vitals-range-', '');
            renderVitalsChart();
        });
    });
}

function initMetricSelector() {
    document.querySelectorAll('.metric-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.metric-btn').forEach(b => {
                b.className = 'metric-btn px-4 py-2 rounded-xl bg-navy-900 border border-slate-700 text-slate-300 hover:text-white hover:border-saffron-500/50 transition-all text-sm font-medium';
            });
            btn.className = 'metric-btn px-4 py-2 rounded-xl bg-saffron-500 text-white transition-all text-sm font-medium';
            state.currentVitalsMetric = btn.id.replace('metric-', '');
            renderVitalsChart();
        });
    });
}

function renderVitalsChart() {
    const canvas = document.getElementById('vitals-chart');
    if (!canvas) return;

    let data = state.vitals;
    if (state.currentVitalsRange !== 'all') {
        const now = new Date();
        const cutoff = new Date(now);
        if (state.currentVitalsRange === '24h') cutoff.setHours(cutoff.getHours() - 24);
        else if (state.currentVitalsRange === '7d') cutoff.setDate(cutoff.getDate() - 7);
        else if (state.currentVitalsRange === '30d') cutoff.setDate(cutoff.getDate() - 30);
        data = data.filter(v => new Date(v.timestamp) >= cutoff);
    }

    destroyChart('vitals-chart');
    const chart = createVitalsChart(canvas.getContext('2d'), data, {
        metric: state.currentVitalsMetric,
        label: getMetricLabel(state.currentVitalsMetric),
        color: getMetricColor(state.currentVitalsMetric),
        fillColor: getMetricColor(state.currentVitalsMetric) + '33'
    });
    registerChart('vitals-chart', chart);
}

function getMetricLabel(metric) {
    const labels = {
        heartRate: 'Heart Rate (BPM)',
        hrv: 'HRV (RMSSD)',
        spo2: 'SpO₂ (%)',
        sleepHours: 'Sleep (hrs)',
        steps: 'Steps',
        skinTemp: 'Skin Temp (°C)'
    };
    return labels[metric] || metric;
}

function getMetricColor(metric) {
    const colors = {
        heartRate: '#F97316',
        hrv: '#16A34A',
        spo2: '#14B8A6',
        sleepHours: '#8B5CF6',
        steps: '#F59E0B',
        skinTemp: '#EC4899'
    };
    return colors[metric] || '#F97316';
}

function renderSyncHistory() {
    const tbody = document.getElementById('sync-history-body');
    if (!tbody) return;

    const syncMap = new Map();
    state.vitals.forEach(v => {
        const key = `${v.date}-${v.source}`;
        if (!syncMap.has(key)) {
            syncMap.set(key, { date: v.date, source: v.source, count: 0, status: 'synced' });
        }
        syncMap.get(key).count++;
    });

    const syncHistory = Array.from(syncMap.values())
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 20);

    if (syncHistory.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="py-8 text-center text-slate-400">No sync history yet. Tap "Sync Now" to begin.</td></tr>';
        return;
    }

    tbody.innerHTML = syncHistory.map(s => `
        <tr class="hover:bg-slate-800/40 transition-colors">
            <td class="py-2.5 font-mono text-slate-300">${formatDate(s.date)}</td>
            <td class="py-2.5">
                <span class="flex items-center space-x-1.5 bg-navy-900/80 px-2.5 py-1 rounded-md border border-slate-700/60 text-xs">
                    <i class="fa-solid fa-circle-check ${getSourceColor(s.source)}"></i>
                    <span>${getSourceLabel(s.source)}</span>
                </span>
            </td>
            <td class="py-2.5 text-right">
                <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono">${s.status.toUpperCase()}</span>
            </td>
            <td class="py-2.5 font-mono text-slate-400">${s.count} readings</td>
        </tr>
    `).join('');
}

function getSourceColor(source) {
    const colors = {
        wearable: 'text-saffron-400',
        health_connect: 'text-emerald-400',
        manual: 'text-sky-400'
    };
    return colors[source] || 'text-slate-400';
}

function getSourceLabel(source) {
    const labels = {
        wearable: 'Wearables SDK',
        health_connect: 'Health Connect',
        manual: 'Manual Entry'
    };
    return labels[source] || source;
}

function renderHealthConnectSchema() {
    const schemaEl = document.getElementById('health-connect-schema');
    if (schemaEl) {
        schemaEl.textContent = JSON.stringify({
            device_id: "SAMARTH-BAND-v4",
            user_id: "AMC-1103",
            telemetry: {
                heart_rate_bpm: 74,
                spo2_percent: 98,
                sleep_hours: 7.8,
                step_count: 8900
            },
            timestamp: new Date().toISOString()
        }, null, 2);
    }
}

// ---- Distress View ----
async function loadDistressView() {
    if (state.vitals.length === 0) await loadAllData();
    updateDistressBandDetail();
}

function updateDistressBandDetail() {
    const result = score(state.vitals, state.assessments, state.medicalRecords);
    const bandConfig = getBandConfig(result.band);

    const bandEl = document.getElementById('distress-band');
    if (bandEl) {
        bandEl.className = `glass-panel border rounded-2xl p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 ${getBandBorderClass(result.band)}`;
        const iconEl = bandEl.querySelector('i.fa-solid');
        const labelEl = document.getElementById('distress-label');

        if (iconEl) {
            iconEl.className = `fa-solid ${getBandIcon(result.band)} text-2xl shrink-0`;
            iconEl.parentElement.className = `w-14 h-14 rounded-2xl ${getBandIconBg(result.band)} flex items-center justify-center`;
        }
        if (labelEl) {
            labelEl.textContent = bandConfig.label;
        }
    }

    const confidenceEl = document.getElementById('distress-confidence');
    if (confidenceEl) {
        confidenceEl.textContent = `Confidence: ${Math.round(result.confidence[0] * 100)}–${Math.round(result.confidence[1] * 100)}%`;
    }

    // Drivers
    const driversEl = document.getElementById('distress-drivers');
    if (driversEl) {
        driversEl.innerHTML = result.drivers.map((d, i) => `
            <div class="p-3 rounded-xl bg-navy-900/80 border border-slate-700/60 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-saffron-500/15 text-saffron-300 border border-saffron-500/30">#${i + 1}</span>
                    <span class="text-[10px] font-mono text-saffron-400">${d.contribution.toFixed(1)}%</span>
                </div>
                <p class="text-sm text-slate-200">${d.plainLanguage}</p>
                <div class="w-full h-1.5 bg-navy-950 rounded-full overflow-hidden">
                    <div class="h-full rounded-full" style="width: ${d.contribution}%; background: ${getBandColor(result.band)};"></div>
                </div>
            </div>
        `).join('');
    }

    // Weekly change
    const changeEl = document.getElementById('distress-weekly-change');
    if (changeEl) {
        changeEl.textContent = result.weeklyChange;
    }

    // Drivers chart
    const ctx = document.getElementById('drivers-chart');
    if (ctx) {
        destroyChart('drivers-chart');
        const chart = createDriversChart(ctx.getContext('2d'), result.drivers);
        registerChart('drivers-chart', chart);
    }

    // Model documentation
    const docEl = document.getElementById('model-doc');
    if (docEl) {
        docEl.textContent = getScoringDocumentation();
    }
}

function getBandColor(band) {
    const colors = {
        steady: '#16A34A',
        watch: '#F97316',
        needs_support: '#EF4444'
    };
    return colors[band] || colors.steady;
}

// ---- Assessments View ----
let activeAssessmentKey = 'gad7';
let assessDisplayMode = 'step';
let currentStepIdx = 0;
let currentAnswers = {};
let highlightedUnanswered = new Set();
let lastComputedResult = null;
let resultChartInstance = null;
let resultChartType = 'bar';

let activeAssessmentSchedule = 'fortnightly';
const ASSESSMENTS = {
    gad7: {
        key: 'gad7',
        schedule: 'fortnightly',
        type: 'GAD-7',
        title: 'GAD-7 — Generalized Anxiety Screening',
        description: 'Suggested repeat: every two weeks. Think about the past two weeks. Total range: 0-21; this is a screening score, not a diagnosis.',
        options: [
            { value: 0, label: 'Not at all' },
            { value: 1, label: 'Several days' },
            { value: 2, label: 'More than half the days' },
            { value: 3, label: 'Nearly every day' }
        ],
        questions: [
            { id: 'q1', category: 'Anxiety', text: 'Feeling nervous, anxious, or on edge' },
            { id: 'q2', category: 'Worry Control', text: 'Not being able to stop or control worrying' },
            { id: 'q3', category: 'Worry Scope', text: 'Worrying too much about different things' },
            { id: 'q4', category: 'Relaxation', text: 'Trouble relaxing' },
            { id: 'q5', category: 'Restlessness', text: 'Being so restless that it is hard to sit still' },
            { id: 'q6', category: 'Irritability', text: 'Becoming easily annoyed or irritable' },
            { id: 'q7', category: 'Apprehension', text: 'Feeling afraid, as if something awful might happen' }
        ]
    },
    phq9: {
        key: 'phq9',
        schedule: 'fortnightly',
        type: 'PHQ-9',
        title: 'PHQ-9 — Depression Screening',
        description: 'Suggested repeat: every two weeks. Think about the past two weeks. Total range: 0-27; this is a screening score, not a diagnosis.',
        options: [
            { value: 0, label: 'Not at all' },
            { value: 1, label: 'Several days' },
            { value: 2, label: 'More than half the days' },
            { value: 3, label: 'Nearly every day' }
        ],
        questions: [
            { id: 'q1', category: 'Anhedonia', text: 'Little interest or pleasure in doing things' },
            { id: 'q2', category: 'Depressed Mood', text: 'Feeling down, depressed, or hopeless' },
            { id: 'q3', category: 'Sleep', text: 'Trouble falling or staying asleep, or sleeping too much' },
            { id: 'q4', category: 'Fatigue', text: 'Feeling tired or having little energy' },
            { id: 'q5', category: 'Appetite', text: 'Poor appetite or overeating' },
            { id: 'q6', category: 'Self-Worth', text: 'Feeling bad about yourself — or that you are a failure or have let yourself or your family down' },
            { id: 'q7', category: 'Concentration', text: 'Trouble concentrating on things, such as reading the newspaper or watching television' },
            { id: 'q8', category: 'Psychomotor', text: 'Moving or speaking so slowly that other people could have noticed. Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual' },
            { id: 'q9', category: 'Suicidal Ideation', text: 'Thoughts that you would be better off dead, or of hurting yourself in some way' }
        ]
    },
    pss10: {
        key: 'pss10',
        schedule: 'monthly',
        type: 'PSS-10',
        title: 'PSS-10 - Perceived Stress',
        description: 'Monthly check-in about feelings and thoughts during the last month. Score range: 0-40; this scale has no diagnostic cutoffs.',
        options: [
            { value: 0, label: 'Never' },
            { value: 1, label: 'Almost never' },
            { value: 2, label: 'Sometimes' },
            { value: 3, label: 'Fairly often' },
            { value: 4, label: 'Very often' }
        ],
        questions: [
            { id: 'q1', category: 'Perceived stress', text: 'In the last month, how often have you been upset because of something that happened unexpectedly?' },
            { id: 'q2', category: 'Control', text: 'In the last month, how often have you felt that you were unable to control the important things in your life?' },
            { id: 'q3', category: 'Stress', text: 'In the last month, how often have you felt nervous and stressed?' },
            { id: 'q4', category: 'Coping', reverse: true, text: 'In the last month, how often have you felt confident about your ability to handle your personal problems?' },
            { id: 'q5', category: 'Outlook', reverse: true, text: 'In the last month, how often have you felt that things were going your way?' },
            { id: 'q6', category: 'Coping', text: 'In the last month, how often have you found that you could not cope with all the things that you had to do?' },
            { id: 'q7', category: 'Control', reverse: true, text: 'In the last month, how often have you been able to control irritations in your life?' },
            { id: 'q8', category: 'Coping', reverse: true, text: 'In the last month, how often have you felt that you were on top of things?' },
            { id: 'q9', category: 'Control', text: 'In the last month, how often have you been angered because of things that were outside of your control?' },
            { id: 'q10', category: 'Overload', text: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?' }
        ]
    },
    copsoq: {
        key: 'copsoq',
        schedule: 'fortnightly',
        type: 'COPSOQ',
        title: 'COPSOQ-inspired Workplace Conditions Survey (demo)',
        description: 'Scheduled fortnightly in this app. This demo adaptation is not an official COPSOQ form or validated score; use an approved version for formal assessment.',
        options: [
            { value: 0, label: 'Never / Hardly ever' },
            { value: 25, label: 'Seldom' },
            { value: 50, label: 'Sometimes' },
            { value: 75, label: 'Often' },
            { value: 100, label: 'Always' }
        ],
        questions: [
            { id: 'q1', category: 'Quantitative Demands', text: 'Is your workload unevenly distributed so it piles up?' },
            { id: 'q2', category: 'Quantitative Demands', text: 'How often do you not have time to complete all your work tasks?' },
            { id: 'q3', category: 'Work Pace', text: 'Do you have to work very fast or maintain an intense operational pace?' },
            { id: 'q4', category: 'Emotional Demands', text: 'Does your work put you in emotionally disturbing situations?' },
            { id: 'q5', category: 'Emotional Demands', text: 'Do you have to deal with other people\'s personal problems as part of your duty?' },
            { id: 'q6', category: 'Emotional Demands', text: 'Does your role require you to hide your feelings during shifts?' },
            { id: 'q7', category: 'Role Clarity (Rev.)', reverse: true, text: 'Do you have clear objectives and expectations for your responsibilities?' },
            { id: 'q8', category: 'Social Support (Rev.)', reverse: true, text: 'How often do you get help and support from your immediate superior when needed?' },
            { id: 'q9', category: 'Social Support (Rev.)', reverse: true, text: 'How often are your colleagues willing to listen to your work-related problems?' },
            { id: 'q10', category: 'Burnout', text: 'How often have you felt physically exhausted over the past 4 weeks?' },
            { id: 'q11', category: 'Burnout', text: 'How often have you felt emotionally exhausted over the past 4 weeks?' },
            { id: 'q12', category: 'Burnout', text: 'How often have you thought "I cannot take it anymore"?' },
            { id: 'q13', category: 'Sleeping Troubles', text: 'How often have you found it hard to go to sleep?' },
            { id: 'q14', category: 'Sleeping Troubles', text: 'How often have you woken up too early and been unable to get back to sleep?' },
            { id: 'q15', category: 'Work-Life Conflict', text: 'Do you feel that your work drains so much energy that it negatively affects your private life?' },
            { id: 'q16', category: 'Work-Life Conflict', text: 'Do you feel that your work takes so much time that it negatively affects your personal/family life?' }
        ]
    }
};

const DRAFT_PREFIX = 'samarth_draft_';
const HISTORY_STORAGE_KEY = 'samarth_assessment_history';

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getQuestionOptions(def, q) {
    if (q.labels) {
        return q.labels.map((lbl, idx) => ({ value: idx + 1, label: lbl }));
    }
    return def.options;
}

function getTierBadgeStyle(tier) {
    const t = String(tier || '').toLowerCase();
    if (t.includes('extremely severe') || t.includes('severe') || t.includes('very low') || t.includes('critical') || t.includes('high') && t.includes('risk')) {
        return { cls: 'bg-red-500/20 text-red-300 border border-red-500/40', bar: '#EF4444', level: 'red' };
    }
    if (t.includes('moderate') || t.includes('high') || t.includes('elevated')) {
        return { cls: 'bg-saffron-500/20 text-saffron-300 border border-saffron-500/40', bar: '#F97316', level: 'saffron' };
    }
    if (t.includes('mild') || t.includes('fair')) {
        return { cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40', bar: '#F59E0B', level: 'amber' };
    }
    return { cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40', bar: '#16A34A', level: 'emerald' };
}

// Clinical Scoring Engines
function scoreAssessment(key, answers) {
    const def = ASSESSMENTS[key];
    const val = (id) => Number(answers[id]);

    if (key === 'gad7') {
        const total = def.questions.reduce((s, q) => s + val(q.id), 0);
        let tier = 'Minimal';
        if (total >= 15) tier = 'Severe';
        else if (total >= 10) tier = 'Moderate';
        else if (total >= 5) tier = 'Mild';

        const worryCore = val('q1') + val('q2') + val('q3') + val('q7');
        const somatic = val('q4') + val('q5') + val('q6');

        return {
            total_score: total,
            severity_tier: tier,
            subscale_scores: {
                'Worry & Fear': { score: worryCore, max: 12, tier: worryCore >= 8 ? 'Elevated' : 'Normal' },
                'Arousal & Tension': { score: somatic, max: 9, tier: somatic >= 6 ? 'Elevated' : 'Normal' }
            },
            chart: {
                labels: def.questions.map((_, i) => `Q${i + 1}`),
                values: def.questions.map((q) => val(q.id)),
                max: 3,
                colors: def.questions.map((q) => (val(q.id) >= 3 ? '#EF4444' : val(q.id) === 2 ? '#F97316' : val(q.id) === 1 ? '#F59E0B' : '#16A34A')),
                caption: 'GAD-7 Item-Level Distribution (0–3 scale)'
            },
            headline: `Anxiety Severity: ${tier}`,
            badgeText: `Score: ${total} / 21 • ${tier}`,
            recommendation: buildRecommendation('GAD-7', tier, `Total GAD-7 score is ${total}/21 (${tier}).`)
        };
    }

    if (key === 'phq9') {
        const total = def.questions.reduce((s, q) => s + val(q.id), 0);
        let tier = 'Minimal';
        if (total >= 20) tier = 'Severe';
        else if (total >= 15) tier = 'Moderately Severe';
        else if (total >= 10) tier = 'Moderate';
        else if (total >= 5) tier = 'Mild';

        // Crisis check - Item 9
        if (val('q9') > 0) {
            showCrisisScreen();
            return null;
        }

        const mood = val('q1') + val('q2');
        const somatic = val('q3') + val('q4') + val('q5');
        const cognitive = val('q6') + val('q7') + val('q8');

        return {
            total_score: total,
            severity_tier: tier,
            subscale_scores: {
                'Mood': { score: mood, max: 6, tier: mood >= 4 ? 'Elevated' : 'Normal' },
                'Somatic': { score: somatic, max: 9, tier: somatic >= 6 ? 'Elevated' : 'Normal' },
                'Cognitive': { score: cognitive, max: 6, tier: cognitive >= 4 ? 'Elevated' : 'Normal' }
            },
            chart: {
                labels: def.questions.map((_, i) => `Q${i + 1}`),
                values: def.questions.map((q) => val(q.id)),
                max: 3,
                colors: def.questions.map((q) => (val(q.id) >= 3 ? '#EF4444' : val(q.id) === 2 ? '#F97316' : val(q.id) === 1 ? '#F59E0B' : '#16A34A')),
                caption: 'PHQ-9 Item-Level Distribution (0–3 scale)'
            },
            headline: `Depression Severity: ${tier}`,
            badgeText: `Score: ${total} / 27 • ${tier}`,
            recommendation: buildRecommendation('PHQ-9', tier, `Total PHQ-9 score is ${total}/27 (${tier}).`)
        };
    }

    if (key === 'pss10') {
        const reverseItems = new Set(['q4', 'q5', 'q7', 'q8']);
        const scored = def.questions.map(q => reverseItems.has(q.id) ? 4 - val(q.id) : val(q.id));
        const total = scored.reduce((sum, answer) => sum + answer, 0);
        return {
            total_score: total,
            severity_tier: 'Score only',
            subscale_scores: {
                'Perceived stress (PSS-10)': { score: total, max: 40, tier: 'No diagnostic cutoff' }
            },
            chart: {
                labels: def.questions.map((_, i) => `Q${i + 1}`),
                values: def.questions.map(q => val(q.id)),
                max: 4,
                colors: def.questions.map(q => val(q.id) >= 3 ? '#F97316' : val(q.id) >= 2 ? '#F59E0B' : '#16A34A'),
                caption: 'PSS-10 item responses (0-4); four positive items are reverse-scored for total'
            },
            headline: 'Perceived stress score',
            badgeText: `Score: ${total} / 40 - no diagnostic cutoff`,
            recommendation: {
                level: 'informational',
                heading: 'Perceived stress score',
                body: `PSS-10 total: ${total}/40. This scale describes perceived stress and has no diagnostic cutoffs. Consider the result alongside your own experience; seek support if stress is affecting daily life.`,
                borderCls: 'border-sky-500/40 bg-sky-500/10'
            }
        };
    }

    if (key === 'copsoq') {
        const avg = (ids, reverse = false) => Math.round(ids.reduce((sum, id) => sum + (reverse ? 100 - val(id) : val(id)), 0) / ids.length);
        const domains = {
            'Work demands': avg(['q1', 'q2', 'q3']),
            'Emotional demands': avg(['q4', 'q5', 'q6']),
            'Role clarity gap': avg(['q7'], true),
            'Support gap': avg(['q8', 'q9'], true),
            'Exhaustion items': avg(['q10', 'q11', 'q12']),
            'Sleep items': avg(['q13', 'q14']),
            'Work-life conflict': avg(['q15', 'q16'])
        };
        const total = Math.round(Object.values(domains).reduce((sum, value) => sum + value, 0) / Object.keys(domains).length);
        return {
            total_score: total,
            severity_tier: 'Demo profile only',
            subscale_scores: Object.fromEntries(Object.entries(domains).map(([name, value]) => [name, { score: value, max: 100, tier: 'Demo domain value' }])),
            chart: {
                labels: Object.keys(domains),
                values: Object.values(domains),
                max: 100,
                colors: Object.values(domains).map(value => value >= 70 ? '#F97316' : value >= 40 ? '#F59E0B' : '#16A34A'),
                caption: 'COPSOQ-inspired demo domain values; not official COPSOQ scoring'
            },
            headline: 'Workplace conditions profile (demo)',
            badgeText: `Demo average: ${total} / 100`,
            recommendation: {
                level: 'informational',
                heading: 'Workplace survey profile',
                body: 'These are exploratory domain values from a demo adaptation, not validated COPSOQ scores or a mental-health diagnosis. Do not use individual results for personnel decisions.',
                borderCls: 'border-sky-500/40 bg-sky-500/10'
            }
        };
    }

    return null;
}

function buildRecommendation(testType, tier, detailLine) {
    const t = String(tier).toLowerCase();
    if (t.includes('extremely severe') || t.includes('severe') || t.includes('very low') || t.includes('high') && t.includes('risk')) {
        return {
            level: 'urgent',
            heading: 'Urgent Clinical Escalation Recommended',
            body: `${detailLine} Please initiate a confidential check-in with your Unit Medical Officer, psychiatrist, or Commanding Officer welfare support immediately. Call Tele-MANAS (14416) or emergency services (112) if in acute distress.`,
            borderCls: 'border-red-500/60 bg-red-500/10'
        };
    }
    if (t.includes('moderate') || t.includes('high') || t.includes('elevated')) {
        if (testType === 'PHQ-9' && t.includes('moderate')) {
            return {
                level: 'caution',
                heading: 'Targeted Recovery & Routine Check-In',
                body: `${detailLine} Focus on sleep consistency, peer social support, and balanced duty recovery windows. Consider discussing lower-scoring domains at your next wellness visit.`,
                borderCls: 'border-amber-500/50 bg-amber-500/10'
            };
        }
        return {
            level: 'caution',
            heading: 'Active Stress-Reduction Protocol Advised',
            body: `${detailLine} Begin daily 4-4-4-4 Box Breathing / Pranayama sessions, protect 7–8 hours of recovery sleep, and schedule a confidential consultation with a counselor if symptoms persist past 2 weeks.`,
            borderCls: 'border-saffron-500/50 bg-saffron-500/10'
        };
    }
    if (t.includes('mild')) {
        return {
            level: 'mild',
            heading: 'Gentle Monitoring & Breathing Practice',
            body: `${detailLine} Maintain healthy hydration, movement, and brief breathing resets between demanding shifts. Re-assess in 1–2 weeks to track trend stability.`,
            borderCls: 'border-amber-500/40 bg-amber-500/10'
        };
    }
    return {
        level: 'normal',
        heading: 'Healthy Baseline — Keep It Up',
        body: `${detailLine} Continue your regular sleep hygiene, physical conditioning, and periodic resilience check-ins.`,
        borderCls: 'border-emerald-500/40 bg-emerald-500/10'
    };
}

// Draft Persistence
function saveDraft() {
    try {
        localStorage.setItem(DRAFT_PREFIX + activeAssessmentKey, JSON.stringify({
            answers: currentAnswers,
            step: currentStepIdx,
            updatedAt: new Date().toISOString()
        }));
        const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const statusEl = document.getElementById('draft-status');
        if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-check text-emerald-400 mr-1"></i>Draft saved ${stamp}`;
    } catch (e) {
        console.warn('Draft save failed:', e);
    }
}

function loadDraft(key) {
    try {
        const raw = localStorage.getItem(DRAFT_PREFIX + key);
        if (!raw) return null;
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function clearCurrentDraft() {
    localStorage.removeItem(DRAFT_PREFIX + activeAssessmentKey);
    currentAnswers = {};
    currentStepIdx = 0;
    highlightedUnanswered.clear();
    const resultEl = document.getElementById('quiz-result');
    if (resultEl) resultEl.classList.add('hidden');
    const alertEl = document.getElementById('assess-validation-alert');
    if (alertEl) alertEl.classList.add('hidden');
    const statusEl = document.getElementById('draft-status');
    if (statusEl) statusEl.innerHTML = `<i class="fa-regular fa-floppy-disk mr-1"></i>Draft cleared`;
    renderAssessmentUI();
}

function retakeCurrentAssessment() {
    clearCurrentDraft();
    const container = document.getElementById('quiz-container');
    if (container) container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Sub-View & Mode Switching
function switchAssessmentView(view) {
    const isTake = view === 'take';
    const takeEl = document.getElementById('assess-subview-take');
    const historyEl = document.getElementById('assess-subview-history');
    const takeBtn = document.getElementById('assess-view-take');
    const historyBtn = document.getElementById('assess-view-history');

    if (takeEl) takeEl.classList.toggle('hidden', !isTake);
    if (historyEl) historyEl.classList.toggle('hidden', isTake);

    if (takeBtn) {
        takeBtn.className = isTake
            ? 'px-3.5 py-2 rounded-lg text-xs font-semibold bg-saffron-500 text-white border border-saffron-400 transition-all flex items-center gap-1.5'
            : 'px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 bg-navy-900 transition-all flex items-center gap-1.5';
    }
    if (historyBtn) {
        historyBtn.className = !isTake
            ? 'px-3.5 py-2 rounded-lg text-xs font-semibold bg-saffron-500 text-white border border-saffron-400 transition-all flex items-center gap-1.5'
            : 'px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 bg-navy-900 transition-all flex items-center gap-1.5';
    }

    if (!isTake) {
        renderAssessmentHistory();
        fetchRemoteAssessments();
    }
}

function setAssessmentMode(mode) {
    assessDisplayMode = mode;
    const stepBtn = document.getElementById('mode-step-btn');
    const allBtn = document.getElementById('mode-all-btn');

    if (stepBtn) stepBtn.className = mode === 'step' ? 'px-2.5 py-1 rounded-md bg-saffron-500 text-white transition-all' : 'px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition-all';
    if (allBtn) allBtn.className = mode === 'all' ? 'px-2.5 py-1 rounded-md bg-saffron-500 text-white transition-all' : 'px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition-all';

    renderAssessmentUI();
}

// Load Assessment Tab
function switchAssessmentSchedule(schedule) {
    activeAssessmentSchedule = schedule === 'monthly' ? 'monthly' : 'fortnightly';
    const isMonthly = activeAssessmentSchedule === 'monthly';
    const fortnightlyPanel = document.getElementById('schedule-panel-fortnightly');
    const monthlyPanel = document.getElementById('schedule-panel-monthly');
    const fortnightlyTab = document.getElementById('schedule-tab-fortnightly');
    const monthlyTab = document.getElementById('schedule-tab-monthly');

    if (fortnightlyPanel) fortnightlyPanel.classList.toggle('hidden', isMonthly);
    if (monthlyPanel) monthlyPanel.classList.toggle('hidden', !isMonthly);
    if (fortnightlyTab) {
        fortnightlyTab.setAttribute('aria-selected', String(!isMonthly));
        fortnightlyTab.className = !isMonthly
            ? 'px-4 py-2.5 rounded-lg text-sm font-semibold bg-saffron-500 text-white transition-all'
            : 'px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-white transition-all';
    }
    if (monthlyTab) {
        monthlyTab.setAttribute('aria-selected', String(isMonthly));
        monthlyTab.className = isMonthly
            ? 'px-4 py-2.5 rounded-lg text-sm font-semibold bg-saffron-500 text-white transition-all'
            : 'px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-white transition-all';
    }
}

function returnToAssessmentSchedules() {
    const landing = document.getElementById('assessment-schedule-landing');
    const questionnaire = document.getElementById('assessment-questionnaire');
    if (landing) landing.classList.remove('hidden');
    if (questionnaire) questionnaire.classList.add('hidden');
    switchAssessmentSchedule(ASSESSMENTS[activeAssessmentKey]?.schedule || activeAssessmentSchedule);
}

function loadAssessment(key, showQuestionnaire = true) {
    if (!ASSESSMENTS[key]) key = 'gad7';
    activeAssessmentKey = key;
    highlightedUnanswered.clear();

    const landing = document.getElementById('assessment-schedule-landing');
    const questionnaire = document.getElementById('assessment-questionnaire');
    if (landing) landing.classList.toggle('hidden', showQuestionnaire);
    if (questionnaire) questionnaire.classList.toggle('hidden', !showQuestionnaire);
    switchAssessmentSchedule(ASSESSMENTS[key].schedule);

    Object.keys(ASSESSMENTS).forEach((k) => {
        const btn = document.getElementById(`tab-${k}`);
        if (!btn) return;
        btn.classList.toggle('ring-2', k === key);
        btn.classList.toggle('ring-saffron-500/70', k === key);
        btn.classList.toggle('border-saffron-500/70', k === key);
    });

    const def = ASSESSMENTS[key];
    const titleEl = document.getElementById('assess-meta-title');
    const descEl = document.getElementById('assess-meta-desc');
    if (titleEl) titleEl.textContent = def.type;
    if (descEl) descEl.textContent = def.description;

    const alertEl = document.getElementById('assess-validation-alert');
    if (alertEl) alertEl.classList.add('hidden');
    const resultEl = document.getElementById('quiz-result');
    if (resultEl) resultEl.classList.add('hidden');

    const draft = loadDraft(key);
    if (draft && draft.answers) {
        currentAnswers = draft.answers;
        currentStepIdx = Math.min(draft.step || 0, def.questions.length - 1);
        const statusEl = document.getElementById('draft-status');
        if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-rotate-left text-amber-400 mr-1"></i>Draft restored`;
    } else {
        currentAnswers = {};
        currentStepIdx = 0;
        const statusEl = document.getElementById('draft-status');
        if (statusEl) statusEl.innerHTML = `<i class="fa-regular fa-floppy-disk mr-1"></i>Auto-saving enabled`;
    }

    renderAssessmentUI();
}

function updateProgressUI() {
    const def = ASSESSMENTS[activeAssessmentKey];
    const total = def.questions.length;
    const answered = def.questions.filter((q) => currentAnswers[q.id] !== undefined).length;
    const pct = Math.round((answered / total) * 100);

    const labelEl = document.getElementById('assess-progress-label');
    const answeredEl = document.getElementById('assess-answered-label');
    const barEl = document.getElementById('assess-progress-bar');

    if (labelEl) labelEl.textContent = assessDisplayMode === 'step' ? `Question ${currentStepIdx + 1} of ${total}` : `Full Form • ${total} Questions`;
    if (answeredEl) answeredEl.textContent = `${answered} / ${total} answered (${pct}%)`;
    if (barEl) barEl.style.width = `${pct}%`;
}

function renderAssessmentUI() {
    const def = ASSESSMENTS[activeAssessmentKey];
    const container = document.getElementById('quiz-container');
    const total = def.questions.length;

    updateProgressUI();

    if (assessDisplayMode === 'step') {
        const q = def.questions[currentStepIdx];
        const opts = getQuestionOptions(def, q);
        const selectedVal = currentAnswers[q.id];
        const isMissed = highlightedUnanswered.has(q.id);
        const isLast = currentStepIdx === total - 1;

        const optsHtml = opts.map((opt) => {
            const isSelected = selectedVal !== undefined && Number(selectedVal) === Number(opt.value);
            return `
                <button type="button" onclick="selectAssessmentOption('${q.id}', ${opt.value}, true)"
                    class="w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium transition-all flex items-center justify-between gap-3 ${isSelected ? 'quiz-opt-selected' : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-saffron-500/60 hover:bg-slate-800'}">
                    <span>${escapeHtml(opt.label)}</span>
                    <span class="shrink-0 w-6 h-6 rounded-full border ${isSelected ? 'border-white/60 bg-white/20 text-white' : 'border-slate-600 text-slate-400'} flex items-center justify-center text-[11px] font-mono font-bold">
                        ${opt.value}
                    </span>
                </button>
            `;
        }).join('');

        // Quick clickable dot/number navigator
        const pillsHtml = def.questions.map((item, i) => {
            const done = currentAnswers[item.id] !== undefined;
            const active = i === currentStepIdx;
            const miss = highlightedUnanswered.has(item.id);
            let cls = 'bg-slate-800 text-slate-400 border-slate-700';
            if (miss) cls = 'bg-red-500/25 text-red-300 border-red-500';
            else if (active) cls = 'bg-saffron-500 text-white border-saffron-400 ring-2 ring-saffron-500/30';
            else if (done) cls = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
            return `<button type="button" onclick="goToStep(${i})" class="w-7 h-7 rounded-md border text-[10px] font-mono font-bold transition-all ${cls}">${i + 1}</button>`;
        }).join('');

        if (container) {
            container.innerHTML = `
                <div id="card-${q.id}" class="p-5 sm:p-6 bg-navy-900/85 rounded-2xl border ${isMissed ? 'unanswered-highlight' : 'border-slate-700/70'} space-y-5 animate-card-step shadow-lg">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-saffron-500/15 text-saffron-300 border border-saffron-500/30">
                            ${escapeHtml(q.category)}
                        </span>
                        <span class="text-[11px] font-mono text-slate-400">Item ${currentStepIdx + 1} / ${total}</span>
                    </div>
                    <p class="text-base sm:text-lg font-semibold text-white leading-relaxed">
                        ${escapeHtml(q.text)}
                    </p>
                    <div class="grid grid-cols-1 gap-2.5">
                        ${optsHtml}
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-700/60">
                        <button type="button" onclick="stepPrev()" ${currentStepIdx === 0 ? 'disabled class="px-4 py-2 rounded-xl bg-slate-800/50 text-slate-600 text-xs font-semibold cursor-not-allowed"' : 'class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all"'}>
                            <i class="fa-solid fa-arrow-left mr-1.5"></i>Previous
                        </button>
                        <div class="flex items-center gap-2">
                            ${!isLast
                                ? `<button type="button" onclick="stepNext()" class="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold transition-all">Next<i class="fa-solid fa-arrow-right ml-1.5"></i></button>`
                                : `<button type="button" onclick="submitAssessment()" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-saffron-500 to-emeraldCustom-600 hover:brightness-110 text-white text-xs font-bold shadow-lg transition-all"><i class="fa-solid fa-circle-check mr-1.5"></i>Submit ${escapeHtml(def.type)}</button>`
                            }
                        </div>
                    </div>
                </div>
                <div class="p-3 bg-navy-900/60 border border-slate-700/50 rounded-xl space-y-2">
                    <div class="flex justify-between items-center text-[10px] text-slate-400">
                        <span>Jump to Question</span>
                        <span><span class="text-emerald-400">●</span> Answered &nbsp; <span class="text-saffron-400">●</span> Active &nbsp; <span class="text-red-400">●</span> Required</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5">${pillsHtml}</div>
                </div>
            `;
        }
        return;
    }

    // Full All-Questions Grid View
    const cardsHtml = def.questions.map((q, idx) => {
        const opts = getQuestionOptions(def, q);
        const selectedVal = currentAnswers[q.id];
        const isMissed = highlightedUnanswered.has(q.id);
        const colsCls = opts.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-5';
        return `
            <div id="card-${q.id}" class="p-4 bg-navy-900/80 rounded-xl border ${isMissed ? 'unanswered-highlight' : 'border-slate-700/60'} space-y-3 transition-all">
                <div class="flex flex-wrap items-start justify-between gap-2">
                    <p class="text-sm text-slate-100 font-medium flex-1">
                        <span class="text-saffron-400 font-mono font-bold mr-1.5">${idx + 1}.</span>${escapeHtml(q.text)}
                    </p>
                    <span class="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        ${escapeHtml(q.category)}
                    </span>
                </div>
                <div class="grid grid-cols-1 ${colsCls} gap-2 text-xs">
                    ${opts.map((opt) => {
                        const isSelected = selectedVal !== undefined && Number(selectedVal) === Number(opt.value);
                        return `
                            <button type="button" onclick="selectAssessmentOption('${q.id}', ${opt.value}, false)"
                                class="p-2.5 rounded-lg border text-left transition-all flex items-center justify-between gap-2 ${isSelected ? 'quiz-opt-selected' : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-saffron-500/60 hover:text-white'}">
                                <span>${escapeHtml(opt.label)}</span>
                                <span class="font-mono text-[10px] opacity-80">${opt.value}</span>
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }).join('');

    if (container) {
        container.innerHTML = `
            <div class="space-y-3">${cardsHtml}</div>
            <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span class="text-xs text-slate-400">All ${total} items are required for valid clinical scoring.</span>
                <button type="button" onclick="submitAssessment()" class="px-6 py-3 bg-gradient-to-r from-saffron-500 to-emeraldCustom-600 hover:brightness-110 text-white rounded-xl text-xs font-bold shadow-lg transition-all">
                    <i class="fa-solid fa-circle-check mr-1.5"></i>Submit ${escapeHtml(def.type)} Assessment
                </button>
            </div>
        `;
    }
}

function selectAssessmentOption(qId, value, autoAdvance) {
    currentAnswers[qId] = Number(value);
    highlightedUnanswered.delete(qId);
    const alertEl = document.getElementById('assess-validation-alert');
    if (alertEl) alertEl.classList.add('hidden');
    saveDraft();

    const def = ASSESSMENTS[activeAssessmentKey];
    if (autoAdvance && assessDisplayMode === 'step' && currentStepIdx < def.questions.length - 1) {
        currentStepIdx++;
    }
    renderAssessmentUI();
}

function stepPrev() {
    if (currentStepIdx > 0) {
        currentStepIdx--;
        saveDraft();
        renderAssessmentUI();
    }
}

function stepNext() {
    const def = ASSESSMENTS[activeAssessmentKey];
    if (currentStepIdx < def.questions.length - 1) {
        currentStepIdx++;
        saveDraft();
        renderAssessmentUI();
    }
}

function goToStep(idx) {
    currentStepIdx = idx;
    saveDraft();
    renderAssessmentUI();
}

function jumpToFirstUnanswered() {
    const def = ASSESSMENTS[activeAssessmentKey];
    const firstIdx = def.questions.findIndex((q) => currentAnswers[q.id] === undefined);
    if (firstIdx === -1) return;
    if (assessDisplayMode === 'step') {
        currentStepIdx = firstIdx;
        renderAssessmentUI();
    } else {
        const el = document.getElementById(`card-${def.questions[firstIdx].id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// Submit & Offline-First Persistence
async function submitAssessment() {
    const def = ASSESSMENTS[activeAssessmentKey];
    const missing = def.questions.filter((q) => currentAnswers[q.id] === undefined);

    if (missing.length > 0) {
        highlightedUnanswered = new Set(missing.map((q) => q.id));
        const msgEl = document.getElementById('assess-validation-msg');
        if (msgEl) msgEl.textContent = `Please answer all required questions (${missing.length} remaining) before submitting.`;
        const alertEl = document.getElementById('assess-validation-alert');
        if (alertEl) alertEl.classList.remove('hidden');
        renderAssessmentUI();
        jumpToFirstUnanswered();
        return;
    }

    const result = scoreAssessment(activeAssessmentKey, currentAnswers);
    if (!result) return; // Crisis screen shown
    lastComputedResult = result;

    const localId = `loc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry = {
        local_id: localId,
        remote_id: null,
        user_id: 'AMC-1103',
        assessment_type: def.type,
        total_score: result.total_score,
        subscale_scores: result.subscale_scores,
        severity_tier: result.severity_tier,
        answers: { ...currentAnswers },
        created_at: new Date().toISOString(),
        sync_status: 'pending'
    };

    // 1. ZERO-DATA-LOSS: Always save locally first
    const history = getLocalHistory();
    history.unshift(entry);
    saveLocalHistory(history);

    // Clear draft once completed
    localStorage.removeItem(DRAFT_PREFIX + activeAssessmentKey);
    updatePendingBadges();

    // 2. Display Rich Results Dashboard immediately
    displayResultDashboard(def, result, entry);

    // 3. Attempt live POST sync
    const synced = await postAssessmentToBackend(entry);
    if (synced) {
        updateResultSyncPill('synced');
    } else {
        updateResultSyncPill('pending');
    }
    updatePendingBadges();
}

function updateResultSyncPill(status) {
    const pill = document.getElementById('result-sync-pill');
    if (!pill) return;
    if (status === 'synced') {
        pill.className = 'px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
        pill.innerHTML = '<i class="fa-solid fa-cloud-check mr-1"></i>Synced to Backend';
    } else {
        pill.className = 'px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30';
        pill.innerHTML = '<i class="fa-solid fa-hard-drive mr-1"></i>Saved offline • Pending sync';
    }
}

function displayResultDashboard(def, result) {
    const panel = document.getElementById('quiz-result');
    if (panel) panel.classList.remove('hidden');

    const titleEl = document.getElementById('result-title');
    if (titleEl) titleEl.textContent = `${def.type} — ${result.headline}`;

    const badgeStyle = getTierBadgeStyle(result.severity_tier);
    const badge = document.getElementById('result-score-badge');
    if (badge) {
        badge.className = `px-3 py-1 rounded-full text-xs font-bold font-mono ${badgeStyle.cls}`;
        badge.textContent = result.badgeText;
    }

    // Subscale Cards
    const subGrid = document.getElementById('result-subscales');
    if (subGrid) {
        subGrid.innerHTML = Object.entries(result.subscale_scores).map(([name, info]) => {
            const st = getTierBadgeStyle(info.tier);
            return `
                <div class="p-3.5 rounded-xl bg-navy-800/80 border border-slate-700/70 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-semibold text-slate-300 truncate">${escapeHtml(name)}</span>
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${st.cls}">${escapeHtml(info.tier)}</span>
                    </div>
                    <div class="flex items-baseline gap-1">
                        <span class="text-2xl font-extrabold text-white font-mono">${info.score}</span>
                        <span class="text-xs text-slate-400 font-mono">/ ${info.max}</span>
                    </div>
                    <div class="w-full h-1.5 bg-navy-950 rounded-full overflow-hidden">
                        <div class="h-full rounded-full" style="width: ${Math.min(100, Math.round((info.score / info.max) * 100))}%; background: ${st.bar};"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Recommendation Banner
    const rec = result.recommendation;
    const iconCls = rec.level === 'urgent' ? 'fa-triangle-exclamation text-red-400' : rec.level === 'normal' ? 'fa-circle-check text-emerald-400' : 'fa-heart-pulse text-saffron-400';
    const adviceBox = document.getElementById('result-advice');
    if (adviceBox) {
        adviceBox.className = `flex-1 p-4 rounded-xl border space-y-2 ${rec.borderCls}`;
        adviceBox.innerHTML = `
            <div class="flex items-center gap-2 font-bold text-sm text-white">
                <i class="fa-solid ${iconCls}"></i>
                <span>${escapeHtml(rec.heading)}</span>
            </div>
            <p class="text-xs text-slate-200 leading-relaxed">${escapeHtml(rec.body)}</p>
        `;
    }

    const captionEl = document.getElementById('result-chart-caption');
    if (captionEl) captionEl.textContent = result.chart.caption;
    renderResultChart(result.chart);
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function switchResultChartType(type) {
    resultChartType = type;
    const barBtn = document.getElementById('chart-type-bar');
    const radarBtn = document.getElementById('chart-type-radar');
    if (barBtn) barBtn.className = type === 'bar' ? 'px-2 py-1 rounded bg-saffron-500 text-white' : 'px-2 py-1 rounded text-slate-400 hover:text-white';
    if (radarBtn) radarBtn.className = type === 'radar' ? 'px-2 py-1 rounded bg-saffron-500 text-white' : 'px-2 py-1 rounded text-slate-400 hover:text-white';
    if (lastComputedResult) renderResultChart(lastComputedResult.chart);
}

function renderResultChart(chartSpec) {
    const canvasEl = document.getElementById('assessmentResultChart');
    if (!canvasEl || typeof Chart === 'undefined') return;
    if (resultChartInstance) resultChartInstance.destroy();

    const isRadar = resultChartType === 'radar';
    resultChartInstance = new Chart(canvasEl.getContext('2d'), {
        type: isRadar ? 'radar' : 'bar',
        data: {
            labels: chartSpec.labels,
            datasets: [{
                label: 'Score',
                data: chartSpec.values,
                backgroundColor: isRadar ? 'rgba(249, 115, 22, 0.25)' : chartSpec.colors,
                borderColor: isRadar ? '#F97316' : chartSpec.colors,
                borderWidth: 2,
                borderRadius: isRadar ? 0 : 8,
                pointBackgroundColor: '#F97316'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: isRadar
                ? {
                    r: {
                        beginAtZero: true,
                        max: chartSpec.max,
                        grid: { color: 'rgba(255,255,255,0.08)' },
                        angleLines: { color: 'rgba(255,255,255,0.08)' },
                        pointLabels: { color: '#CBD5E1', font: { size: 11 } },
                        ticks: { color: '#94A3B8', backdropColor: 'transparent' }
                    }
                }
                : {
                    x: { grid: { display: false }, ticks: { color: '#CBD5E1', font: { size: 11 } } },
                    y: { beginAtZero: true, max: chartSpec.max, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#94A3B8' } }
                }
        }
    });
}

// LocalStorage History & Sync
function getLocalHistory() {
    try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveLocalHistory(list) {
    try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
        console.warn('History save failed:', e);
    }
}

function updatePendingBadges() {
    const history = getLocalHistory();
    const pendingCount = history.filter((h) => h.sync_status === 'pending').length;
    const totalPill = document.getElementById('history-count-pill');
    if (totalPill) totalPill.textContent = String(history.length);

    const pBadge = document.getElementById('pending-sync-badge');
    if (pBadge) {
        pBadge.textContent = String(pendingCount);
        pBadge.classList.toggle('hidden', pendingCount === 0);
    }
}

async function postAssessmentToBackend(entry) {
    try {
        // Simulate API call
        await new Promise(r => setTimeout(r, 500));
        const list = getLocalHistory();
        const idx = list.findIndex((i) => i.local_id === entry.local_id);
        if (idx !== -1) {
            list[idx].sync_status = 'synced';
            list[idx].remote_id = `rem-${Date.now()}`;
            saveLocalHistory(list);
        }
        setBackendStatusIndicator(true, 'Backend connected');
        return true;
    } catch {
        setBackendStatusIndicator(false, 'Offline — queued locally');
        return false;
    }
}

async function syncPendingAssessments(manual = false) {
    const icon = document.getElementById('sync-pending-icon');
    const text = document.getElementById('sync-pending-text');
    if (icon) icon.classList.add('fa-spin');
    if (text && manual) text.textContent = 'Syncing…';

    const pending = getLocalHistory().filter((h) => h.sync_status === 'pending');
    let syncedCount = 0;
    for (const item of pending) {
        const ok = await postAssessmentToBackend(item);
        if (ok) syncedCount++;
    }

    if (icon) icon.classList.remove('fa-spin');
    if (text) text.textContent = manual && pending.length > 0 ? `Synced ${syncedCount}/${pending.length}` : 'Sync Pending';

    updatePendingBadges();
    renderAssessmentHistory();
    if (manual) {
        setTimeout(() => {
            if (text) text.textContent = 'Sync Pending';
        }, 2200);
    }
}

async function fetchRemoteAssessments() {
    // Simulate fetch
    setBackendStatusIndicator(true, 'Backend synced');
    renderAssessmentHistory();
}

function setBackendStatusIndicator(online, label) {
    const el = document.getElementById('backend-conn-status');
    if (!el) return;
    const dot = online ? 'bg-emerald-400' : 'bg-amber-400';
    el.innerHTML = `<span class="w-2 h-2 rounded-full ${dot}"></span><span>${escapeHtml(label)}</span>`;
}

function formatHistoryScoreCell(item) {
    if (item.assessment_type === 'PHQ-9') {
        return `<span class="font-mono text-slate-200">${item.total_score} / 27</span>`;
    }
    if (item.assessment_type === 'GAD-7') {
        return `<span class="font-mono text-slate-200">${item.total_score} / 21</span>`;
    }
    if (item.assessment_type === 'PSS-10') {
        return `<span class="font-mono text-slate-200">${item.total_score} / 40</span>`;
    }
    if (item.assessment_type === 'COPSOQ') {
        return `<span class="font-mono text-slate-200">Demo ${item.total_score} / 100</span>`;
    }
    return `<span class="font-mono text-slate-200">${item.total_score ?? '—'} / 100</span>`;
}

function renderAssessmentHistory() {
    const tbody = document.getElementById('assessment-history-tbody');
    if (!tbody) return;

    const typeFilter = (document.getElementById('hist-filter-type')?.value || 'all');
    const syncFilter = (document.getElementById('hist-filter-sync')?.value || 'all');
    const search = (document.getElementById('hist-filter-search')?.value || '').trim().toLowerCase();

    const all = getLocalHistory().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const filtered = all.filter((item) => {
        if (typeFilter !== 'all' && item.assessment_type !== typeFilter) return false;
        if (syncFilter !== 'all' && item.sync_status !== syncFilter) return false;
        if (search) {
            const hay = `${item.assessment_type} ${item.severity_tier} ${JSON.stringify(item.subscale_scores)}`.toLowerCase();
            if (!hay.includes(search)) return false;
        }
        return true;
    });

    const summaryEl = document.getElementById('hist-summary-text');
    if (summaryEl) summaryEl.textContent = `Showing ${filtered.length} of ${all.length} submissions`;

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No matching assessments found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map((item) => {
        const dt = new Date(item.created_at);
        const dateStr = dt.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const tierStyle = getTierBadgeStyle(item.severity_tier);
        const syncBadge = item.sync_status === 'synced'
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"><i class="fa-solid fa-check mr-1"></i>synced</span>`
            : `<span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30"><i class="fa-solid fa-clock mr-1"></i>pending</span>`;

        return `
            <tr class="hover:bg-slate-800/40 transition-colors">
                <td class="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">${escapeHtml(dateStr)}</td>
                <td class="px-4 py-3 font-semibold text-white whitespace-nowrap">${escapeHtml(item.assessment_type)}</td>
                <td class="px-4 py-3 whitespace-nowrap">${formatHistoryScoreCell(item)}</td>
                <td class="px-4 py-3"><span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${tierStyle.cls}">${escapeHtml(item.severity_tier)}</span></td>
                <td class="px-4 py-3">${syncBadge}</td>
                <td class="px-4 py-3 text-right">
                    <button onclick="openAssessmentDetail('${escapeHtml(item.local_id)}')" class="text-saffron-400 hover:text-saffron-300 font-semibold transition-colors">
                        View Details
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function openAssessmentDetail(localId) {
    const item = getLocalHistory().find((h) => h.local_id === localId);
    if (!item) return;

    const defKey = Object.keys(ASSESSMENTS).find((k) => ASSESSMENTS[k].type === item.assessment_type);
    const def = ASSESSMENTS[defKey];

    const typeEl = document.getElementById('detail-modal-type');
    if (typeEl) typeEl.textContent = item.assessment_type;

    const titleEl = document.getElementById('detail-modal-title');
    if (titleEl) titleEl.textContent = `${item.assessment_type} — ${item.severity_tier}`;

    const dateEl = document.getElementById('detail-modal-date');
    if (dateEl) dateEl.textContent = `${new Date(item.created_at).toLocaleString()} • User: ${item.user_id}${item.remote_id ? ` • ID: ${item.remote_id}` : ''}`;

    const syncEl = document.getElementById('detail-modal-sync');
    if (syncEl) {
        syncEl.textContent = item.sync_status;
        syncEl.className = item.sync_status === 'synced'
            ? 'text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
            : 'text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30';
    }

    const subHtml = Object.entries(item.subscale_scores || {}).map(([name, info]) => {
        const st = getTierBadgeStyle(info.tier);
        return `
            <div class="p-3 rounded-lg bg-navy-800 border border-slate-700/70 flex items-center justify-between gap-2">
                <div>
                    <div class="text-slate-300 font-semibold">${escapeHtml(name)}</div>
                    <span class="text-[10px] px-1.5 py-0.5 rounded-full ${st.cls}">${escapeHtml(info.tier)}</span>
                </div>
                <div class="font-mono font-bold text-white text-sm">${info.score}/${info.max}</div>
            </div>
        `;
    }).join('');

    const answersHtml = def
        ? def.questions.map((q, idx) => {
            const ansVal = item.answers[q.id];
            const opts = getQuestionOptions(def, q);
            const matched = opts.find((o) => Number(o.value) === Number(ansVal));
            return `
                <div class="p-2.5 rounded-lg bg-navy-900/80 border border-slate-700/50 flex items-start justify-between gap-3">
                    <div>
                        <span class="text-saffron-400 font-mono font-bold mr-1">${idx + 1}.</span>
                        <span class="text-slate-200">${escapeHtml(q.text)}</span>
                        <span class="block text-[10px] text-slate-400 mt-0.5">${escapeHtml(q.category)}</span>
                    </div>
                    <span class="shrink-0 text-right font-mono text-[11px] text-emerald-300 bg-navy-800 px-2 py-1 rounded border border-slate-700">
                        ${ansVal ?? '—'} · ${escapeHtml(matched ? matched.label : '')}
                    </span>
                </div>
            `;
        }).join('')
        : `<pre class="bg-navy-950 p-3 rounded-lg text-emerald-400 overflow-x-auto">${escapeHtml(JSON.stringify(item.answers, null, 2))}</pre>`;

    const bodyEl = document.getElementById('detail-modal-body');
    if (bodyEl) {
        bodyEl.innerHTML = `
            <div>
                <h4 class="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-2">Subscale / Domain Scores</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${subHtml}</div>
            </div>
            <div>
                <h4 class="text-[11px] uppercase tracking-wider font-bold text-slate-400 mb-2">Exact Answers Submitted</h4>
                <div class="space-y-2">${answersHtml}</div>
            </div>
        `;
    }

    const modal = document.getElementById('assessment-detail-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeAssessmentDetailModal() {
    const modal = document.getElementById('assessment-detail-modal');
    if (modal) modal.classList.add('hidden');
}

// Crisis Screen
function showCrisisScreen() {
    const modal = document.getElementById('crisis-screen-modal');
    if (modal) modal.classList.remove('hidden');
}

// Boot assessments engine
loadAssessment('gad7', false);
updatePendingBadges();

// Export functions for global access
window.switchAssessmentView = switchAssessmentView;
window.setAssessmentMode = setAssessmentMode;
window.switchAssessmentSchedule = switchAssessmentSchedule;
window.returnToAssessmentSchedules = returnToAssessmentSchedules;
window.loadAssessment = loadAssessment;
window.selectAssessmentOption = selectAssessmentOption;
window.stepPrev = stepPrev;
window.stepNext = stepNext;
window.goToStep = goToStep;
window.jumpToFirstUnanswered = jumpToFirstUnanswered;
window.submitAssessment = submitAssessment;
window.switchResultChartType = switchResultChartType;
window.retakeCurrentAssessment = retakeCurrentAssessment;
window.clearCurrentDraft = clearCurrentDraft;
window.syncPendingAssessments = syncPendingAssessments;
window.switchAssessmentSchedule = switchAssessmentSchedule;
window.returnToAssessmentSchedules = returnToAssessmentSchedules;
window.renderAssessmentHistory = renderAssessmentHistory;
window.openAssessmentDetail = openAssessmentDetail;
window.closeAssessmentDetailModal = closeAssessmentDetailModal;
window.showCrisisScreen = showCrisisScreen;

// ---- Medical View ----
async function loadMedicalView() {
    if (!state.medicalRecordsLoaded) {
        state.medicalRecords = await api.getMedicalRecords();
        state.medicalRecordsLoaded = true;
    }
    renderMedicalRecords();
}

async function loadAssessmentsView() {
    returnToAssessmentSchedules();
    updatePendingBadges();
}

const medicalRecordTypeLabels = {
    annual_evaluation: 'Annual Medical Evaluation',
    blood_work: 'Blood Work',
    lipid_profile: 'Lipid Profile'
};

function renderMedicalRecords() {
    const container = document.getElementById('med-subcontent-records');
    if (!container) return;

    if (!state.medicalRecords.length) {
        container.innerHTML = '<div class="glass-panel rounded-xl p-6 text-center text-slate-400">No analyzed reports have been saved for this account yet.</div>';
        return;
    }

    container.innerHTML = '<p class="mb-3 text-xs text-slate-400">Showing up to the 5 most recent medical reports for this account.</p>' + [...state.medicalRecords]
        .sort((a, b) => new Date(b.date || b.timestamp) - new Date(a.date || a.timestamp))
        .slice(0, 5)
        .map(record => {
            const type = medicalRecordTypeLabels[record.type] || 'Medical Report';
            const parsed = record.parsedData || {};
            const observations = Array.isArray(parsed.observations) ? parsed.observations : [];
            const extractedSummary = observations.length
                ? observations.map(item => `${item.name || 'Observation'}: ${item.value || '—'}${item.unit ? ` ${item.unit}` : ''}${item.reference_range ? ` (reference: ${item.reference_range})` : ''}`).join('\n')
                : 'No structured observations were extracted.';
            const status = record.processingStatus === 'screening_data_found'
                ? 'Screening data found'
                : record.processingStatus === 'needs_clearer_file' ? 'Could not read reliably' : 'No screening result found';
            return `<article class="glass-panel rounded-xl p-5 mb-4">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <div><p class="text-xs text-slate-400">${escapeHtml(type)} · ${escapeHtml(record.date || '')}</p>
                    <h3 class="mt-2 text-base font-semibold text-white">${escapeHtml(record.prediction || 'No result returned.')}</h3></div>
                    <span class="rounded-full border border-slate-600 px-3 py-1 text-xs text-slate-300">${escapeHtml(status)}</span>
                </div>
                <details class="mt-4 border-t border-slate-700 pt-3">
                    <summary class="cursor-pointer text-sm font-medium text-slate-300">View extracted report data</summary>
                    <pre class="mt-3 whitespace-pre-wrap break-words text-xs text-slate-400">${escapeHtml(extractedSummary)}</pre>
                </details>
                <p class="mt-3 text-[11px] text-amber-300">Samarth.ai summary · Demonstration only · Not a diagnosis</p>
            </article>`;
        }).join('');
}

function switchMedicalSubTab(sub) {
    const scheduled = document.getElementById('med-subcontent-scheduled');
    const records = document.getElementById('med-subcontent-records');
    const scheduledBtn = document.getElementById('subtab-scheduled');
    const recordsBtn = document.getElementById('subtab-records');

    if (scheduled) scheduled.classList.toggle('hidden', sub !== 'scheduled');
    if (records) records.classList.toggle('hidden', sub !== 'records');
    if (scheduledBtn) scheduledBtn.className = sub === 'scheduled' ? 'med-subtab px-4 py-2 text-sm font-semibold border-b-2 border-saffron-500 text-saffron-400' : 'med-subtab px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white';
    if (recordsBtn) recordsBtn.className = sub === 'records' ? 'med-subtab px-4 py-2 text-sm font-semibold border-b-2 border-saffron-500 text-saffron-400' : 'med-subtab px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white';
}

function openUploadModal() {
    const dateInput = document.getElementById('medical-test-date');
    if (dateInput && !dateInput.value) {
        const now = new Date();
        dateInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }
    openModal('medical-upload-modal');
}

function setMedicalProcessingVisible(visible) {
    const overlay = document.getElementById('medical-processing-overlay');
    if (overlay) overlay.classList.toggle('hidden', !visible);
}

function initMedicalUploadForm() {
    const form = document.getElementById('medical-upload-form');
    const submit = document.getElementById('medical-upload-submit');
    if (!form || form.dataset.bound === 'true') return;
    form.dataset.bound = 'true';

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const formData = new FormData(form);
        const file = formData.get('file');
        if (!(file instanceof File) || !file.size) {
            showToast('Choose a report file first.', 'error');
            return;
        }

        if (submit) {
            submit.disabled = true;
            submit.textContent = 'Upload';
        }
        setMedicalProcessingVisible(true);
        try {
            await api.uploadMedicalRecord(file, String(formData.get('type')), String(formData.get('testDate')));
            state.medicalRecords = await api.getMedicalRecords();
            state.medicalRecordsLoaded = true;
            renderMedicalRecords();
            switchMedicalSubTab('records');
            closeModal('medical-upload-modal');
            form.reset();
            showToast('Your report summary is ready and saved to your database.', 'success');
        } catch (error) {
            showToast(error?.message || 'Report processing failed. Check your connection and try again.', 'error');
        } finally {
            setMedicalProcessingVisible(false);
            if (submit) {
                submit.disabled = false;
                submit.textContent = 'Upload';
            }
        }
    });
}

// ---- Consults View ----
async function loadConsultsView() {
    if (state.consults.length === 0) await loadAllData();
    renderConsults();
    initBookingModal();
}

function initBookingModal() {
    const doctorSelect = document.getElementById('booking-doctor');
    const dateInput = document.getElementById('booking-date');
    const timeSelect = document.getElementById('booking-time');

    // Load doctors
    api.getSampleDoctors().then(doctors => {
        if (doctorSelect) {
            doctorSelect.innerHTML = '<option value="">Select a doctor</option>' +
                doctors.map(d => `<option value="${d.id}">${d.name} - ${d.speciality}</option>`).join('');
        }
    });

    // Set min date to today
    if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];

    async function loadSlots() {
        const doctorId = doctorSelect?.value;
        const date = dateInput?.value;
        if (doctorId && date) {
            const slots = await api.getAvailableSlots(doctorId, date);
            if (timeSelect) {
                timeSelect.innerHTML = '<option value="">Select a time</option>' +
                    slots.filter(s => s.available).map(s => `<option value="${s.time}">${s.time}</option>`).join('');
                if (slots.some(s => s.available)) timeSelect.disabled = false;
            }
        }
    }

    doctorSelect?.addEventListener('change', loadSlots);
    dateInput?.addEventListener('change', loadSlots);

    const form = document.getElementById('consult-booking-form');
    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = {
            doctorId: formData.get('doctorId'),
            date: formData.get('date'),
            time: formData.get('time'),
            mode: formData.get('mode'),
            anonymous: formData.get('anonymous') === 'on'
        };

        try {
            await api.bookConsult(data);
            showToast('Consultation booked', 'success');
            closeModal('consult-booking-modal');
            await loadAllData();
            loadConsultsView();
        } catch (error) {
            showToast('Failed to book', 'error');
        }
    });
}

function openBookingModal() {
    openModal('consult-booking-modal');
}

function setConsultMode(mode) {
    const videoBtn = document.getElementById('mode-video-btn');
    const audioBtn = document.getElementById('mode-audio-btn');
    const inpersonBtn = document.getElementById('mode-inperson-btn');
    const hiddenInput = document.getElementById('consult-mode');

    [videoBtn, audioBtn, inpersonBtn].forEach(btn => {
        if (btn) btn.className = 'px-3 py-1.5 rounded-md text-slate-400 hover:text-white transition-all';
    });

    const activeBtn = document.getElementById(`mode-${mode}-btn`);
    if (activeBtn) activeBtn.className = 'px-3 py-1.5 rounded-md bg-saffron-500 text-white transition-all';
    if (hiddenInput) hiddenInput.value = mode;
}

function renderConsults() {
    const upcoming = state.consults.filter(c => c.status === 'booked');
    const past = state.consults.filter(c => c.status !== 'booked');

    const upcomingList = document.getElementById('consults-upcoming-list');
    const pastList = document.getElementById('consults-past-list');

    if (upcomingList) {
        if (upcoming.length === 0) {
            upcomingList.innerHTML = `
                <div class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-calendar-xmark text-3xl mb-2"></i>
                    <p>No upcoming consultations</p>
                    <button onclick="openBookingModal()" class="mt-3 px-4 py-2 rounded-lg bg-saffron-500 hover:bg-saffron-600 text-white text-sm font-semibold">Book Consultation</button>
                </div>
            `;
        } else {
            upcomingList.innerHTML = upcoming.map(c => `
                <div class="p-4 bg-navy-900/80 rounded-xl border border-slate-700 flex justify-between items-center">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 rounded-full bg-saffron-500/20 text-saffron-400 flex items-center justify-center font-bold text-lg">DR</div>
                        <div>
                            <h4 class="font-bold text-white text-sm">${c.doctorName}</h4>
                            <p class="text-xs text-slate-400">${c.speciality}</p>
                            <span class="inline-block mt-2 text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">${c.mode}</span>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-saffron-400 font-mono">${formatDate(c.date)}</p>
                        <p class="text-xs text-slate-400">${c.time}</p>
                    </div>
                </div>
            `).join('');
        }
    }

    if (pastList) {
        if (past.length === 0) {
            pastList.innerHTML = '<div class="text-center py-8 text-slate-400"><p>No past consultations</p></div>';
        } else {
            pastList.innerHTML = past.map(c => `
                <div class="p-4 bg-navy-900/80 rounded-xl border border-slate-700 flex justify-between items-center">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-lg">DR</div>
                        <div>
                            <h4 class="font-bold text-white text-sm">${c.doctorName}</h4>
                            <p class="text-xs text-slate-400">${c.speciality} • ${c.mode}</p>
                        </div>
                    </div>
                    <span class="px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-semibold">Completed</span>
                </div>
            `).join('');
        }
    }
}

// ---- Toolkit View ----
async function loadToolkitView() {
    initBreathing();
    initJournal();
}

function initBreathing() {
    const patterns = {
        box: { inhale: 4, hold1: 4, exhale: 4, hold2: 4, stages: ['Inhale', 'Hold', 'Exhale', 'Hold'] },
        '478': { inhale: 4, hold: 7, exhale: 8, stages: ['Inhale', 'Hold', 'Exhale'] },
        coherent: { inhale: 5, exhale: 5, stages: ['Inhale', 'Exhale'] }
    };

    const circle = document.getElementById('breath-circle');
    const phaseEl = document.getElementById('breath-phase');
    const countEl = document.getElementById('breath-count');
    const btn = document.getElementById('breath-btn');

    let breathingInterval = null;
    let isBreathing = false;
    let currentPattern = 'box';

    document.querySelectorAll('input[name="pattern"]').forEach(input => {
        input.addEventListener('change', () => {
            currentPattern = input.value;
        });
    });

    window.toggleBreathingSession = function() {
        if (isBreathing) {
            clearInterval(breathingInterval);
            isBreathing = false;
            if (btn) btn.innerHTML = 'Start Breathing Exercise';
            if (phaseEl) phaseEl.textContent = 'Ready';
            if (countEl) countEl.textContent = '4';
            if (circle) circle.className = 'breath-circle w-40 h-40 rounded-full bg-gradient-to-tr from-saffron-500/30 to-emeraldCustom-500/30 border-2 border-saffron-400 flex items-center justify-center shadow-2xl';
            return;
        }

        isBreathing = true;
        if (btn) btn.innerHTML = 'Stop Session';
        let step = 0;
        let count = 4;

        const pattern = patterns[currentPattern];
        const stages = pattern.stages;

        breathingInterval = setInterval(() => {
            count--;
            if (countEl) countEl.textContent = count;

            if (count === 0) {
                count = stages[step] === 'Inhale' ? pattern.inhale :
                        stages[step] === 'Hold' ? (pattern.hold1 || pattern.hold) :
                        stages[step] === 'Exhale' ? pattern.exhale : (pattern.hold2 || 0);
                step = (step + 1) % stages.length;
                if (phaseEl) phaseEl.textContent = stages[step];

                if (step === 0) circle?.classList.add('breath-inhale');
                else if (step === stages.findIndex(s => s === 'Exhale')) circle?.classList.add('breath-exhale');
                else circle?.classList.remove('breath-inhale', 'breath-exhale');
            }
        }, 1000);
    };
}

function initJournal() {
    const form = document.getElementById('journal-form');
    const contentEl = document.getElementById('journal-content');
    const entriesContainer = document.getElementById('journal-entries');

    if (!form || !entriesContainer) return;

    renderJournalEntries();

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const content = contentEl?.value?.trim();
        if (!content) return;

        try {
            await api.saveJournalEntry(content);
            if (contentEl) contentEl.value = '';
            showToast('Entry saved', 'success');
            renderJournalEntries();
        } catch (error) {
            showToast('Failed to save', 'error');
        }
    });

    async function renderJournalEntries() {
        const entries = await api.getJournalEntries();
        if (!entriesContainer) return;

        if (entries.length === 0) {
            entriesContainer.innerHTML = `
                <div class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-book-open text-3xl mb-2"></i>
                    <p>No journal entries yet</p>
                </div>
            `;
            return;
        }

        entriesContainer.innerHTML = entries.map(entry => `
            <article class="p-4 bg-navy-900/80 rounded-xl border border-slate-700">
                <div class="flex items-center justify-between mb-2">
                    <time class="text-xs text-slate-400 font-mono">${formatDateTime(entry.timestamp)}</time>
                    <button onclick="deleteJournalEntry('${entry.id}')" class="text-slate-500 hover:text-red-400 transition-colors" aria-label="Delete entry">
                        <i class="fa-solid fa-trash text-sm"></i>
                    </button>
                </div>
                <p class="text-slate-200 text-sm whitespace-pre-wrap">${entry.content}</p>
            </article>
        `).join('');
    }
}

window.deleteJournalEntry = async function(id) {
    if (confirm('Delete this entry?')) {
        await api.deleteJournalEntry(id);
        showToast('Entry deleted', 'success');
        const form = document.getElementById('journal-form');
        if (form) {
            const event = new Event('submit');
            form.dispatchEvent(event);
        }
    }
};

// ---- History View ----
async function loadHistoryView() {
    if (state.vitals.length === 0) await loadAllData();

    initHistoryTabs();
    renderHistoryTimeline('all');
}

function initHistoryTabs() {
    document.querySelectorAll('#view-history .tab-btn[data-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            document.querySelectorAll('#view-history .tab-btn[data-filter]').forEach(b => {
                b.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white transition-all';
            });
            btn.className = 'tab-btn active px-4 py-2 rounded-lg text-sm font-medium bg-saffron-500 text-white transition-all';
            renderHistoryTimeline(filter);
        });
    });
}

function renderHistoryTimeline(filter) {
    const container = document.getElementById('history-timeline');
    if (!container) return;

    const items = [];

    if (filter === 'all' || filter === 'assessments') {
        state.assessments.forEach(a => {
            items.push({
                type: 'assessment',
                date: a.timestamp,
                title: `${a.type}: ${a.score} (${a.severity})`,
                icon: 'fa-clipboard-check',
                color: 'text-saffron-400'
            });
        });
    }

    if (filter === 'all' || filter === 'vitals') {
        const dailyVitals = groupByDate(state.vitals);
        Object.entries(dailyVitals).forEach(([date, vitals]) => {
            const avgHR = vitals.reduce((s, v) => s + v.heartRate, 0) / vitals.length;
            const avgHRV = vitals.reduce((s, v) => s + v.hrv, 0) / vitals.length;
            items.push({
                type: 'vitals',
                date: new Date(date).toISOString(),
                title: `HR: ${Math.round(avgHR)} bpm, HRV: ${Math.round(avgHRV)} ms`,
                icon: 'fa-heart-pulse',
                color: 'text-emerald-400'
            });
        });
    }

    if (filter === 'all' || filter === 'medical') {
        state.medicalRecords.forEach(m => {
            items.push({
                type: 'medical',
                date: m.timestamp,
                title: `${m.type.replace('_', ' ')} uploaded`,
                icon: 'fa-file-medical',
                color: 'text-sky-400'
            });
        });
    }

    if (filter === 'all' || filter === 'consults') {
        state.consults.forEach(c => {
            items.push({
                type: 'consult',
                date: c.timestamp || c.date,
                title: `Consult with ${c.doctorName} (${c.mode})`,
                icon: 'fa-user-doctor',
                color: 'text-rose-400'
            });
        });
    }

    if (filter === 'all' || filter === 'journal') {
        state.journal.forEach(j => {
            items.push({
                type: 'journal',
                date: j.timestamp,
                title: truncate(j.content, 80),
                icon: 'fa-book',
                color: 'text-amber-400'
            });
        });
    }

    items.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (items.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-slate-400">
                <i class="fa-solid fa-clock-rotate-left text-3xl mb-2"></i>
                <p>No history entries yet</p>
            </div>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <div class="flex items-start gap-4 p-4 bg-navy-900/60 rounded-xl border border-slate-700/50">
            <div class="w-10 h-10 rounded-lg bg-navy-800 flex items-center justify-center shrink-0 ${item.color}">
                <i class="fa-solid ${item.icon}"></i>
            </div>
            <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-white truncate">${item.title}</p>
                <p class="text-xs text-slate-400 font-mono">${formatRelativeTime(item.date)}</p>
            </div>
        </div>
    `).join('');
}

function groupByDate(vitals) {
    return vitals.reduce((acc, v) => {
        const date = v.date;
        if (!acc[date]) acc[date] = [];
        acc[date].push(v);
        return acc;
    }, {});
}

function truncate(str, max) {
    if (!str || str.length <= max) return str;
    return str.slice(0, max - 1) + '…';
}

// ---- Privacy View ----
async function loadPrivacyView() {
    if (Object.keys(state.consent).length === 0) await loadAllData();
    renderConsentToggles();
    renderVisibilityTable();
}

function renderConsentToggles(consent = state.consent) {
    const container = document.getElementById('consent-toggles');
    if (!container) return;

    const consentItems = [
        { key: 'wearable', label: 'Wearable Vitals', desc: 'Heart rate, HRV, SpO₂, sleep, steps, skin temperature from wearable' },
        { key: 'healthConnect', label: 'Health Connect', desc: 'Health data synced via Android Health Connect' },
        { key: 'assessments', label: 'Psychological Assessments', desc: 'PSS-10, GAD-7, PHQ-9, COPSOQ responses' },
        { key: 'medicalRecords', label: 'Medical Records', desc: 'Annual medical evaluation, blood work, lipid profile' },
        { key: 'journal', label: 'Private Journal', desc: 'Private journal entries (stored locally only)' },
        { key: 'location', label: 'Location', desc: 'Location data for contextual insights' },
        { key: 'shareWithCounsellor', label: 'Share with Counsellor', desc: 'Allow your counsellor to see your trends and assessments' },
        { key: 'shareWithCommand', label: 'Share with Command', desc: 'Never enabled for individual data — command only sees aggregates' }
    ];

    container.innerHTML = consentItems.map(item => `
        <div class="flex items-center justify-between p-4 bg-navy-900/60 rounded-xl border border-slate-700/50">
            <div class="flex-1">
                <div class="font-semibold text-white text-sm">${item.label}</div>
                <div class="text-xs text-slate-400 mt-1">${item.desc}</div>
            </div>
            <label class="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" name="consent-${item.key}" ${consent[item.key] ? 'checked' : ''} ${item.key === 'shareWithCommand' ? 'disabled' : ''} class="sr-only peer" onchange="updateConsent('${item.key}', this.checked)">
                <div class="w-11 h-6 bg-slate-600 peer-focus:ring-2 peer-focus:ring-saffron-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-saffron-500"></div>
            </label>
        </div>
    `).join('');

    container.querySelectorAll('input[type="checkbox"]').forEach(input => {
        input.addEventListener('change', async () => {
            const key = input.name.replace('consent-', '');
            const newConsent = { ...state.consent, [key]: input.checked };
            await api.updateConsentSettings(newConsent);
            state.consent = newConsent;
            showToast('Saved', 'success');
            renderVisibilityTable(newConsent);
        });
    });
}

function renderVisibilityTable(consent = state.consent) {
    const tbody = document.getElementById('visibility-body');
    if (!tbody) return;

    const rows = [
        { key: 'wearable', label: 'Wearable Vitals', you: true, counsellor: consent.shareWithCounsellor && consent.wearable, command: false },
        { key: 'healthConnect', label: 'Health Connect', you: true, counsellor: consent.shareWithCounsellor && consent.healthConnect, command: false },
        { key: 'assessments', label: 'Psychological Assessments', you: true, counsellor: consent.shareWithCounsellor && consent.assessments, command: false },
        { key: 'medicalRecords', label: 'Medical Records', you: true, counsellor: consent.shareWithCounsellor && consent.medicalRecords, command: false },
        { key: 'journal', label: 'Private Journal', you: true, counsellor: false, command: false },
        { key: 'aggregates', label: 'Unit Aggregates (anonymized)', you: true, counsellor: true, command: true }
    ];

    tbody.innerHTML = rows.map(row => `
        <tr class="hover:bg-slate-800/40 transition-colors">
            <td class="px-4 py-3 font-medium text-white">${row.label}</td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 ${row.you ? 'text-emerald-400' : 'text-rose-400'}"><i class="fa-solid ${row.you ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>${row.you ? 'Allowed' : 'Not allowed'}</span></td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 ${row.counsellor ? 'text-emerald-400' : 'text-rose-400'}"><i class="fa-solid ${row.counsellor ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>${row.counsellor ? 'Allowed' : 'Not allowed'}</span></td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 ${row.command ? 'text-emerald-400' : 'text-rose-400'}"><i class="fa-solid ${row.command ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>${row.command ? 'Allowed' : 'Not allowed'}</span></td>
        </tr>
    `).join('');
}

async function updateConsent(key, value) {
    const newConsent = { ...state.consent, [key]: value };
    await api.updateConsentSettings(newConsent);
    state.consent = newConsent;
    renderVisibilityTable(newConsent);
}

function setProfileSyncStatus(status, errorMessage = '') {
    const pill = document.getElementById('profile-sync-status');
    if (!pill) return;
    const error = document.getElementById('profile-sync-error');
    if (error) {
        error.textContent = errorMessage ? `Database sync error: ${errorMessage}` : '';
        error.classList.toggle('hidden', !errorMessage);
    }
    if (status === 'none') {
        pill.className = 'inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-300 border border-slate-500/30';
        pill.innerHTML = '<i class="fa-regular fa-circle"></i>Not saved';
        return;
    }
    const isSynced = status === 'synced';
    pill.className = isSynced
        ? 'inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
        : 'inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30';
    pill.innerHTML = `<i class="fa-solid ${isSynced ? 'fa-cloud-check' : 'fa-cloud-arrow-up'}"></i>${isSynced ? 'Synced' : 'Saved offline · Pending sync'}`;
}

function setProfileFormValues(profile = {}) {
    const fields = {
        'profile-display-name': profile.displayName,
        'profile-service-id': profile.serviceId,
        'profile-unit': profile.unit,
        'profile-role': profile.role,
        'profile-dob': profile.dateOfBirth,
        'profile-sex': profile.biologicalSex,
        'profile-height': profile.heightCm,
        'profile-weight': profile.weightKg,
        'profile-medical-notes': profile.medicalNotes,
        'profile-trusted-name': profile.trustedContactName,
        'profile-trusted-phone': profile.trustedContactPhone
    };
    Object.entries(fields).forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input) input.value = value ?? '';
    });
}

function updateSidebarProfile(profile = {}) {
    const initial = document.getElementById('sidebar-profile-initial');
    const name = document.getElementById('sidebar-profile-name');
    const serviceId = document.getElementById('sidebar-profile-service-id');
    if (initial) initial.textContent = (profile.displayName || 'P').trim().charAt(0).toUpperCase();
    if (name) name.textContent = profile.displayName || 'Profile not set';
    if (serviceId) serviceId.textContent = profile.serviceId ? `ID: ${profile.serviceId} · Active` : 'Complete your profile';
}

async function loadProfileView() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) throw new Error('Your session expired. Please sign in again.');

    const serviceId = localStorage.getItem(`samarth_profile_service_id_${user.id}`);
    const localProfile = await storage.getProfileForUser(user.id);
    updateSidebarProfile(localProfile || {});
    const profileKey = serviceId || localProfile?.serviceId;
    let profile = await api.fetchProfile(profileKey || '', user.id);
    if (profile && profile.authUserId !== user.id) {
        profile = await storage.saveProfile({ ...profile, authUserId: user.id });
    }
    setProfileFormValues(profile || {});
    setProfileSyncStatus(profile?.sync_status || 'none', profile?.sync_error || '');
    updateSidebarProfile(profile || {});
}

async function saveProfileForm(event) {
    event?.preventDefault?.();
    const form = document.getElementById('profile-form');
    if (!form.reportValidity()) return;

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
        showToast('Your session expired. Please sign in again.', 'error');
        return;
    }

    const profile = {
        displayName: document.getElementById('profile-display-name').value.trim(),
        serviceId: document.getElementById('profile-service-id').value.trim(),
        unit: document.getElementById('profile-unit').value.trim(),
        role: document.getElementById('profile-role').value,
        dateOfBirth: document.getElementById('profile-dob').value,
        biologicalSex: document.getElementById('profile-sex').value,
        heightCm: document.getElementById('profile-height').value ? Number(document.getElementById('profile-height').value) : null,
        weightKg: document.getElementById('profile-weight').value ? Number(document.getElementById('profile-weight').value) : null,
        medicalNotes: document.getElementById('profile-medical-notes').value.trim(),
        trustedContactName: document.getElementById('profile-trusted-name').value.trim(),
        trustedContactPhone: document.getElementById('profile-trusted-phone').value.trim()
    };

    if (!profile.serviceId || !profile.unit || !profile.role) {
        showToast('Service ID, unit, and role are required.', 'error');
        return;
    }

    try {
        const savedProfile = await api.updateProfile(profile, user.id);
        try {
            localStorage.setItem(`samarth_profile_service_id_${user.id}`, savedProfile.serviceId);
        } catch (storageError) {
            console.warn('Could not remember the active profile ID:', storageError);
        }
        setProfileFormValues(savedProfile);
        setProfileSyncStatus(savedProfile.sync_status, savedProfile.sync_error || '');
        updateSidebarProfile(savedProfile);
        showToast(savedProfile.sync_status === 'synced'
            ? 'Profile saved to your database'
            : `Saved locally; database sync failed: ${savedProfile.sync_error || 'check your connection and profile table setup.'}`,
        savedProfile.sync_status === 'synced' ? 'success' : 'error', 9000);
    } catch (saveError) {
        console.error('Profile save failed:', saveError);
        showToast('Profile could not be saved', 'error');
    }
}

async function logoutUser() {
    if (!confirm('Are you sure you want to log out?')) return;
    try {
        await Promise.race([
            supabase.auth.signOut({ scope: 'local' }),
            new Promise(resolve => setTimeout(resolve, 500))
        ]);
    } catch (error) {
        console.warn('Remote sign-out failed; clearing this browser session:', error);
    } finally {
        sessionStorage.clear();
        ['samarth_active_user', 'samarth_active_role', 'samarth_session'].forEach(key => localStorage.removeItem(key));
        localStorage.removeItem('sb-kyrpdhxpuxnkuaableea-auth-token');
        window.location.replace('login.html');
    }
}

function exportUserData() {
    api.exportUserData().then(data => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `samarth-export-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Export ready', 'success');
    }).catch(() => showToast('Export failed', 'error'));
}

function openDeleteModal() {
    openModal('delete-confirm-modal');
    const input = document.getElementById('delete-confirm-input');
    const btn = document.getElementById('delete-confirm-btn');
    if (input) {
        input.value = '';
        input.addEventListener('input', () => {
            if (btn) btn.disabled = input.value !== 'DELETE';
        });
    }
}

function confirmDeleteAllData() {
    api.deleteUserData().then(() => {
        showToast('All data deleted', 'success');
        closeModal('delete-confirm-modal');
        loadAllData().then(() => {
            loadPrivacyView();
            updateDistressBand('dashboard-distress-band');
        });
    }).catch(() => showToast('Delete failed', 'error'));
}

// ---- Sync ----
function triggerManualSync() {
    const syncBtn = document.getElementById('sync-btn') || document.getElementById('vitals-sync-btn');
    const icon = document.getElementById('sync-icon') || document.getElementById('vitals-sync-icon');
    const text = document.getElementById('sync-btn-text') || document.getElementById('vitals-sync-btn-text');

    if (syncBtn) syncBtn.disabled = true;
    if (icon) icon.classList.add('fa-spin');
    if (text) text.textContent = 'Syncing...';

    api.syncVitals().then(result => {
        showToast(`Synced ${result.count} readings`, 'success');
        if (syncBtn) syncBtn.disabled = false;
        if (icon) icon.classList.remove('fa-spin');
        if (text) text.textContent = 'Sync Wearables';
        loadAllData().then(() => {
            if (state.currentView === 'dashboard') loadDashboard();
            if (state.currentView === 'vitals') loadVitalsView();
            if (state.currentView === 'distress') loadDistressView();
        });
    }).catch(() => {
        showToast('Sync failed', 'error');
        if (syncBtn) syncBtn.disabled = false;
        if (icon) icon.classList.remove('fa-spin');
        if (text) text.textContent = 'Sync Wearables';
    });
}

// ---- Dev Bridge Modal ----
function openDevBridgeModal() {
    openModal('dev-bridge-modal');
}

// ---- Utility ----
function updateElement(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

// Export for global access
window.switchTab = showView;
window.showView = showView;
window.loadViewData = loadViewData;
window.triggerManualSync = triggerManualSync;
window.openModal = openModal;
window.closeModal = closeModal;
window.openDevBridgeModal = openDevBridgeModal;
window.toggleMobileSidebar = toggleMobileSidebar;
window.showToast = showToast;
window.formatDate = formatDate;
window.formatRelativeTime = formatRelativeTime;
window.formatBPM = formatBPM;
window.formatHRV = formatHRV;
window.formatSpO2 = formatSpO2;
window.formatTemperature = formatTemperature;
window.formatSteps = formatSteps;
window.getStatusColor = getStatusColor;
window.getStatusBgColor = getStatusBgColor;
window.switchAssessmentView = switchAssessmentView;
window.setAssessmentMode = setAssessmentMode;
window.loadAssessment = loadAssessment;
window.selectAssessmentOption = selectAssessmentOption;
window.stepPrev = stepPrev;
window.stepNext = stepNext;
window.goToStep = goToStep;
window.jumpToFirstUnanswered = jumpToFirstUnanswered;
window.submitAssessment = submitAssessment;
window.switchResultChartType = switchResultChartType;
window.retakeCurrentAssessment = retakeCurrentAssessment;
window.clearCurrentDraft = clearCurrentDraft;
window.syncPendingAssessments = syncPendingAssessments;
window.renderAssessmentHistory = renderAssessmentHistory;
window.openAssessmentDetail = openAssessmentDetail;
window.closeAssessmentDetailModal = closeAssessmentDetailModal;
window.showCrisisScreen = showCrisisScreen;
window.switchMedicalSubTab = switchMedicalSubTab;
window.openUploadModal = openUploadModal;
window.renderMedicalRecords = renderMedicalRecords;
initMedicalUploadForm();
window.openBookingModal = openBookingModal;
window.setConsultMode = setConsultMode;
window.renderConsults = renderConsults;
window.toggleBreathingSession = toggleBreathingSession;
window.deleteJournalEntry = deleteJournalEntry;
window.initHistoryTabs = initHistoryTabs;
window.renderHistoryTimeline = renderHistoryTimeline;
window.renderConsentToggles = renderConsentToggles;
window.renderVisibilityTable = renderVisibilityTable;
window.updateConsent = updateConsent;
window.exportUserData = exportUserData;
window.openDeleteModal = openDeleteModal;
window.confirmDeleteAllData = confirmDeleteAllData;
window.openDevBridgeModal = openDevBridgeModal;
window.loadProfileView = loadProfileView;
window.saveProfileForm = saveProfileForm;
window.logoutUser = logoutUser;
window.toggleAudio = (type) => showToast(`Audio track '${type}' initialized`, 'info');
window.bookExpert = (name) => showToast(`Booking with ${name}`, 'info');

