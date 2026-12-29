/**
 * Samarth AI - Privacy Centre View
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from '../pwa.js';
import * as api from '../api.js';

// Make available globally
window.api = api;
window.showToast = showToast;

async function loadPrivacyView() {
    try {
        const consent = await api.getConsentSettings();
        renderConsentToggles(consent);
        renderVisibilityTable(consent);
    } catch (error) {
        console.error('Failed to load privacy data:', error);
        showToast('Failed to load privacy data', 'error');
    }
}

function renderConsentToggles(consent) {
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
            const newConsent = { ...consent, [key]: input.checked };
            await api.updateConsentSettings(newConsent);
            // Update the consent object for reactivity
            Object.assign(consent, newConsent);
            showToast('Saved', 'success');
            renderVisibilityTable(newConsent);
        });
    });
}

function renderVisibilityTable(consent) {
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
    const modal = document.getElementById('delete-confirm-modal');
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        const input = document.getElementById('delete-confirm-input');
        const btn = document.getElementById('delete-confirm-btn');
        if (input) {
            input.value = '';
            input.focus();
        }
        if (btn) btn.disabled = true;
    }
}

function confirmDeleteAllData() {
    api.deleteUserData().then(() => {
        showToast('All data deleted', 'success');
        closeModal('delete-confirm-modal');
        loadPrivacyView();
    }).catch(() => showToast('Delete failed', 'error'));
}

// Initialize
const initializePrivacyView = () => {
    loadPrivacyView();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializePrivacyView);
else initializePrivacyView();

// Export for global access
window.updateConsent = updateConsent;
window.exportUserData = exportUserData;
window.openDeleteModal = openDeleteModal;
window.confirmDeleteAllData = confirmDeleteAllData;
