/**
 * Samarth AI - Utility Functions
 */

// ---- Date & Time ----
export function formatDate(date, options = {}) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '—';

  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  };

  return d.toLocaleDateString(getLocale(), defaultOptions);
}

export function formatTime(date, options = {}) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '—';

  return d.toLocaleTimeString(getLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    ...options
  });
}

export function formatDateTime(date, options = {}) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '—';

  return `${formatDate(d)} at ${formatTime(d)}`;
}

export function formatRelativeTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '—';

  const now = new Date();
  const diffMs = now - d;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  const t = (key) => window.i18n?.t(key) || key;

  if (diffSecs < 60) return t('commonJustNow');
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} ${t('commonHoursAgo')}`;
  if (diffDays < 7) return `${diffDays} ${t('commonDaysAgo')}`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`;
  return formatDate(d);
}

export function getLocale() {
  return window.i18n?.getLocale() || 'en';
}

export function getWeekRange(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const start = new Date(d);
  start.setDate(d.getDate() - day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export function getMonthRange(date = new Date()) {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

// ---- Number Formatting ----
export function formatNumber(num, options = {}) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  return new Intl.NumberFormat(getLocale(), options).format(num);
}

export function formatPercent(value, decimals = 0) {
  if (value === null || value === undefined || isNaN(value)) return '—';
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatDuration(minutes) {
  if (!minutes && minutes !== 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function formatBPM(bpm) {
  return `${Math.round(bpm)} bpm`;
}

export function formatHRV(ms) {
  return `${Math.round(ms)} ms`;
}

export function formatSpO2(percent) {
  return `${Math.round(percent)}%`;
}

export function formatTemperature(celsius) {
  return `${celsius.toFixed(1)}°C`;
}

export function formatSteps(count) {
  return formatNumber(count);
}

// ---- String Helpers ----
export function truncate(str, maxLength = 100, suffix = '…') {
  if (!str || str.length <= maxLength) return str;
  return str.slice(0, maxLength - suffix.length) + suffix;
}

export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ---- Validation ----
export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

export function validatePhone(phone) {
  // Indian phone numbers
  const re = /^(\+91|0)?[6-9]\d{9}$/;
  return re.test(phone.replace(/\s/g, ''));
}

export function validateRequired(value) {
  return value !== null && value !== undefined && value !== '';
}

export function validateMinLength(value, min) {
  return value && value.length >= min;
}

export function validateMaxLength(value, max) {
  return value && value.length <= max;
}

// ---- DOM Helpers ----
export function createElement(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export function removeElement(element) {
  if (element && element.parentNode) {
    element.parentNode.removeChild(element);
  }
}

export function addClass(element, className) {
  if (element) element.classList.add(className);
}

export function removeClass(element, className) {
  if (element) element.classList.remove(className);
}

export function toggleClass(element, className, force) {
  if (element) element.classList.toggle(className, force);
}

export function hasClass(element, className) {
  return element ? element.classList.contains(className) : false;
}

export function query(selector, context = document) {
  return context.querySelector(selector);
}

export function queryAll(selector, context = document) {
  return Array.from(context.querySelectorAll(selector));
}

export function on(event, selector, handler, context = document) {
  context.addEventListener(event, e => {
    const target = e.target.closest(selector);
    if (target) handler.call(target, e, target);
  });
}

export function off(event, selector, handler, context = document) {
  // Note: This requires the exact same function reference
  // For simpler use, use AbortController
}

export function delegate(event, selector, handler, context = document) {
  const controller = new AbortController();
  context.addEventListener(event, e => {
    const target = e.target.closest(selector);
    if (target) handler.call(target, e, target);
  }, { signal: controller.signal });
  return () => controller.abort();
}

// ---- Accessibility ----
export function trapFocus(element) {
  const focusableElements = element.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  const first = focusableElements[0];
  const last = focusableElements[focusableElements.length - 1];

  function handleTab(e) {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  element.addEventListener('keydown', handleTab);
  first?.focus();

  return () => element.removeEventListener('keydown', handleTab);
}

export function announceToScreenReader(message, priority = 'polite') {
  const announcer = document.getElementById('sr-announcer') || createAnnouncer();
  announcer.setAttribute('aria-live', priority);
  announcer.textContent = message;
}

function createAnnouncer() {
  const div = document.createElement('div');
  div.id = 'sr-announcer';
  div.className = 'sr-only';
  div.setAttribute('aria-live', 'polite');
  div.setAttribute('aria-atomic', 'true');
  document.body.appendChild(div);
  return div;
}

export function focusFirstError(form) {
  const firstError = form.querySelector('[aria-invalid="true"], .form-error:not(:empty) ~ input, .form-error:not(:empty) ~ select, .form-error:not(:empty) ~ textarea');
  if (firstError) firstError.focus();
}

// ---- Storage Helpers ----
export function setStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error('Storage set error:', e);
    return false;
  }
}

export function getStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error('Storage get error:', e);
    return defaultValue;
  }
}

export function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    console.error('Storage remove error:', e);
    return false;
  }
}

// ---- Debounce & Throttle ----
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function throttle(fn, limit) {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// ---- Copy to Clipboard ----
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch (err) {
      document.body.removeChild(textarea);
      return false;
    }
  }
}

