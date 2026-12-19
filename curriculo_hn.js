/**
 * curriculo_hn.js — Base Curricular Oficial SEDUC Honduras (DCNB, Estándares, Programaciones, Pruebas Formativas y Libros)
 * Ligero y estructurado para alimentar Planificación, Jornalización y Plan Pizarra sin relleno genérico.
 */
(function () {
    window.CurriculoHN = {
        EJES_TRANSVERSALES: [
            { id: 'Identidad', nombre: 'Identidad', desc: 'Valoración de la cultura, comunidad, símbolos y raíces hondureñas.' },
            { id: 'Trabajo', nombre: 'Trabajo', desc: 'Esfuerzo, responsabilidad, emprendimiento y servicio comunitario.' },
            { id: 'Democracia Participativa', nombre: 'Democracia Participativa', desc: 'Respeto, diálogo, derechos, deberes y convivencia ciudadana.' }
        ],
        NIVELES_APROVECHAMIENTO: [
            { id: 'Inicial', label: 'Inicial (0–59%)', desc: 'Requiere acompañamiento directo y reforzamiento guiado.' },
            { id: 'Básico', label: 'Básico (60–79%)', desc: 'Alcanza los elementos esenciales con apoyo puntual.' },
            { id: 'Avanzado', label: 'Avanzado (80–90%)', desc: 'Domina el estándar y aplica lo aprendido de forma autónoma.' },
            { id: 'Excelente', label: 'Excelente (91–100%)', desc: 'Transfiere, argumenta y crea soluciones originales.' }
        ],
        COMPETENCIAS_DCNB: [
            'Resolución de problemas',
            'Razonamiento lógico',
            'Comunicación oral y escrita',
            'Pensamiento crítico',
            'Trabajo colaborativo',
            'Creatividad',
            'Comunicación matemática',
            'Indagación científica'
        ],
        ASIGNATURAS: [
            'Español',
            'Matemáticas',
            'Ciencias Naturales',
            'Ciencias Sociales',
            'Educación Cívica',
            'Educación Artística',
            'Educación Física',
            'Inglés',
            'Tecnología'
        ],
        // Índice oficial estructurado por asignatura (estándares reales SEDUC, bloques, libros de texto y pruebas formativas)
        CATALOGO: {
            'Español': [
                {
                    ciclos: ['1°', '2°', '3°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Lengua Oral y Lectura Inicial',
                    estandar: 'E1-L1: Demuestran comprensión de textos narrativos breves identificando personajes, lugares y secuencia de hechos.',
                    expectativa: 'Escuchan, comprenden y relatan cuentos breves y relatos de su comunidad respetando el orden lógico.',
                    tema: 'Comprensión de cuentos breves y secuencia narrativa',
                    libro: 'Libro de Actividades de Español SEDUC (1.º Ciclo)',
                    unidad: 'Unidad 1, Lección 2',
                    paginas: 'Págs. 14–19',
                    pruebaFormativa: 'Prueba Formativa de Español — Febrero/Marzo (Comprensión lectora)',
                    eje: 'Identidad'
                },
                {
                    ciclos: ['4°', '5°', '6°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Lectura',
                    estandar: 'E2-L2: Identifican ideas principales y secundarias en textos narrativos e informativos propios de su nivel.',
                    expectativa: 'Analizan la estructura de textos narrativos e informativos diferenciando idea principal y detalles de apoyo.',
                    tema: 'Ideas principales y secundarias en textos escolares',
                    libro: 'Libro de Lectura Español SEDUC (II Ciclo)',
                    unidad: 'Unidad 1, Lección 3',
                    paginas: 'Págs. 22–29',
                    pruebaFormativa: 'Prueba Formativa de Español — Marzo (Comprensión de textos)',
                    eje: 'Democracia Participativa'
                },
                {
                    ciclos: ['4°', '5°', '6°'],
                    parcial: 'Parcial 2',
                    mes: 'Abril - Mayo',
                    bloque: 'Escritura',
                    estandar: 'E2-E1: Planifican, redactan y revisan textos narrativos y descriptivos aplicando normas básicas de ortografía y puntuación.',
                    expectativa: 'Producen textos descriptivos y narrativos cortos siguiendo las etapas de planificación, borrador y revisión.',
                    tema: 'Producción de textos descriptivos y uso del punto y la coma',
                    libro: 'Libro de Español SEDUC (II Ciclo)',
                    unidad: 'Unidad 2, Lección 1',
                    paginas: 'Págs. 46–53',
                    pruebaFormativa: 'Prueba Formativa de Español — Mayo (Producción escrita)',
                    eje: 'Trabajo'
                },
                {
                    ciclos: ['7°', '8°', '9°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Lectura',
                    estandar: 'E3-L1: Analizan textos literarios (cuento, fábula y leyenda hondureña) identificando estructura, personajes, ambiente y trama.',
                    expectativa: 'Leen y analizan cuentos breves distinguiendo inicio, nudo, desenlace, personajes y ambiente, valorando la tradición oral local.',
                    tema: 'El Cuento: elementos y estructura narrativa',
                    libro: 'Libro del Estudiante Español SEDUC (III Ciclo)',
                    unidad: 'Unidad 1, Lección 2',
                    paginas: 'Págs. 18–25',
                    pruebaFormativa: 'Prueba Formativa de Español — Marzo (Análisis literario)',
                    eje: 'Identidad'
                },
                {
                    ciclos: ['7°', '8°', '9°'],
                    parcial: 'Parcial 2',
                    mes: 'Abril - Mayo',
                    bloque: 'Escritura',
                    estandar: 'E3-E2: Redactan textos expositivos y fichas bibliográficas y de trabajo respetando coherencia, cohesión y citas de fuentes.',
                    expectativa: 'Elaboran fichas bibliográficas y de trabajo (resumen, cita textual y paráfrasis) para respaldar investigaciones escolares.',
                    tema: 'Técnicas de estudio: ficha bibliográfica y ficha de trabajo',
                    libro: 'Libro del Estudiante Español SEDUC (III Ciclo)',
                    unidad: 'Unidad 2, Lección 4',
                    paginas: 'Págs. 62–69',
                    pruebaFormativa: 'Prueba Formativa de Español — Mayo (Textos informativos)',
                    eje: 'Trabajo'
                }
            ],
            'Matemáticas': [
                {
                    ciclos: ['1°', '2°', '3°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Números y Operaciones',
                    estandar: 'M1-NO1: Resuelven problemas cotidianos aplicando la adición y sustracción de números naturales con y sin reagrupación.',
                    expectativa: 'Aplican el concepto de suma y resta en situaciones de compra, conteo y distribución del entorno escolar.',
                    tema: 'Adición y sustracción de números naturales en problemas cotidianos',
                    libro: 'Cuaderno de Trabajo Matemáticas SEDUC / Prometam (I Ciclo)',
                    unidad: 'Unidad 2, Lección 1',
                    paginas: 'Págs. 24–31',
                    pruebaFormativa: 'Prueba Formativa de Matemáticas — Marzo (Operaciones básicas)',
                    eje: 'Trabajo'
                },
                {
                    ciclos: ['4°', '5°', '6°'],
                    parcial: 'Parcial 2',
                    mes: 'Abril - Mayo',
                    bloque: 'Números y Operaciones',
                    estandar: 'M2-NO3: Resuelven problemas de la vida diaria aplicando la adición y sustracción de fracciones con igual y distinto denominador.',
                    expectativa: 'Representan, comparan y operan fracciones propias e impropias mediante modelos concretos y gráficos.',
                    tema: 'Suma y resta de fracciones',
                    libro: 'Cuaderno de Trabajo Matemáticas SEDUC / Prometam (II Ciclo)',
                    unidad: 'Unidad 4, Lección 2',
                    paginas: 'Págs. 58–65',
                    pruebaFormativa: 'Prueba Formativa de Matemáticas — Mayo (Fracciones)',
                    eje: 'Trabajo'
                },
                {
                    ciclos: ['7°', '8°', '9°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Números y Operaciones',
                    estandar: 'M3-NO1: Operan con números positivos y negativos (enteros y racionales) aplicándolos en situaciones reales de temperatura, altitud y finanzas.',
                    expectativa: 'Representan números enteros en la recta numérica y resuelven operaciones combinadas aplicando la ley de signos.',
                    tema: 'Números positivos y negativos: adición y sustracción en la recta numérica',
                    libro: 'Libro del Estudiante Matemáticas SEDUC (III Ciclo)',
                    unidad: 'Unidad 1, Lección 2',
                    paginas: 'Págs. 12–21',
                    pruebaFormativa: 'Prueba Formativa de Matemáticas — Marzo (Números enteros)',
                    eje: 'Trabajo'
                },
                {
                    ciclos: ['7°', '8°', '9°'],
                    parcial: 'Parcial 2',
                    mes: 'Abril - Mayo',
                    bloque: 'Álgebra',
                    estandar: 'M3-AL1: Resuelven ecuaciones lineales de primer grado en una variable y modelan problemas cotidianos.',
                    expectativa: 'Traducen enunciados verbales a expresiones algebraicas y resuelven ecuaciones lineales comprobando su solución.',
                    tema: 'Ecuaciones lineales en una variable',
                    libro: 'Libro del Estudiante Matemáticas SEDUC (III Ciclo)',
                    unidad: 'Unidad 3, Lección 1',
                    paginas: 'Págs. 74–83',
                    pruebaFormativa: 'Prueba Formativa de Matemáticas — Mayo (Álgebra inicial)',
                    eje: 'Trabajo'
                }
            ],
            'Ciencias Naturales': [
                {
                    ciclos: ['1°', '2°', '3°', '4°', '5°', '6°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Los Seres Vivos en su Ambiente',
                    estandar: 'CN-SV1: Identifican la estructura básica de la célula animal y vegetal y su función en los seres vivos de su entorno.',
                    expectativa: 'Comparan las partes fundamentales de la célula vegetal y animal mediante modelos gráficos y material reciclado.',
                    tema: 'La célula vegetal y animal: estructura y funciones',
                    libro: 'Libro del Estudiante Ciencias Naturales SEDUC',
                    unidad: 'Unidad 1, Lección 3',
                    paginas: 'Págs. 20–27',
                    pruebaFormativa: 'Evaluación Formativa de Ciencias Naturales — Parcial 1',
                    eje: 'Identidad'
                },
                {
                    ciclos: ['7°', '8°', '9°'],
                    parcial: 'Parcial 2',
                    mes: 'Abril - Mayo',
                    bloque: 'La Tierra y el Universo',
                    estandar: 'CN3-TU2: Analizan el impacto de los ecosistemas hondureños y proponen acciones sostenibles para conservar el agua y el suelo.',
                    expectativa: 'Explican la interdependencia en los ecosistemas locales y diseñan propuestas comunitarias de conservación ambiental.',
                    tema: 'Ecosistemas de Honduras y conservación del agua',
                    libro: 'Libro del Estudiante Ciencias Naturales SEDUC (III Ciclo)',
                    unidad: 'Unidad 2, Lección 2',
                    paginas: 'Págs. 48–55',
                    pruebaFormativa: 'Evaluación Formativa de Ciencias Naturales — Parcial 2',
                    eje: 'Democracia Participativa'
                }
            ],
            'Ciencias Sociales': [
                {
                    ciclos: ['4°', '5°', '6°', '7°', '8°', '9°'],
                    parcial: 'Parcial 1',
                    mes: 'Febrero - Marzo',
                    bloque: 'Las Sociedades y los Espacios Geográficos',
                    estandar: 'CS-EG1: Ubican y analizan la división política, relieve e hidrografía de Honduras relacionándolos con las actividades económicas.',
                    expectativa: 'Interpretan mapas de Honduras identificando departamentos, cabeceras y recursos naturales de su región.',
                    tema: 'Geografía de Honduras: división política y recursos naturales',
                    libro: 'Libro del Estudiante Ciencias Sociales SEDUC',
                    unidad: 'Unidad 1, Lección 2',
                    paginas: 'Págs. 16–24',
                    pruebaFormativa: 'Evaluación Formativa de Ciencias Sociales — Parcial 1',
                    eje: 'Identidad'
                }
            ]
        },

        findStandards: function (asignatura, gradoStr, parcial) {
            const list = this.CATALOGO[asignatura] || [];
            const gMatch = String(gradoStr || '').match(/\d+/);
            const gKey = gMatch ? (gMatch[0] + '°') : null;
            const filtered = list.filter(item => {
                const okGrado = !gKey || !item.ciclos || item.ciclos.includes(gKey);
                const okParcial = !parcial || parcial === 'Todos' || item.parcial === parcial;
                return okGrado && okParcial;
            });
            return filtered.length ? filtered : list;
        }
    };
})();
