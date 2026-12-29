import * as api from './api.js';
import * as storage from './storage.js';
import { supabase } from './supabase-client.js';
import { showToast } from './pwa.js';

function ensureProfileView() {
  if (document.getElementById('view-profile')) return;

  const nav = document.querySelector('#sidebar nav');
  if (nav && !document.getElementById('nav-profile')) {
    nav.insertAdjacentHTML('beforeend', `
      <div>
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-3 mb-2">Settings</p>
        <div class="space-y-1">
          <button onclick="switchTab('profile')" id="nav-profile" class="nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200">
            <i class="fa-solid fa-user-shield text-base w-5 text-center"></i><span>Profile</span>
          </button>
        </div>
      </div>`);
  }

  const dashboard = document.querySelector('main > #view-cases, main > #view-overview');
  if (!dashboard) return;
  dashboard.insertAdjacentHTML('afterend', `
    <section id="view-profile" class="hidden p-4 sm:p-6 space-y-6 flex-1 animate-tab-entry">
      <div class="glass-panel border border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div><h3 class="text-xl font-bold text-white">My Profile</h3><p class="text-xs text-slate-400 mt-1">Manage your service details, baselines, and safety contacts.</p></div>
          <span id="profile-sync-status" class="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30"><i class="fa-solid fa-cloud-arrow-up"></i>Not saved</span>
        </div>
        <p id="profile-sync-error" class="hidden text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 mb-4 break-words"></p>
        <form id="profile-form" class="space-y-6">
          <fieldset class="space-y-4">
            <legend class="text-sm font-bold text-saffron-300 mb-3">Identity &amp; Service Details</legend>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label class="block text-xs font-semibold text-slate-300">Display Name / Callsign <span class="text-slate-500 font-normal">(optional alias)</span><input id="profile-display-name" name="displayName" type="text" maxlength="100" autocomplete="nickname" class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="Name or callsign"></label>
              <label class="block text-xs font-semibold text-slate-300">Service ID / Personnel Code <span class="text-red-400">*</span><input id="profile-service-id" name="serviceId" type="text" maxlength="64" required autocomplete="off" class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="e.g. AMC-1103"></label>
              <label class="block text-xs font-semibold text-slate-300">Unit / Battalion / Posting <span class="text-red-400">*</span><input id="profile-unit" name="unit" type="text" maxlength="120" required class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="Your unit or posting"></label>
              <label class="block text-xs font-semibold text-slate-300">Rank / Role <span class="text-red-400">*</span><select id="profile-role" name="role" required class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm"><option value="">Select your role</option><option value="Personnel">Personnel</option><option value="Counsellor">Counsellor</option><option value="Unit Officer">Unit Officer</option></select></label>
            </div>
          </fieldset>
          <fieldset class="space-y-4 border-t border-slate-700/60 pt-5">
            <legend class="text-sm font-bold text-saffron-300 mb-3">Baseline &amp; Biometrics</legend>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label class="block text-xs font-semibold text-slate-300">Date of Birth<input id="profile-dob" name="dateOfBirth" type="date" class="input-field mt-2 w-full px-3 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm"></label>
              <label class="block text-xs font-semibold text-slate-300">Biological Sex<select id="profile-sex" name="biologicalSex" class="input-field mt-2 w-full px-3 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm"><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select><span class="block text-[10px] text-slate-500 mt-1">Used only to calibrate resting HR/HRV baselines.</span></label>
              <label class="block text-xs font-semibold text-slate-300">Height (cm)<input id="profile-height" name="heightCm" type="number" min="50" max="260" step="0.1" class="input-field mt-2 w-full px-3 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="cm"></label>
              <label class="block text-xs font-semibold text-slate-300">Weight (kg)<input id="profile-weight" name="weightKg" type="number" min="10" max="400" step="0.1" class="input-field mt-2 w-full px-3 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="kg"></label>
            </div>
          </fieldset>
          <fieldset class="space-y-4 border-t border-slate-700/60 pt-5">
            <legend class="text-sm font-bold text-saffron-300 mb-3">Medical &amp; Safety</legend>
            <label class="block text-xs font-semibold text-slate-300" for="profile-medical-notes">Known Medical Conditions / Ongoing Medications <span class="ml-2 inline-flex px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px]">Private account profile</span><textarea id="profile-medical-notes" name="medicalNotes" rows="4" maxlength="4000" class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm resize-y" placeholder="Saved to your Supabase profile when online."></textarea></label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label class="block text-xs font-semibold text-slate-300">Trusted Personal Contact Name<input id="profile-trusted-name" name="trustedContactName" type="text" maxlength="100" autocomplete="name" class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="Contact name"></label>
              <label class="block text-xs font-semibold text-slate-300">Trusted Personal Contact Phone<input id="profile-trusted-phone" name="trustedContactPhone" type="tel" maxlength="40" autocomplete="tel" class="input-field mt-2 w-full px-4 py-3 bg-navy-900/80 border border-slate-700/60 rounded-xl text-slate-100 text-sm" placeholder="Phone number"></label>
            </div>
          </fieldset>
          <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-700/60 pt-5"><p class="text-[11px] text-slate-500">Profile details sync to your Supabase account when online.</p><button id="profile-save-button" type="button" class="px-5 py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-saffron-600 hover:from-saffron-600 hover:to-saffron-700 text-white font-semibold text-sm shadow-lg shadow-saffron-500/20"><i class="fa-solid fa-floppy-disk mr-2"></i>Save Profile</button></div>
        </form>
      </div>
      <div class="glass-panel border border-slate-700/60 rounded-2xl p-5 sm:p-6 shadow-xl"><h3 class="text-base font-bold text-white">Account Session</h3><p class="text-xs text-slate-400 mt-1 mb-4">Sign out of this account. Saved offline profile and health records will remain on this device.</p><button id="profile-logout-button" type="button" class="px-4 py-2.5 rounded-xl border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-300 font-semibold text-sm transition-colors"><i class="fa-solid fa-arrow-right-from-bracket mr-2"></i>Log Out</button></div>
    </section>`);
}

