/**
 * DemoCopilot — Explorador Interactivo Completo (28 módulos uno por uno) & Reacciones Holográficas
 * Activo únicamente en modo Demo (?demo=1 / ?tour=landing / #tour=landing)
 * o cuando el usuario inicia el recorrido manualmente desde Tutor 360.
 */
(function (global) {
    'use strict';

    const STEPS = [
        {
            id: 'panel',
            route: 'panel',
            area: 'Inicio',
            badge: '1/28 · Centro de Control',
            title: 'Tu curso activo y tablero inteligente',
            tip: 'Cambia de grado desde el selector superior o toca cualquiera de los módulos. Cada cambio actualiza tus métricas en tiempo real.',
            targetSelector: '.a360-panel-course-chip, #active-course-btn, .sace-portal-grid',
            reactSelector: '.sace-portal-grid, select[onchange*="setParcial"]',
            reactionMsg: '✓ Contexto del curso sincronizado. Avanzamos al núcleo de Personalidad: Asistencia.'
        },
        {
            id: 'asistencia',
            route: 'asistencia',
            area: 'Personalidad',
            badge: '2/28 · Personalidad · Asistencia',
            title: 'Pase de lista diario en segundos',
            tip: 'Marca un estudiante (Presente, Ausente o Excusa) o cambia de semana. Los porcentajes y alertas conectadas se actualizan al instante.',
            targetSelector: '#content button.att-smart-btn, #content select, #content button.btn, #content table',
            reactSelector: '#content .card, #content .stats-row, #content .btn-primary, #content table',
            reactionMsg: '✓ Asistencia registrada al instante. Este dato alimenta Reportes Mensuales y Alertas SART.'
        },
        {
            id: 'conducta',
            route: 'conducta',
            area: 'Personalidad',
            badge: '3/28 · Personalidad · Conducta',
            title: 'Méritos, valores e incidencias SACE',
            tip: 'Registra reconocimientos positivos o incidencias disciplinarias; el sistema calcula la escala oficial de Personalidad automáticamente.',
            targetSelector: '#content button.btn-primary, #content select, #content button.btn',
            reactSelector: '#content table, #content .card, #content .badge',
            reactionMsg: '✓ Registro de conducta guardado. Vinculado con Enlace Familiar y Bitácora.'
        },
        {
            id: 'evaluacion-hn',
            route: 'evaluacion-hn',
            area: 'Evaluación',
            badge: '4/28 · Evaluación · Evaluación HN',
            title: 'Instrumentos y planes de recuperación',
            tip: 'Completa en secuencia: Centro Educativo → Grado → Asignatura → Parcial (I–IV) → Instrumento de evaluación o Plan de recuperación.',
            targetSelector: '#content select.ev-sel, .ev-parcial-circle, .ev-dd-pill',
            reactSelector: '#content select.ev-sel, .ev-parcial-circle, .ev-dd-pill, #content button.btn-primary',
            reactionMsg: '✓ Criterio aplicado. Sigue con el siguiente campo iluminado para armar tu instrumento.'
        },
        {
            id: 'cuadro',
            route: 'cuadro',
            area: 'Evaluación',
            badge: '5/28 · Evaluación · Cuadro Controlador',
            title: 'Notas, dimensiones y meta de 280 pts',
            tip: 'Filtra por parcial o registra una calificación en el cuadro. Observa los subtotales, nota reportable y nivel SEDUC calculados en vivo.',
            targetSelector: '#content button.btn-primary, #content select, #content input[type="number"], #content table',
            reactSelector: '#content table, #content .card, #content .cuadro-summary',
            reactionMsg: '✓ Ponderación y nivel E·A·B·I recalculados en vivo sin fórmulas rotas.'
        },
        {
            id: 'evaluacion',
            route: 'evaluacion',
            area: 'Evaluación',
            badge: '6/28 · Evaluación · Dimensiones',
            title: 'Actividades por dimensión acumulativa',
            tip: 'Organiza actividades de Aula, Extra-Aula, Valores, Expresiones Artísticas y Examen respetando el 100% del parcial.',
            targetSelector: '#content button.btn-primary, #content select, #content .card',
            reactSelector: '#content .card, #content table, #content button',
            reactionMsg: '✓ Dimensiones evaluativas actualizadas y listas para el Cuadro Controlador.'
        },
        {
            id: 'cuadro1',
            route: 'cuadro1',
            area: 'Evaluación',
            badge: '7/28 · Evaluación · Cuadro #1',
            title: 'Consolidado oficial de calificaciones',
            tip: 'Revisa los promedios, aprobados, reprobados y el consolidado oficial del curso listo para entregar o exportar.',
            targetSelector: '#content select, #content button.btn, #content table',
            reactSelector: '#content table, #content .card',
            reactionMsg: '✓ Cuadro #1 actualizado con las calificaciones reales de tu parcial.'
        },
        {
            id: 'sace',
            route: 'sace',
            area: 'Evaluación',
            badge: '8/28 · Evaluación · Módulo SACE',
            title: 'Recuperación anual y tope oficial 70%',
            tip: 'Identifica estudiantes bajo 280 puntos anuales y aplica la fórmula oficial 40% acumulativos + 60% examen.',
            targetSelector: '#content select, #content input, #content button.btn',
            reactSelector: '#content table, #content .card',
            reactionMsg: '✓ Cierre SACE y regla del tope 70% aplicados automáticamente.'
        },
        {
            id: 'pruebas-formativas',
            route: 'pruebas-formativas',
            area: 'Evaluación',
            badge: '9/28 · Evaluación · Pruebas Formativas',
            title: 'Tabulación mensual de niveles de logro',
            tip: 'Registra y analiza el avance mensual en las Pruebas Formativas oficiales de la Secretaría de Educación.',
            targetSelector: '#content select, #content button.btn, #content input',
            reactSelector: '#content table, #content .card',
            reactionMsg: '✓ Resultados mensuales tabulados en tu resumen estadístico.'
        },
        {
            id: 'pruebas-diagnosticas',
            route: 'pruebas-diagnosticas',
            area: 'Evaluación',
            badge: '10/28 · Evaluación · Diagnósticas',
            title: 'Evaluación diagnóstica de inicio de año',
            tip: 'Documenta competencias iniciales por estudiante para planificar nivelación y reforzamiento desde la primera semana.',
            targetSelector: '#content select, #content button.btn, #content input',
            reactSelector: '#content table, #content .card',
            reactionMsg: '✓ Diagnóstico registrado y disponible para planes remediales.'
        },
        {
            id: 'agenda',
            route: 'agenda',
            area: 'Gestión de Clase',
            badge: '11/28 · Gestión de Clase · Agenda Escolar',
            title: 'Recordatorios, entregas y eventos',
            tip: 'Agrega compromisos escolares o evaluaciones próximas; Tutor 360 te los recordará automáticamente al iniciar la app.',
            targetSelector: '#content button.btn-primary, #content input, #content select',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Evento agendado y conectado a tus alertas de inicio.'
        },
        {
            id: 'equipos-trabajo',
            route: 'equipos-trabajo',
            area: 'Gestión de Clase',
            badge: '12/28 · Gestión de Clase · Equipos de Trabajo',
            title: 'Grupos colaborativos y plano del aula',
            tip: 'Organiza equipos de trabajo equilibrados, asigna roles o acomoda el salón de forma visual.',
            targetSelector: '#content button.btn-primary, #content select, #content button.btn',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Equipos y roles actualizados con tu matrícula activa.'
        },
        {
            id: 'horario-aseo',
            route: 'horario-aseo',
            area: 'Gestión de Clase',
            badge: '13/28 · Gestión de Clase · Rol de Aseo',
            title: 'Turnos rotativos automáticos de limpieza',
            tip: 'Genera turnos equitativos diarios o semanales entre tus estudiantes y descárgalos para pegarlos en el aula.',
            targetSelector: '#content button.btn-primary, #content select, #content button.btn',
            reactSelector: '#content .card, #content table',
            reactionMsg: '✓ Rol de aseo rotativo generado e imprimible en un clic.'
        },
        {
            id: 'organizacion-grado',
            route: 'organizacion-grado',
            area: 'Gestión de Clase',
            badge: '14/28 · Gestión de Clase · Organización de Grado',
            title: 'Directiva estudiantil y padres de familia',
            tip: 'Registra cargos, comités y responsables de grado para mantener tus actas y organización escolar al día.',
            targetSelector: '#content button.btn-primary, #content input, #content select',
            reactSelector: '#content .card, #content table',
            reactionMsg: '✓ Directiva escolar guardada en el expediente del grado.'
        },
        {
            id: 'libreria-todas',
            route: 'libreria-todas',
            area: 'Gestión de Clase',
            badge: '15/28 · Gestión de Clase · Librería Digital',
            title: 'Recursos curriculares organizados offline',
            tip: 'Explora libros, estándares y documentos de apoyo clasificados para consultar sin depender de conexión.',
            targetSelector: '#content input, #content button, #content select',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Recurso localizado y listo para lectura o planificación.'
        },
        {
            id: 'pizarra',
            route: 'pizarra',
            area: 'Gestión de Clase',
            badge: '16/28 · Gestión de Clase · Pizarra Digital',
            title: 'Proyección interactiva paso a paso en clase',
            tip: 'Desliza entre tarjetas de Inicio, Desarrollo y Cierre o activa el lienzo interactivo para escribir durante tu clase.',
            targetSelector: '#content button, #content select, #content canvas',
            reactSelector: '#content .card, #content canvas, #content button',
            reactionMsg: '✓ Pizarra interactiva reactiva lista para usar frente al grupo.'
        },
        {
            id: 'jornalizacion-hn',
            route: 'jornalizacion-hn',
            area: 'Gestión de Clase',
            badge: '17/28 · Gestión de Clase · Jornalización HN',
            title: 'Temporalidad curricular y ponderación 100%',
            tip: 'Configura en orden: Centro Educativo → Grado → Asignatura → Parcial y H/C semanales → Fecha y días lectivos.',
            targetSelector: '#content select.jn-sel, #content input.jn-inp',
            reactSelector: '#content select.jn-sel, #content input.jn-inp, #content button.jn-btn-p',
            reactionMsg: '✓ Parámetro actualizado. Continúa con el siguiente campo iluminado para completar las semanas.'
        },
        {
            id: 'planificacion-hn',
            route: 'planificacion-hn',
            area: 'Gestión de Clase',
            badge: '18/28 · Gestión de Clase · Planificación HN',
            title: 'Planes de clases diarios y semanales DCNB',
            tip: 'Elige Plan Diario o Semanal, completa Centro, Grado, Parcial y Docente, y pulsa Continuar → para elegir el tema.',
            targetSelector: '.pl-mode-card, #content select.pl-sel, #content input.pl-inp, .pl-btn-p',
            reactSelector: '#content select.pl-sel, #content input.pl-inp, .pl-btn-p',
            reactionMsg: '✓ Paso conectado al currículo nacional. Ya puedes elegir el tema y generar el plan editable.'
        },
        {
            id: 'enlace-familiar',
            route: 'enlace-familiar',
            area: 'Gestión de Clase',
            badge: '19/28 · Gestión de Clase · Enlace Familiar',
            title: 'Citaciones y comunicados profesionales',
            tip: 'Selecciona un estudiante y tipo de comunicado para generar citaciones listas para imprimir o enviar por WhatsApp.',
            targetSelector: '#content select, #content input, #content button.btn-primary',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Comunicado preparado con los datos reales del estudiante y centro.'
        },
        {
            id: 'cursos',
            route: 'cursos',
            area: 'Cursos y Matrícula',
            badge: '20/28 · Cursos y Matrícula · Mis Cursos',
            title: 'Centros educativos, grados y secciones',
            tip: 'Crea, activa o cambia entre tus distintos centros y cursos; todo el resto del sistema se adapta al curso elegido.',
            targetSelector: '#content button.btn-primary, #content .course-card, #content select',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Curso gestionado. Puedes cambiar de sección o centro en un toque.'
        },
        {
            id: 'estudiantes',
            route: 'estudiantes',
            area: 'Cursos y Matrícula',
            badge: '21/28 · Cursos y Matrícula · Matrícula',
            title: 'Control de matrícula e importación masiva',
            tip: 'Agrega estudiantes manualmente o importa nóminas completas desde Excel para poblar listas, cuadros y reportes.',
            targetSelector: '#content button.btn-primary, #content input, #content select',
            reactSelector: '#content table, #content .card',
            reactionMsg: '✓ Listado estudiantil actualizado para todos los módulos.'
        },
        {
            id: 'horario',
            route: 'horario',
            area: 'Cursos y Matrícula',
            badge: '22/28 · Cursos y Matrícula · Horario',
            title: 'Jornada semanal sincronizada',
            tip: 'Define tus bloques de clase por día y hora; Tutor 360 y Jornalización detectan tus clases activas automáticamente.',
            targetSelector: '#content button.btn-primary, #content select, #content button.btn',
            reactSelector: '#content .card, #content table',
            reactionMsg: '✓ Horario lectivo sincronizado con tus recordatorios inteligentes.'
        },
        {
            id: 'reportes',
            route: 'reportes',
            area: 'Reportes',
            badge: '23/28 · Reportes Oficiales (14 formatos)',
            title: 'Documentación oficial lista para imprimir',
            tip: 'Elige entre Asistencia, Cuadro #1, Matrícula por Edades, Actas o Condensados y descarga en PDF, Word o Excel.',
            targetSelector: '#content select, #content button.btn, #content .report-card',
            reactSelector: '#content iframe, #content .report-preview, #content .card',
            reactionMsg: '✓ Formato oficial actualizado y listo para descargar o compartir.'
        },
        {
            id: 'sart',
            route: 'sart',
            area: 'Alertas SART',
            badge: '24/28 · Alertas SART',
            title: 'Monitoreo preventivo de riesgo estudiantil',
            tip: 'Cambia el filtro anual o por parcial, revisa alertas por gravedad o pulsa Registrar Incidencia / Generar Reporte.',
            targetSelector: '.sart-period-select, .sart-action-btn, .sart-kpi-pill',
            reactSelector: '.sart-kpi-pill, #content .card, .sart-action-btn',
            reactionMsg: '✓ Filtro o acción SART procesada con indicadores en tiempo real.'
        },
        {
            id: 'bitacora',
            route: 'bitacora',
            area: 'Bitácora',
            badge: '25/28 · Bitácora Docente',
            title: 'Historial cronológico por estudiante',
            tip: 'Conserva acuerdos, entrevistas con padres y observaciones fechadas con respaldo permanente por alumno.',
            targetSelector: '#content button.btn-primary, #content select, #content input',
            reactSelector: '#content .card, #content table',
            reactionMsg: '✓ Anotación lista en el historial cronológico del estudiante.'
        },
        {
            id: 'banco-rubricas',
            route: 'banco-rubricas',
            area: 'Sistema y Herramientas',
            badge: '26/28 · Herramientas · Banco de Rúbricas',
            title: 'Criterios e instrumentos reutilizables',
            tip: 'Guarda y reutiliza tus mejores rúbricas y listas de cotejo entre cursos y parciales sin empezar de cero.',
            targetSelector: '#content button.btn-primary, #content input, #content select',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Banco de rúbricas disponible para Evaluación HN y Cuadro SACE.'
        },
        {
            id: 'respaldo',
            route: 'respaldo',
            area: 'Sistema y Herramientas',
            badge: '27/28 · Herramientas · Respaldo de Datos',
            title: 'Copia de seguridad local y Google Drive',
            tip: 'Exporta un respaldo JSON en segundos o vincula tu Google Drive para nunca perder información al cambiar de equipo.',
            targetSelector: '#content button.btn-primary, #content button.btn',
            reactSelector: '#content .card, #content button',
            reactionMsg: '✓ Opciones de respaldo listas para proteger 100% tus registros.'
        },
        {
            id: 'config',
            route: 'config',
            area: 'Sistema y Herramientas',
            badge: '28/28 · Herramientas · Ajustes Generales',
            title: 'Personalización total de tu Aula 360 HN',
            tip: 'Configura datos del centro educativo, firma docente, visibilidad de módulos y preferencias de tu entorno de trabajo.',
            targetSelector: '#content input, #content select, #content button.btn-primary',
            reactSelector: '#content .card, #content button.btn-primary',
            reactionMsg: '✓ ¡Recorrido completo finalizado! Exploraste uno por uno los 28 módulos de Aula 360 HN.',
            isLast: true
        }
    ];

    const DemoCopilot = {
        _active: false,
        _minimized: false,
        _mapOpen: false,
        _stepIdx: 0,
        _visited: new Set([0]),
        _lastRoute: null,
        _reactionTimer: null,
        _stylesInjected: false,
        _listenersBound: false,
        _routeWatcher: null,

        isDemoMode() {
            if (typeof window === 'undefined') return false;
            try {
                if (localStorage.getItem('a360_demo_tour_dismissed') === '1' || localStorage.getItem('a360_greeting_disabled') === '1') {
                    return false;
                }
            } catch (_) {}
            return Boolean(
                window.__a360LandingTourActive ||
                /[?&](demo=1|tour=landing)\b/i.test(window.location.search || '') ||
                /tour=landing\b/i.test(window.location.hash || '')
            );
        },

        _clearTourUrlFlags() {
            try {
                if (typeof window === 'undefined' || !window.history || typeof window.history.replaceState !== 'function') return;
                const url = new URL(window.location.href);
                let changed = false;
                if (url.searchParams.has('tour')) { url.searchParams.delete('tour'); changed = true; }
                if (url.searchParams.has('demo')) { url.searchParams.delete('demo'); changed = true; }
                if (/tour=landing/i.test(url.hash || '')) { url.hash = ''; changed = true; }
                if (changed) {
                    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
                }
            } catch (_) {}
        },

        _injectStyles() {
            if (this._stylesInjected || document.getElementById('dc-copilot-styles')) {
                this._stylesInjected = true;
                return;
            }
            this._stylesInjected = true;
            const style = document.createElement('style');
            style.id = 'dc-copilot-styles';
            style.textContent = `
                @keyframes dcHaloPulse {
                    0%, 100% {
                        box-shadow: 0 0 0 2px rgba(6, 182, 212, 0.85), 0 0 18px rgba(16, 185, 129, 0.45);
                    }
                    50% {
                        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.95), 0 0 28px rgba(56, 189, 248, 0.72);
                    }
                }
                @keyframes dcReactFlash {
                    0% {
                        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.9), 0 0 26px rgba(6, 182, 212, 0.75);
                        transform: translateY(-1px);
                    }
                    60% {
                        box-shadow: 0 0 0 5px rgba(56, 189, 248, 0.35), 0 0 22px rgba(16, 185, 129, 0.4);
                    }
                    100% {
                        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
                        transform: translateY(0);
                    }
                }
                @keyframes dcFloatBot {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-4px); }
                }
                .dc-holo-target {
                    position: relative;
                    border-radius: 12px;
                    animation: dcHaloPulse 1.8s ease-in-out infinite !important;
                    outline: 2px solid rgba(56, 189, 248, 0.75) !important;
                    outline-offset: 2px;
                }
                .dc-field-react {
                    animation: dcReactFlash 1.8s ease-out 1 !important;
                    outline: 2px solid #10b981 !important;
                    outline-offset: 2px;
                    transition: outline 0.25s ease, box-shadow 0.25s ease !important;
                }
                .dc-dock {
                    position: fixed;
                    right: 18px;
                    bottom: 84px;
                    z-index: 99960;
                    width: 368px;
                    max-width: calc(100vw - 24px);
                    font-family: 'Outfit', system-ui, -apple-system, sans-serif;
                    transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease;
                }
                .dc-card {
                    background:
                        radial-gradient(circle at 0% 0%, rgba(14, 165, 233, 0.18) 0%, transparent 52%),
                        radial-gradient(circle at 100% 100%, rgba(16, 185, 129, 0.14) 0%, transparent 48%),
                        rgba(15, 23, 42, 0.95);
                    backdrop-filter: blur(18px);
                    -webkit-backdrop-filter: blur(18px);
                    border: 1px solid rgba(148, 163, 184, 0.26);
                    border-radius: 18px;
                    padding: 13px 15px 14px;
                    color: #f8fafc;
                    box-shadow: 0 20px 46px rgba(2, 6, 23, 0.52), 0 0 0 1px rgba(56, 189, 248, 0.12) inset;
                }
                .dc-top {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    margin-bottom: 9px;
                }
                .dc-bot-wrap {
                    width: 36px;
                    height: 36px;
                    border-radius: 11px;
                    background: linear-gradient(135deg, rgba(56, 189, 248, 0.24) 0%, rgba(16, 185, 129, 0.2) 100%);
                    border: 1px solid rgba(125, 211, 252, 0.42);
                    display: grid;
                    place-items: center;
                    flex-shrink: 0;
                    box-shadow: 0 4px 12px rgba(14, 165, 233, 0.24);
                }
                .dc-bot-wrap img {
                    width: 30px;
                    height: 30px;
                    object-fit: contain;
                    animation: dcFloatBot 2.8s ease-in-out infinite;
                }
                .dc-head-txt {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    align-items: center;
                }
                .dc-step-pill {
                    display: inline-flex;
                    align-items: center;
                    max-width: 100%;
                    font-size: 10.5px;
                    font-weight: 800;
                    letter-spacing: 0.03em;
                    text-transform: uppercase;
                    color: #7dd3fc;
                    background: rgba(14, 165, 233, 0.14);
                    border: 1px solid rgba(125, 211, 252, 0.3);
                    padding: 4px 9px;
                    border-radius: 8px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .dc-head-btns {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    flex-shrink: 0;
                }
                .dc-icon-btn {
                    width: 30px;
                    height: 30px;
                    padding: 0;
                    border-radius: 9px;
                    border: 1px solid rgba(255, 255, 255, 0.14);
                    background: rgba(255, 255, 255, 0.07);
                    color: #cbd5e1;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    transition: background 0.16s ease, color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
                }
                .dc-icon-btn svg {
                    width: 15px;
                    height: 15px;
                    display: block;
                }
                .dc-icon-btn.active {
                    background: rgba(14, 165, 233, 0.28);
                    border-color: rgba(125, 211, 252, 0.6);
                    color: #ffffff;
                }
                .dc-icon-btn:hover { background: rgba(255, 255, 255, 0.16); color: #ffffff; }
                .dc-icon-btn:active { transform: scale(0.92); }
                .dc-icon-btn:focus-visible,
                .dc-btn-prev:focus-visible,
                .dc-btn-next:focus-visible {
                    outline: 2px solid #38bdf8;
                    outline-offset: 2px;
                }
                .dc-progress-track {
                    height: 3px;
                    border-radius: 999px;
                    background: rgba(255, 255, 255, 0.1);
                    overflow: hidden;
                    margin-bottom: 10px;
                }
                .dc-progress-fill {
                    height: 100%;
                    border-radius: 999px;
                    background: linear-gradient(90deg, #38bdf8 0%, #10b981 100%);
                    transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1);
                }
                .dc-body {
                    margin-bottom: 11px;
                }
                .dc-title {
                    font-size: 14.5px;
                    font-weight: 800;
                    color: #ffffff;
                    line-height: 1.28;
                    letter-spacing: -0.01em;
                    margin-bottom: 4px;
                }
                .dc-tip {
                    font-size: 12.3px;
                    line-height: 1.48;
                    color: rgba(226, 232, 240, 0.86);
                    margin: 0;
                }
                .dc-reaction {
                    display: none;
                    font-size: 11.8px;
                    line-height: 1.38;
                    font-weight: 700;
                    color: #ecfdf5;
                    background: linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(6, 182, 212, 0.2));
                    border: 1px solid rgba(52, 211, 153, 0.48);
                    border-radius: 10px;
                    padding: 8px 10px;
                    margin-bottom: 10px;
                }
                .dc-reaction.show { display: block; }
                .dc-map-list {
                    max-height: 184px;
                    overflow-y: auto;
                    background: rgba(2, 6, 23, 0.45);
                    border: 1px solid rgba(148, 163, 184, 0.22);
                    border-radius: 11px;
                    padding: 5px;
                    margin-bottom: 10px;
                    display: grid;
                    gap: 3px;
                }
                .dc-map-item {
                    width: 100%;
                    text-align: left;
                    background: rgba(255, 255, 255, 0.04);
                    border: 1px solid transparent;
                    border-radius: 8px;
                    padding: 6px 9px;
                    color: #cbd5e1;
                    font-size: 11.4px;
                    font-weight: 600;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 6px;
                    transition: background 0.15s ease, color 0.15s ease;
                }
                .dc-map-item:hover { background: rgba(255, 255, 255, 0.11); color: #ffffff; }
                .dc-map-item.active {
                    background: rgba(14, 165, 233, 0.22);
                    border-color: rgba(125, 211, 252, 0.48);
                    color: #ffffff;
                    font-weight: 800;
                }
                .dc-map-item.visited { color: #6ee7b7; }
                .dc-actions {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                }
                .dc-btn-prev {
                    min-height: 38px;
                    background: rgba(255, 255, 255, 0.08);
                    border: 1px solid rgba(255, 255, 255, 0.16);
                    color: #e2e8f0;
                    font-size: 12px;
                    font-weight: 700;
                    padding: 0 12px;
                    border-radius: 10px;
                    cursor: pointer;
                    flex-shrink: 0;
                    transition: background 0.16s ease, color 0.16s ease;
                }
                .dc-btn-prev:hover:not(:disabled) { background: rgba(255, 255, 255, 0.16); color: #ffffff; }
                .dc-btn-prev:disabled { opacity: 0.35; cursor: default; }
                .dc-btn-next {
                    flex: 1;
                    min-width: 0;
                    min-height: 38px;
                    background: linear-gradient(135deg, #f97316 0%, #f59e0b 100%);
                    color: #ffffff;
                    border: none;
                    font-size: 12.2px;
                    font-weight: 800;
                    padding: 0 12px;
                    border-radius: 10px;
                    cursor: pointer;
                    box-shadow: 0 6px 16px rgba(249, 115, 22, 0.32);
                    text-align: center;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    transition: filter 0.16s ease, transform 0.12s ease;
                }
                .dc-btn-next:hover { filter: brightness(1.06); }
                .dc-btn-next:active { transform: scale(0.98); }
                .dc-mini-pill {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(15, 23, 42, 0.94);
                    backdrop-filter: blur(12px);
                    -webkit-backdrop-filter: blur(12px);
                    color: #ffffff;
                    border: 1px solid rgba(125, 211, 252, 0.45);
                    border-radius: 999px;
                    padding: 6px 13px 6px 8px;
                    font-size: 12px;
                    font-weight: 800;
                    cursor: pointer;
                    box-shadow: 0 10px 24px rgba(2, 6, 23, 0.38);
                }
                .dc-mini-pill img { width: 24px; height: 24px; object-fit: contain; }
                @media (max-width: 640px) {
                    .dc-dock {
                        left: 10px;
                        right: 10px;
                        bottom: calc(74px + env(safe-area-inset-bottom, 0px));
                        width: auto;
                        max-width: none;
                    }
                    .dc-card {
                        padding: 12px 13px 13px;
                        border-radius: 16px;
                    }
                    .dc-title {
                        font-size: 14px;
                    }
                    .dc-tip {
                        font-size: 12px;
                    }
                }
            `;
            document.head.appendChild(style);
        },

        start(stepIndex = 0) {
            this._injectStyles();
            this._active = true;
            this._minimized = false;
            this._stepIdx = Math.max(0, Math.min(STEPS.length - 1, stepIndex));
            this._visited.add(this._stepIdx);
            this._bindGlobalListeners();
            this._goToStep(this._stepIdx);
        },

        startForCurrentRoute() {
            this._injectStyles();
            this._active = true;
            this._minimized = false;
            const curRoute = (typeof Router !== 'undefined' && Router.current) ? Router.current : 'panel';
            const foundIdx = STEPS.findIndex(s => s.route === curRoute);
            this._stepIdx = foundIdx >= 0 ? foundIdx : 0;
            this._visited.add(this._stepIdx);
            this._lastRoute = curRoute;
            this._bindGlobalListeners();
            this._renderDock();
            const step = STEPS[this._stepIdx];
            if (step && step.targetSelector) {
                setTimeout(() => {
                    if (this._active) this._highlightTargets(step.targetSelector);
                }, 260);
            }
        },

        stop(persistDismiss = true) {
            this._active = false;
            this._clearHighlights();
            const dock = document.getElementById('dc-coach-dock');
            if (dock) dock.remove();
            if (this._routeWatcher) {
                clearInterval(this._routeWatcher);
                this._routeWatcher = null;
            }
            if (persistDismiss) {
                try {
                    localStorage.setItem('a360_demo_tour_dismissed', '1');
                    localStorage.setItem('a360_first_install_tour_seen', '1');
                } catch (_) {}
                if (typeof window !== 'undefined') {
                    window.__a360LandingTourActive = false;
                    window.__a360LandingTourAutoLaunched = true;
                }
                this._clearTourUrlFlags();
            }
        },

        toggleMinimize() {
            this._minimized = !this._minimized;
            this._renderDock();
        },

        toggleMap() {
            this._mapOpen = !this._mapOpen;
            this._renderDock();
            if (this._mapOpen) {
                const activeItem = document.querySelector('#dc-coach-dock .dc-map-item.active');
                if (activeItem) activeItem.scrollIntoView({ block: 'nearest' });
            }
        },

        jumpTo(idx) {
            if (idx < 0 || idx >= STEPS.length) return;
            this._mapOpen = false;
            this._goToStep(idx);
        },

        nextStep() {
            const cur = STEPS[this._stepIdx];
            if (!cur || cur.isLast || this._stepIdx >= STEPS.length - 1) {
                this._showReaction('✓ ¡Recorrido completo finalizado! Exploraste los 28 módulos uno por uno.');
                setTimeout(() => {
                    if (this._active) {
                        this._minimized = true;
                        this._clearHighlights();
                        this._renderDock();
                    }
                }, 2400);
                return;
            }
            this._goToStep(this._stepIdx + 1);
        },

        prevStep() {
            if (this._stepIdx <= 0) return;
            this._goToStep(this._stepIdx - 1);
        },

        _goToStep(idx) {
            this._stepIdx = idx;
            this._visited.add(idx);
            const step = STEPS[idx];
            if (!step) return;
            this._clearHighlights();
            if (typeof Router !== 'undefined' && Router.current !== step.route && typeof Router.navigate === 'function') {
                Router.navigate(step.route);
            }
            this._lastRoute = step.route;
            this._renderDock();
            setTimeout(() => {
                if (this._active) this._highlightTargets(step.targetSelector);
            }, 280);
        },

        _clearHighlights() {
            document.querySelectorAll('.dc-holo-target').forEach(el => el.classList.remove('dc-holo-target'));
            document.querySelectorAll('.dc-field-react').forEach(el => el.classList.remove('dc-field-react'));
        },

        _highlightTargets(selector) {
            if (!selector) return;
            document.querySelectorAll('.dc-holo-target').forEach(el => el.classList.remove('dc-holo-target'));
            const candidates = Array.from(document.querySelectorAll(selector)).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
            });
            candidates.slice(0, 2).forEach(el => el.classList.add('dc-holo-target'));
        },

        _pulseDependentFields(step, sourceEl) {
            if (this._reactionTimer) clearTimeout(this._reactionTimer);
            document.querySelectorAll('.dc-field-react').forEach(el => el.classList.remove('dc-field-react'));

            const reactList = [];
            const contentRoot = document.getElementById('content');
            const isConnected = sourceEl && sourceEl.isConnected;

            if (isConnected) {
                const container = sourceEl.closest('.card, .jn-card, .pl-card, .ev-card, section, form, #content') || contentRoot;
                if (container) {
                    const allControls = Array.from(container.querySelectorAll('select, input, button.btn-primary, button.pl-btn-p, button.jn-btn-p, button.ev-parcial-circle, button.ev-dd-pill, button[type="submit"]'));
                    const idx = allControls.indexOf(sourceEl);
                    const nextSibling = idx >= 0
                        ? allControls.slice(idx + 1).find(c => !c.disabled && c.getBoundingClientRect().width > 0)
                        : allControls.find(c => c !== sourceEl && !c.disabled && c.getBoundingClientRect().width > 0);
                    if (nextSibling) reactList.push(nextSibling);
                }
            } else if (contentRoot) {
                // Cuando un cambio re-renderizó #content (ej. Jornalización/Planificación), iluminar el siguiente selector vacío o botón primario
                const freshControls = Array.from(contentRoot.querySelectorAll('select, button.btn-primary, button.pl-btn-p, button.jn-btn-p'));
                const nextUnfilled = freshControls.find(c => {
                    if (c.disabled || c.getBoundingClientRect().width <= 0) return false;
                    return c.tagName === 'SELECT' ? !c.value : false;
                }) || freshControls.find(c => c.getBoundingClientRect().width > 0 && c.tagName === 'SELECT');
                if (nextUnfilled) reactList.push(nextUnfilled);
            }

            if (reactList.length === 0 && step && step.reactSelector) {
                const found = Array.from(document.querySelectorAll(step.reactSelector)).filter(el => {
                    if (isConnected && (el === sourceEl || el.contains(sourceEl))) return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 0 && r.height > 0;
                });
                if (found.length > 0) reactList.push(found[0]);
            }

            reactList.slice(0, 2).forEach(el => el.classList.add('dc-field-react'));
            this._reactionTimer = setTimeout(() => {
                reactList.forEach(el => el.classList.remove('dc-field-react'));
            }, 2200);
        },

        _showReaction(msg) {
            const box = document.getElementById('dc-reaction-box');
            if (!box) return;
            box.textContent = msg;
            box.classList.add('show');
        },

        _bindGlobalListeners() {
            if (this._listenersBound) return;
            this._listenersBound = true;

            const onInteract = (e) => {
                if (!this._active) return;
                const target = e.target;
                if (!target || target.closest('#dc-coach-dock') || target.closest('#app-greeting-modal-backdrop')) return;
                const interactive = target.closest('#content button, #content select, #content input, #active-course-btn, .a360-select-opt, .att-pop-btn, .modal button');
                if (!interactive) return;

                const curRoute = (typeof Router !== 'undefined' && Router.current) ? Router.current : 'panel';
                const step = STEPS.find(s => s.route === curRoute) || STEPS[this._stepIdx];
                const reactionMsg = (step && step.reactionMsg) ||
                    '✓ Cambio aplicado. Observa el siguiente campo iluminado en la pantalla.';

                this._showReaction(reactionMsg);
                setTimeout(() => {
                    if (this._active) this._pulseDependentFields(step, interactive);
                }, 260);
            };

            document.addEventListener('click', onInteract, true);
            document.addEventListener('change', onInteract, true);

            if (!this._routeWatcher) {
                this._routeWatcher = setInterval(() => {
                    if (!this._active || typeof Router === 'undefined') return;
                    if (Router.current && Router.current !== this._lastRoute) {
                        this._lastRoute = Router.current;
                        const foundIdx = STEPS.findIndex(s => s.route === Router.current);
                        if (foundIdx >= 0) {
                            this._stepIdx = foundIdx;
                            this._visited.add(foundIdx);
                        }
                        this._renderDock();
                        const activeStep = STEPS[this._stepIdx];
                        if (activeStep && activeStep.route === Router.current && activeStep.targetSelector) {
                            setTimeout(() => this._highlightTargets(activeStep.targetSelector), 260);
                        }
                    }
                }, 450);
            }
        },

        _renderDock() {
            let dock = document.getElementById('dc-coach-dock');
            if (!dock) {
                dock = document.createElement('div');
                dock.id = 'dc-coach-dock';
                dock.className = 'dc-dock';
                document.body.appendChild(dock);
            }

            const step = STEPS[this._stepIdx] || STEPS[0];
            const nextStepObj = STEPS[this._stepIdx + 1];
            const nextShortName = nextStepObj
                ? nextStepObj.badge.split('·').pop().trim()
                : 'Continuar';
            const ctaLabel = step.isLast
                ? 'Finalizar tour ✓'
                : ('Siguiente: ' + nextShortName + ' →');
            const shortBadge = step.badge.split('·').length > 2
                ? (step.badge.split('·')[0].trim() + ' · ' + step.badge.split('·').pop().trim())
                : step.badge;
            const pct = Math.round(((this._stepIdx + 1) / STEPS.length) * 100);

            if (this._minimized) {
                dock.innerHTML =
                    '<button type="button" class="dc-mini-pill" onclick="DemoCopilot.toggleMinimize()">' +
                        '<img src="assets/landing/copilot-holo.png" onerror="this.src=\'assistant_avatar_head.png\'" alt="Copiloto">' +
                        '<span>Explorador 360 · ' + (this._stepIdx + 1) + '/' + STEPS.length + '</span>' +
                    '</button>';
                return;
            }

            const mapHtml = this._mapOpen
                ? '<div class="dc-map-list">' +
                    STEPS.map((s, idx) => {
                        const cls = idx === this._stepIdx ? 'active' : (this._visited.has(idx) ? 'visited' : '');
                        const mark = idx === this._stepIdx ? '●' : (this._visited.has(idx) ? '✓' : '○');
                        return '<button type="button" class="dc-map-item ' + cls + '" onclick="DemoCopilot.jumpTo(' + idx + ')">' +
                            '<span>' + s.badge + '</span>' +
                            '<span>' + mark + '</span>' +
                        '</button>';
                    }).join('') +
                  '</div>'
                : '';

            dock.innerHTML =
                '<div class="dc-card">' +
                    '<div class="dc-top">' +
                        '<div class="dc-bot-wrap">' +
                            '<img src="assets/landing/copilot-holo.png" onerror="this.src=\'assistant_avatar_head.png\'" alt="Copiloto 3D">' +
                        '</div>' +
                        '<div class="dc-head-txt">' +
                            '<div class="dc-step-pill" title="' + step.badge + '">' + shortBadge + '</div>' +
                        '</div>' +
                        '<div class="dc-head-btns">' +
                            '<button type="button" class="dc-icon-btn ' + (this._mapOpen ? 'active' : '') + '" title="Ver ruta completa (28 módulos)" aria-label="Ver ruta completa" onclick="DemoCopilot.toggleMap()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg></button>' +
                            '<button type="button" class="dc-icon-btn" title="Minimizar guía" aria-label="Minimizar guía" onclick="DemoCopilot.toggleMinimize()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg></button>' +
                            '<button type="button" class="dc-icon-btn" title="Cerrar recorrido" aria-label="Cerrar recorrido" onclick="DemoCopilot.stop()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="dc-progress-track"><div class="dc-progress-fill" style="width:' + pct + '%"></div></div>' +
                    mapHtml +
                    '<div class="dc-body">' +
                        '<div class="dc-title">' + step.title + '</div>' +
                        '<div class="dc-tip">' + step.tip + '</div>' +
                    '</div>' +
                    '<div class="dc-reaction" id="dc-reaction-box"></div>' +
                    '<div class="dc-actions">' +
                        '<button type="button" class="dc-btn-prev" ' + (this._stepIdx === 0 ? 'disabled' : '') + ' onclick="DemoCopilot.prevStep()">← Atrás</button>' +
                        '<button type="button" class="dc-btn-next" onclick="DemoCopilot.nextStep()">' + ctaLabel + '</button>' +
                    '</div>' +
                '</div>';
        },

        ensureAutoBoot() {
            // El Copiloto flotante solo se inicia al pulsar explícitamente "Iniciar Recorrido Completo"
            // desde la landing page o en primera instalación, nunca de forma persistente al recargar.
            return;
        }
    };

    global.DemoCopilot = DemoCopilot;

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => DemoCopilot.ensureAutoBoot());
        } else {
            DemoCopilot.ensureAutoBoot();
        }
    }
})(window);
