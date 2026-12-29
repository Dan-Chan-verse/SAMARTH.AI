/**
 * Samarth AI - Landing Page View
 */

import { t, setLocale, getLocale, subscribe } from '../../i18n.js';
import { showToast } from '../../pwa.js';
import { validateEmail, validateRequired } from '../../utils.js';

// ---- SAMARTH 3D Matrix Background ----
class SamarthMatrix {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.nodes = [];
    this.connections = [];
    this.animationId = null;
    this.isRunning = false;
    this.paused = false;

    this.config = {
      nodeCount: 60,
      connectionDistance: 150,
      nodeSpeed: 0.3,
      nodeSize: { min: 1, max: 3 },
      colors: {
        primary: '#F97316',
        secondary: '#3A506B',
        tertiary: '#16A34A'
      }
    };

    this.init();
  }

  init() {
    this.resize();
    this.createNodes();
    window.addEventListener('resize', () => this.resize());

    // Respect reduced motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    mediaQuery.addEventListener('change', (e) => {
      this.paused = e.matches;
    });
    this.paused = mediaQuery.matches;

    // Pause on low-end devices
    if (navigator.hardwareConcurrency <= 2 || (navigator.deviceMemory && navigator.deviceMemory <= 4)) {
      this.config.nodeCount = 30;
      this.config.connectionDistance = 100;
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    this.width = rect.width;
    this.height = rect.height;
  }

  createNodes() {
    this.nodes = [];
    for (let i = 0; i < this.config.nodeCount; i++) {
      this.nodes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * this.config.nodeSpeed,
        vy: (Math.random() - 0.5) * this.config.nodeSpeed,
        size: Math.random() * (this.config.nodeSize.max - this.config.nodeSize.min) + this.config.nodeSize.min,
        color: [this.config.colors.primary, this.config.colors.secondary, this.config.colors.tertiary][
          Math.floor(Math.random() * 3)
        ],
        pulse: Math.random() * Math.PI * 2,
        pulseSpeed: 0.01 + Math.random() * 0.02
      });
    }
  }

  update() {
    if (this.paused) return;

    // Update node positions
    this.nodes.forEach(node => {
      node.x += node.vx;
      node.y += node.vy;
      node.pulse += node.pulseSpeed;

      // Wrap around edges
      if (node.x < 0) node.x = this.width;
      if (node.x > this.width) node.x = 0;
      if (node.y < 0) node.y = this.height;
      if (node.y > this.height) node.y = 0;
    });

    // Calculate connections
    this.connections = [];
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const dx = this.nodes[i].x - this.nodes[j].x;
        const dy = this.nodes[i].y - this.nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < this.config.connectionDistance) {
          this.connections.push({
            from: this.nodes[i],
            to: this.nodes[j],
            opacity: 1 - dist / this.config.connectionDistance
          });
        }
      }
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw connections
    this.connections.forEach(conn => {
      const gradient = this.ctx.createLinearGradient(
        conn.from.x, conn.from.y, conn.to.x, conn.to.y
      );
      gradient.addColorStop(0, conn.from.color);
      gradient.addColorStop(1, conn.to.color);

      this.ctx.beginPath();
      this.ctx.moveTo(conn.from.x, conn.from.y);
      this.ctx.lineTo(conn.to.x, conn.to.y);
      this.ctx.strokeStyle = gradient;
      this.ctx.globalAlpha = conn.opacity * 0.3;
      this.ctx.lineWidth = 1;
      this.ctx.stroke();
    });

    // Draw nodes
    this.nodes.forEach(node => {
      const pulseSize = node.size + Math.sin(node.pulse) * 0.5;

      this.ctx.beginPath();
      this.ctx.arc(node.x, node.y, pulseSize, 0, Math.PI * 2);
      this.ctx.fillStyle = node.color;
      this.ctx.globalAlpha = 0.8;
      this.ctx.fill();

      // Glow effect
      this.ctx.beginPath();
      this.ctx.arc(node.x, node.y, pulseSize * 3, 0, Math.PI * 2);
      const glow = this.ctx.createRadialGradient(
        node.x, node.y, 0,
        node.x, node.y, pulseSize * 3
      );
      glow.addColorStop(0, node.color + '40');
      glow.addColorStop(1, node.color + '00');
      this.ctx.fillStyle = glow;
      this.ctx.globalAlpha = 0.5;
      this.ctx.fill();
    });

    this.ctx.globalAlpha = 1;
  }

  animate() {
    this.update();
    this.draw();
    if (this.isRunning) {
      this.animationId = requestAnimationFrame(() => this.animate());
    }
  }

  start() {
    this.isRunning = true;
    this.animate();
  }

  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', () => this.resize());
  }
}

