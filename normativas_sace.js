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
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px;">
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

    // Biblioteca Legal Oficial de Honduras (Textos literales, diseño plano editorial sin tarjetas anidadas)
    const BibliotecaLegalHN = {
        asistencia: [
            {
                ley: 'Constitución de la República de Honduras',
                articulos: [
                    {
                        ref: 'Artículo 151',
                        texto: 'La educación es función esencial del Estado para la conservación, el fomento y difusión de la cultura, la cual deberá proyectar sus beneficios a la sociedad sin discriminación de ninguna naturaleza. La educación nacional será laica y se fundamentará en los principios esenciales de la democracia, inculcará y fomentará en los educandos profundos sentimientos hondureñistas y deberá vincularse directamente con el proceso de desarrollo económico y social del país.'
                    },
                    {
                        ref: 'Artículo 152',
                        texto: 'Los padres tendrán derecho preferente a escoger el tipo de educación que habrán de darle a sus hijos.'
                    },
                    {
                        ref: 'Artículo 171',
                        texto: 'La educación impartida oficialmente será gratuita y la básica será además, obligatoria y totalmente costeada por el Estado. El Estado establecerá los mecanismos de compulsión para hacer efectiva esta disposición.'
                    }
                ]
            },
            {
                ley: 'Ley Fundamental de Educación (Decreto No. 262-2011)',
                articulos: [
                    {
                        ref: 'Artículo 10',
                        texto: 'Es obligación de los padres, madres o tutores, hacer que sus hijos, hijas o pupilos en edad escolar cursen, al menos un (1) año de educación pre-básica, la educación básica y la educación media. Los Consejos de Desarrollo Educativo serán los organismos encargados de vigilar que los padres de familia o tutores de los niños(as) cumplan con la obligatoriedad de enviarlos a los centros educativos correspondientes. El incumplimiento a lo dispuesto en este Artículo, será sancionado con arreglo al Reglamento General de la presente Ley.'
                    }
                ]
            },
            {
                ley: 'Código de la Niñez y la Adolescencia (Decreto No. 73-96)',
                articulos: [
                    {
                        ref: 'Artículo 35',
                        texto: 'Los niños tienen derecho a la educación, la cual será organizada por el Estado como un proceso integral y coordinado en sus diversos niveles. La educación, en todos sus niveles, tenderá al logro del desarrollo de la persona humana y a prepararla para el ejercicio pleno y responsable de sus derechos y deberes. Se impartirá de manera que asegure la igualdad de oportunidades para acceder y permanecer en el sistema educativo.'
                    },
                    {
                        ref: 'Artículo 38',
                        texto: 'El padre y la madre, así como los representantes legales de los niños y sus maestros, son responsables de su educación.'
                    },
                    {
                        ref: 'Artículo 39',
                        texto: 'Las autoridades escolares, los padres o representantes legales de los niños y los maestros velarán porque el ambiente y tratamiento escolar constituyan un incentivo para evitar la deserción, la repitencia y el ausentismo. La Secretaría de Estado en el Despacho de Educación Pública adoptará las medidas que sean necesarias para que se cumpla el principio de la educación obligatoria.'
                    }
                ]
            },
            {
                ley: 'Estatuto del Docente Hondureño (Decreto No. 136-97)',
                articulos: [
                    {
                        ref: 'Artículo 9 — Obligaciones del personal docente',
                        texto: 'Son obligaciones del personal regulado por el presente Estatuto:',
                        incisos: [
                            '1) Cumplir y hacer cumplir la Constitución de la República, las leyes y reglamentos que rigen el Sistema Educativo Nacional y otras leyes relacionadas con el servicio;',
                            '2) Prestar con calidad y eficiencia los servicios educativos bajo su responsabilidad;',
                            '4) Cumplir las instrucciones de sus superiores jerárquicos, relativas al desempeño de su puesto;',
                            '6) Cumplir el tiempo efectivo de trabajo establecido para el año lectivo y dedicar la totalidad del mismo a las funciones propias del puesto;',
                            '7) Conservar y utilizar correctamente los documentos y bienes de la institución donde presta sus servicios y que estén directamente bajo su responsabilidad;',
                            '13) Realizar las labores directa y personalmente y con alto grado de responsabilidad.'
                        ]
                    }
                ]
            },
            {
                ley: 'Reglamento General del Estatuto del Docente Hondureño',
                articulos: [
                    {
                        ref: 'Artículo 135 — Faltas leves del personal docente',
                        texto: 'Son faltas leves:',
                        incisos: [
                            '1. Ausentarse de su lugar de trabajo en horas hábiles sin el permiso correspondiente;',
                            '2. Demorar intencionalmente el cumplimiento de las órdenes que emanen de una autoridad superior;',
                            '3. La falta de pulcritud en su persona y vestirse en forma incorrecta;',
                            '4. Presentarse con visible retraso al cumplimiento de sus obligaciones;',
                            '5. Entretenerse, en horas hábiles, en tertulias que entorpezcan la labor;',
                            '6. La falta de cuidado en el inmueble, los materiales y equipos asignados al centro educativo;',
                            '7. Cometer errores premeditados en el desempeño de su trabajo que perjudiquen el prestigio profesional y/o institucional;',
                            '8. Las demás que establezca el reglamento interno de cada centro educativo.'
                        ]
                    }
                ]
            },
            {
                ley: 'Reglamento Interno para la Convivencia Escolar (Acuerdo Ministerial No. 0766-SE-2019 · La Gaceta No. 35,016)',
                articulos: [
                    {
                        ref: 'Artículo 15 — Deberes de los educandos',
                        texto: 'Son deberes de los educandos:',
                        incisos: [
                            'b) Asistir con puntualidad a sus clases diariamente y durante toda la jornada educativa;',
                            'c) Permanecer en el salón de clases durante la jornada educativa.'
                        ]
                    },
                    {
                        ref: 'Artículo 17 — Calendario escolar',
                        texto: 'Se establece la obligatoriedad de la asistencia y permanencia en los centros educativos de acuerdo al calendario escolar establecido por la Secretaría de Estado en el Despacho de Educación.'
                    },
                    {
                        ref: 'Artículo 36 — Responsabilidades de madres, padres o tutores',
                        texto: 'Son responsabilidades de los padres, madres, tutores o encargados:',
                        incisos: [
                            '1. Garantizar la asistencia y puntualidad de sus hijos, hijas o pupilos; en caso de inasistencia, presentar comprobante médico o justificante por fuerza mayor a más tardar dentro de los tres (3) días posteriores a la falta;',
                            '2. Presentarse al centro educativo cuando sean citados por el docente guía, orientación o dirección para el seguimiento académico, de asistencia o disciplinario.'
                        ]
                    }
                ]
            },
            {
                ley: 'Reglamento para el Archivo Institucional por Nomenclatura (Acuerdo Ministerial No. 0583-SE-2018)',
                articulos: [
                    {
                        ref: 'Artículo 17 — Estructura de nomenclatura del archivo escolar',
                        texto: 'Establece la estructura obligatoria de nomenclatura para el control y archivo oficial de la documentación escolar de los centros educativos públicos y privados, integrada sucesivamente por: Serie Documental (incluidos libros de asistencia, matrícula, actas y conducta), número correlativo, código SACE del centro educativo, año actual, unidades dependientes y jornada de trabajo.'
                    }
                ]
            }
        ],

        render(moduleKey = 'asistencia', detectedLevel = 'basica') {
            const isConducta = moduleKey === 'conducta';

            let sections = [];
            if (isConducta) {
                const n = Normativa0766.articulos;
                sections = [
                    {
                        ley: 'Reglamento Interno para la Convivencia Escolar (Acuerdo Ministerial No. 0766-SE-2019 · La Gaceta No. 35,016)',
                        articulos: [
                            { ref: `${n.art15.ref} — ${n.art15.titulo}`, texto: n.art15.texto, incisos: n.art15.incisos },
                            { ref: `${n.art20.ref} — ${n.art20.titulo}`, texto: n.art20.texto, incisos: n.art20.incisos, extraRef: n.art20.medidasRef, extraItems: n.art20.medidas },
                            { ref: `${n.art21.ref} — ${n.art21.titulo}`, texto: n.art21.texto, incisos: n.art21.incisos, extraRef: n.art21.medidasRef, extraItems: n.art21.medidas },
                            { ref: `${n.art22.ref} — ${n.art22.titulo}`, texto: n.art22.texto, incisos: n.art22.incisos, extraRef: n.art22.medidasRef, extraItems: n.art22.medidas },
                            { ref: `${n.art26.ref} — ${n.art26.titulo}`, texto: n.art26.texto, incisos: n.art26.incisos },
                            { ref: `${n.art36.ref} — ${n.art36.titulo}`, texto: n.art36.texto, incisos: n.art36.incisos }
                        ]
                    },
                    this.asistencia[0],
                    this.asistencia[2],
                    this.asistencia[3]
                ];
            } else {
                sections = this.asistencia;
            }

            const levelsHtml = !isConducta ? `
                <div style="border-bottom:1px solid #e2e8f0; padding:14px 16px;">
                    <div style="font-size:13.5px; font-weight:800; color:#0f172a;">Parámetros de Asistencia por Nivel Educativo</div>
                    <div style="font-size:11.5px; color:#64748b; margin-top:2px; margin-bottom:10px;">Normas Generales de Evaluación de los Aprendizajes y protocolo SART (SEDUC Honduras)</div>
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        ${[
                            { id: 'prebasica', name: 'Educación Prebásica', detail: 'Enfoque formativo; sin reprobación por inasistencia. Control diario obligatorio. Alerta temprana SART a las 3 faltas consecutivas o 5 alternas al mes con citatorio familiar.' },
                            { id: 'basica', name: 'Educación Básica (1.º a 9.º grado)', detail: 'Mínimo 200 días lectivos anuales. Mínimo 75% de asistencia efectiva (límite 25% inasistencias injustificadas). Alerta temprana a 3 faltas consecutivas o 5 alternas/mes. Plazo de 3 días para justificar (Art. 36).' },
                            { id: 'media', name: 'Educación Media (10.º a 12.º / Bachillerato)', detail: 'Control estricto por hora clase y asignatura en SACE. Pérdida de derecho a evaluación al superar 25% de inasistencias injustificadas. Alerta temprana a 3 consecutivas o 5 alternas/mes. Prohibido excluir del aula por tardanza.' }
                        ].map(lv => {
                            const active = lv.id === detectedLevel;
                            return `
                            <div style="border-left:3px solid ${active ? '#0b4fa3' : '#cbd5e1'}; padding-left:10px;">
                                <div style="font-size:12.5px; font-weight:800; color:${active ? '#0b4fa3' : '#0f172a'};">${lv.name}${active ? ' · Curso activo' : ''}</div>
                                <div style="font-size:12px; color:#334155; line-height:1.5; margin-top:2px;">${lv.detail}</div>
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            ` : '';

            const lawsHtml = sections.map((sec, sIdx) => `
                <div style="${sIdx < sections.length - 1 ? 'border-bottom:1px solid #e2e8f0;' : ''} padding:14px 16px;">
                    <div style="font-size:13.5px; font-weight:800; color:#0f172a; line-height:1.3;">${sec.ley}</div>
                    <div style="display:flex; flex-direction:column; gap:12px; margin-top:8px;">
                        ${sec.articulos.map(art => `
                            <div>
                                <div style="font-size:12px; font-weight:800; color:#0b4fa3;">${art.ref}</div>
                                <div style="font-size:12.5px; color:#334155; line-height:1.55; margin-top:4px;">${art.texto}</div>
                                ${art.incisos && art.incisos.length ? `
                                    <div style="display:flex; flex-direction:column; gap:4px; margin-top:6px; padding-left:10px; border-left:2px solid #cbd5e1;">
                                        ${art.incisos.map(inc => `<div style="font-size:12px; color:#1e293b; line-height:1.48;">${inc}</div>`).join('')}
                                    </div>
                                ` : ''}
                                ${art.extraItems && art.extraItems.length ? `
                                    <div style="margin-top:8px; padding-left:10px; border-left:2px solid #10b981;">
                                        <div style="font-size:11.5px; font-weight:800; color:#065f46; margin-bottom:3px;">${art.extraRef}</div>
                                        ${art.extraItems.map(m => `<div style="font-size:12px; color:#064e3b; line-height:1.45; margin-top:2px;">${m}</div>`).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('');

            return `
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden;">
                    <div style="padding:12px 16px; border-bottom:1px solid #e2e8f0; background:#f8fafc;">
                        <div style="font-size:14px; font-weight:800; color:#0f172a;">Biblioteca Legal · ${isConducta ? 'Convivencia y Conducta' : 'Asistencia Escolar'}</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">Articulado oficial vigente de la República de Honduras</div>
                    </div>
                    ${levelsHtml}
                    ${lawsHtml}
                </div>
            `;
        }
    };
    root.BibliotecaLegalHN = BibliotecaLegalHN;
}(typeof self !== 'undefined' ? self : this));
