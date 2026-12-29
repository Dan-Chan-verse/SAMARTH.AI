/**
 * Samarth AI - Login View
 * Matches the design system from samarth_final_prototype.html
 */

import { showToast } from '../pwa.js';
import { supabase, getAuthorizedUser } from '../supabase-client.js';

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

// ---- Login Controller ----
class LoginController {
    constructor() {
        this.matrix = null;
        this.selectedRole = null;
        this.init();
    }

    init() {
        this.initMatrix();
        this.initForm();
        this.initPasswordToggle();
        this.initRoleSelection();
        this.initForgotPassword();
        this.initResendConfirmation();
        this.initSignup();
    }

    initMatrix() {
        const canvas = document.getElementById('samarth-3d-bg');
        if (canvas) {
            this.matrix = new SamarthMatrix3D(canvas);
        }
    }

    initForm() {
        const form = document.getElementById('login-form');
        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');
        const loginBtn = document.getElementById('login-btn');
        const btnText = document.getElementById('btn-text');
        const btnLoading = document.getElementById('btn-loading');

        // Start each visit with blank credentials and prevent browser autofill
        // until the user actively focuses a field.
        usernameInput.value = '';
        passwordInput.value = '';
        window.addEventListener('pageshow', () => {
            usernameInput.value = '';
            passwordInput.value = '';
        });
        [usernameInput, passwordInput].forEach((input) => {
            input.addEventListener('focus', () => {
                if (input.readOnly) {
                    input.value = '';
                    input.readOnly = false;
                }
            }, { once: true });
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = usernameInput.value.trim();
            const password = passwordInput.value;

            // Clear previous errors
            this.clearErrors();

            // Validate
            let valid = true;

            if (!email) {
                this.showError('username-error', 'Email address is required');
                valid = false;
            }

            if (!password) {
                this.showError('password-error', 'Password is required');
                valid = false;
            }

            if (!valid) return;

            // Show loading state
            loginBtn.disabled = true;
            btnText.classList.add('hidden');
            btnLoading.classList.remove('hidden');

            try {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                const access = await getAuthorizedUser();
                if (!access) throw new Error('This account is not approved. Contact your administrator.');

                form.classList.add('hidden');
                const rolePanel = document.getElementById('role-selection');
                rolePanel.classList.remove('hidden');
                document.querySelectorAll('.role-option').forEach((option) => {
                    const allowed = option.dataset.role === access.role;
                    option.classList.toggle('hidden', !allowed);
                    option.setAttribute('aria-checked', allowed ? 'true' : 'false');
                    if (allowed) {
                        this.selectedRole = access.role;
                        option.classList.add('ring-2', 'ring-saffron-500/30');
                        option.querySelector('i.fa-circle-check')?.classList.remove('hidden');
                    }
                });
                document.getElementById('continue-btn').disabled = false;
                showToast(`Signed in as ${email}`, 'success');
                document.getElementById('continue-btn').focus();
            } catch (error) {
                await supabase.auth.signOut();
                const message = error.message?.includes('Invalid login credentials')
                    ? 'Email or password is incorrect.'
                    : (error.message || 'Unable to sign in. Please try again.');
                this.showError('password-error', message);
                document.getElementById('resend-confirmation').classList.toggle('hidden', !/not confirmed|email not confirmed/i.test(message));
                showToast(message, 'error');
            } finally {
                loginBtn.disabled = false;
                btnText.classList.remove('hidden');
                btnLoading.classList.add('hidden');
            }
        });
    }

    initPasswordToggle() {
        const toggle = document.getElementById('password-toggle');
        const passwordInput = document.getElementById('password');
        const eyeOpen = document.getElementById('eye-open');
        const eyeClosed = document.getElementById('eye-closed');

        toggle.addEventListener('click', () => {
            const isPassword = passwordInput.type === 'password';
            passwordInput.type = isPassword ? 'text' : 'password';
            eyeOpen.classList.toggle('hidden', isPassword);
            eyeClosed.classList.toggle('hidden', !isPassword);
            toggle.setAttribute('aria-pressed', isPassword);
        });
    }

    initRoleSelection() {
        const roleOptions = document.querySelectorAll('.role-option');
        const continueBtn = document.getElementById('continue-btn');

        roleOptions.forEach(option => {
            option.addEventListener('click', () => {
                // Update selection
                roleOptions.forEach(opt => {
                    opt.classList.remove('ring-2', 'ring-saffron-500/30');
                    opt.querySelector('i.fa-circle-check').classList.add('hidden');
                    opt.setAttribute('aria-checked', 'false');
                });

                option.classList.add('ring-2', 'ring-saffron-500/30');
                option.querySelector('i.fa-circle-check').classList.remove('hidden');
                option.setAttribute('aria-checked', 'true');

                this.selectedRole = option.dataset.role;
                continueBtn.disabled = false;
            });
        });

        continueBtn.addEventListener('click', () => {
            if (!this.selectedRole) return;

            // Navigate to appropriate view based on role
            const routes = {
                'personnel': 'app.html',
                'counsellor': 'counsellor.html',
                'command': 'unit-dashboard.html'
            };

            window.location.href = routes[this.selectedRole] || 'app.html';
        });
    }

