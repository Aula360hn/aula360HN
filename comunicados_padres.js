/**
 * comunicados_padres.js — Módulo "Comunicados" (Comunicados a Padres — Aula 360 HN)
 * Tipos: Reunión, Conducta, Felicitación, Aviso, Lo que aprendimos, Otro.
 * Selector de Centro Educativo -> Grado y Sección -> Estudiante,
 * vinculación automática con registros reales del módulo de Conducta,
 * encabezado oficial sin abreviaturas con logotipo institucional,
 * lugares preestablecidos, firma de Maestro Guía, Copiar, WhatsApp, Imprimir/PDF e Historial homologado.
 */
(function () {
    const STORAGE_COM = 'a360_comunicados_padres_v1';
    const STORAGE_LOGOS = 'a360_centro_logos_v1';
    const PROXY_URL_KEY = 'a360_gemini_proxy_url';

    window.Views = window.Views || {};
    Views.ComunicadosPadres = {
        viewMode: 'create', // 'create' | 'history'
        result: null,
        form: null,
        histQuery: '',

        TIPOS: [
            { id: 'reunion', label: 'Convocatoria a reunión' },
            { id: 'conducta', label: 'Reporte de conducta' },
            { id: 'felicitacion', label: 'Felicitación / Mérito' },
            { id: 'progreso', label: 'Informe de progreso académico' },
            { id: 'autorizacion', label: 'Solicitud de autorización' },
            { id: 'materiales', label: 'Solicitud de materiales' },
            { id: 'suspension', label: 'Suspensión de clases' },
            { id: 'salida_temprana', label: 'Salida temprana' },
            { id: 'aviso', label: 'Aviso general' },
            { id: 'otro', label: 'Otro' }
        ],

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
                    seen.set(key, {
                        key: label,
                        label,
                        grado: g,
                        seccion: sec,
                        courseIds: [c.id],
                        centro: cCentro
                    });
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
                tono: 'Formal',      // 'Formal' | 'Cercano'
                idioma: 'Español',   // 'Español' | 'Inglés'
                detalle: '',
                fecha: '',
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
                .cm-wrap { max-width: 780px; margin: 0 auto; padding: 6px 6px 96px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; }
                .cm-hero { background: #ffffff; border: 1px solid #e2e8f0; color: #0f172a; border-radius: 18px; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-shadow: 0 2px 10px rgba(15,23,42,0.04); margin-bottom: 14px; }
                .cm-hero-title { font-size: 18px; font-weight: 800; line-height: 1.2; color: #0f172a; letter-spacing: -0.01em; }
                .cm-hero-sub { font-size: 12.5px; color: #64748b; margin-top: 2px; }
                .cm-hbtn { background: #eff6ff; border: 1px solid #bfdbfe; color: #0b4fa3; border-radius: 999px; padding: 8px 14px; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; white-space: nowrap; transition: background 0.15s, border-color 0.15s; }
                .cm-hbtn:hover { background: #dbeafe; border-color: #93c5fd; }
                .cm-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 16px; margin-bottom: 14px; box-shadow: 0 2px 12px rgba(15,23,42,0.04); }
                .cm-sec-lbl { display: block; font-size: 13px; font-weight: 700; color: #334155; margin-bottom: 7px; }
                .cm-inp, .cm-sel, .cm-ta { width: 100%; box-sizing: border-box; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px 12px; font-size: 13.5px; color: #0f172a; font-family: inherit; outline: none; transition: border-color 0.15s, background 0.15s, box-shadow 0.15s; }
                .cm-inp:focus, .cm-sel:focus, .cm-ta:focus { border-color: #0b4fa3; background: #ffffff; box-shadow: 0 0 0 3px rgba(11,79,163,0.08); }
                .cm-grid-t { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin-bottom: 14px; }
                .cm-tbtn { border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; border-radius: 12px; padding: 10px 12px; font-size: 13px; font-weight: 600; cursor: pointer; text-align: center; transition: all 0.15s ease; }
                .cm-tbtn:hover { border-color: #93c5fd; background: #f0f9ff; color: #0b4fa3; }
                .cm-tbtn.active { background: #0b4fa3; border-color: #0b4fa3; color: #ffffff; font-weight: 700; box-shadow: 0 4px 10px rgba(11,79,163,0.18); }
                .cm-chips { display: flex; flex-wrap: wrap; gap: 8px; }
                .cm-chip { border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; border-radius: 999px; padding: 7px 16px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s ease; }
                .cm-chip:hover { border-color: #93c5fd; color: #0b4fa3; }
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
                .cm-gen-btn { width: 100%; background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%); color: #ffffff; border: none; border-radius: 14px; padding: 13px 16px; font-size: 14.5px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 6px 16px rgba(11,79,163,0.2); transition: transform 0.12s, box-shadow 0.15s; }
                .cm-gen-btn:active { transform: scale(0.99); }
                .cm-gen-btn:disabled { opacity: 0.65; cursor: wait; }
                .cm-result-card { background: #ffffff; border: 1px solid #bae6fd; border-radius: 18px; padding: 16px; margin-bottom: 14px; box-shadow: 0 4px 16px rgba(11,79,163,0.06); }
                .cm-result-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
                .cm-result-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: #0b4fa3; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 999px; padding: 4px 12px; }
                .cm-icon-bar { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
                .cm-ibtn { width: 38px; height: 38px; border-radius: 11px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.15s ease; padding: 0; }
                .cm-ibtn:hover { background: #f1f5f9; border-color: #94a3b8; }
                .cm-ibtn.wa { background: #16a34a; border-color: #16a34a; color: #ffffff; }
                .cm-ibtn.wa:hover { background: #15803d; border-color: #15803d; }
                .cm-ibtn.cp { background: #eff6ff; border-color: #bfdbfe; color: #0b4fa3; }
                .cm-ibtn.cp:hover { background: #dbeafe; }
                .cm-ibtn.pr { background: #f8fafc; border-color: #cbd5e1; color: #334155; }
                .cm-ibtn.del { background: #fef2f2; border-color: #fecaca; color: #dc2626; }
                .cm-ibtn.del:hover { background: #fee2e2; border-color: #fca5a5; }
                .cm-hist-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
                .cm-hist-search-wrap { flex: 1; position: relative; display: flex; align-items: center; }
                .cm-hist-search-inp { width: 100%; box-sizing: border-box; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 999px; padding: 10px 44px 10px 16px; font-size: 13.5px; color: #0f172a; font-family: inherit; outline: none; }
                .cm-hist-search-inp:focus { border-color: #0b4fa3; box-shadow: 0 0 0 3px rgba(11,79,163,0.08); }
                .cm-hist-search-btn { position: absolute; right: 5px; width: 32px; height: 32px; min-width: 32px; min-height: 32px; flex-shrink: 0; border-radius: 50%; border: none; background: #eff6ff; color: #0b4fa3; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
                .cm-hist-empty { background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 18px; padding: 36px 20px; text-align: center; color: #64748b; }
                .cm-hist-empty-ico { width: 58px; height: 58px; min-width: 58px; min-height: 58px; aspect-ratio: 1 / 1; flex-shrink: 0; border-radius: 50%; background: #eff6ff; color: #0b4fa3; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; }
                .cm-hist-item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px 16px; margin-bottom: 10px; box-shadow: 0 2px 8px rgba(15,23,42,0.03); transition: border-color 0.15s; }
                .cm-hist-item:hover { border-color: #bfdbfe; }
                .cm-hist-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; font-size: 12px; color: #64748b; }
                .cm-meta-pill { background: #f1f5f9; color: #475569; border-radius: 999px; padding: 2px 9px; font-size: 11.5px; font-weight: 600; }
                .cm-hist-preview { font-size: 13px; color: #334155; line-height: 1.5; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; margin: 10px 0 12px; }
            `;
        },

        render: function (container) {
            this._injectStyles();
            this._ensureForm();
            const c = container || document.getElementById('content');
            if (!c) return;
            const hist = this._loadHistory();

            const header = `
                <div class="cm-hero">
                    <div>
                        <div class="cm-hero-title">Comunicados</div>
                        <div class="cm-hero-sub">Redacta y gestiona avisos para padres de familia</div>
                    </div>
                    <button type="button" class="cm-hbtn" onclick="Views.ComunicadosPadres.toggleHistory()">
                        <i data-lucide="${this.viewMode === 'history' ? 'plus' : 'history'}" style="width:15px;height:15px;"></i>
                        <span>${this.viewMode === 'history' ? 'Nuevo comunicado' : `Historial (${hist.length})`}</span>
                    </button>
                </div>
            `;

            const body = this.viewMode === 'history' ? this._renderHistory(hist) : this._renderCreator();
            c.innerHTML = `<div class="cm-wrap">${header}${body}</div>`;
            if (window.lucide) lucide.createIcons();
        },

        _renderCreator: function () {
            const f = this.form;
            const centroOpts = this._getCentroOptions();
            const gradeOpts = this._getGradeOptions(f.centro);
            const selectedOpt = gradeOpts.find(o => o.key === f.grado) || null;
            const studentList = this._getStudentsForSelection(f);
            const selectedStudent = studentList.find(s => s.nombre === f.estudiante) || null;
            const lugarPresets = this._getLugarPresets(f.grado);
            const isConductType = f.tipo === 'conducta' || f.tipo === 'felicitacion';
            const showLogistics = f.tipo === 'reunion' || f.incluirCita;
            const centroMeta = this._getCentroMeta(f.centro);

            // Registros reales de conducta del estudiante seleccionado
            const studentRecs = (isConductType && selectedStudent)
                ? this._getStudentConductRecords(f, selectedStudent)
                : [];
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const catalogTypes = (st && typeof st.getConductTypes === 'function') ? st.getConductTypes() : { positivas: [], incidencias: [] };
            const catalogList = f.tipo === 'felicitacion' ? (catalogTypes.positivas || []) : (catalogTypes.incidencias || []);

            return `
                <div class="cm-card">
                    <span class="cm-sec-lbl">Tipo de comunicado</span>
                    <div class="cm-grid-t">
                        ${this.TIPOS.map(t => `<button type="button" class="cm-tbtn ${f.tipo === t.id ? 'active' : ''}" onclick="Views.ComunicadosPadres.onTipoChange('${t.id}')">${t.label}</button>`).join('')}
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
                        <div>
                            <label class="cm-sec-lbl">Estudiante ${isConductType ? '' : '(opcional)'}</label>
                            ${studentList.length ? `
                                <select class="cm-sel" onchange="Views.ComunicadosPadres.onStudentChange(this.value)">
                                    <option value="">${isConductType ? 'Seleccionar estudiante...' : 'Todo el grado / Padres de familia'}</option>
                                    ${studentList.map(s => `<option value="${this._esc(s.nombre)}" ${f.estudiante === s.nombre ? 'selected' : ''}>${this._esc(s.nombre)}</option>`).join('')}
                                </select>
                            ` : `<input class="cm-inp" placeholder="${f.centro && f.grado ? 'Nombre del estudiante' : 'Selecciona centro y grado para ver el listado'}" value="${this._esc(f.estudiante)}" oninput="Views.ComunicadosPadres.form.estudiante=this.value">`}
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Firma del docente</label>
                            <input class="cm-inp" value="${this._esc(f.docente)}" oninput="Views.ComunicadosPadres.form.docente=this.value">
                        </div>
                    </div>

                    ${isConductType ? `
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
                                        ? (f.tipo === 'felicitacion' ? 'No tiene méritos previos en el módulo de Conducta. Puedes agregar uno del catálogo:' : 'No tiene incidencias previas en el módulo de Conducta. Puedes seleccionar una del catálogo:')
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

                    <div style="margin-bottom:12px;">
                        <label class="cm-sec-lbl">Detalle o motivo adicional (opcional)</label>
                        <textarea class="cm-ta" rows="2" placeholder="Ej. Observaciones específicas, acuerdos o indicaciones para la familia..." oninput="Views.ComunicadosPadres.form.detalle=this.value">${this._esc(f.detalle)}</textarea>
                    </div>

                    ${f.tipo !== 'reunion' ? `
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
                                    <input type="date" class="cm-inp" value="${this._esc(f.fecha)}" oninput="Views.ComunicadosPadres.form.fecha=this.value">
                                </div>
                                <div>
                                    <label class="cm-sec-lbl">Hora</label>
                                    <input type="time" class="cm-inp" value="${this._esc(f.hora)}" oninput="Views.ComunicadosPadres.form.hora=this.value">
                                </div>
                            </div>
                        </div>
                        ${f.lugarTipo === 'otro' ? `
                            <div style="margin-bottom:12px;">
                                <label class="cm-sec-lbl">Especificar lugar</label>
                                <input class="cm-inp" placeholder="Ej. Cancha techada, Biblioteca..." value="${this._esc(f.lugarCustom)}" oninput="Views.ComunicadosPadres.form.lugarCustom=this.value;Views.ComunicadosPadres.form.lugar=this.value">
                            </div>
                        ` : ''}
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
                                <button type="button" class="cm-ibtn pr" title="Imprimir o guardar PDF" aria-label="Imprimir o guardar PDF" onclick="Views.ComunicadosPadres.printDoc()">
                                    <i data-lucide="printer" style="width:17px;height:17px;"></i>
                                </button>
                            </div>
                        </div>
                        <div style="margin-bottom:10px;">
                            <label class="cm-sec-lbl">Asunto</label>
                            <input class="cm-inp" style="font-weight:700;background:#ffffff;" value="${this._esc(this.result.asunto)}" oninput="Views.ComunicadosPadres.result.asunto=this.value;Views.ComunicadosPadres._persistLatest()">
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Cuerpo del comunicado</label>
                            <textarea class="cm-ta" rows="11" style="background:#ffffff;line-height:1.55;" oninput="Views.ComunicadosPadres.result.cuerpo=this.value;Views.ComunicadosPadres._persistLatest()">${this._esc(this.result.cuerpo)}</textarea>
                        </div>
                    </div>
                ` : ''}
            `;
        },

        _renderHistory: function (hist) {
            const q = (this.histQuery || '').trim().toLowerCase();
            const filtered = q
                ? hist.map((item, idx) => ({ item, idx })).filter(({ item }) =>
                    String(item.asunto || '').toLowerCase().includes(q) ||
                    String(item.cuerpo || '').toLowerCase().includes(q) ||
                    String(item.tono || '').toLowerCase().includes(q) ||
                    String(item.idioma || '').toLowerCase().includes(q)
                )
                : hist.map((item, idx) => ({ item, idx }));

            const searchBar = `
                <div class="cm-hist-bar">
                    <div class="cm-hist-search-wrap">
                        <input type="text" class="cm-hist-search-inp" placeholder="Buscar en comunicados guardados..." value="${this._esc(this.histQuery)}" oninput="Views.ComunicadosPadres.setHistQuery(this.value)">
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
                            <i data-lucide="${hist.length ? 'search-x' : 'file-text'}" style="width:24px;height:24px;"></i>
                        </div>
                        <div style="font-size:15px;font-weight:700;color:#1e293b;margin-bottom:4px;">
                            ${hist.length ? 'Sin resultados para tu búsqueda' : 'No hay comunicados guardados'}
                        </div>
                        <div style="font-size:13px;color:#64748b;">
                            ${hist.length ? 'Prueba con otro asunto o palabra clave.' : 'Los comunicados que generes aparecerán organizados aquí.'}
                        </div>
                    </div>
                `;
            }

            const tipoMap = {};
            this.TIPOS.forEach(t => { tipoMap[t.id] = t.label; });

            return `
                ${searchBar}
                ${filtered.map(({ item, idx }) => {
                    const fechaStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
                    const tipoLbl = tipoMap[item.tipo] || '';
                    return `
                        <div class="cm-hist-item">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                                <div style="min-width:0;flex:1;">
                                    <div style="font-weight:700;font-size:14.5px;color:#0f172a;line-height:1.3;">${this._esc(item.asunto || 'Comunicado')}</div>
                                    <div class="cm-hist-meta">
                                        ${tipoLbl ? `<span class="cm-meta-pill">${this._esc(tipoLbl)}</span>` : ''}
                                        ${item.tono ? `<span class="cm-meta-pill">${this._esc(item.tono)}</span>` : ''}
                                        ${item.idioma ? `<span class="cm-meta-pill">${this._esc(item.idioma)}</span>` : ''}
                                        ${fechaStr ? `<span>${this._esc(fechaStr)}</span>` : ''}
                                    </div>
                                </div>
                                <div class="cm-icon-bar" style="flex-shrink:0;">
                                    <button type="button" class="cm-ibtn cp" title="Abrir y editar" aria-label="Abrir y editar" onclick="Views.ComunicadosPadres.reuseHistory(${idx})">
                                        <i data-lucide="pencil" style="width:15px;height:15px;"></i>
                                    </button>
                                    <button type="button" class="cm-ibtn wa" title="Compartir por WhatsApp" aria-label="Compartir por WhatsApp" onclick="Views.ComunicadosPadres.sendHistoryWA(${idx})">
                                        <i data-lucide="share-2" style="width:15px;height:15px;"></i>
                                    </button>
                                    <button type="button" class="cm-ibtn pr" title="Imprimir o PDF" aria-label="Imprimir o PDF" onclick="Views.ComunicadosPadres.printHistory(${idx})">
                                        <i data-lucide="printer" style="width:15px;height:15px;"></i>
                                    </button>
                                    <button type="button" class="cm-ibtn del" title="Eliminar" aria-label="Eliminar" onclick="Views.ComunicadosPadres.deleteHistory(${idx})">
                                        <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
                                    </button>
                                </div>
                            </div>
                            <div class="cm-hist-preview">${this._esc(item.cuerpo)}</div>
                        </div>
                    `;
                }).join('')}
            `;
        },

        setField: function (k, v) {
            this._ensureForm();
            this.form[k] = v;
            this.render();
        },

        onTipoChange: function (val) {
            this._ensureForm();
            this.form.tipo = val;
            this.form.incluirCita = false;
            this.form.extraConductLabels = [];
            this._syncSelectedConductForStudent();
            this.render();
        },

        onCentroChange: function (val) {
            this._ensureForm();
            this.form.centro = val;
            this.form.grado = '';
            this.form.estudiante = '';
            this.form.selectedConductIds = [];
            this.form.lugar = this._resolveLugarText(this.form);
            this.render();
        },

        onGradeChange: function (val) {
            this._ensureForm();
            this.form.grado = val;
            this.form.estudiante = '';
            this.form.selectedConductIds = [];
            this.form.lugar = this._resolveLugarText(this.form);
            this.render();
        },

        onStudentChange: function (val) {
            this._ensureForm();
            this.form.estudiante = val;
            this._syncSelectedConductForStudent();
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
        },

        addCatalogConduct: function (label) {
            const f = this._ensureForm();
            if (label && !f.extraConductLabels.includes(label)) {
                f.extraConductLabels.push(label);
                this.render();
            }
        },

        removeCatalogConduct: function (idx) {
            const f = this._ensureForm();
            f.extraConductLabels.splice(idx, 1);
            this.render();
        },

        onLugarChange: function (val) {
            this._ensureForm();
            this.form.lugarTipo = val;
            this.form.lugar = this._resolveLugarText(this.form);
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
                lugar: f.lugar,
                centroRaw: meta.rawNombre,
                centro: meta.nombre,
                direccion: meta.direccion,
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
            const isIndividual = Boolean(stuName) || f.tipo === 'conducta' || f.tipo === 'felicitacion' || f.tipo === 'progreso';
            const includeAppointment = (f.tipo === 'reunion') || Boolean(f.incluirCita);
            const lugarVal = this._resolveLugarText(f);
            const fechaHum = this._formatHumanDateEs(f.fecha);
            const horaHum = this._formatHumanTime(f.hora);

            const cargoEs = f.grado ? `Maestro Guía de ${f.grado}` : 'Maestro Guía';
            const cargoEn = f.grado ? `Homeroom Teacher — ${f.grado}` : 'Homeroom Teacher';

            const buildCitaParagraphEs = () => {
                if (!includeAppointment) return '';
                const fechaPart = fechaHum ? ` el día ${fechaHum}` : '';
                const horaPart = horaHum ? ` a las ${horaHum}` : '';
                const lugarPart = lugarVal ? ` en ${lugarVal}` : '';
                const whenWhere = `${fechaPart}${horaPart}${lugarPart}`;

                if (f.tipo === 'conducta' || f.tipo === 'progreso') {
                    if (whenWhere) {
                        return isClose
                            ? `Por lo tanto, le solicito de manera atenta presentarse${whenWhere}, con el fin de conversar personalmente sobre esta situación y establecer acuerdos conjuntos en beneficio de ${suHijoEs}.`
                            : `Por lo tanto, se le convoca en debida forma a presentarse${whenWhere}, con el propósito de dialogar personalmente sobre esta situación y establecer acuerdos conjuntos en beneficio de ${suHijoEs}.`;
                    }
                    return isClose
                        ? `Por lo tanto, le solicito coordinar una breve reunión en el centro educativo para conversar personalmente y llegar a acuerdos en beneficio de ${suHijoEs}; le confirmaré la fecha y hora por este medio.`
                        : `Por lo tanto, se le convoca a sostener una reunión de seguimiento en el centro educativo para establecer acuerdos conjuntos en beneficio de ${suHijoEs}; la fecha y hora exactas le serán confirmadas oportunamente.`;
                }
                if (whenWhere) {
                    return `La reunión se llevará a cabo${whenWhere}.`;
                }
                return 'La fecha, hora y lugar se los confirmaré oportunamente por este mismo medio.';
            };

            const buildCitaParagraphEn = () => {
                if (!includeAppointment) return '';
                const whenWhere = [f.fecha ? `on ${f.fecha}` : '', f.hora ? `at ${f.hora}` : '', lugarVal ? `at ${lugarVal}` : ''].filter(Boolean).join(' ');
                if (f.tipo === 'conducta' || f.tipo === 'progreso') {
                    return whenWhere
                        ? `Therefore, you are formally requested to attend a meeting ${whenWhere} to discuss this matter personally and reach joint agreements in support of your child’s progress.`
                        : 'Therefore, you are kindly requested to attend a brief follow-up meeting; I will confirm the date and time through this channel.';
                }
                return whenWhere ? `The meeting will take place ${whenWhere}.` : 'The date, time, and location will be confirmed shortly.';
            };

            const condBlockEs = (conductLines && conductLines.length)
                ? `${f.tipo === 'felicitacion' ? 'Méritos y aspectos destacados:' : 'Aspectos registrados en el seguimiento de conducta:'}\n${conductLines.join('\n')}`
                : '';
            const condBlockEn = (conductLines && conductLines.length)
                ? `${f.tipo === 'felicitacion' ? 'Recognized merits:' : 'Recorded behavior items:'}\n${conductLines.join('\n')}`
                : '';

            if (isEn) {
                const titles = {
                    reunion: 'Parent-Teacher Meeting Invitation',
                    conducta: 'Student Behavior Report',
                    felicitacion: 'Student Recognition & Congratulations',
                    progreso: 'Academic Progress Report',
                    autorizacion: 'Parent Authorization Request',
                    materiales: 'School Materials Notice',
                    suspension: 'Notice of Class Suspension',
                    salida_temprana: 'Early Dismissal Notice',
                    aviso: 'General School Notice',
                    otro: 'School Communication'
                };
                const greet = isIndividual
                    ? (isClose ? 'Dear parent or guardian,\n\nWarm greetings.' : 'Dear Parent or Guardian,\n\nPlease receive a respectful greeting.')
                    : (isClose ? 'Dear parents and families,\n\nWarm greetings.' : 'Dear Parents and Guardians,\n\nPlease receive a respectful greeting.');
                const stuRef = stuName ? `student ${stuName}` : 'your child';
                const defaultEn = {
                    reunion: `I cordially invite you to a parent-teacher meeting${gradoTxt} to review our students’ academic progress and coordinate our joint support.`,
                    conducta: `I am writing to share a follow-up regarding the behavior and classroom conduct of ${stuRef}${gradoTxt}, with the aim of working together on their holistic development.`,
                    felicitacion: `I am delighted to congratulate you on the dedication, responsibility, and positive attitude shown by ${stuRef}${gradoTxt}.`,
                    progreso: `I am writing to share an academic progress update regarding ${stuRef}${gradoTxt}, so we can continue strengthening their learning together.`,
                    autorizacion: `I am writing to request your signed authorization for the participation of ${stuRef}${gradoTxt} in an upcoming educational activity organized by the school.`,
                    materiales: `I am writing to inform you about the materials required for our upcoming classroom activities${gradoTxt}, so students can come prepared.`,
                    suspension: `I am writing to inform you that classes${gradoTxt} will be temporarily suspended as indicated below, and will resume according to official school instructions.`,
                    salida_temprana: `I am writing to inform you that students${gradoTxt} will have an early dismissal, so please arrange timely pickup.`,
                    aviso: `I am sharing an important notice regarding our upcoming school activities${gradoTxt}.`,
                    otro: `I am reaching out to share important information regarding the educational process${gradoTxt}.`
                };
                const parts = [greet, defaultEn[f.tipo] || defaultEn.otro];
                if (condBlockEn) parts.push(condBlockEn);
                if (f.detalle) parts.push(f.detalle);
                const citaEn = buildCitaParagraphEn();
                if (citaEn) parts.push(citaEn);
                parts.push(f.tipo === 'reunion'
                    ? 'Your attendance is very valuable for supporting each student’s learning on time.'
                    : 'Thank you in advance for your continued support and partnership.');
                parts.push(`Sincerely,\n${f.docente}\n${cargoEn}\n${centroFull}`);
                return { asunto: titles[f.tipo] || titles.otro, cuerpo: parts.join('\n\n') };
            }

            const titlesEs = {
                reunion: 'Convocatoria a reunión de padres de familia',
                conducta: 'Reporte de conducta y convivencia',
                felicitacion: 'Felicitación y reconocimiento al mérito',
                progreso: 'Informe de progreso académico',
                autorizacion: 'Solicitud de autorización',
                materiales: 'Solicitud de materiales escolares',
                suspension: 'Aviso de suspensión de clases',
                salida_temprana: 'Aviso de salida temprana',
                aviso: 'Aviso general para padres de familia',
                otro: 'Comunicado escolar'
            };
            const saludo = isIndividual
                ? (isClose
                    ? 'Estimado padre o madre de familia,\n\nEspero que usted y su familia se encuentren muy bien.'
                    : 'Estimado padre, madre o encargado de familia,\n\nReciba un cordial y respetuoso saludo.')
                : (isClose
                    ? 'Estimados padres de familia,\n\nEspero que se encuentren muy bien.'
                    : 'Estimados padres de familia,\n\nReciban un cordial y respetuoso saludo.');

            const defaultBody = isClose ? {
                reunion: `Le escribo con mucho aprecio para invitarle a una reunión de padres de familia${gradoTxt}, donde conversaremos sobre cómo van avanzando sus hijos y cómo podemos apoyarlos juntos.`,
                conducta: `Le escribo de manera cercana para compartirle un seguimiento sobre el comportamiento y la convivencia en el aula ${stuDelEs}${gradoTxt}, con el deseo de apoyarle juntos en su formación.`,
                felicitacion: `Le escribo con mucha alegría para felicitarle por la dedicación, responsabilidad y excelente actitud demostrada en clase por ${stuPorEs}${gradoTxt}. ¡Gracias por ese gran apoyo desde casa!`,
                progreso: `Le escribo para compartirle cómo va avanzando el rendimiento académico ${stuDelEs}${gradoTxt}, con el propósito de seguir acompañando su aprendizaje juntos.`,
                autorizacion: `Le escribo para solicitar su autorización para que ${stuPorEs}${gradoTxt} pueda participar en una actividad educativa programada por el centro.`,
                materiales: `Le escribo para comentarle sobre los materiales que necesitaremos en clase${gradoTxt}, con el fin de que su hijo pueda venir preparado y aprovechar mejor la actividad.`,
                suspension: `Le escribo para informarle de manera oportuna sobre la suspensión temporal de clases${gradoTxt}, con el fin de que pueda tomar las previsiones necesarias en casa.`,
                salida_temprana: `Le escribo para avisarle con anticipación que los estudiantes${gradoTxt} tendrán salida temprana, por lo que le agradezco coordinar su retiro puntual.`,
                aviso: `Le escribo para compartirle un aviso importante sobre nuestras próximas actividades escolares${gradoTxt}.`,
                otro: `Le escribo para compartirle una información importante relacionada con el proceso educativo${gradoTxt}.`
            } : {
                reunion: `Me dirijo a ustedes para invitarles cordialmente a una reunión de padres de familia${gradoTxt}, con el propósito de analizar el avance académico de los estudiantes y establecer acuerdos de acompañamiento conjunto.`,
                conducta: `Me dirijo a usted con el propósito de presentarle un reporte de seguimiento sobre el comportamiento y la convivencia en el aula ${stuDelEs}${gradoTxt}, a fin de fortalecer en conjunto su formación integral.`,
                felicitacion: `Me dirijo a usted con especial satisfacción para felicitarle por la dedicación, responsabilidad y destacada actitud demostrada en clase por ${stuPorEs}${gradoTxt}. Le animo a continuar respaldando este esfuerzo desde el hogar.`,
                progreso: `Me dirijo a usted con el propósito de informarle sobre el progreso y rendimiento académico ${stuDelEs}${gradoTxt}, a fin de coordinar oportunamente las acciones de acompañamiento necesarias.`,
                autorizacion: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} con el propósito de solicitar su autorización formal para la participación ${stuDelEs}${gradoTxt} en la actividad educativa organizada por el centro.`,
                materiales: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para informarle${isIndividual ? '' : 's'} los materiales escolares requeridos para las próximas actividades académicas${gradoTxt}, agradeciendo su apoyo para que sean presentados a tiempo.`,
                suspension: `Me dirijo a ustedes para comunicarles oficialmente la suspensión temporal de clases${gradoTxt}, agradeciendo tomar las medidas correspondientes mientras se reanudan las actividades académicas.`,
                salida_temprana: `Me dirijo a ustedes para comunicarles oficialmente que los estudiantes${gradoTxt} tendrán salida temprana, por lo que les agradezco prever el retiro puntual de sus hijos.`,
                aviso: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para comunicarle${isIndividual ? '' : 's'} un aviso importante relacionado con la organización de las actividades escolares${gradoTxt}.`,
                otro: `Me dirijo a ${isIndividual ? 'usted' : 'ustedes'} para remitirle${isIndividual ? '' : 's'} información relevante sobre el proceso educativo${gradoTxt}.`
            };
            const cierre = f.tipo === 'reunion'
                ? (isClose
                    ? 'Su presencia es muy importante para acompañar a tiempo el aprendizaje de cada estudiante. Si no le es posible asistir, por favor avíseme para coordinar otro momento.'
                    : 'Su presencia es fundamental para acompañar oportunamente el proceso de aprendizaje. En caso de no poder asistir, le agradeceré notificarlo con anticipación para reprogramar la atención.')
                : (f.tipo === 'autorizacion'
                    ? 'Le agradeceré devolver la presente autorización firmada o confirmar su aprobación por este mismo medio.'
                    : (f.tipo === 'suspension' || f.tipo === 'salida_temprana'
                        ? 'Agradezco su comprensión, puntualidad y estar atento(a) a cualquier nueva indicación oficial del centro educativo.'
                        : (isIndividual
                            ? (isClose
                                ? `Muchas gracias por su atención, el diálogo en casa y el apoyo constante para el bienestar de ${suHijoEs}.`
                                : `Agradezco de antemano su atención, el acompañamiento en casa y su apoyo constante para el bienestar y aprovechamiento escolar de ${suHijoEs}.`)
                            : 'Agradezco de antemano su compromiso, comunicación y apoyo constante.')));

            const parts = [saludo, defaultBody[f.tipo] || defaultBody.otro];
            if (condBlockEs) parts.push(condBlockEs);
            if (f.detalle) parts.push(f.detalle);
            const citaEs = buildCitaParagraphEs();
            if (citaEs) parts.push(citaEs);
            parts.push(cierre);
            parts.push(`Atentamente,\n${f.docente}\n${cargoEs}\n${centroFull}`);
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
            this.viewMode = 'create';
            this.render();
        },

        deleteHistory: function (idx) {
            const hist = this._loadHistory();
            hist.splice(idx, 1);
            this._saveHistory(hist);
            this.render();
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

            if (!document.getElementById('a360-com-print-css')) {
                const st = document.createElement('style');
                st.id = 'a360-com-print-css';
                st.textContent = `
                    #a360-com-print-overlay { position: fixed; inset: 0; z-index: 99999; background: #f1f5f9; overflow-y: auto; -webkit-overflow-scrolling: touch; font-family: 'Outfit', 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.65; }
                    #a360-com-print-overlay .cm-pv-bar { position: sticky; top: 0; z-index: 20; background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 2px 8px rgba(15,23,42,0.05); }
                    #a360-com-print-overlay .cm-pv-btn { display: inline-flex; align-items: center; gap: 7px; border-radius: 11px; padding: 9px 14px; font-size: 13.5px; font-weight: 700; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-family: inherit; }
                    #a360-com-print-overlay .cm-pv-btn.primary { background: #0b4fa3; border-color: #0b4fa3; color: #ffffff; }
                    #a360-com-print-overlay .cm-pv-sheet { max-width: 780px; margin: 20px auto 48px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 38px 42px; box-shadow: 0 6px 24px rgba(15,23,42,0.06); }
                    #a360-com-print-overlay .official-head { display: flex; align-items: center; justify-content: center; gap: 16px; border-bottom: 2px solid #0b4fa3; padding-bottom: 14px; margin-bottom: 22px; text-align: center; }
                    #a360-com-print-overlay .official-logo { width: 68px; height: 68px; object-fit: contain; flex-shrink: 0; }
                    #a360-com-print-overlay .official-head-txt { flex: 1; }
                    #a360-com-print-overlay .official-centro { font-size: 19px; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
                    #a360-com-print-overlay .official-dir { font-size: 13px; color: #475569; margin: 0 0 8px; }
                    #a360-com-print-overlay .official-doc { font-size: 15.5px; font-weight: 700; color: #0b4fa3; margin: 4px 0 0; }
                    #a360-com-print-overlay .official-date { text-align: right; font-size: 13px; color: #475569; margin-bottom: 18px; }
                    #a360-com-print-overlay .official-body { white-space: pre-line; font-size: 14.5px; color: #1e293b; }
                    @media (max-width: 600px) {
                        #a360-com-print-overlay .cm-pv-sheet { margin: 12px 10px 36px; padding: 24px 18px; border-radius: 14px; }
                        #a360-com-print-overlay .official-head { flex-direction: column; gap: 8px; }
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
                            <div class="official-doc">${this._esc(doc.asunto)}</div>
                        </div>
                    </div>
                    <div class="official-date">${this._esc(fechaHoy)}</div>
                    <div class="official-body">${this._esc(doc.cuerpo)}</div>
                </div>
            `;
            document.body.classList.add('cm-printing-active');
            document.body.appendChild(ov);
            if (window.lucide) lucide.createIcons();
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
