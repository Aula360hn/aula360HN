/**
 * Aula 360 - Módulo de Reportes Oficiales SACE y Actas
 * Modularizado desde app.js para optimización de rendimiento y mantenibilidad
 */
window.Views = window.Views || {};
const ReportesModule = {
    _state: { selectedReport: 'asistencia_mensual', previewVisible: true },

    _getReportTypes() {
        return [
            { id:'cuadro_controlador', name:'Cuadro Controlador', desc:'Notas por parcial, subtotales y nivel de desempeño oficial', icon:'table-2', cat:'evaluacion', catLabel:'Evaluación', color:'#2563EB', bg:'#EFF6FF' },
            { id:'reporte_parcial_detallado', name:'Reporte de Parcial', desc:'Acta detallada de notas por dimensión para un parcial', icon:'file-text', cat:'evaluacion', catLabel:'Evaluación', color:'#0284C7', bg:'#F0F9FF' },
            { id:'acta_final', name:'Acta de Calificaciones Final', desc:'Calificaciones finales por parcial, definitiva y nivel', icon:'award', cat:'evaluacion', catLabel:'Evaluación', color:'#4F46E5', bg:'#EEF2FF' },
            { id:'tabulacion_formativas', name:'Pruebas Formativas', desc:'Resultados y estadísticas por prueba formativa', icon:'bar-chart-2', cat:'evaluacion', catLabel:'Evaluación', color:'#7C3AED', bg:'#F5F3FF' },
            { id:'tabulacion_mensual', name:'Tabulación Mensual', desc:'Actividades evaluadas en el mes y promedios', icon:'layout-list', cat:'evaluacion', catLabel:'Evaluación', color:'#2563EB', bg:'#EFF6FF' },
            { id:'asistencia_mensual', name:'Asistencia e Inasistencias', desc:'Registro mensual, Inasistencias del Parcial (por fecha de inicio y cierre) e Inasistencias Anuales', icon:'calendar-check', cat:'asistencia', catLabel:'Asistencia', color:'#059669', bg:'#ECFDF5' },
            { id:'parte_mensual', name:'Parte Mensual', desc:'Resumen mensual institucional del curso', icon:'clipboard-list', cat:'asistencia', catLabel:'Asistencia', color:'#10B981', bg:'#ECFDF5' },
            { id:'consolidado_asistencia', name:'Consolidado de Asistencia', desc:'Resumen anual e inasistencias por parcial y mes', icon:'calendar', cat:'asistencia', catLabel:'Asistencia', color:'#0D9488', bg:'#F0FDFA' },
            { id:'reporte_conducta', name:'Reporte de Conducta', desc:'Cuadro oficial SACE de personalidad por parcial (escala 2, 3, 4)', icon:'award', cat:'conducta', catLabel:'Conducta SACE', color:'#D97706', bg:'#FEF3C7' },
            { id:'informe_sart', name:'Informe SART', desc:'Seguimiento e informe de alertas de estudiantes', icon:'alert-triangle', cat:'conducta', catLabel:'Alertas SART', color:'#DC2626', bg:'#FEF2F2' },
            { id:'ficha_estudiante', name:'Ficha Individual', desc:'Resumen integral de notas y asistencia por estudiante', icon:'user', cat:'conducta', catLabel:'Conducta', color:'#D97706', bg:'#FEF3C7' },
            { id:'estudiantes_riesgo', name:'Estudiantes en Riesgo', desc:'Cruces de rendimiento, asistencia y alertas SART', icon:'user-x', cat:'conducta', catLabel:'Conducta', color:'#DC2626', bg:'#FEF2F2' },
            { id:'estadistica_condensado', name:'Estadística Oficial (Condensado)', desc:'Matrícula inicial/final, evaluados, niveles (Inicial/Básico/Avanzado/Excelente) y Ordinarios', icon:'pie-chart', cat:'estadistica', catLabel:'Estadística Oficial', color:'#9333EA', bg:'#FAF5FF' },
            { id:'comparativo_parciales', name:'Comparativo entre Parciales', desc:'Evolución de promedios grupales a lo largo del año', icon:'trending-up', cat:'estadistica', catLabel:'Estadística', color:'#7C3AED', bg:'#F5F3FF' }
        ];
    },

    openCircularMenu(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        Router.navigate('reportes');
    },

    _updateHubHover(title, cat, id) {
        const hubTitle = document.getElementById('radial-hub-title');
        const hubCat = document.getElementById('radial-hub-cat');
        if (hubTitle) hubTitle.textContent = title;
        if (hubCat) hubCat.textContent = cat;
    },

    closeCircularMenu() {
        const overlay = document.getElementById('radial-report-overlay');
        if (overlay) {
            overlay.style.opacity = '0';
            overlay.style.pointerEvents = 'none';
            setTimeout(() => overlay.remove(), 200);
        }
    },

    toggleGridCatalog() {
        this._state.showGridCatalog = !this._state.showGridCatalog;
        Router.navigate('reportes');
    },


    _docWatermark() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('es-HN', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('es-HN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const isClean = (typeof window !== 'undefined' && window.AuthService) ? window.AuthService.getLicenseStatus().canExportClean : true;
        const trialBanner = isClean ? '' : `
            <div style="margin-top: 8px; padding: 6px 10px; border: 1px dashed #d97706; background: #fffbeb; color: #92400e; border-radius: 6px; font-size: 9.5px; font-weight: 800; text-align: center; letter-spacing: 0.04em; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
                VERSIÓN DE PRUEBA &mdash; AULA 360 HN &bull; Activa tu Plan Pro para exportar documentos oficiales sin esta marca
            </div>`;
        return `<div class="doc-watermark" style="margin-top: 24px; padding-top: 10px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; font-size: 9px; color: #94a3b8; font-family: sans-serif; user-select: none; -webkit-print-color-adjust: exact; print-color-adjust: exact;">
            <span>Generado desde <strong>Aula 360 HN</strong> &bull; <em>Tecnología de Vanguardia y Control Académico Total</em></span>
            <span>Fecha y Hora: <b>${dateStr} ${timeStr}</b></span>
        </div>${trialBanner}`;
    },

    render() {
        const rawCourses = Store.get('cursos') || [];
        let c = Store.getActiveCourse();
        const allCourses = rawCourses.filter(cr => (cr.estado !== 'FINALIZADO' && cr.estado !== 'ARCHIVADO') || (c && cr.id === c.id));
        if (!c && allCourses.length > 0) {
            c = allCourses[0];
            Store.data.activeCourseId = c.id;
        }
        const parciales = c ? Store.getParcialByCourse(c.id) : [];
        const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

        const reportTypes = this._getReportTypes();
        const cfg = this._getConfig();
        const monthOpts = monthNames.map((m,i) => `<option value="${i}" ${cfg.mes===i?'selected':''}>${m}</option>`).join('');

        const sel = this._state.selectedReport || 'asistencia_mensual';
        this._state.selectedReport = sel;
        const selInfo = reportTypes.find(r => r.id === sel) || reportTypes[0];

        // Construir lista de Centros Educativos y Cursos filtrados por Centro
        const normCE = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const centrosMap = new Map();
        (Store.data.centrosEducativos || []).forEach(ce => {
            if (ce && ce.nombre) {
                const k = normCE(ce.nombre);
                if (k && !centrosMap.has(k)) centrosMap.set(k, ce.nombre.trim());
            }
        });
        allCourses.forEach(cr => {
            const name = (cr && cr.centroEducativo ? cr.centroEducativo : 'Centro Educativo Principal').trim();
            const k = normCE(name);
            if (k && !centrosMap.has(k)) centrosMap.set(k, name);
        });
        if (centrosMap.size === 0) centrosMap.set('DEFAULT', 'Centro Educativo Principal');

        const activeCentroName = (c && c.centroEducativo ? c.centroEducativo : Array.from(centrosMap.values())[0]).trim();
        const activeCentroKey = normCE(activeCentroName);
        const centroOpts = Array.from(centrosMap.entries()).map(([k, label]) =>
            `<option value="${k}" ${k === activeCentroKey ? 'selected' : ''}>${label}</option>`
        ).join('');

        const coursesForCentro = allCourses.filter(cr => normCE(cr.centroEducativo || 'Centro Educativo Principal') === activeCentroKey);
        const effectiveCourses = coursesForCentro.length > 0 ? coursesForCentro : allCourses;
        const cursoOpts = effectiveCourses.map(cr =>
            `<option value="${cr.id}" ${c && cr.id === c.id ? 'selected' : ''}>${cr.grado} "${cr.seccion}" — ${cr.asignatura}</option>`
        ).join('');

        const isPhone = typeof window !== 'undefined' && window.innerWidth <= 640;
        const shortRomans = ['I', 'II', 'III', 'IV'];

        // Construir Opciones del Reporte según el reporte seleccionado
        let reportOptionsHTML = '';
        if (sel === 'asistencia_mensual') {
            const asisModo = cfg.asisModo || 'mensual';
            const pWithDates = c ? this._getCourseParcialesWithDates(c) : [];
            const activeParcialObj = pWithDates.find(p => String(p.id) === String(cfg.asisParcialId)) || pWithDates[0] || { id: 'p1', nombre: 'Primer Parcial', fechaInicio: `${cfg.anio}-02-01`, fechaFin: `${cfg.anio}-04-15` };
            const fmtShort = (dStr) => {
                if (!dStr || dStr.length < 10) return dStr || '';
                const pts = dStr.slice(0, 10).split('-');
                return pts.length === 3 ? `${pts[2]}/${pts[1]}/${pts[0]}` : dStr;
            };
            const asisParcialOpts = pWithDates.map(p => `<option value="${p.id}" ${String(activeParcialObj.id) === String(p.id) ? 'selected' : ''}>${p.nombre} (${fmtShort(p.fechaInicio)} al ${fmtShort(p.fechaFin)})</option>`).join('');

            let modeSpecificInputs = '';
            if (asisModo === 'mensual') {
                if (isPhone) {
                    const curMonthName = monthNames[cfg.mes] || 'Enero';
                    modeSpecificInputs = `
                    <div class="config-field-group" style="flex:1 1 160px; min-width:0;">
                        <label class="config-field-label">Mes</label>
                        <input type="hidden" id="rpt-mes" value="${cfg.mes}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('mes')">
                            <span style="display:inline-flex; align-items:center; gap:7px; min-width:0;">
                                <i data-lucide="calendar" style="width:15px; height:15px; color:#059669; flex-shrink:0;"></i>
                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${curMonthName}</span>
                            </span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>
                    <div class="config-field-group" style="flex:0 0 104px; width:104px;">
                        <label class="config-field-label">Año</label>
                        <input type="hidden" id="rpt-anio" value="${cfg.anio}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('anio')">
                            <span>${cfg.anio}</span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>`;
                } else {
                    modeSpecificInputs = `
                    <div class="config-field-group" style="min-width:140px;">
                        <label class="config-field-label">Mes</label>
                        <select class="config-select" id="rpt-mes" onchange="Views.Reportes.updatePreview()">${monthOpts}</select>
                    </div>
                    <div class="config-field-group" style="width:95px;">
                        <label class="config-field-label">Año</label>
                        <input class="config-input" id="rpt-anio" type="number" value="${cfg.anio}" min="2020" max="2035" oninput="Views.Reportes.updatePreview()">
                    </div>`;
                }
            } else if (asisModo === 'parcial') {
                const pStartVal = activeParcialObj.fechaInicio || cfg.asisFechaInicio || '';
                const pEndVal = activeParcialObj.fechaFin || cfg.asisFechaFin || '';
                if (isPhone) {
                    const asisPills = pWithDates.slice(0, 4).map((p, idx) => {
                        const isAct = String(activeParcialObj.id) === String(p.id);
                        return `<button type="button" class="rpt-mob-pill ${isAct ? 'active' : ''}" onclick="Views.Reportes.onAsisParcialChange('${p.id}')">${shortRomans[idx] || (idx + 1)}</button>`;
                    }).join('');
                    modeSpecificInputs = `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Parcial</label>
                        <input type="hidden" id="rpt-asis-parcial" value="${activeParcialObj.id}">
                        <input type="hidden" id="rpt-asis-ini" value="${pStartVal}">
                        <input type="hidden" id="rpt-asis-fin" value="${pEndVal}">
                        <div class="rpt-mob-pill-row" style="grid-template-columns:repeat(${Math.max(1, Math.min(4, pWithDates.length))}, 1fr);">
                            ${asisPills}
                        </div>
                    </div>`;
                } else {
                    modeSpecificInputs = `
                    <div class="config-field-group" style="min-width:210px;">
                        <label class="config-field-label">Parcial</label>
                        <select class="config-select" id="rpt-asis-parcial" onchange="Views.Reportes.onAsisParcialChange(this.value)">${asisParcialOpts}</select>
                        <input type="hidden" id="rpt-asis-ini" value="${pStartVal}">
                        <input type="hidden" id="rpt-asis-fin" value="${pEndVal}">
                    </div>`;
                }
            } else {
                modeSpecificInputs = isPhone ? `
                <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                    <label class="config-field-label">Año</label>
                    <input type="hidden" id="rpt-anio" value="${cfg.anio}">
                    <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('anio')">
                        <span style="display:inline-flex; align-items:center; gap:7px;">
                            <i data-lucide="calendar" style="width:15px; height:15px; color:#7C3AED; flex-shrink:0;"></i>
                            <span>${cfg.anio}</span>
                        </span>
                        <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                    </button>
                </div>` : `
                <div class="config-field-group" style="width:105px;">
                    <label class="config-field-label">Año</label>
                    <input class="config-input" id="rpt-anio" type="number" value="${cfg.anio}" min="2020" max="2035" oninput="Views.Reportes.updatePreview()">
                </div>`;
            }

            reportOptionsHTML = `
                <div class="config-field-group" style="${isPhone ? 'flex:1 1 100%; width:100%;' : 'min-width:230px;'}">
                    <label class="config-field-label">Opciones del Reporte</label>
                    <div style="display:flex; width:100%; background:#F1F5F9; padding:3px; border-radius:10px; border:1px solid #CBD5E1; gap:3px; height:38px; box-sizing:border-box; align-items:center;">
                        <button type="button" onclick="Views.Reportes.onAsisModoChange('mensual')" style="flex:1; height:30px; padding:0 8px; border-radius:7px; border:none; background:${asisModo === 'mensual' ? '#059669' : 'transparent'}; color:${asisModo === 'mensual' ? '#FFFFFF' : '#334155'}; font-weight:800; font-size:12px; cursor:pointer; transition:all 0.15s;">Mes</button>
                        <button type="button" onclick="Views.Reportes.onAsisModoChange('parcial')" style="flex:1; height:30px; padding:0 8px; border-radius:7px; border:none; background:${asisModo === 'parcial' ? '#2563EB' : 'transparent'}; color:${asisModo === 'parcial' ? '#FFFFFF' : '#334155'}; font-weight:800; font-size:12px; cursor:pointer; transition:all 0.15s;">Parcial</button>
                        <button type="button" onclick="Views.Reportes.onAsisModoChange('anual')" style="flex:1; height:30px; padding:0 8px; border-radius:7px; border:none; background:${asisModo === 'anual' ? '#7C3AED' : 'transparent'}; color:${asisModo === 'anual' ? '#FFFFFF' : '#334155'}; font-weight:800; font-size:12px; cursor:pointer; transition:all 0.15s;">Anual</button>
                    </div>
                    <input type="hidden" id="rpt-asis-modo" value="${asisModo}">
                </div>
                ${modeSpecificInputs}
            `;
        } else if (['parte_mensual','tabulacion_mensual'].includes(sel)) {
            if (isPhone) {
                const curMonthName = monthNames[cfg.mes] || 'Enero';
                reportOptionsHTML = `
                    <div class="config-field-group" style="flex:1 1 160px; min-width:0;">
                        <label class="config-field-label">Mes</label>
                        <input type="hidden" id="rpt-mes" value="${cfg.mes}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('mes')">
                            <span style="display:inline-flex; align-items:center; gap:7px; min-width:0;">
                                <i data-lucide="calendar" style="width:15px; height:15px; color:#2563EB; flex-shrink:0;"></i>
                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${curMonthName}</span>
                            </span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>
                    <div class="config-field-group" style="flex:0 0 104px; width:104px;">
                        <label class="config-field-label">Año</label>
                        <input type="hidden" id="rpt-anio" value="${cfg.anio}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('anio')">
                            <span>${cfg.anio}</span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>`;
            } else {
                reportOptionsHTML = `
                    <div class="config-field-group">
                        <label class="config-field-label">Mes</label>
                        <select class="config-select" id="rpt-mes" onchange="Views.Reportes.updatePreview()">${monthOpts}</select>
                    </div>
                    <div class="config-field-group" style="width:95px;">
                        <label class="config-field-label">Año</label>
                        <input class="config-input" id="rpt-anio" type="number" value="${cfg.anio}" min="2020" max="2035" oninput="Views.Reportes.updatePreview()">
                    </div>`;
            }
        } else if (sel === 'cuadro_controlador' || sel === 'reporte_parcial_detallado' || sel === 'reporte_conducta' || sel === 'estadistica_condensado') {
            const estCuadroVal = cfg.estCuadro || 'todos';
            const estCuadroMap = {
                todos: 'Todos los 6 Cuadros Oficiales',
                c1_eval_final: '1. Resultados de Evaluación Final',
                c2_edades: '2. Matrícula Final por Edades',
                c3_aprobados_area: '3. Aprobados y No Aprobados por Área',
                c4_areas_egresados: '4. Evaluación por Áreas + Egresados',
                c5_movimientos: '5. Reporte de Movimientos SACE',
                c6_denominacion: '6. Resumen por Asignatura (I / B / A / E)'
            };
            if (isPhone) {
                const allowTodos = sel !== 'reporte_conducta';
                const pPills = parciales.slice(0, 4).map((p, idx) => {
                    const isAct = String(cfg.parcialId) === String(p.id);
                    return `<button type="button" class="rpt-mob-pill ${isAct ? 'active' : ''}" onclick="Views.Reportes.applyOptionPick('rpt-parcial', '${p.id}')">${shortRomans[idx] || (idx + 1)}</button>`;
                }).join('') + (allowTodos ? `<button type="button" class="rpt-mob-pill ${!cfg.parcialId ? 'active' : ''}" onclick="Views.Reportes.applyOptionPick('rpt-parcial', '')">Todos</button>` : '');

                const estCuadroMobHTML = sel === 'estadistica_condensado' ? `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Cuadro Oficial SEDUC</label>
                        <input type="hidden" id="rpt-est-cuadro" value="${estCuadroVal}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('est_cuadro')">
                            <span style="display:inline-flex; align-items:center; gap:7px; min-width:0;">
                                <i data-lucide="pie-chart" style="width:15px; height:15px; color:#7C3AED; flex-shrink:0;"></i>
                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${estCuadroMap[estCuadroVal] || estCuadroMap.todos}</span>
                            </span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>` : '';

                reportOptionsHTML = `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Parcial</label>
                        <input type="hidden" id="rpt-parcial" value="${cfg.parcialId || ''}">
                        <div class="rpt-mob-pill-row" style="grid-template-columns:${allowTodos ? 'repeat(4, 1fr) 1.35fr' : 'repeat(4, 1fr)'};">
                            ${pPills}
                        </div>
                    </div>${estCuadroMobHTML}`;
            } else {
                const pOpts = (sel === 'reporte_conducta' ? '' : '<option value="">Todos los parciales</option>') + parciales.map(p => '<option value="' + p.id + '"' + (String(cfg.parcialId) === String(p.id) ? ' selected' : '') + '>' + p.nombre + '</option>').join('');
                const estCuadroHTML = sel === 'estadistica_condensado' ? `
                    <div class="config-field-group" style="min-width:220px;">
                        <label class="config-field-label">Cuadro Oficial SEDUC</label>
                        <select class="config-select" id="rpt-est-cuadro" onchange="Views.Reportes.updatePreview()">
                            <option value="todos" ${estCuadroVal === 'todos' ? 'selected' : ''}>Todos los 6 Cuadros Oficiales</option>
                            <option value="c1_eval_final" ${estCuadroVal === 'c1_eval_final' ? 'selected' : ''}>1. Resultados de Evaluación Final</option>
                            <option value="c2_edades" ${estCuadroVal === 'c2_edades' ? 'selected' : ''}>2. Matrícula Final por Edades</option>
                            <option value="c3_aprobados_area" ${estCuadroVal === 'c3_aprobados_area' ? 'selected' : ''}>3. Aprobados y No Aprobados por Área</option>
                            <option value="c4_areas_egresados" ${estCuadroVal === 'c4_areas_egresados' ? 'selected' : ''}>4. Evaluación por Áreas + Egresados</option>
                            <option value="c5_movimientos" ${estCuadroVal === 'c5_movimientos' ? 'selected' : ''}>5. Reporte de Movimientos SACE</option>
                            <option value="c6_denominacion" ${estCuadroVal === 'c6_denominacion' ? 'selected' : ''}>6. Resumen por Asignatura (I / B / A / E)</option>
                        </select>
                    </div>` : '';
                reportOptionsHTML = `
                    <div class="config-field-group">
                        <label class="config-field-label">Parcial</label>
                        <select class="config-select" id="rpt-parcial" onchange="Views.Reportes.updatePreview()">${pOpts}</select>
                    </div>${estCuadroHTML}`;
            }
        } else if (sel === 'tabulacion_formativas') {
            const pfMonths = ['Febrero/Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre/Noviembre'];
            const selectedMes = cfg.mesPF || 'Febrero/Marzo';
            if (isPhone) {
                reportOptionsHTML = `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Mes de Prueba Formativa</label>
                        <input type="hidden" id="rpt-mes-pf" value="${selectedMes}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('mes_pf')">
                            <span style="display:inline-flex; align-items:center; gap:7px; min-width:0;">
                                <i data-lucide="calendar-range" style="width:15px; height:15px; color:#7C3AED; flex-shrink:0;"></i>
                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${selectedMes}</span>
                            </span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>`;
            } else {
                const mesOpts = pfMonths.map(m => `<option value="${m}" ${selectedMes === m ? 'selected' : ''}>${m}</option>`).join('');
                reportOptionsHTML = `
                    <div class="config-field-group">
                        <label class="config-field-label">Mes</label>
                        <select class="config-select" id="rpt-mes-pf" onchange="Views.Reportes.updatePreview()">${mesOpts}</select>
                    </div>`;
            }
        } else if (sel === 'ficha_estudiante') {
            const students = c ? Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado') : [];
            const selectedStudentId = cfg.estudianteId || (students.length > 0 ? students[0].id : '');
            const selStudentObj = students.find(s => String(s.id) === String(selectedStudentId)) || students[0];
            if (isPhone) {
                reportOptionsHTML = `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Estudiante</label>
                        <input type="hidden" id="rpt-estudiante" value="${selectedStudentId}">
                        <button type="button" class="rpt-mob-picker-btn" onclick="Views.Reportes.openOptionPicker('estudiante')">
                            <span style="display:inline-flex; align-items:center; gap:7px; min-width:0;">
                                <i data-lucide="user" style="width:15px; height:15px; color:#D97706; flex-shrink:0;"></i>
                                <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${selStudentObj ? selStudentObj.nombreCompleto : 'Seleccionar estudiante'}</span>
                            </span>
                            <i data-lucide="chevron-down" style="width:15px; height:15px; color:#64748b; flex-shrink:0;"></i>
                        </button>
                    </div>`;
            } else {
                const sOpts = students.map(s => '<option value="' + s.id + '"' + (selectedStudentId === s.id ? ' selected' : '') + '>' + s.nombreCompleto + '</option>').join('');
                reportOptionsHTML = `
                    <div class="config-field-group" style="min-width:220px;">
                        <label class="config-field-label">Estudiante</label>
                        <select class="config-select" id="rpt-estudiante" onchange="Views.Reportes.updatePreview()">${sOpts}</select>
                    </div>`;
            }
        } else if (sel === 'informe_sart') {
            const selectedEstado = cfg.sartEstado || 'Todas';
            const estados = ['Todas', 'Abiertas', 'En seguimiento', 'Cerradas'];
            if (isPhone) {
                const estPills = estados.map(e => `<button type="button" class="rpt-mob-pill ${selectedEstado === e ? 'active' : ''}" onclick="Views.Reportes.applyOptionPick('rpt-sart-estado', '${e}')" style="font-size:11.5px; padding:7px 4px;">${e}</button>`).join('');
                reportOptionsHTML = `
                    <div class="config-field-group" style="flex:1 1 100%; width:100%;">
                        <label class="config-field-label">Estado de Alerta</label>
                        <input type="hidden" id="rpt-sart-estado" value="${selectedEstado}">
                        <div class="rpt-mob-pill-row" style="grid-template-columns:repeat(2, 1fr);">
                            ${estPills}
                        </div>
                    </div>`;
            } else {
                const estOpts = estados.map(e => `<option value="${e}" ${selectedEstado === e ? 'selected' : ''}>${e}</option>`).join('');
                reportOptionsHTML = `
                    <div class="config-field-group">
                        <label class="config-field-label">Estado de Alerta</label>
                        <select class="config-select" id="rpt-sart-estado" onchange="Views.Reportes.updatePreview()">${estOpts}</select>
                    </div>`;
            }
        }

        const isLegalPaper = cfg.paperSize === 'legal';
        const paperW = cfg.orientation === 'landscape' ? (isLegalPaper ? 1344 : 1056) : 816;
        const mobileFitPct = isPhone ? Math.max(26, Math.min(100, Math.floor(((window.innerWidth - 42) / paperW) * 100))) : 100;
        const activeZoomPct = (typeof UI !== 'undefined' && UI._reportZoomMap && UI._reportZoomMap['rpt-doc-content']) || mobileFitPct;

        const zoomControlsHTML = (typeof UI !== 'undefined' && UI.renderReportZoomControls)
            ? UI.renderReportZoomControls('rpt-doc-content', 'rpt-zoom-label', activeZoomPct)
            : '';

        const configPanelHTML = `
        <div class="reportes-config-panel" id="rpt-config-panel" style="margin-top:0; margin-bottom:${isPhone ? '6px' : '12px'}; padding:${isPhone ? '8px 10px' : '12px 16px'}; border:1.5px solid #cbd5e1; border-radius:14px;">
            <div class="rpt-panel-hdr" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:${isPhone ? '6px' : '10px'}; padding-bottom:${isPhone ? '0' : '8px'}; border-bottom:${isPhone ? 'none' : '1px solid #E2E8F0'};">
                <div style="position:relative; ${isPhone ? 'width:100%; flex:none;' : 'flex:1 1 240px; max-width:380px;'} min-width:0;">
                    <input type="hidden" id="rpt-tipo-reporte" value="${sel}">
                    <button type="button" id="rpt-tipo-reporte-btn" onclick="Views.Reportes.openReportPickerModal()" title="Cambiar tipo de reporte (${selInfo.name})" aria-label="Seleccionar tipo de reporte"
                        style="width:100%; height:42px; padding:4px 10px 4px 6px; background:#ffffff; border:1.8px solid ${selInfo.color || '#2563EB'}55; border-radius:12px; display:flex; align-items:center; justify-content:space-between; gap:8px; cursor:pointer; box-sizing:border-box; box-shadow:0 2px 8px rgba(15,23,42,0.04); transition:all 0.15s ease;">
                        <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1;">
                            <span style="width:30px; height:30px; border-radius:9px; background:${selInfo.bg || '#EFF6FF'}; color:${selInfo.color || '#2563EB'}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">
                                <i data-lucide="${selInfo.icon || 'file-text'}" style="width:16px; height:16px; stroke-width:2.3;"></i>
                            </span>
                            <div style="min-width:0; text-align:left;">
                                <div style="font-size:13px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.15;">${selInfo.name}</div>
                                <div style="font-size:10px; font-weight:700; color:${selInfo.color || '#2563EB'}; line-height:1.15;">${selInfo.catLabel || 'Reporte Oficial'}</div>
                            </div>
                        </div>
                        <i data-lucide="chevron-down" style="width:16px; height:16px; color:#64748b; flex-shrink:0;"></i>
                    </button>
                </div>
                <div class="rpt-panel-actions" style="display:flex; align-items:center; gap:8px; flex-shrink:0; ${isPhone ? 'width:100%; justify-content:space-between;' : ''}">
                    ${zoomControlsHTML}
                    <div class="a360-icon-dock">
                        <button type="button" class="a360-icon-btn" data-tip="Orientación: ${cfg.orientation === 'landscape' ? 'Horizontal' : 'Vertical'}" aria-label="Cambiar Orientación" onclick="Views.Reportes.toggleOrientation()">
                            <i data-lucide="${cfg.orientation === 'landscape' ? 'rectangle-horizontal' : 'rectangle-vertical'}"></i>
                        </button>
                        <button type="button" class="a360-icon-btn is-success" data-tip="Compartir PDF por WhatsApp" aria-label="Compartir PDF por WhatsApp" onclick="Views.Reportes.shareReport()">
                            <i data-lucide="share-2"></i>
                        </button>
                        <button type="button" class="a360-icon-btn is-accent" data-tip="Descargar Word" aria-label="Descargar en Word" onclick="Views.Reportes.downloadWord()">
                            <i data-lucide="file-type-2"></i>
                        </button>
                        <button type="button" class="a360-icon-btn is-danger" data-tip="Imprimir / Guardar PDF" aria-label="Imprimir o Guardar PDF" onclick="Views.Reportes.generateReport()">
                            <i data-lucide="printer"></i>
                        </button>
                    </div>
                </div>
            </div>
            ${isPhone && reportOptionsHTML ? `
            <div class="rpt-mobile-quick-options" style="display:flex; flex-wrap:wrap; align-items:flex-end; gap:8px; padding-top:8px; margin-top:4px; border-top:1px solid #e2e8f0;">
                ${reportOptionsHTML}
            </div>` : ''}
            ${isPhone ? `<details class="rpt-mobile-filters" id="rpt-mobile-filters-det">
                <summary style="display:none;"></summary>
                <div style="padding-top:8px; border-top:1px solid #e2e8f0; margin-top:6px;">` : ''}
            <div class="config-fields-grid" style="display:flex; flex-wrap:wrap; align-items:flex-end; gap:10px; margin-bottom:0;">
                <div class="config-field-group" style="flex:1; min-width:210px;">
                    <label class="config-field-label">Centro Educativo</label>
                    <select class="config-select" id="rpt-centro" onchange="Views.Reportes.onCentroChange(this.value)">${centroOpts}</select>
                </div>
                <div class="config-field-group" style="flex:1; min-width:210px;">
                    <label class="config-field-label">Curso</label>
                    <select class="config-select" id="rpt-curso" onchange="Views.Reportes.onCursoChange(this.value)">${cursoOpts}</select>
                </div>
                ${isPhone ? '' : reportOptionsHTML}
                <div class="config-field-group" style="flex:0 0 auto; min-width:168px;">
                    <label class="config-field-label">Tamaño de Papel</label>
                    <select class="config-select" id="rpt-paper-size" onchange="Views.Reportes.saveConfig(); Router._skipHistory=true; Router.navigate('reportes');">
                        <option value="letter" ${cfg.paperSize !== 'legal' ? 'selected' : ''}>Carta (8.5" × 11")</option>
                        <option value="legal" ${cfg.paperSize === 'legal' ? 'selected' : ''}>Oficio / Legal (8.5" × 14")</option>
                    </select>
                </div>
                <div class="config-field-group" style="flex:0 0 auto; min-width:168px;">
                    <label class="config-field-label">Orientación</label>
                    <select class="config-select" id="rpt-orient" onchange="Views.Reportes.saveConfig(); Router._skipHistory=true; Router.navigate('reportes');">
                        <option value="portrait" ${cfg.orientation === 'portrait' ? 'selected' : ''}>Vertical</option>
                        <option value="landscape" ${cfg.orientation === 'landscape' ? 'selected' : ''}>Horizontal</option>
                    </select>
                </div>
            </div>
            ${isPhone ? `</div></details>` : ''}
        </div>`;

        // Build preview section (siempre visible inmediatamente debajo de las opciones)
        let previewHTML = '';
        if (sel && c) {
            const previewContent = this._buildPreviewContent(sel, c);
            previewHTML = `
            <div class="reportes-preview-section report-touch-pan-surface" id="rpt-preview-area" style="margin-top:0;">
                <div class="doc-paper ${cfg.orientation === 'landscape' ? 'landscape' : ''}" id="rpt-doc-content" style="${isPhone ? `width:${paperW}px; max-width:none; ` : ''}zoom: ${activeZoomPct / 100};">
                    ${previewContent}
                    ${this._docWatermark()}
                </div>
            </div>`;
        }

        return `<div class="reportes-wrapper" id="reportes-main-view">
  ${c ? configPanelHTML : `<div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px;background:white;border-radius:14px;border:1px solid #E2E8F0;">Selecciona o crea un curso en la sección de Cursos para generar reportes.</div>`}
  ${previewHTML}
</div>`;
    },

    toggleOrientation() {
        const sel = document.getElementById('rpt-orient');
        if (sel) {
            sel.value = sel.value === 'landscape' ? 'portrait' : 'landscape';
            this.saveConfig();
            Router._skipHistory = true;
            Router.navigate('reportes');
        }
    },

    openReportPickerModal() {
        const reportTypes = this._getReportTypes();
        const currentId = this._state.selectedReport || 'asistencia_mensual';

        const groups = [
            { key: 'evaluacion', title: 'Evaluación y Calificaciones', color: '#2563EB', bg: '#EFF6FF' },
            { key: 'asistencia', title: 'Asistencia y Control Mensual', color: '#059669', bg: '#ECFDF5' },
            { key: 'conducta', title: 'Conducta y Seguimiento SART', color: '#D97706', bg: '#FFFBEB' },
            { key: 'estadistica', title: 'Estadística Oficial', color: '#7C3AED', bg: '#F5F3FF' }
        ];

        const groupsHtml = groups.map(g => {
            const items = reportTypes.filter(r => r.cat === g.key);
            if (!items.length) return '';
            const itemsHtml = items.map(r => {
                const isSel = r.id === currentId;
                return `
                    <button type="button" onclick="UI.closeModal(); Views.Reportes.selectReport('${r.id}');"
                        style="width:100%; text-align:left; display:flex; align-items:center; gap:11px; padding:10px 11px; border-radius:13px; border:${isSel ? `1.8px solid ${r.color}` : '1px solid #e2e8f0'}; background:${isSel ? r.bg : '#ffffff'}; cursor:pointer; transition:all 0.14s ease; box-shadow:${isSel ? `0 3px 10px ${r.color}22` : '0 1px 3px rgba(15,23,42,0.03)'};">
                        <span style="width:38px; height:38px; border-radius:11px; background:${isSel ? r.color : r.bg}; color:${isSel ? '#ffffff' : r.color}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">
                            <i data-lucide="${r.icon || 'file-text'}" style="width:19px; height:19px; stroke-width:2.2;"></i>
                        </span>
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:13.5px; font-weight:800; color:#0f172a; line-height:1.2;">${r.name}</div>
                            <div style="font-size:11px; font-weight:600; color:#64748b; line-height:1.3; margin-top:2px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${r.desc || ''}</div>
                        </div>
                        ${isSel ? `<span style="width:22px; height:22px; border-radius:50%; background:${r.color}; color:#ffffff; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;"><i data-lucide="check" style="width:13px; height:13px; stroke-width:3;"></i></span>` : `<i data-lucide="chevron-right" style="width:16px; height:16px; color:#cbd5e1; flex-shrink:0;"></i>`}
                    </button>
                `;
            }).join('');

            return `
                <div style="display:flex; flex-direction:column; gap:7px;">
                    <div style="display:flex; align-items:center; gap:7px; padding:2px 2px 0;">
                        <span style="width:8px; height:8px; border-radius:50%; background:${g.color}; flex-shrink:0;"></span>
                        <span style="font-size:11px; font-weight:900; color:${g.color}; text-transform:uppercase; letter-spacing:0.6px;">${g.title}</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:7px;">
                        ${itemsHtml}
                    </div>
                </div>
            `;
        }).join('');

        const headerHtml = `
            <div style="min-width:0;">
                <div style="font-size:15px; font-weight:900; color:#0f172a; line-height:1.15;">Seleccionar Reporte</div>
                <div style="font-size:11px; font-weight:700; color:#64748b; line-height:1.2;">Elige el documento oficial que deseas generar</div>
            </div>
        `;

        const bodyHtml = `
            <div style="display:flex; flex-direction:column; gap:14px; padding-bottom:10px; font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;">
                ${groupsHtml}
            </div>
        `;

        UI.modal(headerHtml, bodyHtml, '');
        setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 40);
    },

    applyOptionPick(inputId, value) {
        const el = document.getElementById(inputId);
        if (el) el.value = value;
        this.saveConfig();
        Router._skipHistory = true;
        Router.navigate('reportes');
    },

    openOptionPicker(kind) {
        const cfg = this._getConfig();
        let title = 'Seleccionar';
        let subtitle = '';
        let bodyHtml = '';

        if (kind === 'mes') {
            title = 'Seleccionar Mes';
            subtitle = 'Elige el mes del reporte';
            const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
            const cards = monthNames.map((m, idx) => {
                const isAct = Number(cfg.mes) === idx;
                return `<button type="button" onclick="UI.closeModal(); Views.Reportes.applyOptionPick('rpt-mes', '${idx}');"
                    style="padding:12px 6px; border-radius:12px; border:${isAct ? 'none' : '1.5px solid #e2e8f0'}; background:${isAct ? 'linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%)' : '#ffffff'}; color:${isAct ? '#ffffff' : '#1e293b'}; font-size:13px; font-weight:800; cursor:pointer; box-shadow:${isAct ? '0 4px 12px rgba(0, 140, 168,0.28)' : '0 1px 3px rgba(15,23,42,0.04)'};">${m}</button>`;
            }).join('');
            bodyHtml = `<div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; padding:4px 0 10px;">${cards}</div>`;
        } else if (kind === 'anio') {
            title = 'Seleccionar Año';
            subtitle = 'Años lectivos disponibles (actualización automática)';
            const LAUNCH_YEAR = 2026;
            const nowYear = new Date().getFullYear();
            const cfgYear = Number(cfg.anio) || LAUNCH_YEAR;
            const storeYear = Number(Store?.data?.configAcademica?.anioLectivo) || LAUNCH_YEAR;
            let maxYear = Math.max(LAUNCH_YEAR, nowYear, cfgYear, storeYear);
            const allCourses = (typeof Store !== 'undefined' && Store.get) ? (Store.get('cursos') || []) : [];
            allCourses.forEach(cr => {
                const cy = Number(cr && (cr.anio || cr.anioLectivo));
                if (cy >= LAUNCH_YEAR && cy > maxYear) maxYear = cy;
            });
            const years = [];
            for (let y = LAUNCH_YEAR; y <= maxYear; y++) years.push(y);
            const cols = Math.min(3, Math.max(1, years.length));
            const cards = years.map(y => {
                const isAct = cfgYear === y;
                return `<button type="button" onclick="UI.closeModal(); Views.Reportes.applyOptionPick('rpt-anio', '${y}');"
                    style="padding:14px 10px; border-radius:12px; border:${isAct ? 'none' : '1.5px solid #e2e8f0'}; background:${isAct ? 'linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%)' : '#ffffff'}; color:${isAct ? '#ffffff' : '#1e293b'}; font-size:15px; font-weight:800; cursor:pointer; box-shadow:${isAct ? '0 4px 12px rgba(0, 140, 168,0.28)' : '0 1px 3px rgba(15,23,42,0.04)'};">${y}</button>`;
            }).join('');
            bodyHtml = `
                <div style="display:flex; flex-direction:column; gap:10px; padding:4px 0 10px;">
                    <div style="display:grid; grid-template-columns:repeat(${cols}, minmax(0, 1fr)); gap:8px;">${cards}</div>
                    <div style="font-size:11.5px; color:#64748b; text-align:center; font-weight:600; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px;">
                        Los próximos años lectivos se agregarán automáticamente al iniciar cada año.
                    </div>
                </div>`;
        } else if (kind === 'mes_pf') {
            title = 'Mes de Prueba Formativa';
            subtitle = 'Selecciona el período a tabular';
            const pfMonths = ['Febrero/Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre/Noviembre'];
            const cur = cfg.mesPF || 'Febrero/Marzo';
            const cards = pfMonths.map(m => {
                const isAct = cur === m;
                return `<button type="button" onclick="UI.closeModal(); Views.Reportes.applyOptionPick('rpt-mes-pf', '${m}');"
                    style="padding:12px 8px; border-radius:12px; border:${isAct ? 'none' : '1.5px solid #e2e8f0'}; background:${isAct ? 'linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%)' : '#ffffff'}; color:${isAct ? '#ffffff' : '#1e293b'}; font-size:12.5px; font-weight:800; cursor:pointer; box-shadow:${isAct ? '0 4px 12px rgba(0, 140, 168,0.28)' : '0 1px 3px rgba(15,23,42,0.04)'};">${m}</button>`;
            }).join('');
            bodyHtml = `<div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px; padding:4px 0 10px;">${cards}</div>`;
        } else if (kind === 'est_cuadro') {
            title = 'Cuadro Oficial SEDUC';
            subtitle = 'Elige el cuadro estadístico';
            const cur = cfg.estCuadro || 'todos';
            const opts = [
                { id: 'todos', label: 'Todos los 6 Cuadros Oficiales' },
                { id: 'c1_eval_final', label: '1. Resultados de Evaluación Final' },
                { id: 'c2_edades', label: '2. Matrícula Final por Edades' },
                { id: 'c3_aprobados_area', label: '3. Aprobados y No Aprobados por Área' },
                { id: 'c4_areas_egresados', label: '4. Evaluación por Áreas + Egresados' },
                { id: 'c5_movimientos', label: '5. Reporte de Movimientos SACE' },
                { id: 'c6_denominacion', label: '6. Resumen por Asignatura (I / B / A / E)' }
            ];
            bodyHtml = `<div style="display:flex; flex-direction:column; gap:7px; padding-bottom:10px;">${opts.map(o => {
                const isAct = cur === o.id;
                return `<button type="button" onclick="UI.closeModal(); Views.Reportes.applyOptionPick('rpt-est-cuadro', '${o.id}');"
                    style="width:100%; text-align:left; padding:11px 13px; border-radius:12px; border:${isAct ? '1.8px solid #7C3AED' : '1px solid #e2e8f0'}; background:${isAct ? '#F5F3FF' : '#ffffff'}; color:${isAct ? '#5B21B6' : '#0f172a'}; font-size:13px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                    <span>${o.label}</span>
                    ${isAct ? '<i data-lucide="check" style="width:16px; height:16px; color:#7C3AED; flex-shrink:0;"></i>' : ''}
                </button>`;
            }).join('')}</div>`;
        } else if (kind === 'estudiante') {
            title = 'Seleccionar Estudiante';
            subtitle = 'Elige el estudiante para la Ficha Individual';
            const c = Store.getActiveCourse();
            const students = c ? Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado') : [];
            const cur = String(cfg.estudianteId || (students[0] ? students[0].id : ''));
            const rows = students.map((s, idx) => {
                const isAct = String(s.id) === cur;
                return `<button type="button" class="rpt-st-pick-row" data-st-name="${(s.nombreCompleto || '').toLowerCase()}" onclick="UI.closeModal(); Views.Reportes.applyOptionPick('rpt-estudiante', '${s.id}');"
                    style="width:100%; text-align:left; padding:10px 12px; border-radius:12px; border:${isAct ? '1.8px solid #008ca8' : '1px solid #e2e8f0'}; background:${isAct ? '#EFF6FF' : '#ffffff'}; color:#0f172a; font-size:13px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:9px;">
                    <span style="width:24px; height:24px; border-radius:7px; background:${isAct ? '#008ca8' : '#f1f5f9'}; color:${isAct ? '#ffffff' : '#64748b'}; font-size:11px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;">${idx + 1}</span>
                    <span style="flex:1; min-width:0; word-break:break-word;">${s.nombreCompleto}</span>
                    ${isAct ? '<i data-lucide="check" style="width:16px; height:16px; color:#008ca8; flex-shrink:0;"></i>' : ''}
                </button>`;
            }).join('');
            bodyHtml = `
                <div style="display:flex; flex-direction:column; gap:8px; padding-bottom:10px;">
                    <input type="search" placeholder="Buscar estudiante..." oninput="const q=this.value.trim().toLowerCase(); document.querySelectorAll('.rpt-st-pick-row').forEach(b=>{b.style.display=(!q||b.dataset.stName.includes(q))?'flex':'none';});"
                        style="width:100%; height:38px; padding:0 12px; border-radius:10px; border:1.5px solid #cbd5e1; font-size:13px; font-weight:600; box-sizing:border-box; outline:none;">
                    <div style="display:flex; flex-direction:column; gap:6px;">${rows}</div>
                </div>`;
        }

        const hdr = `<div style="min-width:0;"><div style="font-size:15px; font-weight:900; color:#0f172a; line-height:1.15;">${title}</div><div style="font-size:11px; font-weight:700; color:#64748b; line-height:1.2;">${subtitle}</div></div>`;
        UI.modal(hdr, bodyHtml, '');
        setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 40);
    },

    async shareReport() {
        const c = Store.getActiveCourse();
        if (!c) { UI.toast('Sin curso activo', 'warning'); return; }

        const docEl = document.getElementById('rpt-doc-content');
        if (!docEl) { UI.toast('No hay documento visible para compartir', 'warning'); return; }

        const sel = this._state.selectedReport || 'asistencia_mensual';
        const info = this._getReportTypes().find(r => r.id === sel);
        const cfg = this._getConfig();
        const isLandscape = cfg.orientation === 'landscape';
        const paperSize = cfg.paperSize === 'legal' ? 'legal' : 'letter';
        const reportName = info ? info.name : 'Reporte Oficial';
        const title = `${reportName} — ${c.grado} "${c.seccion}" (${c.asignatura})`;
        const safeBase = `${reportName}_${c.grado}_${c.seccion}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
        const fileName = `${safeBase || 'Reporte_Aula360'}.pdf`;

        UI.toast('Generando PDF para compartir por WhatsApp...', 'info');

        let tempWrap = null;
        try {
            if (typeof html2pdf === 'undefined' && window.Aula360Libs && typeof window.Aula360Libs.ensure === 'function') {
                await window.Aula360Libs.ensure('html2pdf');
            }
            if (typeof html2pdf === 'undefined') {
                throw new Error('Motor PDF no disponible');
            }

            const baseW = isLandscape ? (paperSize === 'legal' ? 1344 : 1056) : 816;
            tempWrap = document.createElement('div');
            tempWrap.style.cssText = `position:fixed; left:0; top:0; width:${baseW}px; background:#ffffff; z-index:-9999; opacity:0.01; pointer-events:none; box-sizing:border-box;`;
            const clone = docEl.cloneNode(true);
            clone.style.zoom = '1';
            clone.style.transform = 'none';
            clone.style.width = `${baseW}px`;
            clone.style.minWidth = `${baseW}px`;
            clone.style.maxWidth = 'none';
            clone.style.margin = '0';
            clone.style.padding = '18px 20px';
            clone.style.boxSizing = 'border-box';
            clone.style.boxShadow = 'none';
            clone.style.border = 'none';
            clone.style.borderRadius = '0';
            clone.style.overflow = 'visible';
            tempWrap.appendChild(clone);
            document.body.appendChild(tempWrap);

            // Medir el ancho real completo del contenido (incluyendo tablas anchas) para evitar recortes laterales
            const captureW = Math.max(baseW, clone.scrollWidth, tempWrap.scrollWidth);
            if (captureW > baseW) {
                tempWrap.style.width = `${captureW}px`;
                clone.style.width = `${captureW}px`;
            }

            const opt = {
                margin: [8, 6, 12, 6],
                filename: fileName,
                image: { type: 'jpeg', quality: 0.96 },
                pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.doc-footer-sign', '.sign-block'] },
                html2canvas: {
                    scale: 2,
                    width: captureW,
                    windowWidth: captureW,
                    scrollX: 0,
                    scrollY: 0,
                    useCORS: true,
                    logging: false,
                    backgroundColor: '#ffffff'
                },
                jsPDF: { unit: 'mm', format: paperSize, orientation: isLandscape ? 'landscape' : 'portrait' }
            };

            const pdfWorker = html2pdf().set(opt).from(clone).toPdf();
            const pdf = await pdfWorker.get('pdf');
            const totalPages = pdf.internal.getNumberOfPages();
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            for (let p = 1; p <= totalPages; p++) {
                pdf.setPage(p);
                pdf.setFont('helvetica', 'normal');
                pdf.setFontSize(8.5);
                pdf.setTextColor(100, 116, 139);
                pdf.text('Aula 360 HN · Documento Oficial', 8, pageH - 5);
                pdf.setFont('helvetica', 'bold');
                pdf.text(`Página ${p} de ${totalPages}`, pageW - 8, pageH - 5, { align: 'right' });
            }
            const blob = pdf.output('blob');

            if (typeof UI !== 'undefined' && typeof UI.shareData === 'function') {
                const shared = await UI.shareData({
                    title: title,
                    text: `${title} · Generado en Aula 360 HN`,
                    blob: blob,
                    fileName: fileName
                });
                if (shared && shared !== 'modal_opened') {
                    UI.toast('Documento PDF listo para compartir', 'success');
                } else if (!shared && typeof UI.showShareModal === 'function') {
                    UI.showShareModal({
                        title: title,
                        text: `${title} · Generado en Aula 360 HN`,
                        blob: blob,
                        fileName: fileName
                    });
                }
            } else if (typeof UI !== 'undefined' && typeof UI.showShareModal === 'function') {
                UI.showShareModal({
                    title: title,
                    text: `${title} · Generado en Aula 360 HN`,
                    blob: blob,
                    fileName: fileName
                });
            }
        } catch (err) {
            console.error('[Reportes] Error generando PDF para WhatsApp:', err);
            UI.toast('No se pudo generar el PDF automáticamente; abriendo vista de impresión', 'warning');
            if (typeof this.generateReport === 'function') this.generateReport();
        } finally {
            if (tempWrap && tempWrap.parentNode) tempWrap.parentNode.removeChild(tempWrap);
        }
    },

    onCentroChange(centroKey) {
        const allCourses = Store.get('cursos') || [];
        const normCE = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const match = allCourses.find(cr => normCE(cr.centroEducativo || 'Centro Educativo Principal') === centroKey);
        if (match) {
            Store.data.activeCourseId = match.id;
            if (typeof Store.save === 'function') Store.save();
            if (typeof UI !== 'undefined' && typeof UI.updateHeader === 'function') UI.updateHeader();
            if (this._state.lastConfig) {
                this._state.lastConfig.cursoId = match.id;
                delete this._state.lastConfig.parcialId;
                delete this._state.lastConfig.asisParcialId;
                delete this._state.lastConfig.estudianteId;
            }
        }
        Router._skipHistory = true;
        Router.navigate('reportes');
    },

    onCursoChange(cursoId) {
        if (!cursoId) return;
        Store.data.activeCourseId = cursoId;
        if (typeof Store.save === 'function') Store.save();
        if (typeof UI !== 'undefined' && typeof UI.updateHeader === 'function') UI.updateHeader();
        if (this._state.lastConfig) {
            this._state.lastConfig.cursoId = cursoId;
            delete this._state.lastConfig.parcialId;
            delete this._state.lastConfig.asisParcialId;
            delete this._state.lastConfig.estudianteId;
        }
        Router._skipHistory = true;
        Router.navigate('reportes');
    },

    openReportShortcut(reportId, category = null) {
        if (!reportId) return;
        this._state.selectedReport = reportId;
        this._state.previewVisible = true;
        const activeC = Store.getActiveCourse();
        this._state.lastConfig = this._state.lastConfig || {};
        if (activeC) {
            this._state.lastConfig.cursoId = activeC.id;
        }
        delete this._state.lastConfig.parcialId;
        delete this._state.lastConfig.asisParcialId;
        delete this._state.lastConfig.estudianteId;
        if (reportId === 'asistencia_mensual' && typeof Views !== 'undefined' && Views.Asistencia) {
            if (typeof Views.Asistencia.currentMonth === 'number') this._state.lastConfig.mes = Views.Asistencia.currentMonth;
            if (typeof Views.Asistencia.currentYear === 'number') this._state.lastConfig.anio = Views.Asistencia.currentYear;
        }
        if (category) {
            this._state.categoryFilter = category;
        } else {
            const rep = this._getReportTypes().find(r => r.id === reportId);
            if (rep) this._state.categoryFilter = rep.cat;
        }
        this._state.scrollTarget = 'preview';
        Router.navigate('reportes');
        setTimeout(() => {
            const el = document.getElementById('rpt-preview-area');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
    },

    selectReport(id) {
        this._state.selectedReport = id;
        this._state.previewVisible = true;
        const rep = this._getReportTypes().find(r => r.id === id);
        if (rep && this._state.categoryFilter !== 'todas' && this._state.categoryFilter !== rep.cat) {
            this._state.categoryFilter = rep.cat;
        }
        this._state.scrollTarget = 'config';
        if (this._state.lastConfig) {
            delete this._state.lastConfig.parcialId;
            delete this._state.lastConfig.estudianteId;
            delete this._state.lastConfig.orientation;
            delete this._state.lastConfig.paperSize;
        }
        if (typeof UI !== 'undefined' && UI._reportZoomMap) {
            delete UI._reportZoomMap['rpt-doc-content'];
        }
        Router._skipHistory = true;
        Router.navigate('reportes');
    },

    _closePreview() {
        this._state.previewVisible = false;
        Router.navigate('reportes');
    },

    showPreview() {
        if(this.saveConfig) this.saveConfig();
        this._state.previewVisible = true;
        Router.navigate('reportes');
        setTimeout(() => {
            const el = document.getElementById('rpt-preview-area');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 200);
    },

    updatePreview() {
        this.saveConfig();
        const sel = this._state.selectedReport;
        const c = Store.getActiveCourse();
        if (!sel || !c) return;

        // Fast local DOM update of the document content
        const docContent = document.getElementById('rpt-doc-content');
        if (docContent) {
            const previewContent = this._buildPreviewContent(sel, c);
            docContent.innerHTML = previewContent + this._docWatermark();
            
            // Update orientation class & mobile fit-to-screen scaling
            const cfg = this._getConfig();
            if (cfg.orientation === 'landscape') {
                docContent.classList.add('landscape');
            } else {
                docContent.classList.remove('landscape');
            }
            if (typeof window !== 'undefined' && window.innerWidth <= 640) {
                const paperW = cfg.orientation === 'landscape' ? 1056 : 820;
                const mobileFitPct = Math.max(25, Math.min(100, Math.floor(((window.innerWidth - 34) / paperW) * 100)));
                docContent.style.width = paperW + 'px';
                docContent.style.maxWidth = 'none';
                if (!UI._reportZoomMap || !UI._reportZoomMap['rpt-doc-content']) {
                    docContent.style.zoom = (mobileFitPct / 100);
                    const lbl = document.getElementById('rpt-zoom-label');
                    if (lbl) lbl.textContent = mobileFitPct + '%';
                }
            }
            
            // Re-render lucide icons
            if (window.lucide) window.lucide.createIcons();
            return;
        }

        // Fallback to full route navigation if the preview DOM is not present
        Router.navigate('reportes');
    },

    onMount() {
        if (this._state.scrollTarget === 'config') {
            const el = document.getElementById('rpt-config-panel');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (typeof this._state.scrollTarget === 'number') {
            window.scrollTo(0, this._state.scrollTarget);
        }
        this._state.scrollTarget = null;
    },

    _getCourseParcialesWithDates(c) {
        if (!c) return [];
        if (typeof Views !== 'undefined' && Views.Cuadro1 && typeof Views.Cuadro1.getCourseParciales === 'function') {
            return Views.Cuadro1.getCourseParciales(c.id);
        }
        const anio = (c && c.anio) || (Store.data && Store.data.configAcademica && Store.data.configAcademica.anio) || new Date().getFullYear();
        const defaultStarts = [`${anio}-02-01`, `${anio}-04-16`, `${anio}-07-01`, `${anio}-09-16`];
        const defaultEnds   = [`${anio}-04-15`, `${anio}-06-30`, `${anio}-09-15`, `${anio}-11-30`];
        const defaultNames  = ['Primer Parcial', 'Segundo Parcial', 'Tercer Parcial', 'Cuarto Parcial'];
        let cParciales = Store.getParcialByCourse ? (Store.getParcialByCourse(c.id) || []) : [];
        if (!cParciales.length) {
            cParciales = [1, 2, 3, 4].map((num, idx) => ({
                id: 'p' + num,
                numero: num,
                nombre: defaultNames[idx],
                fechaInicio: defaultStarts[idx],
                fechaFin: defaultEnds[idx]
            }));
        }
        return cParciales.slice(0, 4).map((p, idx) => ({
            id: p.id || ('p' + (idx + 1)),
            numero: p.numero || (idx + 1),
            nombre: p.nombre || defaultNames[idx],
            fechaInicio: p.fechaInicio || defaultStarts[idx],
            fechaFin: p.fechaFin || defaultEnds[idx]
        }));
    },

    _isDateInParcialRange(fechaStr, fechaInicio, fechaFin) {
        if (!fechaStr || !fechaInicio || !fechaFin) return false;
        const f = String(fechaStr).trim().slice(0, 10);
        const ini = String(fechaInicio).trim().slice(0, 10);
        const fin = String(fechaFin).trim().slice(0, 10);
        if (f >= ini && f <= fin) return true;
        if (f.length === 10 && ini.length === 10 && fin.length === 10) {
            const md = f.slice(5);
            const mdIni = ini.slice(5);
            const mdFin = fin.slice(5);
            if (md >= mdIni && md <= mdFin) return true;
        }
        return false;
    },

    _getDeduplicatedCourseAttendance(c) {
        if (!c) return [];
        const validCourseIds = [c.id];
        if (typeof Logic !== 'undefined' && typeof Logic.getParallelCourses === 'function') {
            (Logic.getParallelCourses(c.id) || []).forEach(id => {
                if (id && !validCourseIds.includes(id)) validCourseIds.push(id);
            });
        }
        const allAtt = Store.get('asistencia') || [];
        const byStudentDate = new Map();
        // First pass: parallel courses; second pass: active course (so active course always takes priority on the same date)
        allAtt.forEach(a => {
            if (!a || !a.estudianteId || !a.fecha) return;
            const cid = a.cursoId || a.courseId;
            if (!validCourseIds.includes(cid)) return;
            const fKey = String(a.fecha).trim().slice(0, 10);
            const mapKey = `${a.estudianteId}_${fKey}`;
            const existing = byStudentDate.get(mapKey);
            if (!existing || cid === c.id) {
                byStudentDate.set(mapKey, { ...a, fecha: fKey });
            }
        });
        return Array.from(byStudentDate.values());
    },

    onAsisModoChange(modo) {
        const cfg = this._getConfig();
        cfg.asisModo = modo;
        this._state.lastConfig = cfg;
        this._state.previewVisible = true;
        this._state.scrollTarget = 'config';
        Router.navigate('reportes');
    },

    onAsisParcialChange(parcialId) {
        const c = Store.getActiveCourse();
        const pList = this._getCourseParcialesWithDates(c);
        const pObj = pList.find(p => String(p.id) === String(parcialId)) || pList[0];
        const pSel = document.getElementById('rpt-asis-parcial');
        if (pSel && pObj) pSel.value = pObj.id;
        const iniEl = document.getElementById('rpt-asis-ini');
        const finEl = document.getElementById('rpt-asis-fin');
        if (pObj) {
            if (iniEl) iniEl.value = pObj.fechaInicio || '';
            if (finEl) finEl.value = pObj.fechaFin || '';
        }
        // Actualizar estado visual de los pills en móvil
        if (pSel && pSel.parentElement) {
            const pills = pSel.parentElement.querySelectorAll('.rpt-mob-pill');
            pills.forEach(btn => {
                const oc = btn.getAttribute('onclick') || '';
                btn.classList.toggle('active', oc.includes(`'${pObj ? pObj.id : parcialId}'`));
            });
        }
        this.updatePreview();
    },

    onAsisDateChange() {
        const c = Store.getActiveCourse();
        const pSel = document.getElementById('rpt-asis-parcial');
        const iniEl = document.getElementById('rpt-asis-ini');
        const finEl = document.getElementById('rpt-asis-fin');
        if (c && pSel && iniEl && finEl && iniEl.value && finEl.value) {
            const pId = pSel.value;
            if (Store.data && Array.isArray(Store.data.parciales)) {
                const storeP = Store.data.parciales.find(p => String(p.id) === String(pId) && (p.cursoId === c.id || p.courseId === c.id));
                if (storeP) {
                    storeP.fechaInicio = iniEl.value;
                    storeP.fechaFin = finEl.value;
                    if (typeof Store.save === 'function') Store.save();
                }
            }
        }
        this.updatePreview();
    },

    saveConfig() {
        this._state.lastConfig = this._getConfig();
    },

    _getConfig() {
        const mes = document.getElementById('rpt-mes');
        const mesPF = document.getElementById('rpt-mes-pf');
        const anio = document.getElementById('rpt-anio');
        const parcial = document.getElementById('rpt-parcial');
        const orient = document.getElementById('rpt-orient');
        const paperSizeEl = document.getElementById('rpt-paper-size');
        const estCuadroEl = document.getElementById('rpt-est-cuadro');
        const curso = document.getElementById('rpt-curso');
        const estudiante = document.getElementById('rpt-estudiante');
        const sartEstado = document.getElementById('rpt-sart-estado');
        const asisModoEl = document.getElementById('rpt-asis-modo');
        const asisParcialEl = document.getElementById('rpt-asis-parcial');
        const asisIniEl = document.getElementById('rpt-asis-ini');
        const asisFinEl = document.getElementById('rpt-asis-fin');
        
        const last = this._state.lastConfig || {};
        const sel = this._state.selectedReport;
        
        const c = Store.getActiveCourse();
        const parciales = c ? Store.getParcialByCourse(c.id) : [];
        const pWithDates = c ? this._getCourseParcialesWithDates(c) : [];
        const todayStr = new Date().toISOString().split('T')[0];
        const currentParcialObj = pWithDates.find(p => this._isDateInParcialRange(todayStr, p.fechaInicio, p.fechaFin))
            || (pWithDates.length > 0 && todayStr > String(pWithDates[pWithDates.length - 1].fechaFin || '') ? pWithDates[pWithDates.length - 1] : null);
        const matchedCurrentParcial = currentParcialObj
            ? (parciales.find(p => String(p.id) === String(currentParcialObj.id) || (p.numero && p.numero === currentParcialObj.numero)) || currentParcialObj)
            : null;
        const defaultParcialId = matchedCurrentParcial ? matchedCurrentParcial.id : (parciales.length > 0 ? parciales[0].id : '');
        const defaultOrient = ['ficha_estudiante', 'informe_sart', 'estudiantes_riesgo'].includes(sel) ? 'portrait' : 'landscape';
        const defaultPaperSize = ['parte_mensual', 'estadistica_condensado'].includes(sel) ? 'legal' : 'letter';

        const curMonthVal = mes ? parseInt(mes.value) : (last.mes !== undefined ? last.mes : new Date().getMonth());
        const curYearVal = anio ? parseInt(anio.value) : (last.anio || new Date().getFullYear());
        const midMonthDate = `${curYearVal}-${String(curMonthVal + 1).padStart(2, '0')}-15`;
        const matchedParcialByMonth = pWithDates.find(p => this._isDateInParcialRange(midMonthDate, p.fechaInicio, p.fechaFin)) || pWithDates[pWithDates.length - 1] || pWithDates[0];
        const chosenAsisParcialId = asisParcialEl ? asisParcialEl.value : (last.asisParcialId || (matchedParcialByMonth ? matchedParcialByMonth.id : defaultParcialId));
        const chosenParcialObj = pWithDates.find(p => String(p.id) === String(chosenAsisParcialId)) || matchedParcialByMonth || { fechaInicio: `${curYearVal}-02-01`, fechaFin: `${curYearVal}-04-15` };

        const students = c ? Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado') : [];
        const defaultStudentId = students.length > 0 ? students[0].id : '';

        return {
            cursoId: curso ? curso.value : (c ? c.id : (last.cursoId || null)),
            mes: curMonthVal,
            mesPF: mesPF ? mesPF.value : (last.mesPF || 'Febrero/Marzo'),
            anio: curYearVal,
            parcialId: parcial ? parcial.value : (last.parcialId !== undefined ? last.parcialId : defaultParcialId),
            asisModo: asisModoEl ? asisModoEl.value : (last.asisModo || 'mensual'),
            asisParcialId: chosenAsisParcialId,
            asisFechaInicio: asisIniEl ? asisIniEl.value : (last.asisParcialId === chosenAsisParcialId && last.asisFechaInicio ? last.asisFechaInicio : chosenParcialObj.fechaInicio),
            asisFechaFin: asisFinEl ? asisFinEl.value : (last.asisParcialId === chosenAsisParcialId && last.asisFechaFin ? last.asisFechaFin : chosenParcialObj.fechaFin),
            orientation: orient ? orient.value : (last.orientation || defaultOrient),
            paperSize: paperSizeEl ? paperSizeEl.value : (last.paperSize || defaultPaperSize),
            estCuadro: estCuadroEl ? estCuadroEl.value : (last.estCuadro || 'todos'),
            estudianteId: estudiante ? estudiante.value : (last.estudianteId || defaultStudentId),
            sartEstado: sartEstado ? sartEstado.value : (last.sartEstado || 'Todas')
        };
    },

    _getDirector(c) {
        const sysConfig = Store.data.configCentro || Store.data.configAcademica || {};
        let d = (c && c.director && c.director.trim())
            || (sysConfig.director && sysConfig.director.trim())
            || (sysConfig.nombreDirector && sysConfig.nombreDirector.trim())
            || (Store.data.configCentro?.director && Store.data.configCentro.director.trim())
            || (Store.data.configAcademica?.director && Store.data.configAcademica.director.trim());
        if (!d && Store.data.centrosEducativos && Store.data.centrosEducativos.length > 0) {
            const ce = Store.data.centrosEducativos.find(x => (c && (x.nombre === c.centroEducativo || x.codigoCentro === c.codigoCentro || x.codigo === c.codigoCentro)));
            if (ce && ce.director) d = ce.director.trim();
            else if (Store.data.centrosEducativos[0].director) d = Store.data.centrosEducativos[0].director.trim();
        }
        if (!d && Store.data.cursos) {
            const cur = Store.data.cursos.find(x => x.director && x.director.trim());
            if (cur) d = cur.director.trim();
        }
        return d || '';
    },

    _getDocente(c) {
        const sysConfig = Store.data.configCentro || Store.data.configAcademica || {};
        return (Store.data.perfilDocente?.nombre && Store.data.perfilDocente.nombre.trim())
            || (c && c.docente && c.docente.trim())
            || (sysConfig.docente && sysConfig.docente.trim())
            || (sysConfig.nombreDocente && sysConfig.nombreDocente.trim())
            || '';
    },

    _buildPreviewContent(reportId, c) {
        const cfg = this._getConfig();
        if (cfg.cursoId && reportId === 'tabulacion_formativas') {
            const overrideCourse = Store.get('cursos').find(x => x.id === cfg.cursoId);
            if (overrideCourse) c = overrideCourse;
        }
        switch(reportId) {
            case 'asistencia_mensual': return this._buildAsistenciaMensual(c);
            case 'parte_mensual': return this._buildParteMensual(c);
            case 'cuadro_controlador': return this._buildCuadroControlador(c);
            case 'tabulacion_formativas': return this._buildTabulacionFormativas(c);
            case 'tabulacion_mensual': return this._buildTabulacionMensual(c);
            case 'acta_final': return this._buildActaCalificaciones(c);
            case 'informe_sart': return this._buildInformeSART(c);
            case 'consolidado_asistencia': return this._buildConsolidadoAsistencia(c);
            case 'reporte_parcial_detallado': return this._buildReporteParcialDetallado(c);
            case 'ficha_estudiante': return this._buildFichaEstudiante(c);
            case 'comparativo_parciales': return this._buildComparativoParciales(c);
            case 'estudiantes_riesgo': return this._buildEstudiantesRiesgo(c);
            case 'reporte_conducta': return this._buildReporteConducta(c);
            case 'estadistica_condensado': return this._buildEstadisticaCondensado(c);
            default: return '<p>Selecciona un tipo de reporte.</p>';
        }
    },

    _docHeader(c, title, subtitle) {
        const _normCE2 = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/CENTRO DE EDUCACION BASICA GUBERNAMENTAL|CENTRO DE EDUCACION BASICA|ESCUELA DE EDUCACION BASICA|CENTRO ESCOLAR|ESCUELA|INSTITUTO|C\.E\.B\.G\.|C\.E\.B\.G|CEBG|C\.E\.B\.|C\.E\.B|CEB/g, '').replace(/[^A-Z0-9]/g, '');
        const matchedCE2 = (Store.data.centrosEducativos || []).find(x => (c.centroId && x.id === c.centroId) || (_normCE2(x.nombre) && _normCE2(x.nombre) === _normCE2(c.centroEducativo)));
        if (matchedCE2) {
            if (matchedCE2.comunidad) c.comunidad = matchedCE2.comunidad;
            if (matchedCE2.codigoCentro) c.codigoCentro = matchedCE2.codigoCentro;
            if (matchedCE2.municipio) c.municipio = matchedCE2.municipio;
            if (matchedCE2.departamento) c.departamento = matchedCE2.departamento;
            if (matchedCE2.zona) c.zona = matchedCE2.zona;
            if (matchedCE2.director) c.director = matchedCE2.director;
        }

        let rawSchool = (matchedCE2 && matchedCE2.nombre ? matchedCE2.nombre : (c.centroEducativo || 'Centro Educativo')).trim();
        let cleanBaseName = rawSchool
            .replace(/^(C\.?E\.?B\.?G\.?|CEBG|C\.?E\.?B\.?|CEB|CENTRO DE EDUCACI[ÓO]N B[ÁA]SICA GUBERNAMENTAL|CENTRO DE EDUCACI[ÓO]N B[ÁA]SICA)\s+/i, '')
            .replace(/^["“”']+|["“”']+$/g, '')
            .trim();
        const schoolName = cleanBaseName ? `Centro de Educación Básica "${cleanBaseName}"` : 'Centro de Educación Básica';

        const locationParts = [];
        if (c.comunidad) locationParts.push(c.comunidad.trim());
        if (c.municipio) locationParts.push(c.municipio.trim());
        if (c.departamento) locationParts.push(c.departamento.trim());
        const locationText = locationParts.join(', ');

        let logo = (matchedCE2 && matchedCE2.logo) || (c && c.logo) || (Store.data.configCentro && Store.data.configCentro.logo) || '';
        if (!logo && Store.data.centrosEducativos && Store.data.centrosEducativos.length > 0) {
            const withLogo = Store.data.centrosEducativos.find(x => x && x.logo);
            if (withLogo) logo = withLogo.logo;
        }

        const logoElementHtml = logo ? `
            <img src="${logo}" alt="Logo" style="width: 68px; height: 68px; object-fit: contain; border-radius: 6px; border: 1px solid #cbd5e1; padding: 3px; background: #ffffff; flex-shrink: 0;" />
        ` : `
            <div style="width: 66px; height: 66px; border-radius: 8px; border: 1.5px solid #1e293b; background: #f8fafc; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; color: #0f172a; font-family: Georgia, serif; padding: 4px; text-align: center;">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <path d="M8 11h8"/>
                    <path d="M12 7v8"/>
                </svg>
                <span style="font-size: 7.5px; font-weight: 800; letter-spacing: 0.04em; margin-top: 2px;">SEDUC HN</span>
            </div>
        `;

        const directorNombre = this._getDirector(c);
        const docenteNombre = this._getDocente(c);

        const isParcialSub = subtitle && String(subtitle).toLowerCase().includes('parcial');
        const parcialText = isParcialSub ? subtitle : '';
        const displayedSubtitle = isParcialSub ? '' : subtitle;

        return `<div class="doc-header-inst" style="border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 10px; border-bottom: 1px solid #cbd5e1;">
                ${logoElementHtml}
                <div style="flex: 1; text-align: center;">
                    <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #0f172a; font-family: 'Times New Roman', Georgia, serif;">Secretaría de Educación</div>
                    <div class="doc-inst-name" style="margin: 2px 0; font-size: 15.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; font-family: 'Times New Roman', Georgia, serif;">${schoolName}</div>
                    ${locationText ? `<div style="font-size: 11px; color: #334155; font-family: Arial, sans-serif; font-weight: 600;">${locationText}</div>` : ''}
                    <div class="doc-report-title" style="margin-top: 6px; font-size: 13.5px; font-weight: 900; text-transform: uppercase; color: #065f46; letter-spacing: 0.04em;">${title}</div>
                    ${displayedSubtitle ? `<div style="font-size: 11px; color: #475569; margin-top: 2px; font-family: Arial, sans-serif; font-weight: 700;">${displayedSubtitle}</div>` : ''}
                </div>
                <div style="width: 66px; flex-shrink: 0;"></div>
            </div>
            <div class="doc-meta-row" style="margin-top: 8px; padding-top: 0; border-top: none; font-size: 11px; font-family: Arial, sans-serif; color: #334155; display: flex; justify-content: center; align-items: center; gap: 24px; flex-wrap: wrap;">
                <span style="font-family: Arial, sans-serif; font-size: 11px; color: #334155;">Campo del Conocimiento: <b style="color: #0f172a; font-family: Arial, sans-serif; font-size: 11px;">${c.asignatura || ''}</b></span>
                <span style="font-family: Arial, sans-serif; font-size: 11px; color: #334155;">Grado: <b style="color: #0f172a; font-family: Arial, sans-serif; font-size: 11px;">${c.grado || ''} &ldquo;${c.seccion || ''}&rdquo;</b></span>
                ${parcialText ? `<span style="font-family: Arial, sans-serif; font-size: 11px; color: #334155;">Parcial: <b style="color: #0f172a; font-family: Arial, sans-serif; font-size: 11px;">${parcialText}</b></span>` : ''}
            </div>
        </div>`;
    },

    _buildAsistenciaMensual(c) {
        const cfg = this._getConfig();
        const asisModo = cfg.asisModo || 'mensual';
        const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const month = cfg.mes;
        const year = cfg.anio;
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const attendance = this._getDeduplicatedCourseAttendance(c);
        const pWithDates = this._getCourseParcialesWithDates(c);
        const activeParcial = pWithDates.find(p => String(p.id) === String(cfg.asisParcialId)) || pWithDates[0] || { id: 'p1', numero: 1, nombre: 'Primer Parcial', fechaInicio: `${year}-02-01`, fechaFin: `${year}-04-15` };
        const pIni = cfg.asisFechaInicio || activeParcial.fechaInicio;
        const pFin = cfg.asisFechaFin || activeParcial.fechaFin;

        const fmtFull = (dStr) => {
            if (!dStr || dStr.length < 10) return dStr || '';
            const pts = dStr.slice(0, 10).split('-');
            return pts.length === 3 ? `${pts[2]}/${pts[1]}/${pts[0]}` : dStr;
        };
        const fmtShort = (dStr) => {
            if (!dStr || dStr.length < 10) return dStr || '';
            const pts = dStr.slice(0, 10).split('-');
            return pts.length === 3 ? `${pts[2]}/${pts[1]}` : dStr;
        };

        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        const bdr = 'border:1px solid #94a3b8;';

        // MODO 2: INASISTENCIAS DEL PARCIAL (SEGÚN FECHA DE INICIO Y CIERRE DEL PARCIAL, DESGLOSADO POR LOS MESES DEL PARCIAL)
        if (asisModo === 'parcial') {
            const iniParts = String(pIni).slice(0, 10).split('-').map(Number);
            const finParts = String(pFin).slice(0, 10).split('-').map(Number);
            const startY = iniParts[0] || year, startM = (iniParts[1] || 2) - 1, startD = iniParts[2] || 1;
            const endY = finParts[0] || year, endM = (finParts[1] || 4) - 1, endD = finParts[2] || 30;

            const monthPalette = ['#BBF7D0', '#BAE6FD', '#FDE68A', '#CBD5E1', '#E9D5FF'];
            const parcialMonths = [];
            let curY = startY, curM = startM;
            let safety = 0;
            while ((curY < endY || (curY === endY && curM <= endM)) && safety < 14) {
                const daysInCurM = new Date(curY, curM + 1, 0).getDate();
                const dFrom = (curY === startY && curM === startM) ? startD : 1;
                const dTo = (curY === endY && curM === endM) ? endD : daysInCurM;
                const mIni = `${curY}-${String(curM + 1).padStart(2, '0')}-${String(dFrom).padStart(2, '0')}`;
                const mFin = `${curY}-${String(curM + 1).padStart(2, '0')}-${String(dTo).padStart(2, '0')}`;
                parcialMonths.push({
                    monthIndex: curM,
                    monthName: monthNames[curM] || 'Mes',
                    rangeLabel: `${String(dFrom).padStart(2, '0')}/${String(curM + 1).padStart(2, '0')} - ${String(dTo).padStart(2, '0')}/${String(curM + 1).padStart(2, '0')}`,
                    ini: mIni,
                    fin: mFin,
                    color: monthPalette[parcialMonths.length % monthPalette.length],
                    totalJ: 0,
                    totalI: 0
                });
                curM++;
                if (curM > 11) { curM = 0; curY++; }
                safety++;
            }

            let grandTotalI = 0, grandTotalJ = 0;

            const rows = students.map((s, idx) => {
                const stParcialRecords = attendance.filter(a => a.estudianteId === s.id && this._isDateInParcialRange(a.fecha, pIni, pFin));
                let stI = 0, stJ = 0;

                const monthCells = parcialMonths.map(pm => {
                    const mRecs = stParcialRecords.filter(a => this._isDateInParcialRange(a.fecha, pm.ini, pm.fin));
                    const mJ = mRecs.filter(a => ['J', 'E', 'PM'].includes(String(a.estado || '').toUpperCase())).length;
                    const mI = mRecs.filter(a => String(a.estado || '').toUpperCase() === 'A').length;
                    const mTot = mJ + mI;
                    pm.totalJ += mJ;
                    pm.totalI += mI;
                    stJ += mJ;
                    stI += mI;
                    return `<td style="${bdr} text-align:center; padding:4px 3px; font-weight:${mJ > 0 ? '700' : '400'}; color:${mJ > 0 ? '#008ca8' : '#64748B'};">${mJ}</td>
                            <td style="${bdr} text-align:center; padding:4px 3px; font-weight:${mI > 0 ? '800' : '400'}; color:${mI > 0 ? '#DC2626' : '#64748B'};">${mI}</td>
                            <td style="${bdr} text-align:center; padding:4px 3px; font-weight:700; background:#F8FAFC; color:#0F172A;">${mTot}</td>`;
                }).join('');

                grandTotalJ += stJ;
                grandTotalI += stI;
                const stTotal = stJ + stI;

                return `<tr>
                    <td style="${bdr} text-align:center; width:30px; font-weight:700; padding:4px 2px;">${idx + 1}</td>
                    <td style="${bdr} text-align:left; padding:4px 8px; font-weight:600; white-space:nowrap;">${s.nombreCompleto}</td>
                    ${monthCells}
                    <td style="${bdr} text-align:center; width:34px; font-weight:700; color:#008ca8;">${stJ}</td>
                    <td style="${bdr} text-align:center; width:34px; font-weight:800; color:${stI > 0 ? '#DC2626' : '#0F172A'};">${stI}</td>
                    <td style="${bdr} text-align:center; width:44px; font-weight:900; background:#FFF1F2; color:#9F1239;">${stTotal}</td>
                </tr>`;
            }).join('');

            const monthGroupHeaders = parcialMonths.map(pm => `
                <th colspan="3" style="${bdr} text-align:center; background:${pm.color}; color:#0F172A; padding:5px 4px; font-size:10.5px; font-weight:800;">
                    <div>${pm.monthName}</div>
                    <div style="font-size:8.5px; font-weight:600; color:#334155;">(${pm.rangeLabel})</div>
                </th>`).join('');

            const monthSubHeaders = parcialMonths.map(() => `
                <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:30px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Justificadas">J</th>
                <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:30px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Injustificadas">I</th>
                <th style="${bdr} text-align:center; background:#F1F5F9; color:#0F172A; width:36px; padding:3px 2px; font-size:9px; font-weight:800;">Total</th>
            `).join('');

            const footerMonthTotals = parcialMonths.map(pm => `
                <td style="${bdr} text-align:center; font-weight:800; background:#F8FAFC;">${pm.totalJ}</td>
                <td style="${bdr} text-align:center; font-weight:800; background:#F8FAFC; color:#DC2626;">${pm.totalI}</td>
                <td style="${bdr} text-align:center; font-weight:900; background:#E2E8F0;">${pm.totalJ + pm.totalI}</td>
            `).join('');

            return `${this._docHeader(c, 'Registro de Inasistencias del Parcial', `${activeParcial.nombre} (${fmtFull(pIni)} al ${fmtFull(pFin)})`)}
            <table class="doc-table" style="width:100%; border-collapse:collapse; font-family:Arial, sans-serif; font-size:10.5px; color:#0F172A; margin-top:8px;">
                <thead>
                    <tr>
                        <th rowspan="2" style="${bdr} width:30px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:5px 2px;">N.L.</th>
                        <th rowspan="2" style="${bdr} min-width:190px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:5px 8px;">Alumno/a</th>
                        ${monthGroupHeaders}
                        <th colspan="3" style="${bdr} text-align:center; background:#FDA4AF; color:#0F172A; padding:5px 4px; font-size:10.5px; font-weight:800;">Faltas del Parcial</th>
                    </tr>
                    <tr>
                        ${monthSubHeaders}
                        <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:34px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Justificadas">J</th>
                        <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:34px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Injustificadas">I</th>
                        <th style="${bdr} text-align:center; background:#FFE4E6; color:#9F1239; width:44px; padding:3px 2px; font-size:9.5px; font-weight:900;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                    <tr style="background:#F1F5F9; font-weight:800;">
                        <td colspan="2" style="${bdr} text-align:right; padding:5px 10px; font-weight:900;">TOTALES:</td>
                        ${footerMonthTotals}
                        <td style="${bdr} text-align:center; font-weight:800;">${grandTotalJ}</td>
                        <td style="${bdr} text-align:center; font-weight:900; color:#DC2626;">${grandTotalI}</td>
                        <td style="${bdr} text-align:center; font-weight:900; background:#FFE4E6; color:#9F1239;">${grandTotalJ + grandTotalI}</td>
                    </tr>
                </tbody>
            </table>
            <div class="doc-footer-sign" style="margin-top:34px;">
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                    <div class="sign-line">Firma del Docente</div>
                </div>
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                    <div class="sign-line">Firma del Director(a)</div>
                </div>
            </div>`;
        }

        // MODO 3: INASISTENCIAS ANUALES (UNA COLUMNA PARA CADA MES DEL AÑO LECTIVO + FALTAS J / I / TOTAL)
        if (asisModo === 'anual') {
            const schoolMonthIndices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; // Febrero (1) a Noviembre (10)
            const monthTotals = schoolMonthIndices.map(() => 0);
            let grandAnualI = 0, grandAnualJ = 0;

            const rows = students.map((s, idx) => {
                const stRecords = attendance.filter(a => a.estudianteId === s.id);
                let stI = 0, stJ = 0;
                stRecords.forEach(a => {
                    const st = String(a.estado || '').toUpperCase();
                    if (st === 'A') stI++;
                    else if (st === 'J' || st === 'E' || st === 'PM') stJ++;
                });

                const monthCells = schoolMonthIndices.map((mIdx, colPos) => {
                    const mStr = String(mIdx + 1).padStart(2, '0');
                    const mAbs = stRecords.filter(a => {
                        if (String(a.estado || '').toUpperCase() !== 'A') return false;
                        const pts = String(a.fecha || '').slice(0, 10).split('-');
                        return pts.length >= 2 && pts[1] === mStr;
                    }).length;
                    monthTotals[colPos] += mAbs;
                    return `<td style="${bdr} text-align:center; padding:4px 3px; font-weight:${mAbs > 0 ? '800' : '400'}; color:${mAbs > 0 ? '#DC2626' : '#475569'};">${mAbs}</td>`;
                }).join('');

                grandAnualI += stI;
                grandAnualJ += stJ;
                const stTot = stJ + stI;

                return `<tr>
                    <td style="${bdr} text-align:center; width:30px; font-weight:700; padding:4px 2px;">${idx + 1}</td>
                    <td style="${bdr} text-align:left; padding:4px 8px; font-weight:600; white-space:nowrap;">${s.nombreCompleto}</td>
                    ${monthCells}
                    <td style="${bdr} text-align:center; width:34px; font-weight:700; color:#008ca8;">${stJ}</td>
                    <td style="${bdr} text-align:center; width:34px; font-weight:800; color:${stI > 0 ? '#DC2626' : '#0F172A'};">${stI}</td>
                    <td style="${bdr} text-align:center; width:44px; font-weight:900; background:#FFF1F2; color:#9F1239;">${stTot}</td>
                </tr>`;
            }).join('');

            const monthHeaders = schoolMonthIndices.map(mIdx =>
                `<th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; font-size:9.5px; font-weight:800; padding:4px 4px; width:54px;">${monthNames[mIdx]}</th>`
            ).join('');
            const footerMonthCells = monthTotals.map(t =>
                `<td style="${bdr} text-align:center; font-weight:800; background:#F8FAFC; color:${t > 0 ? '#DC2626' : '#0F172A'};">${t}</td>`
            ).join('');

            return `${this._docHeader(c, 'Registro de Inasistencias Anuales', `Año Lectivo ${year}`)}
            <table class="doc-table" style="width:100%; border-collapse:collapse; font-family:Arial, sans-serif; font-size:10.5px; color:#0F172A; margin-top:8px;">
                <thead>
                    <tr>
                        <th rowspan="2" style="${bdr} width:30px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:5px 2px;">N.L.</th>
                        <th rowspan="2" style="${bdr} min-width:185px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:5px 8px;">Alumno/a</th>
                        <th colspan="3" style="${bdr} text-align:center; background:#BBF7D0; color:#0F172A; font-size:10px; font-weight:800; padding:5px;">I Parcial</th>
                        <th colspan="2" style="${bdr} text-align:center; background:#BAE6FD; color:#0F172A; font-size:10px; font-weight:800; padding:5px;">II Parcial</th>
                        <th colspan="3" style="${bdr} text-align:center; background:#FDE68A; color:#0F172A; font-size:10px; font-weight:800; padding:5px;">III Parcial</th>
                        <th colspan="2" style="${bdr} text-align:center; background:#CBD5E1; color:#0F172A; font-size:10px; font-weight:800; padding:5px;">IV Parcial</th>
                        <th colspan="3" style="${bdr} text-align:center; background:#FDA4AF; color:#0F172A; font-size:10px; font-weight:800; padding:5px;">Faltas Anuales</th>
                    </tr>
                    <tr>
                        ${monthHeaders}
                        <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:34px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Justificadas">J</th>
                        <th style="${bdr} text-align:center; background:#F8FAFC; color:#0F172A; width:34px; padding:3px 2px; font-size:9.5px; font-weight:800;" title="Injustificadas">I</th>
                        <th style="${bdr} text-align:center; background:#FFE4E6; color:#9F1239; width:44px; padding:3px 2px; font-size:9.5px; font-weight:900;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                    <tr style="background:#F1F5F9; font-weight:800;">
                        <td colspan="2" style="${bdr} text-align:right; padding:5px 10px; font-weight:900;">TOTALES ANUALES:</td>
                        ${footerMonthCells}
                        <td style="${bdr} text-align:center; font-weight:800;">${grandAnualJ}</td>
                        <td style="${bdr} text-align:center; font-weight:900; color:#DC2626;">${grandAnualI}</td>
                        <td style="${bdr} text-align:center; font-weight:900; background:#FFE4E6; color:#9F1239;">${grandAnualJ + grandAnualI}</td>
                    </tr>
                </tbody>
            </table>
            <div class="doc-footer-sign" style="margin-top:34px;">
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                    <div class="sign-line">Firma del Docente</div>
                </div>
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                    <div class="sign-line">Firma del Director(a)</div>
                </div>
            </div>`;
        }

        // MODO 1: REGISTRO DE ASISTENCIA MENSUAL (FORMATO SEMANA 1, SEMANA 2, SEMANA 3, SEMANA 4 [L M M J V] + FALTAS [J | I])
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const weekLetters = ['L', 'M', 'M', 'J', 'V'];
        const weekColors = ['#BBF7D0', '#BAE6FD', '#FDE68A', '#CBD5E1', '#E9D5FF'];

        // Construir bloques semanales Lunes a Viernes del mes seleccionado
        const weeks = [];
        let currentWeek = [null, null, null, null, null];
        for (let d = 1; d <= daysInMonth; d++) {
            const dt = new Date(year, month, d);
            const dow = dt.getDay(); // 0=Dom, 1=Lun .. 5=Vie, 6=Sab
            if (dow >= 1 && dow <= 5) {
                const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                currentWeek[dow - 1] = { d, ds, letter: weekLetters[dow - 1] };
                if (dow === 5) {
                    weeks.push(currentWeek);
                    currentWeek = [null, null, null, null, null];
                }
            }
        }
        if (currentWeek.some(Boolean)) {
            weeks.push(currentWeek);
        }
        while (weeks.length < 4) {
            weeks.push([null, null, null, null, null]);
        }

        const weekGroupHeaders = weeks.map((wk, wIdx) => {
            const bg = weekColors[wIdx % weekColors.length];
            return `<th colspan="5" style="${bdr} text-align:center; background:${bg}; color:#0F172A; font-size:10.5px; font-weight:800; padding:5px 2px;">Semana ${wIdx + 1}</th>`;
        }).join('');

        const daySubHeaders = weeks.map(wk =>
            wk.map((slot, dIdx) => {
                const ltr = weekLetters[dIdx];
                const dayNum = slot ? `<div style="font-size:7.5px; font-weight:600; color:#64748B; line-height:1;">${slot.d}</div>` : '';
                return `<th style="${bdr} width:22px; min-width:22px; text-align:center; background:#F8FAFC; color:#0F172A; padding:2px 1px; font-size:9.5px; font-weight:800;"><div>${ltr}</div>${dayNum}</th>`;
            }).join('')
        ).join('');

        const rows = students.map((s, idx) => {
            let countP = 0;
            let countA = 0;
            let countJ = 0;
            let countT = 0;

            const cells = weeks.map(wk =>
                wk.map(slot => {
                    if (!slot) {
                        return `<td style="${bdr} width:21px; height:20px; background:#F8FAFC; padding:2px 1px;"></td>`;
                    }
                    const isNL = (typeof Views !== 'undefined' && Views.Asistencia && typeof Views.Asistencia.getNonSchoolDayInfo === 'function')
                        ? Views.Asistencia.getNonSchoolDayInfo(slot.ds, c.id)
                        : null;
                    if (isNL) {
                        return `<td style="${bdr} width:21px; height:20px; text-align:center; font-size:8px; font-weight:700; color:#92400E; background:#FFFBEB; padding:2px 1px;" title="${isNL.label || isNL.reason || 'No lectivo'}">NL</td>`;
                    }
                    const att = attendance.find(a => a.estudianteId === s.id && a.fecha === slot.ds);
                    const rawSt = att ? String(att.estado || '').toUpperCase() : '';
                    let disp = rawSt;
                    let color = '#0F172A';
                    if (rawSt === 'A') {
                        countA++;
                        color = '#DC2626';
                    } else if (rawSt === 'J' || rawSt === 'E' || rawSt === 'PM') {
                        countJ++;
                        disp = 'J';
                        color = '#008ca8';
                    } else if (rawSt === 'P') {
                        countP++;
                        color = '#15803D';
                    } else if (rawSt === 'T') {
                        countT++;
                        color = '#D97706';
                    }
                    return `<td style="${bdr} width:21px; height:20px; text-align:center; font-size:9.5px; font-weight:700; color:${color}; padding:2px 1px;">${disp}</td>`;
                }).join('')
            ).join('');

            return `<tr>
                <td style="${bdr} text-align:center; width:24px; font-weight:700; padding:3px 2px;">${idx + 1}</td>
                <td style="${bdr} text-align:left; padding:3px 6px; font-weight:600; max-width:150px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${s.nombreCompleto}</td>
                ${cells}
                <td style="${bdr} text-align:center; width:24px; font-weight:700; color:${countP > 0 ? '#15803D' : '#64748B'}; padding:3px 2px;">${countP || ''}</td>
                <td style="${bdr} text-align:center; width:24px; font-weight:800; color:${countA > 0 ? '#DC2626' : '#64748B'}; padding:3px 2px;">${countA || ''}</td>
                <td style="${bdr} text-align:center; width:24px; font-weight:700; color:${countJ > 0 ? '#008ca8' : '#64748B'}; padding:3px 2px;">${countJ || ''}</td>
                <td style="${bdr} text-align:center; width:24px; font-weight:800; color:${countT > 0 ? '#D97706' : '#64748B'}; padding:3px 2px;">${countT || ''}</td>
            </tr>`;
        }).join('');

        return `${this._docHeader(c, 'Registro de Asistencia', `Mes de ${monthNames[month]} ${year}`)}
        <table class="doc-table" style="width:100%; border-collapse:collapse; font-family:Arial, sans-serif; font-size:10px; color:#0F172A; margin-top:8px;">
            <thead>
                <tr>
                    <th rowspan="2" style="${bdr} width:24px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:4px 2px;">N°</th>
                    <th rowspan="2" style="${bdr} width:145px; max-width:150px; background:#F8FAFC; color:#0F172A; text-align:center; vertical-align:middle; font-weight:800; padding:4px 6px;">Estudiantes</th>
                    ${weekGroupHeaders}
                    <th colspan="4" style="${bdr} text-align:center; background:#E0F2FE; color:#0F172A; font-size:10px; font-weight:800; padding:5px 2px;">Resumen</th>
                </tr>
                <tr>
                    ${daySubHeaders}
                    <th style="${bdr} width:24px; text-align:center; background:#F0FDF4; color:#15803D; padding:3px 2px; font-size:9px; font-weight:800;" title="Presentes">P</th>
                    <th style="${bdr} width:24px; text-align:center; background:#FEF2F2; color:#DC2626; padding:3px 2px; font-size:9px; font-weight:800;" title="Ausentes">A</th>
                    <th style="${bdr} width:24px; text-align:center; background:#F0F9FF; color:#0284C7; padding:3px 2px; font-size:9px; font-weight:800;" title="Justificadas">J</th>
                    <th style="${bdr} width:24px; text-align:center; background:#FFFBEB; color:#B45309; padding:3px 2px; font-size:9px; font-weight:800;" title="Tardanzas">T</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="doc-footer-sign" style="margin-top:34px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Firma del Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Firma del Director(a)</div>
            </div>
        </div>`;
    },

    _buildParteMensual(c) {
        return Views.ParteMensual.render(true);
    },

    _buildCuadroControlador(c) {
        const cfg = this._getConfig();
        const parcialId = cfg.parcialId;
        const configDim = Store.data.configAcademica?.dimensions || [];
        let activities = Store.get('actividades').filter(a => a.cursoId === c.id);
        let titleSuffix = 'Todos los Parciales';
        if (parcialId) {
            activities = activities.filter(a => a.parcialId === parcialId);
            const p = Store.get('parciales').find(par => String(par.id) === String(parcialId));
            if (p) titleSuffix = p.nombre;
        }
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const scores = Store.get('calificaciones');

        const columns = [];
        configDim.forEach(dim => {
            const dimActs = activities.filter(a => a.dimensionKey === dim.key);
            if (dimActs.length > 0) columns.push({ dimension: dim, activities: dimActs });
        });

        if (columns.length === 0) {
            return `${this._docHeader(c, 'Cuadro Controlador', titleSuffix)}<p style="text-align:center;color:#94A3B8;padding:20px;">Sin actividades registradas para esta selección.</p>`;
        }

        // Configuración de Actividades Extraordinarias / Puntos Extra
        const extraSetting = (typeof Store.getExtraActivitiesSetting === 'function')
            ? Store.getExtraActivitiesSetting()
            : { enabled: true, allow_above_100: false, visible_in_cuadro: true };
        const isExtraEnabled = extraSetting.enabled !== false;
        const allowAbove100 = extraSetting.allow_above_100 === true;

        const extraActivitiesList = isExtraEnabled
            ? (parcialId
                ? (typeof Store.getExtraordinaryActivities === 'function' ? Store.getExtraordinaryActivities(c.id, parcialId) : [])
                : ((Store.data.extraordinary_activities || []).filter(a => a.course_id === c.id)))
            : [];
        const extraPointsMap = new Map();
        if (isExtraEnabled && extraActivitiesList.length > 0 && Store.data.activity_bonus_records) {
            const extraActIds = new Set(extraActivitiesList.map(a => a.id));
            Store.data.activity_bonus_records.forEach(r => {
                if (extraActIds.has(r.extraordinary_activity_id) && r.participated !== false) {
                    const pts = Number(r.points_awarded) || 0;
                    extraPointsMap.set(r.student_id, (extraPointsMap.get(r.student_id) || 0) + pts);
                }
            });
        }

        const courseParciales = Store.getParcialByCourse(c.id) || [];
        const currentParcIdx = courseParciales.findIndex(p => String(p.id) === String(parcialId));
        const isLastParc = (currentParcIdx === 3 || (courseParciales.length > 0 && currentParcIdx === courseParciales.length - 1));

        const vHead = (txt, wrap = false) => `<div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:${wrap ? 'normal' : 'nowrap'}; display:inline-block; margin:0 auto; line-height:1.15;${wrap ? ' max-height:165px; text-align:left;' : ''}">${txt}</div>`;

        const lastColHeader = isLastParc
            ? `<th rowspan="2" style="width:72px; min-width:68px; text-align:center; vertical-align:middle; font-size:9.5px; font-weight:900; background:#f1f5f9; border:1px solid #94a3b8; color:#0f172a; padding:8px 3px; text-transform:uppercase; letter-spacing:0.03em;">${vHead('OBSERVACIONES')}</th>`
            : `<th rowspan="2" style="width:52px; min-width:48px; text-align:center; vertical-align:middle; font-size:9px; font-weight:900; background:#f1f5f9; border:1px solid #94a3b8; color:#0f172a; padding:8px 2px; text-transform:uppercase;">${vHead('FALTAN PARA 280 <span style="font-size:7.5px; font-weight:600; color:#475569;">(META ANUAL)</span>', true)}</th>`;

        const summaryTh1 = parcialId ? `
            <th rowspan="2" style="width:40px; min-width:36px; text-align:center; vertical-align:middle; font-size:9px; font-weight:900; background:#f1f5f9; border:1px solid #94a3b8; color:#0f172a; padding:8px 2px; text-transform:uppercase;">${vHead('SUB-TOTAL')}</th>
            ${isExtraEnabled ? `<th rowspan="2" style="width:38px; min-width:34px; text-align:center; vertical-align:middle; font-size:9px; font-weight:900; background:#f5f3ff; border:1px solid #94a3b8; color:#4338ca; padding:8px 2px; text-transform:uppercase;">${vHead('ACT. EXTRA')}</th>` : ''}
            <th rowspan="2" style="width:42px; min-width:38px; text-align:center; vertical-align:middle; font-size:9px; font-weight:900; background:#ecfdf5; border:1px solid #94a3b8; color:#065f46; padding:8px 2px; text-transform:uppercase;">${vHead('NOTA REPORTABLE')}</th>
            <th rowspan="2" style="width:60px; min-width:56px; text-align:center; vertical-align:middle; font-size:9.5px; font-weight:900; background:#f1f5f9; border:1px solid #94a3b8; color:#0f172a; padding:8px 3px; text-transform:uppercase;">${vHead('NIVEL')}</th>
            ${lastColHeader}
        ` : `<th rowspan="2" style="width:44px; min-width:40px; max-width:48px; text-align:center; vertical-align:middle; font-size:9.5px; font-weight:900; background:#f0fdf4; border:1px solid #94a3b8; color:#15803d; padding:8px 2px; text-transform:uppercase;">${vHead('Nota Final')}</th>`;

        const th1 = columns.map(col =>
            `<th colspan="${col.activities.length+1}" style="text-align:center; font-size:9.5px; font-weight:800; border: 1px solid #94a3b8; background: #e2e8f0; padding: 6px 4px; text-transform:uppercase; line-height:1.2; vertical-align:middle; color:#0f172a;">${col.dimension.nombre}<br><span style="font-weight:600; color:#475569; font-size:8.5px;">(${col.dimension.porcentaje}%)</span></th>`
        ).join('') + summaryTh1;

        const th2 = columns.map(col =>
            col.activities.map(act => `
                <th style="height:175px; width:38px; min-width:36px; max-width:44px; vertical-align:bottom; padding:8px 3px 6px; background:#ffffff; border:1px solid #94a3b8; color:#0f172a; text-align:center; position:relative; overflow:hidden;" title="${act.nombre}">
                    <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:normal; display:inline-block; font-size:9.5px; font-weight:700; color:#0f172a; letter-spacing:0.01em; line-height:1.15; max-height:142px; overflow:hidden; text-overflow:ellipsis; text-align:left; margin:0 auto;" title="${act.nombre}">
                        ${act.nombre}
                    </div>
                    <div style="font-weight:700; color:#475569; font-size:8.5px; margin-top:5px; border-top:1px solid #94a3b8; padding-top:4px;">
                        /${act.puntajeMax}
                    </div>
                </th>
            `).join('') + `
                <th style="height:175px; width:38px; min-width:36px; max-width:42px; background:#e0f2fe; border:1px solid #94a3b8; color:#0369a1; text-align:center; vertical-align:bottom; padding:8px 3px 6px;">
                    <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:nowrap; display:inline-block; font-size:10px; font-weight:800; text-transform:uppercase; color:#0369a1; margin:0 auto; letter-spacing:0.04em;">
                        SUBTOTAL
                    </div>
                    <div style="font-weight:700; color:#0284c7; font-size:8.5px; margin-top:5px; border-top:1px solid #94a3b8; padding-top:4px;">
                        /${col.dimension.porcentaje}
                    </div>
                </th>
            `
        ).join('');

        const rows = students.map((s, idx) => {
            let studentFinal = 0;
            let hasStudentDimScore = false;

            const cells = columns.map(col => {
                let dimObtained = 0;
                let dimMax = 0;
                const actCells = col.activities.map(act => {
                    const sc = scores.find(x => x.actividadId === act.id && x.estudianteId === s.id);
                    const hasVal = sc && sc.puntajeObtenido !== undefined && sc.puntajeObtenido !== null && sc.puntajeObtenido !== '';
                    const val = hasVal ? Number(sc.puntajeObtenido) : 0;
                    if (hasVal) {
                        dimObtained += val;
                        hasStudentDimScore = true;
                    }
                    dimMax += Number(act.puntajeMax) || 0;
                    return `<td style="text-align:center; font-size:10.5px; border:1px solid #94a3b8; padding:4px 2px;">${hasVal ? val : ''}</td>`;
                }).join('');

                const dimSub = dimMax > 0 ? Math.min(((dimObtained / dimMax) * col.dimension.porcentaje), col.dimension.porcentaje) : 0;
                studentFinal += dimSub;
                const roundedSub = Math.round(dimSub);

                return `${actCells}<td class="td-subtotal" style="text-align:center; font-weight:800; font-size:11px; background:#f8fafc; color:#1e293b; border:1px solid #94a3b8; padding:4px 2px;">${roundedSub}</td>`;
            }).join('');

            const emgGradeVal = (typeof Store.getEmergencyGrade === 'function' && parcialId)
                ? Store.getEmergencyGrade(c.id, parcialId, s.id, currentParcIdx)
                : null;
            const useEmgGrade = (emgGradeVal !== null && !hasStudentDimScore);

            const finalInt = useEmgGrade ? Math.round(Number(emgGradeVal)) : Math.round(studentFinal);
            const studentExtra = isExtraEnabled ? (extraPointsMap.get(s.id) || 0) : 0;
            const studentTotalAcum = finalInt + studentExtra;
            const studentReportable = allowAbove100 ? studentTotalAcum : Math.min(100, studentTotalAcum);

            const perf = Logic.getPerformance(isExtraEnabled ? studentReportable : finalInt);
            const isInactive = s.estadoMatricula === 'Desertor' || s.estadoMatricula === 'Traslado';
            const rowOpac = isInactive ? 'opacity:0.6;' : '';
            const stDecor = isInactive ? 'text-decoration:line-through;' : '';
            const stBadge = s.estadoMatricula === 'Desertor' ? ' <span style="font-size:8px; color:#b91c1c; font-weight:800;">(Des.)</span>' : (s.estadoMatricula === 'Traslado' ? ' <span style="font-size:8px; color:#b45309; font-weight:800;">(Tras.)</span>' : '');

            const ptsNeededData = (typeof Views.Cuadro !== 'undefined' && Views.Cuadro.getPointsNeededFor280 && parcialId)
                ? Views.Cuadro.getPointsNeededFor280(s.id, c.id, parcialId, currentParcIdx, Math.min(100, studentTotalAcum))
                : null;

            const lastColCell = isLastParc
                ? `<td style="text-align:center; font-weight:900; font-size:11px; border:1px solid #94a3b8; background:#ffffff;">${
                    ptsNeededData
                        ? (ptsNeededData.isPassed !== undefined
                            ? (ptsNeededData.isPassed
                                ? '<span style="color:#15803d; font-weight:900;">Aprobado</span>'
                                : '<span style="color:#b91c1c; font-weight:900;">Reprobado</span>')
                            : (ptsNeededData.number || '—'))
                        : '—'
                }</td>`
                : `<td style="text-align:center; font-weight:900; font-size:11px; border:1px solid #94a3b8; background:#ffffff; color:#0f172a;">${ptsNeededData ? ptsNeededData.number : '—'}</td>`;

            const summaryRowCells = parcialId ? `
                <td style="text-align:center; font-weight:800; font-size:11px; background:#f8fafc; border:1px solid #94a3b8; color:#0f172a;">${finalInt}%</td>
                ${isExtraEnabled ? `<td style="text-align:center; font-weight:700; font-size:10.5px; background:#f5f3ff; color:#4338ca; border:1px solid #94a3b8;">${studentExtra > 0 ? '+' + studentExtra + '%' : '0'}</td>` : ''}
                <td style="text-align:center; font-weight:900; font-size:11.5px; background:#ecfdf5; color:#047857; border:1px solid #94a3b8;">${studentReportable}%</td>
                <td style="text-align:center; font-size:10px; font-weight:800; border:1px solid #94a3b8;">${
                    isInactive
                        ? (s.estadoMatricula === 'Desertor' ? '<span style="color:#b91c1c; font-weight:900;">Desertor</span>' : '<span style="color:#b45309; font-weight:900;">Traslado</span>')
                        : `<span style="font-weight:900;">${perf.label}</span>`
                }</td>
                ${lastColCell}
            ` : `<td class="td-nota" style="text-align:center; font-weight:900;">${Logic.calculateGrade(s.id, c.id)}</td>`;

            return `<tr style="${rowOpac}">
                <td style="text-align:center; font-weight:700; font-size:10.5px; border:1px solid #94a3b8; color:#64748b; padding:4px 2px;">${idx + 1}</td>
                <td class="td-name" style="text-align:left; font-weight:700; border:1px solid #94a3b8; padding:5px 8px; white-space:nowrap;"><span style="${stDecor}">${s.nombreCompleto}</span>${stBadge}</td>
                ${cells}
                ${summaryRowCells}
            </tr>`;
        }).join('');

        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);

        return `${this._docHeader(c, 'Cuadro Controlador de Calificaciones', titleSuffix)}
        <table class="doc-table" style="border-collapse:collapse; width:100%; font-family:Arial, sans-serif;">
            <thead>
                <tr>
                    <th class="th-center" rowspan="2" style="width:34px; min-width:32px; font-size:10px; font-weight:800; background:#f1f5f9; color:#0f172a; border:1px solid #94a3b8; text-align:center; vertical-align:middle;">N°</th>
                    <th class="th-left" rowspan="2" style="min-width:180px; font-size:11px; font-weight:800; background:#f1f5f9; color:#0f172a; border:1px solid #94a3b8; padding:12px 10px; vertical-align:middle; text-align:left; white-space:nowrap;">Estudiante</th>
                    ${th1}
                </tr>
                <tr>${th2}</tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="doc-footer-sign">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Director(a)</div>
            </div>
        </div>`;
    },

    _buildTabulacionFormativas(c) {
        const cfg = this._getConfig();
        const mes = cfg.mesPF || 'Febrero/Marzo';
        
        // Fetch the formative tests data from localStorage
        const key = 'pruebas_formativas_' + (c.id || 'none') + '_' + mes.replace(/\//g, '-');
        const raw = localStorage.getItem(key);
        let data = null;
        if (raw) {
            try { data = JSON.parse(raw); } catch (e) { console.error('Corrupted local data', e); }
        }
        
        // Get the students in the course
        const students = (Store.getStudentsByCourse(c.id) || []).filter(s => s.estadoMatricula !== 'Traslado');
        
        // If there's no data or it needs syncing, build/sync it
        if (!data) {
            const filas = students.map(st => ({
                estudianteId: st.id,
                nombre: st.nombreCompleto || st.nombre || '',
                lectura: '',
                escritura: ''
            }));
            data = { filas: filas };
        } else {
            // Sync with current students
            const existingIds = {};
            data.filas.forEach(f => { existingIds[f.estudianteId] = true; });
            let synced = false;
            students.forEach(st => {
                if (!existingIds[st.id]) {
                    data.filas.push({
                        estudianteId: st.id,
                        nombre: st.nombreCompleto || st.nombre || '',
                        lectura: '',
                        escritura: ''
                    });
                    synced = true;
                }
            });
            // Remove students no longer in the course
            const currentIds = {};
            students.forEach(st => { currentIds[st.id] = true; });
            const before = data.filas.length;
            data.filas = data.filas.filter(f => currentIds[f.estudianteId]);
            if (data.filas.length !== before) synced = true;
            if (synced) {
                try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { console.error('Local storage quota exceeded', e); }
            }
        }
        
        const filas = data.filas || [];
        
        // Compute stats for the summary table and charts
        const stats = {
            lectura: { A:0, S:0, DM:0, I:0, total:0 },
            escritura: { A:0, S:0, DM:0, I:0, total:0 }
        };
        
        const getLecturaNivel = function(score) {
            if (score === '' || score === null || score === undefined) return '';
            var s = parseFloat(score);
            if (isNaN(s)) return '';
            if (s >= 18) return 'A';
            if (s >= 14) return 'S';
            if (s >= 8) return 'DM';
            return 'I';
        };

        const getEscrituraNivel = function(score) {
            if (score === '' || score === null || score === undefined) return '';
            var s = parseFloat(score);
            if (isNaN(s)) return '';
            if (s >= 6) return 'A';
            if (s >= 4) return 'S';
            if (s >= 2) return 'DM';
            return 'I';
        };
        
        const getNivelStyles = function(nivel) {
            switch(nivel) {
                case 'A': return { bg: '#f3e8ff', color: '#9333ea', name: 'Avanzado' };
                case 'S': return { bg: '#dcfce7', color: '#16a34a', name: 'Satisfactorio' };
                case 'DM': return { bg: '#ffedd5', color: '#ea580c', name: 'Debe Mejorar' };
                case 'I': return { bg: '#fee2e2', color: '#dc2626', name: 'Insatisfactorio' };
                default: return { bg: 'transparent', color: 'inherit', name: '' };
            }
        };

        const getTotalPuntos = function(lectura, escritura) {
            if (lectura === '' && escritura === '') return '';
            var l = lectura !== '' ? parseFloat(lectura) : 0;
            var e = escritura !== '' ? parseFloat(escritura) : 0;
            return l + e;
        };

        filas.forEach(f => {
            const lvlL = getLecturaNivel(f.lectura);
            const lvlE = getEscrituraNivel(f.escritura);
            if (lvlL) { stats.lectura[lvlL]++; stats.lectura.total++; }
            if (lvlE) { stats.escritura[lvlE]++; stats.escritura.total++; }
        });

        // Message if no students (but still continue to render charts below)
        const noStudentsMsg = students.length === 0
            ? `<p style="text-align:center;color:#94A3B8;padding:16px;background:#f8fafc;border-radius:8px;border:1px dashed #cbd5e1;margin-bottom:12px;">No hay estudiantes matriculados en este curso.</p>`
            : '';




        // Rich chart renderer - matches pruebas_formativas.js style with larger 110px pie
        const renderPFChart = function(title, area) {
            const st = stats[area];
            const tot = st.total || 1;
            const pA  = Math.round(st.A  / tot * 100);
            const pS  = Math.round(st.S  / tot * 100);
            const pDM = Math.round(st.DM / tot * 100);
            const pI  = Math.round(st.I  / tot * 100);

            const c1 = (st.A  / tot) * 360;
            const c2 = c1 + (st.S  / tot) * 360;
            const c3 = c2 + (st.DM / tot) * 360;

            let pieGradient = `conic-gradient(#22c55e 0deg ${c1}deg, #84cc16 ${c1}deg ${c2}deg, #eab308 ${c2}deg ${c3}deg, #ef4444 ${c3}deg 360deg)`;
            if (st.total === 0) pieGradient = '#e2e8f0';

            const maxVal = Math.max(st.A, st.S, st.DM, st.I, 1);
            const bA  = Math.max(4, Math.round((st.A  / maxVal) * 80));
            const bS  = Math.max(4, Math.round((st.S  / maxVal) * 80));
            const bDM = Math.max(4, Math.round((st.DM / maxVal) * 80));
            const bI  = Math.max(4, Math.round((st.I  / maxVal) * 80));
            const noDataNote = st.total === 0 ? `<div style="text-align:center;color:#94a3b8;font-size:9px;padding:4px 0 8px;font-style:italic;">Sin datos registrados</div>` : '';

            return `
            <div style="flex:1; min-width:260px; border:1.5px solid #e2e8f0; border-radius:12px; overflow:hidden; background:#fff; box-shadow:0 2px 6px rgba(0,0,0,0.07);">
                <div style="background:#f0f9ff; border-bottom:1.5px solid #e0f2fe; padding:10px 14px; font-weight:700; font-size:11px; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">
                    &#x1F4CA; RESULTADOS: ${title}
                </div>
                ${noDataNote}
                <div style="display:flex; flex-wrap:wrap;">
                    <div style="flex:1; min-width:150px; padding:14px 10px; display:flex; flex-direction:column; align-items:center; gap:10px; border-right:1px solid #f1f5f9;">
                        <div style="font-size:9px; color:#64748b; font-weight:600; text-transform:uppercase; letter-spacing:0.04em;">Porcentaje por nivel</div>
                        <div style="width:110px; height:110px; border-radius:50%; background:${pieGradient}; box-shadow:0 2px 8px rgba(0,0,0,0.08); border:4px solid #fff; flex-shrink:0;"></div>
                        <div style="font-size:10px; display:flex; flex-direction:column; gap:5px; color:#475569; width:100%; max-width:145px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;"><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#22c55e;margin-right:5px;"></span>Avanzado</span><span style="font-weight:700;color:#166534;">${pA}%</span></div>
                            <div style="display:flex;align-items:center;justify-content:space-between;"><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#84cc16;margin-right:5px;"></span>Satisfactorio</span><span style="font-weight:700;color:#3f6212;">${pS}%</span></div>
                            <div style="display:flex;align-items:center;justify-content:space-between;"><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#eab308;margin-right:5px;"></span>Debe Mejorar</span><span style="font-weight:700;color:#854d0e;">${pDM}%</span></div>
                            <div style="display:flex;align-items:center;justify-content:space-between;"><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#ef4444;margin-right:5px;"></span>Insatisfact.</span><span style="font-weight:700;color:#991b1b;">${pI}%</span></div>
                        </div>
                    </div>
                    <div style="flex:1; min-width:150px; padding:14px 10px; display:flex; flex-direction:column; gap:6px;">
                        <div style="font-size:9px; color:#64748b; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; text-align:center;">Cantidad de educandos</div>
                        <div style="display:flex; align-items:flex-end; justify-content:space-around; height:95px; padding-bottom:6px; border-bottom:1px solid #f1f5f9; margin-top:4px;">
                            <div style="display:flex;flex-direction:column;align-items:center;gap:3px;"><span style="font-size:10px;font-weight:700;color:#334155;">${st.A}</span><div style="width:24px;background:#dcfce7;border:1px solid #86efac;border-radius:4px 4px 0 0;height:${bA}px;"></div><span style="font-size:9px;color:#64748b;font-weight:600;">A</span></div>
                            <div style="display:flex;flex-direction:column;align-items:center;gap:3px;"><span style="font-size:10px;font-weight:700;color:#334155;">${st.S}</span><div style="width:24px;background:#ecfccb;border:1px solid #bef264;border-radius:4px 4px 0 0;height:${bS}px;"></div><span style="font-size:9px;color:#64748b;font-weight:600;">S</span></div>
                            <div style="display:flex;flex-direction:column;align-items:center;gap:3px;"><span style="font-size:10px;font-weight:700;color:#334155;">${st.DM}</span><div style="width:24px;background:#fef9c3;border:1px solid #fde047;border-radius:4px 4px 0 0;height:${bDM}px;"></div><span style="font-size:9px;color:#64748b;font-weight:600;">DM</span></div>
                            <div style="display:flex;flex-direction:column;align-items:center;gap:3px;"><span style="font-size:10px;font-weight:700;color:#334155;">${st.I}</span><div style="width:24px;background:#fee2e2;border:1px solid #fca5a5;border-radius:4px 4px 0 0;height:${bI}px;"></div><span style="font-size:9px;color:#64748b;font-weight:600;">I</span></div>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:9px;color:#64748b;padding-top:4px;">Total evaluados: <span style="font-weight:700;color:#0f172a;">${st.total}</span></div>
                    </div>
                </div>
            </div>`;
        };

        const chartsHTML = `
        <div style="margin:14px 0; page-break-inside:avoid;">
            <div style="font-size:10px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.05em; padding:6px 0; border-bottom:1px solid #e2e8f0; margin-bottom:12px;">Gr&#xe1;ficos de desempe&#xf1;o</div>
            <div style="display:flex; gap:14px; flex-wrap:wrap;">
                ${renderPFChart('Lectura y Gram&#xe1;tica', 'lectura')}
                ${renderPFChart('Escritura', 'escritura')}
            </div>
        </div>`;

        // Generate statistics and summary table
        const matriculaTotal = filas.length;
        const summaryTable = `
        <div style="margin-top: 24px; page-break-inside: avoid;">
            <table class="doc-table" style="width: 100%; max-width: 650px; margin: 14px auto 0 auto;">
                <thead>
                    <tr>
                        <th colspan="3" style="background:#f8fafc; color:#334155; border: 1px solid #94a3b8; padding:8px; font-weight:700; font-size:12px;">Resumen de educandos en cada nivel de desempeño</th>
                    </tr>
                    <tr style="background:#f1f5f9; color:#475569; font-weight:600; font-size:10px;">
                        <th style="border: 1px solid #94a3b8; padding:6px; width:40%;">Nivel de desempeño</th>
                        <th style="border: 1px solid #94a3b8; padding:6px; width:30%;">Lectura y Gramática</th>
                        <th style="border: 1px solid #94a3b8; padding:6px; width:30%;">Escritura</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td style="background:#dcfce7; font-weight:600; color:#166534; text-align:left; border: 1px solid #94a3b8; padding:6px;">AVANZADO (A)</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.lectura.A}</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.escritura.A}</td>
                    </tr>
                    <tr>
                        <td style="background:#ecfccb; font-weight:600; color:#3f6212; text-align:left; border: 1px solid #94a3b8; padding:6px;">SATISFACTORIO (S)</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.lectura.S}</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.escritura.S}</td>
                    </tr>
                    <tr>
                        <td style="background:#fef9c3; font-weight:600; color:#854d0e; text-align:left; border: 1px solid #94a3b8; padding:6px;">DEBE MEJORAR (DM)</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.lectura.DM}</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.escritura.DM}</td>
                    </tr>
                    <tr>
                        <td style="background:#fee2e2; font-weight:600; color:#991b1b; text-align:left; border: 1px solid #94a3b8; padding:6px;">INSATISFACTORIO (I)</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.lectura.I}</td>
                        <td style="border: 1px solid #94a3b8; padding:6px; font-weight:bold;">${stats.escritura.I}</td>
                    </tr>
                    <tr style="background:#f8fafc; font-weight:bold;">
                        <td style="border: 1px solid #94a3b8; padding:8px; text-align:left;">Total evaluados</td>
                        <td style="border: 1px solid #94a3b8; padding:8px; color:#1e293b;">${stats.lectura.total}</td>
                        <td style="border: 1px solid #94a3b8; padding:8px; color:#1e293b;">${stats.escritura.total}</td>
                    </tr>
                    <tr style="background:#f8fafc; font-size:10px;">
                        <td colspan="3" style="border: 1px solid #94a3b8; padding:8px; text-align:center; color:#64748b; font-weight:500;">
                            Porcentaje de evaluados: <span style="font-weight:700; color:#0ea5e9;">${matriculaTotal > 0 ? '100%' : '0%'}</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>`;

        // Generate student table rows
        const rows = filas.map((fila, idx) => {
            const lvlL = getLecturaNivel(fila.lectura);
            const lvlE = getEscrituraNivel(fila.escritura);
            const total = getTotalPuntos(fila.lectura, fila.escritura);
            const styleL = getNivelStyles(lvlL);
            const styleE = getNivelStyles(lvlE);
            const tdLStyle = lvlL ? `background:${styleL.bg}; color:${styleL.color}; font-weight:bold;` : '';
            const tdEStyle = lvlE ? `background:${styleE.bg}; color:${styleE.color}; font-weight:bold;` : '';
            return `<tr>
                <td>${idx + 1}</td>
                <td class="td-name">${fila.nombre}</td>
                <td>${fila.lectura !== '' && fila.lectura !== undefined ? fila.lectura : '-'}</td>
                <td style="${tdLStyle}">${lvlL ? styleL.name.toUpperCase() : '-'}</td>
                <td>${fila.escritura !== '' && fila.escritura !== undefined ? fila.escritura : '-'}</td>
                <td style="${tdEStyle}">${lvlE ? styleE.name.toUpperCase() : '-'}</td>
                <td class="td-subtotal">${total !== '' ? total : '-'}</td>
            </tr>`;
        }).join('');

        const tableHTML = students.length > 0 ? `
        <table class="doc-table" style="page-break-inside:auto;">
            <thead style="display:table-header-group;">
                <tr>
                    <th style="width:40px;">#</th>
                    <th class="th-left">Estudiante</th>
                    <th style="width:100px;">Lectura /20</th>
                    <th style="width:140px;">Desempe&#xf1;o Lectura</th>
                    <th style="width:100px;">Escritura /6</th>
                    <th style="width:140px;">Desempe&#xf1;o Escritura</th>
                    <th style="width:100px;">Total Puntos</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>` : '';

        // Page 1: charts + summary (always together, no page break)
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);

        const page1HTML = `
        <div style="page-break-inside:avoid;">
            ${chartsHTML}
            ${summaryTable}
            <div class="doc-footer-sign" style="margin-top:24px;">
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                    <div class="sign-line">Docente</div>
                </div>
                <div class="sign-block">
                    <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                    <div class="sign-line">Director(a)</div>
                </div>
            </div>
        </div>`;

        // Page 2+: student roster (starts on a new page when printing)
        const compactSubheader = students.length > 0 ? `
        <div style="page-break-before:always; padding-top:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0F172A; padding-bottom:6px; margin-bottom:10px;">
                <div>
                    <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:#0F172A;">${c.centroEducativo || 'Centro Educativo'}</div>
                    <div style="font-size:10px; color:#475569; margin-top:2px;">Tabulaci&#xf3;n de Pruebas Formativas &mdash; Mes: ${mes}</div>
                </div>
                <div style="font-size:10px; color:#475569; text-align:right;">
                    <div>${c.grado} &ldquo;${c.seccion}&rdquo;</div>
                    <div>Docente: <b>${docenteNombre || '___________'}</b></div>
                </div>
            </div>
            <div style="font-size:10px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:8px;">Listado de educandos (${students.length} estudiantes)</div>
            ${tableHTML}
        </div>` : '';

        return `${this._docHeader(c, 'Tabulaci&#xf3;n de Pruebas Formativas', 'Mes: ' + mes)}
        ${noStudentsMsg}
        ${page1HTML}
        ${compactSubheader}`;
    },
    _buildTabulacionMensual(c) {
        const cfg = this._getConfig();
        const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const month = cfg.mes; const year = cfg.anio;
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const scores = Store.get('calificaciones');
        const parciales = Store.getParcialByCourse(c.id);

        // Filter activities in month
        let activities = Store.get('actividades').filter(a => a.cursoId === c.id);
        const monthStart = new Date(year, month, 1);
        const monthEnd = new Date(year, month+1, 0);
        activities = activities.filter(a => {
            if (!a.parcialId) return true;
            const p = parciales.find(pr => pr.id === a.parcialId);
            if (!p) return false;
            const pStart = new Date(p.fechaInicio);
            const pEnd = new Date(p.fechaFin);
            return pStart <= monthEnd && pEnd >= monthStart;
        });

        if (activities.length === 0) {
            return `${this._docHeader(c, 'Tabulación Mensual', monthNames[month]+' '+year)}<p style="text-align:center;color:#94A3B8;padding:20px;">Sin actividades registradas para este mes.</p>`;
        }

        const actHeaders = activities.map(a => `
            <th style="height:120px; width:30px; min-width:30px; max-width:30px; vertical-align:bottom; padding:8px 2px 6px; background:#2b394e; border:1px solid #94a3b8; color:white; text-align:center; position:relative;">
                <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:nowrap; display:inline-block; font-size:9.5px; font-weight:700; letter-spacing:0.02em; text-transform:uppercase; max-height:95px; overflow:hidden; text-overflow:ellipsis; margin:0 auto;">
                    ${a.nombre}
                </div>
                <div style="font-weight:500; opacity:0.85; font-size:8px; margin-top:4px; border-top:1px solid rgba(255,255,255,0.35); padding-top:4px;">
                    /${a.puntajeMax||100}
                </div>
            </th>
        `).join('');
        const rows = students.map(s => {
            let sum = 0; let n = 0;
            const cells = activities.map(a => {
                const sc = scores.find(x => x.actividadId===a.id && x.estudianteId===s.id);
                const val = sc ? Number(sc.puntajeObtenido) : null;
                if (val !== null) { sum += val; n++; }
                return `<td>${val !== null ? val : ''}</td>`;
            }).join('');
            const avg = n > 0 ? (sum/n).toFixed(1) : '';
            return `<tr><td class="td-name">${s.nombreCompleto}</td>${cells}<td class="td-nota">${avg}</td></tr>`;
        }).join('');

        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);

        return `${this._docHeader(c, 'Tabulación Mensual de Actividades', monthNames[month]+' '+year)}
        <table class="doc-table">
            <thead><tr>
                <th class="th-left" style="min-width:150px; font-size:11px; font-weight:800; background:#1e293b; color:white; border:1px solid #94a3b8; padding:12px 10px; vertical-align:middle; text-align:left;">Estudiante</th>
                ${actHeaders}
                <th style="height:120px; width:32px; min-width:32px; max-width:32px; vertical-align:bottom; padding:8px 2px 6px; background:#15803d; border:1px solid #94a3b8; color:white; text-align:center; position:relative;">
                    <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:nowrap; display:inline-block; font-size:9.5px; font-weight:800; letter-spacing:0.04em; text-transform:uppercase; max-height:95px; overflow:hidden; text-overflow:ellipsis; margin:0 auto;">
                        Promedio
                    </div>
                    <div style="font-weight:500; opacity:0; font-size:8px; margin-top:4px; border-top:1px dashed transparent; padding-top:4px; user-select:none;">
                        /0
                    </div>
                </th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="doc-obs-box">Observaciones: __________________________________________</div>
        <div class="doc-footer-sign">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Director(a)</div>
            </div>
        </div>`;
    },

    _calculateStudentParcialGrade(studentId, courseId, parcialId) {
        const acts = Store.get('actividades').filter(a => a.cursoId === courseId && a.parcialId === parcialId);
        const scores = Store.get('calificaciones').filter(c => c.estudianteId === studentId && c.cursoId === courseId);
        let finalScore = 0;
        const dims = Store.data.configAcademica?.dimensions || [
            { key: 'cotidiana', nombre: 'Actividades Cotidianas', porcentaje: 35 },
            { key: 'extra', nombre: 'Actividades Extraclase', porcentaje: 15 },
            { key: 'prueba', nombre: 'Prueba Escrita', porcentaje: 35 },
            { key: 'valores', nombre: 'Valores', porcentaje: 15 }
        ];
        dims.forEach(dim => {
            const dimActs = acts.filter(a => a.dimensionKey === dim.key);
            if (dimActs.length === 0) return;
            let totalObtained = 0;
            let totalMax = 0;
            dimActs.forEach(act => {
                const score = scores.find(s => s.actividadId === act.id);
                totalMax += Number(act.puntajeMax);
                if (score) totalObtained += Number(score.puntajeObtenido);
            });
            if (totalMax > 0) {
                const dimScore = (totalObtained / totalMax) * dim.porcentaje;
                finalScore += dimScore;
            }
        });
        return Math.round(finalScore);
    },

    _getNivelDesempeno(score) {
        if (score >= 91) return 'E';
        if (score >= 81) return 'A';
        if (score >= 70) return 'B';
        return 'I';
    },

    _getNivelLabel(score) {
        if (score >= 91) return 'Excelente (E)';
        if (score >= 81) return 'Avanzado (A)';
        if (score >= 70) return 'Básico (B)';
        return 'Inicial (I)';
    },

    _buildActaCalificaciones(c) {
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const parciales = Store.getParcialByCourse(c.id);
        
        const stats = { E: 0, A: 0, B: 0, I: 0 };
        const rows = students.map((s, idx) => {
            let totalSum = 0;
            let count = 0;
            const cells = parciales.map(p => {
                const grade = this._calculateStudentParcialGrade(s.id, c.id, p.id);
                totalSum += grade;
                count++;
                return `<td>${grade}%</td>`;
            }).join('');
            
            const finalGrade = count > 0 ? Math.round(totalSum / count) : 0;
            const level = this._getNivelDesempeno(finalGrade);
            stats[level]++;
            
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${s.nombreCompleto}</td>
                ${cells}
                <td class="td-nota" style="font-weight:bold;">${finalGrade}%</td>
                <td style="font-weight:bold; text-align:center;">${level}</td>
            </tr>`;
        }).join('');
        
        const totalStudents = students.length || 1;
        const statsHtml = `
        <div class="doc-stats-row" style="margin-top:15px; margin-bottom:15px;">
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#10B981;">${stats.E}</div><div class="doc-stat-lbl">Excelente (E)<br>${Math.round((stats.E/totalStudents)*100)}%</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#3B82F6;">${stats.A}</div><div class="doc-stat-lbl">Avanzado (A)<br>${Math.round((stats.A/totalStudents)*100)}%</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#F59E0B;">${stats.B}</div><div class="doc-stat-lbl">Básico (B)<br>${Math.round((stats.B/totalStudents)*100)}%</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#EF4444;">${stats.I}</div><div class="doc-stat-lbl">Inicial (I)<br>${Math.round((stats.I/totalStudents)*100)}%</div></div>
        </div>`;
        
        const parcialHeaders = parciales.map(p => `<th>${p.nombre}</th>`).join('');
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, 'Acta de Calificaciones Final', 'Resumen Académico Anual')}
        ${statsHtml}
        <table class="doc-table">
            <thead>
                <tr>
                    <th style="width:40px;">#</th>
                    <th class="th-left">Estudiante</th>
                    ${parcialHeaders}
                    <th>Definitiva</th>
                    <th>Nivel</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Firma del Director(a)</div>
            </div>
        </div>`;
    },

    _buildInformeSART(c) {
        const cfg = this._getConfig();
        const stateFilter = cfg.sartEstado || 'Todas';
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const alertsAll = Store.get('sartAlertas') || [];
        
        const studentIds = students.map(s => s.id);
        let alerts = alertsAll.filter(a => studentIds.includes(a.estudianteId));
        
        if (stateFilter !== 'Todas') {
            alerts = alerts.filter(a => a.estado === stateFilter);
        }
        
        const counts = { Leve: 0, Moderada: 0, Grave: 0, Abierta: 0, 'En seguimiento': 0, Cerrada: 0 };
        alerts.forEach(a => {
            if (counts[a.nivel] !== undefined) counts[a.nivel]++;
            if (counts[a.estado] !== undefined) counts[a.estado]++;
        });
        
        const rows = alerts.map((a, idx) => {
            const student = students.find(s => s.id === a.estudianteId);
            const name = student ? student.nombreCompleto : 'Estudiante no encontrado';
            let colorLevel = '#10B981';
            if (a.nivel === 'Moderada') colorLevel = '#F59E0B';
            if (a.nivel === 'Grave') colorLevel = '#EF4444';
            
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${name}</td>
                <td style="font-weight:bold; color:${colorLevel}; text-align:center;">${a.nivel || 'Leve'}</td>
                <td>${a.categoria || ''}</td>
                <td style="text-align:left;">${a.descripcion || ''}</td>
                <td style="font-weight:bold; text-align:center;">${a.estado || 'Abierta'}</td>
                <td style="text-align:left; font-size:10px; color:#475569;">${a.seguimiento || 'Sin observaciones'}</td>
            </tr>`;
        }).join('');
        
        const noAlertsHtml = `<p style="text-align:center; color:#64748B; padding:20px; border:1px dashed #CBD5E1; margin-top:15px; border-radius:8px;">No se encontraron alertas registradas para este curso con el filtro seleccionado.</p>`;
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, 'Informe del Sistema de Alertas y Rendimiento Temprano (SART)', `Estado de Alertas: ${stateFilter}`)}
        <div class="doc-stats-row" style="margin-top:15px; margin-bottom:15px;">
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#10B981;">${counts.Leve}</div><div class="doc-stat-lbl">Alertas Leves</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#F59E0B;">${counts.Moderada}</div><div class="doc-stat-lbl">Alertas Moderadas</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#EF4444;">${counts.Grave}</div><div class="doc-stat-lbl">Alertas Graves</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#3B82F6;">${alerts.length}</div><div class="doc-stat-lbl">Total de Alertas</div></div>
        </div>
        ${alerts.length === 0 ? noAlertsHtml : `
        <table class="doc-table">
            <thead>
                <tr>
                    <th style="width:30px;">#</th>
                    <th class="th-left" style="min-width:130px;">Estudiante</th>
                    <th style="width:80px;">Nivel</th>
                    <th style="width:100px;">Tipo</th>
                    <th class="th-left" style="min-width:180px;">Descripción</th>
                    <th style="width:90px;">Estado</th>
                    <th class="th-left" style="min-width:150px;">Seguimiento</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>`}
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente Orientador / Consejero</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Firma del Director(a)</div>
            </div>
        </div>`;
    },

    _buildReporteConducta(c) {
        const cfg = this._getConfig();
        const parciales = Store.getParcialByCourse(c.id) || [];
        let pObj = parciales.find(p => String(p.id) === String(cfg.parcialId)) || parciales[0] || { id: '1', numero: 1, nombre: 'I Parcial' };
        const pIdx = parciales.indexOf(pObj);
        const pNum = pObj.numero || (pIdx >= 0 ? pIdx + 1 : 1);
        const romano = ['I', 'II', 'III', 'IV'][pNum - 1] || pNum;
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const inst = (window.Views && Views.Conducta && typeof Views.Conducta._getInstitutionalSaceMeta === 'function')
            ? Views.Conducta._getInstitutionalSaceMeta(c)
            : {
                centro: String(c.centroEducativo || 'CENTRO EDUCATIVO').toUpperCase(),
                modalidad: 'EDUCACION BASICA',
                cursoNombre: String(c.grado || '').toUpperCase(),
                seccion: String(c.seccion || '1')
            };

        const rows = students.map((s, idx) => {
            const ev = (window.Views && Views.Conducta && typeof Views.Conducta.evaluateStudentPersonality === 'function')
                ? Views.Conducta.evaluateStudentPersonality(c.id, s.id, pNum)
                : null;
            const p1 = ev && ev.aspects && ev.aspects.puntualidad ? ev.aspects.puntualidad.score : 4;
            const p2 = ev && ev.aspects && ev.aspects.espiritu_trabajo ? ev.aspects.espiritu_trabajo.score : 4;
            const p3 = ev && ev.aspects && ev.aspects.orden_presentacion ? ev.aspects.orden_presentacion.score : 4;
            const p4 = ev && ev.aspects && ev.aspects.sociabilidad ? ev.aspects.sociabilidad.score : 4;
            const p5 = ev && ev.aspects && ev.aspects.moralidad ? ev.aspects.moralidad.score : 4;
            const avg = ev && ev.notaRedondeada ? ev.notaRedondeada : Math.round((p1 + p2 + p3 + p4 + p5) / 5);
            const rawId = String(s.identidad || s.rne || '').replace(/\D/g, '');
            const fmtId = rawId.length === 13 ? `${rawId.slice(0, 4)}-${rawId.slice(4, 8)}-${rawId.slice(8)}` : (s.identidad || s.rne || '');
            return `<tr>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center;">${idx + 1}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center;">HND</td>
                <td style="border:1px solid #94a3b8; padding:5px 8px; text-align:center; font-family:monospace;">${fmtId}</td>
                <td style="border:1px solid #94a3b8; padding:5px 10px; text-align:left; font-weight:700; text-transform:uppercase; white-space:nowrap;">${s.nombreCompleto || ''}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800;">${p1}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800;">${p2}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800;">${p3}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800;">${p4}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800;">${p5}</td>
                <td style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:900; background:#f8fafc;">${avg}</td>
            </tr>`;
        }).join('');

        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);

        return `${this._docHeader(c, 'Cuadro Oficial de Personalidad SACE', 'Evaluación de Conducta y Personalidad — Parcial ' + romano)}
        <table class="doc-table" style="border-collapse:collapse; width:100%; font-family:Arial, sans-serif; font-size:11px; color:#000;">
            <thead>
                <tr>
                    <th colspan="4" style="border:1px solid #94a3b8; padding:6px 8px; text-align:center; font-weight:900; background:#f1f5f9;">INFORMACIÓN DEL ALUMNO</th>
                    <th colspan="5" style="border:1px solid #94a3b8; padding:6px 8px; text-align:center; font-weight:900; background:#f1f5f9;">PERSONALIDAD (PARCIAL ${romano})</th>
                    <th rowspan="2" style="border:1px solid #94a3b8; padding:6px 8px; text-align:center; font-weight:900; background:#f1f5f9; width:75px;">PROMEDIO<br>(2-4)</th>
                </tr>
                <tr style="background:#f8fafc;">
                    <th style="border:1px solid #94a3b8; padding:5px 4px; text-align:center; font-weight:800; width:34px;">NO</th>
                    <th style="border:1px solid #94a3b8; padding:5px 4px; text-align:center; font-weight:800; width:56px;">TIPO ID</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:115px;">IDENTIDAD</th>
                    <th style="border:1px solid #94a3b8; padding:5px 8px; text-align:left; font-weight:800; min-width:260px; white-space:nowrap;">NOMBRE</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:95px;">PUNTUALIDAD</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:110px;">ESPÍRITU DE TRABAJO</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:115px;">ORDEN Y PRESENTACIÓN</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:95px;">SOCIABILIDAD</th>
                    <th style="border:1px solid #94a3b8; padding:5px 6px; text-align:center; font-weight:800; width:95px;">MORALIDAD</th>
                </tr>
            </thead>
            <tbody>
                ${rows || '<tr><td colspan="10" style="border:1px solid #94a3b8; padding:16px; text-align:center;">No hay estudiantes registrados en este curso.</td></tr>'}
            </tbody>
        </table>
        <div style="margin-top:8px; font-size:10px; color:#475569; font-family:Arial, sans-serif; font-weight:600;">Escala Oficial SACE: 4 = Sobresaliente &bull; 3 = Muy Bueno &bull; 2 = Bueno</div>
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Firma del Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Firma del Director(a)</div>
            </div>
        </div>`;
    },

    _buildEstadisticaCondensado(c) {
        const cfg = this._getConfig();
        const estCuadro = cfg.estCuadro || 'todos';
        const anio = cfg.anio || new Date().getFullYear();
        const parciales = Store.getParcialByCourse(c.id) || [];
        const selectedParcialObj = cfg.parcialId ? parciales.find(p => String(p.id) === String(cfg.parcialId)) : null;
        const selectedParcialIdx = selectedParcialObj ? parciales.indexOf(selectedParcialObj) : -1;
        const selectedParcialNum = selectedParcialObj ? (selectedParcialObj.numero || (selectedParcialIdx + 1)) : null;
        const periodoLabel = selectedParcialObj ? (selectedParcialObj.nombre || `Parcial ${selectedParcialNum}`) : `Básica ${anio}`;

        const normStr = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const centerKey = normStr(c.centroEducativo || 'Centro Educativo Principal');
        const allCourses = (Store.get('cursos') || []).filter(cr =>
            cr.estado !== 'FINALIZADO' && cr.estado !== 'ARCHIVADO' &&
            normStr(cr.centroEducativo || 'Centro Educativo Principal') === centerKey
        );
        const targetCourses = allCourses.length > 0 ? allCourses : [c];

        const centerName = (c.centroEducativo || Store.data.configCentro?.nombre || 'Centro Educativo').trim();
        const centerObj = (Store.data.centrosEducativos || []).find(ce => normStr(ce.nombre) === centerKey) || Store.data.configCentro || {};
        const codigoSace = c.codigoCentro || centerObj.codigo || Store.data.configCentro?.codigo || '';
        const distrito = centerObj.distrito || Store.data.configCentro?.distrito || '';
        const municipio = centerObj.municipio || Store.data.configCentro?.municipio || '';

        const GRADES = [
            { num: 1, name: 'Primero', short: '1°' },
            { num: 2, name: 'Segundo', short: '2°' },
            { num: 3, name: 'Tercero', short: '3°' },
            { num: 4, name: 'Cuarto', short: '4°' },
            { num: 5, name: 'Quinto', short: '5°' },
            { num: 6, name: 'Sexto', short: '6°' },
            { num: 7, name: 'Séptimo', short: '7°' },
            { num: 8, name: 'Octavo', short: '8°' },
            { num: 9, name: 'Noveno', short: '9°' }
        ];

        const AREAS_APROB = [
            { key: 'cn',  label: 'Ciencias Naturales' },
            { key: 'art', label: 'Educación Artística' },
            { key: 'civ', label: 'Educación Cívica' },
            { key: 'fis', label: 'Educación Física' },
            { key: 'esp', label: 'Español' },
            { key: 'soc', label: 'Estudios Sociales' },
            { key: 'ing', label: 'Inglés' },
            { key: 'mat', label: 'Matemáticas' },
            { key: 'tec', label: 'Tecnología' }
        ];

        const AREAS_DENOM = [
            { key: 'mat', label: 'Matemáticas' },
            { key: 'cn',  label: 'Ciencias Naturales' },
            { key: 'fis', label: 'Educación Física' },
            { key: 'tec', label: 'Tecnología' },
            { key: 'esp', label: 'Español' },
            { key: 'ing', label: 'Inglés' },
            { key: 'art', label: 'Educación Artística' },
            { key: 'soc', label: 'Estudios Sociales' },
            { key: 'civ', label: 'Educación Cívica' }
        ];

        const parseGradeNum = (gStr) => {
            const g = normStr(gStr);
            if (/\b1\b|1RO|1°|PRIM/.test(g)) return 1;
            if (/\b2\b|2DO|2°|SEG/.test(g)) return 2;
            if (/\b3\b|3RO|3°|TERC/.test(g)) return 3;
            if (/\b4\b|4TO|4°|CUART/.test(g)) return 4;
            if (/\b5\b|5TO|5°|QUINT/.test(g)) return 5;
            if (/\b6\b|6TO|6°|SEXT/.test(g)) return 6;
            if (/\b7\b|7MO|7°|SEPT/.test(g)) return 7;
            if (/\b8\b|8VO|8°|OCT/.test(g)) return 8;
            if (/\b9\b|9NO|9°|NOV/.test(g)) return 9;
            return null;
        };

        const matchAreaKey = (asig) => {
            const a = normStr(asig);
            if (/NATURAL|CC\.?\s*NN|BIOLOG|CIENCIA/.test(a)) return 'cn';
            if (/ARTIST|MUSIC|DIBUJ|PLASTIC/.test(a)) return 'art';
            if (/CIVIC|ETICA|CIUDADAN/.test(a)) return 'civ';
            if (/FISIC|DEPORT/.test(a)) return 'fis';
            if (/ESPANOL|LENGUA|LITERAT|COMUNIC/.test(a)) return 'esp';
            if (/SOCIAL|CC\.?\s*SS|HISTOR|GEOGRAF/.test(a)) return 'soc';
            if (/INGLES|ENGLISH/.test(a)) return 'ing';
            if (/MATEMAT|ALGEBR|ARITMET/.test(a)) return 'mat';
            if (/TECNOLOG|INFORMAT|COMPUT|TALLER/.test(a)) return 'tec';
            return null;
        };

        const isFemale = (s) => {
            const g = normStr(s.genero || s.sexo || '');
            return g === 'F' || g.startsWith('FEM') || g === 'N' || g === 'NINA';
        };

        const getAge = (s) => {
            if (s.fechaNacimiento) {
                const raw = String(s.fechaNacimiento).trim();
                let dob = null;
                const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
                if (dmy) {
                    dob = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
                } else {
                    const ymd = raw.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
                    if (ymd) dob = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
                    else dob = new Date(raw);
                }
                if (dob && !isNaN(dob.getTime())) {
                    const ref = new Date(anio, 10, 30);
                    let age = ref.getFullYear() - dob.getFullYear();
                    const m = ref.getMonth() - dob.getMonth();
                    if (m < 0 || (m === 0 && ref.getDate() < dob.getDate())) age--;
                    if (age >= 4 && age <= 60) return age;
                }
            }
            if (s.edad && !isNaN(Number(s.edad))) return Math.floor(Number(s.edad));
            return null;
        };

        const MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const getMesFromFecha = (s) => {
            if (s.mesMovimiento) return s.mesMovimiento;
            const f = String(s.fechaMovimiento || '').trim();
            if (!f) return '';
            const ymd = f.match(/^(\d{4})[\/\-](\d{1,2})/);
            if (ymd) {
                const mIdx = Number(ymd[2]) - 1;
                return MONTH_NAMES[mIdx] || f;
            }
            const dmy = f.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (dmy) {
                const mIdx = Number(dmy[2]) - 1;
                return MONTH_NAMES[mIdx] || f;
            }
            return f;
        };

        // Pre-cargar datos de Cuadro #1 por curso para paridad exacta y velocidad O(1)
        const c1DataCache = new Map();
        const getC1Data = (courseId) => {
            if (!c1DataCache.has(courseId)) {
                const d = (typeof Views.Cuadro1 !== 'undefined' && Views.Cuadro1.getData)
                    ? (Views.Cuadro1.getData(courseId) || Views.Cuadro1.buildDefault(courseId))
                    : null;
                c1DataCache.set(courseId, d);
            }
            return c1DataCache.get(courseId);
        };

        const getCourseScore = (studentId, courseObj) => {
            const c1Engine = (typeof Views.Cuadro1 !== 'undefined') ? Views.Cuadro1 : (typeof Views.CuadroSACE !== 'undefined' ? Views.CuadroSACE : null);
            const cParciales = (c1Engine && c1Engine.getCourseParciales)
                ? c1Engine.getCourseParciales(courseObj.id)
                : (Store.getParcialByCourse(courseObj.id) || []);

            if (selectedParcialNum) {
                const targetP = cParciales.find((p, idx) => (p.numero || (idx + 1)) === selectedParcialNum) || cParciales[selectedParcialNum - 1];
                const targetIdx = targetP ? cParciales.indexOf(targetP) : (selectedParcialNum - 1);
                if (targetP && c1Engine && c1Engine.computeStudentGrade) {
                    const raw = c1Engine.computeStudentGrade(studentId, courseObj.id, targetP, targetIdx);
                    if (raw !== '' && raw !== null && raw !== undefined && !isNaN(Number(raw))) return Math.round(Number(raw));
                }
                const c1Data = getC1Data(courseObj.id);
                const row = c1Data && Array.isArray(c1Data.filas) ? c1Data.filas.find(f => f.estudianteId === studentId) : null;
                if (row && row.parciales && targetP) {
                    const pd = row.parciales[targetP.id] || row.parciales[String(targetP.numero)] || row.parciales['p' + targetP.numero];
                    if (pd && pd.nf !== '' && pd.nf !== undefined && !isNaN(Number(pd.nf))) return Math.round(Number(pd.nf));
                }
                return null;
            }

            // Consolidado Anual: usar fuente única de verdad Views.Cuadro1.getStudentAnnualAnalysis
            if (c1Engine && typeof c1Engine.getStudentAnnualAnalysis === 'function') {
                const c1Data = getC1Data(courseObj.id);
                const an = c1Engine.getStudentAnnualAnalysis(studentId, courseObj.id, c1Data, true);
                if (an && an.countGraded > 0) {
                    if (an.recuperacion !== '' && an.recuperacion !== null && an.recuperacion !== undefined && !isNaN(Number(an.recuperacion))) {
                        return Math.round(Number(an.recuperacion));
                    }
                    return Math.round(Number(an.promedioAnual));
                }
            }
            return null;
        };

        const blankNVT = () => ({ N: 0, V: 0, T: 0 });
        const addNVT = (dst, fem) => { if (fem) dst.N++; else dst.V++; dst.T++; };
        const sumNVT = (arr) => arr.reduce((a, b) => ({ N: a.N + b.N, V: a.V + b.V, T: a.T + b.T }), blankNVT());

        const coursesByGrade = {};
        GRADES.forEach(g => { coursesByGrade[g.num] = []; });
        targetCourses.forEach(cr => {
            const gn = parseGradeNum(cr.grado);
            if (gn && coursesByGrade[gn]) coursesByGrade[gn].push(cr);
        });

        const c1ByGrade = {};
        const c2ByGrade = {};
        const areaGradeStats = {};
        AREAS_APROB.forEach(ar => {
            areaGradeStats[ar.key] = {};
            GRADES.forEach(g => {
                areaGradeStats[ar.key][g.num] = { ev: blankNVT(), ap: blankNVT(), rep: blankNVT(), I: 0, B: 0, A: 0, E: 0, T: 0 };
            });
        });

        const egresadosByAge = {
            '10': blankNVT(), '11': blankNVT(), '12': blankNVT(), '13': blankNVT(), '14': blankNVT(),
            '15': blankNVT(), '16': blankNVT(), '17': blankNVT(), '18': blankNVT(),
            '19_24': blankNVT(), '25_29': blankNVT(), '30_34': blankNVT(), '35_mas': blankNVT()
        };
        const movimientos = { ingresos: [], traslados: [], desertores: [] };
        const seenMov = new Set();
        let sinEdadCount = 0;

        GRADES.forEach(g => {
            const gCourses = coursesByGrade[g.num] || [];
            const uniqStudents = new Map();
            gCourses.forEach(cr => {
                (Store.getStudentsByCourse(cr.id) || []).forEach(s => {
                    if (!uniqStudents.has(s.id)) uniqStudents.set(s.id, { student: s, course: cr });
                });
            });

            const c1 = {
                matIni: blankNVT(), matFin: blankNVT(), ingresos: blankNVT(),
                desertores: blankNVT(), traslados: blankNVT(), evaluados: blankNVT(),
                inicial: blankNVT(), basico: blankNVT(), avanzado: blankNVT(),
                excelente: blankNVT(), repitentes: blankNVT()
            };
            const c2 = { total: blankNVT() };
            for (let age = 5; age <= 16; age++) c2[age] = blankNVT();

            uniqStudents.forEach(({ student: s, course: cr }) => {
                const fem = isFemale(s);
                const est = s.estadoMatricula || 'Activo';
                const isIngreso = est === 'Ingreso';
                const isTraslado = est === 'Traslado';
                const isDesertor = est === 'Desertor';
                const isFinal = !isTraslado && !isDesertor && est !== 'Inactivo';

                if (!isIngreso) addNVT(c1.matIni, fem);
                if (isFinal) addNVT(c1.matFin, fem);
                if (isIngreso) addNVT(c1.ingresos, fem);
                if (isDesertor) addNVT(c1.desertores, fem);
                if (isTraslado) addNVT(c1.traslados, fem);

                const movKey = `${est}_${s.id}`;
                if ((isIngreso || isTraslado || isDesertor) && !seenMov.has(movKey)) {
                    seenMov.add(movKey);
                    const rec = {
                        rne: s.identidad || s.rne || '',
                        nombre: s.nombreCompleto || '',
                        sexo: fem ? 'F' : 'M',
                        accion: est,
                        gradoSeccion: `${cr.grado || g.name} "${cr.seccion || '1'}"`,
                        mes: getMesFromFecha(s)
                    };
                    if (isIngreso) movimientos.ingresos.push(rec);
                    else if (isTraslado) movimientos.traslados.push(rec);
                    else if (isDesertor) movimientos.desertores.push(rec);
                }

                if (isFinal) {
                    const age = getAge(s);
                    if (age !== null) {
                        const bucket = age <= 5 ? 5 : (age >= 16 ? 16 : age);
                        addNVT(c2[bucket], fem);
                        addNVT(c2.total, fem);
                    } else {
                        sinEdadCount++;
                    }
                }

                if (isFinal) {
                    let sumSc = 0, cntSc = 0, hasReprob = false;
                    gCourses.forEach(cObj => {
                        const sc = getCourseScore(s.id, cObj);
                        if (sc !== null) {
                            sumSc += sc;
                            cntSc++;
                            if (sc < 70) hasReprob = true;
                        }
                    });
                    if (cntSc > 0) {
                        const avg = Math.round(sumSc / cntSc);
                        addNVT(c1.evaluados, fem);
                        if (avg < 70) addNVT(c1.inicial, fem);
                        else if (avg <= 79) addNVT(c1.basico, fem);
                        else if (avg <= 90) addNVT(c1.avanzado, fem);
                        else addNVT(c1.excelente, fem);
                        if (s.repitente === true || s.esRepitente === true) addNVT(c1.repitentes, fem);

                        if ((g.num === 6 || g.num === 9) && avg >= 70 && !hasReprob) {
                            const age = getAge(s);
                            if (age !== null) {
                                let ek = '10';
                                if (age <= 10) ek = '10';
                                else if (age <= 18) ek = String(age);
                                else if (age <= 24) ek = '19_24';
                                else if (age <= 29) ek = '25_29';
                                else if (age <= 34) ek = '30_34';
                                else ek = '35_mas';
                                addNVT(egresadosByAge[ek], fem);
                            }
                        }
                    }
                }
            });

            c1ByGrade[g.num] = c1;
            c2ByGrade[g.num] = c2;

            gCourses.forEach(cr => {
                const aKey = matchAreaKey(cr.asignatura);
                if (!aKey || !areaGradeStats[aKey]) return;
                const bucket = areaGradeStats[aKey][g.num];
                const finalSt = (Store.getStudentsByCourse(cr.id) || []).filter(s => s.estadoMatricula !== 'Traslado' && s.estadoMatricula !== 'Desertor');
                finalSt.forEach(s => {
                    const sc = getCourseScore(s.id, cr);
                    if (sc === null) return;
                    const fem = isFemale(s);
                    addNVT(bucket.ev, fem);
                    if (sc >= 70) addNVT(bucket.ap, fem);
                    else addNVT(bucket.rep, fem);
                    if (sc < 70) bucket.I++;
                    else if (sc <= 79) bucket.B++;
                    else if (sc <= 90) bucket.A++;
                    else bucket.E++;
                    bucket.T++;
                });
            });
        });

        const seducHdr = (titleText) => `
            <div style="text-align:center; margin-bottom:8px; font-family:Arial,sans-serif; color:#0f172a;">
                <div style="font-size:10px; font-weight:800; letter-spacing:0.06em; text-transform:uppercase; color:#334155;">GOBIERNO DE LA REPÚBLICA DE HONDURAS &bull; SECRETARÍA DE EDUCACIÓN</div>
                ${distrito || municipio ? `<div style="font-size:10px; font-weight:800; text-transform:uppercase;">${distrito ? `DISTRITO EDUCATIVO ${distrito}` : ''}${distrito && municipio ? ' · ' : ''}${municipio}</div>` : ''}
                <div style="font-size:12.5px; font-weight:900; text-transform:uppercase; margin-top:2px; color:#0f172a;">${titleText} &mdash; ${periodoLabel.toUpperCase()}</div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:6px; font-size:10px; font-weight:700; border:1px solid #94a3b8; background:#f8fafc; padding:4px 10px;">
                    <span>Centro Educativo: <strong style="color:#0f172a;">${centerName.toUpperCase()}</strong></span>
                    <span>Código SACE: <strong style="color:#0f172a;">${codigoSace || '—'}</strong></span>
                </div>
            </div>`;

        const signFooter = `
            <div class="doc-footer-sign" style="margin-top:20px; display:flex; justify-content:space-around;">
                <div class="sign-block">
                    <div style="font-weight:700; font-size:10.5px; color:#1e293b; margin-bottom:3px; min-height:14px;">${this._getDocente(c)}</div>
                    <div class="sign-line">Lugar, Fecha y Firma del Docente</div>
                </div>
                <div class="sign-block">
                    <div style="font-weight:700; font-size:10.5px; color:#1e293b; margin-bottom:3px; min-height:14px;">${this._getDirector(c)}</div>
                    <div class="sign-line">Director(a) del Centro Educativo / Sello</div>
                </div>
            </div>`;

        const nz = (v) => (v > 0 ? v : '');
        const bdr = 'border:1px solid #64748b;';

        const buildC1 = () => {
            const cols = ['matIni','matFin','ingresos','desertores','traslados','evaluados','inicial','basico','avanzado','excelente','repitentes'];
            const labels = ['Matrícula Inicial','Matrícula Final','Ingresos','Desertores','Traslados','Evaluados','Inicial','Básico','Avanzado','Excelente','Repitentes Evaluados'];
            const renderRow = (label, dataObj, isSub = false) => {
                const bg = isSub ? '#fed7aa' : '#ffffff';
                const fw = isSub ? '900' : '700';
                return `<tr style="background:${bg}; font-weight:${fw};">
                    <td style="${bdr} padding:3px 5px; text-align:left; font-size:9.5px; background:${isSub ? '#fed7aa' : '#dbeafe'}; font-weight:800;">${label}</td>
                    ${cols.map(k => {
                        const o = dataObj[k];
                        return `<td style="${bdr} padding:2px; text-align:center; font-size:9px;">${isSub ? o.N : nz(o.N)}</td>
                                <td style="${bdr} padding:2px; text-align:center; font-size:9px;">${isSub ? o.V : nz(o.V)}</td>
                                <td style="${bdr} padding:2px; text-align:center; font-size:9px; font-weight:800; background:${isSub ? '#fdba74' : '#ffedd5'};">${o.T}</td>`;
                    }).join('')}
                </tr>`;
            };
            const sumGrades = (nums) => {
                const out = {};
                cols.forEach(k => { out[k] = sumNVT(nums.map(n => c1ByGrade[n][k])); });
                return out;
            };
            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 1: RESULTADOS DE EVALUACIÓN FINAL')}
                <table class="doc-table" style="width:100%; border-collapse:collapse; table-layout:fixed; font-family:Arial,sans-serif;">
                    <thead>
                        <tr>
                            <th rowspan="2" style="${bdr} width:68px; padding:4px; font-size:9.5px; font-weight:900; background:#bfdbfe; color:#0f172a;">Grado</th>
                            ${labels.map(l => `<th colspan="3" style="${bdr} padding:3px 1px; font-size:8.5px; font-weight:900; background:#ecfccb; color:#0f172a; line-height:1.1;">${l}</th>`).join('')}
                        </tr>
                        <tr>
                            ${labels.map(() => `<th style="${bdr} padding:2px 1px; font-size:8px; background:#dbeafe; color:#0f172a;">N</th><th style="${bdr} padding:2px 1px; font-size:8px; background:#dbeafe; color:#0f172a;">V</th><th style="${bdr} padding:2px 1px; font-size:8px; background:#93c5fd; color:#0f172a;">T</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${GRADES.slice(0,6).map(g => renderRow(g.name, c1ByGrade[g.num])).join('')}
                        ${renderRow('Subtotal (1°–6°)', sumGrades([1,2,3,4,5,6]), true)}
                        ${GRADES.slice(6).map(g => renderRow(g.name, c1ByGrade[g.num])).join('')}
                        ${renderRow('Subtotal (7°–9°)', sumGrades([7,8,9]), true)}
                        ${renderRow('TOTAL GENERAL', sumGrades([1,2,3,4,5,6,7,8,9]), true)}
                    </tbody>
                </table>
                ${signFooter}
            </div>`;
        };

        const buildC2 = () => {
            const ages = [5,6,7,8,9,10,11,12,13,14,15,16];
            const renderRow = (label, dataObj, isTot = false) => `<tr style="background:${isTot ? '#cbd5e1' : '#ffffff'}; font-weight:${isTot ? '900' : '700'};">
                <td style="${bdr} padding:3px 5px; text-align:left; font-size:9px; font-weight:800; background:${isTot ? '#cbd5e1' : '#f1f5f9'};">${label.toUpperCase()}</td>
                ${ages.map(a => {
                    const o = dataObj[a];
                    return `<td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px;">${isTot ? o.N : nz(o.N)}</td>
                            <td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px;">${isTot ? o.V : nz(o.V)}</td>
                            <td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px; font-weight:800; background:${isTot ? '#94a3b8' : '#e0f2fe'};">${o.T}</td>`;
                }).join('')}
                <td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px; background:#e2e8f0;">${isTot ? dataObj.total.N : nz(dataObj.total.N)}</td>
                <td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px; background:#e2e8f0;">${isTot ? dataObj.total.V : nz(dataObj.total.V)}</td>
                <td style="${bdr} padding:2px 1px; text-align:center; font-size:8.5px; font-weight:900; background:#cbd5e1;">${dataObj.total.T}</td>
            </tr>`;
            const totObj = { total: sumNVT(GRADES.map(g => c2ByGrade[g.num].total)) };
            ages.forEach(a => { totObj[a] = sumNVT(GRADES.map(g => c2ByGrade[g.num][a])); });

            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 2: MATRÍCULA FINAL POR EDADES')}
                <table class="doc-table" style="width:100%; border-collapse:collapse; table-layout:fixed; font-family:Arial,sans-serif;">
                    <thead>
                        <tr>
                            <th rowspan="2" style="${bdr} width:64px; padding:4px; font-size:9px; background:#cbd5e1; color:#0f172a;">Grado</th>
                            ${ages.map(a => `<th colspan="3" style="${bdr} padding:3px 1px; font-size:8px; background:#e2e8f0; color:#0f172a;">${a === 16 ? '16 y más' : `${a} años`}</th>`).join('')}
                            <th colspan="3" style="${bdr} padding:3px 1px; font-size:8.5px; background:#cbd5e1; color:#0f172a;">TOTAL</th>
                        </tr>
                        <tr>
                            ${[...ages, 'T'].map(() => `<th style="${bdr} padding:2px 0; font-size:7.5px; background:#f1f5f9; color:#0f172a;">N</th><th style="${bdr} padding:2px 0; font-size:7.5px; background:#f1f5f9; color:#0f172a;">V</th><th style="${bdr} padding:2px 0; font-size:7.5px; background:#bae6fd; color:#0f172a;">T</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${GRADES.map(g => renderRow(g.name, c2ByGrade[g.num])).join('')}
                        ${renderRow('TOTAL', totObj, true)}
                    </tbody>
                </table>
                ${sinEdadCount > 0 ? `<div style="margin-top:5px; font-size:8.5px; color:#b45309; font-weight:700; font-family:Arial,sans-serif;">Nota: ${sinEdadCount} estudiante(s) de matrícula final no tienen fecha de nacimiento registrada en su expediente.</div>` : ''}
                ${signFooter}
            </div>`;
        };

        const buildC3 = () => {
            const getRowVals = (gradeNums) => AREAS_APROB.map(ar => {
                let A = 0, NA = 0, T = 0;
                gradeNums.forEach(gn => {
                    const st = areaGradeStats[ar.key][gn];
                    A += st.ap.T; NA += st.rep.T; T += st.ev.T;
                });
                return { A, NA, T };
            });
            const renderRow = (label, vals, isSub = false) => `<tr style="background:${isSub ? '#e2e8f0' : '#ffffff'}; font-weight:${isSub ? '900' : '700'};">
                <td style="${bdr} padding:3px 5px; text-align:left; font-size:9.5px; font-weight:800; background:${isSub ? '#cbd5e1' : '#f1f5f9'};">${label}</td>
                ${vals.map(v => `
                    <td style="${bdr} padding:2px; text-align:center; font-size:9px; color:#15803d;">${isSub ? v.A : nz(v.A)}</td>
                    <td style="${bdr} padding:2px; text-align:center; font-size:9px; color:#b91c1c;">${isSub ? v.NA : nz(v.NA)}</td>
                    <td style="${bdr} padding:2px; text-align:center; font-size:9px; font-weight:800; background:${isSub ? '#cbd5e1' : '#e0f2fe'};">${v.T}</td>
                `).join('')}
            </tr>`;

            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 3: REPORTE DE APROBADOS Y NO APROBADOS POR ÁREA DE RENDIMIENTO ACADÉMICO')}
                <table class="doc-table" style="width:100%; border-collapse:collapse; table-layout:fixed; font-family:Arial,sans-serif;">
                    <thead>
                        <tr>
                            <th rowspan="2" style="${bdr} width:68px; padding:4px; font-size:9.5px; background:#bfdbfe; color:#0f172a;">Grado</th>
                            ${AREAS_APROB.map(ar => `<th colspan="3" style="${bdr} padding:3px 2px; font-size:8.5px; background:#dbeafe; color:#0f172a; line-height:1.15;">${ar.label}</th>`).join('')}
                        </tr>
                        <tr>
                            ${AREAS_APROB.map(() => `<th style="${bdr} padding:2px 1px; font-size:8px; background:#f1f5f9; color:#0f172a;">A</th><th style="${bdr} padding:2px 1px; font-size:8px; background:#f1f5f9; color:#0f172a;">NA</th><th style="${bdr} padding:2px 1px; font-size:8px; background:#bfdbfe; color:#0f172a;">T</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${GRADES.slice(0,6).map(g => renderRow(g.name, getRowVals([g.num]))).join('')}
                        ${renderRow('Subtotal (1°–6°)', getRowVals([1,2,3,4,5,6]), true)}
                        ${GRADES.slice(6).map(g => renderRow(g.name, getRowVals([g.num]))).join('')}
                        ${renderRow('Subtotal (7°–9°)', getRowVals([7,8,9]), true)}
                        ${renderRow('TOTAL', getRowVals([1,2,3,4,5,6,7,8,9]), true)}
                    </tbody>
                </table>
                ${signFooter}
            </div>`;
        };

        const buildC4 = () => {
            const renderMiniArea = (ar) => {
                const totEv = sumNVT(GRADES.map(g => areaGradeStats[ar.key][g.num].ev));
                const totAp = sumNVT(GRADES.map(g => areaGradeStats[ar.key][g.num].ap));
                const totRep = sumNVT(GRADES.map(g => areaGradeStats[ar.key][g.num].rep));
                return `<table style="width:100%; table-layout:fixed; border-collapse:collapse; font-family:Arial,sans-serif; font-size:8.5px; margin-top:0;">
                    <thead>
                        <tr>
                            <th rowspan="3" style="${bdr} width:14%; background:#fed7aa; color:#0f172a; font-size:8px; padding:2px;">GRADO</th>
                            <th colspan="9" style="${bdr} background:#fdba74; color:#0f172a; padding:4px 3px; font-size:9px; font-weight:900; text-transform:uppercase;">${ar.label}</th>
                        </tr>
                        <tr style="background:#ffedd5; color:#0f172a; font-size:7.5px;">
                            <th colspan="3" style="${bdr} padding:2px 1px;">EVALUADOS</th>
                            <th colspan="3" style="${bdr} padding:2px 1px;">APROBADOS</th>
                            <th colspan="3" style="${bdr} padding:2px 1px;">REPROBADOS</th>
                        </tr>
                        <tr style="background:#fef3c7; color:#0f172a; font-size:7.5px;">
                            ${[1,2,3].map(() => `<th style="${bdr} padding:1.5px 1px;">F</th><th style="${bdr} padding:1.5px 1px;">M</th><th style="${bdr} padding:1.5px 1px; background:#fde68a;">T</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${GRADES.map(g => {
                            const st = areaGradeStats[ar.key][g.num];
                            return `<tr>
                                <td style="${bdr} padding:1.5px; text-align:center; font-weight:800; background:#f8fafc;">${g.short}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.ev.N)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.ev.V)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center; font-weight:800; background:#f8fafc;">${st.ev.T}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.ap.N)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.ap.V)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center; font-weight:800; background:#f0fdf4;">${st.ap.T}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.rep.N)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center;">${nz(st.rep.V)}</td>
                                <td style="${bdr} padding:1.5px; text-align:center; font-weight:800; background:#fef2f2;">${st.rep.T}</td>
                            </tr>`;
                        }).join('')}
                        <tr style="background:#e2e8f0; font-weight:900;">
                            <td style="${bdr} padding:2px; text-align:center;">Total</td>
                            <td style="${bdr} padding:2px; text-align:center;">${totEv.N}</td><td style="${bdr} padding:2px; text-align:center;">${totEv.V}</td><td style="${bdr} padding:2px; text-align:center;">${totEv.T}</td>
                            <td style="${bdr} padding:2px; text-align:center;">${totAp.N}</td><td style="${bdr} padding:2px; text-align:center;">${totAp.V}</td><td style="${bdr} padding:2px; text-align:center;">${totAp.T}</td>
                            <td style="${bdr} padding:2px; text-align:center;">${totRep.N}</td><td style="${bdr} padding:2px; text-align:center;">${totRep.V}</td><td style="${bdr} padding:2px; text-align:center;">${totRep.T}</td>
                        </tr>
                    </tbody>
                </table>`;
            };

            const egRows = [
                ['10', '10 años cumplidos'], ['11', '11 años cumplidos'], ['12', '12 años cumplidos'],
                ['13', '13 años cumplidos'], ['14', '14 años cumplidos'], ['15', '15 años cumplidos'],
                ['16', '16 años cumplidos'], ['17', '17 años cumplidos'], ['18', '18 años cumplidos'],
                ['19_24', '19 a 24 años'], ['25_29', '25 a 29 años'], ['30_34', '30 a 34 años'], ['35_mas', '35 años y más']
            ];
            const egTot = sumNVT(egRows.map(([k]) => egresadosByAge[k]));

            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 4: RESULTADOS DE EVALUACIÓN POR ÁREAS SEGÚN GRADOS Y EGRESADOS (6° / 9°)')}
                <div style="display:grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap:12px; align-items:start;">
                    ${AREAS_APROB.map(ar => renderMiniArea(ar)).join('')}
                </div>
                <div style="max-width:460px; margin:14px auto 0;">
                    <div style="font-size:9.5px; color:#0f172a; font-weight:800; margin-bottom:5px; line-height:1.25; text-align:center;">
                        Egresados (aprobados) de 6° o 9° grado según edad y sexo
                    </div>
                    <table style="width:100%; table-layout:fixed; border-collapse:collapse; font-family:Arial,sans-serif; font-size:9px; margin-top:0;">
                        <thead>
                            <tr style="background:#bfdbfe; color:#0f172a;">
                                <th rowspan="2" style="${bdr} width:52%; padding:4px; text-align:center;">EDAD</th>
                                <th colspan="3" style="${bdr} padding:4px; text-align:center;">SEXO</th>
                            </tr>
                            <tr style="background:#dbeafe; color:#0f172a;">
                                <th style="${bdr} padding:3px;">F</th>
                                <th style="${bdr} padding:3px;">M</th>
                                <th style="${bdr} padding:3px;">TOTAL</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${egRows.map(([k, lbl]) => {
                                const o = egresadosByAge[k];
                                return `<tr>
                                    <td style="${bdr} padding:3px 6px; text-align:left;">${lbl}</td>
                                    <td style="${bdr} padding:3px; text-align:center;">${nz(o.N)}</td>
                                    <td style="${bdr} padding:3px; text-align:center;">${nz(o.V)}</td>
                                    <td style="${bdr} padding:3px; text-align:center; font-weight:800; background:#f8fafc;">${o.T}</td>
                                </tr>`;
                            }).join('')}
                            <tr style="background:#bfdbfe; font-weight:900;">
                                <td style="${bdr} padding:4px; text-align:center;">Total</td>
                                <td style="${bdr} padding:4px; text-align:center;">${egTot.N}</td>
                                <td style="${bdr} padding:4px; text-align:center;">${egTot.V}</td>
                                <td style="${bdr} padding:4px; text-align:center;">${egTot.T}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                ${signFooter}
            </div>`;
        };

        const buildC5 = () => {
            const renderMovTable = (title, color, list, minRows) => {
                const totalRows = Math.max(minRows, list.length);
                const rowsHtml = Array.from({ length: totalRows }, (_, i) => {
                    const item = list[i] || null;
                    return `<tr>
                        <td style="${bdr} padding:3px; text-align:center; font-weight:700; width:30px;">${i + 1}</td>
                        <td style="${bdr} padding:3px 5px; text-align:center; width:130px;">${item ? item.rne : ''}</td>
                        <td style="${bdr} padding:3px 6px; text-align:left; font-weight:700;">${item ? item.nombre : ''}</td>
                        <td style="${bdr} padding:3px; text-align:center; width:50px;">${item ? item.sexo : ''}</td>
                        <td style="${bdr} padding:3px 5px; text-align:center; width:95px;">${item ? item.accion : ''}</td>
                        <td style="${bdr} padding:3px 5px; text-align:center; width:130px;">${item ? item.gradoSeccion : ''}</td>
                        <td style="${bdr} padding:3px 5px; text-align:center; width:85px;">${item ? item.mes : ''}</td>
                    </tr>`;
                }).join('');
                return `
                    <div style="margin-bottom:12px;">
                        <div style="text-align:center; font-size:11.5px; font-weight:900; color:${color}; letter-spacing:0.06em; margin-bottom:3px; text-transform:uppercase;">${title} (${list.length})</div>
                        <table class="doc-table" style="width:100%; border-collapse:collapse; font-family:Arial,sans-serif; font-size:9.5px; margin-top:0;">
                            <thead>
                                <tr style="background:#dcfce7; color:#0f172a;">
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:30px;">N°</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:130px;">RNE / IDENTIDAD</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a;">NOMBRE COMPLETO</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:50px;">SEXO</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:95px;">ACCIÓN</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:130px;">GRADO Y SECCIÓN</th>
                                    <th style="${bdr} padding:4px; background:#dcfce7; color:#0f172a; width:85px;">MES</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>`;
            };

            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 5: REPORTE DE MOVIMIENTOS SACE')}
                ${renderMovTable('INGRESOS', '#16a34a', movimientos.ingresos, 6)}
                ${renderMovTable('TRASLADOS', '#d97706', movimientos.traslados, 6)}
                ${renderMovTable('DESERTORES', '#dc2626', movimientos.desertores, 8)}
                ${signFooter}
            </div>`;
        };

        const buildC6 = () => {
            const getDenomVals = (gradeNums) => AREAS_DENOM.map(ar => {
                let I = 0, B = 0, A = 0, E = 0, T = 0;
                gradeNums.forEach(gn => {
                    const st = areaGradeStats[ar.key][gn];
                    I += st.I; B += st.B; A += st.A; E += st.E; T += st.T;
                });
                return { I, B, A, E, T };
            });
            const renderRow = (label, vals, isSub = false) => `<tr style="background:${isSub ? '#e2e8f0' : '#ffffff'}; font-weight:${isSub ? '900' : '700'};">
                <td style="${bdr} padding:2.5px 4px; text-align:left; font-size:8.5px; font-weight:800; background:${isSub ? '#cbd5e1' : '#f1f5f9'};">${label}</td>
                ${vals.map(v => `
                    <td style="${bdr} padding:2px 0; text-align:center; font-size:8px;">${isSub ? v.I : nz(v.I)}</td>
                    <td style="${bdr} padding:2px 0; text-align:center; font-size:8px;">${isSub ? v.B : nz(v.B)}</td>
                    <td style="${bdr} padding:2px 0; text-align:center; font-size:8px;">${isSub ? v.A : nz(v.A)}</td>
                    <td style="${bdr} padding:2px 0; text-align:center; font-size:8px;">${isSub ? v.E : nz(v.E)}</td>
                    <td style="${bdr} padding:2px 0; text-align:center; font-size:8px; font-weight:800; background:${isSub ? '#93c5fd' : '#dbeafe'};">${v.T}</td>
                `).join('')}
            </tr>`;

            return `<div class="est-cuadro-block">
                ${seducHdr('CUADRO 6: CUADRO RESUMEN POR ASIGNATURA (POR DENOMINACIÓN DE NOTAS)')}
                <table class="doc-table" style="width:100%; border-collapse:collapse; table-layout:fixed; font-family:Arial,sans-serif;">
                    <thead>
                        <tr>
                            <th rowspan="2" style="${bdr} width:56px; padding:3px; font-size:8.5px; background:#cbd5e1; color:#0f172a;">GRADO</th>
                            ${AREAS_DENOM.map(ar => `<th colspan="5" style="${bdr} padding:3px 1px; font-size:7.5px; background:#e2e8f0; color:#0f172a; line-height:1.1;">${ar.label}</th>`).join('')}
                        </tr>
                        <tr>
                            ${AREAS_DENOM.map(() => `<th style="${bdr} padding:1px 0; font-size:7.5px; background:#f8fafc; color:#0f172a;">I</th><th style="${bdr} padding:1px 0; font-size:7.5px; background:#f8fafc; color:#0f172a;">B</th><th style="${bdr} padding:1px 0; font-size:7.5px; background:#f8fafc; color:#0f172a;">A</th><th style="${bdr} padding:1px 0; font-size:7.5px; background:#f8fafc; color:#0f172a;">E</th><th style="${bdr} padding:1px 0; font-size:7.5px; background:#bfdbfe; color:#0f172a;">T</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${GRADES.slice(0,6).map(g => renderRow(g.name.toUpperCase(), getDenomVals([g.num]))).join('')}
                        ${renderRow('SUB (1°–6°)', getDenomVals([1,2,3,4,5,6]), true)}
                        ${GRADES.slice(6).map(g => renderRow(g.name.toUpperCase(), getDenomVals([g.num]))).join('')}
                        ${renderRow('SUB (7°–9°)', getDenomVals([7,8,9]), true)}
                        ${renderRow('TOTAL', getDenomVals([1,2,3,4,5,6,7,8,9]), true)}
                    </tbody>
                </table>
                <div style="margin-top:5px; font-size:8.5px; color:#475569; font-family:Arial,sans-serif;">
                    <b>Denominación Oficial SACE:</b> <b>I</b> = Inicial (0–69%) &bull; <b>B</b> = Básico (70–79%) &bull; <b>A</b> = Avanzado (80–90%) &bull; <b>E</b> = Excelente (91–100%) &bull; <b>T</b> = Total Evaluados.
                </div>
                ${signFooter}
            </div>`;
        };

        const builders = {
            c1_eval_final: buildC1,
            c2_edades: buildC2,
            c3_aprobados_area: buildC3,
            c4_areas_egresados: buildC4,
            c5_movimientos: buildC5,
            c6_denominacion: buildC6
        };

        if (estCuadro !== 'todos' && builders[estCuadro]) {
            return builders[estCuadro]();
        }

        const allKeys = ['c1_eval_final', 'c2_edades', 'c3_aprobados_area', 'c4_areas_egresados', 'c5_movimientos', 'c6_denominacion'];
        return allKeys.map((k, idx) =>
            `<div style="${idx > 0 ? 'page-break-before: always; margin-top: 26px; padding-top: 16px; border-top: 2px dashed #cbd5e1;' : ''}">${builders[k]()}</div>`
        ).join('');
    },

    _buildConsolidadoAsistencia(c) {
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const studentIds = new Set(students.map(s => s.id));
        const attendance = this._getDeduplicatedCourseAttendance(c).filter(a => studentIds.has(a.estudianteId));
        const pWithDates = this._getCourseParcialesWithDates(c);
        const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
        const fmtShort = (dStr) => {
            if (!dStr || dStr.length < 10) return dStr || '';
            const pts = dStr.slice(0, 10).split('-');
            return pts.length === 3 ? `${pts[2]}/${pts[1]}` : dStr;
        };
        
        const rows = students.map((s, idx) => {
            const studentAtt = attendance.filter(a => a.estudianteId === s.id);
            const counts = { P: 0, A: 0, T: 0, J: 0 };
            
            const monthCells = monthNames.map((m, mIdx) => {
                const monthAlerts = studentAtt.filter(a => {
                    const parts = a.fecha.split('-');
                    if (parts.length < 2) return false;
                    const monthVal = parseInt(parts[1]) - 1;
                    return monthVal === mIdx;
                });
                
                let attended = 0;
                let totalDays = monthAlerts.length;
                monthAlerts.forEach(a => {
                    const st = String(a.estado || '').toUpperCase();
                    if (st === 'P' || st === 'J' || st === 'E' || st === 'PM') attended++;
                    if (st === 'P') counts.P++;
                    else if (st === 'A') counts.A++;
                    else if (st === 'T') counts.T++;
                    else if (st === 'J' || st === 'E' || st === 'PM') counts.J++;
                });
                
                const pct = totalDays > 0 ? Math.round((attended / totalDays) * 100) : null;
                return `<td>${pct !== null ? pct + '%' : '-'}</td>`;
            }).join('');

            const parcialAbsCells = pWithDates.map(p => {
                const pAbs = studentAtt.filter(a => String(a.estado || '').toUpperCase() === 'A' && this._isDateInParcialRange(a.fecha, p.fechaInicio, p.fechaFin)).length;
                return `<td style="text-align:center; font-weight:${pAbs > 0 ? '800' : '500'}; color:${pAbs > 0 ? '#DC2626' : '#64748B'}; background:${pAbs > 0 ? '#FEF2F2' : 'transparent'};">${pAbs}</td>`;
            }).join('');
            
            const totalRecords = counts.P + counts.A + counts.T + counts.J;
            const overallPct = totalRecords > 0 ? Math.round(((counts.P + counts.J) / totalRecords) * 100) : 100;
            let pctColor = '#15803D';
            if (overallPct < 85) pctColor = '#D97706';
            if (overallPct < 80) pctColor = '#DC2626';
            
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${s.nombreCompleto}</td>
                ${monthCells}
                ${parcialAbsCells}
                <td class="td-p">${counts.P}</td>
                <td class="td-a" style="color:#DC2626; font-weight:900; background:#FEE2E2;">${counts.A}</td>
                <td class="td-t" style="color:#D97706;">${counts.T}</td>
                <td class="td-j" style="color:#2563EB;">${counts.J}</td>
                <td style="font-weight:bold; color:${pctColor};">${overallPct}%</td>
            </tr>`;
        }).join('');
        
        const totalP = attendance.filter(a => String(a.estado || '').toUpperCase() === 'P').length;
        const totalA = attendance.filter(a => String(a.estado || '').toUpperCase() === 'A').length;
        const totalT = attendance.filter(a => String(a.estado || '').toUpperCase() === 'T').length;
        const totalJ = attendance.filter(a => ['J','E','PM'].includes(String(a.estado || '').toUpperCase())).length;
        const totalDaysAll = attendance.length;
        const globalPct = totalDaysAll > 0 ? Math.round(((totalP + totalJ) / totalDaysAll) * 100) : 100;
        
        const monthHeaders = monthNames.map(m => `<th style="font-size:8.5px; padding:4px 2px;">${m}</th>`).join('');
        const parcialHeaders = pWithDates.map((p, idx) => `<th style="font-size:8.5px; padding:4px 3px; background:#991B1B; color:#fff;" title="Inasistencias ${p.nombre} (${fmtShort(p.fechaInicio)} al ${fmtShort(p.fechaFin)})">${['I P','II P','III P','IV P'][idx]}<br><span style="font-size:7px; font-weight:500;">${fmtShort(p.fechaInicio)}-${fmtShort(p.fechaFin)}</span></th>`).join('');
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, 'Consolidado de Asistencia e Inasistencias Anuales', 'Historial Mensual, Inasistencias por Parcial e Inasistencias Anuales')}
        <table class="doc-table" style="font-size:9.5px; margin-top:10px;">
            <thead>
                <tr>
                    <th style="width:26px;">#</th>
                    <th class="th-left" style="min-width:120px;">Estudiante</th>
                    ${monthHeaders}
                    ${parcialHeaders}
                    <th style="width:30px;" title="Asistido">P</th>
                    <th style="width:48px; background:#7F1D1D; color:#fff;" title="Inasistencias Anuales">Inas.<br>Anual</th>
                    <th style="width:30px;" title="Tardanza">T</th>
                    <th style="width:30px;" title="Justificada">J</th>
                    <th style="width:42px;">Total %</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
        <div class="doc-obs-box">Observaciones: __________________________________________</div>
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Firma del Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Firma del Director(a)</div>
            </div>
        </div>`;
    },

    _buildReporteParcialDetallado(c) {
        const cfg = this._getConfig();
        const parciales = Store.getParcialByCourse(c.id);
        const parcialId = cfg.parcialId || (parciales.length > 0 ? parciales[0].id : '');
        const pObj = parciales.find(p => p.id === parcialId);
        const parcialName = pObj ? pObj.nombre : 'Parcial Seleccionado';
        
        const configDim = Store.data.configAcademica?.dimensions || [
            { key: 'cotidiana', nombre: 'Actividades Cotidianas', porcentaje: 35 },
            { key: 'extra', nombre: 'Actividades Extraclase', porcentaje: 15 },
            { key: 'prueba', nombre: 'Prueba Escrita', porcentaje: 35 },
            { key: 'valores', nombre: 'Valores', porcentaje: 15 }
        ];
        
        let activities = Store.get('actividades').filter(a => a.cursoId === c.id && a.parcialId === parcialId);
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const scores = Store.get('calificaciones');
        
        const columns = [];
        configDim.forEach(dim => {
            const dimActs = activities.filter(a => a.dimensionKey === dim.key);
            if (dimActs.length > 0) columns.push({ dimension: dim, activities: dimActs });
        });
        
        if (columns.length === 0) {
            return `${this._docHeader(c, 'Reporte de Parcial Detallado', parcialName)}<p style="text-align:center;color:#94A3B8;padding:20px;">Sin actividades registradas para este parcial.</p>`;
        }
        
        const vHeadDet = (txt) => `<div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:nowrap; display:inline-block; margin:0 auto; line-height:1.15;">${txt}</div>`;
        const th1 = columns.map(col =>
            `<th colspan="${col.activities.length+1}" style="text-align:center; font-size:9.5px; font-weight:800; border: 1px solid #94a3b8; background: #e2e8f0; padding: 6px 4px; text-transform:uppercase; line-height:1.2; vertical-align:middle; color:#0f172a;">${col.dimension.nombre}<br><span style="font-weight:600; color:#475569; font-size:8.5px;">(${col.dimension.porcentaje}%)</span></th>`
        ).join('') + `<th rowspan="2" style="width:42px; min-width:38px; max-width:48px; text-align:center; vertical-align:middle; font-size:9.5px; font-weight:900; background:#ecfdf5; border:1px solid #94a3b8; color:#065f46; padding:8px 2px; text-transform:uppercase;">${vHeadDet('Total Parcial')}</th><th rowspan="2" style="width:48px; min-width:44px; max-width:52px; text-align:center; vertical-align:middle; font-size:9.5px; font-weight:900; background:#f1f5f9; border:1px solid #94a3b8; color:#0f172a; padding:8px 2px; text-transform:uppercase;">${vHeadDet('Nivel')}</th>`;
        
        const th2 = columns.map(col =>
            col.activities.map(act => `
                <th style="height:175px; width:38px; min-width:36px; max-width:44px; vertical-align:bottom; padding:8px 3px 6px; background:#ffffff; border:1px solid #94a3b8; color:#0f172a; text-align:center; position:relative; overflow:hidden;" title="${act.nombre}">
                    <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:normal; display:inline-block; font-size:9.5px; font-weight:700; color:#0f172a; letter-spacing:0.01em; line-height:1.15; max-height:142px; overflow:hidden; text-overflow:ellipsis; text-align:left; margin:0 auto;" title="${act.nombre}">
                        ${act.nombre}
                    </div>
                    <div style="font-weight:700; color:#475569; font-size:8.5px; margin-top:5px; border-top:1px solid #94a3b8; padding-top:4px;">
                        /${act.puntajeMax}
                    </div>
                </th>
            `).join('') + `
                <th style="height:175px; width:38px; min-width:36px; max-width:42px; background:#e0f2fe; border:1px solid #94a3b8; color:#0369a1; text-align:center; vertical-align:bottom; padding:8px 3px 6px;">
                    <div style="writing-mode:vertical-rl; -webkit-writing-mode:vertical-rl; transform:rotate(180deg); -webkit-transform:rotate(180deg); white-space:nowrap; display:inline-block; font-size:10px; font-weight:800; text-transform:uppercase; color:#0369a1; margin:0 auto; letter-spacing:0.04em;">
                        SUBTOTAL
                    </div>
                    <div style="font-weight:700; color:#0284c7; font-size:8.5px; margin-top:5px; border-top:1px solid #94a3b8; padding-top:4px;">
                        /${col.dimension.porcentaje}
                    </div>
                </th>
            `
        ).join('');
        
        const gradeStats = { E: 0, A: 0, B: 0, I: 0 };
        let groupSum = 0;
        
        const rows = students.map((s, idx) => {
            let finalRowGrade = 0;
            const cells = columns.map(col => {
                let obtSum = 0;
                let maxSum = 0;
                const actCells = col.activities.map(act => {
                    const sc = scores.find(x => x.actividadId === act.id && x.estudianteId === s.id);
                    const val = sc ? Number(sc.puntajeObtenido) : 0;
                    obtSum += val;
                    maxSum += Number(act.puntajeMax);
                    return `<td>${sc ? val : ''}</td>`;
                }).join('');
                
                const subGrade = maxSum > 0 ? (obtSum / maxSum) * col.dimension.porcentaje : 0;
                finalRowGrade += subGrade;
                
                return `${actCells}<td class="td-subtotal" style="font-weight:bold;">${Math.round(subGrade)}</td>`;
            }).join('');
            
            const roundedGrade = Math.round(finalRowGrade);
            groupSum += roundedGrade;
            const perf = this._getNivelDesempeno(roundedGrade);
            gradeStats[perf]++;
            
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${s.nombreCompleto}</td>
                ${cells}
                <td class="td-nota" style="font-weight:bold; font-size:11px;">${roundedGrade}%</td>
                <td style="font-weight:bold; text-align:center;">${perf}</td>
            </tr>`;
        }).join('');
        
        const groupAvg = students.length > 0 ? Math.round(groupSum / students.length) : 0;
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, `Reporte Detallado de Notas — ${parcialName}`, 'Calificaciones por Dimensión')}
        <div class="doc-stats-row" style="margin-top:15px; margin-bottom:15px;">
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#0ea5e9;">${groupAvg}%</div><div class="doc-stat-lbl">Promedio del Grupo</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#10B981;">${gradeStats.E}</div><div class="doc-stat-lbl">Excelente (E)</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#3B82F6;">${gradeStats.A}</div><div class="doc-stat-lbl">Avanzado (A)</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#F59E0B;">${gradeStats.B}</div><div class="doc-stat-lbl">Básico (B)</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#EF4444;">${gradeStats.I}</div><div class="doc-stat-lbl">Inicial (I)</div></div>
        </div>
        <table class="doc-table">
            <thead>
                <tr>
                    <th rowspan="2" style="width:30px; font-size:11px; font-weight:800; background:#1e293b; color:white; border:1px solid #94a3b8; text-align:center; vertical-align:middle;">#</th>
                    <th class="th-left" rowspan="2" style="min-width:150px; font-size:11px; font-weight:800; background:#1e293b; color:white; border:1px solid #94a3b8; padding:12px 10px; vertical-align:middle; text-align:left;">Estudiante</th>
                    ${th1}
                </tr>
                <tr>${th2}</tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Director(a)</div>
            </div>
        </div>`;
    },

    _buildFichaEstudiante(c) {
        const cfg = this._getConfig();
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const estudianteId = cfg.estudianteId || (students.length > 0 ? students[0].id : '');
        const s = students.find(x => x.id === estudianteId);
        
        if (!s) {
            return `<p style="text-align:center;color:#94A3B8;padding:20px;">Estudiante no seleccionado o no encontrado.</p>`;
        }
        
        const parciales = Store.getParcialByCourse(c.id);
        
        let totalSum = 0;
        let countParciales = 0;
        const parcialGrades = parciales.map(p => {
            const grade = this._calculateStudentParcialGrade(s.id, c.id, p.id);
            totalSum += grade;
            countParciales++;
            return { name: p.nombre, grade, level: this._getNivelDesempeno(grade) };
        });
        const finalGrade = countParciales > 0 ? Math.round(totalSum / countParciales) : 0;
        const finalLevel = this._getNivelLabel(finalGrade);
        
        const attendance = Store.get('asistencia').filter(a => a.cursoId === c.id && a.estudianteId === s.id);
        const counts = { P: 0, A: 0, T: 0, J: 0 };
        attendance.forEach(a => {
            if (counts[a.estado] !== undefined) counts[a.estado]++;
        });
        const totalAttDays = attendance.length;
        const attendancePct = totalAttDays > 0 ? Math.round(((counts.P + counts.J) / totalAttDays) * 100) : 100;
        
        const alerts = (Store.get('sartAlertas') || []).filter(a => a.estudianteId === s.id);
        const activeAlerts = alerts.filter(a => a.estado !== 'Cerrada');
        
        let alertsHtml = '';
        if (activeAlerts.length === 0) {
            alertsHtml = `<p style="color:#15803D; font-weight:bold; font-size:11px; margin: 5px 0 0 0;">Sin alertas activas.</p>`;
        } else {
            alertsHtml = activeAlerts.map(a => {
                let lvlColor = '#EF4444';
                if (a.nivel === 'Moderada') lvlColor = '#F59E0B';
                if (a.nivel === 'Leve') lvlColor = '#10B981';
                return `<div style="border-left: 3px solid ${lvlColor}; padding-left: 8px; margin-bottom: 8px; font-size:10px;">
                    <b>${a.nivel}</b> [${a.categoria}]: ${a.descripcion} <span style="font-style:italic;color:#64748B;">(${a.estado})</span>
                </div>`;
            }).join('');
        }
        
        const gradesRows = parcialGrades.map(pg => {
            return `<tr>
                <td style="text-align:left; font-weight:bold;">${pg.name}</td>
                <td style="font-size:12px; font-weight:bold; color:#1E293B;">${pg.grade}%</td>
                <td>${pg.level}</td>
            </tr>`;
        }).join('');
        const docenteNombre = this._getDocente(c);
        
        return `${this._docHeader(c, 'Ficha Individual del Estudiante', 'Expediente y Rendimiento Escolar')}
        
        <div style="border: 1px solid #CBD5E1; border-radius: 8px; padding: 16px; background: #F8FAFC; margin-top: 15px; display: grid; grid-template-columns: 1fr 2fr; gap: 20px;">
            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; border-right: 1px solid #CBD5E1; padding-right:20px;">
                <div style="width:90px; height:90px; border-radius:50%; background:#CBD5E1; display:flex; align-items:center; justify-content:center; color:#475569; font-size:36px; font-weight:bold; margin-bottom:10px; border:2px solid var(--primary);">
                    ${s.nombreCompleto.split(' ').map(n => n[0]).slice(0,2).join('')}
                </div>
                <div style="font-size:14px; font-weight:bold; text-align:center; color:#1E293B;">${s.nombreCompleto}</div>
                <div style="font-size:11px; color:#64748B; margin-top:3px;">ID: ${s.identidad || 'No Registrada'}</div>
            </div>
            
            <div style="display:flex; flex-direction:column; gap:10px;">
                <h4 style="margin:0 0 5px 0; color:var(--primary); font-size:12px; border-bottom: 1px solid #E2E8F0; padding-bottom:3px;">Datos Académicos y Resumen</h4>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; font-size:11px;">
                    <div><b>Rendimiento Final:</b> <span style="font-weight:bold; color:#15803D;">${finalGrade}% (${finalLevel})</span></div>
                    <div><b>Asistencia General:</b> <span style="font-weight:bold; color:#2563EB;">${attendancePct}%</span></div>
                    <div><b>Faltas / Tardanzas:</b> <span>${counts.A} Inasistencias / ${counts.T} Tardanzas</span></div>
                    <div><b>Total Alertas SART:</b> <span>${alerts.length} registradas (${activeAlerts.length} activas)</span></div>
                </div>
            </div>
        </div>
        
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px;">
            <div>
                <h4 style="margin:0 0 8px 0; font-size:12px; color:#1E293B; border-bottom:1px solid #CBD5E1; padding-bottom:4px;">Calificaciones por Parcial</h4>
                <table class="doc-table" style="margin-top:0;">
                    <thead>
                        <tr>
                            <th class="th-left">Parcial</th>
                            <th style="width:60px;">Nota</th>
                            <th style="width:60px;">Nivel</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${gradesRows}
                        <tr style="background:#F1F5F9; font-weight:bold;">
                            <td style="text-align:left;">Promedio Definitivo</td>
                            <td style="font-size:13px; color:#15803D; font-weight:900;">${finalGrade}%</td>
                            <td>${this._getNivelDesempeno(finalGrade)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div style="border: 1px solid #CBD5E1; border-radius: 8px; padding: 12px; background: white; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                    <h4 style="margin:0 0 8px 0; font-size:12px; color:#1E293B; border-bottom:1px solid #CBD5E1; padding-bottom:4px;">Alertas de Rendimiento / Conducta (SART)</h4>
                    ${alertsHtml}
                </div>
                <div style="margin-top:15px; font-size:10px; color:#64748B; font-style:italic; background:#F8FAFC; padding:8px; border-radius:6px; border:1px solid #E2E8F0;">
                    <b>Criterio del Docente:</b> Estudiante con asistencia de ${attendancePct}% y promedio general de ${finalGrade}%. 
                    ${finalGrade < 70 ? 'Requiere plan de recuperación y tutoría inmediata.' : 'Mantiene rendimiento satisfactorio.'}
                </div>
            </div>
        </div>
        
        <div class="doc-footer-sign" style="margin-top:45px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente de Aula / Campo del Conocimiento</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">&nbsp;</div>
                <div class="sign-line">Consejero(a) / Orientador(a)</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">&nbsp;</div>
                <div class="sign-line">Padre / Tutor Legal</div>
            </div>
        </div>`;
    },

    _buildComparativoParciales(c) {
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const parciales = Store.getParcialByCourse(c.id);
        
        if (parciales.length === 0) {
            return `${this._docHeader(c, 'Comparativo entre Parciales', '')}<p style="text-align:center;color:#94A3B8;padding:20px;">No hay parciales configurados en este curso.</p>`;
        }
        
        const parcialAverages = parciales.map(() => 0);
        
        const rows = students.map((s, idx) => {
            const grades = parciales.map((p, pIdx) => {
                const grade = this._calculateStudentParcialGrade(s.id, c.id, p.id);
                parcialAverages[pIdx] += grade;
                return grade;
            });
            
            let tendency = '&mdash;';
            if (grades.length > 1) {
                const first = grades[0];
                const last = grades[grades.length - 1];
                const diff = last - first;
                if (diff > 5) tendency = `<span style="color:#10B981;font-weight:bold;">↑ Mejoría (+${diff})</span>`;
                else if (diff < -5) tendency = `<span style="color:#EF4444;font-weight:bold;">↓ Descenso (${diff})</span>`;
                else tendency = `<span style="color:#64748B;">= Estable</span>`;
            }
            
            const gradeCells = grades.map(g => `<td>${g}%</td>`).join('');
            
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${s.nombreCompleto}</td>
                ${gradeCells}
                <td style="text-align:center;">${tendency}</td>
            </tr>`;
        }).join('');
        
        const totalStudents = students.length || 1;
        const groupAverages = parcialAverages.map(sum => Math.round(sum / totalStudents));
        
        const chartBlocks = groupAverages.map((avg, idx) => {
            const label = parciales[idx]?.nombre || `P${idx+1}`;
            return `<div style="flex:1; display:flex; flex-direction:column; align-items:center; background:#F8FAFC; border:1px solid #E2E8F0; padding:10px; border-radius:6px;">
                <div style="font-weight:bold; color:#64748B; font-size:10px; text-transform:uppercase; margin-bottom:5px;">${label}</div>
                <div style="font-size:18px; font-weight:900; color:#3B82F6; margin-bottom:5px;">${avg}%</div>
                <div style="width:100%; height:12px; background:#E2E8F0; border-radius:4px; overflow:hidden;">
                    <div style="width:${avg}%; height:100%; background:linear-gradient(to right, #3B82F6, #10B981); border-radius:4px;"></div>
                </div>
            </div>`;
        }).join('');
        
        const tableHeaders = parciales.map(p => `<th>${p.nombre}</th>`).join('');
        const averageCells = groupAverages.map(avg => `<td style="font-weight:bold; color:#3B82F6; font-size:11px;">${avg}%</td>`).join('');
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, 'Comparativo de Rendimiento Académico entre Parciales', 'Análisis Evolutivo de Calificaciones')}
        
        <div style="margin-top:15px; margin-bottom:15px; display:flex; gap:12px; justify-content:space-between;">
            ${chartBlocks}
        </div>
        
        <table class="doc-table">
            <thead>
                <tr>
                    <th style="width:30px;">#</th>
                    <th class="th-left">Estudiante</th>
                    ${tableHeaders}
                    <th style="width:140px;">Tendencia General</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
                <tr style="background:#EEF2F6; font-weight:bold;">
                    <td colspan="2" style="text-align:right; font-weight:bold; font-size:11px;">PROMEDIO GENERAL DEL CURSO</td>
                    ${averageCells}
                    <td style="text-align:center; color:#3B82F6;">
                        ${groupAverages.length > 1 ? (groupAverages[groupAverages.length-1] - groupAverages[0] >= 0 ? '↗ Ascendente' : '↘ Descendente') : '&mdash;'}
                    </td>
                </tr>
            </tbody>
        </table>
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Director(a)</div>
            </div>
        </div>`;
    },

    _buildEstudiantesRiesgo(c) {
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        const parciales = Store.getParcialByCourse(c.id);
        const attendanceAll = Store.get('asistencia').filter(a => a.cursoId === c.id);
        const alertsAll = Store.get('sartAlertas') || [];
        
        const riskStudents = [];
        
        students.forEach(s => {
            let totalSum = 0;
            let countParciales = 0;
            parciales.forEach(p => {
                totalSum += this._calculateStudentParcialGrade(s.id, c.id, p.id);
                countParciales++;
            });
            const avgGrade = countParciales > 0 ? Math.round(totalSum / countParciales) : 100;
            
            const studentAtt = attendanceAll.filter(a => a.estudianteId === s.id);
            const counts = { P: 0, A: 0, T: 0, J: 0 };
            studentAtt.forEach(a => {
                if (counts[a.estado] !== undefined) counts[a.estado]++;
            });
            const totalAttDays = studentAtt.length;
            const attendancePct = totalAttDays > 0 ? Math.round(((counts.P + counts.J) / totalAttDays) * 100) : 100;
            
            const studentAlerts = alertsAll.filter(a => a.estudianteId === s.id && a.estado !== 'Cerrada');
            
            const hasLowGrade = avgGrade < 70;
            const hasLowAttendance = attendancePct < 85;
            const hasAlerts = studentAlerts.length > 0;
            
            if (hasLowGrade || hasLowAttendance || hasAlerts) {
                let riskScore = 0;
                if (hasLowGrade) riskScore += (70 - avgGrade) * 1.5;
                if (hasLowAttendance) riskScore += (85 - attendancePct) * 1.2;
                riskScore += studentAlerts.length * 10;
                
                let riskLabel = 'Bajo';
                let riskColor = '#10B981';
                if (riskScore > 35 || avgGrade < 60 || attendancePct < 75) {
                    riskLabel = 'Crítico';
                    riskColor = '#EF4444';
                } else if (riskScore > 15 || avgGrade < 70 || attendancePct < 85) {
                    riskLabel = 'Moderado';
                    riskColor = '#F59E0B';
                }
                
                riskStudents.push({
                    student: s,
                    avgGrade,
                    attendancePct,
                    alertsCount: studentAlerts.length,
                    riskScore,
                    riskLabel,
                    riskColor
                });
            }
        });
        
        riskStudents.sort((a, b) => b.riskScore - a.riskScore);
        
        const rows = riskStudents.map((rs, idx) => {
            return `<tr>
                <td style="text-align:center;">${idx+1}</td>
                <td class="td-name">${rs.student.nombreCompleto}</td>
                <td style="font-weight:bold; color:${rs.avgGrade < 70 ? '#EF4444' : '#1e293b'}">${rs.avgGrade}%</td>
                <td style="font-weight:bold; color:${rs.attendancePct < 85 ? '#EF4444' : '#1e293b'}">${rs.attendancePct}%</td>
                <td style="text-align:center;">${rs.alertsCount} alertas activas</td>
                <td style="font-weight:bold; color:${rs.riskColor}; text-align:center;">
                    ${rs.riskLabel === 'Crítico' ? '🔴 Crítico' : rs.riskLabel === 'Moderado' ? '🟡 Moderado' : '🟢 Bajo'}
                </td>
            </tr>`;
        }).join('');
        
        const countsSummary = { Critical: 0, Moderate: 0, Low: 0 };
        riskStudents.forEach(rs => {
            if (rs.riskLabel === 'Crítico') countsSummary.Critical++;
            if (rs.riskLabel === 'Moderado') countsSummary.Moderate++;
            if (rs.riskLabel === 'Bajo') countsSummary.Low++;
        });
        
        const emptyHtml = `<p style="text-align:center; color:#15803D; font-weight:bold; padding:25px; border: 1px solid #CBD5E1; border-radius:8px; margin-top:15px; background:#F0FDF4;">
            🎉 ¡Excelente! No se detectaron estudiantes con factores de riesgo académico o de asistencia en este curso.
        </p>`;
        const docenteNombre = this._getDocente(c);
        const directorNombre = this._getDirector(c);
        
        return `${this._docHeader(c, 'Reporte de Estudiantes en Riesgo Académico y de Asistencia', 'Detección Temprana y Prevención de Deserción')}
        
        <div class="doc-stats-row" style="margin-top:15px; margin-bottom:15px;">
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#EF4444;">${countsSummary.Critical}</div><div class="doc-stat-lbl">Riesgo Crítico</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#F59E0B;">${countsSummary.Moderate}</div><div class="doc-stat-lbl">Riesgo Moderado</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#10B981;">${countsSummary.Low}</div><div class="doc-stat-lbl">Riesgo Bajo</div></div>
            <div class="doc-stat-box"><div class="doc-stat-num" style="color:#3B82F6;">${riskStudents.length}</div><div class="doc-stat-lbl">Total en Riesgo</div></div>
        </div>
        
        ${riskStudents.length === 0 ? emptyHtml : `
        <table class="doc-table">
            <thead>
                <tr>
                    <th style="width:30px;">#</th>
                    <th class="th-left">Estudiante</th>
                    <th style="width:100px;">Promedio Notas</th>
                    <th style="width:120px;">% Asistencia</th>
                    <th style="width:130px;">Alertas Activas</th>
                    <th style="width:120px;">Nivel de Riesgo</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>`}
        <div class="doc-footer-sign" style="margin-top:40px;">
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${docenteNombre}</div>
                <div class="sign-line">Docente Orientador / Consejero</div>
            </div>
            <div class="sign-block">
                <div style="font-weight:700; font-size:11px; color:#1e293b; margin-bottom:4px; min-height:16px;">${directorNombre}</div>
                <div class="sign-line">Director(a)</div>
            </div>
        </div>`;
    },

    generateReport() {
        let c = Store.getActiveCourse();
        if (!c || !this._state.selectedReport) { UI.toast('Selecciona un reporte y curso', 'warning'); return; }
        const cfg = this._getConfig();
        if (cfg.cursoId && this._state.selectedReport === 'tabulacion_formativas') {
            c = Store.get('cursos').find(x => x.id === cfg.cursoId) || c;
        }
        const orient = document.getElementById('rpt-orient');
        const isLandscape = orient ? orient.value === 'landscape' : cfg.orientation === 'landscape';
        const paperCss = cfg.paperSize === 'legal' ? 'legal' : 'letter';
        const content = this._buildPreviewContent(this._state.selectedReport, c) + this._docWatermark();
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
        <title>Reporte Académico</title>
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; margin: 0; }
            thead { display: table-header-group !important; }
            tfoot { display: table-footer-group !important; }
            tr, .doc-footer-sign, .sign-block { page-break-inside: avoid !important; break-inside: avoid !important; }
            @media print {
                @page {
                    size: ${paperCss} ${isLandscape?'landscape':'portrait'};
                    margin: 0.5in 0.45in 0.6in 0.45in;
                    @bottom-left {
                        content: "Aula 360 HN · Documento Oficial";
                        font-family: 'Segoe UI', Arial, sans-serif;
                        font-size: 8.5pt;
                        color: #64748b;
                    }
                    @bottom-right {
                        content: "Página " counter(page) " de " counter(pages);
                        font-family: 'Segoe UI', Arial, sans-serif;
                        font-size: 9pt;
                        font-weight: 700;
                        color: #334155;
                    }
                }
                body { padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            }
            .doc-header-inst { text-align:center; padding-bottom:12px; border-bottom:2px solid #0F172A; margin-bottom:12px; }
            .doc-inst-name { font-size:15px; font-weight:700; text-transform:uppercase; font-family:Georgia,serif; margin:0 0 2px; }
            .doc-report-title { font-size:13px; font-weight:700; text-transform:uppercase; color:#065f46; font-family:Georgia,serif; }
            .doc-meta-row { font-size:11px; color:#334155; display:flex; justify-content:center; gap:24px; flex-wrap:wrap; margin-top:6px; font-family:Arial,sans-serif; }
            .doc-table { width:100%; border-collapse:collapse !important; font-size:11px; margin-top:14px; border:1px solid #94A3B8 !important; }
            .doc-table th { background:#1E293B; color:white; padding:5px 7px; text-align:center; font-size:10px; font-weight:700; }
            .doc-table th.th-left { text-align:left; }
            .doc-table th, .doc-table td { border:1px solid #94A3B8 !important; }
            .doc-table td { border:1px solid #94A3B8 !important; padding:4px 6px; text-align:center; vertical-align:middle; }
            .doc-table td.td-name { text-align:left; font-weight:600; }
            .doc-table tr:nth-child(even) td { background:#F8FAFC; }
            .td-p { color:#15803D; font-weight:800; } .td-a { color:#DC2626; font-weight:800; }
            .td-t { color:#D97706; font-weight:800; } .td-j { color:#2563EB; font-weight:800; }
            .td-subtotal { background:#E0F2FE !important; font-weight:800; color:#0369A1; }
            .td-nota { background:#F0FDF4 !important; font-weight:900; color:#15803D; }
            .doc-footer-sign { margin-top:34px; display:flex; justify-content:space-around; flex-wrap:wrap; gap:16px; }
            .sign-block { text-align:center; min-width:130px; }
            .sign-line { border-top:1px solid #0F172A; padding-top:4px; font-size:10px; color:#475569; }
            .doc-obs-box { margin-top:12px; border:1px solid #CBD5E1; padding:8px 12px; min-height:42px; font-size:11px; color:#94A3B8; font-style:italic; }
            .doc-stats-row { display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; }
            .doc-stat-box { flex:1; min-width:80px; border:1px solid #E2E8F0; padding:8px; text-align:center; background:#F8FAFC; }
            .doc-stat-num { font-size:20px; font-weight:900; color:#10B981; }
            .doc-stat-lbl { font-size:10px; color:#64748B; margin-top:2px; }
            .vertical-header-th {
                height: 165px !important;
                width: 36px !important;
                min-width: 34px !important;
                max-width: 42px !important;
                vertical-align: bottom !important;
                padding: 8px 3px 6px !important;
                background: #ffffff !important;
                border: 1px solid #94a3b8 !important;
                color: #0f172a !important;
                text-align: center !important;
                position: relative !important;
            }
            .vertical-header-text-div {
                writing-mode: vertical-rl !important;
                -webkit-writing-mode: vertical-rl !important;
                transform: rotate(180deg) !important;
                -webkit-transform: rotate(180deg) !important;
                white-space: nowrap !important;
                display: inline-block !important;
                font-size: 10px !important;
                font-weight: 700 !important;
                color: #0f172a !important;
                letter-spacing: 0.01em !important;
                max-height: 138px !important;
                overflow: visible !important;
                margin: 0 auto !important;
            }
        </style></head>
        <body>${content}<script>window.onload=function(){window.print();}</script></body></html>`;
        const win = window.open('', '_blank');
        if (win) { win.document.write(html); win.document.close(); }
    },

    downloadWord() {
        let c = Store.getActiveCourse();
        if (!c || !this._state.selectedReport) { UI.toast('Genera la vista previa primero', 'warning'); return; }
        const cfg = this._getConfig();
        if (cfg.cursoId && this._state.selectedReport === 'tabulacion_formativas') {
            c = Store.get('cursos').find(x => x.id === cfg.cursoId) || c;
        }
        const orient = document.getElementById('rpt-orient');
        const isLandscape = orient ? orient.value === 'landscape' : cfg.orientation === 'landscape';
        const paperCss = cfg.paperSize === 'legal' ? 'legal' : 'letter';
        const content = this._buildPreviewContent(this._state.selectedReport, c) + this._docWatermark();
        const wordDoc = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Reporte</title>
        <xml><w:WordDocument><w:View>Print</w:View><w:Zoom>90</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml>
        <style>
            @page Section1 {
                size: ${paperCss} ${isLandscape?'landscape':'portrait'};
                margin: 0.55in 0.5in 0.65in 0.5in;
                mso-footer: f1;
            }
            div.Section1 { page: Section1; }
            p.MsoFooter { margin: 0; font-size: 9pt; color: #475569; font-family: Calibri, Arial, sans-serif; }
            thead { display: table-header-group; }
            tr { page-break-inside: avoid; }
            body { font-family: 'Calibri', Arial, sans-serif; font-size: 12px; }
            .doc-header-inst { text-align:center; padding-bottom:10px; border-bottom:2px solid #000; margin-bottom:10px; }
            .doc-inst-name { font-size:14px; font-weight:bold; text-transform:uppercase; }
            .doc-report-title { font-size:12px; font-weight:bold; text-transform:uppercase; color:#10B981; }
            .doc-meta-row { font-size:10px; color:#333; text-align:center; }
            .doc-table { width:100%; border-collapse:collapse; font-size:10px; margin-top:12px; border:1px solid #94A3B8; }
            .doc-table th, .doc-table td { border:1px solid #94A3B8; }
            .doc-table th { background:#1E293B; color:white; padding:5px; text-align:center; font-size:9px; font-weight:bold; }
            .doc-table th.th-left { text-align:left; }
            .doc-table td { border:1px solid #94A3B8; padding:4px; text-align:center; vertical-align:middle; }
            .doc-table td.td-name { text-align:left; font-weight:bold; }
            .td-p { color:green; font-weight:bold; } .td-a { color:red; font-weight:bold; }
            .td-t { color:#D97706; font-weight:bold; } .td-j { color:blue; font-weight:bold; }
            .td-subtotal { background:#d0e8f0; font-weight:bold; color:#005; }
            .td-nota { background:#d0f0da; font-weight:bold; color:#080; }
            .doc-footer-sign { margin-top:30px; display:flex; justify-content:space-around; }
            .sign-block { text-align:center; }
            .sign-line { border-top:1px solid #000; padding-top:4px; font-size:9px; }
            .doc-obs-box { margin-top:10px; border:1px solid #999; padding:8px; min-height:40px; font-size:10px; }
            .doc-stats-row { display:flex; gap:8px; margin-top:10px; }
            .doc-stat-box { flex:1; border:1px solid #ccc; padding:8px; text-align:center; }
            .doc-stat-num { font-size:18px; font-weight:bold; color:#10B981; }
            .doc-stat-lbl { font-size:9px; color:#555; }
            .vertical-header-th {
                height: 120px !important;
                width: 32px !important;
                min-width: 32px !important;
                max-width: 32px !important;
                vertical-align: bottom !important;
                padding: 8px 2px 6px !important;
                background: #2b394e !important;
                border: 1px solid #94a3b8 !important;
                color: white !important;
                text-align: center !important;
                position: relative !important;
            }
            .vertical-header-text-div {
                writing-mode: vertical-rl !important;
                -webkit-writing-mode: vertical-rl !important;
                transform: rotate(180deg) !important;
                -webkit-transform: rotate(180deg) !important;
                white-space: nowrap !important;
                display: inline-block !important;
                font-size: 9px !important;
                font-weight: 700 !important;
                letter-spacing: 0.02em !important;
                text-transform: uppercase !important;
                max-height: 90px !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                margin: 0 auto !important;
            }
        </style></head><body><div class="Section1">${content}</div><div style="mso-element:footer;" id="f1"><p class="MsoFooter" align="right">Aula 360 HN · Página <span style="mso-field-code:' PAGE '"></span> de <span style="mso-field-code:' NUMPAGES '"></span></p></div></body></html>`;
        const blob = new Blob(['\ufeff', wordDoc], { type: 'application/msword' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        const rptNames = { 
            asistencia_mensual:'Asistencia_Mensual', 
            parte_mensual:'Parte_Mensual', 
            cuadro_controlador:'Cuadro_Controlador', 
            tabulacion_formativas:'Tabulacion_Formativas', 
            tabulacion_mensual:'Tabulacion_Mensual',
            acta_final:'Acta_Calificaciones_Final',
            informe_sart:'Informe_SART',
            consolidado_asistencia:'Consolidado_Asistencia',
            reporte_parcial_detallado:'Reporte_Parcial_Detallado',
            ficha_estudiante:'Ficha_Individual_Estudiante',
            comparativo_parciales:'Comparativo_Parciales',
            estudiantes_riesgo:'Estudiantes_en_Riesgo'
        };
        a.download = `${rptNames[this._state.selectedReport]||'Reporte'}_${c.grado}_${c.seccion}.doc`;
        a.click();
        UI.toast('Documento Word generado', 'success');
    },

    // Legacy methods kept for backward compatibility
    downloadCSV() {
        const c = Store.getActiveCourse();
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        let csv = `Centro Educativo: ${c.centroEducativo||''}\nDocente: ${c.docente||''}\nCurso: ${c.asignatura} ${c.grado} ${c.seccion}"\n\nNombre,Identidad,Nota Final\n`;
        students.forEach(s => {
            const grade = Logic.calculateGrade(s.id, c.id);
            csv += `${s.nombreCompleto}",${s.identidad||''}",${grade}\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Reporte.csv`; a.click();
    },
    downloadExcel() {
        const c = Store.getActiveCourse();
        const students = Store.getStudentsByCourse(c.id).filter(s => s.estadoMatricula !== 'Traslado');
        let html = `<table border="1"><tr><td colspan="3" align="center"><b>${c.centroEducativo||''}</b></td></tr><tr><td colspan="3" align="center">Curso: ${c.asignatura} ${c.grado} ${c.seccion}"</td></tr><thead><tr><th>Nombre</th><th>Identidad</th><th>Nota Final</th></tr></thead><tbody>`;
        students.forEach(s => { html += `<tr><td>${s.nombreCompleto}</td><td>${s.identidad||''}</td><td>${Logic.calculateGrade(s.id, c.id)}</td></tr>`; });
        html += `</tbody></table>`;
        const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Reporte.xls`; a.click();
    },
    printControlador() {
        this._state.selectedReport = 'cuadro_controlador';
        this._state.previewVisible = false;
        Router.navigate('reportes');
    }
};

window.Views.Reportes = ReportesModule;
window.Views._reportesInstance = ReportesModule;
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReportesModule;
}
