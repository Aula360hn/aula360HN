// ==========================================================================
// AULA 360 - MÓDULO PERSONALIDAD & CONTROL DE CONDUCTA ESCOLAR
// Basado en el estándar de Cuaderno del Profesorado (Méritos e Incidencias)
// ==========================================================================

const Views_Conducta = {
    _activeTab: 'positiva', // 'positiva' | 'incidencia'
    _selectedType: null,
    _currentStudentId: null,
    _selectedDate: null,
    _selectedTime: null,
    _multiSelectMode: false,
    _selectedStudentIds: new Set(),
    _editorActiveTab: 'positivas', // 'positivas' | 'incidencias'
    _selectedParcialNum: null,     // 1 | 2 | 3 | 4
    _saceReportFormat: 'texto',    // 'texto' | 'combinado' | 'numero'
    _viewTab: 'registro',          // 'registro' | 'alertas' | 'historial' | 'legal'
    _historialSubTab: 'anotaciones', // 'anotaciones' | 'convocatorias' | 'actas'
    _pendingConductActaFile: null,

    _fmtHNDate(iso) {
        const p = String(iso || '').slice(0, 10).split('-');
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : (iso || '');
    },

    _todayLocalStr() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    _getConductConvocatorias(courseId) {
        const list = Array.isArray(Store.data?.convocatoriasConducta) ? Store.data.convocatoriasConducta : [];
        return list.filter(x => x && (!courseId || !x.cursoId || String(x.cursoId) === String(courseId)));
    },

    _getConductActas(courseId) {
        const list = Array.isArray(Store.data?.actasConducta) ? Store.data.actasConducta : [];
        return list.filter(x => x && (!courseId || !x.cursoId || String(x.cursoId) === String(courseId)));
    },

    _getParcialFaultsBySeverity(courseId, parcialNum) {
        const allRecs = (typeof Store.getConductRecords === 'function')
            ? Store.getConductRecords(courseId)
            : ((Store.data && Array.isArray(Store.data.conducta)) ? Store.data.conducta.filter(r => r && String(r.cursoId) === String(courseId)) : []);
        return allRecs.filter(r =>
            r &&
            (r.tipo === 'leve' || r.tipo === 'grave' || r.tipo === 'muy_grave')
        ).sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
    },

    _evaluateStudentEscalation(studentFaults) {
        const list = Array.isArray(studentFaults) ? studentFaults : [];
        const leves = list.filter(f => f.tipo === 'leve');
        const gravesDirectas = list.filter(f => f.tipo === 'grave');
        const muyGravesDirectas = list.filter(f => f.tipo === 'muy_grave');

        // Regla oficial de reincidencia (Acuerdo 0766-SE-2019):
        // 3 faltas leves = 1 falta grave · 3 faltas graves = 1 falta muy grave
        const gravesPorLeves = Math.floor(leves.length / 3);
        const totalGravesEquiv = gravesDirectas.length + gravesPorLeves;
        const muyGravesPorGraves = Math.floor(totalGravesEquiv / 3);
        const totalMuyGravesEquiv = muyGravesDirectas.length + muyGravesPorGraves;
        const alertWeight = totalGravesEquiv + totalMuyGravesEquiv;

        const escalationNotes = [];
        if (gravesPorLeves > 0) {
            escalationNotes.push(`${leves.length} faltas leves → ${gravesPorLeves} grave${gravesPorLeves === 1 ? '' : 's'} por reincidencia`);
        }
        if (muyGravesPorGraves > 0) {
            escalationNotes.push(`${totalGravesEquiv} faltas graves → ${muyGravesPorGraves} muy grave${muyGravesPorGraves === 1 ? '' : 's'} por reincidencia`);
        }

        const severity = totalMuyGravesEquiv > 0 ? 'muy_grave' : (totalGravesEquiv > 0 ? 'grave' : 'none');
        const alertFaults = list.filter(f =>
            f.tipo === 'muy_grave' || f.tipo === 'grave' || (f.tipo === 'leve' && gravesPorLeves > 0)
        );
        return {
            levesCount: leves.length,
            gravesDirectas: gravesDirectas.length,
            muyGravesDirectas: muyGravesDirectas.length,
            gravesPorLeves,
            totalGravesEquiv,
            muyGravesPorGraves,
            totalMuyGravesEquiv,
            alertWeight,
            severity,
            escalationNotes,
            alertFaults,
            latestDate: alertFaults[0]?.fecha || list[0]?.fecha || ''
        };
    },

    _getParcialSevereFaults(courseId, parcialNum) {
        return this._getParcialFaultsBySeverity(courseId, parcialNum).filter(r => r.tipo === 'grave' || r.tipo === 'muy_grave');
    },

    _isConductAlertResolvedByActa(studentId, courseId, alertWeight, latestFaultDate) {
        const actas = this._getConductActas(courseId).filter(a =>
            a && String(a.estudianteId) === String(studentId) && a.soporte && a.soporte.dataUrl
        );
        if (!actas.length) return false;
        return actas.some(a => {
            if (typeof a.resolvedAtFaults === 'number' && alertWeight > 0) {
                return a.resolvedAtFaults >= alertWeight;
            }
            if (a.fecha && latestFaultDate) {
                return String(a.fecha).slice(0, 10) >= String(latestFaultDate).slice(0, 10);
            }
            return true;
        });
    },

    _getActiveConductAlertCases(course, students, pNum) {
        if (!course) return [];
        const activeIds = new Set((students || []).filter(s => s && s.estadoMatricula !== 'Desertor' && s.estadoMatricula !== 'Traslado' && s.estadoMatricula !== 'Inactivo').map(s => String(s.id)));
        const stMap = new Map((students || []).map(s => [String(s.id), s]));
        const allFaults = this._getParcialFaultsBySeverity(course.id, pNum).filter(r => activeIds.has(String(r.estudianteId)));
        const grouped = new Map();
        allFaults.forEach(r => {
            const sid = String(r.estudianteId);
            if (!grouped.has(sid)) {
                grouped.set(sid, { student: stMap.get(sid), faults: [] });
            }
            grouped.get(sid).faults.push(r);
        });
        const cases = [];
        grouped.forEach((g, sid) => {
            const esc = this._evaluateStudentEscalation(g.faults);
            if (esc.severity === 'none' || esc.alertWeight <= 0) return;
            if (this._isConductAlertResolvedByActa(sid, course.id, esc.alertWeight, esc.latestDate)) return;
            cases.push({
                student: g.student,
                faults: esc.alertFaults,
                latestDate: esc.latestDate,
                severity: esc.severity,
                escalation: esc
            });
        });
        return cases.sort((a, b) => {
            if (a.severity !== b.severity) return a.severity === 'muy_grave' ? -1 : 1;
            return String(b.latestDate).localeCompare(String(a.latestDate));
        });
    },

    // =========================================================================
    // CATÁLOGO OFICIAL SACE: 5 ASPECTOS OBSERVABLES DE LA PERSONALIDAD
    // =========================================================================
    SACE_ASPECTOS: [
        { key: 'puntualidad',        label: 'PUNTUALIDAD',          shortLabel: 'Puntualidad',          color: '#0284c7', bg: '#e0f2fe', border: '#bae6fd', icon: 'clock' },
        { key: 'espiritu_trabajo',   label: 'ESPÍRITU DE TRABAJO',  shortLabel: 'Espíritu de Trabajo',  color: '#059669', bg: '#dcfce7', border: '#a7f3d0', icon: 'zap' },
        { key: 'orden_presentacion', label: 'ORDEN Y PRESENTACIÓN', shortLabel: 'Orden y Presentación', color: '#7c3aed', bg: '#f3e8ff', border: '#ddd6fe', icon: 'check-circle' },
        { key: 'sociabilidad',       label: 'SOCIABILIDAD',         shortLabel: 'Sociabilidad',         color: '#d97706', bg: '#fef3c7', border: '#fde68a', icon: 'users' },
        { key: 'moralidad',          label: 'MORALIDAD',            shortLabel: 'Moralidad',            color: '#0f766e', bg: '#ccfbf1', border: '#99f6e4', icon: 'shield-check' }
    ],

    getSaceScoreMeta(score) {
        const n = Math.max(2, Math.min(4, Math.round(Number(score) || 3)));
        if (n === 4) return { score: 4, label: 'SOBRESALIENTE', short: 'Sobresaliente', color: '#15803d', bg: '#dcfce7', border: '#86efac' };
        if (n === 3) return { score: 3, label: 'MUY BUENO',     short: 'Muy Bueno',     color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc' };
        return              { score: 2, label: 'BUENO',         short: 'Bueno',         color: '#b45309', bg: '#fef3c7', border: '#fcd34d' };
    },

    getAspectMeta(key) {
        return this.SACE_ASPECTOS.find(a => a.key === key) || this.SACE_ASPECTOS[1];
    },

    renderAspectPillsHtml(aspectKeys, compact = true) {
        const keys = Array.isArray(aspectKeys) && aspectKeys.length > 0 ? aspectKeys : ['espiritu_trabajo'];
        return `<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:3px; margin-top:${compact ? '3px' : '4px'};">
            ${keys.map(k => {
                const m = this.getAspectMeta(k);
                return `<span style="background:${m.bg}; color:${m.color}; border:1px solid ${m.border}; font-size:${compact ? '8.5px' : '9.5px'}; font-weight:800; padding:1px 5px; border-radius:999px; line-height:1.2; white-space:nowrap;">${m.shortLabel}</span>`;
            }).join('')}
        </div>`;
    },

    _getActiveParcialObj(courseId, parcialNumOverride = null) {
        const courseParciales = (typeof Store.getParcialByCourse === 'function')
            ? Store.getParcialByCourse(courseId)
            : (Store.get('parciales') || []).filter(p => p.cursoId === courseId);

        let targetNum = parcialNumOverride || this._selectedParcialNum;
        if (!targetNum) {
            const activeStr = String(Store.data?.configAcademica?.parcialActivo || '1');
            if (activeStr.includes('IV') || activeStr.includes('4') || activeStr.toLowerCase().includes('cuarto')) targetNum = 4;
            else if (activeStr.includes('III') || activeStr.includes('3') || activeStr.toLowerCase().includes('tercer')) targetNum = 3;
            else if (activeStr.includes('II') || activeStr.includes('2') || activeStr.toLowerCase().includes('segundo')) targetNum = 2;
            else targetNum = 1;
            this._selectedParcialNum = targetNum;
        }

        let found = courseParciales.find(p => Number(p.numero) === Number(targetNum));
        if (!found) {
            const anio = (Store.getActiveCourse()?.anio) || new Date().getFullYear() || 2026;
            const fallbackRanges = {
                1: { numero: 1, nombre: 'Primer Parcial',  romano: 'I',   fechaInicio: `${anio}-02-01`, fechaFin: `${anio}-04-15` },
                2: { numero: 2, nombre: 'Segundo Parcial', romano: 'II',  fechaInicio: `${anio}-04-16`, fechaFin: `${anio}-06-30` },
                3: { numero: 3, nombre: 'Tercer Parcial',  romano: 'III', fechaInicio: `${anio}-07-01`, fechaFin: `${anio}-09-15` },
                4: { numero: 4, nombre: 'Cuarto Parcial',  romano: 'IV',  fechaInicio: `${anio}-09-16`, fechaFin: `${anio}-11-30` }
            };
            found = fallbackRanges[targetNum] || fallbackRanges[1];
        } else {
            const romMap = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };
            found = { ...found, romano: romMap[found.numero] || 'I' };
        }
        return found;
    },

    _getWeekKey(dateStr) {
        if (!dateStr) return 'W0';
        const d = new Date(dateStr + 'T12:00:00');
        if (isNaN(d.getTime())) return 'W0';
        const jan1 = new Date(d.getFullYear(), 0, 1);
        const days = Math.floor((d - jan1) / 86400000);
        const week = Math.ceil((days + jan1.getDay() + 1) / 7);
        return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
    },

    _pctToSaceBase(pct, defaultBase = 2.65) {
        if (pct === null || pct === undefined || isNaN(pct)) return defaultBase;
        const p = Math.max(0, Math.min(100, Number(pct)));
        // Escala SACE oficial de 3 niveles (2 = Bueno, 3 = Muy Bueno, 4 = Sobresaliente)
        if (p >= 90) return 3.45 + ((p - 90) / 10) * 0.40; // 3.45 a 3.85 -> Sobresaliente
        if (p >= 75) return 2.70 + ((p - 75) / 15) * 0.70; // 2.70 a 3.40 -> Muy Bueno
        if (p >= 50) return 2.20 + ((p - 50) / 25) * 0.50; // 2.20 a 2.70 -> Bueno
        return Math.max(2.00, 2.00 + (p / 50) * 0.20);     // 2.00 a 2.20 -> Bueno (piso absoluto 2.00)
    },

    // =========================================================================
    // MOTOR DE PONDERACIÓN INTEGRAL DE PERSONALIDAD SACE (SEMANAL + AUTOMÁTICO)
    // =========================================================================
    evaluateStudentPersonality(courseId, studentId, parcialNumOverride = null) {
        const parcial = this._getActiveParcialObj(courseId, parcialNumOverride);
        const pNum = Number(parcial.numero) || 1;
        const fInicio = parcial.fechaInicio || '2026-01-01';
        const fFin = parcial.fechaFin || '2026-12-31';

        const typesCatalog = Store.getConductTypes();
        const typeAspectMap = new Map();
        (typesCatalog.positivas || []).forEach(t => typeAspectMap.set(t.id, Array.isArray(t.aspectos) && t.aspectos.length ? t.aspectos : ['espiritu_trabajo']));
        (typesCatalog.incidencias || []).forEach(t => typeAspectMap.set(t.id, Array.isArray(t.aspectos) && t.aspectos.length ? t.aspectos : ['moralidad']));

        // 1. ASISTENCIA AUTOMÁTICA EN EL PARCIAL
        const allAsist = (Store.get('asistencia') || []).filter(a =>
            a.cursoId === courseId &&
            a.estudianteId === studentId &&
            (!a.fecha || (a.fecha >= fInicio && a.fecha <= fFin))
        );
        const totalAsistDays = allAsist.length;
        let presentes = 0, tardanzas = 0, injustificadas = 0, excusas = 0;
        allAsist.forEach(a => {
            const st = String(a.estado || '').toUpperCase();
            if (st === 'P') presentes++;
            else if (st === 'T') tardanzas++;
            else if (st === 'E' || st === 'J') excusas++;
            else if (st === 'A' || st === 'I' || st === 'F') injustificadas++;
        });
        const puntualidadAsistPct = totalAsistDays > 0
            ? Math.max(0, Math.min(100, ((presentes + excusas + (tardanzas * 0.45)) / totalAsistDays) * 100))
            : null;
        const asistenciaEfectivaPct = totalAsistDays > 0
            ? Math.max(0, Math.min(100, ((presentes + excusas + (tardanzas * 0.75)) / totalAsistDays) * 100))
            : null;

        // 2. ACTIVIDADES Y CALIFICACIONES AUTOMÁTICAS DEL PARCIAL
        const allCourseParciales = Store.getParcialByCourse ? Store.getParcialByCourse(courseId) : [];
        const matchParcialIds = new Set(allCourseParciales.filter(p => Number(p.numero) === pNum).map(p => p.id));
        if (parcial.id) matchParcialIds.add(parcial.id);

        const courseActs = (Store.get('actividades') || []).filter(a => {
            if (a.cursoId !== courseId) return false;
            if (a.parcialId && matchParcialIds.size > 0) return matchParcialIds.has(a.parcialId);
            if (a.fecha) return a.fecha >= fInicio && a.fecha <= fFin;
            return pNum === 1;
        });

        const studentGrades = (Store.get('calificaciones') || []).filter(g => g.cursoId === courseId && g.estudianteId === studentId);
        const gradeByAct = new Map(studentGrades.map(g => [g.actividadId, g]));

        // Determinar qué actividades ya fueron evaluadas en el grupo (para no penalizar tareas futuras no calificadas aún)
        const allCourseGrades = (Store.get('calificaciones') || []).filter(g => g.cursoId === courseId && Number(g.puntajeObtenido) > 0);
        const gradedActIdsInCourse = new Set(allCourseGrades.map(g => g.actividadId));
        const activeActs = courseActs.filter(a => gradedActIdsInCourse.has(a.id));

        let deliveredCount = 0;
        let sumPctAll = 0, countPctAll = 0;
        let sumPctTrabajos = 0, countPctTrabajos = 0; // Aula + ExtraAula (Orden, presentación y esfuerzo)
        let sumPctValores = 0, countPctValores = 0;   // Actitudes y Expresiones

        activeActs.forEach(act => {
            const max = Number(act.puntajeMax) || 0;
            if (max <= 0) return;
            const g = gradeByAct.get(act.id);
            const obt = g && g.puntajeObtenido !== undefined && g.puntajeObtenido !== '' ? Number(g.puntajeObtenido) : 0;
            const pct = Math.max(0, Math.min(100, (obt / max) * 100));

            if (obt > 0) deliveredCount++;
            sumPctAll += pct;
            countPctAll++;

            const dim = String(act.dimensionKey || '');
            if (dim === 'aula' || dim === 'extraAula' || dim === 'extra') {
                sumPctTrabajos += pct;
                countPctTrabajos++;
            } else if (dim === 'actitudes' || dim === 'expresiones') {
                sumPctValores += pct;
                countPctValores++;
            }
        });

        const taskCompletionPct = activeActs.length > 0 ? (deliveredCount / activeActs.length) * 100 : null;
        const avgAcademicPct = countPctAll > 0 ? (sumPctAll / countPctAll) : null;
        const avgTrabajosPct = countPctTrabajos > 0 ? (sumPctTrabajos / countPctTrabajos) : avgAcademicPct;
        const avgValoresPct = countPctValores > 0 ? (sumPctValores / countPctValores) : avgAcademicPct;

        // Puntos extra / Actividades extraordinarias y Equipos de trabajo
        const extraPoints = (typeof Store.getStudentExtraordinaryPoints === 'function')
            ? Store.getStudentExtraordinaryPoints(studentId, courseId, parcial.id)
            : 0;
        const equiposCourse = Store.data?.equiposState?.[courseId];
        let hasTeamRole = false;
        if (equiposCourse && Array.isArray(equiposCourse.teams)) {
            equiposCourse.teams.forEach(t => {
                if (Array.isArray(t.members) && t.members.some(m => (m.id || m) === studentId)) {
                    hasTeamRole = true;
                }
            });
        }

        // 3. REGISTROS DE CONDUCTA AGRUPADOS POR SEMANA Y POR ASPECTO (REGLA ANTI-INFLACIÓN)
        const conductRecords = Store.getConductRecords(courseId, studentId).filter(r => {
            if (!r.fecha) return true;
            return r.fecha >= fInicio && r.fecha <= fFin;
        });

        const aspectStats = {};
        this.SACE_ASPECTOS.forEach(a => {
            aspectStats[a.key] = {
                posCount: 0,
                leveCount: 0,
                graveCount: 0,
                muyGraveCount: 0,
                posWeeks: new Set(),
                negWeeks: new Set(),
                records: []
            };
        });

        conductRecords.forEach(rec => {
            let aspects = rec.aspectos;
            if (!Array.isArray(aspects) || aspects.length === 0) {
                aspects = typeAspectMap.get(rec.tipoId) || (rec.tipo === 'positiva' ? ['espiritu_trabajo'] : ['moralidad']);
            }
            const wk = this._getWeekKey(rec.fecha);
            aspects.forEach(aspKey => {
                const st = aspectStats[aspKey];
                if (!st) return;
                st.records.push(rec);
                if (rec.tipo === 'positiva') {
                    st.posCount++;
                    st.posWeeks.add(wk);
                } else {
                    st.negWeeks.add(wk);
                    if (rec.tipo === 'leve') st.leveCount++;
                    else if (rec.tipo === 'grave') st.graveCount++;
                    else st.muyGraveCount++;
                }
            });
        });

        // Función que calcula el ajuste conductual estabilizado por semana:
        // - No permite que 1 a 4 registros en un solo día inflen artificialmente la nota a 4 (Sobresaliente).
        // - Cada semana distinta con conducta positiva aporta +0.18 pts (hasta 4 semanas = +0.72), más un pequeño residuo (+0.03) por registro adicional.
        // - Las incidencias restan según su gravedad (-0.22 leve, -0.48 grave, -0.85 muy grave).
        const calcConductDelta = (st) => {
            const uniquePosWeeks = st.posWeeks.size;
            const extraLogsSameWeek = Math.max(0, st.posCount - uniquePosWeeks);
            const posBoost = Math.min(0.85, (uniquePosWeeks * 0.18) + Math.min(0.15, extraLogsSameWeek * 0.03));
            const negPenalty = (st.leveCount * 0.22) + (st.graveCount * 0.48) + (st.muyGraveCount * 0.85);
            return {
                delta: posBoost - negPenalty,
                posBoost,
                negPenalty,
                uniquePosWeeks
            };
        };

        // 4. CÁLCULO DE CADA UNO DE LOS 5 ASPECTOS (Escala Continua 1.00 - 4.00)
        // A) PUNTUALIDAD: Asistencia puntual (65%) + Entrega oportuna de tareas (35%) + Conductas de puntualidad por semana
        const basePuntualidadPct = (puntualidadAsistPct !== null && taskCompletionPct !== null)
            ? (puntualidadAsistPct * 0.65 + taskCompletionPct * 0.35)
            : (puntualidadAsistPct !== null ? puntualidadAsistPct : taskCompletionPct);
        const autoPuntualidad = this._pctToSaceBase(basePuntualidadPct, 2.75);
        const condPuntualidad = calcConductDelta(aspectStats.puntualidad);
        // Si no hay evidencia suficiente (ni asistencia ni >=3 semanas de mérito), limitar tope automático a 3.35 (Muy Bueno) para evitar falsos Sobresalientes
        const hasStrongPuntualidadEvidence = (totalAsistDays >= 5 || activeActs.length >= 2 || condPuntualidad.uniquePosWeeks >= 3);
        let rawPuntualidad = autoPuntualidad + condPuntualidad.delta;
        if (!hasStrongPuntualidadEvidence && rawPuntualidad > 3.35) rawPuntualidad = 3.35;

        // B) ESPÍRITU DE TRABAJO: Cumplimiento de tareas (50%) + Promedio de logro académico (50%) + Extraordinarias + Conductas semanales
        const baseEspirituPct = (taskCompletionPct !== null && avgAcademicPct !== null)
            ? (taskCompletionPct * 0.50 + avgAcademicPct * 0.50)
            : (taskCompletionPct !== null ? taskCompletionPct : avgAcademicPct);
        const extraBoost = extraPoints > 0 ? Math.min(0.22, extraPoints * 0.04) : 0;
        const autoEspiritu = this._pctToSaceBase(baseEspirituPct, 2.70) + extraBoost;
        const condEspiritu = calcConductDelta(aspectStats.espiritu_trabajo);
        const hasStrongEspirituEvidence = (activeActs.length >= 2 || condEspiritu.uniquePosWeeks >= 3);
        let rawEspiritu = autoEspiritu + condEspiritu.delta;
        if (!hasStrongEspirituEvidence && rawEspiritu > 3.35) rawEspiritu = 3.35;

        // C) ORDEN Y PRESENTACIÓN: Calidad en Trabajos de Aula/Extra-Aula (65%) + Tareas completas (35%) + Conductas de orden/material
        const baseOrdenPct = (avgTrabajosPct !== null && taskCompletionPct !== null)
            ? (avgTrabajosPct * 0.65 + taskCompletionPct * 0.35)
            : (avgTrabajosPct !== null ? avgTrabajosPct : taskCompletionPct);
        const autoOrden = this._pctToSaceBase(baseOrdenPct, 2.75);
        const condOrden = calcConductDelta(aspectStats.orden_presentacion);
        const hasStrongOrdenEvidence = (countPctTrabajos >= 1 || condOrden.uniquePosWeeks >= 3);
        let rawOrden = autoOrden + condOrden.delta;
        if (!hasStrongOrdenEvidence && rawOrden > 3.35) rawOrden = 3.35;

        // D) SOCIABILIDAD: Dimensión Actitudes/Valores (60%) + Asistencia/Convivencia (40%) + Rol en Equipo + Conductas de sociabilidad
        const baseSocPct = (avgValoresPct !== null && asistenciaEfectivaPct !== null)
            ? (avgValoresPct * 0.60 + asistenciaEfectivaPct * 0.40)
            : (avgValoresPct !== null ? avgValoresPct : asistenciaEfectivaPct);
        const teamBoost = hasTeamRole ? 0.12 : 0;
        const autoSoc = this._pctToSaceBase(baseSocPct, 2.80) + teamBoost;
        const condSoc = calcConductDelta(aspectStats.sociabilidad);
        const hasStrongSocEvidence = (countPctValores >= 1 || totalAsistDays >= 5 || condSoc.uniquePosWeeks >= 3);
        let rawSoc = autoSoc + condSoc.delta;
        if (!hasStrongSocEvidence && rawSoc > 3.35) rawSoc = 3.35;

        // E) MORALIDAD: Base ética de integridad (Actitudes/Valores + Asistencia sin faltas graves) + Conductas de moralidad
        const totalGravesGlobal = conductRecords.filter(r => r.tipo === 'grave' || r.tipo === 'muy_grave').length;
        const baseMoralPct = (avgValoresPct !== null && puntualidadAsistPct !== null)
            ? (avgValoresPct * 0.55 + puntualidadAsistPct * 0.45)
            : (avgValoresPct !== null ? avgValoresPct : puntualidadAsistPct);
        const cleanSheetBonus = (totalGravesGlobal === 0 && (totalAsistDays >= 5 || activeActs.length >= 2)) ? 0.15 : 0;
        const autoMoral = this._pctToSaceBase(baseMoralPct, 2.85) + cleanSheetBonus;
        const condMoral = calcConductDelta(aspectStats.moralidad);
        const hasStrongMoralEvidence = (totalAsistDays >= 5 || activeActs.length >= 2 || condMoral.uniquePosWeeks >= 3);
        let rawMoral = autoMoral + condMoral.delta;
        if (!hasStrongMoralEvidence && rawMoral > 3.35) rawMoral = 3.35;

        const rawMap = {
            puntualidad:        Math.max(2.0, Math.min(4.0, rawPuntualidad)),
            espiritu_trabajo:   Math.max(2.0, Math.min(4.0, rawEspiritu)),
            orden_presentacion: Math.max(2.0, Math.min(4.0, rawOrden)),
            sociabilidad:       Math.max(2.0, Math.min(4.0, rawSoc)),
            moralidad:          Math.max(2.0, Math.min(4.0, rawMoral))
        };

        const autoHintMap = {
            puntualidad: totalAsistDays > 0
                ? `Asistencia puntual ${Math.round(puntualidadAsistPct)}% (${presentes}P, ${tardanzas}T, ${injustificadas}I)`
                : (activeActs.length > 0 ? `Entregas a tiempo: ${deliveredCount}/${activeActs.length}` : 'Sin asistencia registrada aún en este parcial'),
            espiritu_trabajo: activeActs.length > 0
                ? `Tareas entregadas: ${deliveredCount}/${activeActs.length} (${Math.round(taskCompletionPct)}%) · Logro: ${Math.round(avgAcademicPct || 0)}%`
                : 'A la espera de actividades evaluadas en el parcial',
            orden_presentacion: countPctTrabajos > 0
                ? `Calidad en Aula/Extra-Aula: ${Math.round(avgTrabajosPct)}% (${countPctTrabajos} act.)`
                : 'Calculado según entregas y cuidado de material',
            sociabilidad: `${countPctValores > 0 ? `Valores/Actitudes: ${Math.round(avgValoresPct)}%` : 'Convivencia escolar'}${hasTeamRole ? ' · Miembro activo de Equipo' : ''}`,
            moralidad: `${totalGravesGlobal === 0 ? 'Sin faltas graves de conducta' : `${totalGravesGlobal} falta(s) grave(s)/muy grave(s)`} · Integridad y respeto`
        };

        const overrides = (typeof Store.getPersonalityOverride === 'function')
            ? (Store.getPersonalityOverride(courseId, `P${pNum}`, studentId) || {})
            : {};

        const aspectsResult = {};
        let sumFinalScores = 0;

        this.SACE_ASPECTOS.forEach(asp => {
            const k = asp.key;
            const rawVal = rawMap[k];
            // Escala Oficial SACE de 3 niveles: 4 (Sobresaliente >= 3.45), 3 (Muy Bueno >= 2.50), 2 (Bueno < 2.50)
            const autoScore = rawVal >= 3.45 ? 4 : (rawVal >= 2.50 ? 3 : 2);
            const manualScore = overrides[k] ? Number(overrides[k]) : null;
            const finalScore = (manualScore >= 2 && manualScore <= 4) ? manualScore : autoScore;
            const meta = this.getSaceScoreMeta(finalScore);
            const st = aspectStats[k];

            aspectsResult[k] = {
                key: k,
                aspectLabel: asp.label,
                shortLabel: asp.shortLabel,
                rawScore: Number(rawVal.toFixed(2)),
                autoScore,
                manualScore,
                isManual: manualScore !== null,
                score: finalScore,
                label: meta.label,
                short: meta.short,
                color: meta.color,
                bg: meta.bg,
                border: meta.border,
                posCount: st.posCount,
                posWeeksCount: st.posWeeks.size,
                incCount: st.leveCount + st.graveCount + st.muyGraveCount,
                leveCount: st.leveCount,
                graveCount: st.graveCount,
                muyGraveCount: st.muyGraveCount,
                autoSummary: autoHintMap[k],
                records: st.records
            };
            sumFinalScores += finalScore;
        });

        const avgScore = Number((sumFinalScores / 5).toFixed(2));
        const overallMeta = this.getSaceScoreMeta(Math.round(avgScore));

        return {
            courseId,
            studentId,
            parcialNum: pNum,
            parcialNombre: parcial.nombre || `Parcial ${pNum}`,
            parcialRomano: parcial.romano || 'I',
            fechaInicio: fInicio,
            fechaFin: fFin,
            aspects: aspectsResult,
            avgScore,
            overallRounded: overallMeta.score,
            overallLabel: overallMeta.label,
            overallShort: overallMeta.short,
            overallColor: overallMeta.color,
            overallBg: overallMeta.bg,
            overallBorder: overallMeta.border,
            metrics: {
                totalAsistDays,
                presentes,
                tardanzas,
                injustificadas,
                excusas,
                puntualidadAsistPct: puntualidadAsistPct !== null ? Math.round(puntualidadAsistPct) : null,
                totalActs: activeActs.length,
                deliveredCount,
                taskCompletionPct: taskCompletionPct !== null ? Math.round(taskCompletionPct) : null,
                avgAcademicPct: avgAcademicPct !== null ? Math.round(avgAcademicPct) : null,
                avgTrabajosPct: avgTrabajosPct !== null ? Math.round(avgTrabajosPct) : null,
                extraPoints,
                hasTeamRole,
                totalConductRecords: conductRecords.length
            }
        };
    },

    // Icono oficial de Mazo de Juez (SVG de contorno sin relleno)
    getJudgeGavelImg(size = 20, color = '#f59e0b') {
        return `<svg viewBox="8 5 104 75" width="${size}" height="${size}" fill="none" style="width:${size}px; height:${size}px; vertical-align:middle; display:inline-block; flex-shrink:0; overflow:visible;">
            <path d="M 16 75 L 68 75 C 68 67, 63 63, 56 63 L 28 63 C 21 63, 16 67, 16 75 Z" fill="none" stroke="${color}" stroke-width="5.5" stroke-linejoin="round"/>
            <rect x="23" y="57.5" width="38" height="5.5" rx="2" fill="none" stroke="${color}" stroke-width="5"/>
            <g transform="translate(46, 36) rotate(24)" stroke="${color}">
                <path d="M 12 -4 L 68 -5.5 C 73 -5.5, 76 -3, 76 0 C 76 3, 73 5.5, 68 5.5 L 12 4" fill="none" stroke-width="5.5" stroke-linejoin="round"/>
                <rect x="-12" y="-17" width="24" height="34" rx="2" fill="none" stroke-width="5.5"/>
                <rect x="-15.5" y="-23" width="31" height="6" rx="3" fill="none" stroke-width="5.5"/>
                <rect x="-15.5" y="17" width="31" height="6" rx="3" fill="none" stroke-width="5.5"/>
            </g>
        </svg>`;
    },

    // Icono formal de Estrella para Conducta Positiva (Vector geométrico limpio y ejecutivo, sin emoji infantil)
    getPositiveIconSvg(size = 16, color = '#16a34a', fill = '#dcfce7') {
        return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="width:${size}px; height:${size}px; vertical-align:middle; display:inline-block; flex-shrink:0;">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="${fill}" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
        </svg>`;
    },

    // Estrella formal sólida para insignias compactas dentro del círculo perfecto
    getFormalStarSvg(size = 10, color = '#15803d') {
        return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="width:${size}px; height:${size}px; vertical-align:middle; display:inline-block; flex-shrink:0;">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="${color}" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>`;
    },

    // Indicador formal geométrico de nivel de severidad (1 = Leve, 2 = Grave, 3 = Muy Grave)
    getSeverityIndicatorSvg(level = 1) {
        const c1 = level >= 1 ? '#dc2626' : '#e2e8f0';
        const c2 = level >= 2 ? '#dc2626' : '#e2e8f0';
        const c3 = level >= 3 ? '#dc2626' : '#e2e8f0';
        const b1 = level >= 1 ? '#991b1b' : '#cbd5e1';
        const b2 = level >= 2 ? '#991b1b' : '#cbd5e1';
        const b3 = level >= 3 ? '#991b1b' : '#cbd5e1';
        return `<svg viewBox="0 0 32 10" width="32" height="10" style="width:32px; height:10px; vertical-align:middle; display:inline-block; flex-shrink:0;">
            <circle cx="5" cy="5" r="4" fill="${c1}" stroke="${b1}" stroke-width="1.2"/>
            <circle cx="16" cy="5" r="4" fill="${c2}" stroke="${b2}" stroke-width="1.2"/>
            <circle cx="27" cy="5" r="4" fill="${c3}" stroke="${b3}" stroke-width="1.2"/>
        </svg>`;
    },

    // Icono oficial combinado: Estrella + Mazo de Juez sin relleno (solo contorno)
    getStarGavelSvg(size = 24) {
        if (window.UI && typeof window.UI.getSaceIconSvg === 'function') {
            return window.UI.getSaceIconSvg('conducta', size);
        }
        return this.getJudgeGavelImg(size, '#f59e0b');
    },

    isConductShownInTable() {
        try {
            const v = localStorage.getItem('conducta_mostrar_en_tabla');
            return v !== '0'; // Por defecto ON
        } catch (e) {
            return true;
        }
    },

    toggleConductInTable(checked) {
        if (typeof checked !== 'boolean') {
            checked = !this.isConductShownInTable();
        }
        try {
            localStorage.setItem('conducta_mostrar_en_tabla', checked ? '1' : '0');
        } catch (e) {}

        // Actualizar visualmente el interruptor naranja en el DOM de inmediato
        const chk = document.getElementById('conducta-table-toggle');
        const track = document.getElementById('conducta-toggle-track');
        const thumb = document.getElementById('conducta-toggle-thumb');
        if (chk) chk.checked = checked;
        if (track) track.style.background = checked ? '#10b981' : '#cbd5e1';
        if (thumb) thumb.style.left = checked ? '22px' : '3px';

        // Si el Cuadro Controlador está abierto en el DOM, mostrar u ocultar el botón y contadores junto a cada nombre
        const btns = document.querySelectorAll('.cuadro-conducta-row-btn');
        btns.forEach(btn => {
            btn.style.display = checked ? 'inline-flex' : 'none';
            const sid = btn.getAttribute('data-student-id');
            if (checked && sid && Views.Conducta) {
                btn.innerHTML = Views.Conducta.getStudentConductBadgeHtml(sid);
            }
        });

        if (typeof UI !== 'undefined' && UI.toast) {
            UI.toast(checked ? 'Conducta visible en la tabla de notas' : 'Conducta oculta en la tabla de notas (Modo Proyector)', 'info');
        } else if (typeof Utils !== 'undefined' && Utils.showToast) {
            Utils.showToast(checked ? 'Visible en tabla de notas' : 'Oculto en tabla de notas (Modo Proyector)', 'info');
        }
    },

    // Helper: Obtener curso seguro
    _getCourse(courseId) {
        if (courseId) {
            const list = (typeof Store !== 'undefined' && Store.get) ? (Store.get('cursos') || []) : [];
            const found = list.find(x => String(x.id) === String(courseId));
            if (found) return found;
        }
        if (typeof Store !== 'undefined' && Store.getActiveCourse) {
            const active = Store.getActiveCourse();
            if (active) return active;
        }
        if (typeof Store !== 'undefined' && Store.get) {
            const list = Store.get('cursos') || [];
            if (list.length > 0) return list[0];
        }
        return null;
    },

    // Helper: Título descriptivo del curso
    _getCourseTitle(course) {
        if (!course) return 'Curso';
        const asig = course.asignatura || course.nombre || course.name || 'Curso';
        const extra = [course.grado ? `${course.grado}°` : '', course.seccion ? `Sec. ${course.seccion}` : ''].filter(Boolean).join(' ');
        return extra ? `${asig} (${extra})` : asig;
    },

    // Helper: Obtener estudiantes matriculados en el curso
    _getCourseStudents(course) {
        if (!course) course = this._getCourse();
        if (!course) return [];
        let list = [];
        if (typeof Store !== 'undefined' && Store.getStudentsByCourse) {
            try {
                list = Store.getStudentsByCourse(course.id) || [];
            } catch (e) {
                list = [];
            }
        }
        if (!list || list.length === 0) {
            const matriculas = (typeof Store !== 'undefined' && Store.get) ? (Store.get('matriculas') || Store.get('enrollments') || []) : [];
            const enrolledIds = new Set(matriculas.filter(m => String(m.cursoId) === String(course.id)).map(m => String(m.estudianteId)));
            if (course.alumnos && Array.isArray(course.alumnos)) {
                course.alumnos.forEach(id => enrolledIds.add(String(id)));
            }
            const all = (typeof Store !== 'undefined' && Store.get) ? (Store.get('estudiantes') || Store.get('bancoEstudiantes') || []) : [];
            if (enrolledIds.size > 0) {
                list = all.filter(e => enrolledIds.has(String(e.id)));
            } else {
                list = all.filter(e => String(e.courseId) === String(course.id) || (e.cursos && e.cursos.map(String).includes(String(course.id))));
                if (list.length === 0 && all.length > 0) {
                    list = all;
                }
            }
        }
        return (list || []).filter(Boolean)
            .sort((a, b) => {
                const gA = a.genero || 'Z';
                const gB = b.genero || 'Z';
                if (gA !== gB) return gA.localeCompare(gB);
                return (a.nombreCompleto || '').localeCompare(b.nombreCompleto || '');
            });
    },

    // Helper: Obtener estudiante por ID
    _getStudent(studentId) {
        if (!studentId) return null;
        if (typeof Store !== 'undefined' && Store.get) {
            const all = Store.get('estudiantes') || [];
            const found = all.find(e => String(e.id) === String(studentId));
            if (found) return found;
        }
        const course = this._getCourse();
        if (course) {
            const list = this._getCourseStudents(course);
            const found = list.find(s => String(s.id) === String(studentId));
            if (found) return found;
        }
        return null;
    },

    // Genera el badge circular perfecto para cada fila de estudiante en la tabla de notas
    getStudentConductBadgeHtml(studentId, courseId) {
        if (!courseId) {
            const c = this._getCourse();
            courseId = c ? c.id : null;
        }
        const showCounters = this.isConductShownInTable();
        const neutralCircleStyle = 'width:26px; height:26px; min-width:26px; min-height:26px; max-width:26px; max-height:26px; aspect-ratio:1/1; border-radius:50%; background:#f8fafc; border:1px solid #cbd5e1; display:inline-flex; align-items:center; justify-content:center; padding:0; box-sizing:border-box; transition:all 0.15s ease;';

        if (!showCounters) {
            return `<span title="Registrar Conducta" style="${neutralCircleStyle}">${this.getJudgeGavelImg(15)}</span>`;
        }

        const summary = Store.getConductSummary(courseId, studentId);
        if (summary.total === 0) {
            return `<span title="Sin anotaciones de conducta (Toca para registrar)" style="${neutralCircleStyle}">${this.getJudgeGavelImg(15)}</span>`;
        }

        let badges = '';
        if (summary.positivasCount > 0) {
            badges += `<span style="width:26px; height:26px; min-width:26px; min-height:26px; max-width:26px; max-height:26px; aspect-ratio:1/1; border-radius:50%; background:#dcfce7; color:#15803d; border:1.5px solid #22c55e; padding:0; font-size:9px; font-weight:800; letter-spacing:-0.4px; line-height:1; display:inline-flex; align-items:center; justify-content:center; gap:1px; box-sizing:border-box; box-shadow:0 1px 2px rgba(22,163,74,0.14);" title="${summary.positivasCount} conducta(s) positiva(s)">${this.getFormalStarSvg(8, '#15803d')}<span>+${summary.positivasCount}</span></span>`;
        }
        if (summary.incidenciasCount > 0) {
            badges += `<span style="width:26px; height:26px; min-width:26px; min-height:26px; max-width:26px; max-height:26px; aspect-ratio:1/1; border-radius:50%; background:#fee2e2; color:#b91c1c; border:1.5px solid #ef4444; padding:0; font-size:9.5px; font-weight:800; letter-spacing:-0.3px; line-height:1; display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; box-shadow:0 1px 2px rgba(220,38,38,0.14);" title="${summary.incidenciasCount} incidencia(s) disciplinaria(s)">-${summary.incidenciasCount}</span>`;
        }

        return `<div style="display:inline-flex; align-items:center; gap:3px;">${badges}</div>`;
    },

    // =========================================================================
    // VISTA PRINCIPAL: Renderizado de página completa (Ruta /conducta)
    // =========================================================================
    render(courseId) {
        // Forzar en el DOM que #content ocupe el 100% real de extremo a extremo sin márgenes laterales ni límites
        setTimeout(() => {
            const cont = document.getElementById('content');
            if (cont) {
                cont.style.setProperty('max-width', '100%', 'important');
                cont.style.setProperty('width', '100%', 'important');
                cont.style.setProperty('margin', '0', 'important');
                cont.style.setProperty('padding', '8px 10px', 'important');
                cont.style.setProperty('box-sizing', 'border-box', 'important');
            }
        }, 0);

        const c = this._getCourse(courseId);
        if (!c) {
            return `
            <div class="card" style="max-width:600px; margin:40px auto; text-align:center; padding:32px 20px;">
                <div style="margin-bottom:14px; display:flex; align-items:center; justify-content:center; gap:10px;">
                    ${this.getPositiveIconSvg(34)}
                    ${this.getJudgeGavelImg(38)}
                </div>
                <h3 style="font-size:20px; font-weight:800; margin-bottom:8px;">Conducta</h3>
                <p style="color:var(--text-muted); font-size:13px; margin-bottom:20px;">Selecciona un curso activo para registrar méritos e incidencias de tus alumnos.</p>
                <button class="btn btn-primary" onclick="window.openCourseSelector()" style="margin:0 auto;">Seleccionar Curso</button>
            </div>`;
        }

        return this._getGridHtml(c, false);
    },

    onMount() {
        const cont = document.getElementById('content');
        if (cont) {
            cont.style.setProperty('max-width', '100%', 'important');
            cont.style.setProperty('width', '100%', 'important');
            cont.style.setProperty('margin', '0', 'important');
            cont.style.setProperty('padding', '8px 10px', 'important');
            cont.style.setProperty('box-sizing', 'border-box', 'important');
        }
    },

    // =========================================================================
    // MODAL 1: Selector de Alumnos / Vista General (Imagen 4)
    // =========================================================================
    openGridModal(courseId) {
        const c = this._getCourse(courseId);
        if (!c) {
            UI.toast('Selecciona un curso primero', 'warning');
            return;
        }
        this._multiSelectMode = false;
        this._selectedStudentIds.clear();

        const content = this._getGridHtml(c, true);
        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    _getGridHtml(course, isModal = false) {
        if (!course) course = this._getCourse();
        const students = this._getCourseStudents(course);
        const courseTitle = this._getCourseTitle(course);
        const showInTable = this.isConductShownInTable();
        const activeParcial = this._getActiveParcialObj(course ? course.id : null);
        const pNum = activeParcial.numero || 1;

        return `
        <style>
            #content:has(.conducta-grid-container),
            .gdhn-content:has(.conducta-grid-container) {
                padding: 8px 10px !important;
                max-width: 100% !important;
                width: 100% !important;
                margin: 0 !important;
                box-sizing: border-box !important;
            }
            .conducta-grid-container,
            .conducta-grid-container > div {
                width: 100% !important;
                max-width: 100% !important;
                margin-left: 0 !important;
                margin-right: 0 !important;
                box-sizing: border-box !important;
            }
            #conducta-students-grid {
                display: grid !important;
                grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)) !important;
                gap: 12px !important;
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
                box-sizing: border-box !important;
            }
            .cond-mob-dock-wrap { display: none; }
            @media (max-width: 640px) {
                .conducta-grid-container { padding: 2px 2px 84px !important; }
                .cond-hdr-card {
                    border: 1.5px solid #cbd5e1 !important;
                    border-left: 1.5px solid #cbd5e1 !important;
                    border-radius: 14px !important;
                    padding: 10px 12px !important;
                    margin-bottom: 8px !important;
                    gap: 8px !important;
                }
                .cond-hdr-top { width: 100%; display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 8px !important; }
                .cond-badge-pill, .cond-course-dup, .cond-desktop-actions, .cond-toggle-sub, .cond-desktop-sub-actions, .cond-hint-long { display: none !important; }
                .cond-hdr-title { font-size: 14.5px !important; gap: 7px !important; }
                .cond-mob-parcial-sel {
                    display: inline-block !important;
                    height: 34px;
                    padding: 0 8px;
                    border-radius: 9px;
                    border: 1.5px solid #cbd5e1;
                    background: #f8fafc;
                    color: #0f172a;
                    font-size: 12px;
                    font-weight: 800;
                    flex-shrink: 0;
                }
                .cond-mob-dock-wrap {
                    display: grid !important;
                    grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
                    gap: 6px !important;
                    width: 100% !important;
                }
                .cond-mob-dock-wrap .a360-icon-btn {
                    width: 100% !important;
                    min-width: 0 !important;
                    height: auto !important;
                    min-height: 44px !important;
                    padding: 4px 2px !important;
                }
                .cond-toggle-card {
                    border: 1.5px solid #cbd5e1 !important;
                    border-radius: 12px !important;
                    padding: 8px 12px !important;
                    margin-bottom: 8px !important;
                    gap: 8px !important;
                }
                .cond-toggle-inner { min-width: 0 !important; gap: 10px !important; }
                .cond-toggle-title { font-size: 12px !important; }
                .cond-scale-bar { margin-bottom: 8px !important; padding: 0 2px !important; justify-content: center !important; }
                .cond-scale-txt { font-size: 10.5px !important; text-align: center; }
                #conducta-students-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                    gap: 8px !important;
                }
                .conducta-student-card {
                    padding: 12px 8px 10px !important;
                    border-radius: 13px !important;
                    border: 1.5px solid #e2e8f0 !important;
                }
            }
            @media (min-width: 641px) {
                .cond-mob-parcial-sel { display: none !important; }
            }
        </style>
        <div class="conducta-grid-container" data-fullscreen="${isModal ? 'true' : 'false'}" style="padding:${isModal ? '12px 14px 80px' : '4px 4px 24px'}; width:100% !important; max-width:100% !important; margin:0 !important; box-sizing:border-box !important; min-height:${isModal ? '100vh' : 'auto'}; background:${isModal ? '#f8fafc' : 'transparent'};">
            <!-- Barra Compacta de Controles (Sin título duplicado: el título oficial vive en la barra superior) -->
            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:10px 12px; margin-bottom:10px; box-shadow:0 2px 8px rgba(15,23,42,0.03); display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; width:100%; box-sizing:border-box;">
                <div style="display:flex; align-items:center; gap:8px;">
                    ${isModal ? `<button type="button" onclick="UI.closeModal()" title="Cerrar modal (Esc)" class="modal-close" style="position:static;">✕</button>` : ''}
                    <select onchange="Views.Conducta.changeParcialFilter(this.value, ${isModal})" aria-label="Seleccionar parcial" style="height:36px; background:#f8fafc; color:#0f172a; border:1px solid #cbd5e1; font-weight:800; font-size:12px; border-radius:10px; padding:0 10px; cursor:pointer; outline:none;">
                        <option value="1" ${pNum === 1 ? 'selected' : ''}>I Parcial</option>
                        <option value="2" ${pNum === 2 ? 'selected' : ''}>II Parcial</option>
                        <option value="3" ${pNum === 3 ? 'selected' : ''}>III Parcial</option>
                        <option value="4" ${pNum === 4 ? 'selected' : ''}>IV Parcial</option>
                    </select>
                </div>
                <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                    <button type="button" onclick="Views.Conducta.openSacePersonalityReportModal('${course ? course.id : ''}', ${pNum})" style="height:36px; background:#f5f3ff; color:#6d28d9; border:1px solid #ddd6fe; font-weight:800; font-size:11.5px; border-radius:10px; padding:0 11px; display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                        <i data-lucide="file-spreadsheet" style="width:14px; height:14px; color:#7c3aed;"></i>
                        <span>Personalidad</span>
                    </button>
                    <button type="button" onclick="${isModal ? 'UI.closeModal();' : ''} Views.Reportes.openReportShortcut('reporte_conducta', 'conducta');" style="height:36px; background:#fffbeb; color:#b45309; border:1px solid #fde68a; font-weight:800; font-size:11.5px; border-radius:10px; padding:0 11px; display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                        <i data-lucide="award" style="width:14px; height:14px; color:#d97706;"></i>
                        <span>Reporte</span>
                    </button>
                </div>
            </div>

            <!-- Pestañas principales limpias del módulo (independientes de Asistencia): Registro | Alertas | Historial | Base Legal -->
            ${(() => {
                const activeCases = this._getActiveConductAlertCases(course, students, pNum);
                const alertCnt = activeCases.length;
                const allRecsCourse = (typeof Store.getConductRecords === 'function' && course) ? Store.getConductRecords(course.id) : [];
                const histCnt = allRecsCourse.length + this._getConductConvocatorias(course ? course.id : null).length + this._getConductActas(course ? course.id : null).length;
                const curTab = ['registro', 'alertas', 'historial', 'legal'].includes(this._viewTab) ? this._viewTab : 'registro';
                const navTabs = [
                    { id: 'registro', label: 'Registro' },
                    { id: 'alertas', label: alertCnt > 0 ? `Alertas (${alertCnt})` : 'Alertas' },
                    { id: 'historial', label: histCnt > 0 ? `Historial (${histCnt})` : 'Historial' },
                    { id: 'legal', label: 'Base Legal' }
                ];
                return `
                <div class="a360-hscroll-clean" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:4px; margin-bottom:10px; display:flex; align-items:center; gap:4px; width:100%; box-sizing:border-box; overflow-x:auto; -webkit-overflow-scrolling:touch;">
                    ${navTabs.map(t => {
                        const isAct = curTab === t.id;
                        return `<button type="button" onclick="Views.Conducta._setViewTab('${t.id}', ${isModal})" style="height:36px; padding:0 12px; flex:1 0 auto; white-space:nowrap; border:none; border-radius:9px; font-size:12px; font-weight:${isAct ? '800' : '700'}; cursor:pointer; background:${isAct ? '#0b4fa3' : 'transparent'}; color:${isAct ? '#ffffff' : '#475569'};">${t.label}</button>`;
                    }).join('')}
                </div>`;
            })()}

            ${this._viewTab === 'legal'
                ? (window.BibliotecaLegalHN ? BibliotecaLegalHN.render('conducta') : '')
                : (this._viewTab === 'alertas'
                    ? this._renderConductAlertsView(course, students, pNum, isModal)
                    : (this._viewTab === 'historial'
                        ? this._renderConductHistorialView(course, students, pNum, isModal)
                        : this._renderInlineWorkspace(course, students, pNum, showInTable)))}
        </div>
        `;
    },

    _setViewTab(tab, isModal = false) {
        this._viewTab = ['registro', 'alertas', 'historial', 'legal'].includes(tab) ? tab : 'registro';
        const c = this._getCourse();
        if (isModal && c) {
            this.openGridModal(c.id);
        } else {
            const cont = document.getElementById('content');
            if (cont && c) {
                cont.innerHTML = this._getGridHtml(c, false);
                if (window.lucide) window.lucide.createIcons();
            }
        }
    },

    _setHistorialSubTab(sub, isModal = false) {
        this._historialSubTab = ['anotaciones', 'convocatorias', 'actas'].includes(sub) ? sub : 'anotaciones';
        this._setViewTab('historial', isModal);
    },

    _renderConductAlertsView(course, students, pNum, isModal = false) {
        if (!course) return '';
        const cases = this._getActiveConductAlertCases(course, students, pNum);
        const courseConvs = this._getConductConvocatorias(course.id);
        const courseActas = this._getConductActas(course.id);

        if (!cases.length) {
            return `
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:32px 18px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px;">
                    <div style="width:52px; height:52px; border-radius:50%; background:#ecfdf5; color:#059669; display:flex; align-items:center; justify-content:center;">
                        <i data-lucide="shield-check" style="width:24px; height:24px;"></i>
                    </div>
                    <div style="font-size:14.5px; font-weight:800; color:#0f172a;">Sin alertas disciplinarias activas</div>
                    <div style="font-size:12px; color:#64748b; max-width:300px; line-height:1.45;">Las faltas leves son llamados de atención (<strong>3 leves = 1 grave</strong> y <strong>3 graves = 1 muy grave</strong>). Aquí aparecen las faltas Graves y Muy Graves pendientes de Convocatoria y Acta.</div>
                </div>
            `;
        }

        const stepRowStyle = 'display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:9px; background:#f8fafc; border:1px solid #e2e8f0;';
        const miniBtn = (bg, fg, border = 'none') => `height:28px; padding:0 10px; border-radius:7px; border:${border}; background:${bg}; color:${fg}; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;`;

        return cases.map(item => {
            const s = item.student;
            if (!s) return '';
            const isMG = item.severity === 'muy_grave';
            const badgeColor = isMG ? '#dc2626' : '#d97706';
            const badgeBg = isMG ? '#fef2f2' : '#fffbeb';
            const badgeTxt = isMG ? 'Falta Muy Grave' : 'Falta Grave';
            const stConvs = courseConvs.filter(cv => String(cv.estudianteId) === String(s.id));
            const lastConv = stConvs.length ? stConvs[stConvs.length - 1] : null;
            const stActas = courseActas.filter(ac => String(ac.estudianteId) === String(s.id));
            const lastActa = stActas.length ? stActas[stActas.length - 1] : null;
            const faultsHtml = item.faults.slice(0, 3).map(f => `
                <div style="font-size:11.5px; color:#334155; display:flex; align-items:center; justify-content:space-between; gap:6px;">
                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">• <strong>${f.nombre}</strong>${f.comentario ? ` (${f.comentario})` : ''}</span>
                    <span style="font-size:10.5px; color:#64748b; font-weight:700; white-space:nowrap; flex-shrink:0;">${this._fmtHNDate(f.fecha)}</span>
                </div>
            `).join('');

            return `
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-left:4px solid ${badgeColor}; border-radius:12px; padding:12px 13px; margin-bottom:10px; display:flex; flex-direction:column; gap:9px; box-shadow:0 1px 4px rgba(15,23,42,0.03);">
                    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:13.5px; font-weight:800; color:#0f172a; line-height:1.25;">${s.nombreCompleto}</div>
                            <div style="font-size:11px; color:#64748b; margin-top:2px;">${item.faults.length} ${item.faults.length === 1 ? 'falta disciplinaria' : 'faltas disciplinarias'} · Acuerdo 0766-SE-2019</div>
                        </div>
                        <span style="font-size:10px; font-weight:800; padding:2px 8px; border-radius:6px; background:${badgeBg}; color:${badgeColor}; border:1px solid ${badgeColor}33; white-space:nowrap; flex-shrink:0;">${badgeTxt}</span>
                    </div>

                    <div style="background:#f8fafc; border:1px solid #f1f5f9; border-radius:8px; padding:7px 9px; display:flex; flex-direction:column; gap:4px;">
                        ${item.escalation && item.escalation.escalationNotes && item.escalation.escalationNotes.length ? `
                            <div style="font-size:10.5px; font-weight:800; color:${badgeColor}; background:${badgeBg}; border:1px solid ${badgeColor}30; border-radius:6px; padding:4px 7px; margin-bottom:2px;">
                                Escalado automático: ${item.escalation.escalationNotes.join(' · ')}
                            </div>
                        ` : ''}
                        ${faultsHtml}
                    </div>

                    <div style="display:flex; flex-direction:column; gap:6px;">
                        <!-- Paso 1: Convocatoria Disciplinaria -->
                        <div style="${stepRowStyle}">
                            <div style="min-width:0; flex:1;">
                                <div style="font-size:12px; font-weight:700; color:${lastConv ? '#15803d' : '#334155'};">${lastConv ? '✓' : '1.'} Convocatoria al encargado(a)${stConvs.length ? ` (${stConvs.length})` : ''}</div>
                                ${lastConv ? `<div style="font-size:10.5px; color:#475569; font-weight:600; margin-top:2px;">${this._fmtHNDate(lastConv.fecha)} · <span style="color:#0b4fa3;">${lastConv.nomenclatura || ''}</span></div>` : ''}
                            </div>
                            <div style="display:inline-flex; gap:5px; flex-shrink:0;">
                                ${lastConv ? `<button type="button" onclick="Views.Conducta.reopenConductConvocatoria('${lastConv.id}')" style="${miniBtn('#ffffff', '#0b4fa3', '1px solid #bfdbfe')}">Ver PDF</button>` : ''}
                                <button type="button" onclick="Views.Conducta.openConductConvocatoriaModal('${s.id}', ${isModal})" style="${miniBtn(isMG && !lastConv ? '#dc2626' : '#0b4fa3', '#ffffff')}">${lastConv ? '+ Otra' : 'Convocar'}</button>
                            </div>
                        </div>

                        <!-- Paso 2: Acta Disciplinaria / Comparecencia -->
                        <div style="${stepRowStyle}">
                            <div style="min-width:0; flex:1;">
                                <div style="font-size:12px; font-weight:700; color:${lastActa ? '#15803d' : '#334155'};">${lastActa ? '✓' : '2.'} Acta de comparecencia y compromiso</div>
                                <div style="font-size:10px; color:${lastActa && lastActa.soporte ? '#15803d' : '#64748b'}; font-weight:600; margin-top:1px;">${lastActa && !lastActa.soporte ? 'Falta subir foto del acta firmada' : 'Al subir el acta firmada la alerta pasa al Historial'}</div>
                            </div>
                            <div style="display:inline-flex; gap:5px; flex-shrink:0;">
                                <button type="button" onclick="Views.Conducta.openGenerateConductActaModal('${s.id}', ${isModal})" style="${miniBtn('#ffffff', '#0b4fa3', '1px solid #bfdbfe')}">Generar Acta</button>
                                <button type="button" onclick="Views.Conducta.openConductActaModal('${s.id}', ${isModal})" style="${miniBtn('#059669', '#ffffff')}">Subir acta</button>
                            </div>
                        </div>
                    </div>

                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding-top:2px;">
                        <button type="button" onclick="Views.Conducta._setViewTab('legal', ${isModal})" style="height:27px; padding:0 10px; border-radius:999px; border:1px solid #e2e8f0; background:#f8fafc; color:#475569; font-size:10.5px; font-weight:700; display:inline-flex; align-items:center; gap:5px; cursor:pointer;">
                            <i data-lucide="scale" style="width:12px; height:12px; color:#0b4fa3;"></i>
                            <span>Base legal 0766</span>
                        </button>
                        <button type="button" onclick="Views.Conducta.sendConductWhatsApp('${s.id}')" style="height:27px; padding:0 10px; border-radius:7px; border:1px solid #bbf7d0; background:#f0fdf4; color:#15803d; font-size:10.5px; font-weight:800; cursor:pointer;">WhatsApp</button>
                    </div>
                </div>
            `;
        }).join('');
    },

    _renderConductHistorialView(course, students, pNum, isModal = false) {
        if (!course) return '';
        const stMap = new Map((students || []).map(s => [String(s.id), s]));
        const allRecs = ((typeof Store.getConductRecords === 'function') ? Store.getConductRecords(course.id) : [])
            .slice()
            .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
        const convs = this._getConductConvocatorias(course.id)
            .slice()
            .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
        const actas = this._getConductActas(course.id)
            .slice()
            .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));

        const activeSub = ['anotaciones', 'convocatorias', 'actas'].includes(this._historialSubTab) ? this._historialSubTab : 'anotaciones';
        const subBtns = [
            { id: 'anotaciones', label: 'Anotaciones', count: allRecs.length },
            { id: 'convocatorias', label: 'Convocatorias', count: convs.length },
            { id: 'actas', label: 'Actas', count: actas.length }
        ];
        const subBarHtml = `
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:12px;">
                ${subBtns.map(b => {
                    const isAct = activeSub === b.id;
                    return `<button type="button" onclick="Views.Conducta._setHistorialSubTab('${b.id}', ${isModal})"
                        style="height:36px; border-radius:10px; font-size:11.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px; white-space:nowrap; background:${isAct ? '#0b4fa3' : '#ffffff'}; color:${isAct ? '#ffffff' : '#0f172a'}; border:1.5px solid ${isAct ? '#0b4fa3' : '#cbd5e1'};">
                        <span>${b.label}</span>
                        <span style="font-size:10px; font-weight:800; padding:1px 6px; border-radius:999px; background:${isAct ? 'rgba(255,255,255,0.22)' : '#e2e8f0'}; color:${isAct ? '#ffffff' : '#334155'};">${b.count}</span>
                    </button>`;
                }).join('')}
            </div>
        `;

        const emptyBox = (title, desc) => `
            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:30px 18px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px;">
                <div style="width:48px; height:48px; border-radius:50%; background:#f1f5f9; color:#64748b; display:flex; align-items:center; justify-content:center;">
                    <i data-lucide="history" style="width:22px; height:22px;"></i>
                </div>
                <div style="font-size:14px; font-weight:800; color:#0f172a;">${title}</div>
                <div style="font-size:12px; color:#64748b; max-width:290px; line-height:1.45;">${desc}</div>
            </div>
        `;

        if (activeSub === 'anotaciones') {
            if (!allRecs.length) {
                return subBarHtml + emptyBox('El historial está vacío', 'Aquí aparecerán los méritos y llamados de atención registrados en este curso.');
            }
            const cards = allRecs.map(r => {
                const st = stMap.get(String(r.estudianteId)) || this._getStudent(r.estudianteId);
                const isPos = r.tipo === 'positiva';
                const tagLbl = isPos ? 'Mérito' : (r.tipo === 'leve' ? 'Llamado de atención' : (r.tipo === 'grave' ? 'Falta Grave' : 'Falta Muy Grave'));
                const tagBg = isPos ? '#dcfce7' : (r.tipo === 'leve' ? '#fef9c3' : (r.tipo === 'grave' ? '#ffedd5' : '#fee2e2'));
                const tagFg = isPos ? '#15803d' : (r.tipo === 'leve' ? '#a16207' : (r.tipo === 'grave' ? '#c2410c' : '#b91c1c'));
                return `
                    <div style="padding:11px 14px; border-bottom:1px solid #e2e8f0; display:flex; align-items:flex-start; justify-content:space-between; gap:10px;">
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:13px; font-weight:800; color:#0f172a; line-height:1.25;">${st ? st.nombreCompleto : 'Estudiante'}</div>
                            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:5px; margin-top:3px;">
                                <span style="font-size:10px; font-weight:800; padding:1px 7px; border-radius:999px; background:${tagBg}; color:${tagFg}; white-space:nowrap;">${tagLbl}</span>
                                <span style="font-size:11.5px; font-weight:700; color:#334155;">${r.nombre || 'Conducta'}</span>
                            </div>
                            <div style="font-size:10.5px; color:#64748b; margin-top:3px;">${this._fmtHNDate(r.fecha)}${r.hora ? ` · ${r.hora}` : ''}${r.comentario ? ` · ${r.comentario}` : ''}</div>
                        </div>
                        <button type="button" onclick="Views.Conducta._deleteRecord('${r.id}', '${r.estudianteId}')" title="Eliminar anotación" style="height:28px; padding:0 8px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#dc2626; font-size:11px; font-weight:700; cursor:pointer; flex-shrink:0;">Eliminar</button>
                    </div>
                `;
            }).join('');
            return subBarHtml + `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden;">${cards}</div>`;
        }

        if (activeSub === 'convocatorias') {
            if (!convs.length) {
                return subBarHtml + emptyBox('El historial está vacío', 'Las convocatorias disciplinarias generadas desde <strong>Alertas</strong> aparecerán archivadas aquí para consulta.');
            }
            const convCards = convs.map(cv => `
                <div style="padding:12px 14px; border-bottom:1px solid #e2e8f0; display:flex; flex-direction:column; gap:6px;">
                    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:13px; font-weight:800; color:#0f172a;">${cv.estudianteNombre || 'Estudiante'}</div>
                            <div style="font-size:11.5px; color:#475569; margin-top:2px;">Convocatoria ${cv.llamadoNumero || 1}${cv.fecha ? ' · ' + this._fmtHNDate(cv.fecha) : ''}</div>
                            ${cv.nomenclatura ? `<div style="font-size:10px; color:#0b4fa3; font-weight:700; margin-top:2px; word-break:break-word;">${cv.nomenclatura}</div>` : ''}
                        </div>
                        <span style="font-size:10px; font-weight:800; padding:2px 8px; border-radius:6px; background:#eff6ff; color:#0b4fa3; flex-shrink:0;">Convocatoria</span>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        <button type="button" onclick="Views.Conducta.reopenConductConvocatoria('${cv.id}')" style="height:28px; padding:0 10px; border-radius:7px; border:none; background:#0b4fa3; color:#ffffff; font-size:11px; font-weight:800; cursor:pointer;">Ver PDF</button>
                        <button type="button" onclick="Views.Conducta.deleteConductConvocatoria('${cv.id}', ${isModal})" style="height:28px; padding:0 9px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#dc2626; font-size:11px; font-weight:700; cursor:pointer;">Eliminar</button>
                    </div>
                </div>
            `).join('');
            return subBarHtml + `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden;">${convCards}</div>`;
        }

        // Actas (solo consulta)
        if (!actas.length) {
            return subBarHtml + emptyBox('El historial está vacío', 'Aquí se archivan para consulta las <strong>Actas de Comparecencia y Compromiso</strong> registradas desde <strong>Alertas</strong>.');
        }
        const actaCards = actas.map(ac => `
            <div style="padding:12px 14px; border-bottom:1px solid #e2e8f0; display:flex; flex-direction:column; gap:6px;">
                <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                    <div style="min-width:0; flex:1;">
                        <div style="font-size:13px; font-weight:800; color:#0f172a;">${ac.estudianteNombre || 'Estudiante'}</div>
                        <div style="font-size:11.5px; color:#475569; margin-top:2px;">Acta de Comparecencia · ${this._fmtHNDate(ac.fecha)}</div>
                        ${ac.nomenclatura ? `<div style="font-size:10px; color:#0b4fa3; font-weight:700; margin-top:2px; word-break:break-word;">${ac.nomenclatura}</div>` : ''}
                    </div>
                    <span style="font-size:10px; font-weight:800; padding:2px 8px; border-radius:6px; background:#f5f3ff; color:#6d28d9; flex-shrink:0;">Acta</span>
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                    ${ac.soporte && ac.soporte.dataUrl ? `<button type="button" onclick="Views.Conducta.viewConductActaSupport('${ac.id}')" style="height:28px; padding:0 10px; border-radius:7px; border:1px solid #bbf7d0; background:#f0fdf4; color:#15803d; font-size:11px; font-weight:800; cursor:pointer;">✓ Ver acta firmada</button>` : ''}
                    <button type="button" onclick="Views.Conducta.deleteConductActa('${ac.id}', ${isModal})" style="height:28px; padding:0 9px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#dc2626; font-size:11px; font-weight:700; cursor:pointer;">Eliminar</button>
                </div>
            </div>
        `).join('');
        return subBarHtml + `<div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden;">${actaCards}</div>`;
    },

    _formatGradoCompleto(raw) {
        const s = String(raw || '').trim();
        if (!s) return '';
        const low = s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const map = [
            [/\b(12|12vo|12°|duodecimo)\b/, 'duodécimo grado'],
            [/\b(11|11vo|11°|undecimo|onceavo)\b/, 'undécimo grado'],
            [/\b(10|10mo|10°|decimo)\b/, 'décimo grado'],
            [/\b(9|9no|9°|noveno)\b/, 'noveno grado'],
            [/\b(8|8vo|8°|octavo)\b/, 'octavo grado'],
            [/\b(7|7mo|7°|septimo)\b/, 'séptimo grado'],
            [/\b(6|6to|6°|sexto)\b/, 'sexto grado'],
            [/\b(5|5to|5°|quinto)\b/, 'quinto grado'],
            [/\b(4|4to|4°|cuarto)\b/, 'cuarto grado'],
            [/\b(3|3ro|3er|3°|tercer|tercero)\b/, 'tercer grado'],
            [/\b(2|2do|2°|segundo)\b/, 'segundo grado'],
            [/\b(1|1ro|1er|1°|primer|primero)\b/, 'primer grado']
        ];
        for (const [rx, full] of map) {
            if (rx.test(low)) return full;
        }
        return s.toLowerCase().includes('grado') ? s.toLowerCase() : `${s.toLowerCase()} grado`;
    },

    openConductConvocatoriaModal(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return UI.toast('Estudiante no encontrado', 'warning');
        const todayStr = this._todayLocalStr();
        const sysCfg = (Store.data && Store.data.configCentro) || {};
        const lugarParts = [
            course.aldea || sysCfg.aldea || sysCfg.comunidad || '',
            course.municipio || sysCfg.municipio || '',
            course.departamento || sysCfg.departamento || ''
        ].filter(Boolean);
        const lugarEmisionDefault = String(sysCfg.lugarConvocatoria || lugarParts.join(', ') || 'Honduras').trim();
        const lugarCitaDefault = String(course.centroEducativo || sysCfg.nombreCentro || 'Centro Educativo').trim();
        const gradoCompleto = this._formatGradoCompleto(course.grado || '');

        const body = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Estudiante</label>
                    <div style="padding:9px 11px; border-radius:9px; background:#f8fafc; border:1px solid #e2e8f0; font-size:13px; font-weight:800; color:#0f172a;">${st.nombreCompleto}${gradoCompleto ? ` <span style="font-weight:600; color:#475569;">(${gradoCompleto})</span>` : ''}</div>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                    <div>
                        <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Fecha de reunión</label>
                        <input type="date" id="cond-conv-fecha" value="${todayStr}" style="width:100%; height:38px; border-radius:9px; border:1px solid #cbd5e1; padding:0 10px; font-size:12.5px; font-weight:700; box-sizing:border-box;">
                    </div>
                    <div>
                        <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Hora</label>
                        <input type="time" id="cond-conv-hora" value="08:00" style="width:100%; height:38px; border-radius:9px; border:1px solid #cbd5e1; padding:0 10px; font-size:12.5px; font-weight:700; box-sizing:border-box;">
                    </div>
                </div>
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Lugar de emisión</label>
                    <input type="text" id="cond-conv-lugar-emision" value="${lugarEmisionDefault}" placeholder="Ej. San Carlos, Omoa, Cortés" style="width:100%; height:38px; border-radius:9px; border:1px solid #cbd5e1; padding:0 10px; font-size:12.5px; font-weight:600; box-sizing:border-box;">
                </div>
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Lugar de reunión</label>
                    <input type="text" id="cond-conv-lugar-cita" value="${lugarCitaDefault}" style="width:100%; height:38px; border-radius:9px; border:1px solid #cbd5e1; padding:0 10px; font-size:12.5px; font-weight:600; box-sizing:border-box;">
                </div>
            </div>
        `;
        const footer = `
            <button type="button" onclick="UI.closeModal()" style="height:38px; padding:0 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:12.5px; font-weight:700; cursor:pointer;">Cancelar</button>
            <button type="button" onclick="Views.Conducta.saveConductConvocatoria('${st.id}', ${isModal})" style="height:38px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Generar Convocatoria</button>
        `;
        UI.modal('Generar Convocatoria Oficial', body, footer, { dialog: true, maxWidth: '440px', bodyPadding: '14px' });
    },

    saveConductConvocatoria(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return;
        const fechaCita = document.getElementById('cond-conv-fecha')?.value || this._todayLocalStr();
        const horaCita = document.getElementById('cond-conv-hora')?.value || '08:00';
        const lugarEmision = (document.getElementById('cond-conv-lugar-emision')?.value || '').trim() || 'Honduras';
        const lugarCita = (document.getElementById('cond-conv-lugar-cita')?.value || '').trim() || (course.centroEducativo || 'el centro educativo');

        if (!Store.data.configCentro) Store.data.configCentro = {};
        if (lugarEmision && lugarEmision !== 'Honduras') {
            Store.data.configCentro.lugarConvocatoria = lugarEmision;
        }

        if (!Array.isArray(Store.data.convocatoriasConducta)) Store.data.convocatoriasConducta = [];
        const prevForStudent = Store.data.convocatoriasConducta.filter(x => x && String(x.estudianteId) === String(st.id) && String(x.cursoId) === String(course.id));
        const llamadoNumero = prevForStudent.length + 1;
        const correlativo = Store.data.convocatoriasConducta.length + 1;
        const anio = Number(String(fechaCita).slice(0, 4)) || new Date().getFullYear();
        const codigoCentro = String(course.codigoCentro || Store.data?.configCentro?.codigoCentro || '0000000000').trim() || '0000000000';

        const docente = Store.data?.perfilDocente?.nombre || course.docente || 'Docente Guía';
        const director = course.director || Store.data?.configCentro?.director || 'Director(a)';
        const escuela = course.centroEducativo || 'Centro Educativo';
        const encargado = st.contactoResponsable || st.datosPadre || '';
        const gradoCompleto = this._formatGradoCompleto(course.grado || '');
        const todayIso = this._todayLocalStr();

        const built = (window.Views && Views.Asistencia && typeof Views.Asistencia._buildConvocatoriaDoc === 'function')
            ? Views.Asistencia._buildConvocatoriaDoc({
                fecha: todayIso,
                anio,
                codigoCentro,
                correlativo,
                lugarEmision,
                encargado,
                estudianteNombre: st.nombreCompleto,
                gradoCompleto,
                docente,
                director,
                escuela,
                motivo: 'disciplinario',
                lugarCita,
                fechaCitaIso: fechaCita,
                horaCita
            })
            : null;

        const rec = {
            id: 'cconv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            cursoId: course.id,
            estudianteId: st.id,
            estudianteNombre: st.nombreCompleto,
            gradoCompleto,
            llamadoNumero,
            correlativo,
            codigoCentro,
            anio,
            nomenclatura: built ? built.nomenclatura : `CONVC - ${String(correlativo).padStart(4, '0')} - ${codigoCentro} - ${anio}`,
            fecha: todayIso,
            fechaCitaIso: fechaCita,
            horaCita,
            lugarEmision,
            lugarCita,
            encargado,
            docente,
            director,
            escuela,
            sheetHtml: built ? built.sheetHtml : '',
            shareText: built ? built.shareText : '',
            safeFile: built ? built.safeFile : 'Convocatoria_Conducta.pdf',
            docData: built ? built.docData : null,
            createdAt: new Date().toISOString()
        };
        Store.data.convocatoriasConducta.push(rec);
        Store.save();
        UI.closeModal();
        UI.toast('Convocatoria generada y archivada en Conducta', 'success');
        this.reopenConductConvocatoria(rec.id);
    },

    reopenConductConvocatoria(convId) {
        const list = Array.isArray(Store.data?.convocatoriasConducta) ? Store.data.convocatoriasConducta : [];
        const rec = list.find(x => x && x.id === convId);
        if (!rec) return UI.toast('Convocatoria no encontrada', 'warning');
        if (window.Views && Views.Asistencia && typeof Views.Asistencia._buildConvocatoriaDoc === 'function' && typeof Views.Asistencia._openPrintableDocModal === 'function') {
            const built = Views.Asistencia._buildConvocatoriaDoc({
                fecha: rec.fecha,
                anio: rec.anio,
                codigoCentro: rec.codigoCentro,
                correlativo: rec.correlativo,
                nomenclatura: rec.nomenclatura,
                lugarEmision: rec.lugarEmision || (Store.data?.configCentro?.lugarConvocatoria) || 'Honduras',
                encargado: rec.encargado || '',
                estudianteNombre: rec.estudianteNombre,
                gradoCompleto: rec.gradoCompleto || '',
                docente: rec.docente,
                director: rec.director,
                escuela: rec.escuela,
                motivo: 'disciplinario',
                lugarCita: rec.lugarCita || rec.escuela,
                fechaCitaIso: rec.fechaCitaIso || rec.fecha,
                horaCita: rec.horaCita || rec.hora || ''
            });
            Views.Asistencia._openPrintableDocModal({
                title: `Convocatoria ${built.nomenclatura}`,
                fileName: built.safeFile,
                shareText: built.shareText,
                sheetHtml: built.sheetHtml,
                docData: built.docData
            });
            return;
        }
        const body = `<div id="cond-conv-printable" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; overflow:auto; max-height:66vh;">${rec.sheetHtml || ''}</div>`;
        const footer = `<button type="button" onclick="UI.closeModal()" style="height:36px; padding:0 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:12px; font-weight:700; cursor:pointer;">Cerrar</button>`;
        UI.modal(`Convocatoria · ${rec.estudianteNombre}`, body, footer, { dialog: true, maxWidth: '580px', bodyPadding: '12px' });
    },

    _printHtmlBox(elId, title) {
        const el = document.getElementById(elId);
        if (!el) return;
        const win = window.open('', '_blank');
        if (!win) { window.print(); return; }
        win.document.write(`<html><head><title>${title || 'Documento'}</title></head><body style="margin:0;padding:12px;">${el.innerHTML}</body></html>`);
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch (_) {} }, 250);
    },

    deleteConductConvocatoria(convId, isModal = false) {
        if (!Array.isArray(Store.data?.convocatoriasConducta)) return;
        const doDel = () => {
            const idx = Store.data.convocatoriasConducta.findIndex(x => x && x.id === convId);
            if (idx >= 0) {
                Store.data.convocatoriasConducta.splice(idx, 1);
                Store.save();
                UI.toast('Convocatoria eliminada', 'info');
                this._setViewTab(this._viewTab, isModal);
            }
        };
        if (typeof UI !== 'undefined' && typeof UI.confirm === 'function') {
            UI.confirm('¿Eliminar esta convocatoria?', 'Se quitará del historial de Conducta.', doDel);
        } else { doDel(); }
    },

    _calcStudentAgeText(st) {
        if (!st) return '______';
        if (st.edad && Number(st.edad) > 0) return `${st.edad} años`;
        const fn = String(st.fechaNacimiento || '').trim();
        const m = fn.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return '______';
        const now = new Date();
        let age = now.getFullYear() - Number(m[1]);
        const mo = (now.getMonth() + 1) - Number(m[2]);
        if (mo < 0 || (mo === 0 && now.getDate() < Number(m[3]))) age--;
        return age > 0 && age < 99 ? `${age} años` : '______';
    },

    _formatTime12h(hhmm) {
        const parts = String(hhmm || '').split(':').map(Number);
        if (parts.length < 2 || isNaN(parts[0])) return hhmm || '________';
        const h24 = parts[0];
        const min = String(parts[1] || 0).padStart(2, '0');
        const ampm = h24 >= 12 ? 'p. m.' : 'a. m.';
        const h12 = h24 % 12 === 0 ? 12 : (h24 % 12);
        return `${h12}:${min} ${ampm}`;
    },

    openGenerateConductActaModal(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return UI.toast('Estudiante no encontrado', 'warning');
        const todayStr = this._todayLocalStr();
        const now = new Date();
        const horaIniDefault = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const endDt = new Date(now.getTime() + 30 * 60000);
        const horaFinDefault = `${String(endDt.getHours()).padStart(2, '0')}:${String(endDt.getMinutes()).padStart(2, '0')}`;

        const sysCfg = (Store.data && Store.data.configCentro) || {};
        const lugarParts = [
            course.aldea || sysCfg.aldea || sysCfg.comunidad || '',
            course.municipio || sysCfg.municipio || '',
            course.departamento || sysCfg.departamento || ''
        ].filter(Boolean);
        const lugarDefault = String(sysCfg.lugarConvocatoria || lugarParts.join(', ') || '').trim();
        const gradoCompleto = this._formatGradoCompleto(course.grado || '');
        const pNum = this._getActiveParcialObj(course.id).numero || 1;
        const stFaultsAll = this._getParcialFaultsBySeverity(course.id, pNum).filter(f => String(f.estudianteId) === String(st.id));
        const esc = this._evaluateStudentEscalation(stFaultsAll);
        const situacionDefault = esc.alertFaults.length
            ? `El estudiante registra situaciones de conducta que requieren acompañamiento formativo: ${esc.alertFaults.map(f => `${f.nombre} (${this._fmtHNDate(f.fecha)})`).slice(0, 3).join(', ')}.`
            : 'El estudiante requiere acompañamiento y acuerdos formales para fortalecer la convivencia escolar y el cumplimiento de normas.';

        const compEstDefault = 'Respetar las normas de convivencia escolar dentro y fuera del aula.\nMantener un trato respetuoso hacia docentes y compañeros.\nCumplir puntualmente con sus deberes escolares y orientaciones recibidas.';
        const compFamDefault = 'Dar seguimiento diario al comportamiento y cumplimiento escolar del estudiante.\nReforzar en el hogar los valores de respeto, responsabilidad y disciplina.\nMantener comunicación constante con el docente y acudir a citatorios del centro educativo.';
        const compEscDefault = 'Brindar acompañamiento formativo y orientación oportuna al estudiante.\nDar seguimiento periódico al cumplimiento de los acuerdos establecidos.\nInformar oportunamente a la familia sobre los avances o situaciones relevantes.';

        const areas = ['Aprendizaje', 'Asistencia', 'Convivencia', 'Tareas', 'Otra'];

        const body = `
            <div style="display:flex; flex-direction:column; gap:10px;">
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Estudiante</label>
                    <div style="padding:9px 11px; border-radius:9px; background:#f8fafc; border:1px solid #e2e8f0; font-size:13px; font-weight:800; color:#0f172a;">${st.nombreCompleto}${gradoCompleto ? ` <span style="font-weight:600; color:#475569;">(${gradoCompleto})</span>` : ''}</div>
                </div>
                <div style="display:grid; grid-template-columns:1.2fr 1fr 1fr; gap:6px;">
                    <div>
                        <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">Fecha</label>
                        <input type="date" id="cond-gen-acta-fecha" value="${todayStr}" style="width:100%; height:36px; border-radius:8px; border:1px solid #cbd5e1; padding:0 8px; font-size:12px; font-weight:700; box-sizing:border-box;">
                    </div>
                    <div>
                        <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">Hora inicio</label>
                        <input type="time" id="cond-gen-acta-hora-ini" value="${horaIniDefault}" style="width:100%; height:36px; border-radius:8px; border:1px solid #cbd5e1; padding:0 8px; font-size:12px; font-weight:700; box-sizing:border-box;">
                    </div>
                    <div>
                        <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">Hora cierre</label>
                        <input type="time" id="cond-gen-acta-hora-fin" value="${horaFinDefault}" style="width:100%; height:36px; border-radius:8px; border:1px solid #cbd5e1; padding:0 8px; font-size:12px; font-weight:700; box-sizing:border-box;">
                    </div>
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">Distrito / Lugar</label>
                    <input type="text" id="cond-gen-acta-lugar" value="${lugarDefault}" placeholder="Ej. San Carlos, Omoa, Cortés" style="width:100%; height:36px; border-radius:8px; border:1px solid #cbd5e1; padding:0 10px; font-size:12px; font-weight:600; box-sizing:border-box;">
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Área del acuerdo</label>
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${areas.map(ar => `
                            <label style="display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; font-size:11.5px; font-weight:700; color:#0f172a; cursor:pointer;">
                                <input type="checkbox" class="cond-acta-area-chk" value="${ar}" ${ar === 'Convivencia' ? 'checked' : ''} style="width:14px; height:14px; accent-color:#0b4fa3; margin:0;">
                                <span>${ar}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">Situación que motiva el acuerdo</label>
                    <textarea id="cond-gen-acta-situacion" rows="2" style="width:100%; border-radius:8px; border:1px solid #cbd5e1; padding:7px 9px; font-size:12px; font-family:inherit; box-sizing:border-box;">${situacionDefault}</textarea>
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">El estudiante se compromete a (1 punto por línea)</label>
                    <textarea id="cond-gen-acta-est" rows="3" style="width:100%; border-radius:8px; border:1px solid #cbd5e1; padding:7px 9px; font-size:11.5px; font-family:inherit; box-sizing:border-box;">${compEstDefault}</textarea>
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">La familia se compromete a (1 punto por línea)</label>
                    <textarea id="cond-gen-acta-fam" rows="3" style="width:100%; border-radius:8px; border:1px solid #cbd5e1; padding:7px 9px; font-size:11.5px; font-family:inherit; box-sizing:border-box;">${compFamDefault}</textarea>
                </div>
                <div>
                    <label style="display:block; font-size:10px; font-weight:800; color:#64748b; margin-bottom:3px; text-transform:uppercase;">La escuela se compromete a (1 punto por línea)</label>
                    <textarea id="cond-gen-acta-esc" rows="3" style="width:100%; border-radius:8px; border:1px solid #cbd5e1; padding:7px 9px; font-size:11.5px; font-family:inherit; box-sizing:border-box;">${compEscDefault}</textarea>
                </div>
            </div>
        `;
        const footer = `
            <button type="button" onclick="UI.closeModal()" style="height:38px; padding:0 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:12.5px; font-weight:700; cursor:pointer;">Cancelar</button>
            <button type="button" onclick="Views.Conducta.generateConductActaPdf('${st.id}', ${isModal})" style="height:38px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Ver e Imprimir Acta</button>
        `;
        UI.modal('Acta de Acuerdo y Compromiso', body, footer, { dialog: true, maxWidth: '480px', bodyPadding: '14px' });
    },

    generateConductActaPdf(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return;

        const fecha = document.getElementById('cond-gen-acta-fecha')?.value || this._todayLocalStr();
        const horaIni = this._formatTime12h(document.getElementById('cond-gen-acta-hora-ini')?.value || '08:00');
        const horaFin = this._formatTime12h(document.getElementById('cond-gen-acta-hora-fin')?.value || '08:30');
        const lugar = (document.getElementById('cond-gen-acta-lugar')?.value || '').trim();
        const situacion = (document.getElementById('cond-gen-acta-situacion')?.value || '').trim();
        const toBullets = (txt) => String(txt || '').split(/\r?\n/).map(x => x.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
        const compEst = toBullets(document.getElementById('cond-gen-acta-est')?.value);
        const compFam = toBullets(document.getElementById('cond-gen-acta-fam')?.value);
        const compEsc = toBullets(document.getElementById('cond-gen-acta-esc')?.value);
        const selectedAreas = new Set(Array.from(document.querySelectorAll('.cond-acta-area-chk:checked')).map(cb => cb.value));

        if (!Store.data.configCentro) Store.data.configCentro = {};
        if (lugar) Store.data.configCentro.lugarConvocatoria = lugar;

        const existingActas = this._getConductActas(course.id);
        const actaNum = String(existingActas.length + 1).padStart(3, '0');
        const p = String(fecha || '').split('-').map(Number);
        const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
        const diasSem = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
        const dtObj = p.length === 3 ? new Date(p[0], (p[1] || 1) - 1, p[2] || 1) : new Date();
        const diaNombre = diasSem[dtObj.getDay()] || '';
        const diaNum = String(dtObj.getDate()).padStart(2, '0');
        const mesNombre = meses[dtObj.getMonth()] || '';
        const anio = dtObj.getFullYear();

        const escuela = course.centroEducativo || Store.data?.configCentro?.nombreCentro || 'Centro Educativo';
        const codigoCentro = String(course.codigoCentro || Store.data?.configCentro?.codigoCentro || '____________').trim();
        const distrito = lugar || Store.data?.configCentro?.distrito || '____________';
        const gradoCompleto = this._formatGradoCompleto(course.grado || '');
        const gradoSeccion = [gradoCompleto ? (gradoCompleto.charAt(0).toUpperCase() + gradoCompleto.slice(1)) : '', course.seccion ? `Sección ${course.seccion}` : ''].filter(Boolean).join(', ') || '____________';
        const anioEscolar = String(course.anio || Store.data?.configAcademica?.anioLectivo || anio);

        const edadTxt = this._calcStudentAgeText(st);
        const encargado = st.contactoResponsable || st.datosPadre || '____________________________';
        const telefono = st.telefono || st.telefonoResponsable || st.contactoTelefono || '________________';
        const docente = Store.data?.perfilDocente?.nombre || course.docente || 'Docente Guía';
        const director = course.director || Store.data?.configCentro?.director || 'Director(a)';
        const cargoDocente = (window.Views && Views.Asistencia && typeof Views.Asistencia._inferDocenteCargo === 'function')
            ? Views.Asistencia._inferDocenteCargo(docente)
            : 'Docente Guía';

        const allAreas = ['Aprendizaje', 'Asistencia', 'Convivencia', 'Tareas', 'Otra'];
        const areasHtml = allAreas.map(ar => {
            const checked = selectedAreas.has(ar);
            return `<span style="display:inline-flex; align-items:center; gap:5px; margin-right:12px; font-size:12px;"><span style="display:inline-flex; align-items:center; justify-content:center; width:14px; height:14px; border:1.4px solid #111827; border-radius:2px; font-size:11px; font-weight:900; line-height:1;">${checked ? '✓' : ''}</span><span>${ar}</span></span>`;
        }).join('');

        const renderSection = (title, bulletsHtml) => `
            <div style="margin-top:11px; position:relative;">
                <div style="display:inline-block; background:#ffffff; border:1.4px solid #111827; border-radius:999px; padding:2px 12px; font-size:11.5px; font-weight:800; color:#111827; position:relative; z-index:2; margin-left:10px; margin-bottom:-9px;">${title}</div>
                <div style="border:1.4px solid #111827; border-radius:10px; padding:13px 14px 9px; font-size:12px; line-height:1.48; color:#111827; background:#ffffff;">
                    ${bulletsHtml}
                </div>
            </div>
        `;

        const ulHtml = (arr) => arr.length
            ? `<ul style="margin:0; padding-left:18px;">${arr.map(line => `<li style="margin-bottom:3px;">${line}</li>`).join('')}</ul>`
            : `<div style="min-height:28px;"></div>`;

        const sheetHtml = `
            <div style="font-family:Arial,Helvetica,sans-serif; color:#111827; padding:20px 22px; background:#ffffff; max-width:740px; margin:0 auto; box-sizing:border-box;">
                <!-- Encabezado formal -->
                <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px; border-bottom:2px solid #111827; padding-bottom:8px;">
                    <div style="flex:1;">
                        <h1 style="margin:0; font-size:17px; font-weight:900; letter-spacing:0.03em; text-transform:uppercase; color:#111827;">Acta de Acuerdo y Compromiso</h1>
                    </div>
                    <div style="border:1.5px solid #111827; border-radius:999px; padding:4px 14px; font-size:12px; font-weight:800; white-space:nowrap;">Acta N.° ${actaNum}</div>
                </div>

                <!-- Datos del Centro Educativo -->
                <div style="border:1.4px solid #111827; border-radius:10px; padding:8px 12px; font-size:12px; line-height:1.65; margin-bottom:8px;">
                    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px 14px;">
                        <span><strong>Centro educativo:</strong> <span style="border-bottom:1px solid #374151; padding:0 4px; font-weight:700;">${escuela}</span></span>
                        <span><strong>Código:</strong> <span style="border-bottom:1px solid #374151; padding:0 4px; font-weight:700;">${codigoCentro}</span></span>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px 14px; margin-top:2px;">
                        <span><strong>Lugar / Distrito:</strong> <span style="border-bottom:1px solid #374151; padding:0 4px; font-weight:700;">${distrito}</span></span>
                        <span><strong>Grado y sección:</strong> <span style="border-bottom:1px solid #374151; padding:0 4px; font-weight:700;">${gradoSeccion}</span></span>
                        <span><strong>Año escolar:</strong> <span style="border-bottom:1px solid #374151; padding:0 4px; font-weight:700;">${anioEscolar}</span></span>
                    </div>
                </div>

                <!-- Apertura formal -->
                <div style="border:1.4px solid #111827; border-radius:10px; padding:7px 12px; font-size:12px; line-height:1.5; margin-bottom:10px; text-align:justify;">
                    En el centro educativo arriba indicado, siendo las <strong>${horaIni}</strong> del día <strong>${diaNombre} ${diaNum}</strong> del mes de <strong>${mesNombre}</strong> del año <strong>${anio}</strong>, se reúnen las personas que firman para acordar lo siguiente:
                </div>

                <!-- Datos del estudiante y familia -->
                <div style="font-size:12px; line-height:1.75; margin-bottom:6px; padding:0 2px;">
                    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 16px;">
                        <span><strong>Estudiante:</strong> <span style="border-bottom:1px solid #374151; padding:0 6px; font-weight:700;">${st.nombreCompleto}</span></span>
                        <span><strong>Edad:</strong> <span style="border-bottom:1px solid #374151; padding:0 6px; font-weight:700;">${edadTxt}</span></span>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 16px; margin-top:2px;">
                        <span><strong>Padre, madre o encargado(a):</strong> <span style="border-bottom:1px solid #374151; padding:0 6px; font-weight:700;">${encargado}</span></span>
                        <span><strong>Teléfono:</strong> <span style="border-bottom:1px solid #374151; padding:0 6px; font-weight:700;">${telefono}</span></span>
                    </div>
                    <div style="margin-top:5px; display:flex; align-items:center; flex-wrap:wrap; gap:4px;">
                        <strong style="margin-right:6px;">Área:</strong>
                        ${areasHtml}
                    </div>
                </div>

                <!-- 4 Bloques estructurados -->
                ${renderSection('Situación que motiva el acuerdo', `<div style="text-align:justify;">${situacion || '—'}</div>`)}
                ${renderSection('El estudiante se compromete a', ulHtml(compEst))}
                ${renderSection('La familia se compromete a', ulHtml(compFam))}
                ${renderSection('La escuela se compromete a', ulHtml(compEsc))}

                <!-- Cierre -->
                <div style="border:1.4px solid #111827; border-radius:10px; padding:7px 12px; font-size:12px; margin-top:12px; text-align:center;">
                    Leída y aprobada la presente acta, se firma en conformidad siendo las <strong>${horaFin}</strong>.
                </div>

                <!-- Firmas limpias en 3 columnas (sin centro educativo) -->
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; margin-top:42px; text-align:center; font-size:11.5px; line-height:1.35;">
                    <div>
                        <div style="border-top:1.2px solid #111827; padding-top:5px; font-weight:700;">${docente}</div>
                        <div style="color:#374151;">${cargoDocente}</div>
                    </div>
                    <div>
                        <div style="border-top:1.2px solid #111827; padding-top:5px; font-weight:700;">${encargado}</div>
                        <div style="color:#374151;">Padre, madre o encargado(a)</div>
                    </div>
                    <div>
                        <div style="border-top:1.2px solid #111827; padding-top:5px; font-weight:700;">Vo. Bo. ${director}</div>
                        <div style="color:#374151;">Dirección</div>
                    </div>
                </div>
            </div>
        `;

        UI.closeModal();
        const body = `<div id="cond-acta-printable" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:10px; overflow:auto; max-height:70vh;">${sheetHtml}</div>`;
        const footer = `
            <button type="button" onclick="Views.Conducta._printActaSheet('cond-acta-printable', 'Acta_${actaNum}_${String(st.nombreCompleto || 'Estudiante').replace(/[^a-zA-Z0-9]+/g, '_')}')" style="height:38px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px;"><i data-lucide="printer" style="width:15px; height:15px;"></i><span>Imprimir / Guardar PDF</span></button>
            <button type="button" onclick="UI.closeModal()" style="height:38px; padding:0 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:12.5px; font-weight:700; cursor:pointer;">Cerrar</button>
        `;
        UI.modal(`Acta N.° ${actaNum} · ${st.nombreCompleto}`, body, footer, { dialog: true, maxWidth: '780px', bodyPadding: '12px' });
        if (window.lucide) window.lucide.createIcons();
    },

    _printActaSheet(elId, title) {
        const el = document.getElementById(elId);
        if (!el) return;
        const win = window.open('', '_blank');
        if (!win) { window.print(); return; }
        win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${title || 'Acta de Acuerdo y Compromiso'}</title><style>@page{size:letter;margin:10mm;}body{margin:0;padding:0;background:#fff;color:#111827;-webkit-print-color-adjust:exact;print-color-adjust:exact;}</style></head><body>${el.innerHTML}</body></html>`);
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch (_) {} }, 250);
    },

    openConductActaModal(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return UI.toast('Estudiante no encontrado', 'warning');
        const todayStr = this._todayLocalStr();
        this._pendingConductActaFile = null;
        const body = `
            <div style="display:flex; flex-direction:column; gap:12px;">
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Estudiante</label>
                    <div style="padding:10px 12px; border-radius:9px; background:#f8fafc; border:1px solid #e2e8f0; font-size:13.5px; font-weight:800; color:#0f172a; line-height:1.3; word-break:break-word;">${st.nombreCompleto}</div>
                </div>
                <div>
                    <label style="display:block; font-size:10.5px; font-weight:800; color:#64748b; margin-bottom:4px; text-transform:uppercase;">Fecha del Acta</label>
                    <input type="date" id="cond-acta-fecha" value="${todayStr}" style="width:100%; height:40px; border-radius:9px; border:1px solid #cbd5e1; padding:0 10px; font-size:13px; font-weight:700; color:#0f172a; box-sizing:border-box;">
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                    <label style="height:56px; border-radius:11px; border:none; background:#0b4fa3; color:#ffffff; font-size:12px; font-weight:800; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; cursor:pointer;">
                        <i data-lucide="camera" style="width:18px; height:18px;"></i>
                        <span>Tomar fotografía</span>
                        <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="Views.Conducta._onConductActaFilePicked(this)">
                    </label>
                    <label style="height:56px; border-radius:11px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:12px; font-weight:800; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; cursor:pointer;">
                        <i data-lucide="upload" style="width:18px; height:18px; color:#0b4fa3;"></i>
                        <span>Subir archivo / PDF</span>
                        <input type="file" accept="image/*,application/pdf" style="display:none;" onchange="Views.Conducta._onConductActaFilePicked(this)">
                    </label>
                </div>
                <div id="cond-acta-preview" style="display:none; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:10px; text-align:center;"></div>
            </div>
        `;
        const footer = `
            <button type="button" onclick="UI.closeModal()" style="height:38px; padding:0 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:12.5px; font-weight:700; cursor:pointer;">Cancelar</button>
            <button type="button" onclick="Views.Conducta.saveConductActaModal('${st.id}', ${isModal})" style="height:38px; padding:0 16px; border-radius:9px; border:none; background:#059669; color:#ffffff; font-size:12.5px; font-weight:800; cursor:pointer;">Guardar acta y cerrar alerta</button>
        `;
        UI.modal('Soporte de Acta Disciplinaria', body, footer, { dialog: true, maxWidth: '430px', bodyPadding: '14px' });
        if (window.lucide) window.lucide.createIcons();
    },

    _onConductActaFilePicked(inputEl) {
        const file = inputEl && inputEl.files && inputEl.files[0] ? inputEl.files[0] : null;
        if (!file) return;
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
        const reader = new FileReader();
        reader.onload = () => {
            const rawUrl = String(reader.result || '');
            const setPrev = (soporte) => {
                this._pendingConductActaFile = soporte;
                const prev = document.getElementById('cond-acta-preview');
                if (prev && soporte) {
                    prev.style.display = 'block';
                    prev.innerHTML = isPdf
                        ? `<div style="font-size:12px; font-weight:800; color:#0b4fa3;">✓ PDF listo: ${soporte.name}</div>`
                        : `<img src="${soporte.dataUrl}" alt="Vista previa" style="max-height:170px; max-width:100%; border-radius:8px; object-fit:contain;"><div style="font-size:11px; font-weight:700; color:#15803d; margin-top:4px;">✓ Fotografía lista para guardar</div>`;
                }
            };
            if (isPdf || !file.type.startsWith('image/')) {
                return setPrev({ name: file.name || 'acta_conducta.pdf', type: file.type || 'application/pdf', dataUrl: rawUrl, uploadedAt: new Date().toISOString() });
            }
            const img = new Image();
            img.onload = () => {
                try {
                    const maxSide = 1280;
                    let w = img.width, h = img.height;
                    if (w > maxSide || h > maxSide) {
                        const r = Math.min(maxSide / w, maxSide / h);
                        w = Math.round(w * r); h = Math.round(h * r);
                    }
                    const cv = document.createElement('canvas');
                    cv.width = w; cv.height = h;
                    cv.getContext('2d').drawImage(img, 0, 0, w, h);
                    setPrev({ name: file.name || 'acta_conducta.jpg', type: 'image/jpeg', dataUrl: cv.toDataURL('image/jpeg', 0.8), uploadedAt: new Date().toISOString() });
                } catch (_) {
                    setPrev({ name: file.name || 'acta_conducta.jpg', type: file.type || 'image/jpeg', dataUrl: rawUrl, uploadedAt: new Date().toISOString() });
                }
            };
            img.src = rawUrl;
        };
        reader.readAsDataURL(file);
    },

    saveConductActaModal(studentId, isModal = false) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return;
        const fecha = document.getElementById('cond-acta-fecha')?.value || this._todayLocalStr();
        const soporte = this._pendingConductActaFile || null;
        if (!soporte) return UI.toast('Toma una fotografía o sube el acta firmada primero', 'warning');

        if (!Array.isArray(Store.data.actasConducta)) Store.data.actasConducta = [];
        const pNum = this._getActiveParcialObj(course.id).numero || 1;
        const stFaultsAll = this._getParcialFaultsBySeverity(course.id, pNum).filter(f => String(f.estudianteId) === String(st.id));
        const escActa = this._evaluateStudentEscalation(stFaultsAll);
        const severeCount = escActa.alertWeight;
        const corrStr = String(Store.data.actasConducta.length + 1).padStart(3, '0');
        const anio = Number(String(fecha).slice(0, 4)) || new Date().getFullYear();
        const codigoCentro = String(course.codigoCentro || Store.data?.configCentro?.codigoCentro || '0000000000').trim() || '0000000000';
        const nomenclatura = `ACT-DISC-${corrStr}-${codigoCentro}-${anio}-DCE`;

        Store.data.actasConducta.push({
            id: 'cact_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            cursoId: course.id,
            estudianteId: st.id,
            estudianteNombre: st.nombreCompleto,
            nomenclatura,
            fecha,
            soporte,
            resolvedAtFaults: severeCount,
            createdAt: new Date().toISOString()
        });
        this._pendingConductActaFile = null;
        Store.save();
        UI.closeModal();
        UI.toast('Acta disciplinaria archivada en Historial · Alerta cerrada', 'success');
        this._setViewTab('alertas', isModal);
    },

    viewConductActaSupport(actaId) {
        const list = Array.isArray(Store.data?.actasConducta) ? Store.data.actasConducta : [];
        const rec = list.find(x => x && x.id === actaId);
        if (!rec || !rec.soporte || !rec.soporte.dataUrl) return UI.toast('Sin archivo adjunto', 'info');
        const isPdf = rec.soporte.type === 'application/pdf' || String(rec.soporte.dataUrl).startsWith('data:application/pdf');
        const preview = isPdf
            ? `<div style="text-align:center; padding:24px 12px; background:#f8fafc; border-radius:10px; border:1px solid #e2e8f0;"><div style="font-size:13px; font-weight:800; color:#0f172a; margin-bottom:10px;">${rec.soporte.name || 'Acta_Conducta.pdf'}</div><a href="${rec.soporte.dataUrl}" download="${rec.soporte.name || 'Acta_Conducta.pdf'}" style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 16px; border-radius:9px; background:#0b4fa3; color:#ffffff; text-decoration:none; font-size:12px; font-weight:800;">Descargar PDF firmado</a></div>`
            : `<img src="${rec.soporte.dataUrl}" alt="Acta firmada" style="width:100%; max-height:64vh; object-fit:contain; border-radius:10px; border:1px solid #e2e8f0; background:#f8fafc;">`;
        const footer = `<button type="button" onclick="UI.closeModal()" style="height:36px; padding:0 16px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12px; font-weight:800; cursor:pointer;">Cerrar</button>`;
        UI.modal(`Acta firmada · ${rec.estudianteNombre}`, preview, footer, { dialog: true, maxWidth: '500px', bodyPadding: '12px' });
    },

    deleteConductActa(actaId, isModal = false) {
        if (!Array.isArray(Store.data?.actasConducta)) return;
        const doDel = () => {
            const idx = Store.data.actasConducta.findIndex(x => x && x.id === actaId);
            if (idx >= 0) {
                Store.data.actasConducta.splice(idx, 1);
                Store.save();
                UI.toast('Acta eliminada del historial', 'info');
                this._setViewTab(this._viewTab, isModal);
            }
        };
        if (typeof UI !== 'undefined' && typeof UI.confirm === 'function') {
            UI.confirm('¿Eliminar esta acta?', 'Se quitará del historial de Conducta.', doDel);
        } else { doDel(); }
    },

    sendConductWhatsApp(studentId) {
        const course = this._getCourse();
        const st = this._getStudent(studentId);
        if (!course || !st) return;
        const rawPhone = String(st.telefono || st.telefonoResponsable || st.contactoTelefono || '').replace(/[^0-9]/g, '');
        const phone = rawPhone.length === 8 ? ('504' + rawPhone) : rawPhone;
        const encargado = st.contactoResponsable || st.datosPadre || 'Estimado(a) padre, madre o encargado(a)';
        const escuela = String(course.centroEducativo || 'Centro Educativo').trim();
        const docente = Store.data?.perfilDocente?.nombre || course.docente || 'Docente Guía';
        const gradoCompleto = this._formatGradoCompleto(course.grado || '');
        const msg = `Saludos cordiales, ${encargado}.\n\nLe escribimos desde *${escuela}* para solicitar su presencia en el centro educativo con el fin de tratar asuntos relacionados con la conducta de *${st.nombreCompleto}*${gradoCompleto ? `, estudiante de ${gradoCompleto}` : ''}.\n\nAgradecemos su pronta atención.\n\nAtentamente,\n${docente}`;
        window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    },

    changeParcialFilter(newParcialNum, isModal = false) {
        this._selectedParcialNum = Number(newParcialNum) || 1;
        const c = this._getCourse();
        if (isModal && c) {
            this.openGridModal(c.id);
        } else {
            const cont = document.getElementById('content');
            if (cont && c) {
                cont.innerHTML = this._getGridHtml(c, false);
                if (window.lucide) window.lucide.createIcons();
            }
        }
    },

    toggleMultiSelectMode() {
        this._multiSelectMode = !this._multiSelectMode;
        const btn = document.getElementById('conducta-multiselect-btn');
        const label = document.getElementById('conducta-multiselect-label');
        const boxes = document.querySelectorAll('.conducta-card-checkbox');
        const batchBar = document.getElementById('conducta-batch-bar');

        if (this._multiSelectMode) {
            btn.style.background = '#047857';
            btn.style.color = '#ffffff';
            label.textContent = 'Cancelar selección';
            boxes.forEach(b => b.style.display = 'block');
            batchBar.style.display = 'flex';
        } else {
            btn.style.background = '#ffffff';
            btn.style.color = '#047857';
            label.textContent = 'Seleccionar varios';
            boxes.forEach(b => {
                b.style.display = 'none';
                const chk = b.querySelector('input');
                if (chk) chk.checked = false;
            });
            batchBar.style.display = 'none';
            this._selectedStudentIds.clear();
        }
    },

    toggleStudentSelection(studentId) {
        if (this._selectedStudentIds.has(studentId)) {
            this._selectedStudentIds.delete(studentId);
        } else {
            this._selectedStudentIds.add(studentId);
        }
        this._updateBatchCount();
    },

    selectAllStudents(selectAll) {
        const c = this._getCourse();
        if (!c) return;
        const students = this._getCourseStudents(c);
        const chks = document.querySelectorAll('.conducta-card-checkbox input');

        if (selectAll) {
            students.filter(s => s.estadoMatricula !== 'Traslado' && s.estadoMatricula !== 'Desertor' && s.estadoMatricula !== 'Inactivo').forEach(s => this._selectedStudentIds.add(s.id));
            chks.forEach(chk => chk.checked = true);
        } else {
            this._selectedStudentIds.clear();
            chks.forEach(chk => chk.checked = false);
        }
        this._updateBatchCount();
    },

    _updateBatchCount() {
        const el = document.getElementById('conducta-batch-count');
        if (el) el.textContent = this._selectedStudentIds.size;
    },

    handleStudentCardClick(studentId) {
        const student = this._getStudent(studentId);
        if (student && (student.estadoMatricula === 'Desertor' || student.estadoMatricula === 'Traslado' || student.estadoMatricula === 'Inactivo')) {
            UI.toast(`El estudiante está en condición de ${student.estadoMatricula || 'Inactivo'}. No acepta registros de conducta o personalidad.`, 'warning');
            return;
        }
        if (this._multiSelectMode) {
            this.toggleStudentSelection(studentId);
            const card = document.querySelector(`.conducta-student-card[data-student-id="${studentId}"]`);
            if (card) {
                const chk = card.querySelector('input[type="checkbox"]');
                if (chk) chk.checked = this._selectedStudentIds.has(studentId);
            }
        } else {
            this.openStudentModal(studentId);
        }
    },

    // =========================================================================
    // MODAL 2: Registro de Conducta por Alumno (Imágenes 3 y 5)
    // =========================================================================
    openStudentModal(studentId, defaultDate, defaultTime) {
        const student = this._getStudent(studentId);
        if (!student) {
            UI.toast('Estudiante no encontrado', 'error');
            return;
        }

        const course = this._getCourse();
        this._currentStudentId = student.id;
        this._selectedType = null;
        this._modalSection = 'anotar'; // 'anotar' | 'sace'
        this._incidenciaSeverity = 'leve'; // 'leve' | 'grave' | 'muy_grave'

        // Fecha y hora actual
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const todayStr = `${yyyy}-${mm}-${dd}`;
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        this._selectedDate = defaultDate || todayStr;
        this._selectedTime = defaultTime || timeStr;

        this._renderStudentModalContent(student, course);
    },

    _switchModalSection(studentId, section) {
        this._modalSection = section === 'sace' ? 'sace' : 'anotar';
        const student = this._getStudent(studentId);
        const course = this._getCourse();
        if (student) this._renderStudentModalContent(student, course);
    },

    _getAspectNamesText(aspectKeys) {
        const keys = Array.isArray(aspectKeys) && aspectKeys.length > 0 ? aspectKeys : ['espiritu_trabajo'];
        return keys.map(k => this.getAspectMeta(k).shortLabel).join(' · ');
    },

    _renderStudentModalContent(student, course) {
        const types = Store.getConductTypes();
        const dateRecords = Store.getConductRecords(course ? course.id : null, student.id, this._selectedDate);
        const evalPers = course ? this.evaluateStudentPersonality(course.id, student.id) : null;

        // Formato amigable de fecha: "Hoy, 22/10/26" o "22/10/26"
        const now = new Date();
        const nowYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const isToday = this._selectedDate === nowYMD;
        const [y, m, d] = (this._selectedDate || nowYMD).split('-');
        const dateFriendly = `${isToday ? 'Hoy, ' : ''}${d}/${m}/${y.substring(2)}`;

        const isPositiva = this._activeTab === 'positiva';
        const activeSection = this._modalSection || 'anotar';
        const courseTitle = this._getCourseTitle(course);
        const initials = (typeof Utils !== 'undefined' && Utils.getInitials) ? Utils.getInitials(student.nombreCompleto) : (student.nombreCompleto || 'SS').substring(0, 2).toUpperCase();
        const avatarHtml = (typeof StudentAvatars !== 'undefined' && StudentAvatars.getAvatarHtml)
            ? StudentAvatars.getAvatarHtml(student, 34)
            : initials;

        const bodyAnotar = `
            <!-- Fecha y Hora sin íconos duplicados + acceso rápido al historial del día -->
            <div class="cm2-dt-row">
                <label class="cm2-dt-field">
                    <span class="cm2-dt-label">Fecha</span>
                    <input type="date" value="${this._selectedDate}" onchange="Views.Conducta._onDateChange('${student.id}', this.value)">
                </label>
                <label class="cm2-dt-field">
                    <span class="cm2-dt-label">Hora</span>
                    <input type="time" value="${this._selectedTime}" onchange="Views.Conducta._selectedTime = this.value">
                </label>
                ${dateRecords.length > 0 ? `
                <button type="button" class="cm2-today-chip" onclick="Views.Conducta._switchModalSection('${student.id}', 'sace')">
                    <i data-lucide="history" style="width:13px; height:13px;"></i>
                    <span>${dateRecords.length} ${dateRecords.length === 1 ? 'registro' : 'registros'} (${dateFriendly})</span>
                </button>` : ''}
            </div>

            <!-- Selector Segmentado Limpio: Méritos / Faltas -->
            <div class="cm2-seg">
                <button type="button"
                        class="cm2-seg-btn ${isPositiva ? 'is-pos-active' : ''}"
                        onclick="Views.Conducta._switchTab('${student.id}', 'positiva')">
                    <span style="display:inline-flex; align-items:center;">${this.getPositiveIconSvg(14)}</span>
                    <span>Méritos</span>
                </button>
                <button type="button"
                        class="cm2-seg-btn ${!isPositiva ? 'is-inc-active' : ''}"
                        onclick="Views.Conducta._switchTab('${student.id}', 'incidencia')">
                    <span style="display:inline-flex; align-items:center;">${this.getJudgeGavelImg(15)}</span>
                    <span>Faltas</span>
                </button>
            </div>

            <!-- Cuadrícula Minimalista de Opciones -->
            <div id="conducta-options-container">
                ${isPositiva ? this._renderPositivasCards(types.positivas) : this._renderIncidenciasCards(types.incidencias, student.id)}
            </div>

            <!-- Comentario Opcional -->
            <div class="cm2-comment-box">
                <i data-lucide="message-square" style="width:14px; height:14px; color:#64748b; flex-shrink:0;"></i>
                <input type="text"
                       id="conducta-comentario-input"
                       placeholder="Comentario opcional (acuerdos, notificación al padre...)">
            </div>
        `;

        const bodySace = `
            ${evalPers ? `
            <!-- Resumen SACE + Botón de Desglose/Ajuste -->
            <div class="cm2-sace-banner">
                <div style="min-width:0;">
                    <div style="font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:0.04em;">
                        Evaluación SACE &middot; Parcial ${evalPers.parcialRomano}
                    </div>
                    <div style="font-size:16px; font-weight:900; color:${evalPers.overallColor}; margin-top:2px;">
                        ${evalPers.avgScore} &middot; ${evalPers.overallLabel}
                    </div>
                    <div style="font-size:11px; color:#64748b; font-weight:600; margin-top:1px;">
                        Ponderado con asistencia, tareas, calidad y constancia
                    </div>
                </div>
                <button type="button"
                        onclick="Views.Conducta.openStudentPersonalityAuditModal('${student.id}', '${course.id}', ${evalPers.parcialNum})"
                        style="background:#0f172a; color:#ffffff; border:none; border-radius:9px; padding:8px 13px; font-size:11.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px; flex-shrink:0;">
                    <i data-lucide="sliders" style="width:13px; height:13px;"></i>
                    <span>Desglose / Ajustar Nota</span>
                </button>
            </div>

            <!-- 5 Aspectos Oficiales SACE (Lista limpia y uniforme sin 2+2+1) -->
            <div class="cm2-sace-list">
                ${this.SACE_ASPECTOS.map(asp => {
                    const item = evalPers.aspects[asp.key];
                    return `
                    <div class="cm2-sace-row" onclick="Views.Conducta.openStudentPersonalityAuditModal('${student.id}', '${course.id}', ${evalPers.parcialNum})">
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:11.5px; font-weight:900; color:#0f172a; line-height:1.2;">${asp.shortLabel}</div>
                            <div style="font-size:11px; font-weight:800; color:${item.color}; margin-top:2px;">${item.label}</div>
                            <div style="font-size:10px; color:#64748b; font-weight:600; margin-top:2px;">Base: ${item.rawScore} &middot; +${item.posCount} / -${item.incCount}</div>
                        </div>
                        <div class="cm2-sace-score" style="background:${item.bg}; color:${item.color}; border:1.5px solid ${item.border};">
                            ${item.score}
                        </div>
                    </div>`;
                }).join('')}
            </div>
            ` : ''}

            <!-- Historial de Registros de la Fecha Seleccionada -->
            <div class="cm2-hist-card">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
                    <div style="font-size:12px; font-weight:900; color:#0f172a; display:inline-flex; align-items:center; gap:6px;">
                        <i data-lucide="calendar-check" style="width:14px; height:14px; color:#008ca8;"></i>
                        <span>Registros del día (${dateFriendly})</span>
                    </div>
                    <input type="date"
                           value="${this._selectedDate}"
                           onchange="Views.Conducta._onDateChange('${student.id}', this.value)"
                           style="border:1px solid #cbd5e1; border-radius:7px; padding:3px 7px; font-size:11px; font-weight:700; color:#334155; background:#f8fafc; outline:none;">
                </div>
                ${dateRecords.length === 0 ? `
                    <div style="display:flex; align-items:center; gap:8px; padding:8px 10px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:9px; color:#64748b; font-size:12px; font-weight:600;">
                        <i data-lucide="check-circle-2" style="width:15px; height:15px; color:#10b981; flex-shrink:0;"></i>
                        <span>Sin anotaciones registradas para ${dateFriendly}.</span>
                    </div>
                ` : `
                    <div>
                        ${dateRecords.map(r => {
                            const isP = r.tipo === 'positiva';
                            return `
                            <div class="cm2-hist-item">
                                <div style="display:flex; align-items:flex-start; gap:8px; min-width:0; flex:1;">
                                    <span style="width:8px; height:8px; border-radius:50%; background:${isP ? '#16a34a' : '#dc2626'}; margin-top:5px; flex-shrink:0;"></span>
                                    <div style="min-width:0;">
                                        <div style="font-size:12.5px; font-weight:800; color:#0f172a;">${r.nombre}</div>
                                        <div style="font-size:10.5px; color:#64748b; font-weight:600;">
                                            ${r.hora || ''}${r.comentario ? ` &middot; ${r.comentario}` : ''}
                                        </div>
                                    </div>
                                </div>
                                <button type="button"
                                        onclick="Views.Conducta._deleteRecord('${r.id}', '${student.id}')"
                                        title="Eliminar registro"
                                        style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:7px; width:26px; height:26px; display:grid; place-items:center; cursor:pointer; font-size:14px; font-weight:900; flex-shrink:0;">
                                    &times;
                                </button>
                            </div>`;
                        }).join('')}
                    </div>
                `}
            </div>
        `;

        const content = `
        <div class="cm2-shell" data-fullscreen="true">
            <!-- HEADER LIMPIO DE 1 FILA -->
            <header class="cm2-hdr">
                <div class="cm2-hdr-id">
                    <div class="cm2-avatar">${avatarHtml}</div>
                    <div class="cm2-hdr-text">
                        <h2 class="cm2-hdr-name">${student.nombreCompleto}</h2>
                        <div class="cm2-hdr-sub">${courseTitle}</div>
                    </div>
                </div>
                <div class="cm2-hdr-right">
                    ${evalPers ? `
                    <button type="button"
                            class="cm2-score-pill"
                            onclick="Views.Conducta._switchModalSection('${student.id}', 'sace')"
                            title="Ver Personalidad SACE"
                            style="background:${evalPers.overallBg}; color:${evalPers.overallColor}; border:1.5px solid ${evalPers.overallBorder};">
                        <i data-lucide="shield-check" style="width:12px; height:12px;"></i>
                        <span>${evalPers.avgScore}</span>
                        <span class="cm2-score-txt">&middot; ${evalPers.overallLabel}</span>
                    </button>
                    ` : ''}
                    <button type="button" class="cm2-close-btn" onclick="UI.closeModal()" title="Cerrar">
                        &times;
                    </button>
                </div>
            </header>

            <!-- 2 PESTAÑAS PRINCIPALES -->
            <nav class="cm2-tabs" role="tablist">
                <button type="button"
                        role="tab"
                        aria-selected="${activeSection === 'anotar'}"
                        class="cm2-tab ${activeSection === 'anotar' ? 'is-active' : ''}"
                        onclick="Views.Conducta._switchModalSection('${student.id}', 'anotar')">
                    <i data-lucide="plus-circle" style="width:14px; height:14px;"></i>
                    <span>Anotar Conducta</span>
                </button>
                <button type="button"
                        role="tab"
                        aria-selected="${activeSection === 'sace'}"
                        class="cm2-tab ${activeSection === 'sace' ? 'is-active' : ''}"
                        onclick="Views.Conducta._switchModalSection('${student.id}', 'sace')">
                    <i data-lucide="user-check" style="width:14px; height:14px;"></i>
                    <span>Personalidad SACE</span>
                    ${dateRecords.length > 0 ? `<span class="cm2-tab-badge">${dateRecords.length}</span>` : ''}
                </button>
            </nav>

            <!-- CUERPO DE LA PESTAÑA ACTIVA -->
            <div class="cm2-body">
                ${activeSection === 'anotar' ? bodyAnotar : bodySace}
            </div>

            <!-- FOOTER STICKY DE 1 FILA -->
            <footer class="cm2-footer" style="justify-content:flex-end;">
                <div class="cm2-footer-actions">
                    <button type="button" class="cm2-btn-cancel" onclick="UI.closeModal()">
                        Cancelar
                    </button>
                    ${activeSection === 'anotar' ? `
                    <button type="button" class="cm2-btn-save" onclick="Views.Conducta._saveRecord('${student.id}')">
                        <i data-lucide="check" style="width:14px; height:14px;"></i>
                        <span>Guardar Anotación</span>
                    </button>
                    ` : `
                    <button type="button" class="cm2-btn-save" onclick="Views.Conducta._switchModalSection('${student.id}', 'anotar')">
                        <i data-lucide="plus" style="width:14px; height:14px;"></i>
                        <span>Nueva Anotación</span>
                    </button>
                    `}
                </div>
            </footer>
        </div>
        `;

        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    _renderInlineWorkspace(course, allStudents, pNum, showInTable) {
        const activeStudents = (allStudents || []).filter(s => s.estadoMatricula !== 'Desertor' && s.estadoMatricula !== 'Traslado' && s.estadoMatricula !== 'Inactivo');
        if (activeStudents.length === 0) {
            return `<div style="text-align:center; padding:30px; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; color:#64748b; font-size:13px; font-weight:600;">No hay estudiantes activos en este curso.</div>`;
        }
        let student = activeStudents.find(s => s.id === this._currentStudentId);
        if (!student) {
            student = activeStudents[0];
            this._currentStudentId = student.id;
        }
        const curIdx = activeStudents.findIndex(s => s.id === student.id);
        const prevId = curIdx > 0 ? activeStudents[curIdx - 1].id : activeStudents[activeStudents.length - 1].id;
        const nextId = curIdx < activeStudents.length - 1 ? activeStudents[curIdx + 1].id : activeStudents[0].id;

        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        if (!this._selectedDate) this._selectedDate = todayStr;
        if (!this._selectedTime) this._selectedTime = timeStr;

        const types = Store.getConductTypes();
        const isPositiva = this._activeTab === 'positiva';
        const evalPers = course ? this.evaluateStudentPersonality(course.id, student.id, pNum) : null;
        const dateRecords = Store.getConductRecords(course ? course.id : null, student.id, this._selectedDate);

        return `
        <div id="cond-inline-workspace" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:14px; box-shadow:0 2px 10px rgba(15,23,42,0.04); display:flex; flex-direction:column; gap:12px;">
            <!-- Selector de Estudiante (Nombre 100% visible, número separado y chevrons compactos) -->
            <div style="display:flex; flex-direction:column; gap:8px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                    <span style="font-size:11px; font-weight:800; color:#475569; background:#f1f5f9; border:1px solid #e2e8f0; border-radius:999px; padding:2px 9px;">N° ${curIdx + 1} de ${activeStudents.length}</span>
                    ${evalPers ? `
                    <button type="button" onclick="Views.Conducta.openStudentPersonalityAuditModal('${student.id}', '${course.id}', ${pNum})" style="padding:2px 9px; border-radius:999px; border:1px solid ${evalPers.overallBorder}; background:${evalPers.overallBg}; color:${evalPers.overallColor}; font-size:11px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                        <span>${evalPers.avgScore} · ${evalPers.overallLabel}</span>
                    </button>` : ''}
                </div>
                <div style="display:flex; align-items:center; gap:6px; background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:7px 8px;">
                    <button type="button" onclick="Views.Conducta._selectInlineStudent('${prevId}')" title="Estudiante anterior" aria-label="Estudiante anterior" style="width:28px; height:28px; flex-shrink:0; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; display:grid; place-items:center; cursor:pointer; padding:0;">
                        <i data-lucide="chevron-left" style="width:15px; height:15px;"></i>
                    </button>
                    <div style="flex:1; min-width:0; text-align:center; position:relative; cursor:pointer;">
                        <div style="font-size:14px; font-weight:800; color:#0f172a; line-height:1.25; white-space:normal; word-break:break-word;">${student.nombreCompleto}</div>
                        <div style="font-size:10.5px; font-weight:700; color:#0b4fa3; margin-top:2px;">Tocar para elegir otro estudiante ▾</div>
                        <select id="cond-inline-student-sel" aria-label="Seleccionar estudiante" onchange="Views.Conducta._selectInlineStudent(this.value)" style="position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer;">
                            ${activeStudents.map((st) => {
                                const sSum = Store.getConductSummary(course ? course.id : null, st.id);
                                const tag = sSum.total > 0 ? ` (${sSum.positivasCount ? '+' + sSum.positivasCount : ''}${sSum.positivasCount && sSum.incidenciasCount ? ' / ' : ''}${sSum.incidenciasCount ? '-' + sSum.incidenciasCount : ''})` : '';
                                return `<option value="${st.id}" ${st.id === student.id ? 'selected' : ''}>${st.nombreCompleto}${tag}</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <button type="button" onclick="Views.Conducta._selectInlineStudent('${nextId}')" title="Estudiante siguiente" aria-label="Estudiante siguiente" style="width:28px; height:28px; flex-shrink:0; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; display:grid; place-items:center; cursor:pointer; padding:0;">
                        <i data-lucide="chevron-right" style="width:15px; height:15px;"></i>
                    </button>
                </div>
            </div>

            <!-- Fecha y Hora -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                <label style="display:flex; flex-direction:column; gap:3px;">
                    <span style="font-size:11px; font-weight:700; color:#64748b;">Fecha</span>
                    <input type="date" value="${this._selectedDate}" onchange="Views.Conducta._onDateChange('${student.id}', this.value)" style="height:36px; padding:0 10px; border-radius:9px; border:1px solid #cbd5e1; font-size:12.5px; font-weight:700; color:#0f172a; background:#f8fafc;">
                </label>
                <label style="display:flex; flex-direction:column; gap:3px;">
                    <span style="font-size:11px; font-weight:700; color:#64748b;">Hora</span>
                    <input type="time" value="${this._selectedTime}" onchange="Views.Conducta._selectedTime = this.value" style="height:36px; padding:0 10px; border-radius:9px; border:1px solid #cbd5e1; font-size:12.5px; font-weight:700; color:#0f172a; background:#f8fafc;">
                </label>
            </div>

            <!-- Selector Segmentado Limpio: Méritos / Faltas -->
            <div class="cm2-seg" style="margin-bottom:0;">
                <button type="button" class="cm2-seg-btn ${isPositiva ? 'is-pos-active' : ''}" onclick="Views.Conducta._switchTab('${student.id}', 'positiva')">
                    <span style="display:inline-flex; align-items:center;">${this.getPositiveIconSvg(14)}</span>
                    <span>Méritos</span>
                </button>
                <button type="button" class="cm2-seg-btn ${!isPositiva ? 'is-inc-active' : ''}" onclick="Views.Conducta._switchTab('${student.id}', 'incidencia')">
                    <span style="display:inline-flex; align-items:center;">${this.getJudgeGavelImg(15)}</span>
                    <span>Faltas</span>
                </button>
            </div>

            <!-- Cuadrícula de Opciones -->
            <div id="conducta-options-container">
                ${isPositiva ? this._renderPositivasCards(types.positivas) : this._renderIncidenciasCards(types.incidencias, student.id)}
            </div>

            <!-- Comentario y Botón Guardar -->
            <div class="cm2-comment-box">
                <i data-lucide="message-square" style="width:14px; height:14px; color:#64748b; flex-shrink:0;"></i>
                <input type="text" id="conducta-comentario-input" placeholder="Comentario opcional (acuerdos, aviso al encargado...)">
            </div>
            <button type="button" onclick="Views.Conducta._saveRecord('${student.id}')" style="width:100%; height:44px; border:none; border-radius:12px; background:#0b4fa3; color:#ffffff; font-size:13.5px; font-weight:800; display:flex; align-items:center; justify-content:center; gap:7px; cursor:pointer; box-shadow:0 4px 12px rgba(0,140,168,0.22);">
                <i data-lucide="check" style="width:16px; height:16px;"></i>
                <span>Guardar anotación</span>
            </button>

            <!-- Historial del día del estudiante seleccionado -->
            ${dateRecords.length > 0 ? `
            <div style="border-top:1px solid #f1f5f9; padding-top:10px; display:flex; flex-direction:column; gap:6px;">
                <div style="font-size:11.5px; font-weight:800; color:#475569;">Registros de esta fecha (${dateRecords.length})</div>
                ${dateRecords.map(r => {
                    const isP = r.tipo === 'positiva';
                    return `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; border-radius:10px; background:#f8fafc; border:1px solid #e2e8f0;">
                        <div style="display:flex; align-items:flex-start; gap:8px; min-width:0; flex:1;">
                            <span style="width:8px; height:8px; border-radius:50%; background:${isP ? '#16a34a' : '#dc2626'}; margin-top:5px; flex-shrink:0;"></span>
                            <div style="min-width:0;">
                                <div style="font-size:12px; font-weight:800; color:#0f172a;">${r.nombre}</div>
                                <div style="font-size:10.5px; color:#64748b; font-weight:600;">${r.hora || ''}${r.comentario ? ' · ' + r.comentario : ''}</div>
                            </div>
                        </div>
                        <button type="button" onclick="Views.Conducta._deleteRecord('${r.id}', '${student.id}')" title="Eliminar registro" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:7px; width:26px; height:26px; display:grid; place-items:center; cursor:pointer; font-size:14px; font-weight:900; flex-shrink:0;">&times;</button>
                    </div>`;
                }).join('')}
            </div>` : ''}

            <!-- Opción discreta para tabla de notas -->
            <div style="border-top:1px solid #f1f5f9; padding-top:10px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
                <span style="font-size:11.5px; font-weight:700; color:#64748b;">Mostrar conducta en tabla de notas</span>
                <button type="button" role="switch" aria-checked="${showInTable ? 'true' : 'false'}" onclick="Views.Conducta.toggleConductInTable()" style="position:relative; display:inline-block; width:42px; height:24px; flex-shrink:0; cursor:pointer; border:none; background:transparent; padding:0;">
                    <input type="checkbox" id="conducta-table-toggle" ${showInTable ? 'checked' : ''} style="opacity:0; width:0; height:0; position:absolute; pointer-events:none;">
                    <span id="conducta-toggle-track" style="position:absolute; inset:0; background:${showInTable ? '#008ca8' : '#cbd5e1'}; transition:background 0.2s; border-radius:24px; display:block;">
                        <span id="conducta-toggle-thumb" style="position:absolute; height:18px; width:18px; left:${showInTable ? '21px' : '3px'}; bottom:3px; background:#fff; transition:left 0.2s; border-radius:50%; box-shadow:0 1px 3px rgba(0,0,0,0.25); display:block;"></span>
                    </span>
                </button>
            </div>
        </div>`;
    },

    _selectInlineStudent(studentId) {
        this._currentStudentId = studentId;
        this._selectedType = null;
        if (typeof Router !== 'undefined' && Router.current === 'conducta') {
            Router.navigate('conducta');
        }
    },

    _refreshActiveConductaUI(studentId) {
        const isModalOpen = document.querySelector('#modal-overlay.open .cm2-shell');
        if (isModalOpen) {
            const student = this._getStudent(studentId);
            const course = this._getCourse();
            if (student) this._renderStudentModalContent(student, course);
        } else if (typeof Router !== 'undefined' && Router.current === 'conducta') {
            Router.navigate('conducta');
        }
    },

    _switchTab(studentId, tabName) {
        this._activeTab = tabName;
        this._selectedType = null;
        this._refreshActiveConductaUI(studentId);
    },

    _onDateChange(studentId, newDate) {
        this._selectedDate = newDate;
        this._refreshActiveConductaUI(studentId);
    },

    // Renderizado minimalista de tarjetas de conductas positivas
    _renderPositivasCards(items) {
        return `
        <div class="cm2-grid">
            ${items.map(item => {
                const isSelected = this._selectedType && this._selectedType.id === item.id;
                const aspectsTxt = this._getAspectNamesText(item.aspectos);
                return `
                <div class="conducta-type-card cm2-card is-pos ${isSelected ? 'is-selected' : ''}"
                     data-type-id="${item.id}"
                     onclick="Views.Conducta._selectType('${item.id}', 'positiva')">
                    ${isSelected ? `<div class="cm2-card-check" style="background:#16a34a;">✓</div>` : ''}
                    <div class="cm2-card-ico is-pos">
                        <i data-lucide="${item.icono || 'check'}" style="width:14px; height:14px; stroke-width:2.2;"></i>
                    </div>
                    <div class="cm2-card-title">${item.nombre}</div>
                    <div class="cm2-card-meta" title="${aspectsTxt}">${aspectsTxt}</div>
                </div>`;
            }).join('')}
        </div>`;
    },

    _toggleLegalAccordion(artKey) {
        const box = document.getElementById('cond-legal-accordion');
        if (!box || typeof Normativa0766 === 'undefined') return;
        if (this._openLegalKey === artKey && box.style.display !== 'none') {
            box.style.display = 'none';
            this._openLegalKey = null;
            return;
        }
        const art = Normativa0766.articulos[artKey];
        if (!art) return;
        this._openLegalKey = artKey;
        box.innerHTML = `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                <div style="font-size:13px; font-weight:800; color:#0f172a;">${art.ref} · ${art.titulo}</div>
                <button type="button" onclick="Views.Conducta._toggleLegalAccordion('${artKey}')" style="border:none; background:#f1f5f9; color:#475569; border-radius:7px; padding:3px 8px; font-size:11px; font-weight:700; cursor:pointer;">Ocultar ▴</button>
            </div>
            <div style="font-size:11.5px; color:#475569; margin-bottom:8px; line-height:1.45;">${art.texto}</div>
            <div style="display:flex; flex-direction:column; gap:5px;">
                ${art.incisos.map(inc => `<div style="font-size:11.5px; color:#1e293b; background:#f8fafc; border-left:3px solid #0b4fa3; padding:5px 9px; border-radius:6px; line-height:1.4;">${inc}</div>`).join('')}
            </div>
            ${art.medidas ? `
            <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #cbd5e1;">
                <div style="font-size:12px; font-weight:800; color:#065f46; margin-bottom:5px;">${art.medidasRef}</div>
                <div style="display:flex; flex-direction:column; gap:4px;">
                    ${art.medidas.map(m => `<div style="font-size:11.5px; color:#064e3b; background:#ecfdf5; padding:5px 9px; border-radius:6px; line-height:1.4;">${m}</div>`).join('')}
                </div>
            </div>` : ''}
        `;
        box.style.display = 'block';
    },

    _switchSeverity(studentId, sev) {
        this._incidenciaSeverity = (sev === 'grave' || sev === 'muy_grave') ? sev : 'leve';
        this._selectedType = null;
        this._refreshActiveConductaUI(studentId);
    },

    // Renderizado por categoría con botones (Amarillo Leve, Naranja Grave, Rojo Muy Grave)
    _renderIncidenciasCards(items, studentId) {
        const leves = items.filter(i => i.categoria === 'leve');
        const graves = items.filter(i => i.categoria === 'grave');
        const muyGraves = items.filter(i => i.categoria === 'muy_grave');

        const activeSev = this._incidenciaSeverity || 'leve';
        const sevMeta = {
            leve:      { label: 'Leve',      dot: '#eab308', checkBg: '#ca8a04', list: leves,     artKey: 'art20', artLabel: 'Art. 20 y Medidas Art. 23', hint: 'Acuerdo 0766-SE-2019 (Art. 19-A y 20): Actitudes que alteran la convivencia sin daño físico o psicológico.' },
            grave:     { label: 'Grave',     dot: '#f97316', checkBg: '#ea580c', list: graves,    artKey: 'art21', artLabel: 'Art. 21 y Medidas Art. 24', hint: 'Acuerdo 0766-SE-2019 (Art. 19-B y 21): Conductas contra el bien común, respeto o labor educativa.' },
            muy_grave: { label: 'Muy Grave', dot: '#dc2626', checkBg: '#dc2626', list: muyGraves, artKey: 'art22', artLabel: 'Art. 22 y Medidas Art. 25', hint: 'Acuerdo 0766-SE-2019 (Art. 19-C y 22): Violencia reiterada, armas, daños graves o delitos.' }
        };
        const current = sevMeta[activeSev] || sevMeta.leve;
        const sid = studentId || this._currentStudentId || '';
        const legalArt = (typeof Normativa0766 !== 'undefined' && Normativa0766.articulos) ? Normativa0766.articulos[current.artKey] : null;
        const formatArtClean = (raw) => String(raw || '').replace(/\s*lit\.\s*([a-z])/i, ' ($1)');

        return `
            <div class="cm2-sev-bar" role="tablist" aria-label="Categoría de falta">
                ${['leve', 'grave', 'muy_grave'].map(key => {
                    const m = sevMeta[key];
                    const isAct = activeSev === key;
                    return `
                    <button type="button"
                            role="tab"
                            aria-selected="${isAct}"
                            class="cm2-sev-btn is-${key} ${isAct ? 'is-active' : ''}"
                            onclick="Views.Conducta._switchSeverity('${sid}', '${key}')">
                        <span class="cm2-sev-dot" style="background:${m.dot};"></span>
                        <span>${m.label}</span>
                    </button>`;
                }).join('')}
            </div>
            ${current.list.length === 0 ? `
                <div style="background:#ffffff; border:1.5px dashed #cbd5e1; border-radius:10px; padding:16px; text-align:center; color:#64748b; font-size:12px; font-weight:700; margin-bottom:12px;">
                    No hay faltas configuradas en la categoría ${current.label}.
                </div>
            ` : `
                <div class="cm2-grid">
                    ${current.list.map(item => {
                        const isSelected = this._selectedType && this._selectedType.id === item.id;
                        const aspectsTxt = this._getAspectNamesText(item.aspectos);
                        const artClean = formatArtClean(item.articulo);
                        return `
                        <div class="conducta-type-card cm2-card is-${activeSev} ${isSelected ? 'is-selected' : ''}"
                             data-type-id="${item.id}"
                             data-sev="${activeSev}"
                             style="align-items:flex-start; text-align:left; justify-content:flex-start; padding:10px 10px 9px;"
                             onclick="Views.Conducta._selectType('${item.id}', 'incidencia')">
                            ${isSelected ? `<div class="cm2-card-check" style="background:${current.checkBg};">✓</div>` : ''}
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; width:100%; margin-bottom:4px;">
                                <div class="cm2-card-ico is-${activeSev}" style="width:22px; height:22px;">
                                    <i data-lucide="${item.icono || 'alert-triangle'}" style="width:12px; height:12px; stroke-width:2.3;"></i>
                                </div>
                                ${artClean ? `<span style="font-size:10px; font-weight:800; color:#0b4fa3; background:#eff6ff; padding:1px 6px; border-radius:6px; margin-right:${isSelected ? '18px' : '0'};">${artClean}</span>` : ''}
                            </div>
                            <div class="cm2-card-title" style="width:100%;">${item.nombre}</div>
                            <div class="cm2-card-meta" style="margin-top:3px;" title="${aspectsTxt}">${aspectsTxt}</div>
                        </div>`;
                    }).join('')}
                </div>
            `}
        `;
    },

    _selectType(typeId, category) {
        const types = Store.getConductTypes();
        const list = category === 'positiva' ? types.positivas : types.incidencias;
        this._selectedType = list.find(t => t.id === typeId) || null;

        const cards = document.querySelectorAll('.conducta-type-card');
        cards.forEach(card => {
            card.classList.remove('is-selected');
            const check = card.querySelector('.cm2-card-check');
            if (check) check.remove();
        });

        const activeCard = Array.from(cards).find(c => c.getAttribute('data-type-id') === String(typeId));
        if (activeCard) {
            activeCard.classList.add('is-selected');
            const isPos = category === 'positiva';
            const sev = activeCard.getAttribute('data-sev') || (this._selectedType && this._selectedType.categoria) || 'muy_grave';
            const checkColor = isPos ? '#16a34a' : (sev === 'leve' ? '#ca8a04' : (sev === 'grave' ? '#ea580c' : '#dc2626'));
            const checkDiv = document.createElement('div');
            checkDiv.className = 'cm2-card-check';
            checkDiv.style.background = checkColor;
            checkDiv.textContent = '✓';
            activeCard.appendChild(checkDiv);
        }
    },

    _saveRecord(studentId) {
        if (!this._selectedType) {
            UI.toast('Por favor selecciona un tipo de conducta', 'warning');
            return;
        }

        const course = this._getCourse();
        const comentarioInput = document.getElementById('conducta-comentario-input');
        const comentario = comentarioInput ? comentarioInput.value.trim() : '';

        const record = {
            cursoId: course ? course.id : null,
            estudianteId: studentId,
            fecha: this._selectedDate,
            hora: this._selectedTime,
            tipo: this._selectedType.categoria, // 'positiva' | 'leve' | 'grave' | 'muy_grave'
            tipoId: this._selectedType.id,
            nombre: this._selectedType.nombre,
            icono: this._selectedType.icono,
            puntos: this._selectedType.puntos || (this._selectedType.categoria === 'positiva' ? 1 : -1),
            aspectos: Array.isArray(this._selectedType.aspectos) ? [...this._selectedType.aspectos] : ['espiritu_trabajo'],
            comentario: comentario
        };

        Store.saveConductRecord(record);

        if (typeof UI !== 'undefined' && UI.playSound) {
            UI.playSound(record.tipo === 'positiva' ? 'success' : 'warning');
        }

        let toastMsg = 'Mérito registrado y ponderado';
        if (record.tipo !== 'positiva') {
            const pNumNow = course ? (this._getActiveParcialObj(course.id).numero || 1) : 1;
            const stAllNow = course ? this._getParcialFaultsBySeverity(course.id, pNumNow).filter(f => String(f.estudianteId) === String(studentId)) : [];
            const escNow = this._evaluateStudentEscalation(stAllNow);
            if (record.tipo === 'leve') {
                if (escNow.muyGravesPorGraves > 0 && escNow.levesCount % 3 === 0 && escNow.totalGravesEquiv % 3 === 0) {
                    toastMsg = 'Reincidencia: 3 faltas graves → Escaló a Falta Muy Grave (Alerta activada)';
                } else if (escNow.levesCount > 0 && escNow.levesCount % 3 === 0) {
                    toastMsg = `${escNow.levesCount} faltas leves → Escaló a Falta Grave (Alerta activada en Conducta)`;
                } else {
                    toastMsg = `Llamado de atención registrado (${escNow.levesCount % 3}/3 faltas leves)`;
                }
            } else if (record.tipo === 'grave' && escNow.totalGravesEquiv > 0 && escNow.totalGravesEquiv % 3 === 0) {
                toastMsg = 'Reincidencia: 3 faltas graves → Escaló a Falta Muy Grave (Alerta activada)';
            } else {
                toastMsg = 'Falta registrada · Se activó alerta en Conducta (Convocatoria y Acta)';
            }
        }
        UI.toast(toastMsg, 'success');

        // Refrescar la vista activa (inline o modal) en tiempo real
        this._selectedType = null;
        this._refreshActiveConductaUI(studentId);

        // Si el Cuadro Controlador está abierto en el fondo, refrescar badges
        const tableWrap = document.querySelector('.cuadro-scroll-outer');
        if (tableWrap) {
            const btn = tableWrap.querySelector(`.cuadro-conducta-row-btn[data-student-id="${studentId}"]`);
            if (btn) btn.innerHTML = this.getStudentConductBadgeHtml(studentId, course ? course.id : null);
        }
    },

    _deleteRecord(recordId, studentId) {
        Store.deleteConductRecord(recordId);
        UI.toast('Anotación eliminada', 'info');
        this._refreshActiveConductaUI(studentId);
    },

    // =========================================================================
    // MODAL 3: Editor de Tipos de Conducta y Relación con Aspectos SACE
    // =========================================================================
    openTypesEditor() {
        const types = Store.getConductTypes();
        const isPositivas = this._editorActiveTab === 'positivas';

        const content = `
        <div class="conducta-types-editor-fullscreen" data-fullscreen="true" style="display:flex; flex-direction:column; height:100vh; max-height:100vh; width:100%; max-width:100%; box-sizing:border-box; overflow-x:hidden; background:#f8fafc; color:#0f172a; overflow:hidden;">
            <!-- Header Sticky -->
            <header style="background:#ffffff; border-bottom:1.5px solid #e2e8f0; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-shrink:0; box-shadow:0 1px 4px rgba(0,0,0,0.03); z-index:10; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:12px;">
                    <button type="button" onclick="UI.closeModal()" title="Volver" class="btn btn-sm" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; font-weight:800; font-size:12.5px; border-radius:10px; padding:7px 14px; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i data-lucide="arrow-left" style="width:16px; height:16px;"></i>
                        <span>Volver</span>
                    </button>
                    <div>
                        <h3 style="font-size:18px; font-weight:900; color:#0f172a; margin:0 0 2px 0;">Catálogo de Conductas y Relación con Personalidad SACE</h3>
                        <p style="font-size:12px; color:#64748b; margin:0;">
                            Configura los comportamientos, su severidad y qué aspectos observables de la personalidad (Puntualidad, Espíritu de Trabajo, Orden, Sociabilidad, Moralidad) impactan.
                        </p>
                    </div>
                </div>
                <button type="button" onclick="UI.closeModal()" style="background:#fee2e2; border:none; width:34px; height:34px; border-radius:50%; display:grid; place-items:center; cursor:pointer; color:#b91c1c; font-weight:900; font-size:17px; line-height:1;">
                    &times;
                </button>
            </header>

            <!-- Body Scrollable 100% Ancho sin restricción -->
            <div style="flex:1 1 auto; overflow-y:auto; padding:20px 24px; width:100% !important; max-width:100% !important; margin:0 !important; box-sizing:border-box !important;">
                <!-- Segmented Tabs -->
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:20px;">
                    <button type="button" 
                            onclick="Views.Conducta._switchEditorTab('positivas')"
                            style="padding:12px 16px; border-radius:12px; font-size:14px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; transition:all 0.15s;
                                   ${isPositivas ? 'background:#f0fdf4; color:#15803d; border:2.5px solid #22c55e;' : 'background:#ffffff; color:#64748b; border:1.5px solid #cbd5e1;'}">
                        <span style="display:inline-flex; align-items:center; gap:6px;">${this.getPositiveIconSvg(18)} Conductas Positivas &middot; ${types.positivas.length}</span>
                    </button>
                    <button type="button" 
                            onclick="Views.Conducta._switchEditorTab('incidencias')"
                            style="padding:12px 16px; border-radius:12px; font-size:14px; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; transition:all 0.15s;
                                   ${!isPositivas ? 'background:#fef2f2; color:#b91c1c; border:2.5px solid #ef4444;' : 'background:#ffffff; color:#64748b; border:1.5px solid #cbd5e1;'}">
                        <span style="display:inline-flex; align-items:center; gap:6px;">${this.getJudgeGavelImg(22)} Incidencias Disciplinarias &middot; ${types.incidencias.length}</span>
                    </button>
                </div>

                <!-- Lista de items -->
                <div style="margin-bottom:24px;">
                    ${isPositivas ? this._renderTypesList(types.positivas, 'positiva') : this._renderTypesIncidenciasList(types.incidencias)}
                </div>
            </div>

            <!-- Footer Sticky -->
            <footer style="background:#ffffff; border-top:1.5px solid #e2e8f0; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-shrink:0; box-shadow:0 -2px 10px rgba(0,0,0,0.04); z-index:10; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:16px;">
                    <button type="button" onclick="Views.Conducta._promptNewType()" style="background:#047857; color:#fff; border:none; font-size:13px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px; padding:9px 16px; border-radius:10px; box-shadow:0 2px 6px rgba(4,120,87,0.25);">
                        <i data-lucide="plus-circle" style="width:16px; height:16px;"></i>
                        <span>Nuevo tipo</span>
                    </button>
                    <button type="button" onclick="Views.Conducta._confirmRestoreDefaults()" style="background:none; border:none; color:#64748b; font-size:12.5px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px; padding:6px 0;">
                        <i data-lucide="rotate-ccw" style="width:15px; height:15px;"></i>
                        <span>Restaurar catálogo SACE por defecto</span>
                    </button>
                </div>

                <button type="button" onclick="UI.closeModal()" class="btn btn-primary" style="background:#047857; color:#fff; border:none; font-weight:900; font-size:13px; padding:10px 24px; border-radius:10px; cursor:pointer;">
                    ACEPTAR
                </button>
            </footer>
        </div>`;

        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    _switchEditorTab(tab) {
        this._editorActiveTab = tab;
        this.openTypesEditor();
    },

    _renderTypesList(items, category) {
        return items.map(item => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:9px 12px; background:#fff; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:6px; gap:10px; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                    <div style="width:30px; height:30px; border-radius:50%; background:#dcfce7; color:#15803d; display:grid; place-items:center; flex-shrink:0;">
                        <i data-lucide="${item.icono || 'check'}" style="width:15px; height:15px;"></i>
                    </div>
                    <div style="min-width:0;">
                        <div style="font-size:12.5px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.nombre}</div>
                        <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap; margin-top:3px;">
                            ${(item.aspectos || ['espiritu_trabajo']).map(k => {
                                const m = this.getAspectMeta(k);
                                return `<span style="background:${m.bg}; color:${m.color}; border:1px solid ${m.border}; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:999px;">${m.shortLabel}</span>`;
                            }).join('')}
                        </div>
                    </div>
                </div>
                <div style="display:inline-flex; align-items:center; gap:4px; flex-shrink:0;">
                    <button type="button" onclick="Views.Conducta._promptEditType('${item.id}', '${category}')" style="background:none; border:none; color:#64748b; cursor:pointer; width:28px; height:28px; border-radius:6px; display:grid; place-items:center;" title="Editar nombre y aspectos SACE">
                        <i data-lucide="edit-2" style="width:14px; height:14px;"></i>
                    </button>
                    <button type="button" onclick="Views.Conducta._deleteType('${item.id}', '${category}')" style="background:none; border:none; color:#ef4444; cursor:pointer; width:28px; height:28px; border-radius:6px; display:grid; place-items:center;" title="Eliminar">
                        <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
                    </button>
                </div>
            </div>
        `).join('');
    },

    _renderTypesIncidenciasList(items) {
        const leves = items.filter(i => i.categoria === 'leve');
        const graves = items.filter(i => i.categoria === 'grave');
        const muyGraves = items.filter(i => i.categoria === 'muy_grave');

        const renderSection = (title, iconPrefix, list) => {
            if (list.length === 0) return '';
            return `
            <div style="margin-bottom:12px;">
                <div style="font-size:10.5px; font-weight:900; color:#991b1b; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px; display:flex; align-items:center; gap:5px;">
                    <span>${iconPrefix}</span>
                    <span>${title}</span>
                </div>
                ${list.map(item => `
                    <div style="display:flex; align-items:center; justify-content:space-between; padding:9px 12px; background:#fff; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:6px; gap:10px; flex-wrap:wrap;">
                        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                            <div style="width:30px; height:30px; border-radius:50%; background:#fee2e2; color:#b91c1c; display:grid; place-items:center; flex-shrink:0;">
                                <i data-lucide="${item.icono || 'alert-triangle'}" style="width:15px; height:15px;"></i>
                            </div>
                            <div style="min-width:0;">
                                <div style="font-size:12.5px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.nombre}</div>
                                <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap; margin-top:3px;">
                                    ${(item.aspectos || ['moralidad']).map(k => {
                                        const m = this.getAspectMeta(k);
                                        return `<span style="background:${m.bg}; color:${m.color}; border:1px solid ${m.border}; font-size:9.5px; font-weight:800; padding:1px 6px; border-radius:999px;">${m.shortLabel}</span>`;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                        <div style="display:inline-flex; align-items:center; gap:4px; flex-shrink:0;">
                            <button type="button" onclick="Views.Conducta._promptEditType('${item.id}', 'incidencia')" style="background:none; border:none; color:#64748b; cursor:pointer; width:28px; height:28px; border-radius:6px; display:grid; place-items:center;" title="Editar nombre y aspectos SACE">
                                <i data-lucide="edit-2" style="width:14px; height:14px;"></i>
                            </button>
                            <button type="button" onclick="Views.Conducta._deleteType('${item.id}', 'incidencia')" style="background:none; border:none; color:#ef4444; cursor:pointer; width:28px; height:28px; border-radius:6px; display:grid; place-items:center;" title="Eliminar">
                                <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>`;
        };

        return `
            ${renderSection('LEVE · Olvidos y conductas que no impiden la clase', this.getSeverityIndicatorSvg(1), leves)}
            ${renderSection('GRAVE · Interrumpe la clase o falta al respeto', this.getSeverityIndicatorSvg(2), graves)}
            ${renderSection('MUY GRAVE · Agresiones, daños o situaciones serias', this.getSeverityIndicatorSvg(3), muyGraves)}
        `;
    },

    _promptNewType(editItem = null, editCategory = null) {
        const isPos = editCategory ? (editCategory === 'positiva') : (this._editorActiveTab === 'positivas');
        const selectedAspects = new Set(editItem && Array.isArray(editItem.aspectos) ? editItem.aspectos : [isPos ? 'espiritu_trabajo' : 'moralidad']);

        let html = `
        <div style="padding:10px 4px;">
            <h4 style="font-size:16px; font-weight:800; margin-bottom:12px;">${editItem ? 'Editar' : 'Nuevo'} tipo de conducta (${isPos ? 'Positiva' : 'Incidencia'})</h4>
            <div style="margin-bottom:12px;">
                <label style="display:block; font-size:11px; font-weight:800; color:#475569; margin-bottom:4px;">Nombre del comportamiento</label>
                <input type="text" id="new-type-nombre" value="${editItem ? editItem.nombre.replace(/"/g, '&quot;') : ''}" placeholder="Ej: Participa activamente en clase" style="width:100%; padding:8px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:13px; box-sizing:border-box;">
            </div>
            ${!isPos ? `
            <div style="margin-bottom:14px;">
                <label style="display:block; font-size:11px; font-weight:800; color:#475569; margin-bottom:4px;">Severidad de la incidencia</label>
                <select id="new-type-severidad" style="width:100%; padding:8px 12px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:13px; box-sizing:border-box;">
                    <option value="leve" ${editItem && editItem.categoria === 'leve' ? 'selected' : ''}>[Nivel 1] LEVE (Olvidos)</option>
                    <option value="grave" ${(!editItem || editItem.categoria === 'grave') ? 'selected' : ''}>[Nivel 2] GRAVE (Interrupción / Falta de respeto)</option>
                    <option value="muy_grave" ${editItem && editItem.categoria === 'muy_grave' ? 'selected' : ''}>[Nivel 3] MUY GRAVE (Agresiones / Daños)</option>
                </select>
            </div>
            ` : ''}
            <div style="margin-bottom:14px;">
                <label style="display:block; font-size:11px; font-weight:800; color:#475569; margin-bottom:6px;">Aspectos de la Personalidad SACE con los que se relaciona</label>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                    ${this.SACE_ASPECTOS.map(a => `
                        <label style="display:flex; align-items:center; gap:6px; padding:7px 10px; background:${a.bg}; border:1px solid ${a.border}; border-radius:8px; font-size:11.5px; font-weight:800; color:${a.color}; cursor:pointer;">
                            <input type="checkbox" class="new-type-aspect-chk" value="${a.key}" ${selectedAspects.has(a.key) ? 'checked' : ''} style="accent-color:${a.color}; width:15px; height:15px;">
                            <span>${a.shortLabel}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
                <button type="button" class="btn btn-sm btn-secondary" onclick="Views.Conducta.openTypesEditor()">Volver</button>
                <button type="button" class="btn btn-sm btn-primary" onclick="Views.Conducta._saveNewTypeSubmit('${isPos ? 'positiva' : 'incidencia'}', '${editItem ? editItem.id : ''}')">${editItem ? 'Guardar Cambios' : 'Crear Tipo'}</button>
            </div>
        </div>`;
        UI.modal(editItem ? 'Editar Tipo de Conducta' : 'Nuevo Tipo de Conducta', html);
    },

    _saveNewTypeSubmit(category, existingId = '') {
        const nameInput = document.getElementById('new-type-nombre');
        const name = nameInput ? nameInput.value.trim() : '';
        if (!name) {
            UI.toast('Escribe un nombre para el comportamiento', 'warning');
            return;
        }

        const checkedAspects = Array.from(document.querySelectorAll('.new-type-aspect-chk:checked')).map(el => el.value);
        if (checkedAspects.length === 0) {
            checkedAspects.push(category === 'positiva' ? 'espiritu_trabajo' : 'moralidad');
        }

        let cat = category;
        let nivel = 1;
        let puntos = 1;
        if (category !== 'positiva') {
            const sevInput = document.getElementById('new-type-severidad');
            cat = sevInput ? sevInput.value : 'grave';
            nivel = cat === 'leve' ? 1 : (cat === 'grave' ? 2 : 3);
            puntos = -nivel;
        }

        const newObj = {
            id: existingId || undefined,
            nombre: name,
            categoria: cat,
            icono: category === 'positiva' ? 'check' : 'alert-triangle',
            nivel: nivel,
            puntos: puntos,
            aspectos: checkedAspects
        };

        Store.saveConductType(newObj);
        UI.toast(existingId ? 'Tipo de conducta actualizado' : 'Tipo de conducta creado', 'success');
        this.openTypesEditor();
    },

    _promptEditType(typeId, category) {
        const types = Store.getConductTypes();
        const list = category === 'positiva' ? types.positivas : types.incidencias;
        const item = list.find(t => t.id === typeId);
        if (!item) return;
        this._promptNewType(item, category);
    },

    _deleteType(typeId, category) {
        if (!confirm('¿Deseas eliminar este tipo de conducta de la lista?')) return;
        Store.deleteConductType(typeId, category);
        UI.toast('Tipo eliminado', 'info');
        this.openTypesEditor();
    },

    _confirmRestoreDefaults() {
        if (!confirm('¿Restaurar los tipos positivos e incidencias con sus relaciones SACE por defecto?')) return;
        Store.resetConductTypes();
        UI.toast('Tipos restaurados a valores de fábrica', 'success');
        this.openTypesEditor();
    },

    // =========================================================================
    // REGISTRO EN LOTE (Multi-Selección de Alumnos)
    // =========================================================================
    openBatchRecordModal() {
        if (this._selectedStudentIds.size === 0) {
            UI.toast('No has seleccionado ningún alumno', 'warning');
            return;
        }

        const types = Store.getConductTypes();
        const count = this._selectedStudentIds.size;

        const content = `
        <div class="conducta-batch-modal-fullscreen" data-fullscreen="true" style="display:flex; flex-direction:column; height:100vh; max-height:100vh; width:100%; max-width:100%; box-sizing:border-box; overflow-x:hidden; background:#f8fafc; color:#0f172a; overflow:hidden;">
            <header style="background:#ffffff; border-bottom:1.5px solid #e2e8f0; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-shrink:0; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
                <div style="display:flex; align-items:center; gap:14px;">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-sm btn-secondary" style="height:36px; padding:0 14px; font-weight:800; font-size:12px; border-radius:9px; background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i data-lucide="arrow-left" style="width:15px; height:15px;"></i> Volver
                    </button>
                    <div>
                        <span class="badge" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-weight:800; font-size:10px; padding:2px 8px; border-radius:6px; text-transform:uppercase;">Acción Grupal</span>
                        <h3 style="font-size:16px; font-weight:900; margin:2px 0 0 0; color:#0f172a;">Anotar Conducta Masiva a ${count} Alumnos Seleccionados</h3>
                    </div>
                </div>
                <button type="button" class="modal-close" onclick="UI.closeModal()" title="Cerrar ventana" aria-label="Cerrar">✕</button>
            </header>

            <div style="flex:1 1 auto; overflow-y:auto; padding:24px 28px; max-width:820px; margin:0 auto; width:100%; box-sizing:border-box;">
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:20px; box-shadow:0 1px 3px rgba(0,0,0,0.02); margin-bottom:16px;">
                    <p style="font-size:13px; color:#475569; margin:0 0 16px 0;">
                        Selecciona el tipo de conducta que se registrará simultáneamente en el expediente de los <b>${count} alumnos</b> elegidos.
                    </p>

                    <div style="margin-bottom:18px;">
                        <label style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:6px;">Tipo de Conducta Oficial</label>
                        <select id="batch-conduct-type-select" style="width:100%; padding:10px 14px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:13px; font-weight:800; background:#ffffff; color:#0f172a;">
                            <optgroup label="Conductas Positivas (${types.positivas.length})">
                                ${types.positivas.map(p => `<option value="pos_${p.id}">[+] ${p.nombre}</option>`).join('')}
                            </optgroup>
                            <optgroup label="Incidencias Disciplinarias (${types.incidencias.length})">
                                ${types.incidencias.map(i => `<option value="inc_${i.id}">[-] [${i.categoria.toUpperCase()}] ${i.nombre}</option>`).join('')}
                            </optgroup>
                        </select>
                    </div>

                    <div style="margin-bottom:16px;">
                        <label style="display:block; font-size:12px; font-weight:800; color:#334155; margin-bottom:6px;">Comentario u Observación adicional (opcional)</label>
                        <textarea id="batch-conduct-comentario" rows="3" placeholder="Detalle de la actividad, acuerdo o situación grupal..." style="width:100%; padding:10px 14px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:12.5px; box-sizing:border-box; outline:none; font-family:inherit;"></textarea>
                    </div>
                </div>
            </div>

            <footer style="background:#ffffff; border-top:1.5px solid #e2e8f0; padding:12px 28px; display:flex; align-items:center; justify-content:flex-end; gap:12px; flex-shrink:0;">
                <button type="button" class="btn btn-sm" onclick="UI.closeModal()" style="height:36px; padding:0 18px; font-weight:800; border-radius:9px; background:#f1f5f9; color:#475569; border:none; cursor:pointer;">Cancelar</button>
                <button type="button" class="btn btn-sm btn-primary" onclick="Views.Conducta._executeBatchSubmit()" style="height:36px; padding:0 22px; font-weight:900; border-radius:9px; background:#047857; color:#fff; border:none; cursor:pointer;">
                    Guardar para ${count} Alumnos
                </button>
            </footer>
        </div>`;

        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    _executeBatchSubmit() {
        const select = document.getElementById('batch-conduct-type-select');
        if (!select) return;
        const val = select.value;
        const types = Store.getConductTypes();

        let chosen = null;
        if (val.startsWith('pos_')) {
            const tid = val.replace('pos_', '');
            chosen = types.positivas.find(t => t.id === tid);
        } else {
            const tid = val.replace('inc_', '');
            chosen = types.incidencias.find(t => t.id === tid);
        }

        if (!chosen) return;

        const course = this._getCourse();
        const comEl = document.getElementById('batch-conduct-comentario');
        const comentario = comEl ? comEl.value.trim() : '';
        const now = new Date();
        const fecha = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const hora = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        this._selectedStudentIds.forEach(studentId => {
            Store.saveConductRecord({
                cursoId: course ? course.id : null,
                estudianteId: studentId,
                fecha: fecha,
                hora: hora,
                tipo: chosen.categoria,
                tipoId: chosen.id,
                nombre: chosen.nombre,
                icono: chosen.icono,
                puntos: chosen.puntos || (chosen.categoria === 'positiva' ? 1 : -1),
                aspectos: Array.isArray(chosen.aspectos) ? [...chosen.aspectos] : ['espiritu_trabajo'],
                comentario: comentario
            });
        });

        UI.toast(`Conducta registrada para ${this._selectedStudentIds.size} alumnos`, 'success');
        if (typeof UI !== 'undefined' && UI.playSound) UI.playSound('success');

        this.toggleMultiSelectMode();
        if (course) this.openGridModal(course.id);
    },

    // =========================================================================
    // MODAL 4: REPORTE OFICIAL SACE DE PERSONALIDAD POR PARCIAL (IMAGEN 1)
    // =========================================================================
    _getInstitutionalSaceMeta(course) {
        const centro = course?.centroEducativo || Store.data?.configAcademica?.centroEducativo || 'CENTRO DE EDUCACIÓN BÁSICA / MEDIA';
        const gradoRaw = String(course?.grado || '').toUpperCase();
        let cursoNombre = gradoRaw || 'SEPTIMO GRADO';
        if (gradoRaw.includes('7')) cursoNombre = 'SEPTIMO GRADO';
        else if (gradoRaw.includes('8')) cursoNombre = 'OCTAVO GRADO';
        else if (gradoRaw.includes('9')) cursoNombre = 'NOVENO GRADO';
        else if (gradoRaw.includes('10')) cursoNombre = 'DECIMO GRADO';
        else if (gradoRaw.includes('11')) cursoNombre = 'UNDECIMO GRADO';
        else if (gradoRaw.includes('12')) cursoNombre = 'DUODECIMO GRADO';

        const modalidad = course?.modalidad || ((gradoRaw.includes('10') || gradoRaw.includes('11') || gradoRaw.includes('12')) ? 'EDUCACION MEDIA' : 'EDUCACION BASICA');
        const seccion = course?.seccion || '1';
        return { centro: String(centro).toUpperCase(), modalidad: String(modalidad).toUpperCase(), cursoNombre, seccion: String(seccion) };
    },

    openSacePersonalityReportModal(courseId, parcialNumOverride = null) {
        const course = this._getCourse(courseId);
        if (!course) {
            UI.toast('Selecciona un curso primero', 'warning');
            return;
        }
        if (parcialNumOverride) this._selectedParcialNum = Number(parcialNumOverride);
        const parcial = this._getActiveParcialObj(course.id, this._selectedParcialNum);
        const pNum = parcial.numero || 1;
        const students = this._getCourseStudents(course);
        const inst = this._getInstitutionalSaceMeta(course);
        const fmt = this._saceReportFormat || 'numero';

        const rowsData = students.map((s, idx) => {
            const ev = this.evaluateStudentPersonality(course.id, s.id, pNum);
            return { student: s, index: idx + 1, eval: ev };
        });

        const formatCell = (item) => {
            if (fmt === 'numero') return `${item.score}`;
            if (fmt === 'combinado') return `${item.score} - ${item.label}`;
            return item.label; // 'SOBRESALIENTE' | 'MUY BUENO' | 'BUENO'
        };

        const content = `
        <div class="sace-personalidad-modal-fullscreen" data-fullscreen="true" style="display:flex; flex-direction:column; height:100vh; max-height:100vh; width:100%; max-width:100%; box-sizing:border-box; overflow-x:hidden; background:#f8fafc; color:#0f172a; overflow:hidden;">
            <!-- Barra de Herramientas Ejecutiva (Diseño Integrado Aula 360) -->
            <header style="background:#ffffff; color:#0f172a; padding:12px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-shrink:0; flex-wrap:wrap; border-bottom:1px solid #e2e8f0; box-shadow:0 1px 4px rgba(0,0,0,0.03); z-index:10;">
                
                <!-- Lado Izquierdo: Volver y Título Oficial -->
                <div style="display:flex; align-items:center; gap:14px;">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-sm" style="height:36px; padding:0 14px; font-weight:800; font-size:12px; border-radius:9px; background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'">
                        <i data-lucide="arrow-left" style="width:15px; height:15px;"></i> Volver
                    </button>
                    <div>
                        <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                            <span class="badge" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-weight:800; font-size:10px; padding:1px 7px; border-radius:6px; text-transform:uppercase; letter-spacing:0.04em;">Formato Oficial SACE</span>
                            <span style="font-size:11px; color:#64748b; font-weight:600;">Secretaría de Educación de Honduras</span>
                        </div>
                        <h3 style="font-size:16px; font-weight:900; margin:0; color:#0f172a; line-height:1.2; letter-spacing:-0.01em;">
                            Cuadro de Personalidad &middot; <span style="color:#4f46e5;">${parcial.nombre.toUpperCase()}</span> &middot; <span style="font-weight:700; color:#475569;">${this._getCourseTitle(course)}</span>
                        </h3>
                    </div>
                </div>

                <!-- Lado Derecho: Controles Segmentados y Acciones -->
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                    
                    <!-- Selector Segmentado de Parcial (Idéntico a Cuadro Controlador y Asistencia) -->
                    <div style="display:inline-flex; align-items:center; gap:3px; background:#f1f5f9; padding:3px; border-radius:10px; border:1px solid #e2e8f0;">
                        ${[1, 2, 3, 4].map(num => {
                            const isSel = pNum === num;
                            const label = ['I Parcial', 'II Parcial', 'III Parcial', 'IV Parcial'][num - 1];
                            return `
                            <button type="button" onclick="Views.Conducta.openSacePersonalityReportModal('${course.id}', ${num})"
                                    style="border:none; border-radius:7px; padding:5px 12px; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.15s;
                                           ${isSel ? 'background:#4f46e5; color:#ffffff; box-shadow:0 2px 5px rgba(79,70,229,0.25);' : 'background:transparent; color:#64748b;'}"
                                    onmouseover="if (!${isSel}) this.style.background='rgba(0,0,0,0.05)';"
                                    onmouseout="if (!${isSel}) this.style.background='transparent';">
                                ${label}
                            </button>`;
                        }).join('')}
                    </div>

                    <!-- Selector Segmentado de Formato (Números / Texto SACE / Combinado) -->
                    <div style="display:inline-flex; align-items:center; gap:3px; background:#f1f5f9; padding:3px; border-radius:10px; border:1px solid #e2e8f0;" title="Cambiar formato de visualización en la tabla">
                        <button type="button" onclick="Views.Conducta._saceReportFormat = 'numero'; Views.Conducta.openSacePersonalityReportModal('${course.id}', ${pNum});"
                                style="border:none; border-radius:7px; padding:5px 11px; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.15s;
                                       ${fmt === 'numero' ? 'background:#0f172a; color:#ffffff; box-shadow:0 2px 5px rgba(15,23,42,0.2);' : 'background:transparent; color:#64748b;'}"
                                onmouseover="if ('${fmt}' !== 'numero') this.style.background='rgba(0,0,0,0.05)';"
                                onmouseout="if ('${fmt}' !== 'numero') this.style.background='transparent';">
                            🔢 Números (2, 3, 4)
                        </button>
                        <button type="button" onclick="Views.Conducta._saceReportFormat = 'texto'; Views.Conducta.openSacePersonalityReportModal('${course.id}', ${pNum});"
                                style="border:none; border-radius:7px; padding:5px 11px; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.15s;
                                       ${fmt === 'texto' ? 'background:#0f172a; color:#ffffff; box-shadow:0 2px 5px rgba(15,23,42,0.2);' : 'background:transparent; color:#64748b;'}"
                                onmouseover="if ('${fmt}' !== 'texto') this.style.background='rgba(0,0,0,0.05)';"
                                onmouseout="if ('${fmt}' !== 'texto') this.style.background='transparent';">
                            📝 Texto Oficial SACE
                        </button>
                        <button type="button" onclick="Views.Conducta._saceReportFormat = 'combinado'; Views.Conducta.openSacePersonalityReportModal('${course.id}', ${pNum});"
                                style="border:none; border-radius:7px; padding:5px 11px; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.15s;
                                       ${fmt === 'combinado' ? 'background:#0f172a; color:#ffffff; box-shadow:0 2px 5px rgba(15,23,42,0.2);' : 'background:transparent; color:#64748b;'}"
                                onmouseover="if ('${fmt}' !== 'combinado') this.style.background='rgba(0,0,0,0.05)';"
                                onmouseout="if ('${fmt}' !== 'combinado') this.style.background='transparent';">
                            🔤 Combinado
                        </button>
                    </div>

                    ${typeof UI !== 'undefined' && UI.renderReportZoomControls ? UI.renderReportZoomControls('sace-personality-sheet-printable', 'sace-pers-zoom-label') : ''}
                    <!-- Copiar para Macro SACE -->
                    <button type="button" onclick="Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum})" title="Copiar las 5 columnas de personalidad en formato TSV para pegar directamente en Excel con Ctrl+V" style="height:36px; padding:0 14px; font-weight:800; font-size:12px; border-radius:9px; background:#4f46e5; border:1px solid #4338ca; color:#ffffff; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(79,70,229,0.25); transition:all 0.15s;" onmouseover="this.style.background='#4338ca'" onmouseout="this.style.background='#4f46e5'">
                        <i data-lucide="copy" style="width:14px; height:14px;"></i> Copiar Macro SACE
                    </button>

                    <!-- Exportar a Excel SACE -->
                    <button type="button" onclick="Views.Conducta.exportSacePersonalityExcel('${course.id}', ${pNum})" title="Descargar archivo Excel oficial" style="height:36px; padding:0 14px; font-weight:800; font-size:12px; border-radius:9px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s;" onmouseover="this.style.background='#d1fae5'" onmouseout="this.style.background='#ecfdf5'">
                        <i data-lucide="file-spreadsheet" style="width:14px; height:14px;"></i> Excel (.xlsx)
                    </button>

                    <!-- Imprimir -->
                    <button type="button" onclick="Views.Conducta.printSacePersonalityReport('${course.id}', ${pNum})" title="Imprimir cuadro oficial" style="height:36px; padding:0 14px; font-weight:800; font-size:12px; border-radius:9px; background:#ffffff; color:#334155; border:1px solid #cbd5e1; cursor:pointer; display:inline-flex; align-items:center; gap:6px; transition:all 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='#ffffff'">
                        <i data-lucide="printer" style="width:14px; height:14px;"></i> Imprimir
                    </button>

                    <!-- Botón de Cerrar Modal -->
                    <button type="button" class="modal-close" onclick="UI.closeModal()" title="Cerrar ventana" aria-label="Cerrar">✕</button>
                </div>
            </header>

            <!-- Cuerpo del Reporte -->
            <div style="flex:1 1 auto; overflow-y:auto; padding:20px 24px 44px; box-sizing:border-box;">
                
                <!-- Banner Ejecutivo de Ponderación Inteligente Oficial (Escala SACE: 2, 3, 4) -->
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:12px 18px; margin-bottom:16px; box-shadow:0 1px 3px rgba(0,0,0,0.03); display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:8px; background:#eff6ff; color:#2563eb; flex-shrink:0;">
                            <i data-lucide="shield-check" style="width:17px; height:17px;"></i>
                        </span>
                        <div style="font-size:12px;">
                            <strong style="color:#0f172a;">Ponderación Integral Oficial SACE:</strong>
                            <span style="color:#64748b; margin-left:4px;">Asistencia, Cumplimiento de Tareas, Calidad de Trabajos y Conductas Semanales. Clic en un alumno para auditar o ajustar.</span>
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; font-weight:800; font-size:11px;">
                        <span style="background:#dcfce7; color:#15803d; padding:3px 10px; border-radius:6px; border:1px solid #86efac;">4 = SOBRESALIENTE</span>
                        <span style="background:#e0f2fe; color:#0369a1; padding:3px 10px; border-radius:6px; border:1px solid #7dd3fc;">3 = MUY BUENO</span>
                        <span style="background:#fef3c7; color:#b45309; padding:3px 10px; border-radius:6px; border:1px solid #fcd34d;">2 = BUENO</span>
                    </div>
                </div>

                <!-- Contenedor Hoja Blanca SACE -->
                <div id="sace-personality-sheet-printable" style="background:#ffffff; border:1px solid #cbd5e1; border-radius:12px; padding:24px; box-shadow:0 4px 12px rgba(15,23,42,0.04); overflow-x:auto;">
                    
                    <!-- Recuadro Superior INFORMACIÓN (Idéntico a Formato Oficial SACE) -->
                    <table style="border-collapse:collapse; width:100%; max-width:680px; margin-bottom:20px; font-family:Arial, sans-serif; font-size:12px; color:#000;">
                        <thead>
                            <tr>
                                <th colspan="2" style="border:1.5px solid #000; padding:6px 10px; text-align:center; font-weight:900; background:#f8fafc; letter-spacing:0.04em;">
                                    INFORMACIÓN
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 10px; font-weight:700; width:140px; background:#f8fafc;">CENTRO</td>
                                <td style="border:1px solid #000; padding:5px 10px;">${inst.centro}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 10px; font-weight:700; background:#f8fafc;">MODALIDAD</td>
                                <td style="border:1px solid #000; padding:5px 10px;">${inst.modalidad}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 10px; font-weight:700; background:#f8fafc;">CURSO</td>
                                <td style="border:1px solid #000; padding:5px 10px;">${inst.cursoNombre}</td>
                            </tr>
                            <tr>
                                <td style="border:1px solid #000; padding:5px 10px; font-weight:700; background:#f8fafc;">SECCIÓN</td>
                                <td style="border:1px solid #000; padding:5px 10px;">${inst.seccion}</td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- Tabla Principal INFORMACIÓN DEL ALUMNO + PERSONALIDAD (PARCIAL X) -->
                    <table style="border-collapse:collapse; width:100%; font-family:Arial, sans-serif; font-size:11.5px; color:#000;">
                        <thead>
                            <tr>
                                <th colspan="4" style="border:1.5px solid #000; padding:7px 8px; text-align:center; font-weight:900; background:#f1f5f9;">
                                    INFORMACIÓN DEL ALUMNO
                                </th>
                                <th colspan="5" style="border:1.5px solid #000; padding:7px 8px; text-align:center; font-weight:900; background:#f1f5f9;">
                                    PERSONALIDAD (PARCIAL ${parcial.romano || pNum})
                                </th>
                                <th rowspan="2" class="no-print" style="border:1.5px solid #000; padding:7px 8px; text-align:center; font-weight:900; background:#ecfdf5; color:#065f46; width:95px;">
                                    PROMEDIO<br>(2-4)
                                </th>
                            </tr>
                            <tr style="background:#f8fafc;">
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:36px;">No</th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:64px;">TIPO ID</th>
                                <th style="border:1.5px solid #000; padding:6px 8px; text-align:center; font-weight:800; width:125px;">IDENTIDAD</th>
                                <th style="border:1.5px solid #000; padding:6px 10px; text-align:left; font-weight:800; min-width:280px; white-space:nowrap;">NOMBRE</th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:135px;">
                                    <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
                                        <span>PUNTUALIDAD</span>
                                        <button type="button" class="no-print" onclick="event.stopPropagation(); Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum}, 'puntualidad')" title="Copiar columna Puntualidad para Macro SACE" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; cursor:pointer; color:#475569; display:inline-flex; align-items:center; transition:all 0.15s;" onmouseover="this.style.background='#4f46e5'; this.style.color='#ffffff'; this.style.borderColor='#4f46e5';" onmouseout="this.style.background='#f1f5f9'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';">
                                            <i data-lucide="copy" style="width:11px; height:11px;"></i>
                                        </button>
                                    </div>
                                </th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:155px;">
                                    <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
                                        <span>ESPÍRITU DE TRABAJO</span>
                                        <button type="button" class="no-print" onclick="event.stopPropagation(); Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum}, 'espiritu_trabajo')" title="Copiar columna Espíritu de Trabajo para Macro SACE" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; cursor:pointer; color:#475569; display:inline-flex; align-items:center; transition:all 0.15s;" onmouseover="this.style.background='#4f46e5'; this.style.color='#ffffff'; this.style.borderColor='#4f46e5';" onmouseout="this.style.background='#f1f5f9'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';">
                                            <i data-lucide="copy" style="width:11px; height:11px;"></i>
                                        </button>
                                    </div>
                                </th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:165px;">
                                    <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
                                        <span>ORDEN Y PRESENTACIÓN</span>
                                        <button type="button" class="no-print" onclick="event.stopPropagation(); Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum}, 'orden_presentacion')" title="Copiar columna Orden y Presentación para Macro SACE" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; cursor:pointer; color:#475569; display:inline-flex; align-items:center; transition:all 0.15s;" onmouseover="this.style.background='#4f46e5'; this.style.color='#ffffff'; this.style.borderColor='#4f46e5';" onmouseout="this.style.background='#f1f5f9'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';">
                                            <i data-lucide="copy" style="width:11px; height:11px;"></i>
                                        </button>
                                    </div>
                                </th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:135px;">
                                    <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
                                        <span>SOCIABILIDAD</span>
                                        <button type="button" class="no-print" onclick="event.stopPropagation(); Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum}, 'sociabilidad')" title="Copiar columna Sociabilidad para Macro SACE" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; cursor:pointer; color:#475569; display:inline-flex; align-items:center; transition:all 0.15s;" onmouseover="this.style.background='#4f46e5'; this.style.color='#ffffff'; this.style.borderColor='#4f46e5';" onmouseout="this.style.background='#f1f5f9'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';">
                                            <i data-lucide="copy" style="width:11px; height:11px;"></i>
                                        </button>
                                    </div>
                                </th>
                                <th style="border:1.5px solid #000; padding:6px 6px; text-align:center; font-weight:800; width:135px;">
                                    <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
                                        <span>MORALIDAD</span>
                                        <button type="button" class="no-print" onclick="event.stopPropagation(); Views.Conducta.copySacePersonalityMacro('${course.id}', ${pNum}, 'moralidad')" title="Copiar columna Moralidad para Macro SACE" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; cursor:pointer; color:#475569; display:inline-flex; align-items:center; transition:all 0.15s;" onmouseover="this.style.background='#4f46e5'; this.style.color='#ffffff'; this.style.borderColor='#4f46e5';" onmouseout="this.style.background='#f1f5f9'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';">
                                            <i data-lucide="copy" style="width:11px; height:11px;"></i>
                                        </button>
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsData.length === 0 ? `
                                <tr>
                                    <td colspan="10" style="border:1px solid #000; padding:20px; text-align:center; color:#64748b;">
                                        No hay alumnos matriculados en este curso.
                                    </td>
                                </tr>
                            ` : rowsData.map(row => {
                                const s = row.student;
                                const isInactive = s.estadoMatricula === 'Desertor' || s.estadoMatricula === 'Traslado' || s.estadoMatricula === 'Inactivo';
                                const ev = isInactive ? null : row.eval;
                                const aPunt = ev ? ev.aspects.puntualidad : null;
                                const aEsp  = ev ? ev.aspects.espiritu_trabajo : null;
                                const aOrd  = ev ? ev.aspects.orden_presentacion : null;
                                const aSoc  = ev ? ev.aspects.sociabilidad : null;
                                const aMor  = ev ? ev.aspects.moralidad : null;

                                const renderCell = (aspObj) => {
                                    if (isInactive || !aspObj) {
                                        return `<td style="border:1px solid #000; padding:5px 8px; text-align:center; color:#94a3b8; font-weight:700; background:#f8fafc; cursor:not-allowed;">—</td>`;
                                    }
                                    return `
                                    <td onclick="Views.Conducta.openStudentPersonalityAuditModal('${s.id}', '${course.id}', ${pNum})"
                                        title="Clic para auditar o ajustar (${aspObj.shortLabel}: ${aspObj.rawScore} -> ${aspObj.score} ${aspObj.label})"
                                        style="border:1px solid #000; padding:5px 8px; text-align:center; font-weight:${aspObj.score === 4 ? '800' : '600'}; cursor:pointer; background:${aspObj.isManual ? '#fefce8' : '#ffffff'}; color:#000000; transition:background 0.12s;"
                                        onmouseover="this.style.background='#f0fdf4'"
                                        onmouseout="this.style.background='${aspObj.isManual ? '#fefce8' : '#ffffff'}'">
                                        ${formatCell(aspObj)}${aspObj.isManual ? ' *' : ''}
                                    </td>`;
                                };

                                const stBadge = isInactive ? ` <span style="font-size:9px; font-weight:800; color:${s.estadoMatricula === 'Desertor' ? '#b91c1c' : '#b45309'}; border:1px solid currentColor; padding:1px 4px; border-radius:4px;">${s.estadoMatricula}</span>` : '';
                                const overallCell = isInactive ? `
                                    <td class="no-print" style="border:1px solid #000; padding:5px 8px; text-align:center; font-weight:900; background:#f8fafc; color:${s.estadoMatricula === 'Desertor' ? '#b91c1c' : '#b45309'};">
                                        ${s.estadoMatricula ? s.estadoMatricula.toUpperCase() : 'INACTIVO'}
                                    </td>
                                ` : `
                                    <td class="no-print" onclick="Views.Conducta.openStudentPersonalityAuditModal('${s.id}', '${course.id}', ${pNum})" style="border:1px solid #000; padding:5px 8px; text-align:center; font-weight:900; cursor:pointer; background:${ev.overallBg}; color:${ev.overallColor};">
                                        ${ev.avgScore} (${ev.overallRounded})
                                    </td>
                                `;

                                return `
                                <tr style="background:#ffffff; ${isInactive ? 'opacity:0.75;' : ''}">
                                    <td style="border:1px solid #000; padding:5px 6px; text-align:center;">${row.index}</td>
                                    <td style="border:1px solid #000; padding:5px 6px; text-align:center;">${s.tipoId || 'HND'}</td>
                                    <td style="border:1px solid #000; padding:5px 8px; text-align:center; font-family:monospace; font-size:11.5px;">${s.identidad || ''}</td>
                                    <td ${isInactive ? '' : `onclick="Views.Conducta.openStudentPersonalityAuditModal('${s.id}', '${course.id}', ${pNum})"`} style="border:1px solid #000; padding:5px 10px; font-weight:700; cursor:${isInactive ? 'not-allowed' : 'pointer'}; color:#0f172a; text-transform:uppercase; white-space:nowrap;" title="${s.nombreCompleto}">
                                        <span style="${isInactive ? 'text-decoration:line-through; color:#64748b;' : ''}">${s.nombreCompleto || ''}</span>${stBadge}
                                    </td>
                                    ${renderCell(aPunt)}
                                    ${renderCell(aEsp)}
                                    ${renderCell(aOrd)}
                                    ${renderCell(aSoc)}
                                    ${renderCell(aMor)}
                                    ${overallCell}
                                </tr>`;}).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>`;

        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    // =========================================================================
    // MODAL 5: AUDITORÍA Y PONDERACIÓN DETALLADA POR ALUMNO (SEMANAL + AUTOMÁTICA)
    // =========================================================================
    _switchAuditTab(tabKey) {
        document.querySelectorAll('.au2-tab').forEach(btn => {
            const active = btn.getAttribute('data-au-tab') === tabKey;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('.au2-panel').forEach(panel => {
            panel.classList.toggle('is-active', panel.getAttribute('data-au-panel') === tabKey);
        });
    },

    openStudentPersonalityAuditModal(studentId, courseId, parcialNumOverride = null) {
        const course = this._getCourse(courseId);
        const student = this._getStudent(studentId);
        if (!course || !student) return;

        const ev = this.evaluateStudentPersonality(course.id, student.id, parcialNumOverride);
        const m = ev.metrics;

        // Historial completo de conductas del alumno en el parcial
        const allStudentConduct = (typeof Store.getConductRecords === 'function')
            ? Store.getConductRecords(course.id, student.id)
            : [];
        const parcialConduct = allStudentConduct.filter(r => {
            if (!r.fecha) return true;
            return r.fecha >= ev.fechaInicio && r.fecha <= ev.fechaFin;
        });

        const initials = (typeof Utils !== 'undefined' && Utils.getInitials) ? Utils.getInitials(student.nombreCompleto) : (student.nombreCompleto || 'SS').substring(0, 2).toUpperCase();
        const avatarHtml = (typeof StudentAvatars !== 'undefined' && StudentAvatars.getAvatarHtml)
            ? StudentAvatars.getAvatarHtml(student, 34)
            : initials;

        const content = `
        <div class="cm2-shell" data-fullscreen="true">
            <!-- HEADER STICKY DE 1 FILA -->
            <header class="cm2-hdr">
                <div class="cm2-hdr-id">
                    <div class="cm2-avatar">${avatarHtml}</div>
                    <div class="cm2-hdr-text">
                        <h2 class="cm2-hdr-name">${student.nombreCompleto}</h2>
                        <div class="cm2-hdr-sub">Desglose SACE &middot; Parcial ${ev.parcialRomano} &middot; ${this._getCourseTitle(course)}</div>
                    </div>
                </div>
                <div class="cm2-hdr-right">
                    <div class="cm2-score-pill" style="background:${ev.overallBg}; color:${ev.overallColor}; border:1.5px solid ${ev.overallBorder}; cursor:default;">
                        <i data-lucide="shield-check" style="width:12px; height:12px;"></i>
                        <span>${ev.avgScore}</span>
                        <span class="cm2-score-txt">&middot; ${ev.overallLabel}</span>
                    </div>
                    <button type="button" class="cm2-close-btn" onclick="UI.closeModal()" title="Cerrar">&times;</button>
                </div>
            </header>

            <!-- 3 PESTAÑAS LIMPIAS (SIN SCROLL HORIZONTAL) -->
            <nav class="au2-tabs" role="tablist">
                <button type="button" role="tab" aria-selected="true" class="au2-tab is-active" data-au-tab="ajustar" onclick="Views.Conducta._switchAuditTab('ajustar')">
                    <i data-lucide="sliders" style="width:13px; height:13px;"></i>
                    <span>Ajustar (5)</span>
                </button>
                <button type="button" role="tab" aria-selected="false" class="au2-tab" data-au-tab="factores" onclick="Views.Conducta._switchAuditTab('factores')">
                    <i data-lucide="cpu" style="width:13px; height:13px;"></i>
                    <span>Factores</span>
                </button>
                <button type="button" role="tab" aria-selected="false" class="au2-tab" data-au-tab="historial" onclick="Views.Conducta._switchAuditTab('historial')">
                    <i data-lucide="clipboard-list" style="width:13px; height:13px;"></i>
                    <span>Historial (${parcialConduct.length})</span>
                </button>
            </nav>

            <!-- CUERPO CON SCROLL VERTICAL LIMPIO -->
            <div class="cm2-body">
                <!-- PANEL 1: AJUSTAR 5 ASPECTOS SACE (PREDETERMINADO) -->
                <section class="au2-panel is-active" data-au-panel="ajustar">
                    <div style="font-size:11px; color:#64748b; font-weight:600; margin-bottom:10px; line-height:1.35;">
                        Escala oficial SACE: <b>4 Sobresaliente</b> &middot; <b>3 Muy Bueno</b> &middot; <b>2 Bueno</b>. Deja en Automático o ajusta manualmente.
                    </div>
                    ${this.SACE_ASPECTOS.map(asp => {
                        const a = ev.aspects[asp.key];
                        const recordsForAspect = a.records || [];
                        return `
                        <div class="au2-aspect-card">
                            <div class="au2-aspect-top">
                                <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                    <span style="display:grid; place-items:center; width:28px; height:28px; border-radius:8px; background:${asp.bg}; color:${asp.color}; flex-shrink:0;">
                                        <i data-lucide="${asp.icon}" style="width:14px; height:14px;"></i>
                                    </span>
                                    <div style="min-width:0;">
                                        <div style="font-size:12.5px; font-weight:900; color:#0f172a; line-height:1.2;">${asp.shortLabel}</div>
                                        <div style="font-size:10.5px; font-weight:800; color:${a.color};">Base: ${a.rawScore} &rarr; ${a.autoScore} (${a.label})</div>
                                    </div>
                                </div>
                                <div class="cm2-sace-score" style="background:${a.bg}; color:${a.color}; border:1.5px solid ${a.border};">
                                    ${a.score}
                                </div>
                            </div>

                            <select class="sace-manual-override-select au2-aspect-sel" data-aspect="${asp.key}" style="background:${a.isManual ? '#fefce8' : '#ffffff'};">
                                <option value="auto" ${!a.isManual ? 'selected' : ''}>Automático (${a.autoScore} - ${this.getSaceScoreMeta(a.autoScore).label})</option>
                                <option value="4" ${a.isManual && a.manualScore === 4 ? 'selected' : ''}>4 - SOBRESALIENTE (Manual)</option>
                                <option value="3" ${a.isManual && a.manualScore === 3 ? 'selected' : ''}>3 - MUY BUENO (Manual)</option>
                                <option value="2" ${a.isManual && a.manualScore === 2 ? 'selected' : ''}>2 - BUENO (Manual)</option>
                            </select>

                            <div class="au2-aspect-meta">
                                <div><strong style="color:#0f172a;">Cálculo:</strong> ${a.autoSummary}</div>
                                <div style="margin-top:2px;"><strong style="color:#0f172a;">Conductas:</strong> +${a.posCount} pos. (${a.posWeeksCount} sem.) / -${a.incCount} inc. (${a.leveCount}L, ${a.graveCount}G, ${a.muyGraveCount}MG)</div>
                                ${recordsForAspect.length > 0 ? `
                                    <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:6px;">
                                        ${recordsForAspect.map(r => `
                                            <span style="background:${r.tipo === 'positiva' ? '#dcfce7' : '#fee2e2'}; color:${r.tipo === 'positiva' ? '#15803d' : '#b91c1c'}; border:1px solid ${r.tipo === 'positiva' ? '#86efac' : '#fca5a5'}; padding:1px 6px; border-radius:6px; font-size:10px; font-weight:700;">
                                                ${r.tipo === 'positiva' ? '+' : '-'} ${r.nombre} (${this._fmtHNDate(r.fecha)})
                                            </span>
                                        `).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        </div>`;
                    }).join('')}
                </section>

                <!-- PANEL 2: FACTORES EVALUADOS AUTOMÁTICAMENTE -->
                <section class="au2-panel" data-au-panel="factores">
                    <div style="font-size:11px; color:#64748b; font-weight:600; margin-bottom:10px; line-height:1.35;">
                        Parcial ${ev.parcialRomano} (${this._fmtHNDate(ev.fechaInicio)} a ${this._fmtHNDate(ev.fechaFin)}). El sistema cruza asistencia, tareas, notas y convivencia en tiempo real.
                    </div>
                    <div class="au2-metrics-grid">
                        <div class="au2-metric-card">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; margin-bottom:4px;">
                                <span style="font-size:10px; color:#64748b; font-weight:800; text-transform:uppercase;">Asistencia</span>
                                <i data-lucide="clock" style="width:13px; height:13px; color:#0284c7; flex-shrink:0;"></i>
                            </div>
                            <div style="font-size:17px; font-weight:900; color:#0284c7; margin-bottom:3px;">
                                ${m.puntualidadAsistPct !== null ? `${m.puntualidadAsistPct}%` : 'Sin datos'}
                            </div>
                            <div style="font-size:10.5px; color:#475569; line-height:1.3;">
                                <b>${m.totalAsistDays}</b> días: ${m.presentes}P, ${m.tardanzas}T, ${m.excusas}E, ${m.injustificadas}I.
                            </div>
                        </div>

                        <div class="au2-metric-card">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; margin-bottom:4px;">
                                <span style="font-size:10px; color:#64748b; font-weight:800; text-transform:uppercase;">Tareas</span>
                                <i data-lucide="check-square" style="width:13px; height:13px; color:#059669; flex-shrink:0;"></i>
                            </div>
                            <div style="font-size:17px; font-weight:900; color:#059669; margin-bottom:3px;">
                                ${m.taskCompletionPct !== null ? `${m.taskCompletionPct}%` : 'Sin tareas'}
                            </div>
                            <div style="font-size:10.5px; color:#475569; line-height:1.3;">
                                <b>${m.deliveredCount}</b> de <b>${m.totalActs}</b> actividades entregadas.
                            </div>
                        </div>

                        <div class="au2-metric-card">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; margin-bottom:4px;">
                                <span style="font-size:10px; color:#64748b; font-weight:800; text-transform:uppercase;">Calidad</span>
                                <i data-lucide="award" style="width:13px; height:13px; color:#7c3aed; flex-shrink:0;"></i>
                            </div>
                            <div style="font-size:17px; font-weight:900; color:#7c3aed; margin-bottom:3px;">
                                ${m.avgTrabajosPct !== null ? `${m.avgTrabajosPct}%` : 'En curso'}
                            </div>
                            <div style="font-size:10.5px; color:#475569; line-height:1.3;">
                                Promedio ponderado en trabajos de aula y extra-aula.
                            </div>
                        </div>

                        <div class="au2-metric-card">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; margin-bottom:4px;">
                                <span style="font-size:10px; color:#64748b; font-weight:800; text-transform:uppercase;">Convivencia</span>
                                <i data-lucide="users" style="width:13px; height:13px; color:#d97706; flex-shrink:0;"></i>
                            </div>
                            <div style="font-size:17px; font-weight:900; color:#d97706; margin-bottom:3px;">
                                ${m.avgValoresPct !== null ? `${m.avgValoresPct}%` : 'Estándar'}
                            </div>
                            <div style="font-size:10.5px; color:#475569; line-height:1.3;">
                                ${m.hasTeamRole ? 'Rol en equipo (+0.12)' : 'Convivencia regular'} &middot; Extra: +${m.extraPoints} pts.
                            </div>
                        </div>
                    </div>
                </section>

                <!-- PANEL 3: HISTORIAL DEL PARCIAL -->
                <section class="au2-panel" data-au-panel="historial">
                    ${parcialConduct.length === 0 ? `
                        <div style="background:#ffffff; border:1.5px dashed #cbd5e1; border-radius:12px; padding:20px 14px; text-align:center;">
                            <div style="font-size:13px; font-weight:800; color:#0f172a; margin-bottom:4px;">
                                Sin anotaciones conductuales en Parcial ${ev.parcialRomano}
                            </div>
                            <div style="font-size:11.5px; color:#64748b; margin-bottom:12px;">
                                La nota actual se calcula con asistencia y rendimiento académico.
                            </div>
                            <button type="button" class="cm2-btn-save" onclick="Views.Conducta.openStudentModal('${student.id}')">
                                <i data-lucide="plus" style="width:14px; height:14px;"></i>
                                <span>Anotar Conducta</span>
                            </button>
                        </div>
                    ` : `
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            ${parcialConduct.map(rec => {
                                const isPos = rec.tipo === 'positiva';
                                const badgeBg = isPos ? '#dcfce7' : (rec.tipo === 'leve' ? '#fef9c3' : (rec.tipo === 'grave' ? '#ffedd5' : '#fee2e2'));
                                const badgeColor = isPos ? '#15803d' : (rec.tipo === 'leve' ? '#a16207' : (rec.tipo === 'grave' ? '#c2410c' : '#b91c1c'));
                                const aspectsTxt = this._getAspectNamesText(rec.aspectos);
                                return `
                                <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:10px; padding:10px 12px; display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                                    <div style="min-width:0; flex:1;">
                                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                            <span style="background:${badgeBg}; color:${badgeColor}; font-size:9.5px; font-weight:900; padding:1px 6px; border-radius:6px; text-transform:uppercase;">${isPos ? 'Positiva' : (rec.tipo || 'Falta')}</span>
                                            <strong style="font-size:12.5px; color:#0f172a;">${rec.nombre || 'Conducta'}</strong>
                                        </div>
                                        <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-top:2px;">
                                            ${rec.fecha ? this._fmtHNDate(rec.fecha) : 'Sin fecha'}${rec.hora ? ` · ${rec.hora}` : ''} &middot; ${aspectsTxt}
                                        </div>
                                        ${rec.comentario ? `<div style="font-size:11px; color:#475569; margin-top:4px; font-style:italic;">&ldquo;${rec.comentario}&rdquo;</div>` : ''}
                                    </div>
                                    <button type="button" onclick="Views.Conducta._deleteRecordAndRefreshAudit('${rec.id}', '${student.id}', '${course.id}', ${ev.parcialNum})" title="Eliminar" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:7px; width:28px; height:28px; display:grid; place-items:center; cursor:pointer; flex-shrink:0;">
                                        <i data-lucide="trash-2" style="width:13px; height:13px;"></i>
                                    </button>
                                </div>`;
                            }).join('')}
                        </div>
                    `}
                </section>
            </div>

            <!-- FOOTER STICKY DE 1 FILA -->
            <footer class="cm2-footer">
                <div class="au2-footer-left">
                    <button type="button" class="cm2-footer-cfg a360-icon-btn" data-tip="Anotar Conducta" onclick="Views.Conducta.openStudentModal('${student.id}')">
                        <i data-lucide="plus" style="width:15px; height:15px;"></i>
                        <span class="cm2-footer-cfg-lbl">Anotar</span>
                    </button>
                    <button type="button" class="cm2-footer-cfg a360-icon-btn" data-tip="Ver Cuadro SACE Completo" onclick="Views.Conducta.openSacePersonalityReportModal('${course.id}', ${ev.parcialNum})">
                        <i data-lucide="table" style="width:15px; height:15px;"></i>
                        <span class="cm2-footer-cfg-lbl">Cuadro SACE</span>
                    </button>
                </div>

                <div class="cm2-footer-actions">
                    <button type="button" class="cm2-btn-cancel" onclick="UI.closeModal()">Cerrar</button>
                    <button type="button" class="cm2-btn-save" onclick="Views.Conducta._saveManualOverridesFromModal('${course.id}', ${ev.parcialNum}, '${student.id}')">
                        <i data-lucide="check" style="width:14px; height:14px;"></i>
                        <span>Guardar</span>
                    </button>
                </div>
            </footer>
        </div>`;

        UI.modal(null, content, '', { fullscreen: true });
        if (window.lucide) window.lucide.createIcons();
    },

    _deleteRecordAndRefreshAudit(recordId, studentId, courseId, parcialNum) {
        if (!confirm('¿Deseas eliminar este registro de conducta?')) return;
        Store.deleteConductRecord(recordId);
        UI.toast('Anotación eliminada', 'info');
        this.openStudentPersonalityAuditModal(studentId, courseId, parcialNum);
    },

    _saveManualOverridesFromModal(courseId, parcialNum, studentId) {
        const selects = document.querySelectorAll('.sace-manual-override-select');
        const overrides = {};
        selects.forEach(sel => {
            const asp = sel.getAttribute('data-aspect');
            const val = sel.value;
            if (asp && val !== 'auto') {
                overrides[asp] = Number(val);
            }
        });
        if (typeof Store.savePersonalityOverride === 'function') {
            Store.savePersonalityOverride(courseId, `P${parcialNum}`, studentId, overrides);
        }
        UI.toast('Calificación de personalidad actualizada', 'success');
        this.openSacePersonalityReportModal(courseId, parcialNum);
    },

    // =========================================================================
    // COPIAR PARA MACROS DE SACE (TAB-SEPARATED VALUES / EXCEL DIRECT PASTE)
    // =========================================================================
    copySacePersonalityMacro(courseId, parcialNumOverride = null, aspectKey = null) {
        const course = this._getCourse(courseId);
        if (!course) return;
        const parcial = this._getActiveParcialObj(course.id, parcialNumOverride);
        const pNum = parcial.numero || 1;
        const students = this._getCourseStudents(course);
        const fmt = this._saceReportFormat || 'numero';

        if (!students || students.length === 0) {
            UI.toast('No hay estudiantes para copiar', 'warning');
            return;
        }

        const formatVal = (aspObj) => {
            if (!aspObj) return '';
            if (fmt === 'numero') return String(aspObj.score);
            if (fmt === 'combinado') return `${aspObj.score} - ${aspObj.label}`;
            return aspObj.label;
        };

        const lines = [];
        students.forEach(s => {
            const ev = this.evaluateStudentPersonality(course.id, s.id, pNum);
            if (aspectKey) {
                const aspObj = ev.aspects[aspectKey];
                lines.push(aspObj ? formatVal(aspObj) : '');
            } else {
                const row = [
                    formatVal(ev.aspects.puntualidad),
                    formatVal(ev.aspects.espiritu_trabajo),
                    formatVal(ev.aspects.orden_presentacion),
                    formatVal(ev.aspects.sociabilidad),
                    formatVal(ev.aspects.moralidad)
                ];
                lines.push(row.join('\t'));
            }
        });

        const textToCopy = lines.join('\r\n');

        const doCopy = () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                return navigator.clipboard.writeText(textToCopy);
            }
            return new Promise((resolve, reject) => {
                const ta = document.createElement('textarea');
                ta.value = textToCopy;
                ta.style.position = 'fixed';
                ta.style.left = '-999999px';
                ta.style.top = '-999999px';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                try {
                    const success = document.execCommand('copy');
                    document.body.removeChild(ta);
                    if (success) resolve();
                    else reject(new Error('execCommand copy failed'));
                } catch (e) {
                    document.body.removeChild(ta);
                    reject(e);
                }
            });
        };

        doCopy().then(() => {
            const aspectMeta = aspectKey ? this.getAspectMeta(aspectKey) : null;
            const aspectName = aspectMeta ? aspectMeta.shortLabel : 'las 5 columnas de Personalidad';
            const fmtName = fmt === 'numero' ? 'Números (2, 3, 4)' : (fmt === 'combinado' ? 'Combinado' : 'Texto Oficial SACE');
            UI.toast(`¡Copiado para Macro SACE (${aspectName})! Formato: ${fmtName}. ${students.length} filas listas para pegar (Ctrl+V)`, 'success');
        }).catch(err => {
            console.error('Error al copiar macro SACE:', err);
            UI.toast('No se pudo copiar automáticamente. Permita acceso al portapapeles.', 'error');
        });
    },

    // =========================================================================
    // EXPORTAR EXCEL OFICIAL SACE (.XLSX) E IMPRIMIR REPORTE (IMAGEN 1)
    // =========================================================================
    exportSacePersonalityExcel(courseId, parcialNumOverride = null) {
        const course = this._getCourse(courseId);
        if (!course) return;
        const parcial = this._getActiveParcialObj(course.id, parcialNumOverride);
        const pNum = parcial.numero || 1;
        const students = this._getCourseStudents(course);
        const inst = this._getInstitutionalSaceMeta(course);
        const fmt = this._saceReportFormat || 'numero';

        const formatVal = (aspObj) => {
            if (fmt === 'numero') return aspObj.score;
            if (fmt === 'combinado') return `${aspObj.score} - ${aspObj.label}`;
            return aspObj.label;
        };

        const aoa = [
            ['', 'INFORMACIÓN', '', ''],
            ['', 'CENTRO', inst.centro, ''],
            ['', 'MODALIDAD', inst.modalidad, ''],
            ['', 'CURSO', inst.cursoNombre, ''],
            ['', 'SECCIÓN', inst.seccion, ''],
            [],
            ['INFORMACIÓN DEL ALUMNO', '', '', '', `PERSONALIDAD (PARCIAL ${parcial.romano || pNum})`, '', '', '', ''],
            ['No', 'TIPO ID', 'IDENTIDAD', 'NOMBRE', 'PUNTUALIDAD', 'ESPÍRITU DE TRABAJO', 'ORDEN Y PRESENTACIÓN', 'SOCIABILIDAD', 'MORALIDAD']
        ];

        students.forEach((s, idx) => {
            const ev = this.evaluateStudentPersonality(course.id, s.id, pNum);
            aoa.push([
                idx + 1,
                s.tipoId || 'HND',
                s.identidad || '',
                (s.nombreCompleto || '').toUpperCase(),
                formatVal(ev.aspects.puntualidad),
                formatVal(ev.aspects.espiritu_trabajo),
                formatVal(ev.aspects.orden_presentacion),
                formatVal(ev.aspects.sociabilidad),
                formatVal(ev.aspects.moralidad)
            ]);
        });

        if (typeof XLSX !== 'undefined') {
            const ws = XLSX.utils.aoa_to_sheet(aoa);
            ws['!merges'] = [
                { s: { r: 0, c: 1 }, e: { r: 0, c: 2 } }, // INFORMACIÓN
                { s: { r: 6, c: 0 }, e: { r: 6, c: 3 } }, // INFORMACIÓN DEL ALUMNO
                { s: { r: 6, c: 4 }, e: { r: 6, c: 8 } }  // PERSONALIDAD (PARCIAL X)
            ];
            ws['!cols'] = [
                { wch: 6 },  // No
                { wch: 9 },  // TIPO ID
                { wch: 16 }, // IDENTIDAD
                { wch: 38 }, // NOMBRE
                { wch: 18 }, // PUNTUALIDAD
                { wch: 22 }, // ESPÍRITU DE TRABAJO
                { wch: 24 }, // ORDEN Y PRESENTACIÓN
                { wch: 18 }, // SOCIABILIDAD
                { wch: 18 }  // MORALIDAD
            ];
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, `PERSONALIDAD_PARCIAL_${parcial.romano || pNum}`);
            const safeCourse = `${course.grado || 'Curso'}_${course.seccion || '1'}`.replace(/[^a-zA-Z0-9_-]/g, '_');
            XLSX.writeFile(wb, `SACE_Personalidad_Parcial_${parcial.romano || pNum}_${safeCourse}.xlsx`);
            UI.toast('Archivo Excel SACE exportado correctamente', 'success');
        } else {
            UI.toast('Librería Excel no disponible en este momento', 'error');
        }
    },

    printSacePersonalityReport(courseId, parcialNumOverride = null) {
        const sheet = document.getElementById('sace-personality-sheet-printable');
        if (!sheet) return;
        const win = window.open('', '_blank');
        if (!win) {
            window.print();
            return;
        }
        win.document.write(`
            <html>
            <head>
                <title>Reporte Oficial SACE - Personalidad</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; color: #000; }
                    table { border-collapse: collapse; width: 100%; }
                    th, td { border: 1px solid #000; padding: 5px 8px; font-size: 11px; }
                    .no-print { display: none !important; }
                    @media print {
                        @page { size: landscape; margin: 12mm; }
                    }
                </style>
            </head>
            <body>
                ${sheet.innerHTML}
                <script>window.onload = function(){ window.print(); setTimeout(()=>window.close(), 400); };<\/script>
            </body>
            </html>
        `);
        win.document.close();
    }
};

// Exponer globalmente
window.Views = window.Views || {};
window.Views.Conducta = Views_Conducta;
window.Conducta = Views_Conducta;
