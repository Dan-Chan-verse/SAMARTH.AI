/**
 * Samarth AI - PWA Service Worker Registration & Offline Support
 */

// ---- Service Worker Registration ----
export async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('[PWA] Service Worker registered:', registration.scope);

      // Handle updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available
            showUpdateNotification();
          }
        });
      });

      // Listen for controller change
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });

      return registration;
    } catch (error) {
      console.error('[PWA] Service Worker registration failed:', error);
    }
  }
}

// ---- Update Notification ----
function showUpdateNotification() {
  // Create toast notification
  const toast = document.createElement('div');
  toast.className = 'toast toast-info';
  toast.innerHTML = `
    <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
      <path d="M12 6v6l4 2"/>
    </svg>
    <div class="toast-content">
      <div class="toast-title">Update Available</div>
      <div class="toast-message">A new version of Samarth AI is ready. Refresh to update.</div>
    </div>
    <button class="toast-close" aria-label="Dismiss">&times;</button>
    <button class="btn btn-sm btn-primary toast-update-btn">Refresh</button>
  `;

  const container = getOrCreateToastContainer();
  container.appendChild(toast);

  // Auto-remove after 30 seconds
  setTimeout(() => toast.remove(), 30000);

  // Handle buttons
  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  toast.querySelector('.toast-update-btn').addEventListener('click', () => {
    window.location.reload();
  });
}

function getOrCreateToastContainer() {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

// ---- Offline Detection ----
export function setupOfflineDetection() {
  function updateOnlineStatus() {
    const isOnline = navigator.onLine;
    document.documentElement.dataset.online = isOnline;

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('online-status-change', { detail: { online: isOnline } }));

    if (isOnline) {
      showToast('You\'re back online. Syncing data...', 'success');
      // Trigger sync
      import('./storage.js').then(storage => storage.processSyncQueue());
    } else {
      showToast('You\'re offline. Changes will sync when reconnected.', 'warning');
    }
  }

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);

  // Initial state
  document.documentElement.dataset.online = navigator.onLine;
}

// ---- Toast Helper ----
export function showToast(message, type = 'info', duration = 5000) {
  const container = getOrCreateToastContainer();

  const icons = {
    success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    error: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warning: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    ${icons[type] || icons.info}
    <div class="toast-content">
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close" aria-label="Dismiss">&times;</button>
  `;

  container.appendChild(toast);

  // Auto-remove
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, duration);

  // Close button
  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.style.animation = 'slideIn 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  });

  return toast;
}

// ---- Install Prompt ----
let deferredPrompt = null;

export function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideInstallButton();
    showToast('Samarth AI installed successfully!', 'success');
  });
}

function showInstallButton() {
  // Check if already shown recently
  const dismissed = localStorage.getItem('samarth_install_dismissed');
  const dismissTime = dismissed ? parseInt(dismissed, 10) : 0;
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;

  if (now - dismissTime < week) return;

  // Create install banner
  const banner = document.createElement('div');
  banner.id = 'install-banner';
  banner.className = 'glass-panel-strong';
  banner.style.cssText = `
    position: fixed;
    bottom: 90px;
    left: 16px;
    right: 16px;
    max-width: 480px;
    margin: 0 auto;
    padding: 16px;
    z-index: 200;
    display: flex;
    align-items: center;
    gap: 12px;
    animation: slideUp 0.3s ease-out;
  `;
  banner.innerHTML = `
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--color-saffron-500); flex-shrink: 0;">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
    <div style="flex: 1;">
      <div style="font-weight: 600;">Install Samarth AI</div>
      <div style="font-size: 13px; color: var(--color-text-tertiary);">Access offline, faster loads, home screen icon</div>
    </div>
    <button id="install-btn" class="btn btn-sm btn-primary">Install</button>
    <button id="dismiss-install" class="btn btn-sm btn-ghost" aria-label="Dismiss" style="padding: 8px;">×</button>
  `;

  document.body.appendChild(banner);

  banner.querySelector('#install-btn').addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('Installing Samarth AI...', 'info');
      }
      deferredPrompt = null;
      hideInstallButton();
    }
  });

  banner.querySelector('#dismiss-install').addEventListener('click', () => {
    localStorage.setItem('samarth_install_dismissed', Date.now().toString());
    hideInstallButton();
  });
}

function hideInstallButton() {
  const banner = document.getElementById('install-banner');
  if (banner) {
    banner.style.animation = 'slideUp 0.3s ease-out reverse';
    setTimeout(() => banner.remove(), 300);
  }
}

// ---- Background Sync ----
export function registerBackgroundSync() {
  if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
    navigator.serviceWorker.ready.then(registration => {
      // Register periodic sync for data
      registration.sync.register('samarth-sync').catch(err => {
        console.log('[PWA] Background sync registration failed:', err);
      });
    });
  }
}

// ---- Initialize PWA ----
export async function initPWA() {
  await registerServiceWorker();
  setupOfflineDetection();
  setupInstallPrompt();
  registerBackgroundSync();
}

// Export
const pwa = {
  registerServiceWorker,
  showToast,
  setupOfflineDetection,
  setupInstallPrompt,
  registerBackgroundSync,
  initPWA
};

export default pwa;