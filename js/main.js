/**
 * Samarth AI - Main Entry Point
 * Initializes app, routing, theme, 3D SAMARTH Matrix background
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from './pwa.js';
import { getAuthorizedUser } from './supabase-client.js';

// Make available globally
window.showToast = showToast;

// ---- 3D SAMARTH Matrix Background (matching prototype exactly) ----
class SamarthMatrix3D {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 0;
        this.height = 0;
        this.word = "SAMARTH";
        this.gridNodes = [];
        this.shockwaves = [];
        this.mouse = { x: -1000, y: -1000, active: false };
        this.animationId = null;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.initGrid();

        // Mouse events
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
            this.mouse.active = true;
        });

        window.addEventListener('mouseleave', () => {
            this.mouse.active = false;
        });

        // Click shockwave
        window.addEventListener('click', (e) => {
            this.shockwaves.push({
                x: e.clientX,
                y: e.clientY,
                radius: 0,
                maxRadius: 280,
                intensity: 1.0
            });
        });

        this.animate();
    }

    resize() {
        this.width = this.canvas.width = window.innerWidth;
        this.height = this.canvas.height = window.innerHeight;
        this.initGrid();
    }

    initGrid() {
        this.gridNodes = [];
        const step = Math.min(this.width, this.height) > 768 ? 42 : 32;
        let letterIdx = 0;

        for (let y = 30; y < this.height; y += step) {
            for (let x = 20; x < this.width; x += step) {
                this.gridNodes.push({
                    baseX: x,
                    baseY: y,
                    x: x,
                    y: y,
                    z: 0,
                    char: this.word[letterIdx % this.word.length],
                    targetZ: 0
                });
                letterIdx++;
            }
        }
    }

    animate() {
        // Crisp dark background
        this.ctx.fillStyle = '#0B132B';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Update shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.radius += 9;
            sw.intensity -= 0.025;
            if (sw.intensity <= 0 || sw.radius > sw.maxRadius) {
                this.shockwaves.splice(i, 1);
            }
        }

        this.ctx.font = '600 13px Inter, sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        for (let node of this.gridNodes) {
            // Distance to cursor
            const dx = this.mouse.x - node.baseX;
            const dy = this.mouse.y - node.baseY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const maxDist = 180;

            let hoverZ = 0;
            let offsetX = 0;
            let offsetY = 0;

            if (this.mouse.active && dist < maxDist) {
                const factor = (1 - dist / maxDist);
                hoverZ = factor * 45;
                offsetX = -(dx / dist) * factor * 12;
                offsetY = -(dy / dist) * factor * 12;
            }

            // Check shockwaves
            for (let sw of this.shockwaves) {
                const swDx = node.baseX - sw.x;
                const swDy = node.baseY - sw.y;
                const swDist = Math.sqrt(swDx * swDx + swDy * swDy);
                const diff = Math.abs(swDist - sw.radius);
                if (diff < 35) {
                    const swFactor = (1 - diff / 35) * sw.intensity;
                    hoverZ += swFactor * 50;
                }
            }

            // Smooth lerp physics
            node.targetZ = hoverZ;
            node.z += (node.targetZ - node.z) * 0.15;
            node.x = node.baseX + offsetX;
            node.y = node.baseY + offsetY;

            // 3D Perspective Projection
            const scale = 1 + (node.z / 180);
            const alpha = Math.min(0.85, 0.15 + (node.z / 50) * 0.7);

            this.ctx.save();
            this.ctx.translate(node.x, node.y - node.z * 0.6);
            this.ctx.scale(scale, scale);

            // Color tinting: Slate gray base to Vibrant Saffron on elevation
            if (node.z > 8) {
                this.ctx.fillStyle = `rgba(249, 115, 22, ${alpha})`;
            } else {
                this.ctx.fillStyle = `rgba(100, 116, 139, ${alpha})`;
            }

            this.ctx.fillText(node.char, 0, 0);
            this.ctx.restore();
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
}

// Initialize 3D Matrix Background globally
let globalMatrix = null;

// ---- Theme Management ----
function initTheme() {
    // Default to dark mode (matching prototype)
    document.documentElement.classList.add('dark');

    const themeToggle = document.querySelector('[data-theme-toggle]');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.documentElement.classList.toggle('dark');
        });
    }
}

// ---- Language Management ----
function initLanguage() {
    const langToggles = document.querySelectorAll('[data-lang-toggle]');
    langToggles.forEach(btn => {
        btn.addEventListener('click', () => {
            langToggles.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
        });
    });
}

// ---- Mobile Sidebar ----
function toggleMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const btn = document.getElementById('mobile-menu-btn');

    if (sidebar && overlay) {
        const isHidden = sidebar.classList.toggle('hidden');
        overlay.classList.toggle('hidden', isHidden);

        if (btn) {
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fa-bars', isHidden);
                icon.classList.toggle('fa-xmark', !isHidden);
            }
        }
    }
}

// ---- Crisis Button ----
function initCrisisButton() {
    const crisisBtn = document.getElementById('crisis-button');
    const crisisDropdown = document.getElementById('crisis-dropdown');

    if (crisisBtn && crisisDropdown) {
        crisisBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = crisisDropdown.classList.toggle('hidden');
            crisisBtn.setAttribute('aria-expanded', !isOpen);
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!crisisDropdown.contains(e.target) && !crisisBtn.contains(e.target)) {
                crisisDropdown.classList.add('hidden');
                crisisBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }
}

window.toggleCrisisDropdown = function() {
    const crisisDropdown = document.getElementById('crisis-dropdown');
    const crisisBtn = document.getElementById('crisis-button');
    if (crisisDropdown && crisisBtn) {
        crisisDropdown.classList.add('hidden');
        crisisBtn.setAttribute('aria-expanded', 'false');
    }
};

// ---- Modal Management ----
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // Trap focus
        const focusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        focusable?.focus();

        // Store cleanup function
        modal._focusCleanup = trapFocus(modal);
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = '';
        if (modal._focusCleanup) {
            modal._focusCleanup();
        }
    }
}

function trapFocus(element) {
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

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(modal => {
            closeModal(modal.id);
        });
    }
});

// Close modal on overlay click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        closeModal(e.target.id);
    }
});

// ---- Tab Navigation ----
function initTabs() {
    // Sub-tabs (assessment view, medical, consults, toolkit, history)
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('aria-controls') || btn.dataset.filter;
            const container = btn.closest('.tabs, [role="tablist"]');

            if (container) {
                // Update buttons
                container.querySelectorAll('.tab-btn').forEach(b => {
                    b.classList.remove('active');
                    b.setAttribute('aria-selected', 'false');
                    // Reset styling for non-active
                    if (b.classList.contains('nav-btn')) {
                        b.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
                    } else {
                        b.className = 'tab-btn px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white transition-all';
                    }
                });
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                if (btn.classList.contains('nav-btn')) {
                    btn.className = 'nav-btn active w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200';
                } else {
                    btn.className = 'tab-btn active px-4 py-2 rounded-lg text-sm font-medium bg-saffron-500 text-white transition-all';
                }
            }

            // Show/hide panels
            document.querySelectorAll('.tab-panel').forEach(panel => {
                panel.classList.add('hidden');
            });
            const targetPanel = document.getElementById(tabId);
            if (targetPanel) {
                targetPanel.classList.remove('hidden');
            }
        });
    });
}

// ---- View Switching ----
function switchTab(viewName) {
    const views = ['dashboard', 'vitals', 'distress', 'assessments', 'medical', 'consults', 'toolkit', 'history', 'privacy', 'profile', 'cases', 'overview'];

    views.forEach(v => {
        const section = document.getElementById(`view-${v}`) || document.getElementById(`sec-${v}`);
        const btn = document.getElementById(`nav-${v}`);

        if (section) {
            section.classList.add('hidden');
        }
        if (btn) {
            btn.classList.remove('active');
            // Reset nav-btn styling
            if (btn.classList.contains('nav-btn')) {
                btn.className = 'nav-btn w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-700/40 hover:text-white transition-all duration-200';
            }
        }
    });

    // Show target view
    const targetSection = document.getElementById(`view-${viewName}`) || document.getElementById(`sec-${viewName}`);
    if (targetSection) {
        targetSection.classList.remove('hidden');
        targetSection.classList.add('animate-tab-entry');
    }

    // Update nav button
    const targetBtn = document.getElementById(`nav-${viewName}`);
    if (targetBtn) {
        targetBtn.classList.add('active');
        if (targetBtn.classList.contains('nav-btn')) {
            // Determine active color based on section
            let activeClass = 'nav-btn active w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200';
            if (['dashboard', 'vitals', 'distress'].includes(viewName)) {
                activeClass += ' bg-saffron-500/10 text-saffron-400 border border-saffron-500/30 shadow-sm';
            } else if (['assessments'].includes(viewName)) {
                activeClass += ' bg-emeraldCustom-500/10 text-emerald-400 border border-emeraldCustom-500/30 shadow-sm';
            } else if (['medical', 'consults'].includes(viewName)) {
                activeClass += ' bg-sky-500/10 text-sky-400 border border-sky-500/30 shadow-sm';
            } else if (['toolkit', 'history'].includes(viewName)) {
                activeClass += ' bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-sm';
            } else if (['privacy', 'profile'].includes(viewName)) {
                activeClass += ' bg-saffron-500/10 text-saffron-400 border border-saffron-500/30 shadow-sm';
            } else if (['cases'].includes(viewName)) {
                activeClass += ' bg-emeraldCustom-500/10 text-emerald-400 border border-emeraldCustom-500/30 shadow-sm';
            } else if (['overview'].includes(viewName)) {
                activeClass += ' bg-sky-500/10 text-sky-400 border border-sky-500/30 shadow-sm';
            }
            targetBtn.className = activeClass;
        }
    }

    // Update page title
    const titles = {
        'dashboard': 'Dashboard',
        'vitals': 'Daily Vitals',
        'distress': 'Distress Indicator',
        'assessments': 'Tests & Assessments',
        'medical': 'Medical Records',
        'consults': 'Specialist Consults',
        'toolkit': 'Resilience Toolkit',
        'history': 'History',
        'privacy': 'Privacy Centre',
        'profile': 'Profile',
        'cases': 'Counsellor Console',
        'overview': 'Unit Welfare Dashboard'
    };

    const titleEl = document.getElementById('page-title');
    const subtitleEl = document.getElementById('page-subtitle');
    if (titleEl) {
        const span = titleEl.querySelector('span');
        if (span) span.textContent = titles[viewName] || 'Dashboard';
    }
    if (subtitleEl) {
        const subtitles = {
            'dashboard': 'Confidential early distress detection • Opt-in only',
            'vitals': 'Continuous telemetry from Wearables via Health Connect',
            'distress': 'Early distress indicator • Transparent demo model',
            'assessments': 'Standardized screening protocols • Confidential, auto-saved drafts',
            'medical': 'Annual evaluations, blood work, lipid profiles',
            'consults': 'Confidential priority access for active personnel',
            'toolkit': 'Evidence-based tools for stress regulation and recovery',
            'history': 'Longitudinal view of all assessments, vitals, consults, and journal entries',
            'privacy': 'Your data, your control — consent, visibility, export, and deletion',
            'profile': 'Identity, service details, personal baselines, and safety contacts',
            'cases': 'Opt-in referred personnel only • Command never sees individual data',
            'overview': 'Anonymised aggregates only • Minimum cohort 10 • Command never sees individual data'
        };
        subtitleEl.textContent = subtitles[viewName] || 'Confidential early distress detection • Opt-in only';
    }

    // Close mobile sidebar
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && !sidebar.classList.contains('hidden')) {
        sidebar.classList.add('hidden');
        if (overlay) overlay.classList.add('hidden');
    }

    if (viewName === 'profile') {
        Promise.resolve(window.loadProfileView?.()).catch(error => {
            console.warn('Could not load the saved profile:', error);
            showToast('Could not load your profile', 'error');
        });
    } else {
        window.loadViewData?.(viewName);
    }
}

// ---- Initialize App ----
async function initApp() {
    const path = window.location.pathname;
    const isLoginPage = path.includes('login.html');
    const isProtectedPage = /(?:app|counsellor|unit-dashboard|privacy)\.html$/.test(path);

    if (isProtectedPage) {
        const access = await getAuthorizedUser();
        if (!access) {
            window.location.replace('login.html');
            return;
        }
        const rolePages = {
            'app.html': 'personnel',
            'counsellor.html': 'counsellor',
            'unit-dashboard.html': 'command'
        };
        const expectedRole = Object.entries(rolePages).find(([file]) => path.endsWith(file))?.[1];
        if (expectedRole && access.role !== expectedRole) {
            const destination = Object.entries(rolePages).find(([, role]) => role === access.role)?.[0] || 'login.html';
            window.location.replace(destination);
            return;
        }
    }

    if (path.includes('counsellor.html') || path.includes('unit-dashboard.html')) {
        await import('./profile.js');
    }

    // Initialize 3D Matrix Background
    const canvas = document.getElementById('samarth-3d-bg');
    if (canvas) {
        globalMatrix = new SamarthMatrix3D(canvas);
    }

    // Initialize core systems
    initTheme();
    initLanguage();
    initCrisisButton();
    initTabs();

    // Initialize view-specific controllers based on current page
    if (path.includes('app.html') || path.endsWith('/app')) {
        await import('./views/app.js?v=20261228-assessment-schedules');
    } else if (path.includes('counsellor.html')) {
        await import('./views/counsellor.js');
    } else if (path.includes('unit-dashboard.html')) {
        await import('./views/unit.js');
    } else if (path.includes('privacy.html')) {
        await import('./views/privacy.js');
    } else if (isLoginPage) {
        await import('./views/login.js');
    }

    if (['app.html', 'counsellor.html', 'unit-dashboard.html'].some(page => path.endsWith(page))) {
        await Promise.resolve(window.loadProfileView?.()).catch(error => {
            console.warn('Could not hydrate the saved profile:', error);
        });
    }

    console.log('[Samarth AI] App initialized');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Export for global access
window.switchTab = switchTab;
window.toggleMobileSidebar = toggleMobileSidebar;
window.openModal = openModal;
window.closeModal = closeModal;
window.showToast = showToast;