// ---- Download File ----
export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---- Array/Object Helpers ----
export function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    if (!result[groupKey]) result[groupKey] = [];
    result[groupKey].push(item);
    return result;
  }, {});
}

export function sortBy(array, key, direction = 'asc') {
  return [...array].sort((a, b) => {
    const aVal = typeof key === 'function' ? key(a) : a[key];
    const bVal = typeof key === 'function' ? key(b) : b[key];
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

export function uniqueBy(array, key) {
  const seen = new Set();
  return array.filter(item => {
    const val = typeof key === 'function' ? key(item) : item[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
}

export function chunk(array, size) {
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

// ---- Color Helpers ----
export function getStatusColor(band) {
  const colors = {
    steady: '#16A34A',
    watch: '#F59E0B',
    needs_support: '#F43F5E'
  };
  return colors[band] || colors.steady;
}

export function getStatusBgColor(band) {
  const colors = {
    steady: '#DCFCE7',
    watch: '#FEF3C7',
    needs_support: '#FFE4E6'
  };
  const darkColors = {
    steady: '#052E16',
    watch: '#3D2A05',
    needs_support: '#3D0A13'
  };
  return document.documentElement.dataset.theme === 'dark' ? darkColors[band] : colors[band];
}

// ---- URL Helpers ----
export function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

export function setQueryParam(param, value) {
  const url = new URL(window.location.href);
  if (value) {
    url.searchParams.set(param, value);
  } else {
    url.searchParams.delete(param);
  }
  window.history.replaceState({}, '', url);
}

// ---- Device Detection ----
export function isMobile() {
  return window.innerWidth < 768;
}

export function isLowEndDevice() {
  // Check for reduced hardware concurrency or memory
  return navigator.hardwareConcurrency <= 2 ||
         (navigator.deviceMemory && navigator.deviceMemory <= 4);
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function prefersDarkMode() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function prefersHighContrast() {
  return window.matchMedia('(prefers-contrast: high)').matches;
}

// ---- Export all as default object ----
const utils = {
  formatDate,
  formatTime,
  formatDateTime,
  formatRelativeTime,
  getLocale,
  getWeekRange,
  getMonthRange,
  formatNumber,
  formatPercent,
  formatDuration,
  formatBPM,
  formatHRV,
  formatSpO2,
  formatTemperature,
  formatSteps,
  truncate,
  capitalize,
  slugify,
  generateId,
  validateEmail,
  validatePhone,
  validateRequired,
  validateMinLength,
  validateMaxLength,
  createElement,
  removeElement,
  addClass,
  removeClass,
  toggleClass,
  hasClass,
  query,
  queryAll,
  on,
  delegate,
  trapFocus,
  announceToScreenReader,
  focusFirstError,
  setStorage,
  getStorage,
  removeStorage,
  debounce,
  throttle,
  copyToClipboard,
  downloadFile,
  groupBy,
  sortBy,
  uniqueBy,
  chunk,
  getStatusColor,
  getStatusBgColor,
  getQueryParam,
  setQueryParam,
  isMobile,
  isLowEndDevice,
  prefersReducedMotion,
  prefersDarkMode,
  prefersHighContrast
};

export default utils;