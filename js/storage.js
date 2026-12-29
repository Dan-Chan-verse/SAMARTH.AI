/**
 * Samarth AI - Storage Layer (localStorage + IndexedDB)
 * Handles offline-first data persistence
 */

const DB_NAME = 'samarth-ai';
const DB_VERSION = 2;
const STORES = {
  vitals: 'vitals',
  assessments: 'assessments',
  medicalRecords: 'medicalRecords',
  consults: 'consults',
  journal: 'journal',
  preferences: 'preferences',
  syncQueue: 'syncQueue',
  profiles: 'profiles'
};

// ---- IndexedDB Helper ----
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Vitals store
      if (!db.objectStoreNames.contains(STORES.vitals)) {
        const vitalsStore = db.createObjectStore(STORES.vitals, { keyPath: 'id' });
        vitalsStore.createIndex('timestamp', 'timestamp', { unique: false });
        vitalsStore.createIndex('date', 'date', { unique: false });
        vitalsStore.createIndex('synced', 'synced', { unique: false });
      }

      // Assessments store
      if (!db.objectStoreNames.contains(STORES.assessments)) {
        const assessStore = db.createObjectStore(STORES.assessments, { keyPath: 'id' });
        assessStore.createIndex('type', 'type', { unique: false });
        assessStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Medical Records store
      if (!db.objectStoreNames.contains(STORES.medicalRecords)) {
        const medStore = db.createObjectStore(STORES.medicalRecords, { keyPath: 'id' });
        medStore.createIndex('type', 'type', { unique: false });
        medStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Consults store
      if (!db.objectStoreNames.contains(STORES.consults)) {
        const consultStore = db.createObjectStore(STORES.consults, { keyPath: 'id' });
        consultStore.createIndex('status', 'status', { unique: false });
        consultStore.createIndex('date', 'date', { unique: false });
      }

      // Journal store
      if (!db.objectStoreNames.contains(STORES.journal)) {
        const journalStore = db.createObjectStore(STORES.journal, { keyPath: 'id' });
        journalStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // Preferences store (key-value)
      if (!db.objectStoreNames.contains(STORES.preferences)) {
        db.createObjectStore(STORES.preferences, { keyPath: 'key' });
      }

      // Sync Queue store (for offline mutations)
      if (!db.objectStoreNames.contains(STORES.syncQueue)) {
        const syncStore = db.createObjectStore(STORES.syncQueue, { keyPath: 'id', autoIncrement: true });
        syncStore.createIndex('type', 'type', { unique: false });
        syncStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.profiles)) {
        db.createObjectStore(STORES.profiles, { keyPath: 'serviceId' });
      }
    };
  });

  return dbPromise;
}

// ---- Generic Store Operations ----
async function getStore(storeName, mode = 'readonly') {
  const db = await openDB();
  return db.transaction(storeName, mode).objectStore(storeName);
}