function setProfileSyncStatus(status, errorMessage = '') {
  const pill = document.getElementById('profile-sync-status');
  if (!pill) return;
  const error = document.getElementById('profile-sync-error');
  if (error) {
    error.textContent = errorMessage ? `Supabase sync error: ${errorMessage}` : '';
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

export async function loadProfileView() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Your session expired. Please sign in again.');
  const serviceId = localStorage.getItem(`samarth_profile_service_id_${user.id}`);
  const localProfile = await storage.getProfileForUser(user.id);
  updateSidebarProfile(localProfile || {});
  const profileKey = serviceId || localProfile?.serviceId;
  const profile = await api.fetchProfile(profileKey || '', user.id);
  const defaultRole = window.location.pathname.endsWith('counsellor.html')
    ? 'Counsellor'
    : window.location.pathname.endsWith('unit-dashboard.html') ? 'Unit Officer' : '';
  setProfileFormValues(profile || { role: defaultRole });
  setProfileSyncStatus(profile?.sync_status || 'none', profile?.sync_error || '');
  updateSidebarProfile(profile || {});
}

export async function saveProfileForm(event) {
  event?.preventDefault?.();
  const form = document.getElementById('profile-form');
  if (!form?.reportValidity()) return;

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    showToast('Your session expired. Please sign in again.', 'error');
    return;
  }

  const value = id => document.getElementById(id).value;
  const profile = {
    displayName: value('profile-display-name').trim(),
    serviceId: value('profile-service-id').trim(),
    unit: value('profile-unit').trim(),
    role: value('profile-role'),
    dateOfBirth: value('profile-dob'),
    biologicalSex: value('profile-sex'),
    heightCm: value('profile-height') ? Number(value('profile-height')) : null,
    weightKg: value('profile-weight') ? Number(value('profile-weight')) : null,
    medicalNotes: value('profile-medical-notes').trim(),
    trustedContactName: value('profile-trusted-name').trim(),
    trustedContactPhone: value('profile-trusted-phone').trim()
  };

  if (!profile.serviceId || !profile.unit || !profile.role) {
    showToast('Service ID, unit, and role are required.', 'error');
    return;
  }

  const button = document.getElementById('profile-save-button');
  if (button) button.disabled = true;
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
      ? 'Profile saved to Supabase'
      : `Saved locally; Supabase sync failed: ${savedProfile.sync_error || 'check your connection and profile table setup.'}`,
    savedProfile.sync_status === 'synced' ? 'success' : 'error', 9000);
  } catch (saveError) {
    console.error('Profile save failed:', saveError);
    showToast('Profile could not be saved', 'error');
  } finally {
    if (button) button.disabled = false;
  }
}

export async function logoutUser() {
  if (!window.confirm('Are you sure you want to log out?')) return;
  try {
    await Promise.race([
      supabase.auth.signOut({ scope: 'local' }),
      new Promise(resolve => setTimeout(resolve, 500))
    ]);
  } catch (error) {
    console.warn('Supabase sign-out failed; clearing this browser session:', error);
  } finally {
    sessionStorage.clear();
    ['samarth_active_user', 'samarth_active_role', 'samarth_session', 'sb-kyrpdhxpuxnkuaableea-auth-token']
      .forEach(key => localStorage.removeItem(key));
    window.location.replace('login.html');
  }
}

ensureProfileView();

const profileForm = document.getElementById('profile-form');
profileForm?.addEventListener('submit', saveProfileForm);
document.getElementById('profile-save-button')?.addEventListener('click', () => saveProfileForm());
document.getElementById('profile-logout-button')?.addEventListener('click', logoutUser);

window.loadProfileView = loadProfileView;
window.saveProfileForm = saveProfileForm;
window.logoutUser = logoutUser;

function refreshSidebarProfile() {
  if (!/(?:app|counsellor|unit-dashboard)\.html$/.test(window.location.pathname)) return;
  Promise.resolve(window.loadProfileView?.()).catch(error => {
    console.warn('Could not refresh the signed-in profile:', error);
  });
}

window.addEventListener('load', refreshSidebarProfile, { once: true });
window.addEventListener('pageshow', refreshSidebarProfile);
supabase.auth.onAuthStateChange((event, session) => {
  if (session && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
    window.setTimeout(refreshSidebarProfile, 0);
  }
});
