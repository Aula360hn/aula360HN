/**
 * planificacion.js — Módulo de Planificación y Jornalización Didáctica SEDUC Honduras (Aula 360 HN)
 * Asistente guiado en 4 pasos (sin formularios interminables) anclado al DCNB, Estándares,
 * Ejes Transversales (Identidad, Trabajo, Democracia Participativa), Niveles de Aprovechamiento
 * (Inicial, Básico, Avanzado, Excelente), Cuadro Controlador SACE (100 pts) y Plan Pizarra (HN).
 */
(function () {
    const STORAGE_PLANS = 'a360_planificaciones_v1';
    const STORAGE_SUBJECTS = 'a360_custom_subjects_v1';
    const PROXY_URL_KEY = 'a360_gemini_proxy_url';

    window.Views = window.Views || {};
    Views.Planificacion = {
        step: 1,
        viewMode: 'wizard', // 'wizard' | 'result' | 'history'
        activePlan: null,
        includeCover: false,
        docSize: 'completo', // 'completo' | 'corto'
        evalPanelOpen: false,
        activeEvalTab: '',
        _evalDdOpen: '',
        _seducLegendOpen: false,
        _critTooltipOpen: false,
        _evalPrefillPending: false,
        evalViewMode: 'form', // 'form' | 'history'
        _evalHistFilter: 'Todas',
        _evalHistSearchOpen: false,
        _evalHistQuery: '',
        evalSelectedActIdx: -1,
        evalPaperSize: 'carta',
        _evalPickerPending: false,
        evalForm: null,
        evalOpts: {
            examTipo: 'Escrito', examValor: 20, examCount: 25,
            countMode: 'auto', customCount: 25, lang: 'es',
            examPartes: ['Selección única', 'Verdadero y Falso', 'Aplicación práctica', 'Respuesta breve'],
            hojaBloques: 4, hojaTipos: [],
            rubInst: 'Rúbrica', rubCriterios: 4, rubValor: 5,
            pruebaValor: 5,
            includeClave: true,
            recTipo: 'Plan Remedial', recSemanas: 1, recTemas: ''
        },
        activeEvalDoc: null,
        draft: null,

        _getStoreRef: function () {
            try { return (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null); }
            catch (_) { return window.Store || null; }
        },

        _getStoreSnapshot: function () {
            const st = this._getStoreRef();
            if (st && st.data) return st.data;
            try { return JSON.parse(localStorage.getItem('gdhndata_v1') || '{}') || {}; }
            catch (_) { return {}; }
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
            (this._getCoursesList() || []).forEach(cr => {
                if (!cr) return;
                const label = this._formatCourseLabel(cr);
                const key = label.toLowerCase().replace(/\s+/g, ' ').trim();
                if (!key || seen.has(key)) return;
                seen.add(key);
                out.push({ ...cr, _label: label });
            });
            return out;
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

        _getSavedSubjects: function () {
            const base = ['Español', 'Matemáticas'];
            try {
                const custom = JSON.parse(localStorage.getItem(STORAGE_SUBJECTS) || '[]') || [];
                const courses = this._getCoursesList();
                const fromCourses = courses.map(c => (c.asignatura || '').trim()).filter(Boolean);
                const fromJorns = (this._getSavedJornalizaciones ? this._getSavedJornalizaciones() : [])
                    .map(j => (j && j.asignatura ? String(j.asignatura).trim() : ''))
                    .filter(Boolean);
                return Array.from(new Set([...base, ...fromCourses, ...fromJorns, ...custom]));
            } catch (_) { return base; }
        },

        _getConfiguredCenters: function () {
            const out = [];
            const add = (nom, jornada, id) => {
                const clean = String(nom || '').trim();
                if (!clean || out.some(x => x.nombre.toLowerCase() === clean.toLowerCase())) return;
                out.push({ id: id || '', nombre: clean, jornada: String(jornada || '').trim() });
            };
            try {
                const sd = this._getStoreSnapshot();
                if (Array.isArray(sd.centrosEducativos)) {
                    sd.centrosEducativos.forEach(ct => {
                        if (typeof ct === 'string') add(ct, '', '');
                        else if (ct) add(ct.nombre || ct.centroEducativo || ct.name, ct.jornada || ct.tipoJornada, ct.id);
                    });
                }
                const ca = sd.configAcademica || sd.config || {};
                if (ca.centroEducativo) add(ca.centroEducativo, ca.jornada, '');
                const courses = this._getCoursesList();
                courses.forEach(c => {
                    if (c && c.centroEducativo) add(c.centroEducativo, c.jornada, c.centroId || '');
                });
            } catch (_) {}
            return out;
        },

        _getDocenteReal: function () {
            try {
                const sd = this._getStoreSnapshot();
                const pd = sd.perfilDocente || {};
                const ca = sd.configAcademica || sd.config || {};
                const authU = (window.AuthService && AuthService.getCurrentUser) ? AuthService.getCurrentUser() : null;
                const cand = (pd.nombre || ca.docente || ca.nombreDocente || (authU && (authU.name || authU.nombre)) || '').trim();
                return cand === 'Docente' ? '' : cand;
            } catch (_) { return ''; }
        },

        _formatGradoLargo: function (raw) {
            const s = String(raw || '').trim();
            if (!s) return '';
            const low = s.toLowerCase();
            if (/^primero|^segundo|^tercero|^cuarto|^quinto|^sexto|^s[eé]ptimo|^octavo|^noveno|^d[eé]cimo|^und[eé]cimo|^duod[eé]cimo/.test(low)) {
                const cleaned = s.replace(/\s*[·\-–(].*$/, '').trim();
                return /grado/i.test(cleaned) ? cleaned : `${cleaned} Grado`;
            }
            const m = s.match(/(?:^|\D)(1[0-2]|[1-9])(?:\s*[°º]|\s*(?:ero|er|do|to|mo|vo|no|ro)|[A-Za-z]\b|\b)/i);
            const map = {
                '1': 'Primer Grado', '2': 'Segundo Grado', '3': 'Tercer Grado',
                '4': 'Cuarto Grado', '5': 'Quinto Grado', '6': 'Sexto Grado',
                '7': 'Séptimo Grado', '8': 'Octavo Grado', '9': 'Noveno Grado',
                '10': 'Décimo Grado', '11': 'Undécimo Grado', '12': 'Duodécimo Grado'
            };
            if (m && map[m[1]]) return map[m[1]];
            return s;
        },

        _formatParcialLargo: function (raw) {
            const s = String(raw || '').toUpperCase().trim();
            if (!s) return '';
            if (s.includes('IV') || s.includes('4') || s.includes('CUARTO')) return 'Primer'.replace('Primer', 'Cuarto') + ' Parcial';
            if (s.includes('III') || s.includes('3') || s.includes('TERCER')) return 'Tercer Parcial';
            if (s.includes('II') || s.includes('2') || s.includes('SEGUNDO')) return 'Segundo Parcial';
            if (s.includes('I') || s.includes('1') || s.includes('PRIMER')) return 'Primer Parcial';
            return String(raw || '').trim();
        },

        _formatCicloDcnb: function (gradoRaw, normativaKey) {
            const nk = String(normativaKey || '').toLowerCase();
            if (nk.includes('media')) return 'Educación Media';
            if (nk.includes('1_ciclo')) return 'Primer Ciclo';
            if (nk.includes('2_ciclo')) return 'Segundo Ciclo';
            if (nk.includes('3_ciclo')) return 'Tercer Ciclo';
            const gNum = this._normalizeGradoNum ? this._normalizeGradoNum(gradoRaw) : parseInt(String(gradoRaw || '').replace(/\D+/g, ''), 10);
            if (gNum >= 1 && gNum <= 3) return 'Primer Ciclo';
            if (gNum >= 4 && gNum <= 6) return 'Segundo Ciclo';
            if (gNum >= 7 && gNum <= 9) return 'Tercer Ciclo';
            if (gNum >= 10) return 'Educación Media';
            return 'Tercer Ciclo';
        },

        _formatFechaDMY: function (raw) {
            const s = String(raw || '').trim();
            if (!s) return '';
            const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (iso) {
                const dd = String(iso[3]).padStart(2, '0');
                const mm = String(iso[2]).padStart(2, '0');
                return `${dd}/${mm}/${iso[1]}`;
            }
            const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (dmy) {
                return `${String(dmy[1]).padStart(2, '0')}/${String(dmy[2]).padStart(2, '0')}/${dmy[3]}`;
            }
            return s;
        },

        _parseIsoDateLocal: function (raw) {
            const s = String(raw || '').trim();
            const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
            const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (dmy) return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
            return null;
        },

        _formatRangoFechasSemana: function (m, dias) {
            const list = Array.isArray(dias) ? dias : [];
            const rawDates = list.map(d => d && d.jornFecha).filter(Boolean);
            const firstRaw = rawDates[0] || (m && m.fecha) || '';
            const lastRaw = rawDates.length > 1 ? rawDates[rawDates.length - 1] : '';
            if (firstRaw && lastRaw && firstRaw !== lastRaw) {
                return `${this._formatFechaDMY(firstRaw)} al ${this._formatFechaDMY(lastRaw)}`;
            }
            if (firstRaw && list.length > 1) {
                const dtStart = this._parseIsoDateLocal(firstRaw);
                if (dtStart) {
                    const dtEnd = new Date(dtStart.getFullYear(), dtStart.getMonth(), dtStart.getDate() + (list.length - 1));
                    const dd = String(dtEnd.getDate()).padStart(2, '0');
                    const mm = String(dtEnd.getMonth() + 1).padStart(2, '0');
                    return `${this._formatFechaDMY(firstRaw)} al ${dd}/${mm}/${dtEnd.getFullYear()}`;
                }
            }
            return this._formatFechaDMY(firstRaw);
        },

        _extractLecturasSugeridas: function (m, dt, realSes) {
            const out = [];
            const pushVal = (v) => {
                if (!v) return;
                if (Array.isArray(v)) {
                    v.forEach(pushVal);
                    return;
                }
                String(v).split(/\r?\n|;/).forEach(part => {
                    const t = part.replace(/^[\s•\-–*\d.)]+/, '').trim();
                    if (t && !out.some(x => x.toLowerCase() === t.toLowerCase())) out.push(t);
                });
            };
            if (dt) {
                pushVal(dt.lecturasSugeridas);
                pushVal(dt.lectura);
            }
            if (m) {
                pushVal(m.lecturasSugeridas);
                pushVal(m.lecturaBase);
            }
            if (Array.isArray(realSes)) {
                realSes.forEach(s => {
                    if (!s) return;
                    pushVal(s.lecturas_sugeridas);
                    pushVal(s.lecturas);
                    pushVal(s.lectura);
                });
            }
            return out;
        },

        _formatCentroOficial: function (raw) {
            const s = String(raw || '').replace(/\s*·\s*(matutina|vespertina|nocturna|jornada\s+\w+)\s*$/i, '').trim();
            if (!s) return 'CENTRO DE EDUCACIÓN BÁSICA';
            if (/^centro\s+de\s+educaci[oó]n\s+b[aá]sica/i.test(s)) return s.toUpperCase();
            if (/^c\.?\s*e\.?\s*b\.?\s*g\.?\b/i.test(s)) {
                const rest = s.replace(/^c\.?\s*e\.?\s*b\.?\s*g\.?\s*/i, '').trim();
                return `CENTRO DE EDUCACIÓN BÁSICA GUBERNAMENTAL ${rest}`.trim().toUpperCase();
            }
            if (/^c\.?\s*e\.?\s*b\.?\b/i.test(s)) {
                const rest = s.replace(/^c\.?\s*e\.?\s*b\.?\s*/i, '').trim();
                return `CENTRO DE EDUCACIÓN BÁSICA ${rest}`.trim().toUpperCase();
            }
            if (/^(instituto|escuela|colegio|jard[ií]n)/i.test(s)) return s.toUpperCase();
            return `CENTRO DE EDUCACIÓN BÁSICA ${s}`.toUpperCase();
        },

        _findCentroRecord: function (nombreCentro) {
            try {
                const sd = this._getStoreSnapshot();
                const list = Array.isArray(sd.centrosEducativos) ? sd.centrosEducativos : [];
                const target = this._normText(this._formatCenterLabel ? this._formatCenterLabel(nombreCentro) : nombreCentro);
                if (!target) return list[0] && typeof list[0] === 'object' ? list[0] : null;
                const found = list.find(ct => ct && typeof ct === 'object' && this._normText(this._formatCenterLabel ? this._formatCenterLabel(ct.nombre || ct.centroEducativo || ct.name) : (ct.nombre || '')) === target);
                if (found) return found;
                const partial = list.find(ct => ct && typeof ct === 'object' && this._normText(ct.nombre || ct.centroEducativo || '').includes(target));
                return partial || (list[0] && typeof list[0] === 'object' ? list[0] : null);
            } catch (_) { return null; }
        },

        _getCentroDireccion: function (nombreCentro) {
            try {
                const ct = this._findCentroRecord(nombreCentro);
                const sd = this._getStoreSnapshot();
                const ca = sd.configAcademica || sd.config || {};
                const pd = sd.perfilDocente || {};
                const parts = [];
                const pushPart = (v) => {
                    const t = String(v || '').trim();
                    if (t && !parts.some(p => p.toLowerCase() === t.toLowerCase())) parts.push(t);
                };
                if (ct) {
                    pushPart(ct.direccion || ct.direccionCentro || ct.ubicacion || ct.aldea || ct.comunidad);
                    pushPart(ct.municipio);
                    pushPart(ct.departamento);
                }
                if (!parts.length) {
                    pushPart(ca.direccionCentro || ca.direccion || ca.ubicacion || ca.comunidad || pd.direccionCentro || pd.direccion);
                    pushPart(ca.municipio || pd.municipio);
                    pushPart(ca.departamento || pd.departamento);
                }
                return parts.join(', ');
            } catch (_) { return ''; }
        },

        _getDirectorReal: function (nombreCentro) {
            try {
                const ct = this._findCentroRecord(nombreCentro);
                const sd = this._getStoreSnapshot();
                const ca = sd.configAcademica || sd.config || {};
                const pd = sd.perfilDocente || {};
                return String((ct && (ct.director || ct.nombreDirector || ct.directora)) || ca.director || ca.nombreDirector || pd.director || '').trim();
            } catch (_) { return ''; }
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

        _splitActivitiesList: function (raw) {
            if (Array.isArray(raw)) {
                return raw.map(x => String(x || '').replace(/^[\s•\-–*\d.)]+/, '').trim()).filter(Boolean);
            }
            const text = String(raw || '').trim();
            if (!text) return [];
            // Si ya viene con saltos de línea o viñetas, respetar líneas
            if (/\r?\n/.test(text)) {
                const lines = text.split(/\r?\n+/).map(l => l.replace(/^[\s•\-–*\d.)]+/, '').trim()).filter(Boolean);
                if (lines.length > 1) return lines;
            }
            // Proteger puntos dentro de paréntesis (ej. "(SB p. 4)", "(WB pp. 2-3)") y abreviaturas comunes
            let protectedTxt = text.replace(/\([^)]*\)/g, m => m.replace(/\./g, '§'));
            protectedTxt = protectedTxt
                .replace(/\b(p[aá]gs?\.|pp?\.|ch\.|ex\.|no\.|n[uú]m\.|dr\.|dra\.|mr\.|mrs\.|ms\.|st\.|lic\.|prof\.|profa\.|etc\.|ej\.|e\.g\.|i\.e\.|fig\.|vol\.|ud\.|uds\.|cap\.|art\.|sec\.|vs\.|sr\.|sra\.|h\/c)\s*/gi, m => m.replace(/\./g, '§'))
                .replace(/(\d+)\.(\d+)/g, '$1§$2');
            const sentences = protectedTxt
                .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"'«])/)
                .map(s => s.replace(/§/g, '.').trim())
                .filter(Boolean);
            return sentences.length ? sentences : [text];
        },

        _renderNumberedActivitiesHtml: function (itemsOrText) {
            const list = this._splitActivitiesList(itemsOrText);
            if (!list.length) return '<span style="color:#64748b;">—</span>';
            return `<ol style="margin:4px 0 0 0;padding-left:18px;list-style-type:decimal;">${list.map(item =>
                `<li style="margin:0 0 6px 0;padding-left:2px;line-height:1.45;">${this._esc(item)}</li>`
            ).join('')}</ol>`;
        },

        _normalizeParcial: function (raw) {
            const s = String(raw || '').toUpperCase();
            if (s.includes('IV') || s.includes('4')) return 'Parcial 4';
            if (s.includes('III') || s.includes('3')) return 'Parcial 3';
            if (s.includes('II') || s.includes('2')) return 'Parcial 2';
            return 'Parcial 1';
        },

        _getContextDefaults: function () {
            const sd = (window.Store && Store.data) ? Store.data : {};
            const ca = sd.configAcademica || sd.config || {};
            const docente = this._getDocenteReal();
            const centers = this._getConfiguredCenters();
            const centro = '';
            const jornada = (centers[0] && centers[0].jornada) || ca.jornada || 'Matutina';
            const parcial = this._normalizeParcial(ca.parcialActivo || sd.parcialActivo || 'I Parcial');
            return {
                modo: 'plan_diario', // 'plan_diario' | 'plan_semanal'
                cursoId: '',
                docente, centro, grado: '', seccion: '', jornada, normativaKey: 'basica_3_ciclo',
                parcial,
                asignatura: '',
                unidadNum: '',
                leccionNum: '',
                temaKey: '',
                temaCustom: '',
                jornalizacionId: '',
                estandarIdx: -1,
                bloque: '',
                estandar: '',
                expectativa: '',
                tema: '',
                libro: '',
                unidad: '',
                paginas: '',
                pruebaFormativa: '',
                eje: 'Identidad',
                competencias: ['Resolución de problemas'],
                duracionTipo: '1 día',
                minutos: 45,
                formato: 'completo',
                fecha: '',
                idioma: 'Español',
                materiales: ['Materiales básicos (pizarra, cuaderno)'],
                rural: false,
                dimensionSace: 'Actividades de Aula',
                puntajeSace: 5
            };
        },

        _ensureDraft: function () {
            if (!this.draft) {
                this.draft = this._getContextDefaults();
            } else {
                // Sincronizar nombre del docente si aún estaba vacío (sin pre-seleccionar centro)
                if (!this.draft.docente) this.draft.docente = this._getDocenteReal();
            }
            return this.draft;
        },

        _loadHistory: function () {
            try { return JSON.parse(localStorage.getItem(STORAGE_PLANS) || '[]') || []; }
            catch (_) { return []; }
        },

        _saveHistory: function (list) {
            try { localStorage.setItem(STORAGE_PLANS, JSON.stringify(list.slice(0, 40))); } catch (_) {}
        },

        _applyStandardSelection: function (idx) {
            const d = this.draft;
            if (!d || !window.CurriculoHN) return;
            const list = CurriculoHN.findStandards(d.asignatura, d.grado, d.parcial);
            const item = list[idx] || list[0];
            d.estandarIdx = idx;
            if (item) {
                d.bloque = item.bloque;
                d.estandar = item.estandar;
                d.expectativa = item.expectativa;
                d.tema = item.tema;
                d.libro = item.libro;
                d.unidad = item.unidad;
                d.paginas = item.paginas;
                d.pruebaFormativa = item.pruebaFormativa;
                d.eje = item.eje || d.eje;
            }
        },

        _injectStyles: function () {
            const old = document.getElementById('a360-plan-css');
            if (old) old.remove();
            const st = document.createElement('style');
            st.id = 'a360-plan-css';
            st.textContent = `
                .pl-wrap { max-width: 760px; margin: 0 auto; padding: 2px 4px 80px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; }
                .pl-wrap.is-wiz { padding-bottom: 10px !important; }
                .pl-hero { position: relative; overflow: hidden; background: #ffffff !important; border: 1px solid #e2e8f0; color: #0f172a !important; border-radius: 14px; padding: 7px 11px; display: flex; flex-direction: column; gap: 5px; box-shadow: 0 2px 8px rgba(15,23,42,0.04); margin-bottom: 6px; }
                .pl-hero-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
                .pl-hero > *:not(.pl-arc-bg) { position: relative; z-index: 1; }
                .pl-arc-bg { position: absolute; pointer-events: none; z-index: 0; width: 176px; height: 176px; top: -86px; right: -34px; }
                .pl-hbtn { background: #eff6ff !important; border: 1px solid #bfdbfe !important; color: #0b4fa3 !important; border-radius: 9px; padding: 5px 9px; font-size: 11px; font-weight: 800; line-height: 1; white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; gap: 4px; cursor: pointer; flex-shrink: 0; transition: transform 0.15s; }
                .pl-hbtn:active { transform: scale(0.95); }

                /* Barra de progreso integrada y pestañas compactas */
                .pl-prog-track { height: 4px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
                .pl-prog-fill { height: 100%; background: #0b4fa3; border-radius: 999px; transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
                .pl-tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin-bottom: 6px; }
                .pl-tab { background: #ffffff !important; border: 1.5px solid #e2e8f0 !important; border-radius: 10px; padding: 5px 3px; font-size: 10.5px; font-weight: 800; color: #475569 !important; cursor: pointer; text-align: center; line-height: 1.15; display: flex; align-items: center; justify-content: center; gap: 2px; white-space: nowrap; transition: all 0.15s ease; }
                .pl-tab.done { background: #f0f9ff !important; border-color: #bae6fd !important; color: #0369a1 !important; }
                .pl-tab.active { background: #0b4fa3 !important; color: #ffffff !important; border-color: transparent !important; box-shadow: 0 3px 9px rgba(11,79,163,0.2); }

                .pl-card { background: #ffffff; border: 1px solid #e8eef5; border-radius: 16px; padding: 13px; margin-bottom: 8px; box-shadow: 0 4px 14px rgba(15,23,42,0.045); }
                .pl-card.pl-step1 { padding: 10px 12px; margin-bottom: 6px; }
                .pl-sec-title { font-size: 13.5px; font-weight: 800; color: #0f172a; margin-bottom: 3px; }
                .pl-sec-sub { font-size: 11px; color: #64748b; margin-bottom: 8px; }
                .pl-lbl { display: block; font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 3px; }
                .pl-inp, .pl-sel, .pl-ta { width: 100%; min-width: 0; box-sizing: border-box; background: #f8fafc !important; border: 1.5px solid #e2e8f0 !important; border-radius: 10px !important; padding: 6px 10px !important; font-size: 13px !important; line-height: 1.2 !important; color: #0f172a !important; font-family: inherit; outline: none; transition: border-color 0.18s, box-shadow 0.18s, background 0.18s; }
                .pl-inp, .pl-sel { min-height: 36px !important; height: 36px !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }
                .pl-inp:focus, .pl-sel:focus, .pl-ta:focus { border-color: #008ca8; background: #ffffff; box-shadow: 0 0 0 3px rgba(0,140,168,0.12); }

                /* Tarjetas compactas horizontales de selección de modo */
                .pl-mode-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; margin-bottom: 8px; }
                .pl-mode-card { position: relative; border: 1.5px solid #cbd5e1 !important; background: #f8fafc !important; border-radius: 12px !important; padding: 8px 22px 8px 9px !important; min-height: 46px; box-sizing: border-box; text-align: left; cursor: pointer; transition: all 0.16s ease; display: flex; flex-direction: row; align-items: center; gap: 7px; color: #0f172a !important; }
                .pl-mode-card.active { border: 2px solid #0b4fa3 !important; background: #dbeafe !important; box-shadow: 0 3px 10px rgba(11,79,163,0.15) !important; }
                .pl-mode-ico { width: 28px; height: 28px; flex-shrink: 0; border-radius: 8px; background: #e2e8f0; color: #334155; display: flex; align-items: center; justify-content: center; transition: all 0.16s; }
                .pl-mode-card.active .pl-mode-ico { background: #0b4fa3 !important; color: #ffffff !important; }
                .pl-mode-check { position: absolute; top: 5px; right: 5px; width: 18px; height: 18px; border-radius: 50%; background: transparent; color: #f97316; display: none; align-items: center; justify-content: center; }
                .pl-mode-card.active .pl-mode-check { display: inline-flex; }
                .pl-row-2col { display: grid; grid-template-columns: 1.35fr 1fr; gap: 8px; margin-bottom: 7px; }

                .pl-chips { display: flex; flex-wrap: wrap; gap: 5px; }
                .pl-chip { border: 1.5px solid #cbd5e1 !important; background: #f8fafc !important; color: #334155 !important; border-radius: 999px !important; padding: 5px 10px !important; font-size: 11.5px !important; font-weight: 700 !important; cursor: pointer; transition: all 0.15s; line-height: 1.15; }
                .pl-chip.active { background: #0b4fa3 !important; border-color: #0b4fa3 !important; color: #ffffff !important; box-shadow: 0 3px 8px rgba(11,79,163,0.2) !important; }
                .pl-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }

                /* Switch iOS elegante para Zona Rural */
                .pl-switch { position: relative; width: 40px; height: 22px; flex-shrink: 0; }
                .pl-switch input { opacity: 0; width: 0; height: 0; }
                .pl-slider { position: absolute; cursor: pointer; inset: 0; background: #cbd5e1; border-radius: 999px; transition: 0.2s; }
                .pl-slider:before { content: ""; position: absolute; height: 16px; width: 16px; left: 3px; bottom: 3px; background: #ffffff; border-radius: 50%; transition: 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
                .pl-switch input:checked + .pl-slider { background: #10b981; }
                .pl-switch input:checked + .pl-slider:before { transform: translateX(18px); }

                /* Navegación inferior refinada en una sola fila */
                .pl-nav { display: flex; align-items: center; gap: 7px; margin-top: 6px; }
                .pl-btn-p { flex: 1; height: 40px; background: #0b4fa3 !important; color: #ffffff !important; border: none !important; border-radius: 12px !important; font-size: 13.5px !important; font-weight: 800 !important; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; box-shadow: 0 5px 14px rgba(11,79,163,0.22) !important; transition: transform 0.14s; }
                .pl-btn-p:active { transform: scale(0.985); }
                .pl-btn-back { height: 40px; padding: 0 12px; background: #f1f5f9 !important; color: #334155 !important; border: 1px solid #cbd5e1 !important; border-radius: 12px !important; font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; flex-shrink: 0; }
                .pl-btn-s { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 12px; padding: 9px 14px; font-size: 13px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }

                .pl-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: #e0f2fe; color: #0b4fa3; }
                .pl-bar-blue { border-left: 4px solid #0b4fa3; padding-left: 10px; margin-bottom: 9px; }
                .pl-bar-amber { border-left: 4px solid #f59e0b; padding-left: 10px; margin-bottom: 9px; }
                .pl-bar-green { border-left: 4px solid #10b981; padding-left: 10px; margin-bottom: 9px; }
                .pl-bar-red { border-left: 4px solid #ef4444; padding-left: 10px; margin-bottom: 9px; }
                .pl-edit { width: 100%; box-sizing: border-box; border: 1px dashed transparent; background: transparent; font-family: inherit; font-size: 13.5px; color: #1e293b; line-height: 1.5; resize: none; overflow: hidden !important; padding: 4px 5px; border-radius: 10px; display: block; }
                .pl-edit:focus { border-color: #00b49c; background: #f0fdfa; outline: none; }
                .pl-std-box { margin-top: 8px; background: #f0f9ff; border: 1px solid #bae6fd; padding: 11px 13px; border-radius: 12px; font-size: 13px; line-height: 1.5; color: #0f172a; }
                .pl-std-title { font-weight: 800; font-size: 13.5px; color: #0b4fa3; margin-bottom: 6px; }
                .pl-std-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
                .pl-std-list li { margin: 0; padding-left: 2px; }
                .pl-actions-bar { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-bottom: 0; }
                .pl-act { border: 1.5px solid #e2e8f0; background: #ffffff; color: #0f172a; border-radius: 11px; padding: 9px 4px; font-size: 11px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
                .pl-act svg { flex-shrink: 0; }
                .pl-act.primary-exp { background: #0b4fa3; border-color: transparent; color: #ffffff; box-shadow: 0 3px 10px rgba(11,79,163,0.2); }
                .pl-act.share { background: #0f766e; border-color: #0f766e; color: #fff; }
                .pl-act.pz { background: #eff6ff; border-color: #93c5fd; color: #0b4fa3; }
                .pl-page-break-vis { display: flex; align-items: center; gap: 10px; margin: 16px 0 12px; color: #64748b; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; }
                .pl-page-break-vis::before, .pl-page-break-vis::after { content: ''; flex: 1; border-top: 1.5px dashed #94a3b8; }
                .pl-table { width: 100%; border-collapse: collapse; font-size: 12px; }
                .pl-table th, .pl-table td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
                .pl-table th { background: #e0f2fe; color: #0b4fa3; font-weight: 800; }
                .pl-hist-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
                .pl-hist-pills { display: flex; align-items: center; gap: 7px; overflow-x: auto; flex: 1; padding: 2px 0; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
                .pl-hist-pills::-webkit-scrollbar { display: none; }
                .pl-hist-pill { border: 1.5px solid #cbd5e1; background: #ffffff; color: #334155; border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer; font-family: inherit; transition: all 0.15s ease; }
                .pl-hist-pill.active { background: #0b4fa3; border-color: transparent; color: #ffffff; box-shadow: 0 3px 10px rgba(11,79,163,0.22); }
                .pl-hist-search-btn { width: 34px !important; height: 34px !important; min-width: 34px !important; max-width: 34px !important; min-height: 34px !important; max-height: 34px !important; aspect-ratio: 1 / 1; padding: 0 !important; box-sizing: border-box !important; border-radius: 50% !important; border: 1.5px solid #cbd5e1; background: #ffffff; color: #0b4fa3; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex: 0 0 34px !important; }
                .pl-hist-empty { text-align: center; padding: 48px 20px 36px; display: flex; flex-direction: column; align-items: center; }
                .pl-hist-empty-ico { width: 72px !important; height: 72px !important; min-width: 72px !important; max-width: 72px !important; min-height: 72px !important; max-height: 72px !important; aspect-ratio: 1 / 1; padding: 0 !important; box-sizing: border-box !important; flex: 0 0 72px !important; border-radius: 50% !important; background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%) !important; border: 1.5px solid #fed7aa !important; color: #ea580c !important; display: flex !important; align-items: center !important; justify-content: center !important; margin: 0 auto 16px !important; box-shadow: 0 6px 18px rgba(234,88,12,0.10); }
                .pl-hist-cta { margin-top: 20px; border: none; border-radius: 999px; background: #0b4fa3; color: #ffffff; padding: 12px 26px; font-size: 13.5px; font-weight: 800; cursor: pointer; font-family: inherit; box-shadow: 0 6px 18px rgba(11,79,163,0.26); }
                @keyframes plSpin { to { transform: rotate(360deg); } }
                .pl-gen-backdrop { position: fixed; inset: 0; z-index: 99998; background: rgba(15,23,42,0.52); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 18px; box-sizing: border-box; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; }
                .pl-gen-card { width: 100%; max-width: 380px; background: #ffffff; border-radius: 22px; padding: 24px 20px 20px; box-shadow: 0 20px 50px rgba(15,23,42,0.24); border: 1px solid #e2e8f0; text-align: center; position: relative; }
                .pl-gen-spinner { width: 46px; height: 46px; margin: 0 auto 14px; border-radius: 50%; border: 3.5px solid #e0f2fe; border-top-color: #0b4fa3; border-right-color: #00b49c; animation: plSpin 0.8s linear infinite; }
                .pl-gen-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
                .pl-gen-act-btn { border-radius: 12px; padding: 11px 10px; font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; transition: transform 0.12s ease; }
                .pl-gen-act-btn:active { transform: scale(0.98); }
            `;
            document.head.appendChild(st);
        },

        render: function (container) {
            this._injectStyles();
            this._ensureDraft();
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
            const c = container || document.getElementById('content');
            if (!c) return;
            const hist = this._loadHistory();

            const pageTitleEl = document.getElementById('page-title');
            if (pageTitleEl) pageTitleEl.textContent = this.viewMode === 'history' ? 'Historial' : 'Planificación HN';

            const titleLbl = 'Configuración de Plan de Clases';
            const isWiz = this.viewMode !== 'history' && !(this.viewMode === 'result' && this.activePlan);
            const header = this.viewMode === 'history' ? '' : `
                <div class="pl-hero">
                    <div class="pl-hero-row">
                        <div style="display:flex;align-items:center;min-width:0;">
                            <span style="font-size:14.5px;font-weight:800;line-height:1.15;color:#0f172a;">${titleLbl}</span>
                        </div>
                        <div style="display:flex;gap:6px;flex-shrink:0;">
                            <button type="button" class="pl-hbtn" onclick="Views.Planificacion.toggleHistory()" title="Historial">
                                <i data-lucide="history" style="width:13px"></i><span>${this.viewMode === 'history' ? 'Nuevo' : `Historial (${hist.length})`}</span>
                            </button>
                        </div>
                    </div>
                    ${isWiz ? `<div class="pl-prog-track"><div class="pl-prog-fill" style="width:${this.step * 25}%;"></div></div>` : ''}
                </div>
            `;

            let body = '';
            if (this.viewMode === 'history') body = this._renderHistory(hist);
            else if (this.viewMode === 'result' && this.activePlan) body = this._renderResult(this.activePlan);
            else body = this._renderWizard();

            c.innerHTML = `<div class="pl-wrap ${isWiz ? 'is-wiz' : ''}">${header}${body}</div>`;
            if (window.lucide) lucide.createIcons();
            this._autoResizeTextareas(c);
            this._syncHeroArcs(c);
            if (!this._arcResizeBound) {
                this._arcResizeBound = true;
                window.addEventListener('resize', () => Views.Planificacion._syncHeroArcs());
            }
            requestAnimationFrame(() => {
                this._autoResizeTextareas(c);
                this._syncHeroArcs(c);
                this._fitResponsiveDoc('pl-doc-vp', 'pl-doc-sheet', 840);
            });
            if (!this._docResizeBound) {
                this._docResizeBound = true;
                window.addEventListener('resize', () => {
                    Views.Planificacion._fitResponsiveDoc('pl-doc-vp', 'pl-doc-sheet', 840);
                    Views.Planificacion._fitResponsiveDoc('ev-doc-vp', 'ev-doc-sheet', 680);
                });
            }
        },

        _fitResponsiveDoc: function (vpId, sheetId, baseWidth) {
            const vp = document.getElementById(vpId);
            const sheet = document.getElementById(sheetId);
            if (!vp || !sheet) return;
            const avail = Math.max(240, vp.clientWidth - 4);
            const fitScale = avail >= baseWidth ? 1 : Math.max(0.38, Math.min(1, avail / baseWidth));
            vp._baseWidth = baseWidth;
            vp._fitScale = fitScale;
            this._applyDocScale(vp, sheet, fitScale);
            this._bindPinchZoom(vp, sheet);
        },

        _applyDocScale: function (vp, sheet, scale) {
            if (!vp || !sheet) return;
            const baseWidth = vp._baseWidth || 840;
            const fitScale = vp._fitScale || 1;
            const clamped = Math.max(fitScale, Math.min(2.4, scale));
            vp._curScale = clamped;
            if (clamped === 1 && fitScale === 1) {
                sheet.style.width = '100%';
                sheet.style.transform = 'none';
                sheet.style.transformOrigin = 'top left';
                vp.style.overflowX = 'hidden';
                vp.style.height = 'auto';
            } else {
                sheet.style.width = baseWidth + 'px';
                sheet.style.transform = `scale(${clamped.toFixed(4)})`;
                sheet.style.transformOrigin = 'top left';
                vp.style.overflowX = clamped > (fitScale * 1.03) ? 'auto' : 'hidden';
                const rawH = sheet.scrollHeight || sheet.offsetHeight || 600;
                vp.style.height = Math.ceil(rawH * clamped + 8) + 'px';
            }
        },

        _bindPinchZoom: function (vp, sheet) {
            if (!vp || !sheet || vp._pinchBound) return;
            vp._pinchBound = true;
            vp.style.touchAction = 'pan-x pan-y';
            let startDist = 0;
            let startScale = 1;
            let lastTap = 0;
            const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

            vp.addEventListener('touchstart', (e) => {
                if (e.touches.length === 2) {
                    startDist = getDist(e.touches);
                    startScale = vp._curScale || vp._fitScale || 1;
                } else if (e.touches.length === 1) {
                    const now = Date.now();
                    if (now - lastTap < 280) {
                        const fit = vp._fitScale || 1;
                        const cur = vp._curScale || fit;
                        const next = cur > fit * 1.15 ? fit : Math.min(1.6, fit * 1.85);
                        this._applyDocScale(vp, sheet, next);
                        lastTap = 0;
                    } else {
                        lastTap = now;
                    }
                }
            }, { passive: true });

            vp.addEventListener('touchmove', (e) => {
                if (e.touches.length === 2 && startDist > 10) {
                    e.preventDefault();
                    const ratio = getDist(e.touches) / startDist;
                    this._applyDocScale(vp, sheet, startScale * ratio);
                }
            }, { passive: false });

            vp.addEventListener('touchend', (e) => {
                if (e.touches.length < 2) startDist = 0;
            }, { passive: true });
        },

        _syncHeroArcs: function (root) {
            if (typeof window.syncGlobalHeaderArcs === 'function') {
                window.syncGlobalHeaderArcs();
                return;
            }
            const hdr = document.querySelector('.a360-shell-bg-rings');
            const card = (root || document).querySelector('.pl-hero:not(.ev-card)');
            const svg = card && card.querySelector('.pl-arc-bg');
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

        _getCatalogEsp7: function () {
            if (this._catEsp7 && Array.isArray(this._catEsp7.lecciones)) return this._catEsp7;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catEsp7;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catEsp7 = jCat;
                    return this._catEsp7;
                }
            } catch (_) {}
            return null;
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
            return tryXhr(baseFile)
                .then(json => json || tryXhr(urlWithQuery))
                .then(json => json || tryFetch(baseFile));
        },

        _preloadCatalogEsp7: function () {
            const ready = this._getCatalogEsp7();
            if (ready) return Promise.resolve(ready);
            if (this._catEsp7Promise) return this._catEsp7Promise;
            this._catEsp7Promise = this._loadLocalCatalogJson('catalogo_espanol_7.json', '?v=20261212130000')
                .then(json => {
                    this._catEsp7Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catEsp7 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catEsp7;
                })
                .catch(() => { this._catEsp7Promise = null; return null; });
            return this._catEsp7Promise;
        },

        _getCatalogIng7: function () {
            if (this._catIng7 && Array.isArray(this._catIng7.lecciones)) return this._catIng7;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catIng7;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catIng7 = jCat;
                    return this._catIng7;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogIng7: function () {
            const ready = this._getCatalogIng7();
            if (ready) return Promise.resolve(ready);
            if (this._catIng7Promise) return this._catIng7Promise;
            this._catIng7Promise = this._loadLocalCatalogJson('catalogo_ingles_7.json', '?v=20261221143000')
                .then(json => {
                    this._catIng7Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catIng7 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catIng7;
                })
                .catch(() => { this._catIng7Promise = null; return null; });
            return this._catIng7Promise;
        },

        _getCatalogIng8: function () {
            if (this._catIng8 && Array.isArray(this._catIng8.lecciones)) return this._catIng8;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catIng8;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catIng8 = jCat;
                    return this._catIng8;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogIng8: function () {
            const ready = this._getCatalogIng8();
            if (ready) return Promise.resolve(ready);
            if (this._catIng8Promise) return this._catIng8Promise;
            this._catIng8Promise = this._loadLocalCatalogJson('catalogo_ingles_8.json', '?v=20261221143000')
                .then(json => {
                    this._catIng8Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catIng8 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catIng8;
                })
                .catch(() => { this._catIng8Promise = null; return null; });
            return this._catIng8Promise;
        },

        _getCatalogSoc9: function () {
            if (this._catSoc9 && Array.isArray(this._catSoc9.lecciones)) return this._catSoc9;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catSoc9;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catSoc9 = jCat;
                    return this._catSoc9;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogSoc9: function () {
            const ready = this._getCatalogSoc9();
            if (ready) return Promise.resolve(ready);
            if (this._catSoc9Promise) return this._catSoc9Promise;
            this._catSoc9Promise = this._loadLocalCatalogJson('catalogo_sociales_9.json', '?v=20261219010500')
                .then(json => {
                    this._catSoc9Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catSoc9 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catSoc9;
                })
                .catch(() => { this._catSoc9Promise = null; return null; });
            return this._catSoc9Promise;
        },

        _getCatalogSoc7: function () {
            if (this._catSoc7 && Array.isArray(this._catSoc7.lecciones)) return this._catSoc7;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catSoc7;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catSoc7 = jCat;
                    return this._catSoc7;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogSoc7: function () {
            const ready = this._getCatalogSoc7();
            if (ready) return Promise.resolve(ready);
            if (this._catSoc7Promise) return this._catSoc7Promise;
            this._catSoc7Promise = this._loadLocalCatalogJson('catalogo_sociales_7.json', '?v=20270101171500')
                .then(json => {
                    this._catSoc7Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catSoc7 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catSoc7;
                })
                .catch(() => { this._catSoc7Promise = null; return null; });
            return this._catSoc7Promise;
        },

        _getCatalogMat7: function () {
            if (this._catMat7 && Array.isArray(this._catMat7.lecciones)) return this._catMat7;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catMat7;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catMat7 = jCat;
                    return this._catMat7;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogMat7: function () {
            const ready = this._getCatalogMat7();
            if (ready) return Promise.resolve(ready);
            if (this._catMat7Promise) return this._catMat7Promise;
            this._catMat7Promise = this._loadLocalCatalogJson('catalogo_matematicas_7.json', '?v=20270101151200')
                .then(json => {
                    this._catMat7Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catMat7 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catMat7;
                })
                .catch(() => { this._catMat7Promise = null; return null; });
            return this._catMat7Promise;
        },

        _getCatalogMat8: function () {
            if (this._catMat8 && Array.isArray(this._catMat8.lecciones)) return this._catMat8;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catMat8;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catMat8 = jCat;
                    return this._catMat8;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogMat8: function () {
            const ready = this._getCatalogMat8();
            if (ready) return Promise.resolve(ready);
            if (this._catMat8Promise) return this._catMat8Promise;
            this._catMat8Promise = this._loadLocalCatalogJson('catalogo_matematicas_8.json', '?v=20270101160500')
                .then(json => {
                    this._catMat8Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catMat8 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catMat8;
                })
                .catch(() => { this._catMat8Promise = null; return null; });
            return this._catMat8Promise;
        },

        _getCatalogMat9: function () {
            if (this._catMat9 && Array.isArray(this._catMat9.lecciones)) return this._catMat9;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catMat9;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catMat9 = jCat;
                    return this._catMat9;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogMat9: function () {
            const ready = this._getCatalogMat9();
            if (ready) return Promise.resolve(ready);
            if (this._catMat9Promise) return this._catMat9Promise;
            this._catMat9Promise = this._loadLocalCatalogJson('catalogo_matematicas_9.json', '?v=20270101164500')
                .then(json => {
                    this._catMat9Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catMat9 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catMat9;
                })
                .catch(() => { this._catMat9Promise = null; return null; });
            return this._catMat9Promise;
        },

        _getCatalogEsp9: function () {
            if (this._catEsp9 && Array.isArray(this._catEsp9.lecciones)) return this._catEsp9;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catEsp9;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catEsp9 = jCat;
                    return this._catEsp9;
                }
            } catch (_) {}
            return null;
        },

        _getCatalogFor: function (asignaturaRaw, gradoRaw) {
            const asig = this._normText(asignaturaRaw);
            const gNorm = this._normalizeGradoNum(gradoRaw);
            if (asig.includes('matem') || asig.includes('math')) {
                if (gNorm === '8') return this._getCatalogMat8();
                if (gNorm === '9') return this._getCatalogMat9();
                return (!gNorm || gNorm === '7') ? this._getCatalogMat7() : null;
            }
            if (asig.includes('social') || asig.includes('ccss') || asig.includes('eess')) {
                if (gNorm === '7') return this._getCatalogSoc7();
                return (!gNorm || gNorm === '9') ? this._getCatalogSoc9() : null;
            }
            if (asig.includes('ingl') || asig.includes('english')) {
                if (gNorm === '8') return this._getCatalogIng8();
                return (!gNorm || gNorm === '7') ? this._getCatalogIng7() : null;
            }
            if (!asig || asig.includes('espa')) {
                if (gNorm === '7') return this._getCatalogEsp7();
                if (gNorm === '9') return this._getCatalogEsp9();
                if (!gNorm || gNorm === '8') return this._getCatalogEsp8();
            }
            return null;
        },

        _ensureCatalogFor: async function (asignaturaRaw, gradoRaw) {
            const existing = this._getCatalogFor(asignaturaRaw, gradoRaw);
            if (existing) return existing;
            const asig = this._normText(asignaturaRaw);
            const gNorm = this._normalizeGradoNum(gradoRaw);
            try {
                if (asig.includes('matem') || asig.includes('math')) {
                    if (gNorm === '8') return await this._preloadCatalogMat8();
                    if (gNorm === '9') return await this._preloadCatalogMat9();
                    if (!gNorm || gNorm === '7') return await this._preloadCatalogMat7();
                } else if (asig.includes('social') || asig.includes('ccss') || asig.includes('eess')) {
                    if (gNorm === '7') return await this._preloadCatalogSoc7();
                    if (!gNorm || gNorm === '9') return await this._preloadCatalogSoc9();
                } else if (asig.includes('ingl') || asig.includes('english')) {
                    if (gNorm === '8') return await this._preloadCatalogIng8();
                    if (!gNorm || gNorm === '7') return await this._preloadCatalogIng7();
                } else if (!asig || asig.includes('espa')) {
                    if (gNorm === '7') return await this._preloadCatalogEsp7();
                    if (gNorm === '9') return await this._preloadCatalogEsp9();
                    if (!gNorm || gNorm === '8') return await this._preloadCatalogEsp8();
                }
            } catch (_) {}
            return this._getCatalogFor(asignaturaRaw, gradoRaw);
        },

        _aggregateUnitCatalogData: function (activeCat, uNum, lNumOrArr) {
            if (!activeCat || !Array.isArray(activeCat.lecciones) || !activeCat.lecciones.length) return null;
            const unitNum = Number(uNum) || 1;
            const isMulti = Array.isArray(lNumOrArr) && lNumOrArr.length > 0;
            const lecNum = (!isMulti && Number(lNumOrArr)) ? Number(lNumOrArr) : 0;
            let unitLecs = activeCat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === unitNum);
            if (!unitLecs.length) unitLecs = activeCat.lecciones.slice();
            let orderedLecs = unitLecs.slice();
            if (isMulti) {
                const selSet = new Set(lNumOrArr.map(n => Number(n)).filter(Boolean));
                const picked = unitLecs.filter(l => selSet.has(Number(l.leccion)));
                if (picked.length) orderedLecs = picked;
            } else if (lecNum) {
                const exact = unitLecs.find(l => Number(l.leccion) === lecNum);
                if (exact) {
                    orderedLecs = [exact, ...unitLecs.filter(l => l !== exact)];
                }
            }
            const interleave = (arrays) => {
                const out = [];
                const maxLen = arrays.reduce((mx, a) => Math.max(mx, a.length), 0);
                for (let i = 0; i < maxLen; i++) {
                    for (let j = 0; j < arrays.length; j++) {
                        if (i < arrays[j].length) out.push(arrays[j][i]);
                    }
                }
                return out;
            };
            const getBank = (l) => (l && (l.banco_itemes_pro || l.banco_items || l.banco_itemes)) || {};
            const getCaps = (l) => (l && l.capsulas_teoricas) || {};
            const bankKeys = ['opcion_multiple', 'seleccion_unica', 'verdadero_falso', 'completacion', 'enumeracion', 'pareamiento', 'aplicacion_practica', 'respuesta_breve'];
            const mergedBank = {};
            bankKeys.forEach(k => {
                const lists = orderedLecs.map(l => Array.isArray(getBank(l)[k]) ? getBank(l)[k] : []);
                mergedBank[k] = lecNum ? lists.flat() : interleave(lists);
            });
            const capKeys = ['aprendo', 'recuerdo_que', 'sabia_que', 'aprendo_mas', 'glosario', 'notas_complementarias_guia_docente'];
            const mergedCaps = {};
            capKeys.forEach(k => {
                const lists = orderedLecs.map(l => Array.isArray(getCaps(l)[k]) ? getCaps(l)[k] : []);
                mergedCaps[k] = lecNum ? lists.flat() : interleave(lists);
            });
            const estandares = [];
            const expectativas = [];
            const contenidos = [];
            const sesiones = [];
            orderedLecs.forEach(l => {
                (Array.isArray(l.estandares) ? l.estandares : []).forEach(e => { if (e && !estandares.includes(e)) estandares.push(e); });
                (Array.isArray(l.expectativas_logro) ? l.expectativas_logro : []).forEach(e => { if (e && !expectativas.includes(e)) expectativas.push(e); });
                (Array.isArray(l.contenidos) ? l.contenidos : []).forEach(c => {
                    (Array.isArray(c.items) ? c.items : []).forEach(it => { if (it && !contenidos.includes(it)) contenidos.push(it); });
                });
                if (Array.isArray(l.sesiones)) {
                    l.sesiones.forEach(s => sesiones.push(s));
                }
            });
            const primaryLec = lecNum ? orderedLecs[0] : (isMulti && orderedLecs.length === 1 ? orderedLecs[0] : null);
            return {
                primaryLec,
                leccionesCount: orderedLecs.length,
                banco_itemes_pro: mergedBank,
                capsulas_teoricas: mergedCaps,
                estandares,
                expectativas_logro: expectativas,
                contenidos,
                sesiones
            };
        },

        _getCatalogEspForGrade: function (gradoRaw, asignaturaRaw) {
            return this._getCatalogFor(asignaturaRaw || 'Español', gradoRaw);
        },

        _preloadCatalogEsp9: function () {
            const ready = this._getCatalogEsp9();
            if (ready) return Promise.resolve(ready);
            if (this._catEsp9Promise) return this._catEsp9Promise;
            this._catEsp9Promise = this._loadLocalCatalogJson('catalogo_espanol_9.json', '?v=20261212130000')
                .then(json => {
                    this._catEsp9Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catEsp9 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catEsp9;
                })
                .catch(() => { this._catEsp9Promise = null; return null; });
            return this._catEsp9Promise;
        },

        _getCatalogEsp8: function () {
            if (this._catEsp8 && Array.isArray(this._catEsp8.lecciones)) return this._catEsp8;
            try {
                const jCat = window.Views && Views.Jornalizacion && Views.Jornalizacion._catEsp8;
                if (jCat && Array.isArray(jCat.lecciones)) {
                    this._catEsp8 = jCat;
                    return this._catEsp8;
                }
            } catch (_) {}
            return null;
        },

        _preloadCatalogEsp8: function () {
            const ready = this._getCatalogEsp8();
            if (ready) return Promise.resolve(ready);
            if (this._catEsp8Promise) return this._catEsp8Promise;
            this._catEsp8Promise = this._loadLocalCatalogJson('catalogo_espanol_8.json', '?v=20261212130000')
                .then(json => {
                    this._catEsp8Promise = null;
                    if (json && Array.isArray(json.lecciones)) {
                        this._catEsp8 = json;
                        if (this.viewMode === 'wizard' && (this.step === 2 || this.step === 3)) this.render();
                    }
                    return this._catEsp8;
                })
                .catch(() => { this._catEsp8Promise = null; return null; });
            return this._catEsp8Promise;
        },

        _normText: function (s) {
            return String(s || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/\s+/g, ' ')
                .trim();
        },

        _formatCenterLabel: function (raw) {
            const orig = String(raw || '').trim();
            if (!orig) return '';
            const cleaned = orig
                .replace(/\s*[·•\-|]\s*(?:jornada\s+)?(?:matutina|vespertina|nocturna|mixta|unica|única)\b.*$/i, '')
                .replace(/^(?:centro\s+de\s+educaci[oó]n\s+b[aá]sica\s+gubernamental|centro\s+de\s+educaci[oó]n\s+b[aá]sica|escuela\s+de\s+educaci[oó]n\s+b[aá]sica|c\.?\s*e\.?\s*b\.?\s*g\.?|c\.?\s*e\.?\s*b\.?|e\.?\s*o\.?\s*u\.?|cebg|ceb|eou)\s+/i, '')
                .trim();
            return cleaned || orig;
        },

        _normalizeParcialNum: function (raw) {
            const s = String(raw || '').toUpperCase().trim();
            if (!s) return 1;
            if (/\bIV\b|4/.test(s)) return 4;
            if (/\bIII\b|3/.test(s)) return 3;
            if (/\bII\b|2/.test(s)) return 2;
            return 1;
        },

        _normalizeGradoNum: function (raw) {
            const clean = String(raw || '')
                .toLowerCase()
                .replace(/\bsec(?:ci[oó]n)?\.?\s*[a-z0-9]+\b/gi, ' ')
                .replace(/\b20\d\d\b/g, ' ')
                .trim();
            if (!clean) return '';
            const rules = [
                ['9', /\b9\s*[°º]?\b|9no|noven/],
                ['8', /\b8\s*[°º]?\b|8vo|octav/],
                ['7', /\b7\s*[°º]?\b|7mo|s[eé]ptim/],
                ['6', /\b6\s*[°º]?\b|6to|sext/],
                ['5', /\b5\s*[°º]?\b|5to|quint/],
                ['4', /\b4\s*[°º]?\b|4to|cuart/],
                ['3', /\b3\s*[°º]?\b|3ro|3er|tercer/],
                ['2', /\b2\s*[°º]?\b|2do|segun/],
                ['1', /\b1\s*[°º]?\b|1ro|1er|primer/]
            ];
            for (let i = 0; i < rules.length; i++) {
                if (rules[i][1].test(clean)) return rules[i][0];
            }
            const m = clean.match(/(\d+)/);
            return m ? m[1] : clean;
        },

        _formatFechaCorta: function (iso) {
            const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
            return m ? `${parseInt(m[3], 10)}/${parseInt(m[2], 10)}` : '';
        },

        _getSavedJornalizaciones: function () {
            const out = [];
            const seen = new Set();
            const pushUnique = (j) => {
                if (!j || !Array.isArray(j.weeks) || !j.weeks.length) return;
                const key = String(j.id || `${j.asignatura}_${j.grado}_${j.parcial}`).toLowerCase();
                if (seen.has(key)) return;
                seen.add(key);
                out.push(j);
            };
            try {
                const live = window.Views && Views.Jornalizacion && Views.Jornalizacion.draft;
                if (live && Array.isArray(live.weeks) && live.weeks.length) pushUnique(live);
            } catch (_) {}
            try {
                const hist = JSON.parse(localStorage.getItem('a360_jornalizaciones_v1') || '[]') || [];
                hist.forEach(pushUnique);
            } catch (_) {}
            return out;
        },

        _findMatchingJornalizacion: function (asignatura, grado, unidadNum, centro) {
            const asigNorm = this._normText(asignatura);
            if (!asigNorm || !unidadNum) return null;
            const uNum = Number(unidadNum);
            const grNorm = this._normalizeGradoNum(grado);
            const ctrNorm = this._normText(this._formatCenterLabel(centro));

            const cands = this._getSavedJornalizaciones().filter(j => {
                const ja = this._normText(j.asignatura);
                const sameAsig = ja === asigNorm || (ja.includes('espa') && asigNorm.includes('espa')) || (ja.includes('social') && asigNorm.includes('social'));
                if (!sameAsig) return false;
                const jg = this._normalizeGradoNum(j.grado);
                if (grNorm && jg && jg !== grNorm) return false;
                return true;
            });
            if (!cands.length) return null;

            const cat = this._getCatalogFor(asignatura, grado);
            const isEsp = Boolean(cat);
            const catUnitLecs = (cat && isEsp && Array.isArray(cat.lecciones))
                ? cat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === uNum)
                : [];

            // Verificar si una jornalización corresponde realmente a la Unidad elegida (por títulos de lección o parcial cuando no hay catálogo por unidad)
            const unitMatched = cands.filter(j => {
                if (catUnitLecs.length && Array.isArray(j.weeks)) {
                    const titList = catUnitLecs.map(l => this._normText(l.titulo)).filter(Boolean);
                    const hasTitleMatch = j.weeks.some(w => {
                        if (!w || w.locked) return false;
                        const wt = this._normText(w.titulo);
                        const rt = this._normText((w.rows && w.rows[0] && w.rows[0].leccion) || '');
                        return titList.some(t => wt.includes(t) || rt.includes(t));
                    });
                    if (hasTitleMatch) return true;
                    // Si contiene lecciones de OTRA unidad del catálogo, no mezclarlas en esta unidad
                    const otherTits = cat.lecciones.filter(l => Number(l.parcial_num || l.unidad) !== uNum).map(l => this._normText(l.titulo)).filter(Boolean);
                    const hasOtherUnit = j.weeks.some(w => {
                        if (!w || w.locked) return false;
                        const wt = this._normText(w.titulo);
                        const rt = this._normText((w.rows && w.rows[0] && w.rows[0].leccion) || '');
                        return otherTits.some(t => wt.includes(t) || rt.includes(t));
                    });
                    if (hasOtherUnit) return false;
                }
                return this._normalizeParcialNum(j.parcial) === uNum;
            });

            if (!unitMatched.length) return null;
            if (ctrNorm) {
                const exactCtr = unitMatched.find(j => this._normText(this._formatCenterLabel(j.centro)) === ctrNorm);
                if (exactCtr) return exactCtr;
            }
            return unitMatched[0];
        },

        _findCurriculoStandards: function (asignatura, grado, uNum) {
            if (!window.CurriculoHN || !CurriculoHN.CATALOGO) return [];
            const asigNorm = this._normText(asignatura);
            if (!asigNorm) return [];
            let catKey = Object.keys(CurriculoHN.CATALOGO).find(k => this._normText(k) === asigNorm);
            if (!catKey && (asigNorm.includes('social') || asigNorm.includes('geograf') || asigNorm.includes('histor'))) {
                catKey = 'Ciencias Sociales';
            } else if (!catKey && asigNorm.includes('matemat')) {
                catKey = 'Matemáticas';
            } else if (!catKey && asigNorm.includes('natural')) {
                catKey = 'Ciencias Naturales';
            } else if (!catKey && asigNorm.includes('espa')) {
                catKey = 'Español';
            }
            if (!catKey) return [];
            const list = CurriculoHN.CATALOGO[catKey] || [];
            const gNum = this._normalizeGradoNum(grado);
            const gKey = /^\d+$/.test(gNum) ? (gNum + '°') : null;
            const pTarget = `Parcial ${uNum}`;
            const exact = list.filter(it => (!gKey || !it.ciclos || it.ciclos.includes(gKey)) && it.parcial === pTarget);
            if (exact.length) return exact;
            const byGrado = list.filter(it => (!gKey || !it.ciclos || it.ciclos.includes(gKey)));
            return byGrado.length ? byGrado : list;
        },

        _getUnitsForSelection: function (d) {
            return [1, 2, 3, 4].map(u => ({
                num: u,
                jorn: this._findMatchingJornalizacion(d.asignatura, d.grado, u, d.centro)
            }));
        },

        _getLessonsForSelection: function (d, unidadNum) {
            const uNum = Number(unidadNum);
            if (!uNum) return [];
            const catEsp = this._getCatalogFor(d.asignatura, d.grado);
            const asigNorm = this._normText(d.asignatura);
            const isEspCat = Boolean(catEsp && Array.isArray(catEsp.lecciones));
            const catLecs = isEspCat ? catEsp.lecciones.filter(l => Number(l.parcial_num || l.unidad) === uNum) : [];
            const jorn = this._findMatchingJornalizacion(d.asignatura, d.grado, uNum, d.centro);

            // Prioridad 1: Lecciones reales conectadas desde la Jornalización guardada
            if (jorn && Array.isArray(jorn.weeks) && jorn.weeks.length) {
                const wks = jorn.weeks.filter(w => w && !w.locked && Number(w.semana) >= 1 && Number(w.semana) <= 8);
                if (wks.length) {
                    return wks.map(w => {
                        const lNum = Number(w.semana);
                        const firstRow = (Array.isArray(w.rows) ? w.rows.find(r => r && !r.isExamen && !r.isActividadEscolar) : null) || (w.rows && w.rows[0]) || null;
                        const rowLecNorm = this._normText(firstRow && firstRow.leccion);
                        const rowChap = firstRow && firstRow.chapterNum ? Number(firstRow.chapterNum) : null;
                        const catLec = (rowChap && catLecs.find(x => Number(x.chapter || x.leccion) === rowChap))
                            || catLecs.find(x => x.titulo && rowLecNorm.includes(this._normText(x.titulo)))
                            || catLecs.find(x => Number(x.leccion) === lNum)
                            || null;
                        const rawTitle = (catLec && catLec.titulo)
                            || String(w.titulo || (firstRow && firstRow.leccion) || '')
                                .replace(/^(?:Semana|Week)\s+\d+\s*[—–-]\s*/i, '')
                                .replace(/^(?:Lecci[oó]n|Chapter|Module)\s+\d+\s*:\s*/i, '')
                                .replace(/\s*\/\s*(?:Lectura|Reading)\s*:.*$/i, '')
                                .trim()
                            || `Lección ${lNum}`;
                        const activeDates = (w.rows || [])
                            .filter(r => r && !r.isExamen && !r.isActividadEscolar && r.fecha)
                            .map(r => r.fecha);
                        const f0 = activeDates.length ? this._formatFechaCorta(activeDates[0]) : '';
                        const f1 = activeDates.length > 1 ? this._formatFechaCorta(activeDates[activeDates.length - 1]) : '';
                        const dateRange = f0 ? (f1 && f1 !== f0 ? `${f0}–${f1}` : f0) : '';
                        const prefix = (catLec && catLec.chapter) ? `Chapter ${catLec.chapter}` : `Lección ${lNum}`;
                        return {
                            num: lNum,
                            key: `${uNum}-${lNum}`,
                            titulo: rawTitle,
                            lectura: (catLec && (catLec.lectura_base || catLec.lectura)) || '',
                            dateRange,
                            label: `${prefix}: ${rawTitle}${dateRange ? ` (${dateRange})` : ''}`,
                            jorn,
                            jornWeek: w,
                            catLec
                        };
                    });
                }
            }

            // Prioridad 2: Catálogo oficial cargado (Español 7°/8°/9° o Inglés 7°)
            if (catLecs.length) {
                return catLecs.map(l => ({
                    num: Number(l.leccion),
                    key: `${l.unidad}-${l.leccion}`,
                    titulo: l.titulo,
                    lectura: l.lectura_base || l.lectura || '',
                    dateRange: '',
                    label: `${l.chapter ? `Chapter ${l.chapter}` : `Lección ${l.leccion}`}: ${l.titulo}`,
                    jorn: null,
                    jornWeek: null,
                    catLec: l
                }));
            }

            // Prioridad 3: Estándares generales CurriculoHN
            const stds = this._findCurriculoStandards(d.asignatura, d.grado, uNum);
            if (stds.length) {
                return stds.map((st, idx) => {
                    const tit = st.tema || st.bloque || `Lección ${idx + 1}`;
                    return {
                        num: idx + 1,
                        key: `${uNum}-${idx + 1}`,
                        titulo: tit,
                        lectura: '',
                        dateRange: '',
                        label: `Lección ${idx + 1}: ${tit}`,
                        jorn: null,
                        jornWeek: null,
                        catLec: null,
                        stdItem: st
                    };
                });
            }
            return [];
        },

        _getTopicsForSelection: function (d, unidadNum, leccionNum) {
            const lecs = this._getLessonsForSelection(d, unidadNum);
            const lecItem = lecs.find(x => Number(x.num) === Number(leccionNum)) || null;
            if (!lecItem) return { lecItem: null, allSessions: [], options: [] };
            const isIng = /ingl[eé]s|english/.test(String((d && d.asignatura) || '').toLowerCase());
            const simplifyEnTitle = (raw) => String(raw || '')
                .replace(/^Chapter\s+\d+(?:\.\d+)?\s*:\s*[^—–-]+?\s*[—–-]\s*/i, '')
                .replace(/^Chapter\s+\d+(?:\.\d+)?\s*:\s*/i, '')
                .replace(/\s*\((?:SB|WB|TG)\b[^)]*\)\s*/gi, ' ')
                .replace(/\s{2,}/g, ' ')
                .trim();

            const sessionTopics = [];
            const allSessions = [];

            const extractSessionTopicTitle = (s, fallback) => {
                if (!s) return fallback;
                const pz = s.plan_pizarra;
                if (pz && (pz.tema || pz.tema_central)) return String(pz.tema || pz.tema_central).trim();
                const cont = (Array.isArray(s.contenidos_conceptuales) && s.contenidos_conceptuales[0])
                    || (Array.isArray(s.contenidos_especificos) && s.contenidos_especificos[0]);
                if (cont) return String(cont).replace(/\.$/, '').trim();
                return s.componente || fallback;
            };

            if (lecItem.jornWeek && Array.isArray(lecItem.jornWeek.rows)) {
                lecItem.jornWeek.rows.forEach(r => {
                    if (!r || r.isExamen || r.isActividadEscolar) return;
                    const dayShort = r.dia ? r.dia.slice(0, 3) : '';
                    const fShort = this._formatFechaCorta(r.fecha);
                    const when = [dayShort, fShort].filter(Boolean).join(' ');
                    if (Array.isArray(r.sesionesData) && r.sesionesData.length) {
                        const catSesiones = (lecItem.catLec && Array.isArray(lecItem.catLec.sesiones)) ? lecItem.catLec.sesiones : [];
                        r.sesionesData.forEach((origS, si) => {
                            const fracKey = String((origS && (origS.sesion || origS.fraccion)) || '').trim();
                            const catMatch = catSesiones.find(cs => cs && String(cs.sesion || cs.fraccion || '').trim() === fracKey) || catSesiones[allSessions.length] || null;
                            const s = Object.assign({}, catMatch || {}, origS || {}, {
                                _jornDia: r.dia || '',
                                _jornFecha: r.fecha || ''
                            });
                            if (catMatch) {
                                if (catMatch.componente) s.componente = catMatch.componente;
                                if (catMatch.bloque_curricular) s.bloque_curricular = catMatch.bloque_curricular;
                                if (catMatch.momento_libro) s.momento_libro = catMatch.momento_libro;
                                if (catMatch.objetivo_operativo_clase) s.objetivo_operativo_clase = catMatch.objetivo_operativo_clase;
                                if ((!Array.isArray(s.contenidos_conceptuales) || !s.contenidos_conceptuales.length) && Array.isArray(catMatch.contenidos_conceptuales)) s.contenidos_conceptuales = catMatch.contenidos_conceptuales;
                                if ((!Array.isArray(s.contenidos_actitudinales) || !s.contenidos_actitudinales.length) && Array.isArray(catMatch.contenidos_actitudinales)) s.contenidos_actitudinales = catMatch.contenidos_actitudinales;
                                if (Array.isArray(catMatch.evaluacion_sesion) && catMatch.evaluacion_sesion.length) s.evaluacion_sesion = catMatch.evaluacion_sesion;
                                if (!s.secuencia_didactica && catMatch.secuencia_didactica) s.secuencia_didactica = catMatch.secuencia_didactica;
                            }
                            allSessions.push(s);
                            const rawTopicTitle = extractSessionTopicTitle(s, lecItem.titulo);
                            const topicTitle = isIng ? (simplifyEnTitle(rawTopicTitle) || rawTopicTitle) : rawTopicTitle;
                            const frac = s.sesion || s.fraccion || r.hc || '';
                            const pags = s.paginas ? `Págs. ${s.paginas}` : (r.paginasLibro ? `Págs. ${r.paginasLibro}` : '');
                            sessionTopics.push({
                                key: `jrow_${r.id || ''}_${si}_${frac}`,
                                title: topicTitle,
                                label: `${frac ? 'Sesión ' + frac : 'Clase'}${when ? ` (${when})` : ''} — ${topicTitle}`,
                                sesiones: [s],
                                jornRow: r,
                                fecha: r.fecha || '',
                                paginas: pags
                            });
                        });
                    } else if (Array.isArray(r.subRowsData) && r.subRowsData.length) {
                        r.subRowsData.forEach((sr, si) => {
                            const firstComp = String(sr.componente || r.componentes || '').split(/\r?\n+/)[0].trim();
                            const topicTitle = firstComp || lecItem.titulo;
                            sessionTopics.push({
                                key: `jsub_${r.id || ''}_${si}`,
                                title: topicTitle,
                                label: `${sr.hc ? 'Sesión ' + sr.hc : 'Clase'}${when ? ` (${when})` : ''} — ${topicTitle}`,
                                sesiones: [],
                                jornRow: r,
                                subRow: sr,
                                fecha: r.fecha || '',
                                paginas: r.paginasLibro ? `Págs. ${r.paginasLibro}` : ''
                            });
                        });
                    } else {
                        const firstComp = String(r.componentes || '').split(/\r?\n+/)[0].trim();
                        const topicTitle = firstComp || lecItem.titulo;
                        sessionTopics.push({
                            key: `jday_${r.id || sessionTopics.length}`,
                            title: topicTitle,
                            label: `${r.hc ? 'Sesión ' + r.hc : 'Clase'}${when ? ` (${when})` : ''} — ${topicTitle}`,
                            sesiones: [],
                            jornRow: r,
                            fecha: r.fecha || '',
                            paginas: r.paginasLibro ? `Págs. ${r.paginasLibro}` : ''
                        });
                    }
                });
            }

            if (!sessionTopics.length && lecItem.catLec) {
                const cl = lecItem.catLec;
                if (Array.isArray(cl.sesiones) && cl.sesiones.length) {
                    cl.sesiones.forEach((s, si) => {
                        allSessions.push(s);
                        const rawTopicTitle = extractSessionTopicTitle(s, cl.titulo);
                        const topicTitle = isIng ? (simplifyEnTitle(rawTopicTitle) || rawTopicTitle) : rawTopicTitle;
                        const frac = s.sesion || s.fraccion || `${si + 1}/${cl.sesiones.length}`;
                        const pagSuffix = (!isIng && s.paginas) ? ` (Pág. ${s.paginas})` : '';
                        sessionTopics.push({
                            key: `cses_${si}_${frac}`,
                            title: topicTitle,
                            label: `Sesión ${frac}${pagSuffix} — ${topicTitle}`,
                            sesiones: [s],
                            jornRow: null,
                            fecha: '',
                            paginas: s.paginas ? `Págs. ${s.paginas}` : ''
                        });
                    });
                } else if (Array.isArray(cl.contenidos) && cl.contenidos.length) {
                    cl.contenidos.forEach((c, ci) => {
                        (c.items || []).forEach((it, ii) => {
                            const title = `${c.categoria}: ${it}`;
                            sessionTopics.push({
                                key: `ccont_${ci}_${ii}`,
                                title,
                                label: `${c.categoria} — ${it}`,
                                sesiones: [],
                                jornRow: null,
                                fecha: '',
                                paginas: cl.pagina_guia ? `Pág. ${cl.pagina_guia}` : ''
                            });
                        });
                    });
                }
            } else if (!allSessions.length && lecItem.catLec && Array.isArray(lecItem.catLec.sesiones)) {
                lecItem.catLec.sesiones.forEach(s => allSessions.push(s));
            }

            if (!sessionTopics.length && lecItem.stdItem) {
                const st = lecItem.stdItem;
                sessionTopics.push({
                    key: 'std_0',
                    title: st.tema || lecItem.titulo,
                    label: `${st.bloque ? st.bloque + ' — ' : ''}${st.tema || lecItem.titulo}`,
                    sesiones: [],
                    jornRow: null,
                    stdItem: st,
                    fecha: '',
                    paginas: st.paginas || ''
                });
            }

            const countLbl = sessionTopics.length || 1;
            const sesWord = countLbl === 1 ? 'sesión' : 'sesiones';
            const chapTagAll = (isIng && lecItem.catLec && lecItem.catLec.chapter) ? `Chapter ${lecItem.catLec.chapter}` : `Lección ${lecItem.num}`;
            const allTitle = isIng
                ? `${chapTagAll}: ${lecItem.titulo}`
                : `Lección ${lecItem.num}: ${lecItem.titulo}${lecItem.lectura ? ' / Lectura: ' + lecItem.lectura : ''}`;
            const shortEnTitle = isIng
                ? (String(lecItem.titulo || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || lecItem.titulo)
                : lecItem.titulo;
            const options = [
                {
                    key: '__ALL__',
                    isAll: true,
                    title: allTitle,
                    label: isIng
                        ? (d.modo === 'plan_semanal'
                            ? `Chapter completo (${countLbl} ${sesWord})`
                            : `Tema completo: ${shortEnTitle} (${countLbl} ${sesWord})`)
                        : (d.modo === 'plan_semanal'
                            ? `Toda la semana / Lección completa (${countLbl} ${sesWord})`
                            : `Lección completa: ${lecItem.titulo} (${countLbl} ${sesWord})`),
                    sesiones: allSessions,
                    fecha: (sessionTopics[0] && sessionTopics[0].fecha) || '',
                    paginas: lecItem.catLec && lecItem.catLec.paginas_libro
                        ? `Págs. ${lecItem.catLec.paginas_libro}`
                        : (lecItem.catLec && lecItem.catLec.pagina_guia ? `Pág. ${lecItem.catLec.pagina_guia}` : '')
                },
                ...sessionTopics,
                {
                    key: '__CUSTOM__',
                    isCustom: true,
                    title: '',
                    label: '✎ Otro tema (escribir manualmente)...'
                }
            ];
            return { lecItem, allSessions, options };
        },

        _toIntPct: function (v) {
            const n = parseFloat(String(v == null ? '' : v).replace(/[^\d.]/g, ''));
            if (!n || isNaN(n) || n <= 0) return 0;
            return Math.max(1, Math.round(n));
        },

        _buildEvalFromSesiones: function (sesiones) {
            const diag = [], form = [], sum = [], acts = [];
            let totalPct = 0;
            (sesiones || []).forEach(s => {
                const list = Array.isArray(s && s.evaluacion_sesion) ? s.evaluacion_sesion : [];
                list.forEach(ev => {
                    const secStr = String(ev.seccion_libro || ev.nombre_corto || '').trim();
                    const pagMatch = secStr.match(/P[áa]g\.?\s*([\d,\s-]+)/i);
                    const pagina = (pagMatch && pagMatch[1]) ? pagMatch[1].trim() : (s.paginas || '');
                    const valNum = this._toIntPct(ev.valor);
                    const insArr = [];
                    if (ev.texto_docente_plan) insArr.push(ev.texto_docente_plan);
                    if (ev.producto_evidencia) insArr.push(`**Evidencia:** ${ev.producto_evidencia}`);
                    if (Array.isArray(ev.criterios_calificacion) && ev.criterios_calificacion.length) {
                        ev.criterios_calificacion.forEach(c => insArr.push(`• ${c}`));
                    }
                    const entry = {
                        seccion: secStr.replace(/\s*\(P[áa]g\.?[^)]+\)/i, '').trim() || ev.nombre_corto || 'Actividad',
                        pagina,
                        instrucciones: insArr,
                        puntaje_individual: valNum,
                        rubro: ev.rubro_iii_ciclo || '',
                        instrumento: ev.instrumento || ''
                    };
                    const mom = String(ev.momento || '').toLowerCase();
                    if (mom.includes('diagn')) diag.push(entry);
                    else if (mom.includes('sumat')) sum.push(entry);
                    else form.push(entry);
                    if (valNum > 0) {
                        totalPct += valNum;
                        acts.push({
                            momento: ev.momento || 'Formativa',
                            seccion: entry.seccion,
                            rubro: ev.rubro_iii_ciclo || 'Actividades de Aula',
                            instrumento: ev.instrumento || '',
                            puntaje_individual: valNum
                        });
                    }
                });
            });
            return {
                evaluacionJson: (diag.length || form.length || sum.length) ? { diagnostica: diag, formativa: form, sumativa: sum } : null,
                evaluacionCuadratura: acts.length ? { total_acumulado_leccion: Number(totalPct.toFixed(3)), actividades: acts } : null
            };
        },

        selectUnidad: function (val) {
            const d = this.draft;
            d.unidadNum = val ? Number(val) : '';
            d.leccionNum = '';
            d.temaKey = '';
            d.tema = '';
            d.temaCustom = '';
            d.estandar = '';
            d.bloque = '';
            d.unidad = '';
            d.paginas = '';
            d.fecha = '';
            d.sesionesData = [];
            d.evaluacionCuadratura = null;
            d.evaluacionJson = null;
            d.fromJornalizacion = false;
            d.catalogKey = '';
            d.jornalizacionId = '';
            this.render();
            if (d.unidadNum && !this._hasRequiredJornalizacion()) {
                this.showJornRequiredModal();
            }
        },

        selectLeccion: function (val) {
            const d = this.draft;
            if (val === '__CUSTOM__') {
                d.leccionNum = '__CUSTOM__';
                d.temaKey = '__CUSTOM__';
                d.unidad = d.unidadNum ? `Unidad ${d.unidadNum}` : '';
                d.tema = d.temaCustom || '';
                this.render();
                return;
            }
            d.leccionNum = val ? Number(val) : '';
            d.temaKey = '';
            d.tema = '';
            d.temaCustom = '';
            d.estandar = '';
            d.bloque = '';
            d.paginas = '';
            d.fecha = '';
            d.sesionesData = [];
            d.evaluacionCuadratura = null;
            d.evaluacionJson = null;
            if (d.unidadNum && d.leccionNum) {
                d.catalogKey = `${d.unidadNum}-${d.leccionNum}`;
                d.unidad = `Unidad ${d.unidadNum}, Lección ${d.leccionNum}`;
                const info = this._getTopicsForSelection(d, d.unidadNum, d.leccionNum);
                const jw = info && info.lecItem && info.lecItem.jornWeek;
                if (jw && Array.isArray(jw.rows)) {
                    const firstActive = jw.rows.find(r => r && !r.isActividadEscolar && !r.isExamen && r.fecha) || jw.rows.find(r => r && r.fecha);
                    if (firstActive && firstActive.fecha) d.fecha = String(firstActive.fecha).slice(0, 10);
                }
                if (this.draft.modo === 'plan_semanal') {
                    d.temaKey = '__ALL__';
                    this._applyHierarchySelection(d.unidadNum, d.leccionNum, '__ALL__');
                }
            }
            this.render();
        },

        selectTema: function (key) {
            const d = this.draft;
            d.temaKey = key || '';
            if (key === '__CUSTOM__') {
                d.tema = d.temaCustom || '';
                this.render();
                return;
            }
            if (key) {
                this._applyHierarchySelection(d.unidadNum, d.leccionNum, key);
            } else {
                d.tema = '';
                d.sesionesData = [];
                d.estandar = '';
                d.bloque = '';
                d.evaluacionCuadratura = null;
                d.evaluacionJson = null;
            }
            this.render();
        },

        _applyHierarchySelection: function (unidadNum, leccionNum, temaKey) {
            const d = this.draft;
            const info = this._getTopicsForSelection(d, unidadNum, leccionNum);
            const lecItem = info.lecItem;
            if (!lecItem) return;
            const opt = info.options.find(o => o.key === temaKey) || info.options[0];
            if (!opt || opt.isCustom) return;

            const uNum = Number(unidadNum);
            const lNum = Number(leccionNum);
            const selectedSesiones = opt.isAll
                ? (info.allSessions && info.allSessions.length ? info.allSessions : ((lecItem.catLec && Array.isArray(lecItem.catLec.sesiones)) ? lecItem.catLec.sesiones : []))
                : (Array.isArray(opt.sesiones) ? opt.sesiones : []);

            d.unidadNum = uNum;
            d.leccionNum = lNum;
            d.temaKey = opt.key;
            d.fromJornalizacion = Boolean(lecItem.jornWeek);
            d.jornalizacionId = (lecItem.jorn && lecItem.jorn.id) || '';
            d.catalogKey = lecItem.key;
            d.leccionTitulo = lecItem.titulo || '';
            const lectBase = lecItem.lectura || (lecItem.catLec && (lecItem.catLec.lectura_base || lecItem.catLec.lectura)) || '';
            d.lecturaBase = lectBase;
            d.lecturasSugeridas = this._extractLecturasSugeridas(
                { lecturaBase: lectBase, lecturasSugeridas: (lecItem.catLec && lecItem.catLec.lecturas_sugeridas) || [] },
                null,
                selectedSesiones
            );
            const isEsp = String(d.asignatura || '').toLowerCase().includes('espa');
            const isIng = /ingl[eé]s|english/.test(String(d.asignatura || '').toLowerCase());
            d.unidad = (isIng && lecItem.catLec && lecItem.catLec.chapter) ? `Unidad ${uNum}, Chapter ${lecItem.catLec.chapter}` : `Unidad ${uNum}, Lección ${lNum}`;
            const chapTag = (isIng && lecItem.catLec && lecItem.catLec.chapter) ? `Chapter ${lecItem.catLec.chapter}` : `Lección ${lNum}`;
            d.tema = opt.isAll ? opt.title : `${opt.title} (${chapTag}: ${lecItem.titulo})`;
            d.paginas = opt.paginas || '';

            const gNumLibro = this._normalizeGradoNum(d.grado);
            const isSoc = /social|ccss|eess/.test(String(d.asignatura || '').toLowerCase());
            if (isEsp && gNumLibro === '9') d.libro = 'Libro del Estudiante de Español de Noveno Grado';
            else if (isEsp && gNumLibro === '7') d.libro = 'Libro del Estudiante de Español de Séptimo Grado';
            else if (isEsp) d.libro = 'Libro del Estudiante de Español de Octavo Grado';
            else if (isIng) d.libro = 'Side by Side 1 (Third Edition)';
            else if (isSoc && gNumLibro === '9') d.libro = 'Libro para Estudiantes Ciencias Sociales 9no grado (SEDUC / UPNFM)';
            else if (opt.stdItem && opt.stdItem.libro) d.libro = opt.stdItem.libro;

            // Fecha desde fila de jornalización o primera sesión activa
            if (opt.fecha) {
                d.fecha = String(opt.fecha).slice(0, 10);
            } else if (lecItem.jornWeek && Array.isArray(lecItem.jornWeek.rows)) {
                const firstActive = lecItem.jornWeek.rows.find(r => r && !r.isActividadEscolar && !r.isExamen && r.fecha) || lecItem.jornWeek.rows.find(r => r && r.fecha);
                if (firstActive && firstActive.fecha) d.fecha = String(firstActive.fecha).slice(0, 10);
            }
            else if (lecItem.jornWeek && Array.isArray(lecItem.jornWeek.rows)) {
                const actRow = lecItem.jornWeek.rows.find(r => r && !r.isExamen && !r.isActividadEscolar && r.fecha);
                if (actRow) d.fecha = actRow.fecha;
            } else {
                const jFecha = this._findDateFromJornalizacion(uNum, lNum);
                if (jFecha) d.fecha = jFecha;
            }

            // Estándares
            const stdSet = [];
            selectedSesiones.forEach(s => {
                const st = (s && (s.estandar_nacional || s.estandar_asociado)) || '';
                if (st && !stdSet.includes(st)) stdSet.push(st);
            });
            if (stdSet.length) {
                d.estandar = stdSet.map((s, i) => `${i + 1}. ${s}`).join('\n');
            } else if (opt.subRow && opt.subRow.estandar) {
                d.estandar = opt.subRow.estandar;
            } else if (opt.jornRow && opt.jornRow.estandar) {
                d.estandar = opt.jornRow.estandar;
            } else if (lecItem.catLec && Array.isArray(lecItem.catLec.estandares)) {
                d.estandar = lecItem.catLec.estandares.map((s, i) => `${i + 1}. ${s}`).join('\n');
            } else if (opt.stdItem && opt.stdItem.estandar) {
                d.estandar = opt.stdItem.estandar;
            }

            // Contenidos / Componentes
            if (selectedSesiones.length) {
                const grouped = new Map();
                selectedSesiones.forEach(s => {
                    const comp = String((s && (s.componente || s.bloque_curricular)) || 'Contenido').trim();
                    const items = (Array.isArray(s && s.contenidos_conceptuales) && s.contenidos_conceptuales.length)
                        ? s.contenidos_conceptuales
                        : (Array.isArray(s && s.contenidos_especificos) ? s.contenidos_especificos : []);
                    if (!grouped.has(comp)) grouped.set(comp, []);
                    const arr = grouped.get(comp);
                    items.forEach(it => { if (it && !arr.includes(it)) arr.push(it); });
                });
                d.bloque = Array.from(grouped.entries()).map(([k, v]) => `${k}: ${v.join(' · ')}`).join('\n');
            } else if (opt.subRow && opt.subRow.componente) {
                d.bloque = opt.subRow.componente;
            } else if (opt.jornRow && opt.jornRow.componentes) {
                d.bloque = opt.jornRow.componentes;
            } else if (lecItem.catLec && Array.isArray(lecItem.catLec.contenidos)) {
                d.bloque = lecItem.catLec.contenidos.map(c => `${c.categoria}: ${(c.items || []).join(' · ')}`).join('\n');
            } else if (opt.stdItem) {
                d.bloque = opt.stdItem.bloque || opt.title;
            }

            // Expectativas
            const expSet = [];
            selectedSesiones.forEach(s => {
                const ex = (s && s.expectativa_logro) || '';
                if (ex && !expSet.includes(ex)) expSet.push(ex);
            });
            if (expSet.length) d.expectativas = expSet;
            else if (lecItem.catLec && Array.isArray(lecItem.catLec.expectativas_logro)) d.expectativas = lecItem.catLec.expectativas_logro;
            else if (opt.jornRow && Array.isArray(opt.jornRow.expectativas)) d.expectativas = opt.jornRow.expectativas;
            else if (opt.stdItem && opt.stdItem.expectativa) d.expectativas = [opt.stdItem.expectativa];
            else d.expectativas = [];

            // Materiales
            const matSet = [];
            selectedSesiones.forEach(s => {
                const arr = (Array.isArray(s && s.materiales) && s.materiales.length) ? s.materiales : (Array.isArray(s && s.materiales_sesion) ? s.materiales_sesion : []);
                arr.forEach(m => { if (m && !matSet.includes(m)) matSet.push(m); });
            });
            if (!matSet.length && lecItem.catLec) {
                const cm = lecItem.catLec.materiales_consolidados || lecItem.catLec.materiales || [];
                cm.forEach(m => { if (m && !matSet.includes(m)) matSet.push(m); });
            }
            if (!matSet.length && opt.jornRow && Array.isArray(opt.jornRow.materiales)) {
                opt.jornRow.materiales.forEach(m => { if (m && !matSet.includes(m)) matSet.push(m); });
            }
            const matsFinal = matSet.length ? matSet : ['Libro de texto', 'Cuaderno', 'Lápiz'];
            d.materialesCatalogo = matsFinal.slice();
            d.materiales = matsFinal.slice();

            // Evaluación (v5 evaluacion_sesion prioritario, fallback legado)
            const evFromSes = selectedSesiones.length ? this._buildEvalFromSesiones(selectedSesiones) : { evaluacionJson: null, evaluacionCuadratura: null };
            if (evFromSes.evaluacionJson || evFromSes.evaluacionCuadratura) {
                d.evaluacionJson = evFromSes.evaluacionJson;
                d.evaluacionCuadratura = evFromSes.evaluacionCuadratura;
                if (evFromSes.evaluacionCuadratura && evFromSes.evaluacionCuadratura.total_acumulado_leccion > 0) {
                    d.puntajeSace = Number(evFromSes.evaluacionCuadratura.total_acumulado_leccion.toFixed(2));
                }
            } else if (lecItem.catLec) {
                d.evaluacionJson = lecItem.catLec.evaluacion || null;
                d.evaluacionCuadratura = lecItem.catLec.evaluacion_cuadratura ? JSON.parse(JSON.stringify(lecItem.catLec.evaluacion_cuadratura)) : null;
            } else if (opt.jornRow) {
                d.evaluacionJson = opt.jornRow.evaluacionJson || null;
                d.evaluacionCuadratura = opt.jornRow.evaluacionCuadratura ? JSON.parse(JSON.stringify(opt.jornRow.evaluacionCuadratura)) : null;
            } else {
                d.evaluacionJson = null;
                d.evaluacionCuadratura = null;
            }

            d.sesionesData = selectedSesiones;
            d.capsulasTeoricas = (lecItem.catLec && lecItem.catLec.capsulas_teoricas) || (opt.jornRow && opt.jornRow.capsulasTeoricas) || null;
            d.bancoItemesPro = (lecItem.catLec && (lecItem.catLec.banco_itemes_pro || lecItem.catLec.banco_items || lecItem.catLec.banco_itemes)) || (opt.jornRow && opt.jornRow.bancoItemesPro) || null;
            d.ejeTransversalDcnb = (lecItem.catLec && lecItem.catLec.eje_transversal_dcnb) || (opt.jornRow && opt.jornRow.ejeTransversalDcnb) || null;
            d.eje = (d.ejeTransversalDcnb && d.ejeTransversalDcnb.eje) || this._inferEjeTransversal(d.tema, d.estandar, d.bloque, d.asignatura);

            const activeCat = this._getCatalogFor(d.asignatura, d.grado);
            d.bancoExamenParcial = (activeCat && activeCat.banco_examen_parcial) || (opt.jornRow && opt.jornRow.bancoExamenParcial) || null;
            const uObj = (activeCat && Array.isArray(activeCat.unidades))
                ? activeCat.unidades.find(u => Number(u.unidad) === uNum)
                : null;
            d.indicadoresUnidad = (uObj && Array.isArray(uObj.indicadores_logro)) ? uObj.indicadores_logro : [];
        },

        _findDateFromJornalizacion: function (unidadNum, leccionNum) {
            try {
                const jDraft = (window.Views && Views.Jornalizacion && Views.Jornalizacion.draft) || null;
                const weeks = jDraft && Array.isArray(jDraft.weeks) ? jDraft.weeks : [];
                const wk = weeks[Number(leccionNum) - 1];
                if (wk && Array.isArray(wk.rows) && wk.rows[0] && wk.rows[0].fecha) return wk.rows[0].fecha;
                const hist = JSON.parse(localStorage.getItem('a360_jornalizaciones_v1') || '[]') || [];
                const h = hist[0];
                if (h && Array.isArray(h.weeks) && h.weeks[Number(leccionNum) - 1] && h.weeks[Number(leccionNum) - 1].rows && h.weeks[Number(leccionNum) - 1].rows[0]) {
                    return h.weeks[Number(leccionNum) - 1].rows[0].fecha || '';
                }
            } catch (_) {}
            return '';
        },

        pickCatalogLesson: function (key) {
            const cat = this._getCatalogFor(this.draft && this.draft.asignatura, this.draft && this.draft.grado);
            if (!key || !cat || !Array.isArray(cat.lecciones)) return;
            const [uStr, lStr] = String(key).split('-');
            this.draft.unidadNum = Number(uStr) || '';
            this.draft.leccionNum = Number(lStr) || '';
            this.draft.temaKey = '__ALL__';
            this._applyHierarchySelection(this.draft.unidadNum, this.draft.leccionNum, '__ALL__');
            this.render();
        },

        updateEvalActivityScore: function (actIdx, val) {
            const acts = this.draft && this.draft.evaluacionCuadratura && this.draft.evaluacionCuadratura.actividades;
            if (!Array.isArray(acts) || !acts[actIdx]) return;
            acts[actIdx].puntaje_individual = Math.max(0, Number(val) || 0);
            const sum = acts.reduce((acc, a) => acc + (Number(a.puntaje_individual) || 0), 0);
            this.draft.evaluacionCuadratura.total_acumulado_leccion = Number(sum.toFixed(3));
            this.draft.puntajeSace = Number(sum.toFixed(2)) || this.draft.puntajeSace;
            const totEl = document.getElementById('pl-eval-total-lbl');
            if (totEl) totEl.textContent = `${this.draft.evaluacionCuadratura.total_acumulado_leccion}%`;
        },

        _fitTa: function (el) {
            if (!el) return;
            el.style.height = 'auto';
            el.style.height = Math.max(28, el.scrollHeight + 2) + 'px';
        },

        _autoResizeTextareas: function (root) {
            if (!root) return;
            root.querySelectorAll('textarea.pl-edit').forEach(ta => this._fitTa(ta));
        },

        _inferEjeTransversal: function (tema, estandar, bloque, asignatura) {
            const txt = `${tema || ''} ${estandar || ''} ${bloque || ''} ${asignatura || ''}`.toLowerCase();
            if (/democra|ciudadan|debate|mesa redonda|foro|conversaci|intercambio oral|derech|deber|asamblea|acta|carta|opini|argument|persuas|respeto|convivencia|comunic/.test(txt)) {
                return 'Democracia Participativa';
            }
            if (/trabajo|técnic|científic|proyect|emprend|econom|oficio|estadíst|presupuest|proceso|instruc|informe|manual|noticia|periódic/.test(txt)) {
                return 'Trabajo';
            }
            return 'Identidad';
        },

        _parseStandardsList: function (raw) {
            const s = String(raw || '').trim();
            if (!s) return [];
            // Split by newlines or numbered markers like "1. ... 2. ..."
            let parts = s.split(/\r?\n+/).map(x => x.trim()).filter(Boolean);
            if (parts.length === 1) {
                const byNum = s.split(/(?=(?:^|\s)\d+\.\s+)/).map(x => x.trim()).filter(Boolean);
                if (byNum.length > 1) parts = byNum;
            }
            return parts.map(p => p.replace(/^\d+[\.\)\-]\s*/, '').trim()).filter(Boolean);
        },

        _renderRichText: function (raw) {
            return this._esc(raw)
                .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#0f172a;">$1</strong>')
                .replace(/\*([^*]+)\*/g, '<em>$1</em>');
        },

        _renderBulletMomentHtml: function (itemsOrText) {
            const arr = Array.isArray(itemsOrText)
                ? itemsOrText.filter(Boolean)
                : String(itemsOrText || '').split(/\r?\n+/).map(s => s.trim()).filter(Boolean);
            if (!arr.length) return '';
            return `<ul style="margin:4px 0 0 18px;padding:0;display:flex;flex-direction:column;gap:5px;font-size:13px;line-height:1.5;color:#1e293b;">${arr.map(it => `<li>${this._renderRichText(it)}</li>`).join('')}</ul>`;
        },

        _renderMaterialesListHtml: function (mats) {
            const list = Array.isArray(mats) ? mats.filter(Boolean) : [];
            if (!list.length) return '';
            const checkSvg = `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" style="flex-shrink:0;margin-top:2px;"><circle cx="10" cy="10" r="9" fill="#e0f2fe" stroke="#0b4fa3" stroke-width="1.5"/><path d="M6.2 10.3l2.4 2.4 5.2-5.4" stroke="#0b4fa3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
            return `<ul style="list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px;">${list.map(x => `<li style="display:flex;align-items:flex-start;gap:8px;font-size:13px;color:#1e293b;line-height:1.4;">${checkSvg}<span>${this._esc(x)}</span></li>`).join('')}</ul>`;
        },

        _renderEvalStructuredHtml: function (items, fallbackText) {
            if (!Array.isArray(items) || !items.length) {
                return `<div style="font-size:13px;line-height:1.5;color:#1e293b;white-space:pre-line;">${this._renderRichText(fallbackText || '')}</div>`;
            }
            return `<div style="display:grid;gap:10px;margin-top:5px;">${items.map(item => {
                const secClean = String(item.seccion || '').replace(/\*\*/g, '').trim();
                const pagTxt = item.pagina ? `Pág. ${item.pagina}` : (item.paginas ? `Págs. ${item.paginas}` : '');
                const ptsBadge = (item.puntaje_individual != null && Number(item.puntaje_individual) > 0)
                    ? `<span style="background:#dcfce7;color:#166534;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;">${item.puntaje_individual}%</span>`
                    : '';
                const rubroBadge = item.rubro
                    ? `<span style="background:#f1f5f9;color:#475569;font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;">${this._esc(item.rubro)}</span>`
                    : '';
                const insArr = Array.isArray(item.instrucciones) ? item.instrucciones : [];
                const insHtml = insArr.length ? `
                    <div style="margin-top:5px;display:grid;gap:4px;font-size:12.8px;line-height:1.48;color:#1e293b;">
                        ${insArr.map(line => {
                            const isSub = /^\s*\d+\.\d+\./.test(line);
                            return `<div style="padding-left:${isSub ? '16px' : '0'};">${this._renderRichText(line.trim())}</div>`;
                        }).join('')}
                    </div>
                ` : '';
                const instHtml = item.instrumento ? `<div style="margin-top:4px;font-size:12px;color:#475569;"><strong>Instrumento:</strong> ${this._esc(item.instrumento)}</div>` : '';
                return `
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <strong style="font-size:13.5px;color:#0b4fa3;">${this._esc(secClean)}</strong>
                            ${pagTxt ? `<span style="background:#e0f2fe;color:#0369a1;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;">${this._esc(pagTxt)}</span>` : ''}
                            ${ptsBadge}
                            ${rubroBadge}
                        </div>
                        ${instHtml}
                        ${insHtml}
                    </div>
                `;
            }).join('')}</div>`;
        },

        _cleanLibro: function (raw) {
            return String(raw || '')
                .replace(/\s*\([^)]*(?:Secretar[ií]a\s+de\s+Educaci[oó]n|UPNFM)[^)]*\)/gi, '')
                .replace(/\s*[-–—]\s*(?:Secretar[ií]a\s+de\s+Educaci[oó]n|UPNFM).*$/gi, '')
                .trim();
        },

        _formatTemaNatural: function (raw) {
            const txt = String(raw || '').trim();
            if (!txt) return '';
            const parts = txt.split(/\s*\/\s*(?=Lectura\s*:)/i);
            if (parts.length < 2) return txt;
            const leccion = parts[0].trim();
            const lectura = parts[1].replace(/^Lectura\s*:\s*/i, '').trim();
            return lectura ? `${leccion}, a partir de la lectura «${lectura}»` : leccion;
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

        _formatStandardsHtml: function (raw) {
            const items = this._parseStandardsList(raw);
            if (!items.length) return '';
            return `
                <div class="pl-std-box">
                    <div class="pl-std-title">Estándares</div>
                    <ol class="pl-std-list">
                        ${items.map(it => `<li>${this._esc(it)}</li>`).join('')}
                    </ol>
                </div>
            `;
        },

        _renderWizard: function () {
            const d = this.draft;
            const stepper = `
                <div class="pl-tabs">
                    ${[
                        { n: 1, lbl: '1. Datos' },
                        { n: 2, lbl: '2. Tema' },
                        { n: 3, lbl: '3. Recursos' },
                        { n: 4, lbl: '4. Generar' }
                    ].map(st => {
                        const cls = this.step === st.n ? 'active' : (this.step > st.n ? 'done' : '');
                        return `<button type="button" class="pl-tab ${cls}" onclick="Views.Planificacion.goStep(${st.n})">${this.step > st.n ? ((window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(12) : '✓ ') : ''}${st.lbl}</button>`;
                    }).join('')}
                </div>
            `;

            let content = '';
            if (this.step === 1) {
                const courses = this._getUniqueCourses();
                if (courses.length === 1 && !d.cursoId) {
                    d.cursoId = courses[0].id;
                    d.grado = courses[0].grado || courses[0].nombre || '';
                    d.seccion = courses[0].seccion || '';
                }
                const centers = this._getConfiguredCenters();
                content = `
                    <div class="pl-card pl-step1">
                        <div class="pl-mode-grid">
                            <button type="button" class="pl-mode-card ${d.modo !== 'plan_semanal' ? 'active' : ''}" onclick="Views.Planificacion.setModo('plan_diario')">
                                <span class="pl-mode-check">${(window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(17) : '✓'}</span>
                                <div class="pl-mode-ico"><i data-lucide="file-text" style="width:15px"></i></div>
                                <div style="min-width:0;flex:1;">
                                    <div style="font-weight:800;font-size:12.5px;color:#0f172a;line-height:1.2;white-space:normal;">Plan diario</div>
                                </div>
                            </button>
                            <button type="button" class="pl-mode-card ${d.modo === 'plan_semanal' ? 'active' : ''}" onclick="Views.Planificacion.setModo('plan_semanal')">
                                <span class="pl-mode-check">${(window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(17) : '✓'}</span>
                                <div class="pl-mode-ico"><i data-lucide="layers" style="width:15px"></i></div>
                                <div style="min-width:0;flex:1;">
                                    <div style="font-weight:800;font-size:12.5px;color:#0f172a;line-height:1.2;white-space:normal;">Plan semanal</div>
                                </div>
                            </button>
                        </div>

                        <div style="margin-bottom:7px;">
                            <label class="pl-lbl">Centro Educativo</label>
                            ${centers.length ? `
                                <select class="pl-sel" onchange="Views.Planificacion.selectCenter(this.value)">
                                    <option value="" ${!d.centro ? 'selected' : ''}>Seleccionar...</option>
                                    ${centers.map(ct => `<option value="${this._esc(ct.nombre)}" ${d.centro === ct.nombre ? 'selected' : ''}>${this._esc(this._formatCenterLabel(ct.nombre))}</option>`).join('')}
                                </select>
                            ` : `<input class="pl-inp" placeholder="Nombre del centro educativo" value="${this._esc(this._formatCenterLabel(d.centro))}" oninput="Views.Planificacion.draft.centro=this.value">
                                 <div style="font-size:11px;color:#64748b;margin-top:3px;">Sin centros guardados. <button type="button" onclick="Router.navigate('config')" style="background:none;border:none;color:#0b4fa3;font-weight:700;padding:0;cursor:pointer;text-decoration:underline;">Configurar</button></div>`}
                        </div>

                        <div class="pl-row-2col">
                            <div>
                                <label class="pl-lbl">Grado y sección</label>
                                ${courses.length ? `
                                    <select class="pl-sel" onchange="Views.Planificacion.selectCourse(this.value)">
                                        ${courses.length > 1 ? '<option value="">Seleccionar...</option>' : ''}
                                        ${courses.map(cr => `<option value="${this._esc(cr.id)}" ${d.cursoId === cr.id ? 'selected' : ''}>${this._esc(cr._label)}</option>`).join('')}
                                    </select>
                                ` : `<input class="pl-inp" placeholder="Ej. 8° · Sec. 1" value="${this._esc(d.grado)}" oninput="Views.Planificacion.draft.grado=this.value">`}
                            </div>
                            <div>
                                <label class="pl-lbl">Parcial</label>
                                <select class="pl-sel" onchange="Views.Planificacion.setField('parcial',this.value)">
                                    ${[
                                        { v: 'Parcial 1', l: 'I Parcial' },
                                        { v: 'Parcial 2', l: 'II Parcial' },
                                        { v: 'Parcial 3', l: 'III Parcial' },
                                        { v: 'Parcial 4', l: 'IV Parcial' }
                                    ].map(p => `<option value="${p.v}" ${d.parcial === p.v ? 'selected' : ''}>${p.l}</option>`).join('')}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label class="pl-lbl">Docente</label>
                            <input class="pl-inp" placeholder="Tu nombre" value="${this._esc(d.docente)}" oninput="Views.Planificacion.draft.docente=this.value">
                        </div>
                    </div>
                `;
            } else if (this.step === 2) {
                const asigs = this._getSavedSubjects();
                const rawAsig = String(d.asignatura || '').trim();
                const matchedAsig = rawAsig ? asigs.find(a => this._normText(a) === this._normText(rawAsig)) : null;
                if (matchedAsig) {
                    d.asignatura = matchedAsig;
                } else if (rawAsig) {
                    asigs.push(rawAsig);
                    d.asignatura = rawAsig;
                } else {
                    d.asignatura = '';
                }
                if (!d.unidadNum) d.unidadNum = this._normalizeParcialNum(d.parcial) || 1;
                const hasAsig = Boolean(d.asignatura && String(d.asignatura).trim());
                const isEsp = hasAsig && this._normText(d.asignatura).includes('espa');
                const isIng = hasAsig && (this._normText(d.asignatura).includes('ingl') || this._normText(d.asignatura).includes('english'));
                const gNumCfg = this._normalizeGradoNum(d.grado);
                if (isEsp && (!d.libro || /octavo|noveno|s[eé]ptimo/i.test(d.libro))) {
                    d.libro = gNumCfg === '9'
                        ? 'Libro del Estudiante de Español de Noveno Grado'
                        : (gNumCfg === '7' ? 'Libro del Estudiante de Español de Séptimo Grado' : 'Libro del Estudiante de Español de Octavo Grado');
                } else if (isIng && !d.libro) {
                    d.libro = 'Side by Side 1 (Third Edition)';
                }
                const catEspReady = hasAsig ? Boolean(this._getCatalogFor(d.asignatura, d.grado)) : false;

                const unitsList = hasAsig ? this._getUnitsForSelection(d) : [1, 2, 3, 4].map(n => ({ num: n, jorn: null }));
                const lessonsList = (hasAsig && d.unidadNum) ? this._getLessonsForSelection(d, d.unidadNum) : [];
                const activeJorn = (hasAsig && d.unidadNum) ? this._findMatchingJornalizacion(d.asignatura, d.grado, d.unidadNum, d.centro) : null;
                const topicBundle = (hasAsig && d.unidadNum && d.leccionNum)
                    ? this._getTopicsForSelection(d, d.unidadNum, d.leccionNum)
                    : { lecItem: null, options: [] };
                const topicOpts = topicBundle.options || [];

                // Detectar en qué otras unidades hay jornalización guardada para la misma asignatura/grado
                const otherJornUnits = (hasAsig && !activeJorn)
                    ? unitsList.filter(u => u.jorn).map(u => `Unidad ${u.num}`)
                    : [];

                const hasLockedStandards = Boolean(d.fromJornalizacion || (d.estandar && String(d.estandar).trim()));
                if (!d.eje || d.fromJornalizacion) {
                    d.eje = (d.ejeTransversalDcnb && d.ejeTransversalDcnb.eje)
                        ? d.ejeTransversalDcnb.eje
                        : this._inferEjeTransversal(d.tema, d.estandar, d.bloque, d.asignatura);
                }
                const stdCount = hasLockedStandards ? this._parseStandardsList(d.estandar).length : 0;
                const missingJorn = !hasAsig || !activeJorn;
                if (activeJorn && !d.fecha && Array.isArray(activeJorn.weeks)) {
                    const targetWk = d.leccionNum ? activeJorn.weeks.find(w => Number(w.semana) === Number(d.leccionNum)) : activeJorn.weeks.find(w => w && !w.locked);
                    const firstRow = targetWk && Array.isArray(targetWk.rows) ? (targetWk.rows.find(r => r && !r.isActividadEscolar && !r.isExamen && r.fecha) || targetWk.rows.find(r => r && r.fecha)) : null;
                    if (firstRow && firstRow.fecha) d.fecha = String(firstRow.fecha).slice(0, 10);
                }
                content = `
                    <div class="pl-card pl-step1">
                        ${!hasAsig ? `
                            <button type="button" onclick="Views.Planificacion.openSubjectModal()" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;background:#f0f9ff;border:1px solid #bae6fd;color:#0b4fa3;border-radius:10px;padding:6px 10px;font-size:11px;font-weight:800;margin-bottom:7px;cursor:pointer;text-align:left;line-height:1.3;">
                                <span>Elige la asignatura para cargar tu jornalización</span>
                                <span style="color:#0369a1;white-space:nowrap;flex-shrink:0;">Seleccionar ▾</span>
                            </button>
                        ` : (activeJorn ? `
                            <div style="display:flex;align-items:center;gap:6px;background:#ecfeff;border:1px solid #67e8f9;color:#0e7490;border-radius:10px;padding:5px 9px;font-size:11px;font-weight:700;margin-bottom:7px;line-height:1.25;">
                                ${(window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(16) : '<span style="color:#f97316;">✓</span>'}
                                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Jornalización · ${this._esc(activeJorn.asignatura)} · ${this._esc(activeJorn.grado || d.grado || '')} · ${this._esc(activeJorn.parcial)}</span>
                            </div>
                        ` : `
                            <button type="button" onclick="Views.Planificacion.showJornRequiredModal()" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:10px;padding:6px 10px;font-size:11px;font-weight:800;margin-bottom:7px;cursor:pointer;text-align:left;line-height:1.3;">
                                <span>⚠ El sistema no encontró ninguna jornalización para esta asignatura</span>
                                <span style="color:#ea580c;white-space:nowrap;flex-shrink:0;">Ir a Jornalización →</span>
                            </button>
                        `)}

                        <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8px;margin-bottom:7px;">
                            <div style="min-width:0;">
                                <label class="pl-lbl">Asignatura</label>
                                <button type="button" class="pl-sel" onclick="Views.Planificacion.openSubjectModal()" style="display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;cursor:pointer;">
                                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:${hasAsig ? '600' : '400'};color:${hasAsig ? '#0f172a' : '#64748b'};">${this._esc(hasAsig ? d.asignatura : 'Seleccionar...')}</span>
                                    <span style="font-size:11px;color:#64748b;flex-shrink:0;">▾</span>
                                </button>
                            </div>
                            <div style="min-width:0;">
                                <label class="pl-lbl">Unidad</label>
                                <select class="pl-sel" onchange="Views.Planificacion.selectUnidad(this.value)">
                                    <option value="">Seleccionar...</option>
                                    ${unitsList.map(u => `<option value="${u.num}" ${Number(d.unidadNum) === u.num ? 'selected' : ''}>Unidad ${u.num}${u.jorn ? ' ✓' : ''}</option>`).join('')}
                                </select>
                            </div>
                        </div>

                        <div style="margin-bottom:7px;">
                            <label class="pl-lbl">Lección</label>
                            <select class="pl-sel" onchange="Views.Planificacion.selectLeccion(this.value)" ${(!d.unidadNum || missingJorn) ? 'disabled' : ''}>
                                <option value="">${!hasAsig ? 'Primero elige asignatura...' : (missingJorn ? 'Requiere jornalización...' : (!d.unidadNum ? 'Elige unidad...' : (lessonsList.length ? 'Seleccionar...' : (isEsp && !catEspReady ? 'Cargando...' : 'Seleccionar...'))))}</option>
                                ${lessonsList.map(l => `<option value="${l.num}" ${Number(d.leccionNum) === l.num ? 'selected' : ''}>${this._esc(l.label)}</option>`).join('')}
                                ${!lessonsList.length && d.unidadNum && !missingJorn && !(isEsp && !catEspReady) ? `<option value="__CUSTOM__" ${d.leccionNum === '__CUSTOM__' ? 'selected' : ''}>✎ Tema manual...</option>` : ''}
                            </select>
                        </div>

                        <div style="margin-bottom:7px;">
                            <label class="pl-lbl">Tema</label>
                            ${d.leccionNum === '__CUSTOM__' ? `
                                <input class="pl-inp" ${missingJorn ? 'disabled' : ''} placeholder="Escribe el tema..." value="${this._esc(d.temaCustom || d.tema || '')}" oninput="Views.Planificacion.draft.temaCustom=this.value; Views.Planificacion.draft.tema=this.value;">
                            ` : `
                                <select class="pl-sel" onchange="Views.Planificacion.selectTema(this.value)" ${(!d.leccionNum || missingJorn) ? 'disabled' : ''}>
                                    <option value="">${missingJorn ? 'Requiere jornalización...' : (!d.leccionNum ? 'Elige lección...' : 'Seleccionar...')}</option>
                                    ${topicOpts.map(t => `<option value="${this._esc(t.key)}" ${d.temaKey === t.key ? 'selected' : ''}>${this._esc(t.label)}</option>`).join('')}
                                </select>
                            `}
                        </div>
                        ${d.leccionNum !== '__CUSTOM__' && d.temaKey === '__CUSTOM__' ? `
                            <div style="margin-bottom:7px;">
                                <input class="pl-inp" placeholder="Escribe el tema de la clase..." value="${this._esc(d.temaCustom || d.tema || '')}" oninput="Views.Planificacion.draft.temaCustom=this.value; Views.Planificacion.draft.tema=this.value;">
                            </div>
                        ` : ''}

                        <div style="display:grid;grid-template-columns:1.55fr 0.85fr;gap:8px;margin-bottom:7px;">
                            <div><label class="pl-lbl">Libro de texto</label><input class="pl-inp" placeholder="Libro del Estudiante..." value="${this._esc(d.libro)}" oninput="Views.Planificacion.draft.libro=this.value"></div>
                            <div><label class="pl-lbl">Páginas</label><input class="pl-inp" placeholder="Págs. 3-8" value="${this._esc(d.paginas || '')}" oninput="Views.Planificacion.draft.paginas=this.value"></div>
                        </div>

                        <div style="margin-bottom:7px;">
                            <label class="pl-lbl">Fecha</label>
                            <input type="date" class="pl-inp" value="${this._esc(d.fecha || '')}" oninput="Views.Planificacion.draft.fecha=this.value">
                        </div>

                        <div style="${hasLockedStandards ? 'margin-bottom:7px;' : ''}">
                            <label class="pl-lbl">Eje transversal</label>
                            <div style="min-height:36px;display:flex;align-items:center;padding:7px 10px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;font-size:12px;font-weight:800;color:#0b4fa3;line-height:1.3;white-space:normal;word-break:break-word;">
                                ${this._esc(d.eje || 'Identidad, Democracia y Trabajo')}
                            </div>
                        </div>

                        ${hasLockedStandards ? `
                            <details style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:6px 10px;font-size:12px;color:#0f172a;">
                                <summary style="cursor:pointer;font-weight:800;color:#0b4fa3;list-style:none;display:flex;align-items:center;justify-content:space-between;">
                                    <span>Estándares vinculados (${stdCount})</span>
                                    <span style="font-size:11px;font-weight:700;color:#0369a1;">Ver ▾</span>
                                </summary>
                                <ol class="pl-std-list" style="margin-top:6px;font-size:11.5px;line-height:1.4;">
                                    ${this._parseStandardsList(d.estandar).map(it => `<li>${this._esc(it)}</li>`).join('')}
                                </ol>
                            </details>
                        ` : ''}
                    </div>
                `;
            } else if (this.step === 3) {
                const baseMats = [
                    'Materiales básicos (pizarra, cuaderno)',
                    'Proyector / Smart TV',
                    'Materiales reciclados',
                    'Fichas impresas',
                    'Dispositivos digitales'
                ];
                const catMats = Array.isArray(d.materialesCatalogo) ? d.materialesCatalogo : [];
                const mats = Array.from(new Set([...catMats, ...baseMats]));
                const dims = (window.NormativasSACE && NormativasSACE[d.normativaKey] && NormativasSACE[d.normativaKey].dimensions)
                    ? NormativasSACE[d.normativaKey].dimensions
                    : [{ nombre: 'Actividades de Aula', porcentaje: 35 }, { nombre: 'Actividades Extra Aula', porcentaje: 10 }, { nombre: 'Valores y Actitudes', porcentaje: 10 }, { nombre: 'Exámenes Escritos / Prácticos', porcentaje: 40 }];
                content = `
                    <div class="pl-card pl-step1">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                            <div>
                                <span class="pl-lbl">Duración</span>
                                <div class="pl-chips">
                                    ${[40, 45, 60].map(m => `<button type="button" class="pl-chip ${d.minutos === m ? 'active' : ''}" onclick="Views.Planificacion.setField('minutos',${m})">${m} min</button>`).join('')}
                                </div>
                            </div>
                            <div style="display:flex;align-items:center;gap:8px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:6px 10px;">
                                <div style="font-weight:800;font-size:11.5px;color:#166534;line-height:1.15;">Zona rural</div>
                                <label class="pl-switch"><input type="checkbox" ${d.rural ? 'checked' : ''} onchange="Views.Planificacion.draft.rural=this.checked"><span class="pl-slider"></span></label>
                            </div>
                        </div>

                        <div style="margin-bottom:9px;">
                            <span class="pl-lbl">Materiales disponibles</span>
                            <div class="pl-chips" style="max-height:92px;overflow-y:auto;">
                                ${mats.map(m => `<button type="button" class="pl-chip ${d.materiales.includes(m) ? 'active' : ''}" onclick="Views.Planificacion.toggleMat('${m.replace(/'/g, "\\'")}')">${m}</button>`).join('')}
                            </div>
                        </div>

                        ${d.evaluacionCuadratura && Array.isArray(d.evaluacionCuadratura.actividades) && d.evaluacionCuadratura.actividades.length ? `
                            <div>
                                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                                    <span class="pl-lbl" style="margin:0;">Actividades de evaluación</span>
                                    <span id="pl-eval-total-lbl" class="pl-badge">${d.evaluacionCuadratura.total_acumulado_leccion || 0}%</span>
                                </div>
                                <div style="display:grid;gap:5px;max-height:145px;overflow-y:auto;padding-right:2px;">
                                    ${d.evaluacionCuadratura.actividades.map((act, idx) => `
                                        <div style="display:grid;grid-template-columns:1fr 66px;gap:6px;align-items:center;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;">
                                            <div style="font-size:11.5px;line-height:1.25;color:#1e293b;min-width:0;">
                                                <div style="font-weight:800;color:#0b4fa3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._esc(act.momento)} · ${this._esc(String(act.seccion || '').replace(/\*\*/g, ''))}</div>
                                                <div style="font-size:10.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._esc(act.rubro || '')}${act.instrumento ? ' — ' + this._esc(act.instrumento) : ''}</div>
                                            </div>
                                            <div>
                                                <input type="number" step="1" min="1" max="50" class="pl-inp" style="height:32px !important;min-height:32px !important;text-align:center;font-weight:800;padding:4px !important;font-size:12.5px !important;" value="${Math.max(1, Math.round(Number(act.puntaje_individual) || 1))}" oninput="Views.Planificacion.updateEvalActivityScore(${idx},this.value)">
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                        ` : `
                            <div style="display:grid;grid-template-columns:1.6fr 0.8fr;gap:8px;">
                                <div>
                                    <label class="pl-lbl">Dimensión de evaluación</label>
                                    <select class="pl-sel" onchange="Views.Planificacion.draft.dimensionSace=this.value">
                                        ${dims.map(dm => `<option value="${this._esc(dm.nombre)}" ${d.dimensionSace === dm.nombre ? 'selected' : ''}>${dm.nombre} (${dm.porcentaje}%)</option>`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label class="pl-lbl">Valor (pts)</label>
                                    <input type="number" min="1" max="50" class="pl-inp" value="${d.puntajeSace}" oninput="Views.Planificacion.draft.puntajeSace=+this.value||5">
                                </div>
                            </div>
                        `}
                    </div>
                `;
            } else {
                const temaDisplay = (d.tema && String(d.tema).trim()) ? d.tema : ((d.bloque && String(d.bloque).trim()) ? d.bloque : 'Según estándar seleccionado');
                const evalResumen = (d.evaluacionCuadratura && d.evaluacionCuadratura.total_acumulado_leccion)
                    ? `${d.evaluacionCuadratura.total_acumulado_leccion}% (${d.evaluacionCuadratura.actividades.length} act.)`
                    : `${d.dimensionSace} (${d.puntajeSace} pts)`;
                content = `
                    <div class="pl-card pl-step1">
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;font-size:12px;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;line-height:1.35;">
                            <div style="grid-column:1 / -1;"><strong style="color:#0b4fa3;">Centro:</strong> ${this._esc(this._formatCenterLabel(d.centro) || '—')}</div>
                            <div><strong style="color:#0b4fa3;">Jornada:</strong> ${this._esc(d.jornada || '—')}</div>
                            <div><strong style="color:#0b4fa3;">Grado:</strong> ${this._esc(d.grado || '—')}${d.seccion ? ' · Sec. ' + this._esc(d.seccion) : ''}</div>
                            <div><strong style="color:#0b4fa3;">Asignatura:</strong> ${this._esc(d.asignatura || '—')}</div>
                            <div><strong style="color:#0b4fa3;">Parcial:</strong> ${this._esc(d.parcial || '—')}</div>
                            <div><strong style="color:#0b4fa3;">Unidad:</strong> ${this._esc(d.unidad || (d.unidadNum ? 'Unidad ' + d.unidadNum : '—'))}</div>
                            <div><strong style="color:#0b4fa3;">Evaluación:</strong> ${this._esc(evalResumen)}</div>
                            <div style="grid-column:1 / -1;border-top:1px dashed #cbd5e1;padding-top:6px;"><strong style="color:#0b4fa3;">Tema:</strong> <span style="white-space:pre-line;">${this._esc(temaDisplay)}</span></div>
                        </div>
                    </div>
                `;
            }

            const genLbl = d.modo === 'jornalizacion' ? 'Generar Jornalización' : (d.modo === 'plan_semanal' ? 'Generar Plan Semanal' : 'Generar Plan Diario');
            const nav = `
                <div class="pl-nav">
                    ${this.step > 1 ? `<button type="button" class="pl-btn-back" onclick="Views.Planificacion.goStep(${this.step - 1})"><i data-lucide="arrow-left" style="width:15px"></i><span>Atrás</span></button>` : ''}
                    ${this.step < 4
                        ? `<button type="button" class="pl-btn-p" onclick="Views.Planificacion.goStep(${this.step + 1})"><span>Continuar</span><i data-lucide="arrow-right" style="width:17px"></i></button>`
                        : `<button type="button" id="pl-gen-btn" class="pl-btn-p" onclick="Views.Planificacion.generate()">${(typeof UI !== 'undefined' && UI.getAiSparkleIconSvg) ? UI.getAiSparkleIconSvg(17, true) : ''}<span>${genLbl}</span></button>`}
                </div>
            `;
            return stepper + content + nav;
        },

        prefillFromJornalizacion: function (payload) {
            const ejeObj = payload.ejeTransversalDcnb || null;
            const autoEje = (ejeObj && ejeObj.eje) ? ejeObj.eje : this._inferEjeTransversal(payload.tema, payload.estandar, payload.bloque, payload.asignatura);
            const catMats = Array.isArray(payload.materiales) && payload.materiales.length ? payload.materiales.slice() : null;
            const uMatch = String(payload.unidad || '').match(/Unidad\s*(\d+)/i);
            const lMatch = String(payload.unidad || payload.tema || '').match(/Lecci[oó]n\s*(\d+)/i);
            const uNum = uMatch ? Number(uMatch[1]) : this._normalizeParcialNum(payload.parcial);
            const lNum = lMatch ? Number(lMatch[1]) : '';
            this.draft = Object.assign(this._getContextDefaults(), {
                fromJornalizacion: true,
                modo: 'plan_diario',
                duracionTipo: '1 día',
                centro: payload.centro || '',
                jornada: payload.jornada || 'Matutina',
                docente: payload.docente || '',
                cursoId: payload.cursoId || '',
                grado: payload.grado || '',
                seccion: payload.seccion || '',
                asignatura: payload.asignatura || 'Español',
                parcial: payload.parcial || 'Parcial 1',
                unidadNum: uNum,
                leccionNum: lNum,
                temaKey: lNum ? '__ALL__' : '',
                bloque: payload.bloque || '',
                tema: payload.tema || '',
                estandar: payload.estandar || '',
                expectativa: payload.expectativa || '',
                evaluacionJornalizacion: payload.evaluacion || '',
                hcJornalizacion: payload.hc || '',
                fecha: payload.fecha || '',
                libro: this._cleanLibro(payload.libro || ''),
                unidad: payload.unidad || '',
                paginas: payload.paginas || '',
                codigoDcnb: payload.codigoDcnb || '',
                sesionesData: Array.isArray(payload.sesionesData) ? payload.sesionesData : [],
                evaluacionJson: payload.evaluacionJson || null,
                evaluacionCuadratura: payload.evaluacionCuadratura || null,
                capsulasTeoricas: payload.capsulasTeoricas || null,
                bancoItemesPro: payload.bancoItemesPro || null,
                ejeTransversalDcnb: ejeObj,
                expectativas: Array.isArray(payload.expectativas) ? payload.expectativas : [],
                indicadoresUnidad: Array.isArray(payload.indicadoresUnidad) ? payload.indicadoresUnidad : [],
                materialesCatalogo: catMats || [],
                materiales: catMats ? catMats.slice() : ['Materiales básicos (pizarra, cuaderno)'],
                eje: autoEje
            });
            this.viewMode = 'wizard';
            this.step = 2;
        },

        setModo: function (m) {
            this.draft.modo = m;
            this.draft.duracionTipo = m === 'plan_semanal' ? '1 semana' : (m === 'jornalizacion' ? 'Parcial' : '1 día');
            this.render();
        },

        selectCenter: function (nom) {
            this.draft.centro = nom;
            const ct = this._getConfiguredCenters().find(x => x.nombre === nom);
            if (ct && ct.jornada) this.draft.jornada = ct.jornada;
            this.render();
        },

        _getCycleSubjectsCatalog: function (gradoRaw, normativaKey) {
            const ciclo = this._formatCicloDcnb(gradoRaw, normativaKey);
            const map = {
                'Primer Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Artística', 'Educación Física y Deportes', 'Educación Cívica', 'Inglés'],
                'Segundo Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Artística', 'Educación Física y Deportes', 'Educación Cívica', 'Inglés', 'Tecnología'],
                'Tercer Ciclo': ['Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Educación Cívica', 'Inglés', 'Educación Artística', 'Educación Física y Deportes', 'Tecnología'],
                'Educación Media': ['Español / Lengua y Literatura', 'Matemáticas', 'Física', 'Química', 'Biología', 'Historia de Honduras', 'Filosofía', 'Sociología', 'Psicología', 'Inglés', 'Informática / Tecnología', 'Educación Física y Deportes', 'Educación Artística', 'Orientación Vocacional']
            };
            return { ciclo, list: map[ciclo] || map['Tercer Ciclo'] };
        },

        openSubjectModal: function (targetMode) {
            const isEval = targetMode === 'eval';
            const d = isEval ? (this._ensureEvalForm ? this._ensureEvalForm() : (this.evalForm || {})) : (this.draft || {});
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
            const { ciclo, list: cycleAll } = this._getCycleSubjectsCatalog(d.grado, d.normativaKey);
            const restCycle = cycleAll.filter(a => !quickNorms.has(norm(a)));

            const pickCall = isEval ? 'Views.Planificacion.selectEvalSubject' : 'Views.Planificacion.selectAsig';
            const addCall = isEval ? 'Views.Planificacion.addCustomSubject(\'eval\')' : 'Views.Planificacion.addCustomSubject()';

            const rowBtn = (asig) => {
                const isSel = norm(asig) === norm(cur);
                return `<button type="button" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); ${pickCall}('${asig.replace(/'/g, "\\'")}');" style="width:100%;text-align:left;padding:11px 10px;background:${isSel ? '#fff7ed' : 'transparent'};border:${isSel ? '1px solid #fed7aa' : 'none'};border-bottom:${isSel ? '1px solid #fed7aa' : '1px solid #f1f5f9'};border-radius:${isSel ? '12px' : '0'};font-size:14px;font-weight:${isSel ? '800' : '600'};color:${isSel ? '#c2410c' : '#0f172a'};cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;"><span>${this._esc(asig)}</span>${isSel ? ((window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(20) : '<span style="color:#f97316;">✓</span>') : ''}</button>`;
            };

            const html = `
                <div style="display:flex;flex-direction:column;gap:12px;max-height:66vh;overflow-y:auto;">
                    ${quickList.length ? `
                        <div>
                            <div style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:0.4px;text-transform:uppercase;margin-bottom:4px;">MIS ASIGNATURAS · ACCESO RÁPIDO</div>
                            <div>${quickList.map(rowBtn).join('')}</div>
                        </div>
                    ` : ''}
                    <div>
                        <div style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:0.4px;text-transform:uppercase;margin-bottom:4px;">ASIGNATURAS DEL CICLO · ${this._esc(ciclo.toUpperCase())} (${cycleAll.length})</div>
                        <div>${(restCycle.length ? restCycle : cycleAll).map(rowBtn).join('')}</div>
                    </div>
                    <button type="button" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); ${addCall};" style="width:100%;padding:11px 14px;border-radius:12px;border:none;background:#f1f5f9;color:#0b4fa3;font-size:13.5px;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:8px;">
                        <i data-lucide="pencil" style="width:15px;height:15px;"></i><span>Otra asignatura</span>
                    </button>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal('Seleccionar asignatura', html, '', { dialog: true, maxWidth: '380px', bodyPadding: '14px 16px' });
                setTimeout(() => { if (window.lucide) lucide.createIcons(); }, 40);
            }
        },

        addCustomSubject: function (targetMode) {
            const val = prompt('Escribe el nombre de la nueva asignatura:');
            if (!val || !val.trim()) return;
            const clean = val.trim();
            try {
                const list = JSON.parse(localStorage.getItem(STORAGE_SUBJECTS) || '[]') || [];
                if (!list.includes(clean)) { list.push(clean); localStorage.setItem(STORAGE_SUBJECTS, JSON.stringify(list)); }
            } catch (_) {}
            if (targetMode === 'eval') {
                this.selectEvalSubject(clean);
                return;
            }
            this.draft.asignatura = clean;
            this.draft.estandarIdx = -1;
            this.draft.leccionNum = '';
            this.draft.temaKey = '';
            this.draft.tema = '';
            this.draft.temaCustom = '';
            this.draft.estandar = '';
            this.draft.bloque = '';
            this.draft.sesionesData = [];
            this.draft.evaluacionCuadratura = null;
            this.draft.evaluacionJson = null;
            this.draft.fromJornalizacion = false;
            this.render();
            if (this.step === 2 && !this._hasRequiredJornalizacion()) {
                this.showJornRequiredModal();
            }
        },

        selectCourse: function (courseId) {
            const courses = this._getCoursesList();
            const cr = courses.find(x => x.id === courseId);
            this.draft.cursoId = courseId;
            if (cr) {
                this.draft.grado = cr.grado || cr.nombre || '';
                this.draft.seccion = cr.seccion || '';
                this.draft.centro = cr.centroEducativo || this.draft.centro;
                this.draft.jornada = cr.jornada || this.draft.jornada;
                if (cr.normativaSace) this.draft.normativaKey = cr.normativaSace;
                // No pre-seleccionar ninguna asignatura automáticamente: el docente la elige en el Paso 2
                this.draft.asignatura = '';
                this.draft.leccionNum = '';
                this.draft.temaKey = '';
                this.draft.tema = '';
                this.draft.estandar = '';
                this.draft.bloque = '';
                this.draft.sesionesData = [];
                this.draft.fromJornalizacion = false;
            }
            this.draft.unidadNum = this._normalizeParcialNum(this.draft.parcial) || 1;
            this.render();
        },

        _hasRequiredJornalizacion: function () {
            const d = this.draft || {};
            const uNum = Number(d.unidadNum || this._normalizeParcialNum(d.parcial) || 1);
            return Boolean(this._findMatchingJornalizacion(d.asignatura, d.grado, uNum, d.centro));
        },

        showJornRequiredModal: function () {
            const d = this.draft || {};
            const uNum = Number(d.unidadNum || this._normalizeParcialNum(d.parcial) || 1);
            const unitsList = this._getUnitsForSelection(d);
            const otherJornUnits = unitsList.filter(u => u.jorn).map(u => `Unidad ${u.num}`);
            const body = `
                <div style="display:flex;flex-direction:column;gap:10px;font-size:13px;line-height:1.45;color:#334155;">
                    <div style="display:flex;align-items:center;gap:10px;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:10px 12px;color:#9a3412;font-weight:800;">
                        <span style="font-size:18px;line-height:1;">⚠</span>
                        <span>Sin jornalización para esta asignatura</span>
                    </div>
                    <div>
                        El sistema no encontró ninguna jornalización para <strong>${this._esc(d.asignatura || 'esta asignatura')}</strong> (${this._esc(d.grado || 'tu grado')} · Unidad ${this._esc(uNum)}).
                    </div>
                    ${otherJornUnits.length ? `<div style="font-size:12px;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:8px 10px;">Ya tienes jornalización guardada en: <strong>${this._esc(otherJornUnits.join(', '))}</strong>.</div>` : ''}
                </div>
            `;
            const footer = `
                <div style="display:grid;grid-template-columns:1fr 1.35fr;gap:8px;width:100%;">
                    <button type="button" class="pl-btn-s" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Planificacion.openSubjectModal();">Otra asignatura</button>
                    <button type="button" class="pl-btn-p" style="background:linear-gradient(135deg,#ea580c 0%,#f97316 100%) !important;" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); if(window.Router) Router.navigate('jornalizacion');">Ir a Jornalización HN →</button>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal('Sin jornalización', body, footer, { dialog: true, maxWidth: '390px', bodyPadding: '14px 16px' });
            } else if (window.UI && UI.toast) {
                UI.toast('El sistema no encontró ninguna jornalización para esta asignatura.', 'warning');
            }
        },

        goStep: function (n) {
            const target = Math.max(1, Math.min(4, n));
            const hasAsig = Boolean(this.draft && this.draft.asignatura && String(this.draft.asignatura).trim());
            if (target > 2 && !hasAsig) {
                this.step = 2;
                this.render();
                this.openSubjectModal();
                return;
            }
            if (target > 2 && !this._hasRequiredJornalizacion()) {
                this.step = 2;
                this.render();
                this.showJornRequiredModal();
                return;
            }
            if (this.step === 2 && target > 2 && this.draft && this.draft.unidadNum && this.draft.leccionNum && !this.draft.temaKey) {
                this.draft.temaKey = '__ALL__';
                this._applyHierarchySelection(this.draft.unidadNum, this.draft.leccionNum, '__ALL__');
            }
            if (this.step === 1 && target === 2 && this.draft && !this.draft.unidadNum) {
                this.draft.unidadNum = this._normalizeParcialNum(this.draft.parcial) || 1;
            }
            this.step = target;
            this.render();
            if (target === 2 && hasAsig && !this._hasRequiredJornalizacion()) {
                this.showJornRequiredModal();
            }
            const cont = document.getElementById('content');
            if (cont) cont.scrollTop = 0;
        },
        setField: function (k, v) {
            this.draft[k] = v;
            if (k === 'parcial') {
                this.draft.estandarIdx = -1;
                this.draft.unidadNum = this._normalizeParcialNum(v) || 1;
            }
            this.render();
        },
        selectAsig: function (a) {
            this.draft.asignatura = String(a || '').trim();
            this.draft.estandarIdx = -1;
            if (!this.draft.unidadNum) this.draft.unidadNum = 1;
            this.draft.leccionNum = '';
            this.draft.temaKey = '';
            this.draft.tema = '';
            this.draft.temaCustom = '';
            this.draft.estandar = '';
            this.draft.bloque = '';
            this.draft.unidad = '';
            this.draft.libro = '';
            this.draft.paginas = '';
            this.draft.fecha = '';
            this.draft.sesionesData = [];
            this.draft.evaluacionCuadratura = null;
            this.draft.evaluacionJson = null;
            this.draft.fromJornalizacion = false;
            this.render();
            if (this.step === 2 && !this._hasRequiredJornalizacion()) {
                this.showJornRequiredModal();
            }
        },
        pickStandard: function (idx) { this._applyStandardSelection(idx); this.render(); },
        toggleMat: function (m) {
            const arr = this.draft.materiales;
            const i = arr.indexOf(m);
            if (i >= 0) arr.splice(i, 1); else arr.push(m);
            this.render();
        },
        toggleHistory: function () {
            this.viewMode = (this.viewMode === 'history') ? 'wizard' : 'history';
            if (this.viewMode === 'history') {
                this._histFilter = this._histFilter || 'Todas';
                this._histSearchOpen = false;
                this._histQuery = '';
            }
            this.render();
        },
        setHistFilter: function (asig) {
            this._histFilter = asig || 'Todas';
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

        configureProxy: function () {
            const cur = localStorage.getItem(PROXY_URL_KEY) || '';
            const val = prompt('Pega la URL de tu Cloudflare Worker (worker_gemini_proxy.js) para activar Gemini IA en vivo.\nDeja vacío para usar el motor curricular local:', cur);
            if (val !== null) {
                localStorage.setItem(PROXY_URL_KEY, val.trim());
                this.render();
            }
        },

        _closeModuleGenModal: function () {
            const el = document.getElementById('pl-gen-modal');
            if (el) el.remove();
        },

        _openModuleGenModal: function (kind, state) {
            this._injectStyles();
            let el = document.getElementById('pl-gen-modal');
            if (!el) {
                el = document.createElement('div');
                el.id = 'pl-gen-modal';
                el.className = 'pl-gen-backdrop';
                document.body.appendChild(el);
            }
            const isEval = kind === 'eval';
            if (state === 'loading') {
                const titleTxt = isEval ? 'Su evaluación se está generando…' : 'Su planificación se está generando…';
                const subTxt = isEval
                    ? 'Espere un momento mientras alineamos criterios, ítems oficiales SEDUC y puntuación en enteros.'
                    : 'Espere un momento mientras organizamos sesiones, estrategias didácticas, pizarra y evaluación SACE.';
                el.innerHTML = `
                    <div class="pl-gen-card">
                        <div class="pl-gen-spinner"></div>
                        <div style="font-size:15.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">${titleTxt}</div>
                        <div style="font-size:12px;color:#64748b;line-height:1.45;">${subTxt}</div>
                    </div>
                `;
                return;
            }

            let metaLine = '';
            let subLine = '';
            if (isEval) {
                const f = this._ensureEvalForm();
                const tabObj = this._getEvalInstrumentTabs().find(t => t.id === this.activeEvalTab);
                const instName = this.activeEvalTab === 'recuperacion'
                    ? (this.evalOpts.recTipo || 'Plan de Recuperación')
                    : ((tabObj && tabObj.label) || 'Evaluación');
                metaLine = [f.asignatura, f.grado, f.parcial].filter(Boolean).join(' · ') || 'Evaluación HN';
                subLine = `${instName}${f.tema ? ' · ' + f.tema : ''}`;
            } else {
                const m = (this.activePlan && this.activePlan.meta) || this.draft || {};
                const diasCount = (this.activePlan && this.activePlan.data && Array.isArray(this.activePlan.data.dias)) ? this.activePlan.data.dias.length : 1;
                const modoLbl = m.modo === 'plan_semanal' ? 'Plan Semanal' : 'Plan Diario';
                metaLine = [m.asignatura, m.grado, m.parcial].filter(Boolean).join(' · ') || 'Planificación HN';
                subLine = `${modoLbl} · ${diasCount} ${diasCount === 1 ? 'sesión lista' : 'sesiones listas'}`;
            }

            const doneTitle = isEval ? '¡Su evaluación ha sido generada correctamente!' : '¡Su planificación ha sido generada correctamente!';
            const previewAct = isEval ? 'Views.Planificacion._closeModuleGenModal(); Views.Planificacion.openEvalPreviewModal();' : 'Views.Planificacion._closeModuleGenModal();';
            const saveAct = isEval ? 'Views.Planificacion.saveCurrentEval(); Views.Planificacion._closeModuleGenModal();' : 'Views.Planificacion.saveCurrentPlan(); Views.Planificacion._closeModuleGenModal();';
            const pdfAct = isEval ? 'Views.Planificacion._closeModuleGenModal(); Views.Planificacion.printEvalDoc();' : 'Views.Planificacion._closeModuleGenModal(); Views.Planificacion.exportPrint();';
            const wordAct = isEval ? 'Views.Planificacion._closeModuleGenModal(); Views.Planificacion.exportEvalWord();' : 'Views.Planificacion._closeModuleGenModal(); Views.Planificacion.exportWord();';

            el.innerHTML = `
                <div class="pl-gen-card">
                    <button type="button" onclick="Views.Planificacion._closeModuleGenModal()" aria-label="Cerrar" style="position:absolute;top:12px;right:12px;width:30px;height:30px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-size:16px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">×</button>
                    <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:50%;background:#fff7ed;border:1.5px solid #fed7aa;display:flex;align-items:center;justify-content:center;">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21.801 10A10 10 0 1 1 17 3.335"/>
                            <path d="m9 11 3 3L22 4"/>
                        </svg>
                    </div>
                    <div style="font-size:15.5px;font-weight:800;color:#0f172a;line-height:1.25;margin-bottom:6px;">${doneTitle}</div>
                    <div style="font-size:11.5px;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:7px 10px;line-height:1.35;">
                        <strong>${this._esc(metaLine)}</strong><br>
                        <span style="color:#475569;">${this._esc(subLine)}</span>
                    </div>
                    <div class="pl-gen-actions">
                        <button type="button" class="pl-gen-act-btn" style="background:#0b4fa3;color:#ffffff;border:none;grid-column:span 2;" onclick="${previewAct}">
                            <i data-lucide="eye" style="width:16px;height:16px;"></i><span>Vista Previa</span>
                        </button>
                        <button type="button" class="pl-gen-act-btn" style="background:#f0f9ff;color:#0b4fa3;border:1.5px solid #bae6fd;" onclick="${saveAct}">
                            <i data-lucide="check" style="width:15px;height:15px;"></i><span>Guardar</span>
                        </button>
                        <button type="button" class="pl-gen-act-btn" style="background:#fff7ed;color:#c2410c;border:1.5px solid #fed7aa;" onclick="${pdfAct}">
                            <i data-lucide="printer" style="width:15px;height:15px;"></i><span>PDF</span>
                        </button>
                        <button type="button" class="pl-gen-act-btn" style="background:#f8fafc;color:#1e293b;border:1.5px solid #cbd5e1;grid-column:span 2;" onclick="${wordAct}">
                            <i data-lucide="file-text" style="width:15px;height:15px;"></i><span>Descargar Word (.doc)</span>
                        </button>
                    </div>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        },

        saveCurrentPlan: function () {
            if (!this.activePlan) return;
            const hist = this._loadHistory();
            const i = hist.findIndex(x => x.id === this.activePlan.id);
            if (i >= 0) hist[i] = this.activePlan;
            else hist.unshift(this.activePlan);
            this._saveHistory(hist);
            this._closeModuleGenModal();
            if (window.UI && UI.toast) UI.toast('✅ Planificación guardada en el historial.', 'success');
        },

        saveCurrentEval: function (silent) {
            if (!this.activeEvalDoc) return;
            try {
                const key = 'a360_evaluaciones_v1';
                const list = JSON.parse(localStorage.getItem(key) || '[]') || [];
                const f = this._ensureEvalForm();
                const tabObj = this._getEvalInstrumentTabs().find(t => t.id === this.activeEvalTab);
                const tipoLabel = this.activeEvalTab === 'recuperacion'
                    ? (this.evalOpts.recTipo || 'Plan Remedial')
                    : ((tabObj && tabObj.label) || this.activeEvalTab || 'Evaluación');
                const id = this.activeEvalDoc.id || ('eval_' + Date.now());
                this.activeEvalDoc.id = id;
                const record = {
                    id,
                    createdAt: this.activeEvalDoc.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    tipo: this.activeEvalTab,
                    tipoLabel,
                    titulo: this.activeEvalDoc.titulo,
                    meta: JSON.parse(JSON.stringify(f)),
                    planMeta: (this.activePlan && this.activePlan.meta) ? JSON.parse(JSON.stringify(this.activePlan.meta)) : null,
                    html: this.activeEvalDoc.html,
                    contenido: this.activeEvalDoc.contenido
                };
                this.activeEvalDoc.createdAt = record.createdAt;
                const idx = list.findIndex(x => x && x.id === id);
                if (idx >= 0) list[idx] = record;
                else list.unshift(record);
                localStorage.setItem(key, JSON.stringify(list.slice(0, 60)));
            } catch (_) {}
            if (!silent) {
                this._closeModuleGenModal();
                if (window.UI && UI.toast) UI.toast('✅ Evaluación guardada en el historial.', 'success');
            }
        },

        _loadEvalHistory: function () {
            try { return JSON.parse(localStorage.getItem('a360_evaluaciones_v1') || '[]') || []; }
            catch (_) { return []; }
        },

        _saveEvalHistory: function (list) {
            try { localStorage.setItem('a360_evaluaciones_v1', JSON.stringify(Array.isArray(list) ? list.slice(0, 60) : [])); }
            catch (_) {}
        },

        setEvalViewMode: function (mode) {
            this.evalViewMode = (mode === 'history') ? 'history' : 'form';
            if (this.evalViewMode === 'history') {
                this._evalHistFilter = this._evalHistFilter || 'Todas';
                this._evalHistSearchOpen = false;
                this._evalHistQuery = '';
            }
            this.renderEvalHub();
        },

        setEvalHistFilter: function (asig) {
            this._evalHistFilter = asig || 'Todas';
            this.renderEvalHub();
        },

        toggleEvalHistSearch: function () {
            this._evalHistSearchOpen = !this._evalHistSearchOpen;
            if (!this._evalHistSearchOpen) this._evalHistQuery = '';
            this.renderEvalHub();
        },

        setEvalHistQuery: function (val) {
            this._evalHistQuery = String(val || '');
            this.renderEvalHub();
        },

        deleteEvalHistory: function (id) {
            const list = this._loadEvalHistory().filter(x => x && x.id !== id);
            this._saveEvalHistory(list);
            this.renderEvalHub();
        },

        openEvalFromHistory: function (id, action) {
            const list = this._loadEvalHistory();
            const rec = list.find(x => x && x.id === id);
            if (!rec) return;
            this.activeEvalTab = rec.tipo || 'rubrica';
            this.evalForm = Object.assign(this._ensureEvalForm(), rec.meta || {});
            this.activePlan = {
                id: 'hist_eval_' + (rec.id || Date.now()),
                meta: rec.planMeta ? JSON.parse(JSON.stringify(rec.planMeta)) : JSON.parse(JSON.stringify(this.evalForm)),
                data: {}
            };
            this.activeEvalDoc = {
                id: rec.id,
                createdAt: rec.createdAt,
                tipo: rec.tipo || 'rubrica',
                titulo: rec.titulo || 'Evaluación',
                html: rec.html || '',
                contenido: rec.contenido || ''
            };
            if (action === 'pdf') { this.printEvalDoc(); return; }
            if (action === 'word') { this.exportEvalWord(); return; }
            this.openEvalPreviewModal();
        },

        prefillEvalFromJornalizacion: function (payload) {
            if (!payload) return;
            const uNum = Number(payload.unidadNum || this._normalizeParcialNum(payload.parcial) || 1);
            const lNum = Number(payload.leccionNum) || '';
            this._evalPrefillPending = true;
            this.evalViewMode = 'form';
            this._evalDdOpen = '';
            this._seducLegendOpen = false;
            this._critTooltipOpen = false;
            this.activeEvalTab = '';
            this.activeEvalDoc = null;
            this.evalSelectedActIdx = -1;
            const cleanTema = this._formatTemaNatural ? this._formatTemaNatural(payload.tema || '') : (payload.tema || '');
            this.evalForm = {
                planId: '__manual__',
                sourceKey: lNum ? `cat:${uNum}-${lNum}` : '',
                centro: payload.centro || '',
                cursoId: payload.cursoId || '',
                grado: payload.grado || '',
                seccion: payload.seccion || '',
                asignatura: payload.asignatura || '',
                parcial: payload.parcial || 'I Parcial',
                unidadNum: uNum,
                leccionNum: lNum,
                leccionTitulo: payload.leccionTitulo || cleanTema || '',
                tema: cleanTema || payload.tema || ''
            };
            this.activePlan = {
                id: 'jorn_eval_' + Date.now(),
                meta: {
                    centro: payload.centro || 'Centro Educativo',
                    docente: payload.docente || (this._getDocenteReal ? this._getDocenteReal() : 'Docente'),
                    cursoId: payload.cursoId || '',
                    asignatura: payload.asignatura || '',
                    grado: payload.grado || '',
                    seccion: payload.seccion || '',
                    parcial: payload.parcial || 'I Parcial',
                    unidadNum: uNum,
                    leccionNum: lNum,
                    leccionTitulo: payload.leccionTitulo || cleanTema || '',
                    catalogKey: lNum ? `${uNum}-${lNum}` : '',
                    tema: cleanTema || payload.tema || '',
                    estandar: payload.estandar || '',
                    bloque: payload.expectativa || '',
                    capsulasTeoricas: payload.capsulasTeoricas || null,
                    bancoItemesPro: payload.bancoItemesPro || null,
                    bancoExamenParcial: payload.bancoExamenParcial || null
                },
                data: {
                    dias: Array.isArray(payload.sesionesData) ? payload.sesionesData.map(s => ({
                        objetivoOperativo: s.objetivo_operativo_clase || s.objetivo || '',
                        contenidosConceptuales: s.contenidos_conceptuales || []
                    })) : [],
                    contenidos: { conceptuales: payload.expectativa || '' },
                    expectativasList: Array.isArray(payload.expectativas) ? payload.expectativas : [],
                    estandaresList: payload.estandar ? String(payload.estandar).split(/\r?\n+/).filter(Boolean) : []
                }
            };
        },

        generate: async function () {
            const d = this.draft;
            if (!d) return;
            const activeCat = (typeof this._preloadCatalogFor === 'function')
                ? await this._preloadCatalogFor(d.asignatura, d.grado)
                : (typeof this._getCatalogFor === 'function' ? this._getCatalogFor(d.asignatura, d.grado) : null);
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
                            <p style="margin:0;">Para evitar planificaciones genéricas o fuera del currículo nacional, Aula 360 HN bloquea la generación automática cuando la asignatura y el grado aún no tienen catálogo oficial cargado.</p>
                        </div>`,
                        `<button type="button" onclick="UI.closeModal()" style="height:36px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Entendido</button>`,
                        { dialog: true, maxWidth: '430px', bodyPadding: '14px' }
                    );
                } else if (window.UI && UI.toast) {
                    UI.toast(`No hay catálogo oficial cargado para ${asigLbl} (${gradoLbl}).`, 'warning');
                }
                return;
            }
            if (!this._hasRequiredJornalizacion()) {
                this.step = 2;
                this.render();
                this.showJornRequiredModal();
                return;
            }
            const btn = document.getElementById('pl-gen-btn');
            if (btn) { btn.disabled = true; btn.innerHTML = 'Generando con estándares SEDUC...'; }
            this._openModuleGenModal('plan', 'loading');
            await new Promise(resolve => setTimeout(resolve, 140));

            let generated = null;
            const proxyUrl = (localStorage.getItem(PROXY_URL_KEY) || '').trim();
            if (proxyUrl) {
                try {
                    const res = await fetch(proxyUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ task: 'plan', ...d })
                    });
                    const json = await res.json();
                    if (json && json.ok && json.data) generated = json.data;
                } catch (_) {}
            }

            if (!generated) generated = this._buildLocalPlan(d);

            const planRecord = {
                id: 'plan_' + Date.now(),
                createdAt: new Date().toISOString(),
                meta: JSON.parse(JSON.stringify(d)),
                data: generated
            };
            this.activePlan = planRecord;
            this.evalSelectedActIdx = -1;
            this.activeEvalDoc = null;
            const hist = this._loadHistory();
            hist.unshift(planRecord);
            this._saveHistory(hist);
            this.viewMode = 'result';
            this.render();
            setTimeout(() => {
                this._openModuleGenModal('plan', 'done');
            }, 260);
        },

        _extractPagesSetFromSessions: function (sesiones) {
            const pages = new Set();
            (sesiones || []).forEach(s => {
                const raw = String((s && s.paginas) || '').trim();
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

        _formatEvalGroupFromJson: function (arr, pages, fallbackText) {
            if (!Array.isArray(arr) || !arr.length) return fallbackText;
            const matched = (pages && pages.size) ? arr.filter(x => pages.has(Number(x.pagina))) : [];
            const list = matched.length ? matched : arr.slice(0, 2);
            return list.map(item => {
                const rubro = item.rubro_sugerido ? ` [${item.rubro_sugerido}]` : '';
                const ins = Array.isArray(item.instrucciones) ? item.instrucciones.join(' ') : '';
                return `• ${item.seccion} (Pág. ${item.pagina})${rubro}: ${ins}`;
            }).join('\n');
        },

        _buildLocalPlan: function (d) {
            const temaNatural = this._formatTemaNatural(d.tema) || `Contenidos de ${d.asignatura}`;
            const libroClean = this._cleanLibro(d.libro) || 'el libro de texto oficial';
            const libroRef = [libroClean, d.unidad, d.paginas].filter(Boolean).join(' · ');
            const ruralTxt = d.rural
                ? 'con ejemplos propios de la comunidad hondureña (vida cotidiana, entorno local y trabajo solidario), sin requerir internet ni impresiones costosas'
                : 'integrando recursos visuales del aula y trabajo colaborativo';

            const realSes = Array.isArray(d.sesionesData) && d.sesionesData.length ? d.sesionesData : null;
            let dias = [];
            if (realSes) {
                dias = realSes.map((s, idx) => {
                    const md = s.momentos_didacticos || null;
                    const sd = s.secuencia_didactica || null;
                    const pickSec = (pref) => {
                        if (!sd) return { txt: '', min: null };
                        const k = Object.keys(sd).find(key => key.toLowerCase().startsWith(pref));
                        if (!k) return { txt: '', min: null };
                        const mMin = k.match(/(\d+)_min/i);
                        return { txt: sd[k] || '', min: mMin ? parseInt(mMin[1], 10) : null };
                    };
                    const sIn = pickSec('inicio');
                    const sDe = pickSec('desarrollo');
                    const sCi = pickSec('cierre');
                    const contConc = (Array.isArray(s.contenidos_conceptuales) && s.contenidos_conceptuales.length)
                        ? s.contenidos_conceptuales.slice()
                        : (Array.isArray(s.contenidos_especificos) && s.contenidos_especificos.length ? s.contenidos_especificos.slice() : []);
                    const contAct = (Array.isArray(s.contenidos_actitudinales) && s.contenidos_actitudinales.length)
                        ? s.contenidos_actitudinales.slice()
                        : [];
                    const evalSes = Array.isArray(s.evaluacion_sesion) ? s.evaluacion_sesion.slice() : [];
                    return {
                        dia: s.fraccion ? `${s.fraccion}${s.paginas ? ' · Pág. ' + s.paginas : ''}` : (s.sesion ? `${s.sesion}${s.paginas ? ' · Pág. ' + s.paginas : ''}` : (idx + 1)),
                        diaNum: idx + 1,
                        hc: s.sesion || s.fraccion || `${idx + 1}/${realSes.length}`,
                        paginas: s.paginas || '',
                        jornDia: s._jornDia || '',
                        jornFecha: s._jornFecha || '',
                        bloque: s.bloque_curricular || '',
                        componente: s.componente || '',
                        estandar: s.estandar_nacional || s.estandar_asociado || '',
                        expectativa: s.expectativa_logro || '',
                        inicioMin: (md && md.inicio ? md.inicio.tiempo_minutos : null) || sIn.min || null,
                        desarrolloMin: (md && md.desarrollo ? md.desarrollo.tiempo_minutos : null) || sDe.min || null,
                        cierreMin: (md && md.cierre ? md.cierre.tiempo_minutos : null) || sCi.min || null,
                        inicioItems: md && md.inicio && Array.isArray(md.inicio.actividades) ? md.inicio.actividades : null,
                        desarrolloItems: md && md.desarrollo && Array.isArray(md.desarrollo.actividades) ? md.desarrollo.actividades : null,
                        cierreItems: md && md.cierre && Array.isArray(md.cierre.actividades) ? md.cierre.actividades : null,
                        inicio: s.inicio || sIn.txt || '',
                        desarrollo: s.desarrollo || sDe.txt || '',
                        cierre: s.cierre || sCi.txt || '',
                        objetivoOperativo: s.objetivo_operativo_clase || '',
                        contenidosConceptuales: contConc,
                        contenidosActitudinales: contAct,
                        evaluacionSesion: evalSes,
                        adaptacionRural: s.adaptacion_rural || '',
                        planPizarra: s.plan_pizarra || null,
                        guiaDocente: s.guia_docente_autosuficiente || null
                    };
                });
            } else {
                const numDias = d.duracionTipo === '1 semana' ? 3 : (d.duracionTipo === 'Parcial' ? 4 : 1);
                for (let i = 1; i <= numDias; i++) {
                    dias.push({
                        dia: i,
                        inicio: i === 1
                            ? `El docente saluda, presenta el propósito de la clase y activa saberes previos mediante preguntas generadoras sobre ${temaNatural}, vinculadas a la realidad local. Se anotan en la pizarra las ideas clave de los estudiantes (${Math.round(d.minutos * 0.2)} min).`
                            : `Repaso rápido de la sesión ${i - 1} con preguntas dirigidas y verificación de tareas en el cuaderno (${Math.round(d.minutos * 0.2)} min).`,
                        desarrollo: `Explicación modelada de ${temaNatural} apoyándose en ${libroRef}, ${ruralTxt}. Los estudiantes construyen un organizador gráfico en su cuaderno y resuelven ejercicios guiados en parejas (${Math.round(d.minutos * 0.55)} min).`,
                        cierre: `Puesta en común de resultados, confirmación de la regla o concepto principal, retroalimentación formativa y asignación breve para reforzar en casa (${Math.round(d.minutos * 0.25)} min).`
                    });
                }
            }

            const realConts = (d.bloque && String(d.bloque).trim()) ? String(d.bloque).trim() : '';
            const sesExps = realSes ? realSes.map(s => s.expectativa_logro).filter(Boolean) : [];
            const stdFirst = this._parseStandardsList(d.estandar)[0] || '';
            const expectativaFinal = sesExps.length
                ? sesExps.join(' ')
                : (stdFirst || (d.expectativa && !realConts ? d.expectativa : `Comprenden y aplican ${temaNatural} en situaciones cotidianas conforme al DCNEB de Honduras.`));

            const indicadores = (Array.isArray(d.indicadoresUnidad) && d.indicadoresUnidad.length)
                ? d.indicadoresUnidad.slice(0, 4)
                : [
                    `Reconoce y explica los contenidos fundamentales de ${temaNatural} según los estándares de la lección.`,
                    `Aplica procedimientos ordenados en ejercicios guiados e independientes en su cuaderno.`,
                    `Comunica sus conclusiones con claridad y respeto hacia las ideas de sus compañeros.`
                ];

            const pages = this._extractPagesSetFromSessions(realSes);
            const evJson = d.evaluacionJson || null;
            const evCuad = d.evaluacionCuadratura || null;
            const evMatchesPages = (itemPag) => {
                if (!pages || !pages.size) return true;
                return String(itemPag || '').split(/[,;\s-]+/).some(tok => /^\d+$/.test(tok) && pages.has(Number(tok)));
            };
            const enrichEvalItems = (arr, momento) => {
                if (!Array.isArray(arr) || !arr.length) return [];
                const matched = (pages && pages.size) ? arr.filter(x => evMatchesPages(x.pagina)) : [];
                const list = matched.length ? matched : arr.slice(0, 2);
                const cuadList = (evCuad && Array.isArray(evCuad.actividades)) ? evCuad.actividades.filter(a => a.momento === momento) : [];
                return list.map(item => {
                    const secClean = String(item.seccion || '').replace(/\*\*/g, '').trim();
                    const foundCuad = cuadList.find(c => String(c.seccion || '').toLowerCase().includes(secClean.toLowerCase()));
                    return {
                        seccion: secClean,
                        pagina: item.pagina,
                        instrucciones: item.instrucciones || [],
                        puntaje_individual: (item.puntaje_individual != null) ? item.puntaje_individual : (foundCuad ? foundCuad.puntaje_individual : null),
                        rubro: item.rubro || (foundCuad ? foundCuad.rubro : (item.rubro_sugerido ? String(item.rubro_sugerido).replace(/\s*\(\d+%?\)/g, '').trim() : '')),
                        instrumento: item.instrumento || (foundCuad ? foundCuad.instrumento : '')
                    };
                });
            };
            const evalDiagItems = evJson ? enrichEvalItems(evJson.diagnostica, 'Diagnóstica') : [];
            const evalFormItems = evJson ? enrichEvalItems(evJson.formativa, 'Formativa') : [];
            const evalSumItems = evJson ? enrichEvalItems(evJson.sumativa, 'Sumativa') : [];

            const evalDiag = evJson
                ? this._formatEvalGroupFromJson(evJson.diagnostica, pages, `Preguntas exploratorias orales sobre ${temaNatural}.`)
                : `Preguntas exploratorias orales al inicio de la clase para identificar saberes previos sobre ${temaNatural}.`;
            const evalForm = evJson
                ? this._formatEvalGroupFromJson(evJson.formativa, pages, `Lista de cotejo y observación directa durante el desarrollo.`)
                : `Lista de cotejo durante el desarrollo y seguimiento con ${d.pruebaFormativa || 'observación directa en el aula'}.`;
            const evalSum = evJson
                ? this._formatEvalGroupFromJson(evJson.sumativa, pages, `Actividad evaluativa — Dimensión: ${d.dimensionSace} (${d.puntajeSace} pts).`)
                : `Actividad evaluativa registrada en el Cuadro Controlador — Dimensión: ${d.dimensionSace} (${d.puntajeSace} pts).`;

            const matsList = Array.isArray(d.materiales) && d.materiales.length
                ? (d.materiales.some(m => /libro/i.test(m)) ? d.materiales.slice() : d.materiales.concat([libroRef]))
                : ['Pizarra y marcador', 'Cuaderno y lápiz', libroRef];

            const firstPz = realSes && realSes[0] && realSes[0].plan_pizarra ? realSes[0].plan_pizarra : null;
            const ejeAppFinal = (d.ejeTransversalDcnb && (d.ejeTransversalDcnb.aplicacion_curricular || d.ejeTransversalDcnb.aplicacion))
                ? (d.ejeTransversalDcnb.aplicacion_curricular || d.ejeTransversalDcnb.aplicacion)
                : `El estudiante relaciona ${temaNatural} con situaciones reales de su comunidad hondureña, fortaleciendo el eje transversal de ${d.eje || 'Identidad'}.`;

            const uniqStr = (arr) => {
                const out = [];
                (arr || []).forEach(v => {
                    const t = String(v || '').trim();
                    if (t && !out.includes(t)) out.push(t);
                });
                return out;
            };
            const bloquesList = uniqStr(dias.map(x => x.bloque));
            const componentesList = uniqStr(dias.map(x => x.componente));
            const estandaresList = this._parseStandardsList(d.estandar);
            const expectativasList = uniqStr(sesExps.length ? sesExps : [expectativaFinal]);

            const lecturasSugeridas = this._extractLecturasSugeridas(d, null, realSes);

            return {
                indicadores,
                expectativa: expectativaFinal,
                expectativasList,
                estandaresList,
                bloques: bloquesList,
                componentes: componentesList,
                lectura: lecturasSugeridas[0] || d.lecturaBase || '',
                lecturasSugeridas,
                ejeTransversal: {
                    nombre: d.eje || 'Identidad',
                    aplicacion: ejeAppFinal
                },
                contenidos: realConts ? {
                    textoReal: realConts,
                    conceptuales: realConts,
                    procedimentales: `Lectura dirigida y ejercicios prácticos en ${libroRef}.`,
                    actitudinales: `Responsabilidad, orden y respeto al compartir ideas con el grupo.`
                } : {
                    conceptuales: `Definición, elementos y estructura fundamental de ${temaNatural} (${d.asignatura}).`,
                    procedimentales: `Lectura dirigida, resolución de ejercicios paso a paso en ${libroRef} y elaboración de organizador gráfico.`,
                    actitudinales: `Responsabilidad, orden en el trabajo escolar y respeto al compartir ideas con el grupo.`
                },
                metodologia: `Enfoque comunicativo funcional textual y constructivista activo (${d.rural ? 'adaptado a zona rural' : 'aula regular'}). Técnicas: lluvia de ideas, modelado en Plan Pizarra, aprendizaje cooperativo y organizador gráfico.`,
                dias,
                recursos: {
                    humanos: 'Docente y estudiantes.',
                    materiales: matsList
                },
                evaluacion: {
                    diagnostica: evalDiag,
                    formativa: evalForm,
                    sumativa: evalSum,
                    diagnosticaItems: evalDiagItems,
                    formativaItems: evalFormItems,
                    sumativaItems: evalSumItems,
                    niveles: {
                        inicial: 'Identifica nociones aisladas del tema con apoyo constante del docente.',
                        basico: 'Resuelve ejercicios elementales del tema siguiendo el ejemplo de la pizarra.',
                        avanzado: 'Aplica correctamente el concepto en situaciones nuevas de forma autónoma.',
                        excelente: 'Argumenta, crea ejemplos propios y apoya a sus compañeros con precisión.'
                    }
                },
                planPizarra: firstPz ? {
                    tema: firstPz.tema || firstPz.tema_central || `${d.asignatura}: ${temaNatural}`,
                    introduccion: `${firstPz.fecha_espacio || ('Fecha: ' + d.fecha)}\nPropósito: ${expectativaFinal}`,
                    desarrollo: Array.isArray(firstPz.esquema) ? firstPz.esquema.join('\n') : (Array.isArray(firstPz.esquema_sintesis) ? firstPz.esquema_sintesis.join('\n') : ''),
                    conclusion: `Tarea en pizarra: ${firstPz.tarea || firstPz.tarea_en_pizarra || ''}`
                } : {
                    tema: `${d.asignatura}: ${temaNatural}`,
                    introduccion: `Fecha: ${d.fecha}\nPropósito: ${expectativaFinal}\nRepaso: Saberes previos\nProblema: Situación inicial sobre ${temaNatural}`,
                    desarrollo: `Idea 1: Concepto clave de ${temaNatural}\nIdea 2: Ejemplo guiado (${d.unidad || libroClean})\nIdea 3: Práctica en grupo\nRegla: Síntesis principal`,
                    conclusion: `Confirmación: Verificación de la regla aprendida\nEjercitación: ${d.puntajeSace} pts (${d.dimensionSace})`
                }
            };
        },

        _buildEvalCellHtml: function (dia, plan) {
            const evals = Array.isArray(dia && dia.evaluacionSesion) ? dia.evaluacionSesion : [];
            if (evals.length) {
                return evals.map((ev, i) => {
                    const momento = ev.momento || 'Evaluación';
                    const rawVal = parseFloat(String(ev.valor == null ? '' : ev.valor).replace(/[^\d.]/g, ''));
                    const valor = (!isNaN(rawVal) && rawVal > 0) ? ` (${Number(rawVal.toFixed(3))}%)` : '';
                    const sec = ev.seccion_libro ? `${ev.seccion_libro}` : '';
                    const rubro = ev.rubro_iii_ciclo ? ` · ${ev.rubro_iii_ciclo}` : '';
                    const criterios = Array.isArray(ev.criterios_calificacion) ? ev.criterios_calificacion.filter(Boolean) : [];
                    const sepStyle = i > 0 ? 'border-top:1px dashed #cbd5e1;margin-top:8px;padding-top:8px;' : '';
                    return `<div style="${sepStyle}line-height:1.4;">
                        <div style="font-weight:800;color:#0b4fa3;margin-bottom:2px;">${this._esc(momento)}${this._esc(valor)}</div>
                        ${sec ? `<div style="font-size:11px;color:#475569;margin-bottom:3px;"><em>${this._esc(sec)}${this._esc(rubro)}</em></div>` : ''}
                        ${ev.texto_docente_plan ? `<div style="margin-bottom:4px;">${this._esc(ev.texto_docente_plan)}</div>` : ''}
                        ${ev.producto_evidencia ? `<div style="margin-bottom:3px;"><strong>Evidencia:</strong> ${this._esc(ev.producto_evidencia)}</div>` : ''}
                        ${criterios.length ? `<div style="margin-bottom:3px;"><strong>Criterios:</strong><ul style="margin:2px 0 0 0;padding-left:16px;">${criterios.map(c => `<li style="margin-bottom:2px;">${this._esc(c)}</li>`).join('')}</ul></div>` : ''}
                        ${ev.instrumento ? `<div><strong>Instrumento:</strong> ${this._esc(ev.instrumento)}</div>` : ''}
                    </div>`;
                }).join('');
            }
            const evObj = (plan && plan.data && plan.data.evaluacion) || {};
            const parts = [];
            if (evObj.diagnostica) parts.push(`<div style="margin-bottom:6px;"><strong style="color:#0b4fa3;">Diagnóstica:</strong> ${this._esc(evObj.diagnostica)}</div>`);
            if (evObj.formativa) parts.push(`<div style="margin-bottom:6px;"><strong style="color:#b45309;">Formativa:</strong> ${this._esc(evObj.formativa)}</div>`);
            if (evObj.sumativa) parts.push(`<div><strong style="color:#b91c1c;">Sumativa:</strong> ${this._esc(evObj.sumativa)}</div>`);
            return parts.join('') || '<span style="color:#64748b;">Observación directa y lista de cotejo.</span>';
        },

        _buildPlanDocumentBodyHtml: function (plan) {
            const m = plan.meta || {};
            const dt = plan.data || {};
            const centroOficial = this._formatCentroOficial(m.centro || '');
            const direccionCentro = this._getCentroDireccion(m.centro || '');
            const directorReal = this._getDirectorReal(m.centro || '');
            const gradoLargo = this._formatGradoLargo(m.grado || '');
            const parcialLargo = this._formatParcialLargo(m.parcial || '');
            const asigUpper = String(m.asignatura || 'Asignatura').toUpperCase();
            const gradoUpper = String(gradoLargo || m.grado || '').toUpperCase();
            const dias = Array.isArray(dt.dias) ? dt.dias : [];
            const isSemanal = m.modo === 'plan_semanal' || dias.length > 1;
            const tituloBase = isSemanal ? 'PLAN DE CLASES SEMANAL' : 'PLAN DE CLASES';
            const tituloPlan = parcialLargo ? `${tituloBase} — ${parcialLargo.toUpperCase()}` : tituloBase;
            const libroClean = this._cleanLibro(m.libro || '') || 'Libro del Estudiante';
            const unidadSolo = m.unidadNum
                ? `Unidad ${m.unidadNum}`
                : (String(m.unidad || '').replace(/,\s*lecci[oó]n\s+\d+.*$/i, '').trim() || '—');
            const rangoFechaTxt = this._formatRangoFechasSemana(m, dias);
            const duracionTxt = m.duracionTipo ? `${m.duracionTipo} (${m.minutos || 45} min/sesión)` : '';
            const fechaDuracionTxt = [rangoFechaTxt, duracionTxt].filter(Boolean).join(' · ') || '—';
            const cicloDcnb = this._formatCicloDcnb(m.grado || '', m.normativaKey || '');
            const asigName = String(m.asignatura || 'Español').trim();
            const paginasLibroTxt = m.paginas ? ` (${m.paginas})` : '';
            const bibliografiaItems = [
                `Diseño Curricular Nacional Básico (DCNB) — ${cicloDcnb}`,
                'Estándares Educativos Nacionales',
                'Programaciones Anuales',
                `Guía del Maestro (GM) de ${asigName}`,
                `Libro del Estudiante (L.E.)${paginasLibroTxt}`
            ];
            const isEngDoc = /ingl[eé]s|english/i.test(asigName);
            const leccionLabel = m.leccionNum
                ? `${isEngDoc ? 'Chapter' : 'Lección'} ${m.leccionNum}${m.leccionTitulo ? ' – ' + m.leccionTitulo : ''}`
                : (this._formatTemaNatural(m.tema || '') || '—');
            const lecturasList = this._extractLecturasSugeridas(m, dt, null);
            const bloquesTxt = (Array.isArray(dt.bloques) && dt.bloques.length) ? dt.bloques.join(' / ') : '';
            const componentesTxt = (Array.isArray(dt.componentes) && dt.componentes.length) ? dt.componentes.join(' / ') : '';
            const estandaresList = (Array.isArray(dt.estandaresList) && dt.estandaresList.length)
                ? dt.estandaresList
                : this._parseStandardsList(m.estandar || '');
            const expectativasList = (Array.isArray(dt.expectativasList) && dt.expectativasList.length)
                ? dt.expectativasList
                : (dt.expectativa ? [dt.expectativa] : []);
            const ejeNombre = (dt.ejeTransversal && dt.ejeTransversal.nombre) ? dt.ejeTransversal.nombre : (m.eje || 'Identidad');
            const ejeAplicacion = (dt.ejeTransversal && dt.ejeTransversal.aplicacion) ? dt.ejeTransversal.aplicacion : '';
            const recursosHumanos = (dt.recursos && dt.recursos.humanos) ? dt.recursos.humanos : 'Docente y estudiantes.';
            const recursosMateriales = (dt.recursos && Array.isArray(dt.recursos.materiales) && dt.recursos.materiales.length)
                ? dt.recursos.materiales.join(', ')
                : 'Pizarra, marcador, cuaderno, lápiz y libro de texto.';

            const thStyle = 'background:#e2e8f0;color:#0f172a;font-weight:800;border:1px solid #475569;padding:6px 8px;text-align:center;vertical-align:middle;';
            const thCenter = 'background:#dbeafe;color:#0b4fa3;font-weight:800;border:1px solid #475569;padding:6px 8px;text-align:center;vertical-align:middle;';
            const tdStyle = 'border:1px solid #64748b;padding:6px 8px;vertical-align:top;color:#0f172a;background:#ffffff;';
            const tdLabel = 'border:1px solid #64748b;padding:6px 8px;vertical-align:top;font-weight:800;color:#0b4fa3;background:#f8fafc;width:16%;';

            const renderBulletList = (items) => {
                if (!items || !items.length) return '—';
                if (items.length === 1) return this._esc(items[0]);
                return `<ol style="margin:0;padding-left:18px;">${items.map(it => `<li style="margin-bottom:3px;line-height:1.4;">${this._esc(it)}</li>`).join('')}</ol>`;
            };

            const diasHtml = dias.map((dia, idx) => {
                const hcLabel = dia.hc || dia.dia || `${idx + 1}/${dias.length || 1}`;
                const pagLabel = dia.paginas ? `Págs. ${dia.paginas} (L.E.)` : '';
                const fechaShort = dia.jornFecha ? this._formatFechaCorta(dia.jornFecha) : '';
                const fechaLine = [dia.jornDia, fechaShort].filter(Boolean).join(' ');

                // Contenidos por día (Conceptual | Procedimental | Actitudinal)
                const conceptuales = (Array.isArray(dia.contenidosConceptuales) && dia.contenidosConceptuales.length)
                    ? dia.contenidosConceptuales
                    : (dt.contenidos && dt.contenidos.conceptuales ? [dt.contenidos.conceptuales] : []);
                const conceptualHtml = conceptuales.length
                    ? `<ul style="margin:0;padding-left:16px;">${conceptuales.map(c => `<li style="margin-bottom:3px;line-height:1.4;">${this._esc(c)}</li>`).join('')}</ul>`
                    : '—';
                const procParts = [
                    'Lectura dirigida y ejercicios prácticos en L.E.',
                    m.unidad || '',
                    dia.paginas ? `Págs. ${dia.paginas}` : ''
                ].filter(Boolean);
                const procedimentalTxt = (Array.isArray(dia.contenidosConceptuales) && dia.contenidosConceptuales.length)
                    ? `${procParts.join(', ')}.`
                    : ((dt.contenidos && dt.contenidos.procedimentales) || `${procParts.join(', ')}.`);
                const actitudinales = (Array.isArray(dia.contenidosActitudinales) && dia.contenidosActitudinales.length)
                    ? dia.contenidosActitudinales
                    : [(dt.contenidos && dt.contenidos.actitudinales) || 'Responsabilidad, orden y respeto al compartir ideas con el grupo.'];
                const actitudinalHtml = actitudinales.length > 1
                    ? `<ul style="margin:0;padding-left:16px;">${actitudinales.map(a => `<li style="margin-bottom:3px;line-height:1.4;">${this._esc(a)}</li>`).join('')}</ul>`
                    : this._esc(actitudinales[0]);

                const objetivoTxt = dia.objetivoOperativo || dia.expectativa || dt.expectativa || '—';
                const inicioHtml = this._renderNumberedActivitiesHtml(dia.inicioItems || dia.inicio);
                const desarrolloHtml = this._renderNumberedActivitiesHtml(dia.desarrolloItems || dia.desarrollo);
                const cierreHtml = this._renderNumberedActivitiesHtml(dia.cierreItems || dia.cierre);
                const evalHtml = this._buildEvalCellHtml(dia, plan);

                return `
                    ${idx > 0 ? `<div class="pl-page-break-vis" style="page-break-before:always;break-before:page;"><span>Salto de página · Día ${this._esc(hcLabel)}</span></div>` : ''}
                    <div style="margin-top:${idx > 0 ? '6px' : '14px'};page-break-inside:avoid;">
                        <div style="background:#0b4fa3;color:#ffffff;font-weight:800;font-size:12.5px;padding:6px 10px;border:1px solid #0b4fa3;border-bottom:none;">
                            Día ${this._esc(hcLabel)}${fechaLine ? ` · ${this._esc(fechaLine)}` : ''}${pagLabel ? ` — ${this._esc(pagLabel)}` : ''}${dia.componente ? ` · ${this._esc(dia.componente)}` : ''}
                        </div>
                        <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin:0;table-layout:fixed;font-size:11.5px;">
                            <colgroup>
                                <col style="width:10%;">
                                <col style="width:20%;">
                                <col style="width:40%;">
                                <col style="width:30%;">
                            </colgroup>
                            <tbody>
                                <tr>
                                    <th colspan="2" style="${thStyle}width:30%;">Contenido Conceptual</th>
                                    <th style="${thStyle}width:40%;">Contenido Procedimental</th>
                                    <th style="${thStyle}width:30%;">Contenido Actitudinal</th>
                                </tr>
                                <tr>
                                    <td colspan="2" style="${tdStyle}">${conceptualHtml}</td>
                                    <td style="${tdStyle}line-height:1.4;">${this._esc(procedimentalTxt)}</td>
                                    <td style="${tdStyle}line-height:1.4;">${actitudinalHtml}</td>
                                </tr>
                                <tr>
                                    <th style="${thCenter}width:10%;">Día</th>
                                    <th style="${thCenter}width:20%;">Objetivo</th>
                                    <th style="${thCenter}width:40%;">Secuencia Didáctica</th>
                                    <th style="${thCenter}width:30%;">Evaluación</th>
                                </tr>
                                <tr>
                                    <td rowspan="3" style="${tdStyle}text-align:center;font-weight:800;background:#f8fafc;">
                                        <div style="font-size:12.5px;color:#0b4fa3;">Día ${this._esc(hcLabel)}</div>
                                        ${fechaLine ? `<div style="font-size:10.5px;font-weight:700;color:#334155;margin-top:4px;">${this._esc(fechaLine)}</div>` : ''}
                                        ${pagLabel ? `<div style="font-size:10.5px;font-weight:600;color:#475569;margin-top:3px;">${this._esc(pagLabel)}</div>` : ''}
                                    </td>
                                    <td rowspan="3" style="${tdStyle}line-height:1.45;">${this._esc(objetivoTxt)}</td>
                                    <td style="${tdStyle}">
                                        <div style="font-weight:800;color:#15803d;font-size:11.5px;margin-bottom:3px;text-transform:uppercase;">Inicio${dia.inicioMin ? ` (${dia.inicioMin} min)` : ''}</div>
                                        ${inicioHtml}
                                    </td>
                                    <td rowspan="3" style="${tdStyle}">${evalHtml}</td>
                                </tr>
                                <tr>
                                    <td style="${tdStyle}">
                                        <div style="font-weight:800;color:#0b4fa3;font-size:11.5px;margin-bottom:3px;text-transform:uppercase;">Desarrollo${dia.desarrolloMin ? ` (${dia.desarrolloMin} min)` : ''}</div>
                                        ${desarrolloHtml}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="${tdStyle}">
                                        <div style="font-weight:800;color:#b45309;font-size:11.5px;margin-bottom:3px;text-transform:uppercase;">Cierre${dia.cierreMin ? ` (${dia.cierreMin} min)` : ''}</div>
                                        ${cierreHtml}
                                        ${m.rural && dia.adaptacionRural ? `<div style="margin-top:6px;padding:5px 7px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:11px;color:#166534;line-height:1.4;"><strong>Adaptación rural:</strong> ${this._esc(dia.adaptacionRural)}</div>` : ''}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                `;
            }).join('');

            return `
                <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
                    <div style="text-align:center;margin-bottom:12px;padding-bottom:8px;border-bottom:2px solid #0b4fa3;">
                        <div style="font-size:14.5px;font-weight:900;color:#0f172a;letter-spacing:0.2px;">${this._esc(centroOficial)}</div>
                        ${direccionCentro ? `<div style="font-size:11.5px;font-weight:600;color:#334155;margin-top:2px;">${this._esc(direccionCentro)}</div>` : ''}
                        <div style="font-size:14px;font-weight:900;color:#0b4fa3;margin-top:6px;letter-spacing:0.5px;">${this._esc(tituloPlan)}</div>
                        <div style="font-size:12.5px;font-weight:800;color:#0f172a;margin-top:2px;">${this._esc(asigUpper)}${gradoUpper ? ` — ${this._esc(gradoUpper)}` : ''}</div>
                    </div>

                    <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:11.5px;">
                        <tbody>
                            <tr>
                                <td style="${tdLabel}">Unidad:</td>
                                <td style="${tdStyle}width:34%;"><strong>${this._esc(unidadSolo)}</strong></td>
                                <td style="${tdLabel}">Fecha y Duración:</td>
                                <td style="${tdStyle}width:34%;">${this._esc(fechaDuracionTxt)}</td>
                            </tr>
                            <tr>
                                <td style="${tdLabel}">Bibliografía:</td>
                                <td style="${tdStyle}" colspan="3">
                                    <ul style="margin:0;padding-left:18px;">${bibliografiaItems.map(b => `<li style="margin-bottom:2px;line-height:1.38;">${this._esc(b)}</li>`).join('')}</ul>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:11.5px;">
                        <tbody>
                            ${(bloquesTxt || componentesTxt) ? `
                            <tr>
                                <td style="${tdLabel}">Bloque:</td>
                                <td style="${tdStyle}width:34%;"><strong>${this._esc(bloquesTxt || '—')}</strong></td>
                                <td style="${tdLabel}">Componente:</td>
                                <td style="${tdStyle}width:34%;">${this._esc(componentesTxt || '—')}</td>
                            </tr>` : ''}
                            <tr>
                                <td style="${tdLabel}">Lección:</td>
                                <td style="${tdStyle}" colspan="3"><strong>${this._esc(leccionLabel)}</strong></td>
                            </tr>
                            ${lecturasList.length ? `
                            <tr>
                                <td style="${tdLabel}">Lecturas sugeridas:</td>
                                <td style="${tdStyle}" colspan="3">${lecturasList.length > 1
                                    ? `<ul style="margin:0;padding-left:18px;">${lecturasList.map(l => `<li style="margin-bottom:2px;line-height:1.4;">${this._esc(l)}</li>`).join('')}</ul>`
                                    : this._esc(lecturasList[0])}</td>
                            </tr>` : ''}
                            <tr>
                                <td style="${tdLabel}">Estándares:</td>
                                <td style="${tdStyle}" colspan="3">${renderBulletList(estandaresList)}</td>
                            </tr>
                            <tr>
                                <td style="${tdLabel}">Expectativas de Logro:</td>
                                <td style="${tdStyle}" colspan="3">${renderBulletList(expectativasList)}</td>
                            </tr>
                            <tr>
                                <td style="${tdLabel}">Eje Transversal:</td>
                                <td style="${tdStyle}" colspan="3"><strong>${this._esc(ejeNombre)}:</strong> ${this._esc(ejeAplicacion)}</td>
                            </tr>
                            <tr>
                                <td style="${tdLabel}">Recursos:</td>
                                <td style="${tdStyle}" colspan="3"><strong>Humanos:</strong> ${this._esc(recursosHumanos)} &nbsp;|&nbsp; <strong>Materiales:</strong> ${this._esc(recursosMateriales)}</td>
                            </tr>
                        </tbody>
                    </table>

                    ${diasHtml}

                    <table border="0" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;margin-top:24px;border:none;font-size:11.5px;page-break-inside:avoid;">
                        <tbody>
                            <tr>
                                <td style="border:none;width:50%;text-align:center;padding-top:26px;">
                                    ______________________________________<br>
                                    <strong>${this._esc(m.docente || 'Docente')}</strong><br>
                                    <span style="color:#475569;">Docente</span>
                                </td>
                                <td style="border:none;width:50%;text-align:center;padding-top:26px;">
                                    ______________________________________<br>
                                    <strong>${this._esc(directorReal || 'Vo. Bo. Dirección')}</strong><br>
                                    <span style="color:#475569;">Vo. Bo. ${this._esc(this._formatDirectorCargo(directorReal))}</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <div style="margin-top:14px;padding-top:5px;border-top:1px solid #e2e8f0;text-align:right;font-size:9px;color:#64748b;letter-spacing:0.2px;">
                        Generado con <strong>Aula 360 HN</strong> · Gestión Académica Docente
                    </div>
                </div>
            `;
        },

        _renderGuiaDocenteCardHtml: function (plan) {
            const dias = (plan && plan.data && Array.isArray(plan.data.dias)) ? plan.data.dias : [];
            const conGuia = dias.filter(d => d && d.guiaDocente && typeof d.guiaDocente === 'object');
            if (!conGuia.length) return '';

            const esc = (s) => this._esc(s);
            const renderVal = (val) => {
                if (val == null) return '';
                if (typeof val === 'string' || typeof val === 'number') {
                    return `<div style="font-size:11.5px;color:#334155;line-height:1.45;margin-bottom:3px;">${esc(val)}</div>`;
                }
                if (Array.isArray(val)) {
                    return `<ul style="margin:3px 0 6px 16px;padding:0;font-size:11.5px;color:#334155;">${val.map(v => `<li style="margin-bottom:2px;line-height:1.4;">${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</li>`).join('')}</ul>`;
                }
                if (typeof val === 'object') {
                    return Object.entries(val).map(([k, v]) => `
                        <div style="margin:4px 0 6px;">
                            <div style="font-size:11px;font-weight:800;color:#0f172a;margin-bottom:2px;">${esc(k)}</div>
                            ${renderVal(v)}
                        </div>
                    `).join('');
                }
                return '';
            };

            const labels = {
                modelos_y_dialogos: 'Modelos y Diálogos',
                ejercicios_y_respuestas: 'Ejercicios y Respuestas (SB / WB)',
                guiones_escucha: 'Guiones de Escucha',
                pronunciacion_y_notas: 'Pronunciación y Notas Docente'
            };

            const itemsHtml = conGuia.map((dia) => {
                const g = dia.guiaDocente;
                const hcLabel = dia.hc || dia.dia || '';
                const pagLabel = dia.paginas ? ` · Págs. ${dia.paginas}` : '';
                const secHtml = Object.entries(g).map(([k, v]) => {
                    if (!v || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) return '';
                    return `
                        <div style="margin-top:6px;padding:7px 9px;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;">
                            <div style="font-size:11px;font-weight:900;color:#0b4fa3;margin-bottom:4px;">${esc(labels[k] || k)}</div>
                            ${renderVal(v)}
                        </div>
                    `;
                }).filter(Boolean).join('');
                if (!secHtml) return '';
                return `
                    <details style="margin-top:6px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;padding:6px 10px;">
                        <summary style="cursor:pointer;font-size:12px;font-weight:800;color:#0f172a;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                            <span>Sesión ${esc(hcLabel)}${esc(pagLabel)}</span>
                            <span style="font-size:10.5px;font-weight:700;color:#0b4fa3;">Ver guía ▾</span>
                        </summary>
                        <div style="margin-top:6px;">${secHtml}</div>
                    </details>
                `;
            }).filter(Boolean).join('');

            if (!itemsHtml) return '';
            return `
                <details class="pl-card" style="padding:10px 12px;border-color:#c7d2fe;background:linear-gradient(135deg,#eef2ff 0%,#ffffff 100%);">
                    <summary style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <div style="min-width:0;">
                            <div style="font-weight:900;font-size:13px;color:#3730a3;line-height:1.2;">Guía Docente Autosuficiente (${conGuia.length} ${conGuia.length === 1 ? 'sesión' : 'sesiones'})</div>
                            <div style="font-size:11px;color:#475569;margin-top:2px;">Diálogos modelo, guiones de audio, pronunciación y claves de respuestas SB/WB</div>
                        </div>
                        <span style="flex-shrink:0;font-size:11px;font-weight:800;color:#3730a3;background:#e0e7ff;padding:4px 9px;border-radius:999px;">Desplegar ▾</span>
                    </summary>
                    <div style="margin-top:8px;">${itemsHtml}</div>
                </details>
            `;
        },

        _renderResult: function (plan) {
            const m = plan.meta;
            const isJorn = m.modo === 'jornalizacion';
            const detectedActs = isJorn ? [] : this._extractPlanEvalActivities(plan);
            const quickChipsHtml = detectedActs.length
                ? detectedActs.slice(0, 6).map(act => `
                    <button type="button" onclick="Views.Planificacion.openEvalModal('${act.detectedTab}', ${act.idx})"
                        style="display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:999px;border:1px solid #bae6fd;background:#ffffff;color:#0b4fa3;font-size:11.5px;font-weight:700;cursor:pointer;">
                        <span>${this._esc(act.diaShort)} · ${this._esc(act.instrumentoShort)}</span>
                        ${act.valor > 0 ? `<span style="background:#dbeafe;color:#0b4fa3;padding:1px 6px;border-radius:999px;font-size:10.5px;font-weight:800;">${act.valor}%</span>` : ''}
                    </button>
                `).join('')
                : [
                    { t: 'rubrica', l: 'Rúbrica' },
                    { t: 'cotejo', l: 'Lista de cotejo' },
                    { t: 'cuestionario', l: 'Cuestionario' },
                    { t: 'prueba', l: 'Prueba corta' },
                    { t: 'examen', l: 'Examen (20%)' }
                ].map(q => `
                    <button type="button" onclick="Views.Planificacion.openEvalModal('${q.t}', -1)"
                        style="display:inline-flex;align-items:center;padding:5px 10px;border-radius:999px;border:1px solid #bae6fd;background:#ffffff;color:#0b4fa3;font-size:11.5px;font-weight:700;cursor:pointer;">
                        ${q.l}
                    </button>
                `).join('');

            return `
                <div class="pl-card" style="padding:10px 12px;">
                    <div class="pl-actions-bar">
                        <button type="button" class="pl-act primary-exp" onclick="Views.Planificacion.openExportModal('pdf')"><i data-lucide="file-text" style="width:13px;height:13px;"></i><span>PDF</span></button>
                        <button type="button" class="pl-act" onclick="Views.Planificacion.openExportModal('word')"><i data-lucide="file-down" style="width:13px;height:13px;"></i><span>Word</span></button>
                        <button type="button" class="pl-act pz" onclick="Views.Planificacion.sendToPizarra()"><i data-lucide="presentation" style="width:13px;height:13px;"></i><span>Pizarra</span></button>
                        <button type="button" class="pl-act share" onclick="Views.Planificacion.sharePlan()"><i data-lucide="share-2" style="width:13px;height:13px;"></i><span>Compartir</span></button>
                    </div>
                </div>

                ${!isJorn ? `
                    <div class="pl-card" style="padding:10px 12px;border-color:#bae6fd;background:linear-gradient(135deg,#f0f9ff 0%,#ffffff 100%);">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;">
                            <div style="min-width:0;">
                                <div style="font-weight:900;font-size:13px;color:#0b4fa3;line-height:1.2;">Evaluación de esta Lección</div>
                                <div style="font-size:11px;color:#475569;margin-top:2px;">${detectedActs.length ? `${detectedActs.length} instrumento${detectedActs.length > 1 ? 's' : ''} detectado${detectedActs.length > 1 ? 's' : ''} en el plan` : 'Genera instrumentos alineados a los contenidos de esta clase'}</div>
                            </div>
                            <button type="button" onclick="Views.Planificacion.openEvalModal()" style="flex-shrink:0;padding:7px 11px;border-radius:10px;border:none;background:#0b4fa3;color:#ffffff;font-size:11.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                                <i data-lucide="clipboard-check" style="width:13px;height:13px;"></i><span>Evaluar</span>
                            </button>
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                            ${quickChipsHtml}
                        </div>
                    </div>
                ` : ''}

                ${!isJorn ? this._renderGuiaDocenteCardHtml(plan) : ''}

                ${isJorn ? this._renderJornalizacionTable(plan) : `
                    <div class="pl-card" style="padding:10px;background:#ffffff;overflow:hidden;">
                        <div id="pl-doc-vp" style="width:100%;overflow:hidden;position:relative;">
                            <div id="pl-doc-sheet" style="width:100%;">
                                ${this._buildPlanDocumentBodyHtml(plan)}
                            </div>
                        </div>
                    </div>
                `}

                <div class="pl-nav">
                    <button type="button" class="pl-btn-s" onclick="Views.Planificacion.viewMode='wizard';Views.Planificacion.step=1;Views.Planificacion.render()">+ Crear otro plan</button>
                    <button type="button" class="pl-btn-p" onclick="Views.Planificacion.sendToPizarra()"><i data-lucide="presentation" style="width:16px"></i>Abrir en Plan Pizarra (HN)</button>
                </div>
            `;
        },

        _renderJornalizacionTable: function (plan) {
            const m = plan.meta, dt = plan.data;
            return `
                <div class="pl-card" style="overflow-x:auto;">
                    <div style="font-weight:900;font-size:14.5px;color:#0b4fa3;margin-bottom:8px;">Matriz Oficial de Jornalización (${this._esc(m.parcial)})</div>
                    <table class="pl-table">
                        <thead>
                            <tr><th>Parcial / Bloque</th><th>Estándar SEDUC</th><th>Contenidos (C / P / A)</th><th>Estrategias y Recursos</th><th>Evaluación SACE</th></tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>${this._esc(m.parcial)}</strong><br>${this._esc(m.bloque)}</td>
                                <td>${this._esc(m.estandar)}</td>
                                <td><strong>C:</strong> ${this._esc(dt.contenidos.conceptuales)}<br><strong>P:</strong> ${this._esc(dt.contenidos.procedimentales)}<br><strong>A:</strong> ${this._esc(dt.contenidos.actitudinales)}</td>
                                <td>${this._esc(dt.metodologia)}<br><em>${this._esc(m.libro)} ${this._esc(m.unidad)}</em></td>
                                <td>${this._esc(dt.evaluacion.formativa)}<br><strong>${this._esc(dt.evaluacion.sumativa)}</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `;
        },

        _renderHistory: function (hist) {
            const curFilter = this._histFilter || 'Todas';
            const q = String(this._histQuery || '').trim().toLowerCase();
            const baseSubjects = ['Todas', 'Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Inglés', 'Educación Cívica', 'Educación Artística', 'Educación Física', 'Tecnología'];
            const extraSubjects = (hist || []).map(p => String((p.meta && p.meta.asignatura) || '').trim()).filter(Boolean);
            const pills = Array.from(new Set([...baseSubjects, ...extraSubjects]));

            const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const filtered = (hist || []).map((p, idx) => ({ p, idx })).filter(({ p }) => {
                const asig = (p.meta && p.meta.asignatura) || '';
                if (curFilter !== 'Todas' && norm(asig) !== norm(curFilter)) return false;
                if (q) {
                    const hay = norm(`${asig} ${(p.meta && p.meta.tema) || ''} ${(p.meta && p.meta.bloque) || ''} ${(p.meta && p.meta.grado) || ''} ${(p.meta && p.meta.parcial) || ''}`);
                    if (!hay.includes(norm(q))) return false;
                }
                return true;
            });

            const filterBar = `
                <div class="pl-hist-bar">
                    <div class="pl-hist-pills">
                        ${pills.map(sub => {
                            const escSub = sub.replace(/'/g, "\\'");
                            return `<button type="button" class="pl-hist-pill ${curFilter === sub ? 'active' : ''}" onclick="Views.Planificacion.setHistFilter('${escSub}')">${this._esc(sub)}</button>`;
                        }).join('')}
                    </div>
                    <button type="button" class="pl-hist-search-btn" onclick="Views.Planificacion.toggleHistSearch()" title="Buscar en historial" aria-label="Buscar en historial">
                        <i data-lucide="search" style="width:16px;height:16px;"></i>
                    </button>
                </div>
                ${this._histSearchOpen ? `
                    <div style="margin-bottom:12px;">
                        <input type="search" class="pl-inp" placeholder="Buscar por asignatura, tema o grado..." value="${this._esc(this._histQuery || '')}" oninput="Views.Planificacion.setHistQuery(this.value)" autofocus>
                    </div>
                ` : ''}
            `;

            if (!filtered.length) {
                const isFiltered = curFilter !== 'Todas' || Boolean(q);
                return `
                    ${filterBar}
                    <div class="pl-hist-empty">
                        <div class="pl-hist-empty-ico">
                            <i data-lucide="history" style="width:30px;height:30px;"></i>
                        </div>
                        <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:6px;">${isFiltered ? `Sin planes en ${this._esc(curFilter)}` : 'Tu historial está vacío'}</div>
                        <div style="font-size:13px;color:#64748b;max-width:260px;line-height:1.45;">${isFiltered ? 'Prueba seleccionando otra asignatura o genera un nuevo plan.' : 'Los planes que generes y guardes aparecerán aquí.'}</div>
                        <button type="button" class="pl-hist-cta" onclick="Views.Planificacion.toggleHistory()">Generar Plan</button>
                    </div>
                `;
            }

            return `
                ${filterBar}
                <div style="display:grid;gap:9px;margin-bottom:16px;">
                    ${filtered.map(({ p, idx }) => `
                        <div class="pl-card" style="margin-bottom:0;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                            <div style="cursor:pointer;flex:1;min-width:0;" onclick="Views.Planificacion.openFromHistory(${idx})">
                                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap;">
                                    <span style="font-size:10.5px;font-weight:800;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;padding:2px 8px;border-radius:999px;">${this._esc((p.meta && p.meta.asignatura) || 'Asignatura')}</span>
                                    <span style="font-size:11px;font-weight:700;color:#64748b;">${(p.meta && p.meta.modo === 'plan_semanal') ? 'Plan Semanal' : 'Plan Diario'}</span>
                                </div>
                                <div style="font-weight:800;font-size:13.5px;color:#0f172a;line-height:1.25;">${this._esc((p.meta && (p.meta.tema || p.meta.bloque)) || 'Plan de Clase')}</div>
                                <div style="font-size:11.5px;color:#64748b;margin-top:2px;">${this._esc((p.meta && p.meta.grado) || '')} · ${this._esc((p.meta && p.meta.parcial) || '')}${p.createdAt ? ` · ${new Date(p.createdAt).toLocaleDateString()}` : ''}</div>
                            </div>
                            <button type="button" class="pl-btn-s" style="padding:7px 10px;color:#dc2626;flex-shrink:0;" onclick="Views.Planificacion.deleteHistory(${idx})" title="Eliminar">✕</button>
                        </div>
                    `).join('')}
                </div>
                <div style="text-align:center;">
                    <button type="button" class="pl-hist-cta" style="margin-top:4px;" onclick="Views.Planificacion.toggleHistory()">Generar Plan</button>
                </div>
            `;
        },

        openFromHistory: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            this.activePlan = hist[idx];
            this.evalSelectedActIdx = -1;
            this.activeEvalDoc = null;
            this.viewMode = 'result';
            this.render();
        },

        deleteHistory: function (idx) {
            const hist = this._loadHistory();
            hist.splice(idx, 1);
            this._saveHistory(hist);
            this.render();
        },

        _persistActive: function () {
            if (!this.activePlan) return;
            const hist = this._loadHistory();
            const i = hist.findIndex(x => x.id === this.activePlan.id);
            if (i >= 0) { hist[i] = this.activePlan; this._saveHistory(hist); }
        },

        _detectEvalTabFromName: function (instName) {
            const s = String(instName || '').toLowerCase();
            if (/r[uú]brica/.test(s)) return 'rubrica';
            if (/cotejo/.test(s)) return 'cotejo';
            if (/escala|estimaci[oó]n|observaci[oó]n|gu[ií]a/.test(s)) return 'escala';
            if (/cuestionario|hoja|gu[ií]a de trabajo|taller|ficha/.test(s)) return 'cuestionario';
            if (/prueba\s*corta|quiz|control/.test(s)) return 'prueba';
            if (/examen|prueba\s*escrita|prueba\s*objetiva/.test(s)) return 'examen';
            if (/recuperaci[oó]n|remedial|reforzamiento/.test(s)) return 'recuperacion';
            return 'rubrica';
        },

        _extractPlanEvalActivities: function (plan) {
            if (!plan) return [];
            const out = [];
            const dias = (plan.data && Array.isArray(plan.data.dias)) ? plan.data.dias : [];
            dias.forEach((dia, dIdx) => {
                const evs = Array.isArray(dia && dia.evaluacionSesion) ? dia.evaluacionSesion : [];
                evs.forEach(ev => {
                    if (!ev) return;
                    const instRaw = String(ev.instrumento || '').trim() || 'Lista de cotejo';
                    const instShort = instRaw.split(/[(,:–-]/)[0].trim().slice(0, 26) || 'Instrumento';
                    const valor = this._toIntPct(ev.valor);
                    const criterios = Array.isArray(ev.criterios_calificacion)
                        ? ev.criterios_calificacion.map(c => String(c || '').trim()).filter(Boolean)
                        : [];
                    out.push({
                        idx: out.length,
                        diaIdx: dIdx,
                        diaShort: `Día ${dia.diaNum || (dIdx + 1)}`,
                        hc: dia.hc || `${dIdx + 1}`,
                        fecha: dia.jornFecha || (plan.meta && plan.meta.fecha) || '',
                        momento: String(ev.momento || 'Formativa').trim(),
                        rubro: String(ev.rubro_iii_ciclo || '').trim(),
                        seccion: String(ev.seccion_libro || '').trim(),
                        texto: String(ev.texto_docente_plan || '').trim(),
                        evidencia: String(ev.producto_evidencia || ev.nombre_corto || '').trim(),
                        instrumentoRaw: instRaw,
                        instrumentoShort: instShort,
                        detectedTab: this._detectEvalTabFromName(instRaw),
                        valor,
                        criterios
                    });
                });
            });
            if (!out.length && plan.meta && plan.meta.evaluacionCuadratura && Array.isArray(plan.meta.evaluacionCuadratura.actividades)) {
                plan.meta.evaluacionCuadratura.actividades.forEach((a, i) => {
                    if (!a) return;
                    const instRaw = String(a.instrumento || 'Rúbrica').trim();
                    const crits = a.criterios_desempeno && typeof a.criterios_desempeno === 'object'
                        ? Object.entries(a.criterios_desempeno).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`)
                        : [];
                    out.push({
                        idx: out.length,
                        diaIdx: 0,
                        diaShort: `Act. ${i + 1}`,
                        hc: `${i + 1}`,
                        fecha: (plan.meta && plan.meta.fecha) || '',
                        momento: Number(a.puntaje_individual) > 0 ? 'Sumativa' : 'Formativa',
                        rubro: String(a.rubro || '').trim(),
                        seccion: String(a.seccion || '').replace(/\*\*/g, '').trim(),
                        texto: String(a.descripcion || a.seccion || '').replace(/\*\*/g, '').trim(),
                        evidencia: String(a.seccion || '').replace(/\*\*/g, '').trim(),
                        instrumentoRaw: instRaw,
                        instrumentoShort: instRaw.split(/[(,:–-]/)[0].trim().slice(0, 26),
                        detectedTab: this._detectEvalTabFromName(instRaw),
                        valor: this._toIntPct(a.puntaje_individual),
                        criterios: crits
                    });
                });
            }
            return out;
        },

        _distributeIntPoints: function (totalRaw, count) {
            const n = Math.max(1, parseInt(count, 10) || 1);
            const total = Math.max(n, Math.round(Number(totalRaw) || n));
            const base = Math.floor(total / n);
            let rem = total - (base * n);
            const arr = [];
            for (let i = 0; i < n; i++) {
                arr.push(base + (rem > 0 ? 1 : 0));
                if (rem > 0) rem--;
            }
            return arr;
        },

        toggleEvalPanel: function () {
            this.openEvalModal();
        },

        openEvalModal: function (presetTab, presetActIdx) {
            if (!this.activePlan) return;
            const acts = this._extractPlanEvalActivities(this.activePlan);
            if (typeof presetActIdx === 'number' && presetActIdx >= 0 && acts[presetActIdx]) {
                this.evalSelectedActIdx = presetActIdx;
                this.activeEvalTab = presetTab || acts[presetActIdx].detectedTab || 'rubrica';
                if (acts[presetActIdx].valor > 0) this.evalOpts.rubValor = acts[presetActIdx].valor;
            } else if (presetTab) {
                this.activeEvalTab = presetTab;
                if (presetActIdx === -1) this.evalSelectedActIdx = -1;
            } else if (acts.length && this.evalSelectedActIdx < 0) {
                this.evalSelectedActIdx = 0;
                this.activeEvalTab = acts[0].detectedTab || 'rubrica';
                if (acts[0].valor > 0) this.evalOpts.rubValor = acts[0].valor;
            }
            this.generateEvalDoc(this.activeEvalTab, this.evalSelectedActIdx, true);
            const body = `<div id="pl-eval-modal-body">${this._renderEvalModalBody()}</div>`;
            const footer = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;flex-wrap:wrap;">
                    <div style="display:inline-flex;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden;background:#f8fafc;">
                        <button type="button" id="pl-ev-sz-carta" onclick="Views.Planificacion.setEvalPaperSize('carta')" style="padding:6px 10px;border:none;font-size:11.5px;font-weight:800;cursor:pointer;background:${this.evalPaperSize !== 'oficio' ? '#0b4fa3' : 'transparent'};color:${this.evalPaperSize !== 'oficio' ? '#ffffff' : '#475569'};">Carta</button>
                        <button type="button" id="pl-ev-sz-oficio" onclick="Views.Planificacion.setEvalPaperSize('oficio')" style="padding:6px 10px;border:none;font-size:11.5px;font-weight:800;cursor:pointer;background:${this.evalPaperSize === 'oficio' ? '#0b4fa3' : 'transparent'};color:${this.evalPaperSize === 'oficio' ? '#ffffff' : '#475569'};">Oficio</button>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;">
                        <button type="button" class="pl-btn-s" style="padding:7px 11px;font-size:12px;" onclick="Views.Planificacion.copyEvalDoc()">Copiar</button>
                        <button type="button" class="pl-btn-s" style="padding:7px 11px;font-size:12px;" onclick="Views.Planificacion.exportEvalWord()">Word (.doc)</button>
                        <button type="button" class="pl-btn-p" style="padding:7px 13px;font-size:12px;" onclick="Views.Planificacion.printEvalDoc()">PDF / Imprimir</button>
                    </div>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal('Evaluación de la Lección', body, footer, { dialog: true, maxWidth: '680px', bodyPadding: '12px' });
            } else {
                this.evalPanelOpen = true;
                this.render();
            }
        },

        setEvalPaperSize: function (sz) {
            this.evalPaperSize = sz === 'oficio' ? 'oficio' : 'carta';
            const bc = document.getElementById('pl-ev-sz-carta');
            const bo = document.getElementById('pl-ev-sz-oficio');
            if (bc) {
                bc.style.background = this.evalPaperSize === 'carta' ? '#0b4fa3' : 'transparent';
                bc.style.color = this.evalPaperSize === 'carta' ? '#ffffff' : '#475569';
            }
            if (bo) {
                bo.style.background = this.evalPaperSize === 'oficio' ? '#0b4fa3' : 'transparent';
                bo.style.color = this.evalPaperSize === 'oficio' ? '#ffffff' : '#475569';
            }
        },

        selectEvalActivity: function (actIdx) {
            const acts = this._extractPlanEvalActivities(this.activePlan);
            this.evalSelectedActIdx = (typeof actIdx === 'number' && acts[actIdx]) ? actIdx : -1;
            if (this.evalSelectedActIdx >= 0) {
                const act = acts[this.evalSelectedActIdx];
                this.activeEvalTab = act.detectedTab || this.activeEvalTab;
                if (act.valor > 0) this.evalOpts.rubValor = act.valor;
            }
            this.generateEvalDoc(this.activeEvalTab, this.evalSelectedActIdx, true);
            this._refreshEvalModal();
        },

        setEvalTab: function (tab) {
            this.activeEvalTab = tab;
            this.generateEvalDoc(tab, this.evalSelectedActIdx, true);
            this._refreshEvalModal();
        },

        _refreshEvalModal: function () {
            const box = document.getElementById('pl-eval-modal-body');
            if (box) {
                box.innerHTML = this._renderEvalModalBody();
            }
        },

        selectEvalHubPlan: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            this.activePlan = hist[idx];
            this.evalSelectedActIdx = -1;
            const acts = this._extractPlanEvalActivities(this.activePlan);
            if (acts.length) {
                this.evalSelectedActIdx = 0;
                this.activeEvalTab = acts[0].detectedTab || 'rubrica';
                if (acts[0].valor > 0) this.evalOpts.rubValor = acts[0].valor;
            }
            this.generateEvalDoc(this.activeEvalTab, this.evalSelectedActIdx, true);
            this.renderEvalHub();
        },

        _getEvalInstrumentTabs: function () {
            return [
                { id: 'rubrica', label: 'Rúbrica' },
                { id: 'cotejo', label: 'Lista de Cotejo' },
                { id: 'escala', label: 'Escala de Estimación' },
                { id: 'cuestionario', label: 'Cuestionario / Hoja' },
                { id: 'prueba', label: 'Prueba Corta' },
                { id: 'examen', label: 'Examen' },
                { id: 'recuperacion', label: 'Planes de Recuperación' }
            ];
        },

        _getAutoQuestionCount: function (gradoRaw, tab) {
            const gNum = parseInt(this._normalizeGradoNum ? this._normalizeGradoNum(gradoRaw) : String(gradoRaw || '').replace(/\D/g, ''), 10) || 8;
            if (tab === 'rubrica' || tab === 'cotejo' || tab === 'escala') return gNum <= 3 ? 3 : (gNum <= 6 ? 4 : 5);
            if (tab === 'prueba') return gNum <= 3 ? 5 : (gNum <= 6 ? 5 : 5);
            if (tab === 'recuperacion') return 2;
            // Examen / Cuestionario según grado
            if (gNum <= 3) return 10;
            if (gNum <= 6) return 15;
            if (gNum <= 9) return 25;
            return 30;
        },

        _ensureEvalForm: function () {
            if (this.evalForm) return this.evalForm;
            this.evalForm = {
                planId: '__manual__',
                sourceKey: '',
                centro: '',
                cursoId: '',
                grado: '',
                seccion: '',
                asignatura: '',
                parcial: '',
                unidadNum: '',
                leccionNum: '',
                leccionNums: [],
                leccionTitulo: '',
                tema: ''
            };
            return this.evalForm;
        },

        _syncEvalFormFromPlan: function (plan) {
            const f = this._ensureEvalForm();
            const m = (plan && plan.meta) || {};
            const temaClean = m.leccionNum
                ? `${m.leccionNum}${m.leccionTitulo ? ' – ' + m.leccionTitulo : ''}`
                : (this._formatTemaNatural ? this._formatTemaNatural(m.tema || '') : (m.tema || ''));
            const isEng = /ingl[eé]s|english/i.test(String(m.asignatura || f.asignatura || ''));
            this.evalForm = {
                planId: (plan && plan.id) || '__manual__',
                sourceKey: (plan && plan.id) ? `plan:${plan.id}` : '',
                centro: m.centro || f.centro || '',
                cursoId: m.cursoId || f.cursoId || '',
                grado: m.grado || f.grado || '8vo',
                seccion: m.seccion || f.seccion || '',
                asignatura: m.asignatura || f.asignatura || 'Español',
                parcial: m.parcial || f.parcial || 'I Parcial',
                unidadNum: Number(m.unidadNum) || this._normalizeParcialNum(m.parcial || f.parcial),
                leccionNum: m.leccionNum || '',
                leccionTitulo: m.leccionTitulo || '',
                tema: temaClean || ''
            };
            if (isEng) this.evalOpts.lang = 'en';
        },

        selectEvalCenter: function (nom) {
            const f = this._ensureEvalForm();
            f.centro = nom || '';
            this.renderEvalHub();
        },

        selectEvalCourse: function (courseId) {
            const f = this._ensureEvalForm();
            const c = this._getCoursesList().find(x => String(x.id) === String(courseId));
            if (c) {
                f.cursoId = String(c.id);
                f.grado = c.grado || c.nombre || f.grado;
                f.seccion = c.seccion || '';
                if (c.centroEducativo) f.centro = c.centroEducativo;
                if (c.asignatura) {
                    f.asignatura = String(c.asignatura).trim();
                    this.evalOpts.lang = /ingl[eé]s|english/i.test(f.asignatura) ? 'en' : 'es';
                }
            } else {
                f.cursoId = '';
            }
            f.planId = '__manual__';
            f.sourceKey = '';
            f.leccionNum = '';
            f.leccionNums = [];
            f.leccionTitulo = '';
            f.tema = '';
            this.activePlan = null;
            this.renderEvalHub();
        },

        selectEvalSubject: function (asig) {
            const f = this._ensureEvalForm();
            f.asignatura = asig || 'Español';
            this.evalOpts.lang = /ingl[eé]s|english/i.test(f.asignatura) ? 'en' : 'es';
            f.planId = '__manual__';
            f.sourceKey = '';
            f.leccionNum = '';
            f.leccionNums = [];
            f.leccionTitulo = '';
            f.tema = '';
            this.activePlan = null;
            this.renderEvalHub();
        },

        selectEvalParcial: function (parcial) {
            const f = this._ensureEvalForm();
            f.parcial = parcial || 'I Parcial';
            f.unidadNum = this._normalizeParcialNum(f.parcial);
            f.planId = '__manual__';
            f.sourceKey = '';
            f.leccionNum = '';
            f.leccionNums = [];
            f.leccionTitulo = '';
            f.tema = '';
            this.activePlan = null;
            this.renderEvalHub();
        },

        toggleEvalLessonMulti: function (lecNum) {
            const f = this._ensureEvalForm();
            const n = Number(lecNum);
            if (!n) return;
            if (!Array.isArray(f.leccionNums)) f.leccionNums = [];
            const idx = f.leccionNums.indexOf(n);
            if (idx >= 0) f.leccionNums.splice(idx, 1);
            else f.leccionNums.push(n);
            f.leccionNums.sort((a, b) => a - b);
            f.planId = '__manual__';
            f.sourceKey = '';
            f.leccionNum = f.leccionNums.length === 1 ? f.leccionNums[0] : '';
            f.leccionTitulo = '';
            f.tema = f.leccionNums.length ? `Lecciones ${f.leccionNums.join(', ')}` : '';
            this.activePlan = null;
            this.renderEvalHub();
        },

        setEvalLessonsPreset: function (mode) {
            const f = this._ensureEvalForm();
            const uNum = Number(f.unidadNum) || this._normalizeParcialNum(f.parcial);
            const activeCat = this._getCatalogFor ? this._getCatalogFor(f.asignatura, f.grado) : null;
            const unitLecs = (activeCat && Array.isArray(activeCat.lecciones))
                ? activeCat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === uNum)
                : [];
            const allNums = unitLecs.map(l => Number(l.leccion)).filter(Boolean).sort((a, b) => a - b);
            const mid = Math.ceil(allNums.length / 2);
            if (mode === 'first') f.leccionNums = allNums.slice(0, mid);
            else if (mode === 'second') f.leccionNums = allNums.slice(mid);
            else if (mode === 'all') f.leccionNums = allNums.slice();
            else f.leccionNums = [];
            f.planId = '__manual__';
            f.sourceKey = '';
            f.leccionNum = f.leccionNums.length === 1 ? f.leccionNums[0] : '';
            f.leccionTitulo = '';
            f.tema = f.leccionNums.length ? `Lecciones ${f.leccionNums.join(', ')}` : '';
            this.activePlan = null;
            this.renderEvalHub();
        },

        selectEvalInstrument: function (tabId) {
            this.activeEvalTab = tabId || '';
            this._evalDdOpen = '';
            this._evalPickerPending = false;
            this.renderEvalHub();
        },

        toggleEvalDd: function (which, ev) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            this._evalDdOpen = (this._evalDdOpen === which) ? '' : which;
            this.renderEvalHub();
        },

        selectEvalPlanTipo: function (planLabel) {
            this.activeEvalTab = 'recuperacion';
            this.evalOpts.recTipo = planLabel || 'Plan Remedial';
            this._evalDdOpen = '';
            this._evalPickerPending = false;
            this.renderEvalHub();
        },

        selectEvalSourceLesson: function (val) {
            const f = this._ensureEvalForm();
            f.sourceKey = val || '';
            if (!val) {
                f.planId = '__manual__';
                f.leccionNum = '';
                f.leccionTitulo = '';
                this.activePlan = null;
                this.renderEvalHub();
                return;
            }
            if (val.startsWith('plan:')) {
                const pid = val.slice(5);
                this.selectEvalHubPlanById(pid);
                return;
            }
            if (val.startsWith('cat:')) {
                const [uStr, lStr] = val.slice(4).split('-');
                const uNum = Number(uStr) || this._normalizeParcialNum(f.parcial);
                const lNum = Number(lStr) || '';
                const cat = this._getCatalogFor ? this._getCatalogFor(f.asignatura, f.grado) : null;
                const lec = (cat && Array.isArray(cat.lecciones))
                    ? cat.lecciones.find(l => Number(l.unidad) === uNum && Number(l.leccion) === lNum)
                    : null;
                f.planId = '__manual__';
                this.activePlan = null;
                f.unidadNum = uNum;
                f.leccionNum = lNum;
                f.leccionTitulo = (lec && lec.titulo) || '';
                f.tema = lec
                    ? `${lec.chapter ? `Chapter ${lec.chapter}` : `Lección ${lNum}`}: ${lec.titulo}`
                    : f.tema;
                this.renderEvalHub();
            }
        },

        openEvalInstrumentPicker: function () {
            this.renderEvalHub();
        },

        pickEvalInstrument: function (tabId) {
            this.activeEvalTab = tabId || 'rubrica';
            this._evalPickerPending = false;
            if (window.UI && typeof UI.closeModal === 'function') UI.closeModal();
            if (window.Router && Router.current !== 'evaluacion-hn') {
                Router.navigate('evaluacion-hn');
            } else {
                this.renderEvalHub();
            }
        },

        selectEvalHubPlanById: function (planId) {
            const hist = this._loadHistory();
            const f = this._ensureEvalForm();
            if (planId === '__manual__') {
                this.activePlan = null;
                this.evalSelectedActIdx = -1;
                f.planId = '__manual__';
                f.sourceKey = '';
                this.renderEvalHub();
                return;
            }
            const found = hist.find(p => p.id === planId) || hist[0] || null;
            this.activePlan = found;
            this.evalSelectedActIdx = -1;
            if (found) this._syncEvalFormFromPlan(found);
            this.renderEvalHub();
        },

        toggleHojaTipo: function (tp) {
            const arr = Array.isArray(this.evalOpts.hojaTipos) ? this.evalOpts.hojaTipos : (this.evalOpts.hojaTipos = []);
            const i = arr.indexOf(tp);
            if (i >= 0) arr.splice(i, 1);
            else arr.push(tp);
            this.renderEvalHub();
        },

        generateEvalFromHub: async function () {
            const f = this._ensureEvalForm();
            const tab = this.activeEvalTab || '';
            if (!f.grado || !f.asignatura || !f.parcial || !tab) {
                if (window.UI && UI.toast) UI.toast('Selecciona grado, asignatura, parcial e instrumento antes de generar.', 'warning');
                return;
            }
            this._openModuleGenModal('eval', 'loading');
            try {
                await new Promise(resolve => setTimeout(resolve, 140));
                const autoCount = this._getAutoQuestionCount(f.grado, tab);
                if (tab === 'examen' || tab === 'prueba') {
                    const targetCount = this.evalOpts.countMode === 'custom'
                        ? Math.max(1, Math.round(Number(this.evalOpts.customCount) || autoCount))
                        : autoCount;
                    this.evalOpts.examCount = targetCount;
                }

                const uNum = Number(f.unidadNum) || this._normalizeParcialNum(f.parcial);
                const lNum = Number(f.leccionNum) || '';
                const selNums = (Array.isArray(f.leccionNums) && f.leccionNums.length) ? f.leccionNums.slice() : null;
                const activeCat = await this._ensureCatalogFor(f.asignatura, f.grado);
                const aggUnit = this._aggregateUnitCatalogData(activeCat, uNum, selNums || lNum);
                const catLec = aggUnit && aggUnit.primaryLec ? aggUnit.primaryLec : null;

                // Si es sin plan guardado, armar plan completo conectado al catálogo oficial del grado/asignatura
                if (!this.activePlan || f.planId === '__manual__') {
                    const centroDef = f.centro || (this._getConfiguredCenters && this._getConfiguredCenters()[0]?.nombre) || 'Centro Educativo';
                    const docenteDef = (this._getDocenteReal && this._getDocenteReal()) || 'Docente';
                    const stds = (aggUnit && aggUnit.estandares.length) ? aggUnit.estandares.slice() : [];
                    const exps = (aggUnit && aggUnit.expectativas_logro.length) ? aggUnit.expectativas_logro.slice() : [];
                    const conc = (aggUnit && aggUnit.contenidos.length)
                        ? aggUnit.contenidos.slice()
                        : (f.tema ? [f.tema] : []);
                    const sesList = (aggUnit && aggUnit.sesiones.length) ? aggUnit.sesiones : [];
                    this.activePlan = {
                        id: 'manual_eval_' + Date.now(),
                        meta: {
                            centro: centroDef,
                            docente: docenteDef,
                            cursoId: f.cursoId || '',
                            asignatura: f.asignatura || 'Español',
                            grado: f.grado || '8vo',
                            seccion: f.seccion || '',
                            parcial: f.parcial || 'I Parcial',
                            unidadNum: uNum,
                            leccionNum: lNum,
                            leccionNums: selNums || (lNum ? [lNum] : []),
                            leccionTitulo: f.leccionTitulo || (catLec && catLec.titulo) || '',
                            catalogKey: lNum ? `${uNum}-${lNum}` : '',
                            tema: f.tema || (catLec && catLec.titulo) || `Unidad ${uNum} · ${f.asignatura || 'Español'}`,
                            estandar: stds.join('\n'),
                            bloque: '',
                            capsulasTeoricas: (aggUnit && aggUnit.capsulas_teoricas) || null,
                            bancoItemesPro: (aggUnit && aggUnit.banco_itemes_pro) || null,
                            bancoExamenParcial: (activeCat && activeCat.banco_examen_parcial) || null
                        },
                        data: {
                            dias: sesList.map(s => ({
                                objetivoOperativo: s.objetivo_operativo_clase || s.objetivo || '',
                                contenidosConceptuales: s.contenidos_conceptuales || []
                            })),
                            contenidos: { conceptuales: conc.join(' · ') },
                            expectativasList: exps,
                            estandaresList: stds
                        }
                    };
                } else {
                    this.activePlan = JSON.parse(JSON.stringify(this.activePlan));
                    this.activePlan.meta.centro = f.centro || this.activePlan.meta.centro;
                    this.activePlan.meta.grado = f.grado || this.activePlan.meta.grado;
                    this.activePlan.meta.seccion = f.seccion !== undefined ? f.seccion : this.activePlan.meta.seccion;
                    this.activePlan.meta.asignatura = f.asignatura || this.activePlan.meta.asignatura;
                    this.activePlan.meta.parcial = f.parcial || this.activePlan.meta.parcial;
                    if (f.tema) this.activePlan.meta.tema = f.tema;
                    if (aggUnit) {
                        if (!this.activePlan.meta.capsulasTeoricas) this.activePlan.meta.capsulasTeoricas = aggUnit.capsulas_teoricas;
                        if (!this.activePlan.meta.bancoItemesPro) this.activePlan.meta.bancoItemesPro = aggUnit.banco_itemes_pro;
                        if (!this.activePlan.meta.bancoExamenParcial && activeCat && activeCat.banco_examen_parcial) {
                            this.activePlan.meta.bancoExamenParcial = activeCat.banco_examen_parcial;
                        }
                    }
                }
                this.generateEvalDoc(tab, this.evalSelectedActIdx, true);
                this.saveCurrentEval(true);
                setTimeout(() => {
                    this._openModuleGenModal('eval', 'done');
                }, 260);
            } catch (err) {
                console.error('[EvaluacionHN] Error al generar instrumento:', err);
                if (window.UI && typeof UI.closeModal === 'function') UI.closeModal();
                if (window.UI && typeof UI.toast === 'function') {
                    UI.toast('No se pudo generar el instrumento: ' + (err && err.message ? err.message : 'error inesperado'), 'error');
                }
            }
        },

        regenerateEvalVariant: function () {
            if (!this.activePlan) return;
            this._evalVariantSeed = (Number(this._evalVariantSeed) || 0) + 1;
            this.generateEvalDoc(this.activeEvalTab, this.evalSelectedActIdx, true);
            this.saveCurrentEval(true);
            this.openEvalPreviewModal();
            if (window.UI && typeof UI.toast === 'function') {
                UI.toast(`Nueva versión (#${this._evalVariantSeed + 1}) generada`, 'success');
            }
        },

        openEvalPreviewModal: function () {
            if (!this.activePlan) return;
            if (!this.activeEvalDoc) {
                this.generateEvalDoc(this.activeEvalTab, this.evalSelectedActIdx, true);
            }
            if (!this.activeEvalDoc) return;
            const vw = window.innerWidth || 1024;
            const modalMaxW = vw >= 1100 ? '880px' : (vw >= 700 ? '92vw' : '96vw');
            const body = `
                <div style="border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;padding:10px;max-height:66vh;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;">
                    <div id="ev-doc-vp" style="width:100%;overflow:hidden;position:relative;">
                        <div id="ev-doc-sheet" style="width:100%;">
                            ${this.activeEvalDoc.html || ''}
                        </div>
                    </div>
                </div>`;
            const footer = `
                <div style="display:grid;gap:8px;width:100%;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:#334155;cursor:pointer;">
                            <input type="checkbox" ${this.evalOpts.includeClave ? 'checked' : ''} onchange="Views.Planificacion.evalOpts.includeClave=this.checked; Views.Planificacion.generateEvalDoc(Views.Planificacion.activeEvalTab, Views.Planificacion.evalSelectedActIdx, true); Views.Planificacion.openEvalPreviewModal();"> Clave docente
                        </label>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <button type="button" onclick="Views.Planificacion.regenerateEvalVariant()" style="padding:4px 10px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#0b4fa3;font-size:11px;font-weight:800;cursor:pointer;">↻ Volver a generar</button>
                            <div style="display:inline-flex;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#f8fafc;">
                                <button type="button" id="pl-ev-sz-carta" onclick="Views.Planificacion.setEvalPaperSize('carta')" style="padding:4px 9px;border:none;font-size:11px;font-weight:800;cursor:pointer;background:${this.evalPaperSize !== 'oficio' ? '#0b4fa3' : 'transparent'};color:${this.evalPaperSize !== 'oficio' ? '#ffffff' : '#475569'};">Carta</button>
                                <button type="button" id="pl-ev-sz-oficio" onclick="Views.Planificacion.setEvalPaperSize('oficio')" style="padding:4px 9px;border:none;font-size:11px;font-weight:800;cursor:pointer;background:${this.evalPaperSize === 'oficio' ? '#0b4fa3' : 'transparent'};color:${this.evalPaperSize === 'oficio' ? '#ffffff' : '#475569'};">Oficio</button>
                            </div>
                        </div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:7px;width:100%;">
                        <button type="button" class="pl-btn-s" style="padding:8px 10px;font-size:12px;" onclick="Views.Planificacion.copyEvalDoc()">Copiar</button>
                        <button type="button" class="pl-btn-s" style="padding:8px 10px;font-size:12px;" onclick="Views.Planificacion.exportEvalWord()">Word (.doc)</button>
                        <button type="button" class="pl-btn-p" style="padding:8px 10px;font-size:12px;" onclick="Views.Planificacion.printEvalDoc()">PDF / Imprimir</button>
                    </div>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal(this.activeEvalDoc.titulo || 'Vista Previa', body, footer, { dialog: true, maxWidth: modalMaxW, bodyPadding: '10px' });
                requestAnimationFrame(() => this._fitResponsiveDoc('ev-doc-vp', 'ev-doc-sheet', 680));
                setTimeout(() => this._fitResponsiveDoc('ev-doc-vp', 'ev-doc-sheet', 680), 120);
            } else {
                this.printEvalDoc();
            }
        },

        renderEvalHub: function () {
            const el = document.getElementById('content');
            if (!el) return;
            if (typeof this._preloadCatalogEsp7 === 'function' && !this._getCatalogEsp7()) {
                this._preloadCatalogEsp7().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogEsp8 === 'function' && !this._getCatalogEsp8()) {
                this._preloadCatalogEsp8().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogEsp9 === 'function' && !this._getCatalogEsp9()) {
                this._preloadCatalogEsp9().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogIng7 === 'function' && !this._getCatalogIng7()) {
                this._preloadCatalogIng7().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogIng8 === 'function' && !this._getCatalogIng8()) {
                this._preloadCatalogIng8().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogSoc7 === 'function' && !this._getCatalogSoc7()) {
                this._preloadCatalogSoc7().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogSoc9 === 'function' && !this._getCatalogSoc9()) {
                this._preloadCatalogSoc9().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogMat7 === 'function' && !this._getCatalogMat7()) {
                this._preloadCatalogMat7().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogMat8 === 'function' && !this._getCatalogMat8()) {
                this._preloadCatalogMat8().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            if (typeof this._preloadCatalogMat9 === 'function' && !this._getCatalogMat9()) {
                this._preloadCatalogMat9().then(() => {
                    if (window.Router && Router.current === 'evaluacion-hn') this.activeEvalDoc = null;
                });
            }
            const hist = this._loadHistory();
            const f = this._ensureEvalForm();
            const o = this.evalOpts;
            const centers = this._getConfiguredCenters ? this._getConfiguredCenters() : [];
            const courses = this._getUniqueCourses ? this._getUniqueCourses() : [];
            const readyForTopics = Boolean(f.grado && f.asignatura && f.parcial);
            const uNum = readyForTopics ? (Number(f.unidadNum) || this._normalizeParcialNum(f.parcial)) : 0;
            const activeCat = (readyForTopics && this._getCatalogFor) ? this._getCatalogFor(f.asignatura, f.grado) : null;
            const catLecs = (readyForTopics && activeCat && Array.isArray(activeCat.lecciones))
                ? activeCat.lecciones.filter(l => Number(l.parcial_num || l.unidad) === uNum)
                : [];
            const asigNorm = this._normText(f.asignatura);
            const gNorm = this._normalizeGradoNum(f.grado);
            const matchingPlans = readyForTopics ? hist.filter(p => {
                const pm = (p && p.meta) || {};
                const pa = this._normText(pm.asignatura);
                const pg = this._normalizeGradoNum(pm.grado);
                return (!pa || pa === asigNorm) && (!pg || pg === gNorm);
            }) : [];
            const tab = this.activeEvalTab || '';
            const tabs = this._getEvalInstrumentTabs();
            const instTabs = tabs.filter(t => t.id !== 'recuperacion');
            const planItems = [
                { label: 'Plan Remedial', icon: 'heart-handshake' },
                { label: 'Plan de Reforzamiento', icon: 'trending-up' },
                { label: 'Plan de Nivelación', icon: 'layers' },
                { label: 'Plan Tutorial', icon: 'user-check' }
            ];
            const curTabObj = tabs.find(t => t.id === tab) || null;
            const isRec = (tab === 'recuperacion');
            const isInstActive = Boolean(curTabObj && !isRec);
            const autoCount = this._getAutoQuestionCount(f.grado || '8', tab || 'examen');
            const isRubricLike = (tab === 'rubrica' || tab === 'cotejo' || tab === 'escala');
            const isHoja = (tab === 'cuestionario');
            const isTest = (tab === 'prueba' || tab === 'examen');
            const hojaAllTipos = ['Completar', 'Preguntas Abiertas', 'Mapa Conceptual', 'Tabla', 'Dibujo Libre', 'Selección Múltiple', 'Pareo'];
            const ctaLabel = !curTabObj ? 'Elige un instrumento o plan' : (isRec ? `Crear ${o.recTipo || 'Plan'}` : `Generar ${curTabObj.label}`);
            const recSemCount = Math.max(1, Number(o.recSemanas) || 1);
            const pesoValor = isRec
                ? `${recSemCount} ${recSemCount === 1 ? 'semana' : 'semanas'}`
                : `${Math.max(1, Math.round(Number(isRubricLike ? o.rubValor : (tab === 'examen' ? o.examValor : o.pruebaValor)) || 5))}%`;
            const doneSteps = [
                Boolean(f.grado),
                Boolean(f.asignatura),
                Boolean(f.parcial),
                Boolean(curTabObj)
            ];
            const doneCount = doneSteps.filter(Boolean).length;
            const progressPct = Math.round((doneCount / 4) * 100);
            const missingLabels = [
                !f.grado ? 'grado' : '',
                !f.asignatura ? 'asignatura' : '',
                !f.parcial ? 'parcial' : '',
                !curTabObj ? 'instrumento o plan' : ''
            ].filter(Boolean);
            const nextHint = doneCount === 4
                ? `Listo para generar (${pesoValor})`
                : `Paso ${Math.min(4, doneCount + 1)}/4 · Falta: ${missingLabels.join(', ')}`;
            const hasCatSupport = Boolean(activeCat && catLecs.length);
            const summaryChips = [
                f.grado ? `${f.grado}${f.seccion ? ' · Sec. ' + f.seccion : ''}` : '',
                f.asignatura || '',
                f.parcial || '',
                isRec ? (o.recTipo || 'Plan Remedial') : (curTabObj ? curTabObj.label : '')
            ].filter(Boolean);
            const ddOpen = this._evalDdOpen || '';
            const evalHist = this._loadEvalHistory();
            const isEvalHist = this.evalViewMode === 'history';
            const topTabsHtml = `
                <div class="ev-top-hero">
                    <div class="ev-top-tabs">
                        <button type="button" class="ev-top-tab${!isEvalHist ? ' active' : ''}" onclick="Views.Planificacion.setEvalViewMode('form')">
                            <i data-lucide="sliders-horizontal" style="width:14px;height:14px;"></i>
                            <span>Generar</span>
                        </button>
                        <button type="button" class="ev-top-tab${isEvalHist ? ' active' : ''}" onclick="Views.Planificacion.setEvalViewMode('history')">
                            <i data-lucide="history" style="width:14px;height:14px;"></i>
                            <span>Historial (${evalHist.length})</span>
                        </button>
                    </div>
                </div>
            `;
            if (isEvalHist) {
                const curFilter = this._evalHistFilter || 'Todas';
                const q = String(this._evalHistQuery || '').trim();
                const norm = (s) => this._normText(s);
                const baseSubs = ['Todas', 'Español', 'Matemáticas', 'Ciencias Naturales', 'Estudios Sociales', 'Inglés', 'Educación Cívica'];
                const extraSubs = evalHist.map(r => String((r && r.meta && r.meta.asignatura) || '').trim()).filter(Boolean);
                const pills = Array.from(new Set([...baseSubs, ...extraSubs]));
                const filtered = evalHist.filter(rec => {
                    const asig = (rec && rec.meta && rec.meta.asignatura) || '';
                    if (curFilter !== 'Todas' && norm(asig) !== norm(curFilter)) return false;
                    if (q) {
                        const hay = norm(`${asig} ${rec.titulo || ''} ${rec.tipoLabel || ''} ${(rec.meta && rec.meta.tema) || ''} ${(rec.meta && rec.meta.grado) || ''} ${(rec.meta && rec.meta.parcial) || ''}`);
                        if (!hay.includes(norm(q))) return false;
                    }
                    return true;
                });
                el.innerHTML = `
                    <style>
                        body[data-a360-route="evaluacion-hn"] .course-selector { display: none !important; }
                        .ev-wrap{max-width:640px;margin:0 auto;padding:8px 10px 88px;font-family:inherit;color:#0f172a}
                        .ev-top-hero{position:relative;overflow:hidden;background:#ffffff;border:1px solid #e2e8f0;border-radius:15px;padding:6px;margin-bottom:10px;box-shadow:0 2px 8px rgba(15,23,42,0.04)}
                        .ev-top-arc-bg{position:absolute;pointer-events:none;z-index:0;width:176px;height:176px;top:-74px;right:-22px}
                        .ev-top-tabs{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;background:rgba(238,242,247,0.72);border:1px solid rgba(219,227,238,0.85);border-radius:11px}
                        .ev-top-tab{height:36px;border:none;border-radius:9px;background:transparent;color:#475569;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .15s ease}
                        .ev-top-tab.active{background:rgba(255,255,255,0.92);color:#0b4fa3;box-shadow:0 2px 8px rgba(15,23,42,0.08)}
                        .ev-hist-bar{display:flex;align-items:center;gap:8px;margin-bottom:12px}
                        .ev-hist-pills{display:flex;align-items:center;gap:7px;overflow-x:auto;flex:1;padding:2px 0;-webkit-overflow-scrolling:touch;scrollbar-width:none}
                        .ev-hist-pills::-webkit-scrollbar{display:none}
                        .ev-hist-pill{border:1.5px solid #cbd5e1;background:#ffffff;color:#334155;border-radius:999px;padding:7px 14px;font-size:12px;font-weight:700;white-space:nowrap;cursor:pointer;font-family:inherit;transition:all .15s ease}
                        .ev-hist-pill.active{background:#0b4fa3;border-color:transparent;color:#ffffff;box-shadow:0 3px 10px rgba(11,79,163,0.22)}
                        .ev-hist-search-btn{width:34px!important;height:34px!important;min-width:34px!important;max-width:34px!important;min-height:34px!important;max-height:34px!important;aspect-ratio:1/1;box-sizing:border-box!important;flex:0 0 34px!important;border-radius:50%!important;border:1.5px solid #cbd5e1;background:#ffffff;color:#0b4fa3;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0!important}
                        .ev-hist-card{background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:12px 13px;box-shadow:0 4px 12px rgba(15,23,42,0.04)}
                        .ev-hist-empty{text-align:center;padding:44px 20px 32px;display:flex;flex-direction:column;align-items:center;background:#ffffff;border:1px solid #e2e8f0;border-radius:20px}
                        .ev-hist-empty-ico{width:72px!important;height:72px!important;min-width:72px!important;max-width:72px!important;min-height:72px!important;max-height:72px!important;aspect-ratio:1/1;padding:0!important;box-sizing:border-box!important;flex:0 0 72px!important;border-radius:50%!important;background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 100%)!important;border:1.5px solid #fed7aa!important;color:#ea580c!important;display:flex!important;align-items:center!important;justify-content:center!important;margin:0 auto 14px!important;box-shadow:0 6px 18px rgba(234,88,12,0.10)}
                        .ev-hist-cta{margin-top:18px;border:none;border-radius:999px;background:#0b4fa3;color:#ffffff;padding:11px 24px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(11,79,163,0.24)}
                        .ev-sel,.ev-inp{width:100%;height:38px;padding:0 11px;border:1.25px solid #e2e8f0;border-radius:12px;font-size:13px;font-weight:600;background:#ffffff;color:#0f172a;box-sizing:border-box;font-family:inherit;outline:none}
                        .pl-btn-s{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:10px;padding:6px 10px;font-weight:700;font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
                    </style>
                    <div class="ev-wrap">
                        ${topTabsHtml}
                        <div class="ev-hist-bar">
                            <div class="ev-hist-pills">
                                ${pills.map(sub => `<button type="button" class="ev-hist-pill${curFilter === sub ? ' active' : ''}" onclick="Views.Planificacion.setEvalHistFilter('${sub.replace(/'/g, "\\'")}')">${this._esc(sub)}</button>`).join('')}
                            </div>
                            <button type="button" class="ev-hist-search-btn" onclick="Views.Planificacion.toggleEvalHistSearch()" title="Buscar en historial" aria-label="Buscar en historial">
                                <i data-lucide="search" style="width:16px;height:16px;"></i>
                            </button>
                        </div>
                        ${this._evalHistSearchOpen ? `
                            <div style="margin-bottom:12px;">
                                <input type="search" class="ev-inp" placeholder="Buscar por instrumento, asignatura, tema o grado..." value="${this._esc(this._evalHistQuery || '')}" oninput="Views.Planificacion.setEvalHistQuery(this.value)" autofocus>
                            </div>
                        ` : ''}
                        ${!filtered.length ? `
                            <div class="ev-hist-empty">
                                <div class="ev-hist-empty-ico"><i data-lucide="clipboard-list" style="width:30px;height:30px;"></i></div>
                                <div style="font-size:16px;font-weight:800;color:#0f172a;margin-bottom:5px;">${(curFilter !== 'Todas' || q) ? `Sin evaluaciones en ${this._esc(curFilter)}` : 'Tu historial está vacío'}</div>
                                <div style="font-size:12.5px;color:#64748b;max-width:260px;line-height:1.45;">${(curFilter !== 'Todas' || q) ? 'Prueba otra asignatura o genera un instrumento nuevo.' : 'Las rúbricas, listas de cotejo, pruebas, exámenes y planes que generes aparecerán aquí.'}</div>
                                <button type="button" class="ev-hist-cta" onclick="Views.Planificacion.setEvalViewMode('form')">Generar Evaluación</button>
                            </div>
                        ` : `
                            <div style="display:grid;gap:9px;">
                                ${filtered.map(rec => {
                                    const rm = rec.meta || {};
                                    const safeId = String(rec.id || '').replace(/'/g, "\\'");
                                    return `
                                        <div class="ev-hist-card">
                                            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                                                <div style="cursor:pointer;flex:1;min-width:0;" onclick="Views.Planificacion.openEvalFromHistory('${safeId}')">
                                                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                                                        <span style="font-size:10.5px;font-weight:800;color:#0b4fa3;background:#eff6ff;border:1px solid #bfdbfe;padding:2px 8px;border-radius:999px;">${this._esc(rm.asignatura || 'Asignatura')}</span>
                                                        <span style="font-size:10.5px;font-weight:800;color:#c2410c;background:#fff7ed;border:1px solid #fed7aa;padding:2px 8px;border-radius:999px;">${this._esc(rec.tipoLabel || 'Instrumento')}</span>
                                                    </div>
                                                    <div style="font-weight:800;font-size:13.5px;color:#0f172a;line-height:1.28;">${this._esc(rec.titulo || rm.tema || 'Instrumento de Evaluación')}</div>
                                                    <div style="font-size:11.5px;color:#64748b;margin-top:3px;">${this._esc(rm.grado || '')}${rm.parcial ? ' · ' + this._esc(rm.parcial) : ''}${rec.updatedAt || rec.createdAt ? ' · ' + new Date(rec.updatedAt || rec.createdAt).toLocaleDateString() : ''}</div>
                                                </div>
                                                <button type="button" class="pl-btn-s" style="color:#dc2626;padding:6px 9px;" onclick="Views.Planificacion.deleteEvalHistory('${safeId}')" title="Eliminar">✕</button>
                                            </div>
                                            <div style="display:flex;gap:6px;margin-top:9px;padding-top:8px;border-top:1px dashed #e2e8f0;">
                                                <button type="button" class="pl-btn-s" style="flex:1;justify-content:center;color:#0b4fa3;background:#f0f9ff;border-color:#bae6fd;" onclick="Views.Planificacion.openEvalFromHistory('${safeId}')">Vista Previa</button>
                                                <button type="button" class="pl-btn-s" onclick="Views.Planificacion.openEvalFromHistory('${safeId}','pdf')">PDF</button>
                                                <button type="button" class="pl-btn-s" onclick="Views.Planificacion.openEvalFromHistory('${safeId}','word')">Word</button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                `;
                if (window.lucide) window.lucide.createIcons();
                return;
            }
            const tabIconMap = {
                rubrica: 'table-2',
                cotejo: 'list-checks',
                escala: 'sliders-horizontal',
                cuestionario: 'file-spreadsheet',
                prueba: 'zap',
                examen: 'file-check-2',
                recuperacion: 'refresh-cw'
            };
            const curIcon = (tab && tabIconMap[tab]) || 'clipboard-check';

            el.innerHTML = `
                <style>
                    body[data-a360-route="evaluacion-hn"] .course-selector { display: none !important; }
                    .ev-wrap{max-width:640px;margin:0 auto;padding:8px 10px 88px;font-family:inherit;color:#0f172a}
                    .ev-top-hero{position:relative;overflow:hidden;background:#ffffff;border:1px solid #e2e8f0;border-radius:15px;padding:6px;margin-bottom:10px;box-shadow:0 2px 8px rgba(15,23,42,0.04)}
                    .ev-top-arc-bg{position:absolute;pointer-events:none;z-index:0;width:176px;height:176px;top:-74px;right:-22px}
                    .ev-top-tabs{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;background:rgba(238,242,247,0.72);border:1px solid rgba(219,227,238,0.85);border-radius:11px}
                    .ev-top-tab{height:36px;border:none;border-radius:9px;background:transparent;color:#475569;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:all .15s ease}
                    .ev-top-tab.active{background:rgba(255,255,255,0.92);color:#0b4fa3;box-shadow:0 2px 8px rgba(15,23,42,0.08)}
                    .ev-card{position:relative;overflow:visible;background:#ffffff;border:1px solid rgba(15,23,42,0.07);border-radius:20px;padding:16px 15px 15px;box-shadow:0 10px 28px rgba(15,23,42,0.06),0 1px 3px rgba(15,23,42,0.04)}
                    .ev-bar-wrap{margin-bottom:13px}
                    .ev-bar-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;color:#475569;margin-bottom:5px}
                    .ev-bar{height:5px;border-radius:99px;background:#e2e8f0;overflow:hidden}
                    .ev-bar-fill{height:100%;border-radius:99px;background:#0b4fa3;transition:width .25s ease}
                    .ev-summary-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,#f8fafc 0%,#eff6ff 100%);border:1px solid #bfdbfe;margin-bottom:11px;font-size:11.5px;box-shadow:0 3px 10px rgba(11,79,163,0.06)}
                    .ev-summary-weight{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;background:#0b4fa3;color:#ffffff;font-size:11px;font-weight:800;white-space:nowrap}
                    .ev-tip-btn{width:20px;height:20px;border-radius:50%;border:1px solid #93c5fd;background:#eff6ff;color:#0b4fa3;font-size:11px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;line-height:1;padding:0;margin-left:5px;vertical-align:middle}
                    .ev-tip-box{margin-top:6px;padding:8px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;color:#0c4a6e;font-size:11.5px;line-height:1.4}
                    .ev-lbl{display:block;font-size:11.5px;font-weight:700;color:#475569;margin-bottom:5px;letter-spacing:0.01em;white-space:nowrap}
                    .ev-sel,.ev-inp{width:100%;height:38px;padding:0 11px;border:1.25px solid #e2e8f0;border-radius:12px;font-size:13px;font-weight:600;background:#f8fafc;color:#0f172a;box-sizing:border-box;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:border-color .16s ease,background .16s ease,box-shadow .16s ease;outline:none}
                    .ev-sel:focus,.ev-inp:focus{border-color:#008ca8;background:#ffffff;box-shadow:0 0 0 3px rgba(0,140,168,0.12)}
                    .ev-field{margin-top:10px}
                    .ev-grid2{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:10px}
                    .ev-dd-wrap{position:relative;z-index:20}
                    .ev-dd-pill{width:100%;height:38px;padding:0 12px;border-radius:999px;border:1.5px solid #e2e8f0;background:#f8fafc;color:#334155;font-size:12.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:6px;box-sizing:border-box;transition:all .15s ease;min-width:0}
                    .ev-dd-pill.active{border-color:#f97316;background:#fff7ed;color:#c2410c;font-weight:800;box-shadow:0 2px 8px rgba(249,115,22,0.12)}
                    .ev-dd-pill.open{border-color:#008ca8;background:#ffffff;box-shadow:0 0 0 3px rgba(0,140,168,0.12)}
                    .ev-dd-menu{margin-top:6px;background:#ffffff;border:1px solid #cbd5e1;border-radius:14px;padding:6px;box-shadow:0 14px 32px rgba(15,23,42,0.16);display:grid;gap:4px;animation:a360ViewEnter .12s ease-out}
                    .ev-dd-item{width:100%;padding:9px 11px;border-radius:10px;border:1px solid transparent;background:transparent;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left}
                    .ev-dd-item:hover,.ev-dd-item:active{background:#f8fafc}
                    .ev-dd-item.active{background:#fff7ed;border-color:#fed7aa;color:#c2410c;font-weight:800}
                    .ev-seg{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:12px}
                    .ev-seg3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:12px}
                    .ev-seg4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;padding:3px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:12px}
                    .ev-parcial-seg{display:flex;align-items:center;gap:10px;padding:2px 0}
                    .ev-parcial-circle{width:36px;height:36px;border-radius:50%;border:1.5px solid #cbd5e1;background:#f8fafc;color:#475569;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:all .15s ease;flex-shrink:0}
                    .ev-parcial-circle.active{border-color:#0b4fa3;background:#0b4fa3;color:#ffffff;box-shadow:0 3px 10px rgba(11,79,163,0.24)}
                    .ev-seg-btn{padding:6px 4px;border:none;border-radius:9px;font-size:11.5px;font-weight:700;cursor:pointer;background:transparent;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:all .16s ease}
                    .ev-seg-btn.active{background:#ffffff;color:#0b4fa3;box-shadow:0 2px 6px rgba(15,23,42,0.09)}
                    .ev-stepper{display:inline-flex;align-items:center;gap:8px;background:#f8fafc;border:1.25px solid #e2e8f0;border-radius:12px;padding:4px 6px;height:38px;box-sizing:border-box}
                    .ev-step-btn{width:28px;height:28px;border-radius:999px;border:1px solid #e2e8f0;background:#ffffff;color:#0b4fa3;font-size:15px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1;box-shadow:0 1px 3px rgba(15,23,42,0.06);transition:transform .12s ease}
                    .ev-step-btn:active{transform:scale(0.92)}
                    .ev-chips{display:flex;flex-wrap:wrap;gap:6px}
                    .ev-chip{padding:6px 11px;border-radius:999px;border:1.25px solid #e2e8f0;background:#f8fafc;color:#475569;font-size:11.5px;font-weight:600;cursor:pointer;transition:all .15s ease}
                    .ev-chip.active{background:#f0fdfa;border-color:#008ca8;color:#0b6e84;font-weight:700;box-shadow:0 2px 6px rgba(0,140,168,0.12)}
                    .ev-levels-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
                    .ev-levels{display:flex;align-items:center;gap:10px}
                    .ev-lvl-circle{width:36px;height:36px;border-radius:50%;font-size:13.5px;font-weight:900;border:1.5px solid transparent;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .12s ease;flex-shrink:0}
                    .ev-lvl-circle:active{transform:scale(0.93)}
                    .ev-lvl-circle.exc{background:#ecfdf5;border-color:#6ee7b7;color:#047857}
                    .ev-lvl-circle.ava{background:#eff6ff;border-color:#93c5fd;color:#0b4fa3}
                    .ev-lvl-circle.bas{background:#fffbeb;border-color:#fcd34d;color:#b45309}
                    .ev-lvl-circle.ini{background:#fef2f2;border-color:#fca5a5;color:#b91c1c}
                    .ev-legend-btn{border:1px solid #cbd5e1;background:#f8fafc;color:#475569;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
                    .ev-legend-box{margin-top:8px;padding:8px 10px;border-radius:11px;background:#f8fafc;border:1px solid #e2e8f0;display:grid;grid-template-columns:1fr 1fr;gap:5px 10px;font-size:11.5px;color:#334155}
                    .ev-gen-btn{width:100%;height:44px;margin-top:14px;border:none;border-radius:13px;background:#0b4fa3;color:#ffffff;font-size:13.5px;font-weight:800;letter-spacing:0.01em;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;box-shadow:0 8px 18px rgba(11,79,163,0.22);transition:transform .14s ease,box-shadow .14s ease}
                    .ev-gen-btn:active{transform:scale(0.985)}
                    .pl-btn-p{background:#0b4fa3;color:#fff;border:none;border-radius:11px;padding:9px 14px;font-weight:800;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
                    .pl-btn-s{background:#f1f5f9;color:#334155;border:1px solid #cbd5e1;border-radius:11px;padding:9px 12px;font-weight:700;font-size:12.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
                </style>
                <div class="ev-wrap">
                    ${topTabsHtml}
                    <div class="ev-card">
                        <div class="ev-bar-wrap">
                            <div class="ev-bar-meta">
                                <span style="color:${doneCount === 4 ? '#047857' : '#475569'};">${this._esc(nextHint)}</span>
                                <span style="color:#0b4fa3;font-weight:800;">${progressPct}%</span>
                            </div>
                            <div class="ev-bar"><div class="ev-bar-fill" style="width:${progressPct}%;"></div></div>
                        </div>

                        ${summaryChips.length ? `
                            <div class="ev-summary-bar">
                                <div style="min-width:0;flex:1;color:#0f172a;font-weight:700;line-height:1.3;">
                                    ${summaryChips.map(ch => this._esc(ch)).join(' · ')}
                                    ${readyForTopics ? `<div style="font-size:10.5px;font-weight:700;color:${hasCatSupport ? '#047857' : '#0369a1'};margin-top:2px;">${hasCatSupport ? `✓ Catálogo oficial listo (${catLecs.length} lecciones)` : '✓ Modo DCNB del grado'}</div>` : ''}
                                </div>
                                ${curTabObj ? `<span class="ev-summary-weight">${this._esc(pesoValor)}</span>` : ''}
                            </div>
                        ` : ''}

                        <div>
                            <label class="ev-lbl">Centro Educativo</label>
                            ${centers.length ? `
                                <select class="ev-sel" onchange="Views.Planificacion.selectEvalCenter(this.value)">
                                    <option value="">Selecciona un centro...</option>
                                    ${centers.map(ct => `<option value="${this._esc(ct.nombre)}" ${f.centro === ct.nombre ? 'selected' : ''}>${this._esc(this._formatCenterLabel(ct.nombre))}</option>`).join('')}
                                </select>
                            ` : `<input class="ev-inp" placeholder="Centro educativo" value="${this._esc(f.centro || '')}" oninput="Views.Planificacion.evalForm.centro=this.value">`}
                        </div>

                        <div class="ev-grid2">
                            <div>
                                <label class="ev-lbl">Grado y sección</label>
                                ${courses.length ? `
                                    <select class="ev-sel" onchange="Views.Planificacion.selectEvalCourse(this.value)">
                                        <option value="">Selecciona grado...</option>
                                        ${courses.map(cr => `<option value="${this._esc(cr.id)}" ${String(f.cursoId) === String(cr.id) ? 'selected' : ''}>${this._esc(cr._label)}</option>`).join('')}
                                    </select>
                                ` : `<input class="ev-inp" placeholder="Ej. 8vo · Sec. 1" value="${this._esc(f.grado || '')}" oninput="Views.Planificacion.evalForm.grado=this.value">`}
                            </div>
                            <div>
                                <label class="ev-lbl">Asignatura</label>
                                <button type="button" class="ev-sel" onclick="Views.Planificacion.openSubjectModal('eval')" style="display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;cursor:pointer;">
                                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;color:${f.asignatura ? '#0f172a' : '#64748b'};">${this._esc(f.asignatura || 'Seleccionar...')}</span>
                                    <span style="font-size:11px;color:#64748b;flex-shrink:0;">▾</span>
                                </button>
                            </div>
                        </div>

                        <div class="ev-field">
                            <label class="ev-lbl">Parcial</label>
                            <div class="ev-parcial-seg">
                                ${['I Parcial', 'II Parcial', 'III Parcial', 'IV Parcial'].map((p, idx) => {
                                    const rom = ['I', 'II', 'III', 'IV'][idx];
                                    const isAct = f.parcial && (String(f.parcial).startsWith(rom + ' ') || f.parcial === p || String(f.parcial) === String(idx + 1));
                                    return `<button type="button" class="ev-parcial-circle ${isAct ? 'active' : ''}" onclick="Views.Planificacion.selectEvalParcial('${p}')" aria-label="${p}">${rom}</button>`;
                                }).join('')}
                            </div>
                        </div>

                        <div class="ev-field ev-dd-wrap">
                            <label class="ev-lbl">¿Qué deseas generar?</label>
                            <div>
                                <button type="button" class="ev-dd-pill${isInstActive ? ' active' : ''}${ddOpen === 'inst' ? ' open' : ''}" onclick="Views.Planificacion.toggleEvalDd('inst', event)">
                                    <span style="display:inline-flex;align-items:center;gap:7px;min-width:0;overflow:hidden;">
                                        <i data-lucide="${isInstActive ? curIcon : 'clipboard-list'}" style="width:15px;height:15px;flex-shrink:0;color:${isInstActive ? '#ea580c' : '#0b4fa3'};"></i>
                                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${isInstActive ? this._esc(curTabObj.label) : 'Instrumentos de evaluación'}</span>
                                    </span>
                                    <i data-lucide="${ddOpen === 'inst' ? 'chevron-up' : 'chevron-down'}" style="width:15px;height:15px;flex-shrink:0;opacity:0.75;"></i>
                                </button>
                                ${ddOpen === 'inst' ? `
                                    <div class="ev-dd-menu" onclick="event.stopPropagation()">
                                        ${instTabs.map(t => {
                                            const active = tab === t.id;
                                            const ico = tabIconMap[t.id] || 'clipboard-check';
                                            return `
                                                <button type="button" class="ev-dd-item${active ? ' active' : ''}" onclick="Views.Planificacion.selectEvalInstrument('${t.id}')">
                                                    <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
                                                        <i data-lucide="${ico}" style="width:15px;height:15px;flex-shrink:0;color:${active ? '#ea580c' : '#0b4fa3'};"></i>
                                                        <span>${t.label}</span>
                                                    </span>
                                                    ${active ? ((window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(17) : '<span style="color:#f97316;">✓</span>') : ''}
                                                </button>`;
                                        }).join('')}
                                    </div>
                                ` : ''}
                            </div>
                            <div style="margin-top:8px;">
                                <button type="button" class="ev-dd-pill${isRec ? ' active' : ''}${ddOpen === 'plan' ? ' open' : ''}" onclick="Views.Planificacion.toggleEvalDd('plan', event)">
                                    <span style="display:inline-flex;align-items:center;gap:7px;min-width:0;overflow:hidden;">
                                        <i data-lucide="refresh-cw" style="width:15px;height:15px;flex-shrink:0;color:${isRec ? '#ea580c' : '#0b4fa3'};"></i>
                                        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${isRec ? this._esc(o.recTipo || 'Plan Remedial') : 'Planes de recuperación'}</span>
                                    </span>
                                    <i data-lucide="${ddOpen === 'plan' ? 'chevron-up' : 'chevron-down'}" style="width:15px;height:15px;flex-shrink:0;opacity:0.75;"></i>
                                </button>
                                ${ddOpen === 'plan' ? `
                                    <div class="ev-dd-menu" onclick="event.stopPropagation()">
                                        ${planItems.map(pl => {
                                            const active = isRec && (o.recTipo === pl.label);
                                            return `
                                                <button type="button" class="ev-dd-item${active ? ' active' : ''}" onclick="Views.Planificacion.selectEvalPlanTipo('${pl.label}')">
                                                    <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
                                                        <i data-lucide="${pl.icon}" style="width:15px;height:15px;flex-shrink:0;color:${active ? '#ea580c' : '#0b4fa3'};"></i>
                                                        <span>${pl.label}</span>
                                                    </span>
                                                    ${active ? ((window.UI && UI.getCheckIconSvg) ? UI.getCheckIconSvg(17) : '<span style="color:#f97316;">✓</span>') : ''}
                                                </button>`;
                                        }).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        </div>

                        <div class="ev-field">
                            ${(isTest && readyForTopics && catLecs.length > 0) ? (() => {
                                const selArr = Array.isArray(f.leccionNums) ? f.leccionNums : [];
                                const allNums = catLecs.map(l => Number(l.leccion)).filter(Boolean).sort((a, b) => a - b);
                                const mid = Math.ceil(allNums.length / 2);
                                const p1Lbl = allNums.length > 1 ? `${allNums[0]}–${allNums[mid - 1]}` : '';
                                const p2Lbl = allNums.length > mid ? `${allNums[mid]}–${allNums[allNums.length - 1]}` : '';
                                const selCountTxt = selArr.length ? `${selArr.length} de ${catLecs.length}` : `Todas (${catLecs.length})`;
                                const selTitles = selArr.length
                                    ? catLecs.filter(l => selArr.includes(Number(l.leccion))).map(l => `L${l.leccion}: ${l.titulo}`).join(' · ')
                                    : `Sin selección: incluye todas las lecciones de la Unidad ${uNum}`;
                                return `
                                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                                        <label class="ev-lbl" style="margin-bottom:0;">Lecciones a evaluar (Unidad ${uNum})</label>
                                        <span style="font-size:11px;font-weight:700;color:#0b4fa3;background:#eff6ff;padding:2px 8px;border-radius:999px;">${selCountTxt}</span>
                                    </div>
                                    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:7px;">
                                        ${p1Lbl ? `<button type="button" onclick="Views.Planificacion.setEvalLessonsPreset('first')" style="padding:4px 9px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-size:11px;font-weight:700;cursor:pointer;">Lecc. ${p1Lbl}</button>` : ''}
                                        ${p2Lbl ? `<button type="button" onclick="Views.Planificacion.setEvalLessonsPreset('second')" style="padding:4px 9px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-size:11px;font-weight:700;cursor:pointer;">Lecc. ${p2Lbl}</button>` : ''}
                                        <button type="button" onclick="Views.Planificacion.setEvalLessonsPreset('all')" style="padding:4px 9px;border-radius:999px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-size:11px;font-weight:700;cursor:pointer;">Todas</button>
                                        ${selArr.length ? `<button type="button" onclick="Views.Planificacion.setEvalLessonsPreset('clear')" style="padding:4px 9px;border-radius:999px;border:1px solid #fecaca;background:#fff5f5;color:#b91c1c;font-size:11px;font-weight:700;cursor:pointer;">Limpiar</button>` : ''}
                                    </div>
                                    <div class="ev-chips">
                                        ${catLecs.map(l => {
                                            const n = Number(l.leccion);
                                            const isOn = selArr.includes(n);
                                            const shortTag = l.chapter ? `Ch. ${l.chapter}` : `L${n}`;
                                            return `<button type="button" class="ev-chip${isOn ? ' active' : ''}" onclick="Views.Planificacion.toggleEvalLessonMulti(${n})" title="${this._esc(`${shortTag}: ${l.titulo || ''}`)}" style="${isOn ? 'background:#0b4fa3;border-color:#0b4fa3;color:#ffffff;' : ''}">${isOn ? '✓ ' : ''}${shortTag}</button>`;
                                        }).join('')}
                                    </div>
                                    <div style="font-size:11px;color:#64748b;margin-top:6px;line-height:1.35;">${this._esc(selTitles)}</div>
                                `;
                            })() : `
                                <label class="ev-lbl">Lección del catálogo o plan (opcional)</label>
                                <select class="ev-sel" onchange="Views.Planificacion.selectEvalSourceLesson(this.value)" ${!readyForTopics ? 'disabled' : ''}>
                                    <option value="">${!readyForTopics ? 'Elige grado, asignatura y parcial primero...' : '✎ Tema manual o general del parcial'}</option>
                                    ${catLecs.length ? `<optgroup label="Catálogo oficial · Unidad ${uNum}">` + catLecs.map(l => {
                                        const val = `cat:${l.unidad}-${l.leccion}`;
                                        const lbl = `${l.chapter ? `Chapter ${l.chapter}` : `Lección ${l.leccion}`}: ${l.titulo}`;
                                        return `<option value="${val}" ${f.sourceKey === val ? 'selected' : ''}>${this._esc(lbl)}</option>`;
                                    }).join('') + `</optgroup>` : ''}
                                    ${matchingPlans.length ? `<optgroup label="Planes de clase guardados">` + matchingPlans.map(p => {
                                        const pm = p.meta || {};
                                        const val = `plan:${p.id}`;
                                        const lec = pm.leccionNum ? `Lección ${pm.leccionNum}${pm.leccionTitulo ? ' – ' + pm.leccionTitulo : ''}` : (pm.tema || pm.bloque || 'Plan de clase');
                                        return `<option value="${val}" ${f.sourceKey === val ? 'selected' : ''}>${this._esc(pm.asignatura || '')} · ${this._esc(lec)}</option>`;
                                    }).join('') + `</optgroup>` : ''}
                                </select>
                            `}
                        </div>

                        <div class="ev-field">
                            <label class="ev-lbl">${isRubricLike ? 'Tema o evidencia a evaluar' : 'Tema a evaluar'}</label>
                            <input class="ev-inp" value="${this._esc(f.tema)}" placeholder="${isRubricLike ? 'Ej. Lectura expresiva o actividad en cuaderno' : 'Escribe o ajusta el tema a evaluar'}" oninput="Views.Planificacion.evalForm.tema=this.value">
                        </div>

                        ${isRec ? `
                            <div class="ev-field">
                                <label class="ev-lbl">Duración del plan</label>
                                <div class="ev-stepper" style="width:100%;justify-content:space-between;">
                                    <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.recSemanas=Math.max(1,(Views.Planificacion.evalOpts.recSemanas||1)-1); Views.Planificacion.renderEvalHub();">−</button>
                                    <strong style="font-size:13px;">${recSemCount} ${recSemCount === 1 ? 'semana' : 'semanas'}</strong>
                                    <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.recSemanas=Math.min(8,(Views.Planificacion.evalOpts.recSemanas||1)+1); Views.Planificacion.renderEvalHub();">+</button>
                                </div>
                            </div>
                        ` : isRubricLike ? `
                            <div class="ev-field">
                                <label class="ev-lbl">Niveles (SEDUC)</label>
                                <div class="ev-levels-row">
                                    <div class="ev-levels">
                                        <button type="button" class="ev-lvl-circle exc" title="Excelente" onclick="Views.Planificacion._seducLegendOpen=!Views.Planificacion._seducLegendOpen; Views.Planificacion.renderEvalHub();">E</button>
                                        <button type="button" class="ev-lvl-circle ava" title="Avanzado" onclick="Views.Planificacion._seducLegendOpen=!Views.Planificacion._seducLegendOpen; Views.Planificacion.renderEvalHub();">A</button>
                                        <button type="button" class="ev-lvl-circle bas" title="Básico" onclick="Views.Planificacion._seducLegendOpen=!Views.Planificacion._seducLegendOpen; Views.Planificacion.renderEvalHub();">B</button>
                                        <button type="button" class="ev-lvl-circle ini" title="Inicial" onclick="Views.Planificacion._seducLegendOpen=!Views.Planificacion._seducLegendOpen; Views.Planificacion.renderEvalHub();">I</button>
                                    </div>
                                    <button type="button" class="ev-legend-btn" onclick="Views.Planificacion._seducLegendOpen=!Views.Planificacion._seducLegendOpen; Views.Planificacion.renderEvalHub();">
                                        <span>${this._seducLegendOpen ? 'Ocultar leyenda' : 'Ver leyenda'}</span>
                                    </button>
                                </div>
                                ${this._seducLegendOpen ? `
                                    <div class="ev-legend-box">
                                        <div><strong style="color:#047857;">E</strong> · Excelente</div>
                                        <div><strong style="color:#0b4fa3;">A</strong> · Avanzado</div>
                                        <div><strong style="color:#b45309;">B</strong> · Básico</div>
                                        <div><strong style="color:#b91c1c;">I</strong> · Inicial</div>
                                    </div>
                                ` : ''}
                            </div>
                            <div class="ev-grid2">
                                <div>
                                    <label class="ev-lbl">Criterios de evaluación <button type="button" class="ev-tip-btn" aria-label="Ayuda sobre criterios" onclick="Views.Planificacion._critTooltipOpen=!Views.Planificacion._critTooltipOpen; Views.Planificacion.renderEvalHub();">?</button></label>
                                    <div class="ev-stepper" style="width:100%;justify-content:space-between;">
                                        <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.rubCriterios=Math.max(2,(Views.Planificacion.evalOpts.rubCriterios||4)-1); Views.Planificacion.renderEvalHub();">−</button>
                                        <strong style="font-size:13px;">${o.rubCriterios || 4}</strong>
                                        <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.rubCriterios=Math.min(8,(Views.Planificacion.evalOpts.rubCriterios||4)+1); Views.Planificacion.renderEvalHub();">+</button>
                                    </div>
                                </div>
                                <div>
                                    <label class="ev-lbl">Valor (%)</label>
                                    <input type="number" step="1" min="1" max="50" class="ev-inp" style="text-align:center;" value="${Math.max(1, Math.round(Number(o.rubValor) || 5))}" onchange="Views.Planificacion.evalOpts.rubValor=Math.max(1,Math.round(+this.value||1)); Views.Planificacion.renderEvalHub();">
                                </div>
                            </div>
                            ${this._critTooltipOpen ? `
                                <div class="ev-tip-box">
                                    <strong>Criterios inteligentes SEDUC:</strong> el sistema alinea automáticamente cada criterio al estándar, expectativa de logro y objetivo operativo de la lección elegida, repartiendo los <strong>${Math.max(1, Math.round(Number(o.rubValor) || 5))}%</strong> en enteros exactos.
                                </div>
                            ` : ''}
                        ` : isHoja ? `
                            <div class="ev-grid2" style="align-items:end;">
                                <div>
                                    <label class="ev-lbl">Número de bloques</label>
                                    <div class="ev-stepper" style="width:100%;justify-content:space-between;">
                                        <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.hojaBloques=Math.max(1,(Views.Planificacion.evalOpts.hojaBloques||4)-1); Views.Planificacion.renderEvalHub();">−</button>
                                        <strong style="font-size:13px;">${o.hojaBloques || 4}</strong>
                                        <button type="button" class="ev-step-btn" onclick="Views.Planificacion.evalOpts.hojaBloques=Math.min(7,(Views.Planificacion.evalOpts.hojaBloques||4)+1); Views.Planificacion.renderEvalHub();">+</button>
                                    </div>
                                </div>
                                <div>
                                    <label class="ev-lbl">Idioma</label>
                                    <div class="ev-seg" style="height:38px;box-sizing:border-box;align-items:center;">
                                        <button type="button" class="ev-seg-btn ${o.lang !== 'en' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.lang='es'; Views.Planificacion.renderEvalHub();">Español</button>
                                        <button type="button" class="ev-seg-btn ${o.lang === 'en' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.lang='en'; Views.Planificacion.renderEvalHub();">Inglés</button>
                                    </div>
                                </div>
                            </div>
                            <div class="ev-field">
                                <label class="ev-lbl">Tipos de bloque</label>
                                <div class="ev-chips">
                                    ${hojaAllTipos.map(tp => `<button type="button" class="ev-chip ${(o.hojaTipos || []).includes(tp) ? 'active' : ''}" onclick="Views.Planificacion.toggleHojaTipo('${tp}')">${tp}</button>`).join('')}
                                </div>
                                <div style="font-size:10.5px;color:#64748b;margin-top:4px;">Si no eliges ninguno, el sistema elegirá libremente entre todos los tipos.</div>
                            </div>
                        ` : isTest ? `
                            <div class="ev-grid2" style="align-items:end;">
                                <div>
                                    <label class="ev-lbl">Número de preguntas</label>
                                    <div style="display:flex;align-items:center;gap:6px;">
                                        <div class="ev-seg" style="flex:1;height:38px;box-sizing:border-box;align-items:center;">
                                            <button type="button" class="ev-seg-btn ${o.countMode !== 'custom' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.countMode='auto'; Views.Planificacion.renderEvalHub();">Auto (${autoCount})</button>
                                            <button type="button" class="ev-seg-btn ${o.countMode === 'custom' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.countMode='custom'; Views.Planificacion.renderEvalHub();">Elegir</button>
                                        </div>
                                        ${o.countMode === 'custom' ? `
                                            <input type="number" step="1" min="1" max="40" class="ev-inp" style="width:58px;text-align:center;" value="${Math.max(1, Math.round(Number(o.customCount) || autoCount))}" onchange="Views.Planificacion.evalOpts.customCount=Math.max(1,Math.min(40,Math.round(+this.value||1)))">
                                        ` : ''}
                                    </div>
                                </div>
                                <div>
                                    <label class="ev-lbl">Idioma</label>
                                    <div class="ev-seg" style="height:38px;box-sizing:border-box;align-items:center;">
                                        <button type="button" class="ev-seg-btn ${o.lang !== 'en' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.lang='es'; Views.Planificacion.renderEvalHub();">Español</button>
                                        <button type="button" class="ev-seg-btn ${o.lang === 'en' ? 'active' : ''}" onclick="Views.Planificacion.evalOpts.lang='en'; Views.Planificacion.renderEvalHub();">Inglés</button>
                                    </div>
                                </div>
                            </div>
                            <div class="ev-field">
                                <label class="ev-lbl">Valor del instrumento (${tab === 'examen' ? 'pts, máx. 20' : '%'})</label>
                                <input type="number" step="1" min="1" max="${tab === 'examen' ? 20 : 50}" class="ev-inp" style="text-align:center;" value="${tab === 'examen' ? Math.max(1, Math.min(20, Math.round(Number(o.examValor) || 20))) : Math.max(1, Math.round(Number(o.pruebaValor) || 5))}" onchange="Views.Planificacion.evalOpts['${tab === 'examen' ? 'examValor' : 'pruebaValor'}']=Math.max(1,Math.min(${tab === 'examen' ? 20 : 50},Math.round(+this.value||1))); Views.Planificacion.renderEvalHub();">
                            </div>
                        ` : ''}

                        <button type="button" class="ev-gen-btn" onclick="Views.Planificacion.generateEvalFromHub()" ${doneCount < 4 ? 'style="opacity:0.65;"' : ''}>
                            <i data-lucide="clipboard-check" style="width:16px;height:16px;"></i>
                            <span>${this._esc(ctaLabel)}</span>
                        </button>
                    </div>
                </div>
            `;
            if (!this._evalDdOutsideBound) {
                this._evalDdOutsideBound = true;
                document.addEventListener('click', (e) => {
                    if (this._evalDdOpen && (!e.target || !e.target.closest || !e.target.closest('.ev-dd-wrap'))) {
                        this._evalDdOpen = '';
                        if (window.Router && Router.current === 'evaluacion-hn') this.renderEvalHub();
                    }
                });
            }
            if (window.lucide) window.lucide.createIcons();
            this._syncHeroArcs(el);
            if (!this._arcResizeBound) {
                this._arcResizeBound = true;
                window.addEventListener('resize', () => Views.Planificacion._syncHeroArcs());
            }
            requestAnimationFrame(() => this._syncHeroArcs(el));
        },

        _renderEvalModalBody: function () {
            if (!this.activePlan) return '';
            const m = this.activePlan.meta || {};
            const acts = this._extractPlanEvalActivities(this.activePlan);
            const selectedAct = (this.evalSelectedActIdx >= 0 && acts[this.evalSelectedActIdx]) ? acts[this.evalSelectedActIdx] : null;
            const tabs = [
                { id: 'rubrica', label: 'Rúbrica' },
                { id: 'cotejo', label: 'Lista de Cotejo' },
                { id: 'escala', label: 'Escala de Estimación' },
                { id: 'cuestionario', label: 'Cuestionario / Hoja' },
                { id: 'prueba', label: 'Prueba Corta' },
                { id: 'examen', label: 'Examen' },
                { id: 'recuperacion', label: 'Plan de Recuperación' }
            ];
            return `
                <div style="display:grid;gap:8px;">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <div>
                            <label style="display:block;font-size:10.5px;font-weight:800;color:#475569;text-transform:uppercase;margin-bottom:3px;">Instrumento</label>
                            <select class="pl-sel" style="padding:7px 9px;font-size:12.5px;" onchange="Views.Planificacion.setEvalTab(this.value)">
                                ${tabs.map(t => `<option value="${t.id}" ${this.activeEvalTab === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label style="display:block;font-size:10.5px;font-weight:800;color:#475569;text-transform:uppercase;margin-bottom:3px;">Actividad</label>
                            <select class="pl-sel" style="padding:7px 9px;font-size:12.5px;" onchange="Views.Planificacion.selectEvalActivity(+this.value)">
                                <option value="-1" ${this.evalSelectedActIdx === -1 ? 'selected' : ''}>Toda la lección</option>
                                ${acts.map(a => `<option value="${a.idx}" ${this.evalSelectedActIdx === a.idx ? 'selected' : ''}>${this._esc(a.diaShort)} · ${this._esc(a.instrumentoShort)}${a.valor > 0 ? ` (${a.valor}%)` : ''}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    ${this._renderEvalConfigurator(m, selectedAct)}

                    ${this.activeEvalDoc && this.activeEvalDoc.html ? `
                        <div style="border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;max-height:46vh;overflow:auto;padding:10px;">
                            ${this.activeEvalDoc.html}
                        </div>
                    ` : ''}
                </div>
            `;
        },

        _renderEvalConfigurator: function (m, selectedAct) {
            const o = this.evalOpts;
            const tab = this.activeEvalTab;
            const regen = `Views.Planificacion.generateEvalDoc('${tab}', Views.Planificacion.evalSelectedActIdx, true); Views.Planificacion._refreshEvalModal();`;

            if (tab === 'rubrica' || tab === 'cotejo' || tab === 'escala') {
                const defaultVal = (selectedAct && selectedAct.valor > 0) ? selectedAct.valor : Math.max(1, Math.round(Number(o.rubValor) || 5));
                const critHint = (selectedAct && selectedAct.criterios && selectedAct.criterios.length)
                    ? `${selectedAct.criterios.length} criterios tomados directamente del plan`
                    : `Criterios generados según los contenidos de esta lección`;
                return `
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:9px 10px;font-size:12px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                            <div style="font-size:11.5px;color:#334155;"><strong>${this._esc(selectedAct ? (selectedAct.evidencia || selectedAct.instrumentoRaw) : 'Evaluación de la lección')}</strong><div style="font-size:10.5px;color:#64748b;">${this._esc(critHint)}</div></div>
                            <div style="display:flex;align-items:center;gap:6px;">
                                <label style="font-size:11px;font-weight:800;color:#475569;">Valor (%):</label>
                                <input type="number" step="1" min="1" max="50" class="pl-inp" style="width:66px;padding:5px 8px;text-align:center;" value="${defaultVal}" onchange="Views.Planificacion.evalOpts.rubValor=Math.max(1,Math.round(+this.value||1)); ${regen}">
                            </div>
                        </div>
                    </div>`;
            }

            if (tab === 'cuestionario' || tab === 'prueba' || tab === 'examen') {
                const valKey = tab === 'examen' ? 'examValor' : (tab === 'prueba' ? 'pruebaValor' : 'rubValor');
                const defVal = tab === 'examen' ? (Math.max(1, Math.round(Number(o.examValor) || 20))) : (tab === 'prueba' ? Math.max(1, Math.round(Number(o.pruebaValor) || 5)) : Math.max(1, Math.round(Number(o.rubValor) || 5)));
                const hasBank = !!(m.bancoItemesPro && ((m.bancoItemesPro.opcion_multiple || []).length || (m.bancoItemesPro.verdadero_falso || []).length || (m.bancoItemesPro.aplicacion_practica || []).length));
                return `
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:9px 10px;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:5px;">
                                <label style="font-size:11px;font-weight:800;color:#475569;">Valor (%):</label>
                                <input type="number" step="1" min="1" max="100" class="pl-inp" style="width:66px;padding:5px 8px;text-align:center;" value="${defVal}" onchange="Views.Planificacion.evalOpts.${valKey}=Math.max(1,Math.round(+this.value||1)); ${regen}">
                            </div>
                            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:#334155;cursor:pointer;">
                                <input type="checkbox" ${o.includeClave ? 'checked' : ''} onchange="Views.Planificacion.evalOpts.includeClave=this.checked; ${regen}"> Incluir Clave Docente
                            </label>
                        </div>
                        <span style="font-size:10.5px;font-weight:700;color:${hasBank ? '#15803d' : '#0369a1'};background:${hasBank ? '#dcfce7' : '#e0f2fe'};padding:3px 8px;border-radius:999px;">
                            ${hasBank ? '✓ Banco oficial de ítems' : '✓ Alineado a contenidos del plan'}
                        </span>
                    </div>`;
            }

            const tiposRec = ['Plan Remedial', 'Plan de Reforzamiento', 'Plan de Nivelación', 'Plan Tutorial'];
            return `
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:9px 10px;font-size:12px;display:grid;gap:7px;">
                    <div style="display:flex;flex-wrap:wrap;gap:5px;">
                        ${tiposRec.map(r => `<button type="button" onclick="Views.Planificacion.evalOpts.recTipo='${r}'; ${regen}" style="padding:4px 9px;border-radius:999px;border:1px solid ${o.recTipo === r ? '#0b4fa3' : '#cbd5e1'};background:${o.recTipo === r ? '#eff6ff' : '#ffffff'};color:${o.recTipo === r ? '#0b4fa3' : '#334155'};font-size:11px;font-weight:700;cursor:pointer;">${r}</button>`).join('')}
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <label style="font-size:11px;font-weight:800;color:#475569;">Duración:</label>
                        ${[1, 2, 3, 4].map(s => `<button type="button" onclick="Views.Planificacion.evalOpts.recSemanas=${s}; ${regen}" style="padding:3px 8px;border-radius:8px;border:1px solid ${o.recSemanas === s ? '#0b4fa3' : '#cbd5e1'};background:${o.recSemanas === s ? '#eff6ff' : '#ffffff'};color:${o.recSemanas === s ? '#0b4fa3' : '#334155'};font-size:11px;font-weight:700;cursor:pointer;">${s} sem.</button>`).join('')}
                    </div>
                </div>`;
        },

        _buildEvalDocShellHtml: function (titulo, subtitulo, bodyHtml, m, valorTxt) {
            const rawCentro = String(this._formatCentroOficial(m.centro || '') || '').trim();
            const centroOficial = rawCentro && !/centro\s+de\s+educaci[oó]n\s+b[aá]sica|\bc\.?\s*e\.?\s*b\.?\b/i.test(rawCentro)
                ? `CENTRO DE EDUCACIÓN BÁSICA ${rawCentro.toUpperCase()}`
                : (rawCentro || 'CENTRO DE EDUCACIÓN BÁSICA');
            return `
                <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;font-size:11.5px;line-height:1.45;">
                    <div style="text-align:center;border-bottom:2px solid #0b4fa3;padding-bottom:7px;margin-bottom:10px;">
                        <div style="font-size:13px;font-weight:900;color:#0f172a;">${this._esc(centroOficial)}</div>
                        <div style="font-size:13.5px;font-weight:900;color:#0b4fa3;margin-top:3px;letter-spacing:0.3px;">${this._esc(titulo)}</div>
                        ${subtitulo ? `<div style="font-size:11px;font-weight:700;color:#334155;margin-top:2px;">${this._esc(subtitulo)}</div>` : ''}
                    </div>
                    <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:11px;">
                        <tbody>
                            <tr>
                                <td style="border:1px solid #64748b;padding:5px 7px;width:58%;"><strong>Nombre del Alumno:</strong> ________________________________________</td>
                                <td style="border:1px solid #64748b;padding:5px 7px;width:42%;"><strong>Fecha:</strong> ___________________ &nbsp; <strong>Nota:</strong> ______${valorTxt ? ` / ${this._esc(valorTxt)}` : ''}</td>
                            </tr>
                        </tbody>
                    </table>
                    ${bodyHtml}
                    <div style="margin-top:14px;padding-top:5px;border-top:1px solid #e2e8f0;text-align:right;font-size:9px;color:#64748b;">
                        Generado con <strong>Aula 360 HN</strong> · Tu aula, tu gestión, todo en 360
                    </div>
                </div>
            `;
        },

        exportEvalWord: function () {
            if (!this.activeEvalDoc) return;
            const isOficio = this.evalPaperSize === 'oficio';
            const wordDim = isOficio ? '8.5in 14in' : '8.5in 11in';
            const body = this.activeEvalDoc.html || `<h2>${this._esc(this.activeEvalDoc.titulo)}</h2><div style="white-space:pre-line;">${this._esc(this.activeEvalDoc.contenido)}</div>`;
            const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>${this._esc(this.activeEvalDoc.titulo)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>@page Section1 { size: ${wordDim}; margin: 0.6in; } div.Section1 { page: Section1; } body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 11.5px; line-height: 1.45; } table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #64748b; padding: 5px 6px; vertical-align: top; } tr { page-break-inside: avoid; }</style></head><body><div class="Section1">${body}</div></body></html>`;
            const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-word;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${this.activeEvalDoc.tipo || 'Instrumento'}_${((this.activePlan && this.activePlan.meta && this.activePlan.meta.asignatura) || 'Aula360').replace(/\s+/g, '_')}.doc`;
            a.click();
        },

        regeneratePizarra: function () {
            if (!this.activePlan) return;
            const m = this.activePlan.meta, dt = this.activePlan.data;
            const variants = [
                {
                    tema: `${m.asignatura}: ${m.tema}`,
                    introduccion: `Fecha: ${m.fecha}\nPropósito: ${dt.expectativa}\nRepaso: Lluvia de ideas sobre experiencias de la comunidad\nProblema: ¿Cómo aplicamos ${m.tema} en nuestra vida diaria?`,
                    desarrollo: `Idea 1: Definición clave (${m.bloque})\nIdea 2: Análisis paso a paso (${m.libro} ${m.unidad})\nIdea 3: Práctica colaborativa\nRegla: Síntesis construida con el grupo`,
                    conclusion: `Confirmación: Verificación grupal de la regla\nEjercitación: Práctica guiada (${m.puntajeSace} pts · ${m.dimensionSace})`
                },
                {
                    tema: `PLAN PIZARRA · ${m.tema} (${m.grado})`,
                    introduccion: `Fecha: ${m.fecha}\nMeta de hoy: Dominar ${m.tema}\nRepaso: Preguntas rápidas de la clase anterior\nReto inicial: Caso práctico del entorno ${m.rural ? 'rural' : 'escolar'}`,
                    desarrollo: `Idea 1: Observo y pienso\nIdea 2: Descubro el procedimiento (${m.unidad || 'Libro SEDUC'})\nIdea 3: Resolvemos juntos\nRegla clave: Lo que aprendimos hoy`,
                    conclusion: `Confirmación: Comprobamos con un ejemplo nuevo\nEjercitación / En casa: Actividad evaluativa (${m.puntajeSace} pts)`
                }
            ];
            const idx = ((this._pzVariant || 0) + 1) % variants.length;
            this._pzVariant = idx;
            this.activePlan.data.planPizarra = variants[idx];
            this._persistActive();
            if (window.UI && UI.toast) UI.toast('Nueva versión de Plan Pizarra lista. Toca "Plan Pizarra" para abrirla.', 'success');
        },

        _resolveCatalogLessonForPlan: function (plan) {
            if (!plan || !plan.meta) return null;
            const m = plan.meta;
            const cat = this._getCatalogFor ? this._getCatalogFor(m.asignatura, m.grado) : this._getCatalogEsp8();
            if (!cat || !Array.isArray(cat.lecciones)) return null;
            let uNum = Number(m.unidadNum) || 0;
            let lNum = Number(m.leccionNum) || 0;
            if ((!uNum || !lNum) && m.catalogKey) {
                const mk = String(m.catalogKey).match(/(\d+)\s*[-_]\s*(\d+)/);
                if (mk) { uNum = uNum || Number(mk[1]); lNum = lNum || Number(mk[2]); }
            }
            if ((!uNum || !lNum) && m.unidad) {
                const mu = String(m.unidad).match(/Unidad\s+(\d+)/i);
                const ml = String(m.unidad).match(/(?:Lecci[oó]n|Chapter)\s+(\d+)/i);
                if (mu) uNum = uNum || Number(mu[1]);
                if (ml) lNum = lNum || Number(ml[1]);
            }
            if (uNum && lNum) {
                const found = cat.lecciones.find(l => Number(l.unidad) === uNum && Number(l.leccion) === lNum);
                if (found) return found;
            }
            if (m.leccionTitulo) {
                const lt = String(m.leccionTitulo).toLowerCase().trim();
                const found = cat.lecciones.find(l => String(l.titulo || '').toLowerCase().trim() === lt);
                if (found) return found;
            }
            return null;
        },

        _balanceOmOptionLetters: function (items, seedOffset) {
            const letters = ['a', 'b', 'c', 'd'];
            const pattern = [0, 2, 1, 3, 0, 3, 1, 2]; // Nunca repite letra consecutiva y equilibra a/b/c/d
            const offset = Math.abs(parseInt(seedOffset, 10) || 0) % pattern.length;
            return (items || []).map((orig, idx) => {
                const rawOpts = Array.isArray(orig.opciones) ? orig.opciones.slice(0, 4) : [];
                if (rawOpts.length < 2) return orig;
                const stripPfx = (s) => String(s || '').replace(/^[a-dA-D][).:\-]\s*/, '').trim();
                const respRaw = String(orig.respuesta_correcta || '').trim();
                const respClean = stripPfx(respRaw).toLowerCase();
                const respLetterMatch = respRaw.match(/^([a-dA-D])[).:\-\s]/);
                let correctIdx = rawOpts.findIndex(op => stripPfx(op).toLowerCase() === respClean);
                if (correctIdx < 0 && respLetterMatch) {
                    const li = letters.indexOf(respLetterMatch[1].toLowerCase());
                    if (li >= 0 && li < rawOpts.length) correctIdx = li;
                }
                if (correctIdx < 0) correctIdx = 0;

                const cleanOpts = rawOpts.map(stripPfx);
                const correctText = cleanOpts[correctIdx];
                const distractors = cleanOpts.filter((_, i) => i !== correctIdx);
                const targetSlot = pattern[(idx + offset) % pattern.length] % cleanOpts.length;
                const reordered = [];
                let dPtr = 0;
                for (let slot = 0; slot < cleanOpts.length; slot++) {
                    reordered.push(slot === targetSlot ? correctText : distractors[dPtr++]);
                }
                const labeled = reordered.map((txt, i) => `${letters[i]}) ${txt}`);
                return Object.assign({}, orig, {
                    opciones: labeled,
                    respuesta_correcta: `${letters[targetSlot]}) ${correctText}`
                });
            });
        },

        _buildComprehensiveEvalPool: function (plan, catLec) {
            const m = (plan && plan.meta) || {};
            const dt = (plan && plan.data) || {};
            const dias = Array.isArray(dt.dias) ? dt.dias : [];
            const activeCat = this._getCatalogFor ? this._getCatalogFor(m.asignatura, m.grado) : null;
            const uNumPool = Number(m.unidadNum) || this._normalizeParcialNum(m.parcial || '');
            const lNumPool = Number(m.leccionNum) || 0;
            const aggUnit = (!catLec && activeCat) ? this._aggregateUnitCatalogData(activeCat, uNumPool, lNumPool) : null;
            const capsObj = m.capsulasTeoricas || (catLec && catLec.capsulas_teoricas) || (aggUnit && aggUnit.capsulas_teoricas) || {};
            const isEngLang = (this.evalOpts && this.evalOpts.lang === 'en') || /ingl[eé]s|english/.test(String(m.asignatura || '').toLowerCase());
            const preferEn = Boolean(this.evalOpts && this.evalOpts.lang === 'en');
            const rawBanco = m.bancoItemesPro || (catLec && (catLec.banco_itemes_pro || catLec.banco_items || catLec.banco_itemes)) || (aggUnit && aggUnit.banco_itemes_pro) || {};
            const ingSec = (m.bancoExamenParcial && m.bancoExamenParcial.secciones_evaluacion)
                || (activeCat && activeCat.banco_examen_parcial && activeCat.banco_examen_parcial.secciones_evaluacion)
                || null;
            const banco = Object.assign({}, rawBanco);
            if (ingSec && (!Array.isArray(banco.verdadero_falso) || !banco.verdadero_falso.length)) {
                banco.verdadero_falso = ingSec['1_verdadero_falso_true_or_false'] || banco.verdadero_falso || [];
                banco.seleccion_unica = ingSec['2_seleccion_unica_multiple_choice'] || banco.seleccion_unica || [];
                banco.completacion = ingSec['3_completacion_fill_in_the_blanks'] || banco.completacion || [];
                banco.pareamiento = ingSec['4_pareo_matching'] || banco.pareamiento || [];
                banco.enumeracion = ingSec['5_enumeracion_enumeration'] || banco.enumeracion || [];
            }

            const variantSeed = Math.max(0, Number(this._evalVariantSeed) || 0);
            const rotateArr = (arr, step) => {
                if (!Array.isArray(arr) || arr.length <= 1 || !variantSeed) return Array.isArray(arr) ? arr.slice() : [];
                const off = (variantSeed * (step || 5)) % arr.length;
                return arr.slice(off).concat(arr.slice(0, off));
            };
            const aprendo = rotateArr(Array.isArray(capsObj.aprendo) ? capsObj.aprendo : [], 2);
            const recuerdo = rotateArr(Array.isArray(capsObj.recuerdo_que) ? capsObj.recuerdo_que : [], 2);
            const sabia = rotateArr(Array.isArray(capsObj.sabia_que) ? capsObj.sabia_que : [], 2);
            const aprendoMas = rotateArr(Array.isArray(capsObj.aprendo_mas) ? capsObj.aprendo_mas : [], 2);
            const glosario = rotateArr(Array.isArray(capsObj.glosario) ? capsObj.glosario : [], 5);
            const notas = rotateArr(Array.isArray(capsObj.notas_complementarias_guia_docente) ? capsObj.notas_complementarias_guia_docente : [], 2);
            ['opcion_multiple', 'seleccion_unica', 'verdadero_falso', 'completacion', 'enumeracion', 'pareamiento', 'aplicacion_practica', 'respuesta_breve'].forEach(k => {
                if (Array.isArray(banco[k]) && banco[k].length > 1 && variantSeed) {
                    banco[k] = rotateArr(banco[k], k === 'pareamiento' ? 1 : 5);
                }
            });

            const estandares = (Array.isArray(dt.estandaresList) && dt.estandaresList.length)
                ? dt.estandaresList
                : this._parseStandardsList(m.estandar || '');
            const expectativas = (Array.isArray(dt.expectativasList) && dt.expectativasList.length)
                ? dt.expectativasList
                : (dt.expectativa ? [dt.expectativa] : []);
            const objetivos = [];
            dias.forEach(d => {
                const ob = String((d && d.objetivoOperativo) || '').trim();
                if (ob && !objetivos.includes(ob)) objetivos.push(ob);
            });
            if (!objetivos.length && catLec && Array.isArray(catLec.sesiones)) {
                catLec.sesiones.forEach(s => {
                    const ob = String((s && s.objetivo_operativo_clase) || '').trim();
                    if (ob && !objetivos.includes(ob)) objetivos.push(ob);
                });
            }

            const conceptos = [];
            dias.forEach(d => {
                (d.contenidosConceptuales || []).forEach(c => {
                    const clean = String(c || '').trim();
                    if (clean && !conceptos.includes(clean)) conceptos.push(clean);
                });
            });
            if (!conceptos.length && dt.contenidos && dt.contenidos.conceptuales) conceptos.push(dt.contenidos.conceptuales);

            const usedKeys = new Set();
            const markUsed = (txt) => {
                const k = String(txt || '').toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ').trim().slice(0, 65);
                if (k) usedKeys.add(k);
            };
            const isUsed = (txt) => {
                const k = String(txt || '').toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, ' ').trim().slice(0, 65);
                return !k || usedKeys.has(k);
            };

            // Divisor inteligente de oraciones en español (protege Dr., Dra., Sr., Pág., iniciales E., 1., etc.)
            const splitSpanishSentences = (rawText) => {
                let s = String(rawText || '').replace(/\r/g, '').trim();
                if (!s) return [];
                const DOT = '\uE000';
                // Proteger abreviaturas comunes, siglas con puntos, iniciales y numeraciones
                s = s.replace(/\b(Dr|Dra|Sr|Sra|Srta|Lic|Prof|Profa|Ing|Arq|Pág|Págs|Pag|Pags|Ej|Etc|Núm|Num|No|Cap|Art|Vol|Fig|Inc|Av|Col|Depto|Sta|Sto|Dña|Dn)\./gi, `$1${DOT}`);
                s = s.replace(/\b([A-ZÁÉÍÓÚÑ])\.(?=\s+[A-ZÁÉÍÓÚÑ])/g, `$1${DOT}`); // Ej. Scott E. Fahlman, L. E.
                s = s.replace(/\b([A-Z])\.([A-Z])\./g, `$1${DOT}$2${DOT}`);       // Ej. L.E., G.M., D.C.
                s = s.replace(/(^|\s)(\d{1,2})\.(?=\s)/g, `$1$2${DOT}`);          // Ej. 1. Lugar y fecha
                const parts = s.split(/\n+|(?<=[.!?])\s+/);
                return parts
                    .map(p => p.replace(new RegExp(DOT, 'g'), '.').replace(/\s+/g, ' ').trim())
                    .filter(Boolean);
            };

            const isValidEvalProposition = (sent) => {
                const s = String(sent || '').trim();
                if (s.length < 42 || s.length > 280) return false;
                const words = s.split(/\s+/).filter(Boolean);
                if (words.length < 7) return false;
                if (/\b(Dr|Dra|Sr|Sra|Srta|Lic|Prof|Ing|Pág|Pag|Ej|No|Núm|Cap|Art)\.?$/i.test(s)) return false;
                if (/\b(el|la|los|las|un|una|de|del|al|en|por|para|con|sin|y|o|que|como)\.?$/i.test(s)) return false;
                if (!/[.!?]$/.test(s)) return false;
                return true;
            };

            // Motor silencioso de alineación curricular (Estándares + Expectativas + Objetivos por día)
            const stopWords = new Set(['para', 'como', 'sobre', 'entre', 'desde', 'hasta', 'donde', 'cuando', 'porque', 'cual', 'cuales', 'esto', 'esta', 'estos', 'estas', 'unos', 'unas', 'cada', 'todo', 'toda', 'todos', 'todas', 'clase', 'leccion', 'unidad', 'estudiantes', 'alumno', 'docente', 'cuaderno', 'texto', 'libro']);
            const extractTokens = (txt) => String(txt || '').toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9\s]/g, ' ')
                .split(/\s+/)
                .filter(w => w.length >= 4 && !stopWords.has(w));
            const curricularTokens = new Set([
                ...estandares.flatMap(extractTokens),
                ...expectativas.flatMap(extractTokens),
                ...objetivos.flatMap(extractTokens),
                ...conceptos.flatMap(extractTokens)
            ]);
            const scoreCurricularFit = (txt) => {
                const toks = extractTokens(txt);
                let hits = 0;
                const seen = new Set();
                toks.forEach(t => {
                    if (curricularTokens.has(t) && !seen.has(t)) {
                        seen.add(t);
                        hits++;
                    }
                });
                return hits;
            };
            const sortByCurricularFit = (arr, getText) => (arr || []).slice().sort((a, b) => scoreCurricularFit(getText(b)) - scoreCurricularFit(getText(a)));

            // Clasificador silencioso multi-asignatura por competencias del DCNB Honduras
            const asigLower = String(m.asignatura || '').toLowerCase();
            const classifyCompetency = (txt) => {
                const s = String(txt || '').toLowerCase();
                if (/social/.test(asigLower)) {
                    if (/histori|siglo|independencia|coloni|gobierno|18\d\d|19\d\d|precolombin|pr[oó]cer/.test(s)) return 'Histórica';
                    if (/mapa|clima|relieve|r[ií]o|regi[oó]n|departamento|frontera|territorio|poblaci[oó]n/.test(s)) return 'Geográfica';
                    if (/derecho|deber|constituci[oó]n|democracia|ciudadan|ley|estado/.test(s)) return 'Ciudadana';
                    if (/cultura|etnia|ind[ií]gena|gar[ií]funa|identidad|patrimonio|tradici[oó]n/.test(s)) return 'Intercultural';
                    return 'Pensamiento Crítico';
                }
                if (/art[ií]stic/.test(asigLower)) {
                    if (/patrimonio|folclor|cultura|museo|obra|artista|tradici[oó]n/.test(s)) return 'Apreciación del Patrimonio';
                    if (/color|l[ií]nea|forma|perspectiva|composici[oó]n|imagen|ritmo|melod[ií]a/.test(s)) return 'Comprensión Visual / Musical';
                    if (/crea|dise[nñ]a|dibuja|pinta|interpreta|expresa|teatro|danza/.test(s)) return 'Expresión Creativa';
                    return 'Estética';
                }
                if (/matem[aá]tic/.test(asigLower)) {
                    if (/ecuaci[oó]n|variable|polinom|factor|funci[oó]n|[aá]lgebra|inc[oó]gnita/.test(s)) return 'Algebraica';
                    if (/tri[aá]ngulo|[aá]ngulo|per[ií]metro|[aá]rea|volumen|plano|figura|geometr/.test(s)) return 'Espacial / Geométrica';
                    if (/promedio|media|mediana|moda|gr[aá]fico|probabilidad|frecuencia|datos/.test(s)) return 'Estadística';
                    if (/problema|situaci[oó]n|calcula|resuelve|aplica/.test(s)) return 'Resolución de Problemas';
                    if (/fracci[oó]n|decimal|entero|potencia|ra[ií]z|porcentaje|n[uú]mero/.test(s)) return 'Numérica';
                    return 'Razonamiento Lógico';
                }
                if (/c[ií]vic/.test(asigLower)) {
                    if (/derecho|humano|dignidad|igualdad|libertad|garant[ií]a/.test(s)) return 'Derechos Humanos';
                    if (/voto|elecci[oó]n|democracia|gobierno|poderes|constituci[oó]n/.test(s)) return 'Democrática';
                    if (/paz|di[aá]logo|mediaci[oó]n|convivencia|respeto|tolerancia/.test(s)) return 'Cultura de Paz';
                    if (/comunidad|participaci[oó]n|proyecto|solidaridad|ambiente/.test(s)) return 'Participación y Responsabilidad Social';
                    return 'Ciudadanía Activa';
                }
                if (/natural/.test(asigLower)) {
                    if (/ecosistema|ambiente|biodiversidad|agua|suelo|clima|contaminaci[oó]n|recicl/.test(s)) return 'Conciencia Ecológica';
                    if (/salud|nutrici[oó]n|higiene|cuerpo|sistema|enfermedad|prevenci[oó]n/.test(s)) return 'Salud Integral';
                    if (/experimento|hip[oó]tesis|observa|m[eé]todo|variable|laboratorio|indaga/.test(s)) return 'Indagación Científica';
                    return 'Alfabetización Científica';
                }
                if (/f[ií]sic/.test(asigLower)) {
                    if (/equipo|regla|deporte|juego|cooperaci[oó]n|respeto/.test(s)) return 'Trabajo en Equipo';
                    if (/salud|hidrataci[oó]n|calentamiento|nutrici[oó]n|descanso|h[aá]bito/.test(s)) return 'Hábitos de Vida Saludable';
                    if (/resistencia|fuerza|flexibilidad|velocidad|aer[oó]bic/.test(s)) return 'Condición Física';
                    if (/postura|respiraci[oó]n|equilibrio|ritmo|esquema corporal/.test(s)) return 'Conciencia Corporal';
                    return 'Motriz';
                }
                if (/tecnolog/.test(asigLower)) {
                    if (/higiene|inocuidad|desinfecci[oó]n|contaminaci[oó]n|lavado|manipulaci[oó]n|bacteri|seguridad/.test(s)) return 'Inocuidad e Higiene Alimentaria';
                    if (/envas|empaque|etiquet|esteriliz|conserv|refriger|sellado|almacen/.test(s)) return 'Conservación y Envasado';
                    if (/calidad|temperatura|control|norma|est[aá]ndar|inspecci[oó]n/.test(s)) return 'Control de Calidad';
                    if (/costo|presupuesto|mercado|emprend|producci[oó]n|proyecto/.test(s)) return 'Gestión Productiva';
                    return 'Procesos de Transformación';
                }
                if (/ingl[eé]s|english/.test(asigLower)) {
                    if (/listen|audio|pronunci|dialog|oral|speak|convers/.test(s)) return 'Comprensión Auditiva / Expresión Oral';
                    if (/read|lectura|text|story|comprehen/.test(s)) return 'Comprensión Lectora';
                    if (/writ|redac|sentence|paragraph|essay|letter/.test(s)) return 'Expresión Escrita';
                    if (/culture|tradition|holiday|country|intercultur/.test(s)) return 'Conciencia Intercultural';
                    return 'Competencia Comunicativa (Inglés)';
                }
                // Español (Enfoque Comunicativo Funcional Textual)
                if (/tilde|diacr[ií]tic|monos[ií]lab|ortograf|acento|gramat|verbo|pronombre|sustantivo|adjetivo|sint[aá]c|oraci[oó]n/.test(s)) return 'Lingüística';
                if (/poema|verso|cuento|novela|autor|mart[ií]|literat|narrat|met[aá]fora|personaje|obra|lectura/.test(s)) return 'Literaria';
                if (/18\d\d|19\d\d|20\d\d|historia|correo|uni[oó]n postal|col[oó]n|reyes|hombres posta|glosario|significa|delf[ií]n|animal|emoticono/.test(s)) return 'Enciclopédica';
                if (/gesto|no verbal|entonaci[oó]n|[eé]nfasis|pausa|cortes[ií]a|intenci[oó]n|formal|informal|familiar|comercial|social|registro|contexto|kin[eé]sic|prox[eé]mic/.test(s)) return 'Pragmática / Sociolingüística';
                if (/parte|estructura|encabezado|saludo|cuerpo|despedida|posdata|sobre|remitente|destinatario|redacte|elabore|esquema|resumen/.test(s)) return 'Funcional / Textual';
                return 'Estratégica';
            };

            // 1. SELECCIÓN ÚNICA (mínimo 5, sin repetir, letras a/b/c/d equilibradas)
            const omRaw = [];
            const bankOmList = []
                .concat(Array.isArray(banco.opcion_multiple) ? banco.opcion_multiple : [])
                .concat(Array.isArray(banco.seleccion_unica) ? banco.seleccion_unica : []);
            bankOmList.forEach(q => {
                if (!q) return;
                const preg = String((preferEn && q.pregunta_en) ? q.pregunta_en : (q.pregunta || q.pregunta_es || q.pregunta_en || '')).trim();
                if (!preg || isUsed(preg)) return;
                let optsArr = [];
                if (Array.isArray(q.opciones)) {
                    optsArr = q.opciones.slice();
                } else if (q.opciones && typeof q.opciones === 'object') {
                    optsArr = Object.keys(q.opciones).sort().map(k => `${k}) ${q.opciones[k]}`);
                }
                if (optsArr.length < 2) return;
                let respCorr = String(q.respuesta_correcta || '').trim();
                if (/^[a-d]$/i.test(respCorr) && q.opciones && !Array.isArray(q.opciones) && q.opciones[respCorr.toLowerCase()]) {
                    const lk = respCorr.toLowerCase();
                    respCorr = `${lk}) ${q.opciones[lk]}`;
                }
                markUsed(preg);
                omRaw.push({
                    pregunta: preg,
                    opciones: optsArr,
                    respuesta_correcta: respCorr || optsArr[0],
                    justificacion: q.justificacion || q.fuente || q.referencia || ''
                });
            });
            // Completar a 5 desde glosario / cápsulas si el banco tuviera menos de 5
            if (omRaw.length < 5 && glosario.length >= 4) {
                for (let i = 0; i < glosario.length && omRaw.length < 5; i++) {
                    const g = glosario[i];
                    const preg = `Según el glosario de la lección, ¿qué significa el término "${g.termino}"?`;
                    if (isUsed(preg)) continue;
                    markUsed(preg);
                    const dists = glosario.filter((_, j) => j !== i).slice(0, 3).map(x => x.definicion);
                    omRaw.push({
                        pregunta: preg,
                        opciones: [g.definicion, ...dists],
                        respuesta_correcta: g.definicion,
                        justificacion: `Glosario (Pág. ${g.pagina || 'L.E.'}): ${g.termino} — ${g.definicion}`
                    });
                }
            }
            const temaLimpio = this._formatTemaNatural(m.tema || '') || (m.leccionTitulo || m.asignatura || 'la lección');
            const fallbackOm = [
                {
                    pregunta: `¿Cuál es el propósito formativo principal de estudiar "${temaLimpio}" según el estándar nacional?`,
                    opciones: [
                        expectativas[0] || `Comprender y aplicar ${temaLimpio} en situaciones comunicativas reales.`,
                        'Memorizar conceptos aislados sin relación con el contexto.',
                        'Copiar definiciones sin analizar su función práctica.',
                        'Evitar la aplicación de normas lingüísticas en el aula.'
                    ],
                    respuesta_correcta: expectativas[0] || `Comprender y aplicar ${temaLimpio} en situaciones comunicativas reales.`,
                    justificacion: 'Alineado a la expectativa de logro de la lección.'
                },
                {
                    pregunta: `¿Qué evidencia mejor demuestra el logro del objetivo en "${temaLimpio}"?`,
                    opciones: [
                        objetivos[0] || `Aplicar correctamente los contenidos de ${temaLimpio} en ejercicios y producciones propias.`,
                        'Repetir de memoria el título de la unidad sin ejemplos.',
                        'Omitir la revisión ortográfica y estructural de los textos.',
                        'Limitarse a subrayar palabras sin comprender su significado.'
                    ],
                    respuesta_correcta: objetivos[0] || `Aplicar correctamente los contenidos de ${temaLimpio} en ejercicios y producciones propias.`,
                    justificacion: 'Verifica el objetivo operativo de clase.'
                }
            ];
            for (let i = 0; i < fallbackOm.length && omRaw.length < 5; i++) {
                if (!isUsed(fallbackOm[i].pregunta)) {
                    markUsed(fallbackOm[i].pregunta);
                    omRaw.push(fallbackOm[i]);
                }
            }
            const om = this._balanceOmOptionLetters(omRaw, (Number(m.leccionNum) || 1) + omRaw.length + variantSeed);

            // 2. VERDADERO O FALSO (mínimo 5, sin repetir información ya usada en OM)
            const vf = [];
            (Array.isArray(banco.verdadero_falso) ? banco.verdadero_falso : []).forEach(q => {
                if (!q) return;
                const enun = String((preferEn && q.enunciado_en) ? q.enunciado_en : (q.enunciado || q.enunciado_es || q.enunciado_en || '')).trim();
                if (!enun || isUsed(enun)) return;
                const isTrue = (typeof q.respuesta_correcta === 'boolean')
                    ? q.respuesta_correcta
                    : !/^(f|false|falso)\b/i.test(String(q.respuesta || 'V').trim());
                markUsed(enun);
                vf.push({
                    enunciado: enun,
                    respuesta_correcta: isTrue,
                    justificacion: q.justificacion || q.fuente || q.referencia || (isTrue ? 'Verdadero.' : 'Falso.')
                });
            });
            const allCapsForVf = sortByCurricularFit([
                ...aprendo.map(c => ({ src: `Aprendo (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...recuerdo.map(c => ({ src: `Recuerdo que (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...sabia.map(c => ({ src: `Sabía que (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...aprendoMas.map(c => ({ src: `Aprendo más (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...notas.map(c => ({ src: `Guía Docente (Pág. ${c.pagina || '—'})`, tema: '', txt: c.texto_literal }))
            ], c => `${c.tema || ''} ${c.txt || ''}`);
            for (let i = 0; i < allCapsForVf.length && vf.length < 5; i++) {
                const c = allCapsForVf[i];
                const sents = splitSpanishSentences(c.txt).filter(isValidEvalProposition);
                for (let si = 0; si < sents.length && vf.length < 5; si++) {
                    const candSent = sents[si];
                    if (isUsed(candSent)) continue;
                    // Evitar solapar con un enunciado ya evaluado en Selección Única
                    const dupWithOm = om.some(o => String(o.justificacion || '').toLowerCase().includes(candSent.slice(0, 32).toLowerCase()));
                    if (dupWithOm && vf.length >= 3) continue;
                    markUsed(candSent);
                    vf.push({
                        enunciado: candSent,
                        respuesta_correcta: true,
                        justificacion: `Verdadero. ${c.src}.`
                    });
                    break;
                }
            }
            while (vf.length < 5) {
                const idxN = vf.length + 1;
                const cand = conceptos[vf.length % Math.max(1, conceptos.length)] || temaLimpio;
                const isTrue = (idxN % 2 === 1);
                const stmt = isTrue
                    ? `El estudio de "${cand}" contribuye directamente al desarrollo de la competencia comunicativa del grado.`
                    : `Los contenidos de "${cand}" se aplican únicamente de forma oral y nunca en la producción escrita.`;
                vf.push({
                    enunciado: stmt,
                    respuesta_correcta: isTrue,
                    justificacion: isTrue ? 'Verdadero. Alineado al estándar y expectativa de la lección.' : 'Falso. Se aplica de forma integral según el DCNB.'
                });
            }

            // 3. TIPO COMPLETACIÓN (5 ítems únicos del banco oficial o cápsulas teóricas)
            const comp = [];
            (Array.isArray(banco.completacion) ? banco.completacion : []).forEach(q => {
                if (!q || comp.length >= 5) return;
                const enun = String((preferEn && q.oracion_en) ? q.oracion_en : (q.oracion || q.enunciado || q.oracion_es || q.oracion_en || '')).trim();
                const resp = String(q.respuesta || '').trim();
                if (!enun || !resp || isUsed(enun) || isUsed(resp)) return;
                markUsed(enun);
                markUsed(resp);
                comp.push({
                    enunciado: enun,
                    respuesta: resp,
                    fuente: q.fuente || q.referencia || 'Catálogo oficial'
                });
            });
            const compSources = sortByCurricularFit([
                ...aprendo.map(c => ({ src: `Aprendo (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...recuerdo.map(c => ({ src: `Recuerdo que (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...sabia.map(c => ({ src: `Sabía que (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...aprendoMas.map(c => ({ src: `Aprendo más (Pág. ${c.pagina || '—'})`, tema: c.tema, txt: c.texto_literal })),
                ...notas.map(c => ({ src: `Guía Docente (Pág. ${c.pagina || '—'})`, tema: '', txt: c.texto_literal }))
            ], c => `${c.tema || ''} ${c.txt || ''}`);
            for (let i = 0; i < compSources.length && comp.length < 5; i++) {
                const item = compSources[i];
                const sentences = splitSpanishSentences(item.txt).filter(isValidEvalProposition);
                for (let si = 0; si < sentences.length && comp.length < 5; si++) {
                    const s = sentences[si];
                    if (isUsed(s)) continue;
                    // Buscar definición completa "X: es ..." o "X es ..." o año clave con contexto completo
                    let blanked = '';
                    let answer = '';
                    const mColon = s.match(/^([A-ZÁÉÍÓÚÑ][^:]{3,38}):\s*(.{24,})$/);
                    const mEs = !mColon && s.match(/^((?:El|La|Los|Las|Un|Una)\s+[A-Za-zÁÉÍÓÚÑáéíóúñ\s']{3,32}?)\s+(es|son|sirve|sirven|eran|se da)\s+(.{22,})$/);
                    const mYear = !mColon && !mEs && s.match(/(.*?)(\b1[5-9]\d{2}\b|\b20\d{2}\b)(.{20,})/);
                    if (mColon) {
                        answer = mColon[1].trim();
                        blanked = `__________________________: ${mColon[2].trim()}`;
                    } else if (mEs) {
                        answer = mEs[1].trim();
                        blanked = `__________________________ ${mEs[2]} ${mEs[3].trim()}`;
                    } else if (mYear) {
                        answer = mYear[2].trim();
                        blanked = `${mYear[1]}______________${mYear[3]}`;
                    }
                    if (blanked && answer && answer.length >= 3 && blanked.length >= 45 && !isUsed(answer)) {
                        markUsed(s);
                        markUsed(answer);
                        comp.push({
                            enunciado: blanked,
                            respuesta: answer,
                            fuente: item.src
                        });
                        break;
                    }
                }
            }
            // Si aún faltan para llegar a 5, tomar del glosario (sin repetir)
            for (let i = 0; i < glosario.length && comp.length < 5; i++) {
                const g = glosario[i];
                if (isUsed(g.termino)) continue;
                markUsed(g.termino);
                comp.push({
                    enunciado: `El término que significa "${g.definicion.replace(/\.$/, '')}" es __________________________.`,
                    respuesta: g.termino,
                    fuente: `Glosario (Pág. ${g.pagina || '—'})`
                });
            }
            while (comp.length < 5) {
                const cTxt = conceptos[comp.length % Math.max(1, conceptos.length)] || temaLimpio;
                comp.push({
                    enunciado: `El eje o contenido central que estamos evaluando en esta unidad corresponde a __________________________.`,
                    respuesta: cTxt,
                    fuente: 'Plan de clase'
                });
            }

            // 4. TIPO ENUMERACIÓN (5 ítems únicos de banco oficial o listas/clasificaciones reales)
            const enumItems = [];
            const addEnum = (consigna, lineas, respuesta, fuente) => {
                if (enumItems.length >= 5 || isUsed(consigna)) return;
                markUsed(consigna);
                enumItems.push({ consigna, lineas: Math.max(2, Math.min(6, lineas || 3)), respuesta, fuente });
            };
            (Array.isArray(banco.enumeracion) ? banco.enumeracion : []).forEach(q => {
                if (!q || enumItems.length >= 5) return;
                const cons = String((preferEn && q.consigna_en) ? q.consigna_en : (q.consigna || q.consigna_es || q.consigna_en || '')).trim();
                const respArr = Array.isArray(q.respuestas) ? q.respuestas : (Array.isArray(q.respuesta) ? q.respuesta : (q.respuesta ? [q.respuesta] : []));
                if (!cons || !respArr.length) return;
                addEnum(cons, respArr.length, respArr.join(' | '), q.fuente || q.referencia || 'Catálogo oficial');
            });
            // Extraer enumeraciones naturales de Aprendo, Recuerdo que y Aprendo más
            [...aprendo, ...recuerdo, ...aprendoMas, ...notas].forEach(c => {
                if (enumItems.length >= 5) return;
                const txt = String(c.txt || c.texto_literal || '');
                const tema = String(c.tema || '').trim();
                const pag = c.pagina ? `Pág. ${c.pagina}` : 'L.E.';
                // Patrón 1: lista numerada "1. ... 2. ... 3. ..."
                const numbered = txt.match(/\d+\.\s*[^.\n]+/g);
                if (numbered && numbered.length >= 3) {
                    addEnum(
                        `Enumere las partes o elementos de "${tema || temaLimpio}":`,
                        Math.min(6, numbered.length),
                        numbered.slice(0, 6).join(' | '),
                        `${tema} (${pag})`
                    );
                    return;
                }
                // Patrón 2: pares con guion (ej. acento diacrítico)
                const bullets = txt.match(/-\s*[^\n]+/g);
                if (bullets && bullets.length >= 3) {
                    addEnum(
                        `Escriba 4 ejemplos con su uso correcto sobre "${tema || temaLimpio}":`,
                        4,
                        bullets.slice(0, 4).map(b => b.replace(/^-\s*/, '').trim()).join(' | '),
                        `${tema} (${pag})`
                    );
                    return;
                }
                // Patrón 3: múltiples sub-elementos con dos puntos ("Encabezado: ... Saludo: ... Cuerpo: ...")
                const subLabels = txt.match(/\b([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[a-záéíóúñ]+)?):/g);
                if (subLabels && subLabels.length >= 3) {
                    const uniq = Array.from(new Set(subLabels.map(x => x.replace(/:$/, '').trim())));
                    if (uniq.length >= 3) {
                        addEnum(
                            `Enumere los componentes o clasificaciones de "${tema || temaLimpio}":`,
                            Math.min(5, uniq.length),
                            uniq.slice(0, 5).join(', '),
                            `${tema} (${pag})`
                        );
                        return;
                    }
                }
                // Patrón 4: cápsula temática clara (entonación/énfasis/pausa, animales, etc.)
                if (tema) {
                    const cleanSummary = splitSpanishSentences(txt).slice(0, 2).join(' ');
                    addEnum(
                        `Enumere 3 ideas o características clave sobre "${tema}":`,
                        3,
                        cleanSummary,
                        `${tema} (${pag})`
                    );
                }
            });
            const enumFallbackTemplates = [
                (ref) => `Enumere 3 aspectos fundamentales aprendidos sobre "${ref}":`,
                (ref) => `Enumere 3 características principales relacionadas con "${ref}":`,
                (ref) => `Enumere 3 ejemplos prácticos donde se aplica "${ref}":`,
                (ref) => `Enumere 3 pasos o criterios clave al trabajar con "${ref}":`,
                (ref) => `Enumere 3 beneficios o usos importantes de "${ref}" en la vida cotidiana:`
            ];
            for (let fbIdx = 0; fbIdx < enumFallbackTemplates.length && enumItems.length < 5; fbIdx++) {
                const ref = conceptos[fbIdx % Math.max(1, conceptos.length)] || expectativas[0] || temaLimpio;
                const consigna = enumFallbackTemplates[fbIdx](ref);
                markUsed(consigna);
                enumItems.push({
                    consigna,
                    lineas: 3,
                    respuesta: `Criterios alineados al estándar: ${estandares[0] || temaLimpio}`,
                    fuente: 'Contenidos de la lección'
                });
            }

            // 5. TIPO TÉRMINOS PAREADOS (5 pares únicos desde banco oficial o cápsulas/glosario)
            const pairsRaw = [];
            const bankPareo = Array.isArray(banco.pareamiento) ? banco.pareamiento[0] : null;
            if (bankPareo && Array.isArray(bankPareo.columna_a) && Array.isArray(bankPareo.columna_b)) {
                const colA = bankPareo.columna_a.map(s => String(s || '').replace(/^\s*\d+\.\s*/, '').trim());
                const colB = bankPareo.columna_b.map(s => String(s || '').replace(/^\s*(?:\(\s*\)|[a-eA-E][.)])\s*/, '').trim());
                if (Array.isArray(bankPareo.respuestas) && bankPareo.respuestas.length) {
                    // respuestas[bIdx] = número (1-based) de columna_a que corresponde a columna_b[bIdx]
                    bankPareo.respuestas.forEach((aNumStr, bIdx) => {
                        const aIdx = parseInt(aNumStr, 10) - 1;
                        if (colA[aIdx] && colB[bIdx] && pairsRaw.length < 5) {
                            pairsRaw.push({ term: colA[aIdx], def: colB[bIdx] });
                        }
                    });
                } else if (bankPareo.clave && typeof bankPareo.clave === 'object') {
                    const lettersB = ['a', 'b', 'c', 'd', 'e'];
                    Object.keys(bankPareo.clave).forEach(aKey => {
                        const aIdx = parseInt(aKey, 10) - 1;
                        const bLet = String(bankPareo.clave[aKey] || '').toLowerCase();
                        const bIdx = lettersB.indexOf(bLet);
                        if (colA[aIdx] && colB[bIdx] && pairsRaw.length < 5) {
                            pairsRaw.push({ term: colA[aIdx], def: colB[bIdx] });
                        }
                    });
                }
            }
            glosario.forEach(g => {
                if (pairsRaw.length < 5 && g && g.termino && g.definicion && !pairsRaw.some(p => p.term.toLowerCase() === String(g.termino).toLowerCase().trim())) {
                    pairsRaw.push({ term: g.termino, def: String(g.definicion).trim() });
                }
            });
            [...aprendo, ...recuerdo, ...sabia, ...aprendoMas].forEach(c => {
                if (pairsRaw.length >= 5) return;
                const tema = String(c.tema || '').trim();
                const firstSent = splitSpanishSentences(c.texto_literal || '').find(isValidEvalProposition) || '';
                if (tema && firstSent && !pairsRaw.some(p => p.term.toLowerCase() === tema.toLowerCase())) {
                    pairsRaw.push({ term: tema, def: firstSent });
                }
            });
            while (pairsRaw.length < 5) {
                const i = pairsRaw.length;
                pairsRaw.push({
                    term: conceptos[i] || `Concepto clave ${i + 1}`,
                    def: expectativas[i % Math.max(1, expectativas.length)] || `Aplicación práctica de ${temaLimpio}`
                });
            }
            // Desordenar Columna B con desplazamiento garantizado (ningún índice queda en su posición original)
            const parLetters = ['a', 'b', 'c', 'd', 'e'];
            const shiftOptions = [[2, 4, 0, 1, 3], [3, 0, 4, 2, 1], [1, 3, 4, 0, 2], [4, 2, 3, 0, 1]];
            const shiftMap = shiftOptions[variantSeed % shiftOptions.length];
            const parColA = pairsRaw.slice(0, 5).map((p, i) => ({ num: i + 1, term: p.term }));
            const parColB = shiftMap.map((origIdx, bPos) => ({
                letter: parLetters[bPos],
                def: pairsRaw[origIdx].def,
                matchNum: origIdx + 1
            }));
            const parClave = parColA.map(a => {
                const foundB = parColB.find(b => b.matchNum === a.num);
                return `${a.num} → ${foundB ? foundB.letter : '?'}`;
            });

            const ap = Array.isArray(banco.aplicacion_practica) ? banco.aplicacion_practica : [];
            const rb = Array.isArray(banco.respuesta_breve) ? banco.respuesta_breve : [];

            return {
                estandares, expectativas, objetivos, conceptos,
                capsulas: { aprendo, recuerdo, sabia, aprendoMas, glosario, notas },
                classifyCompetency,
                om, vf, comp, enumItems, parColA, parColB, parClave, ap, rb
            };
        },

        _renderAlignmentBoxHtml: function () {
            // La alineación a estándares, expectativas y objetivos opera de forma silenciosa en el motor
            // para mantener la hoja del estudiante limpia y libre de metadatos técnicos.
            return '';
        },

        generateEvalDoc: function (tipo, actIdx, silent) {
            if (!this.activePlan) return;
            const m = this.activePlan.meta || {};
            const dt = this.activePlan.data || {};
            const o = this.evalOpts;
            const acts = this._extractPlanEvalActivities(this.activePlan);
            const act = (typeof actIdx === 'number' && actIdx >= 0 && acts[actIdx]) ? acts[actIdx] : null;
            const temaLimpio = this._formatTemaNatural(m.tema || '') || (m.leccionTitulo || m.asignatura || 'la lección');
            const catLec = this._resolveCatalogLessonForPlan(this.activePlan);
            const pool = this._buildComprehensiveEvalPool(this.activePlan, catLec);

            const thS = 'border:1px solid #475569;background:#dbeafe;color:#0b4fa3;font-weight:800;padding:5px 6px;text-align:center;';
            const tdS = 'border:1px solid #64748b;padding:5px 6px;vertical-align:top;';

            // Criterios reales de la actividad seleccionada o de toda la lección
            let criteriosList = (act && act.criterios && act.criterios.length) ? act.criterios.slice() : [];
            if (!criteriosList.length) {
                acts.forEach(a => (a.criterios || []).forEach(c => { if (!criteriosList.includes(c)) criteriosList.push(c); }));
            }
            const desiredCritCount = Math.max(2, Math.min(8, parseInt(o.rubCriterios, 10) || 4));
            const extraCritPool = [
                ...pool.conceptos.map(c => `Domina y aplica correctamente: ${c}`),
                `Explica con claridad y precisión los conceptos centrales de ${temaLimpio}.`,
                `Aplica correctamente los procedimientos trabajados en clase y en el Libro del Estudiante.`,
                `Presenta su trabajo con orden, claridad, buena ortografía y responsabilidad.`,
                `Demuestra participación activa, respeto y trabajo colaborativo en el aula.`,
                `Relaciona los contenidos aprendidos con situaciones reales de su comunidad.`
            ];
            for (let ci = 0; ci < extraCritPool.length && criteriosList.length < desiredCritCount; ci++) {
                if (!criteriosList.includes(extraCritPool[ci])) criteriosList.push(extraCritPool[ci]);
            }
            criteriosList = criteriosList.slice(0, desiredCritCount);

            const actividadTitulo = act ? (act.evidencia || act.seccion || act.instrumentoRaw) : temaLimpio;
            const actividadDesc = act && act.texto ? act.texto : (pool.expectativas[0] || `Evaluación alineada a los contenidos de ${temaLimpio}.`);
            const alignHtml = this._renderAlignmentBoxHtml(pool);

            let titulo = '';
            let subtitulo = '';
            let valorTxt = '';
            let bodyHtml = '';
            let plainTxt = '';

            if (tipo === 'rubrica') {
                const totalPct = Math.max(1, Math.round(Number((act && act.valor > 0 ? act.valor : o.rubValor) || 5)));
                const ptsArr = this._distributeIntPoints(totalPct, criteriosList.length);
                const sumPts = ptsArr.reduce((a, b) => a + b, 0);
                titulo = 'RÚBRICA DE EVALUACIÓN';
                subtitulo = `${actividadTitulo}${act && act.rubro ? ` · Rubro: ${act.rubro}` : ''}`;
                valorTxt = `${sumPts}%`;
                const rows = criteriosList.map((cr, i) => {
                    const pMax = ptsArr[i];
                    const pAv = Math.max(1, Math.round(pMax * 0.8));
                    const pBa = Math.max(1, Math.round(pMax * 0.6));
                    return `
                        <tr>
                            <td style="${tdS}font-weight:700;">${i + 1}. ${this._esc(cr)}<div style="font-size:10px;color:#0b4fa3;margin-top:2px;">Máx: ${pMax}%</div></td>
                            <td style="${tdS}">Cumple con total precisión, claridad y autonomía este criterio (${pMax}%).</td>
                            <td style="${tdS}">Cumple adecuadamente la mayoría de los aspectos del criterio (${pAv}%).</td>
                            <td style="${tdS}">Cumple parcialmente el criterio y requiere orientación docente (${pBa}%).</td>
                            <td style="${tdS}">Evidencia dificultad inicial; necesita acompañamiento guiado (0–${Math.max(1, pBa - 1)}%).</td>
                        </tr>`;
                }).join('');
                bodyHtml = `
                    ${alignHtml}
                    <div style="margin-bottom:8px;padding:6px 8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:11px;">
                        <strong>Actividad / Evidencia:</strong> ${this._esc(actividadDesc)}
                    </div>
                    <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;font-size:10.5px;">
                        <thead>
                            <tr>
                                <th style="${thS}width:24%;">Criterio de Evaluación</th>
                                <th style="${thS}width:19%;">Excelente<br>(91–100%)</th>
                                <th style="${thS}width:19%;">Avanzado<br>(80–90%)</th>
                                <th style="${thS}width:19%;">Básico<br>(60–79%)</th>
                                <th style="${thS}width:19%;">Inicial<br>(0–59%)</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                    <div style="margin-top:8px;font-size:11px;"><strong>Observaciones del docente:</strong> _______________________________________________________________________</div>
                `;
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${sumPts}%)\nActividad: ${actividadDesc}\n\n` +
                    criteriosList.map((cr, i) => `${i + 1}. ${cr} (${ptsArr[i]}%)\n   - Excelente: Cumple con precisión y autonomía.\n   - Avanzado: Cumple adecuadamente la mayoría.\n   - Básico: Cumple parcialmente con apoyo.\n   - Inicial: Requiere acompañamiento guiado.`).join('\n\n');
            } else if (tipo === 'cotejo') {
                const totalPct = Math.max(1, Math.round(Number((act && act.valor > 0 ? act.valor : o.rubValor) || 5)));
                const ptsArr = this._distributeIntPoints(totalPct, criteriosList.length);
                const sumPts = ptsArr.reduce((a, b) => a + b, 0);
                titulo = 'LISTA DE COTEJO';
                subtitulo = `${actividadTitulo}${act && act.rubro ? ` · Rubro: ${act.rubro}` : ''}`;
                valorTxt = `${sumPts}%`;
                const rows = criteriosList.map((cr, i) => `
                    <tr>
                        <td style="${tdS}text-align:center;font-weight:700;">${i + 1}</td>
                        <td style="${tdS}">${this._esc(cr)}</td>
                        <td style="${tdS}text-align:center;font-weight:700;">${ptsArr[i]}%</td>
                        <td style="${tdS}text-align:center;">☐</td>
                        <td style="${tdS}text-align:center;">☐</td>
                        <td style="${tdS}"></td>
                    </tr>`).join('');
                bodyHtml = `
                    ${alignHtml}
                    <div style="margin-bottom:8px;padding:6px 8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:11px;">
                        <strong>Evidencia a evaluar:</strong> ${this._esc(actividadDesc)}
                    </div>
                    <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;font-size:11px;">
                        <thead>
                            <tr>
                                <th style="${thS}width:6%;">N°</th>
                                <th style="${thS}width:46%;">Criterio / Indicador observable</th>
                                <th style="${thS}width:9%;">Valor</th>
                                <th style="${thS}width:8%;">Sí</th>
                                <th style="${thS}width:8%;">No</th>
                                <th style="${thS}width:23%;">Observaciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                            <tr>
                                <td colspan="2" style="${tdS}text-align:right;font-weight:800;background:#f8fafc;">TOTAL</td>
                                <td style="${tdS}text-align:center;font-weight:800;background:#f8fafc;">${sumPts}%</td>
                                <td colspan="3" style="${tdS}background:#f8fafc;"><strong>Puntaje obtenido:</strong> ______ %</td>
                            </tr>
                        </tbody>
                    </table>
                `;
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${sumPts}%)\nEvidencia: ${actividadDesc}\n\n` +
                    criteriosList.map((cr, i) => `${i + 1}. [ ] Sí  [ ] No  (${ptsArr[i]}%) ${cr}`).join('\n');
            } else if (tipo === 'escala') {
                const totalPct = Math.max(1, Math.round(Number((act && act.valor > 0 ? act.valor : o.rubValor) || 5)));
                const ptsArr = this._distributeIntPoints(totalPct, criteriosList.length);
                const sumPts = ptsArr.reduce((a, b) => a + b, 0);
                titulo = 'ESCALA DE ESTIMACIÓN';
                subtitulo = `${actividadTitulo}${act && act.rubro ? ` · Rubro: ${act.rubro}` : ''}`;
                valorTxt = `${sumPts}%`;
                const rows = criteriosList.map((cr, i) => `
                    <tr>
                        <td style="${tdS}text-align:center;font-weight:700;">${i + 1}</td>
                        <td style="${tdS}">${this._esc(cr)}</td>
                        <td style="${tdS}text-align:center;font-weight:700;">${ptsArr[i]}%</td>
                        <td style="${tdS}text-align:center;">☐</td>
                        <td style="${tdS}text-align:center;">☐</td>
                        <td style="${tdS}text-align:center;">☐</td>
                        <td style="${tdS}text-align:center;">☐</td>
                    </tr>`).join('');
                bodyHtml = `
                    ${alignHtml}
                    <div style="margin-bottom:8px;padding:6px 8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:11px;">
                        <strong>Instrucciones:</strong> Marque con una X el nivel de desempeño demostrado en <em>${this._esc(actividadTitulo)}</em>.
                    </div>
                    <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;font-size:10.5px;">
                        <thead>
                            <tr>
                                <th style="${thS}width:6%;">N°</th>
                                <th style="${thS}width:42%;">Indicador de desempeño</th>
                                <th style="${thS}width:8%;">Valor</th>
                                <th style="${thS}width:11%;">Siempre</th>
                                <th style="${thS}width:11%;">Casi siempre</th>
                                <th style="${thS}width:11%;">A veces</th>
                                <th style="${thS}width:11%;">Requiere apoyo</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                `;
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${sumPts}%)\n` +
                    criteriosList.map((cr, i) => `${i + 1}. ${cr} (${ptsArr[i]}%) — [Siempre | Casi siempre | A veces | Requiere apoyo]`).join('\n');
            } else if (tipo === 'cuestionario') {
                const totalPct = Math.max(1, Math.round(Number((act && act.valor > 0 ? act.valor : o.rubValor) || 5)));
                titulo = 'CUESTIONARIO Y SÍNTESIS TEÓRICA DE LA LECCIÓN';
                subtitulo = temaLimpio;
                valorTxt = `${totalPct}%`;
                const partsHtml = [alignHtml];
                const partsTxt = [];
                const claveLines = [];

                // RESUMEN TEÓRICO COMPLETO (Aprendo, Recuerdo que, Sabía que, Aprendo más y Glosario)
                const cObj = pool.capsulas;
                const renderCapSection = (secTitle, arr) => {
                    if (!arr || !arr.length) return '';
                    return `<div style="margin-bottom:6px;"><div style="font-weight:800;color:#0b4fa3;font-size:11px;margin-bottom:2px;">${secTitle}</div>` +
                        arr.map(c => `<div style="margin-bottom:3px;line-height:1.4;"><strong>• ${this._esc(c.tema || '')}${c.pagina ? ` (Pág. ${c.pagina})` : ''}:</strong> ${this._esc(c.texto_literal || '').replace(/\n/g, '<br>')}</div>`).join('') + `</div>`;
                };
                const synthHtml = [
                    renderCapSection('Aprendo (Conceptos, estructuras y reglas)', cObj.aprendo),
                    renderCapSection('Recuerdo que (Normas y precisión lingüística)', cObj.recuerdo),
                    renderCapSection('Sabía que (Datos históricos y culturales)', cObj.sabia),
                    renderCapSection('Aprendo más (Ampliación temática)', cObj.aprendoMas),
                    cObj.glosario.length ? `<div><div style="font-weight:800;color:#0b4fa3;font-size:11px;margin-bottom:2px;">Glosario clave</div><div>${cObj.glosario.map(g => `<strong>${this._esc(g.termino)}:</strong> ${this._esc(g.definicion)}`).join(' · ')}</div></div>` : ''
                ].filter(Boolean).join('');

                if (synthHtml) {
                    partsHtml.push(`
                        <div style="margin-bottom:10px;padding:8px 10px;background:#f0f9ff;border:1px solid #bae6fd;font-size:10.5px;">
                            <div style="font-weight:900;color:#0b4fa3;margin-bottom:5px;font-size:11.5px;border-bottom:1px solid #bae6fd;padding-bottom:3px;">RESUMEN TEÓRICO COMPLETO (Libro del Estudiante)</div>
                            ${synthHtml}
                        </div>
                    `);
                }

                const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
                const allTipos = ['Completar', 'Preguntas Abiertas', 'Selección Múltiple', 'Pareo', 'Tabla', 'Mapa Conceptual', 'Dibujo Libre'];
                const chosenTipos = (Array.isArray(o.hojaTipos) && o.hojaTipos.length) ? o.hojaTipos.slice() : allTipos.slice();
                const numBlocks = Math.max(1, Math.min(7, parseInt(o.hojaBloques, 10) || chosenTipos.length));
                const activeBlocks = [];
                for (let bi = 0; bi < numBlocks; bi++) {
                    activeBlocks.push(chosenTipos[bi % chosenTipos.length]);
                }

                activeBlocks.forEach((bType, bIdx) => {
                    const rNum = roman[bIdx] || `${bIdx + 1}`;
                    if (bType === 'Completar') {
                        partsHtml.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. COMPLETAR — Escriba sobre la línea el concepto o dato correcto.</div>` +
                            pool.comp.slice(0, 5).map((q, i) => {
                                const compTag = pool.classifyCompetency(`${q.enunciado} ${q.respuesta}`);
                                claveLines.push(`${rNum}.${i + 1} [${compTag}]: ${q.respuesta}`);
                                return `<div style="margin-bottom:5px;">${i + 1}. ${this._esc(q.enunciado)}</div>`;
                            }).join(''));
                        partsTxt.push(`${rNum}. COMPLETAR\n` + pool.comp.slice(0, 5).map((q, i) => `${i + 1}. ${q.enunciado}`).join('\n'));
                    } else if (bType === 'Preguntas Abiertas') {
                        const openList = pool.enumItems.slice(0, 4);
                        partsHtml.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. PREGUNTAS ABIERTAS — Responda de forma clara y argumentada.</div>` +
                            openList.map((q, i) => {
                                const compTag = pool.classifyCompetency(`${q.consigna} ${q.respuesta}`);
                                claveLines.push(`${rNum}.${i + 1} [${compTag}]: ${q.respuesta}`);
                                return `<div style="margin-bottom:9px;"><strong>${i + 1}. ${this._esc(q.consigna)}</strong><div style="border-bottom:1px solid #94a3b8;height:20px;"></div><div style="border-bottom:1px solid #94a3b8;height:20px;"></div></div>`;
                            }).join(''));
                        partsTxt.push(`${rNum}. PREGUNTAS ABIERTAS\n` + openList.map((q, i) => `${i + 1}. ${q.consigna}`).join('\n'));
                    } else if (bType === 'Selección Múltiple') {
                        partsHtml.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. SELECCIÓN MÚLTIPLE — Encierre la letra de la respuesta correcta.</div>` +
                            pool.om.slice(0, 5).map((q, i) => {
                                const compTag = pool.classifyCompetency(`${q.pregunta} ${q.respuesta_correcta}`);
                                claveLines.push(`${rNum}.${i + 1} [${compTag}]: ${q.respuesta_correcta}`);
                                return `<div style="margin-bottom:6px;"><strong>${i + 1}. ${this._esc(q.pregunta)}</strong><div style="padding-left:14px;margin-top:2px;">${(q.opciones || []).map(op => `<div>${this._esc(op)}</div>`).join('')}</div></div>`;
                            }).join(''));
                        partsTxt.push(`${rNum}. SELECCIÓN MÚLTIPLE\n` + pool.om.slice(0, 5).map((q, i) => `${i + 1}. ${q.pregunta}\n   ${(q.opciones || []).join('\n   ')}`).join('\n'));
                    } else if (bType === 'Pareo') {
                        partsHtml.push(`
                            <div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. PAREO — Escriba dentro del paréntesis la letra de la Columna B que corresponde a la Columna A.</div>
                            <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:8px;">
                                <thead><tr><th style="${thS}width:40%;">Columna A</th><th style="${thS}width:60%;">Columna B</th></tr></thead>
                                <tbody>
                                    ${pool.parColA.map((a, i) => `
                                        <tr>
                                            <td style="${tdS}"><strong>${a.num}.</strong> ( &nbsp;&nbsp;&nbsp;&nbsp; ) ${this._esc(a.term)}</td>
                                            <td style="${tdS}"><strong>${pool.parColB[i].letter})</strong> ${this._esc(pool.parColB[i].def)}</td>
                                        </tr>`).join('')}
                                </tbody>
                            </table>
                        `);
                        claveLines.push(`${rNum}. Pareo [Enciclopédica / Léxica]: ${pool.parClave.join(' · ')}`);
                        partsTxt.push(`${rNum}. PAREO\n` + pool.parColA.map((a, i) => `${a.num}. (  ) ${a.term}   |   ${pool.parColB[i].letter}) ${pool.parColB[i].def}`).join('\n'));
                    } else if (bType === 'Tabla') {
                        const rowsTbl = (pool.conceptos.length ? pool.conceptos : [temaLimpio, 'Característica principal', 'Ejemplo práctico']).slice(0, 4);
                        partsHtml.push(`
                            <div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. TABLA COMPARATIVA — Complete la tabla con la información estudiada sobre ${this._esc(temaLimpio)}.</div>
                            <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:8px;">
                                <thead><tr><th style="${thS}width:32%;">Concepto / Elemento</th><th style="${thS}width:36%;">Definición o característica</th><th style="${thS}width:32%;">Ejemplo aplicado</th></tr></thead>
                                <tbody>
                                    ${rowsTbl.map(c => `<tr><td style="${tdS}font-weight:700;">${this._esc(c)}</td><td style="${tdS}height:28px;"></td><td style="${tdS}height:28px;"></td></tr>`).join('')}
                                </tbody>
                            </table>
                        `);
                        partsTxt.push(`${rNum}. TABLA COMPARATIVA\n` + rowsTbl.map(c => `• ${c}: [Definición] | [Ejemplo]`).join('\n'));
                    } else if (bType === 'Mapa Conceptual') {
                        partsHtml.push(`
                            <div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. MAPA CONCEPTUAL — Organice las ideas principales de "${this._esc(temaLimpio)}" completando el esquema.</div>
                            <div style="border:1.5px dashed #94a3b8;border-radius:10px;padding:12px;text-align:center;margin-bottom:8px;background:#f8fafc;">
                                <div style="display:inline-block;padding:6px 14px;border:1.5px solid #0b4fa3;border-radius:8px;background:#eff6ff;font-weight:800;color:#0b4fa3;margin-bottom:10px;">${this._esc(temaLimpio)}</div>
                                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                                    <div style="border:1px solid #94a3b8;border-radius:8px;background:#fff;height:56px;padding:4px;font-size:10px;color:#64748b;">Idea clave 1:</div>
                                    <div style="border:1px solid #94a3b8;border-radius:8px;background:#fff;height:56px;padding:4px;font-size:10px;color:#64748b;">Idea clave 2:</div>
                                    <div style="border:1px solid #94a3b8;border-radius:8px;background:#fff;height:56px;padding:4px;font-size:10px;color:#64748b;">Idea clave 3:</div>
                                </div>
                            </div>
                        `);
                        partsTxt.push(`${rNum}. MAPA CONCEPTUAL: Organizar las 3 ideas clave de ${temaLimpio}.`);
                    } else if (bType === 'Dibujo Libre') {
                        partsHtml.push(`
                            <div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">${rNum}. DIBUJO LIBRE / REPRESENTACIÓN GRÁFICA — Ilustre creativamente un ejemplo o escena relacionada con "${this._esc(temaLimpio)}" y escriba una breve explicación.</div>
                            <div style="border:1.5px solid #94a3b8;border-radius:10px;height:110px;background:#ffffff;margin-bottom:6px;"></div>
                            <div style="font-size:10.5px;margin-bottom:8px;"><strong>Explicación:</strong> ____________________________________________________________________________</div>
                        `);
                        partsTxt.push(`${rNum}. DIBUJO LIBRE: Ilustrar y explicar un ejemplo sobre ${temaLimpio}.`);
                    }
                });

                if (o.includeClave && claveLines.length) {
                    partsHtml.push(`<div style="margin-top:12px;padding:7px 9px;background:#fefce8;border:1px solid #fde047;font-size:10.5px;page-break-inside:avoid;"><strong style="color:#854d0e;">CLAVE DOCENTE (Uso exclusivo del maestro):</strong><br>${claveLines.map(l => `• ${this._esc(l)}`).join('<br>')}</div>`);
                    partsTxt.push('\nCLAVE DOCENTE:\n' + claveLines.map(l => `• ${l}`).join('\n'));
                }
                bodyHtml = partsHtml.join('');
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${totalPct}%)\n\n` + partsTxt.join('\n\n');
            } else if (tipo === 'prueba') {
                const totalPct = Math.max(1, Math.round(Number(o.pruebaValor) || 5));
                titulo = 'PRUEBA CORTA (10 MINUTOS)';
                subtitulo = temaLimpio;
                valorTxt = `${totalPct}%`;
                const useOm = pool.om.slice(0, 3);
                const useVf = pool.vf.slice(0, 2);
                const claveLines = [];
                const totalItems = useOm.length + useVf.length;
                const pts = this._distributeIntPoints(totalPct, totalItems);
                let idx = 0;
                const omHtml = `<div style="font-weight:800;color:#0b4fa3;margin:6px 0 4px;">I. SELECCIÓN ÚNICA</div>` + useOm.map((q, i) => {
                    const p = pts[idx++];
                    claveLines.push(`OM ${i + 1}: ${q.respuesta_correcta}`);
                    return `<div style="margin-bottom:7px;"><strong>${i + 1}. ${this._esc(q.pregunta)}</strong> <span style="color:#475569;font-size:10.5px;">(${p}%)</span><div style="padding-left:14px;">${(q.opciones || []).map(op => `<div>${this._esc(op)}</div>`).join('')}</div></div>`;
                }).join('');
                const vfHtml = `<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">II. VERDADERO O FALSO</div>` + useVf.map((q, i) => {
                    const p = pts[idx++];
                    claveLines.push(`VF ${i + 1}: ${q.respuesta_correcta ? 'V' : 'F'}`);
                    return `<div style="margin-bottom:5px;">${i + 1}. ( &nbsp;&nbsp; ) ${this._esc(q.enunciado)} <span style="color:#475569;font-size:10.5px;">(${p}%)</span></div>`;
                }).join('');
                const claveHtml = (o.includeClave && claveLines.length) ? `<div style="margin-top:10px;padding:6px 8px;background:#fefce8;border:1px solid #fde047;font-size:10.5px;"><strong>CLAVE DOCENTE:</strong> ${this._esc(claveLines.join(' · '))}</div>` : '';
                bodyHtml = alignHtml + omHtml + vfHtml + claveHtml;
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${totalPct}%)\n\n` +
                    useOm.map((q, i) => `${i + 1}. ${q.pregunta}\n   ${(q.opciones || []).join('\n   ')}`).join('\n') +
                    '\n\n' + useVf.map((q, i) => `${i + 1}. (  ) ${q.enunciado}`).join('\n') +
                    (o.includeClave ? `\n\nCLAVE: ${claveLines.join(' · ')}` : '');
            } else if (tipo === 'examen') {
                const totalPct = Math.max(1, Math.min(100, Math.round(Number(o.examValor) || 20)));
                const selNumsMeta = Array.isArray(m.leccionNums) && m.leccionNums.length ? m.leccionNums : [];
                const lecNum = selNumsMeta.length ? Math.min(...selNumsMeta) : (Number(m.leccionNum) || 0);
                const examOrdinal = lecNum >= 5 ? 'II' : 'I';
                const rangoLec = lecNum >= 5 ? 'Lecciones 5–8 / 6–9' : 'Lecciones 1–4 / 1–5';
                const asigUpper = String(m.asignatura || 'ASIGNATURA').toUpperCase();
                const parcialRaw = String(m.parcial || 'I PARCIAL').toUpperCase();
                const parcialLabel = /PRIMER|^I\b|1/i.test(parcialRaw) ? 'PRIMER PARCIAL'
                    : /SEGUND|^II\b|2/i.test(parcialRaw) ? 'SEGUNDO PARCIAL'
                    : /TERCER|^III\b|3/i.test(parcialRaw) ? 'TERCER PARCIAL'
                    : /CUART|^IV\b|4/i.test(parcialRaw) ? 'CUARTO PARCIAL'
                    : parcialRaw;
                titulo = `EXAMEN ${examOrdinal} DE ${asigUpper} — ${parcialLabel}`;
                subtitulo = '';
                valorTxt = `${totalPct} pts`;
                const claveLines = [];
                // 5 tipos oficiales + Aplicación Práctica (cuando existe en el banco), enteros sin decimales
                const hasAp = pool.ap && pool.ap.length > 0;
                const secPts = this._distributeIntPoints(totalPct, hasAp ? 6 : 5);
                const instruccionesHtml = `<div style="margin:6px 0 8px;padding:6px 9px;background:#f8fafc;border-left:3px solid #0b4fa3;font-size:10.5px;"><strong>INSTRUCCIONES GENERALES:</strong> Lea cuidadosamente cada sección antes de responder. Trabaje de forma clara, ordenada y con letra legible. Valor total: <strong>${totalPct} puntos</strong>.</div>`;
                const blocks = [alignHtml, instruccionesHtml];
                const txtBlocks = [`INSTRUCCIONES GENERALES: Lea cuidadosamente cada sección antes de responder. Valor total: ${totalPct} puntos.`];
                const claveSections = [];

                // I. Verdadero o Falso (5 ítems)
                const vfSlice = pool.vf.slice(0, 5);
                blocks.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">I. TIPO VERDADERO O FALSO (Valor: ${secPts[0]}%) — Escriba V si es verdadero o F si es falso dentro del paréntesis.</div>` +
                    vfSlice.map((q, i) => `<div style="margin-bottom:5px;">${i + 1}. ( &nbsp;&nbsp; ) ${this._esc(q.enunciado)}</div>`).join(''));
                claveSections.push({
                    title: 'I. Verdadero o Falso',
                    inline: vfSlice.map((q, i) => `${i + 1}. ${q.respuesta_correcta ? 'V' : 'F'}`).join(' &nbsp;·&nbsp; '),
                    txt: 'I. Verdadero o Falso: ' + vfSlice.map((q, i) => `${i + 1}. ${q.respuesta_correcta ? 'V' : 'F'}`).join(' · ')
                });
                txtBlocks.push(`I. VERDADERO O FALSO (${secPts[0]}%)\n` + vfSlice.map((q, i) => `${i + 1}. (  ) ${q.enunciado}`).join('\n'));

                // II. Selección Única (5 ítems, letras a/b/c/d equilibradas)
                const omSlice = pool.om.slice(0, 5);
                blocks.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">II. TIPO SELECCIÓN ÚNICA (Valor: ${secPts[1]}%) — Encierre en un círculo la letra de la respuesta correcta.</div>` +
                    omSlice.map((q, i) => `<div style="margin-bottom:7px;"><strong>${i + 1}. ${this._esc(q.pregunta)}</strong><div style="padding-left:14px;">${(q.opciones || []).map(op => `<div>${this._esc(op)}</div>`).join('')}</div></div>`).join(''));
                claveSections.push({
                    title: 'II. Selección Única',
                    items: omSlice.map((q, i) => `${i + 1}. ${q.respuesta_correcta}`),
                    txt: 'II. Selección Única:\n' + omSlice.map((q, i) => `  ${i + 1}. ${q.respuesta_correcta}`).join('\n')
                });
                txtBlocks.push(`II. SELECCIÓN ÚNICA (${secPts[1]}%)\n` + omSlice.map((q, i) => `${i + 1}. ${q.pregunta}\n   ${(q.opciones || []).join('\n   ')}`).join('\n'));

                // III. Completación (5 ítems)
                const compSlice = pool.comp.slice(0, 5);
                blocks.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">III. TIPO COMPLETACIÓN (Valor: ${secPts[2]}%) — Complete cada enunciado escribiendo la palabra o dato correcto sobre la línea.</div>` +
                    compSlice.map((q, i) => `<div style="margin-bottom:5px;">${i + 1}. ${this._esc(q.enunciado)}</div>`).join(''));
                claveSections.push({
                    title: 'III. Completación',
                    items: compSlice.map((q, i) => `${i + 1}. ${q.respuesta}`),
                    txt: 'III. Completación:\n' + compSlice.map((q, i) => `  ${i + 1}. ${q.respuesta}`).join('\n')
                });
                txtBlocks.push(`III. COMPLETACIÓN (${secPts[2]}%)\n` + compSlice.map((q, i) => `${i + 1}. ${q.enunciado}`).join('\n'));

                // IV. Enumeración (5 ítems)
                const enumSlice = pool.enumItems.slice(0, 5);
                blocks.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">IV. TIPO ENUMERACIÓN (Valor: ${secPts[3]}%) — Escriba de forma clara y ordenada lo que se le solicita.</div>` +
                    enumSlice.map((q, i) => {
                        const linesHtml = Array.from({ length: q.lineas }, (_, li) => `<div style="margin-left:14px;margin-top:4px;font-size:10.5px;">${li + 1}. ________________________________________________________________</div>`).join('');
                        return `<div style="margin-bottom:7px;"><strong>${i + 1}. ${this._esc(q.consigna)}</strong>${linesHtml}</div>`;
                    }).join(''));
                claveSections.push({
                    title: 'IV. Enumeración',
                    items: enumSlice.map((q, i) => `${i + 1}. ${q.respuesta}`),
                    txt: 'IV. Enumeración:\n' + enumSlice.map((q, i) => `  ${i + 1}. ${q.respuesta}`).join('\n')
                });
                txtBlocks.push(`IV. ENUMERACIÓN (${secPts[3]}%)\n` + enumSlice.map((q, i) => `${i + 1}. ${q.consigna}`).join('\n'));

                // V. Términos Pareados (5 pares)
                blocks.push(`
                    <div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">V. TIPO TÉRMINOS PAREADOS (Valor: ${secPts[4]}%) — Escriba dentro del paréntesis la letra de la Columna B que corresponde a la Columna A.</div>
                    <table border="1" cellspacing="0" cellpadding="5" style="width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:8px;">
                        <thead><tr><th style="${thS}width:40%;">Columna A</th><th style="${thS}width:60%;">Columna B</th></tr></thead>
                        <tbody>
                            ${pool.parColA.map((a, i) => `
                                <tr>
                                    <td style="${tdS}"><strong>${a.num}.</strong> ( &nbsp;&nbsp;&nbsp;&nbsp; ) ${this._esc(a.term)}</td>
                                    <td style="${tdS}"><strong>${pool.parColB[i].letter})</strong> ${this._esc(pool.parColB[i].def)}</td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                `);
                claveSections.push({
                    title: 'V. Términos Pareados',
                    inline: pool.parClave.map(x => this._esc(x)).join(' &nbsp;·&nbsp; '),
                    txt: 'V. Términos Pareados: ' + pool.parClave.join(' · ')
                });
                txtBlocks.push(`V. TÉRMINOS PAREADOS (${secPts[4]}%)\n` + pool.parColA.map((a, i) => `${a.num}. (  ) ${a.term}   |   ${pool.parColB[i].letter}) ${pool.parColB[i].def}`).join('\n'));

                if (hasAp) {
                    blocks.push(`<div style="font-weight:800;color:#0b4fa3;margin:8px 0 4px;">VI. TIPO APLICACIÓN PRÁCTICA (Valor: ${secPts[5]}%) — Resuelva aplicando lo aprendido en clase.</div>` +
                        pool.ap.map((q, i) => `<div style="margin-bottom:9px;"><strong>${i + 1}. ${this._esc(q.consigna).replace(/\n/g, '<br>')}</strong><div style="border-bottom:1px solid #94a3b8;height:20px;"></div><div style="border-bottom:1px solid #94a3b8;height:20px;"></div></div>`).join(''));
                    claveSections.push({
                        title: 'VI. Aplicación Práctica',
                        items: pool.ap.map((q, i) => `${i + 1}. ${q.solucion_esperada || 'Respuesta libre guiada'}`),
                        txt: 'VI. Aplicación Práctica:\n' + pool.ap.map((q, i) => `  ${i + 1}. ${q.solucion_esperada || 'Respuesta libre guiada'}`).join('\n')
                    });
                    txtBlocks.push(`VI. APLICACIÓN PRÁCTICA (${secPts[5]}%)\n` + pool.ap.map((q, i) => `${i + 1}. ${q.consigna}`).join('\n'));
                }

                if (o.includeClave && claveSections.length) {
                    const claveHtmlBody = claveSections.map(sec => {
                        if (sec.inline) {
                            return `<div style="margin-top:5px;"><strong>${sec.title}:</strong> ${sec.inline}</div>`;
                        }
                        return `<div style="margin-top:6px;"><strong>${sec.title}:</strong><div style="padding-left:10px;margin-top:2px;">${sec.items.map(it => `<div style="margin-bottom:2px;">${this._esc(it)}</div>`).join('')}</div></div>`;
                    }).join('');
                    blocks.push(`<div style="margin-top:12px;padding:9px 11px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;font-size:10.5px;line-height:1.45;page-break-inside:avoid;"><div style="font-weight:800;color:#0b4fa3;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:4px;">CLAVE DOCENTE</div>${claveHtmlBody}</div>`);
                    txtBlocks.push('CLAVE DOCENTE:\n' + claveSections.map(s => s.txt).join('\n'));
                }
                bodyHtml = blocks.join('');
                plainTxt = `${titulo} — ${subtitulo} (Valor: ${totalPct}%)\n\n` + txtBlocks.join('\n\n');
            } else {
                // recuperacion
                titulo = String(o.recTipo || 'PLAN DE RECUPERACIÓN PEDAGÓGICA').toUpperCase();
                subtitulo = `Duración: ${o.recSemanas || 2} semana(s) · ${temaLimpio}`;
                valorTxt = 'Recuperación';
                bodyHtml = `
                    ${alignHtml}
                    <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:11px;">
                        <tbody>
                            <tr>
                                <td style="${tdS}width:28%;font-weight:800;background:#f8fafc;color:#0b4fa3;">Dirigido a</td>
                                <td style="${tdS}">Estudiantes en nivel de aprovechamiento Inicial (0–59%) o con estándares pendientes en <strong>${this._esc(temaLimpio)}</strong>.</td>
                            </tr>
                            <tr>
                                <td style="${tdS}font-weight:800;background:#f8fafc;color:#0b4fa3;">Estándar / Expectativa</td>
                                <td style="${tdS}">${this._esc(pool.estandares[0] || pool.expectativas[0] || m.estandar || temaLimpio)}</td>
                            </tr>
                            <tr>
                                <td style="${tdS}font-weight:800;background:#f8fafc;color:#0b4fa3;">Contenidos a reforzar</td>
                                <td style="${tdS}">${pool.conceptos.map(c => `• ${this._esc(c)}`).join('<br>')}</td>
                            </tr>
                            <tr>
                                <td style="${tdS}font-weight:800;background:#f8fafc;color:#0b4fa3;">Actividades guiadas (${o.recSemanas || 2} sem.)</td>
                                <td style="${tdS}">1. Repaso modelado en pizarra con ejemplos concretos del entorno.<br>2. Resolución acompañada de ejercicios graduados del Libro del Estudiante.<br>3. Tutoría entre pares y revisión formativa en el cuaderno.</td>
                            </tr>
                            <tr>
                                <td style="${tdS}font-weight:800;background:#f8fafc;color:#0b4fa3;">Re-evaluación</td>
                                <td style="${tdS}">Aplicación de prueba corta o lista de cotejo para verificar el logro del estándar (sin notas decimales, mínimo 1%).</td>
                            </tr>
                        </tbody>
                    </table>
                `;
                plainTxt = `${titulo} — ${subtitulo}\nEstándar: ${pool.estandares[0] || m.estandar || temaLimpio}\nContenidos: ${pool.conceptos.join('; ')}`;
            }

            const fullHtml = this._buildEvalDocShellHtml(titulo, subtitulo, bodyHtml, m, valorTxt);
            this.activeEvalDoc = {
                tipo,
                titulo: `${titulo} — ${temaLimpio}`,
                html: fullHtml,
                contenido: plainTxt
            };
            if (!silent) this.render();
        },

        copyEvalDoc: function () {
            if (!this.activeEvalDoc) return;
            if (navigator.clipboard) navigator.clipboard.writeText(`${this.activeEvalDoc.titulo}\n\n${this.activeEvalDoc.contenido}`).catch(() => {});
            if (window.UI && UI.toast) UI.toast('Instrumento copiado al portapapeles', 'success');
        },

        printEvalDoc: function () {
            if (!this.activeEvalDoc) return;
            const isOficio = this.evalPaperSize === 'oficio';
            const pageSize = isOficio ? 'legal portrait' : 'letter portrait';
            const docHtml = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${this._esc(this.activeEvalDoc.titulo)}</title><style>@page { size: ${pageSize}; margin: 12mm; } body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 14px; line-height: 1.45; } table { width: 100%; border-collapse: collapse; } tr { page-break-inside: avoid; }</style></head><body>${this.activeEvalDoc.html || `<div style="white-space:pre-line;">${this._esc(this.activeEvalDoc.contenido)}</div>`}</body></html>`;
            this._openInAppPdfPreview(this.activeEvalDoc.titulo || 'Evaluación HN', docHtml, {
                filename: ('Evaluacion_' + (this.activeEvalDoc.titulo || 'HN')).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) + '.pdf',
                orientation: 'portrait',
                format: isOficio ? 'legal' : 'letter'
            });
        },

        sendToPizarra: function () {
            if (!this.activePlan) return;
            const m = this.activePlan.meta || {};
            const dt = this.activePlan.data || {};
            const pp = dt.planPizarra || {};
            // 1. Guardar proyección estructurada completa para Modo Proyección en PizarraStudio
            try {
                const temaNatural = this._formatTemaNatural ? this._formatTemaNatural(m.tema || '') : (m.tema || '');
                localStorage.setItem('a360_pz_active_plan_v1', JSON.stringify({
                    id: this.activePlan.id || ('plan_' + Date.now()),
                    openProjection: true,
                    dayIdx: 0,
                    cardIdx: 0,
                    asignatura: m.asignatura || '',
                    grado: m.grado || '',
                    seccion: m.seccion || '',
                    parcial: m.parcial || '',
                    unidad: m.unidad || (m.unidadNum ? `Unidad ${m.unidadNum}` : ''),
                    fecha: m.fecha || '',
                    tema: temaNatural || m.leccionTitulo || m.tema || '',
                    libro: m.libro || '',
                    paginas: m.paginas || '',
                    estandar: m.estandar || '',
                    expectativa: dt.expectativa || m.expectativa || '',
                    ejeTransversal: dt.ejeTransversal || (m.eje ? { nombre: m.eje } : null),
                    contenidos: dt.contenidos || null,
                    indicadores: Array.isArray(dt.indicadores) ? dt.indicadores : [],
                    evaluacion: dt.evaluacion || null,
                    dias: Array.isArray(dt.dias) ? dt.dias : [],
                    planPizarra: pp,
                    capsulasTeoricas: m.capsulasTeoricas || null,
                    evaluacionJson: m.evaluacionJson || null
                }));
            } catch (_) {}
            // 2. Mantener también la hoja editable Plan Pizarra (HN) en PizarraStudio
            try {
                const key = 'a360_pizarra_pro_v1';
                const saved = JSON.parse(localStorage.getItem(key) || '{"pageIdx":0,"pages":[]}');
                if (!Array.isArray(saved.pages)) saved.pages = [];
                saved.pages.push({
                    bg: 'white',
                    template: 'plan_pizarra',
                    tplData: {
                        vals: {
                            pp_tema: pp.tema || this.activePlan.meta.tema || '',
                            pp_intro: pp.introduccion || '',
                            pp_des: pp.desarrollo || '',
                            pp_con: pp.conclusion || ''
                        }
                    },
                    strokes: [], texts: [], stickies: []
                });
                saved.pageIdx = saved.pages.length - 1;
                localStorage.setItem(key, JSON.stringify(saved));
            } catch (_) {}
            if (window.Router) Router.navigate('pizarra');
        },

        _buildExportHTML: function (forWord) {
            const m = this.activePlan.meta;
            const centroOficial = this._formatCentroOficial(m.centro || '');
            const direccionCentro = this._getCentroDireccion(m.centro || '');
            const gradoLargo = this._formatGradoLargo(m.grado || '');
            const isOficio = (this.paperSize || 'carta') === 'oficio';
            const cover = this.includeCover ? `
                <div style="page-break-after:always;text-align:center;padding:70px 30px;border:2px solid #0b4fa3;">
                    <h2 style="color:#0b4fa3;margin-bottom:6px;">SECRETARÍA DE EDUCACIÓN DE HONDURAS</h2>
                    <h3 style="margin:6px 0;">${this._esc(centroOficial)}</h3>
                    ${direccionCentro ? `<p style="margin:4px 0;color:#334155;">${this._esc(direccionCentro)}</p>` : ''}
                    <h1 style="margin:36px 0;color:#008ca8;">${m.modo === 'jornalizacion' ? 'JORNALIZACIÓN DIDÁCTICA' : 'PLAN DE CLASES'}</h1>
                    <p><strong>Asignatura:</strong> ${this._esc(m.asignatura)} · <strong>Grado:</strong> ${this._esc(gradoLargo || m.grado)}${m.seccion ? ` · Sección ${this._esc(m.seccion)}` : ''}</p>
                    <p><strong>Docente:</strong> ${this._esc(m.docente)} · <strong>Parcial:</strong> ${this._esc(m.parcial)} · <strong>Fecha:</strong> ${this._esc(m.fecha)}</p>
                </div>` : '';

            const bodyHtml = this._buildPlanDocumentBodyHtml(this.activePlan)
                .replace(/<div class="pl-page-break-vis"[^>]*>[\s\S]*?<\/div>/g, forWord
                    ? '<br clear="all" style="page-break-before:always;mso-break-type:section-break;">'
                    : '<div style="page-break-before:always;break-before:page;height:0;"></div>');
            const baseFont = this.docSize === 'corto' ? '10.5px' : '11.5px';
            const titleTxt = `Plan de Clases - ${this._esc(m.asignatura || 'Aula360')} - ${this._esc(gradoLargo || m.grado || '')}`;

            if (forWord) {
                const wordDim = isOficio ? '14in 8.5in' : '11in 8.5in';
                return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>${titleTxt}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>@page Section1 { size: ${wordDim}; mso-page-orientation: landscape; margin: 0.45in; } div.Section1 { page: Section1; } body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 0; line-height: 1.4; font-size: ${baseFont}; } table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #64748b; padding: 6px; vertical-align: top; } thead { display: table-header-group; } tr { page-break-inside: avoid; }</style></head><body><div class="Section1">${cover}${bodyHtml}</div></body></html>`;
            }

            const pdfPageSize = isOficio ? 'legal landscape' : 'letter landscape';
            return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${titleTxt}</title><style>@page { size: ${pdfPageSize}; margin: 10mm; } body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 12px; line-height: 1.4; font-size: ${baseFont}; } table { width: 100%; border-collapse: collapse; } thead { display: table-header-group; } tr { page-break-inside: avoid; } @media print { .pl-page-break-vis { display: none !important; } }</style></head><body>${cover}${bodyHtml}</body></html>`;
        },

        openExportModal: function (format) {
            const pSize = this.paperSize || 'carta';
            const isWord = format === 'word';
            const html = `
                <div style="display:grid;gap:12px;">
                    <div>
                        <div style="font-size:12px;font-weight:800;color:#334155;margin-bottom:6px;">Tamaño de hoja (Horizontal)</div>
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                            <button type="button" id="pl-exp-carta" onclick="Views.Planificacion.paperSize='carta';document.getElementById('pl-exp-carta').style.borderColor='#0b4fa3';document.getElementById('pl-exp-carta').style.background='#eff6ff';document.getElementById('pl-exp-oficio').style.borderColor='#cbd5e1';document.getElementById('pl-exp-oficio').style.background='#ffffff';" style="padding:10px;border-radius:12px;border:2px solid ${pSize === 'carta' ? '#0b4fa3' : '#cbd5e1'};background:${pSize === 'carta' ? '#eff6ff' : '#ffffff'};cursor:pointer;text-align:left;">
                                <div style="font-weight:800;font-size:13px;color:#0f172a;">Carta</div>
                                <div style="font-size:11px;color:#64748b;">8.5 × 11 pulgadas</div>
                            </button>
                            <button type="button" id="pl-exp-oficio" onclick="Views.Planificacion.paperSize='oficio';document.getElementById('pl-exp-oficio').style.borderColor='#0b4fa3';document.getElementById('pl-exp-oficio').style.background='#eff6ff';document.getElementById('pl-exp-carta').style.borderColor='#cbd5e1';document.getElementById('pl-exp-carta').style.background='#ffffff';" style="padding:10px;border-radius:12px;border:2px solid ${pSize === 'oficio' ? '#0b4fa3' : '#cbd5e1'};background:${pSize === 'oficio' ? '#eff6ff' : '#ffffff'};cursor:pointer;text-align:left;">
                                <div style="font-weight:800;font-size:13px;color:#0f172a;">Oficio</div>
                                <div style="font-size:11px;color:#64748b;">8.5 × 14 pulgadas</div>
                            </button>
                        </div>
                    </div>
                    <label style="display:flex;align-items:center;gap:8px;padding:9px 11px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;font-size:12.5px;font-weight:700;color:#334155;cursor:pointer;">
                        <input type="checkbox" ${this.includeCover ? 'checked' : ''} onchange="Views.Planificacion.includeCover=this.checked"> Incluir hoja de portada
                    </label>
                </div>
            `;
            const footer = `
                <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;width:100%;">
                    <button type="button" class="pl-btn-s" onclick="if(window.UI&&UI.closeModal)UI.closeModal()">Cancelar</button>
                    <button type="button" class="pl-btn-p" onclick="if(window.UI&&UI.closeModal)UI.closeModal(); Views.Planificacion.${isWord ? 'exportWord' : 'exportPrint'}()">${isWord ? 'Descargar Word (.doc)' : 'Abrir PDF / Imprimir'}</button>
                </div>
            `;
            if (window.UI && typeof UI.modal === 'function') {
                UI.modal(isWord ? 'Exportar a Word' : 'Exportar a PDF / Imprimir', html, footer, { dialog: true, maxWidth: '380px', bodyPadding: '14px' });
            } else {
                isWord ? this.exportWord() : this.exportPrint();
            }
        },

        closePdfPreviewModal: function () {
            const ov = document.getElementById('pl-pdf-preview-modal');
            if (ov) ov.remove();
            document.body.style.overflow = '';
            if (this._plPdfPopHandler) {
                window.removeEventListener('popstate', this._plPdfPopHandler);
                this._plPdfPopHandler = null;
            }
        },

        _triggerInAppPdfPrint: async function () {
            const meta = this._plPdfMeta || { filename: 'Plan_Aula360.pdf', orientation: 'landscape', format: 'letter' };
            const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
            if (isNative) {
                const btn = document.getElementById('pl-pdf-print-btn');
                const prevHtml = btn ? btn.innerHTML : '';
                if (btn) { btn.disabled = true; btn.innerHTML = '<span>Generando PDF...</span>'; }
                try {
                    if (window.Aula360Libs && typeof window.Aula360Libs.ensure === 'function') {
                        await window.Aula360Libs.ensure('html2pdf');
                    }
                    const iframe = document.getElementById('pl-print-frame');
                    const srcBody = iframe && iframe.contentDocument && iframe.contentDocument.body;
                    if (typeof window.html2pdf === 'function' && srcBody) {
                        const opt = {
                            margin: [8, 8, 8, 8],
                            filename: meta.filename,
                            image: { type: 'jpeg', quality: 0.94 },
                            html2canvas: { scale: 1.6, useCORS: true, backgroundColor: '#ffffff' },
                            jsPDF: { unit: 'mm', format: meta.format || 'letter', orientation: meta.orientation || 'landscape' }
                        };
                        const dataUri = await window.html2pdf().set(opt).from(srcBody).outputPdf('datauristring');
                        const base64 = dataUri.split(',')[1];
                        const fsPlugin = window.Capacitor?.Plugins?.Filesystem;
                        const sharePlugin = window.Capacitor?.Plugins?.Share;
                        if (fsPlugin && sharePlugin && base64) {
                            const saved = await fsPlugin.writeFile({ path: meta.filename, data: base64, directory: 'CACHE' });
                            await sharePlugin.share({ title: meta.title || 'Documento Aula 360 HN', text: 'Documento PDF listo para imprimir o compartir', url: saved.uri, dialogTitle: 'Imprimir o compartir PDF' });
                            return;
                        }
                    }
                } catch (err) {
                    console.error('[Planificacion PDF]', err);
                    if (window.UI) UI.toast('No se pudo generar el PDF: ' + (err.message || err), 'error');
                } finally {
                    if (btn) { btn.disabled = false; btn.innerHTML = prevHtml; }
                }
                return;
            }
            const iframe = document.getElementById('pl-print-frame');
            if (iframe && iframe.contentWindow) {
                try {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                    return;
                } catch (_) {}
            }
            window.print();
        },

        _openInAppPdfPreview: function (title, fullHtml, meta) {
            this.closePdfPreviewModal();
            this._plPdfMeta = Object.assign({ title }, meta || {});
            const ov = document.createElement('div');
            ov.id = 'pl-pdf-preview-modal';
            ov.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(15,23,42,0.62);backdrop-filter:blur(4px);display:flex;flex-direction:column;padding:10px;box-sizing:border-box;font-family:\'Outfit\',-apple-system,BlinkMacSystemFont,sans-serif;';
            ov.innerHTML = `
                <div style="width:100%;max-width:1060px;height:100%;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(15,23,42,0.32);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:#0b4fa3;color:#ffffff;flex-shrink:0;flex-wrap:wrap;">
                        <button type="button" onclick="Views.Planificacion.closePdfPreviewModal()" style="border:1px solid rgba(255,255,255,0.34);background:rgba(255,255,255,0.18);color:#ffffff;border-radius:9px;padding:7px 13px;font-size:12.5px;font-weight:800;cursor:pointer;">← Volver</button>
                        <div style="font-size:13px;font-weight:800;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:50%;">Vista previa PDF · ${this._esc(title || 'Planificación')}</div>
                        <button type="button" id="pl-pdf-print-btn" onclick="Views.Planificacion._triggerInAppPdfPrint()" style="border:none;background:#ffffff;color:#0b4fa3;border-radius:9px;padding:7px 14px;font-size:12.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(15,23,42,0.15);">
                            <i data-lucide="printer" style="width:15px;height:15px;"></i><span>Imprimir / PDF</span>
                        </button>
                    </div>
                    <div style="flex:1;min-height:0;background:#e2e8f0;padding:10px;box-sizing:border-box;">
                        <iframe id="pl-print-frame" style="width:100%;height:100%;border:none;border-radius:10px;background:#ffffff;box-shadow:0 4px 16px rgba(15,23,42,0.12);"></iframe>
                    </div>
                </div>
            `;
            ov.onclick = (e) => { if (e.target === ov) Views.Planificacion.closePdfPreviewModal(); };
            document.body.appendChild(ov);
            document.body.style.overflow = 'hidden';
            if (window.lucide) lucide.createIcons();

            const iframe = document.getElementById('pl-print-frame');
            const doc = iframe && iframe.contentWindow && iframe.contentWindow.document;
            if (doc) {
                doc.open();
                doc.write(fullHtml);
                doc.close();
            }

            try {
                history.pushState({ plPdfPreview: true }, '');
                this._plPdfPopHandler = () => { this.closePdfPreviewModal(); };
                window.addEventListener('popstate', this._plPdfPopHandler, { once: true });
            } catch (_) {}
        },

        exportPrint: function () {
            if (!this.activePlan) return;
            const isOficio = (this.paperSize || 'carta') === 'oficio';
            const asig = (this.activePlan.meta && this.activePlan.meta.asignatura) || 'Planificacion';
            this._openInAppPdfPreview(asig, this._buildExportHTML(false), {
                filename: ('Plan_' + asig).replace(/[^a-zA-Z0-9_-]/g, '_') + '.pdf',
                orientation: 'landscape',
                format: isOficio ? 'legal' : 'letter'
            });
        },

        exportWord: function () {
            const blob = new Blob(['\ufeff', this._buildExportHTML(true)], { type: 'application/vnd.ms-word;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `Plan_${(this.activePlan.meta.asignatura || 'Aula360').replace(/\s+/g, '_')}.doc`;
            a.click();
        },

        sharePlan: function () {
            const m = this.activePlan.meta, dt = this.activePlan.data;
            const d0 = (dt.dias && dt.dias[0]) || {};
            const txt = `PLAN DE CLASE — AULA 360 HN\n${m.asignatura} · ${m.grado}\nTema: ${m.tema}\nEstándar: ${m.estandar}\nInicio: ${d0.inicio || ''}\nDesarrollo: ${d0.desarrollo || ''}\nCierre: ${d0.cierre || ''}`;
            if (navigator.share) {
                navigator.share({ title: `Plan de Clase · ${m.asignatura}`, text: txt }).catch(() => {});
            } else if (navigator.clipboard) {
                navigator.clipboard.writeText(txt).then(() => {
                    if (window.UI && UI.toast) UI.toast('Resumen del plan copiado para compartir', 'success');
                }).catch(() => this.shareWhatsApp());
            } else {
                this.shareWhatsApp();
            }
        },

        shareWhatsApp: function () {
            const m = this.activePlan.meta, dt = this.activePlan.data;
            const txt = `*PLAN DE CLASE — AULA 360 HN*\n*${m.asignatura} · ${m.grado}*\n*Tema:* ${m.tema}\n*Estándar:* ${m.estandar}\n*Inicio:* ${dt.dias[0].inicio}\n*Desarrollo:* ${dt.dias[0].desarrollo}\n*Cierre:* ${dt.dias[0].cierre}\n*Evaluación SACE:* ${dt.evaluacion.sumativa}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