async function getAll(storeName) {
  const store = await getStore(storeName);
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getById(storeName, id) {
  const store = await getStore(storeName);
  return new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function put(storeName, data) {
  const store = await getStore(storeName, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function deleteById(storeName, id) {
  const store = await getStore(storeName, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function getByIndex(storeName, indexName, value) {
  const store = await getStore(storeName);
  const index = store.index(indexName);
  return new Promise((resolve, reject) => {
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function clearStore(storeName) {
  const store = await getStore(storeName, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// ---- Sync Queue Operations ----
async function addToSyncQueue(type, action, data) {
  const store = await getStore(STORES.syncQueue, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.add({
      type,
      action, // 'create', 'update', 'delete'
      data,
      timestamp: new Date().toISOString(),
      retries: 0
    });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getSyncQueue() {
  return getAll(STORES.syncQueue);
}

async function removeFromSyncQueue(id) {
  return deleteById(STORES.syncQueue, id);
}

async function incrementSyncRetry(id) {
  const store = await getStore(STORES.syncQueue, 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const item = request.result;
      if (item) {
        item.retries += 1;
        const putRequest = store.put(item);
        putRequest.onsuccess = () => resolve();
        putRequest.onerror = () => reject(putRequest.error);
      } else {
        resolve();
      }
    };
    request.onerror = () => reject(request.error);
  });
}

// ---- Preferences (localStorage fallback for simple values) ----
const PREF_PREFIX = 'samarth_pref_';

export function setPreference(key, value) {
  try {
    localStorage.setItem(PREF_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('Preference set error:', e);
  }
  // Also store in IndexedDB for consistency
  put(STORES.preferences, { key, value, updatedAt: new Date().toISOString() });
}

export function getPreference(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(PREF_PREFIX + key);
    if (item) return JSON.parse(item);
  } catch (e) {
    console.error('Preference get error:', e);
  }
  return defaultValue;
}

export function removePreference(key) {
  localStorage.removeItem(PREF_PREFIX + key);
  deleteById(STORES.preferences, key);
}

// ---- High-Level API ----

const PROFILE_PREFIX = 'samarth_profile_';
const PROFILE_USER_PREFIX = 'samarth_profile_user_';

export async function getProfile(serviceId) {
  if (!serviceId) return null;
  const key = `${PROFILE_PREFIX}${serviceId}`;
  let localProfile = null;
  try {
    const raw = localStorage.getItem(key);
    if (raw) localProfile = JSON.parse(raw);
  } catch (error) {
    console.warn('Profile localStorage read failed:', error);
  }
  try {
    return (await getById(STORES.profiles, serviceId)) || localProfile;
  } catch (error) {
    console.warn('Profile IndexedDB read failed; using localStorage:', error);
    return localProfile;
  }
}

export async function getProfileForUser(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(`${PROFILE_USER_PREFIX}${userId}`);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    console.warn('Account profile localStorage read failed:', error);
  }
  try {
    return (await getAll(STORES.profiles)).find(profile => profile.authUserId === userId) || null;
  } catch (error) {
    console.warn('Account profile IndexedDB read failed:', error);
    return null;
  }
}

export async function saveProfile(profileData) {
  const serviceId = String(profileData?.serviceId || '').trim();
  if (!serviceId) throw new Error('Service ID is required');
  const profile = {
    ...profileData,
    serviceId,
    updated_at: profileData.updated_at || new Date().toISOString()
  };
  const key = `${PROFILE_PREFIX}${serviceId}`;
  let savedLocally = false;

  // Keep a browser-storage copy first so the profile remains available offline.
  try {
    localStorage.setItem(key, JSON.stringify(profile));
    savedLocally = true;
  } catch (error) {
    console.warn('Profile localStorage write failed:', error);
  }
  if (profile.authUserId) {
    try {
      localStorage.setItem(`${PROFILE_USER_PREFIX}${profile.authUserId}`, JSON.stringify(profile));
      savedLocally = true;
    } catch (error) {
      console.warn('Account profile localStorage write failed:', error);
    }
  }
  try {
    await put(STORES.profiles, profile);
    savedLocally = true;
  } catch (error) {
    console.warn('Profile IndexedDB write failed; keeping localStorage copy:', error);
  }
  if (!savedLocally) throw new Error('Browser storage is unavailable');
  return profile;
}

// Vitals
export async function saveVital(vital) {
  await put(STORES.vitals, vital);
  // Queue for sync if offline
  if (!navigator.onLine) {
    await addToSyncQueue('vitals', 'create', vital);
  }
}

export async function getVitals(range = '30d') {
  const all = await getAll(STORES.vitals);
  const now = new Date();
  let cutoff = new Date(now);

  if (range === '24h') cutoff.setHours(cutoff.getHours() - 24);
  else if (range === '7d') cutoff.setDate(cutoff.getDate() - 7);
  else if (range === '30d') cutoff.setDate(cutoff.getDate() - 30);
  else cutoff.setFullYear(cutoff.getFullYear() - 1);

  return all
    .filter(v => new Date(v.timestamp) >= cutoff)
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

export async function getLatestVital() {
  const all = await getAll(STORES.vitals);
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0] || null;
}

export async function markVitalsSynced(ids) {
  const all = await getAll(STORES.vitals);
  for (const vital of all) {
    if (ids.includes(vital.id)) {
      vital.synced = true;
      await put(STORES.vitals, vital);
    }
  }
}

// Assessments
export async function saveAssessment(assessment) {
  await put(STORES.assessments, assessment);
  if (!navigator.onLine) {
    await addToSyncQueue('assessments', 'create', assessment);
  }
}

export async function getAssessments() {
  const all = await getAll(STORES.assessments);
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function getAssessmentById(id) {
  return getById(STORES.assessments, id);
}

// Medical Records
export async function saveMedicalRecord(record) {
  await put(STORES.medicalRecords, record);
  if (!navigator.onLine) {
    await addToSyncQueue('medicalRecords', 'create', record);
  }
}

export async function getMedicalRecords() {
  const all = await getAll(STORES.medicalRecords);
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function deleteMedicalRecord(id) {
  await deleteById(STORES.medicalRecords, id);
  if (!navigator.onLine) {
    await addToSyncQueue('medicalRecords', 'delete', { id });
  }
}

// Consults
export async function saveConsult(consult) {
  await put(STORES.consults, consult);
  if (!navigator.onLine) {
    await addToSyncQueue('consults', 'create', consult);
  }
}

export async function getConsults() {
  const all = await getAll(STORES.consults);
  return all.sort((a, b) => new Date(b.timestamp || b.date) - new Date(a.timestamp || a.date));
}

export async function updateConsult(id, updates) {
  const consult = await getById(STORES.consults, id);
  if (consult) {
    const updated = { ...consult, ...updates };
    await put(STORES.consults, updated);
    if (!navigator.onLine) {
      await addToSyncQueue('consults', 'update', updated);
    }
    return updated;
  }
  return null;
}

// Journal
export async function saveJournalEntry(entry) {
  await put(STORES.journal, entry);
  if (!navigator.onLine) {
    await addToSyncQueue('journal', 'create', entry);
  }
}

export async function getJournalEntries() {
  const all = await getAll(STORES.journal);
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export async function deleteJournalEntry(id) {
  await deleteById(STORES.journal, id);
  if (!navigator.onLine) {
    await addToSyncQueue('journal', 'delete', { id });
  }
}

// Sync
export async function processSyncQueue(api) {
  if (navigator.onLine) {
    const queue = await getSyncQueue();
    for (const item of queue) {
      try {
        // In a real app, call the appropriate API method
        // await api[item.type][item.action](item.data);
        await removeFromSyncQueue(item.id);
      } catch (error) {
        console.error('Sync failed for:', item, error);
        if (item.retries >= 3) {
          // Move to dead letter queue or notify user
          await removeFromSyncQueue(item.id);
        } else {
          await incrementSyncRetry(item.id);
        }
      }
    }
  }
}

// Initialize - Listen for online event
window.addEventListener('online', () => {
  // Import api dynamically to avoid circular dependency
  import('./api.js').then(module => {
    processSyncQueue(module);
  });
});

// Export all
const storage = {
  // Low-level
  getAll,
  getById,
  put,
  deleteById,
  getByIndex,
  clearStore,
  // High-level
  saveVital,
  getVitals,
  getLatestVital,
  markVitalsSynced,
  saveAssessment,
  getAssessments,
  getAssessmentById,
  saveMedicalRecord,
  getMedicalRecords,
  deleteMedicalRecord,
  saveConsult,
  getConsults,
  updateConsult,
  saveJournalEntry,
  getJournalEntries,
  deleteJournalEntry,
  // Preferences
  setPreference,
  getPreference,
  removePreference,
  // Sync
  processSyncQueue,
  addToSyncQueue,
  getSyncQueue,
  getProfile,
  getProfileForUser,
  saveProfile
};

export default storage;
