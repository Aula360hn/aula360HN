/**
 * Módulo: Equipos de Trabajo & Plano de Clase
 * Soporta:
 * - Plano de clase interactivo con tarjetas arrastrables (Drag & Drop + Touch tap-to-swap)
 * - Pizarra del aula y Escritorio del Profesor
 * - Cuadrícula editable de pupitres (Filas x Columnas)
 * - Botones maestros: Distribuir, Alumnos, Vista y Ajustar
 * - Sorteo con ruleta y Registro de Participación
 */

Views.EquiposTrabajo = {
    students: [],
    excludedIds: new Set(),
    history: [],
    mode: 'equipos', // 'equipos' (Plano de clase), 'aleatorio' (Sorteo), 'participacion'
    rotation: 0,
    isSpinning: false,
    teams: [],
    currentTeamIdx: 0,
    participationData: {},

    // Estado del Plano de Clase
    seatingPlan: [],
    gridCols: 5, // 5 columnas/filas por defecto
    gridRows: 6, // 30 pupitres por defecto
    organizacionAula: 'clasica', // 'clasica' (5 filas), 'parejas', 'asamblea', 'microgrupos', 'tribuna', 'personalizada'
    planName: 'Plano 1',
    selectedDeskIndex: null,
    showAlumnosDrawer: false,
    alumnosSearch: '',
    viewOptions: {
        showPhotos: true,
        showLastname: true,
        viewStyle: 'grid', // 'grid' (filas) o 'mesas' (grupos)
        colorByTeam: true
    },

    sounds: {
        spin: 'https://www.soundjay.com/misc/sounds/bell-ring-01.mp3',
        win: 'https://www.soundjay.com/misc/sounds/success-fanfare-trumpets-10.mp3',
        click: 'https://www.soundjay.com/buttons/sounds/button-16.mp3'
    },

    play(soundName) {
        try {
            const audio = new Audio(this.sounds[soundName]);
            audio.volume = 0.35;
            audio.play().catch(() => {});
        } catch(e) {}
    },

    colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'],

    /**
     * Persistencia en Store
     */
    saveState() {
        const course = Store.getActiveCourse();
        if (!course) return;
        if (!Store.data.equiposState) Store.data.equiposState = {};

        Store.data.equiposState[course.id] = {
            excludedIds: Array.from(this.excludedIds),
            history: this.history,
            teams: this.teams,
            participationData: this.participationData,
            seatingPlan: this.seatingPlan,
            gridCols: this.gridCols,
            gridRows: this.gridRows,
            organizacionAula: this.organizacionAula,
            planName: this.planName,
            viewOptions: this.viewOptions,
            mode: this.mode
        };
        Store.save();
    },

    loadState(courseId) {
        const state = Store.data.equiposState?.[courseId] || {};
        this.excludedIds = new Set(state.excludedIds || []);
        this.history = state.history || [];
        this.teams = state.teams || [];
        this.participationData = state.participationData || {};
        this.gridCols = state.gridCols || 5;
        this.gridRows = state.gridRows || 6;
        this.organizacionAula = state.organizacionAula || 'clasica';
        this.planName = state.planName || 'Plano 1';
        this.viewOptions = Object.assign({
            showPhotos: true,
            showLastname: true,
            viewStyle: 'grid',
            colorByTeam: true
        }, state.viewOptions || {});

        const totalDesks = this.gridCols * this.gridRows;
        const courseStudents = Store.getStudentsByCourse(courseId) || [];
        this.students = courseStudents;

        if (Array.isArray(state.seatingPlan) && state.seatingPlan.length > 0) {
            this.seatingPlan = [...state.seatingPlan];
            // Asegurar tamaño exacto del plano
            while (this.seatingPlan.length < totalDesks) this.seatingPlan.push(null);
            if (this.seatingPlan.length > totalDesks) this.seatingPlan = this.seatingPlan.slice(0, totalDesks);
        } else {
            // Inicialización automática por defecto en pupitres ordenados
            this.seatingPlan = new Array(totalDesks).fill(null);
            courseStudents.forEach((s, idx) => {
                if (idx < totalDesks) this.seatingPlan[idx] = s.id;
            });
        }
    },

    /**
     * Renderizador Maestro
     */
    render() {
        const course = Store.getActiveCourse();
        if (!course) return this.renderEmptyState();

        this.loadState(course.id);

        return `
            <style>
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800;900&display=swap');
                
                .eq-v4-root {
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                    width: 100%;
                    max-width: 100%;
                    margin: 0 auto;
                    display: flex;
                    flex-direction: column;
                    min-height: calc(100vh - 75px);
                    box-sizing: border-box;
                    background: #f8fafc;
                }

                /* Header Homologado Aula 360 HN (Blanco + Teal Corporativo) */
                .plano-header-card {
                    background: #ffffff;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 14px;
                    padding: 10px 14px;
                    margin: 6px 8px 8px;
                    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    box-sizing: border-box;
                }

                .plano-mode-tabs {
                    background: #eef2f6;
                    border: 1px solid #cbd5e1;
                    border-radius: 10px;
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    padding: 3px;
                    gap: 3px;
                    width: 100%;
                    box-sizing: border-box;
                }

                .plano-mode-tab {
                    background: transparent;
                    border: none;
                    border-radius: 7px;
                    padding: 7px 6px;
                    font-size: 12px;
                    font-weight: 800;
                    color: #334155;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    white-space: nowrap;
                    transition: all 0.15s ease;
                }

                .plano-mode-tab:hover:not(.active) {
                    background: rgba(255, 255, 255, 0.75);
                    color: #0f172a;
                }

                .plano-mode-tab.active {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                    color: #ffffff;
                    box-shadow: 0 2px 6px rgba(0, 140, 168, 0.25);
                }

                /* Selector de las 6 Formas de Organización de Aula (Víctor Arufe) */
                .plano-org-selector-bar {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 2px 0 0;
                    overflow-x: auto;
                    width: 100%;
                    box-sizing: border-box;
                    scrollbar-width: none;
                }
                .plano-org-selector-bar::-webkit-scrollbar {
                    display: none;
                }

                .plano-org-pill {
                    background: #f8fafc;
                    color: #475569;
                    border: 1.5px solid #cbd5e1;
                    padding: 5px 12px;
                    border-radius: 999px;
                    font-size: 11.5px;
                    font-weight: 800;
                    white-space: nowrap;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    cursor: pointer;
                    transition: all 0.16s ease;
                    outline: none;
                }

                .plano-org-pill:hover {
                    border-color: #008ca8;
                    color: #0b4fa3;
                    background: #eff6ff;
                }

                .plano-org-pill.active {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                    color: #ffffff;
                    border-color: #0b4fa3;
                    box-shadow: 0 2px 8px rgba(0, 140, 168, 0.24);
                }

                /* Cuadrícula de papel milimetrado / plano arquitectónico */
                .plano-floor-canvas {
                    flex: 1;
                    width: 100%;
                    background-color: #f8fafc;
                    background-image: 
                        linear-gradient(#e2e8f0 1.2px, transparent 1.2px), 
                        linear-gradient(90deg, #e2e8f0 1.2px, transparent 1.2px);
                    background-size: 26px 26px;
                    padding: 18px 16px 96px 16px;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    overflow-y: auto;
                    position: relative;
                }

                /* Pizarra Institucional Teal Oscuro */
                .plano-pizarra {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                    color: #ffffff;
                    border: 1.5px solid #0b4fa3;
                    border-radius: 9px;
                    padding: 5px 40px;
                    font-size: 10.5px;
                    font-weight: 900;
                    letter-spacing: 2.2px;
                    text-transform: uppercase;
                    box-shadow: 0 3px 10px rgba(0, 140, 168, 0.22);
                    margin-bottom: 10px;
                    user-select: none;
                }

                /* Mesa del profesor */
                .plano-mesa-profe {
                    background: #ffffff;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 12px;
                    padding: 7px 18px;
                    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
                    display: inline-flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 2px;
                    margin-bottom: 20px;
                    user-select: none;
                }

                /* Pupitre / Tarjeta Alumno */
                .plano-desk-card {
                    background: #ffffff;
                    border-radius: 16px;
                    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
                    border: 1.5px solid #cbd5e1;
                    width: 108px;
                    min-height: 118px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: space-between;
                    padding: 10px 8px;
                    cursor: grab;
                    user-select: none;
                    transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
                    position: relative;
                    box-sizing: border-box;
                }

                .plano-desk-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 18px rgba(0, 140, 168, 0.14);
                    border-color: #008ca8;
                }

                .plano-desk-card.dragging {
                    opacity: 0.45;
                    transform: scale(0.95);
                    cursor: grabbing;
                }

                .plano-desk-card.selected-tap {
                    border-color: #008ca8 !important;
                    box-shadow: 0 0 0 3px rgba(0, 140, 168, 0.3), 0 8px 22px rgba(15, 23, 42, 0.12) !important;
                    transform: scale(1.04);
                }

                .plano-desk-slot {
                    position: relative;
                }

                .plano-desk-empty {
                    background: rgba(255, 255, 255, 0.72);
                    border: 1.5px dashed #cbd5e1;
                    border-radius: 16px;
                    width: 108px;
                    min-height: 118px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 4px;
                    color: #94a3b8;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    box-sizing: border-box;
                }

                .plano-desk-empty:hover {
                    border-color: #008ca8;
                    color: #0b4fa3;
                    background: #eff6ff;
                }

                .plano-desk-empty.drag-target {
                    border-color: #008ca8;
                    background: #eff6ff;
                    transform: scale(1.04);
                }

                /* Barra de Acciones Inferior Fija Homologada */
                .plano-bottom-bar {
                    position: fixed;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    background: #ffffff;
                    border-top: 1.5px solid #cbd5e1;
                    padding: 7px 14px 10px;
                    display: flex;
                    justify-content: space-around;
                    align-items: center;
                    box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);
                    z-index: 50;
                }

                .plano-bar-btn {
                    background: none;
                    border: none;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 3px;
                    color: #0b4fa3;
                    font-size: 11px;
                    font-weight: 800;
                    cursor: pointer;
                    padding: 4px 14px;
                    border-radius: 10px;
                    transition: all 0.15s ease;
                    outline: none;
                }

                .plano-bar-btn:hover {
                    background: #eff6ff;
                    color: #0f3d47;
                }

                .plano-bar-btn:active {
                    transform: scale(0.95);
                }

                /* Botón Flotante FAB (solo escritorio; en móvil va integrado en el header sin tapar pupitres) */
                .plano-fab-btn {
                    position: fixed;
                    bottom: 82px;
                    right: 24px;
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                    color: white;
                    display: grid;
                    place-items: center;
                    box-shadow: 0 6px 18px rgba(0, 140, 168, 0.35);
                    cursor: pointer;
                    z-index: 55;
                    border: none;
                    transition: transform 0.2s ease, opacity 0.2s;
                }

                .plano-fab-btn:hover {
                    opacity: 0.94;
                    transform: scale(1.06);
                }

                .plano-fab-btn:active {
                    transform: scale(0.92);
                }

                /* Drawer lateral/inferior de alumnos */
                .plano-drawer-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(15, 23, 42, 0.4);
                    backdrop-filter: blur(2px);
                    z-index: 60;
                    display: none;
                }

                .plano-drawer-overlay.open {
                    display: block;
                }

                .plano-drawer-card {
                    position: fixed;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    max-height: 75vh;
                    background: #ffffff;
                    border-radius: 28px 28px 0 0;
                    box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.15);
                    z-index: 61;
                    display: flex;
                    flex-direction: column;
                    padding: 20px 24px;
                    box-sizing: border-box;
                    transform: translateY(100%);
                    transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
                }

                .plano-drawer-card.open {
                    transform: translateY(0);
                }

                /* Layout Classes para los 6 modelos pedagógicos */
                .plano-grid-clasica {
                    display: grid;
                    grid-template-columns: repeat(var(--plano-cols, 5), minmax(105px, 120px));
                    gap: 14px;
                    justify-content: center;
                    width: 100%;
                    max-width: calc(var(--plano-cols, 5) * 138px);
                    margin: 0 auto;
                }
                .plano-parejas-wrap {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    align-items: center;
                    width: 100%;
                    max-width: 600px;
                    margin: 0 auto;
                }
                .plano-parejas-row {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 14px;
                    width: 100%;
                }
                .plano-parejas-pair {
                    display: flex;
                    gap: 8px;
                    background: rgba(255,255,255,0.5);
                    padding: 5px;
                    border-radius: 20px;
                    border: 1.5px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.02);
                }
                .plano-parejas-aisle {
                    width: 24px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: #94a3b8;
                    font-size: 10px;
                    font-weight: 900;
                    user-select: none;
                    flex-shrink: 0;
                }
                .plano-asamblea-wrap {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    width: 100%;
                    max-width: 900px;
                    margin: 0 auto;
                    gap: 16px;
                }
                .plano-asamblea-top {
                    display: flex;
                    justify-content: space-between;
                    align-items: stretch;
                    width: 100%;
                    gap: 16px;
                }
                .plano-asamblea-wing {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    min-width: 110px;
                    align-items: center;
                }
                .plano-asamblea-center {
                    flex: 1;
                    margin: 0 10px;
                    border: 2px dashed #cbd5e1;
                    border-radius: 24px;
                    background: rgba(255, 255, 255, 0.65);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 24px 16px;
                    text-align: center;
                    min-height: 280px;
                    box-shadow: inset 0 2px 10px rgba(0,0,0,0.02);
                }
                .plano-asamblea-base {
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: center;
                    gap: 12px;
                }
                .plano-microgrupos-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
                    gap: 20px;
                    width: 100%;
                    max-width: 950px;
                    margin: 0 auto;
                }
                .plano-tribuna-wrap {
                    display: flex;
                    align-items: flex-start;
                    justify-content: center;
                    width: 100%;
                    max-width: 920px;
                    margin: 0 auto;
                    gap: 16px;
                }
                .plano-tribuna-block {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    background: rgba(255,255,255,0.45);
                    padding: 12px;
                    border-radius: 20px;
                    border: 1.5px solid #e2e8f0;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.02);
                    min-width: 0;
                }
                .plano-tribuna-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(105px, 120px));
                    gap: 10px;
                    justify-content: center;
                }
                .plano-tribuna-aisle {
                    width: 44px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 40px 0;
                    color: #94a3b8;
                    font-size: 10px;
                    font-weight: 900;
                    text-transform: uppercase;
                    letter-spacing: 2px;
                    user-select: none;
                    flex-shrink: 0;
                }
                .plano-desk-name {
                    font-size: 10.5px;
                    font-weight: 800;
                    color: #1e293b;
                    text-align: center;
                    line-height: 1.15;
                    max-height: 28px;
                    overflow: hidden;
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    width: 100%;
                }
                .plano-desk-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 50%;
                    background: #3b82f6;
                    display: grid;
                    place-items: center;
                    color: white;
                    margin-top: 4px;
                    box-shadow: 0 2px 8px rgba(59,130,246,0.3);
                    overflow: hidden;
                    border: 2px solid white;
                    flex-shrink: 0;
                }

                /* === AJUSTE RESPONSIVO PARA TELÉFONO MÓVIL (100% EN PANTALLA SIN RECORTE) === */
                @media (max-width: 640px) {
                    .plano-header-banner {
                        padding: 10px 12px 12px 12px;
                    }
                    .plano-header-top-row {
                        gap: 6px;
                    }
                    .plano-header-title {
                        font-size: 16.5px !important;
                        line-height: 1.15 !important;
                        white-space: nowrap;
                    }
                    .plano-header-actions .nav-btn {
                        padding: 5px 8px !important;
                        font-size: 11px !important;
                        display: inline-flex;
                        align-items: center;
                        gap: 4px;
                        white-space: nowrap;
                    }
                    .plano-header-chips {
                        margin-top: 8px;
                        gap: 6px;
                    }
                    .plano-chip {
                        padding: 3px 10px;
                        font-size: 10.5px;
                    }
                    .plano-floor-canvas {
                        padding: 10px 4px 80px 4px !important;
                        width: 100% !important;
                        box-sizing: border-box !important;
                        background-size: 18px 18px;
                        overflow-x: hidden !important;
                        overflow-y: visible !important;
                    }
                    .plano-pizarra {
                        padding: 4px 28px;
                        font-size: 10px;
                        margin-bottom: 8px;
                    }
                    .plano-mesa-profe {
                        padding: 5px 14px;
                        border-radius: 11px;
                        margin-bottom: 14px;
                    }
                    .plano-mesa-profe svg {
                        width: 18px;
                        height: 18px;
                    }
                    .plano-grid-clasica {
                        grid-template-columns: repeat(var(--plano-cols, 5), minmax(0, 1fr)) !important;
                        gap: 4px !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        box-sizing: border-box !important;
                    }
                    .plano-desk-slot {
                        width: 100%;
                        min-width: 0;
                    }
                    .plano-desk-card,
                    .plano-desk-empty {
                        width: 100% !important;
                        min-height: 74px !important;
                        border-radius: 12px !important;
                        padding: 5px 2px !important;
                        box-sizing: border-box !important;
                    }
                    .plano-desk-name {
                        font-size: 8.5px !important;
                        line-height: 1.15 !important;
                        max-height: none !important;
                        -webkit-line-clamp: 3 !important;
                        word-break: break-word !important;
                        overflow-wrap: anywhere !important;
                    }
                    .plano-desk-avatar {
                        width: 28px !important;
                        height: 28px !important;
                        margin-top: 3px !important;
                        border-width: 1.5px !important;
                    }
                    .plano-desk-avatar svg {
                        width: 16px !important;
                        height: 16px !important;
                    }
                    /* Parejas en móvil */
                    .plano-parejas-wrap {
                        gap: 8px !important;
                        max-width: 100% !important;
                    }
                    .plano-parejas-row {
                        gap: 6px !important;
                    }
                    .plano-parejas-pair {
                        flex: 1;
                        min-width: 0;
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 4px !important;
                        padding: 4px !important;
                        border-radius: 14px !important;
                    }
                    .plano-parejas-aisle {
                        width: 14px !important;
                        font-size: 9px !important;
                    }
                    /* Asamblea en U en móvil */
                    .plano-asamblea-wrap {
                        gap: 10px !important;
                    }
                    .plano-asamblea-top {
                        gap: 6px !important;
                    }
                    .plano-asamblea-wing {
                        width: 68px !important;
                        min-width: 68px !important;
                        gap: 6px !important;
                    }
                    .plano-asamblea-center {
                        margin: 0 !important;
                        padding: 12px 8px !important;
                        min-height: 180px !important;
                        border-radius: 16px !important;
                    }
                    .plano-asamblea-base {
                        display: grid !important;
                        grid-template-columns: repeat(5, minmax(0, 1fr));
                        gap: 5px !important;
                        width: 100%;
                    }
                    /* Microgrupos en móvil (2 islas por fila o 1 compacta) */
                    .plano-microgrupos-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 8px !important;
                    }
                    .plano-microgrupos-card {
                        padding: 8px !important;
                        border-radius: 16px !important;
                        gap: 6px !important;
                    }
                    /* Tribuna en móvil */
                    .plano-tribuna-wrap {
                        gap: 6px !important;
                    }
                    .plano-tribuna-block {
                        padding: 6px !important;
                        border-radius: 14px !important;
                        gap: 6px !important;
                    }
                    .plano-tribuna-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 4px !important;
                    }
                    .plano-tribuna-aisle {
                        width: 18px !important;
                        padding: 20px 0 !important;
                        letter-spacing: 1px !important;
                        font-size: 8.5px !important;
                    }
                    /* Sorteo y Participación en móvil */
                    .sorteo-grid {
                        grid-template-columns: 1fr !important;
                        padding: 10px !important;
                        gap: 12px !important;
                        overflow-y: auto !important;
                    }
                    .plano-fab-btn {
                        display: none !important;
                    }
                    .eq-v4-root {
                        width: 100% !important;
                        padding: 2px 4px 0 4px !important;
                        box-sizing: border-box !important;
                    }
                    .plano-header-card {
                        padding: 4px 6px !important;
                        margin: 2px 4px 4px !important;
                        width: calc(100% - 8px) !important;
                        border-radius: 12px !important;
                        gap: 0 !important;
                        border: 1px solid #e2e8f0 !important;
                        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04) !important;
                    }
                    .plano-header-card .a360-desktop-pills,
                    .plano-header-card .a360-mobile-select-wrap,
                    .plano-header-card .plano-mobile-actions-bar {
                        display: none !important;
                    }
                    .plano-mode-tab {
                        padding: 6px 4px !important;
                        font-size: 11px !important;
                        gap: 4px !important;
                    }
                    .plano-pizarra-row {
                        width: 100%;
                        display: grid !important;
                        grid-template-columns: 38px minmax(0, 1fr) 38px !important;
                        align-items: center !important;
                        gap: 6px !important;
                        margin-bottom: 8px !important;
                        padding: 0 2px !important;
                        box-sizing: border-box !important;
                    }
                    .plano-pizarra-row .plano-pizarra {
                        margin-bottom: 0 !important;
                        justify-self: center !important;
                    }
                    .plano-tools-trigger-btn {
                        display: inline-flex !important;
                        align-items: center;
                        justify-content: center;
                        width: 36px;
                        height: 34px;
                        border-radius: 10px;
                        border: 1px solid #cbd5e1;
                        background: #ffffff;
                        color: #0e7490;
                        cursor: pointer;
                        position: relative;
                        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
                        padding: 0;
                        justify-self: end;
                        transition: background 0.15s ease, transform 0.12s ease;
                    }
                    .plano-tools-trigger-btn:active {
                        transform: scale(0.93);
                        background: #ecfeff;
                    }
                    .plano-bottom-bar {
                        display: none !important;
                    }
                }
                .plano-pizarra-row {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 100%;
                    margin-bottom: 10px;
                }
                .plano-pizarra-row .plano-pizarra {
                    margin-bottom: 0;
                }
                .plano-tools-trigger-btn {
                    display: none;
                }
            </style>

            <div class="eq-v4-root">
                ${this.mode === 'equipos' ? this.renderPlanoHeader(course) : this.renderTraditionalHeader(course)}

                <div class="screen-container" id="eq-screen-container" style="flex:1; display:flex; flex-direction:column; padding:0; overflow:hidden;">
                    ${this.renderActiveScreen()}
                </div>
            </div>
        `;
    },

    getOrganizacionLabel() {
        switch(this.organizacionAula) {
            case 'parejas': return 'En Parejas';
            case 'asamblea': return 'Asamblea (En U)';
            case 'microgrupos': return 'Microgrupos (4-6)';
            case 'tribuna': return 'Tribuna / Pasillo';
            case 'personalizada': return 'Libre';
            case 'clasica':
            default: return '5 Filas Clásicas';
        }
    },

    setOrganizacionAula(tipo) {
        this.organizacionAula = tipo;
        if (tipo === 'clasica') {
            this.gridCols = 5;
        }
        this.saveState();
        this.refreshScreen();
        UI.toast('Organización cambiada a: ' + this.getOrganizacionLabel());
    },

    getSorteoIconSvg(size = 16) {
        return `
            <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">
                <rect x="3" y="3" width="18" height="18" rx="4.5"/>
                <circle cx="8.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/>
                <circle cx="15.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/>
                <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/>
                <circle cx="8.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/>
                <circle cx="15.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/>
            </svg>
        `;
    },

    getParticipacionIconSvg(size = 16) {
        return `
            <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;">
                <path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/>
                <path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/>
                <path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/>
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>
            </svg>
        `;
    },

    renderPlanoHeader(course) {
        return `
            <div class="plano-header-card">
                <nav class="plano-mode-tabs" role="tablist">
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'equipos' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setMode('equipos')">
                        <i data-lucide="layout-grid" style="width:14px; height:14px;"></i>
                        <span>Plano</span>
                    </button>
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'aleatorio' ? 'active' : ''}" title="Sorteo" aria-label="Sorteo" onclick="Views.EquiposTrabajo.setMode('aleatorio')">
                        ${this.getSorteoIconSvg(15)}
                        <span>Sorteo</span>
                    </button>
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'participacion' ? 'active' : ''}" title="Participación" aria-label="Participación" onclick="Views.EquiposTrabajo.setMode('participacion')">
                        ${this.getParticipacionIconSvg(15)}
                        <span>Participación</span>
                    </button>
                </nav>

                <!-- Selector de Organización del Aula (Escritorio/Tablet) -->
                <div class="a360-desktop-pills" style="display:flex; flex-direction:column; gap:5px;">
                    <div style="font-size:10px; font-weight:800; letter-spacing:0.06em; text-transform:uppercase; color:#64748b; padding:0 2px;">Organización del aula</div>
                    <div class="plano-org-selector-bar">
                        <button class="plano-org-pill ${this.organizacionAula === 'clasica' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('clasica')">
                            <i data-lucide="layout-grid" style="width:13px; height:13px;"></i><span>5 Filas Clásicas</span>
                        </button>
                        <button class="plano-org-pill ${this.organizacionAula === 'parejas' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('parejas')">
                            <i data-lucide="users" style="width:13px; height:13px;"></i><span>En Parejas</span>
                        </button>
                        <button class="plano-org-pill ${this.organizacionAula === 'asamblea' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('asamblea')">
                            <i data-lucide="message-circle" style="width:13px; height:13px;"></i><span>Asamblea (En U)</span>
                        </button>
                        <button class="plano-org-pill ${this.organizacionAula === 'microgrupos' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('microgrupos')">
                            <i data-lucide="boxes" style="width:13px; height:13px;"></i><span>Microgrupos (4-6)</span>
                        </button>
                        <button class="plano-org-pill ${this.organizacionAula === 'tribuna' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('tribuna')">
                            <i data-lucide="columns-2" style="width:13px; height:13px;"></i><span>Tribuna / Pasillo</span>
                        </button>
                        <button class="plano-org-pill ${this.organizacionAula === 'personalizada' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setOrganizacionAula('personalizada')">
                            <i data-lucide="sliders-horizontal" style="width:13px; height:13px;"></i><span>Personalizada</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderTraditionalHeader(course) {
        return `
            <div class="plano-header-card">
                <nav class="plano-mode-tabs" role="tablist">
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'equipos' ? 'active' : ''}" onclick="Views.EquiposTrabajo.setMode('equipos')">
                        <i data-lucide="layout-grid" style="width:14px; height:14px;"></i>
                        <span>Plano</span>
                    </button>
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'aleatorio' ? 'active' : ''}" title="Sorteo" aria-label="Sorteo" onclick="Views.EquiposTrabajo.setMode('aleatorio')">
                        ${this.getSorteoIconSvg(15)}
                        <span>Sorteo</span>
                    </button>
                    <button type="button" role="tab" class="plano-mode-tab ${this.mode === 'participacion' ? 'active' : ''}" title="Participación" aria-label="Participación" onclick="Views.EquiposTrabajo.setMode('participacion')">
                        ${this.getParticipacionIconSvg(15)}
                        <span>Participación</span>
                    </button>
                </nav>
            </div>
        `;
    },

    openPlanoToolsModal() {
        const studentIds = new Set(this.students.map(s => s.id));
        const seatedCount = this.seatingPlan.filter(id => Boolean(id && studentIds.has(id))).length;
        const unassignedCount = Math.max(0, this.students.length - seatedCount);

        const orgOptions = [
            { id: 'clasica', label: '5 Filas Clásicas', icon: 'layout-grid' },
            { id: 'parejas', label: 'En Parejas', icon: 'users' },
            { id: 'asamblea', label: 'Asamblea (En U)', icon: 'message-circle' },
            { id: 'microgrupos', label: 'Microgrupos (4-6)', icon: 'boxes' },
            { id: 'tribuna', label: 'Tribuna / Pasillo', icon: 'columns-2' },
            { id: 'personalizada', label: 'Libre / Personalizada', icon: 'sliders-horizontal' }
        ];

        const orgGridHtml = orgOptions.map(opt => {
            const isAct = this.organizacionAula === opt.id;
            return `
                <button type="button"
                        onclick="UI.closeModal(); Views.EquiposTrabajo.setOrganizacionAula('${opt.id}');"
                        style="display:flex; align-items:center; gap:8px; padding:10px 11px; border-radius:12px; border:1.5px solid ${isAct ? '#008ca8' : '#e2e8f0'}; background:${isAct ? '#ecfeff' : '#ffffff'}; color:${isAct ? '#0e7490' : '#334155'}; font-size:12px; font-weight:${isAct ? '800' : '600'}; text-align:left; cursor:pointer; transition:all 0.14s ease; box-sizing:border-box;">
                    <i data-lucide="${opt.icon}" style="width:15px; height:15px; color:${isAct ? '#008ca8' : '#64748b'}; flex-shrink:0;"></i>
                    <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${opt.label}</span>
                </button>
            `;
        }).join('');

        const bodyHtml = `
            <div style="display:flex; flex-direction:column; gap:16px;">
                <div>
                    <div style="font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.07em; color:#64748b; margin-bottom:8px;">Organización del aula</div>
                    <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px;">
                        ${orgGridHtml}
                    </div>
                </div>

                <div>
                    <div style="font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.07em; color:#64748b; margin-bottom:8px;">Herramientas del plano</div>
                    <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px;">
                        <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.openDistribuirModal();"
                                style="display:flex; align-items:center; gap:10px; padding:11px 12px; border-radius:13px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-size:12.5px; font-weight:700; cursor:pointer; text-align:left;">
                            <span style="width:34px; height:34px; border-radius:10px; background:#ecfeff; color:#008ca8; display:grid; place-items:center; flex-shrink:0;">
                                <i data-lucide="shuffle" style="width:16px; height:16px;"></i>
                            </span>
                            <span style="min-width:0;">
                                <span style="display:block; font-weight:800;">Distribuir</span>
                                <span style="display:block; font-size:10.5px; color:#64748b; font-weight:600;">Mezclar u ordenar</span>
                            </span>
                        </button>
                        <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.toggleAlumnosDrawer(true);"
                                style="display:flex; align-items:center; gap:10px; padding:11px 12px; border-radius:13px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-size:12.5px; font-weight:700; cursor:pointer; text-align:left; position:relative;">
                            <span style="width:34px; height:34px; border-radius:10px; background:#ecfeff; color:#008ca8; display:grid; place-items:center; flex-shrink:0;">
                                <i data-lucide="users" style="width:16px; height:16px;"></i>
                            </span>
                            <span style="min-width:0;">
                                <span style="display:block; font-weight:800;">Alumnos</span>
                                <span style="display:block; font-size:10.5px; color:${unassignedCount > 0 ? '#d97706' : '#64748b'}; font-weight:700;">${unassignedCount > 0 ? unassignedCount + ' sin asignar' : 'Todos ubicados'}</span>
                            </span>
                        </button>
                        <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.openVistaModal();"
                                style="display:flex; align-items:center; gap:10px; padding:11px 12px; border-radius:13px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-size:12.5px; font-weight:700; cursor:pointer; text-align:left;">
                            <span style="width:34px; height:34px; border-radius:10px; background:#ecfeff; color:#008ca8; display:grid; place-items:center; flex-shrink:0;">
                                <i data-lucide="eye" style="width:16px; height:16px;"></i>
                            </span>
                            <span style="min-width:0;">
                                <span style="display:block; font-weight:800;">Vista</span>
                                <span style="display:block; font-size:10.5px; color:#64748b; font-weight:600;">Fotos y colores</span>
                            </span>
                        </button>
                        <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.openAjustarModal();"
                                style="display:flex; align-items:center; gap:10px; padding:11px 12px; border-radius:13px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-size:12.5px; font-weight:700; cursor:pointer; text-align:left;">
                            <span style="width:34px; height:34px; border-radius:10px; background:#ecfeff; color:#008ca8; display:grid; place-items:center; flex-shrink:0;">
                                <i data-lucide="scan" style="width:16px; height:16px;"></i>
                            </span>
                            <span style="min-width:0;">
                                <span style="display:block; font-weight:800;">Ajustar</span>
                                <span style="display:block; font-size:10.5px; color:#64748b; font-weight:600;">Filas y columnas</span>
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        const footerHtml = `
            <button type="button" class="btn btn-secondary" onclick="UI.closeModal()" style="width:100%; height:42px; font-size:13px; font-weight:700; border-radius:12px;">Cerrar</button>
        `;

        UI.modal('Organización del Aula', bodyHtml, footerHtml, { dialog: true, maxWidth: '440px', bodyPadding: '16px 18px' });
        setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 40);
    },

    renderActiveScreen() {
        switch(this.mode) {
            case 'equipos': return this.screenEquipos();
            case 'aleatorio': return this.screenSorteo();
            case 'participacion': return this.screenParticipacion();
            default: return this.screenEquipos();
        }
    },

    /**
     * PANTALLA PRINCIPAL: PLANO DE CLASE
     */
    screenEquipos() {
        const totalDesks = this.gridCols * this.gridRows;
        const studentMap = {};
        this.students.forEach(s => { studentMap[s.id] = s; });

        const seatedCount = this.seatingPlan.filter(id => Boolean(id && studentMap[id])).length;
        const unassignedCount = this.students.length - seatedCount;

        return `
            <div class="plano-floor-canvas" id="plano-floor-canvas" ondragover="Views.EquiposTrabajo.handleDragOver(event)">
                <!-- Pizarra Frontal + Botón compacto de Organización y Herramientas en móvil -->
                <div class="plano-pizarra-row">
                    <div aria-hidden="true"></div>
                    <div class="plano-pizarra">PIZARRA</div>
                    <button type="button" class="plano-tools-trigger-btn" onclick="Views.EquiposTrabajo.openPlanoToolsModal()" title="Organización del aula y herramientas" aria-label="Organización del aula y herramientas">
                        <i data-lucide="sliders-horizontal" style="width:17px; height:17px;"></i>
                        ${unassignedCount > 0 ? `<span style="position:absolute; top:-4px; right:-4px; background:#f59e0b; color:#ffffff; font-size:9px; font-weight:900; min-width:16px; height:16px; padding:0 4px; border-radius:999px; display:grid; place-items:center; box-shadow:0 2px 5px rgba(245,158,11,0.4);">${unassignedCount}</span>` : ''}
                    </button>
                </div>

                <!-- Escritorio del Profesor -->
                <div class="plano-mesa-profe">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#008ca8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 6h16"/>
                        <path d="M4 10h16"/>
                        <path d="M6 10v10"/>
                        <path d="M18 10v10"/>
                    </svg>
                    <span style="font-size: 9.5px; font-weight: 800; color: #0b4fa3; text-transform: uppercase;">Mesa profe</span>
                </div>

                <!-- Disposición Dinámica según Modelo Pedagógico (Víctor Arufe) -->
                ${this.renderDesksLayout(studentMap)}

                <!-- Floating Action Button (FAB) -->
                <button class="plano-fab-btn" onclick="Views.EquiposTrabajo.quickParticipationPick()" title="Selección rápida / Participación en clase">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                        <circle cx="9" cy="7" r="4"/>
                        <polyline points="16 11 18 13 22 9"/>
                    </svg>
                </button>

                <!-- Barra de Navegación Inferior (4 Botones del Screenshot) -->
                <div class="plano-bottom-bar">
                    <button class="plano-bar-btn" onclick="Views.EquiposTrabajo.openDistribuirModal()">
                        <i data-lucide="shuffle" style="width: 22px; height: 22px;"></i>
                        <span>Distribuir</span>
                    </button>
                    <button class="plano-bar-btn" onclick="Views.EquiposTrabajo.toggleAlumnosDrawer()">
                        <div style="position: relative;">
                            <i data-lucide="users" style="width: 22px; height: 22px;"></i>
                            ${unassignedCount > 0 ? `
                                <span style="position:absolute; top:-4px; right:-8px; background:#F39C12; color:white; font-size:9px; font-weight:900; width:16px; height:16px; border-radius:50%; display:grid; place-items:center;">
                                    ${unassignedCount}
                                </span>
                            ` : ''}
                        </div>
                        <span>Alumnos</span>
                    </button>
                    <button class="plano-bar-btn" onclick="Views.EquiposTrabajo.openVistaModal()">
                        <i data-lucide="sliders-horizontal" style="width: 22px; height: 22px;"></i>
                        <span>Vista</span>
                    </button>
                    <button class="plano-bar-btn" onclick="Views.EquiposTrabajo.openAjustarModal()">
                        <i data-lucide="scan" style="width: 22px; height: 22px;"></i>
                        <span>Ajustar</span>
                    </button>
                </div>

                <!-- Drawer Banco de Alumnos -->
                <div class="plano-drawer-overlay ${this.showAlumnosDrawer ? 'open' : ''}" onclick="Views.EquiposTrabajo.toggleAlumnosDrawer(false)"></div>
                <div class="plano-drawer-card ${this.showAlumnosDrawer ? 'open' : ''}" ondragover="Views.EquiposTrabajo.handleDragOver(event)" ondrop="Views.EquiposTrabajo.handleDropOnDrawer(event)">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
                        <div>
                            <h3 style="font-size: 17px; font-weight: 900; color: #0f172a; margin: 0;">Banco de Estudiantes</h3>
                            <p style="font-size: 11.5px; color: #64748b; margin: 2px 0 0 0;">
                                ${seatedCount} en pupitres • <strong style="color:${unassignedCount>0?'#d97706':'#0b4fa3'};">${unassignedCount} sin asignar</strong>
                            </p>
                        </div>
                        <button onclick="Views.EquiposTrabajo.toggleAlumnosDrawer(false)" style="background: #f1f5f9; border: none; width: 32px; height: 32px; border-radius: 50%; font-weight: 700; cursor: pointer; color: #64748b; display: grid; place-items: center;">✕</button>
                    </div>

                    <div style="margin-bottom: 12px;">
                        <input type="text" placeholder="Buscar estudiante por nombre..." class="form-control" style="height: 36px; border-radius: 10px; font-size: 12.5px; width:100%; box-sizing:border-box;" oninput="Views.EquiposTrabajo.filterAlumnosDrawer(this.value)">
                    </div>

                    <div id="plano-alumnos-drawer-list" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; overflow-y: auto; max-height: 48vh; padding-bottom: 10px;">
                        ${this.renderAlumnosDrawerItems()}
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Selector del Layout de Pupitres según Organización Pedagógica (Víctor Arufe)
     */
    renderDesksLayout(studentMap) {
        switch(this.organizacionAula) {
            case 'parejas':
                return this.renderDesksParejas(studentMap);
            case 'asamblea':
                return this.renderDesksAsamblea(studentMap);
            case 'microgrupos':
                return this.renderDesksMicrogrupos(studentMap);
            case 'tribuna':
                return this.renderDesksTribuna(studentMap);
            case 'personalizada':
            case 'clasica':
            default:
                return this.renderDesksClasica(studentMap);
        }
    },

    /**
     * Renderizador Individual de Pupitre (Tarjeta o Slot Libre)
     */
    renderDeskSlot(idx, studentMap) {
        const studentId = this.seatingPlan[idx];
        const student = studentId ? studentMap[studentId] : null;
        const isSelected = this.selectedDeskIndex === idx;

        // Color según equipo de trabajo si la opción está activa
        let teamBorderColor = '#e2e8f0';
        if (this.viewOptions.colorByTeam) {
            const teamIndex = Math.floor(idx / 4) % this.colors.length;
            teamBorderColor = this.colors[teamIndex];
        }

        if (student) {
            return `
                <div class="plano-desk-slot" data-index="${idx}">
                    <div class="plano-desk-card ${isSelected ? 'selected-tap' : ''}" 
                         style="${this.viewOptions.colorByTeam ? `border-top: 3.5px solid ${teamBorderColor};` : ''}"
                         draggable="true"
                         ondragstart="Views.EquiposTrabajo.handleDragStart(event, '${student.id}', ${idx})"
                         ondragover="Views.EquiposTrabajo.handleDragOver(event)"
                         ondrop="Views.EquiposTrabajo.handleDropOnDesk(event, ${idx})"
                         onclick="Views.EquiposTrabajo.handleDeskClick(${idx})"
                         title="${student.nombreCompleto} (Arrastra a otro pupitre o toca para mover)">
                        
                        <div class="plano-desk-name">
                            ${this.formatStudentName(student.nombreCompleto)}
                        </div>

                        <div class="plano-desk-avatar">
                            ${student.foto && this.viewOptions.showPhotos ? `
                                <img src="${student.foto}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
                                <svg style="display:none; width: 24px; height: 24px;" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                            ` : `
                                <svg style="width: 26px; height: 26px;" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                                </svg>
                            `}
                        </div>
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="plano-desk-slot" data-index="${idx}">
                    <div class="plano-desk-empty ${isSelected ? 'selected-tap' : ''}" 
                         ondragover="Views.EquiposTrabajo.handleDragOver(event)"
                         ondrop="Views.EquiposTrabajo.handleDropOnDesk(event, ${idx})"
                         onclick="Views.EquiposTrabajo.handleDeskClick(${idx})"
                         title="Pupitre libre #${idx + 1} (Arrastra un alumno aquí o toca para asignar)">
                        <i data-lucide="plus" style="width: 18px; height: 18px; opacity: 0.6;"></i>
                        <span style="font-size: 9.5px; font-weight: 700;">Libre</span>
                    </div>
                </div>
            `;
        }
    },

    /**
     * 1. MODELO CLÁSICO: 5 FILAS / COLUMNAS MIRANDO AL FRENTE
     */
    renderDesksClasica(studentMap) {
        const cols = this.gridCols || 5;
        const totalDesks = cols * (this.gridRows || 6);

        return `
            <div class="plano-grid-clasica" style="--plano-cols: ${cols};">
                ${Array.from({ length: totalDesks }).map((_, idx) => this.renderDeskSlot(idx, studentMap)).join('')}
            </div>
        `;
    },

    /**
     * 2. MODELO ACTUAL: EN PAREJAS (FILAS DOBLES CON PASILLOS)
     */
    renderDesksParejas(studentMap) {
        const totalDesks = (this.gridCols || 5) * (this.gridRows || 6);
        const desksPerRow = 4;
        const rowsCount = Math.ceil(totalDesks / desksPerRow);

        return `
            <div class="plano-parejas-wrap">
                ${Array.from({ length: rowsCount }).map((_, rIdx) => {
                    const baseIdx = rIdx * desksPerRow;
                    const d0 = baseIdx;
                    const d1 = baseIdx + 1;
                    const d2 = baseIdx + 2;
                    const d3 = baseIdx + 3;

                    return `
                        <div class="plano-parejas-row">
                            <!-- Pareja Izquierda -->
                            <div class="plano-parejas-pair">
                                ${d0 < totalDesks ? this.renderDeskSlot(d0, studentMap) : ''}
                                ${d1 < totalDesks ? this.renderDeskSlot(d1, studentMap) : ''}
                            </div>

                            <!-- Pasillo Central de Circulación -->
                            <div class="plano-parejas-aisle">
                                <span>↕</span>
                            </div>

                            <!-- Pareja Derecha -->
                            <div class="plano-parejas-pair">
                                ${d2 < totalDesks ? this.renderDeskSlot(d2, studentMap) : ''}
                                ${d3 < totalDesks ? this.renderDeskSlot(d3, studentMap) : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    /**
     * 3. MODELO ASAMBLEA: EN HERRADURA / FORMA DE U
     */
    renderDesksAsamblea(studentMap) {
        const totalDesks = (this.gridCols || 5) * (this.gridRows || 6);
        const wingSize = Math.max(3, Math.floor((totalDesks - 6) / 2));
        const baseSize = totalDesks - (wingSize * 2);

        const leftIndices = [];
        for (let i = 0; i < wingSize; i++) leftIndices.push(i);

        const baseIndices = [];
        for (let i = wingSize; i < wingSize + baseSize; i++) baseIndices.push(i);

        const rightIndices = [];
        for (let i = wingSize + baseSize; i < totalDesks; i++) rightIndices.push(i);

        return `
            <div class="plano-asamblea-wrap">
                <!-- Alas Laterales y Centro de Debate -->
                <div class="plano-asamblea-top">
                    <!-- Ala Izquierda -->
                    <div class="plano-asamblea-wing">
                        <div style="font-size: 9px; font-weight: 800; color: #ea580c; text-transform: uppercase; text-align: center; background: #ffedd5; padding: 3px 6px; border-radius: 8px; width: 100%; box-sizing: border-box;">Ala Izq.</div>
                        ${leftIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                    </div>

                    <!-- Espacio Abierto de Asamblea y Debate -->
                    <div class="plano-asamblea-center">
                        <div style="width: 44px; height: 44px; border-radius: 50%; background: #ffedd5; color: #ea580c; display: grid; place-items: center; margin-bottom: 8px; box-shadow: 0 4px 12px rgba(234,88,12,0.15);">
                            <i data-lucide="messages-square" style="width: 22px; height: 22px;"></i>
                        </div>
                        <div style="font-weight: 900; font-size: 13px; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
                            Asamblea en Herradura (U)
                        </div>
                        <div style="font-size: 11px; color: #64748b; margin-top: 4px; max-width: 240px; line-height: 1.4;">
                            Visión frontal directa hacia la Pizarra y contacto visual entre todos los estudiantes.
                        </div>
                    </div>

                    <!-- Ala Derecha -->
                    <div class="plano-asamblea-wing">
                        <div style="font-size: 9px; font-weight: 800; color: #ea580c; text-transform: uppercase; text-align: center; background: #ffedd5; padding: 3px 6px; border-radius: 8px; width: 100%; box-sizing: border-box;">Ala Der.</div>
                        ${rightIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                    </div>
                </div>

                <!-- Base del Fondo (Cierra la U) -->
                <div style="width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 6px;">
                    <div style="font-size: 10px; font-weight: 800; color: #ea580c; text-transform: uppercase; background: #ffedd5; padding: 3px 12px; border-radius: 8px;">Fila Posterior de Cierre</div>
                    <div class="plano-asamblea-base">
                        ${baseIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * 4. MODELO MICROGRUPOS: MESAS COOPERATIVAS DE 4 A 6 ESTUDIANTES
     */
    renderDesksMicrogrupos(studentMap) {
        const totalDesks = (this.gridCols || 5) * (this.gridRows || 6);
        const mesaSize = 4;
        const totalMesas = Math.ceil(totalDesks / mesaSize);

        return `
            <div class="plano-microgrupos-grid">
                ${Array.from({ length: totalMesas }).map((_, mIdx) => {
                    const color = this.colors[mIdx % this.colors.length];
                    const startIdx = mIdx * mesaSize;
                    const mesaIndices = [];
                    let assignedCount = 0;
                    for (let i = 0; i < mesaSize && (startIdx + i) < totalDesks; i++) {
                        const idx = startIdx + i;
                        mesaIndices.push(idx);
                        if (this.seatingPlan[idx]) assignedCount++;
                    }

                    return `
                        <div class="plano-microgrupos-card" style="background: #ffffff; border: 2px solid ${color}33; border-radius: 22px; padding: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.04); display: flex; flex-direction: column; gap: 10px; min-width: 0;">
                            <!-- Encabezado de la Isla -->
                            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1.5px solid #f1f5f9; padding-bottom: 6px; gap: 4px;">
                                <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                    <div style="width: 20px; height: 20px; border-radius: 6px; background: ${color}; color: white; display: grid; place-items: center; font-size: 10px; font-weight: 900; flex-shrink: 0;">
                                        ${mIdx + 1}
                                    </div>
                                    <span style="font-size: 11px; font-weight: 900; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Mesa ${mIdx + 1}</span>
                                </div>
                                <span style="font-size: 9.5px; font-weight: 800; background: ${color}15; color: ${color}; padding: 2px 6px; border-radius: 12px; flex-shrink: 0;">
                                    ${assignedCount}/${mesaIndices.length}
                                </span>
                            </div>

                            <!-- Pupitres agrupados 2x2 enfrentados -->
                            <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; justify-items: center;">
                                ${mesaIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    /**
     * 5. MODELO TRIBUNA: DOS BLOQUES ENFRENTADOS CON PASILLO CENTRAL
     */
    renderDesksTribuna(studentMap) {
        const totalDesks = (this.gridCols || 5) * (this.gridRows || 6);
        const half = Math.ceil(totalDesks / 2);
        const leftIndices = [];
        for (let i = 0; i < half; i++) leftIndices.push(i);
        const rightIndices = [];
        for (let i = half; i < totalDesks; i++) rightIndices.push(i);

        return `
            <div class="plano-tribuna-wrap">
                <!-- Bloque Lateral Izquierdo -->
                <div class="plano-tribuna-block">
                    <div style="font-size: 10px; font-weight: 900; color: #0369a1; text-transform: uppercase; text-align: center; background: #e0f2fe; padding: 4px 6px; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 5px;">
                        <i data-lucide="columns-2" style="width:12px; height:12px;"></i><span>Bloque A (Izq.)</span>
                    </div>
                    <div class="plano-tribuna-grid">
                        ${leftIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                    </div>
                </div>

                <!-- Pasillo Central de Intervención -->
                <div class="plano-tribuna-aisle">
                    <div style="writing-mode: vertical-rl; transform: rotate(180deg); display: flex; align-items: center; gap: 8px;">
                        <span>◀</span>
                        <span>PASILLO CENTRAL</span>
                        <span>▶</span>
                    </div>
                </div>

                <!-- Bloque Lateral Derecho -->
                <div class="plano-tribuna-block">
                    <div style="font-size: 10px; font-weight: 900; color: #7c3aed; text-transform: uppercase; text-align: center; background: #ede9fe; padding: 4px 6px; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 5px;">
                        <i data-lucide="columns-2" style="width:12px; height:12px;"></i><span>Bloque B (Der.)</span>
                    </div>
                    <div class="plano-tribuna-grid">
                        ${rightIndices.map(idx => this.renderDeskSlot(idx, studentMap)).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    formatStudentName(fullName) {
        if (!fullName) return 'Estudiante';
        const parts = fullName.trim().split(/\s+/);
        if (parts.length === 1) return parts[0];
        if (parts.length === 2) return `${parts[0]}<br>${parts[1]}`;
        // Para nombres compuestos largos: Nombre 1 + Apellido 1
        return `${parts[0]}<br>${parts[2] || parts[1]}`;
    },

    renderAlumnosDrawerItems() {
        const query = (this.alumnosSearch || '').toLowerCase().trim();
        const filtered = this.students.filter(s => !query || s.nombreCompleto.toLowerCase().includes(query));

        return filtered.map(s => {
            const deskIdx = this.seatingPlan.indexOf(s.id);
            const isAssigned = deskIdx >= 0;

            return `
                <div style="background: ${isAssigned ? '#f8fafc' : '#ffffff'}; border: 1.5px solid ${isAssigned ? '#e2e8f0' : '#ea580c'}; border-radius: 14px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: grab; user-select: none; box-shadow: ${isAssigned ? 'none' : '0 2px 8px rgba(234,88,12,0.15)'};"
                     draggable="true"
                     ondragstart="Views.EquiposTrabajo.handleDragStart(event, '${s.id}', ${isAssigned ? deskIdx : -1})"
                     onclick="Views.EquiposTrabajo.assignStudentToFirstFreeDesk('${s.id}')">
                    <div style="width: 36px; height: 36px; border-radius: 50%; background: #3b82f6; display: grid; place-items: center; color: white; font-weight: 800; font-size: 13px;">
                        ${s.nombreCompleto.charAt(0)}
                    </div>
                    <div style="font-size: 11px; font-weight: 800; color: #1e293b; text-align: center; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; width: 100%;">
                        ${s.nombreCompleto.split(' ')[0]} ${s.nombreCompleto.split(' ')[1] || ''}
                    </div>
                    <span style="font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 5px; ${isAssigned ? 'background:#e2e8f0; color:#64748b;' : 'background:#ffedd5; color:#ea580c;'}">
                        ${isAssigned ? `Pupitre #${deskIdx + 1}` : 'Sin Pupitre'}
                    </span>
                </div>
            `;
        }).join('');
    },

    filterAlumnosDrawer(val) {
        this.alumnosSearch = val;
        const el = document.getElementById('plano-alumnos-drawer-list');
        if (el) el.innerHTML = this.renderAlumnosDrawerItems();
    },

    toggleAlumnosDrawer(forceState) {
        this.showAlumnosDrawer = (forceState !== undefined) ? forceState : !this.showAlumnosDrawer;
        this.refreshScreen();
    },

    assignStudentToFirstFreeDesk(studentId) {
        const freeIndex = this.seatingPlan.indexOf(null);
        if (freeIndex === -1) {
            return UI.toast('No hay pupitres vacíos en el plano. Ajusta el tamaño para agregar más.', 'warning');
        }
        const prevIdx = this.seatingPlan.indexOf(studentId);
        if (prevIdx >= 0) this.seatingPlan[prevIdx] = null;

        this.seatingPlan[freeIndex] = studentId;
        this.saveState();
        this.refreshScreen();
        UI.toast('Estudiante asignado al pupitre #' + (freeIndex + 1));
    },

    /**
     * Drag & Drop Handlers
     */
    handleDragStart(e, studentId, fromIndex) {
        e.dataTransfer.setData('text/plain', JSON.stringify({ studentId, fromIndex }));
        e.dataTransfer.effectAllowed = 'move';
        this.selectedDeskIndex = null;
    },

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    },

    handleDropOnDesk(e, targetIndex) {
        e.preventDefault();
        e.stopPropagation();
        try {
            const raw = e.dataTransfer.getData('text/plain');
            if (!raw) return;
            const data = JSON.parse(raw);
            const { studentId, fromIndex } = data;

            if (fromIndex !== undefined && fromIndex !== null && fromIndex >= 0) {
                // Intercambiar (swap) pupitres
                const targetStudentId = this.seatingPlan[targetIndex];
                this.seatingPlan[targetIndex] = studentId;
                this.seatingPlan[fromIndex] = targetStudentId;
            } else {
                // Viene desde el banco de alumnos
                const prev = this.seatingPlan.indexOf(studentId);
                if (prev >= 0) this.seatingPlan[prev] = null;
                this.seatingPlan[targetIndex] = studentId;
            }

            this.saveState();
            this.refreshScreen();
            this.play('click');
            UI.toast('Ubicación actualizada');
        } catch(err) {
            console.error('Drop error:', err);
        }
    },

    handleDropOnDrawer(e) {
        e.preventDefault();
        e.stopPropagation();
        try {
            const raw = e.dataTransfer.getData('text/plain');
            if (!raw) return;
            const data = JSON.parse(raw);
            const { fromIndex } = data;

            if (fromIndex !== undefined && fromIndex !== null && fromIndex >= 0) {
                this.seatingPlan[fromIndex] = null;
                this.saveState();
                this.refreshScreen();
                this.play('click');
                UI.toast('Estudiante devuelto al banco');
            }
        } catch(err) {
            console.error('Drawer drop error:', err);
        }
    },

    /**
     * Touch / Click Tap-to-Swap (para Tablets y Smartphones)
     */
    handleDeskClick(index) {
        if (this.selectedDeskIndex === null) {
            if (this.seatingPlan[index]) {
                this.selectedDeskIndex = index;
                this.refreshScreen();
                UI.toast('Seleccionado. Toca otro pupitre para intercambiar o mover.');
            }
        } else {
            if (this.selectedDeskIndex === index) {
                this.selectedDeskIndex = null;
                this.refreshScreen();
            } else {
                const sourceId = this.seatingPlan[this.selectedDeskIndex];
                const targetId = this.seatingPlan[index];
                this.seatingPlan[index] = sourceId;
                this.seatingPlan[this.selectedDeskIndex] = targetId;
                this.selectedDeskIndex = null;
                this.saveState();
                this.refreshScreen();
                this.play('click');
                UI.toast('Pupitres intercambiados');
            }
        }
    },

    /**
     * MODAL 1: DISTRIBUIR
     */
    openDistribuirModal() {
        UI.modal('<span style="display:inline-flex;align-items:center;gap:8px;"><i data-lucide="shuffle" style="width:18px;height:18px;color:#ea580c;"></i><span>Distribuir Plano de Clase</span></span>', `
            <div style="display: flex; flex-direction: column; gap: 10px; padding: 6px 0;">
                <p style="font-size: 12.5px; color: #64748b; margin: 0 0 4px 0;">
                    Selecciona el método automático para organizar a los estudiantes en los pupitres:
                </p>

                <div style="display: flex; flex-direction: column; gap: 8px;">
                    <button onclick="Views.EquiposTrabajo.distribuir('azar')" class="a360-btn a360-btn-secondary" style="justify-content: flex-start; padding: 10px 14px; border-radius: 12px; height: auto;">
                        <div style="background: #fef3c7; color: #d97706; width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; margin-right: 12px; flex-shrink: 0;">
                            <i data-lucide="shuffle" style="width:16px;height:16px;"></i>
                        </div>
                        <div style="text-align: left;">
                            <div style="font-weight: 800; font-size: 13px; color: #0f172a;">Distribución al Azar</div>
                            <div style="font-size: 10.5px; color: #64748b;">Mezcla aleatoriamente todos los alumnos en el plano</div>
                        </div>
                    </button>

                    <button onclick="Views.EquiposTrabajo.distribuir('alfabetico')" class="a360-btn a360-btn-secondary" style="justify-content: flex-start; padding: 10px 14px; border-radius: 12px; height: auto;">
                        <div style="background: #e0f2fe; color: #0284c7; width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; margin-right: 12px; flex-shrink: 0;">
                            <i data-lucide="arrow-down-a-z" style="width:16px;height:16px;"></i>
                        </div>
                        <div style="text-align: left;">
                            <div style="font-weight: 800; font-size: 13px; color: #0f172a;">Por Orden Alfabético</div>
                            <div style="font-size: 10.5px; color: #64748b;">Ubica a los alumnos fila por fila según orden de lista</div>
                        </div>
                    </button>

                    <button onclick="Views.EquiposTrabajo.distribuir('genero')" class="a360-btn a360-btn-secondary" style="justify-content: flex-start; padding: 10px 14px; border-radius: 12px; height: auto;">
                        <div style="background: #fce7f3; color: #db2777; width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; margin-right: 12px; flex-shrink: 0;">
                            <i data-lucide="scale" style="width:16px;height:16px;"></i>
                        </div>
                        <div style="text-align: left;">
                            <div style="font-weight: 800; font-size: 13px; color: #0f172a;">Equilibrado por Género</div>
                            <div style="font-size: 10.5px; color: #64748b;">Alterna estudiantes masculinos y femeninos por pupitre</div>
                        </div>
                    </button>

                    <button onclick="Views.EquiposTrabajo.distribuir('vaciar')" class="a360-btn a360-btn-secondary" style="justify-content: flex-start; padding: 10px 14px; border-radius: 12px; height: auto; border-color: #fecaca;">
                        <div style="background: #fee2e2; color: #dc2626; width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; margin-right: 12px; flex-shrink: 0;">
                            <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                        </div>
                        <div style="text-align: left;">
                            <div style="font-weight: 800; font-size: 13px; color: #dc2626;">Vaciar todos los pupitres</div>
                            <div style="font-size: 10.5px; color: #ef4444;">Mueve todos los alumnos al banco sin asignar</div>
                        </div>
                    </button>
                </div>

                <div style="font-size: 11px; font-weight: 900; color: #ea580c; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 8px; margin-bottom: 2px;">
                    Disposición del Aula
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('clasica'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="layout-grid" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>5 Filas Clásicas</span>
                    </button>
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('parejas'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="users" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>En Parejas</span>
                    </button>
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('asamblea'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="message-circle" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>Asamblea en U</span>
                    </button>
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('microgrupos'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="boxes" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>Microgrupos</span>
                    </button>
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('tribuna'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="columns-2" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>Tribuna</span>
                    </button>
                    <button onclick="Views.EquiposTrabajo.setOrganizacionAula('personalizada'); UI.closeModal();" class="a360-btn a360-btn-secondary" style="font-size: 11.5px; padding: 9px 10px; justify-content: flex-start; text-align: left; height: auto; gap: 7px;">
                        <i data-lucide="sliders-horizontal" style="width:14px;height:14px;color:#ea580c;flex-shrink:0;"></i><span>Personalizada</span>
                    </button>
                </div>
            </div>
        `, '', { dialog: true });
    },

    distribuir(criterio) {
        const totalDesks = this.gridCols * this.gridRows;
        this.seatingPlan = new Array(totalDesks).fill(null);

        if (criterio === 'vaciar') {
            this.saveState();
            UI.closeModal();
            this.refreshScreen();
            return UI.toast('Plano vaciado');
        }

        let sorted = [...this.students];
        if (criterio === 'azar') {
            sorted = this.shuffle(sorted);
        } else if (criterio === 'alfabetico') {
            sorted.sort((a,b) => (a.nombreCompleto || '').localeCompare(b.nombreCompleto || ''));
        } else if (criterio === 'genero') {
            const m = sorted.filter(s => (s.genero || 'M').toUpperCase().startsWith('M'));
            const f = sorted.filter(s => (s.genero || '').toUpperCase().startsWith('F'));
            const alt = [];
            const maxL = Math.max(m.length, f.length);
            for (let i = 0; i < maxL; i++) {
                if (m[i]) alt.push(m[i]);
                if (f[i]) alt.push(f[i]);
            }
            sorted = alt;
        }

        sorted.forEach((s, idx) => {
            if (idx < totalDesks) this.seatingPlan[idx] = s.id;
        });

        this.saveState();
        UI.closeModal();
        this.refreshScreen();
        this.play('win');
        UI.toast('Plano redistribuido correctamente');
    },

    /**
     * MODAL 2: VISTA
     */
    openVistaModal() {
        UI.modal('<span style="display:inline-flex;align-items:center;gap:8px;"><i data-lucide="sliders-horizontal" style="width:18px;height:18px;color:#ea580c;"></i><span>Opciones de Vista del Plano</span></span>', `
            <div style="display: flex; flex-direction: column; gap: 12px; padding: 6px 0;">
                <label style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #f8fafc; border-radius: 12px; cursor: pointer; border: 1px solid #e2e8f0;">
                    <div>
                        <div style="font-size: 13.5px; font-weight: 800; color: #0f172a;">Mostrar fotos de estudiantes</div>
                        <div style="font-size: 11px; color: #64748b;">Si está desactivado muestra el avatar vectorial</div>
                    </div>
                    <input type="checkbox" id="chk-vista-fotos" ${this.viewOptions.showPhotos ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: #ea580c;">
                </label>

                <label style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #f8fafc; border-radius: 12px; cursor: pointer; border: 1px solid #e2e8f0;">
                    <div>
                        <div style="font-size: 13.5px; font-weight: 800; color: #0f172a;">Colorear tarjetas por equipos</div>
                        <div style="font-size: 11px; color: #64748b;">Destaca los grupos de trabajo con bordes temáticos</div>
                    </div>
                    <input type="checkbox" id="chk-vista-colores" ${this.viewOptions.colorByTeam ? 'checked' : ''} style="width: 18px; height: 18px; accent-color: #ea580c;">
                </label>

                <div style="margin-top: 8px; display: flex; justify-content: flex-end;">
                    <button class="a360-btn a360-btn-primary" onclick="Views.EquiposTrabajo.saveVistaOptions()" style="background: #ea580c; border-radius: 10px;">Aplicar cambios</button>
                </div>
            </div>
        `, '', { dialog: true });
    },

    saveVistaOptions() {
        const chkPhotos = document.getElementById('chk-vista-fotos');
        const chkColors = document.getElementById('chk-vista-colores');
        if (chkPhotos) this.viewOptions.showPhotos = chkPhotos.checked;
        if (chkColors) this.viewOptions.colorByTeam = chkColors.checked;
        this.saveState();
        UI.closeModal();
        this.refreshScreen();
        UI.toast('Preferencias de vista guardadas');
    },

    /**
     * MODAL 3: AJUSTAR PLANO
     */
    openAjustarModal() {
        UI.modal('<span style="display:inline-flex;align-items:center;gap:8px;"><i data-lucide="scan" style="width:18px;height:18px;color:#ea580c;"></i><span>Ajustar Dimensiones del Plano</span></span>', `
            <div style="display: flex; flex-direction: column; gap: 14px; padding: 6px 0;">
                <div>
                    <label class="form-label" style="font-weight: 800; font-size: 11px; color: #64748b; text-transform: uppercase;">Nombre de la distribución</label>
                    <input type="text" id="ajuste-nombre-plano" class="form-control" value="${this.planName || 'Plano 1'}" style="height: 38px; border-radius: 10px;">
                </div>

                <div>
                    <label class="form-label" style="font-weight: 800; font-size: 11px; color: #64748b; text-transform: uppercase;">Disposición del Aula</label>
                    <select id="ajuste-org" class="form-control" style="height: 38px; border-radius: 10px; font-weight: 700;">
                        <option value="clasica" ${this.organizacionAula === 'clasica' ? 'selected' : ''}>5 Filas Clásicas</option>
                        <option value="parejas" ${this.organizacionAula === 'parejas' ? 'selected' : ''}>En Parejas</option>
                        <option value="asamblea" ${this.organizacionAula === 'asamblea' ? 'selected' : ''}>Asamblea en U</option>
                        <option value="microgrupos" ${this.organizacionAula === 'microgrupos' ? 'selected' : ''}>Microgrupos (4 a 6)</option>
                        <option value="tribuna" ${this.organizacionAula === 'tribuna' ? 'selected' : ''}>Tribuna / Pasillo Central</option>
                        <option value="personalizada" ${this.organizacionAula === 'personalizada' ? 'selected' : ''}>Libre / Personalizada</option>
                    </select>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div>
                        <label class="form-label" style="font-weight: 800; font-size: 11px; color: #64748b; text-transform: uppercase;">Columnas</label>
                        <select id="ajuste-cols" class="form-control" style="height: 38px; border-radius: 10px; font-weight: 700;">
                            <option value="3" ${this.gridCols === 3 ? 'selected' : ''}>3 Columnas</option>
                            <option value="4" ${this.gridCols === 4 ? 'selected' : ''}>4 Columnas</option>
                            <option value="5" ${this.gridCols === 5 || !this.gridCols ? 'selected' : ''}>5 Columnas</option>
                            <option value="6" ${this.gridCols === 6 ? 'selected' : ''}>6 Columnas</option>
                            <option value="7" ${this.gridCols === 7 ? 'selected' : ''}>7 Columnas</option>
                        </select>
                    </div>

                    <div>
                        <label class="form-label" style="font-weight: 800; font-size: 11px; color: #64748b; text-transform: uppercase;">Filas</label>
                        <select id="ajuste-rows" class="form-control" style="height: 38px; border-radius: 10px; font-weight: 700;">
                            <option value="4" ${this.gridRows === 4 ? 'selected' : ''}>4 Filas</option>
                            <option value="5" ${this.gridRows === 5 ? 'selected' : ''}>5 Filas</option>
                            <option value="6" ${this.gridRows === 6 || !this.gridRows ? 'selected' : ''}>6 Filas</option>
                            <option value="7" ${this.gridRows === 7 ? 'selected' : ''}>7 Filas</option>
                            <option value="8" ${this.gridRows === 8 ? 'selected' : ''}>8 Filas</option>
                        </select>
                    </div>
                </div>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; font-size: 12px; color: #475569;">
                    <strong style="color:#0f172a;">Capacidad total:</strong> <span id="ajuste-preview-capacidad">${(this.gridCols || 5) * (this.gridRows || 6)}</span> pupitres para ${this.students.length} estudiantes matriculados.
                </div>

                <div style="margin-top: 6px; display: flex; justify-content: flex-end; gap: 10px;">
                    <button class="a360-btn a360-btn-secondary" onclick="UI.closeModal()" style="border-radius: 10px;">Cancelar</button>
                    <button class="a360-btn a360-btn-primary" onclick="Views.EquiposTrabajo.saveAjustarPlano()" style="background: #ea580c; border-radius: 10px;">Guardar plano</button>
                </div>
            </div>
        `, '', { dialog: true });
    },

    saveAjustarPlano() {
        const nameInp = document.getElementById('ajuste-nombre-plano');
        const orgSel = document.getElementById('ajuste-org');
        const colsSel = document.getElementById('ajuste-cols');
        const rowsSel = document.getElementById('ajuste-rows');

        if (nameInp && nameInp.value.trim()) this.planName = nameInp.value.trim();
        if (orgSel) this.organizacionAula = orgSel.value;
        const newCols = colsSel ? parseInt(colsSel.value) : this.gridCols;
        const newRows = rowsSel ? parseInt(rowsSel.value) : this.gridRows;

        this.gridCols = newCols;
        this.gridRows = newRows;
        const totalDesks = newCols * newRows;

        // Ajustar array conservando ubicaciones
        while (this.seatingPlan.length < totalDesks) this.seatingPlan.push(null);
        if (this.seatingPlan.length > totalDesks) this.seatingPlan = this.seatingPlan.slice(0, totalDesks);

        this.saveState();
        UI.closeModal();
        this.refreshScreen();
        UI.toast('Dimensiones y organización actualizadas');
    },

    /**
     * Selección rápida para participación (FAB)
     */
    quickParticipationPick() {
        const occupiedIndices = [];
        this.seatingPlan.forEach((id, idx) => {
            if (id) occupiedIndices.push(idx);
        });

        if (occupiedIndices.length === 0) {
            return UI.toast('Ubica primero a los alumnos en el plano para seleccionar.', 'info');
        }

        const pickedIndex = occupiedIndices[Math.floor(Math.random() * occupiedIndices.length)];
        const studentId = this.seatingPlan[pickedIndex];
        const student = this.students.find(s => s.id === studentId);
        if (!student) return;

        this.selectedDeskIndex = pickedIndex;
        this.refreshScreen();
        this.play('win');

        // Scroll suave hacia el pupitre
        const deskEl = document.querySelector(`.plano-desk-slot[data-index="${pickedIndex}"]`);
        if (deskEl) deskEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

        UI.modal('🎉 ¡Turno de Participación! 🎉', `
            <div style="text-align: center; padding: 24px 10px;">
                <div style="width: 70px; height: 70px; border-radius: 50%; background: #ea580c; color: white; display: grid; place-items: center; margin: 0 auto 16px auto; box-shadow: 0 4px 15px rgba(234,88,12,0.35);">
                    <i data-lucide="mic" style="width: 32px; height: 32px;"></i>
                </div>
                <h2 style="font-size: 22px; font-weight: 900; color: #0f172a; margin: 0 0 6px 0;">${student.nombreCompleto}</h2>
                <p style="font-size: 13px; color: #ea580c; font-weight: 800; margin: 0 0 20px 0;">Pupitre #${pickedIndex + 1}</p>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button class="a360-btn a360-btn-secondary" onclick="UI.closeModal()">Cerrar</button>
                    <button class="a360-btn a360-btn-primary" style="background: #10b981;" onclick="Views.EquiposTrabajo.addParticipation('${student.id}', 1); UI.closeModal();">
                        <i data-lucide="check"></i> Sumar Punto Participación
                    </button>
                </div>
            </div>
        `, '', { dialog: true });
    },

    /**
     * Refresca solo la pantalla actual sin resetear estado
     */
    refreshScreen() {
        const container = document.getElementById('eq-screen-container');
        if (container) {
            container.innerHTML = this.renderActiveScreen();
            if (window.lucide) window.lucide.createIcons();
        } else {
            Router.render();
        }
    },

    setMode(m) {
        this.mode = m;
        this.saveState();
        Router.render();
    },

    /**
     * PANTALLA 1: SORTEO RÁPIDO (RULETA)
     */
    screenSorteo() {
        const pool = this.students.filter(s => !this.excludedIds.has(s.id));
        return `
            <div class="sorteo-grid" style="display:grid; grid-template-columns: 1fr 280px; gap:14px; padding:12px; height:100%; box-sizing:border-box;">
                <div class="wheel-outer-box" style="background:white; border-radius:16px; padding:16px; display:flex; flex-direction:column; align-items:center; justify-content:center; border:1.5px solid #cbd5e1; position:relative;">
                    <div class="wheel-wrap" style="position:relative; width:min(74vw, 400px); height:min(74vw, 400px); display:flex; align-items:center; justify-content:center;">
                        <svg style="position: absolute; top: -12px; left: 50%; transform: translateX(-50%); z-index: 10;" width="26" height="34" viewBox="0 0 50 60">
                            <path d="M25 60L50 0H0L25 60Z" fill="#0b4fa3" stroke="white" stroke-width="3"/>
                        </svg>
                        <canvas id="wheel-canvas" width="1000" height="1000" style="width: 100%; height: 100%; border-radius: 50%;"></canvas>
                        <button onclick="Views.EquiposTrabajo.spin()" style="position: absolute; width: 68px; height: 68px; border-radius: 50%; background: white; border: 4px solid #008ca8; font-weight: 900; font-size: 12.5px; color: #0b4fa3; cursor: pointer; box-shadow: 0 4px 15px rgba(0, 140, 168,0.22);">GIRAR</button>
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <div style="background: white; border-radius: 14px; padding: 12px 14px; border: 1.5px solid #cbd5e1;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                            <h4 style="font-size: 10.5px; font-weight: 900; text-transform: uppercase; color: #64748b; margin:0; letter-spacing:0.04em;">Historial</h4>
                            <button onclick="Views.EquiposTrabajo.resetPool()" style="background:#eff6ff; border:1px solid #bae6fd; color:#0b4fa3; font-size:10px; font-weight:800; padding:2px 8px; border-radius:999px; cursor:pointer;">Reiniciar</button>
                        </div>
                        <div id="sorteo-history" style="max-height: 140px; overflow-y: auto;">${this.renderHistory()}</div>
                    </div>
                    <div style="background: white; border-radius: 14px; padding: 12px 14px; border: 1.5px solid #cbd5e1; flex: 1;">
                        <h4 style="font-size: 10.5px; font-weight: 900; text-transform: uppercase; color: #64748b; margin:0 0 10px 0; letter-spacing:0.04em;">Disponibles (${pool.length})</h4>
                        <div style="max-height: 240px; overflow-y: auto;">${this.renderSimpleList()}</div>
                    </div>
                </div>
            </div>
        `;
    },

    spin() {
        if (this.isSpinning) return;
        const pool = this.students.filter(s => !this.excludedIds.has(s.id));
        if (pool.length === 0) return UI.toast('¡Todos los estudiantes ya salieron! Reinicia para volver a empezar.');
        if (pool.length < 2) {
            const winner = pool[0];
            this.excludedIds.add(winner.id);
            this.history.push(winner.nombreCompleto);
            Router.render();
            this.onWin([winner], true);
            return;
        }

        this.isSpinning = true;
        this.play('spin');
        let speed = 0.6 + Math.random() * 0.4;
        const friction = 0.988;
        const loop = () => {
            this.rotation += speed; this.draw(); speed *= friction;
            if (speed > 0.0015) requestAnimationFrame(loop);
            else { this.isSpinning = false; this.onWin(pool); }
        };
        loop();
    },

    onWin(pool, direct = false) {
        let winner;
        if (direct) {
            winner = pool[0];
        } else {
            const slice = (Math.PI * 2) / pool.length;
            const winAngle = ((-Math.PI/2 - this.rotation) % (Math.PI*2) + (Math.PI*2)) % (Math.PI*2);
            winner = pool[Math.floor(winAngle / slice) % pool.length];
            this.excludedIds.add(winner.id);
            this.history.push(winner.nombreCompleto);
            this.play('win');
            this.saveState();
            Router.render();
        }

        UI.modal('<span style="display:inline-flex; align-items:center; gap:8px;"><span style="width:28px; height:28px; border-radius:8px; background:#fef3c7; color:#d97706; display:grid; place-items:center;"><i data-lucide="trophy" style="width:15px; height:15px;"></i></span><span>Estudiante Seleccionado</span></span>', `
            <div style="text-align:center; padding:14px 6px 6px;">
                <div style="width:74px; height:74px; background:linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%); border:3px solid #F39C12; border-radius:50%; display:grid; place-items:center; margin:0 auto 14px auto; color:#ffffff; box-shadow:0 6px 18px rgba(0, 140, 168,0.24);">
                    <i data-lucide="trophy" style="width:34px; height:34px;"></i>
                </div>
                <div style="display:inline-block; font-size:10px; font-weight:800; color:#0b4fa3; background:#eff6ff; border:1px solid #bae6fd; padding:2px 10px; border-radius:999px; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:8px;">
                    Seleccionado en la ruleta
                </div>
                <h2 style="font-size:21px; font-weight:900; color:#0f172a; line-height:1.2; margin:0 0 18px 0;">${winner.nombreCompleto}</h2>
                <div style="display:grid; grid-template-columns:1fr 1.35fr; gap:10px; padding-top:12px; border-top:1px solid #e2e8f0;">
                    <button type="button" onclick="UI.closeModal()" style="height:40px; border-radius:10px; background:#ffffff; color:#1e293b; border:1.5px solid #1e293b; font-size:12.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">
                        Cerrar
                    </button>
                    <button type="button" onclick="UI.closeModal(); setTimeout(() => Views.EquiposTrabajo.spin(), 120);" style="height:40px; border-radius:10px; background:linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%); color:#ffffff; border:none; font-size:12.5px; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 3px 10px rgba(0, 140, 168,0.25);">
                        <i data-lucide="shuffle" style="width:14px; height:14px;"></i>
                        <span>Girar de nuevo</span>
                    </button>
                </div>
            </div>
        `, '', { dialog: true });
        if (window.lucide) window.lucide.createIcons();
    },

    resetPool() {
        this.excludedIds = new Set();
        this.history = [];
        this.saveState();
        Router.render();
        UI.toast('¡Ruleta reiniciada!');
    },

    draw() {
        const canvas = document.getElementById('wheel-canvas'); if (!canvas) return;
        const ctx = canvas.getContext('2d'), pool = this.students.filter(s => !this.excludedIds.has(s.id));
        const W = canvas.width, CX = W/2, CY = W/2, R = W/2 - 40;
        ctx.clearRect(0,0,W,W); if(pool.length===0) return;
        const slice = (Math.PI*2)/pool.length;
        pool.forEach((s,i) => {
            const a = i*slice + this.rotation; ctx.fillStyle = this.colors[i%this.colors.length];
            ctx.beginPath(); ctx.moveTo(CX,CY); ctx.arc(CX,CY,R,a,a+slice); ctx.fill();
            ctx.save(); ctx.translate(CX,CY); ctx.rotate(a+slice/2); ctx.textAlign="right"; ctx.fillStyle="white"; ctx.font="bold 28px Outfit";
            ctx.fillText(s.nombreCompleto.split(' ')[0], R-60, 10); ctx.restore();
            ctx.strokeStyle="rgba(255,255,255,0.1)"; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(CX,CY); ctx.lineTo(CX+Math.cos(a)*R, CY+Math.sin(a)*R); ctx.stroke();
        });
        ctx.fillStyle="white"; ctx.beginPath(); ctx.arc(CX,CY,40,0,Math.PI*2); ctx.fill();
    },

    renderHistory() {
        if (!this.history.length) return '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:10px;">Sin historial aún</div>';
        return this.history.slice(-5).reverse().map(n => `<div style="padding:8px 12px; background:#f8fafc; border-radius:10px; margin-bottom:6px; font-size:11.5px; font-weight:800; border-left:3px solid var(--primary);">${n}</div>`).join('');
    },

    renderSimpleList() {
        return this.students.map(s => `<div onclick="Views.EquiposTrabajo.toggleEx('${s.id}')" style="padding:7px 10px; background:#f8fafc; border-radius:8px; margin-bottom:5px; font-size:11px; font-weight:700; cursor:pointer; opacity:${this.excludedIds.has(s.id)?0.35:1};">${s.nombreCompleto}</div>`).join('');
    },

    toggleEx(id) { 
        if(this.excludedIds.has(id)) this.excludedIds.delete(id); else this.excludedIds.add(id); 
        this.saveState();
        Router.render(); 
    },

    /**
     * PANTALLA 3: PARTICIPACIÓN
     */
    screenParticipacion() {
        return `
            <div style="background: white; border-radius: 20px; padding: 14px; box-shadow: 0 4px 15px rgba(0,0,0,0.03); margin: 10px; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
                    <div style="min-width: 0;">
                        <h2 style="font-size: 18px; font-weight: 900; margin: 0; color: #0f172a;">Control de Participación</h2>
                        <p style="color:#64748b; font-size:11.5px; margin:2px 0 0 0;">Registro acumulativo de intervenciones en clase.</p>
                    </div>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                        <button class="a360-btn a360-btn-secondary" style="padding: 6px 12px; font-size: 12px;" onclick="Views.EquiposTrabajo.downloadReport()"><i data-lucide="download" style="width:14px;"></i> Reporte</button>
                        <button class="a360-btn a360-btn-primary" style="background:#ea580c; padding: 6px 12px; font-size: 12px;" onclick="Views.EquiposTrabajo.quickParticipationPick()"><i data-lucide="zap" style="width:14px;"></i> Al Azar</button>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); gap: 10px;">
                    ${this.students.map(s => {
                        const count = this.participationData[s.id] || 0;
                        return `
                            <div style="background: #f8fafc; border-radius: 16px; padding: 12px 8px; display: flex; flex-direction: column; align-items: center; text-align: center; border: 1.5px solid ${count > 0 ? '#10b981' : '#e2e8f0'};">
                                <div style="width:38px; height:38px; background:white; border-radius:12px; display:grid; place-items:center; font-weight:900; font-size:15px; color:#3b82f6; margin-bottom:6px; border:1px solid #e2e8f0;">
                                    ${s.nombreCompleto.charAt(0)}
                                </div>
                                <h5 style="font-size:11.5px; font-weight:800; margin:0; color:#1e293b; line-height:1.2; height:28px; overflow:hidden;">${s.nombreCompleto}</h5>
                                <div style="display:flex; gap:8px; margin-top:10px; align-items:center;">
                                    <button onclick="Views.EquiposTrabajo.addParticipation('${s.id}', -1)" style="width:28px; height:28px; border-radius:8px; border:1px solid #cbd5e1; background:white; cursor:pointer; font-weight:800;">-</button>
                                    <span style="font-size:17px; font-weight:900; color:#10b981; min-width:24px;">${count}</span>
                                    <button onclick="Views.EquiposTrabajo.addParticipation('${s.id}', 1)" style="width:28px; height:28px; border-radius:8px; border:none; background:#10b981; color:white; cursor:pointer; font-weight:800;">+</button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    },

    addParticipation(id, val) { 
        this.participationData[id] = Math.max(0, (this.participationData[id] || 0) + val); 
        this.play('click');
        this.saveState();
        this.refreshScreen();
    },

    shuffle(a) { 
        for(let i=a.length-1; i>0; i--){ 
            const j=Math.floor(Math.random()*(i+1)); 
            [a[i],a[j]]=[a[j],a[i]]; 
        } 
        return a; 
    },

    downloadReport() {
        const course = Store.getActiveCourse();
        let content = `REPORTE DE PLANO DE CLASE Y PARTICIPACIÓN\nCurso: ${course.asignatura || 'Sin Nombre'}\nFecha: ${new Date().toLocaleDateString()}\nPlano: ${this.planName || 'Plano 1'}\n\n`;
        
        content += "--- UBICACIÓN EN PUPITRES ---\n";
        this.seatingPlan.forEach((studentId, idx) => {
            const st = this.students.find(s => s.id === studentId);
            content += `Pupitre #${idx + 1}: ${st ? st.nombreCompleto : '(Vacío)'}\n`;
        });
        
        content += "\n--- REGISTRO DE PARTICIPACIÓN ---\n";
        this.students.forEach(s => {
            const count = this.participationData[s.id] || 0;
            content += `${s.nombreCompleto}: ${count} participación(es)\n`;
        });

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Plano_Clase_${(course.asignatura || 'Curso').replace(/\s+/g, '_')}.txt`;
        a.click();
        UI.toast('Reporte descargado correctamente');
    },

    renderEmptyState() { 
        return `
            <div style="text-align:center; padding:80px; background:white; border-radius:30px; border: 1px solid var(--border-soft); box-shadow: var(--shadow-sm); margin:20px;">
                <div style="width:80px; height:80px; background:#fff7ed; color:#ea580c; border-radius:24px; display:grid; place-items:center; margin:0 auto 24px;">
                    <i data-lucide="layout" style="width:40px; height:40px;"></i>
                </div>
                <h2 style="font-weight:900; color:var(--text-main); margin-bottom:12px;">Selecciona un curso para ver el Plano de Clase</h2>
                <p style="color:var(--text-muted); margin-bottom:30px; max-width:320px; margin-left:auto; margin-right:auto;">Para organizar los pupitres y equipos, primero debes cargar los estudiantes de un curso.</p>
                <button class="a360-btn a360-btn-primary" style="background:#ea580c; padding:12px 35px; border-radius:16px; font-weight:800;" onclick="window.openCourseSelector('equipos-trabajo')">
                    <i data-lucide="external-link"></i> Cargar Curso
                </button>
            </div>
        `; 
    },

    onMount() { 
        if(window.lucide) window.lucide.createIcons(); 
        if(this.mode === 'aleatorio') setTimeout(() => this.draw(), 50); 
    },

    /* ==========================================================================
       HORARIO DE ASEO SEMANAL (ROLES Y COMISIONES DE LIMPIEZA)
       ========================================================================== */

    getStudentGender(student) {
        if (!student) return 'M';
        if (student.genero) {
            const g = student.genero.toString().toUpperCase().trim();
            if (g.startsWith('F')) return 'F';
            if (g.startsWith('M')) return 'M';
        }
        const cleanName = (student.nombreCompleto || '').trim().split(' ')[0].toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        const femaleNames = new Set([
            'alexa', 'anyeli', 'aylin', 'aracey', 'maria', 'ana', 'carmen', 'laura', 'sofia', 
            'isabella', 'valeria', 'genesis', 'ashley', 'fatima', 'daniela', 'andrea', 'danna', 
            'abigail', 'stephanie', 'mia', 'zoe', 'ariana', 'gabriela', 'melanie', 'keyla', 
            'britany', 'katherine', 'cindy', 'nayeli', 'marjorie', 'emily', 'lucia', 'elena',
            'claudia', 'karla', 'miriam', 'glenda', 'rebeca', 'brenda', 'paola', 'diana',
            'wendy', 'johana', 'yosselyn', 'lesly', 'silvia', 'yulissa', 'sarahi', 'belen'
        ]);
        if (femaleNames.has(cleanName)) return 'F';
        if (cleanName.endsWith('a') && !['joshua', 'luca', 'elias', 'isaias', 'noah'].includes(cleanName)) return 'F';
        return 'M';
    },

    getInitials(name) {
        if (!name) return '??';
        const parts = String(name).trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return '??';
        if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
        return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
    },

    formatAseoStudentName(fullName) {
        if (!fullName) return 'Estudiante';
        const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
        if (parts.length <= 2) return parts.join(' ');
        return `${parts[0]} ${parts[2] || parts[1]}`;
    },

    getActiveAseoCourse() {
        return (typeof Store !== 'undefined' && Store.getActiveCourse) ? Store.getActiveCourse() : null;
    },

    initAseoCourse(courseId = null) {
        if (courseId && typeof Store !== 'undefined' && Store.setActiveCourse) {
            Store.setActiveCourse(courseId);
            Store.save();
            if (window.UI && UI.updateHeader) UI.updateHeader();
        }
        const course = this.getActiveAseoCourse();
        if (course && course.id) {
            const isGuia = (typeof Store !== 'undefined' && Store.isMaestroGuia) ? Store.isMaestroGuia(course.id) : false;
            if (isGuia) {
                this.students = (typeof Store !== 'undefined' && Store.getStudentsByCourse) ? (Store.getStudentsByCourse(course.id) || []) : [];
                this.loadAseoSchedule(course.id);

                const totalAsignados = Object.values(this.aseoSchedule.schedule).reduce((acc, d) => acc + (d.studentIds ? d.studentIds.length : 0), 0);
                if (totalAsignados === 0 && this.students && this.students.length > 0) {
                    this.distribuirAseoEquilibrado(false);
                }
            }
        }
    },

    switchAseoCourse(courseId) {
        this.initAseoCourse(courseId);
        this.renderAseoModalBody();
    },

    selectGuiaCourseAndOpenAseo(courseId) {
        this.initAseoCourse(courseId);
        this.renderAseoModalBody();
    },

    loadAseoSchedule(targetCourseId = null) {
        const courseId = targetCourseId || this.activeAseoCourseId || (Store.getActiveCourse() ? Store.getActiveCourse().id : 'default');
        const key = 'aseo_semanal_' + courseId;

        const defaultSchedule = {
            dias: ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'],
            schedule: {
                lunes: { coordinadorId: null, studentIds: [] },
                martes: { coordinadorId: null, studentIds: [] },
                miercoles: { coordinadorId: null, studentIds: [] },
                jueves: { coordinadorId: null, studentIds: [] },
                viernes: { coordinadorId: null, studentIds: [] }
            },
            unassigned: []
        };

        try {
            const saved = localStorage.getItem(key);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.schedule) {
                    this.aseoSchedule = parsed;
                    return;
                }
            }
        } catch (e) {
            console.warn('Error loading aseo schedule:', e);
        }

        this.aseoSchedule = defaultSchedule;
    },

    saveAseoSchedule() {
        const courseId = this.activeAseoCourseId || (Store.getActiveCourse() ? Store.getActiveCourse().id : 'default');
        const key = 'aseo_semanal_' + courseId;
        try {
            localStorage.setItem(key, JSON.stringify(this.aseoSchedule));
        } catch (e) {
            console.warn('Error saving aseo schedule:', e);
        }
    },

    distribuirAseoEquilibrado(showToast = true) {
        if (!this.students || this.students.length === 0) {
            const course = this.getActiveAseoCourse();
            if (course && course.id) {
                this.students = Store.getStudentsByCourse(course.id) || [];
            }
        }
        const students = [...(this.students || [])];
        if (students.length === 0) {
            if (showToast) UI.toast('No hay estudiantes en el curso para distribuir', 'warning');
            return;
        }

        const males = [];
        const females = [];

        students.forEach(s => {
            if (this.getStudentGender(s) === 'F') females.push(s);
            else males.push(s);
        });

        const shuffledM = this.shuffle([...males]);
        const shuffledF = this.shuffle([...females]);

        const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
        const schedule = {
            lunes: { coordinadorId: null, studentIds: [] },
            martes: { coordinadorId: null, studentIds: [] },
            miercoles: { coordinadorId: null, studentIds: [] },
            jueves: { coordinadorId: null, studentIds: [] },
            viernes: { coordinadorId: null, studentIds: [] }
        };

        // Distribuir varones en los 5 días
        shuffledM.forEach((s, idx) => {
            const dia = dias[idx % 5];
            schedule[dia].studentIds.push(s.id);
        });

        // Distribuir mujeres equilibrando por día
        shuffledF.forEach((s) => {
            const bestDay = [...dias].sort((a, b) => {
                const diffLen = schedule[a].studentIds.length - schedule[b].studentIds.length;
                if (diffLen !== 0) return diffLen;
                const fA = schedule[a].studentIds.filter(id => {
                    const st = students.find(x => x.id === id);
                    return this.getStudentGender(st) === 'F';
                }).length;
                const fB = schedule[b].studentIds.filter(id => {
                    const st = students.find(x => x.id === id);
                    return this.getStudentGender(st) === 'F';
                }).length;
                return fA - fB;
            })[0];
            schedule[bestDay].studentIds.push(s.id);
        });

        // Designar coordinador automático en cada día (primer estudiante)
        dias.forEach(d => {
            if (schedule[d].studentIds.length > 0) {
                schedule[d].coordinadorId = schedule[d].studentIds[0];
            }
        });

        this.aseoSchedule = { dias, schedule, unassigned: [] };
        this.saveAseoSchedule();
        this.renderAseoModalBody();
        if (showToast) {
            this.play('win');
            UI.toast('✨ Horario de Aseo equilibrado con éxito (5 días)');
        }
    },

    sortearCoordinadoresAseo() {
        if (!this.aseoSchedule || !this.aseoSchedule.schedule) return;
        const dias = this.aseoSchedule.dias;
        let count = 0;
        dias.forEach(d => {
            const ids = this.aseoSchedule.schedule[d].studentIds;
            if (ids && ids.length > 0) {
                const randomIdx = Math.floor(Math.random() * ids.length);
                this.aseoSchedule.schedule[d].coordinadorId = ids[randomIdx];
                count++;
            }
        });
        this.saveAseoSchedule();
        this.renderAseoModalBody();
        this.play('pop');
        UI.toast('🎲 ' + count + ' coordinadores seleccionados por sorteo');
    },

    openAseoStudentMenu(diaKey, studentId) {
        const st = (this.students || []).find(s => s.id === studentId);
        if (!st) return;
        const dayData = this.aseoSchedule?.schedule?.[diaKey] || {};
        const isCoord = dayData.coordinadorId === studentId;
        const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
        const html = `
            <div style="display:flex; flex-direction:column; gap:12px; text-align:left;">
                <div style="font-size:13px; font-weight:700; color:#0f172a;">${st.nombreCompleto}</div>
                <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.toggleCoordinadorAseo('${diaKey}', '${studentId}');"
                        style="width:100%; padding:10px 12px; border-radius:9px; border:1px solid ${isCoord ? '#cbd5e1' : '#0b4fa3'}; background:${isCoord ? '#f8fafc' : '#eff6ff'}; color:${isCoord ? '#334155' : '#0b4fa3'}; font-size:12.5px; font-weight:700; cursor:pointer; text-align:left;">
                    ${isCoord ? 'Quitar rol de Coordinador(a)' : 'Designar como Coordinador(a) del día'}
                </button>
                <div>
                    <div style="font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">Mover a otro día</div>
                    <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px;">
                        ${dias.map(d => `
                            <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.moveAseoStudent('${studentId}', '${d}');"
                                    style="padding:8px 6px; border-radius:8px; border:1px solid ${d === diaKey ? '#0b4fa3' : '#e2e8f0'}; background:${d === diaKey ? '#0b4fa3' : '#ffffff'}; color:${d === diaKey ? '#ffffff' : '#334155'}; font-size:11.5px; font-weight:700; cursor:pointer;">
                                ${this.getDiaLabel(d)}
                            </button>
                        `).join('')}
                        <button type="button" onclick="UI.closeModal(); Views.EquiposTrabajo.moveAseoStudent('${studentId}', 'unassigned');"
                                style="padding:8px 6px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; color:#64748b; font-size:11.5px; font-weight:700; cursor:pointer;">
                            Sin día
                        </button>
                    </div>
                </div>
            </div>
        `;
        UI.modal('Opciones del Estudiante', html, '', { dialog: true, maxWidth: '380px' });
    },

    toggleCoordinadorAseo(diaKey, studentId) {
        if (!this.aseoSchedule || !this.aseoSchedule.schedule[diaKey]) return;
        const dayObj = this.aseoSchedule.schedule[diaKey];
        if (dayObj.coordinadorId === studentId) {
            dayObj.coordinadorId = null;
            UI.toast('Coordinador desasignado');
        } else {
            dayObj.coordinadorId = studentId;
            const student = (this.students || []).find(s => s.id === studentId);
            this.play('ding');
            UI.toast('⭐ ' + (student ? student.nombreCompleto : 'Alumno') + ' nombrado Coordinador del ' + this.getDiaLabel(diaKey));
        }
        this.saveAseoSchedule();
        this.renderAseoModalBody();
    },

    moveAseoStudent(studentId, targetDia) {
        if (!this.aseoSchedule || !this.aseoSchedule.schedule) return;
        const dias = this.aseoSchedule.dias;

        // Remover de cualquier día o unassigned
        dias.forEach(d => {
            const list = this.aseoSchedule.schedule[d].studentIds;
            const idx = list.indexOf(studentId);
            if (idx > -1) list.splice(idx, 1);
            if (this.aseoSchedule.schedule[d].coordinadorId === studentId) {
                this.aseoSchedule.schedule[d].coordinadorId = list[0] || null;
            }
        });
        const unIdx = (this.aseoSchedule.unassigned || []).indexOf(studentId);
        if (unIdx > -1) this.aseoSchedule.unassigned.splice(unIdx, 1);

        // Añadir a target
        if (targetDia === 'unassigned') {
            if (!this.aseoSchedule.unassigned) this.aseoSchedule.unassigned = [];
            this.aseoSchedule.unassigned.push(studentId);
        } else if (this.aseoSchedule.schedule[targetDia]) {
            this.aseoSchedule.schedule[targetDia].studentIds.push(studentId);
            if (!this.aseoSchedule.schedule[targetDia].coordinadorId) {
                this.aseoSchedule.schedule[targetDia].coordinadorId = studentId;
            }
        }

        this.saveAseoSchedule();
        this.renderAseoModalBody();
    },

    limpiarAseoSchedule() {
        if (!confirm('¿Deseas reiniciar la distribución del horario de aseo semanal?')) return;
        const dias = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
        this.aseoSchedule = {
            dias,
            schedule: {
                lunes: { coordinadorId: null, studentIds: [] },
                martes: { coordinadorId: null, studentIds: [] },
                miercoles: { coordinadorId: null, studentIds: [] },
                jueves: { coordinadorId: null, studentIds: [] },
                viernes: { coordinadorId: null, studentIds: [] }
            },
            unassigned: (this.students || []).map(s => s.id)
        };
        this.saveAseoSchedule();
        this.renderAseoModalBody();
        UI.toast('Horario de aseo reiniciado');
    },

    getDiaLabel(diaKey) {
        const labels = {
            lunes: 'Lunes',
            martes: 'Martes',
            miercoles: 'Miércoles',
            jueves: 'Jueves',
            viernes: 'Viernes'
        };
        return labels[diaKey] || diaKey;
    },

    getDiaTheme(diaKey) {
        const sober = { color: '#0f172a', bg: '#f8fafc', border: '#e2e8f0', badge: '#334155', light: '#f1f5f9' };
        return sober;
    },

    getDefaultAseoTasks() {
        return [
            { icon: 'broom', label: 'Barrer aula y corredor', desc: 'Barrer minuciosamente el piso' },
            { icon: 'droplet', label: 'Trapear con desinfectante', desc: 'Aromatizar y secar superficie' },
            { icon: 'square-dashed', label: 'Pizarra y almohadilla', desc: 'Borrar y sacudir motas' },
            { icon: 'trash-2', label: 'Vaciar basureros', desc: 'Reemplazar bolsas de desechos' },
            { icon: 'armchair', label: 'Alinear pupitres', desc: 'Dejar filas uniformes y ordenadas' },
            { icon: 'compass', label: 'Ventanas y ventilación', desc: 'Cerrar ventanas y apagar luces' }
        ];
    },

    getAseoTasksList() {
        const course = Store.getActiveCourse();
        const saved = course && Store.data.aseoState && Store.data.aseoState[course.id]?.customTasks;
        const defaults = this.getDefaultAseoTasks();
        if (Array.isArray(saved) && saved.length > 0) {
            return saved
                .map((item, i) => ({
                    icon: item?.icon || defaults[i % defaults.length].icon,
                    label: String(item?.label || '').trim(),
                    desc: String(item?.desc || '').trim()
                }))
                .filter(t => t.label.length > 0);
        }
        return defaults;
    },

    getAseoTask(index) {
        const tasks = this.getAseoTasksList();
        const list = tasks.length > 0 ? tasks : this.getDefaultAseoTasks();
        return list[index % list.length];
    },

    _renderAseoTaskRow(label, idx) {
        const safeVal = String(label || '').replace(/"/g, '&quot;');
        return `
            <div class="aseo-task-edit-row" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 7px 9px; display: flex; align-items: center; gap: 6px;">
                <span class="aseo-task-num" style="font-size: 11px; font-weight: 800; color: #64748b; min-width: 18px;">${idx + 1}.</span>
                <input type="text" class="form-control aseo-task-input" value="${safeVal}" placeholder="Nombre de la actividad..." style="flex: 1; min-width: 0; height: 34px; font-size: 12.5px; font-weight: 700; border-radius: 8px; padding: 4px 10px;">
                <button type="button" onclick="Views.EquiposTrabajo.removeAseoTaskRow(this)" title="Eliminar actividad" aria-label="Eliminar actividad"
                        style="width: 32px; height: 32px; flex-shrink: 0; border-radius: 8px; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; cursor: pointer; display: grid; place-items: center; font-size: 14px; font-weight: 800;">
                    ✕
                </button>
            </div>
        `;
    },

    _refreshAseoTaskRowNumbers() {
        const rows = document.querySelectorAll('#aseo-tasks-editor-list .aseo-task-edit-row');
        rows.forEach((row, i) => {
            const num = row.querySelector('.aseo-task-num');
            if (num) num.textContent = `${i + 1}.`;
        });
    },

    addAseoTaskRow() {
        const list = document.getElementById('aseo-tasks-editor-list');
        if (!list) return;
        const count = list.querySelectorAll('.aseo-task-edit-row').length;
        list.insertAdjacentHTML('beforeend', this._renderAseoTaskRow('', count));
        const inputs = list.querySelectorAll('.aseo-task-input');
        if (inputs.length > 0) inputs[inputs.length - 1].focus();
    },

    removeAseoTaskRow(btn) {
        const list = document.getElementById('aseo-tasks-editor-list');
        if (!list) return;
        const rows = list.querySelectorAll('.aseo-task-edit-row');
        if (rows.length <= 1) {
            UI.toast('Debe quedar al menos 1 actividad', 'warning');
            return;
        }
        const row = btn.closest('.aseo-task-edit-row');
        if (row) row.remove();
        this._refreshAseoTaskRowNumbers();
    },

    openAseoTasksModal() {
        const tasks = this.getAseoTasksList();
        const html = `
            <div style="display: flex; flex-direction: column; gap: 10px; text-align: left;">
                <p style="font-size: 12px; color: #64748b; margin: 0;">
                    Personaliza, agrega o elimina las actividades que se asignan en el Rol de Aseo:
                </p>
                <div id="aseo-tasks-editor-list" style="display: flex; flex-direction: column; gap: 7px; max-height: 46vh; overflow-y: auto; padding-right: 2px;">
                    ${tasks.map((t, idx) => this._renderAseoTaskRow(t.label, idx)).join('')}
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px;">
                    <button type="button" class="btn btn-secondary" onclick="Views.EquiposTrabajo.addAseoTaskRow()" title="Agregar actividad" aria-label="Agregar actividad" style="width: 38px; height: 36px; padding: 0; border-radius: 9px; color: #0284c7; border-color: #bae6fd; background: #f0f9ff; display: grid; place-items: center;">
                        <i data-lucide="plus" style="width: 17px; height: 17px;"></i>
                    </button>
                    <div style="display: flex; gap: 8px;">
                        <button type="button" class="btn btn-secondary" onclick="Views.EquiposTrabajo.resetAseoTasks()" title="Restaurar actividades por defecto" aria-label="Restaurar" style="width: 38px; height: 36px; padding: 0; border-radius: 9px; display: grid; place-items: center;">
                            <i data-lucide="rotate-ccw" style="width: 16px; height: 16px;"></i>
                        </button>
                        <button type="button" class="btn btn-primary" onclick="Views.EquiposTrabajo.saveAseoTasks()" title="Guardar actividades" aria-label="Guardar" style="width: 42px; height: 36px; padding: 0; border-radius: 9px; display: grid; place-items: center;">
                            <i data-lucide="check" style="width: 17px; height: 17px;"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        UI.modal('Editar Actividades de Aseo', html, '', { dialog: true });
        if (window.lucide) window.lucide.createIcons();
    },

    saveAseoTasks() {
        const course = Store.getActiveCourse();
        if (!course) return;
        if (!Store.data.aseoState) Store.data.aseoState = {};
        if (!Store.data.aseoState[course.id]) Store.data.aseoState[course.id] = {};
        const defaults = this.getDefaultAseoTasks();
        const inputs = Array.from(document.querySelectorAll('#aseo-tasks-editor-list .aseo-task-input'));
        const custom = inputs
            .map((inp, idx) => {
                const val = inp.value.trim();
                const def = defaults[idx % defaults.length];
                return val ? { icon: def.icon, label: val, desc: def.desc } : null;
            })
            .filter(Boolean);
        if (custom.length === 0) {
            UI.toast('Agrega al menos 1 actividad antes de guardar', 'warning');
            return;
        }
        Store.data.aseoState[course.id].customTasks = custom;
        Store.save();
        UI.closeModal();
        this.renderAseoModalBody();
        UI.toast('Actividades de aseo actualizadas', 'success');
    },

    resetAseoTasks() {
        const course = Store.getActiveCourse();
        if (course && Store.data.aseoState && Store.data.aseoState[course.id]) {
            delete Store.data.aseoState[course.id].customTasks;
            Store.save();
        }
        UI.closeModal();
        this.renderAseoModalBody();
        UI.toast('Actividades restauradas por defecto');
    },

    activeAseoTab: 'lunes',
    aseoSidePreview: true,

    toggleAseoSidePreview() {
        this.aseoSidePreview = !this.aseoSidePreview;
        this.renderAseoModalBody();
    },

    getAseoSidePreviewHtml() {
        const d = this._buildAseoSheetData();
        return `
            <aside class="aseo-side-pv" aria-label="Vista previa de impresión">
                <div class="aseo-side-pv-bar">
                    <span style="display:inline-flex; align-items:center; gap:6px;">
                        <i data-lucide="file-text" style="width:14px; height:14px; color:#0b4fa3;"></i>
                        Vista previa
                    </span>
                    <button type="button" class="aseo-side-pv-open" onclick="Views.EquiposTrabajo.imprimirRolAseo()" title="Abrir a pantalla completa e imprimir">
                        <i data-lucide="printer" style="width:13px; height:13px;"></i> Imprimir
                    </button>
                </div>
                <div class="aseo-side-pv-scroll">
                    <div class="aseo-page-sheet">${this._buildAseoSheetInner(d)}</div>
                </div>
            </aside>
        `;
    },

    setAseoTab(tab) {
        this.activeAseoTab = tab;
        const grid = document.querySelector('.aseo-grid-wrap');
        if (grid) grid.dataset.activeTab = tab;
        this.renderAseoModalBody();
    },

    renderAseoView() {
        this.initAseoCourse();
        setTimeout(() => {
            if (window.lucide) window.lucide.createIcons();
        }, 50);

        return `
            <div id="aseo-view-root">
                ${this.getAseoHtml()}
            </div>
        `;
    },

    openAseoModal(targetCourseId = null) {
        this.initAseoCourse(targetCourseId);

        setTimeout(() => { if (window.lucide) window.lucide.createIcons(); }, 40);

        UI.modal('Rol y Comisiones de Aseo Semanal', `
            <div id="aseo-modal-root" style="max-width: 1380px; margin: 0 auto; padding: 4px 0; font-family: 'Outfit', sans-serif;">
                ${this.getAseoHtml()}
            </div>
        `);
    },

    renderAseoModalBody() {
        const root = document.getElementById('aseo-modal-root') || document.getElementById('aseo-view-root');
        if (!root) return;
        root.innerHTML = this.getAseoHtml();
        if (window.lucide) window.lucide.createIcons();
    },

    getAseoHtml() {
        const course = this.getActiveAseoCourse();
        const activeCourse = (typeof Store !== 'undefined' && Store.getActiveCourse) ? Store.getActiveCourse() : course;
        const cursosGuia = (typeof Store !== 'undefined' && Store.getCursosGuia) ? Store.getCursosGuia() : [];
        const isGuia = (course && course.id && typeof Store !== 'undefined' && Store.isMaestroGuia) ? Store.isMaestroGuia(course.id) : false;

        // SI EL CURSO ACTUAL NO ES UN GRADO GUÍA: NOTIFICAR QUE NO ESTÁ DISPONIBLE
        if (!course || !isGuia) {
            return `
                <div class="fade-in" style="max-width: 820px; margin: 30px auto; padding: 20px; font-family: 'Outfit', sans-serif;">
                    <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 24px; padding: 40px 32px; text-align: center; box-shadow: 0 10px 30px rgba(15,23,42,0.06);">
                        <div style="width: 72px; height: 72px; border-radius: 20px; background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); color: #d97706; display: grid; place-items: center; margin: 0 auto 20px auto; box-shadow: 0 6px 18px rgba(217,119,6,0.18);">
                            <i data-lucide="shield-alert" style="width: 36px; height: 36px;"></i>
                        </div>

                        <span style="font-size: 11px; font-weight: 800; background: #fef3c7; color: #b45309; padding: 4px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.05em; display: inline-block; margin-bottom: 12px;">
                            Módulo Exclusivo de Maestro(a) Guía
                        </span>
                        
                        <h2 style="font-size: 23px; font-weight: 900; color: #0f172a; margin: 0 0 10px 0; letter-spacing: -0.01em;">
                            Módulo no disponible para este curso y grado
                        </h2>
                        
                        <p style="font-size: 14.5px; color: #64748b; margin: 0 auto 24px auto; max-width: 580px; line-height: 1.6;">
                            El <strong>Rol de Aseo Semanal</strong> y la organización de comisiones de limpieza del aula son funciones vinculadas <strong>únicamente</strong> al grado y sección del cual usted es Maestro(a) Guía.
                        </p>

                        <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 14px 20px; display: inline-flex; align-items: center; gap: 14px; margin-bottom: 28px; text-align: left; max-width: 90%;">
                            <div style="width: 38px; height: 38px; border-radius: 10px; background: #fee2e2; color: #dc2626; display: grid; place-items: center; flex-shrink: 0;">
                                <i data-lucide="lock" style="width: 20px; height: 20px;"></i>
                            </div>
                            <div>
                                <div style="font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Curso actual sin tutoría de guía:</div>
                                <div style="font-size: 14px; font-weight: 800; color: #1e293b;">
                                    ${activeCourse ? `${activeCourse.asignatura} (${activeCourse.grado} "${activeCourse.seccion || '1'}") · ${activeCourse.centroEducativo || 'Centro Educativo'}` : 'Sin curso seleccionado'}
                                </div>
                            </div>
                        </div>

                        ${cursosGuia.length === 0 ? `
                            <div style="border-top: 1.5px dashed #e2e8f0; padding-top: 24px; margin-bottom: 22px;">
                                <p style="font-size: 13.5px; color: #64748b; margin: 0 0 16px 0;">
                                    Aún no ha configurado de qué grado es Maestro(a) Guía en sus Ajustes Generales.
                                </p>
                                <button class="a360-btn" onclick="Router.navigate('config')" style="background: #0284c7; color: white; border: none; border-radius: 12px; padding: 12px 24px; font-size: 13.5px; font-weight: 800; cursor: pointer;">
                                    <i data-lucide="settings" style="width: 16px; height: 16px;"></i> Configurar Grados Guía en Ajustes
                                </button>
                            </div>
                        ` : ``}

                        <div style="display: flex; justify-content: center; gap: 12px; margin-top: 16px; flex-wrap: wrap;">
                            <button class="a360-btn" onclick="Router.navigate('config')" style="background: #f8fafc; color: #475569; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 9px 18px; font-size: 12.5px; font-weight: 700; cursor: pointer;">
                                <i data-lucide="settings" style="width: 15px; height: 15px;"></i> Ajustes Generales
                            </button>
                            <button class="a360-btn" onclick="Router.navigate('panel')" style="background: #f8fafc; color: #475569; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 9px 18px; font-size: 12.5px; font-weight: 700; cursor: pointer;">
                                <i data-lucide="home" style="width: 15px; height: 15px;"></i> Volver al Centro de Control
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        const students = this.students || [];
        const studentMap = {};
        students.forEach(s => { studentMap[s.id] = s; });

        // Cálculos generales de género
        let totalM = 0;
        let totalF = 0;
        students.forEach(s => {
            if (this.getStudentGender(s) === 'F') totalF++;
            else totalM++;
        });

        const dias = (this.aseoSchedule && this.aseoSchedule.dias) ? this.aseoSchedule.dias : ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
        const schedule = (this.aseoSchedule && this.aseoSchedule.schedule) ? this.aseoSchedule.schedule : {
            lunes: { coordinadorId: null, studentIds: [] },
            martes: { coordinadorId: null, studentIds: [] },
            miercoles: { coordinadorId: null, studentIds: [] },
            jueves: { coordinadorId: null, studentIds: [] },
            viernes: { coordinadorId: null, studentIds: [] }
        };

        const curTab = this.activeAseoTab || 'todos';

        // Header Banner & Acciones
        let html = `
            <style id="aseo-responsive-styles">
                #aseo-view-root, #aseo-modal-root {
                    width: 100%;
                    max-width: 100%;
                    margin: 0 auto;
                    padding: 4px 6px 24px;
                    font-family: 'Outfit', sans-serif;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: column;
                    height: auto;
                    max-height: none;
                    overflow: visible;
                }
                .aseo-banner-wrap {
                    background: #ffffff;
                    border-radius: 12px;
                    padding: 10px 14px;
                    margin-bottom: 10px;
                    color: #0f172a;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 10px;
                    flex-shrink: 0;
                    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
                    border: 1px solid #e2e8f0;
                    border-left: 3.5px solid #0b4fa3;
                }
                .aseo-split {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                    overflow: visible;
                }
                .aseo-split-main {
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                }
                .aseo-side-pv {
                    width: 44%;
                    max-width: 560px;
                    flex-shrink: 0;
                    display: flex;
                    flex-direction: column;
                    background: #f1f5f9;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    overflow: hidden;
                    position: sticky;
                    top: 8px;
                }
                .aseo-side-pv-bar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    padding: 8px 12px;
                    background: #ffffff;
                    border-bottom: 1px solid #e2e8f0;
                    font-size: 11px;
                    font-weight: 800;
                    color: #0f172a;
                    text-transform: uppercase;
                    letter-spacing: 0.04em;
                }
                .aseo-side-pv-open {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    background: #0f172a;
                    color: #ffffff;
                    border: none;
                    border-radius: 7px;
                    padding: 5px 10px;
                    font-size: 11px;
                    font-weight: 700;
                    cursor: pointer;
                    text-transform: none;
                    letter-spacing: 0;
                }
                .aseo-side-pv-scroll {
                    padding: 10px;
                    overflow: visible;
                }
                .aseo-side-pv .aseo-page-sheet {
                    background: #ffffff;
                    color: #000000;
                    padding: 14px 16px;
                    border-radius: 6px;
                    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
                    font-family: 'Segoe UI', Arial, sans-serif;
                }
                .aseo-side-pv .aseo-pv-header { text-align: center; border-bottom: 1.5px solid #000; padding-bottom: 6px; margin-bottom: 8px; text-transform: uppercase; }
                .aseo-side-pv .aseo-pv-centro { font-size: 10.5px; font-weight: 900; margin: 0; line-height: 1.25; color: #000; }
                .aseo-side-pv .aseo-pv-title { font-size: 9px; font-weight: 800; margin-top: 2px; color: #000; }
                .aseo-side-pv .aseo-pv-grado { font-size: 8.5px; font-weight: 800; margin-top: 2px; color: #000; }
                .aseo-side-pv .aseo-pv-table { width: 100%; border-collapse: collapse; table-layout: fixed; border: 1px solid #000; }
                .aseo-side-pv .aseo-pv-table th { width: 20%; height: 20px; border: 1px solid #000; padding: 3px 2px; font-size: 7.5px; font-weight: 900; background: #f3f4f6; color: #000; text-align: center; box-sizing: border-box; }
                .aseo-side-pv .aseo-pv-table td { width: 20%; border: 1px solid #000; vertical-align: middle; padding: 3px 4px; font-size: 7px; color: #000; box-sizing: border-box; word-wrap: break-word; overflow-wrap: anywhere; }
                .aseo-side-pv .aseo-pv-coord-row td { height: 28px; background: #f8fafc; font-size: 6.5px; font-weight: 800; text-align: center; line-height: 1.2; }
                .aseo-side-pv .aseo-pv-student-row td { height: 26px; line-height: 1.2; }
                .aseo-side-pv .aseo-pv-name { font-weight: 700; display: block; }
                .aseo-side-pv .aseo-pv-task { font-size: 6.2px; color: #333; display: block; margin-top: 1px; }
                .aseo-side-pv .aseo-pv-note { margin-top: 6px; font-size: 6.5px; color: #333; font-style: italic; text-align: center; }
                .aseo-side-pv .aseo-pv-signs { margin-top: 16px; display: flex; justify-content: space-around; gap: 10px; text-align: center; }
                .aseo-side-pv .aseo-pv-sign-block { width: 42%; }
                .aseo-side-pv .aseo-pv-sign-line { border-top: 1px solid #000; padding-top: 3px; font-size: 7px; font-weight: 900; text-transform: uppercase; }
                .aseo-side-pv .aseo-pv-sign-role { font-size: 6px; font-weight: 700; color: #333; text-transform: uppercase; }
                .aseo-day-circle-date {
                    font-size: 10.5px;
                    font-weight: 600;
                    color: #64748b;
                    line-height: 1.1;
                    white-space: nowrap;
                }
                .aseo-day-circle-btn.is-active .aseo-day-circle-date {
                    color: #0b4fa3;
                    font-weight: 700;
                }
                @media (max-width: 1023px) {
                    .aseo-side-pv { display: none !important; }
                }
                .aseo-day-circles-bar {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 14px;
                    padding: 10px 10px;
                    margin-bottom: 10px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
                    flex-shrink: 0;
                    overflow-x: auto;
                    scrollbar-width: none;
                }
                .aseo-day-circles-bar::-webkit-scrollbar {
                    display: none;
                }
                .aseo-day-circle-btn {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 4px;
                    background: transparent;
                    border: none;
                    padding: 2px 4px;
                    cursor: pointer;
                    flex-shrink: 0;
                    -webkit-tap-highlight-color: transparent;
                    transition: transform 0.14s ease;
                }
                .aseo-day-circle-btn:active {
                    transform: scale(0.94);
                }
                .aseo-day-circle-ring {
                    position: relative;
                    width: 42px;
                    height: 42px;
                    border-radius: 50%;
                    background: #ffffff;
                    border: 1.5px solid #cbd5e1;
                    color: #334155;
                    font-size: 13.5px;
                    font-weight: 800;
                    display: grid;
                    place-items: center;
                    transition: all 0.16s ease;
                }
                .aseo-day-circle-btn:hover .aseo-day-circle-ring {
                    border-color: #0b4fa3;
                    color: #0b4fa3;
                }
                .aseo-day-circle-btn.is-active .aseo-day-circle-ring {
                    background: #0b4fa3;
                    border-color: #0b4fa3;
                    color: #ffffff;
                    box-shadow: 0 0 0 3px rgba(11, 79, 163, 0.16);
                }
                .aseo-day-circle-count {
                    position: absolute;
                    top: -3px;
                    right: -4px;
                    min-width: 17px;
                    height: 17px;
                    padding: 0 4px;
                    border-radius: 999px;
                    background: #f1f5f9;
                    border: 1px solid #cbd5e1;
                    color: #334155;
                    font-size: 9.5px;
                    font-weight: 800;
                    display: grid;
                    place-items: center;
                    box-sizing: border-box;
                }
                .aseo-day-circle-btn.is-active .aseo-day-circle-count {
                    background: #0f172a;
                    border-color: #ffffff;
                    color: #ffffff;
                }
                .aseo-day-circle-lbl {
                    font-size: 10.5px;
                    font-weight: 600;
                    color: #64748b;
                    line-height: 1.1;
                }
                .aseo-day-circle-btn.is-active .aseo-day-circle-lbl {
                    font-weight: 800;
                    color: #0f172a;
                }
                .aseo-grid-wrap {
                    display: grid;
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                    gap: 8px;
                    height: auto;
                    overflow: visible;
                }
                .aseo-grid-wrap[data-active-tab="lunes"],
                .aseo-grid-wrap[data-active-tab="martes"],
                .aseo-grid-wrap[data-active-tab="miercoles"],
                .aseo-grid-wrap[data-active-tab="jueves"],
                .aseo-grid-wrap[data-active-tab="viernes"] {
                    grid-template-columns: minmax(0, 1fr);
                }
                .aseo-grid-wrap[data-active-tab="lunes"] .aseo-day-col:not([data-day="lunes"]),
                .aseo-grid-wrap[data-active-tab="martes"] .aseo-day-col:not([data-day="martes"]),
                .aseo-grid-wrap[data-active-tab="miercoles"] .aseo-day-col:not([data-day="miercoles"]),
                .aseo-grid-wrap[data-active-tab="jueves"] .aseo-day-col:not([data-day="jueves"]),
                .aseo-grid-wrap[data-active-tab="viernes"] .aseo-day-col:not([data-day="viernes"]) {
                    display: none !important;
                }
                .aseo-grid-wrap:not([data-active-tab="todos"]) .aseo-cards-container {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
                    align-content: start;
                    gap: 8px;
                    padding: 10px;
                }
                .aseo-grid-wrap:not([data-active-tab="todos"]) .aseo-card-item {
                    padding: 9px 11px;
                }
                .aseo-day-col {
                    background: #ffffff;
                    border-radius: 10px;
                    display: flex;
                    flex-direction: column;
                    height: auto;
                    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
                    overflow: visible;
                    border: 1px solid #e2e8f0;
                    border-top: 2.5px solid #334155;
                }
                .aseo-day-header {
                    padding: 8px 12px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                    border-radius: 8px 8px 0 0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-shrink: 0;
                }
                .aseo-coord-box {
                    padding: 7px 12px;
                    flex-shrink: 0;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }
                .aseo-cards-container {
                    overflow: visible;
                    padding: 8px;
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    background: #fcfcfd;
                    border-radius: 0 0 10px 10px;
                }
                .aseo-card-item {
                    background: #ffffff;
                    border-radius: 8px;
                    padding: 7px 10px;
                    border: 1px solid #e2e8f0;
                    box-shadow: none;
                    cursor: grab;
                    transition: border-color 0.15s ease, background-color 0.15s ease;
                    flex-shrink: 0;
                }
                .aseo-card-item:hover {
                    border-color: #cbd5e1;
                    background: #f8fafc;
                }
                .aseo-tool-btn {
                    background: #f8fafc;
                    color: #334155;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    height: 34px;
                    padding: 0 11px;
                    font-size: 11.5px;
                    font-weight: 700;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    white-space: nowrap;
                    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
                }
                .aseo-tool-btn:hover {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                    color: #0f172a;
                }
                .aseo-tool-btn.is-primary {
                    background: #0f172a;
                    color: #ffffff;
                    border-color: #0f172a;
                }
                .aseo-tool-btn.is-primary:hover {
                    background: #1e293b;
                }

                /* TABLETS (Entre 641px y 1024px) */
                @media (max-width: 1024px) {
                    .aseo-banner-wrap {
                        padding: 8px 12px;
                        margin-bottom: 8px;
                    }
                    .aseo-grid-wrap {
                        gap: 6px;
                    }
                }

                /* MÓVILES (<= 640px) */
                @media (max-width: 640px) {
                    .aseo-banner-wrap {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 8px;
                        padding: 10px 12px;
                    }
                    .aseo-split {
                        display: block;
                        overflow: visible;
                    }
                    .aseo-day-circles-bar {
                        justify-content: space-between;
                        gap: 6px;
                        padding: 7px 8px;
                    }
                    .aseo-day-circle-ring {
                        width: 38px;
                        height: 38px;
                        font-size: 12.5px;
                    }
                    .aseo-grid-wrap {
                        display: flex;
                        flex-direction: column;
                        gap: 10px;
                    }
                    .aseo-grid-wrap:not([data-active-tab="todos"]) .aseo-cards-container {
                        display: flex;
                        flex-direction: column;
                        padding: 8px;
                        gap: 6px;
                    }
                }
            </style>

            <div class="aseo-banner-wrap">
                <div style="display: flex; align-items: center; gap: 10px; min-width: 0; width: 100%;">
                    <div style="width: 34px; height: 34px; border-radius: 9px; background: #f1f5f9; border: 1px solid #e2e8f0; display: grid; place-items: center; flex-shrink: 0;">
                        <i data-lucide="clipboard-list" style="width: 17px; height: 17px; color: #0b4fa3;"></i>
                    </div>
                    <div style="min-width: 0; flex: 1;">
                        <h2 style="font-size: 14.5px; font-weight: 800; margin: 0 0 2px 0; letter-spacing: -0.015em; color: #0f172a; line-height: 1.2;">Rol y Comisiones de Aseo Semanal</h2>
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11px; color: #64748b; font-weight: 600;">
                            <span>Lunes a Viernes</span>
                            <span style="color: #cbd5e1;">•</span>
                            <span>Maestro(a) Guía</span>
                            <span style="color: #cbd5e1;">•</span>
                            <span style="color: #334155; font-weight: 700;">${students.length} estudiantes</span>
                        </div>
                    </div>
                </div>

                <!-- Botones de Acción simplificados y claros -->
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap; flex-shrink: 0;">
                    <button class="aseo-tool-btn" onclick="Views.EquiposTrabajo.distribuirAseoEquilibrado()" 
                            title="Distribuir estudiantes equitativamente en los 5 días">
                        <i data-lucide="shuffle" style="width: 14px; height: 14px;"></i>
                        <span>Distribuir</span>
                    </button>

                    <button class="aseo-tool-btn" onclick="Views.EquiposTrabajo.openAseoTasksModal()" 
                            title="Editar actividades de aseo">
                        <i data-lucide="pencil" style="width: 14px; height: 14px;"></i>
                        <span>Actividades</span>
                    </button>

                    <button class="aseo-tool-btn is-primary" onclick="Views.EquiposTrabajo.imprimirRolAseo()" 
                            title="Vista previa e impresión">
                        <i data-lucide="printer" style="width: 14px; height: 14px;"></i>
                        <span>Imprimir</span>
                    </button>
                </div>
            </div>

            <!-- Selector Circular de Días (estilo Asistencia) -->
            <div class="aseo-day-circles-bar" role="tablist" aria-label="Días de la semana">
                ${dias.map(dKey => {
                    const dayCount = (schedule[dKey]?.studentIds || []).length;
                    const isTabActive = curTab === dKey;
                    const shortMap = { lunes: 'L', martes: 'M', miercoles: 'Mi', jueves: 'J', viernes: 'V' };
                    const _now = new Date();
                    const _monday = new Date(_now);
                    _monday.setDate(_now.getDate() - ((_now.getDay() + 6) % 7));
                    const _dayDate = new Date(_monday);
                    _dayDate.setDate(_monday.getDate() + Math.max(0, ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'].indexOf(dKey)));
                    const dateStr = _dayDate.toLocaleDateString('es-HN', { day: 'numeric', month: 'short' }).replace('.', '');
                    return `
                        <button type="button" role="tab" aria-selected="${isTabActive ? 'true' : 'false'}"
                                class="aseo-day-circle-btn ${isTabActive ? 'is-active' : ''}"
                                onclick="Views.EquiposTrabajo.setAseoTab('${dKey}')"
                                title="${this.getDiaLabel(dKey)} (${dateStr})">
                            <span class="aseo-day-circle-ring">
                                ${shortMap[dKey] || dKey.charAt(0).toUpperCase()}
                                <span class="aseo-day-circle-count">${dayCount}</span>
                            </span>
                            <span class="aseo-day-circle-date">${dateStr}</span>
                        </button>
                    `;
                }).join('')}
                <button type="button" role="tab" aria-selected="${curTab === 'todos' ? 'true' : 'false'}"
                        class="aseo-day-circle-btn ${curTab === 'todos' ? 'is-active' : ''}"
                        onclick="Views.EquiposTrabajo.setAseoTab('todos')"
                        title="Ver los 5 días juntos">
                    <span class="aseo-day-circle-ring">
                        <i data-lucide="layout-grid" style="width: 16px; height: 16px;"></i>
                    </span>
                    <span class="aseo-day-circle-lbl">Todos</span>
                </button>
            </div>
        `;

        if (students.length === 0) {
            html += `
                <div style="background: #fff; border: 2px dashed #cbd5e1; border-radius: 14px; padding: 36px 20px; text-align: center; margin-top: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
                    <div style="width: 52px; height: 52px; border-radius: 50%; background: #f1f5f9; display: grid; place-items: center; margin: 0 auto 12px auto;">
                        <i data-lucide="users" style="width: 26px; height: 26px; color: #64748b;"></i>
                    </div>
                    <h3 style="font-size: 16px; font-weight: 800; color: #1e293b; margin: 0 0 6px 0;">No hay alumnos matriculados en este curso</h3>
                    <p style="font-size: 12.5px; color: #64748b; margin: 0 auto 16px auto; max-width: 480px; line-height: 1.4;">
                        Para organizar el Rol de Aseo Semanal, puedes cambiar al grado deseado o registrar los estudiantes de este grupo.
                    </p>
                    <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
                        <button class="a360-btn" onclick="Router.navigate('estudiantes')" style="background: #0284c7; color: white; border: none; border-radius: 10px; padding: 8px 16px; font-size: 12px; font-weight: 800; cursor: pointer;">
                            <i data-lucide="user-plus" style="width: 14px; height: 14px;"></i> Ir a Control de Matrícula
                        </button>
                    </div>
                </div>
            `;
            return html;
        }

        // TABLAS KANBAN DE LOS 5 DÍAS CON AUTOAJUSTE
        html += `<div class="aseo-split"><div class="aseo-split-main">`;
        html += `<div class="aseo-grid-wrap" data-active-tab="${curTab}">`;

        dias.forEach(dKey => {
            const theme = this.getDiaTheme(dKey);
            const dayData = schedule[dKey] || { coordinadorId: null, studentIds: [] };
            const studentIds = dayData.studentIds || [];
            const coordinador = dayData.coordinadorId ? studentMap[dayData.coordinadorId] : null;

            let dayM = 0;
            let dayF = 0;
            studentIds.forEach(id => {
                const st = studentMap[id];
                if (st) {
                    if (this.getStudentGender(st) === 'F') dayF++;
                    else dayM++;
                }
            });

            html += `
                <div class="aseo-day-col" 
                     data-day="${dKey}"
                     ondragover="event.preventDefault(); this.style.borderColor='#0b4fa3';"
                     ondragleave="this.style.borderColor='#e2e8f0';"
                     ondrop="Views.EquiposTrabajo.handleAseoDrop(event, '${dKey}')">
                    
                    <!-- Header del Día (sobrio y formal) -->
                    <div class="aseo-day-header">
                        <span style="font-size: 11.5px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em;">
                            ${this.getDiaLabel(dKey)}
                        </span>
                        <span style="background: #e2e8f0; color: #334155; font-size: 10px; font-weight: 800; padding: 1px 7px; border-radius: 999px;">
                            ${studentIds.length}
                        </span>
                    </div>

                    <!-- CAJA DEL COORDINADOR DEL DÍA -->
                    <div class="aseo-coord-box" style="${coordinador ? 'border-left: 3px solid #0b4fa3; background: #f8fafc;' : 'background: #ffffff;'}">
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                            <div style="display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1;">
                                <i data-lucide="user-check" style="width: 13px; height: 13px; color: ${coordinador ? '#0b4fa3' : '#94a3b8'}; flex-shrink: 0;"></i>
                                <div style="min-width: 0; flex: 1;">
                                    ${coordinador ? `
                                        <div style="font-size: 11px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.15;">
                                            ${this.formatAseoStudentName(coordinador.nombreCompleto)}
                                        </div>
                                        <div style="font-size: 9px; color: #64748b; font-weight: 600; line-height: 1.1; text-transform: uppercase; letter-spacing: 0.03em;">Coordinador(a)</div>
                                    ` : `
                                        <div style="font-size: 10px; color: #94a3b8;">Sin coordinador asignado</div>
                                    `}
                                </div>
                            </div>
                            ${coordinador ? `
                                <button type="button" onclick="Views.EquiposTrabajo.toggleCoordinadorAseo('${dKey}', '${coordinador.id}')" style="background: none; border: none; font-size: 9.5px; font-weight: 700; color: #475569; cursor: pointer; text-decoration: underline; flex-shrink: 0; padding: 0;" title="Quitar rol">Quitar</button>
                            ` : ''}
                        </div>
                    </div>

                    <!-- LISTA DE ESTUDIANTES DEL DÍA -->
                    <div class="aseo-cards-container">
                        ${studentIds.length === 0 ? `
                            <div style="text-align: center; padding: 20px 8px; color: #94a3b8; font-size: 11px;">
                                <i data-lucide="inbox" style="width: 20px; height: 20px; opacity: 0.4; margin: 0 auto 4px auto; display: block;"></i>
                                Sin estudiantes asignados
                            </div>
                        ` : ''}

                        ${studentIds.map((id, sIdx) => {
                            const st = studentMap[id];
                            if (!st) return '';
                            const isCoord = dayData.coordinadorId === id;
                            const initials = this.getInitials(st.nombreCompleto);
                            const task = this.getAseoTask(sIdx);

                            return `
                                <div class="aseo-card-item"
                                     draggable="true"
                                     ondragstart="Views.EquiposTrabajo.handleAseoDragStart(event, '${st.id}', '${dKey}')"
                                     onclick="Views.EquiposTrabajo.openAseoStudentMenu('${dKey}', '${st.id}')"
                                     title="Toca para designar coordinador o mover de día"
                                     style="cursor: pointer; ${isCoord ? 'background: #f8fafc; border-color: #cbd5e1; border-left: 2.5px solid #0b4fa3;' : ''}">
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                        <div style="min-width: 0; flex: 1;">
                                            <div style="font-size: 12px; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25;">
                                                ${this.formatAseoStudentName(st.nombreCompleto)}
                                            </div>
                                            <div style="font-size: 10.5px; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; margin-top: 2px;" title="${task.label}">
                                                ${task.label}
                                            </div>
                                        </div>
                                        ${isCoord ? `<span style="font-size: 9.5px; font-weight: 800; color: #0b4fa3; background: #eff6ff; border: 1px solid #bfdbfe; padding: 2px 7px; border-radius: 999px; flex-shrink: 0;">Coord.</span>` : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        });

        html += `</div>`;

        // SECCIÓN INFERIOR COMPACTA: ALUMNOS SIN ASIGNAR
        const unassigned = this.aseoSchedule.unassigned || [];
        if (unassigned.length > 0) {
            html += `
                <div style="margin-top: 6px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0; font-size: 11px;">
                    <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                        <i data-lucide="info" style="width: 14px; height: 14px; color: #475569; flex-shrink: 0;"></i>
                        <span style="color: #334155; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${unassigned.length} estudiantes sin día asignado
                        </span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                        <button type="button" onclick="Views.EquiposTrabajo.distribuirAseoEquilibrado()" style="font-size: 10.5px; font-weight: 700; color: #0b4fa3; background: none; border: none; cursor: pointer; text-decoration: underline;">
                            Distribuir automáticamente
                        </button>
                    </div>
                </div>
            `;
        }

        html += `</div>${this.aseoSidePreview ? this.getAseoSidePreviewHtml() : ''}</div>`;

        return html;
    },

    handleAseoDragStart(e, studentId, sourceDay) {
        if (!e.dataTransfer) return;
        e.dataTransfer.setData('text/plain', JSON.stringify({ studentId, sourceDay }));
    },

    handleAseoDrop(e, targetDay) {
        e.preventDefault();
        try {
            const raw = e.dataTransfer.getData('text/plain');
            if (!raw) return;
            const data = JSON.parse(raw);
            if (data && data.studentId) {
                this.moveAseoStudent(data.studentId, targetDay);
                this.play('pop');
            }
        } catch (err) {
            console.warn('Error on Aseo drop:', err);
        }
    },

    async ejecutarImpresionAseo() {
        const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
        const sheet = document.querySelector('#aseo-print-preview-overlay .aseo-page-sheet');
        if (!isNative) {
            window.print();
            return;
        }
        if (!sheet) return;
        const btn = document.getElementById('aseo-pv-print-btn');
        const prevText = btn ? btn.textContent : 'Imprimir / PDF';
        if (btn) { btn.disabled = true; btn.textContent = 'Generando PDF...'; }
        try {
            if (window.Aula360Libs && typeof window.Aula360Libs.ensure === 'function') {
                await window.Aula360Libs.ensure('html2pdf');
            }
            if (typeof window.html2pdf === 'function') {
                const course = this.getActiveAseoCourse();
                const safeName = ('Horario_Aseo_' + (course?.grado || 'Grado')).replace(/[^a-zA-Z0-9_-]/g, '_') + '.pdf';
                const opt = {
                    margin: [8, 8, 8, 8],
                    filename: safeName,
                    image: { type: 'jpeg', quality: 0.96 },
                    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                    jsPDF: { unit: 'mm', format: 'letter', orientation: 'landscape' }
                };
                const dataUri = await window.html2pdf().set(opt).from(sheet).outputPdf('datauristring');
                const base64 = dataUri.split(',')[1];
                const fsPlugin = window.Capacitor?.Plugins?.Filesystem;
                const sharePlugin = window.Capacitor?.Plugins?.Share;
                if (fsPlugin && sharePlugin && base64) {
                    const saved = await fsPlugin.writeFile({
                        path: safeName,
                        data: base64,
                        directory: 'CACHE'
                    });
                    await sharePlugin.share({
                        title: 'Horario de Aseo',
                        text: 'Horario de Aseo listo para imprimir o guardar en PDF',
                        url: saved.uri,
                        dialogTitle: 'Imprimir o compartir PDF'
                    });
                    return;
                }
                await window.html2pdf().set(opt).from(sheet).save();
                if (window.UI) UI.toast('PDF generado correctamente', 'success');
                return;
            }
            window.print();
        } catch (err) {
            console.error('[Aseo PDF]', err);
            if (window.UI) UI.toast('No se pudo abrir el diálogo de PDF: ' + (err.message || err), 'error');
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = prevText; }
        }
    },

    cerrarVistaPreviaAseo() {
        const ov = document.getElementById('aseo-print-preview-overlay');
        if (ov) ov.remove();
        const st = document.getElementById('aseo-print-preview-styles');
        if (st) st.remove();
        document.body.classList.remove('a360-aseo-printing');
        if (this._aseoPreviewPopHandler) {
            window.removeEventListener('popstate', this._aseoPreviewPopHandler);
            this._aseoPreviewPopHandler = null;
        }
    },

    _buildAseoSheetData() {
        const course = this.getActiveAseoCourse() || {};
        const students = this.students || [];
        const studentMap = {};
        students.forEach(s => { studentMap[s.id] = s; });

        const dias = this.aseoSchedule.dias;
        const schedule = this.aseoSchedule.schedule;

        // Buscar datos oficiales del centro educativo (para nombre, director y docente)
        const normTxt = s => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const centros = (typeof Store !== 'undefined' && Store.data && Array.isArray(Store.data.centrosEducativos)) ? Store.data.centrosEducativos : [];
        const centroObj = centros.find(c =>
            (course.centroId && c.id === course.centroId) ||
            (course.centroEducativo && normTxt(c.nombre) === normTxt(course.centroEducativo))
        ) || null;

        const rawCentro = String(course.centroEducativo || centroObj?.nombre || '').trim();
        const cleanCentro = rawCentro
            .replace(/^(centro\s+de\s+educaci[oó]n\s+b[aá]sica(\s+gubernamental)?|c\.?\s*e\.?\s*b\.?\s*g?\.?)\s*/i, '')
            .trim();
        const headerCentro = cleanCentro
            ? `CENTRO DE EDUCACIÓN BÁSICA ${cleanCentro.toUpperCase()}`
            : 'CENTRO DE EDUCACIÓN BÁSICA';

        const anio = (typeof Store !== 'undefined' && Store.data?.configAcademica?.anio) || new Date().getFullYear() || 2026;

        const formatGradoMayus = (raw) => {
            const g = String(raw || '').trim();
            if (!g) return 'GRADO';
            const low = g.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const map = [
                [/^(1|1ro|1°|primero|primer)\b/, 'PRIMER GRADO'],
                [/^(2|2do|2°|segundo)\b/, 'SEGUNDO GRADO'],
                [/^(3|3ro|3°|tercero|tercer)\b/, 'TERCER GRADO'],
                [/^(4|4to|4°|cuarto)\b/, 'CUARTO GRADO'],
                [/^(5|5to|5°|quinto)\b/, 'QUINTO GRADO'],
                [/^(6|6to|6°|sexto)\b/, 'SEXTO GRADO'],
                [/^(7|7mo|7°|septimo)\b/, 'SÉPTIMO GRADO'],
                [/^(8|8vo|8°|octavo)\b/, 'OCTAVO GRADO'],
                [/^(9|9no|9°|noveno)\b/, 'NOVENO GRADO'],
                [/^(10|10mo|10°|decimo)\b/, 'DÉCIMO GRADO'],
                [/^(11|11vo|11°|undecimo)\b/, 'UNDÉCIMO GRADO'],
                [/^(12|12vo|12°|duodecimo)\b/, 'DUODÉCIMO GRADO']
            ];
            for (const [rx, label] of map) {
                if (rx.test(low)) return label;
            }
            return /grado/i.test(g) ? g.toUpperCase() : `${g.toUpperCase()} GRADO`;
        };
        const headerGrado = formatGradoMayus(course.grado);

        const docenteNombre = String(
            course.docente ||
            centroObj?.docente ||
            (typeof Store !== 'undefined' && Store.data?.perfilDocente?.nombre) ||
            'DOCENTE'
        ).trim();
        const directorNombre = String(
            course.director ||
            centroObj?.director ||
            'DIRECTOR(A) DEL CENTRO EDUCATIVO'
        ).trim();

        const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        const stripIcons = s => String(s || '')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
            .replace(/\s+/g, ' ')
            .trim();

        // Construir tabla matricial rígida: todas las columnas (20%) y todas las filas con medidas idénticas
        const coordRowCells = dias.map(dKey => {
            const dayData = schedule[dKey] || { coordinadorId: null, studentIds: [] };
            const coordinador = dayData.coordinadorId ? studentMap[dayData.coordinadorId] : null;
            return coordinador
                ? `<td><span style="display:block; font-size:0.85em; font-weight:700; opacity:0.8;">COORDINADOR(A)</span><strong>${esc(coordinador.nombreCompleto)}</strong></td>`
                : `<td style="color:#64748b; font-weight:500;">Sin coordinador</td>`;
        }).join('');

        const maxRows = Math.max(1, ...dias.map(dKey => (schedule[dKey]?.studentIds || []).length));
        let studentRowsHtml = '';
        for (let r = 0; r < maxRows; r++) {
            const cells = dias.map(dKey => {
                const studentIds = (schedule[dKey] && schedule[dKey].studentIds) ? schedule[dKey].studentIds : [];
                const id = studentIds[r];
                const st = id ? studentMap[id] : null;
                if (!st) return `<td>&nbsp;</td>`;
                const task = this.getAseoTask(r);
                const taskClean = stripIcons(task && task.label ? task.label : '');
                return `<td><span class="aseo-pv-name">${esc(st.nombreCompleto)}</span>${taskClean ? `<span class="aseo-pv-task">${esc(taskClean)}</span>` : ''}</td>`;
            }).join('');
            studentRowsHtml += `<tr class="aseo-pv-student-row">${cells}</tr>`;
        }

        const bodyRowsHtml = `<tr class="aseo-pv-coord-row">${coordRowCells}</tr>${studentRowsHtml}`;

        return { headerCentro, anio, headerGrado, bodyRowsHtml, docenteNombre, directorNombre, esc };
    },

    _buildAseoSheetInner(d) {
        const { headerCentro, anio, headerGrado, bodyRowsHtml, docenteNombre, directorNombre, esc } = d;
        return `
                    <div>
                        <div class="aseo-pv-header">
                            <h1 class="aseo-pv-centro">${esc(headerCentro)}</h1>
                            <div class="aseo-pv-title">HORARIO DE ASEO ${anio}</div>
                            <div class="aseo-pv-grado">${esc(headerGrado)}</div>
                        </div>

                        <div class="aseo-pv-table-wrap">
                            <table class="aseo-pv-table">
                                <thead>
                                    <tr>
                                        <th>LUNES</th>
                                        <th>MARTES</th>
                                        <th>MIÉRCOLES</th>
                                        <th>JUEVES</th>
                                        <th>VIERNES</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${bodyRowsHtml}
                                </tbody>
                            </table>
                        </div>

                        <div class="aseo-pv-note">
                            * Los miembros de cada comisión deben presentarse 15 minutos antes o permanecer después de clase para verificar el aseo completo del aula.
                        </div>
                    </div>

                    <div class="aseo-pv-signs">
                        <div class="aseo-pv-sign-block">
                            <div class="aseo-pv-sign-line">${esc(docenteNombre)}</div>
                            <div class="aseo-pv-sign-role">Docente</div>
                        </div>
                        <div class="aseo-pv-sign-block">
                            <div class="aseo-pv-sign-line">${esc(directorNombre)}</div>
                            <div class="aseo-pv-sign-role">Director(a) del Centro Educativo</div>
                        </div>
                    </div>
        `;
    },

    imprimirRolAseo() {
        const d = this._buildAseoSheetData();
        const { headerGrado, esc } = d;

        // Limpiar vista previa anterior si existiera
        this.cerrarVistaPreviaAseo();

        const styleEl = document.createElement('style');
        styleEl.id = 'aseo-print-preview-styles';
        styleEl.textContent = `
            #aseo-print-preview-overlay {
                position: fixed;
                inset: 0;
                z-index: 100050;
                background: #e2e8f0;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                font-family: 'Segoe UI', Arial, sans-serif;
            }
            .aseo-pv-toolbar {
                background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                color: #ffffff;
                padding: 10px 14px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                flex-shrink: 0;
                box-shadow: 0 2px 10px rgba(11,79,163,0.25);
            }
            .aseo-pv-btn {
                border: none;
                border-radius: 9px;
                padding: 8px 14px;
                font-size: 12.5px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .aseo-pv-btn-back { background: rgba(255,255,255,0.18); color: #ffffff; border: 1px solid rgba(255,255,255,0.3); }
            .aseo-pv-btn-print { background: #ffffff; color: #0b4fa3; box-shadow: 0 2px 8px rgba(15,23,42,0.15); }
            .aseo-pv-scroll {
                flex: 1;
                overflow: auto;
                padding: 14px;
                -webkit-overflow-scrolling: touch;
            }
            .aseo-page-sheet {
                width: 100%;
                max-width: 1020px;
                min-height: 620px;
                margin: 0 auto;
                background: #ffffff;
                color: #000000;
                padding: 26px 30px;
                border-radius: 8px;
                box-shadow: 0 12px 32px rgba(15,23,42,0.18);
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                box-sizing: border-box;
            }
            .aseo-pv-header {
                text-align: center;
                border-bottom: 2px solid #000000;
                padding-bottom: 10px;
                margin-bottom: 14px;
                text-transform: uppercase;
            }
            .aseo-pv-centro { font-size: 17px; font-weight: 900; margin: 0; letter-spacing: 0.03em; color: #000000; line-height: 1.25; }
            .aseo-pv-title { font-size: 14.5px; font-weight: 800; margin: 4px 0 0 0; letter-spacing: 0.04em; color: #000000; }
            .aseo-pv-grado { font-size: 13.5px; font-weight: 800; margin: 4px 0 0 0; letter-spacing: 0.05em; color: #000000; }
            .aseo-pv-table-wrap { width: 100%; overflow-x: auto; }
            .aseo-pv-table { width: 100%; min-width: 680px; border-collapse: collapse; table-layout: fixed; border: 1.5px solid #000000; }
            .aseo-pv-table th { width: 20%; height: 32px; border: 1px solid #000000; padding: 6px; font-size: 12px; font-weight: 900; text-transform: uppercase; background: #f3f4f6; color: #000000; text-align: center; box-sizing: border-box; }
            .aseo-pv-table td { width: 20%; border: 1px solid #000000; vertical-align: middle; padding: 6px 8px; font-size: 10.5px; color: #000000; box-sizing: border-box; word-wrap: break-word; overflow-wrap: anywhere; }
            .aseo-pv-coord-row td { height: 46px; background: #f8fafc; font-size: 10px; font-weight: 800; text-align: center; line-height: 1.25; }
            .aseo-pv-student-row td { height: 42px; line-height: 1.25; text-align: left; }
            .aseo-pv-name { font-weight: 700; color: #000000; display: block; }
            .aseo-pv-task { font-size: 9.5px; color: #333333; font-weight: 500; display: block; margin-top: 2px; }
            .aseo-pv-note { margin-top: 10px; font-size: 9.5px; color: #333333; font-style: italic; text-align: center; }
            .aseo-pv-signs { margin-top: 32px; display: flex; justify-content: space-around; align-items: flex-start; text-align: center; gap: 24px; flex-wrap: wrap; }
            .aseo-pv-sign-block { width: 240px; }
            .aseo-pv-sign-line { border-top: 1.5px solid #000000; padding-top: 5px; font-size: 11px; font-weight: 900; text-transform: uppercase; color: #000000; }
            .aseo-pv-sign-role { font-size: 9.5px; font-weight: 700; color: #333333; text-transform: uppercase; margin-top: 2px; letter-spacing: 0.03em; }
            @media print {
                @page { size: letter landscape; margin: 10mm; }
                body.a360-aseo-printing > *:not(#aseo-print-preview-overlay) { display: none !important; }
                #aseo-print-preview-overlay { position: static !important; background: #ffffff !important; overflow: visible !important; }
                .aseo-pv-toolbar { display: none !important; }
                .aseo-pv-scroll { padding: 0 !important; overflow: visible !important; }
                .aseo-page-sheet { max-width: none !important; width: 100% !important; min-height: auto !important; padding: 0 !important; box-shadow: none !important; border-radius: 0 !important; }
                .aseo-pv-table { min-width: 0 !important; }
            }
        `;
        document.head.appendChild(styleEl);

        const overlay = document.createElement('div');
        overlay.id = 'aseo-print-preview-overlay';
        overlay.innerHTML = `
            <div class="aseo-pv-toolbar">
                <button type="button" class="aseo-pv-btn aseo-pv-btn-back" onclick="Views.EquiposTrabajo.cerrarVistaPreviaAseo()">
                    ← Volver
                </button>
                <div style="font-size:12.5px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    Vista Previa · ${esc(headerGrado)}
                </div>
                <button type="button" id="aseo-pv-print-btn" class="aseo-pv-btn aseo-pv-btn-print" onclick="Views.EquiposTrabajo.ejecutarImpresionAseo()">
                    Imprimir / PDF
                </button>
            </div>
            <div class="aseo-pv-scroll">
                <div class="aseo-page-sheet">${this._buildAseoSheetInner(d)}</div>
            </div>
        `;

        document.body.classList.add('a360-aseo-printing');
        document.body.appendChild(overlay);

        // Manejar el botón Atrás de Android para cerrar solo la vista previa sin salir de la app
        try {
            history.pushState({ aseoPreview: true }, '');
            this._aseoPreviewPopHandler = () => {
                this.cerrarVistaPreviaAseo();
            };
            window.addEventListener('popstate', this._aseoPreviewPopHandler, { once: true });
        } catch (_) {}
    },

};
