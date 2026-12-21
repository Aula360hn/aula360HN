/**
 * MÓDULO: INTEGRACIÓN SACE (Secretaría de Educación de Honduras)
 * Versión 2.3 (Offline Safe Export - Auto-vincular por Nombre, Padding Fijo y Completo)
 * Este módulo gestiona de manera offline y segura la lectura, vinculación por identidad,
 * verificación de datos y exportación de plantillas Excel oficiales de SACE.
 */

Views.Sace = {
    activeStep: 1, // Pasos: 1: Descargar, 2: Importar, 3: Vincular alumnos, 4: Verificar datos, 5: Revisar, 6: Exportar
    selectedFile: null,
    workbook: null,
    sheetName: null,
    fileType: null, // 'notas' | 'personalidad' | 'unknown'
    detectedSubject: '',
    detectedSection: '',
    detectedGrade: '',
    detectedCenter: '',
    
    // Selectores del formulario
    selectedCourseId: '',
    selectedParcialId: 'p1', // 'p1' | 'p2' | 'p3' | 'p4'
    
    // Vinculación de alumnos
    matchedStudents: [],
    unmatchedSaceStudents: [],
    unmatchedLocalStudents: [],
    duplicateSaceStudents: [],
    emptyIdentitySaceStudents: [],
    manualLinks: {}, // saceIdentidad -> localId
    
    // Datos editables de personalidad (Persistencia local)
    personalityData: {}, // studentId -> { p1: { puntualidad, espiritu, orden, sociabilidad, moralidad }, p2: ... }

    init() {
        this.activeStep = 1;
        this.selectedFile = null;
        this.rawFileBytes = null;
        this.workbook = null;
        this.sheetName = null;
        this.fileType = null;
        this.hasAttendance = false;
        this.columnMap = null;
        this.detectedSubject = '';
        this.detectedSection = '';
        this.detectedGrade = '';
        this.detectedCenter = '';
        this.subjectMismatch = false;
        this.subjectMismatchError = '';
        this.gradeMismatchWarning = '';
        this.selectedCourseId = Store.data.activeCourseId || '';
        this.selectedParcialId = 'p1';
        this.matchedStudents = [];
        this.unmatchedSaceStudents = [];
        this.unmatchedLocalStudents = [];
        this.duplicateSaceStudents = [];
        this.emptyIdentitySaceStudents = [];
        this.manualLinks = {};
        this.personalityData = {};
        
        if (this.selectedCourseId) {
            this.loadPersonalityData();
        }
    },

    cleanID(id) {
        const cleaned = String(id || '').replace(/[^\d]/g, '').trim();
        if (!cleaned) return '';
        if (cleaned.length > 0 && cleaned.length < 13) {
            return cleaned.padStart(13, '0');
        }
        return cleaned;
    },

    getSimilarityScore(nameA, nameB) {
        const normalize = (str) => {
            return String(str || '')
                .toLowerCase()
                .replace(/á/g, 'a')
                .replace(/é/g, 'e')
                .replace(/í/g, 'i')
                .replace(/ó/g, 'o')
                .replace(/ú/g, 'u')
                .replace(/ñ/g, 'n')
                .replace(/[^a-z0-9\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        };

        const strA = normalize(nameA);
        const strB = normalize(nameB);

        if (strA === strB) return 1.0;

        const wordsA = strA.split(' ').filter(w => w.length > 1).sort();
        const wordsB = strB.split(' ').filter(w => w.length > 1).sort();

        if (wordsA.length === 0 || wordsB.length === 0) return 0;

        // Si el conjunto de palabras es idéntico (nombres invertidos ej: "Castillo Rodríguez Alexa" vs "Alexa Castillo Rodríguez")
        if (wordsA.join(' ') === wordsB.join(' ')) return 1.0;

        const setB = new Set(wordsB);
        const intersection = wordsA.filter(w => setB.has(w));
        if (intersection.length === 0) return 0;

        const minLen = Math.min(wordsA.length, wordsB.length);
        const maxLen = Math.max(wordsA.length, wordsB.length);

        const minOverlap = intersection.length / minLen;
        const maxOverlap = intersection.length / maxLen;

        return (minOverlap * 0.7) + (maxOverlap * 0.3);
    },

    getHistory() {
        const raw = localStorage.getItem('sace_export_history');
        return raw ? JSON.parse(raw) : [];
    },

    saveHistory(entry) {
        const history = this.getHistory();
        history.unshift(entry);
        localStorage.setItem('sace_export_history', JSON.stringify(history.slice(0, 15))); // Guardar últimas 15
    },

    loadPersonalityData() {
        if (!this.selectedCourseId) return;
        const key = `sace_personality_v2_${this.selectedCourseId}`;
        const raw = localStorage.getItem(key);
        this.personalityData = raw ? JSON.parse(raw) : {};
    },

    savePersonalityData() {
        if (!this.selectedCourseId) return;
        const key = `sace_personality_v2_${this.selectedCourseId}`;
        localStorage.setItem(key, JSON.stringify(this.personalityData));
    },

    getPersonalityTraits(studentId, parcialId) {
        if (!this.personalityData[studentId]) {
            this.personalityData[studentId] = {};
        }
        if (!this.personalityData[studentId][parcialId]) {
            // Valores por defecto
            this.personalityData[studentId][parcialId] = {
                puntualidad: 4,
                espiritu: 4,
                orden: 4,
                sociabilidad: 4,
                moralidad: 4
            };
        }
        return this.personalityData[studentId][parcialId];
    },

    updatePersonalityTrait(studentId, parcialId, field, value) {
        const traits = this.getPersonalityTraits(studentId, parcialId);
        traits[field] = parseInt(value, 10);
        this.savePersonalityData();
    },

    render() {
        const contentHtml = this.renderStep1();
        return `
            <div class="sace-wrap fade-in" style="width: 100%; max-width: 100%; margin: 0; padding: 4px 8px; font-family: var(--font-main); box-sizing: border-box;">
                <div id="sace-step-container">
                    ${contentHtml}
                </div>
            </div>
        `;
    },

    onMount() {
        if (window.lucide) window.lucide.createIcons();
        this.setupEventListeners();
    },

    setupEventListeners() {
        const dropzone = document.getElementById('sace-dropzone');
        const fileInput = document.getElementById('sace-file-input');

        if (dropzone && fileInput) {
            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = 'var(--primary)';
                dropzone.style.background = 'rgba(0, 200, 83, 0.03)';
            });

            dropzone.addEventListener('dragleave', () => {
                dropzone.style.borderColor = '#cbd5e1';
                dropzone.style.background = 'transparent';
            });

            dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = '#cbd5e1';
                dropzone.style.background = 'transparent';
                
                if (e.dataTransfer.files.length) {
                    this.handleFileSelection(e.dataTransfer.files[0]);
                }
            });

            dropzone.addEventListener('click', (e) => {
                if (e.target && e.target.closest && e.target.closest('button')) return;
                fileInput.click();
            });

            fileInput.addEventListener('change', (e) => {
                if (e.target.files.length) {
                    this.handleFileSelection(e.target.files[0]);
                }
            });
        }
    },

    formatSaceOrdinalGrade(rawGrade) {
        const num = this.normalizeGradeNumber(rawGrade);
        const ordMap = {
            '1': 'PRIMER', '2': 'SEGUNDO', '3': 'TERCER', '4': 'CUARTO',
            '5': 'QUINTO', '6': 'SEXTO', '7': 'SÉPTIMO', '8': 'OCTAVO',
            '9': 'NOVENO', '10': 'DÉCIMO', '11': 'UNDÉCIMO', '12': 'DUODÉCIMO'
        };
        if (ordMap[num]) return `${ordMap[num]} GRADO`;
        const clean = String(rawGrade || '').trim().toUpperCase();
        if (!clean) return 'GRADO';
        return clean.includes('GRADO') ? clean : `${clean} GRADO`;
    },

    getOfficialSaceHeaderMeta(course) {
        const config = (typeof Store !== 'undefined' && Store.data && Store.data.configAcademica) ? Store.data.configAcademica : {};
        const centros = (typeof Store !== 'undefined' && Store.data && Array.isArray(Store.data.centrosEducativos)) ? Store.data.centrosEducativos : [];
        const cNameRaw = (course && course.centroEducativo) || config.centroEducativo || config.centro || '';
        const matchedCentro = centros.find(ct => ct && String(ct.nombre || '').trim().toLowerCase() === String(cNameRaw).trim().toLowerCase()) || centros[0] || null;

        const centerName = String(cNameRaw || (matchedCentro && matchedCentro.nombre) || 'CENTRO EDUCATIVO').trim().toUpperCase();
        const centerCode = String((course && course.codigoCentro) || (matchedCentro && matchedCentro.codigoCentro) || config.codigoCentro || '000000000000').trim().toUpperCase();
        const modalidad = String((course && (course.saceModalidad || course.modalidad)) || 'NO APLICA').trim().toUpperCase().replace(/^MODALIDAD:\s*/i, '');
        const gradoOrd = this.formatSaceOrdinalGrade(course && course.grado);
        const seccionStr = String((course && course.seccion) || '1').trim().toUpperCase();
        const jornadaRaw = String((course && course.jornada) || (matchedCentro && matchedCentro.jornada) || 'MATUTINA').trim().toUpperCase().replace(/^JORNADA\s+/i, '');
        const asignaturaStr = String((course && (course.saceSubjectLabel || course.asignatura)) || 'ASIGNATURA').trim().toUpperCase();
        const sheetName = String((course && course.saceSheetName) || (this.sheetName && !this.subjectMismatch ? this.sheetName : '') || '1').trim();

        return {
            centerCode,
            centerName,
            row1: `${centerCode} | ${centerName}`,
            row2: `MODALIDAD: ${modalidad || 'NO APLICA'}`,
            row3: `${gradoOrd} SECCIÓN ${seccionStr}`,
            row4: `JORNADA ${jornadaRaw}`,
            row5: asignaturaStr,
            gradoOrd,
            seccionStr,
            jornadaRaw,
            asignaturaStr,
            sheetName
        };
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 1: Descargar
    // ────────────────────────────────────────────────────────────────────────
    generateDirectSaceFile(courseId, parcialId = 'all', macroType = 'notas_inasistencias') {
        const targetCourseId = courseId || this.selectedCourseId || (Store.data && Store.data.activeCourseId);
        if (!targetCourseId) {
            UI.toast('Por favor, seleccione un curso.', 'warning');
            return;
        }

        const course = Store.get('cursos').find(c => c.id === targetCourseId);
        if (!course) {
            UI.toast('Curso local no encontrado.', 'error');
            return;
        }

        // Usar orden oficial SACE (Femenino A-Z -> Masculino A-Z, o el orden exacto de la macro cargada)
        const prevCourseId = this.selectedCourseId;
        this.selectedCourseId = course.id;
        const students = this.getCourseStudentList();
        this.selectedCourseId = prevCourseId || course.id;

        if (students.length === 0) {
            UI.toast('El curso seleccionado no tiene alumnos matriculados.', 'warning');
            return;
        }

        UI.toast('Generando archivo oficial SACE (.xls)...', 'info');

        try {
            const meta = this.getOfficialSaceHeaderMeta(course);
            const parcialStrMap = { p1: 'PARCIAL I', p2: 'PARCIAL II', p3: 'PARCIAL III', p4: 'PARCIAL IV', all: 'PARCIAL I' };
            const pLabel = parcialStrMap[parcialId] || 'PARCIAL I';

            const wb = XLSX.utils.book_new();
            const sheetData = [];

            if (macroType === 'personalidad') {
                sheetData.push(['Por favor llene las celdas de personalidad de los alumnos siguiendo la Escala:', null, null, null, 'INFORMACIÓN']);
                sheetData.push(['4:Sobresaliente', null, null, null, `CENTRO: ( ${meta.centerCode} ) - ${meta.centerName}`]);
                sheetData.push(['3:Muy Bueno', null, null, null, `MODALIDAD: 0 | ${meta.row2.replace(/^MODALIDAD:\s*/i, '')}`]);
                sheetData.push(['2:Bueno', null, null, null, `CURSO: ${meta.gradoOrd}`]);
                sheetData.push(['Nota: La opción "No Satisfactorio" ha dejado de utilizarse.', null, null, null, `SECCIÓN: ${meta.seccionStr}`]);
                sheetData.push([]);
                sheetData.push(['INFORMACIÓN DEL ALUMNO', null, null, null, `PERSONALIDAD (${pLabel})`]);
                sheetData.push(['No', 'TIPO ID', 'IDENTIDAD', 'NOMBRE', 'PUNTUALIDAD', 'ESPÍRITU DE TRABAJO', 'ORDEN Y PRESENTACIÓN', 'SOCIABILIDAD', 'MORALIDAD']);

                students.forEach((st, idx) => {
                    const traits = this.getPersonalityTraits(st.id, parcialId === 'all' ? 'p1' : parcialId);
                    sheetData.push([
                        idx + 1,
                        'HND',
                        this.cleanID(st.identidad) || st.identidad || '',
                        (st.nombreCompleto || '').toUpperCase(),
                        Number(traits.puntualidad || 4),
                        Number(traits.espiritu || 4),
                        Number(traits.orden || 4),
                        Number(traits.sociabilidad || 4),
                        Number(traits.moralidad || 4)
                    ]);
                });
            } else if (macroType === 'notas_solas') {
                sheetData.push([meta.row1]);
                sheetData.push([meta.row2]);
                sheetData.push([meta.row3]);
                sheetData.push([meta.row4]);
                sheetData.push([meta.row5]);
                sheetData.push(['DOCUMENTO', 'IDENTIDAD', 'NOMBRE', 'PARCIAL I', 'PARCIAL II', 'PARCIAL III', 'PARCIAL IV', 'RECUPERACIÓN']);
                sheetData.push([null, null, null, 'NOTA TOTAL', 'NOTA TOTAL', 'NOTA TOTAL', 'NOTA TOTAL', null]);

                students.forEach(st => {
                    const gr = this.calculateStudentGrades(st.id, course.id);
                    sheetData.push([
                        'HND',
                        this.cleanID(st.identidad) || st.identidad || '',
                        (st.nombreCompleto || '').toUpperCase(),
                        gr.p1_nt !== '' && gr.p1_nt !== null && gr.p1_nt !== undefined ? Number(gr.p1_nt) : '',
                        gr.p2_nt !== '' && gr.p2_nt !== null && gr.p2_nt !== undefined ? Number(gr.p2_nt) : '',
                        gr.p3_nt !== '' && gr.p3_nt !== null && gr.p3_nt !== undefined ? Number(gr.p3_nt) : '',
                        gr.p4_nt !== '' && gr.p4_nt !== null && gr.p4_nt !== undefined ? Number(gr.p4_nt) : '',
                        gr.recuperacion !== '' && gr.recuperacion !== null && gr.recuperacion !== undefined ? Number(gr.recuperacion) : ''
                    ]);
                });
                sheetData.push(['**********************Fin del documento**********************']);
                sheetData.push(['Nota: Únicamente ingrese notas en las casillas generadas por el sistema para este documento, de ninguna forma altere el formato y diseño de este.']);
            } else {
                // ESTRUCTURA OFICIAL EXACTA SACE (12 COLUMNAS A-L)
                sheetData.push([meta.row1]);
                sheetData.push([meta.row2]);
                sheetData.push([meta.row3]);
                sheetData.push([meta.row4]);
                sheetData.push([meta.row5]);
                sheetData.push(['DOCUMENTO', 'IDENTIDAD', 'NOMBRE', 'PARCIAL I', null, 'PARCIAL II', null, 'PARCIAL III', null, 'PARCIAL IV', null, 'RECUPERACIÓN']);
                sheetData.push([null, null, null, 'INASISTENCIAS', 'NOTA TOTAL', 'INASISTENCIAS', 'NOTA TOTAL', 'INASISTENCIAS', 'NOTA TOTAL', 'INASISTENCIAS', 'NOTA TOTAL', null]);

                const fmtNum = (val) => (val !== '' && val !== null && val !== undefined && !isNaN(Number(val))) ? Number(val) : '';
                const fmtInas = (inasVal, notaVal) => {
                    if (inasVal !== '' && inasVal !== null && inasVal !== undefined && !isNaN(Number(inasVal))) return Number(inasVal);
                    return (notaVal !== '' && notaVal !== null && notaVal !== undefined) ? 0 : 0;
                };

                students.forEach(st => {
                    const gr = this.calculateStudentGrades(st.id, course.id);
                    sheetData.push([
                        'HND',
                        this.cleanID(st.identidad) || st.identidad || '',
                        (st.nombreCompleto || '').toUpperCase(),
                        fmtInas(gr.p1_in, gr.p1_nt),
                        fmtNum(gr.p1_nt),
                        fmtInas(gr.p2_in, gr.p2_nt),
                        fmtNum(gr.p2_nt),
                        fmtInas(gr.p3_in, gr.p3_nt),
                        fmtNum(gr.p3_nt),
                        fmtInas(gr.p4_in, gr.p4_nt),
                        fmtNum(gr.p4_nt),
                        fmtNum(gr.recuperacion)
                    ]);
                });
                sheetData.push(['**********************Fin del documento**********************']);
                sheetData.push(['Nota: Únicamente ingrese notas en las casillas generadas por el sistema para este documento, de ninguna forma altere el formato y diseño de este.']);
            }

            const sheet = XLSX.utils.aoa_to_sheet(sheetData);

            // Asegurar que la columna IDENTIDAD (col B) se guarde como texto exacto (13 dígitos con cero inicial)
            const startDataRow = macroType === 'personalidad' ? 8 : 7;
            const idColIdx = macroType === 'personalidad' ? 2 : 1;
            for (let i = 0; i < students.length; i++) {
                const cellRef = XLSX.utils.encode_cell({ r: startDataRow + i, c: idColIdx });
                if (sheet[cellRef] && sheet[cellRef].v !== undefined && sheet[cellRef].v !== '') {
                    sheet[cellRef].t = 's';
                    sheet[cellRef].v = String(sheet[cellRef].v);
                    sheet[cellRef].z = '@';
                }
            }

            const merges = [];
            const footerStartRow = 7 + students.length;
            if (macroType === 'personalidad') {
                merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }, { s: { r: 0, c: 4 }, e: { r: 0, c: 8 } });
                merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 3 } }, { s: { r: 1, c: 4 }, e: { r: 1, c: 8 } });
                merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: 3 } }, { s: { r: 2, c: 4 }, e: { r: 2, c: 8 } });
                merges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: 3 } }, { s: { r: 3, c: 4 }, e: { r: 3, c: 8 } });
                merges.push({ s: { r: 4, c: 0 }, e: { r: 4, c: 3 } }, { s: { r: 4, c: 4 }, e: { r: 4, c: 8 } });
                merges.push({ s: { r: 5, c: 0 }, e: { r: 5, c: 8 } });
                merges.push({ s: { r: 6, c: 0 }, e: { r: 6, c: 3 } }, { s: { r: 6, c: 4 }, e: { r: 6, c: 8 } });
            } else if (macroType === 'notas_solas') {
                merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 7 } });
                merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 7 } });
                merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: 7 } });
                merges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: 7 } });
                merges.push({ s: { r: 4, c: 0 }, e: { r: 4, c: 7 } });
                merges.push({ s: { r: 5, c: 0 }, e: { r: 6, c: 0 } });
                merges.push({ s: { r: 5, c: 1 }, e: { r: 6, c: 1 } });
                merges.push({ s: { r: 5, c: 2 }, e: { r: 6, c: 2 } });
                merges.push({ s: { r: 5, c: 7 }, e: { r: 6, c: 7 } });
                merges.push({ s: { r: footerStartRow, c: 0 }, e: { r: footerStartRow, c: 7 } });
                merges.push({ s: { r: footerStartRow + 1, c: 0 }, e: { r: footerStartRow + 1, c: 7 } });
            } else {
                merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 11 } });
                merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: 11 } });
                merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: 11 } });
                merges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: 11 } });
                merges.push({ s: { r: 4, c: 0 }, e: { r: 4, c: 11 } });
                merges.push({ s: { r: 5, c: 0 }, e: { r: 6, c: 0 } });
                merges.push({ s: { r: 5, c: 1 }, e: { r: 6, c: 1 } });
                merges.push({ s: { r: 5, c: 2 }, e: { r: 6, c: 2 } });
                merges.push({ s: { r: 5, c: 3 }, e: { r: 5, c: 4 } });
                merges.push({ s: { r: 5, c: 5 }, e: { r: 5, c: 6 } });
                merges.push({ s: { r: 5, c: 7 }, e: { r: 5, c: 8 } });
                merges.push({ s: { r: 5, c: 9 }, e: { r: 5, c: 10 } });
                merges.push({ s: { r: 5, c: 11 }, e: { r: 6, c: 11 } });
                merges.push({ s: { r: footerStartRow, c: 0 }, e: { r: footerStartRow, c: 11 } });
                merges.push({ s: { r: footerStartRow + 1, c: 0 }, e: { r: footerStartRow + 1, c: 11 } });

                // Colores oficiales de encabezado SACE y anchos de columna
                const fillHeader = (ref, rgb) => {
                    if (sheet[ref]) sheet[ref].s = { fill: { fgColor: { rgb } }, font: { bold: true }, alignment: { horizontal: 'center', vertical: 'center' } };
                };
                fillHeader('D6', 'CCCCFF');
                fillHeader('F6', 'CC99FF');
                fillHeader('H6', 'C0C0C0');
                fillHeader('J6', '9999FF');
                sheet['!cols'] = [
                    { wch: 12 }, { wch: 16 }, { wch: 38 },
                    { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 },
                    { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 },
                    { wch: 15 }
                ];
            }
            sheet['!merges'] = merges;

            const safeSheetName = String(meta.sheetName || '1').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || '1';
            XLSX.utils.book_append_sheet(wb, sheet, safeSheetName);

            const outBuffer = XLSX.write(wb, { bookType: 'biff8', type: 'array', cellStyles: true });
            const typeSlug = macroType === 'personalidad' ? 'PERSONALIDAD' : (macroType === 'notas_solas' ? 'NOTAS_SOLAS' : 'NOTAS');
            const cleanSubj = (course.asignatura || 'Asignatura').replace(/[^\w\sáéíóúñÁÉÍÓÚÑ]/g, '').trim().replace(/\s+/g, '_');
            const filename = (safeSheetName && safeSheetName !== '1' && macroType !== 'personalidad')
                ? `${safeSheetName}_${cleanSubj}.xls`
                : `SACE_${typeSlug}_${(course.grado || 'Grado').replace(/\s+/g, '_')}_SEC_${meta.seccionStr}.xls`;

            this.saveOrShareExcelBuffer(outBuffer, filename);

            this.saveHistory({
                fecha: new Date().toISOString(),
                tipo: macroType.includes('notas') ? 'notas' : 'personalidad',
                curso: `${course.grado} - Sec. ${meta.seccionStr}`,
                parcial: parcialId,
                alumnosProcesados: students.length,
                nombreArchivo: filename
            });

            UI.toast(`¡Archivo SACE oficial generado! (${filename})`, 'success');
        } catch (err) {
            console.error(err);
            UI.toast('Error al generar la plantilla SACE: ' + err.message, 'error');
        }
    },

    // ────────────────────────────────────────────────────────────────────────
    // MÉTODOS DE COPIADO INTELIGENTE AL PORTAPAPELES (0% MODIFICACIÓN BINARIA)
    // ────────────────────────────────────────────────────────────────────────
    copyToClipboard(text, successMsg) {
        if (!text) {
            UI.toast('No hay datos para copiar.', 'warning');
            return;
        }

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                UI.toast(successMsg, 'success');
            }).catch(err => {
                this.fallbackCopyToClipboard(text, successMsg);
            });
        } else {
            this.fallbackCopyToClipboard(text, successMsg);
        }
    },

    fallbackCopyToClipboard(text, successMsg) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            UI.toast(successMsg, 'success');
        } catch (err) {
            UI.toast('No se pudo copiar automáticamente. Por favor seleccione y copie los datos.', 'error');
        }
        document.body.removeChild(textarea);
    },

    getCourseStudentList() {
        if (!this.selectedCourseId) return [];
        const course = Store.get('cursos').find(c => c.id === this.selectedCourseId);
        if (!course) return [];

        // 1. Si el usuario cargó la macro Excel de SACE, respetar el ORDEN EXACTO de las filas de SACE
        if (this.matchedStudents && this.matchedStudents.length > 0) {
            const localStudents = Store.getStudentsByCourse(course.id) || [];
            const studentMap = new Map(localStudents.map(s => [s.id, s]));
            const ordered = [];
            this.matchedStudents.forEach(m => {
                const st = studentMap.get(m.localId);
                if (st) {
                    ordered.push({ ...st, identidad: m.saceIdentidad || st.identidad });
                }
            });
            if (ordered.length > 0) return ordered;
        }

        const students = Store.getStudentsByCourse(course.id) || [];
        // 2. Orden oficial SACE Honduras: Listado de Mujeres (Femenino A-Z) primero, luego Varones (Masculino A-Z)
        return students.sort((a, b) => {
            const gA = String(a.genero || a.sexo || '').trim().toUpperCase();
            const gB = String(b.genero || b.sexo || '').trim().toUpperCase();
            const isFemA = gA.startsWith('F') ? 0 : 1;
            const isFemB = gB.startsWith('F') ? 0 : 1;
            if (isFemA !== isFemB) return isFemA - isFemB;
            return (a.nombreCompleto || '').localeCompare(b.nombreCompleto || '');
        });
    },

    copyParcial(parcialId, mode = 'both') {
        const students = this.getCourseStudentList();
        if (students.length === 0) {
            UI.toast('No hay estudiantes matriculados en el curso seleccionado.', 'warning');
            return;
        }

        const parcMap = {
            p1: { name: 'I Parcial', cellBoth: 'D9', cellGrades: 'E9', cellInas: 'D9', inKey: 'p1_in', ntKey: 'p1_nt' },
            p2: { name: 'II Parcial', cellBoth: 'F9', cellGrades: 'G9', cellInas: 'F9', inKey: 'p2_in', ntKey: 'p2_nt' },
            p3: { name: 'III Parcial', cellBoth: 'H9', cellGrades: 'I9', cellInas: 'H9', inKey: 'p3_in', ntKey: 'p3_nt' },
            p4: { name: 'IV Parcial', cellBoth: 'J9', cellGrades: 'K9', cellInas: 'J9', inKey: 'p4_in', ntKey: 'p4_nt' }
        };

        const cfg = parcMap[parcialId] || parcMap.p1;
        let hasGrades = false;
        let hasAbsences = false;

        const lines = students.map(st => {
            const gr = this.calculateStudentGrades(st.id, this.selectedCourseId);
            const inas = gr[cfg.inKey];
            const nota = gr[cfg.ntKey];

            if (nota !== '' && nota !== undefined && nota !== null) hasGrades = true;
            if (inas !== '' && inas !== undefined && inas !== null && Number(inas) > 0) hasAbsences = true;

            const inasVal = (inas !== '' && inas !== undefined && inas !== null) ? inas : '';
            const notaVal = (nota !== '' && nota !== undefined && nota !== null) ? nota : '';

            if (mode === 'grades') {
                return `${notaVal}`;
            } else if (mode === 'absences') {
                return `${inasVal}`;
            } else {
                return `${inasVal}\t${notaVal}`;
            }
        });

        const tsvText = lines.join('\n');
        const targetCell = mode === 'grades' ? cfg.cellGrades : cfg.cellBoth;

        if (mode === 'grades') {
            if (!hasGrades) {
                this.copyToClipboard(tsvText, `Aviso: No hay notas registradas en ${cfg.name}. Se copiaron celdas vacías.`);
            } else {
                this.copyToClipboard(tsvText, `¡Notas de ${cfg.name} (${students.length} alumnos) copiadas! Ubícate en la celda ${targetCell} en Excel y presiona Ctrl + V.`);
            }
        } else if (mode === 'absences') {
            if (!hasAbsences) {
                this.copyToClipboard(tsvText, `Aviso: No hay inasistencias registradas en ${cfg.name} (0 faltas). Ubícate en ${targetCell} y presiona Ctrl + V.`);
            } else {
                this.copyToClipboard(tsvText, `¡Inasistencias de ${cfg.name} (${students.length} alumnos) copiadas! Ubícate en ${targetCell} y presiona Ctrl + V.`);
            }
        } else {
            if (!hasGrades && !hasAbsences) {
                this.copyToClipboard(tsvText, `Aviso: Sin calificaciones ni faltas registradas en ${cfg.name}. Ubícate en ${targetCell} y presiona Ctrl + V.`);
            } else {
                this.copyToClipboard(tsvText, `¡${cfg.name} copiado (Faltas + Notas de ${students.length} alumnos)! Ubícate en la celda ${targetCell} en Excel y presiona Ctrl + V.`);
            }
        }
    },

    copyAllParciales() {
        const students = this.getCourseStudentList();
        if (students.length === 0) {
            UI.toast('No hay estudiantes matriculados en el curso seleccionado.', 'warning');
            return;
        }

        let hasAnyData = false;
        const lines = students.map(st => {
            const gr = this.calculateStudentGrades(st.id, this.selectedCourseId);
            const p1_in = (gr.p1_in !== '' && gr.p1_in !== undefined && gr.p1_in !== null) ? gr.p1_in : '';
            const p1_nt = (gr.p1_nt !== '' && gr.p1_nt !== undefined && gr.p1_nt !== null) ? gr.p1_nt : '';
            const p2_in = (gr.p2_in !== '' && gr.p2_in !== undefined && gr.p2_in !== null) ? gr.p2_in : '';
            const p2_nt = (gr.p2_nt !== '' && gr.p2_nt !== undefined && gr.p2_nt !== null) ? gr.p2_nt : '';
            const p3_in = (gr.p3_in !== '' && gr.p3_in !== undefined && gr.p3_in !== null) ? gr.p3_in : '';
            const p3_nt = (gr.p3_nt !== '' && gr.p3_nt !== undefined && gr.p3_nt !== null) ? gr.p3_nt : '';
            const p4_in = (gr.p4_in !== '' && gr.p4_in !== undefined && gr.p4_in !== null) ? gr.p4_in : '';
            const p4_nt = (gr.p4_nt !== '' && gr.p4_nt !== undefined && gr.p4_nt !== null) ? gr.p4_nt : '';

            if (p1_nt || p2_nt || p3_nt || p4_nt || p1_in || p2_in || p3_in || p4_in) hasAnyData = true;

            return `${p1_in}\t${p1_nt}\t${p2_in}\t${p2_nt}\t${p3_in}\t${p3_nt}\t${p4_in}\t${p4_nt}`;
        });

        const tsvText = lines.join('\n');
        this.copyToClipboard(tsvText, `¡Los 4 parciales completos de ${students.length} alumnos copiados (columnas D9 a K9)! Ubícate en la celda D9 en Excel y presiona Ctrl + V.`);
    },

    copyBothColumns() {
        this.copyParcial(this.selectedParcialId || 'p1', 'both');
    },

    copyGradesOnly() {
        this.copyParcial(this.selectedParcialId || 'p1', 'grades');
    },

    copyAbsencesOnly() {
        this.copyParcial(this.selectedParcialId || 'p1', 'absences');
    },

    copyPersonalityTraits(parcialId = null) {
        const students = this.getCourseStudentList();
        if (students.length === 0) {
            UI.toast('No hay estudiantes matriculados en el curso seleccionado.', 'warning');
            return;
        }

        const pId = parcialId || this.selectedParcialId || 'p1';
        const activeP = pId === 'all' ? 'p1' : pId;
        const lines = students.map(st => {
            const p = this.getPersonalityTraits(st.id, activeP);
            return `${p.puntualidad || 4}\t${p.espiritu || 4}\t${p.orden || 4}\t${p.sociabilidad || 4}\t${p.moralidad || 4}`;
        });

        const tsvText = lines.join('\n');
        this.copyToClipboard(tsvText, `¡Conducta y Personalidad de ${students.length} alumnos copiada! Ubícate en la celda E9 en Excel y presiona Ctrl + V.`);
    },

    renderCourseOptions(selectedId = null) {
        const courses = Store.get('cursos') || [];
        const centers = {};
        let distinctCenters = 0;

        courses.forEach(c => {
            const centerName = c.centroEducativo ? c.centroEducativo.trim() : '';
            if (centerName) {
                if (!centers[centerName]) {
                    centers[centerName] = [];
                    distinctCenters++;
                }
                centers[centerName].push(c);
            }
        });

        if (distinctCenters > 1) {
            return Object.keys(centers).map(center => `
                <optgroup label="Centro: ${center}">
                    ${centers[center].map(c => {
                        const cleanGrado = String(c.grado || '').replace(/[°º]/g, '').trim();
                        const isSelected = selectedId === c.id ? 'selected' : '';
                        return `<option value="${c.id}" ${isSelected}>${c.asignatura} (${cleanGrado}° - Sec. ${c.seccion})</option>`;
                    }).join('')}
                </optgroup>
            `).join('');
        }

        return courses.map(c => {
            const cleanGrado = String(c.grado || '').replace(/[°º]/g, '').trim();
            const centerInfo = c.centroEducativo ? ` - [${c.centroEducativo}]` : '';
            const isSelected = selectedId === c.id ? 'selected' : '';
            return `<option value="${c.id}" ${isSelected}>${c.asignatura} (${cleanGrado}° - Sec. ${c.seccion})${centerInfo}</option>`;
        }).join('');
    },

    renderStep1() {
        const courses = Store.get('cursos') || [];
        
        if (Store.data.activeCourseId && this.selectedCourseId !== Store.data.activeCourseId) {
            this.selectedCourseId = Store.data.activeCourseId;
            this.loadPersonalityData();
            if (this.workbook) this.recalculateMatches();
        } else if (!this.selectedCourseId && courses.length > 0) {
            this.selectedCourseId = courses[0].id;
            this.loadPersonalityData();
        }

        const activeCourse = courses.find(c => c.id === this.selectedCourseId);
        const saceMeta = this.getOfficialSaceHeaderMeta(activeCourse);
        const courseOptionsHtml = this.renderCourseOptions(this.selectedCourseId);

        const students = this.getCourseStudentList();
        const totalStudents = students.length;
        let studentsWithGrades = 0;

        // Renderizar filas con el formato oficial exacto SACE (12 columnas A-L)
        const tableRows = students.map((st) => {
            const gr = this.calculateStudentGrades(st.id, this.selectedCourseId);

            const hasAnyGrade = [gr.p1_nt, gr.p2_nt, gr.p3_nt, gr.p4_nt].some(n => n !== '' && n !== null && n !== undefined);
            if (hasAnyGrade) studentsWithGrades++;

            const formatInas = (val) => (val !== '' && val !== null && val !== undefined && !isNaN(Number(val))) ? String(Number(val)) : '0';
            const formatNota = (val) => (val !== '' && val !== null && val !== undefined && val !== '') ? String(val) : '';

            const p1_in = formatInas(gr.p1_in);
            const p1_nt = formatNota(gr.p1_nt);
            const p2_in = formatInas(gr.p2_in);
            const p2_nt = formatNota(gr.p2_nt);
            const p3_in = formatInas(gr.p3_in);
            const p3_nt = formatNota(gr.p3_nt);
            const p4_in = formatInas(gr.p4_in);
            const p4_nt = formatNota(gr.p4_nt);
            const rec_nt = formatNota(gr.recuperacion);

            const getGradeColor = (notaStr) => {
                if (!notaStr) return '#94a3b8';
                const num = Number(notaStr);
                if (num >= 70) return '#0f172a';
                return '#dc2626';
            };

            const dniClean = this.cleanID(st.identidad) || st.identidad || '';

            return `
                <tr style="border-bottom: 1px solid #cbd5e1; background: #ffffff;">
                    <td style="padding: 5px 6px; text-align: center; font-weight: 700; color: #0f172a; border-right: 1px solid #cbd5e1; font-size: 11px; white-space: nowrap;">HND</td>
                    <td style="padding: 5px 6px; font-weight: 600; font-family: monospace; color: #0f172a; font-size: 11px; border-right: 1px solid #cbd5e1; white-space: nowrap;">${dniClean}</td>
                    <td style="padding: 5px 8px; font-weight: 700; color: #0f172a; white-space: nowrap; border-right: 1px solid #cbd5e1; font-size: 11px;">${(st.nombreCompleto || '').toUpperCase()}</td>

                    <!-- PARCIAL I -->
                    <td style="padding: 5px 4px; text-align: center; color: ${Number(p1_in) > 0 ? '#b45309' : '#334155'}; font-weight: ${Number(p1_in) > 0 ? '800' : '600'}; font-size: 11px; border-right: 1px solid #cbd5e1;">${p1_in}</td>
                    <td style="padding: 5px 4px; text-align: center; font-weight: 800; color: ${getGradeColor(p1_nt)}; font-size: 11.5px; border-right: 1px solid #cbd5e1;">${p1_nt}</td>

                    <!-- PARCIAL II -->
                    <td style="padding: 5px 4px; text-align: center; color: ${Number(p2_in) > 0 ? '#b45309' : '#334155'}; font-weight: ${Number(p2_in) > 0 ? '800' : '600'}; font-size: 11px; border-right: 1px solid #cbd5e1;">${p2_in}</td>
                    <td style="padding: 5px 4px; text-align: center; font-weight: 800; color: ${getGradeColor(p2_nt)}; font-size: 11.5px; border-right: 1px solid #cbd5e1;">${p2_nt}</td>

                    <!-- PARCIAL III -->
                    <td style="padding: 5px 4px; text-align: center; color: ${Number(p3_in) > 0 ? '#b45309' : '#334155'}; font-weight: ${Number(p3_in) > 0 ? '800' : '600'}; font-size: 11px; border-right: 1px solid #cbd5e1;">${p3_in}</td>
                    <td style="padding: 5px 4px; text-align: center; font-weight: 800; color: ${getGradeColor(p3_nt)}; font-size: 11.5px; border-right: 1px solid #cbd5e1;">${p3_nt}</td>

                    <!-- PARCIAL IV -->
                    <td style="padding: 5px 4px; text-align: center; color: ${Number(p4_in) > 0 ? '#b45309' : '#334155'}; font-weight: ${Number(p4_in) > 0 ? '800' : '600'}; font-size: 11px; border-right: 1px solid #cbd5e1;">${p4_in}</td>
                    <td style="padding: 5px 4px; text-align: center; font-weight: 800; color: ${getGradeColor(p4_nt)}; font-size: 11.5px; border-right: 1px solid #cbd5e1;">${p4_nt}</td>

                    <!-- RECUPERACIÓN -->
                    <td style="padding: 5px 4px; text-align: center; font-weight: 800; color: ${getGradeColor(rec_nt)}; font-size: 11.5px;">${rec_nt}</td>
                </tr>
            `;
        }).join('');

        const isFileLoaded = !!this.selectedFile;
        const isUnknown = this.fileType === 'unknown';
        const totalLocalStudents = activeCourse ? (Store.getStudentsByCourse(activeCourse.id) || []).length : 0;
        const matchedCount = this.matchedStudents.length;

        let fileStatusCard = '';
        if (isFileLoaded) {
            if (isUnknown) {
                fileStatusCard = `
                    <div style="background: rgba(229, 57, 73, 0.05); border: 1px solid rgba(229, 57, 73, 0.2); border-radius: var(--radius-md); padding: 18px; display: flex; align-items: center; gap: 14px;">
                        <div style="width: 40px; height: 40px; border-radius: 50%; background: rgba(229, 57, 73, 0.1); color: var(--danger); display: grid; place-items: center; flex-shrink: 0;">
                            <i data-lucide="alert-triangle" style="width: 20px; height: 20px;"></i>
                        </div>
                        <div>
                            <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: var(--text-main);">Archivo no reconocido</h4>
                            <p style="margin: 3px 0 0; font-size: 12px; color: var(--text-muted);">
                                El archivo subido no coincide con una plantilla oficial SACE de calificaciones o personalidad. Por favor suba un archivo oficial descargado del portal SACE.
                            </p>
                        </div>
                    </div>
                `;
            } else if (this.subjectMismatch) {
                fileStatusCard = `
                    <div id="sace-mismatch-card" style="background: #fef2f2; border: 1.5px solid #fca5a5; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; width: 100%;">
                        <div style="display: flex; align-items: flex-start; gap: 10px;">
                            <div style="width: 36px; height: 36px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: grid; place-items: center; flex-shrink: 0;">
                                <i data-lucide="shield-alert" style="width: 20px; height: 20px;"></i>
                            </div>
                            <div style="min-width: 0; flex: 1;">
                                <h4 style="margin: 0; font-size: 13px; font-weight: 900; color: #dc2626; line-height: 1.25;">Macro incompatible con el curso activo</h4>
                                <p style="margin: 5px 0 0; font-size: 12px; color: #1e293b; line-height: 1.45;">
                                    ${this.subjectMismatchError}
                                </p>
                                <p style="margin: 6px 0 0; font-size: 11.5px; font-weight: 700; color: #b91c1c; line-height: 1.4;">
                                    Por favor, cambia al curso correspondiente o sube la macro correcta para <strong>${activeCourse ? `${activeCourse.asignatura} · ${activeCourse.grado} "${activeCourse.seccion || ''}"` : 'el curso activo'}</strong>.
                                </p>
                            </div>
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <button type="button" onclick="Views.Sace.triggerMacroUpload(Views.Sace.fileType || 'notas')" class="btn btn-secondary" style="flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 12px; font-weight: 800; font-size: 12px; border-radius: 9px; border-color: #fca5a5; color: #b91c1c; background: #ffffff;">
                                <i data-lucide="upload" style="width: 14px; height: 14px;"></i> Subir la macro correcta
                            </button>
                        </div>
                    </div>
                `;
            } else {
                const typeLabel = this.fileType === 'notas' ? 'Macro de Notas e Inasistencias' : 'Macro de Personalidad';
                const typeBadgeBg = this.fileType === 'notas' ? '#eff6ff' : '#f5f3ff';
                const typeBadgeColor = this.fileType === 'notas' ? '#008ca8' : '#7c3aed';
                const parcialOpts = this.fileType === 'notas'
                    ? `
                        <option value="all" ${this.selectedParcialId === 'all' ? 'selected' : ''}>Todos los parciales (I – IV + Rec.)</option>
                        <option value="p1" ${this.selectedParcialId === 'p1' ? 'selected' : ''}>Solo I Parcial</option>
                        <option value="p2" ${this.selectedParcialId === 'p2' ? 'selected' : ''}>Solo II Parcial</option>
                        <option value="p3" ${this.selectedParcialId === 'p3' ? 'selected' : ''}>Solo III Parcial</option>
                        <option value="p4" ${this.selectedParcialId === 'p4' ? 'selected' : ''}>Solo IV Parcial + Rec.</option>
                    `
                    : `
                        <option value="p1" ${this.selectedParcialId === 'p1' || this.selectedParcialId === 'all' ? 'selected' : ''}>I Parcial</option>
                        <option value="p2" ${this.selectedParcialId === 'p2' ? 'selected' : ''}>II Parcial</option>
                        <option value="p3" ${this.selectedParcialId === 'p3' ? 'selected' : ''}>III Parcial</option>
                        <option value="p4" ${this.selectedParcialId === 'p4' ? 'selected' : ''}>IV Parcial</option>
                    `;

                fileStatusCard = `
                    <div id="sace-loaded-card" style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; width: 100%;">
                        <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 6px; width: 100%; min-width: 0;">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; flex-wrap: wrap;">
                                <span style="font-size: 10px; font-weight: 900; text-transform: uppercase; color: #15803d; letter-spacing: 0.04em;">Macro SACE Lista</span>
                                <span style="font-size: 10.5px; padding: 3px 9px; background: ${typeBadgeBg}; border: 1px solid ${typeBadgeColor}; border-radius: 99px; color: ${typeBadgeColor}; font-weight: 800; display: inline-flex; align-items: center; gap: 4px; max-width: 100%;">
                                    <i data-lucide="${this.fileType === 'notas' ? 'file-spreadsheet' : 'heart-handshake'}" style="width: 12px; height: 12px; flex-shrink: 0;"></i>
                                    <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${typeLabel}</span>
                                </span>
                            </div>
                            <div style="font-size: 12px; font-weight: 800; color: #0f172a; font-family: monospace; width: 100%; overflow-wrap: anywhere; line-height: 1.3;">
                                ${this.selectedFile.name}
                            </div>
                            ${this.sheetName ? `<div style="font-size: 10.5px; color: #475569; width: 100%;">Hoja oficial preservada: <strong>${this.sheetName}</strong></div>` : ''}
                        </div>

                        <div style="display: flex; flex-direction: column; gap: 8px; background: #ffffff; padding: 9px 10px; border-radius: 9px; border: 1px solid #dcfce7; font-size: 11.5px; width: 100%; box-sizing: border-box;">
                            <div style="display:flex; align-items:center; gap:6px;">
                                <i data-lucide="users" style="width:14px; height:14px; color:#15803d; flex-shrink:0;"></i>
                                <span><strong style="color:#15803d;">${matchedCount} / ${totalLocalStudents}</strong> alumnos vinculados</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; width: 100%;">
                                <label for="sace-inject-parcial" style="font-size:11px; font-weight:800; color:#475569; white-space:nowrap;">Parcial:</label>
                                <select id="sace-inject-parcial" aria-label="Parcial a inyectar en Macro SACE" class="a360-input" style="height:34px; font-size:12px; font-weight:700; padding:2px 8px; border-radius:8px; flex:1; min-width:0; width:100%;" onchange="Views.Sace.selectedParcialId = this.value;">
                                    ${parcialOpts}
                                </select>
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; width: 100%;">
                            <button type="button" onclick="Views.Sace.generateFilledFile()" class="btn btn-primary" style="display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 12px; font-weight: 800; font-size: 12px; border-radius: 10px; min-width: 0;">
                                <i data-lucide="download" style="width: 15px; height: 15px; flex-shrink: 0;"></i>
                                <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Llenar y Descargar (.xls)</span>
                            </button>
                            <button type="button" onclick="Views.Sace.triggerMacroUpload(Views.Sace.fileType || 'notas')" class="btn btn-secondary" title="Cambiar archivo" aria-label="Cambiar archivo" style="display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 10px 11px; font-weight: 700; font-size: 12px; border-radius: 10px; white-space: nowrap;">
                                <i data-lucide="refresh-cw" style="width: 14px; height: 14px;"></i>
                                <span>Cambiar</span>
                            </button>
                        </div>
                    </div>
                `;
            }
        }

        return `
            <div class="card sace-main-card" style="border-radius: var(--radius-md); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; width: 100%; box-sizing: border-box;">
                <!-- Barra Superior Ejecutiva Unificada con Estética SACE -->
                <div class="sace-exec-bar" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; background: #ffffff; border: 1px solid #dcdfe4; border-top: 3.5px solid #008ca8; border-radius: 10px; padding: 8px 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
                    <!-- Título y Selección de Curso -->
                    <div class="sace-exec-title-group" style="display: flex; align-items: center; gap: 10px; flex: 1; min-width: 270px;">
                        <div style="width: 38px; height: 38px; border-radius: 8px; background: #f5f6f7; border: 1px solid #dcdfe4; display: grid; place-items: center; flex-shrink: 0;">
                            ${typeof UI !== 'undefined' && UI.getSaceIconSvg ? UI.getSaceIconSvg('sace_macro', 34) : '<i data-lucide="shield-check" style="width: 18px; height: 18px;"></i>'}
                        </div>
                        <div style="min-width: 0;">
                            <h2 style="font-size: 13.5px; font-weight: 800; color: #1e293b; margin: 0; line-height: 1.2;">
                                Integración SACE
                            </h2>
                            <span style="font-size: 9.5px; font-weight: 700; color: #7F8C8D;">
                                Orden Femenino (A-Z) → Masculino (A-Z)
                            </span>
                        </div>
                        <div class="sace-exec-course-wrap" style="display: flex; align-items: center; gap: 6px; margin-left: 6px;">
                            <select id="sace-active-course" class="a360-input" style="font-size: 11.5px; height: 30px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border-color: #dcdfe4;" onchange="Views.Sace.selectedCourseId = this.value; Store.data.activeCourseId = this.value; if (typeof UI !== 'undefined' && UI.updateCourseSelector) UI.updateCourseSelector(); Views.Sace.loadPersonalityData(); if (Views.Sace.workbook) Views.Sace.recalculateMatches(); Router.render();">
                                ${courseOptionsHtml}
                            </select>
                        </div>
                    </div>

                    <!-- Botones de Acción Directa y Copiado Rápido -->
                    <div class="sace-exec-actions" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                        <button type="button" onclick="Views.Sace.generateDirectSaceFile(Views.Sace.selectedCourseId, 'all', 'notas_inasistencias')" class="btn btn-primary btn-sm" style="display: inline-flex; align-items: center; gap: 5px; font-weight: 800; font-size: 11px; padding: 5px 10px; border-radius: 6px; background: linear-gradient(135deg,#0b4fa3,#008ca8); border: none; color: #ffffff; box-shadow: 0 2px 6px rgba(11,79,163,0.22);">
                            <i data-lucide="file-down" style="width: 13px; height: 13px;"></i> Generar Macro SACE (.xls)
                        </button>
                        <button onclick="Views.Sace.copyAllParciales()" class="btn btn-secondary btn-sm" style="display: inline-flex; align-items: center; gap: 5px; font-weight: 800; font-size: 11px; padding: 5px 10px; border-radius: 6px; background: #f0f9ff; border: 1px solid #bae6fd; color: #0b4fa3;">
                            <i data-lucide="copy" style="width: 13px; height: 13px;"></i> Copiar Año (D8:K8)
                        </button>
                        <button onclick="Views.Sace.copyPersonalityTraits()" class="btn btn-secondary btn-sm" style="display: inline-flex; align-items: center; gap: 5px; font-weight: 700; font-size: 11px; padding: 5px 9px; border-radius: 6px; background: #fffbf2; border: 1px solid #F39C12; color: #b45309;">
                            <i data-lucide="heart-handshake" style="width: 13px; height: 13px; color: #F39C12;"></i> Conducta (E9)
                        </button>
                        <span class="sace-student-count-badge" style="font-size: 10px; font-weight: 800; color: #008ca8; background: #eff6ff; border: 1px solid #b8dce4; padding: 2px 8px; border-radius: 6px;">
                            ${totalStudents} alumnos
                        </span>
                    </div>
                </div>

                <!-- Botones Independientes para Subir y Descargar Macros Oficiales de SACE (.xls) -->
                <input type="file" id="sace-file-input" accept=".xls,.xlsx" style="display: none;" />
                <div class="sace-quick-cards-grid" id="sace-dropzone" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%;">
                    <button type="button" id="sace-upload-notas-btn" onclick="Views.Sace.triggerMacroUpload('notas')" style="background: #ffffff; border: 1.5px solid #008ca8; border-radius: 10px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer; text-align: center; box-shadow: 0 2px 6px rgba(0, 140, 168,0.08); transition: all 0.15s;">
                        <div style="width: 34px; height: 34px; border-radius: 9px; background: #eff6ff; color: #008ca8; display: grid; place-items: center;">
                            <i data-lucide="upload" style="width: 18px; height: 18px;"></i>
                        </div>
                        <span style="font-size: 11.5px; font-weight: 800; color: #0f172a; line-height: 1.15;">Subir Macro de Notas</span>
                        <span style="font-size: 9.5px; font-weight: 600; color: #64748b;">Inyecta notas y faltas (.xls)</span>
                    </button>
                    <button type="button" id="sace-upload-personalidad-btn" onclick="Views.Sace.triggerMacroUpload('personalidad')" style="background: #ffffff; border: 1.5px solid #7c3aed; border-radius: 10px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer; text-align: center; box-shadow: 0 2px 6px rgba(124,58,237,0.08); transition: all 0.15s;">
                        <div style="width: 34px; height: 34px; border-radius: 9px; background: #f5f3ff; color: #7c3aed; display: grid; place-items: center;">
                            <i data-lucide="upload" style="width: 18px; height: 18px;"></i>
                        </div>
                        <span style="font-size: 11.5px; font-weight: 800; color: #0f172a; line-height: 1.15;">Subir Macro Personalidad</span>
                        <span style="font-size: 9.5px; font-weight: 600; color: #64748b;">Inyecta 5 rasgos SACE (.xls)</span>
                    </button>
                    <button type="button" id="sace-download-notas-btn" onclick="Views.Sace.generateDirectSaceFile(Views.Sace.selectedCourseId, 'all', 'notas_inasistencias')" style="background: #f0f9ff; border: 1.5px solid #0b4fa3; border-radius: 10px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer; text-align: center; box-shadow: 0 2px 6px rgba(11,79,163,0.10); transition: all 0.15s;">
                        <div style="width: 34px; height: 34px; border-radius: 9px; background: linear-gradient(135deg,#0b4fa3,#008ca8); color: #ffffff; display: grid; place-items: center;">
                            <i data-lucide="file-down" style="width: 18px; height: 18px;"></i>
                        </div>
                        <span style="font-size: 11.5px; font-weight: 800; color: #0b4fa3; line-height: 1.15;">Descargar Macro de Notas</span>
                        <span style="font-size: 9.5px; font-weight: 600; color: #475569;">Formato oficial SACE (.xls)</span>
                    </button>
                    <button type="button" id="sace-download-personalidad-btn" onclick="Views.Sace.generateDirectSaceFile(Views.Sace.selectedCourseId, Views.Sace.selectedParcialId === 'all' ? 'p1' : (Views.Sace.selectedParcialId || 'p1'), 'personalidad')" style="background: #faf5ff; border: 1.5px solid #7c3aed; border-radius: 10px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer; text-align: center; box-shadow: 0 2px 6px rgba(124,58,237,0.10); transition: all 0.15s;">
                        <div style="width: 34px; height: 34px; border-radius: 9px; background: linear-gradient(135deg,#7c3aed,#9333ea); color: #ffffff; display: grid; place-items: center;">
                            <i data-lucide="file-down" style="width: 18px; height: 18px;"></i>
                        </div>
                        <span style="font-size: 11.5px; font-weight: 800; color: #6d28d9; line-height: 1.15;">Descargar Macro Personalidad</span>
                        <span style="font-size: 9.5px; font-weight: 600; color: #475569;">5 rasgos oficiales SACE (.xls)</span>
                    </button>
                </div>

                <!-- Tarjeta inmediata de estado y descarga cuando hay una Macro SACE cargada -->
                ${fileStatusCard}

                <!-- Tira de Resumen Compacta -->
                <div class="sace-info-banner" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 10px; font-size: 11px; color: var(--text-soft); display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                    <span style="display: inline-flex; align-items: center; gap: 5px; font-weight: 600;">
                        <i data-lucide="check-circle-2" style="width: 13px; height: 13px; color: #16a34a; flex-shrink: 0;"></i>
                        Sube tu archivo <strong>.xls</strong> de SACE arriba para llenarlo automáticamente.
                    </span>
                    <span style="font-size: 10.5px; font-weight: 800; color: #0284c7; white-space: nowrap;">
                        ${studentsWithGrades} con notas
                    </span>
                </div>

                <!-- Aviso de desplazamiento horizontal solo en móvil -->
                <div class="sace-mobile-scroll-hint">
                    <span>↔ Desliza la tabla horizontalmente para ver los 4 parciales</span>
                </div>

                <!-- Tabla Oficial Exacta SACE (12 columnas A-L, idéntica al archivo .xls de SACE) -->
                <div style="width: 100%; box-sizing: border-box;">
                    <div class="sace-table-scroll" style="overflow-x: auto; overflow-y: auto; border: 1px solid #cbd5e1; border-radius: 8px; max-height: calc(100vh - 195px); min-height: 460px; box-shadow: 0 1px 3px rgba(0,0,0,0.03); background: #ffffff;">
                        <table class="sace-main-table" style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left; min-width: 920px;">
                            <thead>
                                <!-- 5 Filas Oficiales de Membrete SACE (A1:L5) -->
                                <tr style="background: #ffffff; border-bottom: 1px solid #e2e8f0;">
                                    <th colspan="12" style="padding: 5px 10px; text-align: center; font-size: 12px; font-weight: 800; color: #0f172a; letter-spacing: 0.02em;">${saceMeta.row1}</th>
                                </tr>
                                <tr style="background: #ffffff; border-bottom: 1px solid #e2e8f0;">
                                    <th colspan="12" style="padding: 4px 10px; text-align: center; font-size: 11px; font-weight: 700; color: #334155;">${saceMeta.row2}</th>
                                </tr>
                                <tr style="background: #ffffff; border-bottom: 1px solid #e2e8f0;">
                                    <th colspan="12" style="padding: 4px 10px; text-align: center; font-size: 11.5px; font-weight: 800; color: #0f172a;">${saceMeta.row3}</th>
                                </tr>
                                <tr style="background: #ffffff; border-bottom: 1px solid #e2e8f0;">
                                    <th colspan="12" style="padding: 4px 10px; text-align: center; font-size: 11px; font-weight: 700; color: #334155;">${saceMeta.row4}</th>
                                </tr>
                                <tr style="background: #f8fafc; border-bottom: 1.5px solid #94a3b8;">
                                    <th colspan="12" style="padding: 5px 10px; text-align: center; font-size: 11.5px; font-weight: 900; color: #0f172a;">${saceMeta.row5}</th>
                                </tr>

                                <!-- Fila 6 de Encabezados Oficiales SACE -->
                                <tr style="background: #f1f5f9; border-bottom: 1px solid #94a3b8;">
                                    <th rowspan="2" style="padding: 6px 6px; color: #0f172a; font-weight: 800; text-align: center; border-right: 1px solid #94a3b8; font-size: 10px; white-space: nowrap;">DOCUMENTO</th>
                                    <th rowspan="2" style="padding: 6px 6px; color: #0f172a; font-weight: 800; text-align: center; border-right: 1px solid #94a3b8; font-size: 10px; white-space: nowrap;">IDENTIDAD</th>
                                    <th rowspan="2" style="padding: 6px 8px; color: #0f172a; font-weight: 800; text-align: center; min-width: 210px; border-right: 1px solid #94a3b8; font-size: 10px;">NOMBRE</th>

                                    <!-- PARCIAL I (#CCCCFF) -->
                                    <th colspan="2" style="padding: 4px 5px; text-align: center; border-right: 1px solid #94a3b8; background: #CCCCFF; color: #0f172a;">
                                        <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                                            <span style="font-weight: 900; font-size: 10px;">PARCIAL I</span>
                                            <button type="button" onclick="Views.Sace.copyParcial('p1', 'both')" title="Copiar Parcial I (pegar en D8)" style="padding: 1px 4px; font-size: 9px; font-weight: 800; border-radius: 4px; background: rgba(15,23,42,0.12); color: #0f172a; border: none; display: inline-flex; align-items: center; cursor: pointer;">
                                                <i data-lucide="copy" style="width: 10px; height: 10px;"></i>
                                            </button>
                                        </div>
                                    </th>

                                    <!-- PARCIAL II (#CC99FF) -->
                                    <th colspan="2" style="padding: 4px 5px; text-align: center; border-right: 1px solid #94a3b8; background: #CC99FF; color: #0f172a;">
                                        <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                                            <span style="font-weight: 900; font-size: 10px;">PARCIAL II</span>
                                            <button type="button" onclick="Views.Sace.copyParcial('p2', 'both')" title="Copiar Parcial II (pegar en F8)" style="padding: 1px 4px; font-size: 9px; font-weight: 800; border-radius: 4px; background: rgba(15,23,42,0.12); color: #0f172a; border: none; display: inline-flex; align-items: center; cursor: pointer;">
                                                <i data-lucide="copy" style="width: 10px; height: 10px;"></i>
                                            </button>
                                        </div>
                                    </th>

                                    <!-- PARCIAL III (#C0C0C0) -->
                                    <th colspan="2" style="padding: 4px 5px; text-align: center; border-right: 1px solid #94a3b8; background: #C0C0C0; color: #0f172a;">
                                        <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                                            <span style="font-weight: 900; font-size: 10px;">PARCIAL III</span>
                                            <button type="button" onclick="Views.Sace.copyParcial('p3', 'both')" title="Copiar Parcial III (pegar en H8)" style="padding: 1px 4px; font-size: 9px; font-weight: 800; border-radius: 4px; background: rgba(15,23,42,0.12); color: #0f172a; border: none; display: inline-flex; align-items: center; cursor: pointer;">
                                                <i data-lucide="copy" style="width: 10px; height: 10px;"></i>
                                            </button>
                                        </div>
                                    </th>

                                    <!-- PARCIAL IV (#9999FF) -->
                                    <th colspan="2" style="padding: 4px 5px; text-align: center; border-right: 1px solid #94a3b8; background: #9999FF; color: #0f172a;">
                                        <div style="display: flex; align-items: center; justify-content: center; gap: 4px;">
                                            <span style="font-weight: 900; font-size: 10px;">PARCIAL IV</span>
                                            <button type="button" onclick="Views.Sace.copyParcial('p4', 'both')" title="Copiar Parcial IV (pegar en J8)" style="padding: 1px 4px; font-size: 9px; font-weight: 800; border-radius: 4px; background: rgba(15,23,42,0.12); color: #0f172a; border: none; display: inline-flex; align-items: center; cursor: pointer;">
                                                <i data-lucide="copy" style="width: 10px; height: 10px;"></i>
                                            </button>
                                        </div>
                                    </th>

                                    <th rowspan="2" style="padding: 6px 6px; text-align: center; color: #0f172a; font-weight: 800; font-size: 10px; white-space: nowrap;">RECUPERACIÓN</th>
                                </tr>

                                <!-- Fila 7 de Subencabezados Oficiales SACE -->
                                <tr style="font-size: 9.5px; color: #0f172a; background: #f8fafc; border-bottom: 1.5px solid #94a3b8;">
                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #cbd5e1; font-weight: 700; white-space: nowrap;">INASISTENCIAS</th>
                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #94a3b8; font-weight: 800; white-space: nowrap;">NOTA TOTAL</th>

                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #cbd5e1; font-weight: 700; white-space: nowrap;">INASISTENCIAS</th>
                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #94a3b8; font-weight: 800; white-space: nowrap;">NOTA TOTAL</th>

                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #cbd5e1; font-weight: 700; white-space: nowrap;">INASISTENCIAS</th>
                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #94a3b8; font-weight: 800; white-space: nowrap;">NOTA TOTAL</th>

                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #cbd5e1; font-weight: 700; white-space: nowrap;">INASISTENCIAS</th>
                                    <th style="padding: 4px 4px; text-align: center; border-right: 1px solid #94a3b8; font-weight: 800; white-space: nowrap;">NOTA TOTAL</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRows.length > 0 ? tableRows : `
                                    <tr>
                                        <td colspan="12" style="padding: 24px; text-align: center; color: var(--text-muted); font-style: italic;">
                                            No hay alumnos matriculados en el curso seleccionado.
                                        </td>
                                    </tr>
                                `}
                                <tr style="background: #f8fafc; border-top: 1.5px solid #94a3b8;">
                                    <td colspan="12" style="padding: 6px 10px; text-align: center; font-weight: 700; font-size: 11px; color: #334155;">**********************Fin del documento**********************</td>
                                </tr>
                                <tr style="background: #ffffff; border-top: 1px solid #e2e8f0;">
                                    <td colspan="12" style="padding: 6px 10px; text-align: center; font-size: 10.5px; color: #475569;">Nota: Únicamente ingrese notas en las casillas generadas por el sistema para este documento, de ninguna forma altere el formato y diseño de este.</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Enlace al portal SACE -->
                <div style="border-top: 1px solid var(--border-soft); padding-top: 12px; display: flex; justify-content: flex-end;">
                    <a href="https://sace.se.gob.hn" target="_blank" class="btn btn-secondary btn-sm" style="display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px;">
                        Abrir Portal SACE (sace.se.gob.hn) <i data-lucide="external-link" style="width: 13px;"></i>
                    </a>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 2: Importar
    // ────────────────────────────────────────────────────────────────────────
    renderStep2() {
        const courses = Store.get('cursos') || [];
        const isFileLoaded = !!this.selectedFile;
        const isUnknown = this.fileType === 'unknown';
        
        let fileStatusCard = '';
        if (isFileLoaded) {
            if (isUnknown) {
                fileStatusCard = `
                    <div style="background: rgba(229, 57, 73, 0.05); border: 1px solid rgba(229, 57, 73, 0.2); border-radius: var(--radius-md); padding: 16px; display: flex; align-items: center; gap: 12px;">
                        <div style="width: 36px; height: 36px; border-radius: 50%; background: rgba(229, 57, 73, 0.1); color: var(--danger); display: grid; place-items: center; flex-shrink: 0;">
                            <i data-lucide="alert-triangle" style="width: 18px; height: 18px;"></i>
                        </div>
                        <div>
                            <h4 style="margin: 0; font-size: 13.5px; font-weight: 700; color: var(--text-main);">Archivo no reconocido</h4>
                            <p style="margin: 3px 0 0; font-size: 12px; color: var(--text-muted);">
                                El archivo subido no coincide con las plantillas de calificaciones ni de conducta de SACE. Por favor, suba un archivo oficial descargado del portal.
                            </p>
                        </div>
                    </div>
                `;
            } else {
                const badgeColor = this.fileType === 'notas' ? 'var(--primary)' : 'var(--brand-purple)';
                const badgeBg = this.fileType === 'notas' ? 'rgba(0,200,83,0.08)' : 'rgba(123,31,162,0.08)';
                const typeLabel = this.fileType === 'notas' ? 'Notas e inasistencias' : 'Personalidad / Conducta';
                
                fileStatusCard = `
                    <div style="background: var(--bg-muted); border: 1px solid var(--border-soft); border-radius: var(--radius-md); padding: 16px; display: flex; flex-direction: column; gap: 12px;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); display: block; letter-spacing:0.03em;">Archivo Cargado</span>
                                <strong style="font-size: 13px; color: var(--text-main); font-family: monospace;">${this.selectedFile.name}</strong>
                            </div>
                            <span style="font-size: 11px; padding: 4px 10px; background: ${badgeBg}; border: 1px solid ${badgeColor}; border-radius: 99px; color: ${badgeColor}; font-weight: 700;">
                                ${typeLabel}
                            </span>
                        </div>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; border-top: 1px solid var(--border-soft); padding-top: 10px;">
                            <div><strong>Centro:</strong> <span style="color: var(--text-main); font-weight: 600;">${this.detectedCenter || 'No especificado'}</span></div>
                            <div><strong>Grado / Sección:</strong> <span style="color: var(--text-main); font-weight: 600;">${this.detectedGrade || 'No especificado'} ${this.detectedSection ? `- Sec. ${this.detectedSection}` : ''}</span></div>
                            <div style="grid-column: span 2;"><strong>Asignatura SACE:</strong> <span style="color: var(--text-main); font-weight: 600;">${this.detectedSubject || 'No especificado'}</span></div>
                        </div>
                    </div>

                    <!-- Configuración del curso y parcial a inyectar -->
                    <div class="border-t" style="border-color: var(--border-soft); padding-top: 16px; display: flex; flex-direction: column; gap: 16px;">
                        <div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                <label class="font-bold text-xs uppercase tracking-wider text-muted" style="margin: 0;">Curso Equivalente en Aula 360 HN:</label>
                                ${this.autoMatchedCourse ? `
                                    <span style="font-size: 10px; font-weight: 800; color: var(--primary); background: rgba(0, 200, 83, 0.08); padding: 2px 8px; border-radius: 99px; border: 1px solid rgba(0, 200, 83, 0.2); display: inline-flex; align-items: center; gap: 4px;">
                                        <i data-lucide="compass" style="width: 12px;"></i> Auto-detectado
                                    </span>
                                ` : ''}
                            </div>
                            <select id="sace-course-select" class="a360-input" style="width: 100%; font-size: 13px; height: 38px;" onchange="Views.Sace.selectedCourseId = this.value; Views.Sace.autoMatchedCourse = false; Views.Sace.loadPersonalityData(); Router.render();">
                                <option value="">-- Seleccionar curso registrado --</option>
                                ${this.renderCourseOptions(this.selectedCourseId)}
                            </select>
                        </div>

                        <div>
                            <label class="font-bold text-xs uppercase tracking-wider text-muted" style="display: block; margin-bottom: 6px;">Seleccionar Parcial a Llenar:</label>
                            <select id="sace-parcial-select" class="a360-input" style="width: 100%; font-size: 13px; height: 38px;" onchange="Views.Sace.selectedParcialId = this.value; Router.render();">
                                <option value="p1" ${this.selectedParcialId === 'p1' ? 'selected' : ''}>I Parcial</option>
                                <option value="p2" ${this.selectedParcialId === 'p2' ? 'selected' : ''}>II Parcial</option>
                                <option value="p3" ${this.selectedParcialId === 'p3' ? 'selected' : ''}>III Parcial</option>
                                <option value="p4" ${this.selectedParcialId === 'p4' ? 'selected' : ''}>IV Parcial</option>
                                ${this.fileType === 'notas' ? `<option value="all" ${this.selectedParcialId === 'all' ? 'selected' : ''}>Todos los Parciales (Llenado Anual Completo + Recuperación)</option>` : ''}
                            </select>
                        </div>
                    </div>
                `;
            }
        }

        const isNextEnabled = isFileLoaded && !isUnknown && this.selectedCourseId !== '';

        return `
            <div class="card" style="border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 32px; display: flex; flex-direction: column; gap: 24px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3 class="text-lg font-bold" style="margin: 0; color: var(--text-main);">Importar archivo descargado</h3>
                    <button onclick="Views.Sace.goToStep(1)" class="btn btn-sm" style="background: transparent; border: none; color: var(--text-muted); display: flex; align-items: center; gap: 6px; padding: 0;">
                        <i data-lucide="chevron-left" style="width: 16px;"></i> Atrás
                    </button>
                </div>

                <!-- Zona de Dropzone -->
                <div id="sace-dropzone" style="border: 2px dashed #cbd5e1; border-radius: var(--radius-md); padding: 36px 20px; text-align: center; cursor: pointer; transition: all 0.2s; display: flex; flex-direction: column; align-items: center; gap: 12px; background: ${isFileLoaded ? 'rgba(0, 200, 83, 0.01)' : 'transparent'};">
                    <input type="file" id="sace-file-input" accept=".xls,.xlsx" style="display: none;" />
                    <div style="width: 48px; height: 48px; border-radius: 50%; background: #f8fafc; border: 1px solid #e2e8f0; display: grid; place-items: center; color: #64748b;">
                        <i data-lucide="upload-cloud" style="width: 22px; height: 22px;"></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-sm" style="margin: 0; color: var(--text-main);">
                            ${isFileLoaded ? 'Cambiar archivo Excel cargado' : 'Arrastre la plantilla Excel aquí'}
                        </h4>
                        <p class="text-xs text-muted mt-1">O haga clic para seleccionarla desde su dispositivo</p>
                    </div>
                    <span style="font-size: 10px; padding: 4px 10px; background: #f1f5f9; border-radius: 99px; font-weight: 700; color: #64748b; border: 1px solid #e2e8f0;">Soporta formatos .xls y .xlsx</span>
                </div>

                <!-- Tarjeta de Estado del archivo -->
                ${fileStatusCard}

                <!-- Botones de Navegación -->
                <div style="display: flex; justify-content: space-between; margin-top: 10px; border-top: 1px solid var(--border-soft); padding-top: 20px;">
                    <button onclick="Views.Sace.goToStep(1)" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 6px;">
                        <i data-lucide="arrow-left" style="width: 16px;"></i> Inicio
                    </button>
                    
                    <button onclick="Views.Sace.executeConciliation()" class="btn btn-primary" ${!isNextEnabled ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''} style="display: inline-flex; align-items: center; gap: 6px;">
                        Siguiente: Vincular alumnos <i data-lucide="arrow-right" style="width: 16px;"></i>
                    </button>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 3: Vincular alumnos (Coincidencia de DNI + Auto-vincular por Nombre)
    // ────────────────────────────────────────────────────────────────────────
    renderStep3() {
        const totalSace = this.matchedStudents.length + this.unmatchedSaceStudents.length;
        const totalMatches = this.matchedStudents.filter(m => !m.warning && !m.matchedByName).length;
        const totalNameMatches = this.matchedStudents.filter(m => m.matchedByName).length;
        const totalWarnings = this.matchedStudents.filter(m => m.warning && !m.matchedByName).length;
        const totalUnmatchedSace = this.unmatchedSaceStudents.length;
        const totalDuplicates = this.duplicateSaceStudents.length;

        const linkedLocalIds = new Set(this.matchedStudents.map(m => m.localId));
        const availableLocalStudents = this.unmatchedLocalStudents.filter(st => !linkedLocalIds.has(st.id));

        return `
            <div class="card" style="border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 32px; display: flex; flex-direction: column; gap: 24px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h3 class="text-lg font-bold" style="margin: 0; color: var(--text-main);">Vincular alumnos</h3>
                        <p style="font-size:12px; color: var(--text-muted); margin: 3px 0 0;">Relacione a los alumnos del archivo SACE con sus registros locales usando su identidad.</p>
                    </div>
                    <button onclick="Views.Sace.goToStep(2)" class="btn btn-sm" style="background: transparent; border: none; color: var(--text-muted); display: flex; align-items: center; gap: 6px; padding:0;">
                        <i data-lucide="chevron-left" style="width: 16px;"></i> Atrás
                    </button>
                </div>

                <!-- Tarjetas de Estado (KPIs) -->
                <div style="display: grid; grid-template-columns: repeat(2, 1fr) !important; gap: 12px;" class="md:grid-cols-4">
                    <div style="background: #f8fafc; border: 1px solid var(--border-soft); border-radius: var(--radius-sm); padding: 12px; text-align: center;">
                        <div style="font-size: 20px; font-weight: 800; color: var(--text-main);">${totalSace}</div>
                        <div style="font-size: 10px; color: var(--text-muted); text-transform: uppercase; font-weight: 700; margin-top:2px;">En plantilla SACE</div>
                    </div>
                    <div style="background: rgba(0, 200, 83, 0.04); border: 1px solid rgba(0, 200, 83, 0.15); border-radius: var(--radius-sm); padding: 12px; text-align: center;">
                        <div style="font-size: 20px; font-weight: 800; color: var(--primary);">${totalMatches + totalNameMatches}</div>
                        <div style="font-size: 10px; color: var(--primary); text-transform: uppercase; font-weight: 700; margin-top:2px;">Vinculados (${totalNameMatches} por Nombre)</div>
                    </div>
                    <div style="background: rgba(245, 158, 11, 0.04); border: 1px solid rgba(245, 158, 11, 0.15); border-radius: var(--radius-sm); padding: 12px; text-align: center;">
                        <div style="font-size: 20px; font-weight: 800; color: #f59e0b;">${totalWarnings}</div>
                        <div style="font-size: 10px; color: #f59e0b; text-transform: uppercase; font-weight: 700; margin-top:2px;">Diferente Nombre</div>
                    </div>
                    <div style="background: rgba(220, 38, 38, 0.04); border: 1px solid rgba(220, 38, 38, 0.15); border-radius: var(--radius-sm); padding: 12px; text-align: center;">
                        <div style="font-size: 20px; font-weight: 800; color: #dc2626;">${totalUnmatchedSace}</div>
                        <div style="font-size: 10px; color: #dc2626; text-transform: uppercase; font-weight: 700; margin-top:2px;">No Vinculados</div>
                    </div>
                </div>

                ${totalDuplicates > 0 ? `
                    <div style="background: rgba(220, 38, 38, 0.04); border: 1px solid rgba(220, 38, 38, 0.15); border-radius: var(--radius-md); padding: 12px 16px; font-size: 12px; color: #dc2626; display: flex; align-items: center; gap: 8px;">
                        <i data-lucide="alert-octagon" style="width: 16px; flex-shrink: 0;"></i>
                        <span><strong>¡Atención!</strong> Se detectaron <strong>${totalDuplicates} identidades duplicadas</strong> en el Excel. Se recomienda verificar el archivo.</span>
                    </div>
                ` : ''}

                <!-- Mensaje aclaratorio de migración automática -->
                ${totalNameMatches > 0 ? `
                    <div style="background: rgba(123, 31, 162, 0.04); border: 1px solid rgba(123, 31, 162, 0.15); border-radius: var(--radius-md); padding: 12px 16px; font-size: 12px; color: #7b1fa2; display: flex; align-items: center; gap: 8px;">
                        <i data-lucide="compass" style="width: 16px; flex-shrink: 0; color: #7b1fa2;"></i>
                        <span>Se han auto-vinculado <strong>${totalNameMatches} alumnos por coincidencia de nombre</strong>. Aula 360 HN ha guardado sus números de identidad (DNI) para futuras exportaciones automáticas.</span>
                    </div>
                ` : ''}

                <!-- Tabla de Vinculación -->
                <div style="overflow-x: auto; border: 1px solid var(--border-soft); border-radius: var(--radius-md); max-height: 380px;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; text-align: left;">
                        <thead style="background: var(--bg-muted); border-bottom: 2px solid var(--border-soft); position: sticky; top: 0; z-index: 10;">
                            <tr>
                                <th style="padding: 10px 16px; color: var(--text-muted); font-weight: 700;">Identidad (DNI)</th>
                                <th style="padding: 10px 16px; color: var(--text-muted); font-weight: 700;">Nombre en Plantilla SACE</th>
                                <th style="padding: 10px 16px; color: var(--text-muted); font-weight: 700;">Alumno en Aula 360 HN</th>
                                <th style="padding: 10px 16px; text-align: center; color: var(--text-muted); font-weight: 700; width: 140px;">Vinculación</th>
                            </tr>
                        </thead>
                        <tbody>
                            <!-- Vinculados Exitosamente (Automático por DNI, por Nombre o Manual) -->
                            ${this.matchedStudents.map(m => {
                                const badgeColor = m.warning ? '#f59e0b' : 'var(--primary)';
                                const badgeBg = m.warning ? 'rgba(245,158,11,0.06)' : 'rgba(0,200,83,0.06)';
                                const badgeBorder = m.warning ? 'rgba(245,158,11,0.2)' : 'rgba(0,200,83,0.2)';
                                const label = m.warning ? 'Alerta Nombre' : 'Vinculado';
                                
                                return `
                                    <tr style="border-bottom: 1px solid var(--border-soft); background: var(--surface);">
                                        <td style="padding: 10px 16px; font-weight: 700; color: var(--text-main); font-family: monospace;">${m.saceIdentidad}</td>
                                        <td style="padding: 10px 16px; color: var(--text-main);">${m.saceNombre}</td>
                                        <td style="padding: 10px 16px; color: var(--text-main); font-weight: 600;">
                                            ${m.localNombre}
                                            ${m.matchedByName ? ' <span style="font-size: 9px; font-weight: 700; color: #7b1fa2; background: rgba(123,31,162,0.08); padding: 1px 4px; border-radius: 4px; border: 1px solid rgba(123,31,162,0.2);">Por Nombre</span>' : ''}
                                            ${m.manualLink ? ' <span style="font-size: 9px; font-weight: 700; color: var(--info); background: rgba(41,121,255,0.08); padding: 1px 4px; border-radius: 4px; border: 1px solid rgba(41,121,255,0.2);">Manual</span>' : ''}
                                        </td>
                                        <td style="padding: 10px 16px; text-align: center;">
                                            <span style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 6px; color: ${badgeColor}; background: ${badgeBg}; border: 1px solid ${badgeBorder}; display: inline-block; width: 100px;">${label}</span>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}

                            <!-- No Vinculados de SACE -->
                            ${this.unmatchedSaceStudents.map(u => {
                                const optionsHtml = availableLocalStudents.map(st => `
                                    <option value="${st.id}">${st.nombreCompleto}</option>
                                `).join('');
                                
                                return `
                                    <tr style="border-bottom: 1px solid var(--border-soft); background: rgba(220, 38, 38, 0.01);">
                                        <td style="padding: 10px 16px; font-weight: 700; color: var(--text-muted); font-family: monospace;">${u.identidad || 'Sin identidad'}</td>
                                        <td style="padding: 10px 16px; color: var(--text-main);">${u.nombre}</td>
                                        <td style="padding: 6px 16px;">
                                            <select class="a360-input" style="width: 100%; font-size: 11px; padding: 4px 8px; height: 28px; border-color: rgba(220,38,38,0.25);" onchange="Views.Sace.linkStudentManually('${u.identidad}', this.value)">
                                                <option value="">-- Vincular manualmente --</option>
                                                ${optionsHtml}
                                            </select>
                                        </td>
                                        <td style="padding: 10px 16px; text-align: center;">
                                            <span style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 6px; color: #dc2626; background: rgba(220,38,38,0.06); border: 1px solid rgba(220,38,38,0.2); display: inline-block; width: 100px;">No Vinculado</span>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>

                <!-- Alumnos locales que no están en la plantilla -->
                ${this.unmatchedLocalStudents.length > 0 ? `
                    <div style="background: rgba(2, 132, 199, 0.04); border: 1px solid rgba(2, 132, 199, 0.15); border-radius: var(--radius-md); padding: 14px 18px; font-size: 12px; color: var(--text-soft); display: flex; flex-direction: column; gap: 6px;">
                        <span style="font-weight: 700; color: var(--info); display: flex; align-items: center; gap: 6px; margin:0;"><i data-lucide="info" style="width:14px;"></i> Alumnos en Aula 360 HN que no figuran en la plantilla Excel SACE:</span>
                        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px;">
                            ${this.unmatchedLocalStudents.map(st => `
                                <span style="background: #ffffff; padding: 3px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-weight: 600; font-size: 11px;">${st.nombreCompleto}</span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- Botones de Navegación -->
                <div style="display: flex; justify-content: space-between; margin-top: 10px; border-top: 1px solid var(--border-soft); padding-top: 20px;">
                    <button onclick="Views.Sace.goToStep(2)" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 6px;">
                        <i data-lucide="arrow-left" style="width: 16px;"></i> Cambiar plantilla
                    </button>
                    
                    <button onclick="Views.Sace.goToStep(4)" class="btn btn-primary" ${this.matchedStudents.length === 0 ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''} style="display: inline-flex; align-items: center; gap: 6px;">
                        Siguiente: Verificar datos <i data-lucide="arrow-right" style="width: 16px;"></i>
                    </button>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 4: Verificar datos
    // ────────────────────────────────────────────────────────────────────────
    renderStep4() {
        const isNotas = this.fileType === 'notas';
        const parcialLabel = this.selectedParcialId === 'p1' ? 'I Parcial' :
                             this.selectedParcialId === 'p2' ? 'II Parcial' :
                             this.selectedParcialId === 'p3' ? 'III Parcial' :
                             this.selectedParcialId === 'p4' ? 'IV Parcial' : 'Todos los Parciales (Anual Completo)';
        
        let tableHeader = '';
        let tableRows = '';

        if (isNotas) {
            tableHeader = `
                <tr>
                    <th style="padding: 10px 16px; color: var(--text-muted); font-weight: 700;">Estudiante</th>
                    <th style="padding: 10px 16px; text-align: center; color: var(--text-muted); font-weight: 700; width: 25%;">Calificación Local</th>
                    <th style="padding: 10px 16px; text-align: center; color: var(--text-muted); font-weight: 700; width: 25%;">Inasistencias Locales</th>
                    <th style="padding: 10px 16px; text-align: center; color: var(--text-muted); font-weight: 700; width: 20%;">Validación</th>
                </tr>
            `;

            tableRows = this.matchedStudents.map(m => {
                const gr = m.gradesData || {};
                let gradeVal = '';
                let absVal = '';
                
                if (this.selectedParcialId === 'p1') { gradeVal = gr.p1_nt; absVal = gr.p1_in; }
                else if (this.selectedParcialId === 'p2') { gradeVal = gr.p2_nt; absVal = gr.p2_in; }
                else if (this.selectedParcialId === 'p3') { gradeVal = gr.p3_nt; absVal = gr.p3_in; }
                else if (this.selectedParcialId === 'p4') { gradeVal = gr.p4_nt; absVal = gr.p4_in; }
                else if (this.selectedParcialId === 'all') {
                    const gList = [gr.p1_nt, gr.p2_nt, gr.p3_nt, gr.p4_nt].filter(v => v !== '' && v !== undefined);
                    gradeVal = gList.length > 0 ? gList.join(' | ') : '';
                    const aList = [gr.p1_in, gr.p2_in, gr.p3_in, gr.p4_in].filter(v => v !== '' && v !== undefined && v > 0);
                    absVal = aList.length > 0 ? aList.reduce((sum, n) => sum + Number(n), 0) : 0;
                }

                const gradeDisplay = gradeVal !== '' && gradeVal !== undefined ? gradeVal : '—';
                const absDisplay = absVal !== '' && absVal !== undefined && absVal > 0 ? absVal : '0';

                let hasError = false;
                let validationLabel = 'Válido';
                let badgeColor = 'var(--primary)';
                let badgeBg = 'rgba(0,200,83,0.06)';
                
                if (gradeVal === '' || gradeVal === undefined) {
                    validationLabel = 'Sin Calificación';
                    badgeColor = '#f59e0b';
                    badgeBg = 'rgba(245,158,11,0.06)';
                } else if (this.selectedParcialId !== 'all' && (isNaN(Number(gradeVal)) || Number(gradeVal) < 0 || Number(gradeVal) > 100)) {
                    validationLabel = 'Calificación Inválida';
                    badgeColor = '#dc2626';
                    badgeBg = 'rgba(220,38,38,0.06)';
                    hasError = true;
                } else if (absVal !== '' && (isNaN(Number(absVal)) || Number(absVal) < 0)) {
                    validationLabel = 'Inasistencias Inválidas';
                    badgeColor = '#dc2626';
                    badgeBg = 'rgba(220,38,38,0.06)';
                    hasError = true;
                }

                return `
                    <tr style="border-bottom: 1px solid var(--border-soft); background: var(--surface);">
                        <td style="padding: 10px 16px;">
                            <div style="font-weight: bold; color: var(--text-main);">${m.saceNombre}</div>
                            <div style="font-size: 10px; color: var(--text-muted); font-family: monospace;">ID: ${m.saceIdentidad}</div>
                        </td>
                        <td style="padding: 10px 16px; text-align: center; font-size: 13px; font-weight: 700; color: var(--text-main);">${gradeDisplay}</td>
                        <td style="padding: 10px 16px; text-align: center; font-size: 13px; font-weight: 600; color: var(--text-main);">${absDisplay}</td>
                        <td style="padding: 10px 16px; text-align: center;">
                            <span style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 6px; color: ${badgeColor}; background: ${badgeBg}; display: inline-block;">${validationLabel}</span>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            tableHeader = `
                <tr>
                    <th style="padding: 10px 16px; color: var(--text-muted); font-weight: 700; width: 25%;">Estudiante</th>
                    <th style="padding: 10px 10px; text-align: center; color: var(--text-muted); font-weight: 700; font-size:11px;">Puntualidad</th>
                    <th style="padding: 10px 10px; text-align: center; color: var(--text-muted); font-weight: 700; font-size:11px;">Espíritu Trabajo</th>
                    <th style="padding: 10px 10px; text-align: center; color: var(--text-muted); font-weight: 700; font-size:11px;">Orden y Present.</th>
                    <th style="padding: 10px 10px; text-align: center; color: var(--text-muted); font-weight: 700; font-size:11px;">Sociabilidad</th>
                    <th style="padding: 10px 10px; text-align: center; color: var(--text-muted); font-weight: 700; font-size:11px;">Moralidad</th>
                </tr>
            `;

            tableRows = this.matchedStudents.map(m => {
                const sId = m.localId;
                const p = this.getPersonalityTraits(sId, this.selectedParcialId);

                const selectHtml = (field, currentVal) => `
                    <select class="a360-input" style="padding: 3px 6px; font-size: 11px; height: 28px; text-align: center; width: 100%; min-width: 90px;" onchange="Views.Sace.updatePersonalityTrait('${sId}', '${this.selectedParcialId}', '${field}', this.value)">
                        <option value="4" ${currentVal === 4 ? 'selected' : ''}>4 - Sobresaliente</option>
                        <option value="3" ${currentVal === 3 ? 'selected' : ''}>3 - Muy Bueno</option>
                        <option value="2" ${currentVal === 2 ? 'selected' : ''}>2 - Bueno</option>
                        <option value="1" ${currentVal === 1 ? 'selected' : ''}>1 - Debe Mejorar</option>
                    </select>
                `;

                return `
                    <tr style="border-bottom: 1px solid var(--border-soft); background: var(--surface);">
                        <td style="padding: 10px 16px;">
                            <div style="font-weight: bold; color: var(--text-main);">${m.saceNombre}</div>
                            <div style="font-size: 10px; color: var(--text-muted); font-family: monospace;">ID: ${m.saceIdentidad}</div>
                        </td>
                        <td style="padding: 6px 8px; text-align: center;">${selectHtml('puntualidad', p.puntualidad)}</td>
                        <td style="padding: 6px 8px; text-align: center;">${selectHtml('espiritu', p.espiritu)}</td>
                        <td style="padding: 6px 8px; text-align: center;">${selectHtml('orden', p.orden)}</td>
                        <td style="padding: 6px 8px; text-align: center;">${selectHtml('sociabilidad', p.sociabilidad)}</td>
                        <td style="padding: 6px 8px; text-align: center;">${selectHtml('moralidad', p.moralidad)}</td>
                    </tr>
                `;
            }).join('');
        }

        const noticeText = isNotas ?
            `Se inyectará la información de calificaciones e inasistencias únicamente en las columnas correspondientes al **${parcialLabel}** (Columnas del parcial seleccionado). El resto de los parciales y los datos identificativos permanecerán intactos.` :
            `Se llenarán únicamente los campos correspondientes a aspectos de conducta del **${parcialLabel}**. Todas las notas de personalidad han sido validadas en el rango permitido por SACE [1 a 4].`;

        return `
            <div class="card" style="border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 32px; display: flex; flex-direction: column; gap: 24px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h3 class="text-lg font-bold" style="margin: 0; color: var(--text-main);">Verificar datos a exportar</h3>
                        <p style="font-size: 12px; color: var(--text-muted); margin: 3px 0 0;">
                            Revise los valores para el <strong>${parcialLabel}</strong> que se inyectarán en la plantilla.
                        </p>
                    </div>
                    <button onclick="Views.Sace.goToStep(3)" class="btn btn-sm" style="background: transparent; border: none; color: var(--text-muted); display: flex; align-items: center; gap: 6px; padding:0;">
                        <i data-lucide="chevron-left" style="width: 16px;"></i> Atrás
                    </button>
                </div>

                <!-- Tabla de Datos -->
                <div style="overflow-x: auto; border: 1px solid var(--border-soft); border-radius: var(--radius-md); max-height: 380px;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 12px; text-align: left;">
                        <thead style="background: var(--bg-muted); border-bottom: 2px solid var(--border-soft); position: sticky; top: 0; z-index: 10;">
                            ${tableHeader}
                        </thead>
                        <tbody>
                            ${tableRows}
                        </tbody>
                    </table>
                </div>

                <!-- Advertencia de Llenado Segmentado -->
                <div style="background: rgba(0, 200, 83, 0.04); border: 1px solid rgba(0, 200, 83, 0.15); border-radius: var(--radius-md); padding: 14px 18px; font-size: 12.5px; color: var(--text-soft); display: flex; align-items: flex-start; gap: 10px;">
                    <div style="width: 22px; height: 22px; border-radius: 50%; background: rgba(0,200,83,0.1); color: var(--primary); display: grid; place-items: center; flex-shrink: 0; margin-top:2px;">
                        <i data-lucide="check" style="width: 12px; height: 12px;"></i>
                    </div>
                    <span style="line-height: 1.5;">${noticeText}</span>
                </div>

                <!-- Botones de Navegación -->
                <div style="display: flex; justify-content: space-between; margin-top: 10px; border-top: 1px solid var(--border-soft); padding-top: 20px;">
                    <button onclick="Views.Sace.goToStep(3)" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 6px;">
                        <i data-lucide="arrow-left" style="width: 16px;"></i> Vincular alumnos
                    </button>
                    
                    <button onclick="Views.Sace.goToStep(5)" class="btn btn-primary" style="display: inline-flex; align-items: center; gap: 6px;">
                        Siguiente: Revisar <i data-lucide="arrow-right" style="width: 16px;"></i>
                    </button>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 5: Revisar (Semáforo y Resumen)
    // ────────────────────────────────────────────────────────────────────────
    renderStep5() {
        const isNotas = this.fileType === 'notas';
        const parcialLabel = this.selectedParcialId === 'p1' ? 'I Parcial' :
                             this.selectedParcialId === 'p2' ? 'II Parcial' :
                             this.selectedParcialId === 'p3' ? 'III Parcial' :
                             this.selectedParcialId === 'p4' ? 'IV Parcial' : 'Todos los Parciales (Anual Completo)';
        
        const totalSace = this.matchedStudents.length + this.unmatchedSaceStudents.length;
        const linkedCount = this.matchedStudents.length;
        const unmatchedCount = this.unmatchedSaceStudents.length;
        const duplicatesCount = this.duplicateSaceStudents.length;

        let errorCount = 0;
        let warningCount = 0;
        const alertsList = [];

        // 1. Alertas de Vincular
        if (unmatchedCount > 0) {
            warningCount++;
            alertsList.push(`Hay ${unmatchedCount} alumnos en el archivo SACE que no se han vinculado con Aula 360 HN.`);
        }
        if (this.unmatchedLocalStudents.length > 0) {
            warningCount++;
            alertsList.push(`Hay ${this.unmatchedLocalStudents.length} alumnos locales que no aparecen en el archivo SACE.`);
        }
        if (duplicatesCount > 0) {
            errorCount++;
            alertsList.push(`El archivo SACE contiene ${duplicatesCount} identidades duplicadas.`);
        }
        if (this.emptyIdentitySaceStudents.length > 0) {
            warningCount++;
            alertsList.push(`Se detectaron ${this.emptyIdentitySaceStudents.length} alumnos con identidad vacía en el Excel.`);
        }

        const nameMismatches = this.matchedStudents.filter(m => m.warning).length;
        if (nameMismatches > 0) {
            warningCount++;
            alertsList.push(`Se detectaron ${nameMismatches} diferencias ortográficas leves en los nombres entre SACE y local.`);
        }

        let emptyGrades = 0;
        let invalidGrades = 0;
        let negativeAbsences = 0;
        let emptyPersonality = 0;
        let invalidPersonality = 0;

        this.matchedStudents.forEach(m => {
            if (isNotas) {
                const gr = m.gradesData || {};
                const checkParcials = this.selectedParcialId === 'all' ? ['p1', 'p2', 'p3', 'p4'] : [this.selectedParcialId];
                
                checkParcials.forEach(pId => {
                    const gradeVal = gr[`${pId}_nt`];
                    const absVal = gr[`${pId}_in`];

                    if (gradeVal === '' || gradeVal === undefined) {
                        emptyGrades++;
                    } else if (isNaN(Number(gradeVal)) || Number(gradeVal) < 0 || Number(gradeVal) > 100) {
                        invalidGrades++;
                    }

                    if (absVal !== '' && absVal !== undefined && Number(absVal) < 0) {
                        negativeAbsences++;
                    }
                });
            } else {
                const p = this.getPersonalityTraits(m.localId, this.selectedParcialId);
                const fields = ['puntualidad', 'espiritu', 'orden', 'sociabilidad', 'moralidad'];
                fields.forEach(f => {
                    const val = p[f];
                    if (val === undefined || val === '') {
                        emptyPersonality++;
                    } else if (isNaN(Number(val)) || Number(val) < 1 || Number(val) > 4) {
                        invalidPersonality++;
                    }
                });
            }
        });

        if (emptyGrades > 0) {
            warningCount++;
            alertsList.push(`Hay ${emptyGrades} estudiantes vinculados con calificaciones vacías para este parcial.`);
        }
        if (invalidGrades > 0) {
            errorCount++;
            alertsList.push(`Hay ${invalidGrades} calificaciones con valores fuera de escala (deben estar entre 0 y 100).`);
        }
        if (negativeAbsences > 0) {
            errorCount++;
            alertsList.push(`Hay ${negativeAbsences} registros con inasistencias negativas.`);
        }
        if (emptyPersonality > 0) {
            errorCount++;
            alertsList.push(`Hay ${emptyPersonality} valores de conducta sin ingresar.`);
        }
        if (invalidPersonality > 0) {
            errorCount++;
            alertsList.push(`Hay ${invalidPersonality} valores de rasgos fuera de la escala permitida (1 a 4).`);
        }

        let status = 'listo';
        let statusColor = 'var(--primary)';
        let statusBg = 'rgba(0, 200, 83, 0.05)';
        let statusBorder = 'rgba(0, 200, 83, 0.2)';
        let statusTitle = 'Listo para Exportar';
        let statusDesc = 'Todos los datos pasaron las validaciones de formato de SACE y el archivo se encuentra listo para su descarga.';
        let statusIcon = 'check-circle-2';

        if (linkedCount === 0 || errorCount > 0) {
            status = 'bloqueado';
            statusColor = '#dc2626';
            statusBg = 'rgba(220, 38, 38, 0.05)';
            statusBorder = 'rgba(220, 38, 38, 0.2)';
            statusTitle = 'Exportación Bloqueada';
            statusDesc = 'Se han encontrado errores críticos o no hay alumnos vinculados en la plantilla. Debe resolver estos problemas antes de generar el archivo.';
            statusIcon = 'alert-octagon';
        } else if (warningCount > 0) {
            status = 'revisar';
            statusColor = '#f59e0b';
            statusBg = 'rgba(245, 158, 11, 0.05)';
            statusBorder = 'rgba(245, 158, 11, 0.2)';
            statusTitle = 'Revisión Necesaria';
            statusDesc = 'El archivo contiene advertencias o datos incompletos. Le recomendamos verificar los detalles de abajo antes de descargar, pero puede proceder.';
            statusIcon = 'alert-triangle';
        }

        return `
            <div class="card" style="border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 32px; display: flex; flex-direction: column; gap: 24px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <h3 class="text-lg font-bold" style="margin: 0; color: var(--text-main); margin: 0;">Revisión antes de exportar</h3>
                    <button onclick="Views.Sace.goToStep(4)" class="btn btn-sm" style="background: transparent; border: none; color: var(--text-muted); display: flex; align-items: center; gap: 6px; padding:0;">
                        <i data-lucide="chevron-left" style="width: 16px;"></i> Atrás
                    </button>
                </div>

                <!-- Semáforo de Estado -->
                <div style="background: ${statusBg}; border: 1px solid ${statusBorder}; border-radius: var(--radius-md); padding: 18px; display: flex; gap: 14px; align-items: flex-start; transition: all 0.3s ease;">
                    <div style="width: 40px; height: 40px; border-radius: 50%; background: #ffffff; color: ${statusColor}; display: grid; place-items: center; box-shadow: 0 2px 5px rgba(0,0,0,0.05); flex-shrink: 0;">
                        <i data-lucide="${statusIcon}" style="width: 22px; height: 22px;"></i>
                    </div>
                    <div>
                        <h4 style="margin: 0; font-size: 14px; font-weight: 800; color: ${statusColor};">${statusTitle}</h4>
                        <p style="margin: 4px 0 0; font-size: 12.5px; color: var(--text-soft); line-height: 1.5;">${statusDesc}</p>
                    </div>
                </div>

                <!-- Resumen de Controles -->
                <div style="background: var(--bg-muted); border: 1px solid var(--border-soft); border-radius: var(--radius-md); padding: 18px;">
                    <h4 class="font-bold text-xs uppercase tracking-wider text-muted mb-4" style="margin-top:0;">Resumen General del Archivo:</h4>
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px 24px; font-size: 13px;">
                        <div><strong>Tipo de Archivo:</strong> <span style="color: var(--text-main); font-weight: 600;">${isNotas ? 'Notas e inasistencias' : 'Personalidad / Conducta'}</span></div>
                        <div><strong>Parcial Seleccionado:</strong> <span style="color: var(--text-main); font-weight: 600;">${parcialLabel}</span></div>
                        <div><strong>Total Alumnos en Plantilla SACE:</strong> <span style="color: var(--text-main); font-weight: 600;">${totalSace}</span></div>
                        <div><strong>Alumnos Vinculados:</strong> <span style="color: var(--primary); font-weight: 700;">${linkedCount} / ${totalSace}</span></div>
                        <div><strong>Errores Críticos:</strong> <span style="color: #dc2626; font-weight: 700;">${errorCount}</span></div>
                        <div><strong>Advertencias:</strong> <span style="color: #f59e0b; font-weight: 700;">${warningCount}</span></div>
                    </div>
                </div>

                <!-- Listado de Advertencias y Errores -->
                ${alertsList.length > 0 ? `
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <h4 class="font-bold text-xs uppercase tracking-wider text-muted mb-1" style="margin:0;">Mensajes y Observaciones encontradas:</h4>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${alertsList.map(alert => `
                                <div style="display: flex; gap: 8px; font-size: 12px; color: var(--text-soft); background: var(--bg-muted); padding: 8px 12px; border-radius: 8px; border-left: 3px solid ${alert.includes('duplicadas') || alert.includes('fuera de') || alert.includes('negativas') || alert.includes('sin ingresar') ? '#dc2626' : '#f59e0b'};">
                                    <i data-lucide="info" style="width: 14px; margin-top:2px; flex-shrink: 0; color: ${alert.includes('duplicadas') || alert.includes('fuera de') || alert.includes('negativas') || alert.includes('sin ingresar') ? '#dc2626' : '#f59e0b'};"></i>
                                    <span>${alert}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : `
                    <div style="text-align: center; padding: 12px; font-size:13px; color: var(--primary); background: rgba(0, 200, 83, 0.03); border: 1px dashed rgba(0, 200, 83, 0.2); border-radius: 8px;">
                        No se detectaron discrepancias ortográficas, inasistencias negativas ni valores vacíos. ¡El archivo está óptimo!
                    </div>
                `}

                <!-- Botones de Navegación -->
                <div style="display: flex; justify-content: space-between; margin-top: 10px; border-top: 1px solid var(--border-soft); padding-top: 20px;">
                    <button onclick="Views.Sace.goToStep(4)" class="btn btn-secondary" style="display: inline-flex; align-items: center; gap: 6px;">
                        <i data-lucide="arrow-left" style="width: 16px;"></i> Verificar datos
                    </button>
                    
                    <button onclick="Views.Sace.generateFilledFile()" class="btn btn-primary" ${status === 'bloqueado' ? 'disabled style="opacity: 0.5; cursor: not-allowed;"' : ''} style="display: inline-flex; align-items: center; gap: 6px; background: var(--primary);">
                        Llenar y Generar Plantilla <i data-lucide="file-check" style="width: 16px;"></i>
                    </button>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // PASO 6: Exportar
    // ────────────────────────────────────────────────────────────────────────
    renderStep6() {
        return `
            <div class="card" style="border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-soft); padding: 32px; display: flex; flex-direction: column; gap: 24px; text-align: center;">
                <div style="width: 64px; height: 64px; border-radius: 50%; background: rgba(0, 200, 83, 0.08); color: var(--primary); display: grid; place-items: center; margin: 0 auto;">
                    <i data-lucide="check-circle-2" style="width: 32px; height: 32px;"></i>
                </div>
                <div>
                    <h3 class="text-lg font-bold" style="margin: 0; color: var(--text-main);">Archivo Excel Generado</h3>
                    <p class="text-sm text-muted mt-2" style="line-height: 1.5; max-width: 500px; margin: 8px auto 0;">
                        Se ha completado una copia de la plantilla SACE inyectando la información correspondiente. Se conservaron todos los estilos, fórmulas e integridad de la macro original.
                    </p>
                </div>

                <div style="background: var(--bg-muted); border: 1px solid var(--border-soft); border-radius: var(--radius-md); padding: 18px; max-width: 480px; margin: 0 auto; width: 100%; display: flex; flex-direction: column; gap: 12px; text-align: left; font-size:12.5px;">
                    <div><strong>Nombre del Archivo:</strong> <span style="font-family: monospace; color: var(--text-main); font-size:11px; font-weight: 700;">${this.outputFilename || 'SACE_EXPORT.xls'}</span></div>
                    <div><strong>Total Alumnos Procesados:</strong> <span style="color: var(--text-main); font-weight: 700;">${this.matchedStudents.length} vinculados</span></div>
                    <div><strong>Periodo inyectado:</strong> <span style="color: var(--text-main); font-weight: 700;">${this.selectedParcialId === 'p1' ? 'I Parcial' : this.selectedParcialId === 'p2' ? 'II Parcial' : this.selectedParcialId === 'p3' ? 'III Parcial' : 'IV Parcial'}</span></div>
                </div>

                <div style="background: rgba(245, 158, 11, 0.04); border: 1px solid rgba(245, 158, 11, 0.15); border-radius: var(--radius-md); padding: 14px; max-width: 480px; margin: 0 auto; font-size: 12px; color: var(--text-soft); display: flex; gap: 8px; text-align: left; line-height:1.5;">
                    <i data-lucide="alert-triangle" style="width: 16px; color: #f59e0b; flex-shrink: 0; margin-top:2px;"></i>
                    <span><strong>Nota de subida:</strong> Deberá ingresar manualmente a la plataforma SACE y subir este archivo generado. Ningún software de terceros tiene permitido automatizar la subida directa a los servidores gubernamentales de SACE.</span>
                </div>

                <div style="display: flex; flex-direction: column; gap: 12px; max-width: 320px; margin: 20px auto 0; width: 100%;">
                    <button onclick="Views.Sace.triggerDownload()" class="btn btn-primary" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; font-weight: 700; box-shadow: 0 4px 12px rgba(0, 200, 83, 0.2);">
                        <i data-lucide="download" style="width: 18px;"></i> Descargar Archivo Excel
                    </button>
                    
                    <button onclick="Views.Sace.restartWizard()" class="btn btn-secondary" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px;">
                        <i data-lucide="rotate-ccw" style="width: 16px;"></i> Llenar Otro Archivo
                    </button>
                </div>
            </div>
        `;
    },

    // ────────────────────────────────────────────────────────────────────────
    // ACCIONES Y LÓGICA DE CONTROL
    // ────────────────────────────────────────────────────────────────────────
    goToStep(step) {
        this.activeStep = step;
        Router.render();
    },

    restartWizard() {
        this.init();
        Router.render();
    },

    linkStudentManually(saceIdentidad, localId) {
        if (!localId) {
            delete this.manualLinks[saceIdentidad];
        } else {
            this.manualLinks[saceIdentidad] = localId;
        }
        
        this.recalculateMatches();
        Router.render();
    },

    triggerMacroUpload(expectedType) {
        this._expectedUploadType = expectedType || null;
        const input = document.getElementById('sace-file-input');
        if (input) {
            input.value = '';
            input.click();
        } else {
            UI.toast('No se encontró el selector de archivos.', 'error');
        }
    },

    handleFileSelection(file) {
        this.selectedFile = file;
        this.manualLinks = {};
        
        UI.toast('Leyendo archivo Excel...', 'info');
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                this.rawFileBytes = data;
                if (typeof XLSX === 'undefined') {
                    throw new Error('La librería SheetJS/XLSX no se encuentra cargada en la aplicación.');
                }
                const workbook = XLSX.read(data, { type: 'array', cellStyles: true, cellFormulas: true });
                this.workbook = workbook;
                this.sheetName = workbook.SheetNames[0];
                
                this.identifyTemplateAndHeaders();

                if (this.fileType === 'notas') {
                    this.selectedParcialId = 'all';
                } else if (this.fileType === 'personalidad' && this.selectedParcialId === 'all') {
                    this.selectedParcialId = 'p1';
                }

                if (this.selectedCourseId && this.fileType !== 'unknown') {
                    this.recalculateMatches();
                    if (!this.subjectMismatch && this.fileType === 'notas' && this.sheetName) {
                        const curC = (Store.get('cursos') || []).find(c => c.id === this.selectedCourseId);
                        if (curC) {
                            let dirty = false;
                            if (curC.saceSheetName !== this.sheetName) { curC.saceSheetName = this.sheetName; dirty = true; }
                            if (this.detectedSubject && curC.saceSubjectLabel !== this.detectedSubject) { curC.saceSubjectLabel = this.detectedSubject; dirty = true; }
                            if (dirty) Store.save();
                        }
                    }
                }
                
                Router.render();
                
                if (this.fileType === 'unknown') {
                    UI.toast('El archivo subido no se pudo reconocer como macro oficial de SACE.', 'warning');
                } else if (this.subjectMismatch) {
                    UI.toast('La macro subida no corresponde al curso activo. Cambia de curso o sube la macro correcta.', 'error');
                } else if (this._expectedUploadType && this._expectedUploadType !== this.fileType) {
                    const realLabel = this.fileType === 'notas' ? 'Notas e Inasistencias' : 'Personalidad';
                    UI.toast(`Detectada automáticamente como Macro de ${realLabel} (${this.matchedStudents.length} alumnos vinculados).`, 'info');
                } else {
                    UI.toast(`Macro de SACE leída exitosamente. ${this.matchedStudents.length} alumnos vinculados.`, 'success');
                }
                this._expectedUploadType = null;
            } catch (err) {
                console.error(err);
                UI.toast('Error al leer el archivo: ' + err.message, 'error');
            }
        };
        reader.onerror = () => {
            UI.toast('No se pudo leer el archivo de la computadora.', 'error');
        };
        reader.readAsArrayBuffer(file);
    },

    normalizeGradeNumber(str) {
        if (!str) return '';
        const s = String(str).toLowerCase()
            .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n');
        
        if (s.includes('primer') || s.includes('1er') || s.includes('1°') || s.includes(' 1 ') || s === '1' || s.includes('primero')) return '1';
        if (s.includes('segund') || s.includes('2do') || s.includes('2°') || s.includes(' 2 ') || s === '2') return '2';
        if (s.includes('tercer') || s.includes('3er') || s.includes('3°') || s.includes(' 3 ') || s === '3') return '3';
        if (s.includes('cuart') || s.includes('4to') || s.includes('4°') || s.includes(' 4 ') || s === '4') return '4';
        if (s.includes('quint') || s.includes('5to') || s.includes('5°') || s.includes(' 5 ') || s === '5') return '5';
        if (s.includes('sext') || s.includes('6to') || s.includes('6°') || s.includes(' 6 ') || s === '6') return '6';
        if (s.includes('septim') || s.includes('7mo') || s.includes('7°') || s.includes(' 7 ') || s === '7') return '7';
        if (s.includes('octav') || s.includes('8vo') || s.includes('8°') || s.includes(' 8 ') || s === '8') return '8';
        if (s.includes('noven') || s.includes('9no') || s.includes('9°') || s.includes(' 9 ') || s === '9') return '9';
        if (s.includes('decim') && !s.includes('undecim') && !s.includes('duodecim') || s.includes('10mo') || s.includes('10°') || s === '10') return '10';
        if (s.includes('undecim') || s.includes('11mo') || s.includes('11°') || s === '11') return '11';
        if (s.includes('duodecim') || s.includes('12mo') || s.includes('12°') || s === '12') return '12';

        const digits = s.replace(/[^\d]/g, '');
        return digits || s;
    },

    normalizeSection(str) {
        if (!str) return '';
        const digits = String(str).replace(/[^\d]/g, '').trim();
        if (digits) return digits;
        return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
    },

    isSubjectMatching(detectedSubject, courseAsignatura) {
        if (!detectedSubject || !courseAsignatura) return true;
        
        const clean = str => String(str || '')
            .toLowerCase()
            .replace(/á/g, 'a').replace(/é/g, 'e').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'n')
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        const normDet = clean(detectedSubject);
        const normCourse = clean(courseAsignatura);

        if (normDet.includes(normCourse) || normCourse.includes(normDet)) return true;

        const detWords = normDet.split(' ').filter(w => w.length > 2 && isNaN(w));
        const courseWords = normCourse.split(' ').filter(w => w.length > 2 && isNaN(w));

        if (detWords.length === 0 || courseWords.length === 0) return true;

        return detWords.some(w => courseWords.includes(w) || courseWords.some(cw => cw.includes(w) || w.includes(cw)));
    },

    identifyTemplateAndHeaders() {
        if (!this.workbook || !this.sheetName) return;
        const sheet = this.workbook.Sheets[this.sheetName];
        this.detectedGrade = '';
        this.detectedSection = '';
        this.detectedSubject = '';
        this.detectedCenter = '';
        this.autoMatchedCourse = false;
        if (Store.data.activeCourseId) {
            this.selectedCourseId = Store.data.activeCourseId;
        }
        
        const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:O50');
        const metadataRows = [];
        for (let r = 0; r < Math.min(15, range.e.r); r++) {
            const row = [];
            for (let c = 0; c <= Math.min(12, range.e.c); c++) {
                const cell = sheet[XLSX.utils.encode_cell({r, c})];
                row.push(cell ? String(cell.v).trim() : '');
            }
            metadataRows.push(row);
        }

        let isPersonality = false;
        let isGrades = false;
        let hasAttendance = false;

        metadataRows.forEach(row => {
            const rowStr = row.join(' ').toUpperCase();
            if (rowStr.includes('PUNTUALIDAD') || rowStr.includes('ESPÍRITU') || rowStr.includes('ESPIRITU') || rowStr.includes('SOCIABILIDAD') || rowStr.includes('MORALIDAD')) {
                isPersonality = true;
            }
            if (rowStr.includes('PARCIAL I') || rowStr.includes('PARCIAL II') || rowStr.includes('PARCIAL III') || rowStr.includes('PARCIAL IV') || rowStr.includes('NOTA TOTAL')) {
                isGrades = true;
            }
            if (rowStr.includes('INASISTENCIAS') || rowStr.includes('INASISTENCIA') || rowStr.includes('INAS.')) {
                hasAttendance = true;
            }
        });

        if (isPersonality) {
            this.fileType = 'personalidad';
        } else if (isGrades) {
            this.fileType = 'notas';
        } else {
            this.fileType = 'unknown';
        }

        this.hasAttendance = hasAttendance;

        // ── MAPEO DINÁMICO Y DETECCIÓN DE ENCABEZADOS ──
        this.detectedHeaderRow = -1;
        this.detectedStartRow = -1;
        this.detectedIdCol = -1;
        this.detectedNameCol = -1;

        for (let r = 0; r < metadataRows.length; r++) {
            const row = metadataRows[r];
            const rowStr = row.join(' | ').toUpperCase();
            if (rowStr.includes('IDENTIDAD') && (rowStr.includes('NOMBRE') || rowStr.includes('ALUMNO'))) {
                this.detectedHeaderRow = r;
                row.forEach((cellVal, cIdx) => {
                    const cUpper = String(cellVal).toUpperCase();
                    if (cUpper.includes('IDENTIDAD')) this.detectedIdCol = cIdx;
                    if (cUpper.includes('NOMBRE')) this.detectedNameCol = cIdx;
                });
                
                if (r + 1 < metadataRows.length) {
                    const nextRowStr = metadataRows[r + 1].join(' | ').toUpperCase();
                    if (nextRowStr.includes('INASISTENCIA') || nextRowStr.includes('NOTA TOTAL') || nextRowStr.includes('INAS.')) {
                        this.detectedStartRow = r + 2;
                    } else {
                        this.detectedStartRow = r + 1;
                    }
                } else {
                    this.detectedStartRow = r + 1;
                }
                break;
            }
        }

        if (this.fileType === 'notas') {
            if (this.hasAttendance) {
                this.columnMap = {
                    p1_in: 3, p1_nt: 4,
                    p2_in: 5, p2_nt: 6,
                    p3_in: 7, p3_nt: 8,
                    p4_in: 9, p4_nt: 10,
                    recuperacion: 11
                };
            } else {
                this.columnMap = {
                    p1_in: null, p1_nt: 3,
                    p2_in: null, p2_nt: 4,
                    p3_in: null, p3_nt: 5,
                    p4_in: null, p4_nt: 6,
                    recuperacion: 7
                };
            }

            metadataRows.forEach(row => {
                row.forEach((cellText, colIdx) => {
                    if (String(cellText).toUpperCase().includes('RECUPERAC')) {
                        this.columnMap.recuperacion = colIdx;
                    }
                });
            });
        }

        for (let r = 0; r < metadataRows.length; r++) {
            const rowStr = metadataRows[r].join(' | ');
            
            if (rowStr.includes('0503') || rowStr.toUpperCase().includes('CENTRO')) {
                const centerMatch = rowStr.match(/(?:CENTRO:\s*\()?([0-9A-Z]+)\)?\s*-\s*([^|]+)/i);
                if (centerMatch) {
                    this.detectedCenter = `${centerMatch[1]} - ${centerMatch[2].trim()}`;
                } else {
                    this.detectedCenter = metadataRows[r][0] || metadataRows[r][4] || this.detectedCenter;
                }
            }

            const rowUpper = rowStr.toUpperCase();
            if (rowUpper.includes('GRADO') || rowUpper.includes('SECCIÓN') || rowUpper.includes('SECCION') || rowUpper.includes('CURSO:')) {
                const gradeMatch = rowStr.match(/([a-zA-Z0-9°ºáéíóúÁÉÍÓÚñÑ\s]+?GRADO)(?:\s+SECCI[ÓO]N\s+([A-Z0-9]+))?/i);
                if (gradeMatch && !this.detectedGrade) {
                    this.detectedGrade = gradeMatch[1].replace(/\|/g, '').trim();
                    if (gradeMatch[2] && !this.detectedSection) this.detectedSection = gradeMatch[2].trim();
                }

                const secMatch = rowStr.match(/SECCI[ÓO]N\s*:?\s*([A-Z0-9]+)/i);
                if (secMatch && !this.detectedSection) {
                    this.detectedSection = secMatch[1].trim();
                }

                metadataRows[r].forEach(c => {
                    const cu = String(c || '').toUpperCase();
                    if (cu.includes('SECCIÓN:') || cu.includes('SECCION:')) {
                        const secParts = c.split(':');
                        if (secParts[1] && secParts[1].trim()) this.detectedSection = secParts[1].trim();
                    }
                    if (cu.includes('CURSO:')) {
                        const grParts = c.split(':');
                        if (grParts[1] && grParts[1].trim()) this.detectedGrade = grParts[1].trim();
                    }
                });
            }

            if (!this.detectedGrade && r <= 6) {
                const ordMatch = rowStr.match(/\b(PRIMER[OA]?|SEGUND[OA]|TERCER[OA]?|CUART[OA]|QUINT[OA]|SEXT[OA]|S[ÉE]PTIM[OA]|OCTAV[OA]|NOVEN[OA]|D[ÉE]CIM[OA]|UND[ÉE]CIM[OA]|DUOD[ÉE]CIM[OA]|1RO|2DO|3RO|4TO|5TO|6TO|7MO|8VO|9NO|10MO|11MO|12MO|\d{1,2}\s*[°º])\b/i);
                if (ordMatch) {
                    this.detectedGrade = ordMatch[1].trim();
                }
            }

            if (this.fileType === 'notas' && r === 4) {
                this.detectedSubject = (metadataRows[r][0] || '').trim();
            }
        }

        // Respaldo: intentar extraer grado/sección del nombre del archivo si la cabecera no los trajo
        if (this.selectedFile && this.selectedFile.name) {
            const fname = this.selectedFile.name;
            if (!this.detectedGrade) {
                const fGrade = fname.match(/(PRIMER[OA]?|SEGUND[OA]|TERCER[OA]?|CUART[OA]|QUINT[OA]|SEXT[OA]|S[ÉE]PTIM[OA]|OCTAV[OA]|NOVEN[OA]|D[ÉE]CIM[OA]|UND[ÉE]CIM[OA]|DUOD[ÉE]CIM[OA]|1RO|2DO|3RO|4TO|5TO|6TO|7MO|8VO|9NO|10MO|11MO|12MO)/i);
                if (fGrade) this.detectedGrade = fGrade[1].trim();
            }
            if (!this.detectedSection) {
                const fSec = fname.match(/(?:SECCI[ÓO]N|SEC)[_\s-]*([A-Z0-9]+)/i);
                if (fSec) this.detectedSection = fSec[1].trim();
            }
        }
        
        if (this.fileType === 'personalidad') {
            this.detectedSubject = 'Aspectos de Conducta / Personalidad';
        }

        // ── AUTO-DETECCIÓN DE PARCIAL Y VINCULACIÓN INTELIGENTE DE CURSO ──
        let detectedParcialId = '';
        metadataRows.forEach(row => {
            const rowStr = row.join(' ').toUpperCase();
            if (rowStr.includes('PARCIAL I') || rowStr.includes('PARCIAL 1') || rowStr.includes('1ER PARCIAL') || rowStr.includes('PRIMER PARCIAL')) {
                if (!rowStr.includes('PARCIAL II') && !rowStr.includes('PARCIAL III') && !rowStr.includes('PARCIAL IV')) {
                    detectedParcialId = 'p1';
                }
            } else if (rowStr.includes('PARCIAL II') || rowStr.includes('PARCIAL 2') || rowStr.includes('2DO PARCIAL') || rowStr.includes('SEGUNDO PARCIAL')) {
                detectedParcialId = 'p2';
            } else if (rowStr.includes('PARCIAL III') || rowStr.includes('PARCIAL 3') || rowStr.includes('3ER PARCIAL') || rowStr.includes('TERCER PARCIAL')) {
                detectedParcialId = 'p3';
            } else if (rowStr.includes('PARCIAL IV') || rowStr.includes('PARCIAL 4') || rowStr.includes('4TO PARCIAL') || rowStr.includes('CUARTO PARCIAL')) {
                detectedParcialId = 'p4';
            }
        });
        if (detectedParcialId) {
            this.selectedParcialId = detectedParcialId;
        }

        // Validar estrictamente contra el curso activo (nunca cambiar de curso silenciosamente)
        this.validateTemplateCompatibility();
    },

    validateTemplateCompatibility() {
        this.subjectMismatch = false;
        this.subjectMismatchError = '';
        this.gradeMismatchWarning = '';

        if (Store.data.activeCourseId && !this.selectedCourseId) {
            this.selectedCourseId = Store.data.activeCourseId;
        }
        if (!this.selectedCourseId) return;
        const course = Store.get('cursos').find(c => c.id === this.selectedCourseId);
        if (!course) return;

        const reasons = [];

        // 1. Validar Asignatura (solo para plantillas de notas)
        if (this.fileType === 'notas' && this.detectedSubject) {
            const isMatch = this.isSubjectMatching(this.detectedSubject, course.asignatura);
            if (!isMatch) {
                reasons.push(`asignatura (la macro es de "${this.detectedSubject}", curso activo: "${course.asignatura}")`);
            }
        }

        // 2. Validar Grado (bloqueo estricto tanto para Notas como para Personalidad)
        if (this.detectedGrade) {
            const normDetGrade = this.normalizeGradeNumber(this.detectedGrade);
            const normCourseGrade = this.normalizeGradeNumber(course.grado);
            if (normDetGrade && normCourseGrade && normDetGrade !== normCourseGrade) {
                reasons.push(`grado (la macro es de "${this.detectedGrade}", curso activo: "${course.grado}")`);
                this.gradeMismatchWarning = `La macro indica "${this.detectedGrade}" y el curso activo es "${course.grado}".`;
            }
        }

        // 3. Validar Sección (bloqueo estricto si ambas están presentes y no coinciden)
        if (this.detectedSection && course.seccion) {
            const normDetSec = this.normalizeSection(this.detectedSection);
            const normCourseSec = this.normalizeSection(course.seccion);
            if (normDetSec && normCourseSec && normDetSec !== normCourseSec) {
                reasons.push(`sección (la macro es Sección "${this.detectedSection}", curso activo: Sección "${course.seccion}")`);
            }
        }

        if (reasons.length > 0) {
            this.subjectMismatch = true;
            this.subjectMismatchError = `La macro subida no corresponde al curso activo por diferencia de ${reasons.join(' y ')}.`;
        }
    },

    executeConciliation() {
        if (!this.selectedCourseId) {
            UI.toast('Por favor, seleccione el curso equivalente local.', 'warning');
            return;
        }

        const course = Store.get('cursos').find(c => c.id === this.selectedCourseId);
        if (!course) {
            UI.toast('Curso local no encontrado.', 'error');
            return;
        }

        const localStudents = Store.getStudentsByCourse(course.id) || [];
        if (localStudents.length === 0) {
            UI.toast('El curso seleccionado no tiene alumnos matriculados.', 'warning');
            return;
        }

        this.recalculateMatches();
        this.goToStep(3);
    },

    recalculateMatches() {
        this.validateTemplateCompatibility();

        const course = Store.get('cursos').find(c => c.id === this.selectedCourseId);
        const localStudents = Store.getStudentsByCourse(course ? course.id : '') || [];

        if (!this.workbook || !this.sheetName) return;

        if (this.subjectMismatch) {
            this.matchedStudents = [];
            this.unmatchedSaceStudents = [];
            this.unmatchedLocalStudents = localStudents;
            this.duplicateSaceStudents = [];
            this.emptyIdentitySaceStudents = [];
            return;
        }

        const sheet = this.workbook.Sheets[this.sheetName];
        const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1:O50');
        
        this.matchedStudents = [];
        this.unmatchedSaceStudents = [];
        this.duplicateSaceStudents = [];
        this.emptyIdentitySaceStudents = [];
        this.unmatchedLocalStudents = [...localStudents];

        const startRow = this.detectedStartRow > 0 ? this.detectedStartRow : (this.fileType === 'personalidad' ? 8 : 7);
        const idColIndex = this.detectedIdCol >= 0 ? this.detectedIdCol : (this.fileType === 'personalidad' ? 2 : 1);
        const nameColIndex = this.detectedNameCol >= 0 ? this.detectedNameCol : (this.fileType === 'personalidad' ? 3 : 2);

        // 1. Detección previa de duplicados en la plantilla SACE y recolección de filas
        const idCounts = {};
        const saceRows = [];

        for (let r = startRow; r <= range.e.r; r++) {
            const idCell = sheet[XLSX.utils.encode_cell({ r, c: idColIndex })];
            const nameCell = sheet[XLSX.utils.encode_cell({ r, c: nameColIndex })];
            if (!nameCell || !nameCell.v) continue;
            
            const saceId = idCell ? String(idCell.v).trim() : '';
            const saceName = String(nameCell.v).trim();
            const cleanSaceId = this.cleanID(saceId);
            
            if (cleanSaceId) {
                idCounts[cleanSaceId] = (idCounts[cleanSaceId] || 0) + 1;
            }
            
            saceRows.push({
                rowIndex: r,
                saceId,
                saceName,
                cleanSaceId
            });
        }

        // 2. Primera pasada: Vincular por identidad (DNI) y por enlace manual
        const matchedLocalIds = new Set();
        const unmatchedSaceRows = [];

        saceRows.forEach(row => {
            const { rowIndex, saceId, saceName, cleanSaceId } = row;

            if (!cleanSaceId) {
                this.emptyIdentitySaceStudents.push({ rowIndex, nombre: saceName });
            }
            if (cleanSaceId && idCounts[cleanSaceId] > 1) {
                this.duplicateSaceStudents.push({ rowIndex, identidad: saceId, nombre: saceName });
            }

            let localStudent = null;
            let isManual = false;

            // Enlace manual
            if (this.manualLinks[saceId]) {
                localStudent = localStudents.find(st => st.id === this.manualLinks[saceId]);
                isManual = true;
            }

            // Enlace por identidad (DNI)
            if (!localStudent && cleanSaceId) {
                localStudent = localStudents.find(st => this.cleanID(st.identidad) === cleanSaceId);
            }

            if (localStudent) {
                matchedLocalIds.add(localStudent.id);
                
                const normSace = saceName.toLowerCase().replace(/á/g,'a').replace(/é/g,'e').replace(/í/g,'i').replace(/ó/g,'o').replace(/ú/g,'u').replace(/ñ/g,'n').trim();
                const normLocal = (localStudent.nombreCompleto || '').toLowerCase().replace(/á/g,'a').replace(/é/g,'e').replace(/í/g,'i').replace(/ó/g,'o').replace(/ú/g,'u').replace(/ñ/g,'n').trim();
                const nameWarning = normLocal !== normSace;

                this.matchedStudents.push({
                    rowIndex,
                    saceIdentidad: saceId || 'SIN ID',
                    saceNombre: saceName,
                    localNombre: localStudent.nombreCompleto,
                    localId: localStudent.id,
                    warning: nameWarning,
                    manualLink: isManual,
                    matchedByName: false,
                    gradesData: this.calculateStudentGrades(localStudent.id, course.id)
                });
            } else {
                unmatchedSaceRows.push(row);
            }
        });

        // 3. Segunda pasada: Auto-vincular por nombre exacto o tokens para estudiantes locales sin identidad cargada
        let dbUpdated = false;
        let updatedDniCount = 0;
        const stillUnmatchedSaceRows = [];
        
        unmatchedSaceRows.forEach(row => {
            const { rowIndex, saceId, saceName, cleanSaceId } = row;
            
            // Buscar en estudiantes locales que NO han sido vinculados aún y tienen coincidencia de nombres 100%
            const candidate = localStudents.find(st => {
                if (matchedLocalIds.has(st.id)) return false;
                return this.getSimilarityScore(saceName, st.nombreCompleto) >= 0.95;
            });

            if (candidate) {
                // Vincular y además actualizar el DNI localmente si estaba vacío!
                matchedLocalIds.add(candidate.id);
                
                if (cleanSaceId && !candidate.identidad) {
                    const dbStudentIndex = Store.data.estudiantes.findIndex(e => e.id === candidate.id);
                    if (dbStudentIndex !== -1) {
                        Store.data.estudiantes[dbStudentIndex].identidad = saceId;
                        dbUpdated = true;
                        updatedDniCount++;
                    }
                }

                this.matchedStudents.push({
                    rowIndex,
                    saceIdentidad: saceId || 'SIN ID',
                    saceNombre: saceName,
                    localNombre: candidate.nombreCompleto,
                    localId: candidate.id,
                    warning: false,
                    manualLink: false,
                    matchedByName: true,
                    gradesData: this.calculateStudentGrades(candidate.id, course.id)
                });
            } else {
                stillUnmatchedSaceRows.push(row);
            }
        });

        // 3.5 Tercera pasada: Auto-vincular usando Token matching inteligente (para nombres parciales o con ligeras diferencias)
        const candidatesPairs = [];
        stillUnmatchedSaceRows.forEach(row => {
            localStudents.forEach(st => {
                if (matchedLocalIds.has(st.id)) return;
                
                const score = this.getSimilarityScore(row.saceName, st.nombreCompleto);
                if (score >= 0.58) {
                    candidatesPairs.push({
                        row,
                        student: st,
                        score
                    });
                }
            });
        });

        // Ordenar candidatos por puntuación de similitud descendente
        candidatesPairs.sort((a, b) => b.score - a.score);

        // Vincular de forma codiciosa (greedy) los de mayor coincidencia
        candidatesPairs.forEach(pair => {
            const { row, student } = pair;
            const { rowIndex, saceId, saceName, cleanSaceId } = row;

            if (matchedLocalIds.has(student.id)) return;
            
            const saceRowAlreadyMatched = this.matchedStudents.some(m => m.rowIndex === rowIndex);
            if (saceRowAlreadyMatched) return;

            matchedLocalIds.add(student.id);

            // Actualizar identidad localmente si estaba vacía
            if (cleanSaceId && !student.identidad) {
                const dbStudentIndex = Store.data.estudiantes.findIndex(e => e.id === student.id);
                if (dbStudentIndex !== -1) {
                    Store.data.estudiantes[dbStudentIndex].identidad = saceId;
                    dbUpdated = true;
                    updatedDniCount++;
                }
            }

            this.matchedStudents.push({
                rowIndex,
                saceIdentidad: saceId || 'SIN ID',
                saceNombre: saceName,
                localNombre: student.nombreCompleto,
                localId: student.id,
                warning: true, // mostrar alerta visual porque difiere levemente
                manualLink: false,
                matchedByName: true, // marcado por coincidencia de nombre
                gradesData: this.calculateStudentGrades(student.id, course.id)
            });
        });

        // Las filas que quedaron sin vincular definitivamente se agregan a unmatchedSaceStudents
        stillUnmatchedSaceRows.forEach(row => {
            const { rowIndex, saceId, saceName } = row;
            const isMatched = this.matchedStudents.some(m => m.rowIndex === rowIndex);
            if (!isMatched) {
                this.unmatchedSaceStudents.push({
                    rowIndex,
                    identidad: saceId,
                    nombre: saceName
                });
            }
        });

        // Verificación de coincidencia real de matrícula (red de seguridad contra macros de otro grado/sección)
        if (!this.subjectMismatch && localStudents.length > 0 && saceRows.length > 0) {
            const minBase = Math.min(localStudents.length, saceRows.length);
            const overlapRatio = minBase > 0 ? (this.matchedStudents.length / minBase) : 0;
            if (this.matchedStudents.length === 0 || (saceRows.length >= 4 && overlapRatio < 0.25)) {
                this.subjectMismatch = true;
                this.subjectMismatchError = `La macro subida no corresponde al curso activo: solo coincidieron ${this.matchedStudents.length} de ${saceRows.length} estudiantes con la matrícula de ${course.asignatura} · ${course.grado} "${course.seccion || ''}".`;
                this.matchedStudents = [];
                dbUpdated = false;
            }
        }

        if (dbUpdated && !this.subjectMismatch) {
            Store.save();
            if (typeof UI !== 'undefined' && UI.toast) {
                UI.toast(`Identidad (DNI) auto-completada para ${updatedDniCount} alumnos en la matrícula de Aula 360 HN.`, 'success');
            }
        }

        // 4. Actualizar lista de alumnos locales no vinculados
        this.unmatchedLocalStudents = localStudents.filter(st => !matchedLocalIds.has(st.id));
    },

    calculateStudentGrades(studentId, courseId) {
        // 1. Integración en vivo con el motor oficial de Cuadro #1 (Calificaciones SACE)
        let c1Data = null;
        if (typeof Views !== 'undefined' && Views.Cuadro1) {
            c1Data = Views.Cuadro1.getData(courseId);
            if (!c1Data || !Array.isArray(c1Data.filas) || c1Data.filas.length === 0) {
                try {
                    c1Data = Views.Cuadro1.buildDefault(courseId);
                } catch(e) {
                    console.warn('[SACE] Error al generar buildDefault en Cuadro1:', e);
                }
            }
        }

        // Si tenemos datos válidos desde Cuadro #1
        if (c1Data && Array.isArray(c1Data.filas)) {
            const fila = c1Data.filas.find(f => String(f.estudianteId) === String(studentId));
            if (fila && fila.parciales) {
                const courseParciales = c1Data.parciales || (Views.Cuadro1 ? Views.Cuadro1.getCourseParciales(courseId) : []);
                
                const extractDataForParcial = (pIdx) => {
                    const pObj = courseParciales[pIdx];
                    const pId = pObj ? String(pObj.id) : ('p' + (pIdx + 1));
                    const pNum = pObj ? String(pObj.numero) : String(pIdx + 1);
                    
                    // Buscar en fila.parciales de manera tolerante (id, p1, numero, etc.)
                    let cell = fila.parciales[pId] ||
                               fila.parciales['p' + (pIdx + 1)] ||
                               fila.parciales[pNum] ||
                               fila.parciales['p' + pNum];

                    if (!cell && typeof fila.parciales === 'object') {
                        const vals = Object.values(fila.parciales);
                        if (vals[pIdx]) cell = vals[pIdx];
                    }

                    if (!cell) return { nt: '', in: '' };
                    
                    let grade = '';
                    if (cell.nf !== undefined && cell.nf !== null && cell.nf !== '') grade = cell.nf;
                    else if (cell.nt !== undefined && cell.nt !== null && cell.nt !== '') grade = cell.nt;

                    let inas = '';
                    if (cell.in !== undefined && cell.in !== null && cell.in !== '') inas = cell.in;
                    
                    return { nt: grade, in: inas };
                };

                const p1 = extractDataForParcial(0);
                const p2 = extractDataForParcial(1);
                const p3 = extractDataForParcial(2);
                const p4 = extractDataForParcial(3);

                return {
                    p1_nt: p1.nt,
                    p1_in: p1.in,
                    p2_nt: p2.nt,
                    p2_in: p2.in,
                    p3_nt: p3.nt,
                    p3_in: p3.in,
                    p4_nt: p4.nt,
                    p4_in: p4.in,
                    recuperacion: fila.recuperacion || ''
                };
            }
        }

        // 2. Fallback de cálculo directo usando el motor de Cuadro1 si fila individual no estaba en caché
        if (typeof Views !== 'undefined' && Views.Cuadro1 && typeof Views.Cuadro1.computeStudentGrade === 'function') {
            const courseParciales = Views.Cuadro1.getCourseParciales(courseId);
            const res = { p1_nt: '', p1_in: '', p2_nt: '', p2_in: '', p3_nt: '', p3_in: '', p4_nt: '', p4_in: '', recuperacion: '' };
            ['p1', 'p2', 'p3', 'p4'].forEach((pKey, idx) => {
                const pObj = courseParciales[idx] || { id: pKey, numero: idx + 1 };
                const grade = Views.Cuadro1.computeStudentGrade(studentId, courseId, pObj, idx);
                const absences = typeof Views.Cuadro1.computeStudentAbsences === 'function'
                    ? Views.Cuadro1.computeStudentAbsences(studentId, courseId, pObj, idx)
                    : '';
                if (grade !== '' && grade !== undefined) res[`${pKey}_nt`] = grade;
                if (absences !== '' && absences !== undefined) res[`${pKey}_in`] = absences;
            });
            return res;
        }

        // 3. Fallback directo sobre Store si Cuadro1 no existiera
        const realParciales = (typeof Store.getParcialByCourse === 'function' ? Store.getParcialByCourse(courseId) : []) || [];
        const allActivities = (Store.get('actividades') || []).filter(a => a.cursoId === courseId || a.courseId === courseId);
        const allCalificaciones = Store.get('calificaciones') || [];
        const dims = (Store.data.configAcademica && Store.data.configAcademica.dimensions) || (typeof CONFIG !== 'undefined' && CONFIG ? CONFIG.dimensions : []) || [];

        const studentScores = allCalificaciones.filter(sc => sc.estudianteId === studentId && (sc.cursoId === courseId || sc.courseId === courseId || !sc.cursoId));
        const result = { p1_nt: '', p1_in: '', p2_nt: '', p2_in: '', p3_nt: '', p3_in: '', p4_nt: '', p4_in: '', recuperacion: '' };

        const pIds = ['p1', 'p2', 'p3', 'p4'];
        pIds.forEach((pId, pIdx) => {
            const reParc = realParciales.find(p => p.id === pId) || realParciales[pIdx] || { id: pId, numero: pIdx + 1 };
            
            const matchIds = new Set([String(reParc.id), String(reParc.numero || (pIdx + 1)), 'p' + (reParc.numero || (pIdx + 1)), pId]);
            const parcialActivities = allActivities.filter(a => {
                const aP = String(a.parcialId !== undefined ? a.parcialId : (a.parcial || ''));
                return matchIds.has(aP);
            });

            const columns = [];
            dims.forEach(dim => {
                const dimActs = parcialActivities.filter(a => {
                    const dk = a.dimensionKey || a.dimension || '';
                    return dk === dim.key ||
                           (dim.key === 'aula' && (dk === 'actividadesAula' || dk === 'aula')) ||
                           (dim.key === 'extraAula' && (dk === 'actividadesExtraAula' || dk === 'extraAula')) ||
                           (dim.key === 'actitudes' && (dk === 'valores' || dk === 'actitudes')) ||
                           (dim.key === 'expresiones' && (dk === 'artisticas' || dk === 'expresiones')) ||
                           (dim.key === 'examenes' && (dk === 'examen' || dk === 'examenes'));
                });
                if (dimActs.length > 0) columns.push({ dimension: dim, activities: dimActs });
            });

            let studentFinal = 0;
            columns.forEach(col => {
                let dimObtained = 0;
                let dimMax = 0;
                col.activities.forEach(act => {
                    const score = studentScores.find(sc => sc.actividadId === act.id);
                    const obt = score ? (score.puntajeObtenido !== undefined && score.puntajeObtenido !== null && score.puntajeObtenido !== '' ? Number(score.puntajeObtenido) : Number(score.nota || 0)) : 0;
                    const mx = Number(act.puntajeMax || 0);
                    if (!isNaN(obt)) dimObtained += obt;
                    if (!isNaN(mx))  dimMax      += mx;
                });
                const dimSub = dimMax > 0 ? Math.min((dimObtained / dimMax) * col.dimension.porcentaje, col.dimension.porcentaje) : 0;
                studentFinal += dimSub;
            });

            if (columns.length > 0) {
                result[`${pId}_nt`] = Math.round(studentFinal);
            }

            // Inasistencias
            const inasistencias = (Store.data.asistencia || []).filter(a => {
                if (a.estudianteId !== studentId || (a.cursoId !== courseId && a.courseId !== courseId)) return false;
                if (a.estado !== 'A' && a.estado !== 'Ausente') return false;
                if (reParc.fechaInicio && reParc.fechaFin) {
                    return a.fecha >= reParc.fechaInicio && a.fecha <= reParc.fechaFin;
                }
                const aP = String(a.parcialId !== undefined ? a.parcialId : (a.parcial || ''));
                return matchIds.has(aP);
            }).length;

            if (inasistencias > 0) result[`${pId}_in`] = inasistencias;
        });

        return result;
    },

    generateFilledFile() {
        this.validateTemplateCompatibility();
        if (this.subjectMismatch) {
            UI.toast(this.subjectMismatchError || 'La macro subida no corresponde al curso activo.', 'error');
            return;
        }

        if (!this.workbook || !this.sheetName) {
            UI.toast('No hay plantilla Excel SACE cargada para inyectar datos.', 'warning');
            return;
        }

        UI.toast('Inyectando datos en la plantilla...', 'info');
        
        try {
            const sheet = this.workbook.Sheets[this.sheetName];
            const cellPatches = [];
            
            if (this.fileType === 'notas') {
                const cmap = this.columnMap || {
                    p1_in: 3, p1_nt: 4,
                    p2_in: 5, p2_nt: 6,
                    p3_in: 7, p3_nt: 8,
                    p4_in: 9, p4_nt: 10,
                    recuperacion: 11
                };

                this.matchedStudents.forEach(m => {
                    const r = m.rowIndex;
                    const gr = m.gradesData;
                    
                    const writeCell = (colIdx, val) => {
                        if (colIdx === null || colIdx === undefined) return;
                        const cellRef = XLSX.utils.encode_cell({ r, c: colIdx });
                        if (val !== undefined && val !== null && val !== '' && !isNaN(Number(val))) {
                            const numVal = Number(val);
                            cellPatches.push({ r, c: colIdx, v: numVal });
                            if (!sheet[cellRef]) {
                                sheet[cellRef] = { t: 'n', v: numVal, ixfe: 25, s: { patternType: 'none' } };
                            } else {
                                sheet[cellRef].v = numVal;
                                sheet[cellRef].t = 'n';
                                if (!sheet[cellRef].ixfe) sheet[cellRef].ixfe = 25;
                                delete sheet[cellRef].w;
                            }
                        } else if (sheet[cellRef]) {
                            delete sheet[cellRef].v;
                            delete sheet[cellRef].w;
                        }
                    };

                    if (this.selectedParcialId === 'p1') {
                        if (cmap.p1_in !== null) writeCell(cmap.p1_in, gr.p1_in);
                        writeCell(cmap.p1_nt, gr.p1_nt);
                    } else if (this.selectedParcialId === 'p2') {
                        if (cmap.p2_in !== null) writeCell(cmap.p2_in, gr.p2_in);
                        writeCell(cmap.p2_nt, gr.p2_nt);
                    } else if (this.selectedParcialId === 'p3') {
                        if (cmap.p3_in !== null) writeCell(cmap.p3_in, gr.p3_in);
                        writeCell(cmap.p3_nt, gr.p3_nt);
                    } else if (this.selectedParcialId === 'p4') {
                        if (cmap.p4_in !== null) writeCell(cmap.p4_in, gr.p4_in);
                        writeCell(cmap.p4_nt, gr.p4_nt);
                        if (gr.recuperacion && cmap.recuperacion !== null) writeCell(cmap.recuperacion, gr.recuperacion);
                    } else if (this.selectedParcialId === 'all') {
                        if (cmap.p1_in !== null) writeCell(cmap.p1_in, gr.p1_in);
                        writeCell(cmap.p1_nt, gr.p1_nt);
                        if (cmap.p2_in !== null) writeCell(cmap.p2_in, gr.p2_in);
                        writeCell(cmap.p2_nt, gr.p2_nt);
                        if (cmap.p3_in !== null) writeCell(cmap.p3_in, gr.p3_in);
                        writeCell(cmap.p3_nt, gr.p3_nt);
                        if (cmap.p4_in !== null) writeCell(cmap.p4_in, gr.p4_in);
                        writeCell(cmap.p4_nt, gr.p4_nt);
                        if (gr.recuperacion && cmap.recuperacion !== null) writeCell(cmap.recuperacion, gr.recuperacion);
                    }
                });

            } else {
                this.matchedStudents.forEach(m => {
                    const r = m.rowIndex;
                    const p = this.getPersonalityTraits(m.localId, this.selectedParcialId);
                    
                    const writeCell = (colIdx, val) => {
                        if (val === undefined || val === null || val === '' || isNaN(Number(val))) return;
                        const numVal = Number(val);
                        cellPatches.push({ r, c: colIdx, v: numVal });
                        const cellRef = XLSX.utils.encode_cell({ r, c: colIdx });
                        if (!sheet[cellRef]) {
                            sheet[cellRef] = { t: 'n', v: numVal, ixfe: 19, s: { patternType: 'none' } };
                        } else {
                            sheet[cellRef].v = numVal;
                            sheet[cellRef].t = 'n';
                            if (!sheet[cellRef].ixfe) sheet[cellRef].ixfe = 19;
                            delete sheet[cellRef].w;
                        }
                    };

                    writeCell(4, p.puntualidad);
                    writeCell(5, p.espiritu);
                    writeCell(6, p.orden);
                    writeCell(7, p.sociabilidad);
                    writeCell(8, p.moralidad);
                });
            }

            // Parcheo quirúrgico BIFF8 (.xls) para preservar 100% de los atributos originales de SACE
            const isXlsx = this.selectedFile && this.selectedFile.name.toLowerCase().endsWith('.xlsx');
            let outBuffer;
            let usedSurgicalPatch = false;
            if (!isXlsx && this.rawFileBytes && typeof SACELogic !== 'undefined' && typeof SACELogic.patchBiff8Xls === 'function') {
                outBuffer = SACELogic.patchBiff8Xls(this.rawFileBytes, cellPatches, XLSX.CFB);
                usedSurgicalPatch = true;
            } else {
                const bookType = isXlsx ? 'xlsx' : 'biff8';
                outBuffer = XLSX.write(this.workbook, { bookType: bookType, type: 'array', cellStyles: true, cellFormulas: true, keepVBA: true });
            }
            this.outputBuffer = outBuffer;

            const course = Store.get('cursos').find(c => c.id === this.selectedCourseId);
            const grado = ((course && course.grado) || 'Grado').replace(/\s+/g, '_');
            const seccion = String((course && course.seccion) || '1');
            const pUpper = this.selectedParcialId.toUpperCase();
            
            const ext = isXlsx ? 'xlsx' : 'xls';
            const origBase = (this.selectedFile && this.selectedFile.name)
                ? this.selectedFile.name.replace(/\.(xls|xlsx)$/i, '')
                : (this.fileType === 'notas' ? `SACE_NOTAS_${grado}_SEC_${seccion}` : `SACE_PERSONALIDAD_${grado}_SEC_${seccion}`);
            this.outputFilename = `${origBase}_LLENO_${pUpper}.${ext}`;

            this.saveHistory({
                fecha: new Date().toISOString(),
                tipo: this.fileType,
                curso: `${(course && course.grado) || ''} - Sección ${seccion}`,
                parcial: this.selectedParcialId,
                alumnosProcesados: this.matchedStudents.length,
                nombreArchivo: this.outputFilename
            });

            this.triggerDownload();
            UI.toast(
                usedSurgicalPatch
                    ? `¡Macro SACE parcheada quirúrgicamente (${cellPatches.length} celdas) manteniendo intactos todos los atributos oficiales!`
                    : '¡Plantilla SACE llenada y descargada exitosamente!',
                'success'
            );
        } catch (err) {
            console.error(err);
            UI.toast('No se pudo inyectar la información: ' + err.message, 'error');
        }
    },

    async saveOrShareExcelBuffer(buffer, filename) {
        const mimeType = filename.endsWith('.xlsx')
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'application/vnd.ms-excel';
        const blob = new Blob([buffer], { type: mimeType });

        // En Android / iOS nativo (Capacitor APK): escribir con Filesystem y abrir hoja nativa de compartir/guardar
        const isNativeCap = typeof window !== 'undefined' &&
            window.Capacitor &&
            typeof window.Capacitor.isNativePlatform === 'function' &&
            window.Capacitor.isNativePlatform();

        if (isNativeCap && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem) {
            try {
                const base64Data = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        const res = String(reader.result || '');
                        const idx = res.indexOf(',');
                        resolve(idx >= 0 ? res.slice(idx + 1) : res);
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });

                let fileResult;
                try {
                    fileResult = await window.Capacitor.Plugins.Filesystem.writeFile({
                        path: filename,
                        data: base64Data,
                        directory: 'CACHE'
                    });
                } catch (_) {
                    fileResult = await window.Capacitor.Plugins.Filesystem.writeFile({
                        path: filename,
                        data: base64Data,
                        directory: 'DOCUMENTS'
                    });
                }

                if (window.Capacitor.Plugins.Share && fileResult && fileResult.uri) {
                    await window.Capacitor.Plugins.Share.share({
                        title: filename,
                        text: 'Macro SACE llena lista para subir a la plataforma (Aula 360 HN)',
                        url: fileResult.uri,
                        dialogTitle: 'Guardar o compartir Macro SACE'
                    });
                    return;
                }
                UI.toast(`Archivo guardado en el dispositivo: ${filename}`, 'success');
                return;
            } catch (capErr) {
                console.warn('[SACE Capacitor Share] Fallback a descarga web:', capErr);
            }
        }

        // Descarga estándar en navegador Web / PC / Móvil
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        UI.toast('Descarga iniciada.', 'success');
    },

    triggerDownload() {
        if (!this.outputBuffer || !this.outputFilename) {
            UI.toast('No hay archivo generado para descargar.', 'warning');
            return;
        }
        try {
            this.saveOrShareExcelBuffer(this.outputBuffer, this.outputFilename);
        } catch (err) {
            UI.toast('Error al descargar archivo: ' + err.message, 'error');
        }
    }
};