// ---- Landing Page Controller ----
class LandingPage {
  constructor() {
    this.matrix = null;
    this.faqOpen = new Set();
    this.init();
  }

  init() {
    this.initMatrix();
    this.initLanguageToggle();
    this.initThemeToggle();
    this.initFAQ();
    this.initPilotForm();
    this.initSmoothScroll();
    this.renderTranslations();
    subscribe(() => this.renderTranslations());
  }

  initMatrix() {
    const canvas = document.getElementById('samarth-matrix');
    if (canvas) {
      this.matrix = new SamarthMatrix(canvas);
      this.matrix.start();

      // Pause when not visible
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.matrix.start();
          } else {
            this.matrix.stop();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(canvas);
    }
  }

  initLanguageToggle() {
    const toggle = document.getElementById('lang-toggle');
    if (toggle) {
      // Set initial state
      toggle.checked = getLocale() === 'hi';

      toggle.addEventListener('change', () => {
        const newLocale = toggle.checked ? 'hi' : 'en';
        setLocale(newLocale);
        document.documentElement.dir = newLocale === 'hi' ? 'rtl' : 'ltr';
        document.documentElement.lang = newLocale;
      });
    }
  }

  initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      const savedTheme = localStorage.getItem('samarth_theme') || 'system';
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = savedTheme === 'dark' || (savedTheme === 'system' && prefersDark);

      document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
      toggle.checked = isDark;

      toggle.addEventListener('change', () => {
        const theme = toggle.checked ? 'dark' : 'light';
        document.documentElement.dataset.theme = theme;
        localStorage.setItem('samarth_theme', theme);
      });
    }
  }

  initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
      const trigger = item.querySelector('.faq-trigger');
      const content = item.querySelector('.faq-content');

      if (trigger && content) {
        trigger.addEventListener('click', () => {
          const isOpen = item.classList.contains('open');
          item.classList.toggle('open');
          trigger.setAttribute('aria-expanded', !isOpen);
          content.style.maxHeight = isOpen ? '0' : content.scrollHeight + 'px';
        });
      }
    });
  }

  initPilotForm() {
    const form = document.getElementById('pilot-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData(form);
        const data = {
          name: formData.get('name'),
          email: formData.get('email'),
          unit: formData.get('unit'),
          role: formData.get('role'),
          message: formData.get('message')
        };

        // Validate
        let valid = true;
        const errors = [];

        if (!validateRequired(data.name)) errors.push('Name is required');
        if (!validateEmail(data.email)) errors.push('Valid email is required');
        if (!validateRequired(data.unit)) errors.push('Unit is required');
        if (!validateRequired(data.role)) errors.push('Role is required');

        if (!valid) {
          showToast(errors.join(', '), 'error');
          return;
        }

        // Simulate submission
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner spinner-sm"></span> Submitting...';

        await new Promise(r => setTimeout(r, 1500));

        submitBtn.disabled = false;
        submitBtn.textContent = originalText;

        showToast(t('pilotSuccess'), 'success');
        form.reset();
      });
    }
  }

  initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (targetId === '#') return;

        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  renderTranslations() {
    const locale = getLocale();

    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translation = t(key);
      if (translation !== key) {
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
          el.placeholder = translation;
        } else {
          el.textContent = translation;
        }
      }
    });

    // Update elements with data-i18n-html for HTML content
    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const key = el.getAttribute('data-i18n-html');
      const translation = t(key);
      if (translation !== key) {
        el.innerHTML = translation;
      }
    });
  }

  destroy() {
    if (this.matrix) {
      this.matrix.destroy();
    }
  }
}

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.landingPage = new LandingPage();
});

// Export for manual initialization
export { LandingPage, SamarthMatrix };