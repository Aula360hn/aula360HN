/**
 * comunicados_padres.js — Módulo "Enlace Familiar" (Comunicados a Padres con IA — Aula 360 HN)
 * Tipos: Reunión, Conducta, Felicitación, Aviso, Lo que aprendimos, Otro.
 * Tono (Formal / Cercano), Idioma (Español / Inglés), campos inteligentes (si se dejan vacíos
 * redacta aviso automático de confirmación), Copiar, WhatsApp, Imprimir/PDF e Historial.
 */
(function () {
    const STORAGE_COM = 'a360_comunicados_padres_v1';
    const PROXY_URL_KEY = 'a360_gemini_proxy_url';

    window.Views = window.Views || {};
    Views.ComunicadosPadres = {
        viewMode: 'create', // 'create' | 'history'
        result: null,
        form: null,

        TIPOS: [
            { id: 'reunion', label: 'Convocatoria a reunión', icon: 'users' },
            { id: 'conducta', label: 'Reporte de conducta', icon: 'shield-alert' },
            { id: 'felicitacion', label: 'Felicitación / Mérito', icon: 'award' },
            { id: 'aviso', label: 'Aviso general', icon: 'megaphone' },
            { id: 'aprendimos', label: 'Lo que aprendimos', icon: 'book-open' },
            { id: 'otro', label: 'Otro', icon: 'message-square-plus' }
        ],

        _ensureForm: function () {
            if (this.form) return this.form;
            const st = (typeof Store !== 'undefined' && Store) ? Store : (window.Store || null);
            const c = (st && st.getActiveCourse) ? st.getActiveCourse() : null;
            const sd = (st && st.data) ? st.data : {};
            const cfg = sd.configAcademica || sd.config || {};
            const pd = sd.perfilDocente || {};
            const docente = pd.nombre || cfg.docente || cfg.nombreDocente || (window.AuthService && AuthService.getCurrentUser && (AuthService.getCurrentUser() || {}).name) || 'Docente';
            const centro = (c && c.centroEducativo) || (Array.isArray(sd.centrosEducativos) && sd.centrosEducativos[0] && (sd.centrosEducativos[0].nombre || sd.centrosEducativos[0])) || cfg.centroEducativo || 'Centro Educativo';
            const grado = (c && (c.grado || c.nombre)) ? `${c.grado || c.nombre}${c.seccion ? ' · Sec. ' + c.seccion : ''}` : '';
            this.form = {
                tipo: 'reunion',
                tono: 'Formal',      // 'Formal' | 'Cercano'
                idioma: 'Español',   // 'Español' | 'Inglés'
                detalle: '',
                fecha: '',
                hora: '',
                lugar: '',
                grado,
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
            if (document.getElementById('a360-com-css')) return;
            const st = document.createElement('style');
            st.id = 'a360-com-css';
            st.textContent = `
                .cm-wrap { max-width: 760px; margin: 0 auto; padding: 4px 4px 96px; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; }
                .cm-hero { background: #ffffff !important; border: 1px solid #e2e8f0; color: #0f172a !important; border-radius: 16px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 3px 12px rgba(15,23,42,0.04); margin-bottom: 12px; }
                .cm-hbtn { background: #eff6ff !important; border: 1px solid #bfdbfe !important; color: #0b4fa3 !important; border-radius: 10px; padding: 7px 11px; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
                .cm-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; margin-bottom: 11px; box-shadow: 0 4px 14px rgba(15,23,42,0.04); }
                .cm-lbl { display: block; font-size: 12px; font-weight: 800; color: #334155; margin-bottom: 5px; }
                .cm-inp, .cm-sel, .cm-ta { width: 100%; box-sizing: border-box; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 11px; padding: 9px 11px; font-size: 13.5px; color: #0f172a; font-family: inherit; outline: none; }
                .cm-inp:focus, .cm-sel:focus, .cm-ta:focus { border-color: #008ca8; background: #fff; }
                .cm-grid-t { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 7px; margin-bottom: 10px; }
                .cm-tbtn { border: 1.5px solid #cbd5e1; background: #f8fafc; color: #334155; border-radius: 12px; padding: 9px 10px; font-size: 12px; font-weight: 700; display: flex; align-items: center; gap: 7px; cursor: pointer; text-align: left; }
                .cm-tbtn.active { background: #0b4fa3; border-color: #0b4fa3; color: #fff; }
                .cm-chips { display: flex; flex-wrap: wrap; gap: 6px; }
                .cm-chip { border: 1.5px solid #cbd5e1; background: #f8fafc; color: #334155; border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 700; cursor: pointer; }
                .cm-chip.active { background: #008ca8; border-color: #008ca8; color: #fff; }
                .cm-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 9px; }
                .cm-gen-btn { width: 100%; background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%); color: #fff; border: none; border-radius: 13px; padding: 13px; font-size: 14.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 6px 18px rgba(11,79,163,0.22); }
                .cm-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-top: 10px; }
                .cm-act { border: 1.5px solid #cbd5e1; background: #fff; color: #0f172a; border-radius: 11px; padding: 10px; font-size: 12.5px; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
                .cm-act.wa { background: #16a34a; border-color: #16a34a; color: #fff; }
                .cm-act.cp { background: #0b4fa3; border-color: #0b4fa3; color: #fff; }
            `;
            document.head.appendChild(st);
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
                        <div style="font-size:17px;font-weight:900;line-height:1.15;">Enlace Familiar</div>
                        <div style="font-size:11.5px;opacity:0.9;">Comunicados a padres de familia asistidos con IA</div>
                    </div>
                    <button type="button" class="cm-hbtn" onclick="Views.ComunicadosPadres.toggleHistory()">
                        <i data-lucide="history" style="width:15px"></i>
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
            const activeCourse = (window.Store && Store.getActiveCourse) ? Store.getActiveCourse() : null;
            const students = (window.Store && Store.data && Array.isArray(Store.data.estudiantes) && activeCourse)
                ? Store.data.estudiantes.filter(s => s.cursoId === activeCourse.id)
                : [];

            return `
                <div class="cm-card">
                    <span class="cm-lbl">1. Tipo de comunicado</span>
                    <div class="cm-grid-t">
                        ${this.TIPOS.map(t => `<button type="button" class="cm-tbtn ${f.tipo === t.id ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('tipo','${t.id}')"><i data-lucide="${t.icon}" style="width:16px;flex-shrink:0;"></i><span>${t.label}</span></button>`).join('')}
                    </div>

                    <div class="cm-grid2" style="margin-bottom:10px;">
                        <div>
                            <span class="cm-lbl">2. Tono del mensaje</span>
                            <div class="cm-chips">
                                ${['Formal', 'Cercano'].map(tn => `<button type="button" class="cm-chip ${f.tono === tn ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('tono','${tn}')">${tn}</button>`).join('')}
                            </div>
                        </div>
                        <div>
                            <span class="cm-lbl">3. Idioma</span>
                            <div class="cm-chips">
                                ${['Español', 'Inglés'].map(lg => `<button type="button" class="cm-chip ${f.idioma === lg ? 'active' : ''}" onclick="Views.ComunicadosPadres.setField('idioma','${lg}')">${lg}</button>`).join('')}
                            </div>
                        </div>
                    </div>

                    <div style="margin-bottom:10px;">
                        <label class="cm-lbl">4. Detalle o motivo del comunicado</label>
                        <textarea class="cm-ta" rows="3" placeholder="Ej. Conversar sobre el avance del parcial, acuerdos finales, felicitación por su desempeño..." oninput="Views.ComunicadosPadres.form.detalle=this.value">${this._esc(f.detalle)}</textarea>
                    </div>

                    <div class="cm-grid2" style="margin-bottom:10px;">
                        <div><label class="cm-lbl">Fecha (opcional)</label><input type="date" class="cm-inp" value="${this._esc(f.fecha)}" oninput="Views.ComunicadosPadres.form.fecha=this.value"></div>
                        <div><label class="cm-lbl">Hora (opcional)</label><input type="time" class="cm-inp" value="${this._esc(f.hora)}" oninput="Views.ComunicadosPadres.form.hora=this.value"></div>
                        <div><label class="cm-lbl">Lugar (opcional)</label><input class="cm-inp" placeholder="Ej. Aula de clases / Salón" value="${this._esc(f.lugar)}" oninput="Views.ComunicadosPadres.form.lugar=this.value"></div>
                        <div><label class="cm-lbl">Grado y sección</label><input class="cm-inp" placeholder="Ej. 7° Grado · Sec. 1" value="${this._esc(f.grado)}" oninput="Views.ComunicadosPadres.form.grado=this.value"></div>
                    </div>

                    ${(f.tipo === 'conducta' || f.tipo === 'felicitacion' || students.length) ? `
                        <div class="cm-grid2" style="margin-bottom:12px;">
                            <div>
                                <label class="cm-lbl">Estudiante (opcional)</label>
                                ${students.length ? `
                                    <select class="cm-sel" onchange="Views.ComunicadosPadres.form.estudiante=this.value">
                                        <option value="">Todo el grado / Padres de familia</option>
                                        ${students.map(st => `<option value="${this._esc(st.nombreCompleto || st.nombre)}" ${f.estudiante === (st.nombreCompleto || st.nombre) ? 'selected' : ''}>${this._esc(st.nombreCompleto || st.nombre)}</option>`).join('')}
                                    </select>
                                ` : `<input class="cm-inp" placeholder="Nombre del alumno (opcional)" value="${this._esc(f.estudiante)}" oninput="Views.ComunicadosPadres.form.estudiante=this.value">`}
                            </div>
                            <div>
                                <label class="cm-lbl">Firma del docente</label>
                                <input class="cm-inp" value="${this._esc(f.docente)}" oninput="Views.ComunicadosPadres.form.docente=this.value">
                            </div>
                        </div>
                    ` : ''}

                    <button type="button" id="cm-gen-btn" class="cm-gen-btn" onclick="Views.ComunicadosPadres.generate()">
                        <i data-lucide="sparkles" style="width:18px"></i>Generar comunicado
                    </button>
                </div>

                ${this.result ? `
                    <div class="cm-card" style="border-color:#00b49c;background:#f8fafc;">
                        <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#008ca8;margin-bottom:4px;">Asunto</div>
                        <input class="cm-inp" style="font-weight:800;margin-bottom:8px;background:#fff;" value="${this._esc(this.result.asunto)}" oninput="Views.ComunicadosPadres.result.asunto=this.value;Views.ComunicadosPadres._persistLatest()">
                        <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#008ca8;margin-bottom:4px;">Cuerpo del comunicado (editable)</div>
                        <textarea class="cm-ta" rows="10" style="background:#fff;line-height:1.5;" oninput="Views.ComunicadosPadres.result.cuerpo=this.value;Views.ComunicadosPadres._persistLatest()">${this._esc(this.result.cuerpo)}</textarea>
                        <div class="cm-actions">
                            <button type="button" class="cm-act cp" onclick="Views.ComunicadosPadres.copyText()"><i data-lucide="copy" style="width:15px"></i>Copiar texto</button>
                            <button type="button" class="cm-act wa" onclick="Views.ComunicadosPadres.sendWhatsApp()"><i data-lucide="message-circle" style="width:15px"></i>WhatsApp</button>
                            <button type="button" class="cm-act" onclick="Views.ComunicadosPadres.printDoc()"><i data-lucide="printer" style="width:15px"></i>Imprimir / PDF</button>
                        </div>
                    </div>
                ` : ''}
            `;
        },

        _renderHistory: function (hist) {
            if (!hist.length) {
                return `<div class="cm-card" style="text-align:center;padding:28px;color:#64748b;">No hay comunicados en el historial todavía.</div>`;
            }
            return hist.map((item, idx) => `
                <div class="cm-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
                        <div>
                            <div style="font-weight:800;font-size:14px;color:#0b4fa3;">${this._esc(item.asunto)}</div>
                            <div style="font-size:11px;color:#64748b;">${this._esc(item.tono)} · ${this._esc(item.idioma)} · ${new Date(item.createdAt).toLocaleString()}</div>
                        </div>
                        <button type="button" onclick="Views.ComunicadosPadres.deleteHistory(${idx})" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:8px;padding:5px 8px;font-weight:800;cursor:pointer;">✕</button>
                    </div>
                    <div style="font-size:12.5px;color:#334155;white-space:pre-line;max-height:92px;overflow:hidden;margin-bottom:8px;">${this._esc(item.cuerpo)}</div>
                    <div style="display:flex;gap:8px;">
                        <button type="button" class="cm-act cp" style="padding:7px 12px;font-size:12px;" onclick="Views.ComunicadosPadres.reuseHistory(${idx})">Abrir y editar</button>
                        <button type="button" class="cm-act wa" style="padding:7px 12px;font-size:12px;" onclick="Views.ComunicadosPadres.sendHistoryWA(${idx})">WhatsApp</button>
                    </div>
                </div>
            `).join('');
        },

        setField: function (k, v) { this.form[k] = v; this.render(); },
        toggleHistory: function () { this.viewMode = (this.viewMode === 'history') ? 'create' : 'history'; this.render(); },

        generate: async function () {
            const f = this.form;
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

            const rec = {
                id: 'com_' + Date.now(),
                createdAt: new Date().toISOString(),
                tipo: f.tipo,
                tono: f.tono,
                idioma: f.idioma,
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
            const hasLog = f.fecha || f.hora || f.lugar;
            const logLineEs = hasLog
                ? `Detalles de la cita:${f.fecha ? '\n• Fecha: ' + f.fecha : ''}${f.hora ? '\n• Hora: ' + f.hora : ''}${f.lugar ? '\n• Lugar: ' + f.lugar : ''}`
                : 'La fecha, hora y lugar se los confirmaremos por este mismo medio y/o en el cuaderno de comunicación de su hijo o hija.';
            const logLineEn = hasLog
                ? `Details:${f.fecha ? '\n• Date: ' + f.fecha : ''}${f.hora ? '\n• Time: ' + f.hora : ''}${f.lugar ? '\n• Location: ' + f.lugar : ''}`
                : 'The exact date, time, and location will be confirmed through this channel and/or your child’s school notebook.';

            if (isEn) {
                const titles = {
                    reunion: `Parent-Teacher Meeting Invitation${gradoTxt}`,
                    conducta: `Student Behavior Update${stuTxt}`,
                    felicitacion: `Student Recognition & Congratulations${stuTxt}`,
                    aviso: `Important School Notice${gradoTxt}`,
                    aprendimos: `What We Learned in Class Today${gradoTxt}`,
                    otro: `School Communication${gradoTxt}`
                };
                const greet = isClose ? 'Dear parents and families,\n\nWarm greetings!' : 'Dear Parents and Guardians,\n\nPlease receive a respectful greeting.';
                const detail = f.detalle ? f.detalle : 'We would like to share important updates about our students’ learning progress and coordinate our joint support.';
                const body = `${greet}\n\n${detail}${stuTxt ? ' (' + f.estudiante + ')' : ''}.\n\n${f.tipo === 'reunion' || hasLog ? logLineEn + '\n\n' : ''}Your presence and partnership are very valuable for our students’ success. If you have any questions, please feel free to reach out.\n\nWarm regards,\n${f.docente}\n${f.centro}`;
                return { asunto: titles[f.tipo] || titles.otro, cuerpo: body };
            }

            const titlesEs = {
                reunion: `Convocatoria a reunión de padres de familia${gradoTxt}`,
                conducta: `Reporte de convivencia y seguimiento${stuTxt}`,
                felicitacion: `Felicitación por excelente desempeño${stuTxt}`,
                aviso: `Aviso importante para padres de familia${gradoTxt}`,
                aprendimos: `Lo que aprendimos hoy en clase${gradoTxt}`,
                otro: `Comunicado escolar${gradoTxt}`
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
            const w = window.open('', '_blank');
            if (!w) return;
            w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${this._esc(this.result.asunto)}</title>
                <style>body{font-family:Arial,sans-serif;padding:36px;color:#0f172a;line-height:1.6;} h2{color:#0b4fa3;border-bottom:2px solid #008ca8;padding-bottom:6px;}</style></head>
                <body><h2>${this._esc(this.result.asunto)}</h2><div style="white-space:pre-line;font-size:14px;">${this._esc(this.result.cuerpo)}</div></body></html>`);
            w.document.close();
            setTimeout(() => w.print(), 250);
        },

        _esc: function (s) {
            return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }
    };
})();
