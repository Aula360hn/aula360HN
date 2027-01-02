/**
 * jornalizacion.js — Módulo Oficial de Jornalización Didáctica SEDUC / DCNEB Honduras (Aula 360 HN)
 * Modelo 8 + 1 Semanas:
 * - Semanas 1 a 8: Desarrollo de lecciones y contenidos subdivididos por H/C semanales (1/N..N/N)
 *   + Bloque transversal en Semana 4 para Aplicación de Examen 1.
 * - Semana 9 (Lunes a Viernes): Bloqueada exclusivamente para Evaluación de Cierre de Parcial (Examen 2).
 * - Matriz exacta de 9 columnas + Lista de Cotejo (Lecciones 1–8) + Cuadro Resumen 100% + Puente a Planificación HN.
 */
(function () {
    const STORAGE_JORNS = 'a360_jornalizaciones_v1';
    const STORAGE_SUBJECTS = 'a360_custom_subjects_v1';

    const DIAS_SEMANA = [
        { idx: 1, letra: 'L', corto: 'Lun', nombre: 'Lunes' },
        { idx: 2, letra: 'M', corto: 'Mar', nombre: 'Martes' },
        { idx: 3, letra: 'M', corto: 'Mié', nombre: 'Miércoles' },
        { idx: 4, letra: 'J', corto: 'Jue', nombre: 'Jueves' },
        { idx: 5, letra: 'V', corto: 'Vie', nombre: 'Viernes' }
    ];

    const CRITERIOS_COTEJO = [
        'Completa la actividad',
        'Comprende el contenido',
        'Aplica los contenidos',
        'Usa vocabulario adecuado',
        'Presenta coherencia',
        'Sigue instrucciones'
    ];

    const EFEMERIDES_HN = {
        '01-01': { label: 'Año Nuevo', feriado: true },
        '01-25': { label: 'Día de la Mujer Hondureña', feriado: false },
        '02-01': { label: 'Inicio del Año Escolar (Calendario Académico SEDUC)', feriado: false },
        '02-03': { label: 'Día de la Virgen de Suyapa (Patrona de Honduras)', feriado: true },
        '02-14': { label: 'Día del Amor y la Amistad', feriado: false },
        '02-21': { label: 'Día Internacional de la Lengua Materna', feriado: false },
        '03-08': { label: 'Día Internacional de la Mujer', feriado: false },
        '03-19': { label: 'Día del Padre Hondureño', feriado: false },
        '03-21': { label: 'Día Mundial de la Poesía', feriado: false },
        '03-22': { label: 'Día Mundial del Agua', feriado: false },
        '04-07': { label: 'Día Mundial de la Salud', feriado: false },
        '04-14': { label: 'Día de las Américas', feriado: true },
        '04-22': { label: 'Día Internacional de la Tierra', feriado: false },
        '04-23': { label: 'Día del Idioma Español y del Libro', feriado: false },
        '05-01': { label: 'Día Internacional del Trabajador', feriado: true },
        '05-02': { label: 'Día Internacional contra el Acoso Escolar (Bullying)', feriado: false },
        '05-10': { label: 'Día de la Madre Hondureña', feriado: false },
        '05-15': { label: 'Día Internacional de la Familia', feriado: false },
        '05-30': { label: 'Día del Árbol Nacional de Honduras', feriado: false },
        '06-05': { label: 'Día Mundial del Medio Ambiente', feriado: false },
        '06-09': { label: 'Natalicio de José Trinidad Cabañas', feriado: false },
        '06-11': { label: 'Día del Estudiante Hondureño', feriado: false },
        '06-28': { label: 'Día Nacional de la Guara Roja y Venado Cola Blanca', feriado: false },
        '07-14': { label: 'Día de la Hondureñidad', feriado: false },
        '07-20': { label: 'Día de Lempira (Identidad Nacional)', feriado: false },
        '08-03': { label: 'Día de la Bandera de la Raza', feriado: false },
        '08-09': { label: 'Día Internacional de los Pueblos Indígenas', feriado: false },
        '08-22': { label: 'Día Mundial del Folclore', feriado: false },
        '09-01': { label: 'Día de la Bandera Nacional de Honduras', feriado: false },
        '09-08': { label: 'Día Internacional de la Alfabetización', feriado: false },
        '09-10': { label: 'Día del Niño Hondureño', feriado: false },
        '09-15': { label: 'Día de la Independencia Patria', feriado: true },
        '09-17': { label: 'Día del Maestro Hondureño', feriado: false },
        '09-21': { label: 'Día Internacional de la Paz', feriado: false },
        '09-28': { label: 'Llegada de los Pliegos de Independencia', feriado: false },
        '10-03': { label: 'Nacimiento de Francisco Morazán / Día del Soldado', feriado: true },
        '10-12': { label: 'Día de la Raza / Encuentro de Dos Mundos', feriado: true },
        '10-16': { label: 'Día Mundial de la Alimentación', feriado: false },
        '10-21': { label: 'Día de las Fuerzas Armadas', feriado: true },
        '10-24': { label: 'Día de las Naciones Unidas', feriado: false },
        '11-01': { label: 'Día de Todos los Santos', feriado: false },
        '11-02': { label: 'Día de los Difuntos', feriado: false },
        '11-20': { label: 'Día Universal de los Derechos del Niño', feriado: false },
        '11-22': { label: 'Natalicio de José Cecilio del Valle', feriado: false },
        '12-09': { label: 'Día Internacional contra la Corrupción', feriado: false },
        '12-10': { label: 'Día Internacional de los Derechos Humanos', feriado: false },
        '12-11': { label: 'Día Internacional de las Montañas', feriado: false },
        '12-18': { label: 'Día Internacional del Migrante', feriado: false },
        '12-24': { label: 'Víspera de Navidad (Asueto)', feriado: true },
        '12-25': { label: 'Navidad', feriado: true },
        '12-31': { label: 'Víspera de Año Nuevo (Asueto)', feriado: true }
    };

    window.Views = window.Views || {};
    Views.Jornalizacion = {
        viewMode: 'editor', // 'editor' | 'history'
        draft: null,
        _catEsp7: null,
        _catEsp8: null,
        _catEsp9: null,
        _catIng7: null,
        _catIng8: null,
        _catSoc7: null,
        _catSoc9: null,
        _catMat7: null,
        _catMat8: null,
        _catMat9: null,
        _openPanels: { dias: false, examenes: false, eventos: false },

        toggleConfigPanel: function (key) {
            if (!this._openPanels) this._openPanels = { dias: false, examenes: false, eventos: false };
            this._openPanels[key] = !this._openPanels[key];
            this.render();
        },

        _loadLocalCatalogJson: function (baseFile, querySuffix) {
            const tryXhr = (url) => new Promise((resolve) => {
                try {
                    const xhr = new XMLHttpRequest();
                    xhr.open('GET', url, true);
                    xhr.onreadystatechange = function () {
                        if (xhr.readyState !== 4) return;
                        if ((xhr.status === 200 || (xhr.status === 0 && xhr.responseText)) && xhr.responseText) {
                            try { resolve(JSON.parse(xhr.responseText)); return; } catch (_) {}
                        }
                        resolve(null);
                    };
                    xhr.onerror = () => resolve(null);
                    xhr.send();
                } catch (_) {
                    resolve(null);
                }
            });
            const tryFetch = (url) => {
                try {
                    if (typeof fetch !== 'function') return Promise.resolve(null);
                    return fetch(url).then(r => (r && r.ok) ? r.json() : null).catch(() => null);
                } catch (_) {
                    return Promise.resolve(null);
                }
            };
            const isHttp = typeof location !== 'undefined' && /^https?:$/i.test(location.protocol || '');
            const urlWithQuery = querySuffix ? `${baseFile}${querySuffix}` : baseFile;
            if (isHttp) {
                return tryFetch(urlWithQuery)
                    .then(json => json || tryFetch(baseFile))
                    .then(json => json || tryXhr(baseFile));
            }
            // En Android WebView (capacitor:// o file://), fetch() rechaza el esquema personalizado; XMLHttpRequest sí carga assets locales
            return tryXhr(baseFile)
                .then(json => json || tryXhr(urlWithQuery))
                .then(json => json || tryFetch(baseFile));
        },

        _preloadCatalogEsp7: function () {
            if (this._catEsp7) return Promise.resolve(this._catEsp7);
            return this._loadLocalCatalogJson('catalogo_espanol_7.json', '?v=20261212130000')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catEsp7 = json; return this._catEsp7; })
                .catch(() => null);
        },

        _preloadCatalogEsp8: function () {
            if (this._catEsp8) return Promise.resolve(this._catEsp8);
            return this._loadLocalCatalogJson('catalogo_espanol_8.json', '?v=20261212130000')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catEsp8 = json; return this._catEsp8; })
                .catch(() => null);
        },

        _preloadCatalogEsp9: function () {
            if (this._catEsp9) return Promise.resolve(this._catEsp9);
            return this._loadLocalCatalogJson('catalogo_espanol_9.json', '?v=20261212130000')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catEsp9 = json; return this._catEsp9; })
                .catch(() => null);
        },

        _preloadCatalogIng7: function () {
            if (this._catIng7) return Promise.resolve(this._catIng7);
            return this._loadLocalCatalogJson('catalogo_ingles_7.json', '?v=20261221143000')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catIng7 = json; return this._catIng7; })
                .catch(() => null);
        },

        _preloadCatalogIng8: function () {
            if (this._catIng8) return Promise.resolve(this._catIng8);
            return this._loadLocalCatalogJson('catalogo_ingles_8.json', '?v=20261221143000')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catIng8 = json; return this._catIng8; })
                .catch(() => null);
        },

        _preloadCatalogSoc7: function () {
            if (this._catSoc7) return Promise.resolve(this._catSoc7);
            return this._loadLocalCatalogJson('catalogo_sociales_7.json', '?v=20270101171500')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catSoc7 = json; return this._catSoc7; })
                .catch(() => null);
        },

        _preloadCatalogSoc9: function () {
            if (this._catSoc9) return Promise.resolve(this._catSoc9);
            return this._loadLocalCatalogJson('catalogo_sociales_9.json', '?v=20261219010500')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catSoc9 = json; return this._catSoc9; })
                .catch(() => null);
        },

        _preloadCatalogMat7: function () {
            if (this._catMat7) return Promise.resolve(this._catMat7);
            return this._loadLocalCatalogJson('catalogo_matematicas_7.json', '?v=20270101151200')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catMat7 = json; return this._catMat7; })
                .catch(() => null);
        },

        _preloadCatalogMat8: function () {
            if (this._catMat8) return Promise.resolve(this._catMat8);
            return this._loadLocalCatalogJson('catalogo_matematicas_8.json', '?v=20270101160500')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catMat8 = json; return this._catMat8; })
                .catch(() => null);
        },

        _preloadCatalogMat9: function () {
            if (this._catMat9) return Promise.resolve(this._catMat9);
            return this._loadLocalCatalogJson('catalogo_matematicas_9.json', '?v=20270101164500')
                .then(json => { if (json && Array.isArray(json.lecciones)) this._catMat9 = json; return this._catMat9; })
                .catch(() => null);
        },

        _getCatalogGradeNum: function (gradoRaw) {
            const clean = String(gradoRaw || '').toLowerCase();
            if (/\b9\s*[°º]?\b|9no|noven/.test(clean)) return '9';
            if (/\b8\s*[°º]?\b|8vo|octav/.test(clean)) return '8';
            if (/\b7\s*[°º]?\b|7mo|s[eé]ptim/.test(clean)) return '7';
            return '';
        },

        _getCatalogFor: function (asignatura, grado) {
            const asig = String(asignatura || '').toLowerCase();
            const g = this._getCatalogGradeNum(grado);
            if (/matem[aá]tic|math/.test(asig)) {
                if (g === '8') return this._catMat8;
                if (g === '9') return this._catMat9;
                return (!g || g === '7') ? this._catMat7 : null;
            }
            if (/social|ccss|eess/.test(asig)) {
                if (g === '7') return this._catSoc7;
                return (!g || g === '9') ? this._catSoc9 : null;
            }
            if (/ingl[eé]s|english/.test(asig)) {
                if (g === '8') return this._catIng8;
                return (!g || g === '7') ? this._catIng7 : null;
            }
            if (asig.includes('espa')) {
                if (g === '7') return this._catEsp7;
                if (g === '9') return this._catEsp9;
                if (!g || g === '8') return this._catEsp8;
            }
            return null;
        },

        _preloadCatalogFor: function (asignatura, grado) {
            const asig = String(asignatura || '').toLowerCase();
            const g = this._getCatalogGradeNum(grado);
            if (/matem[aá]tic|math/.test(asig)) {
                if (g === '8') return this._preloadCatalogMat8();
                if (g === '9') return this._preloadCatalogMat9();
                return (!g || g === '7') ? this._preloadCatalogMat7() : Promise.resolve(null);
            }
            if (/social|ccss|eess/.test(asig)) {
                if (g === '7') return this._preloadCatalogSoc7();
                return (!g || g === '9') ? this._preloadCatalogSoc9() : Promise.resolve(null);
            }
            if (/ingl[eé]s|english/.test(asig)) {
                if (g === '8') return this._preloadCatalogIng8();
                return (!g || g === '7') ? this._preloadCatalogIng7() : Promise.resolve(null);
            }
            if (asig.includes('espa')) {
                if (g === '7') return this._preloadCatalogEsp7();
                if (g === '9') return this._preloadCatalogEsp9();
                if (!g || g === '8') return this._preloadCatalogEsp8();
            }
            return Promise.resolve(null);
        },

        _getStoreRef: function () {
            try { return (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null); }
            catch (_) { return window.Store || null; }
        },
        _getStoreSnapshot: function () {
            const st = this._getStoreRef();
            if (st && st.data) return st.data;
            try { return JSON.parse(localStorage.getItem('gdhndata_v1') || '{}') || {}; } catch (_) { return {}; }
        },
        _getCoursesList: function () {
            const st = this._getStoreRef();
            if (st && typeof st.get === 'function') {
                const arr = st.get('cursos');
                if (Array.isArray(arr) && arr.length) return arr;
            }
            const sd = this._getStoreSnapshot();
            return Array.isArray(sd.cursos) ? sd.cursos : [];
        },
        _formatCourseLabel: function (cr) {
            const g = String((cr && (cr.grado || cr.nombre)) || '').trim();
            const s = String((cr && cr.seccion) || '').trim();
            if (!s) return g;
            const escS = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (new RegExp('(^|\\s|·|-)' + escS + '$', 'i').test(g) || g.toLowerCase().includes('sec. ' + s.toLowerCase())) {
                return g;
            }
            return g ? `${g} · Sec. ${s}` : `Sec. ${s}`;
        },
        _getUniqueCourses: function () {
            const seen = new Set();
            const out = [];
            this._getCoursesList().forEach(cr => {
                if (!cr) return;
                const label = this._formatCourseLabel(cr);
                const key = label.toLowerCase().replace(/\s+/g, ' ').trim();
                if (!key || seen.has(key)) return;
                seen.add(key);
                out.push({ ...cr, _label: label });
            });
            return out;
        },
        _getConfiguredCenters: function () {
            const out = [];
            const add = (nom, jornada) => {
                const clean = String(nom || '').trim();
                if (!clean || out.some(x => x.nombre.toLowerCase() === clean.toLowerCase())) return;
                out.push({ nombre: clean, jornada: String(jornada || '').trim() });
            };
            const sd = this._getStoreSnapshot();
            if (Array.isArray(sd.centrosEducativos)) {
                sd.centrosEducativos.forEach(ct => add(typeof ct === 'string' ? ct : (ct.nombre || ct.centroEducativo || ct.name), ct && (ct.jornada || ct.tipoJornada)));
            }
            const ca = sd.configAcademica || sd.config || {};
            if (ca.centroEducativo) add(ca.centroEducativo, ca.jornada);
            this._getCoursesList().forEach(c => { if (c && c.centroEducativo) add(c.centroEducativo, c.jornada); });
            return out;
        },
        _getDocenteReal: function () {
            const sd = this._getStoreSnapshot();
            const pd = sd.perfilDocente || {};
            const ca = sd.configAcademica || sd.config || {};
            const cand = (pd.nombre || ca.docente || ca.nombreDocente || '').trim();
            return cand === 'Docente' ? '' : cand;
        },
        _getDirectorReal: function (nombreCentro) {
            try {
                const sd = this._getStoreSnapshot();
                const list = Array.isArray(sd.centrosEducativos) ? sd.centrosEducativos : [];
                const target = String(nombreCentro || (this.draft && this.draft.centro) || '').trim().toLowerCase();
                const found = list.find(ct => ct && typeof ct === 'object' && String(ct.nombre || ct.centroEducativo || ct.name || '').trim().toLowerCase() === target) || list[0] || null;
                const ca = sd.configAcademica || sd.config || {};
                const pd = sd.perfilDocente || {};
                const cand = String(
                    (found && (found.director || found.nombreDirector || found.directora || found.directorCentro)) ||
                    ca.director || ca.nombreDirector || ca.directora ||
                    pd.director || sd.director || ''
                ).trim();
                return cand;
            } catch (_) { return ''; }
        },

        _toThirdPersonPlural: function (txt) {
            let s = String(txt || '').replace(/^\s*\d+[\.\)]\s*/, '').replace(/\*\*/g, '').trim();
            const cap = (orig, rep) => (/^[A-ZÁÉÍÓÚÑ]/.test(orig) ? (rep.charAt(0).toUpperCase() + rep.slice(1)) : rep);
            const verbPairs = [
                [/\bme\s+organizo\b/gi, 'se organizan'],
                [/\bnos\s+organizamos\b/gi, 'se organizan'],
                [/\bnos\s+coevaluamos\b/gi, 'se coevalúan'],
                [/\bnos\s+colocar[aá]\b/gi, 'les colocará'],
                [/\bcon\s+mi\s+compa[ñn]era\s+o\s+compa[ñn]ero\b/gi, 'en parejas'],
                [/\bcon\s+mi\s+compa[ñn]ero\b/gi, 'en parejas o en equipo'],
                [/\ba\s+mi\s+mam[aá]\b/gi, 'a su madre'],
                [/\ba\s+mi\s+mejor\s+amigo\b/gi, 'a un amigo o familiar'],
                [/\bque\s+elaborar[eé]\s+en\s+casa\b/gi, 'elaborado en casa'],
                [/\bque\s+me\s+corresponde\b/gi, 'correspondiente'],
                [/\bsi\s+me\s+alejara\b/gi, 'si se alejaran'],
                [/\btienes\s+que\b/gi, 'deben'],
                [/\bvoy\s+a\b/gi, 'van a'],
                [/\bmi\s+cuaderno\b/gi, 'el cuaderno'],
                [/\bmi\s+proyecto\b/gi, 'el proyecto'],
                [/\bmi\s+intenci[oó]n\b/gi, 'su intención'],
                [/\bmi\s+inter[eé]s\b/gi, 'su interés'],
                [/\bnosotros\s+debemos\b/gi, 'deben'],
                [/\bmejoro\b/gi, 'mejoran'], [/\bilustro\b/gi, 'ilustran'], [/\bredact[eé]\b/gi, 'redactaron'],
                [/\bredacto\b/gi, 'redactan'], [/\beval[uú]o\b/gi, 'evalúan'], [/\bretomo\b/gi, 'retoman'],
                [/\breviso\b/gi, 'revisan'], [/\bcorrijo\b/gi, 'corrigen'], [/\bsigo\b/gi, 'siguen'],
                [/\bsigue\b/gi, 'siguen'], [/\bdise[ñn]o\b/gi, 'diseñan'], [/\bdise[ñn]a\b/gi, 'diseñan'],
                [/\borganizo\b/gi, 'organizan'], [/\borganiza\b/gi, 'organizan'], [/\brealizo\b/gi, 'realizan'],
                [/\brealiza\b/gi, 'realizan'], [/\bleo\b/gi, 'leen'], [/\bcomento\b/gi, 'comentan'],
                [/\bresuelvo\b/gi, 'resuelven'], [/\banticipo\b/gi, 'anticipan'], [/\bparticipo\b/gi, 'participan'],
                [/\brespondo\b/gi, 'responden'], [/\bdesarrollamos\b/gi, 'desarrollan'], [/\bdesarrollo\b/gi, 'desarrollan'],
                [/\bverifico\b/gi, 'verifican'], [/\bbusco\b/gi, 'buscan'], [/\bcompleto\b/gi, 'completan'],
                [/\bpienso\b/gi, 'piensan'], [/\bhago\b/gi, 'hacen'], [/\butilizo\b/gi, 'utilizan'],
                [/\bescribo\b/gi, 'escriben'], [/\bintercambio\b/gi, 'intercambian'], [/\binterpreto\b/gi, 'interpretan'],
                [/\bcopio\b/gi, 'copian'], [/\bjugamos\b/gi, 'juegan'], [/\bordeno\b/gi, 'ordenan'],
                [/\bse[ñn]alo\b/gi, 'señalan'], [/\bcoloco\b/gi, 'colocan'], [/\bmarco\b/gi, 'marcan'],
                [/\bdiscuto\b/gi, 'discuten'], [/\belaboro\b/gi, 'elaboran'], [/\bidentifico\b/gi, 'identifican'],
                [/\banalizo\b/gi, 'analizan'], [/\bobservo\b/gi, 'observan'], [/\bescucho\b/gi, 'escuchan'],
                [/\binvestigo\b/gi, 'investigan'], [/\bselecciono\b/gi, 'seleccionan'], [/\bseleccionamos\b/gi, 'seleccionan'],
                [/\bexplico\b/gi, 'explican'], [/\bpresento\b/gi, 'presentan'], [/\bcomparo\b/gi, 'comparan'],
                [/\bcreo\b/gi, 'crean'], [/\bdibujo\b/gi, 'dibujan'], [/\bpreparo\b/gi, 'preparan'],
                [/\baplico\b/gi, 'aplican'], [/\bincluyo\b/gi, 'incluyen'], [/\bincorporo\b/gi, 'incorporan'],
                [/\bconstruyo\b/gi, 'construyen'], [/\bconsidero\b/gi, 'consideran'], [/\bdebo\b/gi, 'deben']
            ];
            verbPairs.forEach(([rx, rep]) => {
                s = s.replace(rx, (m) => cap(m, rep));
            });
            return s.replace(/\s+([,.;:])/g, '$1').trim();
        },

        _getSavedSubjects: function () {
            const base = ['Español', 'Matemáticas'];
            try {
                const custom = JSON.parse(localStorage.getItem(STORAGE_SUBJECTS) || '[]') || [];
                const fromCourses = this._getCoursesList().map(c => (c.asignatura || '').trim()).filter(Boolean);
                return Array.from(new Set([...base, ...fromCourses, ...custom]));
            } catch (_) { return base; }
        },

        _isEnglishSubject: function (asig) {
            const val = asig !== undefined ? asig : (this.draft && this.draft.asignatura);
            return /ingl[eé]s|english/i.test(String(val || ''));
        },

        _toPctVal: function (v, allowDec) {
            const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, ''));
            if (!n || isNaN(n) || n <= 0) return 0;
            if (allowDec) return Math.round(n * 1000) / 1000;
            return Math.max(1, Math.round(n));
        },

        _toIntPct: function (v) {
            return this._toPctVal(v, false);
        },

        _defaultPonderacion: function (asig, grado) {
            const d = this.draft || {};
            const targetAsig = asig !== undefined ? asig : d.asignatura;
            const targetGrado = grado !== undefined ? grado : d.grado;
            const cat = this._getCatalogFor(targetAsig, targetGrado);
            const catWeights = cat && cat.meta_catalogo && cat.meta_catalogo.ponderacion_iii_ciclo;
            if (catWeights && typeof catWeights === 'object') {
                const aulaPct = Number(catWeights.actividades_aula) || 20;
                const extraPct = Number(catWeights.actividades_extra_aula) || 20;
                const actPct = Number(catWeights.actitudes_valores) || 5;
                const expPct = Number(catWeights.expresiones_artisticas_humanisticas_deportivas) || 5;
                const exPct = Number(catWeights.examenes) || 50;
                return {
                    extraAula: { label: 'Extra-Class Activities / Actividades Extra-Aula', pct: extraPct },
                    aula: { label: 'Classroom Activities / Actividades de Aula', pct: aulaPct },
                    actitudes: { label: 'Attitudes & Values / Actitudes y Valores', pct: actPct },
                    expresiones: { label: 'Artistic & Cultural Expressions / Expresiones Artísticas', pct: expPct },
                    examenes: { label: 'Exams / Exámenes (Exam 1: 20% + Exam 2: 20% + Project: 10%)', pct: exPct }
                };
            }
            if (this._isEnglishSubject(targetAsig)) {
                return {
                    extraAula: { label: 'Extra-Class Activities / Actividades Extra-Aula', pct: 10 },
                    aula: { label: 'Classroom Activities / Actividades de Aula', pct: 25 },
                    actitudes: { label: 'Attitudes & Values / Actitudes y Valores', pct: 10 },
                    expresiones: { label: 'Artistic & Cultural Expressions / Expresiones Artísticas', pct: 5 },
                    examenes: { label: 'Exams / Exámenes (Exam 1: 20% + Exam 2: 20% + Project: 10%)', pct: 50 }
                };
            }
            return {
                extraAula: { label: 'Actividades Extra-Aula', pct: 10 },
                aula: { label: 'Actividades de Aula (cierres sumativos de lección)', pct: 25 },
                actitudes: { label: 'Actitudes y Valores (Cuaderno de Valores)', pct: 10 },
                expresiones: { label: 'Expresiones Artísticas, Humanísticas y Deportivas (Portada)', pct: 5 },
                examenes: { label: 'Exámenes (Examen 1: 20% + Examen 2: 20% + Proyecto: 10%)', pct: 50 }
            };
        },

        _getAulaCap: function () {
            const d = this.draft || {};
            const p = (d.ponderacion && typeof d.ponderacion === 'object') ? d.ponderacion : this._defaultPonderacion(d.asignatura, d.grado);
            return Math.max(1, Math.round(Number(p.aula && p.aula.pct) || 25));
        },

        _getUnidadHeaderLabel: function () {
            const d = this.draft || {};
            const normP = this._normParcial(d.parcial);
            const unidadNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const cat = this._getCatalogFor(d.asignatura, d.grado);
            if (cat && Array.isArray(cat.unidades)) {
                const matchedUnits = cat.unidades.filter(u => Number(u.parcial_num || u.unidad) === unidadNum);
                if (matchedUnits.length > 1) {
                    const labels = matchedUnits.map(u => {
                        const t = String(u.titulo || u.nombre || u.bloque_curricular || '').replace(/^Unidad\s*\d+\s*[:—–-]\s*/i, '').trim();
                        return t ? `U${u.unidad}: ${t}` : `U${u.unidad}`;
                    });
                    return labels.join(' · ');
                }
                const uObj = matchedUnits[0] || cat.unidades.find(u => Number(u.unidad) === unidadNum);
                if (uObj) {
                    const chaps = Array.isArray(uObj.capitulos_incluidos) && uObj.capitulos_incluidos.length
                        ? `Chapters ${uObj.capitulos_incluidos[0]}–${uObj.capitulos_incluidos[uObj.capitulos_incluidos.length - 1]}`
                        : '';
                    const uTitle = String(uObj.titulo || uObj.nombre || chaps || uObj.bloque_curricular || uObj.parcial || '').replace(/^Unidad\s*\d+\s*[:—–-]\s*/i, '').trim();
                    return uTitle ? `Unidad ${uObj.unidad || unidadNum} — ${uTitle}` : `Unidad ${uObj.unidad || unidadNum}`;
                }
            }
            return `Unidad ${unidadNum}`;
        },

        _isExcludedFromSumativas: function (textOrObj) {
            if (!textOrObj) return false;
            if (typeof textOrObj === 'object') {
                const dim = String(textOrObj.dimension || textOrObj.rubro || textOrObj.rubro_iii_ciclo || '').toLowerCase();
                if (/extra[\s-]*aula|ex[aá]men|proyecto|actitudes|valores|expresiones/i.test(dim)) return true;
                const txt = `${textOrObj.nombre_corto || ''} ${textOrObj.seccion || ''} ${textOrObj.seccion_libro || ''} ${textOrObj.nombre_actividad_jornalizacion || ''} ${textOrObj.actividad || ''}`;
                return /mi\s+aporte\s+al\s+proyecto|\bproyecto\b|\bex[aá]men(?:es)?\b|prueba\s+escrita|evaluaci[oó]n\s+de\s+cierre/i.test(txt);
            }
            return /extra[\s-]*aula|mi\s+aporte\s+al\s+proyecto|\bproyecto\b|\bex[aá]men(?:es)?\b|prueba\s+escrita|evaluaci[oó]n\s+de\s+cierre/i.test(String(textOrObj));
        },

        _normalizeSumativasCap: function (rows, maxPct, allowDec) {
            const limit = Math.max(1, Math.round(Number(maxPct) || 25));
            const clean = (Array.isArray(rows) ? rows : [])
                .filter(r => r && !this._isExcludedFromSumativas(r))
                .map(r => {
                    const rawPct = Number(r.porcentaje);
                    const pct = allowDec
                        ? Math.max(0.25, Math.round((isNaN(rawPct) || rawPct <= 0 ? 1 : rawPct) * 1000) / 1000)
                        : Math.max(1, Math.round(rawPct || 1));
                    return { ...r, porcentaje: pct };
                });
            if (!allowDec && clean.length > limit) {
                // Garantizar que el total nunca supere el tope manteniendo mínimo 1% entero por actividad
                clean.length = limit;
            }
            let total = Math.round(clean.reduce((a, r) => a + r.porcentaje, 0) * 1000) / 1000;
            let guard = 0;
            const step = allowDec ? 0.25 : 1;
            const minVal = allowDec ? 0.25 : 1;
            while (total > limit + 0.001 && guard < 400) {
                guard++;
                let maxIdx = -1;
                let maxVal = minVal;
                for (let i = 0; i < clean.length; i++) {
                    if (clean[i].porcentaje > maxVal) {
                        maxVal = clean[i].porcentaje;
                        maxIdx = i;
                    }
                }
                if (maxIdx < 0) break;
                clean[maxIdx].porcentaje = Math.round((clean[maxIdx].porcentaje - step) * 1000) / 1000;
                total = Math.round((total - step) * 1000) / 1000;
            }
            return clean;
        },

        _defaultCotejo: function () {
            const rows = [];
            for (let i = 1; i <= 8; i++) {
                rows.push({
                    leccionNum: i,
                    actividad: `Actividad sumativa de aula · Lección ${i}`,
                    criterios: [false, false, false, false, false, false],
                    porcentaje: i <= 4 ? 3 : 2
                });
            }
            return rows;
        },

        _ensureDraft: function () {
            if (this.draft) {
                if (!this.draft.docente) this.draft.docente = this._getDocenteReal();
                if (!Array.isArray(this.draft.weeks)) this.draft.weeks = [];
                if (!this.draft.ponderacion || (Number(this.draft.ponderacion.extraAula && this.draft.ponderacion.extraAula.pct) === 15 && Number(this.draft.ponderacion.aula && this.draft.ponderacion.aula.pct) === 20)) {
                    this.draft.ponderacion = this._defaultPonderacion();
                }
                if (!Array.isArray(this.draft.cotejo)) this.draft.cotejo = this._defaultCotejo();
                if (!this.draft.activeTab) this.draft.activeTab = 'config';
                if (!this.draft.activeWeek) this.draft.activeWeek = 1;
                if (!this.draft.horasPorDia || typeof this.draft.horasPorDia !== 'object') {
                    this.draft.horasPorDia = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
                }
                return this.draft;
            }
            const defP1 = this._getConfiguredParcialDates('I Parcial', '');
            this.draft = {
                id: 'jorn_' + Date.now(),
                centro: '',
                jornada: 'Matutina',
                docente: this._getDocenteReal(),
                cursoId: '',
                grado: '',
                seccion: '',
                asignatura: '',
                parcial: '',
                fechaInicioParcial: (defP1 && defP1.inicio) || `${new Date().getFullYear()}-02-01`,
                fechaFinParcial: (defP1 && defP1.fin) || `${new Date().getFullYear()}-04-15`,
                diasClase: [1, 2, 3, 4, 5],
                horasPorDia: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 },
                horasSemanales: 5,
                incluirExamen1Sem4: true,
                fechaExamen1: '',
                fechaExamen2: '',
                pctExamen1: 20,
                pctExamen2: 20,
                pctProyecto: 10,
                diasSinContenido: [],
                _newNoClassFecha: '',
                _newNoClassMotivo: '',
                _newNoClassAlcance: 'centro',
                libroUnidad: '',
                activeTab: 'config',
                activeWeek: 1,
                weeks: [],
                ponderacion: this._defaultPonderacion(),
                cotejo: this._defaultCotejo()
            };
            this.draft.lugarCentro = '';
            this._autoAssignExamDates(false);
            return this.draft;
        },

        _loadHistory: function () {
            let localList = [];
            try { localList = JSON.parse(localStorage.getItem(STORAGE_JORNS) || '[]') || []; } catch (_) { localList = []; }
            const st = this._getStoreRef();
            const storeList = (st && st.data && Array.isArray(st.data.jornalizaciones)) ? st.data.jornalizaciones : [];
            if (!storeList.length) return localList;
            if (!localList.length) return storeList;
            const byId = new Map();
            [...localList, ...storeList].forEach(item => {
                if (!item) return;
                const key = item.id || `${item.asignatura || ''}_${item.grado || ''}_${item.parcial || ''}`;
                const prev = byId.get(key);
                const prevTs = prev ? (Date.parse(prev.updatedAt || prev.savedAt || '') || 0) : -1;
                const curTs = Date.parse(item.updatedAt || item.savedAt || '') || 0;
                if (!prev || curTs >= prevTs) byId.set(key, item);
            });
            return Array.from(byId.values()).slice(0, 40);
        },
        _saveHistory: function (list) {
            const trimmed = (Array.isArray(list) ? list : []).slice(0, 40).map(it => it ? Object.assign({}, it, { updatedAt: it.updatedAt || new Date().toISOString() }) : it).filter(Boolean);
            try { localStorage.setItem(STORAGE_JORNS, JSON.stringify(trimmed)); } catch (_) {}
            try {
                const st = this._getStoreRef();
                if (st && st.data) {
                    st.data.jornalizaciones = trimmed;
                    if (typeof st.save === 'function') st.save();
                }
            } catch (_) {}
        },

        _injectStyles: function () {
            if (document.getElementById('a360-jorn-css')) return;
            const st = document.createElement('style');
            st.id = 'a360-jorn-css';
            st.textContent = `
                .jn-wrap { max-width: 1060px; margin: 0 auto; padding: 4px 4px 96px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; }
                .jn-top { position: relative; overflow: hidden; background: #ffffff !important; border: 1px solid #e2e8f0; color: #0f172a !important; border-radius: 16px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; box-shadow: 0 3px 12px rgba(15,23,42,0.04); }
                .jn-top > *:not(.jn-arc-bg) { position: relative; z-index: 1; }
                .jn-arc-bg { position: absolute; pointer-events: none; z-index: 0; width: 176px; height: 176px; top: -86px; right: -34px; }
                .jn-hbtn { background: #eff6ff !important; border: 1px solid #bfdbfe !important; color: #0b4fa3 !important; border-radius: 10px; padding: 7px 11px; font-size: 12px; font-weight: 800; line-height: 1; white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer; flex-shrink: 0; }
                .jn-prog-wrap { position: relative; overflow: hidden; background: #ffffff; border: 1px solid #e8eef5; border-radius: 16px; padding: 12px 15px; margin-bottom: 12px; box-shadow: 0 4px 16px rgba(15,23,42,0.04); }
                .jn-prog-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
                .jn-prog-title { font-size: 13px; font-weight: 800; color: #0b4fa3; }
                .jn-prog-num { font-size: 11.5px; font-weight: 700; color: #64748b; }
                .jn-prog-track { height: 6px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
                .jn-prog-fill { height: 100%; background: #0b4fa3; border-radius: 999px; transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
                .jn-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 12px; }
                .jn-tab { background: #ffffff !important; border: 1.5px solid #e2e8f0 !important; border-radius: 12px; padding: 9px 6px; font-size: 11.5px; font-weight: 800; color: #475569 !important; cursor: pointer; text-align: center; line-height: 1.2; display: flex; align-items: center; justify-content: center; gap: 4px; }
                .jn-tab.done { background: #f0f9ff !important; border-color: #bae6fd !important; color: #0369a1 !important; }
                .jn-tab.active { background: #0b4fa3 !important; color: #ffffff !important; border-color: transparent !important; box-shadow: 0 4px 12px rgba(11,79,163,0.22); }
                .jn-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 15px; margin-bottom: 12px; box-shadow: 0 4px 16px rgba(15,23,42,0.04); }
                .jn-lbl { display: block; font-size: 11.5px; font-weight: 700; color: #475569; margin-bottom: 4px; }
                .jn-inp, .jn-sel, .jn-ta { width: 100%; box-sizing: border-box; background: #f8fafc !important; border: 1.5px solid #e2e8f0 !important; border-radius: 10px !important; padding: 7px 10px !important; font-size: 13px !important; color: #0f172a !important; font-family: inherit; outline: none; }
                .jn-inp, .jn-sel { min-height: 38px !important; }
                .jn-inp:focus, .jn-sel:focus, .jn-ta:focus { border-color: #008ca8 !important; background: #ffffff !important; }
                .jn-inp[disabled], .jn-ta[disabled] { background: #f1f5f9 !important; color: #94a3b8 !important; cursor: not-allowed; }
                .jn-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
                .jn-days-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
                .jn-day-chip { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 1.5px solid #cbd5e1; background: #f8fafc; font-size: 11px; font-weight: 800; color: #475569; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s ease; }
                .jn-day-chip.on { background: #008ca8; border-color: #008ca8; color: #ffffff; box-shadow: 0 2px 6px rgba(0,140,168,0.22); }
                .jn-footer-bar { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 12px; }
                .jn-icon-btn { flex: 1; height: 44px; border-radius: 13px; font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
                .jn-wk-pills { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 10px; }
                .jn-wk-pill { padding: 7px 11px; border-radius: 10px; border: 1.5px solid #e2e8f0; background: #ffffff; font-size: 12px; font-weight: 800; color: #475569; cursor: pointer; white-space: nowrap; }
                .jn-wk-pill.active { background: #0b4fa3; color: #ffffff; border-color: #0b4fa3; }
                .jn-wk-pill.final { border-color: #f59e0b; color: #b45309; background: #fffbeb; }
                .jn-wk-pill.final.active { background: #d97706; color: #ffffff; border-color: #d97706; }
                .jn-day-grid { display: flex; flex-direction: column; gap: 6px; width: 100%; }
                .jn-day-box { background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 6px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; box-sizing: border-box; width: 100%; overflow: hidden; }
                .jn-day-box.on { background: #ecfeff; border-color: #67e8f9; }
                .jn-hr-ctrl { display: inline-flex; align-items: center; gap: 4px; background: #ffffff; border: 1.5px solid #a5f3fc; border-radius: 999px; padding: 2px 4px; flex-shrink: 0; }
                .jn-hr-btn { width: 24px; height: 24px; border-radius: 50%; border: none; background: #ecfeff; color: #008ca8; font-weight: 800; font-size: 14px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; line-height: 1; flex-shrink: 0; }
                .jn-master-box { background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%); border: 1.5px solid #bfdbfe; border-left: 4px solid #0b4fa3; border-radius: 14px; padding: 12px; margin-bottom: 12px; }
                .jn-timeline { position: relative; padding-left: 16px; display: flex; flex-direction: column; gap: 10px; }
                .jn-timeline::before { content: ''; position: absolute; left: 5px; top: 8px; bottom: 8px; width: 2px; background: #cbd5e1; border-radius: 2px; }
                .jn-sess-card { position: relative; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 11px 12px; box-shadow: 0 2px 8px rgba(15,23,42,0.03); }
                .jn-sess-card::before { content: ''; position: absolute; left: -15px; top: 18px; width: 10px; height: 10px; border-radius: 50%; background: #008ca8; border: 2px solid #ffffff; box-shadow: 0 0 0 2px #bae6fd; }
                .jn-sess-card.row-act { background: #fff7ed; border-color: #fdba74; }
                .jn-sess-card.row-act::before { background: #ea580c; box-shadow: 0 0 0 2px #fed7aa; }
                .jn-sess-card.row-exam { background: #fffbeb; border-color: #fcd34d; }
                .jn-sess-card.row-exam::before { background: #d97706; box-shadow: 0 0 0 2px #fde68a; }
                .jn-view-seg { display: inline-flex; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 2px; gap: 2px; }
                .jn-view-seg button { border: none; background: transparent; color: #475569; font-size: 11px; font-weight: 800; padding: 4px 9px; border-radius: 8px; cursor: pointer; }
                .jn-view-seg button.on { background: #0b4fa3; color: #ffffff; }
                .jn-tbl-wrap { overflow-x: auto; border: 1px solid #cbd5e1; border-radius: 14px; background: #ffffff; }
                .jn-tbl { width: 100%; border-collapse: collapse; min-width: 1240px; font-size: 12px; }
                .jn-tbl th { background: #0b4fa3; color: #ffffff; padding: 9px 8px; text-align: left; font-size: 11px; font-weight: 800; letter-spacing: 0.02em; border-right: 1px solid rgba(255,255,255,0.15); white-space: nowrap; }
                .jn-tbl td { border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; padding: 8px 7px; vertical-align: top; }
                .jn-tbl .jn-ta { min-height: 78px; line-height: 1.35; resize: none; overflow: hidden !important; }
                .jn-ta { resize: none !important; overflow: hidden !important; line-height: 1.48 !important; }
                .jn-tbl tr.row-act { background: #fff7ed; }
                .jn-tbl tr.row-exam { background: #fef3c7; }
                .jn-btn-p { background: #0b4fa3 !important; color: #ffffff !important; border: none !important; border-radius: 12px; padding: 11px 16px; font-size: 13.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
                .jn-btn-s { background: #f1f5f9 !important; color: #0f172a !important; border: 1px solid #cbd5e1 !important; border-radius: 9px; padding: 5px 9px; font-size: 11px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
                .jn-badge-ok { background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 800; }
                .jn-badge-err { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 800; }
                .jn-exam-card { background: #ffffff; border: 1.5px solid #bfdbfe; border-radius: 14px; overflow: visible; box-shadow: 0 3px 10px rgba(11,79,163,0.06); margin-bottom: 12px; }
                .jn-exam-head { background: linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%); padding: 9px 13px; border-bottom: 1px solid #bfdbfe; border-radius: 13px 13px 0 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
                .jn-exam-body { padding: 10px 13px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
                .jn-exam-box { position: relative; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 11px; padding: 9px 11px; display: flex; flex-direction: column; gap: 6px; transition: opacity 0.15s ease; }
                .jn-exam-box.ex1 { border-left: 3px solid #0b4fa3; }
                .jn-exam-box.ex2 { border-left: 3px solid #d97706; }
                .jn-exam-box.dim { opacity: 0.55; }
                .jn-date-trigger { width: 100%; min-height: 36px; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 6px 10px; font-size: 12.5px; font-weight: 700; color: #0f172a; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; font-family: inherit; transition: border-color 0.15s ease; }
                .jn-date-trigger:hover:not(:disabled) { border-color: #0b4fa3; }
                .jn-date-trigger:disabled { background: #f1f5f9; color: #94a3b8; cursor: not-allowed; }
                .jn-cal-pop { position: absolute; top: calc(100% + 5px); left: 0; right: 0; min-width: 248px; z-index: 60; background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 13px; padding: 10px; box-shadow: 0 12px 28px rgba(15,23,42,0.16); }
                .jn-cal-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
                .jn-cal-nav { width: 26px; height: 26px; border-radius: 8px; border: 1px solid #e2e8f0; background: #f8fafc; color: #334155; font-weight: 900; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
                .jn-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; text-align: center; }
                .jn-cal-dow { font-size: 10px; font-weight: 800; color: #64748b; padding: 2px 0; }
                .jn-cal-day { height: 28px; border-radius: 8px; border: 1px solid transparent; background: transparent; font-size: 11.5px; font-weight: 600; color: #334155; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; position: relative; }
                .jn-cal-day:hover { background: #f1f5f9; }
                .jn-cal-day.out { color: #cbd5e1; }
                .jn-cal-day.sug-ex1 { background: #dbeafe; border-color: #60a5fa; color: #0b4fa3; font-weight: 900; }
                .jn-cal-day.sug-ex2 { background: #fef3c7; border-color: #fbbf24; color: #b45309; font-weight: 900; }
                .jn-cal-day.sug-fer { background: #fff7ed; border-color: #fdba74; color: #c2410c; font-weight: 800; }
                .jn-cal-day.sel-ex1 { background: #0b4fa3 !important; border-color: #0b4fa3 !important; color: #ffffff !important; font-weight: 900; box-shadow: 0 2px 6px rgba(11,79,163,0.3); }
                .jn-cal-day.sel-ex2 { background: #d97706 !important; border-color: #d97706 !important; color: #ffffff !important; font-weight: 900; box-shadow: 0 2px 6px rgba(217,119,6,0.3); }
                @keyframes jnSpin { to { transform: rotate(360deg); } }
                @keyframes jnSkelShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
                .jn-skel-line { border-radius: 8px; background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%); background-size: 200% 100%; animation: jnSkelShimmer 1.35s ease-in-out infinite; }
                @keyframes jnModalPop { from { opacity: 0; transform: translateY(10px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
                .jn-gen-backdrop { position: fixed; inset: 0; z-index: 99998; background: rgba(15,23,42,0.54); backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; }
                .jn-gen-card { width: 100%; max-width: 390px; background: #ffffff; border-radius: 24px; padding: 24px 20px 20px; box-shadow: 0 24px 60px rgba(15,23,42,0.24), 0 0 0 1px rgba(255,255,255,0.6) inset; border: 1px solid rgba(226,232,240,0.9); text-align: center; position: relative; animation: jnModalPop 0.2s cubic-bezier(0.16, 1, 0.3, 1); overflow: hidden; box-sizing: border-box; }
                .jn-fm-card { padding: 26px 22px 18px !important; text-align: center; max-width: 348px; border-radius: 28px !important; background: #ffffff; box-shadow: 0 18px 48px rgba(15,23,42,0.18) !important; border: none !important; }
                .jn-fm-title { font-size: 19px; font-weight: 700; color: #111827; line-height: 1.28; letter-spacing: -0.015em; margin-bottom: 10px; }
                .jn-fm-sub { font-size: 13.5px; color: #64748b; line-height: 1.48; margin: 0 0 18px; }
                .jn-fm-info { background: #f8fafc; border-radius: 16px; padding: 12px 14px; margin-bottom: 20px; text-align: center; }
                .jn-fm-range { display: flex; align-items: center; justify-content: center; gap: 10px; }
                .jn-fm-range-col { min-width: 0; }
                .jn-fm-range-lbl { font-size: 10.5px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px; }
                .jn-fm-range-val { font-size: 14.5px; font-weight: 700; color: #0f172a; line-height: 1.25; }
                .jn-fm-range-sep { color: #94a3b8; font-size: 14px; font-weight: 600; }
                .jn-fm-stack { display: flex; flex-direction: column; gap: 6px; }
                .jn-fm-pill-pri { width: 100%; height: 46px; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #0b4fa3; font-size: 14.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; transition: background 0.15s ease, transform 0.1s ease; }
                .jn-fm-pill-pri:hover { background: #f8fafc; }
                .jn-fm-pill-pri:active { transform: scale(0.985); }
                .jn-fm-pill-sec { width: 100%; height: 42px; border-radius: 999px; border: none; background: transparent; color: #008ca8; font-size: 14px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; transition: background 0.15s ease; }
                .jn-fm-pill-sec:hover { background: #f1f5f9; }
                .jn-gen-spinner { width: 46px; height: 46px; margin: 0 auto 14px; border-radius: 50%; border: 3.5px solid #e0f2fe; border-top-color: #0b4fa3; border-right-color: #00b49c; animation: jnSpin 0.8s linear infinite; }
                .jn-gen-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
                .jn-gen-act-btn { border-radius: 12px; padding: 11px 10px; font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; transition: transform 0.12s ease; }
                .jn-gen-act-btn:active { transform: scale(0.98); }
                .jn-hist-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
                .jn-hist-pills { display: flex; align-items: center; gap: 7px; overflow-x: auto; flex: 1; padding: 2px 0; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
                .jn-hist-pills::-webkit-scrollbar { display: none; }
                .jn-hist-pill { border: 1.5px solid #cbd5e1; background: #ffffff; color: #334155; border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer; font-family: inherit; transition: all 0.15s ease; }
                .jn-hist-pill.active { background: #0b4fa3; border-color: transparent; color: #ffffff; box-shadow: 0 3px 10px rgba(11,79,163,0.22); }
                .jn-hist-search-btn { width: 34px !important; height: 34px !important; min-width: 34px !important; max-width: 34px !important; min-height: 34px !important; max-height: 34px !important; aspect-ratio: 1 / 1; padding: 0 !important; box-sizing: border-box !important; border-radius: 50% !important; border: 1.5px solid #cbd5e1; background: #ffffff; color: #0b4fa3; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex: 0 0 34px !important; }
                .jn-hist-empty { text-align: center; padding: 48px 20px 36px; display: flex; flex-direction: column; align-items: center; }
                .jn-hist-empty-ico { width: 72px !important; height: 72px !important; min-width: 72px !important; max-width: 72px !important; min-height: 72px !important; max-height: 72px !important; aspect-ratio: 1 / 1; padding: 0 !important; box-sizing: border-box !important; flex: 0 0 72px !important; border-radius: 50% !important; background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%) !important; border: 1.5px solid #fed7aa !important; color: #ea580c !important; display: flex !important; align-items: center !important; justify-content: center !important; margin: 0 auto 16px !important; box-shadow: 0 6px 18px rgba(234,88,12,0.10); }
                .jn-hist-cta { margin-top: 20px; border: none; border-radius: 999px; background: #0b4fa3; color: #ffffff; padding: 12px 26px; font-size: 13.5px; font-weight: 800; cursor: pointer; font-family: inherit; box-shadow: 0 6px 18px rgba(11,79,163,0.26); }
            `;
            document.head.appendChild(st);
        },

        render: function (container) {
            this._injectStyles();
            this._preloadCatalogEsp7();
            this._preloadCatalogEsp8();
            this._preloadCatalogEsp9();
            this._preloadCatalogIng7();
            this._preloadCatalogIng8();
            this._preloadCatalogSoc7();
            this._preloadCatalogSoc9();
            this._preloadCatalogMat7();
            this._preloadCatalogMat8();
            this._preloadCatalogMat9();
            const c = container || document.getElementById('content') || document.getElementById('main-view');
            if (!c) return;
            const d = this._ensureDraft();
            const hist = this._loadHistory();

            // Limpiar overlay fullscreen si salimos de vista previa o de expandido
            const existingFs = document.getElementById('jn-preview-fs-overlay');
            if (existingFs && (this.viewMode !== 'preview' || !this._previewExpanded)) {
                existingFs.remove();
                document.body.style.overflow = '';
            }

            const pageTitleEl = document.getElementById('page-title');
            if (pageTitleEl) pageTitleEl.textContent = this.viewMode === 'history' ? 'Historial' : 'Jornalización HN';

            const top = this.viewMode === 'history' ? '' : `
                <div class="jn-top">
                    <div style="display:flex;align-items:center;gap:4px;">
                        <div style="font-size:16px;font-weight:800;line-height:1.2;color:#0f172a;">Configuración del Parcial</div>
                        <button type="button" class="a360-pop-btn" aria-label="Información sobre la configuración del parcial" data-pop-title="¿Cómo funciona la Jornalización?" data-a360-popover="Alinea automáticamente el catálogo oficial SEDUC con tu horario semanal y cuadratura al 100%. En el IV Parcial, los contenidos cierran la última semana de octubre para dejar noviembre libre a exámenes, reforzamiento, recuperación y cierre anual.">?</button>
                    </div>
                    <button type="button" class="jn-hbtn" onclick="Views.Jornalizacion.toggleHistory()" title="Historial">
                        <i data-lucide="history" style="width:15px;height:15px;"></i>
                        <span>Historial (${hist.length})</span>
                    </button>
                </div>
            `;
            c.innerHTML = `<div class="jn-wrap">${top}${this.viewMode === 'history' ? this._renderHistory(hist) : (this.viewMode === 'preview' ? this._renderPreview() : this._renderEditor())}</div>`;
            if (this.viewMode === 'preview' && this._previewExpanded) {
                this._mountFullscreenPreview();
            } else if (this.viewMode === 'preview') {
                this._bindPreviewPinchZoom();
            }
            if (window.lucide) lucide.createIcons();
            this._autoResizeTextareas(c);
            this._syncHeroArcs(c);
            if (!this._arcResizeBound) {
                this._arcResizeBound = true;
                window.addEventListener('resize', () => Views.Jornalizacion._syncHeroArcs());
            }
            requestAnimationFrame(() => { this._autoResizeTextareas(c); this._syncHeroArcs(c); });
        },

        _syncHeroArcs: function (root) {
            if (typeof window.syncGlobalHeaderArcs === 'function') {
                window.syncGlobalHeaderArcs();
                return;
            }
            const hdr = document.querySelector('.a360-shell-bg-rings');
            const card = (root || document).querySelector('.jn-top');
            const svg = card && card.querySelector('.jn-arc-bg');
            if (!card || !svg) return;
            const rH = hdr ? hdr.getBoundingClientRect() : null;
            if (rH && rH.width > 0) {
                const sc = (document.getElementById('content')?.scrollTop) || 0;
                const rC = card.getBoundingClientRect();
                const cs = getComputedStyle(card);
                const bl = parseFloat(cs.borderLeftWidth) || 0;
                const bt = parseFloat(cs.borderTopWidth) || 0;
                svg.style.width = rH.width + 'px';
                svg.style.height = rH.height + 'px';
                svg.style.left = (rH.left - (rC.left + bl)) + 'px';
                svg.style.top = (rH.top - (rC.top + bt + sc)) + 'px';
                svg.style.right = 'auto';
            } else {
                svg.style.left = '';
                svg.style.right = '-18px';
                svg.style.top = '-54px';
                svg.style.width = '176px';
                svg.style.height = '176px';
            }
        },

        _fitTa: function (el) {
            if (!el) return;
            el.style.height = 'auto';
            el.style.height = Math.max(40, el.scrollHeight + 4) + 'px';
        },

        _autoResizeTextareas: function (root) {
            if (!root) return;
            root.querySelectorAll('textarea.jn-ta').forEach(ta => this._fitTa(ta));
        },

        _renderEditor: function () {
            const d = this.draft;
            const totalSum = this._getPonderacionTotal();
            const stepMeta = d.activeTab === 'evaluacion'
                ? { num: 3, pct: 100, title: `Evaluación (${totalSum}%)` }
                : (d.activeTab === 'matriz'
                    ? { num: 2, pct: 66.67, title: 'Matriz Semanal' }
                    : { num: 1, pct: 33.33, title: 'Calendario y H/C' });
            const progress = `
                <div class="jn-prog-wrap">
                    <div class="jn-prog-top">
                        <span class="jn-prog-title">${stepMeta.title}</span>
                        <span class="jn-prog-num">Paso ${stepMeta.num} de 3</span>
                    </div>
                    <div class="jn-prog-track"><div class="jn-prog-fill" style="width:${stepMeta.pct}%;"></div></div>
                </div>
            `;
            const tabs = `
                <div class="jn-tabs">
                    <button type="button" class="jn-tab ${d.activeTab === 'config' ? 'active' : 'done'}" onclick="Views.Jornalizacion.setTab('config')">${d.activeTab !== 'config' ? '✓ ' : ''}Calendario y H/C</button>
                    <button type="button" class="jn-tab ${d.activeTab === 'matriz' ? 'active' : (d.activeTab === 'evaluacion' ? 'done' : '')}" onclick="Views.Jornalizacion.setTab('matriz')">${d.activeTab === 'evaluacion' ? '✓ ' : ''}Matriz Semanal</button>
                    <button type="button" class="jn-tab ${d.activeTab === 'evaluacion' ? 'active' : ''}" onclick="Views.Jornalizacion.setTab('evaluacion')">Evaluación (${totalSum}%)</button>
                </div>
            `;

            const body = this._renderTabConfig();
            const hasWeeks = Array.isArray(d.weeks) && d.weeks.length > 0;
            const footer = !hasWeeks ? '' : `
                <div class="jn-footer-bar" style="grid-template-columns:repeat(4,1fr);">
                    <button type="button" class="jn-btn-s jn-icon-btn" onclick="Views.Jornalizacion.openPreview()" title="Vista Previa" aria-label="Vista Previa">
                        <i data-lucide="eye" style="width:17px;height:17px;"></i><span>Previa</span>
                    </button>
                    <button type="button" class="jn-btn-p jn-icon-btn" onclick="Views.Jornalizacion.saveCurrent()" title="Guardar" aria-label="Guardar">
                        <i data-lucide="check" style="width:18px;height:18px;"></i>
                    </button>
                    <button type="button" class="jn-btn-s jn-icon-btn" onclick="Views.Jornalizacion.exportPrint()" title="Imprimir / PDF" aria-label="Imprimir PDF">
                        <i data-lucide="printer" style="width:18px;height:18px;"></i><span>PDF</span>
                    </button>
                    <button type="button" class="jn-btn-s jn-icon-btn" onclick="Views.Jornalizacion.exportWord()" title="Exportar Word" aria-label="Exportar Word">
                        <i data-lucide="file-text" style="width:18px;height:18px;"></i><span>Word</span>
                    </button>
                </div>
            `;
            return body + footer;
        },

        closeGenModal: function () {
            const el = document.getElementById('jn-gen-modal');
            if (el) el.remove();
        },

        _openGenModal: function (state) {
            let el = document.getElementById('jn-gen-modal');
            if (!el) {
                el = document.createElement('div');
                el.id = 'jn-gen-modal';
                el.className = 'jn-gen-backdrop';
                document.body.appendChild(el);
            }
            const d = this.draft || {};
            const metaParts = [d.asignatura, d.grado, d.parcial].filter(Boolean);
            const unidadLbl = this._getUnidadHeaderLabel();

            if (state === 'loading') {
                el.innerHTML = `
                    <div class="jn-gen-card" style="text-align:left;">
                        <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
                            <div class="jn-skel-line" style="width:40px;height:40px;border-radius:12px;flex-shrink:0;"></div>
                            <div style="flex:1;display:flex;flex-direction:column;gap:6px;">
                                <div class="jn-skel-line" style="height:13px;width:72%;"></div>
                                <div class="jn-skel-line" style="height:10px;width:48%;"></div>
                            </div>
                        </div>
                        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
                            <div class="jn-skel-line" style="height:11px;width:88%;"></div>
                            <div class="jn-skel-line" style="height:11px;width:96%;"></div>
                            <div class="jn-skel-line" style="height:11px;width:64%;"></div>
                        </div>
                        <div style="font-size:13.5px;font-weight:800;color:#0f172a;text-align:center;margin-bottom:4px;">Preparando ${this._esc(metaParts.join(' · ') || 'tu jornalización')}…</div>
                        <div style="font-size:11.5px;color:#64748b;text-align:center;line-height:1.4;">Organizando semanas, estándares oficiales, actividades sumativas y cuadratura al 100%.</div>
                    </div>
                `;
                return;
            }

            const totalWks = Array.isArray(d.weeks) ? d.weeks.length : 9;
            const fmtDmy = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
            const rngTxt = (d.fechaInicioParcial && d.fechaFinParcial) ? ` · ${fmtDmy(d.fechaInicioParcial)} al ${fmtDmy(d.fechaFinParcial)}` : '';

            el.innerHTML = `
                <div class="jn-gen-card">
                    <button type="button" onclick="Views.Jornalizacion.closeGenModal()" aria-label="Cerrar" style="position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-size:16px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">×</button>
                    <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:50%;background:#ecfdf5;border:1.5px solid #a7f3d0;display:flex;align-items:center;justify-content:center;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21.801 10A10 10 0 1 1 17 3.335"/>
                            <path d="m9 11 3 3L22 4"/>
                        </svg>
                    </div>
                    <div style="font-size:15.5px;font-weight:800;color:#0f172a;line-height:1.25;margin-bottom:6px;">¡Jornalización generada y lista!</div>
                    <div style="font-size:11.5px;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 10px;line-height:1.4;">
                        <strong>${this._esc(metaParts.join(' · ') || 'Jornalización')}</strong><br>
                        <span style="color:#334155;">${this._esc(unidadLbl)}</span><br>
                        <span style="color:#475569;font-weight:700;">${totalWks} semanas estructuradas${this._esc(rngTxt)}</span>
                    </div>
                    <div class="jn-gen-actions">
                        <button type="button" class="jn-gen-act-btn" style="background:#0b4fa3;color:#ffffff;border:none;grid-column:span 2;" onclick="Views.Jornalizacion.closeGenModal(); Views.Jornalizacion.openPreview();">
                            <i data-lucide="eye" style="width:16px;height:16px;"></i><span>Vista Previa</span>
                        </button>
                        <button type="button" class="jn-gen-act-btn" style="background:#f0f9ff;color:#0b4fa3;border:1.5px solid #bae6fd;" onclick="Views.Jornalizacion.closeGenModal(); Views.Jornalizacion.saveCurrent();">
                            <i data-lucide="check" style="width:15px;height:15px;"></i><span>Guardar</span>
                        </button>
                        <button type="button" class="jn-gen-act-btn" style="background:#fff7ed;color:#c2410c;border:1.5px solid #fed7aa;" onclick="Views.Jornalizacion.closeGenModal(); Views.Jornalizacion.exportPrint();">
                            <i data-lucide="printer" style="width:15px;height:15px;"></i><span>PDF</span>
                        </button>
                        <button type="button" class="jn-gen-act-btn" style="background:#f8fafc;color:#1e293b;border:1.5px solid #cbd5e1;grid-column:span 2;" onclick="Views.Jornalizacion.closeGenModal(); Views.Jornalizacion.exportWord();">
                            <i data-lucide="file-text" style="width:15px;height:15px;"></i><span>Descargar Word (.doc)</span>
                        </button>
                    </div>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        },

        _computeAutoPreviewZoom: function () {
            const vw = Math.max(320, window.innerWidth || 1024);
            const pad = this._previewExpanded ? 32 : 52;
            const avail = Math.max(260, vw - pad);
            if (avail >= 820) return 100;
            return Math.max(45, Math.min(100, Math.floor((avail / 820) * 100)));
        },

        openPreview: function () {
            this.viewMode = 'preview';
            this._previewExpanded = false;
            this._previewZoom = this._computeAutoPreviewZoom();
            this.render();
        },

        closePreview: function () {
            this._previewExpanded = false;
            const fs = document.getElementById('jn-preview-fs-overlay');
            if (fs) fs.remove();
            document.body.style.overflow = '';
            this.viewMode = 'editor';
            this.render();
        },

        stepPreviewZoom: function (delta) {
            this._previewZoom = Math.max(40, Math.min(150, (this._previewZoom || 100) + delta));
            this.render();
        },

        fitPreviewZoom: function () {
            this._previewZoom = this._computeAutoPreviewZoom();
            this.render();
        },

        togglePreviewExpand: function () {
            this._previewExpanded = !this._previewExpanded;
            this._previewZoom = this._computeAutoPreviewZoom();
            this.render();
        },

        _buildPreviewInnerHtml: function (exp) {
            const docHtml = this._buildExportBodyHtml();
            const z = this._previewZoom || this._computeAutoPreviewZoom();
            const scale = z / 100;
            const baseW = 820;
            const invW = Math.max(baseW, Math.round((Math.max(300, (window.innerWidth || 1024) - (exp ? 32 : 52))) / scale));
            return `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;flex-shrink:0;">
                    <button type="button" class="jn-btn-s" style="padding:7px 11px;font-size:12px;" onclick="Views.Jornalizacion.closePreview()">← Regresar</button>
                    <div style="display:flex;align-items:center;gap:4px;">
                        <button type="button" class="jn-btn-s" style="padding:6px 10px;font-weight:900;" onclick="Views.Jornalizacion.stepPreviewZoom(-10)" title="Alejar">−</button>
                        <button type="button" id="jn-preview-zoom-lbl" class="jn-btn-s" style="padding:6px 8px;font-size:11px;font-weight:800;color:#0b4fa3;min-width:44px;" onclick="Views.Jornalizacion.fitPreviewZoom()" title="Ajustar a pantalla">${z}%</button>
                        <button type="button" class="jn-btn-s" style="padding:6px 10px;font-weight:900;" onclick="Views.Jornalizacion.stepPreviewZoom(10)" title="Acercar">+</button>
                        <button type="button" class="jn-btn-s" style="padding:6px 10px;font-size:11.5px;background:${exp ? '#eff6ff !important' : '#f1f5f9 !important'};color:${exp ? '#0b4fa3 !important' : '#0f172a !important'};border-color:${exp ? '#93c5fd !important' : '#cbd5e1 !important'};" onclick="Views.Jornalizacion.togglePreviewExpand()">${exp ? '⤡ Reducir' : '⤢ Expandir'}</button>
                    </div>
                    <div style="display:flex;gap:5px;">
                        <button type="button" class="jn-btn-p" style="padding:7px 11px;" onclick="Views.Jornalizacion.saveCurrent()" title="Guardar"><i data-lucide="check" style="width:16px;height:16px;"></i></button>
                        <button type="button" class="jn-btn-s" style="padding:7px 10px;" onclick="Views.Jornalizacion.exportPrint()"><i data-lucide="printer" style="width:15px;height:15px;"></i><span>PDF</span></button>
                        <button type="button" class="jn-btn-s" style="padding:7px 10px;" onclick="Views.Jornalizacion.exportWord()"><i data-lucide="file-text" style="width:15px;height:15px;"></i><span>Word</span></button>
                    </div>
                </div>
                <div id="jn-preview-vp" style="flex:1;overflow:auto;border:1px solid #cbd5e1;border-radius:12px;padding:10px;background:#ffffff;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;">
                    <div id="jn-preview-sheet" style="transform:scale(${scale});transform-origin:top left;width:${invW}px;font-size:11.5px;line-height:1.45;">
                        ${docHtml}
                    </div>
                </div>
            `;
        },

        _bindPreviewPinchZoom: function () {
            const vp = document.getElementById('jn-preview-vp');
            const sheet = document.getElementById('jn-preview-sheet');
            if (!vp || !sheet || vp._pinchBound) return;
            vp._pinchBound = true;
            let startDist = 0;
            let startZoom = this._previewZoom || 100;
            const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

            vp.addEventListener('touchstart', (e) => {
                if (e.touches.length === 2) {
                    startDist = getDist(e.touches);
                    startZoom = this._previewZoom || this._computeAutoPreviewZoom();
                }
            }, { passive: true });

            vp.addEventListener('touchmove', (e) => {
                if (e.touches.length === 2 && startDist > 10) {
                    e.preventDefault();
                    const ratio = getDist(e.touches) / startDist;
                    const nextZ = Math.max(40, Math.min(200, Math.round(startZoom * ratio)));
                    this._previewZoom = nextZ;
                    sheet.style.transform = `scale(${(nextZ / 100).toFixed(4)})`;
                    const lbl = document.getElementById('jn-preview-zoom-lbl');
                    if (lbl) lbl.textContent = `${nextZ}%`;
                }
            }, { passive: false });

            vp.addEventListener('touchend', (e) => {
                if (e.touches.length < 2) startDist = 0;
            }, { passive: true });
        },

        _mountFullscreenPreview: function () {
            let fs = document.getElementById('jn-preview-fs-overlay');
            if (!fs) {
                fs = document.createElement('div');
                fs.id = 'jn-preview-fs-overlay';
                document.body.appendChild(fs);
            }
            fs.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:999999;background:#f8fafc;padding:12px;box-sizing:border-box;display:flex;flex-direction:column;font-family:\'Outfit\',-apple-system,BlinkMacSystemFont,sans-serif;';
            fs.innerHTML = this._buildPreviewInnerHtml(true);
            document.body.style.overflow = 'hidden';
            if (window.lucide) lucide.createIcons();
            this._bindPreviewPinchZoom();
        },

        _renderPreview: function () {
            const exp = Boolean(this._previewExpanded);
            if (exp) {
                return `<div class="jn-card" style="padding:20px;text-align:center;color:#64748b;font-size:12.5px;">Vista previa abierta en pantalla completa.</div>`;
            }
            return `
                <div class="jn-card" style="padding:12px;display:flex;flex-direction:column;max-height:78vh;">
                    ${this._buildPreviewInnerHtml(false)}
                </div>
            `;
        },

        _renderTabConfig: function () {
            const d = this.draft;
            const centers = this._getConfiguredCenters();
            const courses = this._getUniqueCourses();
            const asigs = this._getSavedSubjects();

            return `
                <div class="jn-card">
                    <div class="jn-grid2" style="margin-bottom:10px;">
                        <div>
                            <label class="jn-lbl">Centro Educativo</label>
                            ${centers.length ? `
                                <select class="jn-sel" onchange="Views.Jornalizacion.selectCenter(this.value)">
                                    <option value="">Seleccionar...</option>
                                    ${centers.map(ct => `<option value="${this._esc(ct.nombre)}" ${d.centro === ct.nombre ? 'selected' : ''}>${this._esc(ct.nombre)}</option>`).join('')}
                                </select>
                            ` : `<input class="jn-inp" placeholder="Seleccionar..." value="${this._esc(d.centro)}" oninput="Views.Jornalizacion.draft.centro=this.value">`}
                        </div>
                        <div>
                            <label class="jn-lbl">Grado y sección</label>
                            ${courses.length ? `
                                <select class="jn-sel" onchange="Views.Jornalizacion.selectCourse(this.value)">
                                    <option value="">Seleccionar...</option>
                                    ${courses.map(cr => `<option value="${this._esc(cr.id)}" ${d.cursoId === cr.id ? 'selected' : ''}>${this._esc(cr._label)}</option>`).join('')}
                                </select>
                            ` : `<input class="jn-inp" placeholder="Seleccionar..." value="${this._esc(d.grado)}" oninput="Views.Jornalizacion.draft.grado=this.value">`}
                        </div>
                        <div>
                            <label class="jn-lbl">Asignatura</label>
                            <button type="button" class="jn-sel" onclick="Views.Jornalizacion.openSubjectModal()" style="display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;cursor:pointer;min-height:38px !important;">
                                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:${d.asignatura ? '600' : '400'};color:${d.asignatura ? '#0f172a' : '#64748b'};">${this._esc(d.asignatura || 'Seleccionar...')}</span>
                                <span style="font-size:11px;color:#64748b;flex-shrink:0;">▾</span>
                            </button>
                        </div>
                        <div>
                            <label class="jn-lbl">Parcial</label>
                            <select class="jn-sel" onchange="Views.Jornalizacion.selectParcial(this.value)">
                                <option value="">Seleccionar...</option>
                                ${['I Parcial', 'II Parcial', 'III Parcial', 'IV Parcial'].map(p => `<option value="${p}" ${d.parcial === p ? 'selected' : ''}>${p}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    ${(() => {
                        if (!d.lugarCentro && d.centro) {
                            d.lugarCentro = this._getCentroLugar(d.centro);
                        }
                        const hrsSem = this._sumWeeklyHours();
                        const pRange = this._getParcialDateRange();
                        const overlaps = this._getAgendaOverlapsForParcial();
                        const noClassItems = this._getApplicableNoClassDays();
                        const totalEv = overlaps.length + noClassItems.length;
                        const chipSt = (done) => `display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 8px;border-radius:10px;border:1.5px solid ${done ? '#bae6fd' : '#e2e8f0'};background:${done ? '#f0f9ff' : '#f8fafc'};color:${done ? '#0b4fa3' : '#475569'};font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;
                        return `
                    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-bottom:10px;">
                        <button type="button" style="${chipSt(Boolean(d.asignatura))}" onclick="Views.Jornalizacion.openHorarioModal(false, false)">
                            <i data-lucide="clock" style="width:13px;height:13px;flex-shrink:0;"></i>
                            <span>Horario (${hrsSem}h)</span>
                        </button>
                        <button type="button" style="${chipSt(Boolean(d.parcial && pRange.start))}" onclick="Views.Jornalizacion.openParcialDatesModal(false, false)">
                            <i data-lucide="calendar-range" style="width:13px;height:13px;flex-shrink:0;"></i>
                            <span>Fechas parcial</span>
                        </button>
                        <button type="button" style="${chipSt(Boolean(d.fechaExamen2))}" onclick="Views.Jornalizacion.openExamsModal(false, false)">
                            <i data-lucide="calendar-check" style="width:13px;height:13px;flex-shrink:0;"></i>
                            <span>Exámenes</span>
                        </button>
                        <button type="button" style="${chipSt(totalEv > 0)}" onclick="Views.Jornalizacion.openEventosModal(false, false)">
                            <i data-lucide="calendar-off" style="width:13px;height:13px;flex-shrink:0;"></i>
                            <span>Eventos${totalEv > 0 ? ` (${totalEv})` : ''}</span>
                        </button>
                    </div>`;
                    })()}

                    ${(() => {
                        const summaryParts = [d.asignatura, d.grado, d.parcial].filter(Boolean);
                        const hrsSem = this._sumWeeklyHours();
                        return `
                    <div style="font-size:11.5px;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:7px 10px;margin-bottom:10px;text-align:center;line-height:1.35;">
                        ${summaryParts.length
                            ? `Generando para: ${summaryParts.map(p => `<strong>${this._esc(p)}</strong>`).join(' · ')} · (${hrsSem} H/C)`
                            : `Selecciona asignatura, grado y parcial · (${hrsSem} H/C)`}
                    </div>`;
                    })()}
                    <button type="button" class="jn-btn-p" style="width:100%;" onclick="Views.Jornalizacion.generateNineWeeks()">
                        <span>Generar Jornalización</span>
                    </button>
                </div>
            `;
        },

        _renderTabMatriz: function () {
            const d = this.draft;
            if (!d.weeks || !d.weeks.length) {
                return `
                    <div class="jn-card" style="text-align:center;padding:28px 16px;">
                        <div style="font-size:14px;font-weight:800;color:#0b4fa3;margin-bottom:6px;">Aún no has generado la matriz de 9 semanas</div>
                        <div style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Configura el inicio del parcial, días y horas semanales (H/C) en la pestaña 1 o genera directamente con los valores actuales.</div>
                        <button type="button" class="jn-btn-p" onclick="Views.Jornalizacion.generateNineWeeks()">⚡ Generar 9 Semanas Ahora</button>
                    </div>
                `;
            }

            const pills = `
                <div class="jn-wk-pills">
                    ${d.weeks.map(w => `
                        <button type="button" class="jn-wk-pill ${w.semana === 9 ? 'final' : ''} ${d.activeWeek === w.semana ? 'active' : ''}" onclick="Views.Jornalizacion.setWeek(${w.semana})">
                            ${w.semana === 9 ? 'Sem 9: Eval. Final 🔒' : `Semana ${w.semana}`}
                        </button>
                    `).join('')}
                    <button type="button" class="jn-wk-pill ${d.activeWeek === 'all' ? 'active' : ''}" onclick="Views.Jornalizacion.setWeek('all')">Ver todas (1–9)</button>
                </div>
            `;

            const visibleWeeks = d.activeWeek === 'all' ? d.weeks : d.weeks.filter(w => w.semana === Number(d.activeWeek));
            const layoutMode = d.matrizLayout || (window.innerWidth <= 768 ? 'cards' : 'table');

            const blocks = visibleWeeks.map(w => {
                const wIdx = d.weeks.indexOf(w);
                const rows = w.rows || [];
                const firstActiveIdx = rows.findIndex(x => !x.isExamen && !x.isActividadEscolar);
                const masterRow = rows[firstActiveIdx >= 0 ? firstActiveIdx : 0] || {};
                const activeCount = rows.filter(x => !x.isExamen && !x.isActividadEscolar).length || rows.length;

                const headerBar = `
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                        <div>
                            <span style="font-size:14px;font-weight:900;color:${w.locked ? '#b45309' : '#0b4fa3'};">${this._esc(w.titulo)}</span>
                            ${w.locked ? `<span style="display:inline-block;margin-top:4px;font-size:11px;font-weight:800;background:#fef3c7;color:#92400e;padding:3px 8px;border-radius:999px;">Bloqueada: Solo Examen 2 (sin contenidos nuevos)</span>` : ''}
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <div class="jn-view-seg" role="group" aria-label="Vista de matriz">
                                <button type="button" class="${layoutMode === 'cards' ? 'on' : ''}" onclick="Views.Jornalizacion.setMatrizLayout('cards')">Tarjetas</button>
                                <button type="button" class="${layoutMode === 'table' ? 'on' : ''}" onclick="Views.Jornalizacion.setMatrizLayout('table')">Tabla</button>
                            </div>
                            ${!w.locked ? `<button type="button" class="jn-btn-s" onclick="Views.Jornalizacion.suggestWeek(${wIdx})">${(typeof UI !== 'undefined' && UI.getAiSparkleIconSvg) ? UI.getAiSparkleIconSvg(15, false) : ''}<span>Autocompletar</span></button>` : ''}
                        </div>
                    </div>
                `;

                if (layoutMode === 'cards') {
                    const disMaster = w.locked ? 'disabled' : '';
                    const isEditM = this._editingMasterW === wIdx && !w.locked;
                    const stdLines = String(masterRow.estandar || '').split(/\r?\n/).filter(Boolean);
                    const isIngMat = this._isEnglishSubject(d.asignatura);
                    const unitScopeLbl = isIngMat ? 'Chapter / Topic de la Semana' : 'Lección de la Semana';
                    const editFieldLbl = isIngMat ? 'CHAPTER / READING TOPIC' : 'LECCIÓN / LECTURA BASE';
                    const stdHeadLbl = isIngMat ? `Standards / Estándares DCNEB (${stdLines.length || 1})` : `Estándares DCNEB (${stdLines.length || 1})`;
                    return `
                        <div class="jn-card" style="padding:14px;">
                            ${headerBar}
                            <div class="jn-master-box" style="padding:14px;">
                                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
                                    <span style="font-size:10.5px;font-weight:900;text-transform:uppercase;color:#0b4fa3;letter-spacing:0.04em;">${unitScopeLbl} · ${activeCount} sesiones</span>
                                    ${!w.locked ? `<button type="button" class="jn-btn-s" style="padding:4px 8px;" onclick="Views.Jornalizacion.toggleEditMaster(${wIdx})">${isEditM ? '✓ Listo' : '✏️ Editar'}</button>` : ''}
                                </div>
                                ${isEditM ? `
                                    <div style="margin-bottom:8px;">
                                        <label class="jn-lbl">${editFieldLbl}</label>
                                        <textarea class="jn-ta" rows="1" style="font-weight:800;background:#ffffff !important;" ${disMaster} oninput="Views.Jornalizacion._fitTa(this);Views.Jornalizacion.updateWeekField(${wIdx},'leccion',this.value)">${this._esc(masterRow.leccion || '')}</textarea>
                                    </div>
                                    <div>
                                        <label class="jn-lbl">ESTÁNDAR(ES) DCNEB</label>
                                        <textarea class="jn-ta" rows="1" style="background:#ffffff !important;font-size:12.5px !important;" ${disMaster} oninput="Views.Jornalizacion._fitTa(this);Views.Jornalizacion.updateWeekField(${wIdx},'estandar',this.value)">${this._esc(masterRow.estandar || '')}</textarea>
                                    </div>
                                ` : `
                                    <div style="margin-bottom:8px;">${this._formatLeccionHtml(masterRow.leccion || '')}</div>
                                    <details style="background:#ffffff;border:1px solid #dbeafe;border-radius:10px;padding:8px 10px;">
                                        <summary style="font-size:12px;font-weight:800;color:#0b4fa3;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;">
                                            <span>${stdHeadLbl}</span>
                                            <span style="font-size:11px;color:#64748b;">Ver ▾</span>
                                        </summary>
                                        <div style="margin-top:8px;font-size:12px;color:#334155;line-height:1.45;display:grid;gap:5px;">
                                            ${stdLines.map(ln => `<div>${this._esc(ln)}</div>`).join('')}
                                        </div>
                                    </details>
                                `}
                            </div>
                            <div class="jn-timeline">
                                ${rows.map((r, rIdx) => {
                                    const dis = (w.locked || r.isActividadEscolar) ? 'disabled' : '';
                                    const rowCls = r.isActividadEscolar ? 'row-act' : (r.isExamen ? 'row-exam' : '');
                                    const isEditR = this._editingRowKey === `${wIdx}_${rIdx}` && !w.locked;
                                    return `
                                        <div class="jn-sess-card ${rowCls}" style="padding:13px 14px;">
                                            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                                    <span style="background:${r.isExamen ? '#d97706' : (r.isActividadEscolar ? '#ea580c' : '#0b4fa3')};color:#ffffff;font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;">${this._esc(r.hc)}</span>
                                                    <strong style="font-size:14px;color:#0f172a;">${this._esc(r.dia)}</strong>
                                                    ${r.fecha ? `<span style="font-size:12px;color:#475569;font-weight:600;">· ${this._esc(this._formatFechaCorta(r.fecha))}</span>` : ''}
                                                    ${r.valor ? `<span style="background:#dcfce7;color:#166534;font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;">${this._esc(r.valor)}</span>` : ''}
                                                </div>
                                                ${!w.locked ? `<button type="button" class="jn-btn-s" style="padding:4px 8px;" onclick="Views.Jornalizacion.toggleEditRow(${wIdx},${rIdx})">${isEditR ? '✓ Listo' : '✏️'}</button>` : ''}
                                            </div>
                                            ${isEditR ? `
                                                <div style="display:grid;gap:8px;margin-bottom:8px;">
                                                    <div style="display:grid;grid-template-columns:1fr 76px;gap:6px;">
                                                        <div>
                                                            <label class="jn-lbl" style="font-size:10.5px;">FECHA</label>
                                                            <input type="date" class="jn-inp" value="${this._esc(r.fecha)}" oninput="Views.Jornalizacion.updateCell(${wIdx},${rIdx},'fecha',this.value)">
                                                        </div>
                                                        <div>
                                                            <label class="jn-lbl" style="font-size:10.5px;">VALOR</label>
                                                            <input class="jn-inp" style="text-align:center;font-weight:800;" ${dis} value="${this._esc(r.valor)}" oninput="Views.Jornalizacion.updateCell(${wIdx},${rIdx},'valor',this.value)">
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label class="jn-lbl" style="font-size:10.5px;">COMPONENTES Y CONTENIDOS</label>
                                                        <textarea class="jn-ta" rows="1" ${dis} oninput="Views.Jornalizacion._fitTa(this);Views.Jornalizacion.updateCell(${wIdx},${rIdx},'componentes',this.value)">${this._esc(r.componentes)}</textarea>
                                                    </div>
                                                    <div>
                                                        <label class="jn-lbl" style="font-size:10.5px;">ACTIVIDADES DE EVALUACIÓN</label>
                                                        <textarea class="jn-ta" rows="1" ${dis} oninput="Views.Jornalizacion._fitTa(this);Views.Jornalizacion.updateCell(${wIdx},${rIdx},'evaluacion',this.value)">${this._esc(r.evaluacion)}</textarea>
                                                    </div>
                                                    <div>
                                                        <label class="jn-lbl" style="font-size:10.5px;">OBSERVACIONES / EFEMÉRIDES</label>
                                                        <input class="jn-inp" placeholder="Efemérides / Feriado..." value="${this._esc(r.observaciones)}" oninput="Views.Jornalizacion.updateCell(${wIdx},${rIdx},'observaciones',this.value)">
                                                    </div>
                                                </div>
                                            ` : `
                                                ${!r.isExamen && r.estandar ? `
                                                    <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;line-height:1.45;color:#0f172a;">
                                                        <div style="font-weight:800;color:#0b4fa3;margin-bottom:4px;">Estándar correspondiente</div>
                                                        ${this._formatEstandaresHtml(r.estandar)}
                                                    </div>
                                                ` : ''}
                                                ${!r.isExamen && this._getDayExpectativasList(r).length ? `
                                                    <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;line-height:1.45;color:#0f172a;">
                                                        <div style="font-weight:800;color:#5b21b6;margin-bottom:4px;">Expectativas de logro</div>
                                                        <ul style="margin:0;padding-left:18px;display:grid;gap:3px;">${this._getDayExpectativasList(r).map(ex => `<li>${this._esc(ex)}</li>`).join('')}</ul>
                                                    </div>
                                                ` : ''}
                                                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:13px;color:#1e293b;line-height:1.45;">
                                                    <div style="font-weight:800;font-size:12px;color:#0b4fa3;margin-bottom:5px;">Componentes y contenidos</div>
                                                    ${this._formatComponentesHtml(r.componentes)}
                                                </div>
                                                ${(r.evalLines && r.evalLines.length) || r.evaluacion ? `
                                                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:12px;color:#1e293b;line-height:1.45;">
                                                        <div style="font-weight:800;font-size:12px;color:#0b4fa3;margin-bottom:5px;">Evaluación</div>
                                                        ${this._formatEvalLinesHtml(r)}
                                                    </div>
                                                ` : ''}
                                                ${r.observaciones ? `<div style="font-size:11.5px;color:#334155;background:#fff7ed;border:1px solid #fed7aa;border-radius:9px;padding:7px 10px;margin-bottom:8px;line-height:1.45;"><strong style="color:#9a3412;">Observaciones / Instrumentos:</strong> ${this._esc(r.observaciones)}</div>` : ''}
                                            `}
                                            ${!w.locked && !r.isExamen ? `
                                                <div style="display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap;margin-top:4px;">
                                                    <button type="button" class="jn-btn-s" style="padding:8px 13px;border-radius:12px;font-size:12px;font-weight:800;white-space:nowrap;background:#eff6ff !important;color:#0b4fa3 !important;border:1.5px solid #bfdbfe !important;" onclick="Views.Jornalizacion.evalFromRow(${wIdx},${rIdx})">
                                                        Evaluar →
                                                    </button>
                                                    <button type="button" class="jn-btn-s" style="padding:8px 14px;border-radius:12px;font-size:12px;font-weight:800;white-space:nowrap;background:#ecfdf5 !important;color:#047857 !important;border:1.5px solid #6ee7b7 !important;" onclick="Views.Jornalizacion.planFromRow(${wIdx},${rIdx})">
                                                        Planificar →
                                                    </button>
                                                </div>
                                            ` : ''}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `;
                }

                return `
                    <div class="jn-card" style="padding:12px;">
                        ${headerBar}
                        <div class="jn-master-box" style="padding:10px 12px;margin-bottom:10px;">
                            ${this._formatLeccionHtml(masterRow.leccion || '')}
                        </div>
                        <div class="jn-tbl-wrap">
                            <table class="jn-tbl">
                                <thead>
                                    <tr>
                                        <th style="width:1%;white-space:nowrap;">DÍA</th>
                                        <th style="width:1%;white-space:nowrap;">FECHA</th>
                                        <th style="width:1%;white-space:nowrap;text-align:center;">H/C</th>
                                        <th style="min-width:210px;">ESTÁNDAR</th>
                                        <th style="min-width:210px;">EXPECTATIVAS DE LOGRO</th>
                                        <th style="min-width:210px;">COMPONENTES Y CONTENIDOS</th>
                                        <th style="min-width:240px;">ACTIVIDADES DE EVALUACIÓN</th>
                                        <th style="width:1%;white-space:nowrap;text-align:center;">VALOR</th>
                                        <th style="min-width:190px;">OBSERVACIONES</th>
                                        <th style="width:1%;white-space:nowrap;">ACCIÓN</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${(() => {
                                        const rows = w.rows || [];
                                        return rows.map((r, rIdx) => {
                                            const rowCls = r.isActividadEscolar ? 'row-act' : (r.isExamen ? 'row-exam' : '');
                                            const subs = this._buildTableSubRows(r);
                                            const span = subs.length;
                                            return subs.map((sub, sIdx) => `
                                                <tr class="${rowCls}">
                                                    ${sIdx === 0 ? `<td rowspan="${span}" style="font-weight:800;vertical-align:middle;white-space:nowrap;padding:6px 5px;">${this._esc(r.dia)}</td>` : ''}
                                                    ${sIdx === 0 ? `<td rowspan="${span}" style="white-space:nowrap;font-weight:700;vertical-align:middle;padding:6px 5px;">${this._esc(this._formatFechaCorta(r.fecha))}</td>` : ''}
                                                    <td style="text-align:center;font-weight:800;color:#0b4fa3;vertical-align:middle;white-space:nowrap;padding:6px 5px;">${this._esc(sub.hc)}</td>
                                                    <td style="line-height:1.45;">${this._formatEstandaresHtml(sub.estandar)}</td>
                                                    <td style="line-height:1.45;">${this._esc(sub.expectativa)}</td>
                                                    <td style="line-height:1.45;">${this._formatComponentesHtml(sub.componente)}</td>
                                                    <td style="line-height:1.45;">${sub.evalHtml}</td>
                                                    <td style="text-align:center;vertical-align:middle;font-weight:800;color:${sub.valor && sub.valor !== '—' ? '#166534' : '#94a3b8'};white-space:nowrap;padding:6px 5px;">${this._esc(sub.valor || '—')}</td>
                                                    <td style="line-height:1.4;">${this._formatObservacionesHtml(sub.observacion)}</td>
                                                    ${sIdx === 0 ? `<td rowspan="${span}" style="vertical-align:middle;white-space:nowrap;">
                                                        ${!w.locked && !r.isActividadEscolar && !r.isExamen ? `
                                                            <div style="display:flex;flex-direction:column;gap:5px;">
                                                                <button type="button" class="jn-btn-s" style="background:#ecfdf5 !important;color:#047857 !important;border-color:#6ee7b7 !important;width:100%;justify-content:center;" onclick="Views.Jornalizacion.planFromRow(${wIdx},${rIdx})">
                                                                    Planificar →
                                                                </button>
                                                                <button type="button" class="jn-btn-s" style="background:#eff6ff !important;color:#0b4fa3 !important;border-color:#bfdbfe !important;width:100%;justify-content:center;" onclick="Views.Jornalizacion.evalFromRow(${wIdx},${rIdx})">
                                                                    Evaluar →
                                                                </button>
                                                            </div>
                                                        ` : ''}
                                                    </td>` : ''}
                                                </tr>
                                            `).join('');
                                        }).join('');
                                    })()}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }).join('');

            return pills + blocks;
        },

        _getPonderacionTotal: function () {
            const p = (this.draft && this.draft.ponderacion && typeof this.draft.ponderacion === 'object')
                ? this.draft.ponderacion
                : this._defaultPonderacion();
            return Object.values(p).reduce((acc, item) => acc + (Number(item && item.pct) || 0), 0);
        },

        _renderTabEvaluacion: function () {
            const d = this.draft;
            const isIng = this._isEnglishSubject(d.asignatura);
            d.ponderacion = this._defaultPonderacion(d.asignatura, d.grado);
            const maxCap = this._getAulaCap();
            const needsCleanSync = Array.isArray(d.cotejo) && d.cotejo.some(r => this._isExcludedFromSumativas(r) || /^¿?qu[eé]\s+aprend[ií]\??$/i.test(String(r.actividad || '').trim()));
            if (needsCleanSync && Array.isArray(d.weeks) && d.weeks.length) {
                this.syncCotejoFromWeeks(true);
            } else {
                d.cotejo = this._normalizeSumativasCap(d.cotejo || this._defaultCotejo(), maxCap, isIng);
            }
            const unidadLbl = this._getUnidadHeaderLabel();
            const rawSum = (d.cotejo || []).reduce((a, r) => a + (Number(r.porcentaje) || 0), 0);
            const sumTotal = isIng ? (Math.round(rawSum * 100) / 100) : Math.round(rawSum);

            return `
                <div class="jn-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <div style="font-size:14px;font-weight:900;color:#0b4fa3;">${isIng ? 'Classroom Evaluation Activities / Sumativas' : 'Actividades Sumativas'} · ${this._esc(unidadLbl)}</div>
                            <span id="jn-cotejo-total" class="${sumTotal <= maxCap + 0.001 ? 'jn-badge-ok' : 'jn-badge-err'}">${sumTotal}% / ${maxCap}% máx.</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <button type="button" class="jn-btn-s" onclick="Views.Jornalizacion.syncCotejoFromWeeks()">🔄 Sincronizar Sumativas</button>
                            <button type="button" class="jn-btn-s" style="background:#0b4fa3 !important;color:#ffffff !important;border-color:#0b4fa3 !important;" onclick="Views.Jornalizacion.sendActividadesLibroToCuadro()">📋 Enviar a Cuadro Controlador</button>
                        </div>
                    </div>
                    <div class="jn-tbl-wrap">
                        <table class="jn-tbl" style="min-width:820px;">
                            <thead>
                                <tr>
                                    <th style="width:1%;white-space:nowrap;">${isIng ? 'Chapter' : 'Lección'}</th>
                                    <th style="min-width:210px;">${isIng ? 'Classroom Activity / Workbook Task' : 'Actividad Sumativa'}</th>
                                    <th style="width:1%;white-space:nowrap;text-align:center;border-right:2px solid rgba(255,255,255,0.35);">Valor (%)</th>
                                    ${CRITERIOS_COTEJO.map(c => `<th style="text-align:center;">${c}</th>`).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${(() => {
                                    const list = d.cotejo || [];
                                    return list.map((row, idx) => {
                                        const groupVal = isIng ? (row.chapterNum || row.leccionNum) : row.leccionNum;
                                        const prevGroup = idx > 0 ? (isIng ? (list[idx - 1].chapterNum || list[idx - 1].leccionNum) : list[idx - 1].leccionNum) : null;
                                        const prevSame = idx > 0 && prevGroup === groupVal;
                                        const span = prevSame ? 0 : list.filter(x => (isIng ? (x.chapterNum || x.leccionNum) : x.leccionNum) === groupVal).length;
                                        const cellVal = isIng ? (Math.round((Number(row.porcentaje) || 0.25) * 100) / 100) : Math.max(1, Math.round(Number(row.porcentaje) || 1));
                                        return `
                                            <tr>
                                                ${span > 0 ? `<td rowspan="${span}" style="font-weight:800;color:#0b4fa3;white-space:nowrap;vertical-align:middle;">${isIng ? 'Chapter' : 'Lección'} ${groupVal}</td>` : ''}
                                                <td><input class="jn-inp" value="${this._esc(row.actividad)}" oninput="Views.Jornalizacion.draft.cotejo[${idx}].actividad=this.value"></td>
                                                <td style="border-right:2px solid #cbd5e1;text-align:center;vertical-align:middle;"><input type="number" step="${isIng ? '0.25' : '1'}" min="${isIng ? '0.25' : '1'}" max="${maxCap}" class="jn-inp" style="width:68px;text-align:center;font-weight:800;" value="${cellVal}" oninput="Views.Jornalizacion.updateSumativaPct(${idx}, this)"></td>
                                                ${CRITERIOS_COTEJO.map((_, cIdx) => `
                                                    <td style="text-align:center;vertical-align:middle;">
                                                        <input type="checkbox" ${row.criterios[cIdx] ? 'checked' : ''} onchange="Views.Jornalizacion.draft.cotejo[${idx}].criterios[${cIdx}]=this.checked">
                                                    </td>
                                                `).join('')}
                                            </tr>
                                        `;
                                    }).join('');
                                })()}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        },

        sendActividadesLibroToCuadro: function () {
            const d = this.draft;
            if (!d || !Array.isArray(d.cotejo) || !d.cotejo.length) {
                if (window.UI && UI.toast) UI.toast('Primero genera la Jornalización para tener las actividades sumativas.', 'warning');
                return;
            }
            const st = this._getStoreRef();
            if (!st || !st.data) {
                if (window.UI && UI.toast) UI.toast('No se encontró la base de datos de cursos.', 'error');
                return;
            }
            const norm = (s) => this._normText(s);
            const courses = Array.isArray(st.data.cursos) ? st.data.cursos : [];
            let course = courses.find(c => c && String(c.id) === String(d.cursoId)) || null;
            if (!course) {
                course = courses.find(c => c && norm(c.asignatura) === norm(d.asignatura) && norm(c.grado).includes(norm(d.grado)))
                    || courses.find(c => c && String(c.id) === String(st.data.activeCourseId))
                    || null;
            }
            if (!course) {
                if (window.UI && UI.toast) UI.toast('Selecciona un curso válido antes de enviar al Cuadro Controlador.', 'warning');
                return;
            }

            const normP = this._normParcial(d.parcial || 'I Parcial');
            const pNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const parciales = (typeof st.getParcialByCourse === 'function' ? st.getParcialByCourse(course.id) : (st.data.parciales || []).filter(p => String(p.cursoId) === String(course.id)));
            const pObj = parciales.find(p => Number(p.numero) === pNum) || parciales[pNum - 1] || parciales[0];
            if (!pObj) {
                if (window.UI && UI.toast) UI.toast('Configura los parciales del curso antes de enviar al Cuadro Controlador.', 'warning');
                return;
            }

            // Asegurar que la jornalización actual quede persistida en historial para futura re-sincronización
            const hist = this._loadHistory();
            const hIdx = hist.findIndex(h => h && h.id === d.id);
            const snap = JSON.parse(JSON.stringify(d));
            if (hIdx >= 0) hist[hIdx] = snap; else hist.unshift(snap);
            this._saveHistory(hist);

            if (!Array.isArray(st.data.actividades)) st.data.actividades = [];
            let act = st.data.actividades.find(a =>
                a && String(a.cursoId) === String(course.id) &&
                String(a.parcialId) === String(pObj.id) &&
                a.dimensionKey === 'aula' &&
                /actividades\s+de(?:l)?\s+libro/i.test(String(a.nombre || ''))
            );

            const maxCap = this._getAulaCap();
            if (!act) {
                act = {
                    id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
                    cursoId: course.id,
                    parcialId: pObj.id,
                    dimensionKey: 'aula',
                    nombre: 'Actividades del Libro',
                    tipo: 'Proyecto',
                    tipoEval: 'proyecto_acumulativo',
                    puntajeMax: maxCap,
                    fecha: d.fechaInicioParcial || new Date().toISOString().slice(0, 10),
                    customFollowups: []
                };
                st.data.actividades.push(act);
            } else {
                act.tipoEval = 'proyecto_acumulativo';
            }

            if (window.Views && Views.Evaluacion && typeof Views.Evaluacion.syncFollowupsFromJornalizacion === 'function') {
                Views.Evaluacion.syncFollowupsFromJornalizacion(act.id, true);
                // Forzar actualización aunque ya tuviera nombres previos
                const tasks = Views.Evaluacion._extractJornalizacionTasks(d);
                if (tasks.length) {
                    const maxPts = parseFloat(act.puntajeMax) || maxCap;
                    const sumRaw = tasks.reduce((acc, t) => acc + (Number(t.porcentaje) || 1), 0) || 1;
                    const oldList = Array.isArray(act.customFollowups) ? act.customFollowups : [];
                    act.customFollowups = tasks.map((t, i) => ({
                        id: (oldList[i] && oldList[i].id) ? oldList[i].id : ('f' + (i + 1)),
                        nombre: t.nombreCorto,
                        puntaje: Math.max(0.1, Math.round(((t.porcentaje / sumRaw) * maxPts) * 10) / 10),
                        fecha: t.fecha || '',
                        criterio: t.tituloCompleto,
                        activo: oldList[i] ? (oldList[i].activo !== false) : true,
                        tareaResumen: t
                    }));
                    const curSum = Math.round(act.customFollowups.reduce((s, f) => s + (parseFloat(f.puntaje) || 0), 0) * 10) / 10;
                    const diff = Math.round((maxPts - curSum) * 10) / 10;
                    if (Math.abs(diff) > 0.01 && act.customFollowups.length > 0) {
                        const last = act.customFollowups[act.customFollowups.length - 1];
                        last.puntaje = Math.max(0.1, Math.round((last.puntaje + diff) * 10) / 10);
                    }
                }
            }

            st.save();
            if (window.UI && UI.toast) {
                UI.toast(`✅ "Actividades del Libro" vinculada en Actividades de Aula (${act.customFollowups.length} tareas del ${d.parcial || 'Parcial'}).`, 'success');
            }
        },

        updateSumativaPct: function (idx, inputEl) {
            const list = (this.draft && Array.isArray(this.draft.cotejo)) ? this.draft.cotejo : [];
            if (!list[idx]) return;
            const isIng = this._isEnglishSubject();
            const maxCap = this._getAulaCap();
            const othersSum = list.reduce((acc, row, i) => acc + (i === idx ? 0 : (Number(row.porcentaje) || 0)), 0);
            const maxAllowed = Math.max(isIng ? 0.25 : 1, Math.round((maxCap - othersSum) * 100) / 100);
            let val = isIng
                ? Math.max(0.25, Math.round((parseFloat(inputEl && inputEl.value) || 0.25) * 100) / 100)
                : Math.max(1, Math.round(Number(inputEl && inputEl.value) || 1));
            if (val > maxAllowed) {
                val = maxAllowed;
                if (inputEl) inputEl.value = String(val);
            }
            list[idx].porcentaje = val;
            const total = Math.round((othersSum + val) * 100) / 100;
            const el = document.getElementById('jn-cotejo-total');
            if (el) {
                el.textContent = `${total}% / ${maxCap}% máx.`;
                el.className = total <= maxCap + 0.001 ? 'jn-badge-ok' : 'jn-badge-err';
            }
        },

        setTab: function (tab) {
            this.draft.activeTab = tab;
            this.render();
            const cont = document.getElementById('content');
            if (cont) cont.scrollTop = 0;
        },
        setWeek: function (wk) { this.draft.activeWeek = wk; this._editingRowKey = null; this._editingMasterW = null; this.render(); },
        setMatrizLayout: function (mode) { this.draft.matrizLayout = mode; this.render(); },
        toggleEditMaster: function (wIdx) { this._editingMasterW = (this._editingMasterW === wIdx) ? null : wIdx; this.render(); },
        toggleEditRow: function (wIdx, rIdx) {
            const key = `${wIdx}_${rIdx}`;
            this._editingRowKey = (this._editingRowKey === key) ? null : key;
            this.render();
        },
        updateWeekField: function (wIdx, field, val) {
            const w = this.draft && this.draft.weeks && this.draft.weeks[wIdx];
            if (!w || w.locked || !Array.isArray(w.rows)) return;
            w.rows.forEach(r => { if (!r.isExamen && !r.isActividadEscolar) r[field] = val; });
        },

        _sumWeeklyHours: function () {
            const d = this.draft;
            if (!d) return 5;
            const days = (Array.isArray(d.diasClase) && d.diasClase.length) ? d.diasClase : [1, 2, 3, 4, 5];
            const map = d.horasPorDia || {};
            const total = days.reduce((acc, idx) => acc + Math.max(1, Math.min(5, Number(map[idx]) || 1)), 0);
            d.horasSemanales = total;
            return total;
        },

        stepDayHours: function (dayIdx, delta) {
            const d = this.draft;
            if (!d) return;
            if (!d.horasPorDia) d.horasPorDia = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
            const cur = Number(d.horasPorDia[dayIdx]) || 1;
            d.horasPorDia[dayIdx] = Math.max(1, Math.min(5, cur + delta));
            this._sumWeeklyHours();
            this.render();
        },

        toggleDay: function (dayIdx) {
            const d = this.draft;
            if (!Array.isArray(d.diasClase)) d.diasClase = [1, 2, 3, 4, 5];
            if (!d.horasPorDia) d.horasPorDia = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
            const pos = d.diasClase.indexOf(dayIdx);
            if (pos >= 0 && d.diasClase.length > 1) d.diasClase.splice(pos, 1);
            else if (pos < 0) {
                d.diasClase.push(dayIdx);
                if (!d.horasPorDia[dayIdx]) d.horasPorDia[dayIdx] = 1;
            }
            d.diasClase.sort((a, b) => a - b);
            this._sumWeeklyHours();
            this._autoAssignExamDates(true);
            this.render();
        },

        _getConfiguredParcialDates: function (parcialLabel, cursoId) {
            const normP = this._normParcial(parcialLabel);
            const pNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : (parcialLabel ? 1 : 0)));
            if (!pNum) return null;
            if (window.Views && Views.Config && typeof Views.Config.getParcialesFechasMap === 'function') {
                const map = Views.Config.getParcialesFechasMap(cursoId || null);
                if (map && map[pNum] && map[pNum].inicio) {
                    return { inicio: map[pNum].inicio, fin: map[pNum].fin || '' };
                }
            }
            const sd = this._getStoreSnapshot();
            const isIso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '').slice(0, 10));
            const savedCfg = sd.configAcademica && sd.configAcademica.parcialesFechas;
            if (savedCfg && savedCfg[pNum] && isIso(savedCfg[pNum].inicio)) {
                return { inicio: String(savedCfg[pNum].inicio).slice(0, 10), fin: String(savedCfg[pNum].fin || '').slice(0, 10) };
            }
            const list = Array.isArray(sd.parciales) ? sd.parciales : [];
            const pickIso = (p) => {
                if (!p) return null;
                const ini = String(p.inicio || p.fechaInicio || p.start || '').slice(0, 10);
                const fin = String(p.fin || p.fechaFin || p.end || '').slice(0, 10);
                return (isIso(ini) || isIso(fin)) ? { inicio: ini, fin: fin } : null;
            };
            let matched = null;
            if (cursoId) {
                matched = list.find(p => p && String(p.cursoId) === String(cursoId) && Number(p.numero) === pNum);
            }
            if (!matched) {
                matched = list.find(p => p && Number(p.numero) === pNum && (p.inicio || p.fechaInicio));
            }
            const fromStore = pickIso(matched);
            if (fromStore && fromStore.inicio) return fromStore;
            const anio = Number((this.draft && this.draft.anio) || (sd.configAcademica && sd.configAcademica.anioLectivo) || new Date().getFullYear()) || new Date().getFullYear();
            const defaults = {
                1: { inicio: `${anio}-02-01`, fin: `${anio}-04-15` },
                2: { inicio: `${anio}-04-16`, fin: `${anio}-06-30` },
                3: { inicio: `${anio}-07-01`, fin: `${anio}-09-15` },
                4: { inicio: `${anio}-09-16`, fin: `${anio}-11-30` }
            };
            return defaults[pNum] || null;
        },

        _syncParcialDatesFromStore: function (force) {
            if (!this.draft || !this.draft.parcial) return false;
            const cfg = this._getConfiguredParcialDates(this.draft.parcial, this.draft.cursoId);
            if (!cfg) return false;
            if (force || !this.draft._customStartDate) {
                if (cfg.inicio) this.draft.fechaInicioParcial = cfg.inicio;
            }
            if (force || !this.draft._customEndDate) {
                if (cfg.fin) this.draft.fechaFinParcial = cfg.fin;
            }
            return true;
        },

        selectParcial: function (val) {
            if (!this.draft) return;
            this.draft.parcial = val;
            this.draft._customStartDate = false;
            this.draft._customEndDate = false;
            this._syncParcialDatesFromStore(true);
            this._autoAssignExamDates(true);
            this.render();
            if (val) {
                this.openParcialDatesModal(false, true);
            }
        },

        closeFlowModal: function () {
            const el = document.getElementById('jn-flow-modal');
            if (el) el.remove();
            const old = document.getElementById('jn-parcial-dates-modal');
            if (old) old.remove();
            this._activeFlowModal = null;
        },

        _mountFlowModal: function (html) {
            let el = document.getElementById('jn-flow-modal');
            if (!el) {
                el = document.createElement('div');
                el.id = 'jn-flow-modal';
                el.className = 'jn-gen-backdrop';
                el.onclick = (e) => { if (e.target === el) Views.Jornalizacion.closeFlowModal(); };
                document.body.appendChild(el);
            }
            el.innerHTML = html;
            if (window.lucide) lucide.createIcons();
        },

        _formatFechaBonita: function (iso) {
            if (!iso) return 'Sin definir';
            const dt = new Date(String(iso).slice(0, 10) + 'T12:00:00');
            if (isNaN(dt.getTime())) return this._formatFechaCorta(iso);
            const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
            return `${dt.getDate()} ${meses[dt.getMonth()]} ${dt.getFullYear()}`;
        },

        /* ---- MODAL 1: HORARIO DE LA ASIGNATURA ---- */
        openHorarioModal: function (editMode, chainNext) {
            const d = this.draft;
            if (!d) return;
            const isEdit = Boolean(editMode);
            const chain = Boolean(chainNext);
            this._activeFlowModal = { type: 'horario', edit: isEdit, chain };
            const hrsSem = this._sumWeeklyHours();
            const activeDays = DIAS_SEMANA.filter(day => (d.diasClase || []).includes(day.idx));

            if (!isEdit) {
                const daysRow = DIAS_SEMANA.map(day => {
                    const on = (d.diasClase || []).includes(day.idx);
                    const hrs = (d.horasPorDia && Number(d.horasPorDia[day.idx])) || 1;
                    return `
                        <div style="display:flex;flex-direction:column;align-items:center;gap:5px;min-width:0;">
                            <span style="font-size:10.5px;font-weight:800;letter-spacing:0.04em;color:${on ? '#008ca8' : '#64748b'};text-transform:uppercase;">${day.corto}</span>
                            <div style="width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:800;${on ? 'background:linear-gradient(135deg,#0b4fa3 0%,#00a896 100%);color:#ffffff;box-shadow:0 4px 12px rgba(11,79,163,0.22);' : 'background:#ffffff;border:1.5px solid #e2e8f0;color:#cbd5e1;'}">${on ? `${hrs}h` : '—'}</div>
                            <span style="width:5px;height:5px;border-radius:50%;background:${on ? '#00a896' : 'transparent'};"></span>
                        </div>
                    `;
                }).join('');
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card">
                        <div class="jn-fm-title">¿Es correcto el horario de ${this._esc(d.asignatura || 'esta asignatura')}?</div>
                        <div class="jn-fm-sub" style="margin-bottom:16px;">Total configurado: <strong style="color:#0f172a;">${hrsSem} H/C semanales</strong></div>
                        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:20px;padding:4px 0;">
                            ${daysRow}
                        </div>
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.acceptHorarioModal()">Aceptar</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openHorarioModal(true, ${chain})">Modificar</button>
                        </div>
                    </div>
                `);
            } else {
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card" style="max-width:370px;text-align:left;max-height:84vh;display:flex;flex-direction:column;">
                        <div class="jn-fm-title" style="text-align:center;font-size:18px;margin-bottom:4px;">Modificar horario</div>
                        <div class="jn-fm-sub" style="text-align:center;margin-bottom:14px;">${this._esc(d.asignatura || 'Asignatura')} · Total: <strong style="color:#0f172a;">${hrsSem} H/C</strong></div>
                        <div class="jn-day-grid" style="overflow-y:auto;margin-bottom:16px;">
                            ${DIAS_SEMANA.map(day => {
                                const on = (d.diasClase || []).includes(day.idx);
                                const hrs = (d.horasPorDia && Number(d.horasPorDia[day.idx])) || 1;
                                return `
                                    <div class="jn-day-box ${on ? 'on' : ''}">
                                        <button type="button" onclick="Views.Jornalizacion.toggleDayInModal(${day.idx})" style="display:inline-flex;align-items:center;gap:8px;border:none;background:transparent;padding:0;cursor:pointer;min-width:0;flex:1;text-align:left;">
                                            <span class="jn-day-chip ${on ? 'on' : ''}" style="pointer-events:none;">${day.letra}</span>
                                            <span style="font-size:12.5px;font-weight:700;color:${on ? '#007a94' : '#64748b'};">${day.nombre}</span>
                                        </button>
                                        ${on ? `
                                            <div class="jn-hr-ctrl">
                                                <button type="button" class="jn-hr-btn" onclick="Views.Jornalizacion.stepDayHoursInModal(${day.idx},-1)" aria-label="Menos horas">−</button>
                                                <span style="font-size:11.5px;font-weight:800;color:#007a94;min-width:34px;text-align:center;">${hrs} H/C</span>
                                                <button type="button" class="jn-hr-btn" onclick="Views.Jornalizacion.stepDayHoursInModal(${day.idx},1)" aria-label="Más horas">+</button>
                                            </div>
                                        ` : `<span style="font-size:11px;font-weight:600;color:#94a3b8;padding-right:4px;">Libre</span>`}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.acceptHorarioModal()">Guardar</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openHorarioModal(false, ${chain})">Volver</button>
                        </div>
                    </div>
                `);
            }
        },

        toggleDayInModal: function (dayIdx) {
            const chain = Boolean(this._activeFlowModal && this._activeFlowModal.chain);
            this.toggleDay(dayIdx);
            this.openHorarioModal(true, chain);
        },

        stepDayHoursInModal: function (dayIdx, delta) {
            const chain = Boolean(this._activeFlowModal && this._activeFlowModal.chain);
            this.stepDayHours(dayIdx, delta);
            this.openHorarioModal(true, chain);
        },

        acceptHorarioModal: function () {
            this.closeFlowModal();
            this.render();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast(`Horario confirmado (${this._sumWeeklyHours()} H/C)`, 'success');
            }
        },

        /* ---- MODAL 2: FECHAS DEL PARCIAL (HOMOLOGADO CON ASISTENTE Y AJUSTES) ---- */
        openParcialDatesModal: function (editMode, chainNext) {
            const d = this.draft;
            if (!d) return;
            this._syncParcialDatesFromStore(true);
            const chain = Boolean(chainNext);
            const normP = this._normParcial(d.parcial || 'I Parcial');
            const pNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const pLbl = d.parcial || 'I Parcial';

            if (window.Views && Views.Config && typeof Views.Config.openParcialesModal === 'function') {
                this.closeFlowModal();
                Views.Config.openParcialesModal({
                    cursoId: d.cursoId || null,
                    onlyNum: pNum,
                    subtitle: `Confirma o ajusta las fechas del ${pLbl} (sincronizado con Ajustes Generales).`,
                    confirmLabel: chain ? 'Guardar y continuar' : 'Guardar',
                    onSave: (map) => {
                        const sel = map && map[pNum];
                        if (sel && sel.inicio) {
                            d.fechaInicioParcial = sel.inicio;
                            d.fechaFinParcial = sel.fin || '';
                            d._customStartDate = false;
                            d._customEndDate = false;
                        }
                        this._autoAssignExamDates(true);
                        this.render();
                        if (chain) {
                            this.openExamsModal(false, true);
                        }
                    }
                });
                return;
            }

            const autoRange = this._getParcialDateRange();
            const startIso = d.fechaInicioParcial || autoRange.start || '';
            const endIso = d.fechaFinParcial || autoRange.end || '';
            this._activeFlowModal = { type: 'fechas', edit: true, chain };
            this._mountFlowModal(`
                <div class="jn-gen-card jn-fm-card" style="text-align:left;">
                    <div class="jn-fm-title" style="text-align:center;font-size:18px;margin-bottom:4px;">Fechas del ${this._esc(pLbl)}</div>
                    <div class="jn-fm-sub" style="text-align:center;margin-bottom:16px;">Ajusta el inicio y final del parcial.</div>
                    <div style="display:grid;gap:12px;margin-bottom:14px;">
                        <div>
                            <label class="jn-lbl" for="jn-pm-start">Inicio del parcial</label>
                            <input id="jn-pm-start" type="date" class="jn-inp" value="${this._esc(startIso)}">
                        </div>
                        <div>
                            <label class="jn-lbl" for="jn-pm-end">Final del parcial</label>
                            <input id="jn-pm-end" type="date" class="jn-inp" value="${this._esc(endIso)}">
                        </div>
                    </div>
                    <div id="jn-pm-err" style="display:none;font-size:12px;font-weight:600;color:#b91c1c;background:#fef2f2;border-radius:10px;padding:8px 10px;margin-bottom:12px;text-align:center;"></div>
                    <div class="jn-fm-stack">
                        <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.saveParcialDatesModal(${chain})">Guardar</button>
                        <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.closeFlowModal()">Cancelar</button>
                    </div>
                </div>
            `);
        },

        acceptParcialDatesModal: function (chainNext) {
            if (chainNext) {
                this.openExamsModal(false, true);
                return;
            }
            this.closeFlowModal();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast(`Fechas de ${this.draft && this.draft.parcial ? this.draft.parcial : 'parcial'} confirmadas`, 'success');
            }
        },

        saveParcialDatesModal: function (chainNext) {
            const d = this.draft;
            if (!d) return;
            const startEl = document.getElementById('jn-pm-start');
            const endEl = document.getElementById('jn-pm-end');
            const errEl = document.getElementById('jn-pm-err');
            const startVal = startEl ? String(startEl.value || '').trim() : '';
            const endVal = endEl ? String(endEl.value || '').trim() : '';
            if (!startVal || !endVal) {
                if (errEl) { errEl.textContent = 'Selecciona tanto la fecha de inicio como la fecha final.'; errEl.style.display = 'block'; }
                return;
            }
            if (endVal < startVal) {
                if (errEl) { errEl.textContent = 'La fecha final no puede ser anterior a la fecha de inicio.'; errEl.style.display = 'block'; }
                return;
            }
            d.fechaInicioParcial = startVal;
            d.fechaFinParcial = endVal;
            d._customStartDate = true;
            d._customEndDate = true;
            this._autoAssignExamDates(true);
            this.render();
            if (chainNext) {
                this.openExamsModal(false, true);
                return;
            }
            this.closeFlowModal();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast(`Fechas de ${d.parcial || 'parcial'} actualizadas`, 'success');
            }
        },

        /* ---- MODAL 3: FECHAS DE EXÁMENES ---- */
        openExamsModal: function (editMode, chainNext) {
            const d = this.draft;
            if (!d) return;
            const isEdit = Boolean(editMode);
            const chain = Boolean(chainNext);
            this._activeFlowModal = { type: 'examenes', edit: isEdit, chain };
            const ex1Disabled = d.incluirExamen1Sem4 === false;
            const p1 = d.pctExamen1 != null ? Math.round(Number(d.pctExamen1)) : 20;
            const p2 = d.pctExamen2 != null ? Math.round(Number(d.pctExamen2)) : 20;
            const pRange = this._getParcialDateRange();

            if (!isEdit) {
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card">
                        <div class="jn-fm-title">¿Deseas usar estas fechas de exámenes?</div>
                        <div class="jn-fm-sub">Se sugieren automáticamente según el calendario del parcial.</div>
                        <div class="jn-fm-info">
                            <div class="jn-fm-range" style="justify-content:space-around;">
                                <div class="jn-fm-range-col">
                                    <div class="jn-fm-range-lbl">Examen 1 (${ex1Disabled ? 'Omitido' : p1 + '%'})</div>
                                    <div class="jn-fm-range-val" style="color:${ex1Disabled ? '#94a3b8' : '#0f172a'};">${this._esc(ex1Disabled ? 'No incluido' : (d.fechaExamen1 ? this._formatFechaBonita(d.fechaExamen1) : 'Automático'))}</div>
                                </div>
                                <span class="jn-fm-range-sep">·</span>
                                <div class="jn-fm-range-col">
                                    <div class="jn-fm-range-lbl">Examen 2 (${p2}%)</div>
                                    <div class="jn-fm-range-val">${this._esc(d.fechaExamen2 ? this._formatFechaBonita(d.fechaExamen2) : 'Automático')}</div>
                                </div>
                            </div>
                        </div>
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.acceptExamsModal(${chain})">Aceptar</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openExamsModal(true, ${chain})">Modificar</button>
                        </div>
                    </div>
                `);
            } else {
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card" style="max-width:370px;text-align:left;">
                        <div class="jn-fm-title" style="text-align:center;font-size:18px;margin-bottom:4px;">Fechas de exámenes</div>
                        <div class="jn-fm-sub" style="text-align:center;margin-bottom:14px;">Ajusta fechas y porcentajes de evaluación.</div>
                        <div style="display:grid;gap:10px;margin-bottom:16px;">
                            <div style="background:#f8fafc;border-radius:14px;padding:11px;">
                                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
                                    <span style="font-size:12px;font-weight:700;color:#0f172a;">Examen 1</span>
                                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:#64748b;cursor:pointer;margin:0;">
                                        <input id="jn-exm-inc1" type="checkbox" ${!ex1Disabled ? 'checked' : ''} onchange="const f=document.getElementById('jn-exm-f1'),p=document.getElementById('jn-exm-p1'); if(f) f.disabled=!this.checked; if(p) p.disabled=!this.checked;">
                                        Incluir
                                    </label>
                                </div>
                                <div style="display:grid;grid-template-columns:1fr 72px;gap:8px;">
                                    <input id="jn-exm-f1" type="date" class="jn-inp" ${ex1Disabled ? 'disabled' : ''} ${pRange.start ? `min="${pRange.start}"` : ''} ${pRange.end ? `max="${pRange.end}"` : ''} value="${this._esc(d.fechaExamen1 || '')}">
                                    <div style="display:flex;align-items:center;background:#ffffff;border:1.5px solid #e2e8f0;border-radius:10px;padding:0 6px;">
                                        <input id="jn-exm-p1" type="number" min="0" max="100" ${ex1Disabled ? 'disabled' : ''} value="${p1}" style="width:100%;border:none;outline:none;text-align:center;font-size:12.5px;font-weight:700;color:#0f172a;background:transparent;">
                                        <span style="font-size:11.5px;font-weight:700;color:#64748b;">%</span>
                                    </div>
                                </div>
                            </div>
                            <div style="background:#f8fafc;border-radius:14px;padding:11px;">
                                <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:7px;">Examen 2</div>
                                <div style="display:grid;grid-template-columns:1fr 72px;gap:8px;">
                                    <input id="jn-exm-f2" type="date" class="jn-inp" ${pRange.start ? `min="${pRange.start}"` : ''} ${pRange.end ? `max="${pRange.end}"` : ''} value="${this._esc(d.fechaExamen2 || '')}">
                                    <div style="display:flex;align-items:center;background:#ffffff;border:1.5px solid #e2e8f0;border-radius:10px;padding:0 6px;">
                                        <input id="jn-exm-p2" type="number" min="0" max="100" value="${p2}" style="width:100%;border:none;outline:none;text-align:center;font-size:12.5px;font-weight:700;color:#0f172a;background:transparent;">
                                        <span style="font-size:11.5px;font-weight:700;color:#64748b;">%</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.saveExamsModal(${chain})">Guardar</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openExamsModal(false, ${chain})">Volver</button>
                        </div>
                    </div>
                `);
            }
        },

        acceptExamsModal: function (chainNext) {
            if (chainNext) {
                this.openEventosModal(false, true);
                return;
            }
            this.closeFlowModal();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast('Fechas de exámenes confirmadas', 'success');
            }
        },

        saveExamsModal: function (chainNext) {
            const d = this.draft;
            if (!d) return;
            const inc1 = document.getElementById('jn-exm-inc1');
            const f1 = document.getElementById('jn-exm-f1');
            const p1 = document.getElementById('jn-exm-p1');
            const f2 = document.getElementById('jn-exm-f2');
            const p2 = document.getElementById('jn-exm-p2');
            d.incluirExamen1Sem4 = inc1 ? Boolean(inc1.checked) : true;
            if (f1 && f1.value) d.fechaExamen1 = f1.value;
            if (p1) d.pctExamen1 = Math.max(0, Math.min(100, Math.round(Number(p1.value) || 0)));
            if (f2 && f2.value) d.fechaExamen2 = f2.value;
            if (p2) d.pctExamen2 = Math.max(0, Math.min(100, Math.round(Number(p2.value) || 0)));
            this.render();
            if (chainNext) {
                this.openEventosModal(false, true);
                return;
            }
            this.closeFlowModal();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast('Fechas de exámenes actualizadas', 'success');
            }
        },

        /* ---- MODAL 4: EVENTOS Y DÍAS SIN CLASE ---- */
        openEventosModal: function (editMode, chainNext) {
            const d = this.draft;
            if (!d) return;
            const isEdit = Boolean(editMode);
            const chain = Boolean(chainNext);
            this._activeFlowModal = { type: 'eventos', edit: isEdit, chain };
            const pRange = this._getParcialDateRange();
            const pEfems = this._getParcialEfemerides();
            const overlaps = this._getAgendaOverlapsForParcial();
            const noClassItems = this._getApplicableNoClassDays();
            const totalEv = overlaps.length + noClassItems.length;

            if (!isEdit) {
                const itemsHtml = [];
                overlaps.forEach(ov => {
                    itemsHtml.push(`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #e2e8f0;font-size:12.5px;text-align:left;"><span style="color:#0f172a;font-weight:600;overflow:hidden;text-overflow:ellipsis;">${this._esc(ov.titulo)}</span><span style="color:#64748b;font-weight:700;white-space:nowrap;">${this._esc(this._formatFechaBonita(ov.fecha))}</span></div>`);
                });
                noClassItems.forEach(item => {
                    itemsHtml.push(`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #e2e8f0;font-size:12.5px;text-align:left;"><span style="color:#0f172a;font-weight:600;overflow:hidden;text-overflow:ellipsis;">${this._esc(item.motivo)}</span><span style="color:#c2410c;font-weight:700;white-space:nowrap;">${this._esc(this._formatFechaBonita(item.fecha))}</span></div>`);
                });
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card">
                        <div class="jn-fm-title">Eventos y días sin clase</div>
                        <div class="jn-fm-sub">${totalEv > 0 ? `Se detectaron ${totalEv} ${totalEv === 1 ? 'evento' : 'eventos'} en este parcial. ¿Deseas aceptarlos o modificarlos?` : 'No hay días sin clase ni interrupciones registradas en este parcial.'}</div>
                        ${itemsHtml.length ? `<div class="jn-fm-info" style="max-height:165px;overflow-y:auto;padding:6px 14px;">${itemsHtml.join('')}</div>` : ''}
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.acceptEventosModal()">Aceptar</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openEventosModal(true, ${chain})">Modificar</button>
                        </div>
                    </div>
                `);
            } else {
                const decs = (d && d.agendaDecisions) || {};
                const scopeLbl = { centro: 'Todo el centro', grado: 'Este grado', asignatura: 'Esta asignatura' };
                this._mountFlowModal(`
                    <div class="jn-gen-card jn-fm-card" style="max-width:390px;text-align:left;max-height:84vh;display:flex;flex-direction:column;">
                        <div class="jn-fm-title" style="text-align:center;font-size:18px;margin-bottom:4px;">Eventos y días sin clase</div>
                        <div class="jn-fm-sub" style="text-align:center;margin-bottom:14px;">Agrega feriados o actividades que afecten el parcial.</div>
                        <div style="overflow-y:auto;padding-right:2px;margin-bottom:14px;">
                            ${overlaps.length ? `
                                <div style="background:#f8fafc;border-radius:14px;padding:10px;margin-bottom:10px;">
                                    <div style="font-size:11.5px;font-weight:700;color:#0f172a;margin-bottom:6px;">Eventos de tu Agenda (${overlaps.length})</div>
                                    <div style="display:grid;gap:6px;">
                                        ${overlaps.map(ov => {
                                            const curMode = decs[ov.key] || ov.defaultMode;
                                            const escKey = ov.key.replace(/'/g, "\\'");
                                            const btnSt = (active, bg) => `min-width:0;width:100%;border:none;border-radius:7px;padding:5px 2px;font-size:10px;font-weight:700;cursor:pointer;background:${active ? bg : 'transparent'};color:${active ? '#ffffff' : '#475569'};`;
                                            return `
                                                <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:7px 8px;">
                                                    <div style="font-size:11.5px;color:#0f172a;margin-bottom:5px;"><strong>${this._esc(this._formatFechaBonita(ov.fecha))}</strong> · ${this._esc(ov.titulo)}</div>
                                                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;background:#f1f5f9;padding:2px;border-radius:7px;">
                                                        <button type="button" style="${btnSt(curMode === 'suspender', '#ea580c')}" onclick="Views.Jornalizacion.setAgendaEventDecisionInModal('${escKey}','suspender')">Con interrupción</button>
                                                        <button type="button" style="${btnSt(curMode === 'observar', '#0b4fa3')}" onclick="Views.Jornalizacion.setAgendaEventDecisionInModal('${escKey}','observar')">Sin interrupción</button>
                                                        <button type="button" style="${btnSt(curMode === 'omitir', '#64748b')}" onclick="Views.Jornalizacion.setAgendaEventDecisionInModal('${escKey}','omitir')">No incluir</button>
                                                    </div>
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>
                                </div>
                            ` : ''}
                            <div style="display:grid;gap:8px;background:#f8fafc;border-radius:14px;padding:11px;">
                                <div>
                                    <label class="jn-lbl">Fecha</label>
                                    <input type="date" id="jn-noclass-fecha" class="jn-inp" ${pRange.start ? `min="${pRange.start}"` : ''} ${pRange.end ? `max="${pRange.end}"` : ''} value="${this._esc(d._newNoClassFecha || '')}" oninput="Views.Jornalizacion.draft._newNoClassFecha=this.value">
                                </div>
                                <div>
                                    <label class="jn-lbl">Actividad o motivo</label>
                                    <select id="jn-noclass-motivo-sel" class="jn-sel" onchange="Views.Jornalizacion.onNoClassPresetChangeInModal(this.value)">
                                        <option value="">Selecciona una actividad...</option>
                                        ${pEfems.length ? `<optgroup label="Fechas y feriados de este parcial">${pEfems.map(ef => {
                                            const val = `efem::${ef.fecha}::${ef.label}`;
                                            return `<option value="${this._esc(val)}" ${d._newNoClassPreset === val ? 'selected' : ''}>${this._esc(this._formatFechaCorta(ef.fecha).replace(/\/\d{4}$/, ''))} · ${this._esc(ef.label)}${ef.feriado ? ' (Feriado)' : ''}</option>`;
                                        }).join('')}</optgroup>` : ''}
                                        <optgroup label="Actividades escolares y administrativas">
                                            <option value="Actos cívicos y celebraciones" ${d._newNoClassPreset === 'Actos cívicos y celebraciones' ? 'selected' : ''}>Actos cívicos y celebraciones</option>
                                            <option value="Jornada deportiva / Juegos intramuros" ${d._newNoClassPreset === 'Jornada deportiva / Juegos intramuros' ? 'selected' : ''}>Jornada deportiva / Juegos intramuros</option>
                                            <option value="Entrega de calificaciones" ${d._newNoClassPreset === 'Entrega de calificaciones' ? 'selected' : ''}>Entrega de calificaciones</option>
                                            <option value="Asamblea de padres de familia / Escuela para padres" ${d._newNoClassPreset === 'Asamblea de padres de familia / Escuela para padres' ? 'selected' : ''}>Asamblea de padres de familia</option>
                                            <option value="Reunión de consejo de maestros" ${d._newNoClassPreset === 'Reunión de consejo de maestros' ? 'selected' : ''}>Reunión de consejo de maestros</option>
                                            <option value="Capacitación docente" ${d._newNoClassPreset === 'Capacitación docente' ? 'selected' : ''}>Capacitación docente</option>
                                            <option value="Feriado local / Fiesta patronal / Asueto oficial" ${d._newNoClassPreset === 'Feriado local / Fiesta patronal / Asueto oficial' ? 'selected' : ''}>Feriado local / Asueto oficial</option>
                                        </optgroup>
                                        <option value="__otro__" ${d._newNoClassPreset === '__otro__' ? 'selected' : ''}>Otro motivo (escribir manualmente)...</option>
                                    </select>
                                </div>
                                ${d._newNoClassPreset === '__otro__' ? `
                                    <div>
                                        <label class="jn-lbl">Especifica el motivo</label>
                                        <input type="text" id="jn-noclass-motivo" class="jn-inp" placeholder="Escribe el motivo..." value="${this._esc(d._newNoClassMotivo || '')}" oninput="Views.Jornalizacion.draft._newNoClassMotivo=this.value">
                                    </div>
                                ` : ''}
                                <div style="display:grid;grid-template-columns:1fr 38px;gap:8px;align-items:end;">
                                    <div>
                                        <label class="jn-lbl">Alcance</label>
                                        <select id="jn-noclass-alcance" class="jn-sel" onchange="Views.Jornalizacion.draft._newNoClassAlcance=this.value">
                                            <option value="centro" ${(d._newNoClassAlcance || 'centro') === 'centro' ? 'selected' : ''}>Todo el centro</option>
                                            <option value="grado" ${d._newNoClassAlcance === 'grado' ? 'selected' : ''}>Solo este grado</option>
                                            <option value="asignatura" ${d._newNoClassAlcance === 'asignatura' ? 'selected' : ''}>Solo esta asignatura</option>
                                        </select>
                                    </div>
                                    <button type="button" onclick="Views.Jornalizacion.addNoClassDayInModal()" title="Agregar" style="width:38px;height:38px;border-radius:10px;border:none;background:#0b4fa3;color:#ffffff;font-size:19px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">+</button>
                                </div>
                            </div>
                            ${noClassItems.length ? `
                                <div style="display:grid;gap:6px;margin-top:10px;">
                                    ${noClassItems.map(item => `
                                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;font-size:12px;">
                                            <div style="min-width:0;flex:1;">
                                                <strong>${this._esc(this._formatFechaBonita(item.fecha))}</strong> · ${this._esc(item.motivo)}
                                                <div style="font-size:10px;color:#64748b;font-weight:600;">${scopeLbl[item.alcance] || 'Todo el centro'}</div>
                                            </div>
                                            <button type="button" onclick="Views.Jornalizacion.removeNoClassDayInModal('${this._esc(item.id)}')" style="background:#fef2f2;border:none;border-radius:7px;color:#dc2626;font-weight:800;cursor:pointer;padding:4px 8px;font-size:11px;">✕</button>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                        <div class="jn-fm-stack">
                            <button type="button" class="jn-fm-pill-pri" onclick="Views.Jornalizacion.acceptEventosModal()">Listo</button>
                            <button type="button" class="jn-fm-pill-sec" onclick="Views.Jornalizacion.openEventosModal(false, ${chain})">Volver</button>
                        </div>
                    </div>
                `);
            }
        },

        setAgendaEventDecisionInModal: function (key, mode) {
            this.setAgendaEventDecision(key, mode);
            this.openEventosModal(true, false);
        },

        onNoClassPresetChangeInModal: function (val) {
            this.onNoClassPresetChange(val);
            this.openEventosModal(true, false);
        },

        addNoClassDayInModal: function () {
            this.addNoClassDay();
            this.openEventosModal(true, false);
        },

        removeNoClassDayInModal: function (id) {
            this.removeNoClassDay(id);
            this.openEventosModal(true, false);
        },

        acceptEventosModal: function () {
            this.closeFlowModal();
            this.render();
            if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                UI.toast('Configuración del parcial lista para generar', 'success');
            }
        },

        onStartDateChange: function (val) {
            if (!this.draft) return;
            this.draft.fechaInicioParcial = val;
            this.draft._customStartDate = Boolean(val);
            if (!this.draft._customEndDate || (this.draft.fechaFinParcial && val && this.draft.fechaFinParcial < val)) {
                this.draft.fechaFinParcial = '';
                this.draft._customEndDate = false;
            }
            this._autoAssignExamDates(true);
            this.render();
        },

        onEndDateChange: function (val) {
            if (!this.draft) return;
            this.draft.fechaFinParcial = val || '';
            this.draft._customEndDate = Boolean(val);
            this.render();
        },

        _getIvParcialOctEndIso: function (startStr) {
            if (!startStr || !/^\d{4}-\d{2}-\d{2}$/.test(startStr)) return '';
            const yr = startStr.slice(0, 4);
            const mm = parseInt(startStr.slice(5, 7), 10);
            if (mm >= 11) return '';
            return `${yr}-10-31`;
        },

        _getNovWeekRanges: function (yearStr, activeDays, horasPorDia) {
            const yr = String(yearStr || new Date().getFullYear());
            const allowed = (Array.isArray(activeDays) && activeDays.length) ? activeDays : [1, 2, 3, 4, 5];
            const dpw = allowed.length;
            const novDates = this._nextTeachingDates(`${yr}-11-01`, allowed, 4 * dpw + dpw, horasPorDia)
                .filter(s => s.fecha <= `${yr}-11-30`);
            const pickWeek = (idx) => novDates.slice(idx * dpw, (idx + 1) * dpw);
            const w1 = pickWeek(0);
            const w2 = pickWeek(1);
            const w3 = pickWeek(2);
            const w4 = novDates.slice(3 * dpw);
            return { w1, w2, w3, w4 };
        },

        _getSuggestedExamDates: function () {
            const d = this.draft;
            if (!d || !d.fechaInicioParcial) return { sem5: [], sem9: [] };
            const activeDays = (Array.isArray(d.diasClase) && d.diasClase.length) ? d.diasClase : [1, 2, 3, 4, 5];
            const daysPerWeek = activeDays.length;
            const enrich = (slot) => {
                const info = this._getCivicAndAgendaForDate(slot.fecha, slot.mmdd);
                return {
                    ...slot,
                    isFeriado: Boolean(info && info.isFeriado),
                    feriadoLabel: (info && info.feriadoLabel) || ''
                };
            };
            const isParcial4 = this._normParcial(d.parcial) === 'Parcial 4';
            const octEnd = isParcial4 ? this._getIvParcialOctEndIso(d.fechaInicioParcial) : '';
            if (isParcial4 && octEnd) {
                const allOct = this._nextTeachingDates(d.fechaInicioParcial, activeDays, 9 * daysPerWeek, d.horasPorDia)
                    .filter(s => s.fecha <= octEnd);
                const midWeekIdx = Math.max(1, Math.floor(Math.ceil(allOct.length / daysPerWeek) / 2));
                const semMid = allOct.slice(midWeekIdx * daysPerWeek, (midWeekIdx + 1) * daysPerWeek);
                const novW = this._getNovWeekRanges(d.fechaInicioParcial.slice(0, 4), activeDays, d.horasPorDia);
                return {
                    sem5: (semMid.length ? semMid : allOct.slice(-daysPerWeek)).map(enrich),
                    sem9: (novW.w1.length ? novW.w1 : allOct.slice(-daysPerWeek)).map(enrich)
                };
            }
            const all9 = this._nextTeachingDates(d.fechaInicioParcial, activeDays, 9 * daysPerWeek, d.horasPorDia);
            return {
                sem5: all9.slice(4 * daysPerWeek, 5 * daysPerWeek).map(enrich),
                sem9: all9.slice(8 * daysPerWeek, 9 * daysPerWeek).map(enrich)
            };
        },

        _autoAssignExamDates: function (force) {
            const d = this.draft;
            if (!d || !d.fechaInicioParcial) return;
            const sug = this._getSuggestedExamDates();
            const pickBest = (list) => {
                if (!list || !list.length) return '';
                const free = list.find(x => !x.isFeriado);
                return (free || list[0]).fecha;
            };
            const best1 = pickBest(sug.sem5);
            const best2 = pickBest(sug.sem9);
            const inSem5 = sug.sem5.some(x => x.fecha === d.fechaExamen1);
            const inSem9 = sug.sem9.some(x => x.fecha === d.fechaExamen2);
            if (best1 && (!d.fechaExamen1 || (force && !inSem5))) {
                d.fechaExamen1 = best1;
            }
            if (best2 && (!d.fechaExamen2 || (force && !inSem9))) {
                d.fechaExamen2 = best2;
            }
        },

        selectSuggestedExamDate: function (field, isoDate) {
            if (!this.draft || (field !== 'fechaExamen1' && field !== 'fechaExamen2')) return;
            this.draft[field] = isoDate;
            this._openExamCal = null;
            this.render();
        },

        toggleExamCalendar: function (field) {
            if (this._openExamCal === field) {
                this._openExamCal = null;
                this.render();
                return;
            }
            this._openExamCal = field;
            const sug = this._getSuggestedExamDates();
            const list = field === 'fechaExamen1' ? sug.sem5 : sug.sem9;
            const refIso = (this.draft && this.draft[field]) || (list[0] && list[0].fecha) || (this.draft && this.draft.fechaInicioParcial) || new Date().toISOString().slice(0, 10);
            const dt = new Date(refIso + 'T12:00:00');
            this._examCalMonth = { year: dt.getFullYear(), month: dt.getMonth() };
            this.render();
        },

        stepExamCalMonth: function (delta) {
            if (!this._examCalMonth) return;
            const dt = new Date(this._examCalMonth.year, this._examCalMonth.month + delta, 1);
            this._examCalMonth = { year: dt.getFullYear(), month: dt.getMonth() };
            this.render();
        },

        _renderExamCalPopover: function (field, sugList, selectedVal, theme, semLbl) {
            const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            const ref = this._examCalMonth || (() => {
                const iso = selectedVal || (sugList[0] && sugList[0].fecha) || new Date().toISOString().slice(0, 10);
                const dt = new Date(iso + 'T12:00:00');
                return { year: dt.getFullYear(), month: dt.getMonth() };
            })();
            const sugMap = {};
            (sugList || []).forEach(s => { sugMap[s.fecha] = s; });
            const firstOfMonth = new Date(ref.year, ref.month, 1, 12, 0, 0);
            const startDow = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
            const gridStart = new Date(ref.year, ref.month, 1 - startDow, 12, 0, 0);
            const cells = [];
            for (let i = 0; i < 42; i++) {
                const cur = new Date(gridStart);
                cur.setDate(gridStart.getDate() + i);
                const iso = cur.toISOString().slice(0, 10);
                const inMonth = cur.getMonth() === ref.month;
                const sugSlot = sugMap[iso] || null;
                const isSel = selectedVal === iso;
                const cls = ['jn-cal-day'];
                if (!inMonth) cls.push('out');
                if (sugSlot) cls.push(sugSlot.isFeriado ? 'sug-fer' : `sug-${theme}`);
                if (isSel) cls.push(`sel-${theme}`);
                const ttl = sugSlot
                    ? (sugSlot.isFeriado ? `Día no lectivo (${sugSlot.feriadoLabel || 'Feriado'})` : `Sugerido ${semLbl}: ${sugSlot.dia} ${this._formatFechaCorta(iso)}`)
                    : this._formatFechaCorta(iso);
                cells.push(`<button type="button" class="${cls.join(' ')}" title="${this._esc(ttl)}" onclick="Views.Jornalizacion.selectSuggestedExamDate('${field}','${iso}')">${cur.getDate()}</button>`);
            }
            const dotColor = theme === 'ex1' ? '#0b4fa3' : '#d97706';
            const dotBg = theme === 'ex1' ? '#dbeafe' : '#fef3c7';
            return `
                <div class="jn-cal-pop">
                    <div class="jn-cal-head">
                        <button type="button" class="jn-cal-nav" onclick="Views.Jornalizacion.stepExamCalMonth(-1)" aria-label="Mes anterior">‹</button>
                        <strong style="font-size:12px;color:#0f172a;">${MESES[ref.month]} ${ref.year}</strong>
                        <button type="button" class="jn-cal-nav" onclick="Views.Jornalizacion.stepExamCalMonth(1)" aria-label="Mes siguiente">›</button>
                    </div>
                    <div class="jn-cal-grid" style="margin-bottom:4px;">
                        ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(l => `<div class="jn-cal-dow">${l}</div>`).join('')}
                        ${cells.join('')}
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding-top:6px;border-top:1px solid #e2e8f0;font-size:10.5px;">
                        <span style="display:inline-flex;align-items:center;gap:4px;color:#475569;font-weight:700;">
                            <span style="width:10px;height:10px;border-radius:3px;background:${dotBg};border:1.5px solid ${dotColor};display:inline-block;"></span>
                            Sugeridas (${semLbl})
                        </span>
                        <button type="button" style="border:none;background:transparent;color:#0b4fa3;font-weight:800;font-size:11px;cursor:pointer;padding:2px 4px;" onclick="Views.Jornalizacion._openExamCal=null; Views.Jornalizacion.render();">Cerrar</button>
                    </div>
                </div>
            `;
        },

        autoAssignExamDatesUI: function () {
            if (!this.draft) return;
            const sug = this._getSuggestedExamDates();
            const pickBest = (list) => {
                if (!list || !list.length) return '';
                const free = list.find(x => !x.isFeriado);
                return (free || list[0]).fecha;
            };
            const best1 = pickBest(sug.sem5);
            const best2 = pickBest(sug.sem9);
            if (best1) this.draft.fechaExamen1 = best1;
            if (best2) this.draft.fechaExamen2 = best2;
            this.render();
            if (window.UI && UI.toast) UI.toast('✅ Fechas de Examen 1 (Sem. 5) y Examen 2 (Sem. 9) asignadas según el horario del curso.', 'success');
        },

        _normText: function (s) {
            return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
        },

        _dayNameToIdx: function (name) {
            const s = this._normText(name);
            if (s.startsWith('lu') || s === 'l' || s === '1') return 1;
            if (s.startsWith('ma') || s === '2') return 2;
            if (s.startsWith('mi') || s === '3') return 3;
            if (s.startsWith('ju') || s === 'j' || s === '4') return 4;
            if (s.startsWith('vi') || s === 'v' || s === '5') return 5;
            return 0;
        },

        _calcDayHoursFromSlot: function (h) {
            if (!h) return 1;
            if (Array.isArray(h)) return Math.max(1, Math.min(5, h.length));
            if (typeof h !== 'object') return 1;
            const toMin = (t) => {
                const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
                return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null;
            };
            let totalSlots = 0;
            [['inicio', 'fin'], ['inicio2', 'fin2'], ['inicio3', 'fin3'], ['inicio4', 'fin4']].forEach(([a, b]) => {
                const s = toMin(h[a]), e = toMin(h[b]);
                if (s != null && e != null && e > s) {
                    const diff = e - s;
                    totalSlots += Math.max(1, Math.round(diff / 40));
                }
            });
            return Math.max(1, Math.min(5, totalSlots || 1));
        },

        _syncScheduleFromCourse: function () {
            if (!this.draft) return false;
            const all = this._getCoursesList().filter(x => x && (!x.estado || x.estado === 'ACTIVO'));
            const d = this.draft;
            const n = this._normText.bind(this);
            const targetAsig = n(d.asignatura);
            const targetGrado = n(d.grado);
            const targetSec = n(d.seccion);
            const targetCentro = n(d.centro);

            const hasSched = (x) => (Array.isArray(x.diasClase) && x.diasClase.length > 0) || (x.horario && Object.keys(x.horario).length > 0);
            const gradeMatches = (x) => {
                const g = n(x.grado || x.nombre);
                return !targetGrado || g === targetGrado || g.includes(targetGrado) || targetGrado.includes(g);
            };
            const secMatches = (x) => !targetSec || n(x.seccion) === targetSec;
            const asigMatches = (x) => {
                const a = n(x.asignatura);
                return !targetAsig || a === targetAsig || a.includes(targetAsig) || targetAsig.includes(a);
            };
            const centroMatches = (x) => {
                const ct = n(x.centroEducativo);
                return !targetCentro || !ct || ct === targetCentro || ct.includes(targetCentro) || targetCentro.includes(ct);
            };

            const c = all.find(x => hasSched(x) && centroMatches(x) && gradeMatches(x) && secMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && gradeMatches(x) && secMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && gradeMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && String(x.id) === String(d.cursoId))
                || null;

            if (!c) return false;
            const idxs = [];
            const horasMap = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 };
            const horarioObj = (c.horario && typeof c.horario === 'object') ? c.horario : {};

            // 1. Collect from c.diasClase (if present)
            if (Array.isArray(c.diasClase) && c.diasClase.length) {
                c.diasClase.forEach(dayName => {
                    const idx = this._dayNameToIdx(dayName);
                    if (idx >= 1 && idx <= 5) {
                        if (!idxs.includes(idx)) idxs.push(idx);
                        const hKey = Object.keys(horarioObj).find(k => this._dayNameToIdx(k) === idx);
                        if (hKey && horarioObj[hKey]) {
                            horasMap[idx] = this._calcDayHoursFromSlot(horarioObj[hKey]);
                        }
                    }
                });
            }
            // 2. Also collect from c.horario keys that have valid start/end times
            Object.keys(horarioObj).forEach(k => {
                const idx = this._dayNameToIdx(k);
                const slot = horarioObj[k];
                const hasTime = slot && ((slot.inicio && slot.fin) || (slot.inicio2 && slot.fin2) || (slot.inicio3 && slot.fin3) || (Array.isArray(slot) && slot.length));
                if (idx >= 1 && idx <= 5 && hasTime) {
                    if (!idxs.includes(idx)) idxs.push(idx);
                    horasMap[idx] = this._calcDayHoursFromSlot(slot);
                }
            });

            if (!idxs.length) return false;
            idxs.sort((a, b) => a - b);
            d.diasClase = idxs;
            d.horasPorDia = horasMap;
            this._sumWeeklyHours();
            return true;
        },

        selectCenter: function (nom) {
            this.draft.centro = nom;
            this.draft.lugarCentro = nom ? this._getCentroLugar(nom) : '';
            if (nom) {
                const ct = this._getConfiguredCenters().find(x => x.nombre === nom);
                if (ct && ct.jornada) this.draft.jornada = ct.jornada;
            }
            this._syncScheduleFromCourse();
            if (this.draft.parcial) this._syncParcialDatesFromStore(true);
            this._autoAssignExamDates(true);
            this.render();
        },

        selectSubject: async function (asig) {
            this.draft.asignatura = asig;
            const cat = await this._preloadCatalogFor(asig, this.draft.grado);
            this.draft.ponderacion = this._defaultPonderacion(asig, this.draft.grado);
            const hadSched = this._syncScheduleFromCourse();
            if (!hadSched && this._isEnglishSubject(asig) && cat && cat.meta_catalogo && cat.meta_catalogo.distribucion_horas && Number(cat.meta_catalogo.distribucion_horas.horas_semanales) === 3) {
                this.draft.diasClase = [1, 3, 5];
                this.draft.horasPorDia = { 1: 1, 3: 1, 5: 1 };
                this._sumWeeklyHours();
            } else if (!hadSched && cat && cat.unidad_info && Number(cat.unidad_info.horas_por_leccion) === 4) {
                this.draft.diasClase = [1, 2, 3, 4];
                this.draft.horasPorDia = { 1: 1, 2: 1, 3: 1, 4: 1 };
                this._sumWeeklyHours();
            }
            this._autoAssignExamDates(true);
            this.render();
            if (asig) {
                this.openHorarioModal(false, false);
            }
        },

        selectCourse: async function (id) {
            const c = this._getCoursesList().find(x => String(x.id) === String(id));
            if (!c) return;
            this.draft.cursoId = c.id;
            this.draft.grado = c.grado || c.nombre || '';
            this.draft.seccion = c.seccion || '';
            if (c.centroEducativo) {
                this.draft.centro = c.centroEducativo;
                this.draft.lugarCentro = this._getCentroLugar(c.centroEducativo);
            }
            if (c.jornada) this.draft.jornada = c.jornada;
            if (this.draft.asignatura) {
                await this._preloadCatalogFor(this.draft.asignatura, this.draft.grado);
            }
            this.draft.ponderacion = this._defaultPonderacion(this.draft.asignatura, this.draft.grado);
            this._syncScheduleFromCourse();
            if (this.draft.parcial) this._syncParcialDatesFromStore(true);
            this._autoAssignExamDates(true);
            this.render();
        },

        _getCycleSubjectsCatalog: function (gradoRaw) {
            const gNum = parseInt(String(gradoRaw || '').replace(/\D+/g, ''), 10) || 8;
            let ciclo = 'Tercer Ciclo';
            if (gNum >= 1 && gNum <= 3) ciclo = 'Primer Ciclo';
            else if (gNum >= 4 && gNum <= 6) ciclo = 'Segundo Ciclo';
            else if (gNum >= 10) ciclo = 'Educación Media';
            const map = {
                'Primer Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Artística', 'Educación Física y Deportes', 'Educación Cívica', 'Inglés'],
                'Segundo Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Artística', 'Educación Física y Deportes', 'Educación Cívica', 'Inglés', 'Tecnología'],
                'Tercer Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Cívica', 'Inglés', 'Educación Artística', 'Educación Física y Deportes', 'Tecnología'],
                'Educación Media': ['Español / Lengua y Literatura', 'Matemáticas', 'Física', 'Química', 'Biología', 'Historia de Honduras', 'Filosofía', 'Sociología', 'Psicología', 'Inglés', 'Informática / Tecnología', 'Educación Física y Deportes', 'Educación Artística', 'Orientación Vocacional']
            };
            return { ciclo, list: map[ciclo] || map['Tercer Ciclo'] };
        },

        openSubjectModal: function () {
            const d = this.draft || {};
            const cur = String(d.asignatura || '').trim();
            const norm = (s) => this._normText(s);
            const canonSubj = (s) => {
                const clean = String(s || '').trim();
                return /^ciencias\s+sociales$/i.test(clean) ? 'Estudios Sociales' : clean;
            };
            const fromCourses = Array.from(new Set(this._getCoursesList().map(c => (c && c.asignatura ? canonSubj(c.asignatura) : '')).filter(Boolean)));
            let custom = [];
            try { custom = (JSON.parse(localStorage.getItem(STORAGE_SUBJECTS) || '[]') || []).map(canonSubj); } catch (_) {}
            const quickList = Array.from(new Set([...fromCourses, ...custom].filter(Boolean)));
            const quickNorms = new Set(quickList.map(norm));
            const { list: cycleAll } = this._getCycleSubjectsCatalog(d.grado);
            const restCycle = cycleAll.filter(a => !quickNorms.has(norm(a)));
            const seenAll = new Set();
            const allSubjects = [...quickList, ...restCycle].filter(a => {
                const k = norm(a);
                if (!k || seenAll.has(k)) return false;
                seenAll.add(k);
                return true;
            });

            const getSubjMeta = (asig) => {
                const a = norm(asig);
                if (a.includes('espa') || a.includes('lengua')) return { icon: 'book-open', bg: '#dbeafe', fg: '#1d4ed8' };
                if (a.includes('ingl') || a.includes('english')) return { icon: 'languages', bg: '#ccfbf1', fg: '#0f766e' };
                if (a.includes('mate')) return { icon: 'calculator', bg: '#e0e7ff', fg: '#4338ca' };
                if (a.includes('natural') || a.includes('biolog') || a.includes('quim') || a.includes('fisic')) return { icon: 'flask-conical', bg: '#dcfce7', fg: '#15803d' };
                if (a.includes('social') || a.includes('histor') || a.includes('geog')) return { icon: 'globe', bg: '#fef3c7', fg: '#b45309' };
                if (a.includes('civica') || a.includes('filosof') || a.includes('psic')) return { icon: 'scale', bg: '#f1f5f9', fg: '#334155' };
                if (a.includes('artist')) return { icon: 'palette', bg: '#fce7f3', fg: '#be185d' };
                if (a.includes('fisica') || a.includes('deport')) return { icon: 'trophy', bg: '#ffedd5', fg: '#c2410c' };
                if (a.includes('tecnolog') || a.includes('inform')) return { icon: 'cpu', bg: '#e0f2fe', fg: '#0369a1' };
                return { icon: 'bookmark', bg: '#eff6ff', fg: '#0b4fa3' };
            };

            const rowBtn = (asig) => {
                const isSel = norm(asig) === norm(cur);
                const meta = getSubjMeta(asig);
                return `<button type="button" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Jornalizacion.selectSubject('${asig.replace(/'/g, "\\'")}');" style="width:100%;text-align:left;padding:9px 11px;margin-bottom:6px;background:${isSel ? '#fff7ed' : '#ffffff'};border:1.5px solid ${isSel ? '#fb923c' : '#e2e8f0'};border-radius:14px;font-size:13.5px;font-weight:${isSel ? '800' : '700'};color:${isSel ? '#9a3412' : '#0f172a'};cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;box-shadow:0 2px 6px rgba(15,23,42,0.03);transition:border-color 0.14s, background 0.14s;">
                    <span style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                        <span style="width:32px;height:32px;border-radius:50%;background:${meta.bg};color:${meta.fg};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <i data-lucide="${meta.icon}" style="width:16px;height:16px;"></i>
                        </span>
                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this._esc(asig)}</span>
                    </span>
                    ${isSel ? ((window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(20) : '<span style="color:#f97316;">✓</span>') : '<span style="color:#cbd5e1;font-size:14px;">›</span>'}
                </button>`;
            };

            const html = `
                <div style="display:flex;flex-direction:column;gap:8px;max-height:66vh;overflow-y:auto;padding-right:4px;scrollbar-width:thin;scrollbar-color:#cbd5e1 transparent;">
                    <div>${allSubjects.map(rowBtn).join('')}</div>
                    <button type="button" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Jornalizacion.addSubject();" style="width:100%;padding:11px 14px;border-radius:14px;border:1.5px dashed #93c5fd;background:#eff6ff;color:#0b4fa3;font-size:13.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;flex-shrink:0;">
                        <i data-lucide="plus-circle" style="width:16px;height:16px;"></i><span>Agregar otra asignatura</span>
                    </button>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal(`Seleccionar asignatura (${allSubjects.length})`, html, '', { dialog: true, maxWidth: '390px', bodyPadding: '14px 16px' });
                setTimeout(() => { if (window.lucide) lucide.createIcons(); }, 40);
            }
        },

        addSubject: async function () {
            const nom = prompt('Nombre de la asignatura (ej. Ciencias Naturales, Estudios Sociales, Inglés):');
            if (!nom || !nom.trim()) return;
            const clean = nom.trim();
            try {
                const list = JSON.parse(localStorage.getItem(STORAGE_SUBJECTS) || '[]') || [];
                if (!list.includes(clean)) { list.push(clean); localStorage.setItem(STORAGE_SUBJECTS, JSON.stringify(list)); }
            } catch (_) {}
            this.draft.asignatura = clean;
            await this._preloadCatalogFor(clean, this.draft.grado);
            this.draft.ponderacion = this._defaultPonderacion(clean, this.draft.grado);
            this.render();
        },

        _normParcial: function (p) {
            const map = { 'I Parcial': 'Parcial 1', 'II Parcial': 'Parcial 2', 'III Parcial': 'Parcial 3', 'IV Parcial': 'Parcial 4' };
            return map[p] || p || 'Parcial 1';
        },

        _nextTeachingDates: function (startStr, diasClase, countDays, horasPorDia) {
            const allowed = (diasClase && diasClase.length) ? diasClase : [1, 2, 3, 4, 5];
            const dt = startStr ? new Date(startStr + 'T12:00:00') : new Date();
            const out = [];
            let guard = 0;
            while (out.length < countDays && guard < 400) {
                const jsDay = dt.getDay(); // 0=Sun..6=Sat
                if (allowed.includes(jsDay)) {
                    const dayObj = DIAS_SEMANA.find(x => x.idx === jsDay);
                    const iso = dt.toISOString().slice(0, 10);
                    const horas = horasPorDia ? Math.max(1, Math.min(5, Number(horasPorDia[jsDay]) || 1)) : 1;
                    out.push({ fecha: iso, dia: dayObj ? dayObj.nombre : '', mmdd: iso.slice(5), horas });
                }
                dt.setDate(dt.getDate() + 1);
                guard++;
            }
            return out;
        },

        _extractPagesSet: function (sesionesList) {
            const pages = new Set();
            (sesionesList || []).forEach(s => {
                const raw = String((s && s.paginas) || '').trim();
                if (!raw) return;
                raw.split(/[,;]+/).forEach(part => {
                    const m = part.trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
                    if (m) {
                        const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
                        for (let p = a; p <= b && p <= a + 20; p++) pages.add(p);
                    } else if (/^\d+$/.test(part.trim())) {
                        pages.add(parseInt(part.trim(), 10));
                    }
                });
            });
            return pages;
        },

        _loadNoClassStore: function () {
            try { return JSON.parse(localStorage.getItem('a360_jorn_noclass_v1') || '[]') || []; }
            catch (_) { return []; }
        },

        _saveNoClassStore: function (list) {
            try { localStorage.setItem('a360_jorn_noclass_v1', JSON.stringify(list)); } catch (_) {}
        },

        _getParcialDateRange: function () {
            const d = this.draft;
            if (!d || !d.fechaInicioParcial) return { start: '', end: '' };
            if (d.fechaFinParcial && d.fechaFinParcial >= d.fechaInicioParcial) {
                return {
                    start: d.fechaInicioParcial,
                    end: d.fechaFinParcial
                };
            }
            const activeDays = (Array.isArray(d.diasClase) && d.diasClase.length) ? d.diasClase : [1, 2, 3, 4, 5];
            const daysPerWeek = activeDays.length;
            const all9 = this._nextTeachingDates(d.fechaInicioParcial, activeDays, 9 * daysPerWeek, d.horasPorDia);
            const last = all9.length ? all9[all9.length - 1].fecha : d.fechaInicioParcial;
            // Extender al viernes de la semana 9 para incluir cierre del parcial
            const dtEnd = new Date(last + 'T12:00:00');
            const dow = dtEnd.getDay();
            if (dow >= 1 && dow < 5) dtEnd.setDate(dtEnd.getDate() + (5 - dow));
            return {
                start: d.fechaInicioParcial,
                end: dtEnd.toISOString().slice(0, 10)
            };
        },

        _getParcialEfemerides: function () {
            const range = this._getParcialDateRange();
            if (!range.start || !range.end) return [];
            const out = [];
            const cur = new Date(range.start + 'T12:00:00');
            const endDt = new Date(range.end + 'T12:00:00');
            let guard = 0;
            while (cur <= endDt && guard < 120) {
                const iso = cur.toISOString().slice(0, 10);
                const mmdd = iso.slice(5);
                const ef = EFEMERIDES_HN[mmdd];
                if (ef) {
                    out.push({ fecha: iso, label: ef.label, feriado: Boolean(ef.feriado) });
                }
                cur.setDate(cur.getDate() + 1);
                guard++;
            }
            return out;
        },

        _getApplicableNoClassDays: function () {
            const d = this.draft || {};
            const n = this._normText.bind(this);
            const range = this._getParcialDateRange();
            const inRange = (iso) => {
                if (!iso) return false;
                if (range.start && iso < range.start) return false;
                if (range.end && iso > range.end) return false;
                return true;
            };
            const all = this._loadNoClassStore();
            const out = all.filter(item => {
                if (!item || !item.fecha) return false;
                if (!inRange(this._normalizeIsoDate(item.fecha))) return false;
                if (item.alcance === 'centro') return !item.centro || !d.centro || n(item.centro) === n(d.centro);
                if (item.alcance === 'grado') return (!item.centro || !d.centro || n(item.centro) === n(d.centro)) && n(item.grado) === n(d.grado);
                return (!item.centro || !d.centro || n(item.centro) === n(d.centro)) && n(item.grado) === n(d.grado) && n(item.asignatura) === n(d.asignatura);
            });
            const seenKeys = new Set(out.map(x => `${this._normalizeIsoDate(x.fecha)}|${n(x.motivo)}`));
            const seenIds = new Set(out.map(x => String(x.id || '')));
            // Jalar también eventos sin clase registrados en Agenda Escolar dentro del rango del parcial
            try {
                const sd = this._getStoreSnapshot();
                const matchedCourse = this._findMatchedCourse();
                const validCourseIds = new Set([d.cursoId, matchedCourse && matchedCourse.id].filter(Boolean).map(String));
                const rawAgenda = []
                    .concat(Array.isArray(sd.agendaEventos) ? sd.agendaEventos : [])
                    .concat(Array.isArray(sd.agendaEventosInstitucionales) ? sd.agendaEventosInstitucionales : [])
                    .concat(Array.isArray(sd.diasNoLectivos) ? sd.diasNoLectivos.map(nl => ({
                        id: nl.id || `nl_${nl.fecha}`,
                        title: nl.razon || 'Día no lectivo',
                        start: nl.fecha,
                        type: 'no-lectivo',
                        suspendeClases: true,
                        alcance: nl.alcance === 'global' ? 'centro' : 'grado',
                        courseId: nl.alcance === 'global' ? null : (nl.cursoId || nl.courseId || null)
                    })) : []);
                rawAgenda.forEach(ev => {
                    if (!ev || ev.type === 'evaluacion' || ev.tipo === 'revision_extemporanea') return;
                    const fecha = this._normalizeIsoDate(ev.start || ev.fecha || ev.date || '');
                    const motivo = String(ev.title || ev.titulo || ev.razon || ev.nombre || '').trim();
                    if (!fecha || !motivo || !inRange(fecha)) return;
                    const isSusp = Boolean(ev.suspendeClases || ev.type === 'no-lectivo' || /suspensi|feriado|asueto|consejo|capacitaci|d[ií]a de pago|feria|escuela para padres|asamblea|reuni[oó]n|entrega de calificaciones|brigada|limpieza|simulacro|kerm[eé]s/i.test(motivo));
                    if (!isSusp) return;
                    const evCid = ev.courseId || ev.cursoId || null;
                    if (evCid && validCourseIds.size && !validCourseIds.has(String(evCid))) return;
                    const idStr = String(ev.id || `ag_${fecha}_${n(motivo)}`);
                    const key = `${fecha}|${n(motivo)}`;
                    if (seenIds.has(idStr) || seenKeys.has(key)) return;
                    seenIds.add(idStr);
                    seenKeys.add(key);
                    out.push({
                        id: idStr,
                        fecha,
                        motivo,
                        alcance: ev.alcance || (evCid ? 'grado' : 'centro'),
                        fromAgenda: true
                    });
                });
            } catch (_) {}
            return out.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
        },

        onNoClassPresetChange: function (val) {
            if (!this.draft) return;
            this.draft._newNoClassPreset = val;
            if (val && val.startsWith('efem::')) {
                const parts = val.split('::');
                if (parts[1]) this.draft._newNoClassFecha = parts[1];
                this.draft._newNoClassMotivo = parts.slice(2).join('::');
            } else if (val && val !== '__otro__') {
                this.draft._newNoClassMotivo = val;
            } else if (val === '__otro__') {
                this.draft._newNoClassMotivo = '';
            }
            this.render();
        },

        pickNoClassMotivo: function (txt) {
            if (!this.draft) return;
            this.draft._newNoClassPreset = txt;
            this.draft._newNoClassMotivo = txt;
            const inp = document.getElementById('jn-noclass-motivo');
            if (inp) inp.value = txt;
        },

        addNoClassDay: function () {
            const d = this.draft;
            if (!d) return;
            const fechaEl = document.getElementById('jn-noclass-fecha');
            const motivoEl = document.getElementById('jn-noclass-motivo');
            const selEl = document.getElementById('jn-noclass-motivo-sel');
            const alcanceEl = document.getElementById('jn-noclass-alcance');
            const fecha = ((fechaEl && fechaEl.value) || d._newNoClassFecha || '').trim();
            const selVal = (selEl && selEl.value) || d._newNoClassPreset || '';
            const rawMotivo = selVal && selVal.startsWith('efem::')
                ? selVal.split('::').slice(2).join('::')
                : (selVal && selVal !== '__otro__'
                    ? selVal
                    : (((motivoEl && motivoEl.value) || d._newNoClassMotivo || '').trim()));
            const motivo = rawMotivo || 'Actividad escolar programada';
            const alcance = (alcanceEl && alcanceEl.value) || d._newNoClassAlcance || 'centro';
            if (!fecha) {
                if (window.UI && UI.toast) UI.toast('Selecciona la fecha del día sin contenido.', 'warning');
                return;
            }
            const pRange = this._getParcialDateRange();
            if (pRange.start && pRange.end && (fecha < pRange.start || fecha > pRange.end)) {
                if (window.UI && UI.toast) UI.toast(`La fecha debe estar dentro de este parcial (${this._formatFechaCorta(pRange.start)} – ${this._formatFechaCorta(pRange.end)}).`, 'warning');
                return;
            }
            const id = 'nc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
            const list = this._loadNoClassStore();
            list.push({
                id,
                fecha,
                motivo,
                alcance,
                centro: d.centro || '',
                grado: d.grado || '',
                asignatura: d.asignatura || ''
            });
            this._saveNoClassStore(list);
            // Sincronización bidireccional con Agenda Escolar (esquema nativo de Views.Agenda)
            try {
                const st = this._getStoreRef();
                if (st && st.data) {
                    if (!Array.isArray(st.data.agendaEventos)) st.data.agendaEventos = [];
                    const dup = st.data.agendaEventos.some(ev => ev && String(ev.start || ev.fecha || '').slice(0, 10) === fecha && String(ev.title || ev.titulo || '').trim().toLowerCase() === motivo.toLowerCase());
                    if (!dup) {
                        st.data.agendaEventos.push({
                            id,
                            title: motivo,
                            start: fecha,
                            end: fecha,
                            timeStart: '',
                            type: 'manual',
                            courseId: alcance === 'centro' ? null : (d.cursoId || null),
                            courseName: alcance === 'centro' ? 'General' : `${d.grado || ''}${d.seccion ? ' "' + d.seccion + '"' : ''}`.trim(),
                            color: '#ea580c',
                            description: 'Registrado desde Jornalización HN (día sin desarrollo de contenido).',
                            suspendeClases: true,
                            alcance,
                            locked: false,
                            data: { notes: 'Registrado desde Jornalización HN (día sin desarrollo de contenido).', timeStart: '' }
                        });
                        if (typeof st.save === 'function') st.save();
                    }
                }
            } catch (_) {}
            d._newNoClassFecha = '';
            d._newNoClassMotivo = '';
            d._newNoClassPreset = '';
            this.render();
            if (window.UI && UI.toast) UI.toast('✅ Día agregado y sincronizado con Agenda Escolar.', 'success');
        },

        removeNoClassDay: function (id) {
            const list = this._loadNoClassStore().filter(x => x && x.id !== id);
            this._saveNoClassStore(list);
            try {
                const st = this._getStoreRef();
                if (st && st.data && Array.isArray(st.data.agendaEventos)) {
                    const before = st.data.agendaEventos.length;
                    st.data.agendaEventos = st.data.agendaEventos.filter(ev => ev && ev.id !== id);
                    if (st.data.agendaEventos.length !== before && typeof st.save === 'function') {
                        st.save();
                    }
                }
            } catch (_) {}
            this.render();
        },

        _findMatchedCourse: function () {
            const all = this._getCoursesList().filter(x => x && (!x.estado || x.estado === 'ACTIVO'));
            const d = this.draft || {};
            const n = this._normText.bind(this);
            const targetAsig = n(d.asignatura);
            const targetGrado = n(d.grado);
            const targetSec = n(d.seccion);
            const targetCentro = n(d.centro);
            const hasSched = (x) => (Array.isArray(x.diasClase) && x.diasClase.length > 0) || (x.horario && Object.keys(x.horario).length > 0);
            const gradeMatches = (x) => {
                const g = n(x.grado || x.nombre);
                return !targetGrado || g === targetGrado || g.includes(targetGrado) || targetGrado.includes(g);
            };
            const secMatches = (x) => !targetSec || n(x.seccion) === targetSec;
            const asigMatches = (x) => {
                const a = n(x.asignatura);
                return !targetAsig || a === targetAsig || a.includes(targetAsig) || targetAsig.includes(a);
            };
            const centroMatches = (x) => {
                const ct = n(x.centroEducativo);
                return !targetCentro || !ct || ct === targetCentro || ct.includes(targetCentro) || targetCentro.includes(ct);
            };
            return all.find(x => hasSched(x) && centroMatches(x) && gradeMatches(x) && secMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && gradeMatches(x) && secMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && gradeMatches(x) && asigMatches(x))
                || all.find(x => hasSched(x) && String(x.id) === String(d.cursoId))
                || null;
        },

        _getCourseDayBlocks: function (isoDate) {
            const dt = new Date(isoDate + 'T12:00:00');
            const jsDay = dt.getDay();
            const c = this._findMatchedCourse();
            if (c && c.horario) {
                const hKey = Object.keys(c.horario).find(k => this._dayNameToIdx(k) === jsDay);
                const slot = hKey ? c.horario[hKey] : null;
                if (slot) {
                    const toMin = (t) => { const x = String(t || '').match(/^(\d{1,2}):(\d{2})/); return x ? (parseInt(x[1], 10) * 60 + parseInt(x[2], 10)) : null; };
                    const blocks = [];
                    [['inicio', 'fin'], ['inicio2', 'fin2'], ['inicio3', 'fin3'], ['inicio4', 'fin4']].forEach(([a, b]) => {
                        const s = toMin(slot[a]), e = toMin(slot[b]);
                        if (s != null && e != null && e > s) {
                            const count = Math.max(1, Math.round((e - s) / 40));
                            const step = (e - s) / count;
                            for (let i = 0; i < count; i++) {
                                blocks.push({ start: Math.round(s + i * step), end: Math.round(s + (i + 1) * step) });
                            }
                        }
                    });
                    if (blocks.length) return blocks;
                }
            }
            return [];
        },

        _normalizeIsoDate: function (raw) {
            const s = String(raw || '').trim();
            if (!s) return '';
            const isoM = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
            if (isoM) return `${isoM[1]}-${isoM[2].padStart(2, '0')}-${isoM[3].padStart(2, '0')}`;
            const dmyM = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
            if (dmyM) return `${dmyM[3]}-${dmyM[2].padStart(2, '0')}-${dmyM[1].padStart(2, '0')}`;
            return s.slice(0, 10);
        },

        _parseTimeMin: function (horaStr) {
            if (!horaStr) return null;
            const m = String(horaStr).match(/(\d{1,2}):(\d{2})(?:\s*(am|pm))?/i);
            if (!m) return null;
            let hh = parseInt(m[1], 10);
            const mm = parseInt(m[2], 10);
            if (m[3] && m[3].toLowerCase() === 'pm' && hh < 12) hh += 12;
            if (m[3] && m[3].toLowerCase() === 'am' && hh === 12) hh = 0;
            return hh * 60 + mm;
        },

        _getBlockedHoursForEvent: function (isoDate, horaStr, horaFinStr) {
            const evStart = this._parseTimeMin(horaStr);
            if (evStart == null) return [];
            const evEndParsed = this._parseTimeMin(horaFinStr);
            const evEnd = (evEndParsed != null && evEndParsed > evStart) ? evEndParsed : (evStart + 40);
            const blocks = this._getCourseDayBlocks(isoDate);
            const blocked = [];
            blocks.forEach((b, idx) => {
                if (evStart < b.end && evEnd > b.start) blocked.push(idx);
            });
            return blocked;
        },

        setAgendaEventDecision: function (key, mode) {
            if (!this.draft) return;
            if (!this.draft.agendaDecisions) this.draft.agendaDecisions = {};
            this.draft.agendaDecisions[key] = mode;
            this.render();
        },

        _getAgendaOverlapsForParcial: function () {
            const d = this.draft || {};
            if (!d.fechaInicioParcial) return [];
            const activeDays = (Array.isArray(d.diasClase) && d.diasClase.length) ? d.diasClase : [1, 2, 3, 4, 5];
            const dates = this._nextTeachingDates(d.fechaInicioParcial, activeDays, 8 * activeDays.length, d.horasPorDia);
            const dateMap = {};
            dates.forEach(s => { if (s && s.fecha) dateMap[s.fecha] = s; });
            const manualNoClassSet = new Set(this._getApplicableNoClassDays().map(x => `${this._normalizeIsoDate(x.fecha)}|${String(x.motivo || '').trim().toLowerCase()}`));
            const out = [];
            const seen = new Set();
            try {
                const sd = this._getStoreSnapshot();
                const matchedCourse = this._findMatchedCourse();
                const validCourseIds = new Set([d.cursoId, matchedCourse && matchedCourse.id].filter(Boolean).map(String));
                const rawManual = Array.isArray(sd.agendaEventos) ? sd.agendaEventos : [];
                const rawInst = Array.isArray(sd.agendaEventosInstitucionales) ? sd.agendaEventosInstitucionales : [];
                const rawNoLectivos = Array.isArray(sd.diasNoLectivos) ? sd.diasNoLectivos.map(nl => ({
                    title: nl.razon || 'Día no lectivo',
                    start: nl.fecha,
                    type: 'no-lectivo',
                    suspendeClases: true,
                    courseId: nl.alcance === 'global' ? null : (nl.cursoId || nl.courseId || null)
                })) : [];
                const fromAgendaView = (window.Views && Views.Agenda && typeof Views.Agenda.getEvents === 'function')
                    ? (Views.Agenda.getEvents() || []).filter(e => e && e.type !== 'evaluacion')
                    : [];
                const agendaList = []
                    .concat(rawManual)
                    .concat(rawNoLectivos)
                    .concat(rawInst)
                    .concat(fromAgendaView)
                    .concat(Array.isArray(sd.agenda) ? sd.agenda : [])
                    .concat(Array.isArray(sd.eventos) ? sd.eventos : [])
                    .concat(Array.isArray(sd.calendarioCivico) ? sd.calendarioCivico : []);

                agendaList.forEach(ev => {
                    if (!ev || ev.type === 'evaluacion' || ev.tipo === 'revision_extemporanea' || ev.type === 'revision_extemporanea') return;
                    const evDate = this._normalizeIsoDate(ev.start || ev.fecha || ev.date || '');
                    const slot = evDate ? dateMap[evDate] : null;
                    if (!slot) return;
                    const evTitle = String(ev.title || ev.titulo || ev.razon || ev.nombre || ev.actividad || ev.descripcion || '').trim();
                    if (!evTitle) return;
                    const key = `${evDate}|${evTitle.toLowerCase()}`;
                    if (seen.has(key) || manualNoClassSet.has(key)) return;
                    const evCid = ev.courseId || ev.cursoId || null;
                    const isInstitutionalOrGeneral = !evCid || ev.alcance === 'centro' || ev.alcance === 'global' || ev.type === 'civico' || ev.type === 'valor' || ev.type === 'ecologico' || ev.type === 'no-lectivo' || /consejo|escuela para padres|asamblea|capacitaci|feria|d[ií]a de pago|feriado|asueto|suspensi|reuni[oó]n|brigada|limpieza|simulacro/i.test(evTitle);
                    if (!isInstitutionalOrGeneral && validCourseIds.size && !validCourseIds.has(String(evCid))) return;
                    seen.add(key);
                    const evHora = String(ev.timeStart || (ev.data && ev.data.timeStart) || ev.hora || ev.horaInicio || '').trim();
                    const evHoraFin = String(ev.timeEnd || (ev.data && ev.data.timeEnd) || ev.horaFin || '').trim();
                    const horaTxt = evHora ? `(${evHora}${evHoraFin ? '–' + evHoraFin : ''})` : '';
                    const isSuspKeyword = ev.suspendeClases || ev.type === 'no-lectivo' || /suspensi|feriado|asueto|consejo|capacitaci|d[ií]a de pago|feria|escuela para padres|asamblea|reuni[oó]n|entrega de calificaciones|brigada|limpieza|simulacro|kerm[eé]s/i.test(evTitle);
                    out.push({
                        key,
                        fecha: evDate,
                        dia: slot.dia || '',
                        titulo: evTitle,
                        horaTxt,
                        defaultMode: isSuspKeyword ? 'suspender' : 'observar'
                    });
                });
            } catch (_) {}
            return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
        },

        _getReadecuacionNota: function () {
            return 'El docente realizará una readecuación curricular para asegurar el logro de las expectativas de aprendizaje que debieron programarse en esta fecha.';
        },

        _adaptEventLabelForSubject: function (label) {
            const txt = String(label || '').trim();
            if (!txt) return '';
            const asig = String((this.draft && this.draft.asignatura) || '').toLowerCase();
            if (/matem[aá]tic|math/.test(asig)) {
                return txt.replace(/espa[ñn]ol\s+y\s+matem[aá]ticas?/gi, 'Matemáticas');
            }
            if (asig.includes('espa')) {
                return txt.replace(/espa[ñn]ol\s+y\s+matem[aá]ticas?/gi, 'Español');
            }
            return txt;
        },

        _getCivicAndAgendaForDate: function (isoDate, mmdd) {
            const notes = [];
            let isFeriado = false;
            let feriadoLabel = '';
            const blockedHours = {}; // hourIdx -> eventTitle
            const seenEv = new Set();
            const customNoClass = this._getApplicableNoClassDays().find(x => this._normalizeIsoDate(x.fecha) === isoDate);
            if (customNoClass) {
                isFeriado = true;
                feriadoLabel = this._adaptEventLabelForSubject(customNoClass.motivo || 'Actividad escolar programada');
                seenEv.add(feriadoLabel.toLowerCase());
                notes.push(feriadoLabel);
            }
            const ef = mmdd ? EFEMERIDES_HN[mmdd] : null;
            if (ef) {
                if (ef.feriado) {
                    isFeriado = true;
                    if (!feriadoLabel) feriadoLabel = ef.label;
                    notes.push(`Feriado Nacional: ${ef.label}`);
                } else {
                    notes.push(`Efeméride / Celebración: ${ef.label}`);
                }
            }
            try {
                const sd = this._getStoreSnapshot();
                const d = this.draft || {};
                const matchedCourse = this._findMatchedCourse();
                const validCourseIds = new Set([d.cursoId, matchedCourse && matchedCourse.id].filter(Boolean).map(String));
                // 1. Leer directamente de Store.data (sin depender de activeCourseId de Views.Agenda)
                const rawManual = Array.isArray(sd.agendaEventos) ? sd.agendaEventos : [];
                const rawInst = Array.isArray(sd.agendaEventosInstitucionales) ? sd.agendaEventosInstitucionales : [];
                const rawNoLectivos = Array.isArray(sd.diasNoLectivos) ? sd.diasNoLectivos.map(nl => ({
                    title: nl.razon || 'Día no lectivo',
                    start: nl.fecha,
                    type: 'no-lectivo',
                    suspendeClases: true,
                    courseId: nl.alcance === 'global' ? null : (nl.cursoId || nl.courseId || null)
                })) : [];
                const fromAgendaView = (window.Views && Views.Agenda && typeof Views.Agenda.getEvents === 'function')
                    ? (Views.Agenda.getEvents() || []).filter(e => e && e.type !== 'evaluacion')
                    : [];
                const agendaList = []
                    .concat(rawManual)
                    .concat(rawNoLectivos)
                    .concat(rawInst)
                    .concat(fromAgendaView)
                    .concat(Array.isArray(sd.agenda) ? sd.agenda : [])
                    .concat(Array.isArray(sd.eventos) ? sd.eventos : [])
                    .concat(Array.isArray(sd.calendarioCivico) ? sd.calendarioCivico : []);
                let addedReadecuacion = false;
                const decs = (d && d.agendaDecisions) || {};
                agendaList.forEach(ev => {
                    if (!ev || ev.type === 'evaluacion' || ev.tipo === 'revision_extemporanea' || ev.type === 'revision_extemporanea') return;
                    const evDate = this._normalizeIsoDate(ev.start || ev.fecha || ev.date || '');
                    const evTitleRaw = String(ev.title || ev.titulo || ev.razon || ev.nombre || ev.actividad || ev.descripcion || '').trim();
                    const evTitle = this._adaptEventLabelForSubject(evTitleRaw);
                    if (!evDate || !isoDate || evDate !== isoDate || !evTitle) return;
                    if (seenEv.has(evTitle.toLowerCase())) return;
                    // Si el evento pertenece a otro curso distinto y NO es general/institucional, solo ignorar si explicitamente es de otra asignatura distinta
                    const evCid = ev.courseId || ev.cursoId || null;
                    const isInstitutionalOrGeneral = !evCid || ev.alcance === 'centro' || ev.alcance === 'global' || ev.type === 'civico' || ev.type === 'valor' || ev.type === 'ecologico' || ev.type === 'no-lectivo' || /consejo|escuela para padres|asamblea|capacitaci|feria|d[ií]a de pago|feriado|asueto|suspensi|reuni[oó]n|brigada|limpieza|simulacro/i.test(evTitle);
                    if (!isInstitutionalOrGeneral && validCourseIds.size && !validCourseIds.has(String(evCid))) return;
                    seenEv.add(evTitle.toLowerCase());
                    const evKey = `${evDate}|${evTitle.toLowerCase()}`;
                    const userDecision = decs[evKey] || '';
                    if (userDecision === 'omitir') return;
                    const evHora = String(ev.timeStart || (ev.data && ev.data.timeStart) || ev.hora || ev.horaInicio || '').trim();
                    const evHoraFin = String(ev.timeEnd || (ev.data && ev.data.timeEnd) || ev.horaFin || '').trim();
                    const horaTxt = evHora ? ` (${evHora}${evHoraFin ? '–' + evHoraFin : ''})` : '';
                    notes.push(`${evTitle}${horaTxt}`);
                    if (userDecision === 'observar') return;
                    const isSuspKeyword = userDecision === 'suspender' || ev.suspendeClases || ev.type === 'no-lectivo' || /suspensi|feriado|asueto|consejo|capacitaci|d[ií]a de pago|feria|escuela para padres|asamblea|reuni[oó]n|entrega de calificaciones|brigada|limpieza|simulacro|kerm[eé]s/i.test(evTitle);
                    if (evHora) {
                        const hitHours = this._getBlockedHoursForEvent(isoDate, evHora, evHoraFin);
                        if (hitHours.length) {
                            hitHours.forEach(hIdx => { blockedHours[hIdx] = `${evTitle}${horaTxt}`; });
                            if (!addedReadecuacion) {
                                addedReadecuacion = true;
                                notes.push(this._getReadecuacionNota());
                            }
                        } else if (isSuspKeyword) {
                            const dayBlocks = this._getCourseDayBlocks(isoDate);
                            if (!dayBlocks.length || userDecision === 'suspender') {
                                isFeriado = true;
                                if (!feriadoLabel) feriadoLabel = `${evTitle}${horaTxt}`;
                            }
                        }
                    } else if (isSuspKeyword) {
                        isFeriado = true;
                        if (!feriadoLabel) feriadoLabel = evTitle;
                    }
                });
            } catch (_) {}
            return { notes, isFeriado, feriadoLabel, blockedHours };
        },

        _buildDayEvalData: function (esp8Lec, daySesiones, isLastOfWeek, w, hcRange, hcSem, temaLimpio, fallbackValor) {
            const lines = [];
            const instrumentos = new Set();
            const allowDec = this._isEnglishSubject();
            const fmtPct = (n) => {
                const v = Number(n) || 0;
                if (v <= 0) return '—';
                return allowDec ? `${Number(v.toFixed(3))}%` : `${Math.max(1, Math.round(v))}%`;
            };
            // Esquema v5.0-AlineacionEstricta: evaluacion_sesion viene vinculada 1-a-1 dentro de cada sesión
            const v5Evals = (Array.isArray(daySesiones) ? daySesiones : [])
                .flatMap(s => (s && Array.isArray(s.evaluacion_sesion)) ? s.evaluacion_sesion.map(ev => {
                    const rubroRaw = String((ev && (ev.rubro_iii_ciclo || ev.rubro)) || '').trim();
                    const rawPts = this._toPctVal(ev && ev.valor, true);
                    const effMomento = (ev && ev.momento === 'Formativa' && rawPts > 0 && !/no calificable/i.test(rubroRaw))
                        ? 'Sumativa'
                        : (ev && ev.momento);
                    return { ...ev, _effMomento: effMomento, _sesPag: s.paginas || '' };
                }) : []);
            if (v5Evals.length) {
                ['Diagnóstica', 'Formativa', 'Sumativa'].forEach(momento => {
                    const matched = v5Evals.filter(ev => ev && ev._effMomento === momento);
                    if (!matched.length) return;
                    let ptsSum = 0;
                    const detalles = matched.map(ev => {
                        const isNoCalif = momento === 'Diagnóstica' || momento === 'Formativa';
                        const pts = isNoCalif ? 0 : this._toPctVal(ev.valor, allowDec || String(ev.valor || '').includes('.'));
                        ptsSum += pts;
                        if (ev.instrumento) instrumentos.add(String(ev.instrumento).trim());
                        const nom = String(ev.nombre_corto || ev.texto_docente_plan || '').trim();
                        const ptsTag = pts > 0 ? ` (${Number(pts.toFixed(3))}%)` : '';
                        const rubroRaw = String(ev.rubro_iii_ciclo || ev.rubro || '').trim();
                        const rubro = (rubroRaw && !/no calificable/i.test(rubroRaw)) ? rubroRaw : '';
                        return {
                            seccion: `${nom}${ptsTag}`,
                            pagina: ev._sesPag || '',
                            evidencia: String(ev.producto_evidencia || '').trim(),
                            rubro,
                            accion: ''
                        };
                    });
                    const valTxt = fmtPct(ptsSum);
                    const textoPlano = detalles.map(dt => `${dt.seccion}${dt.pagina ? ` (Pág. ${dt.pagina})` : ''}`).join(' | ');
                    lines.push({ momento, texto: textoPlano, detalles, valor: valTxt });
                });
                const summary = lines.map(l => `${l.momento}: ${l.texto}${l.valor && l.valor !== '—' ? ` (${l.valor})` : ''}`).join('\n');
                const totalVal = lines.reduce((acc, l) => acc + this._toPctVal(l.valor, allowDec || String(l.valor || '').includes('.')), 0);
                return {
                    lines,
                    summary,
                    valor: fmtPct(totalVal),
                    instrumentos: Array.from(instrumentos)
                };
            }
            const cuad = (esp8Lec && esp8Lec.evaluacion_cuadratura && Array.isArray(esp8Lec.evaluacion_cuadratura.actividades))
                ? esp8Lec.evaluacion_cuadratura.actividades : [];
            const hasV42 = cuad.some(c => c && c.nombre_actividad_jornalizacion);
            const pages = this._extractPagesSet(daySesiones);

            if (hasV42) {
                const actMatchesPages = (c) => {
                    if (!pages.size) return isLastOfWeek;
                    const raw = String(c.paginas || c.pagina || '').trim();
                    if (!raw) return isLastOfWeek;
                    const cPages = Array.from(this._extractPagesSet([{ paginas: raw }])).sort((a, b) => a - b);
                    if (!cPages.length) return false;
                    // Asignar la actividad a la sesión que contiene su página de cierre (evita fugas entre 1/5 y 2/5)
                    const endPage = cPages[cPages.length - 1];
                    return pages.has(endPage);
                };
                ['Diagnóstica', 'Formativa', 'Sumativa'].forEach(momento => {
                    const matched = cuad.filter(c => c && c.momento === momento && actMatchesPages(c));
                    if (!matched.length) return;
                    let ptsSum = 0;
                    const detalles = matched.map(c => {
                        const pts = this._toIntPct(c.puntaje_individual);
                        ptsSum += pts;
                        if (c.instrumento) instrumentos.add(c.instrumento);
                        const pg = c.paginas || c.pagina || '';
                        const nom = String(c.nombre_actividad_jornalizacion || '').trim();
                        const ptsTag = pts > 0 ? ` (${pts}%)` : '';
                        return {
                            seccion: `${nom}${ptsTag}`,
                            pagina: pg,
                            evidencia: String(c.producto_evidencia || '').trim(),
                            rubro: c.rubro && c.rubro !== 'No calificable (Diagnóstico inicial)' ? String(c.rubro).trim() : '',
                            accion: ''
                        };
                    });
                    const valTxt = ptsSum > 0 ? `${Number(ptsSum.toFixed(3))}%` : '—';
                    const textoPlano = detalles.map(dt => `${dt.seccion}${dt.pagina ? ` (Pág. ${dt.pagina})` : ''}`).join(' | ');
                    lines.push({ momento, texto: textoPlano, detalles, valor: valTxt });
                });
            } else if (esp8Lec && esp8Lec.evaluacion) {
                const ev = esp8Lec.evaluacion;
                const pick = (arr) => {
                    if (!Array.isArray(arr) || !arr.length) return [];
                    const matched = pages.size ? arr.filter(x => pages.has(Number(x.pagina))) : [];
                    return matched.length ? matched : (isLastOfWeek ? arr.slice(-2) : []);
                };
                const findCuad = (momento, secName) => {
                    const clean = String(secName || '').replace(/\*\*/g, '').toLowerCase();
                    return cuad.find(c => c.momento === momento && String(c.seccion || '').replace(/\*\*/g, '').toLowerCase().includes(clean));
                };
                const summarizeInstruccion = (arr) => {
                    if (!Array.isArray(arr) || !arr.length) return '';
                    return arr.map(line => this._toThirdPersonPlural(line)).filter(Boolean).join(' ');
                };
                const addGroup = (momento, arr) => {
                    const items = pick(arr);
                    if (!items.length) return;
                    let ptsSum = 0;
                    const seenCuad = new Set();
                    const detalles = items.map(x => {
                        const sClean = String(x.seccion || '').replace(/\*\*/g, '').trim();
                        const c = findCuad(momento, sClean);
                        if (c && !seenCuad.has(c.id)) {
                            seenCuad.add(c.id);
                            ptsSum += Number(c.puntaje_individual || 0);
                            if (c.instrumento) instrumentos.add(c.instrumento);
                        }
                        const accion = summarizeInstruccion(x.instrucciones);
                        return { seccion: sClean, pagina: x.pagina, accion };
                    });
                    const valTxt = ptsSum > 0 ? `${ptsSum}%` : (momento === 'Sumativa' && fallbackValor ? fallbackValor : '—');
                    const textoPlano = detalles.map(dt => `${dt.seccion}${dt.pagina ? ` (Pág. ${dt.pagina})` : ''}${dt.accion ? ': ' + dt.accion : ''}`).join(' | ');
                    lines.push({ momento, texto: textoPlano, detalles, valor: valTxt });
                };
                addGroup('Diagnóstica', ev.diagnostica);
                addGroup('Formativa', ev.formativa);
                addGroup('Sumativa', ev.sumativa);
            }
            if (!lines.length) {
                if (isLastOfWeek) {
                    const txtFallback = allowDec
                        ? `Chapter/Module Wrap-up (Week ${w}): Communicative & notebook check on "${temaLimpio}".`
                        : `Cierre Lección ${w}: Actividad práctica en cuaderno sobre "${temaLimpio}".`;
                    lines.push({ momento: 'Sumativa', texto: txtFallback, valor: fallbackValor || (allowDec ? '2%' : '3%') });
                    instrumentos.add(allowDec ? 'Oral & Workbook Checklist' : 'Lista de cotejo');
                } else {
                    const txtForm = allowDec
                        ? `Guided oral & workbook practice / Participación guiada (H/C ${hcRange}/${hcSem}).`
                        : `Participación guiada y revisión de avance en cuaderno (H/C ${hcRange}/${hcSem}).`;
                    lines.push({ momento: 'Formativa', texto: txtForm, valor: '—' });
                    instrumentos.add(allowDec ? 'Observation & Practice Notebook' : 'Observación directa y revisión de cuaderno');
                }
            }
            const summary = lines.map(l => `${l.momento}: ${l.texto}${l.valor && l.valor !== '—' ? ` (${l.valor})` : ''}`).join('\n');
            const totalVal = lines.reduce((acc, l) => acc + (parseFloat(l.valor) || 0), 0);
            return {
                lines,
                summary,
                valor: totalVal > 0 ? `${Number(totalVal.toFixed(3))}%` : (fallbackValor || ''),
                instrumentos: Array.from(instrumentos)
            };
        },

        generateNineWeeks: async function () {
            const d = this.draft;
            if (!d) return;
            if (!d.grado || !d.asignatura || !d.parcial) {
                if (window.UI && UI.toast) UI.toast('Selecciona grado, asignatura y parcial antes de generar la jornalización.', 'warning');
                return;
            }
            const activeCat = await this._preloadCatalogFor(d.asignatura, d.grado);
            if (!activeCat || !Array.isArray(activeCat.lecciones) || activeCat.lecciones.length === 0) {
                const asigLbl = d.asignatura || 'esta asignatura';
                const gradoLbl = d.grado || 'este grado';
                if (window.UI && typeof UI.modal === 'function') {
                    UI.modal(
                        'Catálogo oficial requerido',
                        `<div style="display:flex; flex-direction:column; gap:10px; font-size:13px; color:#334155; line-height:1.5;">
                            <div style="padding:10px 12px; border-radius:10px; background:#fffbeb; border:1px solid #fcd34d; color:#92400e; font-weight:700;">
                                No hay catálogo curricular oficial cargado para <strong>${asigLbl} (${gradoLbl})</strong>.
                            </div>
                            <p style="margin:0;">Para evitar jornalizaciones genéricas o imprecisas, Aula 360 HN bloquea la generación automática cuando la asignatura y el grado aún no cuentan con su catálogo oficial cargado.</p>
                        </div>`,
                        `<button type="button" onclick="UI.closeModal()" style="height:36px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Entendido</button>`,
                        { dialog: true, maxWidth: '430px', bodyPadding: '14px' }
                    );
                } else if (window.UI && UI.toast) {
                    UI.toast(`No hay catálogo oficial cargado para ${asigLbl} (${gradoLbl}).`, 'warning');
                }
                return;
            }
            this._openGenModal('loading');
            await new Promise(resolve => setTimeout(resolve, 140));
            const hcSem = this._sumWeeklyHours();
            const activeDays = (Array.isArray(d.diasClase) && d.diasClase.length) ? d.diasClase : [1, 2, 3, 4, 5];
            const daysPerWeek = activeDays.length;
            const normP = this._normParcial(d.parcial);
            const unidadNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const isEsp = (d.asignatura || '').toLowerCase().includes('espa');
            const isIng = /ingl[eé]s|english/.test((d.asignatura || '').toLowerCase());
            const isMatEarly = /matem[aá]tic|math/.test((d.asignatura || '').toLowerCase());
            let esp8Unidad = (activeCat && Array.isArray(activeCat.lecciones))
                ? activeCat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === unidadNum)
                : [];
            let totalWeeks = (esp8Unidad.length > 8) ? esp8Unidad.length : 8;
            const isParcial4OctClose = (unidadNum === 4) && Boolean(this._getIvParcialOctEndIso(d.fechaInicioParcial));
            let teachingDates;
            if (isParcial4OctClose) {
                const octEndIso = this._getIvParcialOctEndIso(d.fechaInicioParcial);
                const rawOctDates = this._nextTeachingDates(d.fechaInicioParcial, activeDays, Math.max(totalWeeks, 9) * daysPerWeek, d.horasPorDia)
                    .filter(s => s.fecha <= octEndIso);
                if (rawOctDates.length > 0) {
                    teachingDates = rawOctDates;
                    totalWeeks = Math.max(1, Math.ceil(rawOctDates.length / daysPerWeek));
                } else {
                    teachingDates = this._nextTeachingDates(d.fechaInicioParcial, activeDays, totalWeeks * daysPerWeek, d.horasPorDia);
                }
            } else {
                const totalTeachingDays = totalWeeks * daysPerWeek;
                teachingDates = this._nextTeachingDates(d.fechaInicioParcial, activeDays, totalTeachingDays, d.horasPorDia);
            }
            const isChapterFlow = (isIng || isMatEarly) && esp8Unidad.length > 0 && esp8Unidad.length < 8;
            const flatIngSessions = isChapterFlow
                ? esp8Unidad.flatMap(lec => (Array.isArray(lec.sesiones) ? lec.sesiones : []).map(ses => ({ lec, ses })))
                : [];
            let flatSesCursor = 0;

            // Usar únicamente estándares del parcial y grado exactos para mantener coherencia curricular
            const primaryCatalog = (window.CurriculoHN) ? CurriculoHN.findStandards(d.asignatura, d.grado, normP) : [];
            const mainStd = primaryCatalog[0] || null;

            // Parse optional book lessons (1..8)
            const rawBook = (d.libroUnidad || '').trim();
            const bookLessons = rawBook ? rawBook.split(/\r?\n|;|,/).map(s => s.trim()).filter(Boolean) : [];

            const isMat = (d.asignatura || '').toLowerCase().includes('mate');
            const isSoc = (d.asignatura || '').toLowerCase().includes('social');
            const isNat = (d.asignatura || '').toLowerCase().includes('natural');
            const defaultLessons = isEsp ? [
                ['Expresión Oral', 'Lección 1: Adquisición e innovación del lenguaje / Lectura base'],
                ['Lectura', 'Lección 2: Comprensión lectora e ideas principales'],
                ['Vocabulario y Ortografía', 'Lección 3: Ortografía puntual, acentual y léxica'],
                ['Escritura', 'Lección 4: Producción de párrafos coherentes'],
                ['Reflexión sobre la Lengua', 'Lección 5: Categorías gramaticales en contexto'],
                ['Comprensión Lectora', 'Lección 6: Análisis de textos narrativos y expositivos'],
                ['Producción Textual', 'Lección 7: Revisión, corrección y edición de textos'],
                ['Integración', 'Lección 8: Síntesis comunicativa y exposición oral']
            ] : isIng ? [
                ['Oral Language (Listening / Speaking)', 'Chapter 1 (Part A): Greetings, Personal Information & Classroom Vocabulary'],
                ['Writing & Grammar', 'Chapter 1 (Part B): Verb To Be / Key Vocabulary & Guided Dialogs'],
                ['Oral Language (Listening / Speaking)', 'Chapter 2 (Part A): Locations, Prepositions & Everyday Objects'],
                ['Reading & Vocabulary', 'Chapter 2 (Part B): Reading Check-Up & Descriptive Paragraphs'],
                ['Writing & Grammar', 'Chapter 3 (Part A): Ongoing Actions & Functional Grammar Structures'],
                ['Oral Language & Gazette', 'Chapter 3 (Part B): Communicative Role Play & Cultural Gazette'],
                ['Reading & Comprehension', 'Chapter 4 (Part A): Contextual Dialogs, Short Answers & Vocabulary'],
                ['Integrated Term Project', 'Chapter 4 (Part B): Term Portfolio, Oral Showcase & Consolidation']
            ] : isMat ? [
                ['Números y Operaciones', 'Lección 1: Numeración y valor posicional'],
                ['Números y Operaciones', 'Lección 2: Adición y sustracción aplicada'],
                ['Operaciones', 'Lección 3: Multiplicación y división en contexto'],
                ['Resolución de Problemas', 'Lección 4: Problemas cotidianos de varias operaciones'],
                ['Geometría', 'Lección 5: Figuras planas, perímetro y ángulos'],
                ['Medidas', 'Lección 6: Unidades de longitud, masa y tiempo'],
                ['Estadística', 'Lección 7: Recolección de datos y gráficos simples'],
                ['Integración', 'Lección 8: Repaso integrador y resolución de retos']
            ] : isSoc ? [
                ['Identidad y Comunidad', 'Lección 1: Entorno geográfico y comunidad local'],
                ['Geografía de Honduras', 'Lección 2: Regiones naturales, relieve y recursos'],
                ['Historia Nacional', 'Lección 3: Raíces culturales e historia de Honduras'],
                ['Organización Social', 'Lección 4: Instituciones, deberes y derechos ciudadanos'],
                ['Economía y Trabajo', 'Lección 5: Actividades productivas de la comunidad'],
                ['Democracia Participativa', 'Lección 6: Normas de convivencia y liderazgo escolar'],
                ['Patrimonio Cultural', 'Lección 7: Tradiciones, símbolos patrios e identidad'],
                ['Integración', 'Lección 8: Proyecto integrador de ciudadanía']
            ] : isNat ? [
                ['Seres Vivos', 'Lección 1: Clasificación y características de los seres vivos'],
                ['Ecosistemas', 'Lección 2: Relaciones en los ecosistemas locales'],
                ['Cuerpo Humano', 'Lección 3: Sistemas del cuerpo humano y autocuidado'],
                ['Nutrición y Salud', 'Lección 4: Alimentación saludable e higiene'],
                ['Materia y Energía', 'Lección 5: Propiedades de la materia y cambios físicos'],
                ['Tierra y Universo', 'Lección 6: Agua, suelo y fenómenos atmosféricos'],
                ['Ambiente', 'Lección 7: Conservación ambiental y reciclaje'],
                ['Integración', 'Lección 8: Feria científica y síntesis experimental']
            ] : Array.from({ length: 8 }, (_, k) => [`Bloque ${k + 1}`, `Lección ${k + 1}: Contenido progresivo de ${d.asignatura}`]);

            const lessonOffset = isEsp ? 0 : (unidadNum - 1) * 8;
            const formatLessonRange = (startIdx) => {
                const nums = [startIdx, startIdx + 1, startIdx + 2, startIdx + 3].map(n => n + lessonOffset);
                return `Lecciones ${nums[0]}, ${nums[1]}, ${nums[2]} y ${nums[3]}`;
            };
            const firstUnitLecNum = (esp8Unidad.length && Number(esp8Unidad[0].leccion)) ? Number(esp8Unidad[0].leccion) : 0;
            const midUnitIdx = Math.ceil(esp8Unidad.length / 2);
            const ex1LecsTxt = isIng
                ? 'Chapters 1 & 2'
                : (firstUnitLecNum && esp8Unidad[midUnitIdx - 1]
                    ? `Lecciones ${firstUnitLecNum} a ${Number(esp8Unidad[midUnitIdx - 1].leccion)}`
                    : formatLessonRange(1));
            const ex2LecsTxt = isIng
                ? 'Chapters 3 & 4'
                : (firstUnitLecNum && esp8Unidad[midUnitIdx] && esp8Unidad[esp8Unidad.length - 1]
                    ? `Lecciones ${Number(esp8Unidad[midUnitIdx].leccion)} a ${Number(esp8Unidad[esp8Unidad.length - 1].leccion)}`
                    : formatLessonRange(5));
            const ex1PctTxt = `${d.pctExamen1 != null ? Math.max(1, Math.round(Number(d.pctExamen1))) : 20}%`;
            const ex2PctTxt = `${d.pctExamen2 != null ? Math.max(1, Math.round(Number(d.pctExamen2))) : 20}%`;
            const ex1TargetFecha = (d.incluirExamen1Sem4 !== false) ? String(d.fechaExamen1 || '').trim() : '';
            let ex1Placed = false;

            const weeks = [];
            for (let w = 1; w <= totalWeeks; w++) {
                let esp8Lec = isChapterFlow
                    ? ((flatIngSessions[flatSesCursor] && flatIngSessions[flatSesCursor].lec) || esp8Unidad[esp8Unidad.length - 1] || null)
                    : (esp8Unidad[w - 1] || esp8Unidad.find(l => Number(l.leccion) === w) || null);
                const match = primaryCatalog[w - 1] || null;
                const lecDisplayNum = (esp8Lec && Number(esp8Lec.leccion)) ? Number(esp8Lec.leccion) : (isEsp ? w : w + lessonOffset);
                const def = defaultLessons[w - 1] || [`Bloque ${w}`, `Lección ${lecDisplayNum}: Contenido progresivo de ${d.asignatura}`];
                const lecPrefix = (esp8Lec && esp8Lec.chapter)
                    ? `Chapter ${esp8Lec.chapter}`
                    : (isIng
                        ? `Chapter ${Math.ceil(w / 2)}`
                        : ((esp8Lec && esp8Lec.unidad && esp8Unidad.some(x => Number(x.unidad) !== Number(esp8Lec.unidad)))
                            ? `U${esp8Lec.unidad} · Lección ${lecDisplayNum}`
                            : `Lección ${lecDisplayNum}`));
                const leccionTitle = bookLessons[w - 1]
                    || (esp8Lec ? `${lecPrefix}: ${esp8Lec.titulo}${esp8Lec.lectura ? ' / Lectura: ' + esp8Lec.lectura : (esp8Lec.lectura_base ? ' / Reading: ' + esp8Lec.lectura_base : '')}` : null)
                    || (match ? (isIng ? `Module ${w}: ${match.tema}` : `Lección ${lecDisplayNum}: ${match.tema}`) : def[1]);
                const temaLimpio = esp8Lec ? esp8Lec.titulo : leccionTitle.replace(/^(?:Lección|Chapter|Module)\s+\d+(?:\s*\([^)]+\))?\s*:\s*/i, '');
                const esp8Conts = (esp8Lec && Array.isArray(esp8Lec.contenidos) && esp8Lec.contenidos.length)
                    ? esp8Lec.contenidos
                    : ((esp8Lec && Array.isArray(esp8Lec.sesiones))
                        ? esp8Lec.sesiones.map(s => ({ categoria: s.momento_libro || s.bloque_curricular || 'Contenido', items: Array.isArray(s.contenidos_conceptuales) ? s.contenidos_conceptuales : [] }))
                        : []);
                const esp8StdList = (esp8Lec && Array.isArray(esp8Lec.estandares) && esp8Lec.estandares.length)
                    ? esp8Lec.estandares
                    : ((esp8Lec && Array.isArray(esp8Lec.sesiones))
                        ? Array.from(new Set(esp8Lec.sesiones.map(s => s && s.estandar_nacional).filter(Boolean)))
                        : []);
                const componenteBase = (esp8Conts[0] && esp8Conts[0].categoria) || (match && match.bloque) || def[0];
                const estandarBase = esp8StdList.length
                    ? esp8StdList.map((st, idx) => `${idx + 1}. ${st}`).join('\n')
                    : ((match && match.estandar)
                        || (w === 1 && mainStd ? mainStd.estandar : null)
                        || (isIng
                            ? `DCNEB English Standard (${d.parcial} - ${componenteBase}): Understand, model, and use "${temaLimpio}" in oral and written classroom communication.`
                            : `Estándar DCNEB (${d.asignatura} - ${d.parcial} - ${componenteBase}): Comprenden, analizan y aplican "${temaLimpio}" en situaciones prácticas de su grado.`));

                const rows = [];
                const weekChaptersSeen = [];
                let hourCursor = 0;
                for (let dIdx = 0; dIdx < daysPerWeek; dIdx++) {
                    const slotIdx = (w - 1) * daysPerWeek + dIdx;
                    if (isParcial4OctClose && slotIdx >= teachingDates.length) break;
                    const slot = teachingDates[slotIdx] || { fecha: '', dia: '', mmdd: '', horas: 1 };
                    if (ex1TargetFecha && slot.fecha === ex1TargetFecha && !ex1Placed) {
                        ex1Placed = true;
                        const ex1Title = isIng ? `Midterm Exam 1 / Aplicación Examen 1 (${ex1LecsTxt})` : `Aplicación de Examen 1 (${ex1LecsTxt})`;
                        rows.push({
                            id: `w${w}_ex1_${Date.now()}`,
                            leccion: leccionTitle,
                            dia: slot.dia,
                            fecha: slot.fecha,
                            horasDia: 0,
                            hc: 'Examen 1',
                            estandar: '—',
                            componentes: ex1Title,
                            evaluacion: ex1Title,
                            evalLines: [{ momento: 'Sumativa', texto: ex1Title, valor: ex1PctTxt }],
                            valor: ex1PctTxt,
                            observaciones: isIng ? 'Written & communicative exam evaluation (no new lesson content).' : 'Sin desarrollo de contenidos por aplicación de examen.',
                            sesionesData: [],
                            expectativas: [],
                            isActividadEscolar: false,
                            isExamen: true
                        });
                        continue;
                    }
                    const civicInfo = this._getCivicAndAgendaForDate(slot.fecha, slot.mmdd);
                    const horasDia = Math.max(1, Number(slot.horas) || 1);
                    const blockedCount = Object.keys(civicInfo.blockedHours || {}).length;
                    const allHoursBlocked = blockedCount >= horasDia;
                    if (civicInfo.isFeriado || allHoursBlocked) {
                        const labelSusp = civicInfo.feriadoLabel || Object.values(civicInfo.blockedHours || {})[0] || 'Actividad escolar';
                        const readecTxt = this._getReadecuacionNota();
                        const otherNotes = civicInfo.notes.filter(x => x && !x.includes('readecuación curricular'));
                        const obsFeriado = otherNotes.length ? `${otherNotes.join(' · ')}\n\n${readecTxt}` : readecTxt;
                        rows.push({
                            id: `w${w}_fer_${dIdx + 1}_${Date.now()}`,
                            leccion: leccionTitle,
                            dia: slot.dia,
                            fecha: slot.fecha,
                            horasDia: 0,
                            hc: civicInfo.isFeriado ? 'Feriado' : 'Suspensión',
                            estandar: '—',
                            componentes: `Sin asignación de contenidos (${labelSusp})`,
                            evaluacion: '—',
                            evalLines: [],
                            valor: '—',
                            observaciones: obsFeriado,
                            sesionesData: [],
                            expectativas: [],
                            isActividadEscolar: true,
                            isExamen: false
                        });
                        continue;
                    }
                    const isLastOfWeek = dIdx === daysPerWeek - 1;
                    const valor = isLastOfWeek ? (isIng ? (w % 2 === 0 ? '3%' : '2%') : (w === 1 ? '4%' : '3%')) : '';
                    let rawDaySesiones = [];
                    let dayLec = esp8Lec;
                    let effHoras = horasDia;
                    let isPostSessionsConsolidation = false;
                    if (isChapterFlow && flatIngSessions.length) {
                        const isFinalSlot = (isIng && w === 8 && dIdx === daysPerWeek - 1)
                            || (isParcial4OctClose && ((w - 1) * daysPerWeek + dIdx === teachingDates.length - 1));
                        const slicePairs = isFinalSlot
                            ? flatIngSessions.slice(flatSesCursor)
                            : flatIngSessions.slice(flatSesCursor, flatSesCursor + horasDia);
                        rawDaySesiones = slicePairs.map(p => p.ses);
                        if (slicePairs[0] && slicePairs[0].lec) dayLec = slicePairs[0].lec;
                        else if (!slicePairs.length) {
                            dayLec = esp8Unidad[esp8Unidad.length - 1] || dayLec;
                            isPostSessionsConsolidation = true;
                        }
                        flatSesCursor += slicePairs.length;
                        if (slicePairs.length > horasDia) effHoras = slicePairs.length;
                        else if (slicePairs.length > 0 && slicePairs.length < horasDia) effHoras = slicePairs.length;
                    } else if (dayLec && Array.isArray(dayLec.sesiones)) {
                        // Verificar si quedan más días lectivos activos en esta semana (si no, absorber sesiones restantes como El valor de lo que sé)
                        let hasMoreTeachingDays = false;
                        for (let nxt = dIdx + 1; nxt < daysPerWeek; nxt++) {
                            const nxtSlot = teachingDates[(w - 1) * daysPerWeek + nxt];
                            if (!nxtSlot) continue;
                            if (ex1TargetFecha && nxtSlot.fecha === ex1TargetFecha && !ex1Placed) continue;
                            const nxtCivic = this._getCivicAndAgendaForDate(nxtSlot.fecha, nxtSlot.mmdd);
                            const nxtHrs = Math.max(1, Number(nxtSlot.horas) || 1);
                            const nxtBlocked = Object.keys(nxtCivic.blockedHours || {}).length >= nxtHrs;
                            if (!nxtCivic.isFeriado && !nxtBlocked) {
                                hasMoreTeachingDays = true;
                                break;
                            }
                        }
                        if (!hasMoreTeachingDays && hourCursor + horasDia < dayLec.sesiones.length) {
                            rawDaySesiones = dayLec.sesiones.slice(hourCursor);
                            effHoras = Math.max(horasDia, rawDaySesiones.length);
                        } else {
                            rawDaySesiones = dayLec.sesiones.slice(hourCursor, hourCursor + horasDia);
                        }
                    }
                    const hcRange = Array.from({ length: effHoras }, (_, k) => hourCursor + k + 1).join(',');
                    const dayPrefix = (dayLec && dayLec.chapter)
                        ? `Chapter ${dayLec.chapter}`
                        : ((dayLec && dayLec.unidad && esp8Unidad.some(x => Number(x.unidad) !== Number(dayLec.unidad)))
                            ? `U${dayLec.unidad} · Lección ${Number(dayLec.leccion) || lecDisplayNum}`
                            : lecPrefix);
                    const dayLecTitle = bookLessons[w - 1]
                        || (dayLec ? `${dayPrefix}: ${dayLec.titulo}${dayLec.lectura ? ' / Lectura: ' + dayLec.lectura : (dayLec.lectura_base ? ' / Reading: ' + dayLec.lectura_base : '')}` : leccionTitle);
                    const dayWeekShortTitle = dayLec ? `${dayPrefix}: ${dayLec.titulo}` : leccionTitle;
                    const dayTemaLimpio = dayLec ? dayLec.titulo : temaLimpio;
                    const dayConts = (dayLec && Array.isArray(dayLec.contenidos)) ? dayLec.contenidos : esp8Conts;
                    const dayEstandarBase = (dayLec && Array.isArray(dayLec.estandares) && dayLec.estandares.length)
                        ? dayLec.estandares.map((st, idx) => `${idx + 1}. ${st}`).join('\n')
                        : estandarBase;
                    if (dayWeekShortTitle && !weekChaptersSeen.includes(dayWeekShortTitle)) weekChaptersSeen.push(dayWeekShortTitle);

                    let compText = '';
                    let dayEstandar = dayEstandarBase;
                    if (isPostSessionsConsolidation) {
                        compText = `Reforzamiento y ejercicios de cierre del ${d.parcial || 'parcial'} — Consolidación de contenidos y preparación para Examen 2 (${dayTemaLimpio}).`;
                    } else if (dayConts.length) {
                        const dayBlocks = [];
                        const dayStds = [];
                        const seenCats = new Set();
                        const seenStds = new Set();
                        const esp8StdArr = (dayLec && Array.isArray(dayLec.estandares)) ? dayLec.estandares : [];
                        for (let hh = 0; hh < horasDia; hh++) {
                            if (civicInfo.blockedHours && civicInfo.blockedHours[hh]) {
                                dayBlocks.push(`Sin asignación de contenidos (${civicInfo.blockedHours[hh]})`);
                                dayStds.push('—');
                                continue;
                            }
                            const cIdx = (hourCursor + hh) % dayConts.length;
                            const cObj = dayConts[cIdx];
                            const catLbl = (cObj && (cObj.categoria || cObj.tipo)) || (dayLec && dayLec.bloque_curricular) || 'Contenidos';
                            if (cObj && !seenCats.has(catLbl)) {
                                seenCats.add(catLbl);
                                const itemsTxt = Array.isArray(cObj.items) ? cObj.items.join(' · ') : '';
                                dayBlocks.push(`${catLbl}: ${itemsTxt}`);
                                const matchedStd = esp8StdArr[cIdx] || esp8StdArr[0] || '';
                                if (matchedStd && !seenStds.has(matchedStd)) {
                                    seenStds.add(matchedStd);
                                    dayStds.push(matchedStd);
                                }
                            }
                        }
                        compText = dayBlocks.join('\n');
                        if (dayStds.length) dayEstandar = dayStds.map((s, idx) => s === '—' ? '—' : `${idx + 1}. ${s}`).join('\n');
                    } else {
                        const fase = isIng
                            ? (dIdx === 0
                                ? 'Warm-up, Vocabulary Preview & Oral Modeling'
                                : (isLastOfWeek ? 'Reading Check-Up, Writing & Consolidation' : 'Guided Grammar & Communicative Pair Practice'))
                            : (dIdx === 0
                                ? 'Saberes previos e introducción conceptual'
                                : (isLastOfWeek ? 'Consolidación, síntesis y cierre práctico' : 'Desarrollo guiado, análisis y ejercitación'));
                        compText = `${componenteBase} — ${fase}: "${dayTemaLimpio}"`;
                    }
                    const daySesiones = rawDaySesiones.filter((_, idx) => !(civicInfo.blockedHours && civicInfo.blockedHours[idx]));
                    const dayPages = daySesiones.map(s => s.paginas).filter(Boolean);
                    const paginasLibro = dayPages.length
                        ? Array.from(new Set(dayPages)).join(', ')
                        : (dayLec && dayLec.paginas_libro ? dayLec.paginas_libro : '');

                    // Construir subfilas alineadas 1-a-1 por sesión (H/C individual: Estándar + Expectativa + Contenidos + Evaluación + Instrumento)
                    const subRowsData = [];
                    if (rawDaySesiones.length) {
                        for (let hh = 0; hh < effHoras; hh++) {
                            const hcNum = hourCursor + hh + 1;
                            const hcTok = `${hcNum}/${Math.max(hcSem, hourCursor + effHoras)}`;
                            if (civicInfo.blockedHours && civicInfo.blockedHours[hh]) {
                                subRowsData.push({
                                    hc: hcTok,
                                    estandar: '—',
                                    expectativa: '—',
                                    componente: `Sin asignación de contenidos (${civicInfo.blockedHours[hh]})`,
                                    evalLines: [],
                                    valor: '—',
                                    observacion: `${civicInfo.blockedHours[hh]}\n\n${this._getReadecuacionNota()}`
                                });
                                continue;
                            }
                            const ses = rawDaySesiones[hh] || rawDaySesiones[rawDaySesiones.length - 1];
                            const sesTok = (isChapterFlow && ses && ses.sesion) ? String(ses.sesion) : hcTok;
                            const sesIsLast = (hcNum === hcSem);
                            const sesEval = this._buildDayEvalData(dayLec, ses ? [ses] : [], sesIsLast, w, String(hcNum), hcSem, dayTemaLimpio, sesIsLast ? valor : '');
                            const sesItems = (ses && Array.isArray(ses.contenidos_conceptuales) && ses.contenidos_conceptuales.length)
                                ? ses.contenidos_conceptuales
                                : ((ses && Array.isArray(ses.contenidos_especificos) && ses.contenidos_especificos.length)
                                    ? ses.contenidos_especificos
                                    : ((ses && ses.seccion) ? [ses.seccion] : null));
                            const sesHeading = (ses && (ses.componente || ses.bloque_curricular)) || (isIng ? 'Language Focus' : 'Contenidos');
                            const sesConts = sesItems
                                ? `${sesHeading}${ses.paginas ? ` (Pág. ${ses.paginas})` : ''}: ${sesItems.join(' · ')}`
                                : compText;
                            const sesObs = [];
                            if (hh === 0) civicInfo.notes.forEach(cn => sesObs.push(cn));
                            if (sesEval.instrumentos.length) sesObs.push(`Instrumento: ${sesEval.instrumentos.join('; ')}`);
                            subRowsData.push({
                                hc: sesTok,
                                estandar: (ses && (ses.estandar_nacional || ses.estandar_asociado)) || dayEstandar,
                                expectativa: (ses && (ses.expectativa_logro || ses.expectativa_logro_sesion)) || '',
                                componente: sesConts,
                                evalLines: sesEval.lines,
                                valor: sesEval.valor || '—',
                                observacion: sesObs.join(' · ')
                            });
                        }
                    }

                    hourCursor += effHoras;
                    const evalData = this._buildDayEvalData(dayLec, daySesiones, isLastOfWeek, w, hcRange, Math.max(hcSem, hourCursor), dayTemaLimpio, valor);
                    const obsParts = [];
                    civicInfo.notes.forEach(cn => obsParts.push(cn));
                    if (evalData.instrumentos.length) obsParts.push(`Instrumentos: ${evalData.instrumentos.join('; ')}`);

                    rows.push({
                        id: `w${w}_d${dIdx + 1}_${Date.now()}`,
                        leccion: dayLecTitle,
                        chapterNum: dayLec && dayLec.chapter ? Number(dayLec.chapter) : undefined,
                        dia: slot.dia,
                        fecha: slot.fecha,
                        horasDia: effHoras,
                        hc: `${hcRange}/${Math.max(hcSem, hourCursor)}`,
                        blockedHours: civicInfo.blockedHours || {},
                        estandar: subRowsData.length ? Array.from(new Set(subRowsData.map(x => x.estandar).filter(x => x && x !== '—'))).map((s, i) => `${i + 1}. ${s}`).join('\n') : dayEstandar,
                        estandarCompleto: dayEstandarBase,
                        componentes: subRowsData.length ? subRowsData.map(x => x.componente).join('\n') : compText,
                        evaluacion: evalData.summary,
                        evalLines: evalData.lines,
                        valor: evalData.valor,
                        observaciones: obsParts.join(' · '),
                        subRowsData,
                        sesionesData: daySesiones,
                        materiales: (daySesiones.length && daySesiones.some(s => Array.isArray(s.materiales_sesion) && s.materiales_sesion.length))
                            ? Array.from(new Set(daySesiones.flatMap(s => s.materiales_sesion || [])))
                            : ((dayLec && (Array.isArray(dayLec.materiales) || Array.isArray(dayLec.materiales_consolidados))) ? (dayLec.materiales || dayLec.materiales_consolidados) : []),
                        expectativas: (dayLec && Array.isArray(dayLec.expectativas_logro) && dayLec.expectativas_logro.length)
                            ? dayLec.expectativas_logro
                            : ((match && (match.expectativa || match.indicador))
                                ? [match.expectativa || match.indicador]
                                : (isIng
                                    ? [`Demonstrate listening, speaking, reading, and writing competence around "${dayTemaLimpio}" (${componenteBase}).`]
                                    : [`Comprenden y aplican los contenidos de "${dayTemaLimpio}" (${componenteBase}) en actividades guiadas y prácticas del aula.`])),
                        evaluacionJson: (dayLec && dayLec.evaluacion) ? dayLec.evaluacion : null,
                        evaluacionCuadratura: (dayLec && dayLec.evaluacion_cuadratura) ? dayLec.evaluacion_cuadratura : null,
                        capsulasTeoricas: (dayLec && dayLec.capsulas_teoricas) ? dayLec.capsulas_teoricas : null,
                        bancoItemesPro: (dayLec && (dayLec.banco_itemes_pro || dayLec.banco_items)) ? (dayLec.banco_itemes_pro || dayLec.banco_items) : null,
                        bancoExamenParcial: (activeCat && activeCat.banco_examen_parcial) ? activeCat.banco_examen_parcial : null,
                        ejeTransversalDcnb: (dayLec && dayLec.eje_transversal_dcnb) ? dayLec.eje_transversal_dcnb : null,
                        codigoDcnb: (dayLec && dayLec.codigo_dcnb) ? dayLec.codigo_dcnb : '',
                        paginasLibro,
                        isActividadEscolar: false,
                        actividadEscolarOpen: false,
                        actividadEscolarData: null,
                        isExamen: false
                    });
                }

                // Fallback: si Examen 1 está habilitado y su fecha no coincidió con un día de clase de las semanas 1-5
                if (w === 5 && d.incluirExamen1Sem4 !== false && !ex1Placed) {
                    ex1Placed = true;
                    const lastActiveSlot = [...rows].reverse().find(x => !x.isActividadEscolar && !x.isExamen) || rows[rows.length - 1];
                    const ex1Fecha = ex1TargetFecha || (lastActiveSlot ? lastActiveSlot.fecha : '');
                    let ex1Dia = 'Sem. 5';
                    if (ex1Fecha) {
                        const dtEx = new Date(ex1Fecha + 'T12:00:00');
                        const dayObj = DIAS_SEMANA.find(x => x.idx === dtEx.getDay());
                        if (dayObj) ex1Dia = dayObj.nombre;
                    }
                    const ex1TitleFb = isIng ? `Midterm Exam 1 / Aplicación Examen 1 (${ex1LecsTxt})` : `Aplicación de Examen 1 (${ex1LecsTxt})`;
                    rows.push({
                        id: `w5_ex1_${Date.now()}`,
                        leccion: weekChaptersSeen[weekChaptersSeen.length - 1] || leccionTitle,
                        dia: ex1Dia,
                        fecha: ex1Fecha,
                        horasDia: 0,
                        hc: 'Examen 1',
                        estandar: '—',
                        componentes: ex1TitleFb,
                        evaluacion: ex1TitleFb,
                        evalLines: [{ momento: 'Sumativa', texto: ex1TitleFb, valor: ex1PctTxt }],
                        valor: ex1PctTxt,
                        observaciones: isIng ? 'Written & communicative exam evaluation (no new lesson content).' : 'Sin desarrollo de contenidos por aplicación de examen.',
                        sesionesData: [],
                        expectativas: [],
                        isActividadEscolar: false,
                        isExamen: true
                    });
                }

                const weekTitleJoined = weekChaptersSeen.length ? weekChaptersSeen.join(' · ') : leccionTitle;
                weeks.push({
                    semana: w,
                    titulo: isIng ? `Week ${w} — ${weekTitleJoined}` : `Semana ${w} — ${weekTitleJoined}`,
                    locked: false,
                    rows
                });
            }

            // Semana de Evaluación Final — únicamente la fecha exacta asignada para Examen 2
            const sug9 = this._getSuggestedExamDates().sem9 || [];
            const ex2Date = (d.fechaExamen2 && String(d.fechaExamen2).trim())
                || (sug9[0] && sug9[0].fecha)
                || (teachingDates.length ? teachingDates[teachingDates.length - 1].fecha : d.fechaInicioParcial);
            let ex2Dia = isParcial4OctClose ? '1.ª Sem. Nov' : 'Sem. 9';
            let ex2Mmdd = '';
            if (ex2Date) {
                const dtEx2 = new Date(ex2Date + 'T12:00:00');
                const dayObj = DIAS_SEMANA.find(x => x.idx === dtEx2.getDay());
                if (dayObj) ex2Dia = dayObj.nombre;
                ex2Mmdd = ex2Date.slice(5);
            }
            const ex2Title = isIng ? `Term Closing Exam 2 / Aplicación Examen 2 (${ex2LecsTxt})` : `Aplicación de Examen 2 (${ex2LecsTxt})`;
            const closingWeekNum = isParcial4OctClose ? (totalWeeks + 1) : 9;
            const closingRows = [{
                id: `w${closingWeekNum}_ex2_${Date.now()}`,
                leccion: isIng ? `Term Closing Evaluation: Exam 2 (${d.parcial})` : `Evaluación de Cierre de Parcial: Aplicación de Examen 2 (${d.parcial})`,
                dia: ex2Dia,
                fecha: ex2Date,
                horasDia: 0,
                hc: 'Examen 2',
                estandar: '—',
                componentes: ex2Title,
                evaluacion: ex2Title,
                evalLines: [{ momento: 'Sumativa', texto: ex2Title, valor: ex2PctTxt }],
                valor: ex2PctTxt,
                observaciones: (ex2Mmdd && EFEMERIDES_HN[ex2Mmdd] && EFEMERIDES_HN[ex2Mmdd].label) || (isParcial4OctClose ? '1.ª semana de noviembre — Evaluación final de contenidos cerrados en octubre.' : (isIng ? 'Final term exam administration (no new content).' : 'Sin desarrollo de contenidos por aplicación de examen.')),
                sesionesData: [],
                expectativas: [],
                isActividadEscolar: false,
                isExamen: true
            }];
            weeks.push({
                semana: closingWeekNum,
                titulo: isParcial4OctClose
                    ? `Semana ${closingWeekNum} (1.ª Sem. Noviembre): Evaluación Final de IV Parcial (Aplicación de Examen 2)`
                    : (isIng ? 'Week 9: Term Closing Evaluation (Exam 2)' : 'Semana 9: Evaluación de Cierre de Parcial (Aplicación de Examen 2)'),
                locked: true,
                rows: closingRows
            });

            if (isParcial4OctClose) {
                const novW = this._getNovWeekRanges(d.fechaInicioParcial.slice(0, 4), activeDays, d.horasPorDia);
                const fmtDmy = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : (iso || '');
                const fmtRange = (arr) => arr.length ? (arr.length === 1 ? fmtDmy(arr[0].fecha) : `${fmtDmy(arr[0].fecha)} al ${fmtDmy(arr[arr.length - 1].fecha)}`) : '';
                const novMilestones = [
                    {
                        sem: closingWeekNum + 1,
                        titulo: `Semana ${closingWeekNum + 1} (2.ª Sem. Noviembre): Proceso de Reforzamiento Académico`,
                        hc: 'Reforzamiento',
                        fecha: (novW.w2[0] && novW.w2[0].fecha) || '',
                        dia: 'Lun–Vie',
                        comp: `Proceso de reforzamiento académico (${fmtRange(novW.w2) || '2.ª semana de noviembre'}).`,
                        obs: 'Sin contenidos nuevos — Nivelación y acompañamiento previo a recuperación anual.'
                    },
                    {
                        sem: closingWeekNum + 2,
                        titulo: `Semana ${closingWeekNum + 2} (3.ª Sem. Noviembre): Aplicación de Examen de Recuperación Anual`,
                        hc: 'Recuperación',
                        fecha: (novW.w3[0] && novW.w3[0].fecha) || '',
                        dia: 'Lun–Vie',
                        comp: `Aplicación de examen de recuperación anual (${fmtRange(novW.w3) || '3.ª semana de noviembre'}).`,
                        obs: 'Evaluación extraordinaria de recuperación según normativa SEDUC.'
                    },
                    {
                        sem: closingWeekNum + 3,
                        titulo: `Semana ${closingWeekNum + 3} (Última Sem. Noviembre): Revisión de Documentación y Promoción Final`,
                        hc: 'Cierre Anual',
                        fecha: (novW.w4[0] && novW.w4[0].fecha) || '',
                        dia: 'Lun–Vie',
                        comp: `Revisión de documentación del año: cuadros de actas, certificados y evento de promoción final (${fmtRange(novW.w4) || 'última semana de noviembre'}).`,
                        obs: 'Cierre administrativo del año lectivo (Cuadro N.º 1, actas, certificados y clausura).'
                    }
                ];
                novMilestones.forEach(m => {
                    weeks.push({
                        semana: m.sem,
                        titulo: m.titulo,
                        locked: true,
                        rows: [{
                            id: `w${m.sem}_nov_${Date.now()}`,
                            leccion: m.titulo,
                            dia: m.dia,
                            fecha: m.fecha,
                            horasDia: 0,
                            hc: m.hc,
                            estandar: '—',
                            componentes: m.comp,
                            evaluacion: '—',
                            evalLines: [],
                            valor: '—',
                            observaciones: m.obs,
                            sesionesData: [],
                            expectativas: [],
                            isActividadEscolar: true,
                            isExamen: false
                        }]
                    });
                });
            }

            d.weeks = weeks;
            d.activeTab = 'config';
            d.activeWeek = 1;
            d.ponderacion = this._defaultPonderacion(d.asignatura, d.grado);
            this.syncCotejoFromWeeks(true);
            this.saveCurrent(true);
            this.render();
            setTimeout(() => {
                this._openGenModal('done');
            }, 320);
        },

        _calcRowSpans: function (rows, field) {
            const n = (rows || []).length;
            const spans = new Array(n).fill(1);
            let i = 0;
            while (i < n) {
                const cur = rows[i];
                const curVal = String((cur && cur[field]) || '').trim();
                if (!cur || cur.isActividadEscolar || cur.isExamen || !curVal) {
                    i++;
                    continue;
                }
                let j = i + 1;
                while (j < n) {
                    const nxt = rows[j];
                    const nxtVal = String((nxt && nxt[field]) || '').trim();
                    if (!nxt || nxt.isActividadEscolar || nxt.isExamen || nxtVal !== curVal) break;
                    spans[j] = 0;
                    j++;
                }
                spans[i] = j - i;
                i = j;
            }
            return spans;
        },

        updateGroupCell: function (wIdx, rIdx, spanLen, field, val) {
            const w = this.draft && this.draft.weeks && this.draft.weeks[wIdx];
            if (!w || !w.rows) return;
            const end = Math.min(w.rows.length, rIdx + Math.max(1, spanLen || 1));
            for (let k = rIdx; k < end; k++) {
                if (w.locked && field !== 'observaciones') continue;
                w.rows[k][field] = val;
            }
        },

        updateCell: function (wIdx, rIdx, field, val) {
            const w = this.draft && this.draft.weeks && this.draft.weeks[wIdx];
            if (!w || !w.rows[rIdx]) return;
            if (w.locked && field !== 'observaciones') return;
            w.rows[rIdx][field] = val;
        },

        _buildActividadEscolar: function (row, w) {
            // Si el catálogo oficial verificado tiene actividades reales para esta sesión/día, usarlas directamente
            if (row.evaluacionJson) {
                const ev = row.evaluacionJson;
                const pages = this._extractPagesSet(row.sesionesData);
                const all = []
                    .concat((ev.formativa || []).map(x => ({ ...x, _tipo: 'Formativa' })))
                    .concat((ev.sumativa || []).map(x => ({ ...x, _tipo: 'Sumativa' })))
                    .concat((ev.diagnostica || []).map(x => ({ ...x, _tipo: 'Diagnóstica' })));
                const matched = pages.size ? all.filter(x => pages.has(Number(x.pagina))) : [];
                const chosen = matched.length ? matched : all.slice(0, 3);
                if (chosen.length) {
                    const secNames = Array.from(new Set(chosen.map(x => x.seccion))).slice(0, 3).join(' · ');
                    const expList = (row.sesionesData || []).map(s => s.expectativa_logro).filter(Boolean);
                    const pasos = [];
                    chosen.forEach(item => {
                        const secClean = String(item.seccion || '').replace(/\*\*/g, '').trim();
                        pasos.push(`**${secClean}** (Pág. ${item.pagina}):`);
                        (item.instrucciones || []).forEach(ins => {
                            pasos.push(String(ins));
                        });
                    });
                    const rubros = Array.from(new Set(chosen.map(x => String(x.rubro_sugerido || '').replace(/\s*\(\d+%?\)/g, '').trim()).filter(Boolean)));
                    return {
                        titulo: `Actividad Escolar: ${secNames.replace(/\*\*/g, '')}`,
                        proposito: expList.length ? expList.join(' ') : `Desarrollar las actividades del libro de texto correspondientes al día ${row.dia || 'programado'}.`,
                        pasos: pasos.slice(0, 14),
                        producto: rubros.length ? `${rubros.join(' · ')}${row.paginasLibro ? ` (Págs. ${row.paginasLibro})` : ''}` : `Evidencia en cuaderno${row.paginasLibro ? ` (Págs. ${row.paginasLibro})` : ''}.`,
                        criterios: ['Sigue instrucciones del libro', 'Comprensión y aplicación', 'Ortografía y presentación', 'Participación activa']
                    };
                }
            }
            const leccionRaw = String(row.leccion || (w && w.titulo) || 'Lección del día').trim();
            const parts = leccionRaw.split(/\s*\/\s*(?=Lectura\s*:)/i);
            const tituloLec = parts[0].trim();
            const lectura = parts[1] ? parts[1].replace(/^Lectura\s*:\s*/i, '').trim() : '';
            const compLines = String(row.componentes || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
            const categorias = [];
            const temas = [];
            compLines.forEach(line => {
                const m = line.match(/^([^:—]+?)(?:\s*:\s*|\s*—\s*)(.+)$/);
                if (m) {
                    categorias.push(m[1].trim());
                    m[2].split(/\s*·\s*/).map(x => x.trim()).filter(Boolean).forEach(t => temas.push(t));
                } else {
                    temas.push(line);
                }
            });
            const foco = categorias.length ? categorias.join(' y ') : 'Contenido del día';
            const temasLista = temas.length ? temas.join('; ') : tituloLec;
            const horasTxt = row.horasDia && row.horasDia > 1 ? `${row.horasDia} horas clase` : '1 hora clase';
            return {
                titulo: `Actividad Escolar: Taller práctico de ${foco}`,
                proposito: `Aplicar los contenidos de ${tituloLec} (${temasLista}) en una práctica guiada de ${horasTxt} el día ${row.dia || 'programado'}.`,
                pasos: [
                    lectura
                        ? `Realiza una lectura activa de "${lectura}" subrayando ideas clave relacionadas con: ${temasLista}.`
                        : `Revisa junto al docente los conceptos clave de: ${temasLista}.`,
                    `Trabaja en parejas o de forma individual en tu cuaderno desarrollando ejemplos concretos sobre ${temas[0] || foco}${temas[1] ? ` y ${temas[1]}` : ''}.`,
                    `Elabora un organizador gráfico o borrador práctico aplicando las normas y estructura estudiadas en clase.`,
                    `Comparte tus resultados en plenaria breve y realiza correcciones a partir de la retroalimentación del docente.`
                ],
                producto: `Ejercicio práctico completo en el cuaderno / ficha de trabajo sobre ${foco}${row.valor ? ` (${row.valor})` : ''}.`,
                criterios: ['Completa las instrucciones', 'Aplica correctamente los contenidos', 'Claridad y orden', 'Participación activa']
            };
        },

        toggleActividadEscolar: function (wIdx, rIdx) {
            const w = this.draft && this.draft.weeks && this.draft.weeks[wIdx];
            if (!w || w.locked || !w.rows[rIdx] || w.rows[rIdx].isExamen) return;
            const row = w.rows[rIdx];
            row.actividadEscolarOpen = !row.actividadEscolarOpen;
            if (row.actividadEscolarOpen && !row.actividadEscolarData) {
                row.actividadEscolarData = this._buildActividadEscolar(row, w);
            }
            this.render();
        },

        suggestWeek: async function (wIdx) {
            const d = this.draft;
            const w = d && d.weeks && d.weeks[wIdx];
            if (!w || w.locked) return;
            const normP = this._normParcial(d.parcial);
            const unidadNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const cat = await this._preloadCatalogFor(d.asignatura, d.grado);
            let esp8Lec = null;
            if (cat && Array.isArray(cat.lecciones)) {
                const unitLecs = cat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === unidadNum);
                esp8Lec = unitLecs.find(l => Number(l.leccion) === Number(w.semana)) || unitLecs[wIdx] || null;
            }
            if (esp8Lec) {
                const lecDisplayNum = Number(esp8Lec.leccion) || w.semana;
                const leccionTitle = `${esp8Lec.chapter ? `Chapter ${esp8Lec.chapter}` : `Lección ${lecDisplayNum}`}: ${esp8Lec.titulo}${esp8Lec.lectura ? ' / Lectura: ' + esp8Lec.lectura : ''}`;
                const estandarTxt = Array.isArray(esp8Lec.estandares) ? esp8Lec.estandares.map((st, i) => `${i + 1}. ${st}`).join('\n') : '';
                const conts = Array.isArray(esp8Lec.contenidos) ? esp8Lec.contenidos : [];
                const activeRows = w.rows.filter(x => !x.isActividadEscolar && !x.isExamen);
                let hourCursor = 0;
                activeRows.forEach((r, idx) => {
                    r.leccion = leccionTitle;
                    if (estandarTxt) r.estandar = estandarTxt;
                    const horasDia = Math.max(1, Number(r.horasDia) || 1);
                    if (conts.length) {
                        const dayBlocks = [];
                        const seenCats = new Set();
                        for (let hh = 0; hh < horasDia; hh++) {
                            const cObj = conts[(hourCursor + hh) % conts.length];
                            if (cObj && !seenCats.has(cObj.categoria)) {
                                seenCats.add(cObj.categoria);
                                const itemsTxt = Array.isArray(cObj.items) ? cObj.items.join(' · ') : '';
                                dayBlocks.push(`${cObj.categoria}: ${itemsTxt}`);
                            }
                        }
                        r.componentes = dayBlocks.join('\n');
                    }
                    hourCursor += horasDia;
                    r.actividadEscolarData = null;
                    if (idx === activeRows.length - 1) {
                        r.evaluacion = `Cierre Lección ${w.semana}: Actividad práctica en cuaderno sobre "${esp8Lec.titulo}". Instrumento: Lista de cotejo (Evaluación sumativa acumulativa en aula).`;
                    }
                });
                w.titulo = `Semana ${w.semana} — ${leccionTitle}`;
                this.render();
                if (window.UI && UI.toast) UI.toast(`✅ Semana ${w.semana} sincronizada con el catálogo oficial.`, 'success');
                return;
            }
            const catalog = (window.CurriculoHN) ? CurriculoHN.findStandards(d.asignatura, d.grado, normP) : [];
            const match = catalog[wIdx % Math.max(1, catalog.length)];
            w.rows.forEach((r, idx) => {
                if (r.isActividadEscolar || r.isExamen) return;
                if (match) {
                    r.estandar = match.estandar;
                    r.componentes = `${match.bloque} — ${match.tema} (Sesión ${idx + 1})`;
                    if (idx === w.rows.filter(x => !x.isExamen).length - 1) {
                        r.evaluacion = `Cierre de lección (${match.pruebaFormativa}): Lista de cotejo — Evaluación sumativa acumulativa en aula.`;
                    }
                }
            });
            this.render();
            if (window.UI && UI.toast) UI.toast(`✨ Semana ${w.semana} actualizada con DCNB.`, 'success');
        },

        _synthesizeCotejoActivity: function (rawInstrucciones, fallbackTema, isProyecto) {
            const cleanClause = (txt) => {
                let s = String(txt || '')
                    .replace(/\([^)]*\)/g, '')
                    .replace(/\s+/g, ' ')
                    .trim();
                s = this._toThirdPersonPlural(s);
                // Quitar referencias textuales de cuadernillo ("el siguiente", "estudiada en clase", "luego...")
                s = s
                    .replace(/\b(el|la|los|las)\s+siguientes?\b/gi, '$1')
                    .replace(/\s+estudiad[oa]s?\s+en\s+(la\s+)?clase\b/gi, '')
                    .replace(/,?\s*\b(luego|despu[eé]s|posteriormente)\b.*$/i, '')
                    .replace(/\s+en\s+(el|su)\s+cuaderno\b.*$/i, '')
                    .replace(/\s+/g, ' ')
                    .trim();
                // Tomar únicamente la primera oración/cláusula completa
                const firstSent = s.split(/(?<=[.;])\s+/)[0] || s;
                let out = firstSent.replace(/[.;:,]+$/, '').trim();
                if (out.length > 88) {
                    const cut = out.slice(0, 86);
                    const lastSpace = cut.lastIndexOf(' ');
                    out = (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim();
                }
                // Evitar cortes en preposiciones, artículos o conjunciones colgantes
                out = out.replace(/(?:\s+\b(?:el|la|los|las|un|una|unos|unas|de|del|al|a|en|con|por|para|sobre|seg[uú]n|hacia|y|e|o|u|que|su|sus|mi|mis)\b)+$/gi, '').replace(/[,;:\s]+$/, '').trim();
                return out;
            };
            const list = Array.isArray(rawInstrucciones) ? rawInstrucciones.map(cleanClause).filter(x => x.length >= 12) : (rawInstrucciones ? [cleanClause(rawInstrucciones)].filter(x => x.length >= 12) : []);
            if (list.length) {
                return list[0];
            }
            const cleanTema = String(fallbackTema || '').replace(/^Lección \d+:\s*/i, '').split(/\s*\/\s*Lectura/i)[0].trim();
            if (isProyecto) {
                return cleanTema ? `Avance del proyecto integrador sobre "${cleanTema}"` : 'Avance y entrega del proyecto de unidad';
            }
            return cleanTema ? `Ejercicios de aplicación sobre "${cleanTema}"` : 'Ejercicios prácticos de cierre de lección';
        },

        syncCotejoFromWeeks: function (silent) {
            const d = this.draft;
            if (!d || !Array.isArray(d.weeks)) return;
            const isIng = this._isEnglishSubject(d.asignatura);
            d.ponderacion = this._defaultPonderacion(d.asignatura, d.grado);
            const maxCap = this._getAulaCap();
            const normP = this._normParcial(d.parcial);
            const unidadNum = normP === 'Parcial 2' ? 2 : (normP === 'Parcial 3' ? 3 : (normP === 'Parcial 4' ? 4 : 1));
            const activeCat = this._getCatalogFor(d.asignatura, d.grado);
            const catUnitLecs = (activeCat && Array.isArray(activeCat.lecciones))
                ? activeCat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === unidadNum)
                : [];
            const isChapterMode = isIng && catUnitLecs.length > 0 && catUnitLecs.length < 8;
            const cotejo = [];

            if (isChapterMode) {
                const seen = new Set();
                catUnitLecs.forEach((lec, cIdx) => {
                    const chapNum = Number(lec.chapter || lec.leccion || (cIdx + 1));
                    (Array.isArray(lec.sesiones) ? lec.sesiones : []).forEach(s => {
                        if (!s || !Array.isArray(s.evaluacion_sesion)) return;
                        s.evaluacion_sesion.forEach(ev => {
                            const valNum = this._toPctVal(ev && ev.valor, true);
                            if (!ev || !(valNum > 0)) return;
                            const rubro = String(ev.rubro_iii_ciclo || ev.rubro || '').trim();
                            const isAula = /actividades\s+de\s+aula/i.test(rubro) || (!rubro && ev.momento === 'Sumativa');
                            if (!isAula || this._isExcludedFromSumativas(ev)) return;
                            const key = ev.id || `${chapNum}_${ev.nombre_corto}`;
                            if (seen.has(key)) return;
                            seen.add(key);
                            const nom = String(ev.nombre_corto || ev.producto_evidencia || ev.texto_docente_plan || '').trim();
                            if (nom) {
                                const guia = s && s.guia_docente_autosuficiente;
                                const claveArr = [];
                                if (guia) {
                                    if (guia.modelo_referencia) claveArr.push(guia.modelo_referencia);
                                    if (Array.isArray(guia.respuestas_clave) && guia.respuestas_clave.length) claveArr.push(...guia.respuestas_clave.slice(0, 4));
                                    else if (typeof guia.answer_key === 'string' && guia.answer_key) claveArr.push(guia.answer_key);
                                    else if (Array.isArray(guia.answer_key) && guia.answer_key.length) claveArr.push(...guia.answer_key.slice(0, 4));
                                }
                                cotejo.push({
                                    leccionNum: chapNum,
                                    chapterNum: chapNum,
                                    actividad: nom,
                                    modalidad: ev.modalidad || '',
                                    criteriosDetalle: Array.isArray(ev.criterios_calificacion) ? ev.criterios_calificacion.slice() : [],
                                    consigna: isIng ? (ev.consigna_literal_alumno || ev.consigna_literal_alumno_es || '') : (ev.consigna_literal_alumno_es || ev.consigna_literal_alumno || ''),
                                    claveRespuestas: claveArr.join(' · '),
                                    paginas: ev.seccion_libro || s.paginas || '',
                                    criterios: [false, false, false, false, false, false],
                                    porcentaje: valNum
                                });
                            }
                        });
                    });
                });
            } else {
                const weekLoopCount = Math.max(8, d.weeks.length);
                for (let i = 0; i < weekLoopCount; i++) {
                    const w = d.weeks[i];
                    if (!w) continue;
                    const wRows = (w && Array.isArray(w.rows)) ? w.rows.filter(r => !r.isExamen && !r.isActividadEscolar) : [];
                    const lecTitle = (wRows[0] && wRows[0].leccion) || (w && w.titulo) || '';
                    const sumItems = [];
                    const seen = new Set();

                    // Tomar únicamente actividades sumativas de aula (excluyendo Extra-Aula, Proyecto y Exámenes)
                    const matchedCatLec = catUnitLecs.find(l => lecTitle && l.titulo && lecTitle.toLowerCase().includes(l.titulo.toLowerCase()))
                        || catUnitLecs.find(l => Number(l.leccion) === (i + 1))
                        || (catUnitLecs.length === weekLoopCount ? catUnitLecs[i] : null);
                    const catSesSrc = (wRows.some(r => Array.isArray(r.sesionesData) && r.sesionesData.length))
                        ? null
                        : (matchedCatLec && Array.isArray(matchedCatLec.sesiones) ? matchedCatLec.sesiones : null);
                    if (catSesSrc) {
                        catSesSrc.forEach(s => {
                            if (!s || !Array.isArray(s.evaluacion_sesion)) return;
                            s.evaluacion_sesion.forEach(ev => {
                                const valInt = this._toPctVal(ev && ev.valor, isIng);
                                const rubro = String(ev && (ev.rubro_iii_ciclo || ev.rubro) || '').trim();
                                const isAulaItem = rubro
                                    ? /actividades\s+de\s+aula/i.test(rubro)
                                    : (ev && ev.momento === 'Sumativa');
                                if (!ev || !isAulaItem || !(valInt > 0)) return;
                                if (this._isExcludedFromSumativas(ev)) return;
                                const key = ev.id || ev.nombre_corto;
                                if (seen.has(key)) return;
                                seen.add(key);
                                const nom = String(ev.nombre_corto || ev.producto_evidencia || ev.texto_docente_plan || '').trim();
                                if (nom && !/^¿?qu[eé]\s+aprend[ií]\??$/i.test(nom)) {
                                    sumItems.push({
                                        actividad: nom,
                                        modalidad: ev.modalidad || '',
                                        criteriosDetalle: Array.isArray(ev.criterios_calificacion) ? ev.criterios_calificacion.slice() : [],
                                        consigna: isIng ? (ev.consigna_literal_alumno || ev.consigna_literal_alumno_es || '') : (ev.consigna_literal_alumno_es || ev.consigna_literal_alumno || ''),
                                        paginas: ev.seccion_libro || s.paginas || '',
                                        porcentaje: valInt,
                                        exact: true
                                    });
                                }
                            });
                        });
                    }

                    // Reunir catálogo real de actividades sumativas de la lección (con sus instrucciones)
                    const sumCatalog = [];
                    wRows.forEach(r => {
                        if (r.evaluacionJson && Array.isArray(r.evaluacionJson.sumativa)) {
                            r.evaluacionJson.sumativa.forEach(s => {
                                const sKey = String(s.seccion || '').replace(/\*\*/g, '').toLowerCase().trim();
                                if (sKey && !this._isExcludedFromSumativas(sKey) && !sumCatalog.some(x => x._key === sKey)) {
                                    sumCatalog.push({ ...s, _key: sKey });
                                }
                            });
                        }
                    });
                    const findSumInstr = (secName) => {
                        const clean = String(secName || '').replace(/\*\*/g, '').replace(/\s*\(P[aá]g\.[^)]+\)/i, '').toLowerCase().trim();
                        const exact = sumCatalog.find(s => s._key === clean || clean.includes(s._key) || s._key.includes(clean));
                        return exact ? exact.instrucciones : null;
                    };

                    wRows.forEach(r => {
                        // Esquema v5: extraer directamente actividades con nombre_corto desde sesionesData[].evaluacion_sesion
                        const v5Sum = (Array.isArray(r.sesionesData) ? r.sesionesData : [])
                            .flatMap(s => (s && Array.isArray(s.evaluacion_sesion)) ? s.evaluacion_sesion : [])
                            .filter(ev => {
                                if (!ev || this._isExcludedFromSumativas(ev)) return false;
                                if (!(this._toPctVal(ev.valor, true) > 0)) return false;
                                const rubro = String(ev.rubro_iii_ciclo || ev.rubro || '').trim();
                                if (isIng || /matem[aá]tic|math/i.test(String(d.asignatura || ''))) {
                                    return /actividades\s+de\s+aula/i.test(rubro) || (!rubro && ev.momento === 'Sumativa');
                                }
                                return ev.momento === 'Sumativa' || (/actividades\s+de\s+aula/i.test(rubro) && !/no calificable/i.test(rubro));
                            });
                        if (v5Sum.length) {
                            v5Sum.forEach(ev => {
                                const key = ev.id || ev.nombre_corto;
                                if (seen.has(key)) return;
                                seen.add(key);
                                const nom = String(ev.nombre_corto || ev.producto_evidencia || ev.texto_docente_plan || '').trim();
                                if (nom && !/^¿?qu[eé]\s+aprend[ií]\??$/i.test(nom)) {
                                    sumItems.push({
                                        actividad: nom,
                                        modalidad: ev.modalidad || '',
                                        criteriosDetalle: Array.isArray(ev.criterios_calificacion) ? ev.criterios_calificacion.slice() : [],
                                        consigna: ev.consigna_literal_alumno_es || ev.consigna_literal_alumno || '',
                                        paginas: ev.seccion_libro || '',
                                        porcentaje: this._toPctVal(ev.valor, isIng),
                                        exact: true
                                    });
                                }
                            });
                            return;
                        }
                        const cuadActs = (r.evaluacionCuadratura && Array.isArray(r.evaluacionCuadratura.actividades))
                            ? r.evaluacionCuadratura.actividades.filter(a => a.momento === 'Sumativa' && Number(a.puntaje_individual) > 0 && !this._isExcludedFromSumativas(a))
                            : [];
                        if (cuadActs.length) {
                            cuadActs.forEach(a => {
                                const key = a.id || a.seccion || a.seccion_libro;
                                if (seen.has(key)) return;
                                seen.add(key);
                                const exactTitle = String(a.nombre_actividad_jornalizacion || '').trim();
                                const cleanName = String(a.seccion || a.seccion_libro || '').replace(/\*\*/g, '').trim();
                                const desc = (exactTitle && !/^¿?qu[eé]\s+aprend[ií]\??$/i.test(exactTitle))
                                    ? exactTitle
                                    : this._synthesizeCotejoActivity(a.descripcion || a.actividad || findSumInstr(cleanName), lecTitle, false);
                                if (desc) sumItems.push({ actividad: desc, porcentaje: Math.max(1, Math.round(Number(a.puntaje_individual) || 2)), exact: Boolean(exactTitle) });
                            });
                        } else if (Array.isArray(r.evalLines)) {
                            r.evalLines.filter(l => l.momento === 'Sumativa').forEach(l => {
                                if (Array.isArray(l.detalles) && l.detalles.length) {
                                    l.detalles.forEach(dt => {
                                        if (this._isExcludedFromSumativas(dt.rubro || dt.seccion || dt.accion || '')) return;
                                        const key = `${dt.seccion}_${dt.pagina}`;
                                        if (!seen.has(key)) {
                                            seen.add(key);
                                            const instr = dt.accion || findSumInstr(dt.seccion);
                                            const desc = this._synthesizeCotejoActivity(instr, lecTitle, false);
                                            sumItems.push({ actividad: desc, porcentaje: Math.max(1, Math.round(Number(dt.valor) || (i < 4 ? 3 : 2))) });
                                        }
                                    });
                                }
                            });
                        }
                    });
                    const finalItems = sumItems.length
                        ? sumItems
                        : [{
                            actividad: isIng
                                ? `Chapter ${Math.ceil((i + 1) / 2)} · Practice & Workbook check (${lecTitle.replace(/^Chapter\s+\d+\s*:\s*/i, '').slice(0, 48)})`
                                : this._synthesizeCotejoActivity(findSumInstr('¿Qué aprendí?'), lecTitle, false),
                            porcentaje: isIng ? (i % 2 === 1 ? 3 : 2) : (i < 4 ? 3 : 2)
                        }];
                    const chapNum = isIng ? Math.ceil((i + 1) / 2) : (i + 1);
                    finalItems.forEach(item => {
                        cotejo.push({
                            leccionNum: isIng ? chapNum : (i + 1),
                            chapterNum: isIng ? chapNum : undefined,
                            actividad: item.actividad,
                            modalidad: item.modalidad || '',
                            criteriosDetalle: Array.isArray(item.criteriosDetalle) ? item.criteriosDetalle.slice() : [],
                            consigna: item.consigna || '',
                            paginas: item.paginas || '',
                            criterios: [false, false, false, false, false, false],
                            porcentaje: isIng ? (Math.round((Number(item.porcentaje) || 1) * 100) / 100) : Math.max(1, Math.round(Number(item.porcentaje) || 1))
                        });
                    });
                }
            }
            d.cotejo = this._normalizeSumativasCap(cotejo, maxCap, isIng);
            if (!silent) {
                this.render();
                if (window.UI && UI.toast) UI.toast(`🔄 Actividades sumativas sincronizadas (máx. ${maxCap}%).`, 'success');
            }
        },

        _resolveRowCatalogContext: function (w, r) {
            const d = this.draft || {};
            let libro = '';
            let unidad = w && w.titulo ? w.titulo : '';
            let paginas = r && r.paginasLibro ? `Págs. ${r.paginasLibro}` : '';
            let indicadoresUnidad = [];
            let materiales = (r && Array.isArray(r.materiales)) ? r.materiales : [];
            let evaluacionJson = (r && r.evaluacionJson) || null;
            let evaluacionCuadratura = (r && r.evaluacionCuadratura) || null;
            let capsulasTeoricas = (r && r.capsulasTeoricas) || null;
            let bancoItemesPro = (r && r.bancoItemesPro) || null;
            let bancoExamenParcial = null;
            let ejeTransversalDcnb = (r && r.ejeTransversalDcnb) || null;
            let codigoDcnb = (r && r.codigoDcnb) || '';
            let sesionesData = (r && Array.isArray(r.sesionesData)) ? r.sesionesData : [];
            let expectativas = (r && Array.isArray(r.expectativas)) ? r.expectativas : [];
            let unidadNum = '';
            let leccionNum = '';
            let leccionTitulo = '';

            const cat = this._getCatalogFor(d.asignatura, d.grado);
            if (cat && Array.isArray(cat.lecciones)) {
                bancoExamenParcial = cat.banco_examen_parcial || null;
                const defaultBook = cat.libro || `Guía del Docente · ${d.asignatura} · ${d.grado}`;
                libro = String(defaultBook)
                    .replace(/\s*\([^)]*(?:Secretar[ií]a\s+de\s+Educaci[oó]n|UPNFM)[^)]*\)/gi, '')
                    .trim();
                const lecObj = cat.lecciones.find(l => r && r.leccion && l.titulo && r.leccion.toLowerCase().includes(l.titulo.toLowerCase()));
                if (lecObj) {
                    unidadNum = lecObj.unidad || '';
                    leccionNum = lecObj.leccion || '';
                    leccionTitulo = lecObj.titulo || '';
                    unidad = lecObj.chapter ? `Unidad ${lecObj.unidad}, Chapter ${lecObj.chapter}` : `Unidad ${lecObj.unidad}, Lección ${lecObj.leccion}`;
                    if (!paginas) paginas = lecObj.paginas_libro ? `Págs. ${lecObj.paginas_libro}` : (lecObj.pagina_guia ? `Pág. ${lecObj.pagina_guia}` : '');
                    if (!materiales.length && Array.isArray(lecObj.materiales)) materiales = lecObj.materiales;
                    if (!evaluacionJson && lecObj.evaluacion) evaluacionJson = lecObj.evaluacion;
                    if (!evaluacionCuadratura && lecObj.evaluacion_cuadratura) evaluacionCuadratura = lecObj.evaluacion_cuadratura;
                    if (!capsulasTeoricas && lecObj.capsulas_teoricas) capsulasTeoricas = lecObj.capsulas_teoricas;
                    if (!bancoItemesPro && (lecObj.banco_itemes_pro || lecObj.banco_items || lecObj.banco_itemes)) bancoItemesPro = (lecObj.banco_itemes_pro || lecObj.banco_items || lecObj.banco_itemes);
                    if (!ejeTransversalDcnb && lecObj.eje_transversal_dcnb) ejeTransversalDcnb = lecObj.eje_transversal_dcnb;
                    if (!codigoDcnb && lecObj.codigo_dcnb) codigoDcnb = lecObj.codigo_dcnb;
                    if (!expectativas.length && Array.isArray(lecObj.expectativas_logro)) expectativas = lecObj.expectativas_logro;
                    if (!sesionesData.length && Array.isArray(lecObj.sesiones)) sesionesData = lecObj.sesiones.slice(0, (r && r.horasDia) || 1);
                    const uObj = Array.isArray(cat.unidades) ? cat.unidades.find(u => Number(u.unidad) === Number(lecObj.unidad)) : null;
                    if (uObj && Array.isArray(uObj.indicadores_logro)) indicadoresUnidad = uObj.indicadores_logro;
                }
            }
            return {
                libro, unidad, paginas, indicadoresUnidad, materiales,
                evaluacionJson, evaluacionCuadratura, capsulasTeoricas,
                bancoItemesPro, bancoExamenParcial, ejeTransversalDcnb,
                codigoDcnb, sesionesData, expectativas,
                unidadNum, leccionNum, leccionTitulo
            };
        },

        planFromRow: function (wIdx, rIdx) {
            const d = this.draft;
            const w = d && d.weeks && d.weeks[wIdx];
            const r = w && w.rows && w.rows[rIdx];
            if (!r) return;
            const ctx = this._resolveRowCatalogContext(w, r);
            if (window.Views && Views.Planificacion) {
                Views.Planificacion.prefillFromJornalizacion({
                    fromJornalizacion: true,
                    centro: d.centro,
                    jornada: d.jornada,
                    docente: d.docente,
                    cursoId: d.cursoId,
                    grado: d.grado,
                    seccion: d.seccion,
                    asignatura: d.asignatura,
                    parcial: d.parcial,
                    bloque: r.componentes,
                    tema: r.leccion,
                    estandar: r.estandar,
                    expectativa: r.componentes,
                    evaluacion: r.evaluacion,
                    hc: r.hc,
                    fecha: r.fecha,
                    ...ctx
                });
            }
            if (typeof Router !== 'undefined' && Router.navigate) Router.navigate('planificacion-hn');
        },

        evalFromRow: function (wIdx, rIdx) {
            const d = this.draft;
            const w = d && d.weeks && d.weeks[wIdx];
            const r = w && w.rows && w.rows[rIdx];
            if (!r) return;
            const ctx = this._resolveRowCatalogContext(w, r);
            if (window.Views && Views.Planificacion && typeof Views.Planificacion.prefillEvalFromJornalizacion === 'function') {
                Views.Planificacion.prefillEvalFromJornalizacion({
                    centro: d.centro,
                    docente: d.docente,
                    cursoId: d.cursoId,
                    grado: d.grado,
                    seccion: d.seccion,
                    asignatura: d.asignatura,
                    parcial: d.parcial,
                    tema: r.leccion,
                    estandar: r.estandar,
                    expectativa: r.componentes,
                    evaluacion: r.evaluacion,
                    ...ctx
                });
            }
            if (typeof Router !== 'undefined' && Router.navigate) Router.navigate('evaluacion-hn');
        },

        _getEvaluationSumIssues: function () {
            const d = this.draft || {};
            const isIng = this._isEnglishSubject(d.asignatura);
            const rawP = (d.ponderacion && typeof d.ponderacion === 'object') ? d.ponderacion : this._defaultPonderacion(d.asignatura, d.grado);
            const isLegacyDefault = Number(rawP.extraAula && rawP.extraAula.pct) === 15 && Number(rawP.aula && rawP.aula.pct) === 20;
            const p = isLegacyDefault ? this._defaultPonderacion(d.asignatura, d.grado) : rawP;
            if (isLegacyDefault && d) d.ponderacion = p;
            const maxCap = Math.max(1, Math.round(Number(p.aula && p.aula.pct) || 25));
            const ponderacionTotal = Math.round(Object.values(p).reduce((acc, item) => acc + Math.max(0, Number(item && item.pct) || 0), 0) * 100) / 100;
            const rawCotejo = (d.cotejo || []).reduce((acc, row) => acc + Math.max(0, Number(row && row.porcentaje) || 0), 0);
            const cotejoTotal = isIng ? (Math.round(rawCotejo * 100) / 100) : Math.round(rawCotejo);
            const otrosTotal = ['extraAula', 'actitudes', 'expresiones', 'examenes']
                .reduce((acc, k) => acc + Math.max(0, Number(p[k] && p[k].pct) || 0), 0);
            const effectiveTotal = Math.round(Math.max(ponderacionTotal, cotejoTotal + otrosTotal) * 100) / 100;
            return {
                exceeds: effectiveTotal > 100.01 || ponderacionTotal > 100.01 || cotejoTotal > (maxCap + 0.01),
                ponderacionTotal,
                cotejoTotal,
                maxCap,
                effectiveTotal
            };
        },

        saveCurrent: function (silent, forceSave) {
            const d = this.draft;
            if (!d) return;
            if (!silent && !forceSave) {
                const check = this._getEvaluationSumIssues();
                if (check.exceeds) {
                    const body = `
                        <div style="display:grid;gap:10px;font-size:13px;line-height:1.45;color:#334155;">
                            <div style="display:flex;align-items:center;gap:9px;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:10px 12px;color:#b91c1c;font-weight:800;">
                                <span style="font-size:18px;line-height:1;">⚠</span>
                                <span>La suma de evaluación supera el límite oficial</span>
                            </div>
                            <div>
                                Las actividades de evaluación del parcial suman <strong>${check.effectiveTotal}%</strong> (el máximo oficial SEDUC es <strong>100%</strong>, con tope de <strong>${check.maxCap}%</strong> en Actividades Sumativas de Aula, actualmente en <strong>${check.cotejoTotal}%</strong>).
                            </div>
                            <div style="font-size:12px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;">
                                Puedes revisar los porcentajes en la pestaña Evaluación antes de guardar, o confirmar el guardado tal como está.
                            </div>
                        </div>
                    `;
                    const footer = `
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;">
                            <button type="button" class="jn-btn-s" style="justify-content:center;" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Jornalizacion.setTab('evaluacion');">Revisar</button>
                            <button type="button" class="jn-btn-p" style="justify-content:center;background:#dc2626 !important;" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Jornalizacion.saveCurrent(false, true);">Guardar igual</button>
                        </div>
                    `;
                    if (window.UI && typeof UI.modal === 'function') {
                        UI.modal('Advertencia de ponderación', body, footer, { dialog: true, maxWidth: '390px', bodyPadding: '14px 16px' });
                        return;
                    }
                    if (!window.confirm(`La suma de actividades de evaluación alcanza ${check.effectiveTotal}% (supera 100%). ¿Deseas guardar de todas formas?`)) {
                        return;
                    }
                }
            }
            const list = this._loadHistory();
            const copy = JSON.parse(JSON.stringify(d));
            copy.updatedAt = new Date().toISOString();
            const idx = list.findIndex(x => x.id === copy.id);
            if (idx >= 0) list[idx] = copy; else list.unshift(copy);
            this._saveHistory(list);
            if (!silent) {
                this.closeGenModal();
                const wkCount = Array.isArray(d.weeks) ? d.weeks.length : 0;
                const det = [d.asignatura, d.grado, d.parcial].filter(Boolean).join(' · ');
                if (window.UI && UI.toast) UI.toast(`✅ Guardada: ${det || 'Jornalización'} (${wkCount} semanas) en Historial.`, 'success');
                this.render();
            }
        },

        toggleHistory: function () {
            this.viewMode = this.viewMode === 'history' ? 'editor' : 'history';
            if (this.viewMode === 'history') {
                this._histFilter = this._histFilter || 'Todas';
                this._histCentro = this._histCentro || 'Todos';
                this._histParcial = this._histParcial || 'Todos';
                this._histSearchOpen = false;
                this._histQuery = '';
            }
            this.render();
        },
        setHistFilter: function (asig) {
            this._histFilter = asig || 'Todas';
            this.render();
        },
        setHistCentro: function (centro) {
            this._histCentro = centro || 'Todos';
            this.render();
        },
        setHistParcial: function (parcial) {
            this._histParcial = parcial || 'Todos';
            this.render();
        },
        resetHistFilters: function () {
            this._histFilter = 'Todas';
            this._histCentro = 'Todos';
            this._histParcial = 'Todos';
            this._histQuery = '';
            this.render();
        },
        toggleHistSearch: function () {
            this._histSearchOpen = !this._histSearchOpen;
            if (!this._histSearchOpen) this._histQuery = '';
            this.render();
        },
        setHistQuery: function (val) {
            this._histQuery = String(val || '');
            this.render();
        },
        loadFromHistory: function (id) {
            const found = this._loadHistory().find(x => x.id === id);
            if (!found) return;
            this.draft = JSON.parse(JSON.stringify(found));
            if (Array.isArray(this.draft.weeks) && this.draft.weeks.length > 0) {
                this.openPreview();
            } else {
                this.viewMode = 'editor';
                this.render();
            }
        },
        deleteFromHistory: function (id) {
            this._saveHistory(this._loadHistory().filter(x => x.id !== id));
            this.render();
        },

        _normParcialNum: function (p) {
            const s = String(p || '').toLowerCase();
            if (/\b(iv|4|cuarto)\b/.test(s)) return '4';
            if (/\b(iii|3|tercer|tercero)\b/.test(s)) return '3';
            if (/\b(ii|2|segundo)\b/.test(s)) return '2';
            if (/\b(i|1|primer|primero)\b/.test(s)) return '1';
            return s.trim();
        },

        _renderHistory: function (hist) {
            const curFilter = this._histFilter || 'Todas';
            const curCentro = this._histCentro || 'Todos';
            const curParcial = this._histParcial || 'Todos';
            const q = String(this._histQuery || '').trim().toLowerCase();
            const baseSubjects = ['Todas', 'Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Inglés', 'Educación Cívica', 'Educación Artística', 'Educación Física', 'Tecnología'];
            const extraSubjects = (hist || []).map(h => String(h.asignatura || '').trim()).filter(Boolean);
            const pills = Array.from(new Set([...baseSubjects, ...extraSubjects]));

            const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

            // Opciones dinámicas de Centro Educativo (desde Store + Historial)
            const centroMap = new Map();
            const addCentro = (nm) => {
                const s = String(nm || '').trim();
                if (!s) return;
                const k = norm(s);
                if (!centroMap.has(k)) centroMap.set(k, s);
            };
            const sd = (window.Store && Store.data) ? Store.data : {};
            if (Array.isArray(sd.centrosEducativos)) sd.centrosEducativos.forEach(x => addCentro(typeof x === 'string' ? x : (x && x.nombre)));
            if (Array.isArray(sd.cursos)) sd.cursos.forEach(c => addCentro(c && c.centroEducativo));
            (hist || []).forEach(h => addCentro(h && h.centro));
            const centroOptions = Array.from(centroMap.values());

            const parcialOptions = [
                { val: 'Todos', label: 'Todos los parciales' },
                { val: '1', label: 'I Parcial' },
                { val: '2', label: 'II Parcial' },
                { val: '3', label: 'III Parcial' },
                { val: '4', label: 'IV Parcial' }
            ];

            const filtered = (hist || []).filter(h => {
                if (curFilter !== 'Todas' && norm(h.asignatura) !== norm(curFilter)) return false;
                if (curCentro !== 'Todos' && norm(h.centro) !== norm(curCentro)) return false;
                if (curParcial !== 'Todos' && this._normParcialNum(h.parcial) !== curParcial) return false;
                if (q) {
                    const hay = norm(`${h.asignatura || ''} ${h.grado || ''} ${h.parcial || ''} ${h.centro || ''}`);
                    if (!hay.includes(norm(q))) return false;
                }
                return true;
            });

            const hasActiveFilters = curFilter !== 'Todas' || curCentro !== 'Todos' || curParcial !== 'Todos' || Boolean(q);

            const filterBar = `
                <div class="jn-hist-bar" style="margin-bottom:8px;">
                    <div class="jn-hist-pills">
                        ${pills.map(sub => {
                            const escSub = sub.replace(/'/g, "\\'");
                            return `<button type="button" class="jn-hist-pill ${curFilter === sub ? 'active' : ''}" onclick="Views.Jornalizacion.setHistFilter('${escSub}')">${this._esc(sub)}</button>`;
                        }).join('')}
                    </div>
                    <button type="button" class="jn-hist-search-btn" onclick="Views.Jornalizacion.toggleHistSearch()" title="Buscar en historial" aria-label="Buscar en historial">
                        <i data-lucide="search" style="width:16px;height:16px;"></i>
                    </button>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px;">
                    <select class="jn-inp" style="padding:8px 10px;font-size:12.5px;font-weight:700;border-radius:12px;" onchange="Views.Jornalizacion.setHistCentro(this.value)" aria-label="Filtrar por centro educativo">
                        <option value="Todos" ${curCentro === 'Todos' ? 'selected' : ''}>Todos los centros</option>
                        ${centroOptions.map(c => `<option value="${this._esc(c)}" ${norm(curCentro) === norm(c) ? 'selected' : ''}>${this._esc(c)}</option>`).join('')}
                    </select>
                    <select class="jn-inp" style="padding:8px 10px;font-size:12.5px;font-weight:700;border-radius:12px;" onchange="Views.Jornalizacion.setHistParcial(this.value)" aria-label="Filtrar por parcial">
                        ${parcialOptions.map(p => `<option value="${p.val}" ${curParcial === p.val ? 'selected' : ''}>${p.label}</option>`).join('')}
                    </select>
                </div>
                ${this._histSearchOpen ? `
                    <div style="margin-bottom:10px;">
                        <input type="search" class="jn-inp" placeholder="Buscar por asignatura, grado, parcial o centro..." value="${this._esc(this._histQuery || '')}" oninput="Views.Jornalizacion.setHistQuery(this.value)" autofocus>
                    </div>
                ` : ''}
                ${(hist || []).length > 0 ? `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;font-size:12px;color:#64748b;padding:0 2px;">
                        <span>Mostrando <strong style="color:#0f172a;">${filtered.length}</strong> de ${(hist || []).length} jornalización(es)</span>
                        ${hasActiveFilters ? `<button type="button" onclick="Views.Jornalizacion.resetHistFilters()" style="border:none;background:none;color:#0b4fa3;font-size:12px;font-weight:700;cursor:pointer;padding:0;">Limpiar filtros</button>` : ''}
                    </div>
                ` : ''}
            `;

            if (!filtered.length) {
                return `
                    ${filterBar}
                    <div class="jn-hist-empty">
                        <div class="jn-hist-empty-ico">
                            <i data-lucide="history" style="width:30px;height:30px;"></i>
                        </div>
                        <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:6px;">${hasActiveFilters ? 'Sin jornalizaciones con estos filtros' : 'Tu historial está vacío'}</div>
                        <div style="font-size:13px;color:#64748b;max-width:280px;line-height:1.45;">${hasActiveFilters ? 'Prueba cambiando el centro educativo, parcial o asignatura seleccionada.' : 'Las jornalizaciones que generes aparecerán aquí.'}</div>
                        ${hasActiveFilters
                            ? `<button type="button" class="jn-hist-cta" onclick="Views.Jornalizacion.resetHistFilters()">Ver todas</button>`
                            : `<button type="button" class="jn-hist-cta" onclick="Views.Jornalizacion.toggleHistory()">Generar Jornalización</button>`}
                    </div>
                `;
            }

            // Agrupar visualmente por Centro Educativo si hay más de un centro en los resultados
            const groups = new Map();
            filtered.forEach(h => {
                const cName = String(h.centro || 'Centro Educativo').trim();
                if (!groups.has(cName)) groups.set(cName, []);
                groups.get(cName).push(h);
            });
            const showGroupHeaders = groups.size > 1;

            const renderItemCard = (h) => `
                <div class="jn-card" style="margin-bottom:0;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                    <div style="min-width:0;flex:1;cursor:pointer;" onclick="Views.Jornalizacion.loadFromHistory('${h.id}')">
                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap;">
                            <span style="font-size:11px;font-weight:700;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;padding:2px 8px;border-radius:999px;">${this._esc(h.asignatura || 'Asignatura')}</span>
                            <span style="font-size:11px;font-weight:700;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;padding:2px 8px;border-radius:999px;">${this._esc(h.parcial || 'Parcial')}</span>
                        </div>
                        <div style="font-weight:800;color:#0f172a;font-size:13.5px;line-height:1.25;">${this._esc(h.grado || 'Grado')}${!showGroupHeaders ? ` · ${this._esc(h.centro || 'Centro Educativo')}` : ''}</div>
                        <div style="font-size:11.5px;color:#64748b;margin-top:2px;">${(h.weeks || []).length} semanas${h.updatedAt ? ` · ${new Date(h.updatedAt).toLocaleDateString()}` : ''}</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-shrink:0;align-items:center;">
                        <button type="button" class="jn-btn-s" onclick="Views.Jornalizacion.loadFromHistory('${h.id}')">Abrir</button>
                        <button type="button" class="jn-btn-s" style="color:#dc2626 !important;background:#fef2f2 !important;border-color:#fecaca !important;width:34px;height:34px;padding:0;display:inline-flex;align-items:center;justify-content:center;" onclick="Views.Jornalizacion.deleteFromHistory('${h.id}')" title="Eliminar" aria-label="Eliminar">
                            <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
                        </button>
                    </div>
                </div>
            `;

            const listHtml = Array.from(groups.entries()).map(([cName, items]) => `
                ${showGroupHeaders ? `<div style="font-size:12px;font-weight:800;color:#475569;margin:10px 2px 6px;display:flex;align-items:center;justify-content:space-between;"><span>${this._esc(cName)}</span><span style="font-weight:600;color:#94a3b8;">${items.length}</span></div>` : ''}
                <div style="display:grid;gap:9px;margin-bottom:10px;">
                    ${items.map(renderItemCard).join('')}
                </div>
            `).join('');

            return `
                ${filterBar}
                <div style="margin-bottom:14px;">
                    ${listHtml}
                </div>
                <div style="text-align:center;">
                    <button type="button" class="jn-hist-cta" style="margin-top:4px;" onclick="Views.Jornalizacion.toggleHistory()">Generar Jornalización</button>
                </div>
            `;
        },

        _renderEvalLineBody: function (l) {
            if (l && Array.isArray(l.detalles) && l.detalles.length) {
                return `<div style="margin-bottom:3px;"><strong style="color:#0b4fa3;">${this._esc(l.momento)}:</strong></div>` +
                    `<ul style="margin:2px 0 0 15px;padding:0;display:grid;gap:5px;">${l.detalles.map(dt => {
                        if (dt.evidencia || dt.rubro) {
                            return `<li style="line-height:1.4;">`
                                + `<div><strong style="color:#0f172a;">Actividad:</strong> ${this._esc(dt.seccion)}${dt.pagina ? ` <span style="color:#64748b;">(Pág. ${this._esc(dt.pagina)})</span>` : ''}</div>`
                                + (dt.evidencia ? `<div style="font-size:0.95em;color:#334155;"><strong style="color:#0e7490;">Evidencia:</strong> ${this._esc(dt.evidencia)}</div>` : '')
                                + (dt.rubro ? `<div style="font-size:0.92em;color:#475569;"><strong style="color:#475569;">Rubro:</strong> ${this._esc(dt.rubro)}</div>` : '')
                                + `</li>`;
                        }
                        return `<li><strong style="color:#0f172a;">${this._esc(dt.seccion)}${dt.pagina ? ` (Pág. ${this._esc(dt.pagina)})` : ''}:</strong> ${this._esc(dt.accion || '')}</li>`;
                    }).join('')}</ul>`;
            }
            return `<div><strong style="color:#0b4fa3;">${this._esc(l.momento)}:</strong> ${this._esc(l.texto)}</div>`;
        },

        _formatEvalLinesHtml: function (r, omitInlineVal) {
            const lines = (r && Array.isArray(r.evalLines) && r.evalLines.length) ? r.evalLines : null;
            if (!lines) {
                const raw = String((r && r.evaluacion) || '').trim();
                if (!raw) return '';
                return raw.split(/\r?\n+/).map(ln => {
                    const m = ln.match(/^(Diagnóstica|Formativa|Sumativa)\s*:\s*(.+)$/i);
                    return m
                        ? `<div style="margin-bottom:3px;"><strong style="color:#0b4fa3;">${this._esc(m[1])}:</strong> ${this._esc(m[2])}</div>`
                        : `<div style="margin-bottom:3px;">${this._esc(ln)}</div>`;
                }).join('');
            }
            return `<div style="display:grid;gap:6px;">${lines.map(l => `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;${!omitInlineVal ? 'padding-bottom:5px;border-bottom:1px dashed #e2e8f0;' : ''}">
                    <div style="flex:1;">${this._renderEvalLineBody(l)}</div>
                    ${!omitInlineVal ? `<span style="flex-shrink:0;font-weight:800;font-size:11.5px;color:${l.valor && l.valor !== '—' ? '#166534' : '#94a3b8'};background:${l.valor && l.valor !== '—' ? '#dcfce7' : 'transparent'};padding:${l.valor && l.valor !== '—' ? '1px 7px' : '0'};border-radius:999px;">${this._esc(l.valor || '—')}</span>` : ''}
                </div>
            `).join('')}</div>`;
        },

        _formatEvalTableCellHtml: function (r) {
            const lines = (r && Array.isArray(r.evalLines) && r.evalLines.length) ? r.evalLines : null;
            if (!lines) {
                return `<table style="width:100%;border-collapse:collapse;margin:0;"><tr><td style="border:none;padding:6px;">${this._formatEvalLinesHtml(r, true)}</td><td style="border:none;border-left:1px solid #cbd5e1;width:64px;text-align:center;font-weight:800;color:#166534;padding:6px;">${this._esc((r && r.valor) || '—')}</td></tr></table>`;
            }
            return `<table style="width:100%;border-collapse:collapse;margin:0;">${lines.map((l, i) => `
                <tr>
                    <td style="border:none;${i > 0 ? 'border-top:1px solid #cbd5e1;' : ''}padding:6px;line-height:1.4;">${this._renderEvalLineBody(l)}</td>
                    <td style="border:none;border-left:1px solid #cbd5e1;${i > 0 ? 'border-top:1px solid #cbd5e1;' : ''}width:64px;text-align:center;vertical-align:middle;font-weight:800;color:${l.valor && l.valor !== '—' ? '#166534' : '#94a3b8'};padding:6px;white-space:nowrap;">${this._esc(l.valor || '—')}</td>
                </tr>
            `).join('')}</table>`;
        },

        _formatEvalValoresHtml: function (r) {
            const lines = (r && Array.isArray(r.evalLines) && r.evalLines.length) ? r.evalLines : null;
            if (!lines) return this._esc((r && r.valor) || '—');
            return `<div style="display:grid;gap:5px;">${lines.map(l => `<div style="font-weight:800;color:${l.valor && l.valor !== '—' ? '#166534' : '#94a3b8'};">${this._esc(l.valor || '—')}</div>`).join('')}</div>`;
        },

        _toTitleCase: function (s) {
            return String(s || '').trim().toLowerCase().replace(/(^|\s|[-(])([a-záéíóúñü])/gi, (m, p1, p2) => p1 + p2.toUpperCase());
        },

        _formatGradoLargo: function (raw) {
            const s = String(raw || '').trim();
            if (/^1(ro|er|°|º)?(\s|$)/i.test(s)) return 'Primer Grado';
            if (/^2(do|°|º)?(\s|$)/i.test(s)) return 'Segundo Grado';
            if (/^3(ro|er|°|º)?(\s|$)/i.test(s)) return 'Tercer Grado';
            if (/^4(to|°|º)?(\s|$)/i.test(s)) return 'Cuarto Grado';
            if (/^5(to|°|º)?(\s|$)/i.test(s)) return 'Quinto Grado';
            if (/^6(to|°|º)?(\s|$)/i.test(s)) return 'Sexto Grado';
            if (/^7(mo|°|º)?(\s|$)/i.test(s)) return 'Séptimo Grado';
            if (/^8(vo|°|º)?(\s|$)/i.test(s)) return 'Octavo Grado';
            if (/^9(no|°|º)?(\s|$)/i.test(s)) return 'Noveno Grado';
            return this._toTitleCase(s);
        },

        _getCentroLugar: function (nombreCentro) {
            try {
                const sd = this._getStoreSnapshot();
                const list = Array.isArray(sd.centrosEducativos) ? sd.centrosEducativos : [];
                const found = list.find(ct => ct && typeof ct === 'object' && String(ct.nombre || ct.centroEducativo || '').trim().toLowerCase() === String(nombreCentro || '').trim().toLowerCase()) || list[0] || null;
                const ca = sd.configAcademica || sd.config || {};
                const cr = this._getCoursesList().find(c => c && String(c.id) === String(this.draft && this.draft.cursoId)) || this._getCoursesList()[0] || {};
                const comunidad = (found && (found.comunidad || found.aldea || found.lugar || found.ubicacion)) || cr.comunidad || ca.comunidad || ca.lugar || '';
                const municipio = (found && found.municipio) || cr.municipio || ca.municipio || '';
                const departamento = (found && found.departamento) || cr.departamento || ca.departamento || '';
                const parts = [comunidad, municipio, departamento].map(x => String(x || '').trim()).filter(Boolean);
                const uniq = Array.from(new Set(parts.map(p => this._toTitleCase(p))));
                return uniq.join(', ');
            } catch (_) { return ''; }
        },

        _expandHcTokens: function (hcRaw) {
            const s = String(hcRaw || '').trim();
            const m = s.match(/^([\d,\s]+)\/(\d+)$/);
            if (!m) return [s];
            const nums = m[1].split(',').map(x => x.trim()).filter(Boolean);
            return nums.length ? nums.map(n => `${n}/${m[2]}`) : [s];
        },

        _getDayExpectativasList: function (r) {
            if (!r) return [];
            const fromSes = Array.isArray(r.sesionesData) ? r.sesionesData.map(s => s && s.expectativa_logro).filter(Boolean) : [];
            if (fromSes.length) return fromSes;
            if (Array.isArray(r.expectativas) && r.expectativas.length) return r.expectativas.slice(0, r.horasDia || 1);
            return [];
        },

        _buildTableSubRows: function (r) {
            if (r && Array.isArray(r.subRowsData) && r.subRowsData.length) {
                return r.subRowsData.map(sr => ({
                    hc: sr.hc,
                    estandar: sr.estandar || '',
                    expectativa: sr.expectativa || '',
                    componente: sr.componente || '',
                    evalHtml: Array.isArray(sr.evalLines) && sr.evalLines.length
                        ? sr.evalLines.map(ev => this._renderEvalLineBody(ev)).join('<div style="height:6px;"></div>')
                        : '—',
                    valor: sr.valor || '—',
                    observacion: sr.observacion || ''
                }));
            }
            const compBlocks = String((r && r.componentes) || '').split(/\r?\n+/).map(s => s.trim()).filter(Boolean);
            const rawStds = String((r && r.estandar) || '').split(/\r?\n+/).map(s => s.replace(/^\d+[\.\)\-]\s*/, '').trim()).filter(Boolean);
            const exps = this._getDayExpectativasList(r);
            const evalLines = (r && Array.isArray(r.evalLines) && r.evalLines.length) ? r.evalLines : [];
            const obsParts = String((r && r.observaciones) || '').split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
            const hcTokens = this._expandHcTokens(r && r.hc);
            const count = Math.max(1, compBlocks.length, evalLines.length, hcTokens.length);
            const subs = [];
            const bMap = (r && r.blockedHours && typeof r.blockedHours === 'object') ? r.blockedHours : {};
            let activeEvalCursor = 0;
            for (let i = 0; i < count; i++) {
                const hc = hcTokens[i] || hcTokens[hcTokens.length - 1] || '';
                if (bMap[i]) {
                    subs.push({
                        hc,
                        estandar: '—',
                        expectativa: '—',
                        componente: `Sin asignación de contenidos (${bMap[i]})`,
                        evalHtml: '—',
                        valor: '—',
                        observacion: `${bMap[i]}. ${this._getReadecuacionNota()}`
                    });
                    continue;
                }
                const std = rawStds[i] || rawStds[rawStds.length - 1] || '';
                const expectativa = exps[activeEvalCursor] || exps[exps.length - 1] || '';
                const comp = compBlocks[i] || (i === 0 ? (r.componentes || '') : '');
                const ev = evalLines[activeEvalCursor] || null;
                activeEvalCursor++;
                const evalHtml = ev ? this._renderEvalLineBody(ev) : (i === 0 ? this._formatEvalLinesHtml(r, true) : '');
                const valor = ev ? (ev.valor || '—') : (i === 0 ? ((r && r.valor) || '—') : '—');
                const obs = obsParts[i] || (i === 0 ? (r.observaciones || '') : '');
                subs.push({ hc, estandar: std, expectativa, componente: comp, evalHtml, valor, observacion: obs });
            }
            return subs;
        },

        _buildExportBodyHtml: function () {
            const d = this.draft;
            const isIng = this._isEnglishSubject(d.asignatura);
            const p = this._defaultPonderacion(d.asignatura, d.grado);
            const maxCap = Math.max(1, Math.round(Number(p.aula && p.aula.pct) || 25));
            const rawCentro = String(d.centro || '').trim();
            const centroLimpio = rawCentro.replace(/^(?:C\.?E\.?B\.?G?\.?\s+|Centro\s+de\s+Educaci[oó]n\s+B[aá]sica\s+(?:Gubernamental\s+)?)/i, '').trim();
            const centroTitulo = `CENTRO DE EDUCACIÓN BÁSICA ${(centroLimpio || rawCentro).toUpperCase()}`.trim();
            const lugarTxt = d.lugarCentro ? this._toTitleCase(d.lugarCentro) : this._getCentroLugar(rawCentro);
            const asigUpper = String(d.asignatura || 'ASIGNATURA').toUpperCase();
            const parcialRomano = this._normParcial(d.parcial).replace('Parcial 1', 'I Parcial').replace('Parcial 2', 'II Parcial').replace('Parcial 3', 'III Parcial').replace('Parcial 4', 'IV Parcial');
            const gradoLargo = this._formatGradoLargo(d.grado || '');
            return `
                <div style="text-align:center;margin-bottom:14px;border-bottom:2px solid #0b4fa3;padding-bottom:10px;">
                    <div style="font-size:15px;font-weight:bold;color:#0f172a;margin:0 0 2px;">${this._esc(centroTitulo)}</div>
                    ${lugarTxt ? `<div style="font-size:12px;font-weight:bold;color:#334155;margin:0 0 6px;">${this._esc(lugarTxt)}</div>` : ''}
                    <div style="font-size:14px;font-weight:bold;color:#0b4fa3;margin:0 0 4px;">JORNALIZACIÓN DE ${this._esc(asigUpper)}</div>
                    <div style="font-size:12.5px;font-weight:bold;color:#0f172a;margin:0 0 4px;">${this._esc(parcialRomano)}, ${this._esc(gradoLargo)}${d.seccion ? ' · Sección ' + this._esc(d.seccion) : ''}</div>
                    <div style="font-size:11.5px;color:#334155;margin:0;"><strong>Docente:</strong> ${this._esc(d.docente || '—')}</div>
                </div>
                ${(d.weeks || []).filter(w => Number(w.semana) !== 9).map((w, wPos) => {
                    const rows = w.rows || [];
                    const firstLec = (rows.find(x => !x.isExamen) || rows[0] || {}).leccion || w.titulo || '';
                    const parts = String(firstLec).split(/\s*\/\s*(?=Lectura\s*:)/i);
                    const lecTitle = parts[0].trim();
                    const lecturaTxt = parts[1] ? parts[1].replace(/^Lectura\s*:\s*/i, '').trim() : '';
                    return `
                        ${wPos > 0 ? `<div class="jn-page-break" style="page-break-before:always;break-before:page;margin:18px 0 12px;border-top:2px dashed #94a3b8;text-align:center;position:relative;"><span style="position:relative;top:-9px;background:#ffffff;padding:0 10px;font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Salto de página</span></div>` : ''}
                        <div style="margin:10px 0 6px;padding:7px 10px;background:#f0f9ff;border-left:4px solid #0b4fa3;break-after:avoid;page-break-after:avoid;">
                            <div style="font-size:12.5px;font-weight:bold;color:#0b4fa3;">${this._esc(lecTitle)}</div>
                            ${lecturaTxt ? `<div style="font-size:11.5px;color:#334155;margin-top:2px;"><strong>Lectura:</strong> ${this._esc(lecturaTxt)}</div>` : ''}
                        </div>
                        <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;margin:6px 0 14px;font-size:10.5px;">
                            <thead style="display:table-header-group;">
                            <tr style="background:#e0f2fe;color:#0b4fa3;">
                                <th style="width:1%;white-space:nowrap;">DÍA</th>
                                <th style="width:1%;white-space:nowrap;">FECHA</th>
                                <th style="width:1%;white-space:nowrap;text-align:center;">H/C</th>
                                <th style="width:19%;">ESTÁNDAR</th>
                                <th style="width:17%;">EXPECTATIVAS DE LOGRO</th>
                                <th style="width:19%;">COMPONENTES Y CONTENIDOS</th>
                                <th style="width:25%;">ACTIVIDADES DE EVALUACIÓN</th>
                                <th style="width:1%;white-space:nowrap;text-align:center;">VALOR</th>
                                <th style="width:13%;">OBSERVACIONES</th>
                            </tr>
                            </thead>
                            <tbody>
                            ${rows.map(r => {
                                const subs = this._buildTableSubRows(r);
                                const span = subs.length;
                                return subs.map((sub, sIdx) => `
                                    <tr style="break-inside:avoid;page-break-inside:avoid;">
                                        ${sIdx === 0 ? `<td rowspan="${span}" style="vertical-align:middle;white-space:nowrap;padding:5px 4px;"><strong>${this._esc(r.dia)}</strong></td>` : ''}
                                        ${sIdx === 0 ? `<td rowspan="${span}" style="white-space:nowrap;vertical-align:middle;padding:5px 4px;">${this._esc(this._formatFechaCorta(r.fecha))}</td>` : ''}
                                        <td style="text-align:center;font-weight:bold;vertical-align:middle;white-space:nowrap;padding:5px 4px;">${this._esc(sub.hc)}</td>
                                        <td>${this._formatEstandaresHtml(sub.estandar)}</td>
                                        <td>${this._esc(sub.expectativa)}</td>
                                        <td>${this._formatComponentesHtml(sub.componente)}</td>
                                        <td>${sub.evalHtml}</td>
                                        <td style="text-align:center;vertical-align:middle;font-weight:bold;white-space:nowrap;padding:5px 4px;color:${sub.valor && sub.valor !== '—' ? '#166534' : '#64748b'};">${this._esc(sub.valor || '—')}</td>
                                        <td>${this._formatObservacionesHtml(sub.observacion)}</td>
                                    </tr>
                                `).join('');
                            }).join('')}
                            </tbody>
                        </table>
                    `;
                }).join('')}
                <div class="jn-page-break" style="page-break-before:always;break-before:page;margin:18px 0 12px;border-top:2px dashed #94a3b8;text-align:center;position:relative;"><span style="position:relative;top:-9px;background:#ffffff;padding:0 10px;font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Salto de página</span></div>
                ${(() => {
                    const examRows = [];
                    (d.weeks || []).forEach(w => {
                        (w.rows || []).forEach(r => {
                            if (r && r.isExamen) examRows.push(r);
                        });
                    });
                    if (!examRows.length) return '';
                    // Calcular último día hábil del parcial para la entrega de Proyecto (10%)
                    const pRangeEx = this._getParcialDateRange();
                    let proyFecha = (pRangeEx && pRangeEx.end) || (examRows[examRows.length - 1] && examRows[examRows.length - 1].fecha) || '';
                    let proyDia = 'Cierre del parcial';
                    if (proyFecha) {
                        const dtP = new Date(proyFecha + 'T12:00:00');
                        while (dtP.getDay() === 0 || dtP.getDay() === 6) dtP.setDate(dtP.getDate() - 1);
                        proyFecha = dtP.toISOString().slice(0, 10);
                        const dObjP = DIAS_SEMANA.find(x => x.idx === dtP.getDay());
                        if (dObjP) proyDia = dObjP.nombre;
                    }
                    const proyPct = d.pctProyecto != null ? Math.max(1, Math.round(Number(d.pctProyecto))) : 10;
                    const examSummaryRows = examRows.concat([{
                        hc: 'Proyecto',
                        dia: proyDia,
                        fecha: proyFecha,
                        componentes: isIng
                            ? 'Entrega final de «Project Showcase» (Chapters 1–4 · último día hábil del parcial)'
                            : 'Entrega final de «Mi aporte al proyecto» (Lecciones 1–8 · último día hábil del parcial)',
                        valor: `${proyPct}%`
                    }]);
                    return `
                        <h3 style="color:#0b4fa3;margin-top:16px;">RESUMEN DE EXÁMENES DEL PARCIAL</h3>
                        <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;margin:6px 0 14px;font-size:11px;">
                            <tr style="background:#e0f2fe;color:#0b4fa3;">
                                <th style="width:14%;white-space:nowrap;">Evaluación</th>
                                <th style="width:14%;white-space:nowrap;">Día</th>
                                <th style="width:14%;white-space:nowrap;">Fecha</th>
                                <th>Contenidos Evaluados</th>
                                <th style="width:90px;text-align:center;">Valor</th>
                            </tr>
                            ${examSummaryRows.map(ex => `
                                <tr>
                                    <td style="font-weight:bold;white-space:nowrap;">${this._esc(ex.hc || 'Examen')}</td>
                                    <td style="white-space:nowrap;">${this._esc(ex.dia || '—')}</td>
                                    <td style="white-space:nowrap;">${this._esc(this._formatFechaCorta(ex.fecha) || '—')}</td>
                                    <td>${this._esc(ex.componentes || ex.evaluacion || '—')}</td>
                                    <td style="text-align:center;font-weight:bold;color:#166534;">${this._esc(ex.valor || '—')}</td>
                                </tr>
                            `).join('')}
                        </table>
                    `;
                })()}
                <h3 style="color:#0b4fa3;margin-top:16px;">CUADRO RESUMEN DE SISTEMA DE EVALUACIÓN (${this._getPonderacionTotal()}%)</h3>
                <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;margin:6px 0 14px;font-size:11px;">
                    <tr style="background:#e0f2fe;color:#0b4fa3;"><th>Rubro</th><th style="width:90px;text-align:center;">Porcentaje</th></tr>
                    ${Object.values(p).map(x => `<tr><td>${this._esc(x.label)}</td><td style="text-align:center;font-weight:bold;">${x.pct}%</td></tr>`).join('')}
                </table>
                <h3 style="color:#0b4fa3;margin-top:16px;">${isIng ? 'CLASSROOM EVALUATION ACTIVITIES' : 'ACTIVIDADES SUMATIVAS'} · ${this._esc(this._getUnidadHeaderLabel().toUpperCase())}</h3>
                <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;margin:6px 0 18px;font-size:10.5px;">
                    <tr style="background:#e0f2fe;color:#0b4fa3;"><th>${isIng ? 'Chapter' : 'Lección'}</th><th>${isIng ? 'Classroom Activity' : 'Actividad Sumativa'}</th><th style="text-align:center;white-space:nowrap;">Valor (%)</th>${CRITERIOS_COTEJO.map(c => `<th style="text-align:center;">${c}</th>`).join('')}</tr>
                    ${(() => {
                        const list = this._normalizeSumativasCap(d.cotejo || [], maxCap, isIng);
                        return list.map((c, idx) => {
                            const gCur = isIng ? (c.chapterNum || c.leccionNum) : c.leccionNum;
                            const gPrev = idx > 0 ? (isIng ? (list[idx - 1].chapterNum || list[idx - 1].leccionNum) : list[idx - 1].leccionNum) : null;
                            const prevSame = idx > 0 && gPrev === gCur;
                            const span = prevSame ? 0 : list.filter(x => (isIng ? (x.chapterNum || x.leccionNum) : x.leccionNum) === gCur).length;
                            const pctVal = isIng ? (Math.round((Number(c.porcentaje) || 0.25) * 100) / 100) : Math.max(1, Math.round(Number(c.porcentaje) || 1));
                            return `<tr>${span > 0 ? `<td rowspan="${span}" style="vertical-align:middle;font-weight:bold;white-space:nowrap;">${isIng ? 'Chapter' : 'Lección'} ${gCur}</td>` : ''}<td>${this._esc(c.actividad)}</td><td style="text-align:center;font-weight:bold;white-space:nowrap;">${pctVal}%</td>${c.criterios.map(v => `<td style="text-align:center;">${v ? '✓' : ''}</td>`).join('')}</tr>`;
                        }).join('');
                    })()}
                </table>
                <br><br>
                <table border="0" cellspacing="0" cellpadding="8" style="width:100%;border:none;border-collapse:collapse;margin-top:26px;font-size:11.5px;">
                    <tr>
                        <td style="border:none;width:50%;text-align:center;padding-top:24px;">
                            _______________________________________<br>
                            <strong>${this._esc(d.docente || 'Docente')}</strong><br>
                            Docente
                        </td>
                        <td style="border:none;width:50%;text-align:center;padding-top:24px;">
                            ${(() => {
                                const dirReal = this._getDirectorReal(d.centro);
                                return `<strong>Vo. Bo.</strong> _________________________________<br>
                            <strong>${this._esc(dirReal || 'Dirección')}</strong><br>
                            ${this._esc(this._formatDirectorCargo(dirReal))}`;
                            })()}
                        </td>
                    </tr>
                </table>`;
        },

        _formatDirectorCargo: function (nombreDirector) {
            const raw = String(nombreDirector || '').trim();
            if (!raw) return 'Dirección';
            if (/^(?:licda\.?|licenciada|profa\.?|profesora|dra\.?|doctora|abgda\.?|abogada|sra\.?|srta\.?|do[ñn]a)\b/i.test(raw)) return 'Directora';
            if (/^(?:licdo\.?|licenciado|prof\.?|profe\.?|profesor|dr\.?|doctor|abgdo\.?|abogado|sr\.?|don)\b/i.test(raw)) return 'Director';
            const cleaned = raw.replace(/^(?:lic\.?|msc\.?|mgtr\.?|ing\.?|abg\.?|phd\.?|m\.?\s*a\.?|m\.?\s*sc\.?)\s+/i, '').trim();
            const first = (cleaned.split(/\s+/)[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (!first) return 'Director';
            const mascEndA = new Set(['borja', 'luca', 'joshua', 'bautista', 'ventura', 'garcia', 'nicola', 'andrea']);
            const femOther = new Set(['carmen', 'marisol', 'lourdes', 'mercedes', 'ines', 'beatriz', 'raquel', 'ruth', 'esther', 'ester', 'abigail', 'miriam', 'myriam', 'belen', 'rocio', 'consuelo', 'amparo', 'rosario', 'socorro', 'pilar', 'flor', 'luz', 'sol', 'paz', 'iris', 'doris', 'gladys', 'gladis', 'nelly', 'jenny', 'wendy', 'cindy', 'mabel', 'elizabeth', 'lisbeth', 'lizeth', 'ingrid', 'astrid', 'edith', 'judith', 'evelyn', 'karen', 'keren', 'helen', 'nohemi', 'noemi', 'naomi', 'nayeli', 'bessy', 'lesly', 'leslie', 'deysi', 'daysi', 'daisy', 'sindy', 'yensi', 'yolibeth']);
            if (femOther.has(first) || (first.endsWith('a') && !mascEndA.has(first))) return 'Directora';
            return 'Director';
        },

        _buildExportHTML: function (forWord) {
            const d = this.draft;
            const asigUpper = String(d.asignatura || 'ASIGNATURA').toUpperCase();
            const body = this._buildExportBodyHtml();
            if (forWord) {
                return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>Jornalización de ${this._esc(asigUpper)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>@page Section1{size:11in 8.5in;mso-page-orientation:landscape;margin:0.5in;} div.Section1{page:Section1;} body{font-family:Arial,sans-serif;color:#0f172a;font-size:11px;line-height:1.4;} table{width:100%;border-collapse:collapse;} thead{display:table-header-group;} tr{page-break-inside:avoid;} th,td{border:1px solid #94a3b8;padding:5px;vertical-align:top;} th{background:#e0f2fe;color:#0b4fa3;} .jn-page-break{border:none !important;height:0;margin:0 !important;} .jn-page-break span{display:none;}</style></head><body><div class="Section1">${body}</div></body></html>`;
            }
            return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Jornalización de ${this._esc(asigUpper)}</title><style>@page{size:landscape;margin:12mm;} body{font-family:Arial,sans-serif;padding:18px;color:#0f172a;font-size:11px;line-height:1.4;} table{width:100%;border-collapse:collapse;} thead{display:table-header-group;} tr{break-inside:avoid;page-break-inside:avoid;} th,td{border:1px solid #94a3b8;padding:5px;vertical-align:top;} th{background:#e0f2fe;color:#0b4fa3;} @media print{ body{padding:0;} .jn-page-break{border:none !important;height:0 !important;margin:0 !important;} .jn-page-break span{display:none !important;} }</style></head><body>${body}</body></html>`;
        },

        closePdfPreviewModal: function () {
            const ov = document.getElementById('jn-pdf-preview-modal');
            if (ov) ov.remove();
            document.body.style.overflow = '';
            if (this._jnPdfPopHandler) {
                window.removeEventListener('popstate', this._jnPdfPopHandler);
                this._jnPdfPopHandler = null;
            }
        },

        triggerPdfFramePrint: async function () {
            const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
            if (isNative) {
                const btn = document.getElementById('jn-pdf-print-btn');
                const prevHtml = btn ? btn.innerHTML : '';
                if (btn) { btn.disabled = true; btn.innerHTML = '<span>Generando PDF...</span>'; }
                try {
                    if (window.Aula360Libs && typeof window.Aula360Libs.ensure === 'function') {
                        await window.Aula360Libs.ensure('html2pdf');
                    }
                    if (typeof window.html2pdf === 'function') {
                        const tmp = document.createElement('div');
                        tmp.style.cssText = 'position:fixed;left:-99999px;top:0;width:1040px;background:#ffffff;color:#0f172a;padding:12px;font-family:Arial,sans-serif;font-size:11px;line-height:1.4;';
                        tmp.innerHTML = `<style>table{width:100%;border-collapse:collapse;}th,td{border:1px solid #94a3b8;padding:5px;vertical-align:top;}th{background:#e0f2fe;color:#0b4fa3;}</style>${this._buildExportBodyHtml()}`;
                        document.body.appendChild(tmp);
                        const safeName = ('Jornalizacion_' + (this.draft?.asignatura || 'HN')).replace(/[^a-zA-Z0-9_-]/g, '_') + '.pdf';
                        const opt = {
                            margin: [8, 8, 8, 8],
                            filename: safeName,
                            image: { type: 'jpeg', quality: 0.94 },
                            html2canvas: { scale: 1.6, useCORS: true, backgroundColor: '#ffffff' },
                            jsPDF: { unit: 'mm', format: 'letter', orientation: 'landscape' }
                        };
                        const dataUri = await window.html2pdf().set(opt).from(tmp).outputPdf('datauristring');
                        tmp.remove();
                        const base64 = dataUri.split(',')[1];
                        const fsPlugin = window.Capacitor?.Plugins?.Filesystem;
                        const sharePlugin = window.Capacitor?.Plugins?.Share;
                        if (fsPlugin && sharePlugin && base64) {
                            const saved = await fsPlugin.writeFile({ path: safeName, data: base64, directory: 'CACHE' });
                            await sharePlugin.share({ title: 'Jornalización HN', text: 'Jornalización lista para imprimir o compartir en PDF', url: saved.uri, dialogTitle: 'Imprimir o compartir PDF' });
                            return;
                        }
                    }
                } catch (err) {
                    console.error('[Jornalizacion PDF]', err);
                    if (window.UI) UI.toast('No se pudo generar el PDF: ' + (err.message || err), 'error');
                } finally {
                    if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
                }
                return;
            }
            const iframe = document.getElementById('jn-print-frame');
            if (iframe && iframe.contentWindow) {
                try {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                    return;
                } catch (_) {}
            }
            window.print();
        },

        exportPrint: function () {
            if (!this.draft || !Array.isArray(this.draft.weeks) || !this.draft.weeks.length) {
                if (typeof UI !== 'undefined' && UI && typeof UI.toast === 'function') {
                    UI.toast('Primero genera la jornalización antes de exportar a PDF.', 'warning');
                }
                return;
            }
            const html = this._buildExportHTML(false);
            this.closePdfPreviewModal();

            const ov = document.createElement('div');
            ov.id = 'jn-pdf-preview-modal';
            ov.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,0.62);backdrop-filter:blur(4px);display:flex;flex-direction:column;padding:10px;box-sizing:border-box;font-family:\'Outfit\',-apple-system,BlinkMacSystemFont,sans-serif;';
            ov.innerHTML = `
                <div style="width:100%;max-width:1060px;height:100%;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(15,23,42,0.32);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0b4fa3;color:#ffffff;flex-shrink:0;flex-wrap:wrap;">
                        <button type="button" onclick="Views.Jornalizacion.closePdfPreviewModal()" style="border:1px solid rgba(255,255,255,0.34);background:rgba(255,255,255,0.18);color:#ffffff;border-radius:9px;padding:7px 13px;font-size:12.5px;font-weight:800;cursor:pointer;">← Volver</button>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <span style="font-size:13px;font-weight:800;color:#ffffff;">Vista previa PDF · Jornalización</span>
                        </div>
                        <button type="button" id="jn-pdf-print-btn" onclick="Views.Jornalizacion.triggerPdfFramePrint()" style="border:none;background:#ffffff;color:#0b4fa3;border-radius:9px;padding:7px 14px;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(15,23,42,0.15);">
                            <i data-lucide="printer" style="width:15px;height:15px;"></i><span>Imprimir / PDF</span>
                        </button>
                    </div>
                    <div style="flex:1;min-height:0;background:#e2e8f0;padding:10px;box-sizing:border-box;">
                        <iframe id="jn-print-frame" style="width:100%;height:100%;border:none;border-radius:10px;background:#ffffff;box-shadow:0 4px 16px rgba(15,23,42,0.12);"></iframe>
                    </div>
                </div>
            `;
            ov.onclick = (e) => { if (e.target === ov) Views.Jornalizacion.closePdfPreviewModal(); };
            document.body.appendChild(ov);
            document.body.style.overflow = 'hidden';
            if (window.lucide) lucide.createIcons();

            const iframe = document.getElementById('jn-print-frame');
            const doc = iframe && iframe.contentWindow && iframe.contentWindow.document;
            if (doc) {
                doc.open();
                doc.write(html);
                doc.close();
            }

            try {
                history.pushState({ jnPdfPreview: true }, '');
                this._jnPdfPopHandler = () => { this.closePdfPreviewModal(); };
                window.addEventListener('popstate', this._jnPdfPopHandler, { once: true });
            } catch (_) {}
        },

        exportWord: function () {
            const blob = new Blob(['\ufeff', this._buildExportHTML(true)], { type: 'application/vnd.ms-word;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `Jornalizacion_9Sem_${(this.draft.asignatura || 'HN').replace(/\s+/g, '_')}.doc`;
            a.click();
        },

        _formatLeccionHtml: function (raw) {
            const txt = String(raw || '').trim();
            if (!txt) return '';
            const parts = txt.split(/\s*\/\s*(?=Lectura\s*:)/i);
            const titulo = parts[0].trim();
            const lectura = parts[1] ? parts[1].replace(/^Lectura\s*:\s*/i, '').trim() : '';
            return `<div style="font-size:14.5px;font-weight:900;color:#0f172a;line-height:1.35;">${this._esc(titulo)}</div>`
                + (lectura ? `<div style="font-size:12.5px;color:#334155;margin-top:4px;line-height:1.35;"><strong style="color:#0b4fa3;">Lectura:</strong> ${this._esc(lectura)}</div>` : '');
        },

        _formatFechaCorta: function (iso) {
            const s = String(iso || '').trim();
            if (!s) return '';
            const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (!m) return s;
            return `${parseInt(m[3], 10)}/${parseInt(m[2], 10)}/${m[1]}`;
        },

        _formatEstandaresHtml: function (raw) {
            const s = String(raw || '').trim();
            if (!s || s === '—' || s === '-') return this._esc(s || '—');
            let parts = s.split(/\r?\n+/).map(x => x.trim()).filter(Boolean);
            if (parts.length === 1) {
                const byNum = s.split(/(?=(?:^|\s)\d+[\.\)]\s+)/).map(x => x.trim()).filter(Boolean);
                if (byNum.length > 1) parts = byNum;
            }
            if (parts.length === 1 && /\s*[•·;]\s*/.test(s)) {
                const bySep = s.split(/\s*[•·;]\s*/).map(x => x.trim()).filter(x => x.length > 8);
                if (bySep.length > 1) parts = bySep;
            }
            if (parts.length === 1) {
                const bySentence = s.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ])/).map(x => x.trim()).filter(x => x.length > 15);
                if (bySentence.length > 1) parts = bySentence;
            }
            const clean = parts.map(p => p.replace(/^(?:\d+[\.\)\-]|[•\-–])\s*/, '').trim()).filter(Boolean);
            if (!clean.length) return '';
            return `<ol style="margin:0;padding-left:18px;list-style-type:decimal;">${clean.map((it, idx) => `<li style="margin:0 0 ${idx < clean.length - 1 ? '5px' : '0'} 0;line-height:1.4;">${this._esc(it)}</li>`).join('')}</ol>`;
        },

        _formatComponentesHtml: function (raw) {
            const txt = String(raw || '').trim();
            if (!txt) return '';
            const blocks = txt.split(/\r?\n+/).map(b => b.trim()).filter(Boolean);
            return blocks.map((blk, bIdx) => {
                const sepMatch = blk.match(/^([^:—]+?)(?:\s*:\s*|\s*—\s*)(.+)$/);
                if (!sepMatch) return `<div style="${bIdx > 0 ? 'margin-top:6px;' : ''}">${this._esc(blk)}</div>`;
                const heading = sepMatch[1].trim();
                const rest = sepMatch[2].trim();
                const items = rest.split(/\s*·\s*/).map(s => s.trim()).filter(Boolean);
                const listHtml = items.length
                    ? `<ul style="margin:3px 0 0 18px;padding:0;list-style-type:disc;color:#0f172a;">${items.map(it => `<li style="margin-bottom:2px;">${this._esc(it)}</li>`).join('')}</ul>`
                    : `<div>${this._esc(rest)}</div>`;
                return `<div style="${bIdx > 0 ? 'margin-top:8px;' : ''}"><div style="font-weight:800;color:#0f172a;margin-bottom:2px;">${this._esc(heading)}</div>${listHtml}</div>`;
            }).join('');
        },

        _renderRichText: function (raw) {
            return this._esc(raw)
                .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#0f172a;">$1</strong>')
                .replace(/\*([^*]+)\*/g, '<em>$1</em>');
        },

        _formatObservacionesHtml: function (raw) {
            const s = String(raw || '').trim();
            if (!s) return '';
            // Garantizar que la nota de readecuación curricular siempre vaya en un párrafo separado de las efemérides/eventos
            const normalized = s.replace(/(?:\.\s*|\s*·\s*)(El docente realizar[aá]\s+una\s+readecuaci[oó]n\s+curricular)/i, '\n\n$1');
            const paras = normalized.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
            if (paras.length <= 1) return this._esc(s).replace(/\n/g, '<br>');
            return paras.map((p, idx) => `<p style="margin:${idx > 0 ? '6px 0 0 0' : '0'};line-height:1.4;">${this._esc(p).replace(/\n/g, '<br>')}</p>`).join('');
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
