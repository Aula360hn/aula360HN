/**
 * comunicados_padres.js — Módulo "Comunicados" (Comunicados a Padres — Aula 360 HN)
 * Tipos: Reunión, Conducta, Felicitación, Aviso, Lo que aprendimos, Otro.
 * Tono (Formal / Cercano), Idioma (Español / Inglés), selector dinámico de Grado y Sección,
 * lugares preestablecidos, Copiar, WhatsApp, Imprimir/PDF e Historial homologado.
 */
(function () {
    const STORAGE_COM = 'a360_comunicados_padres_v1';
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
            { id: 'aviso', label: 'Aviso general' },
            { id: 'aprendimos', label: 'Lo que aprendimos' },
            { id: 'otro', label: 'Otro' }
        ],

        _getGradeOptions: function () {
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const cursos = (st && st.data && Array.isArray(st.data.cursos)) ? st.data.cursos : [];
            const seen = new Map();
            cursos.forEach(c => {
                if (!c) return;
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
                        centro: c.centroEducativo || ''
                    });
                } else {
                    const entry = seen.get(key);
                    if (c.id && !entry.courseIds.includes(c.id)) entry.courseIds.push(c.id);
                }
            });
            return Array.from(seen.values());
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
            const nombre = (match && match.nombre) || centroNombre || cfg.centroEducativo || 'Centro Educativo';
            const dirParts = [];
            const dirDirect = (match && (match.direccion || match.ubicacion || match.colonia || match.barrio)) || cfg.direccion || pd.direccion || '';
            const muni = (match && (match.municipio || match.ciudad)) || cfg.municipio || pd.municipio || '';
            const depto = (match && match.departamento) || cfg.departamento || pd.departamento || '';
            if (dirDirect) dirParts.push(String(dirDirect).trim());
            if (muni && !dirParts.join(' ').toLowerCase().includes(String(muni).trim().toLowerCase())) dirParts.push(String(muni).trim());
            if (depto && !dirParts.join(' ').toLowerCase().includes(String(depto).trim().toLowerCase())) dirParts.push(String(depto).trim());
            return {
                nombre: String(nombre || 'Centro Educativo').trim(),
                direccion: dirParts.filter(Boolean).join(', ')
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
            const centro = (c && c.centroEducativo) || (Array.isArray(sd.centrosEducativos) && sd.centrosEducativos[0] && (sd.centrosEducativos[0].nombre || sd.centrosEducativos[0])) || cfg.centroEducativo || 'Centro Educativo';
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
                grado: '',
                estudiante: '',
                docente,
                centro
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
                /* Historial homologado con Jornalización / Planificación / Evaluación */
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
            const gradeOpts = this._getGradeOptions();
            const selectedOpt = gradeOpts.find(o => o.key === f.grado) || null;
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const activeCourse = (st && st.getActiveCourse) ? st.getActiveCourse() : null;
            const allStudents = (st && st.data && Array.isArray(st.data.estudiantes)) ? st.data.estudiantes : [];
            let students = [];
            if (selectedOpt) {
                students = allStudents.filter(s => selectedOpt.courseIds.includes(s.cursoId));
            } else if (activeCourse) {
                const activeGradeOpt = gradeOpts.find(o => o.courseIds.includes(activeCourse.id));
                students = activeGradeOpt
                    ? allStudents.filter(s => activeGradeOpt.courseIds.includes(s.cursoId))
                    : allStudents.filter(s => s.cursoId === activeCourse.id);
            }
            const uniqueStudents = [];
            const seenNames = new Set();
            students.forEach(s => {
                const nm = String(s.nombreCompleto || s.nombre || '').trim();
                if (nm && !seenNames.has(nm.toLowerCase())) {
                    seenNames.add(nm.toLowerCase());
                    uniqueStudents.push(nm);
                }
            });
            uniqueStudents.sort((a, b) => a.localeCompare(b, 'es'));

            const lugarPresets = this._getLugarPresets(f.grado);

            return `
                <div class="cm-card">
                    <span class="cm-sec-lbl">Tipo de comunicado</span>
                    <div class="cm-grid-t">
                        ${this.TIPOS.map(t => `<button type="button" class="cm-tbtn ${f.tipo === t.id ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('tipo','${t.id}')">${t.label}</button>`).join('')}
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

                    <div style="margin-bottom:14px;">
                        <label class="cm-sec-lbl">Detalle o motivo del comunicado</label>
                        <textarea class="cm-ta" rows="3" placeholder="Ej. Conversar sobre el avance del parcial, acuerdos finales, felicitación por su desempeño..." oninput="Views.ComunicadosPadres.form.detalle=this.value">${this._esc(f.detalle)}</textarea>
                    </div>

                    <div class="cm-divider"></div>

                    <div class="cm-grid2" style="margin-bottom:12px;">
                        <div>
                            <label class="cm-sec-lbl">Grado y sección</label>
                            <select class="cm-sel" onchange="Views.ComunicadosPadres.onGradeChange(this.value)">
                                <option value="">Seleccionar grado y sección...</option>
                                ${gradeOpts.map(o => `<option value="${this._esc(o.key)}" ${f.grado === o.key ? 'selected' : ''}>${this._esc(o.label)}</option>`).join('')}
                                ${f.grado && !selectedOpt ? `<option value="${this._esc(f.grado)}" selected>${this._esc(f.grado)}</option>` : ''}
                            </select>
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Lugar</label>
                            <select class="cm-sel" onchange="Views.ComunicadosPadres.onLugarChange(this.value)">
                                ${lugarPresets.map(p => `<option value="${p.id}" ${f.lugarTipo === p.id ? 'selected' : ''}>${this._esc(p.label)}</option>`).join('')}
                            </select>
                        </div>
                    </div>

                    ${f.lugarTipo === 'otro' ? `
                        <div style="margin-bottom:12px;">
                            <label class="cm-sec-lbl">Especificar lugar</label>
                            <input class="cm-inp" placeholder="Ej. Cancha techada, Dirección, Biblioteca..." value="${this._esc(f.lugarCustom)}" oninput="Views.ComunicadosPadres.form.lugarCustom=this.value;Views.ComunicadosPadres.form.lugar=this.value">
                        </div>
                    ` : ''}

                    <div class="cm-grid2" style="margin-bottom:12px;">
                        <div>
                            <label class="cm-sec-lbl">Fecha (opcional)</label>
                            <input type="date" class="cm-inp" value="${this._esc(f.fecha)}" oninput="Views.ComunicadosPadres.form.fecha=this.value">
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Hora (opcional)</label>
                            <input type="time" class="cm-inp" value="${this._esc(f.hora)}" oninput="Views.ComunicadosPadres.form.hora=this.value">
                        </div>
                    </div>

                    <div class="cm-grid2" style="margin-bottom:16px;">
                        <div>
                            <label class="cm-sec-lbl">Estudiante (opcional)</label>
                            ${uniqueStudents.length ? `
                                <select class="cm-sel" onchange="Views.ComunicadosPadres.form.estudiante=this.value">
                                    <option value="">Todo el grado / Padres de familia</option>
                                    ${uniqueStudents.map(nm => `<option value="${this._esc(nm)}" ${f.estudiante === nm ? 'selected' : ''}>${this._esc(nm)}</option>`).join('')}
                                </select>
                            ` : `<input class="cm-inp" placeholder="${f.grado ? 'Nombre del estudiante (opcional)' : 'Selecciona un grado o escribe el nombre'}" value="${this._esc(f.estudiante)}" oninput="Views.ComunicadosPadres.form.estudiante=this.value">`}
                        </div>
                        <div>
                            <label class="cm-sec-lbl">Firma del docente</label>
                            <input class="cm-inp" value="${this._esc(f.docente)}" oninput="Views.ComunicadosPadres.form.docente=this.value">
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
                            <textarea class="cm-ta" rows="10" style="background:#ffffff;line-height:1.55;" oninput="Views.ComunicadosPadres.result.cuerpo=this.value;Views.ComunicadosPadres._persistLatest()">${this._esc(this.result.cuerpo)}</textarea>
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

        onGradeChange: function (val) {
            this._ensureForm();
            this.form.grado = val;
            this.form.estudiante = '';
            const gradeOpts = this._getGradeOptions();
            const found = gradeOpts.find(o => o.key === val);
            if (found && found.centro) this.form.centro = found.centro;
            this.form.lugar = this._resolveLugarText(this.form);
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
            const c = document.getElementById('content');
            if (!c) return;
            const hist = this._loadHistory();
            const wrap = c.querySelector('.cm-wrap');
            if (!wrap) { this.render(); return; }
            const inp = c.querySelector('.cm-hist-search-inp');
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

            let gen = null;
            const proxyUrl = (localStorage.getItem(PROXY_URL_KEY) || '').trim();
            if (proxyUrl) {
                try {
                    const res = await fetch(proxyUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ task: 'comunicado', ...f })
                    });
                    const json = await res.json();
                    if (json && json.ok && json.data && json.data.cuerpo) gen = json.data;
                } catch (_) {}
            }

            if (!gen) gen = this._buildLocalComunicado(f);

            const meta = this._getCentroMeta(f.centro);
            const rec = {
                id: 'com_' + Date.now(),
                createdAt: new Date().toISOString(),
                tipo: f.tipo,
                tono: f.tono,
                idioma: f.idioma,
                grado: f.grado,
                lugar: f.lugar,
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

        _buildLocalComunicado: function (f) {
            const isEn = f.idioma === 'Inglés';
            const isClose = f.tono === 'Cercano';
            const gradoTxt = f.grado ? (isEn ? ` (${f.grado})` : ` de ${f.grado}`) : '';
            const stuTxt = f.estudiante ? (isEn ? ` regarding ${f.estudiante}` : ` respecto a su hijo(a) ${f.estudiante}`) : '';
            const lugarVal = this._resolveLugarText(f);
            const hasLog = f.fecha || f.hora || lugarVal;
            const logLineEs = hasLog
                ? `Detalles de la cita:${f.fecha ? '\n• Fecha: ' + f.fecha : ''}${f.hora ? '\n• Hora: ' + f.hora : ''}${lugarVal ? '\n• Lugar: ' + lugarVal : ''}`
                : 'La fecha, hora y lugar se los confirmaremos por este mismo medio y/o en el cuaderno de comunicación de su hijo o hija.';
            const logLineEn = hasLog
                ? `Details:${f.fecha ? '\n• Date: ' + f.fecha : ''}${f.hora ? '\n• Time: ' + f.hora : ''}${lugarVal ? '\n• Location: ' + lugarVal : ''}`
                : 'The exact date, time, and location will be confirmed through this channel and/or your child’s school notebook.';

            if (isEn) {
                const titles = {
                    reunion: 'Parent-Teacher Meeting Invitation',
                    conducta: 'Student Behavior Report',
                    felicitacion: 'Student Recognition & Congratulations',
                    aviso: 'General School Notice',
                    aprendimos: 'What We Learned in Class',
                    otro: 'School Communication'
                };
                const greet = isClose ? 'Dear parents and families,\n\nWarm greetings!' : 'Dear Parents and Guardians,\n\nPlease receive a respectful greeting.';
                const detail = f.detalle ? f.detalle : `We would like to share important updates about our students’ learning progress${gradoTxt} and coordinate our joint support.`;
                const body = `${greet}\n\n${detail}${stuTxt ? ' (' + f.estudiante + ')' : ''}.\n\n${f.tipo === 'reunion' || hasLog ? logLineEn + '\n\n' : ''}Your presence and partnership are very valuable for our students’ success. If you have any questions, please feel free to reach out.\n\nWarm regards,\n${f.docente}\n${f.centro}`;
                return { asunto: titles[f.tipo] || titles.otro, cuerpo: body };
            }

            const titlesEs = {
                reunion: 'Convocatoria a reunión de padres de familia',
                conducta: 'Reporte de conducta y convivencia',
                felicitacion: 'Felicitación y reconocimiento al mérito',
                aviso: 'Aviso general para padres de familia',
                aprendimos: 'Lo que aprendimos hoy en clase',
                otro: 'Comunicado escolar'
            };
            const saludo = isClose
                ? 'Queridos padres y madres de familia,\n\n¡Reciban un afectuoso saludo!'
                : 'Estimados padres de familia,\n\nReciban un cordial y respetuoso saludo.';
            const defaultBody = {
                reunion: `Les invitamos cordialmente a participar en una reunión de padres de familia${gradoTxt} con el fin de conversar sobre el avance académico de sus hijos e hijas y acordar acciones de acompañamiento conjunto.`,
                conducta: `Nos dirigimos a ustedes${stuTxt} para compartir un breve seguimiento sobre su comportamiento y convivencia en el aula, con el propósito de trabajar juntos en su formación integral.`,
                felicitacion: `Con mucha alegría queremos felicitarles${stuTxt} por su dedicación, responsabilidad y excelente actitud demostrada en clase. ¡Sigan apoyando ese gran esfuerzo en casa!`,
                aviso: `Por medio de la presente les compartimos un aviso importante para la organización de nuestras actividades escolares${gradoTxt}.`,
                aprendimos: `Queremos compartirles lo que trabajamos hoy en clase${gradoTxt} para que puedan conversar en casa con sus hijos e hijas y reforzar lo aprendido.`,
                otro: `Nos comunicamos con ustedes para compartir información importante relacionada con el proceso educativo${gradoTxt}.`
            };
            const mainTxt = f.detalle ? f.detalle : (defaultBody[f.tipo] || defaultBody.otro);
            const cierre = f.tipo === 'reunion'
                ? 'Su presencia es muy valiosa para acompañar a tiempo el aprendizaje de cada estudiante. Si no le es posible asistir, le agradeceremos avisarnos con anticipación para coordinar otro momento de atención.'
                : 'Agradecemos de antemano su compromiso, comunicación y apoyo constante.';

            const cuerpo = `${saludo}\n\n${mainTxt}\n\n${(f.tipo === 'reunion' || hasLog) ? logLineEs + '\n\n' : ''}${cierre}\n\nAtentamente,\n${f.docente}\n${f.centro}`;
            return { asunto: titlesEs[f.tipo] || titlesEs.otro, cuerpo };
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

        _openPrintWindow: function (doc) {
            const meta = this._getCentroMeta(doc.centro || (this.form && this.form.centro));
            const centroNombre = doc.centro || meta.nombre || 'Centro Educativo';
            const centroDir = doc.direccion || meta.direccion || '';
            const fechaHoy = new Date(doc.createdAt || Date.now()).toLocaleDateString('es-HN', { day: '2-digit', month: 'long', year: 'numeric' });
            const w = window.open('', '_blank');
            if (!w) return;
            w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${this._esc(doc.asunto)}</title>
                <style>
                    * { box-sizing: border-box; }
                    body { margin: 0; background: #f1f5f9; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.65; }
                    .no-print { position: sticky; top: 0; z-index: 20; background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 2px 8px rgba(15,23,42,0.05); }
                    .bar-btn { display: inline-flex; align-items: center; gap: 7px; border-radius: 10px; padding: 8px 14px; font-size: 13.5px; font-weight: 700; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a; font-family: inherit; }
                    .bar-btn.primary { background: #0b4fa3; border-color: #0b4fa3; color: #ffffff; }
                    .sheet { max-width: 780px; margin: 20px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 38px 42px; box-shadow: 0 6px 24px rgba(15,23,42,0.06); }
                    .official-head { text-align: center; border-bottom: 2px solid #0b4fa3; padding-bottom: 14px; margin-bottom: 22px; }
                    .official-centro { font-size: 19px; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
                    .official-dir { font-size: 13px; color: #475569; margin: 0 0 10px; }
                    .official-doc { font-size: 15.5px; font-weight: 700; color: #0b4fa3; margin: 6px 0 0; }
                    .official-date { text-align: right; font-size: 13px; color: #475569; margin-bottom: 18px; }
                    .official-body { white-space: pre-line; font-size: 14.5px; color: #1e293b; }
                    @media (max-width: 600px) { .sheet { margin: 10px; padding: 24px 20px; border-radius: 12px; } }
                    @media print {
                        body { background: #ffffff; }
                        .no-print { display: none !important; }
                        .sheet { margin: 0; border: none; border-radius: 0; box-shadow: none; padding: 12px 18px; max-width: 100%; }
                    }
                </style></head>
                <body>
                    <div class="no-print">
                        <button type="button" class="bar-btn" onclick="if(window.opener){window.close();}else{history.back();}">&#8592; Regresar a Aula 360</button>
                        <button type="button" class="bar-btn primary" onclick="window.print()">Imprimir / PDF</button>
                    </div>
                    <div class="sheet">
                        <div class="official-head">
                            <div class="official-centro">${this._esc(centroNombre)}</div>
                            ${centroDir ? `<div class="official-dir">${this._esc(centroDir)}</div>` : ''}
                            <div class="official-doc">${this._esc(doc.asunto)}</div>
                        </div>
                        <div class="official-date">${this._esc(fechaHoy)}</div>
                        <div class="official-body">${this._esc(doc.cuerpo)}</div>
                    </div>
                </body></html>`);
            w.document.close();
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
