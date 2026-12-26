/**
 * NormativasSACE - Normativas Oficiales de Evaluación SACE Honduras
 * SEDUC Honduras (Básica I, II, III Ciclo y Media BCH/BTP)
 * Aula 360 HN
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.NormativasSACE = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    const NormativasSACE = {
        'basica_1_ciclo': {
            id: 'basica_1_ciclo',
            categoria: 'basica',
            nombre: 'Básica I Ciclo (1°, 2° y 3°)',
            grados: '1°, 2° y 3° Grado',
            icono: 'smile',
            descripcion: 'Centros Normales: 70 pts Acumulativo (Aula 45, Extra 10, Valores 10, Artísticas/Dep. 5) + 30 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 70% + Exámenes 30%',
            gradosSugeridos: ['1° Grado', '2° Grado', '3° Grado'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Aula', porcentaje: 45, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 10, max: 5 },
                { key: 'expresiones', nombre: 'Expresiones Artísticas, Deportivas y Humanísticas', porcentaje: 5, max: 5 },
                { key: 'examenes', nombre: 'Exámenes Escritos / Prácticos', porcentaje: 30, max: 5 }
            ]
        },
        'basica_2_ciclo': {
            id: 'basica_2_ciclo',
            categoria: 'basica',
            nombre: 'Básica II Ciclo (4°, 5° y 6°)',
            grados: '4°, 5° y 6° Grado',
            icono: 'book-open',
            descripcion: 'Centros Normales: 60 pts Acumulativo (Aula 35, Extra 10, Valores 10, Artísticas/Dep. 5) + 40 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 60% + Exámenes 40%',
            gradosSugeridos: ['4° Grado', '5° Grado', '6° Grado'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Aula', porcentaje: 35, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 10, max: 5 },
                { key: 'expresiones', nombre: 'Expresiones Artísticas, Deportivas y Humanísticas', porcentaje: 5, max: 5 },
                { key: 'examenes', nombre: 'Exámenes Escritos / Prácticos', porcentaje: 40, max: 5 }
            ]
        },
        'basica_3_ciclo': {
            id: 'basica_3_ciclo',
            categoria: 'basica',
            nombre: 'Básica III Ciclo (7°, 8° y 9°)',
            grados: '7°, 8° y 9° Grado',
            icono: 'backpack',
            descripcion: 'Centros Normales: 50 pts Acumulativo (Aula 25, Extra 10, Valores 10, Artísticas/Dep. 5) + 50 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 50% + Exámenes 50%',
            gradosSugeridos: ['7° Grado', '8° Grado', '9° Grado'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Aula', porcentaje: 25, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 10, max: 5 },
                { key: 'expresiones', nombre: 'Expresiones Artísticas, Deportivas y Humanísticas', porcentaje: 5, max: 5 },
                { key: 'examenes', nombre: 'Exámenes Escritos / Prácticos', porcentaje: 50, max: 5 }
            ]
        },
        'tecnica_talleres': {
            id: 'tecnica_talleres',
            categoria: 'tecnica',
            nombre: 'III Ciclo Técnico / Talleres y Tecnología',
            grados: '7°, 8° y 9° Orientación Técnica',
            icono: 'wrench',
            descripcion: 'Talleres Vocacionales y Tecnología: 50 pts Acumulativo (Taller/Lab 30, Extra 10, Valores 10) + 50 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 50% + Examen 50%',
            gradosSugeridos: ['7° Grado Técnico', '8° Grado Técnico', '9° Grado Técnico'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Taller / Laboratorio', porcentaje: 30, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 10, max: 5 },
                { key: 'examenes', nombre: 'Examen Escrito / Práctico', porcentaje: 50, max: 5 }
            ]
        },
        'media_bch': {
            id: 'media_bch',
            categoria: 'media',
            nombre: 'Media BCH 10° y 11° (Fundamentación y Orientación)',
            grados: '10° (Fundamentación) y 11° (Orientación) BCH',
            icono: 'graduation-cap',
            descripcion: 'Bachillerato en Ciencias y Humanidades: 50 pts Acumulativo (Aula 35, Extra 10, Valores 5) + 50 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 50% + Examen 50%',
            gradosSugeridos: ['10° BCH', '11° BCH'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Aula', porcentaje: 35, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 5, max: 5 },
                { key: 'examenes', nombre: 'Examen Escrito / Práctico', porcentaje: 50, max: 5 }
            ]
        },
        'media_btp_especializacion': {
            id: 'media_btp_especializacion',
            categoria: 'media',
            nombre: 'Media BTP 12° Grado (Año de Especialización)',
            grados: '12° Grado Bachillerato Técnico Profesional',
            icono: 'award',
            descripcion: 'BTP 12° Especialización: 80 pts Acumulativo (Taller/Laboratorio 60, Extra 10, Valores 10) + 20 pts Exámenes.',
            resumenAcumulado: 'Acumulativo 80% + Examen 20%',
            gradosSugeridos: ['12° BTP Informática', '12° BTP Contaduría', '12° BTP Electricidad', '12° BTP Mecánica', '12° BTP'],
            dimensions: [
                { key: 'aula', nombre: 'Actividades de Taller / Laboratorio', porcentaje: 60, max: 5 },
                { key: 'extraAula', nombre: 'Actividades Extra Aula', porcentaje: 10, max: 5 },
                { key: 'actitudes', nombre: 'Valores y Actitudes', porcentaje: 10, max: 5 },
                { key: 'examenes', nombre: 'Examen Escrito / Práctico', porcentaje: 20, max: 5 }
            ]
        }
    };

    return NormativasSACE;
}));

// ============================================================================
// ACUERDO MINISTERIAL NO. 0766-SE-2019 (LA GACETA NO. 35,016 — 07/08/2019)
// Reglamento Interno para la Convivencia Escolar — Secretaría de Educación HN
// ============================================================================
(function (root) {
    const Normativa0766 = {
        codigo: 'Acuerdo Ministerial No. 0766-SE-2019',
        gaceta: 'Diario Oficial La Gaceta No. 35,016 · 7 de agosto de 2019',
        titulo: 'Reglamento Interno para la Convivencia Escolar en los Centros Educativos Gubernamentales de Honduras',
        articulos: {
            art15: {
                ref: 'Art. 15',
                titulo: 'Responsabilidades de las y los Educandos (Asistencia)',
                categoria: 'asistencia',
                texto: 'Las responsabilidades de las y los educandos deben establecerse en el marco de sus derechos:',
                incisos: [
                    'a) Asistir diariamente en adecuadas condiciones de higiene y seguridad.',
                    'b) Asistencia puntual a clases.',
                    'c) Para justificar las inasistencias, se requiere comprobante médico o el justificante previsto por la causa de fuerza mayor por la que se dio la inasistencia.',
                    'd) Cumplir con las tareas y participar en las actividades escolares.',
                    'e) Respetar a todos los miembros de la escuela: personal directivo, docente, administrativo, intendencia y educandos.'
                ]
            },
            art17: {
                ref: 'Art. 17',
                titulo: 'Derechos de las y los Educandos (Calendario Oficial)',
                categoria: 'asistencia',
                texto: 'Garantiza el derecho humano a acceder, permanecer, aprender y finalizar una educación de calidad:',
                incisos: [
                    'b) Recibir clases diariamente de acuerdo al calendario oficial del ciclo escolar; en caso de suspensión programada fuera del calendario se hará del conocimiento previo.',
                    'c) Se anexarán los permisos autorizados por la Secretaría de Educación, pero en ningún caso su derecho a la educación puede ser interrumpido y limitado.',
                    'i) Ser escuchado cuando se le señale el incumplimiento de una regla.'
                ]
            },
            art36: {
                ref: 'Art. 36',
                titulo: 'Responsabilidades de Padres, Madres de Familia y/o Tutores',
                categoria: 'asistencia',
                texto: 'Obligaciones legales de las familias respecto a la asistencia y puntualidad escolar:',
                incisos: [
                    '1) Justificar las inasistencias de sus hijos, hijas o pupilos con el comprobante médico o el justificante previsto por causa de fuerza mayor, presentado a más tardar tres (3) días después de la inasistencia.',
                    '2) Contribuir con la puntualidad y seguridad de sus hijos, hijas o pupilos al centro educativo, tanto en la hora de entrada como en la hora de salida.',
                    '3) Supervisar el cumplimiento de tareas y participación en las actividades escolares.'
                ]
            },
            art20: {
                ref: 'Art. 20',
                titulo: 'Faltas Leves (y Medidas Reparatorias Art. 23)',
                categoria: 'conducta',
                texto: 'Actitudes y conductas que alteran la convivencia sin involucrar daño físico o psicológico (Art. 19-A y Art. 20):',
                incisos: [
                    'a) Llegar tarde a clase.',
                    'b) No presentar tareas.',
                    'c) No prestar atención en clase.',
                    'd) Actuar irrespetuosamente.',
                    'e) Alterar la presentación del uniforme establecido.',
                    'f) Usar maquillaje y adornos estrafalarios.',
                    'g) Salir del aula sin la autorización del profesor.',
                    'h) Arrojar papeles y desperdicios al piso.',
                    'i) Permanecer en el instituto después de las horas reglamentarias de clase (salvo con presencia docente).',
                    'j) Interrumpir las clases para celebraciones sin la debida autorización de la dirección.',
                    'k) Otras estipuladas en la Ley Fundamental de Educación y sus Reglamentos.'
                ],
                medidasRef: 'Art. 23 — Medidas Reparatorias para Faltas Leves',
                medidas: [
                    '• Exclusión temporal breve del salón para tranquilizarse hasta decidir seguir las normas.',
                    '• Decomiso de aparatos electrónicos innecesarios y entrega al padre, madre o encargado.',
                    '• Restitución material o emocional del daño causado.',
                    '• Comunicación al padre de familia o encargado y diálogo con constancia en el libro de incidencias.',
                    '• Firma de Acta de Compromiso y seguimiento al convenio establecido.'
                ]
            },
            art21: {
                ref: 'Art. 21',
                titulo: 'Faltas Graves (y Medidas Reparatorias Art. 24)',
                categoria: 'conducta',
                texto: 'Comportamientos que atentan contra la integridad, el bien común o la labor educativa (Art. 19-B y Art. 21):',
                incisos: [
                    'a) Hacer uso en clase, asambleas o actos cívicos de aparatos electrónicos.',
                    'b) Uso de modas extravagantes que agravien la modestia y pulcritud de su uniforme.',
                    'c) Insinuar a compañeros, compañeras y docentes formas directas de acoso sexual.',
                    'd) Emplear lenguaje oral y escrito como medio ofensivo.',
                    'e) Causar daños de cualquier tipo al edificio, equipo, mobiliario, enseres y otros.',
                    'f) Interrumpir el desarrollo de la labor educativa dentro del aula de clase.',
                    'g) Irrespetar a los miembros de la comunidad educativa.',
                    'h) Negarse a asistir puntualmente a todas las actividades programadas dentro y fuera del instituto.',
                    'i) La reincidencia en la comisión de faltas leves.',
                    'j) Salir del establecimiento durante el desarrollo de las actividades educativas sin autorización.'
                ],
                medidasRef: 'Art. 24 — Medidas Reparatorias para Faltas Graves',
                medidas: [
                    '• Tratamiento especial de orientación y creación de expediente.',
                    '• Remitir el expediente al padre, madre o encargado para seguimiento.',
                    '• Responsabilidad de padres/encargados por daños físicos o materiales comprobados.',
                    '• Servicio comunitario o servicio pedagógico supervisado por docentes.',
                    '• Registro obligatorio de toda medida en el libro de incidencias.'
                ]
            },
            art22: {
                ref: 'Art. 22',
                titulo: 'Faltas Muy Graves (y Medidas Reparatorias Art. 25)',
                categoria: 'conducta',
                texto: 'Conductas que atentan gravemente contra la integridad física, psicológica o sexual, violencia reiterada o delitos (Art. 19-C y Art. 22):',
                incisos: [
                    'a) Interrumpir el desarrollo de la labor educativa impidiendo la entrada de docentes y educandos al centro educativo.',
                    'b) Portación de armas.',
                    'c) Agresión con armas de fuego, punzantes u otro tipo que haya traído como consecuencia lesiones graves (solicitar apoyo de instancias legales inmediatas).',
                    'd) Lesiones, robos, hurtos, amenazas, porte y tenencia de armas, tráfico de drogas, extorsión, abuso o explotación sexual, maltrato y agresiones verbales, físicas y psicológicas.'
                ],
                medidasRef: 'Art. 25 — Medidas Reparatorias para Faltas Muy Graves',
                medidas: [
                    '• Solicitar por escrito la presencia de padre, madre o encargado y dialogar bajo el interés superior del niño.',
                    '• Actividades de aseo, ornato y mejoras físicas del centro educativo.',
                    '• Terapias con expertos y acompañamiento en el diálogo.',
                    '• Remitir el caso debidamente documentado a: Fiscalía de la Niñez, Juzgado de Letras de la Niñez, DPI, DINAF, Policía Nacional Preventiva, Derechos Humanos o Emergencia 911.',
                    '• Registro obligatorio en el libro de incidencias de la institución.'
                ]
            },
            art26: {
                ref: 'Art. 26 y 27',
                titulo: 'Debido Proceso y Características de las Medidas Reparatorias',
                categoria: 'conducta',
                texto: 'Principios legales obligatorios al aplicar cualquier medida disciplinaria:',
                incisos: [
                    '• Derecho a ser escuchado, presunción de inocencia y consideración del contexto y edad del educando (Art. 26).',
                    '• Debe prevalecer siempre el interés superior del niño y privilegiarse su derecho a la educación (Art. 27 num. 2).',
                    '• Las medidas deben ser formativas, reparadoras y coherentes con la falta cometida (Art. 27 num. 3).',
                    '• Prohibido exponer a los menores a burlas, ridiculizaciones o restar tiempo de clases establecidas; se recomienda ejecutar medidas los días sábados (Art. 27 num. 4).'
                ]
            }
        },

        openModal(artKey = 'art15') {
            const key = this.articulos[artKey] ? artKey : 'art15';
            const art = this.articulos[key];
            const tabs = [
                { k: 'art15', l: 'Art. 15 Asistencia' },
                { k: 'art36', l: 'Art. 36 Padres (3 días)' },
                { k: 'art17', l: 'Art. 17 Calendario' },
                { k: 'art20', l: 'Art. 20 Leves' },
                { k: 'art21', l: 'Art. 21 Graves' },
                { k: 'art22', l: 'Art. 22 Muy Graves' },
                { k: 'art26', l: 'Art. 26-27 Proceso' }
            ];
            const tabsHtml = `<div style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:12px;">
                ${tabs.map(t => `<button type="button" onclick="Normativa0766.openModal('${t.k}')" style="padding:5px 9px; border-radius:8px; border:1px solid ${t.k === key ? '#0b4fa3' : '#cbd5e1'}; background:${t.k === key ? '#0b4fa3' : '#f8fafc'}; color:${t.k === key ? '#ffffff' : '#334155'}; font-size:11px; font-weight:700; cursor:pointer;">${t.l}</button>`).join('')}
            </div>`;

            const body = `
                <div style="display:flex; flex-direction:column; gap:10px; font-family:'Outfit','Inter',system-ui,sans-serif;">
                    <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:11px; padding:9px 12px;">
                        <div style="font-size:11.5px; font-weight:800; color:#0b4fa3;">${this.codigo}</div>
                        <div style="font-size:10.5px; color:#334155; font-weight:600; margin-top:2px;">${this.gaceta}</div>
                    </div>
                    ${tabsHtml}
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px; max-height:340px; overflow-y:auto;">
                        <div style="font-size:14px; font-weight:800; color:#0f172a; margin-bottom:4px;">${art.ref} · ${art.titulo}</div>
                        <div style="font-size:12px; color:#475569; margin-bottom:10px; line-height:1.45;">${art.texto}</div>
                        <div style="display:flex; flex-direction:column; gap:6px;">
                            ${art.incisos.map(inc => `<div style="font-size:12px; color:#1e293b; background:#f8fafc; border-left:3px solid #0b4fa3; padding:6px 10px; border-radius:6px; line-height:1.4;">${inc}</div>`).join('')}
                        </div>
                        ${art.medidas ? `
                        <div style="margin-top:12px; padding-top:10px; border-top:1px dashed #cbd5e1;">
                            <div style="font-size:12.5px; font-weight:800; color:#065f46; margin-bottom:6px;">${art.medidasRef}</div>
                            <div style="display:flex; flex-direction:column; gap:5px;">
                                ${art.medidas.map(m => `<div style="font-size:11.8px; color:#064e3b; background:#ecfdf5; padding:6px 10px; border-radius:6px; line-height:1.4;">${m}</div>`).join('')}
                            </div>
                        </div>` : ''}
                    </div>
                </div>
            `;
            const footer = `<button type="button" class="btn btn-primary" onclick="UI.closeModal()" style="width:100%; height:40px; border-radius:10px; font-weight:700; font-size:13px;">Entendido</button>`;
            if (typeof UI !== 'undefined' && UI.modal) {
                UI.modal('Respaldo Legal SEDUC Honduras', body, footer, { dialog: true, maxWidth: '520px', bodyPadding: '14px' });
                if (window.lucide) window.lucide.createIcons();
            }
        }
    };
    root.Normativa0766 = Normativa0766;
}(typeof self !== 'undefined' ? self : this));