    initForgotPassword() {
        document.getElementById('forgot-password').addEventListener('click', async (e) => {
            e.preventDefault();
            const email = document.getElementById('username').value.trim();
            if (!email) {
                this.showError('username-error', 'Enter your invited email address first');
                document.getElementById('username').focus();
                return;
            }
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/login.html`
            });
            if (error) {
                showToast(error.message, 'error');
                return;
            }
            showToast('If that account exists, a password reset email has been sent.', 'info');
        });
    }

    initResendConfirmation() {
        document.getElementById('resend-confirmation').addEventListener('click', async () => {
            const email = document.getElementById('username').value.trim();
            if (!email) {
                this.showError('username-error', 'Enter your email address first');
                return;
            }
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email,
                options: { emailRedirectTo: `${window.location.origin}/login.html` }
            });
            if (error) {
                showToast(error.message, 'error');
                return;
            }
            showToast('A new confirmation email was sent. Use the newest link.', 'success');
        });
    }

    initSignup() {
        const loginForm = document.getElementById('login-form');
        const signupEntry = document.getElementById('signup-entry');
        const signupForm = document.getElementById('signup-form');
        const pendingPanel = document.getElementById('signup-pending');
        const showLogin = () => {
            signupForm.classList.add('hidden');
            pendingPanel.classList.add('hidden');
            signupEntry.classList.remove('hidden');
            loginForm.classList.remove('hidden');
        };

        document.getElementById('show-signup').addEventListener('click', () => {
            loginForm.classList.add('hidden');
            signupEntry.classList.add('hidden');
            signupForm.classList.remove('hidden');
            document.getElementById('signup-email').focus();
        });
        document.getElementById('cancel-signup').addEventListener('click', showLogin);
        document.getElementById('signup-back-login').addEventListener('click', showLogin);
        signupForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const emailInput = document.getElementById('signup-email');
            const password = document.getElementById('signup-password').value;
            const confirmation = document.getElementById('signup-password-confirm').value;
            const emailError = document.getElementById('signup-email-error');
            const passwordError = document.getElementById('signup-password-error');
            emailError.classList.add('hidden');
            passwordError.classList.add('hidden');

            if (!emailInput.checkValidity()) {
                emailError.textContent = 'Enter a valid email address.';
                emailError.classList.remove('hidden');
                emailInput.focus();
                return;
            }
            if (password.length < 8 || password !== confirmation) {
                passwordError.textContent = password.length < 8
                    ? 'Choose a password with at least 8 characters.'
                    : 'The passwords do not match.';
                passwordError.classList.remove('hidden');
                return;
            }

            const submitButton = document.getElementById('signup-submit');
            submitButton.disabled = true;
            submitButton.textContent = 'Creating account...';
            try {
                const { data, error } = await supabase.auth.signUp({
                    email: emailInput.value.trim(),
                    password,
                    options: {
                        emailRedirectTo: `${window.location.origin}/login.html`,
                        data: { role: document.getElementById('signup-role').value }
                    }
                });
                if (error) throw error;
                if (data.session) {
                    const access = await getAuthorizedUser();
                    if (!access) throw new Error('Account created, but automatic Personnel access was not set up. Ask the administrator to run the updated Supabase setup SQL.');
                    window.location.replace('app.html');
                    return;
                }
                signupForm.classList.add('hidden');
                pendingPanel.classList.remove('hidden');
                showToast('Account created. Confirm your email to sign in.', 'success');
            } catch (error) {
                emailError.textContent = error.message || 'Account could not be created.';
                emailError.classList.remove('hidden');
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = 'Create account';
            }
        });
    }

    showError(elementId, message) {
        const el = document.getElementById(elementId);
        if (el) {
            el.textContent = message;
            el.classList.remove('hidden');
        }
    }

    clearErrors() {
        document.querySelectorAll('[id$="-error"]').forEach(el => {
            el.textContent = '';
            el.classList.add('hidden');
        });
        document.getElementById('resend-confirmation')?.classList.add('hidden');
    }
}

// Initialize on DOM ready
const initializeLogin = () => {
    window.loginController = new LoginController();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeLogin);
else initializeLogin();
