/**
 * SACELogic - Motor de Cálculo Oficial SACE Honduras
 * Aula 360 HN
 * 
 * Reglas de evaluación normativa:
 * - 4 Parciales ordinarios de 100% (Total: 400 puntos).
 * - Umbral mínimo de aprobación anual ordinaria: 280 puntos (Promedio 70.0%).
 * - Escala cualitativa oficial:
 *     >= 91%: EXCELENTE
 *     >= 80%: AVANZADO
 *     >= 70%: SATISFACTORIO
 *     <  70%: NECESITA MEJORAR
 * - Recuperación: Calificación >= 70% otorga 'SATISFACTORIO [RECUPERACIÓN]'.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.SACELogic = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    const UMBRAL_APROBACION_ANUAL = 280; // 4 parciales x 70%
    const NOTA_MINIMA_APROBATORIA = 70;
    const TOTAL_PARCIALES = 4;

    const SACELogic = {
        UMBRAL_APROBACION_ANUAL,
        NOTA_MINIMA_APROBATORIA,
        TOTAL_PARCIALES,

        /**
         * Calcula el déficit de puntos faltantes para alcanzar los 280 puntos.
         * @param {number} accumulatedPoints Suma de puntos acumulados en parciales cursados
         * @returns {number} Puntos que faltan (>= 0)
         */
        calcPointsDeficit(accumulatedPoints) {
            const accum = Number(accumulatedPoints) || 0;
            return Math.max(0, UMBRAL_APROBACION_ANUAL - accum);
        },

        /**
         * Verifica si el acumulado actual ya alcanzó o superó los 280 puntos.
         * @param {number} accumulatedPoints
         * @returns {boolean}
         */
        isPassing280(accumulatedPoints) {
            return (Number(accumulatedPoints) || 0) >= UMBRAL_APROBACION_ANUAL;
        },

        /**
         * Calcula el promedio requerido por parcial para los períodos restantes.
         * @param {number} deficit Puntos faltantes
         * @param {number} remainingParciales Cantidad de parciales que faltan por cursar
         * @returns {number}
         */
        calcRequiredAverage(deficit, remainingParciales) {
            const rem = Number(remainingParciales) || 0;
            if (rem <= 0) return 0;
            return Math.ceil((Number(deficit) || 0) / rem);
        },

        /**
         * Determina la observación cualitativa oficial según escala SACE.
         * @param {number|string} score Promedio o nota final ordinaria
         * @param {number|string} [recoveryScore] Nota de recuperación (si existe)
         * @returns {string} 'EXCELENTE' | 'AVANZADO' | 'SATISFACTORIO' | 'SATISFACTORIO [RECUPERACIÓN]' | 'NECESITA MEJORAR' | ''
         */
        getObservation(score, recoveryScore) {
            const pf = parseFloat(score);
            const rec = parseFloat(recoveryScore);
            if (isNaN(pf) && isNaN(rec)) return '';

            // Si tiene nota de recuperación válida
            if (!isNaN(rec) && rec >= NOTA_MINIMA_APROBATORIA) {
                return 'SATISFACTORIO [RECUPERACIÓN]';
            }

            const finalScore = !isNaN(rec) ? rec : pf;
            if (isNaN(finalScore)) return '';

            if (finalScore >= 91) return 'EXCELENTE';
            if (finalScore >= 80) return 'AVANZADO';
            if (finalScore >= NOTA_MINIMA_APROBATORIA) return 'SATISFACTORIO';
            return 'NECESITA MEJORAR';
        },

        /**
         * Análisis consolidado anual a partir de un arreglo de 4 parciales.
         * @param {Array<number|null>} grades Notas de los 4 parciales (ej: [75, 80, 65, 90])
         * @param {number|null} [recoveryGrade]
         * @returns {Object} Resumen con totalPoints, promedioAnual, deficit, isFailing280, observation
         */
        analyzeAnnualGrades(grades, recoveryGrade) {
            const validGrades = (grades || []).map(g => (g !== null && g !== undefined && g !== '' && !isNaN(Number(g))) ? Number(g) : null);
            let totalPoints = 0;
            let countGraded = 0;

            validGrades.forEach(g => {
                if (g !== null) {
                    totalPoints += g;
                    countGraded++;
                }
            });

            const promedioAnual = countGraded > 0 ? Math.round(totalPoints / countGraded) : 0;
            const pointsDeficit = Math.max(0, UMBRAL_APROBACION_ANUAL - totalPoints);
            const remainingParciales = Math.max(0, TOTAL_PARCIALES - countGraded);
            const hasFourthParcial = validGrades.length >= 4 && validGrades[3] !== null;
            const isFailing280 = countGraded > 0 && (
                (hasFourthParcial || countGraded >= 4)
                    ? (totalPoints < UMBRAL_APROBACION_ANUAL)
                    : (pointsDeficit > remainingParciales * 100)
            );

            return {
                totalPoints,
                countGraded,
                promedioAnual,
                pointsDeficit,
                remainingParciales,
                isFailing280,
                isPassing: totalPoints >= UMBRAL_APROBACION_ANUAL,
                observation: this.getObservation(promedioAnual, recoveryGrade)
            };
        },

        /**
         * Calcula el progreso y formateo visual de la columna "Faltan para 280 / Observaciones" del Cuadro Controlador.
         * Integra la lectura de notas ordinarias, notas de emergencia y Cuadro #1.
         */
        getPointsNeededFor280(studentId, courseId, currentParcialId, currentParcialIndex, studentCurrentFinal, optPriorGradesMap) {
            if (currentParcialId === 'recuperacion' || currentParcialId === 'all') return null;

            const courseParciales = (typeof Views !== 'undefined' && Views.Cuadro1 && typeof Views.Cuadro1.getCourseParciales === 'function')
                ? Views.Cuadro1.getCourseParciales(courseId)
                : ((typeof Store !== 'undefined' && Store.getParcialByCourse) ? Store.getParcialByCourse(courseId) : []);

            let pIdx = currentParcialIndex;
            if (typeof pIdx !== 'number' || pIdx < 0) {
                pIdx = courseParciales.findIndex(p => String(p.id) === String(currentParcialId));
            }
            if (pIdx < 0) pIdx = 0;

            let accum = 0;
            let anyScoreFound = false;

            for (let i = 0; i <= pIdx; i++) {
                const p = courseParciales[i];
                if (!p) continue;
                if (i === pIdx && studentCurrentFinal !== undefined && studentCurrentFinal !== null && studentCurrentFinal !== '') {
                    const curNum = Number(studentCurrentFinal);
                    if (curNum > 0 || (typeof Store !== 'undefined' && typeof Store.getEmergencyGrade === 'function' && Store.getEmergencyGrade(courseId, p, studentId, i) !== null)) {
                        accum += curNum;
                        anyScoreFound = true;
                    }
                } else {
                    let foundGrade = null;
                    if (typeof Views !== 'undefined' && Views.Cuadro1 && typeof Views.Cuadro1.computeStudentGrade === 'function') {
                        const gr = Views.Cuadro1.computeStudentGrade(studentId, courseId, p, i);
                        if (gr !== '' && !isNaN(Number(gr))) foundGrade = Number(gr);
                    }
                    if (foundGrade === null && typeof Store !== 'undefined' && typeof Store.getEmergencyGrade === 'function') {
                        const emg = Store.getEmergencyGrade(courseId, p, studentId, i);
                        if (emg !== null && !isNaN(Number(emg))) foundGrade = Number(emg);
                    }
                    if (foundGrade === null && optPriorGradesMap && (optPriorGradesMap[studentId + '_' + p.id] !== undefined || optPriorGradesMap[studentId + '_' + p.numero] !== undefined)) {
                        const gr = optPriorGradesMap[studentId + '_' + p.id] !== undefined ? optPriorGradesMap[studentId + '_' + p.id] : optPriorGradesMap[studentId + '_' + p.numero];
                        if (gr !== '' && !isNaN(Number(gr))) foundGrade = Number(gr);
                    }
                    if (foundGrade !== null) {
                        accum += foundGrade;
                        anyScoreFound = true;
                    }
                }
            }

            if (!anyScoreFound && accum === 0) {
                return {
                    number: '280',
                    displayHtml: '280',
                    raw: 280,
                    accum: 0,
                    isFinal: false,
                    tooltip: 'Sin calificaciones registradas aún (Meta: 280 pts)'
                };
            }

            const faltan = Math.max(0, UMBRAL_APROBACION_ANUAL - accum);
            const remainingQuarters = Math.max(0, 3 - pIdx);
            const promReq = remainingQuarters > 0 ? Math.ceil(faltan / remainingQuarters) : 0;
            const isLast = (pIdx === 3 || (courseParciales.length > 0 && pIdx === courseParciales.length - 1));

            if (isLast) {
                // IV Parcial (Cierre Anual Oficial)
                const isPassed = (accum >= UMBRAL_APROBACION_ANUAL);
                const badgeHtml = isPassed
                    ? `<span class="badge" style="background:#dcfce7; color:#15803d; font-weight:800; font-size:11px; padding:3px 8px; border-radius:6px; border:1px solid #bbf7d0;">Aprobado</span>`
                    : `<span class="badge" style="background:#fee2e2; color:#b91c1c; font-weight:800; font-size:11px; padding:3px 8px; border-radius:6px; border:1px solid #fecaca;" title="Faltaron ${faltan} pts para 280">Reprobado</span>`;
                return {
                    number: isPassed ? 'Aprobado' : 'Reprobado',
                    displayHtml: badgeHtml,
                    raw: isPassed ? 0 : faltan,
                    accum: accum,
                    isPassed: isPassed,
                    isFinal: true,
                    tooltip: isPassed
                        ? `¡Aprobado! Acumuló ${accum}/400 pts en los 4 parciales (Superó los 280 pts requeridos).`
                        : `Reprobado en período ordinario. Acumuló ${accum}/400 pts (Faltaron ${faltan} pts para 280). Pasa a Recuperación.`
                };
            } else {
                // I, II y III Parcial (Progreso hacia los 280)
                const isEarlyPassed = (accum >= UMBRAL_APROBACION_ANUAL);
                let tooltip = '';
                if (isEarlyPassed) {
                    tooltip = `¡Meta 280 alcanzada anticipadamente! Acumula ${accum} pts.`;
                } else if (pIdx === 2) {
                    tooltip = `Acumulado: ${accum} pts. Requiere ${faltan} puntos en el IV Parcial para aprobar el año.`;
                } else {
                    tooltip = `Acumulado: ${accum} pts. Faltan ${faltan} pts en ${remainingQuarters} parciales restantes (promedio de ${promReq} pts/parcial).`;
                }

                const displayHtml = isEarlyPassed
                    ? `<span class="badge" style="background:#dcfce7; color:#15803d; font-weight:800; font-size:11px; padding:2px 7px; border-radius:6px; border:1px solid #bbf7d0;">Aprobado</span>`
                    : `<span style="font-weight:800; font-size:13px; color:${faltan > 100 && pIdx >= 2 ? '#b91c1c' : '#0f172a'};">${faltan}</span>`;

                return {
                    number: isEarlyPassed ? 'Aprobado' : String(faltan),
                    displayHtml: displayHtml,
                    raw: isEarlyPassed ? 0 : faltan,
                    accum: accum,
                    promReq: promReq,
                    isEarlyPassed: isEarlyPassed,
                    isFinal: false,
                    tooltip: tooltip
                };
            }
        },

        /**
         * Parcheador Quirúrgico BIFF8 (.xls) para Plantillas Oficiales SACE Honduras.
         * Modifica ÚNICAMENTE las celdas numéricas indicadas preservando byte a byte
         * las protecciones, estilos XF, fuentes, SST, nombres de hoja y atributos OLE2/SACE.
         *
         * @param {Uint8Array|ArrayBuffer} originalBytes Bytes crudos de la plantilla .xls de SACE
         * @param {Array<{r:number, c:number, v:number|null}>} cellPatches Celdas a inyectar (base 0)
         * @param {Object} [cfbLib] Referencia opcional a XLSX.CFB (usa global XLSX.CFB por defecto)
         * @returns {Uint8Array} Archivo .xls parcheado listo para subir a SACE
         */
        patchBiff8Xls(originalBytes, cellPatches, cfbLib) {
            const CFB = cfbLib || (typeof XLSX !== 'undefined' && XLSX.CFB);
            if (!CFB) {
                throw new Error('XLSX.CFB no está disponible para parchear la plantilla .xls.');
            }
            const raw = originalBytes instanceof Uint8Array
                ? originalBytes
                : new Uint8Array(originalBytes);

            // Verificar firma OLE2 (D0 CF 11 E0 A1 B1 1A E1)
            if (raw.length < 512 || raw[0] !== 0xD0 || raw[1] !== 0xCF || raw[2] !== 0x11 || raw[3] !== 0xE0) {
                throw new Error('El archivo no es un contenedor binario .xls (OLE2/BIFF8) válido.');
            }

            const cfb = CFB.read(raw, { type: 'array' });
            const entry = CFB.find(cfb, 'Workbook') || CFB.find(cfb, 'Book');
            if (!entry || !entry.content) {
                throw new Error('No se encontró el flujo Workbook dentro del archivo .xls.');
            }

            const wb = new Uint8Array(entry.content);
            const dv = new DataView(wb.buffer, wb.byteOffset, wb.byteLength);

            const makeNumberRec = (row, col, xf, val) => {
                const out = new Uint8Array(18);
                const v = new DataView(out.buffer);
                v.setUint16(0, 0x0203, true); // NUMBER
                v.setUint16(2, 14, true);     // payload length
                v.setUint16(4, row, true);
                v.setUint16(6, col, true);
                v.setUint16(8, xf, true);
                v.setFloat64(10, Number(val), true);
                return out;
            };

            const makeBlankRec = (row, col, xf) => {
                const out = new Uint8Array(10);
                const v = new DataView(out.buffer);
                v.setUint16(0, 0x0201, true); // BLANK
                v.setUint16(2, 6, true);
                v.setUint16(4, row, true);
                v.setUint16(6, col, true);
                v.setUint16(8, xf, true);
                return out;
            };

            const makeRkRec = (row, col, xf, rkBytes) => {
                const out = new Uint8Array(14);
                const v = new DataView(out.buffer);
                v.setUint16(0, 0x027E, true); // RK
                v.setUint16(2, 10, true);
                v.setUint16(4, row, true);
                v.setUint16(6, col, true);
                v.setUint16(8, xf, true);
                out.set(rkBytes, 10);
                return out;
            };

            // Agrupar parches por fila (solo valores numéricos válidos)
            const patchByRow = new Map();
            let maxPatchRow = -1;
            let maxPatchCol = -1;
            (cellPatches || []).forEach(p => {
                if (p === null || p === undefined) return;
                if (typeof p.r !== 'number' || typeof p.c !== 'number' || p.r < 0 || p.c < 0) return;
                if (p.v === undefined || p.v === null || p.v === '' || isNaN(Number(p.v))) return;
                if (!patchByRow.has(p.r)) patchByRow.set(p.r, new Map());
                patchByRow.get(p.r).set(p.c, Number(p.v));
                if (p.r > maxPatchRow) maxPatchRow = p.r;
                if (p.c > maxPatchCol) maxPatchCol = p.c;
            });

            if (patchByRow.size === 0) {
                return new Uint8Array(raw);
            }

            // 1. Localizar inicio y fin del primer substream de hoja (BOF dt=0x0010 .. EOF 0x000A)
            let pos = 0;
            let sheetStart = -1;
            let sheetEnd = -1;
            const boundsheetOffsets = [];

            while (pos + 4 <= wb.length) {
                const id = dv.getUint16(pos, true);
                const len = dv.getUint16(pos + 2, true);
                if (id === 0 && len === 0) break;
                if (pos + 4 + len > wb.length) break;

                if (sheetStart === -1 && id === 0x0085 && len >= 4) {
                    boundsheetOffsets.push(pos);
                }
                if (id === 0x0809 && len >= 4) {
                    const dt = dv.getUint16(pos + 6, true);
                    if (dt === 0x0010 && sheetStart === -1) {
                        sheetStart = pos;
                    }
                } else if (id === 0x000A && sheetStart !== -1 && sheetEnd === -1) {
                    sheetEnd = pos + 4 + len;
                    break;
                }
                pos += 4 + len;
            }

            if (sheetStart === -1 || sheetEnd === -1) {
                throw new Error('No se encontró la hoja de cálculo BIFF8 dentro del archivo SACE.');
            }

            // 2. Leer todos los registros de la hoja y detectar XF nativo por fila
            const sheetRecs = [];
            const rowXfMap = new Map();
            let pCursor = sheetStart;
            while (pCursor < sheetEnd) {
                const id = dv.getUint16(pCursor, true);
                const len = dv.getUint16(pCursor + 2, true);
                const recBytes = wb.slice(pCursor, pCursor + 4 + len);
                sheetRecs.push({ id, len, bytes: recBytes });

                if ([0x00FD, 0x0201, 0x0203, 0x027E, 0x00BE, 0x00BD, 0x0204].includes(id) && len >= 6) {
                    const rdv = new DataView(recBytes.buffer);
                    const r = rdv.getUint16(4, true);
                    const xf = rdv.getUint16(8, true);
                    if (!rowXfMap.has(r)) rowXfMap.set(r, xf);
                }
                pCursor += 4 + len;
            }

            // Determinar último índice de celda existente por cada fila (para insertar celdas nuevas en orden)
            const CELL_IDS = new Set([0x00FD, 0x0201, 0x00BE, 0x0203, 0x027E, 0x00BD, 0x0204, 0x0006, 0x0205]);
            const lastCellRecIdxByRow = new Map();
            let lastAnyCellIdx = -1;
            let firstPostCellIdx = -1;
            sheetRecs.forEach((rec, idx) => {
                if (CELL_IDS.has(rec.id) && rec.len >= 4) {
                    const r = new DataView(rec.bytes.buffer).getUint16(4, true);
                    lastCellRecIdxByRow.set(r, idx);
                    lastAnyCellIdx = idx;
                } else if (firstPostCellIdx === -1 && [0x00E5, 0x023E, 0x001D, 0x01B2, 0x000A].includes(rec.id)) {
                    firstPostCellIdx = idx;
                }
            });

            // 3. Reconstruir los registros de la hoja aplicando parches quirúrgicos
            const outSheetChunks = [];
            const insertedRows = new Set();

            const flushRemainingForRow = (rowIdx) => {
                const colMap = patchByRow.get(rowIdx);
                if (!colMap || colMap.size === 0) return;
                const xf = rowXfMap.has(rowIdx) ? rowXfMap.get(rowIdx) : 15;
                const sortedCols = Array.from(colMap.keys()).sort((a, b) => a - b);
                sortedCols.forEach(c => {
                    outSheetChunks.push(makeNumberRec(rowIdx, c, xf, colMap.get(c)));
                });
                colMap.clear();
                insertedRows.add(rowIdx);
            };

            for (let idx = 0; idx < sheetRecs.length; idx++) {
                const rec = sheetRecs[idx];

                // Omitir INDEX (0x020B) y DBCELL (0x00D7) opcionales si existieran, ya que contienen offsets absolutos
                if (rec.id === 0x020B || rec.id === 0x00D7) {
                    continue;
                }

                // Expandir DIMENSIONS (0x0200) si alguna celda parcheada excede el rango actual
                if (rec.id === 0x0200 && rec.len >= 14) {
                    const copy = new Uint8Array(rec.bytes);
                    const rdv = new DataView(copy.buffer);
                    const rwMac = rdv.getUint32(8, true);
                    const colMac = rdv.getUint16(14, true);
                    if (maxPatchRow + 1 > rwMac) rdv.setUint32(8, maxPatchRow + 1, true);
                    if (maxPatchCol + 1 > colMac) rdv.setUint16(14, maxPatchCol + 1, true);
                    outSheetChunks.push(copy);
                    continue;
                }

                // Actualizar límites colFirst/colLast en ROW (0x0208) para filas parcheadas
                if (rec.id === 0x0208 && rec.len >= 16) {
                    const copy = new Uint8Array(rec.bytes);
                    const rdv = new DataView(copy.buffer);
                    const r = rdv.getUint16(4, true);
                    const colMap = patchByRow.get(r);
                    if (colMap && colMap.size > 0) {
                        let colFirst = rdv.getUint16(6, true);
                        let colLast = rdv.getUint16(8, true);
                        colMap.forEach((_, c) => {
                            if (c < colFirst) colFirst = c;
                            if (c + 1 > colLast) colLast = c + 1;
                        });
                        rdv.setUint16(6, colFirst, true);
                        rdv.setUint16(8, colLast, true);
                    }
                    outSheetChunks.push(copy);
                    continue;
                }

                // Reemplazar celda individual existente (BLANK / NUMBER / RK) si coincide con un parche
                if ((rec.id === 0x0201 || rec.id === 0x0203 || rec.id === 0x027E) && rec.len >= 6) {
                    const rdv = new DataView(rec.bytes.buffer);
                    const r = rdv.getUint16(4, true);
                    const c = rdv.getUint16(6, true);
                    const xf = rdv.getUint16(8, true);
                    const colMap = patchByRow.get(r);
                    if (colMap && colMap.has(c)) {
                        outSheetChunks.push(makeNumberRec(r, c, xf, colMap.get(c)));
                        colMap.delete(c);
                    } else {
                        outSheetChunks.push(rec.bytes);
                    }
                    if (lastCellRecIdxByRow.get(r) === idx) flushRemainingForRow(r);
                    continue;
                }

                // Dividir MULBLANK (0x00BE) solo si toca alguna celda parcheada
                if (rec.id === 0x00BE && rec.len >= 8) {
                    const rdv = new DataView(rec.bytes.buffer);
                    const r = rdv.getUint16(4, true);
                    const cFirst = rdv.getUint16(6, true);
                    const cLast = rdv.getUint16(rec.bytes.length - 2, true);
                    const colMap = patchByRow.get(r);
                    let touches = false;
                    if (colMap) {
                        for (let c = cFirst; c <= cLast; c++) {
                            if (colMap.has(c)) { touches = true; break; }
                        }
                    }
                    if (!touches) {
                        outSheetChunks.push(rec.bytes);
                    } else {
                        for (let c = cFirst; c <= cLast; c++) {
                            const xf = rdv.getUint16(8 + (c - cFirst) * 2, true);
                            if (colMap.has(c)) {
                                outSheetChunks.push(makeNumberRec(r, c, xf, colMap.get(c)));
                                colMap.delete(c);
                            } else {
                                outSheetChunks.push(makeBlankRec(r, c, xf));
                            }
                        }
                    }
                    if (lastCellRecIdxByRow.get(r) === idx) flushRemainingForRow(r);
                    continue;
                }

                // Dividir MULRK (0x00BD) solo si toca alguna celda parcheada
                if (rec.id === 0x00BD && rec.len >= 12) {
                    const rdv = new DataView(rec.bytes.buffer);
                    const r = rdv.getUint16(4, true);
                    const cFirst = rdv.getUint16(6, true);
                    const cLast = rdv.getUint16(rec.bytes.length - 2, true);
                    const colMap = patchByRow.get(r);
                    let touches = false;
                    if (colMap) {
                        for (let c = cFirst; c <= cLast; c++) {
                            if (colMap.has(c)) { touches = true; break; }
                        }
                    }
                    if (!touches) {
                        outSheetChunks.push(rec.bytes);
                    } else {
                        for (let c = cFirst; c <= cLast; c++) {
                            const off = 8 + (c - cFirst) * 6;
                            const xf = rdv.getUint16(off, true);
                            if (colMap.has(c)) {
                                outSheetChunks.push(makeNumberRec(r, c, xf, colMap.get(c)));
                                colMap.delete(c);
                            } else {
                                outSheetChunks.push(makeRkRec(r, c, xf, rec.bytes.slice(off + 2, off + 6)));
                            }
                        }
                    }
                    if (lastCellRecIdxByRow.get(r) === idx) flushRemainingForRow(r);
                    continue;
                }

                // Antes de los registros de cierre de hoja (MERGECELLS/WINDOW2/EOF), vaciar cualquier fila que no tenía celdas previas
                if (idx === firstPostCellIdx) {
                    Array.from(patchByRow.keys()).sort((a, b) => a - b).forEach(r => {
                        if (!insertedRows.has(r)) flushRemainingForRow(r);
                    });
                }

                outSheetChunks.push(rec.bytes);

                // Si esta fue la última celda existente de una fila parcheada (ej. LABELSST de NOMBRE), inyectar los NUMBER aquí
                if (CELL_IDS.has(rec.id) && rec.len >= 4) {
                    const r = new DataView(rec.bytes.buffer).getUint16(4, true);
                    if (lastCellRecIdxByRow.get(r) === idx) {
                        flushRemainingForRow(r);
                    }
                }
            }

            // 4. Ensamblar nuevo flujo Workbook preservando sección global y cola intactas
            const globalBytes = wb.slice(0, sheetStart);
            const tailBytes = wb.slice(sheetEnd);
            let newSheetLen = 0;
            outSheetChunks.forEach(ch => { newSheetLen += ch.length; });
            const origSheetLen = sheetEnd - sheetStart;
            const delta = newSheetLen - origSheetLen;

            // Si hubiera más de una hoja, ajustar lbPlyPos de las hojas posteriores en globalBytes
            if (delta !== 0 && boundsheetOffsets.length > 1) {
                const gdv = new DataView(globalBytes.buffer, globalBytes.byteOffset, globalBytes.byteLength);
                for (let i = 1; i < boundsheetOffsets.length; i++) {
                    const bsPos = boundsheetOffsets[i];
                    const oldOff = gdv.getUint32(bsPos + 4, true);
                    if (oldOff >= sheetEnd) {
                        gdv.setUint32(bsPos + 4, oldOff + delta, true);
                    }
                }
            }

            const rawTotal = globalBytes.length + newSheetLen + tailBytes.length;
            const paddedTotal = Math.max(4096, Math.ceil(rawTotal / 512) * 512);
            const newWb = new Uint8Array(paddedTotal);
            let cursor = 0;
            newWb.set(globalBytes, cursor);
            cursor += globalBytes.length;
            for (let i = 0; i < outSheetChunks.length; i++) {
                newWb.set(outSheetChunks[i], cursor);
                cursor += outSheetChunks[i].length;
            }
            newWb.set(tailBytes, cursor);

            // 5. Escribir Workbook parcheado de vuelta al contenedor OLE2 original
            entry.content = newWb;
            entry.size = newWb.length;
            const outArr = CFB.write(cfb, { type: 'array' });
            return new Uint8Array(outArr);
        }
    };

    return SACELogic;
}));
