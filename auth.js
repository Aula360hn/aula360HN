/**
 * AuthService — Módulo de Registro, Autenticación, Verificación y Licencias (Aula 360 HN)
 * Diseñado mobile-first para Web + APK Android.
 * Soporta Firebase Auth + Cloud Firestore (Plan Spark $0) y Modo Local/Demo mientras se configura Firebase.
 */
(function (global) {
    'use strict';

    const STORAGE_KEY_SESSION = 'aula360_auth_session_v1';
    const STORAGE_KEY_USERS_LOCAL = 'aula360_local_accounts_v1';

    const AuthService = {
        CONFIG: {
            appName: 'Aula 360 HN',
            supportEmail: 'aula360.hn@gmail.com',
            supportWhatsapp: '50433398700',
            socialLinks: {
                facebook: 'https://www.facebook.com/profile.php?id=61596617130853',
                tiktok: 'https://www.tiktok.com/@aula360.hn',
                instagram: '',
                youtube: ''
            },
            trialDays: 14,
            maxTrialCourses: 1,
            maxTrialCenters: 1,
            ownerEmails: ['aula360.hn@gmail.com'],
            testingModeUnlimited: false,
            // Pega aquí tu configuración de Firebase Web App (Plan Spark $0) para activar Auth + Firestore en la nube:
            firebaseConfig: {
                apiKey: 'AIzaSyC2Luwj5sAdqCI8mwqyXY7pJ7gkwaYy-Hw',
                authDomain: 'aula-360-hn-fa572.firebaseapp.com',
                projectId: 'aula-360-hn-fa572',
                storageBucket: 'aula-360-hn-fa572.firebasestorage.app',
                messagingSenderId: '146827021171',
                appId: '1:146827021171:web:58e1f8793a63552be41306',
                measurementId: 'G-W4JR42EKRH'
            },
            // URL de Google Apps Script (/exec) vinculada a aula360.hn@gmail.com para recibir avisos y guardar registros en Sheets
            leadWebhookUrl: 'https://script.google.com/macros/s/AKfycbw7Iq6NwAUysWDthGTn1H1HXkDaAwwfAJGt1KSqJzDMrCIpRPvy7Y8Tum6kxJtrwA/exec',
            // Si es true, toda instalación nueva (sin sesión ni cursos previos) arranca automáticamente en Registro
            requireAuthOnFreshInstall: true,
            // Planes mostrados en el módulo visible "Hazte Pro" (puedes ajustar precios y etiquetas aquí)
            plans: [
                { id: 'mensual', name: 'Mensual', price: 'L 120', period: '/ mes', badge: '', note: 'Flexible mes a mes' },
                { id: 'trimestral', name: 'Trimestral', price: 'L 300', period: '/ 3 meses', badge: 'Ahorra 17%', note: 'Ideal para un parcial o trimestre' },
                { id: 'anual', name: 'Anual', price: 'L 990', period: '/ año', badge: 'Más popular', note: 'Equivale a L 82.50 al mes' },
                { id: 'vitalicio', name: 'Para siempre', price: 'L 1,990', period: 'pago único', badge: 'Mejor valor', note: 'Acceso permanente sin renovaciones' }
            ]
        },

        _state: {
            mode: 'register', // 'register' | 'login' | 'verify' | 'reset'
            user: null,
            firebaseReady: false,
            locked: false,
            selectedPlanId: 'anual'
        },

        isFirebaseConfigured() {
            const fc = this.CONFIG.firebaseConfig || {};
            return Boolean(fc.apiKey && fc.projectId && fc.authDomain);
        },

        init() {
            this._installSmartKeyboards();
            this._loadSession();
            // Detectar regreso desde enlace de verificación en URL: nunca confiar a ciegas en el parámetro;
            // se marca para revalidar directamente contra el servidor de Firebase Auth (user.reload()).
            try {
                const params = new URLSearchParams(global.location.search || '');
                if (params.get('verified') === '1' || params.get('mode') === 'verifyEmail') {
                    this._pendingVerifyRecheck = true;
                }
            } catch (_) {}

            if (this.isFirebaseConfigured()) {
                const startFb = () => {
                    if (typeof global.requestIdleCallback === 'function') {
                        global.requestIdleCallback(() => this._initFirebaseSDK(), { timeout: 1500 });
                    } else {
                        setTimeout(() => this._initFirebaseSDK(), 150);
                    }
                };
                if (document.getElementById('gdhn-splash')?.style.display === 'none') {
                    startFb();
                } else {
                    global.addEventListener('a360:ready', startFb, { once: true });
                    setTimeout(startFb, 2500);
                }
            }

            // Ejecutar compuerta de inicio en cuanto la primera ruta termine de pintar (sin espera fija de 1.65s)
            let gateChecked = false;
            const runGate = () => {
                if (gateChecked) return;
                gateChecked = true;
                this.checkStartupGate();
            };
            global.addEventListener('a360:ready', () => setTimeout(runGate, 40), { once: true });
            setTimeout(runGate, 900);
        },

        checkStartupGate() {
            if (!this.CONFIG.requireAuthOnFreshInstall) return;
            const u = this.getCurrentUser();
            const hasCourses = Boolean(global.Store && Store.data && Array.isArray(Store.data.cursos) && Store.data.cursos.length > 0);
            const onboardingDone = localStorage.getItem('aula360_onboarding_completed') === 'true';

            if (!u) {
                if (!hasCourses && !onboardingDone) {
                    this.openAuthModal('register', { locked: true });
                }
                return;
            }
            if (!u.emailVerified) {
                this.openAuthModal('verify', { locked: true });
                return;
            }
            if (!u.onboardingCompleted && !hasCourses && !onboardingDone && global.Views && Views.Onboarding) {
                Views.Onboarding.start(1);
            }
        },

        _initFirebaseSDK() {
            // Carga perezosa de Firebase Compat SDK si hay credenciales configuradas
            if (global.firebase && global.firebase.apps && global.firebase.apps.length > 0) {
                this._state.firebaseReady = true;
                this._bindFirebaseAuthListener();
                return;
            }
            const loadScript = (src) => new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.async = true;
                s.onload = resolve;
                s.onerror = reject;
                document.head.appendChild(s);
            });
            loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js')
                .then(() => loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js'))
                .then(() => loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'))
                .then(() => {
                    if (!global.firebase.apps.length) {
                        global.firebase.initializeApp(this.CONFIG.firebaseConfig);
                    }
                    this._state.firebaseReady = true;
                    this._bindFirebaseAuthListener();
                })
                .catch(() => {
                    // Sin conexión: continúa con la sesión en caché local (tolerancia offline)
                    this._state.firebaseReady = false;
                });
        },

        _bindFirebaseAuthListener() {
            if (!global.firebase || !global.firebase.auth) return;
            global.firebase.auth().getRedirectResult().catch(() => {});
            global.firebase.auth().onAuthStateChanged(async (fbUser) => {
                if (!fbUser) return;
                const existing = this._state.user || {};
                const synced = {
                    uid: fbUser.uid,
                    name: fbUser.displayName || existing.name || 'Docente',
                    email: fbUser.email || existing.email || '',
                    emailVerified: Boolean(fbUser.emailVerified),
                    provider: (fbUser.providerData && fbUser.providerData[0] && fbUser.providerData[0].providerId) || 'password',
                    plan: existing.plan || 'trial',
                    trialStartedAt: existing.trialStartedAt || new Date().toISOString(),
                    trialEndsAt: existing.trialEndsAt || this._addDaysIso(this.CONFIG.trialDays),
                    onboardingCompleted: Boolean(existing.onboardingCompleted || localStorage.getItem('aula360_onboarding_completed') === 'true'),
                    lastValidatedAt: new Date().toISOString()
                };
                // Intentar sincronizar licencia desde Firestore si existe
                if (global.firebase.firestore) {
                    try {
                        const docRef = global.firebase.firestore().collection('teachers').doc(fbUser.uid);
                        const snap = await docRef.get();
                        if (snap.exists) {
                            const data = snap.data() || {};
                            synced.plan = data.plan || synced.plan;
                            synced.trialStartedAt = data.trialStartedAt || synced.trialStartedAt;
                            synced.trialEndsAt = data.trialEndsAt || synced.trialEndsAt;
                            synced.proExpiresAt = data.proExpiresAt || null;
                            synced.onboardingCompleted = Boolean(data.onboardingCompleted || synced.onboardingCompleted);
                            if (data.name) synced.name = data.name;
                        } else {
                            await docRef.set(synced, { merge: true });
                        }
                    } catch (_) {}
                }
                this._saveSession(synced);
            });
        },

        _addDaysIso(days) {
            const d = new Date();
            d.setDate(d.getDate() + Number(days || 14));
            return d.toISOString();
        },

        _loadSession() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY_SESSION);
                if (raw) {
                    this._state.user = JSON.parse(raw);
                }
            } catch (_) {
                this._state.user = null;
            }
        },

        _saveSession(user) {
            this._state.user = user;
            try {
                if (user) {
                    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
                } else {
                    localStorage.removeItem(STORAGE_KEY_SESSION);
                }
            } catch (_) {}
        },

        getCurrentUser() {
            if (!this._state.user) this._loadSession();
            return this._state.user;
        },

        _buildTierTheme(tier) {
            const map = {
                trial: { tier: 'trial', crownColor: '#64748b', crownHeroColor: '#cbd5e1', badgeBg: '#f1f5f9', badgeBorder: '#cbd5e1', badgeColor: '#475569' },
                mensual: { tier: 'mensual', crownColor: '#0284c7', crownHeroColor: '#7dd3fc', badgeBg: '#e0f2fe', badgeBorder: '#7dd3fc', badgeColor: '#0369a1' },
                trimestral: { tier: 'trimestral', crownColor: '#4f46e5', crownHeroColor: '#c7d2fe', badgeBg: '#eef2ff', badgeBorder: '#a5b4fc', badgeColor: '#4338ca' },
                anual: { tier: 'anual', crownColor: '#059669', crownHeroColor: '#6ee7b7', badgeBg: '#ecfdf5', badgeBorder: '#6ee7b7', badgeColor: '#047857' },
                vitalicio: { tier: 'vitalicio', crownColor: '#d97706', crownHeroColor: '#fde047', badgeBg: '#fef3c7', badgeBorder: '#fcd34d', badgeColor: '#92400e' }
            };
            return map[tier] || map.trial;
        },

        getLicenseStatus() {
            const u = this.getCurrentUser();
            const owners = (this.CONFIG.ownerEmails || []).map(e => String(e || '').trim().toLowerCase());
            const uEmail = String((u && u.email) || (global.Store && Store.data && Store.data.perfilDocente && Store.data.perfilDocente.correo) || '').trim().toLowerCase();
            const isOwner = Boolean(uEmail && owners.includes(uEmail));
            if (isOwner || this.CONFIG.testingModeUnlimited) {
                return Object.assign({
                    authenticated: Boolean(u),
                    plan: 'pro',
                    isPro: true,
                    isTrialActive: false,
                    daysLeft: 9999,
                    canExportClean: true,
                    maxCourses: 999,
                    maxCenters: 999,
                    label: isOwner ? 'Plan Pro Vitalicio' : 'Plan Pro (Modo Pruebas)'
                }, this._buildTierTheme('vitalicio'));
            }
            if (!u) {
                return Object.assign({
                    authenticated: false,
                    plan: 'guest',
                    isPro: false,
                    isTrialActive: true,
                    daysLeft: this.CONFIG.trialDays,
                    canExportClean: false,
                    maxCourses: this.CONFIG.maxTrialCourses,
                    maxCenters: this.CONFIG.maxTrialCenters,
                    label: 'Sin cuenta vinculada'
                }, this._buildTierTheme('trial'));
            }
            const now = Date.now();
            if (u.plan === 'suspended') {
                return Object.assign({
                    authenticated: true,
                    plan: 'suspended',
                    isPro: false,
                    isTrialActive: false,
                    isSuspended: true,
                    daysLeft: 0,
                    canExportClean: false,
                    maxCourses: 0,
                    maxCenters: 0,
                    label: 'Cuenta Suspendida'
                }, this._buildTierTheme('trial'));
            }
            if (u.plan === 'pro') {
                const expMs = u.proExpiresAt ? new Date(u.proExpiresAt).getTime() : null;
                const active = !expMs || expMs > now;
                if (active) {
                    const daysLeft = expMs ? Math.max(0, Math.ceil((expMs - now) / 86400000)) : 9999;
                    const rawHint = String(u.planTier || u.planType || u.proPlan || '').toLowerCase();
                    let tier = 'vitalicio';
                    let tierLabel = 'Plan Pro Vitalicio';
                    if (rawHint.includes('mensual') || rawHint.includes('1_mes') || rawHint.includes('1 mes')) {
                        tier = 'mensual'; tierLabel = 'Plan Pro · 1 Mes';
                    } else if (rawHint.includes('trimestral') || rawHint.includes('3_mes') || rawHint.includes('3 mes')) {
                        tier = 'trimestral'; tierLabel = 'Plan Pro · 3 Meses';
                    } else if (rawHint.includes('anual') || rawHint.includes('1_anio') || rawHint.includes('año')) {
                        tier = 'anual'; tierLabel = 'Plan Pro · 1 Año';
                    } else if (rawHint.includes('vitalicio') || !expMs || daysLeft > 730) {
                        tier = 'vitalicio'; tierLabel = 'Plan Pro Vitalicio';
                    } else if (daysLeft <= 45) {
                        tier = 'mensual'; tierLabel = 'Plan Pro · 1 Mes';
                    } else if (daysLeft <= 120) {
                        tier = 'trimestral'; tierLabel = 'Plan Pro · 3 Meses';
                    } else {
                        tier = 'anual'; tierLabel = 'Plan Pro · 1 Año';
                    }
                    return Object.assign({
                        authenticated: true,
                        plan: 'pro',
                        isPro: true,
                        isTrialActive: false,
                        daysLeft: daysLeft,
                        canExportClean: true,
                        maxCourses: 999,
                        maxCenters: 999,
                        label: tierLabel
                    }, this._buildTierTheme(tier));
                }
            }
            const trialEndMs = u.trialEndsAt ? new Date(u.trialEndsAt).getTime() : (now + this.CONFIG.trialDays * 86400000);
            const diffDays = Math.ceil((trialEndMs - now) / 86400000);
            const isTrialActive = diffDays > 0;
            return Object.assign({
                authenticated: true,
                plan: isTrialActive ? 'trial' : 'expired',
                isPro: false,
                isTrialActive,
                daysLeft: Math.max(0, diffDays),
                canExportClean: false,
                maxCourses: isTrialActive ? this.CONFIG.maxTrialCourses : 1,
                maxCenters: this.CONFIG.maxTrialCenters,
                label: isTrialActive ? `Prueba Gratis (${diffDays} días)` : 'Prueba Finalizada (Modo Lectura)'
            }, this._buildTierTheme('trial'));
        },

        validatePassword(pwd) {
            const p = String(pwd || '');
            return {
                minLen: p.length >= 8,
                hasUpper: /[A-ZÁÉÍÓÚÑ]/.test(p),
                hasLower: /[a-záéíóúñ]/.test(p),
                hasNumber: /\d/.test(p),
                get valid() {
                    return this.minLen && this.hasUpper && this.hasLower && this.hasNumber;
                }
            };
        },

        async checkLeakedPassword(pwd) {
            const p = String(pwd || '');
            const common = new Set([
                'password1', 'password123', 'qwerty123', 'qwerty1234', '12345678', '123456789',
                '1234567890', 'admin123', 'admin1234', 'welcome1', 'abc12345', 'letmein1',
                'iloveyou1', 'honduras1', 'honduras123', 'docente1', 'docente123', 'aula3601', 'aula360123'
            ]);
            if (common.has(p.toLowerCase())) {
                return { leaked: true, reason: 'common' };
            }
            // Consulta anónima k-Anonymity (solo envía los primeros 5 caracteres del hash SHA-1, jamás la contraseña)
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                return { leaked: false };
            }
            try {
                let sha1Hex = '';
                if (global.crypto && global.crypto.subtle && typeof TextEncoder !== 'undefined') {
                    const buf = await global.crypto.subtle.digest('SHA-1', new TextEncoder().encode(p));
                    sha1Hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
                } else if (global.CryptoJS && global.CryptoJS.SHA1) {
                    sha1Hex = global.CryptoJS.SHA1(p).toString().toUpperCase();
                }
                if (sha1Hex.length !== 40 || typeof fetch !== 'function') return { leaked: false };

                const prefix = sha1Hex.slice(0, 5);
                const suffix = sha1Hex.slice(5);
                const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
                const resp = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
                    method: 'GET',
                    headers: { 'Add-Padding': 'true' },
                    signal: ctrl ? ctrl.signal : undefined
                });
                if (timer) clearTimeout(timer);
                if (!resp.ok) return { leaked: false };
                const text = await resp.text();
                const lines = text.split(/\r?\n/);
                for (let i = 0; i < lines.length; i++) {
                    const parts = lines[i].split(':');
                    if (parts[0] && parts[0].trim().toUpperCase() === suffix && parseInt(parts[1] || '0', 10) > 0) {
                        return { leaked: true, count: parseInt(parts[1], 10) };
                    }
                }
            } catch (_) {
                // Sin conexión o timeout: no bloquear al docente offline
            }
            return { leaked: false };
        },

        _getLoginRateLimitMap() {
            try { return JSON.parse(localStorage.getItem('aula360_login_rl_v1') || '{}'); } catch (_) { return {}; }
        },

        _saveLoginRateLimitMap(map) {
            try { localStorage.setItem('aula360_login_rl_v1', JSON.stringify(map || {})); } catch (_) {}
        },

        _checkLoginRateLimit(email) {
            const key = String(email || '').trim().toLowerCase() || '_global';
            const map = this._getLoginRateLimitMap();
            const rec = map[key];
            if (!rec) return { blocked: false };
            const now = Date.now();
            if (rec.lockedUntil && now < rec.lockedUntil) {
                const secs = Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000));
                return { blocked: true, seconds: secs };
            }
            return { blocked: false };
        },

        _recordLoginFailure(email) {
            const key = String(email || '').trim().toLowerCase() || '_global';
            const map = this._getLoginRateLimitMap();
            const now = Date.now();
            const windowMs = 15 * 60 * 1000;
            const prev = map[key] || { count: 0, firstAt: now, lockouts: 0, lockedUntil: 0 };
            if ((now - (prev.firstAt || 0)) > windowMs) {
                prev.count = 0;
                prev.firstAt = now;
            }
            prev.count += 1;
            if (prev.count >= 5) {
                prev.lockouts = (prev.lockouts || 0) + 1;
                const penaltyMs = prev.lockouts >= 2 ? 180000 : 60000;
                prev.lockedUntil = now + penaltyMs;
                prev.count = 0;
                prev.firstAt = now;
            }
            map[key] = prev;
            this._saveLoginRateLimitMap(map);
        },

        _clearLoginFailures(email) {
            const key = String(email || '').trim().toLowerCase() || '_global';
            const map = this._getLoginRateLimitMap();
            if (map[key]) {
                delete map[key];
                this._saveLoginRateLimitMap(map);
            }
        },

        _getEmailActionSettings() {
            const proto = (global.location && global.location.protocol) || '';
            if (proto === 'http:' || proto === 'https:') {
                return {
                    url: `${global.location.origin}${global.location.pathname}?verified=1`,
                    handleCodeInApp: false
                };
            }
            return undefined;
        },

        async registerWithEmail({ firstName, lastName, email, password, acceptedTerms }) {
            const fullName = `${(firstName || '').trim()} ${(lastName || '').trim()}`.trim();
            const cleanEmail = (email || '').trim().toLowerCase();
            if (!fullName) return { ok: false, error: 'Ingresa tu nombre y apellido.' };
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: 'Ingresa un correo electrónico válido.' };
            const pwdCheck = this.validatePassword(password);
            if (!pwdCheck.valid) return { ok: false, error: 'La contraseña debe tener mínimo 8 caracteres, 1 mayúscula, 1 minúscula y 1 número.' };
            const leakedCheck = await this.checkLeakedPassword(password);
            if (leakedCheck.leaked) {
                return { ok: false, error: 'Esta contraseña aparece en filtraciones públicas de internet o es demasiado común. Elige una más segura.' };
            }
            if (!acceptedTerms) return { ok: false, error: 'Debes aceptar los términos y condiciones.' };

            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                try {
                    const cred = await global.firebase.auth().createUserWithEmailAndPassword(cleanEmail, password);
                    if (cred.user) {
                        await cred.user.updateProfile({ displayName: fullName });
                        const actionSettings = this._getEmailActionSettings();
                        await cred.user.sendEmailVerification(actionSettings);
                        const userObj = {
                            uid: cred.user.uid,
                            name: fullName,
                            email: cleanEmail,
                            emailVerified: false,
                            provider: 'password',
                            plan: 'trial',
                            trialStartedAt: new Date().toISOString(),
                            trialEndsAt: this._addDaysIso(this.CONFIG.trialDays),
                            onboardingCompleted: false
                        };
                        this._saveSession(userObj);
                        this._notifyLeadRegistration(userObj);
                        return { ok: true, needsVerification: true, user: userObj };
                    }
                } catch (err) {
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }

            // Modo Local / Pre-configuración Firebase
            const accounts = this._getLocalAccounts();
            if (accounts.some(a => a.email === cleanEmail)) {
                return { ok: false, error: 'Este correo ya está registrado. Inicia sesión.' };
            }
            const userObj = {
                uid: 'local_' + Date.now(),
                name: fullName,
                email: cleanEmail,
                passwordHash: this._hashPasswordSecure(password),
                emailVerified: false,
                provider: 'password',
                plan: 'trial',
                trialStartedAt: new Date().toISOString(),
                trialEndsAt: this._addDaysIso(this.CONFIG.trialDays),
                onboardingCompleted: false
            };
            accounts.push(userObj);
            this._saveLocalAccounts(accounts);
            this._saveSession(userObj);
            this._notifyLeadRegistration(userObj);
            return { ok: true, needsVerification: true, user: userObj, localMode: true };
        },

        async loginWithEmail({ email, password }) {
            const cleanEmail = (email || '').trim().toLowerCase();
            if (!cleanEmail || !password) return { ok: false, error: 'Completa correo y contraseña.' };
            const rl = this._checkLoginRateLimit(cleanEmail);
            if (rl.blocked) {
                return { ok: false, error: `Demasiados intentos fallidos. Espera ${rl.seconds} segundos antes de volver a intentar.` };
            }

            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                try {
                    const cred = await global.firebase.auth().signInWithEmailAndPassword(cleanEmail, password);
                    this._clearLoginFailures(cleanEmail);
                    const fbUser = cred.user;
                    const prev = (this._state.user && this._state.user.uid === fbUser.uid) ? this._state.user : null;
                    const userObj = {
                        uid: fbUser.uid,
                        name: fbUser.displayName || (prev && prev.name) || 'Docente',
                        email: fbUser.email,
                        emailVerified: Boolean(fbUser.emailVerified),
                        provider: 'password',
                        plan: (prev && prev.plan) || 'trial',
                        trialStartedAt: (prev && prev.trialStartedAt) || new Date().toISOString(),
                        trialEndsAt: (prev && prev.trialEndsAt) || this._addDaysIso(this.CONFIG.trialDays),
                        proExpiresAt: (prev && prev.proExpiresAt) || null,
                        onboardingCompleted: localStorage.getItem('aula360_onboarding_completed') === 'true'
                    };
                    this._saveSession(userObj);
                    return { ok: true, needsVerification: !fbUser.emailVerified, user: userObj };
                } catch (err) {
                    this._recordLoginFailure(cleanEmail);
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }

            const accounts = this._getLocalAccounts();
            const found = accounts.find(a => a.email === cleanEmail && this._verifyPasswordSecure(password, a.passwordHash));
            if (!found) {
                this._recordLoginFailure(cleanEmail);
                return { ok: false, error: 'Correo o contraseña incorrectos.' };
            }
            this._clearLoginFailures(cleanEmail);
            // Actualizar automáticamente hashes locales antiguos a PBKDF2 con salt
            if (found.passwordHash && !String(found.passwordHash).startsWith('pbkdf2$')) {
                found.passwordHash = this._hashPasswordSecure(password);
                this._saveLocalAccounts(accounts);
            }
            this._saveSession(found);
            return { ok: true, needsVerification: !found.emailVerified, user: found, localMode: true };
        },

        async loginWithGoogle() {
            const isNative = Boolean(global.Capacitor && typeof global.Capacitor.isNativePlatform === 'function' && global.Capacitor.isNativePlatform());
            const nativePlugin = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.FirebaseAuthentication;

            if (isNative && nativePlugin && typeof nativePlugin.signInWithGoogle === 'function') {
                try {
                    const result = await nativePlugin.signInWithGoogle();
                    const nativeUser = result && result.user;
                    const idToken = result && result.credential && result.credential.idToken;

                    // Sincronizar también la sesión con Firebase JS SDK (para Firestore)
                    if (idToken && this._state.firebaseReady && global.firebase && global.firebase.auth) {
                        try {
                            const fbCred = global.firebase.auth.GoogleAuthProvider.credential(idToken);
                            await global.firebase.auth().signInWithCredential(fbCred);
                        } catch (syncErr) {
                            console.warn('[AuthService] Aviso sincronizando credencial Google con Firebase Web:', syncErr);
                        }
                    }

                    const fbUser = (global.firebase && global.firebase.auth && global.firebase.auth().currentUser) || null;
                    const uid = (fbUser && fbUser.uid) || (nativeUser && nativeUser.uid) || ('google_' + Date.now());
                    const email = (fbUser && fbUser.email) || (nativeUser && nativeUser.email) || '';
                    const name = (fbUser && fbUser.displayName) || (nativeUser && nativeUser.displayName) || 'Docente';

                    if (!email && !nativeUser && !fbUser) {
                        return { ok: false, error: 'No se pudo obtener la cuenta de Google. Intenta nuevamente.' };
                    }

                    const userObj = {
                        uid,
                        name,
                        email,
                        emailVerified: true,
                        provider: 'google.com',
                        plan: 'trial',
                        trialStartedAt: new Date().toISOString(),
                        trialEndsAt: this._addDaysIso(this.CONFIG.trialDays),
                        onboardingCompleted: localStorage.getItem('aula360_onboarding_completed') === 'true'
                    };
                    this._saveSession(userObj);
                    this._notifyLeadRegistration(userObj);
                    return { ok: true, needsVerification: false, user: userObj };
                } catch (err) {
                    const msg = String((err && (err.message || err.code)) || '');
                    if (/cancel/i.test(msg) || /12501/.test(msg)) {
                        return { ok: false, error: 'Inicio de sesión con Google cancelado.' };
                    }
                    if (/10:|DEVELOPER_ERROR|12500|default_web_client_id|google-services/i.test(msg)) {
                        return { ok: false, error: 'Falta registrar la huella SHA-1 o el archivo google-services.json en Firebase Console para esta APK.' };
                    }
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }

            if (global.location && global.location.protocol === 'file:') {
                return {
                    ok: false,
                    error: 'El inicio con Google requiere abrir la app en servidor web (http://localhost o dominio web), no como archivo local file://. Aquí puedes probar el registro con Correo y Contraseña.'
                };
            }
            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                try {
                    const provider = new global.firebase.auth.GoogleAuthProvider();
                    provider.setCustomParameters({ prompt: 'select_account' });
                    const isStandaloneIOS = Boolean(global.navigator && global.navigator.standalone === true);
                    if (isStandaloneIOS) {
                        await global.firebase.auth().signInWithRedirect(provider);
                        return { ok: true, redirecting: true };
                    }
                    let cred;
                    try {
                        cred = await global.firebase.auth().signInWithPopup(provider);
                    } catch (popupErr) {
                        const pCode = (popupErr && popupErr.code) || '';
                        if (pCode === 'auth/popup-blocked' || pCode === 'auth/operation-not-supported-in-this-environment' || pCode === 'auth/cancelled-popup-request') {
                            await global.firebase.auth().signInWithRedirect(provider);
                            return { ok: true, redirecting: true };
                        }
                        throw popupErr;
                    }
                    const fbUser = cred.user;
                    const prev = (this._state.user && this._state.user.uid === fbUser.uid) ? this._state.user : null;
                    const userObj = {
                        uid: fbUser.uid,
                        name: fbUser.displayName || (prev && prev.name) || 'Docente',
                        email: fbUser.email,
                        emailVerified: true,
                        provider: 'google.com',
                        plan: (prev && prev.plan) || 'trial',
                        trialStartedAt: (prev && prev.trialStartedAt) || new Date().toISOString(),
                        trialEndsAt: (prev && prev.trialEndsAt) || this._addDaysIso(this.CONFIG.trialDays),
                        proExpiresAt: (prev && prev.proExpiresAt) || null,
                        onboardingCompleted: localStorage.getItem('aula360_onboarding_completed') === 'true'
                    };
                    this._saveSession(userObj);
                    this._notifyLeadRegistration(userObj);
                    return { ok: true, needsVerification: false, user: userObj };
                } catch (err) {
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }
            return {
                ok: false,
                error: 'Para activar "Continuar con Google" en producción, pega tus credenciales de Firebase Plan Spark ($0) en auth.js. Por ahora puedes probar creando cuenta con correo.'
            };
        },

        async confirmVerificationAndContinue() {
            const u = this.getCurrentUser();
            if (!u) return { ok: false, error: 'No hay sesión activa.' };

            if (this._state.firebaseReady && global.firebase && global.firebase.auth && global.firebase.auth().currentUser) {
                try {
                    await global.firebase.auth().currentUser.reload();
                    const verified = global.firebase.auth().currentUser.emailVerified;
                    if (!verified) {
                        return { ok: false, error: 'Tu correo aún aparece sin confirmar. Abre el enlace que enviamos a ' + u.email + ' y vuelve a tocar este botón.' };
                    }
                    u.emailVerified = true;
                    this._saveSession(u);
                } catch (err) {
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            } else {
                // Modo local de prueba: marca como verificado para probar el flujo hacia Onboarding
                u.emailVerified = true;
                const accounts = this._getLocalAccounts().map(a => a.email === u.email ? { ...a, emailVerified: true } : a);
                this._saveLocalAccounts(accounts);
                this._saveSession(u);
            }

            this._state.locked = false;
            if (global.UI && UI.closeModal) UI.closeModal();
            if (!u.onboardingCompleted && global.Views && Views.Onboarding) {
                Views.Onboarding.start(1);
            } else if (global.Router) {
                Router.navigate('panel');
            }
            return { ok: true, user: u };
        },

        async resendVerificationEmail() {
            if (this._state.firebaseReady && global.firebase && global.firebase.auth && global.firebase.auth().currentUser) {
                try {
                    await global.firebase.auth().currentUser.sendEmailVerification(this._getEmailActionSettings());
                    return { ok: true };
                } catch (err) {
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }
            return { ok: true, localMode: true };
        },

        async completeOnboarding(onboardingData) {
            const u = this.getCurrentUser();
            if (!u) return;
            u.onboardingCompleted = true;
            u.name = (onboardingData && onboardingData.docente && onboardingData.docente.nombre) || u.name;
            u.centroSace = (onboardingData && onboardingData.centro && onboardingData.centro.codigoCentro) || '';
            u.centroNombre = (onboardingData && onboardingData.centro && onboardingData.centro.nombre) || '';
            u.tipoDocente = (onboardingData && onboardingData.tipoDocente) || 'especialidad';
            this._saveSession(u);

            if (this._state.firebaseReady && global.firebase && global.firebase.firestore) {
                try {
                    await global.firebase.firestore().collection('teachers').doc(u.uid).set({
                        ...u,
                        onboardingCompleted: true,
                        updatedAt: new Date().toISOString()
                    }, { merge: true });
                } catch (_) {}
            }
            this._notifyLeadRegistration({ ...u, event: 'onboarding_completed' });
        },

        logout() {
            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                try { global.firebase.auth().signOut(); } catch (_) {}
            }
            this._saveSession(null);
            if (global.UI && UI.toast) UI.toast('Sesión cerrada', 'info');
            this.openAuthModal('login');
        },

        async deleteAccount() {
            const u = this.getCurrentUser();
            if (!u) {
                if (global.UI && UI.toast) UI.toast('No hay una cuenta activa para eliminar.', 'info');
                return { ok: false };
            }

            let confirmed = false;
            if (global.Swal && typeof global.Swal.fire === 'function') {
                const res = await global.Swal.fire({
                    icon: 'warning',
                    title: '¿Eliminar tu cuenta?',
                    html: 'Esta acción eliminará permanentemente tu cuenta de <b>Aula 360 HN</b> y desvinculará tu sesión en este dispositivo. No se puede deshacer.',
                    showCancelButton: true,
                    confirmButtonText: 'Sí, eliminar mi cuenta',
                    cancelButtonText: 'Cancelar',
                    confirmButtonColor: '#dc2626',
                    reverseButtons: true
                });
                confirmed = Boolean(res && res.isConfirmed);
            } else {
                confirmed = global.confirm('¿Eliminar permanentemente tu cuenta de Aula 360 HN? Esta acción no se puede deshacer.');
            }
            if (!confirmed) return { ok: false, cancelled: true };

            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                const fbUser = global.firebase.auth().currentUser;
                if (fbUser) {
                    try {
                        if (global.firebase.firestore) {
                            await global.firebase.firestore().collection('users').doc(fbUser.uid).delete().catch(() => {});
                        }
                        await fbUser.delete();
                    } catch (err) {
                        const code = (err && err.code) || '';
                        if (code === 'auth/requires-recent-login') {
                            const msg = 'Por seguridad, cierra sesión e inicia sesión nuevamente antes de eliminar tu cuenta.';
                            if (global.UI && UI.toast) UI.toast(msg, 'warning');
                            return { ok: false, error: msg };
                        }
                        const msg = this._mapFirebaseError(err);
                        if (global.UI && UI.toast) UI.toast(msg, 'error');
                        return { ok: false, error: msg };
                    }
                }
            }

            try {
                const emailLower = (u.email || '').trim().toLowerCase();
                const remaining = this._getLocalAccounts().filter(a => a.uid !== u.uid && (a.email || '').trim().toLowerCase() !== emailLower);
                this._saveLocalAccounts(remaining);
            } catch (_) {}

            this._saveSession(null);
            if (global.UI && typeof UI.closeModal === 'function') UI.closeModal();
            if (global.UI && UI.toast) UI.toast('Tu cuenta fue eliminada permanentemente.', 'success');
            if (global.Router && typeof global.Router.navigate === 'function') {
                global.Router.navigate('home');
            }
            return { ok: true };
        },

        _notifyLeadRegistration(payload) {
            const url = (this.CONFIG.leadWebhookUrl || '').trim();
            if (!url) return;
            try {
                fetch(url, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        supportEmail: this.CONFIG.supportEmail,
                        timestamp: new Date().toISOString(),
                        uid: payload.uid,
                        name: payload.name,
                        email: payload.email,
                        provider: payload.provider,
                        plan: payload.plan,
                        centroSace: payload.centroSace || '',
                        centroNombre: payload.centroNombre || '',
                        tipoDocente: payload.tipoDocente || '',
                        event: payload.event || 'user_registered'
                    })
                }).catch(() => {});
            } catch (_) {}
        },

        _getLocalAccounts() {
            try { return JSON.parse(localStorage.getItem(STORAGE_KEY_USERS_LOCAL) || '[]'); } catch (_) { return []; }
        },

        _saveLocalAccounts(arr) {
            try { localStorage.setItem(STORAGE_KEY_USERS_LOCAL, JSON.stringify(arr || [])); } catch (_) {}
        },

        _simpleHash(str) {
            if (global.CryptoJS && global.CryptoJS.SHA256) {
                return global.CryptoJS.SHA256(String(str)).toString();
            }
            let h = 0;
            for (let i = 0; i < str.length; i++) {
                h = ((h << 5) - h) + str.charCodeAt(i);
                h |= 0;
            }
            return 'h_' + h;
        },

        _hashPasswordSecure(pwd, existingSalt = null) {
            const p = String(pwd || '');
            if (global.CryptoJS && global.CryptoJS.PBKDF2) {
                const salt = existingSalt || (global.CryptoJS.lib && global.CryptoJS.lib.WordArray
                    ? global.CryptoJS.lib.WordArray.random(16).toString()
                    : (Date.now().toString(36) + Math.random().toString(36).slice(2)));
                const derived = global.CryptoJS.PBKDF2(p, salt, { keySize: 8, iterations: 10000 }).toString();
                return `pbkdf2$${salt}$${derived}`;
            }
            return this._simpleHash(p);
        },

        _verifyPasswordSecure(pwd, storedHash) {
            if (!storedHash) return false;
            const s = String(storedHash);
            if (s.startsWith('pbkdf2$')) {
                const parts = s.split('$');
                if (parts.length !== 3) return false;
                return this._hashPasswordSecure(pwd, parts[1]) === s;
            }
            return this._simpleHash(pwd) === s;
        },

        _mapFirebaseError(err) {
            const code = (err && err.code) || '';
            const map = {
                'auth/email-already-in-use': 'Este correo ya está registrado. Prueba iniciar sesión.',
                'auth/invalid-email': 'El correo electrónico no es válido.',
                'auth/weak-password': 'La contraseña es muy débil (usa mínimo 8 caracteres).',
                'auth/user-not-found': 'No existe una cuenta con ese correo.',
                'auth/wrong-password': 'Contraseña incorrecta.',
                'auth/invalid-credential': 'Correo o contraseña incorrectos.',
                'auth/network-request-failed': 'Sin conexión a internet. Verifica tu red.',
                'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
                'auth/operation-not-allowed': 'El proveedor de Google no está habilitado en Firebase Console.',
                'auth/operation-not-supported-in-this-environment': 'Esta operación requiere el inicio de sesión nativo de Google en Android.'
            };
            return map[code] || (err && err.message) || 'Error de autenticación.';
        },

        // --- INTERFAZ MOBILE-FIRST DE REGISTRO / LOGIN / VERIFICACIÓN ---
        openAuthModal(mode = 'register', opts = null) {
            this._state.mode = mode;
            if (opts && typeof opts.locked === 'boolean') {
                this._state.locked = opts.locked;
            } else if (opts === null && !this._state.locked) {
                this._state.locked = false;
            }
            const user = this.getCurrentUser();
            if (user && !user.emailVerified && mode !== 'login' && mode !== 'register') {
                this._state.mode = 'verify';
            }
            this._renderAuthModal();
        },

        _setFeedback(msg, isError = true) {
            const box = document.getElementById('a360-auth-feedback');
            if (!box) return;
            if (!msg) {
                box.style.display = 'none';
                box.textContent = '';
                return;
            }
            box.style.display = 'block';
            box.style.background = isError ? '#fef2f2' : '#ecfdf5';
            box.style.color = isError ? '#b91c1c' : '#047857';
            box.style.borderColor = isError ? '#fecaca' : '#a7f3d0';
            box.textContent = msg;
        },

        _togglePwdVisibility(inputId, btn) {
            const inp = document.getElementById(inputId);
            if (!inp) return;
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            if (btn) {
                btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
                btn.setAttribute('title', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
                btn.innerHTML = show
                    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
                    : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
            }
        },

        _installSmartKeyboards() {
            if (this._smartKbInstalled || typeof document === 'undefined') return;
            this._smartKbInstalled = true;
            document.addEventListener('focusin', (ev) => {
                const el = ev && ev.target;
                if (!el || el.tagName !== 'INPUT') return;
                const type = (el.getAttribute('type') || 'text').toLowerCase();
                if (['checkbox', 'radio', 'file', 'submit', 'button', 'hidden', 'date', 'time', 'month', 'color', 'range'].includes(type)) return;
                if (el.getAttribute('inputmode')) return;
                const hint = `${el.id || ''} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.toLowerCase();
                if (type === 'email' || /correo|e-?mail/.test(hint)) {
                    el.setAttribute('inputmode', 'email');
                    if (!el.getAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'none');
                    if (!el.getAttribute('autocorrect')) el.setAttribute('autocorrect', 'off');
                    el.spellcheck = false;
                } else if (type === 'tel' || /tel[eé]fono|cel(ular)?|whats|m[oó]vil|phone/.test(hint)) {
                    el.setAttribute('inputmode', 'tel');
                } else if (type === 'number') {
                    const step = String(el.getAttribute('step') || '').toLowerCase();
                    const isDec = step === 'any' || step.includes('.') || /nota|punt|porcent|pct|calif|prom|peso|valor/.test(hint);
                    el.setAttribute('inputmode', isDec ? 'decimal' : 'numeric');
                } else if (type === 'url') {
                    el.setAttribute('inputmode', 'url');
                    if (!el.getAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'none');
                } else if (type === 'search') {
                    el.setAttribute('inputmode', 'search');
                } else if (type === 'text') {
                    if (/\b(dni|rne|identidad|c[eé]dula|pin|c[oó]digo\s*postal|tel[eé]fono)\b/.test(hint)) {
                        el.setAttribute('inputmode', 'numeric');
                    } else {
                        el.setAttribute('inputmode', 'text');
                        if (/nombre|apellido|docente|estudiante|director|alumno/.test(hint) && !el.getAttribute('autocapitalize')) {
                            el.setAttribute('autocapitalize', 'words');
                        }
                    }
                }
            }, true);
        },

        _updatePasswordChecklist(val) {
            const c = this.validatePassword(val);
            const hasText = String(val || '').length > 0;
            const setItem = (id, ok) => {
                const el = document.getElementById(id);
                if (!el) return;
                el.style.color = ok ? '#047857' : (hasText ? '#b45309' : '#64748b');
                el.style.background = ok ? '#ecfdf5' : (hasText ? '#fffbeb' : '#f8fafc');
                el.style.borderColor = ok ? '#a7f3d0' : (hasText ? '#fde68a' : '#e2e8f0');
                el.style.fontWeight = ok ? '800' : '600';
                const dot = el.querySelector('.a360-pwd-dot');
                if (dot) dot.textContent = ok ? '✓' : '○';
            };
            setItem('pwd-req-len', c.minLen);
            setItem('pwd-req-upper', c.hasUpper);
            setItem('pwd-req-lower', c.hasLower);
            setItem('pwd-req-num', c.hasNumber);

            const score = [c.minLen, c.hasUpper, c.hasLower, c.hasNumber].filter(Boolean).length;
            const bar = document.getElementById('pwd-strength-bar');
            const lbl = document.getElementById('pwd-strength-lbl');
            if (bar) {
                bar.style.width = `${(score / 4) * 100}%`;
                bar.style.background = score <= 1 ? '#ef4444' : (score <= 3 ? '#f59e0b' : '#10b981');
            }
            if (lbl) {
                if (!hasText) {
                    lbl.textContent = 'Cumple las 4 reglas para proteger tu cuenta';
                    lbl.style.color = '#64748b';
                } else if (score < 4) {
                    lbl.textContent = `${score} de 4 requisitos cumplidos`;
                    lbl.style.color = score <= 1 ? '#b91c1c' : '#b45309';
                } else {
                    lbl.textContent = '✓ Contraseña segura';
                    lbl.style.color = '#047857';
                }
            }
            this._onRegFieldInput('password', false);
        },

        _setFieldVisual(inputId, msgId, state, msgText = '') {
            const inp = document.getElementById(inputId);
            const msg = document.getElementById(msgId);
            if (inp) {
                if (state === 'valid') {
                    inp.style.borderColor = '#10b981';
                    inp.style.background = '#f0fdf4';
                } else if (state === 'error') {
                    inp.style.borderColor = '#ef4444';
                    inp.style.background = '#fef2f2';
                } else {
                    inp.style.borderColor = '#cbd5e1';
                    inp.style.background = '#ffffff';
                }
            }
            if (msg) {
                if (!msgText) {
                    msg.style.display = 'none';
                    msg.textContent = '';
                } else {
                    msg.style.display = 'block';
                    msg.style.color = state === 'valid' ? '#047857' : (state === 'error' ? '#b91c1c' : '#64748b');
                    msg.textContent = msgText;
                }
            }
        },

        _detectEmailTypo(email) {
            const clean = String(email || '').trim().toLowerCase();
            const parts = clean.split('@');
            if (parts.length !== 2) return '';
            const fixes = {
                'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.con': 'gmail.com',
                'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'yaho.com': 'yahoo.com'
            };
            return fixes[parts[1]] ? `${parts[0]}@${fixes[parts[1]]}` : '';
        },

        _onRegFieldInput(field, isBlur = false) {
            if (!this._regTouched) this._regTouched = {};
            if (isBlur) this._regTouched[field] = true;
            const firstName = (document.getElementById('auth-first-name')?.value || '').trim();
            const lastName = (document.getElementById('auth-last-name')?.value || '').trim();
            const emailRaw = document.getElementById('auth-reg-email')?.value || '';
            const email = emailRaw.trim().toLowerCase();
            const emailConfirmRaw = document.getElementById('auth-reg-email-confirm')?.value || '';
            const emailConfirm = emailConfirmRaw.trim().toLowerCase();
            const password = document.getElementById('auth-reg-pwd')?.value || '';

            if (field === 'firstName' && firstName.length > 0) this._regTouched.firstName = true;
            if (field === 'lastName' && lastName.length > 0) this._regTouched.lastName = true;
            if (field === 'email' && emailRaw.length > 0) this._regTouched.email = true;
            if (field === 'emailConfirm' && emailConfirmRaw.length > 0) this._regTouched.emailConfirm = true;
            if (field === 'password' && password.length > 0) this._regTouched.password = true;
            if (field === 'terms') this._regTouched.terms = true;

            this._updateRegisterFormState(false);
        },

        _updateRegisterFormState(revealAll = false) {
            const t = this._regTouched || {};
            const firstName = (document.getElementById('auth-first-name')?.value || '').trim();
            const lastName = (document.getElementById('auth-last-name')?.value || '').trim();
            const emailRaw = document.getElementById('auth-reg-email')?.value || '';
            const email = emailRaw.trim().toLowerCase();
            const emailConfirmRaw = document.getElementById('auth-reg-email-confirm')?.value || '';
            const emailConfirm = emailConfirmRaw.trim().toLowerCase();
            const password = document.getElementById('auth-reg-pwd')?.value || '';
            const acceptedTerms = Boolean(document.getElementById('auth-terms')?.checked);

            const nameRx = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'\-\s]{2,}$/;
            const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
            const okFirst = nameRx.test(firstName);
            const okLast = nameRx.test(lastName);
            const hasSpacesEmail = /\s/.test(emailRaw.trim());
            const okEmail = Boolean(email && !hasSpacesEmail && emailRx.test(email));
            const okConfirm = Boolean(okEmail && emailConfirm && email === emailConfirm);
            const pwdCheck = this.validatePassword(password);
            const okPwd = pwdCheck.valid;

            // 1. Nombre
            if (okFirst) {
                this._setFieldVisual('auth-first-name', 'msg-auth-first-name', 'valid', '');
            } else if (revealAll || t.firstName) {
                const err = !firstName ? 'Escribe tu nombre.' : (firstName.length < 2 ? 'Mínimo 2 letras.' : 'Usa solo letras (sin números ni símbolos).');
                this._setFieldVisual('auth-first-name', 'msg-auth-first-name', 'error', err);
            } else {
                this._setFieldVisual('auth-first-name', 'msg-auth-first-name', 'neutral', '');
            }

            // 2. Apellido
            if (okLast) {
                this._setFieldVisual('auth-last-name', 'msg-auth-last-name', 'valid', '');
            } else if (revealAll || t.lastName) {
                const err = !lastName ? 'Escribe tu apellido.' : (lastName.length < 2 ? 'Mínimo 2 letras.' : 'Usa solo letras (sin números ni símbolos).');
                this._setFieldVisual('auth-last-name', 'msg-auth-last-name', 'error', err);
            } else {
                this._setFieldVisual('auth-last-name', 'msg-auth-last-name', 'neutral', '');
            }

            // 3. Correo
            const typo = okEmail ? this._detectEmailTypo(email) : '';
            if (okEmail) {
                this._setFieldVisual('auth-reg-email', 'msg-auth-reg-email', 'valid', typo ? `✓ Formato válido (¿quisiste decir ${typo}?)` : '✓ Correo válido');
            } else if (revealAll || t.email) {
                const err = !email
                    ? 'Escribe tu correo electrónico.'
                    : (hasSpacesEmail ? 'El correo no debe tener espacios.' : (!email.includes('@') ? 'Falta el símbolo @ (ej. profe@gmail.com).' : 'Completa el dominio (ej. @gmail.com).'));
                this._setFieldVisual('auth-reg-email', 'msg-auth-reg-email', 'error', err);
            } else {
                this._setFieldVisual('auth-reg-email', 'msg-auth-reg-email', 'neutral', '');
            }

            // 4. Confirmar correo
            if (okConfirm) {
                this._setFieldVisual('auth-reg-email-confirm', 'msg-auth-reg-email-confirm', 'valid', '✓ Los correos coinciden');
            } else if (revealAll || t.emailConfirm) {
                const err = !emailConfirm
                    ? 'Repite tu correo para confirmar.'
                    : (!okEmail ? 'Primero corrige el correo de arriba.' : 'Los correos aún no coinciden.');
                this._setFieldVisual('auth-reg-email-confirm', 'msg-auth-reg-email-confirm', 'error', err);
            } else {
                this._setFieldVisual('auth-reg-email-confirm', 'msg-auth-reg-email-confirm', 'neutral', '');
            }

            // 5. Contraseña (borde visual sincronizado)
            if (okPwd) {
                this._setFieldVisual('auth-reg-pwd', 'msg-auth-reg-pwd', 'valid', '');
            } else if (revealAll || t.password) {
                const missingPwd = [];
                if (!pwdCheck.minLen) missingPwd.push('8 caracteres');
                if (!pwdCheck.hasUpper) missingPwd.push('1 mayúscula');
                if (!pwdCheck.hasLower) missingPwd.push('1 minúscula');
                if (!pwdCheck.hasNumber) missingPwd.push('1 número');
                this._setFieldVisual('auth-reg-pwd', 'msg-auth-reg-pwd', 'error', `Falta: ${missingPwd.join(', ')}.`);
            } else {
                this._setFieldVisual('auth-reg-pwd', 'msg-auth-reg-pwd', 'neutral', '');
            }

            // 6. Lista dinámica de lo que falta para continuar (nunca botón gris mudo)
            const missing = [];
            let firstInvalidId = '';
            if (!okFirst) { missing.push('tu nombre'); firstInvalidId = firstInvalidId || 'auth-first-name'; }
            if (!okLast) { missing.push('tu apellido'); firstInvalidId = firstInvalidId || 'auth-last-name'; }
            if (!okEmail) { missing.push('un correo válido'); firstInvalidId = firstInvalidId || 'auth-reg-email'; }
            if (!okConfirm) { missing.push('confirmar tu correo'); firstInvalidId = firstInvalidId || 'auth-reg-email-confirm'; }
            if (!okPwd) { missing.push('contraseña segura'); firstInvalidId = firstInvalidId || 'auth-reg-pwd'; }
            if (!acceptedTerms) { missing.push('aceptar los términos'); firstInvalidId = firstInvalidId || 'auth-terms'; }

            const hintEl = document.getElementById('auth-reg-next-hint');
            const submitBtn = document.getElementById('auth-reg-submit');
            const allValid = missing.length === 0;

            if (hintEl) {
                if (allValid) {
                    hintEl.style.background = '#ecfdf5';
                    hintEl.style.borderColor = '#a7f3d0';
                    hintEl.style.color = '#047857';
                    hintEl.innerHTML = '<strong>✓ Todo listo</strong> — ya puedes crear tu cuenta gratis.';
                } else {
                    hintEl.style.background = '#f8fafc';
                    hintEl.style.borderColor = '#e2e8f0';
                    hintEl.style.color = '#475569';
                    const prefix = missing.length === 1 ? 'Solo falta para continuar:' : 'Para continuar falta:';
                    hintEl.innerHTML = `<span style="font-weight:800; color:#0b4fa3;">${prefix}</span> ${missing.join(' · ')}.`;
                }
            }
            if (submitBtn && !submitBtn.disabled) {
                submitBtn.setAttribute('aria-disabled', allValid ? 'false' : 'true');
                submitBtn.style.opacity = allValid ? '1' : '0.78';
                submitBtn.style.boxShadow = allValid ? '0 4px 12px rgba(11,79,163,0.28)' : 'none';
            }
            return { allValid, firstInvalidId, missing };
        },

        _updateLoginFormState(revealAll = false) {
            const email = (document.getElementById('auth-login-email')?.value || '').trim();
            const pwd = document.getElementById('auth-login-pwd')?.value || '';
            const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
            const okPwd = pwd.length >= 6;
            if (okEmail) this._setFieldVisual('auth-login-email', 'msg-auth-login-email', 'valid', '');
            else if (revealAll || email.length > 0) this._setFieldVisual('auth-login-email', 'msg-auth-login-email', 'error', !email ? 'Escribe tu correo electrónico.' : 'Ingresa un correo válido (ej. profe@gmail.com).');
            else this._setFieldVisual('auth-login-email', 'msg-auth-login-email', 'neutral', '');

            if (okPwd) this._setFieldVisual('auth-login-pwd', 'msg-auth-login-pwd', 'valid', '');
            else if (revealAll || pwd.length > 0) this._setFieldVisual('auth-login-pwd', 'msg-auth-login-pwd', 'error', !pwd ? 'Escribe tu contraseña.' : 'Mínimo 6 caracteres.');
            else this._setFieldVisual('auth-login-pwd', 'msg-auth-login-pwd', 'neutral', '');

            const missing = [];
            if (!okEmail) missing.push('tu correo válido');
            if (!okPwd) missing.push('tu contraseña');
            const hint = document.getElementById('auth-login-next-hint');
            if (hint) {
                if (!missing.length) {
                    hint.style.background = '#ecfdf5';
                    hint.style.borderColor = '#a7f3d0';
                    hint.style.color = '#047857';
                    hint.innerHTML = '<strong>✓ Listo</strong> — toca Iniciar sesión para entrar.';
                } else {
                    hint.style.background = '#f8fafc';
                    hint.style.borderColor = '#e2e8f0';
                    hint.style.color = '#475569';
                    hint.innerHTML = `<span style="font-weight:800; color:#0b4fa3;">Para continuar falta:</span> ${missing.join(' · ')}.`;
                }
            }
            return { allValid: missing.length === 0, firstInvalidId: !okEmail ? 'auth-login-email' : (!okPwd ? 'auth-login-pwd' : '') };
        },

        async changeUnverifiedEmail() {
            const u = this.getCurrentUser();
            if (u && !u.emailVerified && this._state.firebaseReady && global.firebase && global.firebase.auth) {
                const fbUser = global.firebase.auth().currentUser;
                if (fbUser && !fbUser.emailVerified) {
                    try { await fbUser.delete(); } catch (_) {
                        try { await global.firebase.auth().signOut(); } catch (__) {}
                    }
                }
            }
            this._saveSession(null);
            this.openAuthModal('register');
        },

        async handleRegisterSubmit(e) {
            if (e) e.preventDefault();
            this._setFeedback('');
            const check = this._updateRegisterFormState(true);
            if (!check.allValid) {
                const el = check.firstInvalidId ? document.getElementById(check.firstInvalidId) : null;
                if (el && typeof el.focus === 'function') el.focus();
                return;
            }
            const firstName = document.getElementById('auth-first-name')?.value || '';
            const lastName = document.getElementById('auth-last-name')?.value || '';
            const email = document.getElementById('auth-reg-email')?.value || '';
            const emailConfirm = document.getElementById('auth-reg-email-confirm')?.value || '';
            const password = document.getElementById('auth-reg-pwd')?.value || '';
            const acceptedTerms = Boolean(document.getElementById('auth-terms')?.checked);

            if (email.trim().toLowerCase() !== emailConfirm.trim().toLowerCase()) {
                this._setFieldVisual('auth-reg-email-confirm', 'msg-auth-reg-email-confirm', 'error', 'Los correos electrónicos no coinciden.');
                return;
            }
            const btn = document.getElementById('auth-reg-submit');
            this._setBtnBusy(btn, true, 'Creando cuenta...');
            const res = await this.registerWithEmail({ firstName, lastName, email, password, acceptedTerms });
            this._setBtnBusy(btn, false);
            if (!res.ok) {
                this._setFeedback(res.error, true);
                return;
            }
            this._state.mode = 'verify';
            this._renderAuthModal();
        },

        _setBtnBusy(btn, busy, busyText = 'Procesando...') {
            if (!btn) return;
            if (busy) {
                if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
                btn.disabled = true;
                btn.style.opacity = '0.72';
                btn.style.cursor = 'wait';
                btn.textContent = busyText;
            } else {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.style.cursor = 'pointer';
                if (btn.dataset.origHtml) {
                    btn.innerHTML = btn.dataset.origHtml;
                    delete btn.dataset.origHtml;
                }
            }
        },

        async sendPasswordReset(email) {
            const cleanEmail = (email || '').trim().toLowerCase();
            if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                return { ok: false, error: 'Escribe un correo electrónico válido.' };
            }
            if (this._state.firebaseReady && global.firebase && global.firebase.auth) {
                try {
                    await global.firebase.auth().sendPasswordResetEmail(cleanEmail, this._getEmailActionSettings());
                    return { ok: true };
                } catch (err) {
                    return { ok: false, error: this._mapFirebaseError(err) };
                }
            }
            return { ok: false, error: 'La recuperación de contraseña requiere conexión con Firebase.' };
        },

        async handleResetSubmit(e) {
            if (e) e.preventDefault();
            const email = document.getElementById('auth-reset-email')?.value || '';
            const btn = document.getElementById('auth-reset-submit');
            this._setFeedback('');
            this._setBtnBusy(btn, true, 'Enviando enlace...');
            const res = await this.sendPasswordReset(email);
            this._setBtnBusy(btn, false);
            if (!res.ok) {
                this._setFeedback(res.error, true);
                return;
            }
            this._setFeedback(`Enviamos un enlace de recuperación a ${email.trim()}. Revisa tu bandeja de entrada o correo no deseado.`, false);
        },

        async handleLoginSubmit(e) {
            if (e) e.preventDefault();
            this._setFeedback('');
            const check = this._updateLoginFormState(true);
            if (!check.allValid) {
                const el = check.firstInvalidId ? document.getElementById(check.firstInvalidId) : null;
                if (el && typeof el.focus === 'function') el.focus();
                return;
            }
            const email = document.getElementById('auth-login-email')?.value || '';
            const password = document.getElementById('auth-login-pwd')?.value || '';
            const btn = document.getElementById('auth-login-submit');
            this._setBtnBusy(btn, true, 'Ingresando...');
            const res = await this.loginWithEmail({ email, password });
            this._setBtnBusy(btn, false);
            if (!res.ok) {
                this._setFeedback(res.error, true);
                return;
            }
            if (res.needsVerification) {
                this._state.mode = 'verify';
                this._renderAuthModal();
                return;
            }
            this._state.locked = false;
            if (global.UI && UI.closeModal) UI.closeModal();
            if (!res.user.onboardingCompleted && global.Views && Views.Onboarding) {
                Views.Onboarding.start(1);
            } else {
                if (global.UI && UI.toast) UI.toast(`Bienvenido(a), ${res.user.name}`, 'success');
                if (global.Router) Router.navigate('panel');
            }
        },

        async handleGoogleClick(btn) {
            this._setFeedback('');
            this._setBtnBusy(btn, true, 'Conectando con Google...');
            const res = await this.loginWithGoogle();
            this._setBtnBusy(btn, false);
            if (res && res.redirecting) return;
            if (!res.ok) {
                this._setFeedback(res.error, true);
                return;
            }
            this._state.locked = false;
            if (global.UI && UI.closeModal) UI.closeModal();
            if (!res.user.onboardingCompleted && global.Views && Views.Onboarding) {
                Views.Onboarding.start(1);
            } else if (global.Router) {
                Router.navigate('panel');
            }
        },

        _renderAuthModal() {
            const mode = this._state.mode;
            const u = this.getCurrentUser();
            const isFirebase = this.isFirebaseConfigured();
            const brandGrad = 'linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%)';

            const showTabs = (mode === 'login' || mode === 'register');
            const tabsHtml = showTabs ? `
                <div role="tablist" style="display:grid; grid-template-columns:1fr 1fr; gap:4px; background:#f1f5f9; padding:4px; border-radius:12px; border:1px solid #e2e8f0; margin-bottom:12px;">
                    <button type="button" role="tab" aria-selected="${mode === 'login'}" onclick="AuthService.openAuthModal('login')" style="height:36px; border-radius:9px; border:${mode === 'login' ? '1px solid #bfdbfe' : '1px solid transparent'}; background:${mode === 'login' ? '#ffffff' : 'transparent'}; color:${mode === 'login' ? '#0b4fa3' : '#475569'}; font-size:13px; font-weight:800; cursor:pointer; box-shadow:${mode === 'login' ? '0 1px 4px rgba(15,23,42,0.08)' : 'none'}; transition:all 0.15s;">
                        Iniciar sesión
                    </button>
                    <button type="button" role="tab" aria-selected="${mode === 'register'}" onclick="AuthService.openAuthModal('register')" style="height:36px; border-radius:9px; border:${mode === 'register' ? '1px solid #bfdbfe' : '1px solid transparent'}; background:${mode === 'register' ? '#ffffff' : 'transparent'}; color:${mode === 'register' ? '#0b4fa3' : '#475569'}; font-size:13px; font-weight:800; cursor:pointer; box-shadow:${mode === 'register' ? '0 1px 4px rgba(15,23,42,0.08)' : 'none'}; transition:all 0.15s;">
                        Crear cuenta
                    </button>
                </div>
            ` : '';

            let bodyHtml = '';
            if (mode === 'verify' && u) {
                bodyHtml = `
                    <div style="text-align:center; padding:8px 4px;">
                        <div style="width:60px; height:60px; border-radius:18px; background:#eff6ff; color:#0b4fa3; display:grid; place-items:center; margin:0 auto 14px;">
                            <i data-lucide="mail-check" style="width:30px; height:30px;"></i>
                        </div>
                        <h3 style="font-size:19px; font-weight:900; color:#0f172a; margin:0 0 8px;">Revisa tu correo</h3>
                        <p style="font-size:13.5px; color:#475569; line-height:1.5; margin:0 0 14px;">
                            Enviamos un enlace de confirmación a <strong style="color:#0f172a;">${this._escapeHtml(u.email)}</strong> desde <strong>${this.CONFIG.supportEmail}</strong>. Ábrelo y haz clic en <em>Confirmar mi correo</em> para continuar con la configuración de tu cuenta.
                        </p>
                        ${!isFirebase ? `
                            <div style="background:#fffbeb; border:1px solid #fde68a; color:#92400e; font-size:12px; padding:10px 12px; border-radius:10px; text-align:left; margin-bottom:14px;">
                                <strong>Modo de prueba local activo:</strong> aún no has conectado Firebase, así que puedes pulsar <strong>"Confirmar y continuar"</strong> para probar el salto directo al Asistente de 5 Pasos.
                            </div>
                        ` : ''}
                        <div id="a360-auth-feedback" style="display:none; border:1px solid; border-radius:10px; padding:10px 12px; font-size:12.5px; font-weight:700; margin-bottom:12px; text-align:left;"></div>
                        <button type="button" onclick="AuthService.confirmVerificationAndContinue()" style="width:100%; height:44px; border-radius:12px; border:none; background:${brandGrad}; color:#ffffff; font-size:14px; font-weight:800; cursor:pointer; margin-bottom:10px; box-shadow:0 4px 12px rgba(11,79,163,0.22);">
                            ${isFirebase ? 'Ya confirmé mi correo → Continuar' : 'Simular confirmación → Ir al Asistente'}
                        </button>
                        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:6px;">
                            <button type="button" onclick="AuthService.resendVerificationEmail().then(r => AuthService._setFeedback(r.ok ? 'Correo reenviado a ${this._escapeHtml(u.email)}.' : r.error, !r.ok))" style="background:transparent; border:1px solid #cbd5e1; color:#334155; padding:8px 14px; border-radius:10px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                Reenviar correo
                            </button>
                            <button type="button" onclick="AuthService.changeUnverifiedEmail()" style="background:transparent; border:1px solid #cbd5e1; color:#334155; padding:8px 14px; border-radius:10px; font-size:12.5px; font-weight:700; cursor:pointer;">
                                Corregir correo
                            </button>
                        </div>
                    </div>
                `;
            } else if (mode === 'reset') {
                bodyHtml = `
                    <form onsubmit="AuthService.handleResetSubmit(event)" style="display:flex; flex-direction:column; gap:12px;">
                        <div style="text-align:left;">
                            <h3 style="font-size:17px; font-weight:900; color:#0f172a; margin:0 0 4px;">Recuperar contraseña</h3>
                            <p style="font-size:12.5px; color:#64748b; line-height:1.45; margin:0;">
                                Escribe el correo con el que te registraste y te enviaremos un enlace para crear una nueva contraseña.
                            </p>
                        </div>
                        <div id="a360-auth-feedback" style="display:none; border:1px solid; border-radius:10px; padding:10px 12px; font-size:12.5px; font-weight:700;"></div>
                        <div>
                            <label for="auth-reset-email" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:4px;">Correo electrónico</label>
                            <input id="auth-reset-email" type="email" autocomplete="email" required placeholder="tu.correo@gmail.com" style="width:100%; height:42px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 12px; font-size:14px; box-sizing:border-box;">
                        </div>
                        <button id="auth-reset-submit" type="submit" style="width:100%; height:44px; border-radius:12px; border:none; background:${brandGrad}; color:#ffffff; font-size:14px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(11,79,163,0.22);">
                            Enviar enlace de recuperación
                        </button>
                        <div style="text-align:center; font-size:13px; color:#475569;">
                            <button type="button" onclick="AuthService.openAuthModal('login')" style="background:none; border:none; color:#0b4fa3; font-weight:800; cursor:pointer; padding:4px 0;">← Volver a Iniciar sesión</button>
                        </div>
                    </form>
                `;
            } else if (mode === 'login') {
                bodyHtml = `
                    <form novalidate onsubmit="AuthService.handleLoginSubmit(event)" style="display:flex; flex-direction:column; gap:10px;">
                        <button type="button" onclick="AuthService.handleGoogleClick(this)" style="width:100%; height:44px; border-radius:12px; border:1.5px solid #e2e8f0; background:#ffffff; color:#0f172a; font-size:13.5px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:10px; cursor:pointer; box-shadow:0 1px 3px rgba(15,23,42,0.05);">
                            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0;"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.27 14.28a7.21 7.21 0 0 1 0-4.56V6.62H1.26a12 12 0 0 0 0 10.76l4.01-3.1z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.1c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                            <span>Continuar con Google</span>
                        </button>
                        <div style="display:flex; align-items:center; gap:10px; color:#94a3b8; font-size:11.5px; font-weight:700;">
                            <span style="flex:1; height:1px; background:#e2e8f0;"></span> o con tu correo <span style="flex:1; height:1px; background:#e2e8f0;"></span>
                        </div>
                        <div id="a360-auth-feedback" style="display:none; border:1px solid; border-radius:10px; padding:10px 12px; font-size:12.5px; font-weight:700;"></div>
                        <div>
                            <label for="auth-login-email" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:4px;">Correo electrónico</label>
                            <input id="auth-login-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" oninput="AuthService._updateLoginFormState(false)" onblur="AuthService._updateLoginFormState(false)" placeholder="tu.correo@gmail.com" style="width:100%; height:42px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 12px; font-size:14px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                            <div id="msg-auth-login-email" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px;">
                                <label for="auth-login-pwd" style="font-size:12px; font-weight:800; color:#334155;">Contraseña</label>
                                <button type="button" onclick="AuthService.openAuthModal('reset')" style="background:none; border:none; padding:0; color:#0b4fa3; font-size:11.5px; font-weight:700; cursor:pointer;">¿Olvidaste tu contraseña?</button>
                            </div>
                            <div style="position:relative;">
                                <input id="auth-login-pwd" type="password" autocomplete="current-password" enterkeyhint="done" oninput="AuthService._updateLoginFormState(false)" onblur="AuthService._updateLoginFormState(false)" placeholder="••••••••" style="width:100%; height:42px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 42px 0 12px; font-size:14px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                                <button type="button" aria-label="Mostrar contraseña" title="Mostrar contraseña" onclick="AuthService._togglePwdVisibility('auth-login-pwd', this)" style="position:absolute; right:4px; top:50%; transform:translateY(-50%); width:34px; height:34px; border:none; background:transparent; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; border-radius:8px;">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                </button>
                            </div>
                            <div id="msg-auth-login-pwd" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                        </div>
                        <div id="auth-login-next-hint" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; font-size:11.5px; color:#475569; line-height:1.35;">
                            <span style="font-weight:800; color:#0b4fa3;">Para continuar falta:</span> tu correo válido · tu contraseña.
                        </div>
                        <button id="auth-login-submit" type="submit" style="width:100%; height:44px; border-radius:12px; border:none; background:${brandGrad}; color:#ffffff; font-size:14px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(11,79,163,0.22); transition:opacity 0.15s, box-shadow 0.15s;">
                            Iniciar sesión
                        </button>
                    </form>
                `;
            } else {
                this._regTouched = {};
                bodyHtml = `
                    <form novalidate onsubmit="AuthService.handleRegisterSubmit(event)" style="display:flex; flex-direction:column; gap:10px;">
                        <button type="button" onclick="AuthService.handleGoogleClick(this)" style="width:100%; height:42px; border-radius:12px; border:1.5px solid #e2e8f0; background:#ffffff; color:#0f172a; font-size:13.5px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:10px; cursor:pointer; box-shadow:0 1px 3px rgba(15,23,42,0.05);">
                            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0;"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.27 14.28a7.21 7.21 0 0 1 0-4.56V6.62H1.26a12 12 0 0 0 0 10.76l4.01-3.1z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.1c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                            <span>Continuar con Google</span>
                        </button>
                        <div style="display:flex; align-items:center; gap:10px; color:#94a3b8; font-size:11.5px; font-weight:700;">
                            <span style="flex:1; height:1px; background:#e2e8f0;"></span> o regístrate con tu correo <span style="flex:1; height:1px; background:#e2e8f0;"></span>
                        </div>
                        <div id="a360-auth-feedback" style="display:none; border:1px solid; border-radius:10px; padding:10px 12px; font-size:12.5px; font-weight:700;"></div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px;">
                            <div>
                                <label for="auth-first-name" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:3px;">Nombre</label>
                                <input id="auth-first-name" type="text" inputmode="text" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" oninput="AuthService._onRegFieldInput('firstName', false)" onblur="AuthService._onRegFieldInput('firstName', true)" placeholder="Ej. Alexis" style="width:100%; height:38px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 11px; font-size:13.5px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                                <div id="msg-auth-first-name" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                            </div>
                            <div>
                                <label for="auth-last-name" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:3px;">Apellido</label>
                                <input id="auth-last-name" type="text" inputmode="text" autocomplete="family-name" autocapitalize="words" enterkeyhint="next" oninput="AuthService._onRegFieldInput('lastName', false)" onblur="AuthService._onRegFieldInput('lastName', true)" placeholder="Ej. Hernández" style="width:100%; height:38px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 11px; font-size:13.5px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                                <div id="msg-auth-last-name" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                            </div>
                        </div>
                        <div>
                            <label for="auth-reg-email" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:3px;">Correo electrónico</label>
                            <input id="auth-reg-email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" oninput="AuthService._onRegFieldInput('email', false)" onblur="AuthService._onRegFieldInput('email', true)" placeholder="profe@gmail.com" style="width:100%; height:38px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 11px; font-size:13.5px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                            <div id="msg-auth-reg-email" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                        </div>
                        <div>
                            <label for="auth-reg-email-confirm" style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:3px;">Confirmar correo electrónico</label>
                            <input id="auth-reg-email-confirm" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" oninput="AuthService._onRegFieldInput('emailConfirm', false)" onblur="AuthService._onRegFieldInput('emailConfirm', true)" placeholder="Repite tu correo para evitar errores" style="width:100%; height:38px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 11px; font-size:13.5px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                            <div id="msg-auth-reg-email-confirm" style="display:none; font-size:11px; font-weight:700; margin-top:3px;"></div>
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:3px;">
                                <div style="display:flex; align-items:center;">
                                    <label for="auth-reg-pwd" style="font-size:12px; font-weight:800; color:#334155;">Contraseña</label>
                                    <button type="button" class="a360-pop-btn" aria-label="Información sobre contraseña segura" data-pop-title="¿Por qué estas 4 reglas?" data-a360-popover="Combinar mayúsculas, minúsculas y números protege tu cuenta docente y evita accesos no autorizados. Además verificamos que no sea una clave filtrada en internet.">?</button>
                                </div>
                                <span id="pwd-strength-lbl" style="font-size:10.5px; font-weight:700; color:#64748b;">Cumple las 4 reglas para proteger tu cuenta</span>
                            </div>
                            <div style="position:relative;">
                                <input id="auth-reg-pwd" type="password" autocomplete="new-password" enterkeyhint="done" oninput="AuthService._updatePasswordChecklist(this.value)" onblur="AuthService._onRegFieldInput('password', true)" placeholder="Mínimo 8 caracteres" style="width:100%; height:38px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 42px 0 11px; font-size:13.5px; box-sizing:border-box; transition:border-color 0.15s, background 0.15s;">
                                <button type="button" aria-label="Mostrar contraseña" title="Mostrar contraseña" onclick="AuthService._togglePwdVisibility('auth-reg-pwd', this)" style="position:absolute; right:4px; top:50%; transform:translateY(-50%); width:34px; height:34px; border:none; background:transparent; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; border-radius:8px;">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                </button>
                            </div>
                            <div style="height:4px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-top:6px;">
                                <div id="pwd-strength-bar" style="height:100%; width:0%; background:#ef4444; border-radius:999px; transition:width 0.2s ease, background 0.2s ease;"></div>
                            </div>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-top:6px; font-size:11px; color:#64748b; font-weight:600;">
                                <span id="pwd-req-len" style="display:inline-flex; align-items:center; gap:5px; padding:4px 8px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; transition:all 0.15s;"><span class="a360-pwd-dot">○</span> Mínimo 8 caracteres</span>
                                <span id="pwd-req-upper" style="display:inline-flex; align-items:center; gap:5px; padding:4px 8px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; transition:all 0.15s;"><span class="a360-pwd-dot">○</span> Una mayúscula</span>
                                <span id="pwd-req-lower" style="display:inline-flex; align-items:center; gap:5px; padding:4px 8px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; transition:all 0.15s;"><span class="a360-pwd-dot">○</span> Una minúscula</span>
                                <span id="pwd-req-num" style="display:inline-flex; align-items:center; gap:5px; padding:4px 8px; border-radius:8px; background:#f8fafc; border:1px solid #e2e8f0; transition:all 0.15s;"><span class="a360-pwd-dot">○</span> Un número</span>
                            </div>
                            <div id="msg-auth-reg-pwd" style="display:none; font-size:11px; font-weight:700; margin-top:4px;"></div>
                        </div>
                        <div style="display:flex; align-items:flex-start; gap:8px; font-size:11.5px; color:#475569; line-height:1.4;">
                            <input id="auth-terms" type="checkbox" onchange="AuthService._onRegFieldInput('terms', true)" style="margin-top:2px; width:16px; height:16px; accent-color:#0b4fa3; flex-shrink:0; cursor:pointer;">
                            <div>
                                <label for="auth-terms" style="cursor:pointer;">Acepto los</label>
                                <button type="button" onclick="AuthService.openLegalModal('terminos');" style="background:none; border:none; padding:0; color:#0b4fa3; font-weight:800; text-decoration:underline; cursor:pointer; font-size:11.5px;">Términos</button>,
                                <button type="button" onclick="AuthService.openLegalModal('privacidad');" style="background:none; border:none; padding:0; color:#0b4fa3; font-weight:800; text-decoration:underline; cursor:pointer; font-size:11.5px;">Privacidad</button>,
                                <button type="button" onclick="AuthService.openLegalModal('ia');" style="background:none; border:none; padding:0; color:#0b4fa3; font-weight:800; text-decoration:underline; cursor:pointer; font-size:11.5px;">Uso de IA</button> y
                                <button type="button" onclick="AuthService.openLegalModal('dmca');" style="background:none; border:none; padding:0; color:#0b4fa3; font-weight:800; text-decoration:underline; cursor:pointer; font-size:11.5px;">DMCA</button>
                                <label for="auth-terms" style="cursor:pointer;">para mi prueba de ${this.CONFIG.trialDays} días.</label>
                            </div>
                        </div>
                        <div id="auth-reg-next-hint" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; font-size:11.5px; color:#475569; line-height:1.4;">
                            <span style="font-weight:800; color:#0b4fa3;">Para continuar falta:</span> tu nombre · tu apellido · un correo válido · confirmar tu correo · contraseña segura · aceptar los términos.
                        </div>
                        <button id="auth-reg-submit" type="submit" aria-disabled="true" style="width:100%; height:44px; border-radius:12px; border:none; background:${brandGrad}; color:#ffffff; font-size:14px; font-weight:800; cursor:pointer; opacity:0.78; transition:opacity 0.15s, box-shadow 0.15s;">
                            Crear mi cuenta gratis
                        </button>
                    </form>
                `;
            }

            const html = `
                <div style="max-width:440px; margin:0 auto; display:flex; flex-direction:column; max-height:calc(86vh - 24px);">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-bottom:10px; margin-bottom:10px; border-bottom:1px solid #f1f5f9; flex-shrink:0;">
                        <div style="display:flex; align-items:center; gap:9px; min-width:0;">
                            <div style="width:36px; height:36px; border-radius:10px; background:#ffffff; border:1px solid #e2e8f0; padding:3px; box-sizing:border-box; display:grid; place-items:center; box-shadow:0 2px 6px rgba(15,23,42,0.06); flex-shrink:0;">
                                <img src="logo-192.png" alt="Aula 360 HN" style="width:100%; height:100%; object-fit:contain; border-radius:7px; display:block;">
                            </div>
                            <div style="min-width:0;">
                                <div style="font-size:15px; font-weight:900; color:#0f172a; line-height:1.15;">Aula 360 HN</div>
                                <div style="font-size:11px; font-weight:600; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Cuenta Docente · ${this.CONFIG.trialDays} días gratis</div>
                            </div>
                        </div>
                        ${this._state.locked ? '' : '<button type="button" aria-label="Cerrar" onclick="UI.closeModal()" style="width:32px; height:32px; border-radius:9px; border:1px solid #cbd5e1; background:#f8fafc; color:#334155; font-weight:800; cursor:pointer; flex-shrink:0;">✕</button>'}
                    </div>
                    <div style="overflow-y:auto; padding:2px 2px 4px; flex:1; min-height:0;">
                        ${tabsHtml}
                        ${bodyHtml}
                        <div style="margin-top:12px; padding-top:9px; border-top:1px solid #e2e8f0; text-align:center; font-size:11px; color:#64748b; display:flex; flex-direction:column; gap:4px;">
                            <div>Soporte y licencias: <strong>${this.CONFIG.supportEmail}</strong></div>
                            <div>
                                <button type="button" onclick="AuthService.openLegalModal('terminos')" style="background:none; border:none; padding:0; color:#0b4fa3; font-weight:700; cursor:pointer; font-size:11px; text-decoration:underline;">
                                    Términos • Privacidad • Uso de IA • DMCA
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            if (global.UI && UI.modal) {
                UI.modal('', html, '', { dialog: true });
                if (this._state.locked) {
                    const overlay = document.getElementById('modal-overlay');
                    if (overlay) {
                        overlay.onclick = (ev) => {
                            if (ev.target === overlay && this._state.locked) {
                                ev.stopImmediatePropagation();
                            }
                        };
                    }
                }
                if (global.lucide) setTimeout(() => global.lucide.createIcons(), 30);
            }
        },

        _escapeHtml(str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        _toast(msg, type = 'info') {
            if (global.UI && typeof global.UI.toast === 'function') {
                global.UI.toast(msg, type);
            } else {
                console.log(`[AuthService ${type}]`, msg);
            }
        },

        openLegalModal(initialTab = 'terminos') {
            const existing = document.getElementById('a360-legal-overlay');
            if (existing) existing.remove();

            const email = this.CONFIG.supportEmail || 'aula360.hn@gmail.com';
            const wa = this.CONFIG.supportWhatsapp || '50433398700';

            const tabs = [
                { id: 'terminos', label: 'Términos y Arbitraje' },
                { id: 'privacidad', label: 'Privacidad y Tiendas' },
                { id: 'ia', label: 'Uso de IA' },
                { id: 'dmca', label: 'DMCA / Copyright' }
            ];

            const sections = {
                terminos: `
                    <h4 style="margin:0 0 8px; font-size:14px; font-weight:900; color:#0f172a;">Términos de Servicio de Aula 360 HN</h4>
                    <p style="margin:0 0 8px;">Al crear una cuenta o utilizar <strong>Aula 360 HN</strong> (operada por WIPIN), el usuario acepta estos Términos de Servicio:</p>
                    <ul style="margin:0 0 10px; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
                        <li><strong>Independencia institucional:</strong> Aula 360 HN es una herramienta privada e independiente de apoyo docente; <strong>no es una aplicación oficial ni está afiliada a la Secretaría de Educación de Honduras</strong> ni a sus plataformas (SACE / SART).</li>
                        <li><strong>Licencia de uso:</strong> Se otorga una licencia personal, intransferible y no exclusiva para gestión académica docente.</li>
                        <li><strong>Contenido subido por el usuario:</strong> El docente es único responsable de las imágenes, videos, audios y documentos PDF que importe, almacene o comparta dentro de la aplicación, garantizando que cuenta con los derechos o permisos educativos correspondientes.</li>
                        <li><strong>Disponibilidad y respaldos:</strong> Aunque la app opera offline mediante IndexedDB, el usuario es responsable de realizar respaldos periódicos (exportación local o Google Drive/Sheets).</li>
                        <li><strong>Cláusula de Arbitraje y Resolución de Disputas:</strong> Cualquier controversia derivada del uso de la aplicación o sus licencias se resolverá primero mediante trato directo escribiendo a <strong>${email}</strong>. De no alcanzarse un acuerdo en 30 días, las partes acuerdan someter la disputa a <strong>arbitraje vinculante</strong> de derecho privado conforme a la legislación vigente de la República de Honduras, renunciando a demandas colectivas en la medida permitida por la ley.</li>
                    </ul>
                `,
                privacidad: `
                    <h4 style="margin:0 0 8px; font-size:14px; font-weight:900; color:#0f172a;">Política de Privacidad y Etiqueta para Tiendas (Google Play / Apple App Store)</h4>
                    <p style="margin:0 0 8px;">Aula 360 HN sigue una arquitectura <strong>offline-first</strong> centrada en la privacidad del docente y sus estudiantes:</p>
                    <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:10px; margin-bottom:10px;">
                        <div style="font-weight:800; color:#047857; margin-bottom:6px;">Resumen para Google Play Data Safety y Apple App Privacy:</div>
                        <ul style="margin:0; padding-left:16px; display:flex; flex-direction:column; gap:5px;">
                            <li><strong>Datos vinculados a la cuenta (Firebase Auth):</strong> Nombre y correo electrónico únicamente para autenticación, recuperación y gestión de licencia.</li>
                            <li><strong>Datos académicos y multimedia (Locales):</strong> Matrícula, notas, asistencia, conducta y archivos (imágenes, audio, video, PDF) se guardan <strong>localmente en el dispositivo (IndexedDB)</strong>. No vendemos ni compartimos estos datos con terceros ni redes publicitarias.</li>
                            <li><strong>Sincronización opcional:</strong> Solo si el usuario lo activa, los respaldos se envían a su propio Google Drive / Google Sheets.</li>
                            <li><strong>Permisos nativos (Android / iOS):</strong> Cámara y almacenamiento se solicitan únicamente cuando el usuario elige capturar fotos, adjuntar recursos o exportar respaldos.</li>
                            <li><strong>Eliminación de datos y cuenta:</strong> Puedes eliminar tu cuenta permanentemente desde <b>Mi Cuenta → Eliminar mi cuenta</b> o borrar los datos locales desde la app (también vía <strong>${email}</strong>).</li>
                        </ul>
                    </div>
                `,
                ia: `
                    <h4 style="margin:0 0 8px; font-size:14px; font-weight:900; color:#0f172a;">Declaración Explícita de Uso de Inteligencia Artificial</h4>
                    <p style="margin:0 0 8px;">En cumplimiento de transparencia tecnológica, informamos que <strong>Aula 360 HN</strong> integra dos mecanismos de asistencia inteligente:</p>
                    <ul style="margin:0 0 10px; padding-left:18px; display:flex; flex-direction:column; gap:6px;">
                        <li><strong>1. Motor local offline de observaciones pedagógicas:</strong> Analiza registros locales de asistencia y alertas SART dentro del propio dispositivo para redactar borradores de observaciones, sin enviar datos a servidores externos.</li>
                        <li><strong>2. Google Gemini API (Opcional en Librería Digital):</strong> Cuando el usuario configura su propia API Key de Google Gemini y solicita analizar recortes o generar material, el fragmento consultado se envía directamente a los servidores de Google Gemini API bajo los términos del proveedor.</li>
                        <li><strong>Supervisión humana obligatoria:</strong> Todo contenido generado o sugerido por IA es de apoyo orientativo; el docente debe revisarlo y validarlo antes de incluirlo en actas, reportes o evaluaciones oficiales.</li>
                    </ul>
                `,
                dmca: `
                    <h4 style="margin:0 0 8px; font-size:14px; font-weight:900; color:#0f172a;">Política de Derechos de Autor y Agente DMCA</h4>
                    <p style="margin:0 0 8px;">Aula 360 HN respeta la propiedad intelectual de autores y editoriales (17 U.S.C. § 512 / DMCA). Los archivos de imagen, video, audio y PDF cargados por el usuario son de su exclusiva responsabilidad.</p>
                    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:10px; margin-bottom:8px;">
                        <div style="font-weight:800; color:#92400e; margin-bottom:4px;">Agente Designado de Copyright / DMCA:</div>
                        <div><strong>Responsable:</strong> Departamento Legal / Copyright — Aula 360 HN (WIPIN)</div>
                        <div><strong>Correo oficial DMCA:</strong> ${email}</div>
                        <div><strong>Contacto WhatsApp:</strong> +${wa}</div>
                    </div>
                    <p style="margin:0;">Para reportar una presunta infracción, envía un correo a <strong>${email}</strong> con: (1) identificación de la obra protegida, (2) descripción exacta del material cuestionado, (3) tus datos de contacto y (4) declaración de buena fe bajo protesta de decir verdad. El contenido reportado válidamente será retirado o bloqueado conforme a la ley.</p>
                `
            };

            const overlay = document.createElement('div');
            overlay.id = 'a360-legal-overlay';
            overlay.style.cssText = 'position:fixed; inset:0; z-index:100020; background:rgba(15,23,42,0.68); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box;';

            const activeTab = sections[initialTab] ? initialTab : 'terminos';
            overlay.innerHTML = `
                <div style="background:#ffffff; width:100%; max-width:520px; max-height:88vh; border-radius:18px; box-shadow:0 20px 50px rgba(15,23,42,0.3); display:flex; flex-direction:column; overflow:hidden; font-family:'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;">
                    <div style="padding:14px 16px; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; gap:10px; background:#f8fafc;">
                        <div>
                            <div style="font-size:15px; font-weight:900; color:#0f172a;">Centro Legal, Privacidad e IA</div>
                            <div style="font-size:11px; color:#64748b; font-weight:600;">Aula 360 HN · Cumplimiento Web, Google Play & App Store</div>
                        </div>
                        <button type="button" id="a360-legal-close" aria-label="Cerrar" style="width:32px; height:32px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; cursor:pointer; flex-shrink:0;">✕</button>
                    </div>
                    <div id="a360-legal-tabs" style="display:flex; gap:6px; padding:10px 14px; border-bottom:1px solid #e2e8f0; overflow-x:auto; background:#ffffff; flex-shrink:0;">
                        ${tabs.map(t => `
                            <button type="button" data-legal-tab="${t.id}" style="padding:6px 10px; border-radius:9px; border:1px solid ${t.id === activeTab ? '#047857' : '#cbd5e1'}; background:${t.id === activeTab ? '#047857' : '#f8fafc'}; color:${t.id === activeTab ? '#ffffff' : '#334155'}; font-size:11.5px; font-weight:800; white-space:nowrap; cursor:pointer;">
                                ${t.label}
                            </button>
                        `).join('')}
                    </div>
                    <div id="a360-legal-body" style="padding:14px 16px; overflow-y:auto; font-size:12.5px; color:#334155; line-height:1.5;">
                        ${sections[activeTab]}
                    </div>
                    <div style="padding:10px 16px; border-top:1px solid #e2e8f0; background:#f8fafc; display:flex; justify-content:flex-end;">
                        <button type="button" id="a360-legal-ok" style="padding:8px 18px; border-radius:10px; border:none; background:#047857; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Entendido</button>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);
            const close = () => overlay.remove();
            overlay.querySelector('#a360-legal-close').onclick = close;
            overlay.querySelector('#a360-legal-ok').onclick = close;
            overlay.onclick = (ev) => { if (ev.target === overlay) close(); };

            overlay.querySelectorAll('[data-legal-tab]').forEach(btn => {
                btn.onclick = () => {
                    const id = btn.getAttribute('data-legal-tab');
                    overlay.querySelector('#a360-legal-body').innerHTML = sections[id] || '';
                    overlay.querySelectorAll('[data-legal-tab]').forEach(b => {
                        const isAct = b.getAttribute('data-legal-tab') === id;
                        b.style.background = isAct ? '#047857' : '#f8fafc';
                        b.style.color = isAct ? '#ffffff' : '#334155';
                        b.style.borderColor = isAct ? '#047857' : '#cbd5e1';
                    });
                };
            });
        },

        openAccountOrLicense() {
            const u = this.getCurrentUser();
            if (u && (u.uid || u.email)) {
                this.openLicenseModal();
            } else {
                this.openAuthModal('register');
            }
        },

        canCreateCourse(proposedCenterName = '') {
            const lic = this.getLicenseStatus();
            if (lic.isPro) return { allowed: true, license: lic };

            const cursos = (global.Store && global.Store.get) ? (global.Store.get('cursos') || []) : [];
            if (cursos.length >= lic.maxCourses) {
                return {
                    allowed: false,
                    reason: 'courses',
                    limit: lic.maxCourses,
                    current: cursos.length,
                    license: lic
                };
            }

            const norm = (s) => String(s || '').trim().toUpperCase();
            const centers = new Set(cursos.map(c => norm(c.centroEducativo || c.centro)).filter(Boolean));
            const targetCenter = norm(proposedCenterName);
            if (targetCenter && !centers.has(targetCenter) && centers.size >= lic.maxCenters) {
                return {
                    allowed: false,
                    reason: 'centers',
                    limit: lic.maxCenters,
                    current: centers.size,
                    license: lic
                };
            }
            return { allowed: true, license: lic };
        },

        async refreshLicenseFromCloud() {
            const u = this.getCurrentUser();
            if (!u || !u.uid) {
                this.openAuthModal('login');
                return;
            }
            if (!global.firebase || !global.firebase.firestore) {
                this._toast('Sin conexión con el servidor de licencias.', 'warning');
                return;
            }
            try {
                const docRef = global.firebase.firestore().collection('teachers').doc(u.uid);
                const snap = await docRef.get();
                if (snap.exists) {
                    const data = snap.data() || {};
                    const updated = Object.assign({}, u, {
                        plan: data.plan || u.plan,
                        planTier: data.planTier || data.planType || data.proPlan || u.planTier || null,
                        trialStartedAt: data.trialStartedAt || u.trialStartedAt,
                        trialEndsAt: data.trialEndsAt || u.trialEndsAt,
                        proExpiresAt: data.proExpiresAt || null,
                        lastValidatedAt: new Date().toISOString()
                    });
                    this._saveSession(updated);
                    if (global.UI && typeof global.UI.renderSidebar === 'function') global.UI.renderSidebar();
                    const lic = this.getLicenseStatus();
                    this._toast(lic.isPro ? '¡Plan Pro activado correctamente!' : `Estado actualizado: ${lic.label}`, lic.isPro ? 'success' : 'info');
                } else {
                    this._toast('Aún no se encontró registro en la nube.', 'info');
                }
            } catch (e) {
                this._toast('No se pudo verificar en línea. Revisa tu conexión.', 'warning');
            }
            if (global.Router && global.Router.current === 'plan-pro') {
                global.Router.navigate('plan-pro');
            } else {
                this.openLicenseModal();
            }
        },

        selectPlan(planId) {
            this._state.selectedPlanId = planId;
            if (global.Router && global.Router.current === 'plan-pro') {
                const container = document.getElementById('content');
                if (container) {
                    container.innerHTML = this.renderPlanProView();
                    if (global.lucide) setTimeout(() => global.lucide.createIcons(), 20);
                }
            }
        },

        renderPlanProView() {
            const u = this.getCurrentUser();
            const lic = this.getLicenseStatus();
            const cursos = (global.Store && global.Store.get) ? (global.Store.get('cursos') || []) : [];
            const centersCount = new Set(cursos.map(c => String(c.centroEducativo || c.centro || '').trim().toUpperCase()).filter(Boolean)).size;
            const plans = this.CONFIG.plans || [];
            const selectedPlan = plans.find(p => p.id === this._state.selectedPlanId) || plans[2] || plans[0];

            const badgeBg = lic.badgeBg || '#ecfdf5';
            const badgeBorder = lic.badgeBorder || '#a7f3d0';
            const badgeColor = lic.badgeColor || '#047857';
            const crownHeroColor = lic.crownHeroColor || '#fde047';

            const features = [
                'Cursos y secciones ilimitados para todas tus asignaturas',
                'Múltiples Centros Educativos en una sola cuenta docente',
                'Reportes oficiales y Cuadro #1 SACE sin marca de prueba',
                'Respaldo en la nube y verificación instantánea de licencia',
                'Soporte prioritario directo por WhatsApp y correo'
            ];

            const waMsg = `Hola, quiero activar el Plan Pro (${selectedPlan ? selectedPlan.name + ' - ' + selectedPlan.price : 'Plan Pro'}) de Aula 360 HN.\nNombre: ${(u && u.name) || 'Docente'}\nCorreo: ${(u && u.email) || 'Sin sesión aún'}\nID: ${(u && u.uid) || 'N/A'}`;
            const waUrl = `https://wa.me/${this.CONFIG.supportWhatsapp}?text=${encodeURIComponent(waMsg)}`;

            return `
                <div class="fade-in" style="max-width:920px; margin:0 auto; padding:8px 4px 28px; display:flex; flex-direction:column; gap:18px;">
                    <!-- Hero Banner -->
                    <div style="background:#0b4fa3; color:#ffffff; border-radius:18px; padding:18px 18px; box-shadow:0 10px 26px rgba(11,79,163,0.20); position:relative; overflow:hidden;">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:12px;">
                                <div style="width:44px; height:44px; border-radius:13px; background:rgba(255,255,255,0.16); display:grid; place-items:center; flex-shrink:0;">
                                    <i data-lucide="crown" style="width:23px; height:23px; color:${crownHeroColor};"></i>
                                </div>
                                <div>
                                    <div style="font-size:11px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#bfdbfe;">Aula 360 HN · Plan Pro</div>
                                    <h2 style="margin:2px 0 0; font-size:20px; font-weight:900; color:#ffffff; line-height:1.2;">
                                        ${lic.isPro ? '¡Tu Plan Pro está Activo!' : 'Hazte Pro y desbloquea todo el potencial'}
                                    </h2>
                                </div>
                            </div>
                            <span style="padding:5px 12px; border-radius:999px; background:${badgeBg}; border:1px solid ${badgeBorder}; color:${badgeColor}; font-size:12px; font-weight:800;">
                                ${this._escapeHtml(lic.label)}
                            </span>
                        </div>
                        <p style="margin:11px 0 0; font-size:13px; line-height:1.45; color:rgba(255,255,255,0.90); max-width:720px;">
                            ${lic.isPro ? 'Acceso ilimitado a cursos, centros educativos, reportes oficiales SACE y respaldo en la nube.' : 'Ahorra tiempo y simplifica tu trabajo docente, organiza tu clase y lleva toda tu gestión escolar en un solo lugar.'}
                        </p>
                    </div>

                    <!-- Estado de cuenta actual -->
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:16px 18px; display:flex; justify-content:space-between; align-items:center; gap:14px; flex-wrap:wrap;">
                        ${u ? `
                            <div>
                                <div style="font-size:11px; font-weight:800; text-transform:uppercase; color:#64748b;">Cuenta Conectada</div>
                                <div style="font-size:15px; font-weight:900; color:#0f172a; margin-top:2px;">${this._escapeHtml(u.name || 'Docente')} <span style="font-weight:600; color:#475569; font-size:13px;">(${this._escapeHtml(u.email || '')})</span></div>
                                <div style="font-size:12px; color:#64748b; margin-top:4px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                                    <span>Cursos: <b>${lic.isPro ? cursos.length + ' / Ilimitados' : cursos.length + ' / ' + lic.maxCourses}</b></span>
                                    <span>&bull;</span>
                                    <span>Centros: <b>${lic.isPro ? centersCount + ' / Ilimitados' : centersCount + ' / ' + lic.maxCenters}</b></span>
                                    ${u.uid ? `<span>&bull;</span><span>ID: <code style="background:#f1f5f9; padding:1px 6px; border-radius:4px;">${this._escapeHtml(u.uid)}</code></span>
                                    <button type="button" onclick="navigator.clipboard && navigator.clipboard.writeText('${this._escapeHtml(u.uid)}'); UI && UI.toast && UI.toast('ID copiado', 'success');" style="border:none; background:none; color:#0b4fa3; font-weight:800; font-size:12px; cursor:pointer; padding:0;">Copiar ID</button>` : ''}
                                </div>
                            </div>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" onclick="AuthService.logout()" style="padding:8px 14px; border-radius:10px; border:1px solid #fecaca; background:#fef2f2; color:#b91c1c; font-size:12.5px; font-weight:800; cursor:pointer;">
                                    Cerrar sesión
                                </button>
                                <button type="button" onclick="AuthService.deleteAccount()" style="padding:8px 14px; border-radius:10px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-size:12.5px; font-weight:800; cursor:pointer;">
                                    Eliminar mi cuenta
                                </button>
                            </div>
                        ` : `
                            <div>
                                <div style="font-size:14px; font-weight:800; color:#0f172a;">Aún no has iniciado sesión en este dispositivo</div>
                                <div style="font-size:12.5px; color:#64748b; margin-top:2px;">${lic.isPro ? 'Vincula tu cuenta en 1 minuto para respaldar tu Plan Pro y sincronizar en otros dispositivos.' : `Crea tu cuenta gratis en 1 minuto para activar tu prueba de ${this.CONFIG.trialDays} días o vincular tu Plan Pro.`}</div>
                            </div>
                            <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
                                <button type="button" onclick="AuthService.openAuthModal('register')" style="width:100%; padding:11px 16px; border-radius:10px; border:none; background:#0b4fa3; color:#ffffff; font-size:13px; font-weight:800; cursor:pointer;">
                                    ${lic.isPro ? 'Vincular cuenta en la nube' : `Probar ${this.CONFIG.trialDays} días gratis sin tarjeta`}
                                </button>
                                <button type="button" onclick="AuthService.openAuthModal('login')" style="width:100%; padding:10px 14px; border-radius:10px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:13px; font-weight:700; cursor:pointer;">
                                    Iniciar sesión
                                </button>
                            </div>
                        `}
                    </div>

                    <!-- Checklist de beneficios -->
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:16px 18px; overflow:hidden;">
                        <div style="font-size:14px; font-weight:900; color:#0f172a; margin-bottom:12px;">¿Qué incluye Aula 360 HN Pro?</div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap:10px;">
                            ${features.map(f => `
                                <div style="display:flex; align-items:flex-start; gap:10px; font-size:13px; color:#334155; font-weight:600; min-width:0;">
                                    <span style="width:20px; height:20px; border-radius:999px; background:#dcfce7; color:#15803d; display:grid; place-items:center; flex-shrink:0; font-size:12px; font-weight:900;">✓</span>
                                    <span style="min-width:0; overflow-wrap:break-word;">${f}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    ${!lic.isPro ? `
                    <!-- Planes disponibles -->
                    <div>
                        <div style="font-size:14px; font-weight:900; color:#0f172a; margin-bottom:10px;">Elige el plan que mejor se adapte a tu año escolar:</div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:12px;">
                            ${plans.map(p => {
                                const isSel = selectedPlan && selectedPlan.id === p.id;
                                return `
                                <button type="button" onclick="AuthService.selectPlan('${p.id}')" style="text-align:left; padding:16px; border-radius:16px; border:${isSel ? '2px solid #0b4fa3' : '1.5px solid #e2e8f0'}; background:${isSel ? '#eff6ff' : '#ffffff'}; cursor:pointer; position:relative; transition:all 0.15s; box-shadow:${isSel ? '0 8px 20px rgba(11,79,163,0.12)' : 'none'};">
                                    ${p.badge ? `<span style="display:inline-block; margin-bottom:8px; padding:3px 8px; border-radius:999px; background:${p.id === 'vitalicio' ? '#fef3c7' : '#dbeafe'}; color:${p.id === 'vitalicio' ? '#92400e' : '#0b4fa3'}; font-size:10.5px; font-weight:800; text-transform:uppercase;">${p.badge}</span>` : '<div style="height:24px;"></div>'}
                                    <div style="font-size:15px; font-weight:900; color:#0f172a;">${p.name}</div>
                                    <div style="margin-top:6px; display:flex; align-items:baseline; gap:4px;">
                                        <span style="font-size:22px; font-weight:900; color:#0b4fa3;">${p.price}</span>
                                        <span style="font-size:12px; font-weight:700; color:#64748b;">${p.period}</span>
                                    </div>
                                    <div style="margin-top:6px; font-size:11.5px; color:#475569; line-height:1.35;">${p.note}</div>
                                </button>`;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Botón principal de activación -->
                    <div style="display:flex; flex-direction:column; gap:10px; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:16px; padding:18px;">
                        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="width:100%; max-width:440px; height:48px; border-radius:14px; background:#16a34a; color:#ffffff; font-size:15px; font-weight:900; display:flex; align-items:center; justify-content:center; gap:10px; text-decoration:none; box-shadow:0 8px 20px rgba(22,163,74,0.25);">
                            <i data-lucide="message-circle" style="width:20px; height:20px;"></i>
                            <span>Activar ${selectedPlan ? selectedPlan.name + ' (' + selectedPlan.price + ')' : 'Plan Pro'} por WhatsApp</span>
                        </a>
                        ${!u ? `
                        <button type="button" onclick="AuthService.openAuthModal('register')" style="width:100%; max-width:440px; height:44px; border-radius:12px; border:1.5px solid #0b4fa3; background:#ffffff; color:#0b4fa3; font-size:13.5px; font-weight:800; cursor:pointer;">
                            Probar ${this.CONFIG.trialDays} días gratis sin tarjeta
                        </button>` : ''}
                        <div style="font-size:12px; color:#64748b; text-align:center;">
                            También puedes escribirnos a <strong>${this.CONFIG.supportEmail}</strong> · Activación rápida sin perder tus datos.
                        </div>
                    </div>
                    ` : ''}

                    <!-- Restaurar / Verificar licencia -->
                    <div style="text-align:center; padding:4px 0 8px;">
                        ${!lic.isPro ? `<div style="font-size:13px; font-weight:700; color:#475569; margin-bottom:8px;">¿Ya eres usuario Pro o ya realizaste tu activación?</div>` : ''}
                        <button type="button" onclick="AuthService.refreshLicenseFromCloud()" style="width:100%; max-width:340px; height:42px; padding:0 16px; border-radius:12px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:13px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:8px;">
                            <i data-lucide="refresh-cw" style="width:15px; height:15px; flex-shrink:0;"></i>
                            <span>Verificar licencia en la nube</span>
                        </button>
                    </div>
                </div>
            `;
        },

        openLicenseModal() {
            const u = this.getCurrentUser();
            if (!u) {
                this.openAuthModal('register');
                return;
            }
            const lic = this.getLicenseStatus();
            const cursos = (global.Store && global.Store.get) ? (global.Store.get('cursos') || []) : [];
            const centersCount = new Set(cursos.map(c => String(c.centroEducativo || c.centro || '').trim().toUpperCase()).filter(Boolean)).size;

            const limitCoursesText = lic.isPro ? `${cursos.length} · Ilimitados` : `${cursos.length} de ${lic.maxCourses}`;
            const limitCentersText = lic.isPro ? `${centersCount} · Ilimitados` : `${centersCount} de ${lic.maxCenters}`;
            const exportText = lic.canExportClean ? 'Oficiales sin marca' : 'Con marca de prueba';
            const waMsg = `Hola, quiero activar el Plan Pro de Aula 360 HN.\nNombre: ${u.name || 'Docente'}\nCorreo: ${u.email || ''}\nID: ${u.uid || ''}`;
            const waUrl = `https://wa.me/${this.CONFIG.supportWhatsapp}?text=${encodeURIComponent(waMsg)}`;
            const planTitle = lic.isPro ? 'Plan Pro Activo' : (lic.isTrialActive ? 'Prueba Activa' : 'Plan Gratuito');

            const crownHeroColor = lic.crownHeroColor || '#fde047';
            const badgeBg = lic.badgeBg || '#ecfdf5';
            const badgeBorder = lic.badgeBorder || '#a7f3d0';
            const badgeColor = lic.badgeColor || '#047857';
            const daysBadge = (lic.isPro && lic.daysLeft && lic.daysLeft < 730) ? `${lic.daysLeft} días rest.` : '';

            const html = `
                <div style="display:flex;flex-direction:column;gap:10px;font-family:var(--a360-font-sans,system-ui,sans-serif);width:100%;box-sizing:border-box;">
                    <!-- Tarjeta compacta de suscripción -->
                    <div style="padding:14px;border-radius:16px;background:#0b4fa3;color:#ffffff;box-shadow:0 8px 20px rgba(11,79,163,0.18);overflow:hidden;box-sizing:border-box;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                                <div style="width:36px;height:36px;border-radius:10px;background:rgba(255,255,255,0.16);display:grid;place-items:center;flex-shrink:0;">
                                    <i data-lucide="crown" style="width:19px;height:19px;color:${crownHeroColor};"></i>
                                </div>
                                <div style="min-width:0;">
                                    <div style="font-size:10px;font-weight:800;letter-spacing:0.07em;text-transform:uppercase;color:#bfdbfe;">Mi Suscripción</div>
                                    <div style="font-size:16px;font-weight:800;letter-spacing:-0.015em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escapeHtml(lic.label)}</div>
                                </div>
                            </div>
                            ${daysBadge ? `<span style="padding:3px 9px;border-radius:999px;background:${badgeBg};border:1px solid ${badgeBorder};color:${badgeColor};font-size:11px;font-weight:800;white-space:nowrap;flex-shrink:0;">${daysBadge}</span>` : ''}
                        </div>

                        <div style="margin-top:10px;padding-top:9px;border-top:1px solid rgba(255,255,255,0.14);display:flex;flex-direction:column;gap:2px;">
                            <div style="font-size:13px;font-weight:700;color:#ffffff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this._escapeHtml(u.name || 'Docente')}</div>
                            <div style="font-size:11.5px;color:rgba(255,255,255,0.82);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this._escapeHtml(u.email || '')}</div>
                        </div>
                        ${u.uid ? `
                        <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(255,255,255,0.12);padding:5px 9px;border-radius:9px;font-size:11px;color:rgba(255,255,255,0.88);width:100%;box-sizing:border-box;overflow:hidden;">
                            <span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">ID: ${this._escapeHtml(u.uid)}</span>
                            <button type="button" onclick="navigator.clipboard && navigator.clipboard.writeText('${this._escapeHtml(u.uid)}'); UI && UI.toast && UI.toast('ID copiado', 'success');" style="border:none;background:none;color:#fde047;font-weight:800;font-size:11px;cursor:pointer;padding:0;flex-shrink:0;">Copiar</button>
                        </div>` : ''}

                        ${!lic.isPro ? `
                        <button type="button" onclick="AuthService.openPlansModal()" style="margin-top:10px;width:100%;height:38px;border-radius:10px;border:none;background:#fbbf24;color:#0f172a;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;font-family:inherit;">
                            <i data-lucide="crown" style="width:15px;height:15px;"></i>
                            <span>Ver planes</span>
                        </button>` : ''}
                    </div>

                    <!-- Acciones compactas -->
                    <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
                        <button type="button" onclick="AuthService.refreshLicenseFromCloud()" style="width:100%;background:#fff;border:none;border-bottom:1px solid #f1f5f9;padding:10px 14px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;font-family:inherit;">
                            <i data-lucide="refresh-cw" style="width:16px;height:16px;color:#0b4fa3;flex-shrink:0;"></i>
                            <span style="flex:1;font-size:13px;font-weight:700;color:#0f172a;">Verificar activación en la nube</span>
                            <i data-lucide="chevron-right" style="width:15px;height:15px;color:#94a3b8;flex-shrink:0;"></i>
                        </button>
                        <button type="button" onclick="AuthService.openLegalModal('terminos')" style="width:100%;background:#fff;border:none;padding:10px 14px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;font-family:inherit;">
                            <i data-lucide="scale" style="width:16px;height:16px;color:#64748b;flex-shrink:0;"></i>
                            <span style="flex:1;font-size:13px;font-weight:600;color:#1e293b;">Términos, Privacidad e IA</span>
                            <i data-lucide="chevron-right" style="width:15px;height:15px;color:#94a3b8;flex-shrink:0;"></i>
                        </button>
                    </div>

                    <!-- Acciones de sesión en una sola fila -->
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 0;">
                        <button type="button" onclick="AuthService.logout()" style="background:none;border:none;color:#dc2626;font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:4px 6px;">
                            <i data-lucide="log-out" style="width:14px;height:14px;"></i> Cerrar sesión
                        </button>
                        <button type="button" onclick="AuthService.deleteAccount()" style="background:none;border:none;color:#94a3b8;font-size:12px;font-weight:600;cursor:pointer;padding:4px 6px;">
                            Eliminar cuenta
                        </button>
                    </div>
                </div>
            `;

            if (global.UI && UI.modal) {
                UI.modal('Cuenta y Licencia', html, '', { dialog: true, maxWidth: '410px', bodyPadding: '12px' });
                if (global.lucide) setTimeout(() => global.lucide.createIcons(), 30);
            }
        },

        openPlansModal(planId) {
            const u = this.getCurrentUser() || {};
            const lic = this.getLicenseStatus();
            const activePlanId = planId || this._state.selectedPlanId || 'anual';
            this._state.selectedPlanId = activePlanId;
            const plans = this.CONFIG.plans || [];
            const selPlan = plans.find(p => p.id === activePlanId) || plans[2] || { id: 'anual', name: 'Anual', price: 'L 990', period: '/ año', note: 'Equivale a L 82.50 al mes' };
            const isAnual = activePlanId === 'anual';
            const waMsg = `Hola, quiero activar el Plan Pro (${selPlan.name} — ${selPlan.price} ${selPlan.period}) de Aula 360 HN.\nNombre: ${u.name || 'Docente'}\nCorreo: ${u.email || ''}\nID: ${u.uid || ''}`;
            const waUrl = `https://wa.me/${this.CONFIG.supportWhatsapp}?text=${encodeURIComponent(waMsg)}`;

            const checkItem = (txt) => `
                <div style="display:flex;align-items:flex-start;gap:9px;font-size:13px;color:#334155;line-height:1.4;">
                    <span style="width:18px;height:18px;border-radius:50%;background:#16a34a;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                    </span>
                    <span>${txt}</span>
                </div>
            `;

            const freeFeatures = [
                'Crear 1 centro educativo',
                'Crear 1 curso',
                'Control de matrícula (con importación Excel)',
                'Toma de asistencia diaria',
                'Registro de conducta',
                'Cuadro Controlador básico',
                'Pizarra interactiva',
                'Horario personal'
            ];

            const proSections = [
                {
                    title: 'Gestión',
                    items: [
                        'Jornalización HN automática',
                        'Planificación Semanal y Diaria (DCNB y Acuerdo N.º 0158-SE-2025 en Word y PDF horizontal)',
                        'Plan Pizarra HN interactivo',
                        'Agenda Escolar',
                        'Equipos de Trabajo automáticos',
                        'Roles de Aseo',
                        'Organización y Directivas de Grado',
                        'Librería Digital (libros y PDFs)',
                        'Comunicados a Padres de Familia'
                    ]
                },
                {
                    title: 'Evaluación',
                    items: [
                        'Diseño de Instrumentos de Evaluación (Exámenes, Rúbricas y Hojas de Trabajo)',
                        'Cuadro Controlador completo',
                        'Tabulación de Pruebas Diagnósticas (Español y Matemáticas)',
                        'Pruebas Formativas (Español y Matemáticas)',
                        'Planes de Recuperación'
                    ]
                },
                {
                    title: 'Personalidad y Seguimiento',
                    items: [
                        'Toma de Asistencia diaria y estadísticas',
                        'Control de Conducta (escala oficial 2–4)',
                        'Módulo de Alertas tempranas (SART)',
                        'Bitácoras docentes y ficha integral del alumno'
                    ]
                },
                {
                    title: 'Cursos, Reportes y Respaldo',
                    items: [
                        'Centros educativos y Cursos ilimitados',
                        'Control de Matrículas con importación Excel',
                        'Horario Personal y Horario de Aseo',
                        '14 formatos de Reportes Oficiales sin marca de agua (Cuadro #1, SACE Formatos A y B, Parte Mensual y Boletas)',
                        'Asistente Tutor 360° y Respaldo en la Nube / Google Drive'
                    ]
                }
            ];

            const renderProSectionsHtml = proSections.map(sec => `
                <div style="margin-top:4px;">
                    <div style="font-size:11.5px;font-weight:700;color:#0b4fa3;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:7px;">${sec.title}</div>
                    <div style="display:flex;flex-direction:column;gap:7px;">
                        ${sec.items.map(checkItem).join('')}
                    </div>
                </div>
            `).join('');

            const html = `
                <div style="display:flex;flex-direction:column;gap:16px;font-family:var(--a360-font-sans,system-ui,sans-serif);">
                    <!-- Encabezado limpio -->
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <button type="button" onclick="AuthService.openLicenseModal()" style="width:30px;height:30px;border-radius:50%;border:none;background:#f1f5f9;color:#475569;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;" title="Volver">
                            <i data-lucide="arrow-left" style="width:15px;height:15px;"></i>
                        </button>
                        <div style="font-size:15.5px;font-weight:700;color:#0f172a;letter-spacing:-0.015em;flex:1;text-align:center;white-space:nowrap;">Mejora tu Suscripción</div>
                        <button type="button" onclick="UI.closeModal()" style="width:30px;height:30px;border-radius:50%;border:none;background:#f1f5f9;color:#64748b;font-size:12.5px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;" title="Cerrar">✕</button>
                    </div>

                    <!-- Switch Mensual / Anual -->
                    <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
                        <div style="display:inline-flex;align-items:center;gap:12px;">
                            <button type="button" onclick="AuthService.openPlansModal('mensual')" style="background:none;border:none;font-size:13.5px;font-weight:${!isAnual ? '700' : '500'};color:${!isAnual ? '#0b4fa3' : '#94a3b8'};cursor:pointer;padding:2px 4px;">Mensual</button>
                            <button type="button" onclick="AuthService.openPlansModal('${isAnual ? 'mensual' : 'anual'}')" aria-label="Cambiar periodo" style="width:46px;height:26px;border-radius:999px;border:none;background:${isAnual ? '#0b4fa3' : '#cbd5e1'};padding:3px;display:flex;align-items:center;justify-content:${isAnual ? 'flex-end' : 'flex-start'};cursor:pointer;transition:all 0.2s;">
                                <span style="width:20px;height:20px;border-radius:50%;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,0.2);"></span>
                            </button>
                            <button type="button" onclick="AuthService.openPlansModal('anual')" style="background:none;border:none;font-size:13.5px;font-weight:${isAnual ? '700' : '500'};color:${isAnual ? '#0b4fa3' : '#94a3b8'};cursor:pointer;padding:2px 4px;">Anual</button>
                        </div>
                        <div style="font-size:11.5px;color:#94a3b8;text-align:center;line-height:1.4;max-width:340px;">
                            Sin cobros ocultos. Al activar aceptas los <button type="button" onclick="AuthService.openLegalModal('terminos')" style="background:none;border:none;color:#0b4fa3;font-weight:600;font-size:11.5px;padding:0;cursor:pointer;">Términos y Privacidad</button> de Aula 360 HN.
                        </div>
                    </div>

                    <!-- Tarjeta Plan Profesional (Pro) -->
                    <div style="position:relative;border:1.5px solid #f59e0b;border-radius:20px;padding:20px 18px 18px;background:#ffffff;box-shadow:0 8px 24px rgba(245,158,11,0.10);margin-top:6px;">
                        <div style="position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:#fbbf24;color:#0f172a;font-size:11.5px;font-weight:700;padding:3px 14px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 6px rgba(245,158,11,0.25);">
                            ★ Más Popular
                        </div>
                        <div style="font-size:17px;font-weight:700;color:#0b4fa3;margin-bottom:10px;">Profesional (Pro)</div>

                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
                            ${plans.filter(p => p.id === 'mensual' || p.id === 'anual').map(p => {
                                const active = p.id === activePlanId;
                                return `
                                <button type="button" onclick="AuthService.openPlansModal('${p.id}')" style="text-align:left;padding:10px 10px;border-radius:12px;border:1.5px solid ${active ? '#0b4fa3' : '#e2e8f0'};background:${active ? '#f0f7ff' : '#f8fafc'};cursor:pointer;font-family:inherit;min-width:0;">
                                    <div style="font-size:11px;font-weight:600;color:${active ? '#0b4fa3' : '#64748b'};">${p.name}</div>
                                    <div style="font-size:15px;font-weight:800;color:${active ? '#0b4fa3' : '#334155'};margin-top:2px;white-space:nowrap;">${p.price}<span style="font-size:11px;font-weight:500;">${p.period}</span></div>
                                </button>`;
                            }).join('')}
                        </div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
                            ${plans.filter(p => p.id === 'trimestral' || p.id === 'vitalicio').map(p => {
                                const active = p.id === activePlanId;
                                const shortName = p.id === 'vitalicio' ? 'Vitalicio' : p.name;
                                return `
                                <button type="button" onclick="AuthService.openPlansModal('${p.id}')" style="padding:7px 8px;border-radius:10px;border:1px solid ${active ? '#0b4fa3' : '#e2e8f0'};background:${active ? '#eff6ff' : '#ffffff'};color:${active ? '#0b4fa3' : '#64748b'};font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;text-align:center;">
                                    ${shortName} · <strong>${p.price}</strong>
                                </button>`;
                            }).join('')}
                        </div>

                        <div style="font-size:12px;font-weight:600;color:#16a34a;margin-bottom:10px;">
                            ${selPlan.id === 'anual' ? 'Equivale a L 82.50/mes · Ahorra 31%' : (selPlan.note || '')}
                        </div>
                        <div style="display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:#f1f5f9;color:#0b4fa3;font-size:12px;font-weight:600;margin-bottom:14px;">
                            ⚡ Ilimitado · Todos los centros y módulos
                        </div>

                        <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:16px;">
                            ${checkItem('<strong>Todo lo del plan Gratuito</strong>, y además:')}
                            ${renderProSectionsHtml}
                        </div>

                        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="width:100%;height:45px;border-radius:12px;background:#0b4fa3;color:#ffffff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;box-shadow:0 6px 16px rgba(11,79,163,0.22);">
                            <i data-lucide="crown" style="width:16px;height:16px;"></i>
                            <span>Activar ${this._escapeHtml(selPlan.name)} (${this._escapeHtml(selPlan.price)})</span>
                        </a>
                    </div>

                    <!-- Tarjeta Plan Gratuito -->
                    <div style="position:relative;border:1px solid #e2e8f0;border-radius:20px;padding:18px;background:#ffffff;margin-top:4px;">
                        ${!lic.isPro ? `
                        <div style="position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#f1f5f9;color:#64748b;font-size:11px;font-weight:600;padding:3px 12px;border-radius:999px;border:1px solid #e2e8f0;white-space:nowrap;">
                            Tu plan actual
                        </div>` : ''}
                        <div style="font-size:15px;font-weight:700;color:#1e293b;">Gratuito</div>
                        <div style="font-size:24px;font-weight:800;color:#0b4fa3;line-height:1.15;margin-top:2px;">Gratis</div>
                        <div style="font-size:12px;font-weight:600;color:#16a34a;margin-top:4px;">Gratis para siempre · Ideal para comenzar</div>
                        <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:#f1f5f9;color:#0b4fa3;font-size:11.5px;font-weight:600;margin:10px 0 12px;">
                            ⚡ 1 centro educativo · 1 curso
                        </div>
                        <div style="display:flex;flex-direction:column;gap:8px;">
                            ${freeFeatures.map(checkItem).join('')}
                        </div>
                    </div>
                </div>
            `;

            if (global.UI && UI.modal) {
                UI.modal('', html, '', { dialog: true, maxWidth: '460px', noTopBar: true, bodyPadding: '16px 14px 18px' });
                if (global.lucide) setTimeout(() => global.lucide.createIcons(), 30);
            }
        },

        renderSocialView() {
            const links = this.CONFIG.socialLinks || {};
            const waUrl = `https://wa.me/${this.CONFIG.supportWhatsapp}?text=${encodeURIComponent('Hola, vengo desde la app Aula 360 HN.')}`;
            const mailUrl = `mailto:${this.CONFIG.supportEmail}?subject=${encodeURIComponent('Consulta desde Aula 360 HN')}`;

            const brandSvgs = {
                facebook: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
                tiktok: '<svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.71a8.21 8.21 0 0 0 4.76 1.52V6.79a4.85 4.85 0 0 1-1-.1z"/></svg>',
                instagram: '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
                youtube: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/></svg>',
                whatsapp: '<svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38z"/></svg>',
                mail: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
            };

            const cards = [
                {
                    name: 'Facebook',
                    handle: 'Aula 360 HN',
                    desc: 'Novedades, guías rápidas, lanzamientos y comunidad docente en Honduras.',
                    url: links.facebook || '',
                    svg: brandSvgs.facebook,
                    bg: 'linear-gradient(135deg, #1877f2 0%, #0d5bd9 100%)',
                    btnText: 'Seguir en Facebook'
                },
                {
                    name: 'TikTok',
                    handle: '@aula360.hn',
                    desc: 'Tips rápidos, tutoriales cortos y trucos diarios para ahorrar tiempo en el aula.',
                    url: links.tiktok || '',
                    svg: brandSvgs.tiktok,
                    bg: 'linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #e11d48 100%)',
                    btnText: 'Seguir en TikTok'
                },
                {
                    name: 'Instagram',
                    handle: '@aula360hn',
                    desc: 'Consejos visuales, historias del aula y novedades en formato corto.',
                    url: links.instagram || '',
                    svg: brandSvgs.instagram,
                    bg: 'linear-gradient(135deg, #f58529 0%, #dd2a7b 55%, #8134af 100%)',
                    btnText: 'Seguir en Instagram'
                },
                {
                    name: 'YouTube',
                    handle: 'Aula 360 HN',
                    desc: 'Tutoriales de uso de los módulos de la aplicación para explotar todo su potencial.',
                    url: links.youtube || '',
                    svg: brandSvgs.youtube,
                    bg: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
                    btnText: 'Ver canal en YouTube'
                },
                {
                    name: 'WhatsApp Oficial',
                    handle: `+${this.CONFIG.supportWhatsapp}`,
                    desc: 'Canal directo para activar tu Plan Pro y consultar planes disponibles.',
                    url: waUrl,
                    svg: brandSvgs.whatsapp,
                    bg: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
                    btnText: 'Escribir por WhatsApp'
                },
                {
                    name: 'Correo de Soporte',
                    handle: this.CONFIG.supportEmail,
                    desc: 'Atención técnica personalizada, sugerencias y soporte de cuentas.',
                    url: mailUrl,
                    svg: brandSvgs.mail,
                    bg: 'linear-gradient(135deg, #0f766e 0%, #064e3b 100%)',
                    btnText: 'Enviar correo'
                }
            ];

            return `
                <div class="fade-in" style="max-width:920px; margin:0 auto; padding:8px 4px 28px; display:flex; flex-direction:column; gap:18px;">
                    <div style="background:linear-gradient(135deg, #064e3b 0%, #047857 55%, #0d9488 100%); color:#ffffff; border-radius:20px; padding:24px 22px; box-shadow:0 12px 30px rgba(4,120,87,0.2);">
                        <div style="font-size:11px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#a7f3d0;">Comunidad Docente</div>
                        <h2 style="margin:4px 0 6px; font-size:22px; font-weight:900; color:#ffffff; line-height:1.2;">Conecta con Aula 360 HN</h2>
                        <p style="margin:0; font-size:13.5px; line-height:1.55; color:#ecfdf5; max-width:680px;">
                            Ahorra tiempo en tu labor docente. Síguenos en nuestras redes oficiales para ver tutoriales, actualizaciones y novedades pensadas para maestros por un maestro.
                        </p>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:14px;">
                        ${cards.map(c => {
                            const hasUrl = Boolean(c.url);
                            return `
                            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:18px; padding:18px; display:flex; flex-direction:column; justify-content:space-between; gap:14px; box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                                <div>
                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;">
                                        <div style="display:flex; align-items:center; gap:12px;">
                                            <div style="width:44px; height:44px; border-radius:12px; background:${c.bg}; color:#ffffff; display:grid; place-items:center; flex-shrink:0;">
                                                ${c.svg}
                                            </div>
                                            <div>
                                                <div style="font-size:15px; font-weight:900; color:#0f172a;">${c.name}</div>
                                                <div style="font-size:12px; font-weight:700; color:#64748b;">${this._escapeHtml(c.handle)}</div>
                                            </div>
                                        </div>
                                        ${!hasUrl ? '<span style="padding:3px 8px; border-radius:999px; background:#f1f5f9; color:#64748b; font-size:10.5px; font-weight:800;">Próximamente</span>' : ''}
                                    </div>
                                    <p style="margin:0; font-size:13px; color:#475569; line-height:1.45;">${c.desc}</p>
                                </div>
                                ${hasUrl ? `
                                    <a href="${c.url}" target="_blank" rel="noopener noreferrer" style="height:40px; border-radius:11px; background:${c.bg}; color:#ffffff; font-size:13px; font-weight:800; display:flex; align-items:center; justify-content:center; gap:8px; text-decoration:none;">
                                        <span>${c.btnText}</span>
                                        <i data-lucide="external-link" style="width:15px; height:15px;"></i>
                                    </a>
                                ` : `
                                    <button type="button" onclick="UI && UI.toast && UI.toast('Muy pronto estará disponible nuestro canal de ${c.name}', 'info')" style="height:40px; border-radius:11px; border:1px solid #cbd5e1; background:#f8fafc; color:#64748b; font-size:13px; font-weight:700; cursor:pointer;">
                                        Próximamente
                                    </button>
                                `}
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            `;
        }
    };

    global.AuthService = AuthService;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => AuthService.init());
    } else {
        AuthService.init();
    }
})(window);
