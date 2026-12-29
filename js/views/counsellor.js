/**
 * Samarth AI - Counsellor Console View
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from '../pwa.js';
import * as api from '../api.js';
import { formatDate, formatDateTime } from '../utils.js';

// Make available globally
window.api = api;
window.showToast = showToast;
window.formatDate = formatDate;
window.formatDateTime = formatDateTime;

let cases = [];

async function loadCases() {
    try {
        cases = await api.getCounsellorCases();
        renderTriageSummary();
        renderCasesTable();
    } catch (error) {
        console.error('Failed to load cases:', error);
        showToast('Failed to load cases', 'error');
    }
}

function renderTriageSummary() {
    const counts = { steady: 0, watch: 0, needs_support: 0 };
    cases.forEach(c => counts[c.distressBand]++);

    const steadyEl = document.getElementById('triage-steady');
    const watchEl = document.getElementById('triage-watch');
    const supportEl = document.getElementById('triage-support');

    if (steadyEl) steadyEl.textContent = counts.steady;
    if (watchEl) watchEl.textContent = counts.watch;
    if (supportEl) supportEl.textContent = counts.needs_support;
}

function renderCasesTable() {
    const tbody = document.getElementById('cases-body');
    if (!tbody) return;

    const bandOrder = { needs_support: 0, watch: 1, steady: 2 };
    const sorted = [...cases].sort((a, b) => bandOrder[a.distressBand] - bandOrder[b.distressBand]);

    tbody.innerHTML = sorted.map(c => `
        <tr class="hover:bg-slate-800/40 transition-colors">
            <td class="px-4 py-3 font-medium text-white">${c.displayName}</td>
            <td class="px-4 py-3 text-slate-300">${c.unit}</td>
            <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold ${getBandBadgeClass(c.distressBand)}">
                    <i class="fa-solid ${getBandIcon(c.distressBand)}"></i>
                    ${getBandLabel(c.distressBand)}
                </span>
            </td>
            <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold ${getTrendBadgeClass(c.trend)}">
                    <i class="fa-solid ${getTrendIcon(c.trend)}"></i>
                    ${getTrendLabel(c.trend)}
                </span>
            </td>
            <td class="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">${formatDate(c.lastAssessment)}</td>
            <td class="px-4 py-3 text-right">
                <button onclick="openCaseDetail('${c.id}')" class="text-saffron-400 hover:text-saffron-300 font-semibold transition-colors flex items-center gap-1">
                    <i class="fa-solid fa-arrow-right"></i>
                    View
                </button>
            </td>
        </tr>
    `).join('') || `<tr><td colspan="6" class="py-8 text-center text-slate-400">No referred personnel with consent yet.</td></tr>`;
}

function getBandBadgeClass(band) {
    const classes = {
        steady: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        watch: 'bg-saffron-500/20 text-saffron-300 border border-saffron-500/30',
        needs_support: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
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

function getBandLabel(band) {
    const labels = {
        steady: 'Steady',
        watch: 'Watch',
        needs_support: 'Needs Support'
    };
    return labels[band] || band;
}

function getTrendBadgeClass(trend) {
    const classes = {
        improving: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        stable: 'bg-slate-600 text-slate-300 border border-slate-500/30',
        declining: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
    };
    return classes[trend] || classes.stable;
}

function getTrendIcon(trend) {
    const icons = {
        improving: 'fa-arrow-up',
        stable: 'fa-minus',
        declining: 'fa-arrow-down'
    };
    return icons[trend] || icons.stable;
}

function getTrendLabel(trend) {
    const labels = {
        improving: 'Improving',
        stable: 'Stable',
        declining: 'Declining'
    };
    return labels[trend] || trend;
}

async function openCaseDetail(caseId) {
    const modal = document.getElementById('case-detail-modal');
    const body = document.getElementById('case-modal-body');

    if (!modal || !body) return;

    try {
        const detail = await api.getCounsellorCaseDetail(caseId);
        if (!detail) {
            showToast('Case not found', 'error');
            return;
        }

        renderCaseDetail(detail);
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // Focus first focusable element
        const focusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        focusable?.focus();

    } catch (error) {
        console.error('Failed to load case detail:', error);
        showToast('Failed to load case detail', 'error');
    }
}

function renderCaseDetail(detail) {
    const bandEl = document.getElementById('detail-modal-band');
    const titleEl = document.getElementById('case-modal-title');
    const metaEl = document.getElementById('detail-modal-meta');
    const body = document.getElementById('case-modal-body');

    if (bandEl) {
        bandEl.textContent = getBandLabel(detail.distressBand);
        bandEl.className = `text-[10px] font-mono font-bold px-2 py-0.5 rounded ${getBandBadgeClass(detail.distressBand)}`;
    }

    if (titleEl) titleEl.textContent = `${detail.displayName} — ${detail.unit}`;

    if (metaEl) {
        metaEl.textContent = `User: ${detail.displayName} • Unit: ${detail.unit} • Last Assessment: ${formatDate(detail.lastAssessment)} • Trend: ${getTrendLabel(detail.trend)}`;
    }

    if (!body) return;

    body.innerHTML = `
        <!-- Vitals Trend Chart -->
        <div class="glass-panel border border-slate-700/60 rounded-2xl p-5 shadow-xl">
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
                <div>
                    <h4 class="font-bold text-white text-base">Vitals Trend (30 Days)</h4>
                    <p class="text-xs text-slate-400">HRV (RMSSD) telemetry</p>
                </div>
            </div>
            <div class="h-72 relative w-full">
                <canvas id="case-vitals-chart"></canvas>
            </div>
        </div>

        <!-- Assessment History -->
        <div class="glass-panel border border-slate-700/60 rounded-2xl p-5 shadow-xl">
            <h4 class="font-bold text-white text-base mb-4">Assessment History</h4>
            <div class="space-y-3" id="case-assessments-list"></div>
        </div>

        <!-- Private Notes -->
        <div class="glass-panel border border-slate-700/60 rounded-2xl p-5 shadow-xl">
            <h4 class="font-bold text-white text-base mb-3">Private Counsellor Notes</h4>
            <textarea id="case-notes-textarea" class="w-full bg-navy-950 border border-slate-700 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emeraldCustom-500 resize-none text-sm" rows="6" placeholder="Private notes for this case (only visible to you)">${detail.notes || ''}</textarea>
            <div class="flex justify-end gap-2 mt-4">
                <button onclick="saveCaseNotes('${detail.id}')" class="px-4 py-2 rounded-lg bg-emeraldCustom-500 hover:bg-emeraldCustom-600 text-white text-sm font-semibold transition-all flex items-center gap-2">
                    <i class="fa-solid fa-save"></i>
                    Save Notes
                </button>
            </div>
        </div>
    `;

    // Load vitals chart
    loadCaseVitalsChart(detail.vitalsTrend || []);

    // Load assessments
    loadCaseAssessments(detail.assessments || []);
}

async function loadCaseVitalsChart(vitals) {
    const canvas = document.getElementById('case-vitals-chart');
    if (!canvas || vitals.length === 0) return;

    // Use Chart.js from global
    if (typeof Chart === 'undefined') return;

    new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: vitals.slice(-30).map(v => new Date(v.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })),
            datasets: [{
                label: 'HRV (ms)',
                data: vitals.slice(-30).map(v => v.hrv),
                borderColor: '#16A34A',
                backgroundColor: 'rgba(22, 163, 74, 0.1)',
                fill: true,
                tension: 0.3
            }, {
                label: 'Heart Rate (BPM)',
                data: vitals.slice(-30).map(v => v.heartRate),
                borderColor: '#F97316',
                borderDash: [5, 5],
                fill: false,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } },
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } }
            }
        }
    });
}

function loadCaseAssessments(assessments) {
    const container = document.getElementById('case-assessments-list');
    if (!container) return;

    const sorted = [...assessments].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    container.innerHTML = sorted.map(a => {
        const tierStyle = getTierBadgeStyle(a.severity_tier);
        return `
            <div class="p-4 bg-navy-900/80 rounded-xl border border-slate-700 flex justify-between items-center">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-saffron-500/20 text-saffron-400 flex items-center justify-center font-bold text-xs">TEST</div>
                    <div>
                        <div class="font-bold text-white text-sm">${a.type}</div>
                        <div class="text-xs text-slate-400 font-mono">${formatDateTime(a.timestamp)}</div>
                    </div>
                </div>
                <div class="text-right">
                    <div class="font-mono font-bold text-white text-lg">${a.score}</div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${tierStyle.cls}">${a.severity_tier}</span>
                </div>
            </div>
        `;
    }).join('') || '<p class="text-center text-slate-400 py-4">No assessment history</p>';
}

function saveCaseNotes(caseId) {
    const textarea = document.getElementById('case-notes-textarea');
    if (!textarea) return;

    const notes = textarea.value;

    api.saveCounsellorNotes(caseId, notes).then(() => {
        showToast('Notes saved', 'success');
        const caseIdx = cases.findIndex(c => c.id === caseId);
        if (caseIdx >= 0) cases[caseIdx].notes = notes;
    }).catch(() => showToast('Failed to save notes', 'error'));
}

function getBandBadgeClass(band) {
    const classes = {
        steady: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        watch: 'bg-saffron-500/20 text-saffron-300 border border-saffron-500/30',
        needs_support: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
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

function getBandLabel(band) {
    const labels = {
        steady: 'Steady',
        watch: 'Watch',
        needs_support: 'Needs Support'
    };
    return labels[band] || band;
}

function getTrendBadgeClass(trend) {
    const classes = {
        improving: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
        stable: 'bg-slate-600 text-slate-300 border border-slate-500/30',
        declining: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
    };
    return classes[trend] || classes.stable;
}

function getTrendIcon(trend) {
    const icons = {
        improving: 'fa-arrow-up',
        stable: 'fa-minus',
        declining: 'fa-arrow-down'
    };
    return icons[trend] || icons.stable;
}

function getTrendLabel(trend) {
    const labels = {
        improving: 'Improving',
        stable: 'Stable',
        declining: 'Declining'
    };
    return labels[trend] || trend;
}

function getTierBadgeStyle(tier) {
    const t = String(tier || '').toLowerCase();
    if (t.includes('extremely severe') || t.includes('severe') || t.includes('very low') || t.includes('high') && t.includes('risk')) {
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

// Initialize
const initializeCounsellorView = () => {
    loadCases();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeCounsellorView);
else initializeCounsellorView();

// Export for global access
window.openCaseDetail = openCaseDetail;
window.saveCaseNotes = saveCaseNotes;
