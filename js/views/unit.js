/**
 * Samarth AI - Unit Welfare Dashboard View
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from '../pwa.js';
import * as api from '../api.js';
import { formatPercent, formatNumber } from '../utils.js';

// Make available globally
window.api = api;
window.showToast = showToast;
window.formatPercent = formatPercent;
window.formatNumber = formatNumber;

let allUnits = [];
let selectedUnit = 'all';

async function loadUnits() {
    try {
        allUnits = await api.getUnitAggregates();
        renderUnitSelector();
        renderDashboard('all');
    } catch (error) {
        console.error('Failed to load units:', error);
        showToast('Failed to load units', 'error');
    }
}

function renderUnitSelector() {
    const selector = document.getElementById('unit-selector');
    if (!selector) return;

    selector.addEventListener('change', () => {
        selectedUnit = selector.value;
        renderDashboard(selectedUnit);
    });
}

function renderDashboard(unitId) {
    const units = unitId === 'all' ? allUnits : allUnits.filter(u => u.unitId === unitId);
    const validUnits = units.filter(u => u.cohortSize >= 10);

    if (validUnits.length === 0) {
        renderEmptyState();
        return;
    }

    const aggregate = aggregateUnits(validUnits);
    updateMetrics(aggregate);
    renderDistressDistributionChart(aggregate);
    renderUnitTrendChart(validUnits);
    renderUnitBreakdownTable(validUnits);
    updateCohortInfo(validUnits, unitId);
}

function aggregateUnits(units) {
    const totalCohort = units.reduce((sum, u) => sum + u.cohortSize, 0);
    const totalSteady = units.reduce((sum, u) => sum + u.distressDistribution.steady, 0);
    const totalWatch = units.reduce((sum, u) => sum + u.distressDistribution.watch, 0);
    const totalSupport = units.reduce((sum, u) => sum + u.distressDistribution.needs_support, 0);
    const avgParticipation = units.reduce((sum, u) => sum + u.participationRate, 0) / units.length;
    const avgSupportUtil = units.reduce((sum, u) => sum + u.supportUtilisation, 0) / units.length;

    const trends = units.map(u => u.trend);
    const trendCounts = { improving: 0, stable: 0, declining: 0 };
    trends.forEach(t => trendCounts[t]++);

    let overallTrend = 'stable';
    if (trendCounts.improving > trendCounts.declining && trendCounts.improving > trendCounts.stable) {
        overallTrend = 'improving';
    } else if (trendCounts.declining > trendCounts.improving && trendCounts.declining > trendCounts.stable) {
        overallTrend = 'declining';
    }

    return {
        cohortSize: totalCohort,
        distressDistribution: { steady: totalSteady, watch: totalWatch, needs_support: totalSupport },
        participationRate: avgParticipation,
        supportUtilisation: avgSupportUtil,
        trend: overallTrend
    };
}

function updateMetrics(aggregate) {
    const cohortEl = document.getElementById('metric-cohort');
    const participationEl = document.getElementById('metric-participation');
    const supportUtilEl = document.getElementById('metric-support-util');
    const trendEl = document.getElementById('metric-trend');

    if (cohortEl) cohortEl.textContent = formatNumber(aggregate.cohortSize);
    if (participationEl) participationEl.textContent = formatPercent(aggregate.participationRate);
    if (supportUtilEl) supportUtilEl.textContent = formatPercent(aggregate.supportUtilisation);

    if (trendEl) {
        const trendLabels = { improving: '↑ Improving', stable: '→ Stable', declining: '↓ Declining' };
        trendEl.textContent = trendLabels[aggregate.trend] || '→ Stable';
        trendEl.className = `stat-value text-xl font-extrabold text-white trend-${aggregate.trend}`;
    }
}

function renderDistressDistributionChart(aggregate) {
    const canvas = document.getElementById('distress-distribution-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    const data = {
        steady: aggregate.distressDistribution.steady,
        watch: aggregate.distressDistribution.watch,
        needs_support: aggregate.distressDistribution.needs_support
    };

    new Chart(canvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: ['Steady', 'Watch', 'Needs Support'],
            datasets: [{
                data: [data.steady, data.watch, data.needs_support],
                backgroundColor: ['#16A34A', '#F97316', '#EF4444'],
                borderWidth: 2,
                borderColor: '#0B132B'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: { color: '#CBD5E1', font: { size: 11 }, padding: 12, usePointStyle: true }
                }
            },
            cutout: '65%'
        }
    });
}

function renderUnitTrendChart(units) {
    const canvas = document.getElementById('unit-trend-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    // Generate mock trend data for the last 12 weeks
    const weeks = 12;
    const labels = [];
    const steadyData = [];
    const watchData = [];
    const supportData = [];

    const now = new Date();
    for (let i = weeks - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i * 7);
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

        let s = 0, w = 0, n = 0;
        units.forEach(u => {
            const factor = 0.9 + (Math.random() * 0.2);
            s += Math.round(u.distressDistribution.steady * factor);
            w += Math.round(u.distressDistribution.watch * factor);
            n += Math.round(u.distressDistribution.needs_support * factor);
        });
        steadyData.push(s);
        watchData.push(w);
        supportData.push(n);
    }

    new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Steady',
                    data: steadyData,
                    borderColor: '#16A34A',
                    backgroundColor: 'rgba(22, 163, 74, 0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Watch',
                    data: watchData,
                    borderColor: '#F97316',
                    backgroundColor: 'rgba(249, 115, 22, 0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Needs Support',
                    data: supportData,
                    borderColor: '#EF4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    fill: true,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true, position: 'top', labels: { color: '#CBD5E1', font: { size: 11 } } }
            },
            scales: {
                x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } },
                y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } }
            }
        }
    });
}

function renderUnitBreakdownTable(units) {
    const tbody = document.getElementById('unit-breakdown-body');
    if (!tbody) return;

    tbody.innerHTML = units.map(u => `
        <tr class="hover:bg-slate-800/40 transition-colors">
            <td class="px-4 py-3 font-medium text-white">${u.unitName}</td>
            <td class="px-4 py-3 font-mono text-slate-300">${formatNumber(u.cohortSize)}</td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 text-emerald-400"><i class="fa-solid fa-circle-check text-xs"></i>${u.distressDistribution.steady}</span></td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 text-saffron-400"><i class="fa-solid fa-eye text-xs"></i>${u.distressDistribution.watch}</span></td>
            <td class="px-4 py-3"><span class="inline-flex items-center gap-1.5 text-rose-400"><i class="fa-solid fa-triangle-exclamation text-xs"></i>${u.distressDistribution.needs_support}</span></td>
            <td class="px-4 py-3 font-mono text-slate-300">${formatPercent(u.participationRate)}</td>
            <td class="px-4 py-3 font-mono text-slate-300">${formatPercent(u.supportUtilisation)}</td>
            <td class="px-4 py-3">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold ${getTrendBadgeClass(u.trend)}">
                    <i class="fa-solid ${getTrendIcon(u.trend)}"></i>
                    ${getTrendLabel(u.trend)}
                </span>
            </td>
        </tr>
    `).join('');
}

function updateCohortInfo(units, unitId) {
    const infoEl = document.getElementById('unit-cohort-info');
    if (!infoEl) return;

    if (unitId === 'all') {
        const totalCohort = units.reduce((sum, u) => sum + u.cohortSize, 0);
        const totalUnits = units.length;
        infoEl.textContent = `${totalUnits} units • ${formatNumber(totalCohort)} personnel`;
        infoEl.classList.remove('hidden');
    } else {
        const unit = units[0];
        if (unit) {
            infoEl.textContent = `${formatNumber(unit.cohortSize)} personnel`;
            infoEl.classList.remove('hidden');
        }
    }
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

function renderEmptyState() {
    document.getElementById('unit-metrics').style.display = 'none';
    document.querySelector('.grid.grid-cols-1.lg\\:grid-cols-2').style.display = 'none';
    document.querySelector('.glass-panel.border.border-slate-700\\/60.rounded-2xl.p-5.shadow-xl:last-of-type').style.display = 'none';

    const tbody = document.getElementById('unit-breakdown-body');
    if (tbody) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center"><div class="text-center py-8 text-slate-400"><i class="fa-solid fa-users-slash text-3xl mb-2"></i><p>No units with 10+ personnel</p></div></td></tr>`;
    }
}

// Initialize
const initializeUnitView = () => {
    loadUnits();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeUnitView);
else initializeUnitView();
