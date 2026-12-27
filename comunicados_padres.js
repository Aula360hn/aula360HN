/**
 * comunicados_padres.js — Módulo "Comunicados" (Aula 360 HN)
 * Flujo guiado en 3 pasos:
 *   1. Categoría de comunicado (6 grandes áreas escolares)
 *   2. Tipo de documento específico (individual o grupal)
 *   3. Formulario dinámico adaptado al documento (con vinculación real a Conducta y Asistencia,
 *      concordancia de género desde matrícula, encabezado oficial sin abreviaturas + logo,
 *      firma de Maestro Guía, talonario de firma en autorizaciones/actas e Historial homologado).
 */
(function () {
    const STORAGE_COM = 'a360_comunicados_padres_v1';
    const STORAGE_LOGOS = 'a360_centro_logos_v1';
    const PROXY_URL_KEY = 'a360_gemini_proxy_url';

    window.Views = window.Views || {};
    Views.ComunicadosPadres = {
        viewMode: 'create', // 'create' | 'history'
        step: 'categories', // 'categories' | 'form'
        selectedCategory: null,
        result: null,
        form: null,
        histQuery: '',
        _recognition: null,
        _isDictating: false,

        CATEGORIES: [
            {
                id: 'reuniones',
                title: 'Convocatorias y reuniones',
                desc: 'Juntas generales, citatorios individuales, entrega de notas y actas',
                accent: '#0b4fa3',
                bg: '#eff6ff',
                border: '#bfdbfe',
                docs: [
                    { id: 'reunion', label: 'Junta general de padres de familia', scope: 'grupal', needsLogistics: true },
                    { id: 'citatorio', label: 'Citatorio a reunión individual', scope: 'individual', needsLogistics: true },
                    { id: 'entrega_notas', label: 'Notificación de entrega de boletines y notas', scope: 'grupal', needsLogistics: true },
                    { id: 'acta_reunion', label: 'Acta o minuta de reunión de padres', scope: 'grupal', needsLogistics: true, hasSignatureSlip: true }
                ]
            },
            {
                id: 'conducta',
                title: 'Conducta, convivencia y bienestar',
                desc: 'Reportes de conducta, felicitaciones al mérito e incidentes escolares',
                accent: '#0f766e',
                bg: '#f0fdfa',
                border: '#99f6e4',
                docs: [
                    { id: 'conducta', label: 'Reporte de conducta y convivencia', scope: 'individual', usesConduct: true, allowCita: true },
                    { id: 'felicitacion', label: 'Felicitación y reconocimiento al mérito', scope: 'individual', usesConduct: true },
                    { id: 'incidente_salud', label: 'Reporte de incidente, accidente o malestar escolar', scope: 'individual', needsTime: true }
                ]
            },
            {
                id: 'academico',
                title: 'Seguimiento académico y asistencia',
                desc: 'Alertas de riesgo académico, ausentismo, progreso y calendario de exámenes',
                accent: '#b45309',
                bg: '#fffbeb',
                border: '#fde68a',
                docs: [
                    { id: 'riesgo_academico', label: 'Alerta de riesgo académico y plan de apoyo', scope: 'individual', allowCita: true },
                    { id: 'ausentismo', label: 'Alerta de ausentismo o tardanzas', scope: 'individual', usesAttendance: true, allowCita: true },
                    { id: 'visita_domiciliaria', label: 'Ficha / Acta de Visita Domiciliaria', scope: 'individual', usesAttendance: true, needsLogistics: true, hasSignatureSlip: true },
                    { id: 'progreso', label: 'Informe de progreso académico', scope: 'individual', allowCita: true },
                    { id: 'evaluaciones', label: 'Planificación de evaluaciones y exámenes', scope: 'grupal', needsDate: true }
                ]
            },
            {
                id: 'autorizaciones',
                title: 'Permisos y autorizaciones',
                desc: 'Salidas pedagógicas, excursiones, deportes y uso de imagen institucional',
                accent: '#6d28d9',
                bg: '#f5f3ff',
                border: '#ddd6fe',
                docs: [
                    { id: 'autorizacion', label: 'Permiso para salida escolar, excursión o evento', scope: 'mixto', needsLogistics: true, hasSignatureSlip: true },
                    { id: 'uso_imagen', label: 'Autorización de uso de imagen y fotografías', scope: 'mixto', hasSignatureSlip: true }
                ]
            },
            {
                id: 'avisos',
                title: 'Avisos generales y logística',
                desc: 'Suspensiones de clases, salidas tempranas, materiales y circulares',
                accent: '#0369a1',
                bg: '#f0f9ff',
                border: '#bae6fd',
                docs: [
                    { id: 'suspension', label: 'Aviso de suspensión de clases', scope: 'grupal', needsDate: true, needsReturnDate: true },
                    { id: 'salida_temprana', label: 'Aviso de salida temprana o cambio de horario', scope: 'grupal', needsDate: true, needsTime: true },
                    { id: 'materiales', label: 'Solicitud de útiles y materiales escolares', scope: 'grupal', needsDate: true },
                    { id: 'aviso', label: 'Circular informativa general o evento cívico', scope: 'grupal', needsDate: true }
                ]
            },
            {
                id: 'institucional',
                title: 'Inicio de año e institucional',
                desc: 'Carta de bienvenida, reglamento del aula y comunicado libre',
                accent: '#334155',
                bg: '#f8fafc',
                border: '#cbd5e1',
                docs: [
                    { id: 'bienvenida', label: 'Carta de bienvenida al ciclo escolar', scope: 'grupal' },
                    { id: 'reglamento', label: 'Reglamento del aula y normas de convivencia', scope: 'grupal' },
                    { id: 'otro', label: 'Comunicado personalizado / libre', scope: 'mixto', allowCita: true }
                ]
            }
        ],

        _findDocMeta: function (docId) {
            for (let i = 0; i < this.CATEGORIES.length; i++) {
                const cat = this.CATEGORIES[i];
                const d = cat.docs.find(x => x.id === docId);
                if (d) return { cat, doc: d };
            }
            return { cat: this.CATEGORIES[0], doc: this.CATEGORIES[0].docs[0] };
        },

        _expandCentroNombre: function (raw) {
            let s = String(raw || '').trim();
            if (!s) return 'Centro Educativo';
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*M\.?\s*N\.?\s*G\.?(?=\s|$|,)/gi, '$1Centro de Educación Media No Gubernamental');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*N\.?\s*G\.?(?=\s|$|,)/gi, '$1Centro de Educación No Gubernamental');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*B\.?\s*G\.?(?=\s|$|,)/gi, '$1Centro de Educación Básica Gubernamental');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*M\.?\s*G\.?(?=\s|$|,)/gi, '$1Centro de Educación Media Gubernamental');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*B\.?(?=\s|$|,)/gi, '$1Centro de Educación Básica');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*M\.?(?=\s|$|,)/gi, '$1Centro de Educación Media');
            s = s.replace(/(^|\s)C\.?\s*E\.?\s*P\.?(?=\s|$|,)/gi, '$1Centro de Educación Prebásica');
            s = s.replace(/(^|\s)I\.?\s*T\.?\s*C\.?(?=\s|$|,)/gi, '$1Instituto Técnico Comunitario');
            s = s.replace(/(^|\s)INST\.?(?=\s|$|,)/gi, '$1Instituto');
            s = s.replace(/(^|\s)ESC\.?(?=\s|$|,)/gi, '$1Escuela');
            return s.replace(/\s{2,}/g, ' ').trim();
        },

        _getLogoMap: function () {
            try { return JSON.parse(localStorage.getItem(STORAGE_LOGOS) || '{}') || {}; }
            catch (_) { return {}; }
        },

        _saveLogoMap: function (map) {
            try { localStorage.setItem(STORAGE_LOGOS, JSON.stringify(map || {})); } catch (_) {}
        },

        _getCentroLogo: function (centroNombre) {
            const key = String(centroNombre || '').trim().toLowerCase();
            const map = this._getLogoMap();
            if (key && map[key]) return map[key];
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const sd = (st && st.data) ? st.data : {};
            const centros = Array.isArray(sd.centrosEducativos) ? sd.centrosEducativos : [];
            const match = centros.find(x => x && typeof x === 'object' && String(x.nombre || '').trim().toLowerCase() === key);
            if (match && (match.logo || match.escudo || match.logoDataUrl)) return match.logo || match.escudo || match.logoDataUrl;
            const cfg = sd.configAcademica || sd.config || {};
            if (cfg.logoCentro || cfg.logo) return cfg.logoCentro || cfg.logo;
            return '';
        },

        uploadCentroLogo: function (inputEl) {
            const file = inputEl && inputEl.files && inputEl.files[0];
            if (!file) return;
            const f = this._ensureForm();
            const key = String(f.centro || 'default').trim().toLowerCase();
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    try {
                        const maxSide = 220;
                        let w = img.width, h = img.height;
                        if (w > maxSide || h > maxSide) {
                            const ratio = Math.min(maxSide / w, maxSide / h);
                            w = Math.round(w * ratio);
                            h = Math.round(h * ratio);
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        const dataUrl = canvas.toDataURL('image/png');
                        const map = this._getLogoMap();
                        map[key] = dataUrl;
                        this._saveLogoMap(map);
                        if (window.UI && UI.toast) UI.toast('Logo institucional guardado', 'success');
                        this.render();
                    } catch (_) {
                        const map = this._getLogoMap();
                        map[key] = ev.target.result;
                        this._saveLogoMap(map);
                        this.render();
                    }
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        },

        removeCentroLogo: function () {
            const f = this._ensureForm();
            const key = String(f.centro || 'default').trim().toLowerCase();
            const map = this._getLogoMap();
            delete map[key];
            this._saveLogoMap(map);
            if (window.UI && UI.toast) UI.toast('Logo removido', 'info');
            this.render();
        },

        _getCentroOptions: function () {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const sd = (st && st.data) ? st.data : {};
            const seen = new Map();
            const add = (nm) => {
                const s = String(nm || '').trim();
                if (!s) return;
                const k = s.toLowerCase();
                if (!seen.has(k)) seen.set(k, s);
            };
            if (Array.isArray(sd.centrosEducativos)) {
                sd.centrosEducativos.forEach(x => add(typeof x === 'string' ? x : (x && x.nombre)));
            }
            if (Array.isArray(sd.cursos)) {
                sd.cursos.forEach(c => add(c && c.centroEducativo));
            }
            const cfg = sd.configAcademica || sd.config || {};
            add(cfg.centroEducativo);
            return Array.from(seen.values());
        },

        _getGradeOptions: function (centroFilter) {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const cursos = (st && st.data && Array.isArray(st.data.cursos)) ? st.data.cursos : [];
            const cf = String(centroFilter || '').trim().toLowerCase();
            const seen = new Map();
            cursos.forEach(c => {
                if (!c) return;
                const cCentro = String(c.centroEducativo || '').trim();
                if (cf && cCentro && cCentro.toLowerCase() !== cf) return;
                const g = String(c.grado || c.nombre || '').trim();
                const sec = String(c.seccion || '').trim();
                if (!g) return;
                const label = sec ? `${g} · Sec. ${sec}` : g;
                const key = label.toLowerCase();
                if (!seen.has(key)) {
                    seen.set(key, { key: label, label, grado: g, seccion: sec, courseIds: [c.id], centro: cCentro });
                } else {
                    const entry = seen.get(key);
                    if (c.id && !entry.courseIds.includes(c.id)) entry.courseIds.push(c.id);
                }
            });
            return Array.from(seen.values());
        },

        _getStudentsForSelection: function (f) {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            if (!st) return [];
            const gradeOpts = this._getGradeOptions(f.centro);
            const selectedOpt = gradeOpts.find(o => o.key === f.grado) || null;
            let courseIds = [];
            if (selectedOpt) {
                courseIds = selectedOpt.courseIds;
            } else {
                const activeCourse = (typeof st.getActiveCourse === 'function') ? st.getActiveCourse() : null;
                if (activeCourse) {
                    const cf = String(f.centro || '').trim().toLowerCase();
                    if (!cf || !activeCourse.centroEducativo || String(activeCourse.centroEducativo).trim().toLowerCase() === cf) {
                        courseIds = [activeCourse.id];
                    }
                }
            }
            if (!courseIds.length) return [];

            const raw = [];
            courseIds.forEach(cid => {
                if (typeof st.getStudentsByCourse === 'function') {
                    const list = st.getStudentsByCourse(cid) || [];
                    list.forEach(s => raw.push({ ...s, _courseId: cid }));
                }
            });
            if (!raw.length && st.data && Array.isArray(st.data.estudiantes)) {
                st.data.estudiantes
                    .filter(s => courseIds.includes(s.cursoId))
                    .forEach(s => raw.push({ ...s, _courseId: s.cursoId }));
            }

            const byName = new Map();
            raw.forEach(s => {
                if (!s || s.estadoMatricula === 'Traslado') return;
                const nm = String(s.nombreCompleto || s.nombre || '').trim();
                if (!nm) return;
                const k = nm.toLowerCase();
                if (!byName.has(k)) {
                    byName.set(k, {
                        nombre: nm,
                        genero: String(s.genero || s.sexo || '').trim().toUpperCase(),
                        studentIds: [s.id],
                        courseIds: [s._courseId || s.cursoId]
                    });
                } else {
                    const e = byName.get(k);
                    if (!e.genero && (s.genero || s.sexo)) e.genero = String(s.genero || s.sexo).trim().toUpperCase();
                    if (s.id && !e.studentIds.includes(s.id)) e.studentIds.push(s.id);
                    const cid = s._courseId || s.cursoId;
                    if (cid && !e.courseIds.includes(cid)) e.courseIds.push(cid);
                }
            });
            return Array.from(byName.values()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        },

        _getStudentConductRecords: function (f, studentEntry) {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            if (!st || !studentEntry || typeof st.getConductRecords !== 'function') return [];
            const allRecs = st.getConductRecords() || [];
            const sIds = new Set(studentEntry.studentIds || []);
            const cIds = new Set(studentEntry.courseIds || []);
            const isPos = f.tipo === 'felicitacion';
            const types = (typeof st.getConductTypes === 'function') ? st.getConductTypes() : { positivas: [], incidencias: [] };
            const typeNameMap = new Map();
            (types.positivas || []).forEach(t => typeNameMap.set(t.id, { nombre: t.nombre, categoria: 'positiva' }));
            (types.incidencias || []).forEach(t => typeNameMap.set(t.id, { nombre: t.nombre, categoria: t.categoria || 'leve' }));

            return allRecs
                .filter(r => r && sIds.has(r.estudianteId) && (!cIds.size || !r.cursoId || cIds.has(r.cursoId)))
                .filter(r => isPos ? r.tipo === 'positiva' : r.tipo !== 'positiva')
                .map(r => {
                    const meta = typeNameMap.get(r.tipoId) || {};
                    const nivel = r.tipo === 'muy_grave' ? 'Muy grave' : (r.tipo === 'grave' ? 'Grave' : (r.tipo === 'leve' ? 'Leve' : 'Mérito'));
                    return {
                        id: r.id || (r.fecha + '_' + (r.tipoId || r.nombre || '')),
                        fecha: r.fecha || '',
                        nombre: r.nombre || r.tipoNombre || meta.nombre || (isPos ? 'Reconocimiento positivo' : 'Incidencia registrada'),
                        nivel,
                        observacion: String(r.observacion || r.comentario || r.nota || '').trim()
                    };
                })
                .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
        },

        _getStudentAttendanceSummary: function (studentEntry) {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            if (!st || !studentEntry) return { ausencias: 0, tardanzas: 0, fechasAusencia: [] };
            const allAtt = (typeof st.get === 'function' ? st.get('asistencia') : (st.data && st.data.asistencia)) || [];
            const sIds = new Set(studentEntry.studentIds || []);
            const cIds = new Set(studentEntry.courseIds || []);
            const seenAus = new Set();
            const seenTar = new Set();
            allAtt.forEach(a => {
                if (!a || !sIds.has(a.estudianteId)) return;
                if (cIds.size && a.cursoId && !cIds.has(a.cursoId)) return;
                const est = String(a.estado || '').toUpperCase();
                if (est === 'A' || est === 'I' || est === 'F') seenAus.add(a.fecha || a.id);
                else if (est === 'T') seenTar.add(a.fecha || a.id);
            });
            return {
                ausencias: seenAus.size,
                tardanzas: seenTar.size,
                fechasAusencia: Array.from(seenAus).sort().slice(-5)
            };
        },

        _getLugarPresets: function (gradoLabel) {
            const aulaLabel = gradoLabel ? `Aula de ${gradoLabel}` : 'Aula de clases';
            return [
                { id: 'instalaciones', label: 'Instalaciones del Centro Educativo' },
                { id: 'salon', label: 'Salón de reuniones del Centro Educativo' },
                { id: 'aula', label: aulaLabel },
                { id: 'orientacion', label: 'Departamento de Orientación' },
                { id: 'consejeria', label: 'Departamento de Consejería' },
                { id: 'direccion', label: 'Dirección del Centro Educativo' },
                { id: 'secretaria', label: 'Secretaría' },
                { id: 'otro', label: 'Otro lugar...' }
            ];
        },

        _getCentroMeta: function (centroNombre) {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const sd = (st && st.data) ? st.data : {};
            const cfg = sd.configAcademica || sd.config || {};
            const pd = sd.perfilDocente || {};
            const centros = Array.isArray(sd.centrosEducativos) ? sd.centrosEducativos : [];
            const target = String(centroNombre || '').trim().toLowerCase();
            let match = null;
            if (target) {
                match = centros.find(x => x && typeof x === 'object' && String(x.nombre || '').trim().toLowerCase() === target);
            }
            if (!match && centros.length && typeof centros[0] === 'object') match = centros[0];
            const rawNombre = (match && match.nombre) || centroNombre || cfg.centroEducativo || 'Centro Educativo';
            const nombreCompleto = this._expandCentroNombre(rawNombre);
            const dirParts = [];
            const dirDirect = (match && (match.direccion || match.ubicacion || match.colonia || match.barrio)) || cfg.direccion || pd.direccion || '';
            const muni = (match && (match.municipio || match.ciudad)) || cfg.municipio || pd.municipio || '';
            const depto = (match && match.departamento) || cfg.departamento || pd.departamento || '';
            if (dirDirect) dirParts.push(String(dirDirect).trim());
            if (muni && !dirParts.join(' ').toLowerCase().includes(String(muni).trim().toLowerCase())) dirParts.push(String(muni).trim());
            if (depto && !dirParts.join(' ').toLowerCase().includes(String(depto).trim().toLowerCase())) dirParts.push(String(depto).trim());
            return {
                rawNombre: String(rawNombre || 'Centro Educativo').trim(),
                nombre: nombreCompleto,
                direccion: dirParts.filter(Boolean).join(', '),
                logo: this._getCentroLogo(rawNombre)
            };
        },

        _resolveLugarText: function (f) {
            if (!f) return 'Instalaciones del Centro Educativo';
            if (f.lugarTipo === 'otro') return (f.lugarCustom || '').trim();
            const presets = this._getLugarPresets(f.grado);
            const found = presets.find(p => p.id === f.lugarTipo);
            return found ? found.label : (f.lugar || 'Instalaciones del Centro Educativo');
        },

        _ensureForm: function () {
            if (this.form) return this.form;
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const c = (st && st.getActiveCourse) ? st.getActiveCourse() : null;
            const sd = (st && st.data) ? st.data : {};
            const cfg = sd.configAcademica || sd.config || {};
            const pd = sd.perfilDocente || {};
            const docente = pd.nombre || cfg.docente || cfg.nombreDocente || (window.AuthService && AuthService.getCurrentUser && (AuthService.getCurrentUser() || {}).name) || 'Docente';
            const centroOpts = this._getCentroOptions();
            const defaultCentro = (centroOpts.length === 1) ? centroOpts[0] : ((c && c.centroEducativo) || '');
            this.form = {
                tipo: 'reunion',
                tono: 'Formal',
                idioma: 'Español',
                detalle: '',
                fecha: '',
                fechaReanudacion: '',
                hora: '',
                lugarTipo: 'instalaciones',
                lugarCustom: '',
                lugar: 'Instalaciones del Centro Educativo',
                centro: defaultCentro,
                grado: '',
                estudiante: '',
                incluirCita: false,
                selectedConductIds: [],
                extraConductLabels: [],
                docente
            };
            return this.form;
        },

        _loadHistory: function () {
            try { return JSON.parse(localStorage.getItem(STORAGE_COM) || '[]') || []; }
            catch (_) { return []; }
        },

        _saveHistory: function (list) {
            try { localStorage.setItem(STORAGE_COM, JSON.stringify(list.slice(0, 50))); } catch (_) {}
        },

        _injectStyles: function () {
            let st = document.getElementById('a360-com-css');
            if (!st) {
                st = document.createElement('style');
                st.id = 'a360-com-css';
                document.head.appendChild(st);
            }
            st.textContent = `
                .cm-wrap { max-width: 800px; margin: 0 auto; padding: 4px 4px 88px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; }
                .cm-top-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 4px; margin-bottom: 10px; box-shadow: 0 1px 4px rgba(15,23,42,0.03); }
                .cm-top-tab { height: 34px; border: none; border-radius: 9px; background: transparent; color: #475569; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: all 0.15s ease; }
                .cm-top-tab.active { background: #0b4fa3; color: #ffffff; font-weight: 800; }
                .cm-hero { display: none; }
                .cm-cat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 11px; margin-bottom: 14px; }
                .cm-cat-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 15px 16px; text-align: left; cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s, transform 0.12s; display: flex; flex-direction: column; gap: 6px; }
                .cm-cat-card:hover { border-color: #93c5fd; box-shadow: 0 6px 18px rgba(15,23,42,0.06); transform: translateY(-1px); }
                .cm-cat-badge { display: inline-flex; align-items: center; font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 999px; width: fit-content; }
                .cm-cat-title { font-size: 15px; font-weight: 800; color: #0f172a; line-height: 1.25; }
                .cm-cat-desc { font-size: 12.5px; color: #64748b; line-height: 1.4; }
                .cm-crumb { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
                .cm-back-btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 700; cursor: pointer; }
                .cm-back-btn:hover { background: #f8fafc; border-color: #94a3b8; }
                .cm-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 16px; margin-bottom: 14px; box-shadow: 0 2px 12px rgba(15,23,42,0.04); }
                .cm-sec-lbl { display: block; font-size: 13px; font-weight: 700; color: #334155; margin-bottom: 7px; }
                .cm-inp, .cm-sel, .cm-ta { width: 100%; box-sizing: border-box; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px 12px; font-size: 13.5px; color: #0f172a; font-family: inherit; outline: none; transition: border-color 0.15s, background 0.15s; }
                .cm-inp:focus, .cm-sel:focus, .cm-ta:focus { border-color: #0b4fa3; background: #ffffff; box-shadow: 0 0 0 3px rgba(11,79,163,0.08); }
                .cm-doc-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin-bottom: 14px; }
                .cm-doc-btn { border: 1px solid #cbd5e1; background: #f8fafc; color: #1e293b; border-radius: 12px; padding: 10px 12px; text-align: left; cursor: pointer; transition: all 0.15s ease; display: flex; flex-direction: column; gap: 3px; }
                .cm-doc-btn:hover { border-color: #93c5fd; background: #f0f9ff; }
                .cm-doc-btn.active { background: #0b4fa3; border-color: #0b4fa3; color: #ffffff; box-shadow: 0 4px 10px rgba(11,79,163,0.18); }
                .cm-doc-scope { font-size: 11px; font-weight: 600; opacity: 0.78; }
                .cm-chips { display: flex; flex-wrap: wrap; gap: 8px; }
                .cm-chip { border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; border-radius: 999px; padding: 7px 16px; font-size: 13px; font-weight: 600; cursor: pointer; }
                .cm-chip.active { background: #008ca8; border-color: #008ca8; color: #ffffff; font-weight: 700; }
                .cm-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
                .cm-divider { height: 1px; background: #f1f5f9; margin: 14px 0; }
                .cm-cond-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 12px; margin-bottom: 12px; }
                .cm-cond-item { display: flex; align-items: flex-start; gap: 8px; padding: 7px 8px; border-radius: 10px; background: #ffffff; border: 1px solid #e2e8f0; margin-bottom: 6px; font-size: 12.5px; cursor: pointer; }
                .cm-cond-item:last-child { margin-bottom: 0; }
                .cm-lvl-pill { font-size: 11px; font-weight: 700; padding: 1px 8px; border-radius: 999px; white-space: nowrap; }
                .cm-lvl-Leve { background: #fef3c7; color: #b45309; }
                .cm-lvl-Grave { background: #ffedd5; color: #c2410c; }
                .cm-lvl-Muy { background: #fee2e2; color: #b91c1c; }
                .cm-lvl-Merito { background: #dcfce7; color: #15803d; }
                .cm-logo-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 12px; margin-bottom: 14px; flex-wrap: wrap; }
                .cm-logo-thumb { width: 38px; height: 38px; border-radius: 10px; object-fit: contain; background: #ffffff; border: 1px solid #e2e8f0; padding: 2px; }
                .cm-gen-btn { width: 100%; background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%); color: #ffffff; border: none; border-radius: 14px; padding: 13px 16px; font-size: 14.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 6px 16px rgba(11,79,163,0.2); }
                .cm-gen-btn:disabled { opacity: 0.65; cursor: wait; }
                .cm-result-card { background: #ffffff; border: 1px solid #bae6fd; border-radius: 18px; padding: 16px; margin-bottom: 14px; box-shadow: 0 4px 16px rgba(11,79,163,0.06); }
                .cm-result-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
                .cm-result-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: #0b4fa3; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 999px; padding: 4px 12px; }
                .cm-icon-bar { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                .cm-ibtn { width: 38px; height: 38px; border-radius: 11px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
                .cm-ibtn.wa { background: #16a34a; border-color: #16a34a; color: #ffffff; }
                .cm-ibtn.cp { background: #eff6ff; border-color: #bfdbfe; color: #0b4fa3; }
                .cm-ibtn.pr { background: #f8fafc; border-color: #cbd5e1; color: #334155; }
                .cm-ibtn.del { background: #fef2f2; border-color: #fecaca; color: #dc2626; }
                .cm-mic-btn { display: inline-flex; align-items: center; gap: 5px; border: 1px solid #bfdbfe; background: #eff6ff; color: #0b4fa3; border-radius: 999px; padding: 4px 10px; font-size: 11.5px; font-weight: 700; cursor: pointer; transition: all 0.15s ease; }
                .cm-mic-btn:hover { background: #dbeafe; }
                .cm-mic-btn.recording { background: #dc2626; border-color: #dc2626; color: #ffffff; animation: cmMicPulse 1.2s infinite; }
                @keyframes cmMicPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0.45); } 50% { box-shadow: 0 0 0 6px rgba(220,38,38,0); } }
                .cm-hist-bar { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
                .cm-hist-search-wrap { flex: 1; position: relative; display: flex; align-items: center; }
                .cm-hist-search-inp { width: 100%; box-sizing: border-box; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 11px; padding: 8px 40px 8px 12px; font-size: 13px; color: #0f172a; font-family: inherit; outline: none; }
                .cm-hist-search-btn { position: absolute; right: 4px; width: 30px; height: 30px; min-width: 30px; min-height: 30px; flex-shrink: 0; border-radius: 8px; border: none; background: #eff6ff; color: #0b4fa3; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
                .cm-hist-empty { background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 16px; padding: 30px 18px; text-align: center; color: #64748b; display: flex; flex-direction: column; align-items: center; }
                .cm-hist-empty-ico { width: 56px !important; height: 56px !important; min-width: 56px !important; min-height: 56px !important; max-width: 56px !important; max-height: 56px !important; aspect-ratio: 1 / 1 !important; flex: 0 0 56px !important; border-radius: 50% !important; background: #eff6ff; color: #0b4fa3; display: inline-flex; align-items: center; justify-content: center; margin: 0 auto 12px; box-sizing: border-box; }
                .cm-hist-item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 13px; padding: 11px 13px; margin-bottom: 8px; box-shadow: 0 1px 4px rgba(15,23,42,0.03); }
                .cm-hist-title { font-weight: 800; font-size: 13.5px; color: #0f172a; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
                .cm-hist-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 4px; font-size: 11px; color: #64748b; }
                .cm-meta-pill { background: #f1f5f9; color: #475569; border-radius: 6px; padding: 1px 7px; font-size: 10.5px; font-weight: 700; }
                .cm-hist-preview { font-size: 12px; color: #475569; line-height: 1.4; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: 7px 0 9px; }
                .cm-hist-actions { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding-top: 8px; border-top: 1px solid #f1f5f9; }
                .cm-hist-act-group { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
                .cm-hist-btn { height: 29px; padding: 0 9px; border-radius: 8px; font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; }
                .cm-hist-btn.cp { background: #eff6ff; border-color: #bfdbfe; color: #0b4fa3; }
                .cm-hist-btn.wa { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }
                .cm-hist-btn.pr { background: #f8fafc; border-color: #cbd5e1; color: #334155; }
                .cm-hist-btn.del { width: 29px; padding: 0; justify-content: center; background: #fef2f2; border-color: #fecaca; color: #dc2626; }
                .cm-clip-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; background: #eff6ff; border: 1px solid #bfdbfe; color: #0b4fa3; font-size: 11.5px; font-weight: 800; white-space: nowrap; flex-shrink: 0; }
                .cm-hist-student { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 800; color: #0b4fa3; margin-top: 3px; }
                .cm-hist-subitem { padding: 9px 10px; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; margin-top: 8px; }
            `;
        },

        render: function (container) {
            this._injectStyles();
            this._ensureForm();
            const c = container || document.getElementById('content');
            if (!c) return;
            const hist = this._loadHistory();

            const isHist = this.viewMode === 'history';
            const header = `
                <div class="cm-top-tabs">
                    <button type="button" class="cm-top-tab ${!isHist ? 'active' : ''}" onclick="Views.ComunicadosPadres.viewMode='create'; Views.ComunicadosPadres.render();">
                        <i data-lucide="plus" style="width:14px;height:14px;"></i>
                        <span>Nuevo</span>
                    </button>
                    <button type="button" class="cm-top-tab ${isHist ? 'active' : ''}" onclick="Views.ComunicadosPadres.viewMode='history'; Views.ComunicadosPadres.render();">
                        <i data-lucide="history" style="width:14px;height:14px;"></i>
                        <span>Historial (${hist.length})</span>
                    </button>
                </div>
            `;

            const body = this.viewMode === 'history'
                ? this._renderHistory(hist)
                : (this.step === 'categories' ? this._renderCategoryPicker() : this._renderCreator());
            c.innerHTML = `<div class="cm-wrap">${header}${body}</div>`;
            if (window.lucide && typeof lucide.createIcons === 'function') {
                try { lucide.createIcons({ attrs: {}, nameAttr: 'data-lucide', root: c }); } catch (_) { lucide.createIcons(); }
            }
        },

        _renderCategoryPicker: function () {
            return `
                <div style="font-size:13.5px;font-weight:700;color:#334155;margin:2px 2px 10px;">
                    Selecciona la categoría de comunicado
                </div>
                <div class="cm-cat-grid">
                    ${this.CATEGORIES.map(cat => `
                        <button type="button" class="cm-cat-card" onclick="Views.ComunicadosPadres.selectCategory('${cat.id}')">
                            <span class="cm-cat-badge" style="background:${cat.bg};color:${cat.accent};border:1px solid ${cat.border};">
                                ${cat.docs.length} formatos
                            </span>
                            <div class="cm-cat-title">${this._esc(cat.title)}</div>
                            <div class="cm-cat-desc">${this._esc(cat.desc)}</div>
                        </button>
                    `).join('')}
                </div>
            `;
        },

        selectCategory: function (catId) {
            const cat = this.CATEGORIES.find(c => c.id === catId) || this.CATEGORIES[0];
            this.selectedCategory = cat.id;
            const f = this._ensureForm();
            if (!cat.docs.some(d => d.id === f.tipo)) {
                f.tipo = cat.docs[0].id;
            }
            f.incluirCita = false;
            f.extraConductLabels = [];
            this._syncSelectedConductForStudent();
            this.step = 'form';
            this.render();
        },

        backToCategories: function () {
            this.step = 'categories';
            this.render();
        },

        _renderCreator: function () {
            const f = this.form;
            const { cat, doc } = this._findDocMeta(f.tipo);
            this.selectedCategory = cat.id;

            const centroOpts = this._getCentroOptions();
            const gradeOpts = this._getGradeOptions(f.centro);
            const selectedOpt = gradeOpts.find(o => o.key === f.grado) || null;
            const studentList = this._getStudentsForSelection(f);
            const selectedStudent = studentList.find(s => s.nombre === f.estudiante) || null;
            const lugarPresets = this._getLugarPresets(f.grado);
            const centroMeta = this._getCentroMeta(f.centro);

            const showStudentField = doc.scope === 'individual' || doc.scope === 'mixto';
            const showLogistics = Boolean(doc.needsLogistics) || Boolean(f.incluirCita);
            const showDateOnly = !showLogistics && (Boolean(doc.needsDate) || Boolean(doc.needsTime));

            const studentRecs = (doc.usesConduct && selectedStudent)
                ? this._getStudentConductRecords(f, selectedStudent)
                : [];
            const attSummary = (doc.usesAttendance && selectedStudent)
                ? this._getStudentAttendanceSummary(selectedStudent)
                : null;
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const catalogTypes = (st && typeof st.getConductTypes === 'function') ? st.getConductTypes() : { positivas: [], incidencias: [] };
            const catalogList = f.tipo === 'felicitacion' ? (catalogTypes.positivas || []) : (catalogTypes.incidencias || []);

            const scopeLabel = (s) => s === 'individual' ? 'Individual por estudiante' : (s === 'grupal' ? 'General del grado' : 'Individual o general');

            return `
                <div class="cm-crumb">
                    <button type="button" class="cm-back-btn" onclick="Views.ComunicadosPadres.backToCategories()">
                        <i data-lucide="arrow-left" style="width:14px;height:14px;"></i>
                        <span>Categorías</span>
                    </button>
                    <span class="cm-cat-badge" style="background:${cat.bg};color:${cat.accent};border:1px solid ${cat.border};">
                        ${this._esc(cat.title)}
                    </span>
                </div>

                <div class="cm-card">
                    <span class="cm-sec-lbl">Tipo de documento</span>
                    <div class="cm-doc-list">
                        ${cat.docs.map(d => `
                            <button type="button" class="cm-doc-btn ${f.tipo === d.id ? 'active' : ''}" onclick="Views.ComunicadosPadres.onTipoChange('${d.id}')">
                                <span style="font-size:13px;font-weight:700;line-height:1.25;">${this._esc(d.label)}</span>
                                <span class="cm-doc-scope">${scopeLabel(d.scope)}</span>
                            </button>
                        `).join('')}
                    </div>

                    <div class="cm-grid2" style="margin-bottom:14px;">
                        <div>
                            <span class="cm-sec-lbl">Tono del mensaje</span>
                            <div class="cm-chips">
                                ${['Formal', 'Cercano'].map(tn => `<button type="button" class="cm-chip ${f.tono === tn ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('tono','${tn}')">${tn}</button>`).join('')}
                            </div>
                        </div>
                        <div>
                            <span class="cm-sec-lbl">Idioma</span>
                            <div class="cm-chips">
                                ${['Español', 'Inglés'].map(lg => `<button type="button" class="cm-chip ${f.idioma === lg ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('idioma','${lg}')">${lg}</button>`).join('')}
                            </div>
                        </div>
                    </div>

                    <div class="cm-divider"></div>

                    <div class="cm-grid2" style="margin-bottom:12px;">
                        <div>
                            <label class="cm-sec-lbl">Centro educativo</label>
                            <select class="cm-sel" onchange="Views.ComunicadosPadres.onCentroChange(this.value)">
                                <option value="">Seleccionar centro educativo...</option>
                                ${centroOpts.map(nm => `<option value="${this._esc(nm)}" ${f.centro === nm ? 'selected' : ''}>${this._esc(this._expandCentroNombre(nm))}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Grado y sección</label>
                            <select class="cm-sel" onchange="Views.ComunicadosPadres.onGradeChange(this.value)">
                                <option value="">Seleccionar grado y sección...</option>
                                ${gradeOpts.map(o => `<option value="${this._esc(o.key)}" ${f.grado === o.key ? 'selected' : ''}>${this._esc(o.label)}</option>`).join('')}
                                ${f.grado && !selectedOpt ? `<option value="${this._esc(f.grado)}" selected>${this._esc(f.grado)}</option>` : ''}
                            </select>
                        </div>
                    </div>

                    <div class="cm-grid2" style="margin-bottom:12px;">
                        ${showStudentField ? `
                            <div>
                                <label class="cm-sec-lbl">Estudiante ${doc.scope === 'individual' ? '' : '(opcional)'}</label>
                                ${studentList.length ? `
                                    <select class="cm-sel" onchange="Views.ComunicadosPadres.onStudentChange(this.value)">
                                        <option value="">${doc.scope === 'individual' ? 'Seleccionar estudiante...' : 'Todo el grado / Padres de familia'}</option>
                                        ${studentList.map(s => `<option value="${this._esc(s.nombre)}" ${f.estudiante === s.nombre ? 'selected' : ''}>${this._esc(s.nombre)}</option>`).join('')}
                                    </select>
                                ` : `<input class="cm-inp" placeholder="${f.centro && f.grado ? 'Nombre del estudiante' : 'Selecciona centro y grado para ver el listado'}" value="${this._esc(f.estudiante)}" oninput="Views.ComunicadosPadres.form.estudiante=this.value">`}
                            </div>
                        ` : ''}
                        <div>
                            <label class="cm-sec-lbl">Firma del docente</label>
                            <input class="cm-inp" value="${this._esc(f.docente)}" oninput="Views.ComunicadosPadres.form.docente=this.value;Views.ComunicadosPadres._liveSyncResult()">
                        </div>
                    </div>

                    ${doc.usesConduct ? `
                        <div class="cm-cond-box">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
                                <span style="font-size:12.5px;font-weight:700;color:#0f172a;">
                                    ${f.tipo === 'felicitacion' ? 'Méritos registrados del estudiante' : 'Incidencias registradas del estudiante'}
                                </span>
                                <span style="font-size:11.5px;color:#64748b;">
                                    ${selectedStudent ? `${studentRecs.length} registro(s) en Conducta` : 'Elige un estudiante para cargar sus registros'}
                                </span>
                            </div>
                            ${selectedStudent && studentRecs.length ? studentRecs.map(r => {
                                const checked = f.selectedConductIds.includes(r.id);
                                const lvlClass = r.nivel === 'Muy grave' ? 'Muy' : (r.nivel === 'Mérito' ? 'Merito' : r.nivel);
                                return `
                                    <label class="cm-cond-item">
                                        <input type="checkbox" ${checked ? 'checked' : ''} onchange="Views.ComunicadosPadres.toggleConductRecord('${this._esc(r.id)}')" style="margin-top:2px;">
                                        <div style="flex:1;min-width:0;">
                                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                                <span style="font-weight:700;color:#0f172a;">${this._esc(r.nombre)}</span>
                                                <span class="cm-lvl-pill cm-lvl-${lvlClass}">${this._esc(r.nivel)}</span>
                                                ${r.fecha ? `<span style="font-size:11px;color:#64748b;">${this._esc(r.fecha)}</span>` : ''}
                                            </div>
                                            ${r.observacion ? `<div style="font-size:12px;color:#475569;margin-top:2px;">${this._esc(r.observacion)}</div>` : ''}
                                        </div>
                                    </label>
                                `;
                            }).join('') : `
                                <div style="font-size:12px;color:#64748b;margin-bottom:8px;">
                                    ${selectedStudent
                                        ? (f.tipo === 'felicitacion' ? 'No tiene méritos previos en Conducta. Puedes agregar uno del catálogo:' : 'No tiene incidencias previas en Conducta. Puedes agregar una del catálogo:')
                                        : 'Al elegir centro, grado y estudiante se cargará automáticamente su historial de conducta.'}
                                </div>
                            `}
                            ${catalogList.length ? `
                                <div style="margin-top:8px;">
                                    <select class="cm-sel" style="font-size:12.5px;padding:8px 10px;" onchange="if(this.value){Views.ComunicadosPadres.addCatalogConduct(this.value);this.value='';}">
                                        <option value="">+ Agregar del catálogo de Conducta...</option>
                                        ${catalogList.map(t => `<option value="${this._esc(t.nombre)}">${this._esc(t.nombre)}${t.categoria && t.categoria !== 'positiva' ? ' (' + t.categoria.replace('_', ' ') + ')' : ''}</option>`).join('')}
                                    </select>
                                </div>
                            ` : ''}
                            ${f.extraConductLabels.length ? `
                                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                                    ${f.extraConductLabels.map((lbl, idx) => `
                                        <span style="display:inline-flex;align-items:center;gap:6px;background:#eff6ff;color:#0b4fa3;border:1px solid #bfdbfe;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;">
                                            ${this._esc(lbl)}
                                            <button type="button" onclick="Views.ComunicadosPadres.removeCatalogConduct(${idx})" style="border:none;background:none;color:#0b4fa3;font-weight:800;cursor:pointer;padding:0;line-height:1;">&times;</button>
                                        </span>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}

                    ${doc.usesAttendance && selectedStudent ? `
                        <div class="cm-cond-box">
                            <div style="font-size:12.5px;font-weight:700;color:#0f172a;margin-bottom:4px;">Registro automático desde Libreta de Asistencia</div>
                            <div style="font-size:12.5px;color:#334155;">
                                Ausencias registradas: <strong>${attSummary.ausencias}</strong> · Tardanzas registradas: <strong>${attSummary.tardanzas}</strong>
                            </div>
                        </div>
                    ` : ''}

                    <div style="margin-bottom:12px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                            <label class="cm-sec-lbl" style="margin-bottom:0;">${this._getDetailLabel(f.tipo)}</label>
                            <button type="button" id="cm-mic-btn" class="cm-mic-btn ${this._isDictating ? 'recording' : ''}" title="${this._isDictating ? 'Detener dictado' : 'Dictar por voz'}" aria-label="Dictar por voz" onclick="Views.ComunicadosPadres.toggleDictation()">
                                <i data-lucide="${this._isDictating ? 'mic-off' : 'mic'}" style="width:14px;height:14px;"></i>
                                <span>${this._isDictating ? 'Escuchando...' : 'Dictar'}</span>
                            </button>
                        </div>
                        <textarea id="cm-detalle-ta" class="cm-ta" rows="2" placeholder="${this._esc(this._getDetailPlaceholder(f.tipo))}" oninput="Views.ComunicadosPadres.form.detalle=this.value;Views.ComunicadosPadres._liveSyncResult()">${this._esc(f.detalle)}</textarea>
                    </div>

                    ${doc.allowCita ? `
                        <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#334155;margin-bottom:${showLogistics ? '10px' : '14px'};cursor:pointer;">
                            <input type="checkbox" ${f.incluirCita ? 'checked' : ''} onchange="Views.ComunicadosPadres.setField('incluirCita', this.checked)">
                            <span>Incluir citación a reunión (fecha, hora y lugar)</span>
                        </label>
                    ` : ''}

                    ${showLogistics ? `
                        <div class="cm-grid2" style="margin-bottom:12px;">
                            <div>
                                <label class="cm-sec-lbl">Lugar</label>
                                <select class="cm-sel" onchange="Views.ComunicadosPadres.onLugarChange(this.value)">
                                    ${lugarPresets.map(p => `<option value="${p.id}" ${f.lugarTipo === p.id ? 'selected' : ''}>${this._esc(p.label)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="cm-grid2" style="grid-template-columns:1fr 1fr;gap:8px;">
                                <div>
                                    <label class="cm-sec-lbl">Fecha</label>
                                    <input type="date" class="cm-inp" value="${this._esc(f.fecha)}" oninput="Views.ComunicadosPadres.form.fecha=this.value;Views.ComunicadosPadres._liveSyncResult()">
                                </div>
                                <div>
                                    <label class="cm-sec-lbl">Hora</label>
                                    <input type="time" class="cm-inp" value="${this._esc(f.hora)}" oninput="Views.ComunicadosPadres.form.hora=this.value;Views.ComunicadosPadres._liveSyncResult()">
                                </div>
                            </div>
                        </div>
                        ${f.lugarTipo === 'otro' ? `
                            <div style="margin-bottom:12px;">
                                <label class="cm-sec-lbl">Especificar lugar</label>
                                <input class="cm-inp" placeholder="Ej. Cancha techada, Biblioteca..." value="${this._esc(f.lugarCustom)}" oninput="Views.ComunicadosPadres.form.lugarCustom=this.value;Views.ComunicadosPadres.form.lugar=this.value;Views.ComunicadosPadres._liveSyncResult()">
                            </div>
                        ` : ''}
                    ` : ''}

                    ${showDateOnly ? `
                        <div class="cm-grid2" style="margin-bottom:12px;">
                            <div>
                                <label class="cm-sec-lbl">${f.tipo === 'suspension' ? 'Fecha de suspensión' : 'Fecha'}</label>
                                <input type="date" class="cm-inp" value="${this._esc(f.fecha)}" oninput="Views.ComunicadosPadres.form.fecha=this.value;Views.ComunicadosPadres._liveSyncResult()">
                            </div>
                            ${doc.needsReturnDate ? `
                                <div>
                                    <label class="cm-sec-lbl">Fecha de reanudación (opcional)</label>
                                    <input type="date" class="cm-inp" value="${this._esc(f.fechaReanudacion)}" oninput="Views.ComunicadosPadres.form.fechaReanudacion=this.value;Views.ComunicadosPadres._liveSyncResult()">
                                </div>
                            ` : (doc.needsTime ? `
                                <div>
                                    <label class="cm-sec-lbl">${f.tipo === 'salida_temprana' ? 'Hora de salida' : 'Hora del incidente'}</label>
                                    <input type="time" class="cm-inp" value="${this._esc(f.hora)}" oninput="Views.ComunicadosPadres.form.hora=this.value;Views.ComunicadosPadres._liveSyncResult()">
                                </div>
                            ` : '')}
                        </div>
                    ` : ''}

                    <div class="cm-logo-row">
                        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                            ${centroMeta.logo
                                ? `<img src="${centroMeta.logo}" alt="Logo" class="cm-logo-thumb">`
                                : `<div class="cm-logo-thumb" style="display:flex;align-items:center;justify-content:center;color:#94a3b8;"><i data-lucide="image" style="width:18px;height:18px;"></i></div>`}
                            <div style="min-width:0;">
                                <div style="font-size:12.5px;font-weight:700;color:#0f172a;">Logo del centro educativo</div>
                                <div style="font-size:11.5px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${this._esc(centroMeta.nombre)}</div>
                            </div>
                        </div>
                        <div style="display:inline-flex;align-items:center;gap:6px;">
                            <label class="cm-ibtn cp" title="${centroMeta.logo ? 'Cambiar logo' : 'Subir logo'}" aria-label="Subir logo" style="cursor:pointer;">
                                <i data-lucide="upload" style="width:16px;height:16px;"></i>
                                <input type="file" accept="image/*" style="display:none;" onchange="Views.ComunicadosPadres.uploadCentroLogo(this)">
                            </label>
                            ${centroMeta.logo ? `
                                <button type="button" class="cm-ibtn del" title="Quitar logo" aria-label="Quitar logo" onclick="Views.ComunicadosPadres.removeCentroLogo()">
                                    <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
                                </button>
                            ` : ''}
                        </div>
                    </div>

                    <button type="button" id="cm-gen-btn" class="cm-gen-btn" onclick="Views.ComunicadosPadres.generate()">
                        <i data-lucide="sparkles" style="width:17px;height:17px;"></i>
                        <span>Generar comunicado</span>
                    </button>
                </div>

                ${this.result ? `
                    <div class="cm-result-card">
                        <div class="cm-result-head">
                            <span class="cm-result-badge">Vista previa editable</span>
                            <div class="cm-icon-bar">
                                <button type="button" class="cm-ibtn cp" title="Copiar texto" aria-label="Copiar texto" onclick="Views.ComunicadosPadres.copyText()">
                                    <i data-lucide="copy" style="width:17px;height:17px;"></i>
                                </button>
                                <button type="button" class="cm-ibtn wa" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp" onclick="Views.ComunicadosPadres.sendWhatsApp()">
                                    <i data-lucide="share-2" style="width:17px;height:17px;"></i>
                                </button>
                                <button type="button" class="cm-ibtn pr" title="Vista oficial / Imprimir PDF" aria-label="Vista oficial / Imprimir PDF" onclick="Views.ComunicadosPadres.printDoc()">
                                    <i data-lucide="printer" style="width:17px;height:17px;"></i>
                                </button>
                            </div>
                        </div>
                        <div style="margin-bottom:10px;">
                            <label class="cm-sec-lbl">Título del documento</label>
                            <input id="cm-preview-asunto" class="cm-inp" style="font-weight:700;background:#ffffff;" value="${this._esc(this.result.asunto)}" oninput="Views.ComunicadosPadres.result.asunto=this.value;Views.ComunicadosPadres._persistLatest()">
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Cuerpo del comunicado</label>
                            <textarea id="cm-preview-cuerpo" class="cm-ta" rows="11" style="background:#ffffff;line-height:1.55;" oninput="Views.ComunicadosPadres.result.cuerpo=this.value;Views.ComunicadosPadres._persistLatest()">${this._esc(this.result.cuerpo)}</textarea>
                        </div>
                    </div>
                ` : ''}
            `;
        },

        _getDetailLabel: function (tipo) {
            const map = {
                reunion: 'Motivo u objetivo de la reunión (reemplaza el texto base)',
                citatorio: 'Motivo del citatorio (reemplaza el texto base)',
                acta_reunion: 'Acuerdos y puntos tratados en la reunión',
                incidente_salud: 'Descripción del incidente o malestar y atención brindada',
                riesgo_academico: 'Asignaturas, tareas pendientes o plan de apoyo sugerido',
                evaluaciones: 'Temario, fechas o indicaciones de evaluación',
                autorizacion: 'Actividad, destino y recomendaciones',
                materiales: 'Listado de materiales solicitados',
                suspension: 'Motivo de la suspensión (opcional)',
                salida_temprana: 'Motivo de la salida temprana (opcional)',
                reglamento: 'Normas clave adicionales del aula (opcional)'
            };
            return map[tipo] || 'Detalle o motivo (reemplaza o complementa el texto base)';
        },

        _getDetailPlaceholder: function (tipo) {
            const map = {
                reunion: 'Ej. Organizar el comité de apoyo de aula para el año lectivo 2027...',
                citatorio: 'Ej. Conversar sobre el rendimiento en Matemáticas y acordar refuerzo...',
                acta_reunion: 'Ej. 1. Elección de directiva. 2. Acuerdos de refuerzo académico...',
                incidente_salud: 'Ej. Presentó fiebre leve durante el recreo; fue atendido en enfermería...',
                riesgo_academico: 'Ej. Requiere reforzar tareas pendientes de Español y entregar guía el viernes...',
                evaluaciones: 'Ej. Exámenes del primer parcial del 10 al 14 de abril...',
                autorizacion: 'Ej. Visita educativa al Museo Nacional, llevar uniforme y merienda...',
                materiales: 'Ej. Cartulina blanca, marcadores, tijera punta roma y pegamento...',
                suspension: 'Ej. Consejo técnico docente / Alerta meteorológica...',
                salida_temprana: 'Ej. Reunión administrativa del personal docente...'
            };
            return map[tipo] || 'Ej. Escribe el motivo específico del comunicado...';
        },

        _getItemStudentName: function (item) {
            if (!item) return '';
            if (item.estudiante && String(item.estudiante).trim()) return String(item.estudiante).trim();
            const txt = String(item.cuerpo || '');
            const patterns = [
                /Estudiante:\s*([^\n•|]+)/i,
                /Nombre del estudiante:\s*([^\n•|]+)/i,
                /(?:de la alumna|del alumno|del estudiante|la alumna|el alumno|el estudiante)\s+([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ\s]{3,60}?)(?=[,.\n;(]|$)/
            ];
            for (const rx of patterns) {
                const m = txt.match(rx);
                if (m && m[1] && m[1].trim().length >= 4) {
                    return m[1].replace(/\s+/g, ' ').trim();
                }
            }
            return '';
        },

        _expandedHistGroups: {},

        toggleHistGroup: function (key) {
            this._expandedHistGroups[key] = !this._expandedHistGroups[key];
            this.render();
        },

        _renderHistory: function (hist) {
            const q = (this.histQuery || '').trim().toLowerCase();
            const enriched = hist.map((item, idx) => ({
                item,
                idx,
                studentName: this._getItemStudentName(item)
            }));
            const filtered = q
                ? enriched.filter(({ item, studentName }) =>
                    String(item.asunto || '').toLowerCase().includes(q) ||
                    String(studentName || '').toLowerCase().includes(q) ||
                    String(item.cuerpo || '').toLowerCase().includes(q) ||
                    String(item.tono || '').toLowerCase().includes(q) ||
                    String(item.idioma || '').toLowerCase().includes(q)
                )
                : enriched;

            const searchBar = `
                <div class="cm-hist-bar">
                    <div class="cm-hist-search-wrap">
                        <input type="text" class="cm-hist-search-inp" placeholder="Buscar por estudiante o documento..." value="${this._esc(this.histQuery)}" oninput="Views.ComunicadosPadres.setHistQuery(this.value)">
                        <button type="button" class="cm-hist-search-btn" title="Buscar" aria-label="Buscar" onclick="Views.ComunicadosPadres.render()">
                            <i data-lucide="search" style="width:15px;height:15px;"></i>
                        </button>
                    </div>
                </div>
            `;

            if (!filtered.length) {
                return `
                    ${hist.length ? searchBar : ''}
                    <div class="cm-hist-empty">
                        <div class="cm-hist-empty-ico">
                            <i data-lucide="${hist.length ? 'search-x' : 'clock'}" style="width:26px;height:26px;"></i>
                        </div>
                        <div style="font-size:15px;font-weight:800;color:#0f172a;margin-bottom:5px;">
                            ${hist.length ? 'Sin resultados para tu búsqueda' : 'Tu historial está vacío'}
                        </div>
                        <div style="font-size:13px;color:#64748b;max-width:290px;line-height:1.45;">
                            ${hist.length ? 'Prueba con otro nombre o palabra clave.' : 'Los comunicados que generes y guardes aparecerán aquí.'}
                        </div>
                        ${!hist.length ? `
                        <button type="button" onclick="Views.ComunicadosPadres.viewMode='create'; Views.ComunicadosPadres.step='categories'; Views.ComunicadosPadres.render();" style="margin-top:14px; height:38px; padding:0 18px; border:none; border-radius:10px; background:linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%); color:#ffffff; font-size:13px; font-weight:800; display:inline-flex; align-items:center; gap:6px; cursor:pointer; box-shadow:0 4px 12px rgba(11,79,163,0.2);">
                            <i data-lucide="sparkles" style="width:15px;height:15px;"></i>
                            <span>Generar comunicado</span>
                        </button>` : ''}
                    </div>
                `;
            }

            // Agrupar por estudiante cuando hay múltiples documentos del mismo alumno
            const groups = [];
            const studentGroupMap = new Map();
            filtered.forEach(entry => {
                const stKey = entry.studentName ? entry.studentName.toLowerCase() : '';
                if (stKey) {
                    if (studentGroupMap.has(stKey)) {
                        studentGroupMap.get(stKey).entries.push(entry);
                    } else {
                        const grp = { type: 'student', key: stKey, studentName: entry.studentName, entries: [entry] };
                        studentGroupMap.set(stKey, grp);
                        groups.push(grp);
                    }
                } else {
                    groups.push({ type: 'general', key: 'gen_' + entry.idx, entries: [entry] });
                }
            });

            const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

            const renderActions = (idx) => `
                <div class="cm-hist-actions">
                    <div class="cm-hist-act-group">
                        <button type="button" class="cm-hist-btn cp" onclick="Views.ComunicadosPadres.reuseHistory(${idx})">
                            <i data-lucide="pencil" style="width:12px;height:12px;"></i>
                            <span>Editar</span>
                        </button>
                        <button type="button" class="cm-hist-btn wa" onclick="Views.ComunicadosPadres.sendHistoryWA(${idx})">
                            <i data-lucide="share-2" style="width:12px;height:12px;"></i>
                            <span>WhatsApp</span>
                        </button>
                        <button type="button" class="cm-hist-btn pr" onclick="Views.ComunicadosPadres.printHistory(${idx})">
                            <i data-lucide="printer" style="width:12px;height:12px;"></i>
                            <span>PDF</span>
                        </button>
                    </div>
                    <button type="button" class="cm-hist-btn del" title="Eliminar" aria-label="Eliminar" onclick="Views.ComunicadosPadres.deleteHistory(${idx})">
                        <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                    </button>
                </div>
            `;

            return `
                ${searchBar}
                ${groups.map(grp => {
                    if (grp.type === 'student' && grp.entries.length > 1) {
                        const isOpen = Boolean(this._expandedHistGroups[grp.key]);
                        const latest = grp.entries[0];
                        const latestDoc = this._findDocMeta(latest.item.tipo).doc;
                        const safeKey = grp.key.replace(/'/g, "\\'");
                        return `
                            <div class="cm-hist-item">
                                <div onclick="Views.ComunicadosPadres.toggleHistGroup('${safeKey}')" style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; cursor:pointer;">
                                    <div style="min-width:0; flex:1;">
                                        <div class="cm-hist-title">${this._esc(grp.studentName)}</div>
                                        <div class="cm-hist-meta">
                                            <span class="cm-meta-pill">${this._esc((latestDoc && latestDoc.label) || latest.item.asunto || 'Documento')}</span>
                                            <span>${this._esc(fmtDate(latest.item.createdAt))}</span>
                                        </div>
                                    </div>
                                    <span class="cm-clip-badge" title="${grp.entries.length} documentos vinculados">
                                        <i data-lucide="paperclip" style="width:12px;height:12px;"></i>
                                        <span>${grp.entries.length}</span>
                                        <i data-lucide="${isOpen ? 'chevron-up' : 'chevron-down'}" style="width:12px;height:12px;"></i>
                                    </span>
                                </div>
                                ${isOpen ? `
                                    <div style="margin-top:6px;">
                                        ${grp.entries.map(({ item, idx }) => {
                                            const { doc } = this._findDocMeta(item.tipo);
                                            return `
                                                <div class="cm-hist-subitem">
                                                    <div style="font-size:12.5px; font-weight:800; color:#0f172a; line-height:1.3;">${this._esc((doc && doc.label) || item.asunto || 'Comunicado')}</div>
                                                    <div class="cm-hist-meta" style="margin-bottom:8px;">
                                                        ${item.tono ? `<span class="cm-meta-pill">${this._esc(item.tono)}</span>` : ''}
                                                        ${item.createdAt ? `<span>${this._esc(fmtDate(item.createdAt))}</span>` : ''}
                                                    </div>
                                                    ${renderActions(idx)}
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }

                    const { item, idx, studentName } = grp.entries[0];
                    const { doc } = this._findDocMeta(item.tipo);
                    const fechaStr = fmtDate(item.createdAt);
                    const docTitle = (doc && doc.label) || item.asunto || 'Comunicado';
                    return `
                        <div class="cm-hist-item">
                            <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                                <div style="min-width:0; flex:1;">
                                    <div class="cm-hist-title">${this._esc(docTitle)}</div>
                                    ${studentName ? `<div class="cm-hist-student"><i data-lucide="user" style="width:13px;height:13px;flex-shrink:0;"></i><span>${this._esc(studentName)}</span></div>` : ''}
                                    <div class="cm-hist-meta" style="margin-bottom:8px;">
                                        ${!studentName && item.grado ? `<span class="cm-meta-pill">${this._esc(item.grado)}</span>` : ''}
                                        ${item.tono ? `<span class="cm-meta-pill">${this._esc(item.tono)}</span>` : ''}
                                        ${fechaStr ? `<span>${this._esc(fechaStr)}</span>` : ''}
                                    </div>
                                </div>
                                ${studentName ? `<span class="cm-clip-badge" title="1 documento vinculado"><i data-lucide="paperclip" style="width:12px;height:12px;"></i><span>1</span></span>` : ''}
                            </div>
                            ${renderActions(idx)}
                        </div>
                    `;
                }).join('')}
            `;
        },

        toggleDictation: function () {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {
                if (window.UI && UI.toast) UI.toast('Tu navegador no admite dictado por voz. Usa Chrome o Edge.', 'warning');
                return;
            }
            if (this._isDictating && this._recognition) {
                try { this._recognition.stop(); } catch (_) {}
                this._isDictating = false;
                this._updateMicBtnUI();
                return;
            }
            const f = this._ensureForm();
            const rec = new SR();
            rec.lang = f.idioma === 'Inglés' ? 'en-US' : 'es-HN';
            rec.continuous = true;
            rec.interimResults = true;

            const baseText = String(f.detalle || '').trim();
            let finalSegment = '';

            rec.onstart = () => {
                this._isDictating = true;
                this._updateMicBtnUI();
                if (window.UI && UI.toast) UI.toast('Dictado activo: habla claramente', 'info');
            };
            rec.onresult = (event) => {
                let interim = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const tr = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalSegment += (finalSegment ? ' ' : '') + tr.trim();
                    } else {
                        interim += tr;
                    }
                }
                const combined = [baseText, finalSegment, interim.trim()].filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
                this.form.detalle = combined;
                const ta = document.getElementById('cm-detalle-ta');
                if (ta) ta.value = combined;
                this._liveSyncResult();
            };
            rec.onerror = (ev) => {
                this._isDictating = false;
                this._updateMicBtnUI();
                if (ev && ev.error === 'not-allowed') {
                    if (window.UI && UI.toast) UI.toast('Permiso de micrófono denegado en el navegador', 'warning');
                }
            };
            rec.onend = () => {
                this._isDictating = false;
                this._updateMicBtnUI();
            };

            this._recognition = rec;
            try { rec.start(); } catch (_) {
                this._isDictating = false;
                this._updateMicBtnUI();
            }
        },

        _updateMicBtnUI: function () {
            const btn = document.getElementById('cm-mic-btn');
            if (!btn) return;
            btn.classList.toggle('recording', Boolean(this._isDictating));
            btn.title = this._isDictating ? 'Detener dictado' : 'Dictar por voz';
            btn.innerHTML = `<i data-lucide="${this._isDictating ? 'mic-off' : 'mic'}" style="width:14px;height:14px;"></i><span>${this._isDictating ? 'Escuchando...' : 'Dictar'}</span>`;
            if (window.lucide) lucide.createIcons();
        },

        _liveSyncResult: function () {
            if (!this.result || !this.form) return;
            const f = this.form;
            f.lugar = this._resolveLugarText(f);
            const meta = this._getCentroMeta(f.centro);
            const { doc } = this._findDocMeta(f.tipo);
            const conductLines = this._collectConductBulletLines(f);
            const gen = this._buildLocalComunicado(f, meta, conductLines);
            this.result.tipo = f.tipo;
            this.result.tono = f.tono;
            this.result.idioma = f.idioma;
            this.result.grado = f.grado;
            this.result.lugar = f.lugar;
            this.result.centroRaw = meta.rawNombre;
            this.result.centro = meta.nombre;
            this.result.direccion = meta.direccion;
            this.result.hasSignatureSlip = Boolean(doc.hasSignatureSlip);
            this.result.asunto = gen.asunto;
            this.result.cuerpo = gen.cuerpo;
            const aEl = document.getElementById('cm-preview-asunto');
            const cEl = document.getElementById('cm-preview-cuerpo');
            if (aEl && document.activeElement !== aEl) aEl.value = gen.asunto;
            if (cEl && document.activeElement !== cEl) cEl.value = gen.cuerpo;
            this._persistLatest();
        },

        setField: function (k, v) {
            this._ensureForm();
            this.form[k] = v;
            this._liveSyncResult();
            this.render();
        },

        onTipoChange: function (val) {
            this._ensureForm();
            this.form.tipo = val;
            this.form.incluirCita = false;
            this.form.extraConductLabels = [];
            this._syncSelectedConductForStudent();
            this._liveSyncResult();
            this.render();
        },

        onCentroChange: function (val) {
            this._ensureForm();
            this.form.centro = val;
            this.form.grado = '';
            this.form.estudiante = '';
            this.form.selectedConductIds = [];
            this.form.lugar = this._resolveLugarText(this.form);
            this._liveSyncResult();
            this.render();
        },

        onGradeChange: function (val) {
            this._ensureForm();
            this.form.grado = val;
            this.form.estudiante = '';
            this.form.selectedConductIds = [];
            this.form.lugar = this._resolveLugarText(this.form);
            this._liveSyncResult();
            this.render();
        },

        onStudentChange: function (val) {
            this._ensureForm();
            this.form.estudiante = val;
            this._syncSelectedConductForStudent();
            this._liveSyncResult();
            this.render();
        },

        _syncSelectedConductForStudent: function () {
            const f = this.form;
            if (!f) return;
            const list = this._getStudentsForSelection(f);
            const entry = list.find(s => s.nombre === f.estudiante);
            if (!entry || (f.tipo !== 'conducta' && f.tipo !== 'felicitacion')) {
                f.selectedConductIds = [];
                return;
            }
            const recs = this._getStudentConductRecords(f, entry);
            f.selectedConductIds = recs.map(r => r.id);
        },

        toggleConductRecord: function (id) {
            const f = this._ensureForm();
            const idx = f.selectedConductIds.indexOf(id);
            if (idx >= 0) f.selectedConductIds.splice(idx, 1);
            else f.selectedConductIds.push(id);
            this._liveSyncResult();
        },

        addCatalogConduct: function (label) {
            const f = this._ensureForm();
            if (label && !f.extraConductLabels.includes(label)) {
                f.extraConductLabels.push(label);
                this._liveSyncResult();
                this.render();
            }
        },

        removeCatalogConduct: function (idx) {
            const f = this._ensureForm();
            f.extraConductLabels.splice(idx, 1);
            this._liveSyncResult();
            this.render();
        },

        onLugarChange: function (val) {
            this._ensureForm();
            this.form.lugarTipo = val;
            this.form.lugar = this._resolveLugarText(this.form);
            this._liveSyncResult();
            this.render();
        },

        setHistQuery: function (q) {
            this.histQuery = q;
            const inp = document.querySelector('.cm-hist-search-inp');
            const pos = inp ? inp.selectionStart : null;
            this.render();
            const newInp = document.querySelector('.cm-hist-search-inp');
            if (newInp) {
                newInp.focus();
                if (pos != null) { try { newInp.setSelectionRange(pos, pos); } catch (_) {} }
            }
        },

        toggleHistory: function () {
            this.viewMode = (this.viewMode === 'history') ? 'create' : 'history';
            this.render();
        },

        generate: async function () {
            const f = this._ensureForm();
            f.lugar = this._resolveLugarText(f);
            const btn = document.getElementById('cm-gen-btn');
            if (btn) { btn.disabled = true; btn.textContent = 'Redactando comunicado...'; }

            const meta = this._getCentroMeta(f.centro);
            const { doc } = this._findDocMeta(f.tipo);
            const conductLines = this._collectConductBulletLines(f);
            let gen = null;
            const proxyUrl = (localStorage.getItem(PROXY_URL_KEY) || '').trim();
            if (proxyUrl) {
                try {
                    const res = await fetch(proxyUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            task: 'comunicado',
                            ...f,
                            centro: meta.nombre,
                            conductaRegistros: conductLines
                        })
                    });
                    const json = await res.json();
                    if (json && json.ok && json.data && json.data.cuerpo) gen = json.data;
                } catch (_) {}
            }

            if (!gen) gen = this._buildLocalComunicado(f, meta, conductLines);

            const rec = {
                id: 'com_' + Date.now(),
                createdAt: new Date().toISOString(),
                tipo: f.tipo,
                tono: f.tono,
                idioma: f.idioma,
                grado: f.grado,
                estudiante: String(f.estudiante || '').trim(),
                lugar: f.lugar,
                centroRaw: meta.rawNombre,
                centro: meta.nombre,
                direccion: meta.direccion,
                hasSignatureSlip: Boolean(doc.hasSignatureSlip),
                asunto: gen.asunto,
                cuerpo: gen.cuerpo
            };
            this.result = rec;
            const hist = this._loadHistory();
            hist.unshift(rec);
            this._saveHistory(hist);
            this.render();
        },

        _collectConductBulletLines: function (f) {
            const lines = [];
            if (f.tipo === 'conducta' || f.tipo === 'felicitacion') {
                const list = this._getStudentsForSelection(f);
                const entry = list.find(s => s.nombre === f.estudiante);
                if (entry) {
                    const recs = this._getStudentConductRecords(f, entry);
                    recs.filter(r => f.selectedConductIds.includes(r.id)).forEach(r => {
                        const metaPart = [r.nivel && r.nivel !== 'Mérito' ? r.nivel : '', r.fecha].filter(Boolean).join(' · ');
                        const obsPart = r.observacion ? ` — ${r.observacion}` : '';
                        lines.push(`• ${r.nombre}${metaPart ? ' (' + metaPart + ')' : ''}${obsPart}`);
                    });
                }
                (f.extraConductLabels || []).forEach(lbl => {
                    lines.push(`• ${lbl}`);
                });
            }
            return lines;
        },

        _formatHumanDateEs: function (iso) {
            if (!iso) return '';
            const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!m) return iso;
            const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
            return `${Number(m[3])} de ${meses[Number(m[2]) - 1] || m[2]} de ${m[1]}`;
        },

        _formatHumanTime: function (hhmm) {
            if (!hhmm) return '';
            const m = String(hhmm).match(/^(\d{1,2}):(\d{2})/);
            if (!m) return hhmm;
            let h = Number(m[1]);
            const min = m[2];
            const ampm = h >= 12 ? 'p. m.' : 'a. m.';
            h = h % 12 || 12;
            return `${h}:${min} ${ampm}`;
        },

        _buildLocalComunicado: function (f, meta, conductLines) {
            const { doc } = this._findDocMeta(f.tipo);
            const isEn = f.idioma === 'Inglés';
            const isClose = f.tono === 'Cercano';
            const centroFull = (meta && meta.nombre) ? meta.nombre : this._expandCentroNombre(f.centro);
            const gradoTxt = f.grado ? (isEn ? ` (${f.grado})` : ` de ${f.grado}`) : '';
            const stuName = String(f.estudiante || '').trim();
            const stuList = this._getStudentsForSelection(f);
            const stuEntry = stuList.find(s => s.nombre === stuName) || null;
            const gCode = String((stuEntry && stuEntry.genero) || '').toUpperCase();
            const isFem = gCode === 'F' || gCode.startsWith('FEM') || gCode.startsWith('MUJ') || gCode.startsWith('NIÑ');
            const isMasc = gCode === 'M' || gCode.startsWith('MASC') || gCode.startsWith('HOM') || gCode.startsWith('VAR');
            const stuDelEs = stuName
                ? (isFem ? `de la alumna ${stuName}` : (isMasc ? `del alumno ${stuName}` : `del estudiante ${stuName}`))
                : 'de su hijo(a)';
            const stuPorEs = stuName
                ? (isFem ? `la alumna ${stuName}` : (isMasc ? `el alumno ${stuName}` : `el estudiante ${stuName}`))
                : 'su hijo(a)';
            const suHijoEs = isFem ? 'su hija' : (isMasc ? 'su hijo' : 'su hijo(a)');
            const isIndividual = (doc.scope === 'individual') || (doc.scope === 'mixto' && Boolean(stuName));
            const includeAppointment = Boolean(doc.needsLogistics) || Boolean(f.incluirCita);
            const lugarVal = this._resolveLugarText(f);
            const fechaHum = this._formatHumanDateEs(f.fecha);
            const reanudHum = this._formatHumanDateEs(f.fechaReanudacion);
            const horaHum = this._formatHumanTime(f.hora);

            const cargoEs = f.grado ? `Maestro Guía de ${f.grado}` : 'Maestro Guía';
            const cargoEn = f.grado ? `Homeroom Teacher — ${f.grado}` : 'Homeroom Teacher';

            const attInfo = (doc.usesAttendance && stuEntry) ? this._getStudentAttendanceSummary(stuEntry) : null;
            const attBlockEs = (attInfo && (attInfo.ausencias > 0 || attInfo.tardanzas > 0))
                ? `Registro actual en Libreta de Asistencia:\n• Ausencias acumuladas: ${attInfo.ausencias}\n• Tardanzas registradas: ${attInfo.tardanzas}`
                : '';

            const buildCitaParagraphEs = () => {
                if (!includeAppointment || f.tipo === 'acta_reunion') return '';
                const fechaPart = fechaHum ? ` el día ${fechaHum}` : '';
                const horaPart = horaHum ? ` a las ${horaHum}` : '';
                const lugarPart = lugarVal ? ` en ${lugarVal}` : '';
                const whenWhere = `${fechaPart}${horaPart}${lugarPart}`;

                if (doc.allowCita) {
                    if (whenWhere) {
                        return isClose
                            ? `Por lo tanto, le solicito de manera atenta presentarse${whenWhere}, con el fin de conversar personalmente sobre esta situación y establecer acuerdos conjuntos en beneficio de ${suHijoEs}.`
                            : `Por lo tanto, se le convoca en debida forma a presentarse${whenWhere}, con el propósito de dialogar personalmente sobre esta situación y establecer acuerdos conjuntos en beneficio de ${suHijoEs}.`;
                    }
                    return isClose
                        ? `Por lo tanto, le solicito coordinar una breve reunión en el centro educativo para conversar personalmente y llegar a acuerdos en beneficio de ${suHijoEs}; le confirmaré la fecha y hora por este medio.`
                        : `Por lo tanto, se le convoca a sostener una reunión de seguimiento en el centro educativo para establecer acuerdos conjuntos en beneficio de ${suHijoEs}; la fecha y hora exactas le serán confirmadas oportunamente.`;
                }
                if (f.tipo === 'autorizacion') {
                    return whenWhere ? `La actividad está programada${whenWhere}.` : '';
                }
                if (whenWhere) return `La reunión se llevará a cabo${whenWhere}.`;
                return 'La fecha, hora y lugar se los confirmaré oportunamente por este mismo medio.';
            };

            const condBlockEs = (conductLines && conductLines.length)
                ? `${f.tipo === 'felicitacion' ? 'Méritos y aspectos destacados:' : 'Aspectos registrados en el seguimiento de conducta:'}\n${conductLines.join('\n')}`
                : '';

            if (isEn) {
                const titlesEn = {
                    reunion: 'Parent-Teacher Meeting Invitation',
                    citatorio: 'Individual Parent Meeting Summons',
                    entrega_notas: 'Report Card Distribution Notice',
                    acta_reunion: 'Parent-Teacher Meeting Minutes',
                    conducta: 'Student Behavior Report',
                    felicitacion: 'Student Recognition & Congratulations',
                    incidente_salud: 'School Incident / Health Notice',
                    riesgo_academico: 'Academic Risk Alert & Support Plan',
                    ausentismo: 'Attendance & Tardiness Alert',
                    visita_domiciliaria: 'Home Visit Record & Attendance Follow-up',
                    progreso: 'Academic Progress Report',
                    evaluaciones: 'Assessment & Exam Schedule Notice',
                    autorizacion: 'Field Trip / Activity Authorization Request',
                    uso_imagen: 'Image & Photography Consent Form',
                    suspension: 'Notice of Class Suspension',
                    salida_temprana: 'Early Dismissal Notice',
                    materiales: 'School Materials Request',
                    aviso: 'General School Circular',
                    bienvenida: 'Welcome Letter — School Year',
                    reglamento: 'Classroom Rules & Coexistence Guidelines',
                    otro: 'School Communication'
                };
                const greet = isIndividual
                    ? (isClose ? 'Dear parent or guardian,\n\nI hope you and your family are doing well.' : 'Dear Parent or Guardian,\n\nPlease receive a respectful greeting.')
                    : (isClose ? 'Dear parents and families,\n\nI hope you are doing well.' : 'Dear Parents and Guardians,\n\nPlease receive a respectful greeting.');
                const stuRef = stuName ? `student ${stuName}` : 'your child';
                const parts = [greet, `I am writing regarding ${isIndividual ? stuRef : 'our students'}${gradoTxt} in connection with: ${titlesEn[f.tipo] || 'School Communication'}.`];
                if (conductLines && conductLines.length) parts.push(conductLines.join('\n'));
                if (f.detalle) parts.push(f.detalle);
                parts.push('Thank you in advance for your support and partnership.');
                parts.push(`Sincerely,\n${f.docente}\n${cargoEn}`);
                return { asunto: titlesEn[f.tipo] || titlesEn.otro, cuerpo: parts.join('\n\n') };
            }

            const titlesEs = {
                reunion: 'Convocatoria a reunión de padres de familia',
                citatorio: 'Citatorio a reunión individual',
                entrega_notas: 'Notificación de entrega de boletines y calificaciones',
                acta_reunion: 'Acta de reunión de padres de familia',
                conducta: 'Reporte de conducta y convivencia',
                felicitacion: 'Felicitación y reconocimiento al mérito',
                incidente_salud: 'Reporte de incidente o atención de salud escolar',
                riesgo_academico: 'Alerta de riesgo académico y plan de apoyo',
                ausentismo: 'Alerta de ausentismo y seguimiento de asistencia',
                visita_domiciliaria: 'Acta y Ficha de Visita Domiciliaria',
                progreso: 'Informe de progreso académico',
                evaluaciones: 'Planificación de evaluaciones y exámenes',
                autorizacion: 'Solicitud de autorización para actividad escolar',
                uso_imagen: 'Autorización para uso de imagen institucional',
                suspension: 'Aviso de suspensión de clases',
                salida_temprana: 'Aviso de salida temprana',
                materiales: 'Solicitud de útiles y materiales escolares',
                aviso: 'Circular informativa general',
                bienvenida: 'Carta de bienvenida al ciclo escolar',
                reglamento: 'Reglamento del aula y normas de convivencia',
                otro: 'Comunicado escolar'
            };

            const saludo = f.tipo === 'acta_reunion'
                ? `En las instalaciones de ${centroFull}${fechaHum ? ', el día ' + fechaHum : ''}${horaHum ? ' a las ' + horaHum : ''}, reunidos los padres de familia${gradoTxt} junto al docente guía, se hace constar lo siguiente:`
                : (f.tipo === 'visita_domiciliaria'
                    ? `ACTA DE VISITA DOMICILIARIA (SEGUIMIENTO DE ASISTENCIA / SART)\nCentro Educativo: ${centroFull}${gradoTxt ? ' · Grado/Sección: ' + f.grado : ''}\nFecha de visita: ${fechaHum || '____________________'}${horaHum ? ' · Hora: ' + horaHum : ''}\nLugar / Dirección visitada: ${lugarVal || 'Domicilio del estudiante'}`
                    : (isIndividual
                    ? (isClose
                        ? 'Estimado padre o madre de familia,\n\nEspero que usted y su familia se encuentren muy bien.'
                        : 'Estimado padre, madre o encargado de familia,\n\nReciba un cordial y respetuoso saludo.')
                    : (isClose
                        ? 'Estimados padres de familia,\n\nEspero que se encuentren muy bien.'
                        : 'Estimados padres de familia,\n\nReciban un cordial y respetuoso saludo.')));

            const rawDetalle = String(f.detalle || '').trim();
            const detalleInline = rawDetalle
                ? (rawDetalle.charAt(0).toLowerCase() + rawDetalle.slice(1)).replace(/[.]+$/, '')
                : '';
            let detalleConsumed = false;

            const reunionFormal = rawDetalle
                ? (detalleConsumed = true, `Me dirijo a ustedes para invitarles cordialmente a una junta general de padres de familia${gradoTxt}, con el propósito de ${detalleInline}.`)
                : `Me dirijo a ustedes para invitarles cordialmente a una junta general de padres de familia${gradoTxt}, con el propósito de analizar el avance académico y establecer acuerdos de acompañamiento conjunto.`;
            const reunionClose = rawDetalle
                ? (detalleConsumed = true, `Le escribo con mucho aprecio para invitarle a una reunión de padres de familia${gradoTxt}, con el propósito de ${detalleInline}.`)
                : `Le escribo con mucho aprecio para invitarle a una reunión de padres de familia${gradoTxt}, donde conversaremos sobre el avance de sus hijos y cómo apoyarlos juntos.`;

            const citatorioFormal = rawDetalle
                ? (detalleConsumed = true, `Me dirijo a usted para convocarle a una reunión individual relacionada con ${stuDelEs}${gradoTxt}, con el propósito de ${detalleInline}.`)
                : `Me dirijo a usted para convocarle a una reunión individual relacionada con el seguimiento escolar ${stuDelEs}${gradoTxt}, con el fin de dialogar personalmente y coordinar acciones de apoyo.`;
            const citatorioClose = rawDetalle
                ? (detalleConsumed = true, `Le escribo de manera cercana para invitarle a una breve reunión individual sobre ${stuDelEs}${gradoTxt}, con el fin de ${detalleInline}.`)
                : `Le escribo de manera cercana para invitarle a una breve reunión individual sobre el avance ${stuDelEs}${gradoTxt}, y así conversar con tranquilidad sobre cómo apoyarle mejor.`;

            const avisoFormal = rawDetalle
                ? (detalleConsumed = true, `Me dirijo a ustedes para comunicarles lo siguiente respecto a las actividades escolares${gradoTxt}: ${rawDetalle}`)
                : `Me dirijo a ustedes para comunicarles una circular informativa relacionada con las actividades escolares${gradoTxt}${fechaHum ? ' programadas para el ' + fechaHum : ''}.`;
            const otroFormal = rawDetalle
                ? (detalleConsumed = true, `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para comunicarle${isIndividual ? '' : 's'} lo siguiente${gradoTxt}: ${rawDetalle}`)
                : `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para remitirle${isIndividual ? '' : 's'} información relevante sobre el proceso educativo${gradoTxt}.`;

            const bodyFormal = {
                reunion: reunionFormal,
                citatorio: citatorioFormal,
                entrega_notas: `Me dirijo a ustedes para informarles sobre la entrega oficial de boletines y calificaciones${gradoTxt}, espacio oportuno para revisar el rendimiento de cada estudiante.`,
                acta_reunion: `Se desarrolló la agenda programada con la participación de los padres de familia asistentes, dejando registrados los siguientes puntos y acuerdos para seguimiento conjunto:`,
                conducta: `Me dirijo a usted con el propósito de presentarle un reporte de seguimiento sobre el comportamiento y la convivencia en el aula ${stuDelEs}${gradoTxt}, a fin de fortalecer en conjunto su formación integral.`,
                felicitacion: `Me dirijo a usted con especial satisfacción para felicitarle por la dedicación, responsabilidad y destacada actitud demostrada en clase por ${stuPorEs}${gradoTxt}. Le animo a continuar respaldando este esfuerzo desde el hogar.`,
                incidente_salud: `Me dirijo a usted de manera oportuna para informarle que${fechaHum ? ' el día ' + fechaHum : ' hoy'}${horaHum ? ' aproximadamente a las ' + horaHum : ''} se registró una situación de salud o incidente escolar con ${stuPorEs}${gradoTxt}, habiéndose brindado la atención inmediata correspondiente.`,
                riesgo_academico: `Me dirijo a usted con el propósito de emitir una alerta preventiva sobre el rendimiento académico ${stuDelEs}${gradoTxt}, con el objetivo de implementar a tiempo un plan de apoyo que permita recuperar los aprendizajes esperados.`,
                ausentismo: `Me dirijo a usted para manifestar mi preocupación por las ausencias o tardanzas acumuladas ${stuDelEs}${gradoTxt}, las cuales inciden directamente en la continuidad de su proceso de aprendizaje.`,
                visita_domiciliaria: `Por medio de la presente acta se deja constancia de la Visita Domiciliaria realizada al hogar ${stuDelEs}${gradoTxt}, con el propósito de conocer las causas de inasistencia escolar, dialogar con el padre, madre o encargado(a) y establecer acuerdos de acompañamiento para garantizar su permanencia educativa.\n\n1. Motivo(s) identificado(s) durante la visita:\n[ ] Salud   [ ] Transporte   [ ] Situación económica   [ ] Situación familiar   [ ] Otro: ________________________\n\n2. Observaciones de la entrevista en el hogar:\n_____________________________________________________________________________\n\n3. Acuerdos y compromisos asumidos por el padre, madre o encargado(a):\n_____________________________________________________________________________\nFecha acordada de retorno / seguimiento: ________________________`,
                progreso: `Me dirijo a usted con el propósito de informarle sobre el progreso y rendimiento académico ${stuDelEs}${gradoTxt}, a fin de coordinar oportunamente el acompañamiento desde el hogar.`,
                evaluaciones: `Me dirijo a ustedes para compartir la planificación de evaluaciones y exámenes${gradoTxt}${fechaHum ? ' programada a partir del ' + fechaHum : ''}, con el fin de apoyar el repaso y la preparación en casa.`,
                autorizacion: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} con el propósito de solicitar su autorización formal para la participación ${isIndividual ? stuDelEs : 'de su hijo(a)'}${gradoTxt} en la actividad educativa organizada por el centro.`,
                uso_imagen: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para solicitar su autorización para la toma y uso respetuoso de fotografías o videos ${isIndividual ? stuDelEs : 'de su hijo(a)'}${gradoTxt}, exclusivamente con fines educativos, evidencias pedagógicas y divulgación institucional del centro.`,
                suspension: `Me dirijo a ustedes para comunicarles oficialmente la suspensión temporal de clases${gradoTxt}${fechaHum ? ' el día ' + fechaHum : ''}${reanudHum ? ', reanudándose las labores el ' + reanudHum : ''}.`,
                salida_temprana: `Me dirijo a ustedes para comunicarles oficialmente que los estudiantes${gradoTxt} tendrán salida temprana${fechaHum ? ' el día ' + fechaHum : ''}${horaHum ? ' a las ' + horaHum : ''}, por lo que les agradezco prever su retiro puntual.`,
                materiales: `Me dirijo a ustedes para informarle los útiles y materiales escolares requeridos para las próximas actividades académicas${gradoTxt}${fechaHum ? ' para el día ' + fechaHum : ''}, agradeciendo su apoyo para presentarlos a tiempo.`,
                aviso: avisoFormal,
                bienvenida: `Me dirijo a ustedes con entusiasmo para darles una cordial bienvenida al presente ciclo escolar${gradoTxt}. Será un honor acompañar la formación académica y en valores de sus hijos junto a sus familias.`,
                reglamento: `Me dirijo a ustedes para compartir el reglamento del aula y las normas básicas de convivencia${gradoTxt}, fundamentadas en el respeto, la puntualidad, la responsabilidad y el cuidado del espacio escolar.`,
                otro: otroFormal
            };

            const bodyClose = {
                ...bodyFormal,
                reunion: reunionClose,
                citatorio: citatorioClose,
                conducta: `Le escribo de manera cercana para compartirle un seguimiento sobre el comportamiento y la convivencia en el aula ${stuDelEs}${gradoTxt}, con el deseo de apoyarle juntos en su formación.`,
                felicitacion: `Le escribo con mucha alegría para felicitarle por la dedicación, responsabilidad y excelente actitud demostrada en clase por ${stuPorEs}${gradoTxt}. ¡Gracias por ese gran apoyo desde casa!`,
                riesgo_academico: `Le escribo con aprecio y sentido de prevención para comentarle que ${stuPorEs}${gradoTxt} necesita un refuerzo adicional en sus actividades escolares; trabajando en equipo podremos nivelar su rendimiento a tiempo.`,
                ausentismo: `Le escribo con aprecio para comentarle que hemos notado varias faltas o llegadas tarde ${stuDelEs}${gradoTxt}, y nos gustaría conocer si hay alguna situación en casa para buscar soluciones juntos.`,
                bienvenida: `¡Qué alegría iniciar juntos este nuevo año escolar${gradoTxt}! Cuente con todo mi compromiso y cercanía para acompañar a su hijo en cada paso de su aprendizaje.`
            };

            const cierreMap = {
                reunion: 'Su presencia es fundamental para acompañar oportunamente el aprendizaje de cada estudiante. Si no le es posible asistir, le agradeceré avisarme con anticipación.',
                citatorio: 'Agradezco de antemano su puntual asistencia y disposición para trabajar en equipo por el bienestar de ' + suHijoEs + '.',
                acta_reunion: 'Leída la presente acta y estando conformes los asistentes, se cierra la sesión para constancia y seguimiento.',
                visita_domiciliaria: 'Leída la presente Acta de Visita Domiciliaria y estando conformes ambas partes, se firma para constancia en el expediente del estudiante y seguimiento ante Dirección / SART.\n\nFirma Docente Guía: ______________________   Firma Padre/Encargado: ______________________\nV.° B.° Dirección: ______________________',
                autorizacion: 'Le agradeceré devolver el talonario inferior debidamente firmado o confirmar su autorización por este mismo medio.',
                uso_imagen: 'La participación es totalmente voluntaria; le agradeceré indicar su decisión en el talonario inferior.',
                suspension: 'Agradezco su comprensión y estar atento a cualquier nueva indicación oficial del centro educativo.',
                salida_temprana: 'Agradezco su comprensión y puntualidad para el retiro seguro de los estudiantes.'
            };
            const cierre = cierreMap[f.tipo] || (isIndividual
                ? `Agradezco de antemano su atención, el diálogo en casa y su apoyo constante para el bienestar y aprovechamiento escolar de ${suHijoEs}.`
                : 'Agradezco de antemano su compromiso, comunicación y apoyo constante.');

            const parts = [saludo, (isClose ? bodyClose : bodyFormal)[f.tipo] || bodyFormal.otro];
            if (condBlockEs) parts.push(condBlockEs);
            if (attBlockEs) parts.push(attBlockEs);
            if (rawDetalle && !(detalleConsumed && ['reunion', 'citatorio', 'aviso', 'otro'].includes(f.tipo))) parts.push(rawDetalle);
            const citaEs = buildCitaParagraphEs();
            if (citaEs) parts.push(citaEs);
            parts.push(cierre);
            parts.push(`Atentamente,\n${f.docente}\n${cargoEs}`);
            return { asunto: titlesEs[f.tipo] || titlesEs.otro, cuerpo: parts.join('\n\n') };
        },

        _persistLatest: function () {
            if (!this.result) return;
            const hist = this._loadHistory();
            const i = hist.findIndex(x => x.id === this.result.id);
            if (i >= 0) { hist[i] = this.result; this._saveHistory(hist); }
        },

        copyText: function () {
            if (!this.result) return;
            const full = `${this.result.asunto}\n\n${this.result.cuerpo}`;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(full).catch(() => {});
            }
            if (window.UI && UI.toast) UI.toast('Comunicado copiado al portapapeles', 'success');
        },

        sendWhatsApp: function () {
            if (!this.result) return;
            const full = `*${this.result.asunto}*\n\n${this.result.cuerpo}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, '_blank', 'noopener');
        },

        sendHistoryWA: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            const full = `*${hist[idx].asunto}*\n\n${hist[idx].cuerpo}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, '_blank', 'noopener');
        },

        printHistory: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            this._openPrintWindow(hist[idx]);
        },

        reuseHistory: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            this.result = hist[idx];
            if (hist[idx].tipo) {
                this._ensureForm();
                this.form.tipo = hist[idx].tipo;
            }
            this.step = 'form';
            this.viewMode = 'create';
            this.render();
        },

        deleteHistory: function (idx) {
            const hist = this._loadHistory();
            if (!hist[idx]) return;
            const itemTitle = hist[idx].asunto || 'este comunicado';
            const doDelete = () => {
                const list = this._loadHistory();
                list.splice(idx, 1);
                this._saveHistory(list);
                this.render();
                if (window.UI && UI.toast) UI.toast('Comunicado eliminado del historial', 'info');
            };
            if (window.UI && typeof UI.confirm === 'function') {
                UI.confirm('¿Eliminar del historial?', `¿Estás seguro de eliminar "${itemTitle}"? Esta acción no se puede deshacer.`, doDelete);
            } else {
                doDelete();
            }
        },

        printDoc: function () {
            if (!this.result) return;
            this._openPrintWindow(this.result);
        },

        closePrintPreview: function () {
            const ov = document.getElementById('a360-com-print-overlay');
            if (ov) ov.remove();
            document.body.classList.remove('cm-printing-active');
        },

        _openPrintWindow: function (doc) {
            this.closePrintPreview();
            const meta = this._getCentroMeta(doc.centroRaw || doc.centro || (this.form && this.form.centro));
            const centroNombre = this._expandCentroNombre(doc.centro || meta.nombre || 'Centro Educativo');
            const centroDir = doc.direccion || meta.direccion || '';
            const logoUrl = meta.logo || '';
            const fechaHoy = new Date(doc.createdAt || Date.now()).toLocaleDateString('es-HN', { day: '2-digit', month: 'long', year: 'numeric' });
            const showSlip = Boolean(doc.hasSignatureSlip) || doc.tipo === 'autorizacion' || doc.tipo === 'uso_imagen' || doc.tipo === 'acta_reunion';

            if (!document.getElementById('a360-com-print-css')) {
                const st = document.createElement('style');
                st.id = 'a360-com-print-css';
                st.textContent = `
                    #a360-com-print-overlay { position: fixed; inset: 0; z-index: 99999; background: #f1f5f9; overflow-y: auto; -webkit-overflow-scrolling: touch; font-family: 'Outfit', 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.65; }
                    #a360-com-print-overlay .cm-pv-bar { position: sticky; top: 0; z-index: 20; background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 2px 8px rgba(15,23,42,0.05); }
                    #a360-com-print-overlay .cm-pv-btn { display: inline-flex; align-items: center; gap: 7px; border-radius: 11px; padding: 9px 14px; font-size: 13.5px; font-weight: 700; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-family: inherit; }
                    #a360-com-print-overlay .cm-pv-btn.primary { background: #0b4fa3; border-color: #0b4fa3; color: #ffffff; }
                    #a360-com-print-overlay .cm-pv-sheet { max-width: 780px; margin: 20px auto 48px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 38px 42px; box-shadow: 0 6px 24px rgba(15,23,42,0.06); }
                    #a360-com-print-overlay .official-head { display: flex; align-items: center; justify-content: center; gap: 12px; border-bottom: 2px solid #0b4fa3; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
                    #a360-com-print-overlay .official-logo { width: 54px; height: 54px; object-fit: contain; flex-shrink: 0; }
                    #a360-com-print-overlay .official-head-txt { flex: 1; min-width: 0; }
                    #a360-com-print-overlay .official-centro { font-size: clamp(12.5px, 2.5vw, 15.5px); font-weight: 800; color: #0f172a; margin: 0 0 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.01em; }
                    #a360-com-print-overlay .official-dir { font-size: 12.5px; color: #475569; margin: 0 0 6px; }
                    #a360-com-print-overlay .official-doc { font-size: 14.5px; font-weight: 700; color: #0b4fa3; margin: 3px 0 0; outline: none; border-radius: 6px; padding: 2px 6px; }
                    #a360-com-print-overlay .official-date { text-align: right; font-size: 13px; color: #475569; margin-bottom: 18px; }
                    #a360-com-print-overlay .official-body { white-space: pre-line; font-size: 14.5px; color: #1e293b; outline: none; border-radius: 8px; padding: 4px 6px; }
                    #a360-com-print-overlay .official-doc:focus, #a360-com-print-overlay .official-body:focus { background: #f8fafc; box-shadow: 0 0 0 2px #bfdbfe; }
                    #a360-com-print-overlay .official-slip { margin-top: 28px; padding-top: 18px; border-top: 1.5px dashed #94a3b8; font-size: 13px; color: #334155; }
                    #a360-com-print-overlay .slip-lines { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin-top: 26px; }
                    #a360-com-print-overlay .slip-line { border-top: 1px solid #475569; padding-top: 5px; text-align: center; font-size: 12px; color: #475569; }
                    @media (max-width: 600px) {
                        #a360-com-print-overlay .cm-pv-sheet { margin: 12px 10px 36px; padding: 24px 18px; border-radius: 14px; }
                        #a360-com-print-overlay .official-head { flex-direction: column; gap: 8px; }
                        #a360-com-print-overlay .slip-lines { grid-template-columns: 1fr; gap: 24px; }
                    }
                    @media print {
                        body.cm-printing-active > *:not(#a360-com-print-overlay) { display: none !important; }
                        #a360-com-print-overlay { position: static !important; background: #ffffff !important; overflow: visible !important; }
                        #a360-com-print-overlay .cm-pv-bar { display: none !important; }
                        #a360-com-print-overlay .cm-pv-sheet { margin: 0 !important; border: none !important; border-radius: 0 !important; box-shadow: none !important; padding: 12px 18px !important; max-width: 100% !important; }
                    }
                `;
                document.head.appendChild(st);
            }

            const slipHtml = showSlip ? `
                <div class="official-slip">
                    <div style="font-weight:700;color:#0f172a;margin-bottom:6px;">
                        ${doc.tipo === 'acta_reunion' ? 'Constancia de asistencia y conformidad' : 'Talonario de confirmación / autorización'}
                    </div>
                    ${doc.tipo === 'uso_imagen' ? '<div>&#9744; Sí autorizo &nbsp;&nbsp;&nbsp; &#9744; No autorizo el uso institucional de imagen.</div>' : ''}
                    <div class="slip-lines">
                        <div class="slip-line">Nombre del padre, madre o encargado</div>
                        <div class="slip-line">Firma y fecha</div>
                    </div>
                </div>
            ` : '';

            const ov = document.createElement('div');
            ov.id = 'a360-com-print-overlay';
            ov.innerHTML = `
                <div class="cm-pv-bar">
                    <button type="button" class="cm-pv-btn" onclick="Views.ComunicadosPadres.closePrintPreview()">
                        <i data-lucide="arrow-left" style="width:16px;height:16px;"></i>
                        <span>Regresar a Aula 360</span>
                    </button>
                    <button type="button" class="cm-pv-btn primary" title="Imprimir o guardar PDF" aria-label="Imprimir o guardar PDF" onclick="window.print()">
                        <i data-lucide="printer" style="width:16px;height:16px;"></i>
                    </button>
                </div>
                <div class="cm-pv-sheet">
                    <div class="official-head">
                        ${logoUrl ? `<img src="${logoUrl}" alt="Logo institucional" class="official-logo">` : ''}
                        <div class="official-head-txt">
                            <div class="official-centro">${this._esc(centroNombre)}</div>
                            ${centroDir ? `<div class="official-dir">${this._esc(centroDir)}</div>` : ''}
                            <div class="official-doc" contenteditable="true" title="Toca para editar el título" oninput="Views.ComunicadosPadres._onPrintInlineEdit('asunto', this.innerText)">${this._esc(doc.asunto)}</div>
                        </div>
                    </div>
                    <div class="official-date">${this._esc(fechaHoy)}</div>
                    <div class="official-body" contenteditable="true" title="Toca para editar el texto antes de imprimir" oninput="Views.ComunicadosPadres._onPrintInlineEdit('cuerpo', this.innerText)">${this._esc(doc.cuerpo)}</div>
                    ${slipHtml}
                </div>
            `;
            document.body.classList.add('cm-printing-active');
            document.body.appendChild(ov);
            if (window.lucide) lucide.createIcons();
        },

        _onPrintInlineEdit: function (field, value) {
            if (!this.result) return;
            this.result[field] = String(value || '');
            const el = document.getElementById(field === 'asunto' ? 'cm-preview-asunto' : 'cm-preview-cuerpo');
            if (el) el.value = this.result[field];
            this._persistLatest();
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
