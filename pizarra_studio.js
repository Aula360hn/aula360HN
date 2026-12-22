/**
 * PizarraStudio.js — Pizarra Digital Interactiva PRO (100% Móvil y Proyectable)
 * Aula 360 HN — Plantillas educativas (Mapa Conceptual, Cuadro Sinóptico, Cuadro Comparativo,
 * Ficha Bibliográfica, Ficha de Trabajo), Insertar imagen directo, Auto-formas, Regla, Transportador,
 * Notas adhesivas, Foco TV, Cortina, Puntero Láser temporal, 7 fondos escolares y Auto-guardado.
 */
(function () {
    const STORAGE_KEY = 'a360_pizarra_pro_v1';
    const COLORS = ['#0f172a', '#ef4444', '#2563eb', '#16a34a', '#f59e0b', '#9333ea', '#00b49c', '#ffffff'];
    const STICKY_COLORS = ['#fef08a', '#bae6fd', '#fbcfe8', '#bbf7d0'];
    const BACKGROUNDS = [
        { id: 'white', label: 'Blanca', preview: '#ffffff' },
        { id: 'green', label: 'Verde', preview: '#14532d' },
        { id: 'dark', label: 'Negra', preview: '#0f172a' },
        { id: 'grid', label: 'Cuadrícula', preview: '#f8fafc' },
        { id: 'cartesian', label: 'Cartesiano', preview: '#f8fafc' },
        { id: 'lined', label: 'Renglones', preview: '#fffdf7' },
        { id: 'staff', label: 'Pentagrama', preview: '#ffffff' }
    ];
    const TEMPLATES = [
        { id: 'none', label: 'En blanco', icon: 'file' },
        { id: 'plan_pizarra', label: 'Plan Pizarra (HN)', icon: 'columns-3' },
        { id: 'mapa', label: 'Mapa Conceptual', icon: 'git-fork' },
        { id: 'sinoptico', label: 'Cuadro Sinóptico', icon: 'braces' },
        { id: 'comparativo', label: 'Cuadro Comparativo', icon: 'table-2' },
        { id: 'bibliografica', label: 'Ficha Bibliográfica', icon: 'book-marked' },
        { id: 'trabajo', label: 'Ficha de Trabajo', icon: 'clipboard-list' }
    ];

    window.PizarraStudio = {
        state: {
            tool: 'select',       // 'select' | 'pen' | 'smart' | 'highlighter' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle' | 'triangle' | 'text' | 'laser'
            color: '#0f172a',
            size: 4,
            pages: [{ bg: 'white', template: 'none', tplData: {}, strokes: [], images: [], texts: [], stickies: [] }],
            pageIdx: 0,
            redoStacks: [[]],
            curtainOn: false,
            curtainPct: 45,
            spotlightOn: false,
            spotlightX: 0.5,
            spotlightY: 0.5,
            spotlightR: 95,
            rulerOn: false,
            ruler: { x: 40, y: 180, angle: 0 },
            protractorOn: false,
            protractor: { x: 70, y: 220, angle: 0 },
            immersive: false,
            activePopover: null,  // 'shapes' | 'colors' | 'bg' | 'tools' | 'templates' | 'plans' | null
            zoom: 1,
            panX: 0,
            panY: 0,
            projMode: 'canvas',   // 'cards' | 'canvas'
            projPlan: null,
            projDayIdx: 0,
            projCardIdx: 0,       // 0: Introducción | 1: Desarrollo | 2: Conclusión
            projTabView: 'card',  // 'card' | 'table'
            projFontScale: 1,
            projNavDir: '',
            projPages: {},
            projRedo: {}
        },

        _drawing: false,
        _currentStroke: null,
        _laserTrails: [],
        _laserRaf: null,
        _w: 360,
        _h: 640,

        _escHtml: function (s) {
            return String(s == null ? '' : s)
                .replace(/(^|[\s(\[¡¿])'([A-Za-z]+'[A-Za-z]+)'(?=[\s.,;:!?)\]]|$)/g, '$1$2')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        _curProjSlideKey: function () {
            const pId = (this.state.projPlan && this.state.projPlan.id) || 'default';
            return `proj_${pId}_d${this.state.projDayIdx || 0}_c${this.state.projCardIdx || 0}`;
        },

        _curRedoStack: function () {
            if (this.state.projMode === 'cards') {
                const k = this._curProjSlideKey();
                if (!Array.isArray(this.state.projRedo[k])) this.state.projRedo[k] = [];
                return this.state.projRedo[k];
            }
            if (!Array.isArray(this.state.redoStacks[this.state.pageIdx])) {
                this.state.redoStacks[this.state.pageIdx] = [];
            }
            return this.state.redoStacks[this.state.pageIdx];
        },

        _clearCurRedoStack: function () {
            if (this.state.projMode === 'cards') {
                this.state.projRedo[this._curProjSlideKey()] = [];
            } else {
                this.state.redoStacks[this.state.pageIdx] = [];
            }
        },

        _loadProjectionPlan: function () {
            let plan = null;
            let forceCards = false;
            try {
                const rawActive = localStorage.getItem('a360_pz_active_plan_v1');
                if (rawActive) {
                    const parsed = JSON.parse(rawActive);
                    if (parsed && (parsed.tema || parsed.asignatura || (Array.isArray(parsed.dias) && parsed.dias.length))) {
                        plan = parsed;
                        forceCards = Boolean(parsed.openProjection);
                        if (parsed.openProjection) {
                            parsed.openProjection = false;
                            localStorage.setItem('a360_pz_active_plan_v1', JSON.stringify(parsed));
                        }
                    }
                }
            } catch (_) {}

            if (!plan) {
                try {
                    const histRaw = localStorage.getItem('a360_planificaciones_v1');
                    const hist = histRaw ? JSON.parse(histRaw) : [];
                    if (Array.isArray(hist) && hist.length) {
                        const activeCourse = (window.Store && Store.getActiveCourse) ? Store.getActiveCourse() : null;
                        let picked = hist[0];
                        if (activeCourse && activeCourse.asignatura) {
                            const match = hist.find(p => p && p.meta && String(p.meta.asignatura || '').toLowerCase() === String(activeCourse.asignatura).toLowerCase());
                            if (match) picked = match;
                        }
                        if (picked && picked.meta) {
                            const m = picked.meta;
                            const dt = picked.data || {};
                            plan = {
                                id: picked.id || ('plan_' + Date.now()),
                                asignatura: m.asignatura || '',
                                grado: m.grado || '',
                                seccion: m.seccion || '',
                                parcial: m.parcial || '',
                                unidad: m.unidad || (m.unidadNum ? `Unidad ${m.unidadNum}` : ''),
                                fecha: m.fecha || '',
                                tema: (window.Views && Views.Planificacion && Views.Planificacion._formatTemaNatural)
                                    ? Views.Planificacion._formatTemaNatural(m.tema || '')
                                    : (m.tema || m.leccionTitulo || ''),
                                libro: m.libro || '',
                                paginas: m.paginas || '',
                                estandar: m.estandar || '',
                                expectativa: dt.expectativa || m.expectativa || '',
                                ejeTransversal: dt.ejeTransversal || (m.eje ? { nombre: m.eje } : null),
                                contenidos: dt.contenidos || null,
                                indicadores: Array.isArray(dt.indicadores) ? dt.indicadores : [],
                                evaluacion: dt.evaluacion || null,
                                dias: Array.isArray(dt.dias) ? dt.dias : [],
                                planPizarra: dt.planPizarra || {},
                                capsulasTeoricas: m.capsulasTeoricas || null,
                                evaluacionJson: m.evaluacionJson || null
                            };
                        }
                    }
                } catch (_) {}
            }

            this.state.projPlan = plan;
            this.state.projDayIdx = (plan && typeof plan.dayIdx === 'number') ? plan.dayIdx : 0;
            this.state.projCardIdx = (plan && typeof plan.cardIdx === 'number') ? plan.cardIdx : 0;
            this.state.projTabView = 'card';
            this.state.projMode = (plan && (forceCards || plan)) ? 'cards' : 'canvas';
            try {
                const rawProjPages = localStorage.getItem('a360_pz_proj_notes_v1');
                const parsedPages = rawProjPages ? JSON.parse(rawProjPages) : {};
                if (parsedPages && typeof parsedPages === 'object') this.state.projPages = parsedPages;
            } catch (_) {}
        },

        _loadSaved: function () {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const data = JSON.parse(raw);
                    if (data && Array.isArray(data.pages) && data.pages.length > 0) {
                        this.state.pages = data.pages.map(p => ({
                            bg: p.bg || 'white',
                            template: p.template || 'none',
                            tplData: p.tplData && typeof p.tplData === 'object' ? p.tplData : {},
                            strokes: Array.isArray(p.strokes) ? p.strokes : [],
                            images: [],
                            texts: Array.isArray(p.texts) ? p.texts : [],
                            stickies: Array.isArray(p.stickies) ? p.stickies : []
                        }));
                        this.state.pageIdx = Math.min(data.pageIdx || 0, this.state.pages.length - 1);
                        this.state.redoStacks = this.state.pages.map(() => []);
                    }
                }
            } catch (_) {}
            this._loadProjectionPlan();
        },

        _saveDebounced: function () {
            clearTimeout(this._saveTimer);
            this._saveTimer = setTimeout(() => {
                try {
                    const cleanPages = this.state.pages.map(p => ({
                        bg: p.bg,
                        template: p.template || 'none',
                        tplData: p.tplData || {},
                        strokes: p.strokes || [],
                        texts: p.texts || [],
                        stickies: p.stickies || []
                    }));
                    localStorage.setItem(STORAGE_KEY, JSON.stringify({
                        pageIdx: this.state.pageIdx,
                        pages: cleanPages
                    }));
                    if (this.state.projPages && typeof this.state.projPages === 'object') {
                        const cleanProj = {};
                        Object.keys(this.state.projPages).slice(-24).forEach(k => {
                            const pg = this.state.projPages[k];
                            if (pg) {
                                cleanProj[k] = {
                                    bg: pg.bg || 'white',
                                    strokes: pg.strokes || [],
                                    texts: pg.texts || [],
                                    stickies: pg.stickies || []
                                };
                            }
                        });
                        localStorage.setItem('a360_pz_proj_notes_v1', JSON.stringify(cleanProj));
                    }
                } catch (_) {}
            }, 400);
        },

        initInContainer: function () {
            this._loadSaved();
            this.injectStyles();
            const old = document.getElementById('a360-pizarra-overlay');
            if (old) old.remove();

            const overlay = document.createElement('div');
            overlay.id = 'a360-pizarra-overlay';
            overlay.className = 'pz-overlay';
            overlay.innerHTML = this.buildHTML();
            document.body.appendChild(overlay);

            this._bindCanvasEvents();
            this._bindPanZoom();
            this._bindCurtainDrag();
            this._bindSpotlightDrag();
            this._bindGeometryWidgets();
            this._bindProjectionGestures();
            this._resizeCanvas();
            this.renderProjectionStage();
            this.renderTopicBar();
            this.renderStickies();
            this.syncUI();
            if (window.lucide) lucide.createIcons();

            this._lastWinW = window.innerWidth;
            window.removeEventListener('resize', this._onWinResize);
            window.removeEventListener('keydown', this._onProjKey);
            this._onWinResize = () => {
                // Ignorar el resize vertical provocado por el teclado móvil mientras el usuario escribe
                const ae = document.activeElement;
                const isTyping = ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT') && ae.closest('#a360-pizarra-overlay');
                if (isTyping && Math.abs(window.innerWidth - (this._lastWinW || 0)) < 24) return;
                this._lastWinW = window.innerWidth;
                clearTimeout(this._resTimer);
                this._resTimer = setTimeout(() => this._resizeCanvas(), 90);
            };
            this._onProjKey = (e) => {
                const ov = document.getElementById('a360-pizarra-overlay');
                if (!ov) return;
                const ae = document.activeElement;
                if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
                if (e.key === 'ArrowRight') { e.preventDefault(); this.navRight(); }
                else if (e.key === 'ArrowLeft') { e.preventDefault(); this.navLeft(); }
            };
            window.addEventListener('resize', this._onWinResize);
            window.addEventListener('keydown', this._onProjKey);
        },

        close: function () {
            this._saveDebounced();
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
            window.removeEventListener('resize', this._onWinResize);
            window.removeEventListener('keydown', this._onProjKey);
            if (this._laserRaf) cancelAnimationFrame(this._laserRaf);
            if (window.Views && Views.Pizarra360 && Views.Pizarra360.state && Views.Pizarra360.state.activeTool) {
                Views.Pizarra360.closeTool();
            }
            const overlay = document.getElementById('a360-pizarra-overlay');
            if (overlay) overlay.remove();
            if (window.Router) {
                if (Router._history && Router._history.length > 0) Router.goBack();
                else Router.navigate('panel');
            }
        },

        injectStyles: function () {
            let st = document.getElementById('a360-pizarra-css');
            if (!st) {
                st = document.createElement('style');
                st.id = 'a360-pizarra-css';
                document.head.appendChild(st);
            }
            st.textContent = `
                body[data-a360-route="pizarra"] .course-selector,
                body[data-a360-route="pizarra"] #a360-mobile-bottom-nav,
                body[data-a360-route="pizarra"] .scroll-to-bottom,
                body[data-a360-route="pizarra"] .scroll-to-top { display: none !important; }
                .pz-overlay {
                    position: fixed; inset: 0; z-index: 99950;
                    display: flex; flex-direction: column;
                    background: #ffffff; color: #0f172a;
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                    user-select: none; -webkit-user-select: none; overflow: hidden;
                }
                .pz-header {
                    display: flex; align-items: center; justify-content: space-between; gap: 4px;
                    padding: calc(env(safe-area-inset-top, 0px) + 5px) 6px 5px;
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 58%, #00b49c 100%);
                    color: #ffffff; flex-shrink: 0; z-index: 30;
                    box-shadow: 0 3px 12px rgba(11, 79, 163, 0.22);
                    overflow: hidden;
                }
                .pz-hdr-group { display: flex; align-items: center; gap: 3px; flex-shrink: 0; }
                .pz-hbtn {
                    width: 31px; height: 31px; border-radius: 9px;
                    border: 1px solid rgba(255,255,255,0.28);
                    background: rgba(255,255,255,0.16); color: #ffffff;
                    display: inline-flex; align-items: center; justify-content: center;
                    cursor: pointer; padding: 0; flex-shrink: 0;
                }
                .pz-hbtn:active { transform: scale(0.93); }
                .pz-hbtn.active { background: #ffffff; color: #0e7490; border-color: #ffffff; }
                .pz-page-pill {
                    display: inline-flex; align-items: center; gap: 2px;
                    background: rgba(15,23,42,0.26); border: 1px solid rgba(255,255,255,0.22);
                    border-radius: 999px; padding: 2px 4px; font-size: 11.5px; font-weight: 800;
                    font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0;
                }
                .pz-page-pill span { padding: 0 3px; white-space: nowrap; }
                .pz-page-pill button {
                    background: transparent; border: none; color: #ffffff;
                    width: 22px; height: 22px; border-radius: 50%; cursor: pointer;
                    display: inline-flex; align-items: center; justify-content: center; font-weight: 900; padding: 0;
                }
                .pz-stage {
                    position: relative; flex: 1; width: 100%; overflow: hidden;
                    touch-action: none; background: #e2e8f0;
                }
                #pz-viewport {
                    position: absolute; inset: 0; width: 100%; height: 100%;
                    transform-origin: 0 0; will-change: transform;
                }
                .pz-zoom-pill {
                    position: absolute; left: 10px; top: 10px; z-index: 14;
                    display: none; align-items: center; gap: 6px;
                    background: rgba(15, 23, 42, 0.86); color: #ffffff;
                    border: 1px solid rgba(255,255,255,0.22); border-radius: 999px;
                    padding: 4px 10px; font-size: 11px; font-weight: 800;
                    cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,0.28);
                }
                .pz-zoom-pill.open { display: inline-flex; }
                .pz-canvas {
                    position: absolute; inset: 0; width: 100%; height: 100%;
                    display: block; touch-action: none;
                }
                #pz-bg-canvas { z-index: 1; pointer-events: none; }
                #pz-draw-canvas { z-index: 2; }
                #pz-temp-canvas { z-index: 3; pointer-events: none; }
                #pz-laser-canvas { z-index: 4; pointer-events: none; }
                #pz-tpl-layer { position: absolute; inset: 0; z-index: 5; pointer-events: none; overflow: hidden; }
                #pz-tpl-layer.pz-drawing-pass * { pointer-events: none !important; }
                #pz-stickies-layer { position: absolute; inset: 0; z-index: 6; pointer-events: none; }

                /* Campos editables de plantillas + controles dinámicos */
                .pz-tpl-field {
                    position: absolute; box-sizing: border-box; margin: 0;
                    background: transparent; border: 1.5px solid transparent; border-radius: 8px;
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                    resize: none; outline: none; overflow: auto;
                    pointer-events: auto; user-select: text; -webkit-user-select: text;
                    padding: 4px 6px; line-height: 1.25;
                }
                .pz-tpl-field:focus {
                    border-color: #00b49c;
                    background: rgba(0, 180, 156, 0.08);
                }
                .pz-tpl-field::placeholder { opacity: 0.62; font-weight: 600; }
                .pz-tpl-lbl {
                    position: absolute; pointer-events: none;
                    font-size: 9.5px; font-weight: 800; letter-spacing: 0.3px;
                    text-transform: uppercase; opacity: 0.85;
                }
                .pz-tpl-ctrl {
                    position: absolute; right: 10px; bottom: 10px; z-index: 12;
                    display: none; align-items: center; gap: 5px;
                    background: rgba(15, 23, 42, 0.9); color: #ffffff;
                    border: 1px solid rgba(255,255,255,0.2); border-radius: 999px;
                    padding: 4px 8px; box-shadow: 0 6px 18px rgba(0,0,0,0.3);
                    pointer-events: auto; font-size: 11px; font-weight: 700;
                }
                .pz-tpl-ctrl.open { display: inline-flex; }
                .pz-tpl-cbtn {
                    width: 24px; height: 24px; border-radius: 50%; border: none;
                    background: rgba(255,255,255,0.18); color: #ffffff;
                    font-size: 15px; font-weight: 900; line-height: 1;
                    display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
                }
                .pz-tpl-cbtn.plus { background: #00b49c; }
                .pz-tpl-cbtn:active { transform: scale(0.92); }

                /* Aviso de orientación horizontal obligatoria en celulares verticales */
                .pz-rotate-guard {
                    display: none; position: fixed; inset: 0; z-index: 9990;
                    background: linear-gradient(155deg, #0b4fa3 0%, #0f172a 100%);
                    color: #ffffff; flex-direction: column; align-items: center; justify-content: center;
                    text-align: center; padding: 28px 24px; gap: 14px;
                }
                .pz-rotate-icon {
                    width: 66px; height: 66px; border-radius: 18px;
                    background: rgba(0, 180, 156, 0.2); border: 2px solid #5eead4;
                    display: flex; align-items: center; justify-content: center; color: #5eead4;
                    animation: pzTiltPhone 2.2s ease-in-out infinite;
                }
                @keyframes pzTiltPhone {
                    0%, 20% { transform: rotate(0deg); }
                    55%, 80% { transform: rotate(-90deg); }
                    100% { transform: rotate(0deg); }
                }
                @media (orientation: portrait) and (max-width: 767px) {
                    .pz-overlay:not(.pz-allow-portrait) .pz-rotate-guard { display: flex; }
                }

                /* Notas adhesivas e imágenes interactivas (seleccionar, mover, redimensionar, borrar) */
                .pz-sticky {
                    position: absolute; width: 145px; min-height: 92px; padding: 8px 10px 10px;
                    border-radius: 10px; box-shadow: 0 8px 20px rgba(15,23,42,0.22);
                    pointer-events: auto; touch-action: none; cursor: move;
                    display: flex; flex-direction: column; gap: 4px;
                    border: 2px solid rgba(15,23,42,0.12); transition: border-color 0.12s;
                }
                .pz-sticky.selected { border: 2.5px dashed #008ca8; box-shadow: 0 0 0 3px rgba(0,180,156,0.25), 0 10px 24px rgba(15,23,42,0.28); }
                .pz-sticky-top { display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 800; color: rgba(15,23,42,0.55); }
                .pz-sticky-del { background: #ef4444; border: none; color: #ffffff; width: 22px; height: 22px; border-radius: 50%; font-size: 13px; font-weight: 900; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
                .pz-sticky-txt { font-size: 13px; font-weight: 700; color: #0f172a; line-height: 1.3; word-break: break-word; }

                .pz-img-box {
                    position: absolute; pointer-events: auto; touch-action: none; cursor: move;
                    border: 2px solid transparent; border-radius: 8px;
                    box-shadow: 0 6px 18px rgba(15,23,42,0.16);
                }
                .pz-img-box.selected {
                    border: 2.5px dashed #008ca8;
                    box-shadow: 0 0 0 3px rgba(0,180,156,0.28), 0 10px 26px rgba(15,23,42,0.24);
                }
                .pz-img-box img { width: 100%; height: 100%; object-fit: contain; display: block; border-radius: 6px; pointer-events: none; }
                .pz-img-del {
                    position: absolute; top: -11px; right: -11px; width: 26px; height: 26px;
                    border-radius: 50%; border: 2px solid #ffffff; background: #ef4444; color: #ffffff;
                    font-size: 13px; font-weight: 900; display: none; align-items: center; justify-content: center;
                    cursor: pointer; box-shadow: 0 3px 10px rgba(0,0,0,0.3);
                }
                .pz-img-resize {
                    position: absolute; bottom: -11px; right: -11px; width: 26px; height: 26px;
                    border-radius: 50%; border: 2px solid #ffffff; background: #008ca8; color: #ffffff;
                    font-size: 12px; font-weight: 900; display: none; align-items: center; justify-content: center;
                    cursor: nwse-resize; touch-action: none; box-shadow: 0 3px 10px rgba(0,0,0,0.3);
                }
                .pz-img-box.selected .pz-img-del,
                .pz-img-box.selected .pz-img-resize { display: inline-flex; }

                /* Cuadros de texto movibles, redimensionables y editables */
                .pz-text-box {
                    position: absolute; pointer-events: auto; touch-action: none; cursor: move;
                    padding: 4px 8px; border-radius: 8px; border: 2px solid transparent;
                    font-weight: 800; line-height: 1.25; white-space: pre-wrap; max-width: 86%;
                }
                .pz-text-box.selected {
                    border: 2px dashed #008ca8; background: rgba(0,180,156,0.08);
                }
                .pz-text-box .pz-img-del,
                .pz-text-box .pz-img-resize { display: none; }
                .pz-text-box.selected .pz-img-del,
                .pz-text-box.selected .pz-img-resize { display: inline-flex; }
                .pz-txt-edit {
                    position: absolute; top: -11px; left: -11px; width: 24px; height: 24px;
                    border-radius: 50%; border: 2px solid #ffffff; background: #0b4fa3; color: #ffffff;
                    font-size: 11px; font-weight: 900; display: none; align-items: center; justify-content: center;
                    cursor: pointer; box-shadow: 0 3px 10px rgba(0,0,0,0.28);
                }
                .pz-text-box.selected .pz-txt-edit { display: inline-flex; }

                .pz-web-results { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; max-height: 185px; overflow-y: auto; }
                .pz-web-thumb { aspect-ratio: 4/3; border-radius: 8px; overflow: hidden; border: 1.5px solid #334155; background: #0f172a; cursor: pointer; padding: 0; }
                .pz-web-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }

                /* Herramientas geométricas */
                .pz-geo { position: absolute; z-index: 12; display: none; touch-action: none; transform-origin: center center; }
                .pz-geo.open { display: block; }
                .pz-ruler-body {
                    width: 260px; height: 50px; border-radius: 8px;
                    background: rgba(254, 243, 199, 0.9); border: 2px solid #d97706;
                    box-shadow: 0 8px 22px rgba(15,23,42,0.25);
                    position: relative; cursor: move; backdrop-filter: blur(4px);
                }
                .pz-geo-ctrl { position: absolute; right: -12px; top: -12px; display: flex; gap: 4px; }
                .pz-geo-btn {
                    width: 26px; height: 26px; border-radius: 50%; border: 2px solid #ffffff;
                    background: #0b4fa3; color: #ffffff; font-size: 12px; font-weight: 900;
                    display: inline-flex; align-items: center; justify-content: center;
                    cursor: grab; touch-action: none; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                }
                .pz-geo-angle {
                    position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%);
                    background: rgba(15,23,42,0.82); color: #5eead4; font-size: 11px; font-weight: 800;
                    padding: 2px 8px; border-radius: 999px; pointer-events: none;
                }
                .pz-protractor-body { width: 220px; height: 118px; position: relative; cursor: move; }

                /* Foco y Cortina */
                .pz-spotlight { position: absolute; inset: 0; z-index: 15; display: none; touch-action: none; cursor: move; }
                .pz-spotlight.open { display: block; }
                .pz-curtain {
                    position: absolute; left: 0; right: 0; top: 0; z-index: 16;
                    background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
                    display: none; flex-direction: column; justify-content: flex-end; align-items: center;
                    border-bottom: 3px solid #00b49c; box-shadow: 0 8px 24px rgba(15,23,42,0.35);
                }
                .pz-curtain.open { display: flex; }
                .pz-curtain-handle {
                    margin-bottom: -16px; background: #008ca8; color: #ffffff;
                    border: 2px solid #ffffff; border-radius: 999px;
                    padding: 4px 16px; font-size: 11px; font-weight: 800;
                    cursor: ns-resize; touch-action: none; box-shadow: 0 4px 12px rgba(0,0,0,0.28);
                }

                /* Barra inferior compacta (scroll horizontal suave si la pantalla es muy estrecha) */
                .pz-footer {
                    position: relative; z-index: 30; flex-shrink: 0;
                    background: #ffffff; border-top: 1px solid #e2e8f0;
                    padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px));
                    display: flex; align-items: center; justify-content: space-between; gap: 3px;
                    box-shadow: 0 -4px 14px rgba(15,23,42,0.06);
                    overflow-x: auto;
                }
                .pz-tool {
                    flex: 1 0 34px; max-width: 44px; height: 36px; border-radius: 10px;
                    border: 1px solid transparent; background: #f8fafc; color: #334155;
                    display: inline-flex; align-items: center; justify-content: center;
                    cursor: pointer; position: relative; transition: all 0.14s ease; padding: 0;
                }
                .pz-tool.active {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%);
                    color: #ffffff; box-shadow: 0 3px 10px rgba(0,140,168,0.28);
                }
                .pz-color-dot {
                    width: 20px; height: 20px; border-radius: 50%;
                    border: 2.5px solid #cbd5e1; box-shadow: 0 1px 4px rgba(0,0,0,0.2);
                }

                /* Popovers */
                .pz-popover {
                    position: absolute; left: 50%; bottom: calc(54px + env(safe-area-inset-bottom, 0px));
                    transform: translateX(-50%); z-index: 40;
                    width: calc(100% - 18px); max-width: 420px;
                    max-height: calc(100vh - 110px); overflow-y: auto;
                    background: #1e293b; color: #f8fafc;
                    border: 1px solid rgba(255,255,255,0.12); border-radius: 16px;
                    padding: 10px 12px; box-shadow: 0 16px 40px rgba(15,23,42,0.45);
                    display: none; flex-direction: column; gap: 8px;
                }
                .pz-popover.open { display: flex; }
                .pz-pop-title {
                    display: flex; align-items: center; justify-content: space-between;
                    font-size: 11.5px; font-weight: 800; text-transform: uppercase;
                    letter-spacing: 0.4px; color: #94a3b8;
                }
                .pz-swatches { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
                .pz-swatch {
                    height: 30px; border-radius: 8px; border: 2px solid rgba(255,255,255,0.25);
                    cursor: pointer; display: flex; align-items: center; justify-content: center;
                    font-size: 13px; font-weight: 900;
                }
                .pz-swatch.active { border-color: #5eead4; transform: scale(1.08); }
                .pz-grid-opts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
                .pz-grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px; }
                .pz-opt-btn {
                    background: #0f172a; border: 1px solid #334155; color: #f8fafc;
                    border-radius: 10px; padding: 9px 6px; font-size: 11.5px; font-weight: 700;
                    display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer;
                    text-align: center;
                }
                .pz-opt-btn.active { border-color: #00b49c; background: rgba(0,140,168,0.28); color: #5eead4; }

                /* Input modal */
                .pz-text-modal {
                    position: absolute; left: 50%; top: 18%; transform: translateX(-50%);
                    z-index: 50; width: calc(100% - 28px); max-width: 340px;
                    background: #1e293b; border: 1px solid #00b49c; border-radius: 14px;
                    padding: 12px; box-shadow: 0 18px 42px rgba(0,0,0,0.45);
                    display: none; flex-direction: column; gap: 9px;
                }
                .pz-text-modal.open { display: flex; }
                .pz-text-input {
                    width: 100%; box-sizing: border-box;
                    background: #0f172a !important; color: #ffffff !important;
                    -webkit-text-fill-color: #ffffff !important; caret-color: #5eead4 !important;
                    border: 1px solid #475569; border-radius: 10px; padding: 10px 12px;
                    font-size: 15px; font-weight: 700; outline: none;
                }

                /* Modo 100% pantalla completa */
                .pz-overlay.immersive .pz-header,
                .pz-overlay.immersive .pz-footer,
                .pz-overlay.immersive .pz-topic-bar,
                .pz-overlay.immersive .pz-popover { display: none !important; }
                .pz-overlay.pz-proj-active .pz-rotate-guard { display: none !important; }
                .pz-overlay.pz-proj-active.pz-proj-scroll #pz-draw-canvas { pointer-events: none !important; }
                .pz-exit-immersive {
                    position: absolute; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px));
                    z-index: 35; width: 40px; height: 40px; border-radius: 50%;
                    background: rgba(15,23,42,0.55); color: #ffffff; border: 1px solid rgba(255,255,255,0.3);
                    display: none; align-items: center; justify-content: center; cursor: pointer;
                    backdrop-filter: blur(6px);
                }
                .pz-overlay.immersive .pz-exit-immersive { display: inline-flex; }

                /* Selector de modo en Header */
                .pz-mode-seg {
                    display: inline-flex; align-items: center; gap: 2px;
                    background: rgba(15,23,42,0.28); border: 1px solid rgba(255,255,255,0.22);
                    border-radius: 999px; padding: 2px; flex-shrink: 0;
                }
                .pz-mode-btn {
                    border: none; background: transparent; color: rgba(255,255,255,0.86);
                    border-radius: 999px; padding: 4px 9px; font-size: 11px; font-weight: 800;
                    cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
                    transition: all 0.14s ease;
                }
                .pz-mode-btn.active { background: #ffffff; color: #0b4fa3; box-shadow: 0 2px 6px rgba(0,0,0,0.16); }

                /* Capa de Proyección por Tarjetas Separadas */
                .pz-overlay.pz-proj-scroll .pz-stage { touch-action: pan-y !important; }
                .pz-overlay.pz-proj-scroll #pz-viewport { transform: none !important; }
                .pz-overlay.pz-proj-scroll #pz-draw-canvas { pointer-events: none !important; }
                .pz-proj-layer {
                    position: absolute; inset: 0; z-index: 2; display: none;
                    flex-direction: column; overflow-y: scroll; overflow-x: hidden;
                    -webkit-overflow-scrolling: touch; overscroll-behavior-y: contain;
                    scrollbar-gutter: stable; scrollbar-width: auto;
                    scrollbar-color: rgba(11,79,163,0.58) rgba(148,163,184,0.18);
                    padding: 8px 46px 16px 40px;
                    box-sizing: border-box; pointer-events: auto; touch-action: pan-y;
                }
                .pz-proj-layer::-webkit-scrollbar { width: 8px; display: block; }
                .pz-proj-layer::-webkit-scrollbar-track { background: rgba(148,163,184,0.20); border-radius: 999px; }
                .pz-proj-layer::-webkit-scrollbar-thumb {
                    background: rgba(11,79,163,0.58); border-radius: 999px;
                    border: 1.5px solid transparent; background-clip: content-box;
                }
                .pz-proj-layer::-webkit-scrollbar-thumb:hover { background: #008ca8; }
                .pz-overlay.pz-proj-active .pz-proj-layer { display: flex; }
                .pz-proj-top {
                    display: flex; align-items: center; justify-content: space-between; gap: 6px;
                    flex-wrap: wrap; max-width: 920px; width: 100%; margin: 0 auto 7px; flex-shrink: 0;
                }
                .pz-proj-tabs {
                    display: inline-flex; align-items: center; gap: 3px; flex-wrap: wrap;
                    background: rgba(255,255,255,0.88); border: 1px solid #cbd5e1;
                    padding: 2.5px; border-radius: 999px; backdrop-filter: blur(8px);
                }
                .pz-proj-tab {
                    border: none; background: transparent; color: #475569; border-radius: 999px;
                    padding: 4px 9px; font-size: 11px; font-weight: 800; cursor: pointer;
                    transition: all 0.14s ease; white-space: nowrap;
                }
                .pz-proj-tab.active {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%);
                    color: #ffffff; box-shadow: 0 3px 9px rgba(11,79,163,0.22);
                }
                .pz-proj-controls {
                    display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap;
                }
                .pz-proj-mini-btn {
                    border: 1px solid #cbd5e1; background: rgba(255,255,255,0.92); color: #0f172a;
                    border-radius: 999px; padding: 4px 8px; font-size: 10.5px; font-weight: 800;
                    cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
                }
                .pz-proj-mini-btn.active {
                    background: #0f172a; color: #5eead4; border-color: #0f172a;
                }
                .pz-proj-slide-viewport {
                    position: relative; width: 100%; max-width: 920px; margin: 0 auto;
                    flex: 1 0 auto; overflow-x: clip;
                }
                .pz-proj-card-wrap {
                    position: relative; width: 100%; max-width: 920px; margin: 0 auto;
                    display: flex; flex-direction: column; justify-content: flex-start;
                    will-change: transform;
                }
                .pz-proj-ghost {
                    position: absolute !important; top: 0; left: 0; right: 0; width: 100%;
                    margin: 0 !important; pointer-events: none !important; z-index: 4;
                    will-change: transform;
                }
                @keyframes pzEnterFromRight {
                    from { transform: translate3d(104%, 0, 0); }
                    to { transform: translate3d(0, 0, 0); }
                }
                @keyframes pzEnterFromLeft {
                    from { transform: translate3d(-104%, 0, 0); }
                    to { transform: translate3d(0, 0, 0); }
                }
                @keyframes pzExitToLeft {
                    from { transform: translate3d(0, 0, 0); }
                    to { transform: translate3d(-104%, 0, 0); }
                }
                @keyframes pzExitToRight {
                    from { transform: translate3d(0, 0, 0); }
                    to { transform: translate3d(104%, 0, 0); }
                }
                .pz-anim-in-right { animation: pzEnterFromRight 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform; }
                .pz-anim-in-left { animation: pzEnterFromLeft 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform; }
                .pz-anim-out-left { animation: pzExitToLeft 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform; }
                .pz-anim-out-right { animation: pzExitToRight 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; will-change: transform; }
                #pz-viewport.pz-stage-anim-right { animation: pzEnterFromRight 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; }
                #pz-viewport.pz-stage-anim-left { animation: pzEnterFromLeft 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; }
                .pz-proj-card {
                    border-radius: 16px; border: 1.5px solid rgba(148,163,184,0.34);
                    background: rgba(255,255,255,0.94); backdrop-filter: blur(8px);
                    box-shadow: 0 10px 26px rgba(15,23,42,0.10); padding: 12px 14px;
                    display: flex; flex-direction: column; gap: 9px; box-sizing: border-box;
                    width: 100%; overflow-wrap: anywhere; word-break: break-word;
                }
                .pz-proj-card.is-dark {
                    background: rgba(15,23,42,0.88); border-color: rgba(94,234,212,0.28); color: #f8fafc;
                }
                @media (prefers-reduced-motion: reduce) {
                    .pz-anim-in-right, .pz-anim-in-left, .pz-anim-out-left, .pz-anim-out-right,
                    #pz-viewport.pz-stage-anim-right, #pz-viewport.pz-stage-anim-left { animation: none !important; }
                }
                .pz-proj-card-hdr {
                    display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;
                    flex-wrap: wrap; border-bottom: 1.5px solid rgba(148,163,184,0.24); padding-bottom: 8px;
                }
                .pz-proj-badge {
                    display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px;
                    border-radius: 999px; font-size: 10px; font-weight: 900; letter-spacing: 0.04em;
                    text-transform: uppercase;
                }
                .pz-proj-title {
                    font-size: calc(14px * var(--pz-fs, 1)); font-weight: 800; line-height: 1.24;
                    margin: 4px 0 2px; overflow-wrap: anywhere; word-break: break-word;
                }
                .pz-proj-meta {
                    font-size: calc(11px * var(--pz-fs, 1)); font-weight: 700; opacity: 0.78;
                    line-height: 1.3; overflow-wrap: anywhere;
                }
                .pz-proj-blocks {
                    display: grid; gap: 8px;
                }
                .pz-proj-block {
                    border-radius: 12px; padding: 9px 11px; border: 1px solid rgba(148,163,184,0.28);
                    background: rgba(248,250,252,0.84); line-height: 1.44;
                    font-size: calc(12.5px * var(--pz-fs, 1)); overflow-wrap: anywhere; word-break: break-word;
                }
                .pz-proj-card.is-dark .pz-proj-block {
                    background: rgba(30,41,59,0.72); border-color: rgba(148,163,184,0.25); color: #f1f5f9;
                }
                .pz-proj-block-lbl {
                    font-size: calc(10px * var(--pz-fs, 1)); font-weight: 900; text-transform: uppercase;
                    letter-spacing: 0.05em; color: #0b4fa3; margin-bottom: 4px;
                    display: flex; align-items: center; gap: 6px;
                }
                .pz-proj-card.is-dark .pz-proj-block-lbl { color: #5eead4; }
                .pz-proj-tbl-wrap { width: 100%; overflow-x: auto; border-radius: 12px; border: 1px solid rgba(148,163,184,0.34); }
                .pz-proj-tbl {
                    width: 100%; border-collapse: collapse; font-size: calc(11.5px * var(--pz-fs, 1)); line-height: 1.35;
                }
                .pz-proj-tbl th {
                    background: linear-gradient(135deg, #0b4fa3 0%, #008ca8 100%); color: #ffffff;
                    font-weight: 800; text-align: left; padding: 7px 9px; white-space: nowrap;
                }
                .pz-proj-tbl td {
                    padding: 7px 9px; border-top: 1px solid rgba(148,163,184,0.28); vertical-align: top;
                    background: rgba(255,255,255,0.75); color: #0f172a; overflow-wrap: anywhere;
                }
                .pz-proj-card.is-dark .pz-proj-tbl td { background: rgba(15,23,42,0.65); color: #f8fafc; }

                /* Entradas laterales a pantalla derecha / izquierda */
                .pz-edge-nav {
                    position: absolute; top: 50%; transform: translateY(-50%); z-index: 18;
                    display: none; align-items: center; gap: 4px;
                    background: rgba(15,23,42,0.82); color: #ffffff;
                    border: 1.5px solid rgba(255,255,255,0.28); border-radius: 999px;
                    padding: 8px 9px; cursor: pointer; backdrop-filter: blur(8px);
                    box-shadow: 0 8px 22px rgba(15,23,42,0.28); transition: transform 0.14s ease, background 0.14s ease;
                    pointer-events: auto;
                }
                .pz-edge-nav:hover { background: #0b4fa3; }
                .pz-edge-nav:active { transform: translateY(-50%) scale(0.94); }
                .pz-edge-nav.open { display: inline-flex; }
                .pz-edge-left { left: 6px; }
                .pz-edge-right { right: 12px; }
                .pz-edge-lbl {
                    font-size: 11px; font-weight: 800; max-width: 82px;
                    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                }
                @media (max-width: 640px) {
                    .pz-proj-layer { padding: 6px 38px 14px 28px; }
                    .pz-proj-card { padding: 10px 11px; gap: 7px; border-radius: 14px; }
                    .pz-proj-title { font-size: calc(13px * var(--pz-fs, 1)); }
                    .pz-proj-block { padding: 8px 10px; font-size: calc(12px * var(--pz-fs, 1)); }
                    .pz-edge-nav { padding: 7px 6px; }
                    .pz-edge-left { left: 4px; }
                    .pz-edge-right { right: 11px; }
                    .pz-edge-lbl { display: none; }
                }

                /* Barra contextual inferior por tema sobre pz-footer */
                .pz-topic-bar {
                    position: relative; z-index: 29; flex-shrink: 0;
                    background: #f8fafc; border-top: 1px solid #e2e8f0;
                    padding: 5px 8px; display: none; align-items: center; gap: 6px;
                    overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none;
                }
                .pz-topic-bar::-webkit-scrollbar { display: none; }
                .pz-topic-bar.open { display: flex; }
                .pz-topic-pill {
                    flex-shrink: 0; border: 1px solid #cbd5e1; background: #ffffff; color: #0f172a;
                    border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 800;
                    cursor: pointer; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
                    transition: all 0.13s ease;
                }
                .pz-topic-pill.primary { background: #eff6ff; border-color: #93c5fd; color: #0b4fa3; }
                .pz-topic-pill.active { background: #008ca8; border-color: #008ca8; color: #ffffff; }
            `;
        },

        buildHTML: function () {
            const rulerTicks = Array.from({ length: 25 }, (_, i) => {
                const x = 10 + i * 10;
                const h = i % 5 === 0 ? 18 : 10;
                const lbl = i % 5 === 0 ? `<text x="${x}" y="30" text-anchor="middle" font-size="9" font-weight="800" fill="#92400e">${i / 2}</text>` : '';
                return `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#92400e" stroke-width="${i % 5 === 0 ? 1.8 : 1}"/>${lbl}`;
            }).join('');

            const proTicks = Array.from({ length: 19 }, (_, i) => {
                const deg = i * 10;
                const rad = (deg * Math.PI) / 180;
                const cx = 110, cy = 110, rOut = 102, rIn = i % 3 === 0 ? 84 : 92;
                const x1 = cx - Math.cos(rad) * rOut, y1 = cy - Math.sin(rad) * rOut;
                const x2 = cx - Math.cos(rad) * rIn, y2 = cy - Math.sin(rad) * rIn;
                const lx = cx - Math.cos(rad) * 72, ly = cy - Math.sin(rad) * 72;
                const txt = i % 3 === 0 ? `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#0e7490">${deg}°</text>` : '';
                return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#0e7490" stroke-width="${i % 3 === 0 ? 1.6 : 1}"/>${txt}`;
            }).join('');

            return `
                <div class="pz-header">
                    <div class="pz-hdr-group">
                        <button type="button" class="pz-hbtn" onclick="PizarraStudio.close()" title="Volver"><i data-lucide="arrow-left" style="width:17px"></i></button>
                        <div class="pz-mode-seg" title="Cambiar entre Proyección por Tarjetas y Lienzo Libre">
                            <button type="button" id="pz-mode-cards" class="pz-mode-btn" onclick="PizarraStudio.setProjMode('cards')">Plan</button>
                            <button type="button" id="pz-mode-canvas" class="pz-mode-btn" onclick="PizarraStudio.setProjMode('canvas')">Lienzo</button>
                        </div>
                        <div class="pz-page-pill">
                            <button type="button" onclick="PizarraStudio.handleHeaderPrev()" title="Pantalla izquierda">‹</button>
                            <span id="pz-page-label">1/1</span>
                            <button type="button" onclick="PizarraStudio.handleHeaderNext()" title="Pantalla derecha">›</button>
                            <button type="button" id="pz-add-or-plans-btn" onclick="PizarraStudio.handleHeaderExtra()" title="Planes / Nueva pizarra" style="background:rgba(255,255,255,0.24);">+</button>
                        </div>
                    </div>
                    <div class="pz-hdr-group">
                        <button type="button" class="pz-hbtn" onclick="PizarraStudio.undo()" title="Deshacer"><i data-lucide="undo-2" style="width:16px"></i></button>
                        <button type="button" class="pz-hbtn" onclick="PizarraStudio.redo()" title="Rehacer"><i data-lucide="redo-2" style="width:16px"></i></button>
                        <button type="button" class="pz-hbtn" onclick="PizarraStudio.clearPage()" title="Limpiar anotaciones"><i data-lucide="trash-2" style="width:16px"></i></button>
                        <button type="button" class="pz-hbtn" onclick="PizarraStudio.exportPNG()" title="Guardar imagen PNG"><i data-lucide="download" style="width:16px"></i></button>
                        <button type="button" class="pz-hbtn" id="pz-btn-immersive" onclick="PizarraStudio.toggleImmersive()" title="Pantalla completa 100%"><i data-lucide="maximize-2" style="width:16px"></i></button>
                    </div>
                </div>

                <div class="pz-stage" id="pz-stage">
                    <div id="pz-viewport">
                        <canvas id="pz-bg-canvas" class="pz-canvas"></canvas>
                        <div id="pz-proj-layer" class="pz-proj-layer"></div>
                        <canvas id="pz-draw-canvas" class="pz-canvas"></canvas>
                        <canvas id="pz-temp-canvas" class="pz-canvas"></canvas>
                        <canvas id="pz-laser-canvas" class="pz-canvas"></canvas>
                        <div id="pz-tpl-layer"></div>
                        <div id="pz-stickies-layer"></div>
                    </div>
                    <button type="button" id="pz-edge-left" class="pz-edge-nav pz-edge-left" onclick="PizarraStudio.navLeft()" title="Pantalla izquierda">
                        <span style="font-size:16px;font-weight:900;line-height:1;">‹</span>
                        <span class="pz-edge-lbl" id="pz-edge-left-lbl">Anterior</span>
                    </button>
                    <button type="button" id="pz-edge-right" class="pz-edge-nav pz-edge-right" onclick="PizarraStudio.navRight()" title="Pantalla derecha">
                        <span class="pz-edge-lbl" id="pz-edge-right-lbl">Siguiente</span>
                        <span style="font-size:16px;font-weight:900;line-height:1;">›</span>
                    </button>
                    <button type="button" id="pz-zoom-pill" class="pz-zoom-pill" onclick="PizarraStudio.resetZoom()" title="Volver al 100%">100% ⟲</button>
                    <div id="pz-tpl-ctrl" class="pz-tpl-ctrl"></div>

                    <!-- Regla interactiva -->
                    <div id="pz-ruler" class="pz-geo">
                        <div class="pz-ruler-body" id="pz-ruler-drag">
                            <svg width="260" height="50" viewBox="0 0 260 50">${rulerTicks}</svg>
                            <span id="pz-ruler-angle" class="pz-geo-angle">0°</span>
                            <div class="pz-geo-ctrl">
                                <button type="button" class="pz-geo-btn" id="pz-ruler-rot" title="Girar regla">↻</button>
                                <button type="button" class="pz-geo-btn" style="background:#ef4444;" onclick="PizarraStudio.toggleRuler()" title="Cerrar">×</button>
                            </div>
                        </div>
                    </div>

                    <!-- Transportador interactivo -->
                    <div id="pz-protractor" class="pz-geo">
                        <div class="pz-protractor-body" id="pz-pro-drag">
                            <svg width="220" height="118" viewBox="0 0 220 118">
                                <path d="M 8 110 A 102 102 0 0 1 212 110 Z" fill="rgba(224,242,254,0.82)" stroke="#0284c7" stroke-width="2.2"/>
                                <path d="M 60 110 A 50 50 0 0 1 160 110 Z" fill="rgba(255,255,255,0.5)" stroke="#38bdf8" stroke-width="1.2"/>
                                <circle cx="110" cy="110" r="3.5" fill="#0b4fa3"/>
                                ${proTicks}
                            </svg>
                            <div class="pz-geo-ctrl" style="top:4px; right:4px;">
                                <button type="button" class="pz-geo-btn" id="pz-pro-rot" title="Girar transportador">↻</button>
                                <button type="button" class="pz-geo-btn" style="background:#ef4444;" onclick="PizarraStudio.toggleProtractor()" title="Cerrar">×</button>
                            </div>
                        </div>
                    </div>

                    <!-- Foco / Spotlight -->
                    <div id="pz-spotlight" class="pz-spotlight"></div>

                    <!-- Cortina -->
                    <div id="pz-curtain" class="pz-curtain">
                        <div id="pz-curtain-handle" class="pz-curtain-handle">⇅ Arrastrar cortina</div>
                    </div>

                    <!-- Modal de texto / nota adhesiva -->
                    <div id="pz-text-modal" class="pz-text-modal">
                        <div class="pz-pop-title"><span id="pz-text-modal-title">Escribir en pizarra</span><button type="button" onclick="PizarraStudio.cancelText()" style="background:none;border:none;color:#cbd5e1;font-size:16px;cursor:pointer;">×</button></div>
                        <div id="pz-txt-fmt-bar" style="display:flex; align-items:center; justify-content:space-between; gap:5px;">
                            <div style="display:flex; gap:4px;">
                                <button type="button" id="pz-fmt-b" class="pz-opt-btn" style="padding:5px 10px; font-weight:900;" onclick="PizarraStudio.toggleTextFmt('bold')" title="Negrita">B</button>
                                <button type="button" id="pz-fmt-i" class="pz-opt-btn" style="padding:5px 11px; font-style:italic;" onclick="PizarraStudio.toggleTextFmt('italic')" title="Cursiva">I</button>
                                <button type="button" id="pz-fmt-u" class="pz-opt-btn" style="padding:5px 10px; text-decoration:underline;" onclick="PizarraStudio.toggleTextFmt('underline')" title="Subrayado">U</button>
                            </div>
                            <div style="display:flex; align-items:center; gap:4px;">
                                <button type="button" class="pz-opt-btn" style="padding:5px 8px;" onclick="PizarraStudio.stepTextSize(-3)" title="Reducir letra">A−</button>
                                <span id="pz-fmt-sz" style="font-size:11px; font-weight:800; color:#5eead4; min-width:28px; text-align:center;">22px</span>
                                <button type="button" class="pz-opt-btn" style="padding:5px 8px;" onclick="PizarraStudio.stepTextSize(3)" title="Agrandar letra">A+</button>
                            </div>
                        </div>
                        <input type="text" id="pz-text-input" class="pz-text-input" placeholder="Escribe aquí..." onkeyup="if(event.key==='Enter') PizarraStudio.commitText()">
                        <button type="button" onclick="PizarraStudio.commitText()" style="background:#008ca8;color:#fff;border:none;border-radius:10px;padding:9px;font-weight:800;cursor:pointer;">Colocar texto</button>
                    </div>

                    <button type="button" class="pz-exit-immersive" onclick="PizarraStudio.toggleImmersive()" title="Mostrar barras">
                        <i data-lucide="minimize-2" style="width:18px"></i>
                    </button>
                </div>

                <div id="pz-popover" class="pz-popover"></div>

                <div id="pz-topic-bar" class="pz-topic-bar"></div>

                <div class="pz-footer">
                    <button type="button" class="pz-tool" id="pz-t-select" onclick="PizarraStudio.setTool('select')" title="Mano / Seleccionar (sin manchar)"><i data-lucide="hand" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-pen" onclick="PizarraStudio.setTool('pen')" title="Lápiz"><i data-lucide="pen-tool" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-highlighter" onclick="PizarraStudio.setTool('highlighter')" title="Resaltador"><i data-lucide="highlighter" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-shapes" onclick="PizarraStudio.togglePopover('shapes')" title="Formas y auto-formas"><i data-lucide="shapes" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-text" onclick="PizarraStudio.openTextCreator()" title="Agregar texto movible"><i data-lucide="type" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-laser" onclick="PizarraStudio.setTool('laser')" title="Puntero láser temporal (resalta y se borra solo)"><i data-lucide="crosshair" style="width:18px; color:#ef4444;"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-eraser" onclick="PizarraStudio.setTool('eraser')" title="Borrador"><i data-lucide="eraser" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-colors" onclick="PizarraStudio.togglePopover('colors')" title="Color y grosor"><span id="pz-color-dot" class="pz-color-dot"></span></button>
                    <button type="button" class="pz-tool" id="pz-t-image" onclick="PizarraStudio.togglePopover('image')" title="Insertar imagen (galería o web)"><i data-lucide="image-plus" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-templates" onclick="PizarraStudio.togglePopover('templates')" title="Plantillas: Mapas, Sinópticos, Comparativos, Fichas"><i data-lucide="layout-template" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-tools" onclick="PizarraStudio.togglePopover('tools')" title="Aula: Regla, Transportador, Nota, Foco, Cortina"><i data-lucide="compass" style="width:18px"></i></button>
                    <button type="button" class="pz-tool" id="pz-t-bg" onclick="PizarraStudio.togglePopover('bg')" title="Fondos escolares"><i data-lucide="grid-3x3" style="width:18px"></i></button>
                    <input type="file" id="pz-img-input" accept="image/*" style="display:none;" onchange="PizarraStudio.handleImageFile(event)">
                </div>

                <!-- Aviso de orientación horizontal para móviles -->
                <div class="pz-rotate-guard" id="pz-rotate-guard">
                    <div class="pz-rotate-icon"><i data-lucide="smartphone" style="width:34px;height:34px;"></i></div>
                    <div style="font-size:19px;font-weight:800;max-width:300px;line-height:1.25;">Gira tu teléfono a posición horizontal</div>
                    <div style="font-size:13px;color:#cbd5e1;max-width:290px;line-height:1.4;">La Pizarra Digital y sus plantillas educativas están diseñadas para aprovechar todo el ancho de la pantalla en modo horizontal.</div>
                    <div style="display:flex;gap:10px;margin-top:8px;">
                        <button type="button" onclick="PizarraStudio.close()" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.3);border-radius:12px;padding:10px 18px;font-weight:700;cursor:pointer;">Volver</button>
                        <button type="button" onclick="var ov=document.getElementById('a360-pizarra-overlay'); if(ov){ ov.classList.add('pz-allow-portrait'); PizarraStudio._resizeCanvas(); }" style="background:#00b49c;color:#fff;border:none;border-radius:12px;padding:10px 18px;font-weight:800;cursor:pointer;">Continuar así</button>
                    </div>
                </div>
            `;
        },

        _curPage: function () {
            if (this.state.projMode === 'cards') {
                const k = this._curProjSlideKey();
                if (!this.state.projPages[k]) {
                    const prof = this._getTopicProfile(this.state.projPlan);
                    this.state.projPages[k] = {
                        bg: prof.defaultBg || 'white',
                        template: 'none',
                        tplData: {},
                        strokes: [],
                        images: [],
                        texts: [],
                        stickies: []
                    };
                }
                return this.state.projPages[k];
            }
            return this.state.pages[this.state.pageIdx];
        },

        _resizeCanvas: function () {
            const stage = document.getElementById('pz-stage');
            if (!stage) return;
            const w = Math.max(1, stage.clientWidth);
            const h = Math.max(1, stage.clientHeight);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            ['pz-bg-canvas', 'pz-draw-canvas', 'pz-temp-canvas', 'pz-laser-canvas'].forEach(id => {
                const c = document.getElementById(id);
                if (!c) return;
                c.width = Math.floor(w * dpr);
                c.height = Math.floor(h * dpr);
                c.style.width = w + 'px';
                c.style.height = h + 'px';
                const ctx = c.getContext('2d');
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            });
            this._w = w;
            this._h = h;
            this.renderBackground();
            this.renderStrokes();
            if (this.state.spotlightOn) this._paintSpotlight();
        },

        renderBackground: function () {
            const c = document.getElementById('pz-bg-canvas');
            if (!c) return;
            const ctx = c.getContext('2d');
            const w = this._w || c.clientWidth || 300;
            const h = this._h || c.clientHeight || 300;
            const page = this._curPage();
            const bg = page.bg || 'white';

            ctx.clearRect(0, 0, w, h);
            if (bg === 'green') {
                ctx.fillStyle = '#14532d';
                ctx.fillRect(0, 0, w, h);
            } else if (bg === 'dark') {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(0, 0, w, h);
            } else if (bg === 'lined') {
                ctx.fillStyle = '#fffdf7';
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = 1;
                for (let y = 36; y < h; y += 34) {
                    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
                }
                ctx.strokeStyle = 'rgba(239,68,68,0.35)';
                ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(40, h); ctx.stroke();
            } else if (bg === 'staff') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = '#475569';
                ctx.lineWidth = 1.1;
                for (let groupY = 48; groupY < h - 40; groupY += 96) {
                    for (let l = 0; l < 5; l++) {
                        const y = groupY + l * 10;
                        ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
                    }
                }
            } else if (bg === 'grid' || bg === 'cartesian') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                const step = 28;
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 1;
                for (let x = step; x < w; x += step) {
                    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
                }
                for (let y = step; y < h; y += step) {
                    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
                }
                if (bg === 'cartesian') {
                    const cx = Math.round(w / 2 / step) * step;
                    const cy = Math.round(h / 2 / step) * step;
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
                }
            } else {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
            }

            // Dibujar plantilla educativa si está activa
            if (page.template && page.template !== 'none') {
                this._renderTemplateOnCtx(ctx, page.template, w, h, bg === 'dark' || bg === 'green');
            }
            this.renderTemplateFields();
        },

        _getTplData: function (page) {
            if (!page.tplData || typeof page.tplData !== 'object') page.tplData = {};
            if (!page.tplData.vals || typeof page.tplData.vals !== 'object') page.tplData.vals = {};
            return page.tplData;
        },

        _computeTemplateSpec: function (tpl, w, h, td) {
            const pad = Math.min(18, Math.max(10, w * 0.025));
            const fields = [];
            const labels = [];
            const boxes = [];
            const lines = [];
            const braces = [];

            if (tpl === 'plan_pizarra') {
                const isLandscape = w >= h * 0.9;
                const temaH = 34;
                const temaW = Math.min(380, w - pad * 2);
                const temaX = (w - temaW) / 2;
                boxes.push({ x: temaX, y: pad, w: temaW, h: temaH, r: 10, fill: 'hdr', stroke: 'main' });
                labels.push({ x: temaX + 10, y: pad + 10, text: 'TEMA:' });
                fields.push({ key: 'pp_tema', x: temaX + 54, y: pad + 3, w: temaW - 62, h: temaH - 6, ph: 'Escribe el tema de la clase...', bold: true, fs: 13 });

                const topY = pad + temaH + 8;
                const sections = [
                    { key: 'pp_intro', title: '1. INTRODUCCIÓN', ph: 'Fecha:\nPropósito:\nRepaso de la clase anterior:\nPresentación del problema:' },
                    { key: 'pp_des', title: '2. DESARROLLO', ph: 'Idea 1:\nIdea 2:\nIdea 3:\nIntroducción de la regla:' },
                    { key: 'pp_con', title: '3. CONCLUSIÓN', ph: 'Confirmación del uso de la nueva regla:\n\nEjercitación:' }
                ];
                if (isLandscape) {
                    const gap = 10;
                    const colW = (w - pad * 2 - gap * 2) / 3;
                    const colH = Math.max(80, h - topY - pad);
                    sections.forEach((sec, idx) => {
                        const x = pad + idx * (colW + gap);
                        boxes.push({ x, y: topY, w: colW, h: colH, r: 12, fill: 'box', stroke: 'main' });
                        boxes.push({ x, y: topY, w: colW, h: 28, r: 12, fill: 'hdr', stroke: 'main' });
                        labels.push({ x: x + 10, y: topY + 7, text: sec.title, bold: true });
                        fields.push({ key: sec.key, x: x + 6, y: topY + 32, w: colW - 12, h: colH - 38, ph: sec.ph, fs: 12 });
                    });
                } else {
                    const gap = 8;
                    const secH = Math.max(60, (h - topY - pad - gap * 2) / 3);
                    const secW = w - pad * 2;
                    sections.forEach((sec, idx) => {
                        const y = topY + idx * (secH + gap);
                        boxes.push({ x: pad, y, w: secW, h: secH, r: 11, fill: 'box', stroke: 'main' });
                        boxes.push({ x: pad, y, w: secW, h: 26, r: 11, fill: 'hdr', stroke: 'main' });
                        labels.push({ x: pad + 10, y: y + 6, text: sec.title, bold: true });
                        fields.push({ key: sec.key, x: pad + 6, y: y + 29, w: secW - 12, h: secH - 34, ph: sec.ph, fs: 11.5 });
                    });
                }
            } else if (tpl === 'mapa') {
                const cols = Math.max(2, Math.min(5, td.mapaCols || 3));
                const topW = Math.min(270, w * 0.44);
                const topH = Math.min(50, Math.max(38, h * 0.14));
                const topX = (w - topW) / 2, topY = pad + 4;
                boxes.push({ x: topX, y: topY, w: topW, h: topH, r: 12, fill: 'hdr', stroke: 'main' });
                fields.push({ key: 'mapa_main', x: topX + 6, y: topY + 4, w: topW - 12, h: topH - 8, ph: 'CONCEPTO PRINCIPAL', center: true, bold: true, fs: 13 });

                const midY = topY + topH + Math.max(24, h * 0.09);
                const gap = Math.max(6, Math.min(12, w * 0.015));
                const midW = (w - pad * 2 - gap * (cols - 1)) / cols;
                const midH = Math.min(52, Math.max(38, h * 0.15));
                const lowY = midY + midH + Math.max(22, h * 0.09);
                const lowH = Math.max(54, h - lowY - pad - 24);

                for (let i = 0; i < cols; i++) {
                    const mx = pad + i * (midW + gap);
                    lines.push({ x1: w / 2, y1: topY + topH, x2: mx + midW / 2, y2: midY });
                    boxes.push({ x: mx, y: midY, w: midW, h: midH, r: 10, fill: 'box', stroke: 'sub' });
                    fields.push({ key: `mapa_sub_${i}`, x: mx + 4, y: midY + 4, w: midW - 8, h: midH - 8, ph: `Subtema ${i + 1}`, center: true, bold: true, fs: 12 });

                    lines.push({ x1: mx + midW / 2, y1: midY + midH, x2: mx + midW / 2, y2: lowY });
                    boxes.push({ x: mx, y: lowY, w: midW, h: lowH, r: 10, fill: 'box', stroke: 'sub' });
                    fields.push({ key: `mapa_det_${i}`, x: mx + 5, y: lowY + 5, w: midW - 10, h: lowH - 10, ph: 'Ideas / Ejemplos...', fs: 11.5 });
                }
            } else if (tpl === 'sinoptico') {
                const rows = Math.max(2, Math.min(6, td.sinRows || 3));
                const col1W = Math.max(88, Math.min(170, w * 0.2));
                const col2X = pad + col1W + 24;
                const col2W = Math.max(96, Math.min(200, w * 0.25));
                const col3X = col2X + col2W + 22;
                const col3W = Math.max(100, w - col3X - pad);
                const usableH = h - pad * 2 - 24;
                const midY = pad + usableH / 2;

                boxes.push({ x: pad, y: midY - 34, w: col1W, h: 68, r: 10, fill: 'hdr', stroke: 'main' });
                fields.push({ key: 'sin_tema', x: pad + 5, y: midY - 30, w: col1W - 10, h: 60, ph: 'TEMA PRINCIPAL', center: true, bold: true, fs: 13 });

                braces.push({ x: pad + col1W + 7, yTop: pad + 14, yBot: pad + usableH - 14 });

                const rowH = usableH / rows;
                const ideaH = Math.min(50, Math.max(32, rowH - 12));
                for (let i = 0; i < rows; i++) {
                    const ry = pad + i * rowH;
                    const cy = ry + rowH / 2;
                    boxes.push({ x: col2X, y: cy - ideaH / 2, w: col2W, h: ideaH, r: 9, fill: 'box', stroke: 'sub' });
                    fields.push({ key: `sin_idea_${i}`, x: col2X + 5, y: cy - ideaH / 2 + 3, w: col2W - 10, h: ideaH - 6, ph: `Idea ${i + 1}`, center: true, bold: true, fs: 12 });

                    braces.push({ x: col2X + col2W + 6, yTop: ry + 6, yBot: ry + rowH - 6 });
                    boxes.push({ x: col3X, y: ry + 5, w: col3W, h: rowH - 10, r: 9, fill: 'box', stroke: 'sub' });
                    fields.push({ key: `sin_det_${i}`, x: col3X + 6, y: ry + 8, w: col3W - 12, h: Math.max(24, rowH - 16), ph: 'Detalles / Ejemplos...', fs: 11.5 });
                }
            } else if (tpl === 'comparativo') {
                const cols = Math.max(2, Math.min(5, td.compCols || 3));
                const rows = Math.max(2, Math.min(6, td.compRows || 4));
                const tx = pad, ty = pad + 4;
                const tw = w - pad * 2, th = Math.max(120, h - ty - pad - 26);
                const colW = tw / cols;
                const hdrH = 36;
                const rowH = (th - hdrH) / rows;
                const defHeaders = ['CRITERIO', 'ELEMENTO A', 'ELEMENTO B', 'ELEMENTO C', 'ELEMENTO D'];

                boxes.push({ x: tx, y: ty, w: tw, h: th, r: 10, fill: 'box', stroke: 'main' });
                boxes.push({ x: tx, y: ty, w: tw, h: hdrH, r: 10, fill: 'hdr', stroke: 'main' });
                for (let c = 0; c < cols; c++) {
                    if (c > 0) lines.push({ x1: tx + c * colW, y1: ty, x2: tx + c * colW, y2: ty + th });
                    fields.push({ key: `comp_h_${c}`, x: tx + c * colW + 4, y: ty + 4, w: colW - 8, h: hdrH - 8, ph: defHeaders[c] || `Columna ${c + 1}`, center: true, bold: true, fs: 12 });
                }
                for (let r = 0; r < rows; r++) {
                    const ry = ty + hdrH + r * rowH;
                    if (r > 0) lines.push({ x1: tx, y1: ry, x2: tx + tw, y2: ry });
                    for (let c = 0; c < cols; c++) {
                        fields.push({ key: `comp_c_${r}_${c}`, x: tx + c * colW + 4, y: ry + 3, w: colW - 8, h: Math.max(22, rowH - 6), ph: c === 0 ? `Aspecto ${r + 1}` : '...', bold: c === 0, fs: 11.5 });
                    }
                }
            } else if (tpl === 'bibliografica') {
                // FICHA BIBLIOGRÁFICA ESTÁNDAR (formato clásico 12.5 × 7.5 cm: solo datos bibliográficos, sin resumen)
                const fw = Math.min(680, w - pad * 2);
                const fh = Math.max(190, Math.min(340, h - pad * 2));
                const fx = (w - fw) / 2;
                const fy = Math.max(pad, (h - fh) / 2);
                const hdrH = 28;

                boxes.push({ x: fx, y: fy, w: fw, h: fh, r: 12, fill: 'box', stroke: 'main' });
                boxes.push({ x: fx, y: fy, w: fw, h: hdrH, r: 12, fill: 'hdr', stroke: 'main' });
                labels.push({ x: fx + 14, y: fy + 7, text: 'FICHA BIBLIOGRÁFICA', bold: true });
                fields.push({ key: 'bib_clas', x: fx + fw - 175, y: fy + 3, w: 163, h: 22, ph: 'Clasificación / Materia', center: true, fs: 11 });

                const innerX = fx + 18, innerW = fw - 36;
                const bodyH = fh - hdrH - 22;
                const rowsCount = 4;
                const step = bodyH / rowsCount;
                const rowDefs = [
                    { key: 'bib_autor', lbl: 'Autor:', lblW: 52, ph: 'APELLIDOS, Nombre(s) del autor', bold: true, fs: 13.5 },
                    { key: 'bib_titulo', lbl: 'Título:', lblW: 52, ph: 'Título completo de la obra (y subtítulo)', italic: true, bold: true, fs: 13.5 },
                    { key: 'bib_pub', lbl: 'Publicación:', lblW: 84, ph: 'Lugar de edición: Editorial, Año de publicación.', fs: 12.5 },
                    { key: 'bib_desc', lbl: 'Edición / Págs.:', lblW: 102, ph: 'N.º de edición, total de páginas, colección o ISBN.', fs: 12 }
                ];
                rowDefs.forEach((rd, idx) => {
                    const ry = fy + hdrH + 12 + idx * step;
                    const lineY = ry + Math.min(34, step - 8);
                    lines.push({ x1: innerX, y1: lineY, x2: innerX + innerW, y2: lineY, soft: true });
                    labels.push({ x: innerX, y: ry + 8, text: rd.lbl });
                    fields.push({
                        key: rd.key,
                        x: innerX + rd.lblW,
                        y: ry + 2,
                        w: Math.max(80, innerW - rd.lblW),
                        h: Math.max(24, lineY - ry - 3),
                        ph: rd.ph,
                        bold: !!rd.bold,
                        italic: !!rd.italic,
                        fs: rd.fs
                    });
                });
            } else if (tpl === 'trabajo') {
                // FICHA DE TRABAJO ESTÁNDAR: Encabezado compacto + Gran área de contenido (70%) + Referencia bibliográfica abajo
                const fw = Math.min(760, w - pad * 2);
                const fh = Math.max(200, h - pad * 2);
                const fx = (w - fw) / 2;
                const fy = Math.max(pad, (h - fh) / 2);
                const hdrH = 30;

                boxes.push({ x: fx, y: fy, w: fw, h: fh, r: 12, fill: 'box', stroke: 'main' });
                boxes.push({ x: fx, y: fy, w: fw, h: hdrH, r: 12, fill: 'hdr', stroke: 'main' });
                labels.push({ x: fx + 12, y: fy + 8, text: 'TEMA:' });
                fields.push({ key: 'tr_tema', x: fx + 54, y: fy + 3, w: Math.max(120, fw * 0.56 - 58), h: 24, ph: 'Tema / Subtema de la ficha de trabajo', bold: true, fs: 12.5 });
                fields.push({ key: 'tr_tipo', x: fx + fw * 0.58, y: fy + 3, w: Math.max(100, fw * 0.42 - 10), h: 24, ph: 'Tipo: Textual / Resumen / Paráfrasis / Comentario', center: true, fs: 11 });

                // Pie inferior reservado para notas/referencia bibliográfica (~44px)
                const footH = Math.min(48, Math.max(38, fh * 0.17));
                const footY = fy + fh - footH;
                lines.push({ x1: fx, y1: footY, x2: fx + fw, y2: footY });

                // Cuerpo principal amplio (mayor parte de la ficha para resumen, cita textual, paráfrasis o comentario)
                const bodyY = fy + hdrH + 6;
                const bodyH = Math.max(70, footY - bodyY - 6);
                fields.push({
                    key: 'tr_cont',
                    x: fx + 12,
                    y: bodyY,
                    w: fw - 24,
                    h: bodyH,
                    ph: 'Escribe aquí el contenido de la ficha (resumen, cita textual, paráfrasis o comentario)...',
                    fs: 13
                });

                // Notas bibliográficas en la parte inferior
                labels.push({ x: fx + 12, y: footY + 5, text: 'REFERENCIA BIBLIOGRÁFICA:' });
                fields.push({
                    key: 'tr_fuente',
                    x: fx + 12,
                    y: footY + 17,
                    w: fw - 24,
                    h: Math.max(20, footH - 20),
                    ph: 'Autor, Título de la obra, Editorial, Año, pág.',
                    italic: true,
                    fs: 11.5
                });
            }

            return { fields, labels, boxes, lines, braces };
        },

        _renderTemplateOnCtx: function (ctx, tpl, w, h, isDarkBg) {
            ctx.save();
            const strokeMain = isDarkBg ? '#5eead4' : '#0b4fa3';
            const strokeSub = isDarkBg ? '#94a3b8' : '#008ca8';
            const softLine = isDarkBg ? 'rgba(255,255,255,0.22)' : '#cbd5e1';
            const boxFill = isDarkBg ? 'rgba(255,255,255,0.08)' : '#f8fafc';
            const hdrFill = isDarkBg ? 'rgba(0,180,156,0.28)' : '#e0f2fe';

            const td = this._getTplData(this._curPage());
            const spec = this._computeTemplateSpec(tpl, w, h, td);

            spec.boxes.forEach(b => {
                ctx.beginPath();
                ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, b.r) : ctx.rect(b.x, b.y, b.w, b.h);
                if (b.fill === 'hdr') { ctx.fillStyle = hdrFill; ctx.fill(); }
                else if (b.fill === 'box') { ctx.fillStyle = boxFill; ctx.fill(); }
                if (b.stroke) {
                    ctx.strokeStyle = b.stroke === 'main' ? strokeMain : strokeSub;
                    ctx.lineWidth = b.stroke === 'main' ? 2 : 1.7;
                    ctx.stroke();
                }
            });

            spec.lines.forEach(l => {
                ctx.strokeStyle = l.soft ? softLine : strokeSub;
                ctx.lineWidth = l.soft ? 1.2 : 1.8;
                ctx.beginPath();
                ctx.moveTo(l.x1, l.y1);
                ctx.lineTo(l.x2, l.y2);
                ctx.stroke();
            });

            spec.braces.forEach(br => {
                const ym = (br.yTop + br.yBot) / 2;
                ctx.strokeStyle = strokeMain;
                ctx.lineWidth = 2.3;
                ctx.beginPath();
                ctx.moveTo(br.x + 12, br.yTop);
                ctx.quadraticCurveTo(br.x + 3, br.yTop, br.x + 3, br.yTop + 12);
                ctx.lineTo(br.x + 3, ym - 7);
                ctx.quadraticCurveTo(br.x + 3, ym, br.x - 4, ym);
                ctx.quadraticCurveTo(br.x + 3, ym, br.x + 3, ym + 7);
                ctx.lineTo(br.x + 3, br.yBot - 12);
                ctx.quadraticCurveTo(br.x + 3, br.yBot, br.x + 12, br.yBot);
                ctx.stroke();
            });

            ctx.restore();
        },

        renderTemplateFields: function () {
            const layer = document.getElementById('pz-tpl-layer');
            const ctrl = document.getElementById('pz-tpl-ctrl');
            if (!layer) return;
            // Si el usuario está escribiendo dentro de un campo, no destruir el foco/teclado
            const ae = document.activeElement;
            if (ae && ae.classList && ae.classList.contains('pz-tpl-field') && layer.contains(ae)) return;
            const page = this._curPage();
            const tpl = page.template || 'none';
            if (tpl === 'none') {
                layer.innerHTML = '';
                if (ctrl) { ctrl.classList.remove('open'); ctrl.innerHTML = ''; }
                return;
            }
            const stage = document.getElementById('pz-stage');
            const w = (stage && stage.clientWidth) || this._w || 360;
            const h = (stage && stage.clientHeight) || this._h || 300;
            const isDark = page.bg === 'dark' || page.bg === 'green';
            const textCol = isDark ? '#f8fafc' : '#0f172a';
            const lblCol = isDark ? '#5eead4' : '#0b4fa3';
            const td = this._getTplData(page);
            const spec = this._computeTemplateSpec(tpl, w, h, td);

            layer.innerHTML = '';
            spec.labels.forEach(lb => {
                const sp = document.createElement('div');
                sp.className = 'pz-tpl-lbl';
                sp.style.left = Math.round(lb.x) + 'px';
                sp.style.top = Math.round(lb.y) + 'px';
                sp.style.color = lblCol;
                if (lb.bold) sp.style.fontSize = '11px';
                sp.textContent = lb.text;
                layer.appendChild(sp);
            });

            spec.fields.forEach(f => {
                const ta = document.createElement('textarea');
                ta.className = 'pz-tpl-field';
                ta.style.left = Math.round(f.x) + 'px';
                ta.style.top = Math.round(f.y) + 'px';
                ta.style.width = Math.max(20, Math.round(f.w)) + 'px';
                ta.style.height = Math.max(18, Math.round(f.h)) + 'px';
                ta.style.color = textCol;
                ta.style.fontSize = (f.fs || 12) + 'px';
                if (f.bold) ta.style.fontWeight = '800';
                if (f.italic) ta.style.fontStyle = 'italic';
                if (f.center) ta.style.textAlign = 'center';
                ta.placeholder = f.ph || '';
                ta.value = td.vals[f.key] || '';
                ta.addEventListener('pointerdown', (e) => e.stopPropagation());
                ta.addEventListener('input', () => {
                    td.vals[f.key] = ta.value;
                    this._saveDebounced();
                });
                ta.addEventListener('blur', () => {
                    setTimeout(() => {
                        const st = document.getElementById('pz-stage');
                        if (st && (Math.abs(st.clientWidth - this._w) > 2 || Math.abs(st.clientHeight - this._h) > 2)) {
                            this._resizeCanvas();
                        }
                    }, 180);
                });
                layer.appendChild(ta);
            });

            // Controles dinámicos (+ / − bloques) para plantillas expandibles
            if (ctrl) {
                if (tpl === 'mapa') {
                    const n = Math.max(2, Math.min(5, td.mapaCols || 3));
                    ctrl.innerHTML = `<span>Subtemas: ${n}</span><button type="button" class="pz-tpl-cbtn" onclick="PizarraStudio.adjustTemplate('mapaCols', -1)" title="Quitar subtema">−</button><button type="button" class="pz-tpl-cbtn plus" onclick="PizarraStudio.adjustTemplate('mapaCols', 1)" title="Agregar subtema">+</button>`;
                    ctrl.classList.add('open');
                } else if (tpl === 'sinoptico') {
                    const n = Math.max(2, Math.min(6, td.sinRows || 3));
                    ctrl.innerHTML = `<span>Ideas: ${n}</span><button type="button" class="pz-tpl-cbtn" onclick="PizarraStudio.adjustTemplate('sinRows', -1)" title="Quitar idea">−</button><button type="button" class="pz-tpl-cbtn plus" onclick="PizarraStudio.adjustTemplate('sinRows', 1)" title="Agregar idea">+</button>`;
                    ctrl.classList.add('open');
                } else if (tpl === 'comparativo') {
                    const r = Math.max(2, Math.min(6, td.compRows || 4));
                    const c = Math.max(2, Math.min(5, td.compCols || 3));
                    ctrl.innerHTML = `<span>Filas:${r}</span><button type="button" class="pz-tpl-cbtn" onclick="PizarraStudio.adjustTemplate('compRows', -1)">−</button><button type="button" class="pz-tpl-cbtn plus" onclick="PizarraStudio.adjustTemplate('compRows', 1)">+</button><span style="margin-left:4px;">Cols:${c}</span><button type="button" class="pz-tpl-cbtn" onclick="PizarraStudio.adjustTemplate('compCols', -1)">−</button><button type="button" class="pz-tpl-cbtn plus" onclick="PizarraStudio.adjustTemplate('compCols', 1)">+</button>`;
                    ctrl.classList.add('open');
                } else {
                    ctrl.classList.remove('open');
                    ctrl.innerHTML = '';
                }
            }
        },

        adjustTemplate: function (prop, delta) {
            const td = this._getTplData(this._curPage());
            const limits = { mapaCols: [2, 5, 3], sinRows: [2, 6, 3], compRows: [2, 6, 4], compCols: [2, 5, 3] };
            const [minV, maxV, defV] = limits[prop] || [2, 5, 3];
            td[prop] = Math.max(minV, Math.min(maxV, (td[prop] || defV) + delta));
            this.renderBackground();
            this._saveDebounced();
        },

        setTemplate: function (tplId) {
            this._curPage().template = tplId;
            this.state.tool = 'select';
            this.renderBackground();
            this.closePopover();
            this.syncUI();
            this._saveDebounced();
        },

        renderStrokes: function () {
            const c = document.getElementById('pz-draw-canvas');
            if (!c) return;
            const ctx = c.getContext('2d');
            const w = this._w || c.clientWidth || 300;
            const h = this._h || c.clientHeight || 300;
            const page = this._curPage();

            ctx.clearRect(0, 0, w, h);

            (page.strokes || []).forEach(s => this._drawStrokeOnCtx(ctx, s, w, h));
        },

        _recognizeSmartShape: function (stroke) {
            const pts = stroke.pts;
            if (!pts || pts.length < 6) return stroke;
            const w = this._w, h = this._h;
            const px = pts.map(p => ({ x: p.x * w, y: p.y * h }));

            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, pathLen = 0;
            for (let i = 0; i < px.length; i++) {
                if (px[i].x < minX) minX = px[i].x;
                if (px[i].x > maxX) maxX = px[i].x;
                if (px[i].y < minY) minY = px[i].y;
                if (px[i].y > maxY) maxY = px[i].y;
                if (i > 0) pathLen += Math.hypot(px[i].x - px[i - 1].x, px[i].y - px[i - 1].y);
            }
            const bw = maxX - minX, bh = maxY - minY, diag = Math.hypot(bw, bh);
            if (diag < 28) return stroke;

            const startEnd = Math.hypot(px[px.length - 1].x - px[0].x, px[px.length - 1].y - px[0].y);
            if (pathLen > 0 && startEnd / pathLen > 0.90) {
                return { tool: 'line', color: stroke.color, size: stroke.size, pts: [pts[0], pts[pts.length - 1]] };
            }
            if (startEnd < Math.max(42, diag * 0.34) && bw > 22 && bh > 22) {
                const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, rx = bw / 2, ry = bh / 2;
                let radialErr = 0;
                for (let i = 0; i < px.length; i++) radialErr += Math.abs(Math.hypot((px[i].x - cx) / rx, (px[i].y - cy) / ry) - 1);
                const pA = { x: minX / w, y: minY / h }, pB = { x: maxX / w, y: maxY / h };
                if ((radialErr / px.length) < 0.17) return { tool: 'circle', color: stroke.color, size: stroke.size, pts: [pA, pB] };
                let boxErr = 0;
                for (let i = 0; i < px.length; i++) {
                    boxErr += Math.min(Math.abs(px[i].x - minX), Math.abs(px[i].x - maxX), Math.abs(px[i].y - minY), Math.abs(px[i].y - maxY));
                }
                if ((boxErr / px.length) < Math.min(bw, bh) * 0.14) return { tool: 'rect', color: stroke.color, size: stroke.size, pts: [pA, pB] };
            }
            return stroke;
        },

        _drawStrokeOnCtx: function (ctx, s, w, h) {
            if (!s.pts || s.pts.length === 0) return;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            if (s.tool === 'eraser') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.lineWidth = s.size * 4;
                ctx.strokeStyle = 'rgba(0,0,0,1)';
            } else if (s.tool === 'highlighter') {
                ctx.globalAlpha = 0.32;
                ctx.lineWidth = s.size * 4.2;
                ctx.strokeStyle = s.color;
            } else {
                ctx.globalAlpha = 1;
                ctx.lineWidth = s.size;
                ctx.strokeStyle = s.color;
            }

            const p0 = s.pts[0], pLast = s.pts[s.pts.length - 1];
            if (s.tool === 'line' || s.tool === 'arrow') {
                const x1 = p0.x * w, y1 = p0.y * h, x2 = pLast.x * w, y2 = pLast.y * h;
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                if (s.tool === 'arrow') {
                    const ang = Math.atan2(y2 - y1, x2 - x1), head = Math.max(12, s.size * 3.2);
                    ctx.beginPath();
                    ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
                    ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
                    ctx.stroke();
                }
            } else if (s.tool === 'rect') {
                ctx.strokeRect(p0.x * w, p0.y * h, (pLast.x - p0.x) * w, (pLast.y - p0.y) * h);
            } else if (s.tool === 'circle') {
                const cx = ((p0.x + pLast.x) / 2) * w, cy = ((p0.y + pLast.y) / 2) * h;
                const rx = Math.abs(pLast.x - p0.x) * w / 2, ry = Math.abs(pLast.y - p0.y) * h / 2;
                ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2); ctx.stroke();
            } else if (s.tool === 'triangle') {
                const x1 = p0.x * w, y1 = p0.y * h, x2 = pLast.x * w, y2 = pLast.y * h;
                ctx.beginPath(); ctx.moveTo((x1 + x2) / 2, y1); ctx.lineTo(x2, y2); ctx.lineTo(x1, y2); ctx.closePath(); ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.moveTo(p0.x * w, p0.y * h);
                for (let i = 1; i < s.pts.length; i++) {
                    const prev = s.pts[i - 1], cur = s.pts[i];
                    ctx.quadraticCurveTo(prev.x * w, prev.y * h, ((prev.x + cur.x) / 2) * w, ((prev.y + cur.y) / 2) * h);
                }
                ctx.lineTo(pLast.x * w, pLast.y * h);
                ctx.stroke();
            }
            ctx.restore();
        },

        _bindCanvasEvents: function () {
            const canvas = document.getElementById('pz-draw-canvas');
            const temp = document.getElementById('pz-temp-canvas');
            if (!canvas || !temp) return;

            const getNorm = (e) => {
                const rect = canvas.getBoundingClientRect();
                const cx = e.touches ? e.touches[0].clientX : e.clientX;
                const cy = e.touches ? e.touches[0].clientY : e.clientY;
                return { x: (cx - rect.left) / Math.max(1, rect.width), y: (cy - rect.top) / Math.max(1, rect.height) };
            };

            const onDown = (e) => {
                if (e.cancelable) e.preventDefault();
                // Si había un menú flotante abierto, este toque solo lo cierra sin manchar el lienzo
                if (this.state.activePopover) {
                    this.closePopover();
                    return;
                }
                if (this._selectedObjId) {
                    this._selectedObjId = null;
                    document.querySelectorAll('.pz-img-box.selected, .pz-sticky.selected, .pz-text-box.selected').forEach(el => el.classList.remove('selected'));
                }
                // En modo Mano/Seleccionar no dibuja ni mancha la pizarra
                if (this.state.tool === 'select') return;
                const pt = getNorm(e);

                this._drawing = true;
                if (this.state.tool === 'laser') { this._addLaserPt(pt); return; }

                this._currentStroke = { tool: this.state.tool, color: this.state.color, size: this.state.size, pts: [pt] };
                if (this.state.tool === 'eraser') {
                    this._curPage().strokes.push(this._currentStroke);
                    this.state.redoStacks[this.state.pageIdx] = [];
                }
            };

            const onMove = (e) => {
                if (!this._drawing) return;
                if (e.cancelable) e.preventDefault();
                const pt = getNorm(e);
                if (this.state.tool === 'laser') { this._addLaserPt(pt); return; }
                if (!this._currentStroke) return;
                this._currentStroke.pts.push(pt);
                if (this.state.tool === 'eraser') {
                    this.renderStrokes();
                } else {
                    const tctx = temp.getContext('2d');
                    tctx.clearRect(0, 0, this._w, this._h);
                    this._drawStrokeOnCtx(tctx, this._currentStroke, this._w, this._h);
                }
            };

            const onUp = () => {
                if (!this._drawing) return;
                this._drawing = false;
                if (this.state.tool === 'laser') return;
                if (this._currentStroke && this.state.tool !== 'eraser') {
                    const finalStroke = this._currentStroke.tool === 'smart'
                        ? this._recognizeSmartShape(this._currentStroke)
                        : this._currentStroke;
                    if (finalStroke.tool === 'smart') finalStroke.tool = 'pen';
                    this._curPage().strokes.push(finalStroke);
                    this._clearCurRedoStack();
                    const tctx = temp.getContext('2d');
                    tctx.clearRect(0, 0, this._w, this._h);
                    this.renderStrokes();
                    this._saveDebounced();
                } else if (this.state.tool === 'eraser') {
                    this._saveDebounced();
                }
                this._currentStroke = null;
            };

            canvas.addEventListener('pointerdown', onDown);
            canvas.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onUp);
        },

        _addLaserPt: function (pt) {
            this._laserTrails.push({ x: pt.x, y: pt.y, ts: performance.now() });
            if (!this._laserRaf) this._tickLaser();
        },

        _tickLaser: function () {
            const c = document.getElementById('pz-laser-canvas');
            if (!c) { this._laserRaf = null; return; }
            const ctx = c.getContext('2d');
            const now = performance.now();
            this._laserTrails = this._laserTrails.filter(p => now - p.ts < 1200);
            ctx.clearRect(0, 0, this._w, this._h);

            for (let i = 1; i < this._laserTrails.length; i++) {
                const a = this._laserTrails[i - 1], b = this._laserTrails[i];
                if (b.ts - a.ts > 120) continue;
                const alpha = Math.max(0, 1 - (now - b.ts) / 1200);
                ctx.save();
                ctx.strokeStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
                ctx.lineWidth = 6 * alpha + 2;
                ctx.lineCap = 'round';
                ctx.shadowColor = '#ef4444';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.moveTo(a.x * this._w, a.y * this._h);
                ctx.lineTo(b.x * this._w, b.y * this._h);
                ctx.stroke();
                ctx.restore();
            }

            if (this._laserTrails.length > 0) this._laserRaf = requestAnimationFrame(() => this._tickLaser());
            else this._laserRaf = null;
        },

        _textFmt: { bold: true, italic: false, underline: false, size: 22 },

        _syncTextFmtUI: function () {
            const b = document.getElementById('pz-fmt-b');
            const i = document.getElementById('pz-fmt-i');
            const u = document.getElementById('pz-fmt-u');
            const sz = document.getElementById('pz-fmt-sz');
            const inp = document.getElementById('pz-text-input');
            if (b) b.classList.toggle('active', !!this._textFmt.bold);
            if (i) i.classList.toggle('active', !!this._textFmt.italic);
            if (u) u.classList.toggle('active', !!this._textFmt.underline);
            if (sz) sz.textContent = (this._textFmt.size || 22) + 'px';
            if (inp) {
                inp.style.fontWeight = this._textFmt.bold ? '800' : '500';
                inp.style.fontStyle = this._textFmt.italic ? 'italic' : 'normal';
                inp.style.textDecoration = this._textFmt.underline ? 'underline' : 'none';
            }
        },

        toggleTextFmt: function (key) {
            this._textFmt[key] = !this._textFmt[key];
            this._syncTextFmtUI();
        },

        stepTextSize: function (delta) {
            this._textFmt.size = Math.max(12, Math.min(64, (this._textFmt.size || 22) + delta));
            this._syncTextFmtUI();
        },

        openTextCreator: function (editId = null) {
            this.closePopover();
            this._pendingModalKind = 'text';
            this._editingTextId = editId;
            const existing = editId ? (this._curPage().texts || []).find(t => t.id === editId) : null;
            this._textFmt = existing
                ? { bold: existing.bold !== false, italic: !!existing.italic, underline: !!existing.underline, size: existing.size || 22 }
                : { bold: true, italic: false, underline: false, size: 22 };
            const title = document.getElementById('pz-text-modal-title');
            if (title) title.textContent = existing ? 'Editar texto' : 'Insertar texto';
            const bar = document.getElementById('pz-txt-fmt-bar');
            if (bar) bar.style.display = 'flex';
            const m = document.getElementById('pz-text-modal');
            const inp = document.getElementById('pz-text-input');
            if (m) m.classList.add('open');
            this._syncTextFmtUI();
            if (inp) {
                inp.value = existing ? existing.text : '';
                setTimeout(() => inp.focus(), 40);
            }
        },

        openStickyCreator: function () {
            this.closePopover();
            this._pendingModalKind = 'sticky';
            this._editingTextId = null;
            const title = document.getElementById('pz-text-modal-title');
            if (title) title.textContent = 'Nueva nota adhesiva (Post-it)';
            const bar = document.getElementById('pz-txt-fmt-bar');
            if (bar) bar.style.display = 'none';
            const m = document.getElementById('pz-text-modal');
            const inp = document.getElementById('pz-text-input');
            if (m) m.classList.add('open');
            if (inp) { inp.style.fontStyle = 'normal'; inp.style.textDecoration = 'none'; inp.value = ''; setTimeout(() => inp.focus(), 40); }
        },

        commitText: function () {
            const inp = document.getElementById('pz-text-input');
            const m = document.getElementById('pz-text-modal');
            if (m) m.classList.remove('open');
            const txt = inp ? inp.value.trim() : '';
            if (!txt) return;

            if (this._pendingModalKind === 'sticky') {
                const list = this._curPage().stickies || (this._curPage().stickies = []);
                const color = STICKY_COLORS[list.length % STICKY_COLORS.length];
                const item = { id: 'st_' + Date.now(), x: 0.25 + (list.length % 3) * 0.08, y: 0.22 + (list.length % 3) * 0.08, text: txt, color };
                list.push(item);
                this._selectedObjId = item.id;
                this.state.tool = 'select';
                this.renderStickies();
                this.syncUI();
                this._saveDebounced();
                return;
            }

            const texts = this._curPage().texts || (this._curPage().texts = []);
            if (this._editingTextId) {
                const found = texts.find(t => t.id === this._editingTextId);
                if (found) {
                    found.text = txt;
                    found.bold = !!this._textFmt.bold;
                    found.italic = !!this._textFmt.italic;
                    found.underline = !!this._textFmt.underline;
                    found.size = this._textFmt.size || 22;
                }
                this._editingTextId = null;
            } else {
                const newTxt = {
                    id: 'txt_' + Date.now(),
                    x: 0.18 + (texts.length % 3) * 0.06,
                    y: 0.22 + (texts.length % 4) * 0.08,
                    text: txt,
                    color: this.state.color,
                    size: this._textFmt.size || 22,
                    bold: !!this._textFmt.bold,
                    italic: !!this._textFmt.italic,
                    underline: !!this._textFmt.underline
                };
                texts.push(newTxt);
                this._selectedObjId = newTxt.id;
            }
            this.state.tool = 'select';
            this.renderStickies();
            this.syncUI();
            this._saveDebounced();
        },

        cancelText: function () {
            const m = document.getElementById('pz-text-modal');
            if (m) m.classList.remove('open');
            this._pendingTextPos = null;
        },

        renderStickies: function () {
            const layer = document.getElementById('pz-stickies-layer');
            if (!layer) return;
            layer.innerHTML = '';
            const stage = document.getElementById('pz-stage');
            const sw = stage ? stage.clientWidth : 360;
            const sh = stage ? stage.clientHeight : 600;

            const selectObj = (id, domEl) => {
                this._selectedObjId = id;
                layer.querySelectorAll('.selected').forEach(x => x.classList.remove('selected'));
                if (domEl) domEl.classList.add('selected');
            };

            // 1. Imágenes interactivas (seleccionables, arrastrables, redimensionables y borrables)
            (this._curPage().images || []).forEach(item => {
                if (!item.id) item.id = 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                const box = document.createElement('div');
                box.className = 'pz-img-box' + (this._selectedObjId === item.id ? ' selected' : '');
                const bw = Math.max(64, item.w * sw);
                const bh = Math.max(54, item.h * sh);
                box.style.left = Math.max(4, Math.min(sw - bw - 4, item.x * sw)) + 'px';
                box.style.top = Math.max(4, Math.min(sh - bh - 4, item.y * sh)) + 'px';
                box.style.width = bw + 'px';
                box.style.height = bh + 'px';
                box.innerHTML = `<img src="${item.src}" alt="Imagen"><button type="button" class="pz-img-del" title="Borrar imagen">×</button><div class="pz-img-resize" title="Cambiar tamaño">↘</div>`;

                box.querySelector('.pz-img-del').onclick = (e) => {
                    e.stopPropagation();
                    this._curPage().images = (this._curPage().images || []).filter(x => x.id !== item.id);
                    if (this._selectedObjId === item.id) this._selectedObjId = null;
                    this.renderStickies();
                };

                let mode = null, sx = 0, sy = 0, ox = 0, oy = 0, ow = 0, oh = 0;
                box.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.pz-img-del')) return;
                    selectObj(item.id, box);
                    mode = e.target.closest('.pz-img-resize') ? 'resize' : 'drag';
                    sx = e.clientX; sy = e.clientY;
                    ox = parseFloat(box.style.left) || 0;
                    oy = parseFloat(box.style.top) || 0;
                    ow = parseFloat(box.style.width) || 120;
                    oh = parseFloat(box.style.height) || 120;
                    box.setPointerCapture && box.setPointerCapture(e.pointerId);
                    e.stopPropagation();
                });
                box.addEventListener('pointermove', (e) => {
                    if (!mode) return;
                    if (mode === 'drag') {
                        const nx = Math.max(2, Math.min(sw - ow - 2, ox + (e.clientX - sx)));
                        const ny = Math.max(2, Math.min(sh - oh - 2, oy + (e.clientY - sy)));
                        box.style.left = nx + 'px'; box.style.top = ny + 'px';
                        item.x = nx / Math.max(1, sw); item.y = ny / Math.max(1, sh);
                    } else if (mode === 'resize') {
                        const ratio = ow / Math.max(1, oh);
                        const nw = Math.max(64, Math.min(sw - ox - 4, ow + (e.clientX - sx)));
                        const nh = Math.max(54, Math.min(sh - oy - 4, nw / ratio));
                        box.style.width = nw + 'px'; box.style.height = nh + 'px';
                        item.w = nw / Math.max(1, sw); item.h = nh / Math.max(1, sh);
                    }
                });
                box.addEventListener('pointerup', () => { mode = null; });
                layer.appendChild(box);
            });

            // 2. Notas adhesivas (Post-its)
            (this._curPage().stickies || []).forEach(st => {
                const el = document.createElement('div');
                el.className = 'pz-sticky' + (this._selectedObjId === st.id ? ' selected' : '');
                el.style.background = st.color || '#fef08a';
                el.style.left = Math.max(8, Math.min(sw - 154, st.x * sw)) + 'px';
                el.style.top = Math.max(8, Math.min(sh - 104, st.y * sh)) + 'px';
                el.innerHTML = `<div class="pz-sticky-top"><span>POST-IT</span><button type="button" class="pz-sticky-del" title="Borrar nota">×</button></div><div class="pz-sticky-txt"></div>`;
                el.querySelector('.pz-sticky-txt').textContent = st.text;
                el.querySelector('.pz-sticky-del').onclick = (e) => {
                    e.stopPropagation();
                    this._curPage().stickies = (this._curPage().stickies || []).filter(x => x.id !== st.id);
                    this.renderStickies();
                    this._saveDebounced();
                };

                let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
                el.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.pz-sticky-del')) return;
                    selectObj(st.id, el);
                    dragging = true; sx = e.clientX; sy = e.clientY;
                    ox = parseFloat(el.style.left) || 0; oy = parseFloat(el.style.top) || 0;
                    el.setPointerCapture && el.setPointerCapture(e.pointerId);
                    e.stopPropagation();
                });
                el.addEventListener('pointermove', (e) => {
                    if (!dragging) return;
                    const nx = Math.max(4, Math.min(sw - 148, ox + (e.clientX - sx)));
                    const ny = Math.max(4, Math.min(sh - 96, oy + (e.clientY - sy)));
                    el.style.left = nx + 'px'; el.style.top = ny + 'px';
                    st.x = nx / Math.max(1, sw); st.y = ny / Math.max(1, sh);
                });
                el.addEventListener('pointerup', () => { if (dragging) { dragging = false; this._saveDebounced(); } });
                layer.appendChild(el);
            });

            // 3. Cuadros de texto interactivos (seleccionables, arrastrables, redimensionables, editables y borrables)
            (this._curPage().texts || []).forEach(t => {
                if (!t.id) t.id = 'txt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
                const el = document.createElement('div');
                el.className = 'pz-text-box' + (this._selectedObjId === t.id ? ' selected' : '');
                el.style.color = t.color || '#0f172a';
                el.style.fontSize = (t.size || 22) + 'px';
                el.style.fontWeight = t.bold === false ? '500' : '800';
                el.style.fontStyle = t.italic ? 'italic' : 'normal';
                el.style.textDecoration = t.underline ? 'underline' : 'none';
                el.style.left = Math.max(6, Math.min(sw - 60, t.x * sw)) + 'px';
                el.style.top = Math.max(6, Math.min(sh - 40, t.y * sh)) + 'px';
                el.innerHTML = `<span class="pz-txt-content"></span><button type="button" class="pz-txt-edit" title="Editar texto">✎</button><button type="button" class="pz-img-del" title="Borrar texto">×</button><div class="pz-img-resize" title="Agrandar o encoger texto">↘</div>`;
                el.querySelector('.pz-txt-content').textContent = t.text;

                el.querySelector('.pz-txt-edit').onclick = (e) => {
                    e.stopPropagation();
                    this.openTextCreator(t.id);
                };
                el.querySelector('.pz-img-del').onclick = (e) => {
                    e.stopPropagation();
                    this._curPage().texts = (this._curPage().texts || []).filter(x => x.id !== t.id);
                    if (this._selectedObjId === t.id) this._selectedObjId = null;
                    this.renderStickies();
                    this._saveDebounced();
                };

                let mode = null, sx = 0, sy = 0, ox = 0, oy = 0, oSize = t.size || 22;
                el.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.pz-img-del') || e.target.closest('.pz-txt-edit')) return;
                    selectObj(t.id, el);
                    mode = e.target.closest('.pz-img-resize') ? 'resize' : 'drag';
                    sx = e.clientX; sy = e.clientY;
                    ox = parseFloat(el.style.left) || 0;
                    oy = parseFloat(el.style.top) || 0;
                    oSize = t.size || 22;
                    el.setPointerCapture && el.setPointerCapture(e.pointerId);
                    e.stopPropagation();
                });
                el.addEventListener('pointermove', (e) => {
                    if (!mode) return;
                    if (mode === 'drag') {
                        const nx = Math.max(4, Math.min(sw - 40, ox + (e.clientX - sx)));
                        const ny = Math.max(4, Math.min(sh - 30, oy + (e.clientY - sy)));
                        el.style.left = nx + 'px'; el.style.top = ny + 'px';
                        t.x = nx / Math.max(1, sw); t.y = ny / Math.max(1, sh);
                    } else if (mode === 'resize') {
                        const delta = ((e.clientX - sx) + (e.clientY - sy)) * 0.25;
                        const ns = Math.max(12, Math.min(72, Math.round(oSize + delta)));
                        t.size = ns;
                        el.style.fontSize = ns + 'px';
                    }
                });
                el.addEventListener('pointerup', () => {
                    if (mode) { mode = null; this._saveDebounced(); }
                });
                layer.appendChild(el);
            });
        },

        toggleRuler: function () {
            this.state.rulerOn = !this.state.rulerOn;
            const el = document.getElementById('pz-ruler');
            if (el) { el.classList.toggle('open', this.state.rulerOn); this._applyGeoTransform(el, this.state.ruler, 'pz-ruler-angle'); }
            this.closePopover();
            this.renderTopicBar();
        },

        toggleProtractor: function () {
            this.state.protractorOn = !this.state.protractorOn;
            const el = document.getElementById('pz-protractor');
            if (el) { el.classList.toggle('open', this.state.protractorOn); this._applyGeoTransform(el, this.state.protractor, null); }
            this.closePopover();
            this.renderTopicBar();
        },

        _applyGeoTransform: function (el, geo, angleLabelId) {
            el.style.left = geo.x + 'px';
            el.style.top = geo.y + 'px';
            el.style.transform = `rotate(${Math.round(geo.angle)}deg)`;
            if (angleLabelId) {
                const lbl = document.getElementById(angleLabelId);
                if (lbl) lbl.textContent = `${((Math.round(geo.angle) % 360) + 360) % 360}°`;
            }
        },

        _bindGeometryWidgets: function () {
            const bindWidget = (elId, dragId, rotId, stateKey, angleLblId) => {
                const el = document.getElementById(elId);
                const dragEl = document.getElementById(dragId);
                const rotEl = document.getElementById(rotId);
                if (!el || !dragEl || !rotEl) return;
                let mode = null, sx = 0, sy = 0, ox = 0, oy = 0, cx = 0, cy = 0, baseAng = 0, startAng = 0;

                dragEl.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.pz-geo-btn')) return;
                    mode = 'drag'; sx = e.clientX; sy = e.clientY;
                    ox = this.state[stateKey].x; oy = this.state[stateKey].y;
                    e.stopPropagation();
                });
                rotEl.addEventListener('pointerdown', (e) => {
                    mode = 'rot';
                    const rect = el.getBoundingClientRect();
                    cx = rect.left + rect.width / 2; cy = rect.top + rect.height / 2;
                    baseAng = this.state[stateKey].angle;
                    startAng = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
                    e.stopPropagation();
                });
                window.addEventListener('pointermove', (e) => {
                    if (!mode) return;
                    if (mode === 'drag') {
                        this.state[stateKey].x = ox + (e.clientX - sx);
                        this.state[stateKey].y = oy + (e.clientY - sy);
                    } else if (mode === 'rot') {
                        const curAng = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
                        this.state[stateKey].angle = baseAng + (curAng - startAng);
                    }
                    this._applyGeoTransform(el, this.state[stateKey], angleLblId);
                });
                window.addEventListener('pointerup', () => { mode = null; });
            };
            bindWidget('pz-ruler', 'pz-ruler-drag', 'pz-ruler-rot', 'ruler', 'pz-ruler-angle');
            bindWidget('pz-protractor', 'pz-pro-drag', 'pz-pro-rot', 'protractor', null);
        },

        toggleSpotlight: function () {
            this.state.spotlightOn = !this.state.spotlightOn;
            const el = document.getElementById('pz-spotlight');
            if (el) { el.classList.toggle('open', this.state.spotlightOn); if (this.state.spotlightOn) this._paintSpotlight(); }
            this.closePopover();
            this.renderTopicBar();
        },

        _paintSpotlight: function () {
            const el = document.getElementById('pz-spotlight');
            if (!el) return;
            const x = Math.round(this.state.spotlightX * this._w), y = Math.round(this.state.spotlightY * this._h);
            el.style.background = `radial-gradient(circle ${this.state.spotlightR}px at ${x}px ${y}px, rgba(0,0,0,0) 88%, rgba(15,23,42,0.84) 100%)`;
        },

        _bindSpotlightDrag: function () {
            const el = document.getElementById('pz-spotlight'), stage = document.getElementById('pz-stage');
            if (!el || !stage) return;
            let active = false;
            const moveTo = (e) => {
                const rect = stage.getBoundingClientRect();
                this.state.spotlightX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                this.state.spotlightY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
                this._paintSpotlight();
            };
            el.addEventListener('pointerdown', (e) => { active = true; moveTo(e); e.stopPropagation(); });
            window.addEventListener('pointermove', (e) => { if (active) moveTo(e); });
            window.addEventListener('pointerup', () => { active = false; });
        },

        setTool: function (t) {
            // Tocar de nuevo una herramienta de dibujo activa vuelve al modo Mano (sin manchar)
            if (this.state.tool === t && t !== 'select') {
                this.state.tool = 'select';
            } else {
                this.state.tool = t;
            }
            this.closePopover();
            if (this.state.projMode === 'canvas') this.renderProjectionStage();
            this.syncUI();
        },

        setColor: function (c) {
            this.state.color = c;
            if (this.state.tool === 'eraser') this.state.tool = 'pen';
            this.syncUI();
            if (this.state.activePopover === 'colors') this.renderPopover('colors');
        },

        setBackground: function (bgId) {
            this._curPage().bg = bgId;
            if ((bgId === 'dark' || bgId === 'green') && this.state.color === '#0f172a') this.state.color = '#ffffff';
            else if (!['dark', 'green'].includes(bgId) && this.state.color === '#ffffff') this.state.color = '#0f172a';
            this.renderBackground();
            this.renderProjectionStage();
            this.renderTopicBar();
            this.closePopover();
            this.syncUI();
            this._saveDebounced();
        },

        toggleCurtain: function () {
            this.state.curtainOn = !this.state.curtainOn;
            const c = document.getElementById('pz-curtain');
            if (c) { c.classList.toggle('open', this.state.curtainOn); c.style.height = this.state.curtainPct + '%'; }
            this.closePopover();
            this.renderTopicBar();
        },

        _applyViewportTransform: function () {
            const vp = document.getElementById('pz-viewport');
            if (!vp) return;
            const z = this.state.zoom || 1;
            const px = this.state.panX || 0;
            const py = this.state.panY || 0;
            vp.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${z.toFixed(3)})`;
            const pill = document.getElementById('pz-zoom-pill');
            if (pill) {
                const moved = Math.abs(z - 1) > 0.02 || Math.abs(px) > 4 || Math.abs(py) > 4;
                pill.classList.toggle('open', moved);
                pill.textContent = `${Math.round(z * 100)}% · Restablecer`;
            }
        },

        resetZoom: function () {
            this.state.zoom = 1;
            this.state.panX = 0;
            this.state.panY = 0;
            this._applyViewportTransform();
        },

        _bindPanZoom: function () {
            const stage = document.getElementById('pz-stage');
            if (!stage) return;
            let mode = null; // 'pinch' | 'pan'
            let startDist = 0, startZoom = 1, startPanX = 0, startPanY = 0, startMidX = 0, startMidY = 0;
            let sx = 0, sy = 0, panMoved = false;

            const clampPan = () => {
                const z = this.state.zoom;
                const maxOverX = Math.max(120, this._w * Math.max(0.4, z - 0.6));
                const maxOverY = Math.max(100, this._h * Math.max(0.4, z - 0.6));
                this.state.panX = Math.max(-maxOverX, Math.min(maxOverX, this.state.panX));
                this.state.panY = Math.max(-maxOverY, Math.min(maxOverY, this.state.panY));
            };

            stage.addEventListener('touchstart', (e) => {
                if (this.state.projMode === 'cards' && this.state.projPlan) {
                    mode = null;
                    return;
                }
                const tgt = e.target;
                if (tgt && tgt.closest && tgt.closest('#pz-proj-layer, .pz-edge-nav, .pz-topic-bar')) {
                    mode = null;
                    return;
                }
                if (e.touches.length === 2) {
                    this._drawing = false;
                    mode = 'pinch';
                    const t1 = e.touches[0], t2 = e.touches[1];
                    const rect = stage.getBoundingClientRect();
                    startDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
                    startZoom = this.state.zoom || 1;
                    startPanX = this.state.panX || 0;
                    startPanY = this.state.panY || 0;
                    startMidX = ((t1.clientX + t2.clientX) / 2) - rect.left;
                    startMidY = ((t1.clientY + t2.clientY) / 2) - rect.top;
                    if (e.cancelable) e.preventDefault();
                } else if (e.touches.length === 1 && this.state.tool === 'select') {
                    // En modo Mano: permitir arrastrar el lienzo tras umbral mínimo para evitar vibración táctil
                    if (tgt && tgt.closest && tgt.closest('.pz-sticky, .pz-img-box, .pz-text-box, .pz-geo, .pz-tpl-ctrl, .pz-zoom-pill, .pz-text-modal, .pz-tpl-field')) return;
                    mode = 'pan';
                    panMoved = false;
                    sx = e.touches[0].clientX;
                    sy = e.touches[0].clientY;
                    startPanX = this.state.panX || 0;
                    startPanY = this.state.panY || 0;
                }
            }, { passive: false });

            stage.addEventListener('touchmove', (e) => {
                if (this.state.projMode === 'cards' && this.state.projPlan) return;
                if (mode === 'pinch' && e.touches.length === 2) {
                    if (e.cancelable) e.preventDefault();
                    const t1 = e.touches[0], t2 = e.touches[1];
                    const rect = stage.getBoundingClientRect();
                    const curDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY) || 1;
                    const curMidX = ((t1.clientX + t2.clientX) / 2) - rect.left;
                    const curMidY = ((t1.clientY + t2.clientY) / 2) - rect.top;
                    const newZoom = Math.max(0.65, Math.min(3.0, startZoom * (curDist / startDist)));
                    const ratio = newZoom / startZoom;
                    this.state.zoom = newZoom;
                    this.state.panX = curMidX - (startMidX - startPanX) * ratio;
                    this.state.panY = curMidY - (startMidY - startPanY) * ratio;
                    clampPan();
                    this._applyViewportTransform();
                } else if (mode === 'pan' && e.touches.length === 1) {
                    const dx = e.touches[0].clientX - sx;
                    const dy = e.touches[0].clientY - sy;
                    if (!panMoved) {
                        if (Math.hypot(dx, dy) < 10) return;
                        panMoved = true;
                    }
                    if (e.cancelable) e.preventDefault();
                    this.state.panX = startPanX + dx;
                    this.state.panY = startPanY + dy;
                    clampPan();
                    this._applyViewportTransform();
                }
            }, { passive: false });

            stage.addEventListener('touchend', (e) => {
                if (e.touches.length < 2 && mode === 'pinch') mode = null;
                if (e.touches.length === 0) { mode = null; panMoved = false; }
            });

            // Soporte de zoom con rueda/trackpad en laptop o Smart TV
            stage.addEventListener('wheel', (e) => {
                if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return;
                if (e.ctrlKey) {
                    e.preventDefault();
                    const rect = stage.getBoundingClientRect();
                    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
                    const oldZ = this.state.zoom || 1;
                    const newZ = Math.max(0.65, Math.min(3.0, oldZ * (e.deltaY < 0 ? 1.1 : 0.91)));
                    const ratio = newZ / oldZ;
                    this.state.zoom = newZ;
                    this.state.panX = mx - (mx - this.state.panX) * ratio;
                    this.state.panY = my - (my - this.state.panY) * ratio;
                    clampPan();
                    this._applyViewportTransform();
                }
            }, { passive: false });
        },

        _bindCurtainDrag: function () {
            const handle = document.getElementById('pz-curtain-handle'), curtain = document.getElementById('pz-curtain'), stage = document.getElementById('pz-stage');
            if (!handle || !curtain || !stage) return;
            let dragging = false;
            handle.addEventListener('pointerdown', (e) => { dragging = true; e.stopPropagation(); });
            window.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                const rect = stage.getBoundingClientRect();
                const pct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
                this.state.curtainPct = pct;
                curtain.style.height = pct + '%';
            });
            window.addEventListener('pointerup', () => { dragging = false; });
        },

        triggerImageUpload: function () {
            this.closePopover();
            const inp = document.getElementById('pz-img-input');
            if (inp) { inp.value = ''; inp.click(); }
        },

        addImageFromUrl: function (src) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const aspect = img.width / Math.max(1, img.height);
                const boxW = 0.56;
                const boxH = Math.min(0.56, (boxW * (this._w / Math.max(1, this._h))) / aspect);
                const newItem = { id: 'img_' + Date.now(), src, img, x: (1 - boxW) / 2, y: (1 - boxH) / 2, w: boxW, h: boxH };
                this._curPage().images.push(newItem);
                this._selectedObjId = newItem.id;
                this.closePopover();
                this.renderStickies();
            };
            img.onerror = () => {
                // Fallback si el servidor no envía CORS: mostrar igual en el DOM
                const newItem = { id: 'img_' + Date.now(), src, img: null, x: 0.22, y: 0.22, w: 0.56, h: 0.36 };
                this._curPage().images.push(newItem);
                this._selectedObjId = newItem.id;
                this.closePopover();
                this.renderStickies();
            };
            img.src = src;
        },

        handleImageFile: function (e) {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => this.addImageFromUrl(ev.target.result);
            reader.readAsDataURL(file);
        },

        searchWebImages: async function () {
            const inp = document.getElementById('pz-web-q');
            const resBox = document.getElementById('pz-web-results');
            const stEl = document.getElementById('pz-web-status');
            if (!inp || !resBox) return;
            const q = (inp.value || '').trim();
            if (!q) return;
            if (/^https?:\/\//i.test(q)) {
                this.addImageFromUrl(q);
                return;
            }
            if (stEl) stEl.textContent = 'Buscando imágenes educativas en español...';
            resBox.innerHTML = '';
            try {
                const seen = new Set();
                const items = [];
                const isNoise = (u, t) => /disambig|commons-logo|wiki-logo|wiktionary|question_book|symbol_|edit-clear|ambox|padlock|increase|decrease|steady|blue_pencil|stub/i.test((u || '') + ' ' + (t || ''));
                const isSpanishLabeled = (s) => /(-es\.|_es\.|espa[ñn]ol|spanish|\bes\b)/i.test(s || '');

                // 1) Wikipedia en Español + Wikimedia Commons en español en paralelo (0 KB guardados en la app)
                const esUrl = `https://es.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=12&prop=pageimages&piprop=thumbnail&pithumbsize=480&format=json&origin=*`;
                const cmEsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q + ' es')}&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=440&format=json&origin=*`;

                const [rEs, rCm] = await Promise.all([
                    fetch(esUrl).then(r => r.json()).catch(() => null),
                    fetch(cmEsUrl).then(r => r.json()).catch(() => null)
                ]);

                // Priorizar diagramas etiquetados en español de Wikimedia Commons
                const cmPages = rCm && rCm.query && rCm.query.pages
                    ? Object.values(rCm.query.pages).sort((a, b) => (a.index || 999) - (b.index || 999))
                    : [];
                const cmSpanish = [];
                const cmOther = [];
                for (const pg of cmPages) {
                    const u = pg.imageinfo && pg.imageinfo[0] && (pg.imageinfo[0].thumburl || pg.imageinfo[0].url);
                    const t = (pg.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
                    if (!u || seen.has(u) || isNoise(u, t)) continue;
                    if (isSpanishLabeled(pg.title) || isSpanishLabeled(u)) cmSpanish.push({ url: u, title: t });
                    else cmOther.push({ url: u, title: t });
                }

                // Agregar primero diagramas en español
                for (const it of cmSpanish) {
                    if (!seen.has(it.url) && items.length < 5) { seen.add(it.url); items.push(it); }
                }

                // Agregar resultados de Wikipedia en Español ordenados por relevancia
                const esPages = rEs && rEs.query && rEs.query.pages
                    ? Object.values(rEs.query.pages).sort((a, b) => (a.index || 999) - (b.index || 999))
                    : [];
                for (const pg of esPages) {
                    const thumb = pg.thumbnail && pg.thumbnail.source;
                    if (thumb && !seen.has(thumb) && !isNoise(thumb, pg.title)) {
                        seen.add(thumb);
                        items.push({ url: thumb, title: pg.title || q });
                    }
                    if (items.length >= 9) break;
                }

                // Completar hasta 9 con el resto de Wikimedia si faltan
                for (const it of cmOther) {
                    if (!seen.has(it.url) && items.length < 9) { seen.add(it.url); items.push(it); }
                }

                const gUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q + ' con nombres español')}`;
                if (!items.length) {
                    if (stEl) stEl.innerHTML = `Sin resultados directos. <a href="${gUrl}" target="_blank" rel="noopener" style="color:#5eead4;font-weight:800;">Buscar en Google Imágenes ↗</a>`;
                    return;
                }
                if (stEl) stEl.innerHTML = `${items.length} imágenes (en vivo, sin ocupar memoria). <a href="${gUrl}" target="_blank" rel="noopener" style="color:#5eead4;font-weight:800;">Más en Google ↗</a>`;
                const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                resBox.innerHTML = items.map(it =>
                    `<button type="button" class="pz-web-thumb" style="position:relative;" title="${esc(it.title)}" onclick="PizarraStudio.addImageFromUrl('${it.url.replace(/'/g, "\\'")}')"><img src="${it.url}" loading="lazy" alt="${esc(it.title)}"><span style="position:absolute;left:0;right:0;bottom:0;background:rgba(15,23,42,0.78);color:#fff;font-size:9px;font-weight:700;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(it.title)}</span></button>`
                ).join('');
            } catch (_) {
                if (stEl) stEl.textContent = 'No se pudo conectar a internet. Puedes subir una foto de tu dispositivo.';
            }
        },

        togglePopover: function (name) {
            if (this.state.activePopover === name) { this.closePopover(); return; }
            this.state.activePopover = name;
            this.renderPopover(name);
            this.syncUI();
        },

        closePopover: function () {
            this.state.activePopover = null;
            const p = document.getElementById('pz-popover');
            if (p) { p.classList.remove('open'); p.innerHTML = ''; }
            this.syncUI();
        },

        renderPopover: function (name) {
            const p = document.getElementById('pz-popover');
            if (!p) return;
            if (name === 'colors') {
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Color y grosor</span><span id="pz-sz-lbl">${this.state.size}px</span></div>
                    <div class="pz-swatches">
                        ${COLORS.map(c => `<button type="button" class="pz-swatch${this.state.color === c ? ' active' : ''}" style="background:${c}; color:${c === '#ffffff' ? '#0f172a' : '#ffffff'};" onclick="PizarraStudio.setColor('${c}')">${this.state.color === c ? '✓' : ''}</button>`).join('')}
                    </div>
                    <input type="range" min="1" max="16" value="${this.state.size}" style="width:100%; accent-color:#00b49c;" oninput="PizarraStudio.state.size=+this.value; var l=document.getElementById('pz-sz-lbl'); if(l) l.textContent=this.value+'px';">
                `;
            } else if (name === 'shapes') {
                const shapes = [
                    { id: 'line', label: 'Línea', icon: 'minus' },
                    { id: 'arrow', label: 'Flecha', icon: 'arrow-up-right' },
                    { id: 'rect', label: 'Rectángulo', icon: 'square' },
                    { id: 'circle', label: 'Círculo', icon: 'circle' },
                    { id: 'triangle', label: 'Triángulo', icon: 'triangle' },
                    { id: 'smart', label: 'Auto-forma', icon: 'wand-2' }
                ];
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Formas geométricas</span></div>
                    <div class="pz-grid-opts">
                        ${shapes.map(sh => `<button type="button" class="pz-opt-btn${this.state.tool === sh.id ? ' active' : ''}" onclick="PizarraStudio.setTool('${sh.id}')"><i data-lucide="${sh.icon}" style="width:18px"></i><span>${sh.label}</span></button>`).join('')}
                    </div>
                `;
            } else if (name === 'image') {
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Insertar imagen</span></div>
                    <button type="button" class="pz-opt-btn" style="flex-direction:row; justify-content:center; gap:8px; padding:10px; border-color:#00b49c; color:#5eead4;" onclick="PizarraStudio.triggerImageUpload()">
                        <i data-lucide="smartphone" style="width:17px"></i><span>Desde galería o cámara del teléfono</span>
                    </button>
                    <div style="display:flex; gap:6px;">
                        <input type="text" id="pz-web-q" class="pz-text-input" style="padding:8px 10px; font-size:13px;" placeholder="Buscar en la web o pegar URL..." onkeyup="if(event.key==='Enter') PizarraStudio.searchWebImages()">
                        <button type="button" onclick="PizarraStudio.searchWebImages()" style="background:#008ca8; color:#fff; border:none; border-radius:10px; width:40px; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;"><i data-lucide="search" style="width:17px"></i></button>
                    </div>
                    <div id="pz-web-status" style="font-size:11px; color:#94a3b8;">Busca imágenes educativas en la web (ej. "mapa Honduras", "célula", "sistema solar").</div>
                    <div id="pz-web-results" class="pz-web-results"></div>
                `;
            } else if (name === 'templates') {
                const curTpl = this._curPage().template || 'none';
                const prof = this._getTopicProfile(this.state.projPlan);
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Plantillas y tablas educativas</span></div>
                    ${this.state.projPlan ? `
                        <button type="button" class="pz-opt-btn active" style="flex-direction:row; justify-content:center; gap:8px; padding:9px;" onclick="PizarraStudio.toggleProjTableView()">
                            <i data-lucide="table" style="width:16px;"></i><span>${this.state.projMode === 'cards' && this.state.projTabView === 'table' ? 'Ver tarjeta del momento' : 'Ver Tabla del Tema (' + this._escHtml(prof.label) + ')'}</span>
                        </button>
                    ` : ''}
                    <div class="pz-grid-2">
                        ${TEMPLATES.map(t => {
                            const rec = prof.templates && prof.templates.includes(t.id);
                            return `<button type="button" class="pz-opt-btn${curTpl === t.id ? ' active' : ''}" style="flex-direction:row; justify-content:flex-start; gap:8px; padding:10px 10px;" onclick="PizarraStudio.openTopicTemplate('${t.id}')"><i data-lucide="${t.icon}" style="width:17px; flex-shrink:0;"></i><span>${t.label}${rec ? ' ★' : ''}</span></button>`;
                        }).join('')}
                    </div>
                `;
            } else if (name === 'tools') {
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Herramientas de aula</span></div>
                    <div class="pz-grid-opts">
                        <button type="button" class="pz-opt-btn${this.state.rulerOn ? ' active' : ''}" onclick="PizarraStudio.toggleRuler()"><i data-lucide="ruler" style="width:18px"></i><span>Regla</span></button>
                        <button type="button" class="pz-opt-btn${this.state.protractorOn ? ' active' : ''}" onclick="PizarraStudio.toggleProtractor()"><i data-lucide="compass" style="width:18px"></i><span>Transportador</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openStickyCreator()"><i data-lucide="sticky-note" style="width:18px"></i><span>Nota adhesiva</span></button>
                        <button type="button" class="pz-opt-btn${this.state.spotlightOn ? ' active' : ''}" onclick="PizarraStudio.toggleSpotlight()"><i data-lucide="focus" style="width:18px"></i><span>Foco TV</span></button>
                        <button type="button" class="pz-opt-btn${this.state.curtainOn ? ' active' : ''}" onclick="PizarraStudio.toggleCurtain()"><i data-lucide="panel-top-close" style="width:18px"></i><span>Cortina</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.triggerImageUpload()"><i data-lucide="image-plus" style="width:18px"></i><span>Insertar foto</span></button>
                    </div>
                    <div class="pz-pop-title" style="margin-top:4px;"><span>Dinámicas en vivo</span></div>
                    <div class="pz-grid-opts">
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('ruleta')"><span>🎡</span><span>Ruleta</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('timer')"><span>⏱</span><span>Temporizador</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('equipos')"><span>👥</span><span>Equipos</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('participacion')"><span>✋</span><span>Participación</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('dado')"><span>🎲</span><span>Dado</span></button>
                        <button type="button" class="pz-opt-btn" onclick="PizarraStudio.openClassroomTool('semaforo')"><span>🚦</span><span>Semáforo</span></button>
                    </div>
                `;
            } else if (name === 'plans') {
                let hist = [];
                try { hist = JSON.parse(localStorage.getItem('a360_planificaciones_v1') || '[]') || []; } catch (_) {}
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Planes de Clases guardados (${hist.length})</span></div>
                    ${!hist.length ? `<div style="font-size:12px;color:#94a3b8;padding:8px 0;">Aún no tienes planes guardados en Planificación HN.</div>` : `
                        <div style="display:grid;gap:6px;max-height:240px;overflow-y:auto;">
                            ${hist.slice(0, 15).map(pl => {
                                const pm = pl.meta || {};
                                const act = this.state.projPlan && this.state.projPlan.id === pl.id;
                                return `<button type="button" class="pz-opt-btn${act ? ' active' : ''}" style="flex-direction:column;align-items:flex-start;text-align:left;padding:8px 10px;" onclick="PizarraStudio.selectSavedPlan('${String(pl.id || '').replace(/'/g, "\\'")}')">
                                    <span style="font-size:12px;font-weight:800;">${this._escHtml(pm.tema || pm.leccionTitulo || 'Plan de Clases')}</span>
                                    <span style="font-size:10.5px;opacity:0.78;">${this._escHtml(pm.asignatura || '')}${pm.grado ? ' · ' + this._escHtml(pm.grado) : ''}${pm.parcial ? ' · ' + this._escHtml(pm.parcial) : ''}</span>
                                </button>`;
                            }).join('')}
                        </div>
                    `}
                `;
            } else if (name === 'bg') {
                const curBg = this._curPage().bg;
                p.innerHTML = `
                    <div class="pz-pop-title"><span>Fondos escolares</span></div>
                    <div class="pz-grid-opts">
                        ${BACKGROUNDS.map(b => `<button type="button" class="pz-opt-btn${curBg === b.id ? ' active' : ''}" onclick="PizarraStudio.setBackground('${b.id}')"><span style="width:28px;height:16px;border-radius:4px;background:${b.preview};border:1px solid #64748b;"></span><span>${b.label}</span></button>`).join('')}
                    </div>
                `;
            }
            p.classList.add('open');
            if (window.lucide) lucide.createIcons();
        },

        undo: function () {
            const p = this._curPage();
            const stack = this._curRedoStack();
            if (p.strokes.length > 0) stack.push({ kind: 'stroke', item: p.strokes.pop() });
            else if (p.texts.length > 0) stack.push({ kind: 'text', item: p.texts.pop() });
            else if (p.images.length > 0) stack.push({ kind: 'image', item: p.images.pop() });
            this.renderStrokes();
            this.renderStickies();
            this._saveDebounced();
        },

        redo: function () {
            const stack = this._curRedoStack();
            if (!stack || !stack.length) return;
            const entry = stack.pop();
            const p = this._curPage();
            if (entry.kind === 'stroke') p.strokes.push(entry.item);
            else if (entry.kind === 'text') p.texts.push(entry.item);
            else if (entry.kind === 'image') p.images.push(entry.item);
            this.renderStrokes();
            this.renderStickies();
            this._saveDebounced();
        },

        clearPage: function () {
            const p = this._curPage();
            p.strokes = []; p.texts = []; p.images = []; p.stickies = [];
            if (p.tplData && p.tplData.vals) p.tplData.vals = {};
            this._clearCurRedoStack();
            this.renderBackground();
            this.renderStrokes();
            this.renderStickies();
            this._saveDebounced();
        },

        addPage: function () {
            this.state.projMode = 'canvas';
            const curBg = this._curPage().bg || 'white';
            this.state.pages.push({ bg: curBg, template: 'none', tplData: {}, strokes: [], images: [], texts: [], stickies: [] });
            this.state.redoStacks.push([]);
            this.state.pageIdx = this.state.pages.length - 1;
            this.renderBackground();
            this.renderProjectionStage();
            this.renderTopicBar();
            this.renderStrokes();
            this.renderStickies();
            this.syncUI();
            this._saveDebounced();
        },

        _triggerStageSlide: function (dir) {
            const vp = document.getElementById('pz-viewport');
            if (!vp || !dir) return;
            vp.classList.remove('pz-stage-anim-right', 'pz-stage-anim-left');
            void vp.offsetWidth;
            vp.classList.add(dir === 'left' ? 'pz-stage-anim-left' : 'pz-stage-anim-right');
        },

        prevPage: function () {
            if (this.state.pageIdx <= 0) return;
            this.state.pageIdx--;
            this.renderBackground();
            this.renderStrokes();
            this.renderStickies();
            this._triggerStageSlide('left');
            this.syncUI();
        },

        nextPage: function () {
            if (this.state.pageIdx >= this.state.pages.length - 1) return;
            this.state.pageIdx++;
            this.renderBackground();
            this.renderStrokes();
            this.renderStickies();
            this._triggerStageSlide('right');
            this.syncUI();
        },

        setProjMode: function (mode, dir) {
            if (mode === 'cards' && !this.state.projPlan) {
                this.togglePopover('plans');
                return;
            }
            const targetMode = mode === 'cards' ? 'cards' : 'canvas';
            const slideDir = dir || (targetMode === this.state.projMode ? '' : (targetMode === 'canvas' ? 'right' : 'left'));
            this.state.projMode = targetMode;
            this.state.tool = 'select';
            if (this.state.projMode === 'cards') {
                this.state.projNavDir = slideDir || '';
                this.resetZoom();
            }
            this.closePopover();
            this.renderBackground();
            this.renderProjectionStage();
            if (targetMode === 'canvas' && slideDir) this._triggerStageSlide(slideDir);
            this.renderTopicBar();
            this.renderStrokes();
            this.renderStickies();
            this.syncUI();
        },

        handleHeaderPrev: function () {
            if (this.state.projMode === 'cards') this.navLeft();
            else this.prevPage();
        },

        handleHeaderNext: function () {
            if (this.state.projMode === 'cards') this.navRight();
            else this.nextPage();
        },

        handleHeaderExtra: function () {
            if (this.state.projMode === 'cards') this.togglePopover('plans');
            else this.addPage();
        },

        navToCard: function (idx, dir) {
            const clamped = Math.max(0, Math.min(2, idx));
            const prevIdx = Number(this.state.projCardIdx) || 0;
            const autoDir = dir || (clamped > prevIdx ? 'right' : (clamped < prevIdx ? 'left' : ''));
            this.state.projMode = 'cards';
            this.state.projCardIdx = clamped;
            this.state.projNavDir = autoDir;
            this.state.projTabView = 'card';
            this.resetZoom();
            this.renderBackground();
            this.renderProjectionStage();
            const layer = document.getElementById('pz-proj-layer');
            if (layer) layer.scrollTop = 0;
            this.renderTopicBar();
            this.renderStrokes();
            this.renderStickies();
            this.syncUI();
        },

        navLeft: function () {
            if (this.state.projMode === 'canvas') {
                if (this.state.projPlan) {
                    const dias = Array.isArray(this.state.projPlan.dias) ? this.state.projPlan.dias : [];
                    this.state.projDayIdx = Math.max(0, dias.length - 1);
                    this.navToCard(2, 'left');
                } else {
                    this.prevPage();
                }
                return;
            }
            if (this.state.projCardIdx > 0) {
                this.navToCard(this.state.projCardIdx - 1, 'left');
            } else if (this.state.projDayIdx > 0) {
                this.state.projDayIdx--;
                this.navToCard(2, 'left');
            } else {
                this.togglePopover('plans');
            }
        },

        navRight: function () {
            if (this.state.projMode === 'canvas') {
                this.nextPage();
                return;
            }
            const dias = (this.state.projPlan && Array.isArray(this.state.projPlan.dias)) ? this.state.projPlan.dias : [];
            if (this.state.projCardIdx < 2) {
                this.navToCard(this.state.projCardIdx + 1, 'right');
            } else if (this.state.projDayIdx < dias.length - 1) {
                this.state.projDayIdx++;
                this.navToCard(0, 'right');
            } else {
                this.setProjMode('canvas', 'right');
            }
        },

        selectDay: function (idx) {
            const nextIdx = Math.max(0, idx);
            const prevDay = Number(this.state.projDayIdx) || 0;
            this.state.projDayIdx = nextIdx;
            this.state.projNavDir = nextIdx < prevDay ? 'left' : 'right';
            this.state.projTabView = 'card';
            this.resetZoom();
            this.renderBackground();
            this.renderProjectionStage();
            const layer = document.getElementById('pz-proj-layer');
            if (layer) layer.scrollTop = 0;
            this.renderTopicBar();
            this.renderStrokes();
            this.renderStickies();
            this.syncUI();
        },

        selectSavedPlan: function (planId) {
            try {
                const hist = JSON.parse(localStorage.getItem('a360_planificaciones_v1') || '[]') || [];
                const found = hist.find(x => x && x.id === planId);
                if (!found) return;
                const m = found.meta || {};
                const dt = found.data || {};
                this.state.projPlan = {
                    id: found.id,
                    asignatura: m.asignatura || '',
                    grado: m.grado || '',
                    seccion: m.seccion || '',
                    parcial: m.parcial || '',
                    unidad: m.unidad || (m.unidadNum ? `Unidad ${m.unidadNum}` : ''),
                    fecha: m.fecha || '',
                    tema: m.tema || m.leccionTitulo || '',
                    libro: m.libro || '',
                    paginas: m.paginas || '',
                    estandar: m.estandar || '',
                    expectativa: dt.expectativa || m.expectativa || '',
                    ejeTransversal: dt.ejeTransversal || null,
                    contenidos: dt.contenidos || null,
                    indicadores: Array.isArray(dt.indicadores) ? dt.indicadores : [],
                    evaluacion: dt.evaluacion || null,
                    dias: Array.isArray(dt.dias) ? dt.dias : [],
                    planPizarra: dt.planPizarra || {},
                    capsulasTeoricas: m.capsulasTeoricas || null,
                    evaluacionJson: m.evaluacionJson || null
                };
                this.state.projDayIdx = 0;
                this.state.projCardIdx = 0;
                this.state.projTabView = 'card';
                this.state.projMode = 'cards';
                this.resetZoom();
                this.closePopover();
                this.renderBackground();
                this.renderProjectionStage();
                const layer = document.getElementById('pz-proj-layer');
                if (layer) layer.scrollTop = 0;
                this.renderTopicBar();
                this.renderStrokes();
                this.renderStickies();
                this.syncUI();
            } catch (_) {}
        },

        stepProjFont: function (delta) {
            this.state.projFontScale = Math.max(0.85, Math.min(1.45, Number((this.state.projFontScale || 1) + delta)));
            this.renderProjectionStage();
        },

        toggleProjTableView: function () {
            if (this.state.projMode !== 'cards') this.state.projMode = 'cards';
            this.state.projTabView = (this.state.projTabView === 'table') ? 'card' : 'table';
            this.closePopover();
            this.renderProjectionStage();
            this.renderTopicBar();
            this.syncUI();
        },

        openClassroomTool: function (toolId) {
            this.closePopover();
            if (window.Views && Views.Pizarra360 && typeof Views.Pizarra360.openFloatingTool === 'function') {
                Views.Pizarra360.openFloatingTool(toolId);
            }
        },

        _getTopicProfile: function (plan) {
            const asig = String((plan && plan.asignatura) || '').toLowerCase();
            const tema = String((plan && plan.tema) || '').toLowerCase();
            const hay = asig + ' ' + tema;
            if (/matem|c[aá]lcul|[aá]lgebra|geometr|aritm|ecuaci|fracci|[aá]ngulo|pol[ií]gono|porcent|estad[ií]st/i.test(hay)) {
                const useCart = /plano|coordenada|gr[aá]fic|funci[oó]n|ecuaci|recta|lineal|cartesiano/i.test(hay);
                return {
                    kind: 'math',
                    label: 'Matemáticas',
                    defaultBg: useCart ? 'cartesian' : 'grid',
                    templates: ['comparativo', 'mapa', 'trabajo'],
                    actions: [
                        { id: 'table', icon: '📊', label: 'Tabla de pasos' },
                        { id: 'ruler', icon: '📐', label: 'Regla' },
                        { id: 'protractor', icon: '🧭', label: 'Transportador' },
                        { id: useCart ? 'bg_cartesian' : 'bg_grid', icon: useCart ? '📈' : '▦', label: useCart ? 'Cartesiano' : 'Cuadrícula' },
                        { id: 'tpl_comparativo', icon: '🧩', label: 'Comparativo' },
                        { id: 'spotlight', icon: '🔦', label: 'Foco TV' }
                    ]
                };
            }
            if (/ingl[eé]s|english|vocabulary|grammar|chapter/i.test(hay)) {
                return {
                    kind: 'english',
                    label: 'Inglés',
                    defaultBg: 'lined',
                    templates: ['comparativo', 'trabajo', 'mapa'],
                    actions: [
                        { id: 'table', icon: '📊', label: 'Vocabulary Table' },
                        { id: 'bg_lined', icon: '📝', label: 'Renglones' },
                        { id: 'ruleta', icon: '🎡', label: 'Ruleta' },
                        { id: 'timer', icon: '⏱', label: 'Timer' },
                        { id: 'spotlight', icon: '🔦', label: 'Foco TV' }
                    ]
                };
            }
            if (/art[ií]stica|m[uú]sic|pentagrama|ritmo|solfeo|dibujo/i.test(hay)) {
                const useStaff = /m[uú]sic|pentagrama|ritmo|solfeo|nota/i.test(hay);
                return {
                    kind: 'art',
                    label: 'Educación Artística',
                    defaultBg: useStaff ? 'staff' : 'white',
                    templates: ['mapa', 'comparativo'],
                    actions: [
                        { id: 'table', icon: '📊', label: 'Tabla' },
                        { id: useStaff ? 'bg_staff' : 'bg_white', icon: useStaff ? '🎼' : '🎨', label: useStaff ? 'Pentagrama' : 'Blanca' },
                        { id: 'image', icon: '🖼', label: 'Imagen web' },
                        { id: 'spotlight', icon: '🔦', label: 'Foco TV' }
                    ]
                };
            }
            if (/natural|biolog|qu[ií]m|f[ií]sic|c[eé]lula|ecosistema|energ[ií]a|salud|anatom/i.test(hay)) {
                return {
                    kind: 'science',
                    label: 'Ciencias Naturales',
                    defaultBg: 'white',
                    templates: ['sinoptico', 'mapa', 'comparativo'],
                    actions: [
                        { id: 'table', icon: '📊', label: 'Tabla de conceptos' },
                        { id: 'tpl_mapa', icon: '🌿', label: 'Mapa' },
                        { id: 'tpl_sinoptico', icon: '🧩', label: 'Sinóptico' },
                        { id: 'image', icon: '🖼', label: 'Buscar esquema' },
                        { id: 'timer', icon: '⏱', label: 'Timer' }
                    ]
                };
            }
            if (/social|histor|geograf|c[ií]vic|democrac|constituc|honduras/i.test(hay)) {
                return {
                    kind: 'social',
                    label: 'Estudios Sociales',
                    defaultBg: 'white',
                    templates: ['sinoptico', 'comparativo', 'mapa'],
                    actions: [
                        { id: 'table', icon: '📊', label: 'Tabla comparativa' },
                        { id: 'tpl_sinoptico', icon: '🧩', label: 'Sinóptico' },
                        { id: 'tpl_mapa', icon: '🌿', label: 'Mapa' },
                        { id: 'curtain', icon: '🪟', label: 'Cortina' },
                        { id: 'ruleta', icon: '🎡', label: 'Ruleta' }
                    ]
                };
            }
            return {
                kind: 'lang',
                label: (plan && plan.asignatura) ? plan.asignatura : 'Español',
                defaultBg: 'lined',
                templates: ['comparativo', 'mapa', 'sinoptico', 'bibliografica'],
                actions: [
                    { id: 'table', icon: '📊', label: 'Tabla del tema' },
                    { id: 'tpl_mapa', icon: '🌿', label: 'Mapa' },
                    { id: 'tpl_comparativo', icon: '🧩', label: 'Comparativo' },
                    { id: 'bg_lined', icon: '📝', label: 'Renglones' },
                    { id: 'curtain', icon: '🪟', label: 'Cortina' },
                    { id: 'spotlight', icon: '🔦', label: 'Foco TV' }
                ]
            };
        },

        runTopicAction: function (actId) {
            if (actId === 'table') return this.toggleProjTableView();
            if (actId === 'ruler') return this.toggleRuler();
            if (actId === 'protractor') return this.toggleProtractor();
            if (actId === 'spotlight') return this.toggleSpotlight();
            if (actId === 'curtain') return this.toggleCurtain();
            if (actId === 'image') return this.togglePopover('image');
            if (actId === 'ruleta' || actId === 'timer') return this.openClassroomTool(actId);
            if (actId.startsWith('bg_')) return this.setBackground(actId.slice(3));
            if (actId.startsWith('tpl_')) return this.openTopicTemplate(actId.slice(4));
        },

        _extractTopicRows: function (plan, day) {
            const rows = [];
            const prof = this._getTopicProfile(plan);
            const caps = (plan && plan.capsulasTeoricas) || {};
            if (Array.isArray(caps.glosario) && caps.glosario.length) {
                caps.glosario.slice(0, 6).forEach(g => {
                    if (g && typeof g === 'object') {
                        rows.push([g.termino || g.concepto || g.palabra || 'Término', g.definicion || g.significado || '', g.ejemplo || 'Aplicación en el cuaderno']);
                    } else if (g) {
                        const parts = String(g).split(':');
                        rows.push([parts[0] || 'Concepto', parts.slice(1).join(':').trim() || String(g), 'Ejemplo guiado en clase']);
                    }
                });
            }
            if (!rows.length && day && Array.isArray(day.contenidosConceptuales) && day.contenidosConceptuales.length) {
                day.contenidosConceptuales.slice(0, 6).forEach((c, idx) => {
                    rows.push([prof.kind === 'math' ? `Paso ${idx + 1}` : String(c).slice(0, 50), String(c), 'Ejercitación guiada']);
                });
            }
            if (!rows.length && plan && plan.contenidos && plan.contenidos.conceptuales) {
                String(plan.contenidos.conceptuales).split(/[·;\n]+/).map(x => x.trim()).filter(Boolean).slice(0, 6).forEach((c, idx) => {
                    rows.push([prof.kind === 'math' ? `Paso ${idx + 1}` : c.slice(0, 50), c, 'Práctica en el aula']);
                });
            }
            if (!rows.length && day && Array.isArray(day.desarrolloItems) && day.desarrolloItems.length) {
                day.desarrolloItems.slice(0, 5).forEach((it, idx) => {
                    rows.push([`Actividad ${idx + 1}`, String(it), 'Trabajo colaborativo']);
                });
            }
            if (!rows.length) {
                const t = (plan && plan.tema) || 'Tema de la lección';
                rows.push([t, (plan && plan.expectativa) || 'Comprensión y aplicación del contenido', (plan && plan.libro) || 'Libro del Estudiante']);
            }
            return rows;
        },

        openTopicTemplate: function (tplId) {
            const plan = this.state.projPlan;
            const days = (plan && Array.isArray(plan.dias)) ? plan.dias : [];
            const day = days[this.state.projDayIdx || 0] || {};
            const vals = {};
            if (plan) {
                const tema = plan.tema || 'Tema de clase';
                if (tplId === 'plan_pizarra') {
                    const pp = plan.planPizarra || {};
                    vals.pp_tema = pp.tema || tema;
                    vals.pp_intro = day.inicio || pp.introduccion || '';
                    vals.pp_des = day.desarrollo || pp.desarrollo || '';
                    vals.pp_con = day.cierre || pp.conclusion || '';
                } else if (tplId === 'comparativo') {
                    const rows = this._extractTopicRows(plan, day);
                    vals.comp_0_0 = 'Concepto / Elemento';
                    vals.comp_0_1 = 'Descripción / Regla';
                    vals.comp_0_2 = 'Ejemplo / Aplicación';
                    rows.slice(0, 4).forEach((r, ri) => {
                        vals[`comp_${ri + 1}_0`] = r[0] || '';
                        vals[`comp_${ri + 1}_1`] = r[1] || '';
                        vals[`comp_${ri + 1}_2`] = r[2] || '';
                    });
                } else if (tplId === 'mapa') {
                    const rows = this._extractTopicRows(plan, day);
                    vals.mapa_main = tema;
                    rows.slice(0, 3).forEach((r, idx) => {
                        vals[`mapa_sub_${idx}`] = r[0] || '';
                        vals[`mapa_det_${idx}`] = r[1] || '';
                    });
                } else if (tplId === 'sinoptico') {
                    const rows = this._extractTopicRows(plan, day);
                    vals.sin_tema = tema;
                    rows.slice(0, 3).forEach((r, idx) => {
                        vals[`sin_idea_${idx}`] = r[0] || '';
                        vals[`sin_det_${idx}`] = r[1] || '';
                    });
                }
            }
            this.state.projMode = 'canvas';
            const curBg = this._curPage().bg || 'white';
            this.state.pages.push({ bg: curBg, template: tplId, tplData: { vals }, strokes: [], images: [], texts: [], stickies: [] });
            this.state.redoStacks.push([]);
            this.state.pageIdx = this.state.pages.length - 1;
            this.closePopover();
            this.renderBackground();
            this.renderProjectionStage();
            this.renderTopicBar();
            this.renderStrokes();
            this.renderStickies();
            this.syncUI();
            this._saveDebounced();
        },

        _extractMomentCards: function (plan) {
            if (!plan) return [];
            const days = Array.isArray(plan.dias) ? plan.dias : [];
            const day = days[this.state.projDayIdx || 0] || {};
            const pp = day.planPizarra || plan.planPizarra || {};
            const tema = plan.tema || pp.tema || 'Plan de Clases';
            const subLine = [plan.asignatura, plan.grado, plan.fecha || day.jornFecha || ''].filter(Boolean).join(' · ');
            const caps = plan.capsulasTeoricas || {};

            const introItems = (Array.isArray(day.inicioItems) && day.inicioItems.length)
                ? day.inicioItems
                : (day.inicio ? [day.inicio] : (pp.introduccion ? String(pp.introduccion).split(/\n+/).filter(Boolean) : []));
            const desItems = (Array.isArray(day.desarrolloItems) && day.desarrolloItems.length)
                ? day.desarrolloItems
                : (day.desarrollo ? [day.desarrollo] : (pp.desarrollo ? String(pp.desarrollo).split(/\n+/).filter(Boolean) : []));
            const cierreItems = (Array.isArray(day.cierreItems) && day.cierreItems.length)
                ? day.cierreItems
                : (day.cierre ? [day.cierre] : (pp.conclusion ? String(pp.conclusion).split(/\n+/).filter(Boolean) : []));

            const introBlocks = [];
            if (day.objetivoOperativo || day.expectativa || plan.expectativa) {
                introBlocks.push({ lbl: 'Propósito / Expectativa de logro', text: day.objetivoOperativo || day.expectativa || plan.expectativa });
            }
            if (introItems.length) {
                introBlocks.push({ lbl: `Activación y Problema Inicial${day.inicioMin ? ` (${day.inicioMin} min)` : ''}`, items: introItems });
            }
            if (caps.recuerdo || caps.sabia_que) {
                introBlocks.push({ lbl: 'Recuerda / Sabía que', text: Array.isArray(caps.recuerdo || caps.sabia_que) ? (caps.recuerdo || caps.sabia_que).join(' · ') : String(caps.recuerdo || caps.sabia_que) });
            }
            if (!introBlocks.length) introBlocks.push({ lbl: 'Introducción', text: `Presentación del propósito de la clase sobre ${tema} y exploración de saberes previos.` });

            const desBlocks = [];
            const esquema = Array.isArray(pp.esquema || pp.esquema_sintesis) ? (pp.esquema || pp.esquema_sintesis) : [];
            if (esquema.length) {
                desBlocks.push({ lbl: 'Esquema central en Pizarra', items: esquema });
            }
            if (desItems.length) {
                desBlocks.push({ lbl: `Desarrollo de la clase${day.desarrolloMin ? ` (${day.desarrolloMin} min)` : ''}`, items: desItems });
            }
            if (caps.aprendo || caps.aprendo_mas) {
                desBlocks.push({ lbl: 'Concepto / Regla clave (Aprendo)', text: Array.isArray(caps.aprendo || caps.aprendo_mas) ? (caps.aprendo || caps.aprendo_mas).join(' · ') : String(caps.aprendo || caps.aprendo_mas) });
            }
            if (!desBlocks.length) desBlocks.push({ lbl: 'Desarrollo', text: `Modelado paso a paso y práctica guiada sobre ${tema}.` });

            const conBlocks = [];
            if (cierreItems.length) {
                conBlocks.push({ lbl: `Síntesis y Confirmación${day.cierreMin ? ` (${day.cierreMin} min)` : ''}`, items: cierreItems });
            }
            if (pp.tarea || pp.tarea_en_pizarra) {
                conBlocks.push({ lbl: 'Ejercitación / Tarea asignada', text: pp.tarea || pp.tarea_en_pizarra });
            }
            if (day.evaluacionSesion && day.evaluacionSesion.length) {
                const evTxt = day.evaluacionSesion.map(ev => `${ev.momento || 'Evaluación'}: ${ev.producto_evidencia || ev.texto_docente_plan || ev.instrumento || ''}${ev.valor ? ` (${ev.valor}%)` : ''}`).join('\n');
                conBlocks.push({ lbl: 'Verificación / Evaluación de cierre', items: evTxt.split('\n').filter(Boolean) });
            } else if (plan.evaluacion && (plan.evaluacion.formativa || plan.evaluacion.sumativa)) {
                conBlocks.push({ lbl: 'Evaluación', text: plan.evaluacion.sumativa || plan.evaluacion.formativa });
            }
            if (!conBlocks.length) conBlocks.push({ lbl: 'Conclusión', text: `Confirmación grupal de aprendizajes y asignación de tarea sobre ${tema}.` });

            const prof = this._getTopicProfile(plan);
            const topicRows = this._extractTopicRows(plan, day);
            const evalRows = (day.evaluacionSesion && day.evaluacionSesion.length)
                ? day.evaluacionSesion.map(ev => [ev.momento || 'Formativa', ev.producto_evidencia || ev.texto_docente_plan || 'Actividad', ev.instrumento || 'Lista de cotejo', ev.valor ? `${ev.valor}%` : '—'])
                : cierreItems.map((it, i) => ['Cierre', it, 'Observación / Cuaderno', `${i + 1}`]);

            return [
                {
                    idx: 0,
                    badge: '1 · Introducción',
                    badgeBg: '#dbeafe',
                    badgeFg: '#0b4fa3',
                    title: tema,
                    meta: subLine,
                    blocks: introBlocks,
                    tableHeaders: ['Componente curricular', 'Detalle de la sesión'],
                    tableRows: [
                        ['Tema', tema],
                        ['Estándar', plan.estandar || day.estandar || 'Según DCNB'],
                        ['Expectativa', day.objetivoOperativo || day.expectativa || plan.expectativa || tema],
                        ['Recurso', [plan.libro, plan.paginas || day.paginas].filter(Boolean).join(' · ') || 'Libro del Estudiante']
                    ]
                },
                {
                    idx: 1,
                    badge: '2 · Desarrollo',
                    badgeBg: '#ccfbf1',
                    badgeFg: '#0f766e',
                    title: tema,
                    meta: subLine,
                    blocks: desBlocks,
                    tableHeaders: prof.kind === 'math'
                        ? ['Paso / Eje', 'Procedimiento o Regla', 'Aplicación']
                        : (prof.kind === 'english' ? ['Concept / Term', 'Meaning / Use', 'Activity'] : ['Concepto / Elemento', 'Definición o Desarrollo', 'Ejemplo / Práctica']),
                    tableRows: topicRows
                },
                {
                    idx: 2,
                    badge: '3 · Conclusión',
                    badgeBg: '#ffedd5',
                    badgeFg: '#c2410c',
                    title: tema,
                    meta: subLine,
                    blocks: conBlocks,
                    tableHeaders: ['Momento', 'Actividad / Evidencia', 'Instrumento', 'Valor'],
                    tableRows: evalRows.length ? evalRows : [['Cierre', `Síntesis de ${tema}`, 'Lista de cotejo', '—']]
                }
            ];
        },

        renderProjectionStage: function () {
            const layer = document.getElementById('pz-proj-layer');
            const ov = document.getElementById('a360-pizarra-overlay');
            const stage = document.getElementById('pz-stage');
            const edgeL = document.getElementById('pz-edge-left');
            const edgeR = document.getElementById('pz-edge-right');
            const edgeLLbl = document.getElementById('pz-edge-left-lbl');
            const edgeRLbl = document.getElementById('pz-edge-right-lbl');
            if (!layer || !ov) return;

            const navDir = this.state.projNavDir || '';
            this.state.projNavDir = '';
            const isCards = this.state.projMode === 'cards' && Boolean(this.state.projPlan);

            // Capturar pantalla saliente para transición real de salida + entrada simultánea
            const prevWrap = layer.querySelector('.pz-proj-card-wrap');
            let outClone = null;
            if (prevWrap && (navDir === 'right' || navDir === 'left')) {
                outClone = prevWrap.cloneNode(true);
                outClone.classList.add('pz-proj-ghost');
                outClone.classList.remove('pz-anim-in-right', 'pz-anim-in-left');
            }

            if (!isCards) {
                if (outClone && stage && navDir) {
                    const outRect = prevWrap.getBoundingClientRect();
                    const stRect = stage.getBoundingClientRect();
                    outClone.style.position = 'absolute';
                    outClone.style.top = `${Math.max(0, outRect.top - stRect.top)}px`;
                    outClone.style.left = `${Math.max(0, outRect.left - stRect.left)}px`;
                    outClone.style.width = `${outRect.width}px`;
                    outClone.style.zIndex = '19';
                    outClone.classList.add(navDir === 'right' ? 'pz-anim-out-left' : 'pz-anim-out-right');
                    stage.appendChild(outClone);
                    setTimeout(() => { if (outClone && outClone.parentNode) outClone.remove(); }, 320);
                }
                ov.classList.toggle('pz-proj-active', false);
                ov.classList.toggle('pz-proj-scroll', false);
                layer.innerHTML = '';
                if (this.state.projPlan && this.state.tool === 'select') {
                    if (edgeL) edgeL.classList.add('open');
                    if (edgeLLbl) edgeLLbl.textContent = 'Plan';
                } else if (edgeL) {
                    edgeL.classList.remove('open');
                }
                if (edgeR) edgeR.classList.remove('open');
                return;
            }

            ov.classList.toggle('pz-proj-active', true);
            ov.classList.toggle('pz-proj-scroll', this.state.tool === 'select');

            const plan = this.state.projPlan;
            const days = Array.isArray(plan.dias) ? plan.dias : [];
            const cards = this._extractMomentCards(plan);
            const cIdx = Math.max(0, Math.min(2, this.state.projCardIdx || 0));
            const card = cards[cIdx] || cards[0];
            const pg = this._curPage();
            const isDark = pg && (pg.bg === 'dark' || pg.bg === 'green');

            if (edgeL) edgeL.classList.add('open');
            if (edgeR) edgeR.classList.add('open');
            if (edgeLLbl) {
                edgeLLbl.textContent = cIdx === 2 ? 'Desarrollo' : (cIdx === 1 ? 'Introducción' : (this.state.projDayIdx > 0 ? `Día ${this.state.projDayIdx}` : 'Planes'));
            }
            if (edgeRLbl) {
                edgeRLbl.textContent = cIdx === 0 ? 'Desarrollo' : (cIdx === 1 ? 'Conclusión' : (this.state.projDayIdx < days.length - 1 ? `Día ${this.state.projDayIdx + 2}` : 'Lienzo libre'));
            }

            const tabLabels = ['1. Introducción', '2. Desarrollo', '3. Conclusión'];
            const bodyHtml = this.state.projTabView === 'table'
                ? `
                    <div class="pz-proj-tbl-wrap">
                        <table class="pz-proj-tbl">
                            <thead><tr>${card.tableHeaders.map(h => `<th>${this._escHtml(h)}</th>`).join('')}</tr></thead>
                            <tbody>${card.tableRows.map(r => `<tr>${r.map(cell => `<td>${this._escHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
                        </table>
                    </div>
                    <div style="display:flex;justify-content:flex-end;">
                        <button type="button" class="pz-proj-mini-btn" style="background:#eff6ff;color:#0b4fa3;border-color:#93c5fd;" onclick="PizarraStudio.openTopicTemplate('${cIdx === 1 ? 'comparativo' : 'plan_pizarra'}')">Abrir en lienzo editable ↗</button>
                    </div>
                `
                : `
                    <div class="pz-proj-blocks">
                        ${card.blocks.map(b => `
                            <div class="pz-proj-block">
                                <div class="pz-proj-block-lbl">${this._escHtml(b.lbl)}</div>
                                ${Array.isArray(b.items)
                                    ? `<ul style="margin:0;padding-left:18px;display:grid;gap:5px;">${b.items.map(it => `<li>${this._escHtml(it)}</li>`).join('')}</ul>`
                                    : `<div style="white-space:pre-line;">${this._escHtml(b.text || '')}</div>`}
                            </div>
                        `).join('')}
                    </div>
                `;

            const inCls = navDir === 'right' ? ' pz-anim-in-right' : (navDir === 'left' ? ' pz-anim-in-left' : '');
            layer.innerHTML = `
                <div class="pz-proj-top">
                    <div class="pz-proj-tabs">
                        ${tabLabels.map((lbl, idx) => `<button type="button" class="pz-proj-tab${idx === cIdx ? ' active' : ''}" onclick="PizarraStudio.navToCard(${idx}, '${idx > cIdx ? 'right' : 'left'}')">${lbl}</button>`).join('')}
                    </div>
                    <div class="pz-proj-controls">
                        ${days.length > 1 ? `
                            <div class="pz-proj-tabs" style="padding:2px;">
                                ${days.map((dItem, di) => `<button type="button" class="pz-proj-tab${di === this.state.projDayIdx ? ' active' : ''}" style="padding:4px 8px;font-size:10.5px;" onclick="PizarraStudio.selectDay(${di})">Día ${di + 1}</button>`).join('')}
                            </div>
                        ` : ''}
                        <button type="button" class="pz-proj-mini-btn${this.state.projTabView === 'table' ? ' active' : ''}" onclick="PizarraStudio.toggleProjTableView()">
                            <span>${this.state.projTabView === 'table' ? '📄 Tarjeta' : '📊 Tabla'}</span>
                        </button>
                        <button type="button" class="pz-proj-mini-btn" onclick="PizarraStudio.stepProjFont(-0.1)" title="Reducir texto">A−</button>
                        <button type="button" class="pz-proj-mini-btn" onclick="PizarraStudio.stepProjFont(0.1)" title="Agrandar texto">A+</button>
                    </div>
                </div>
                <div class="pz-proj-slide-viewport" id="pz-proj-slide-viewport">
                    <div class="pz-proj-card-wrap${inCls}" style="--pz-fs:${this.state.projFontScale || 1};">
                        <div class="pz-proj-card${isDark ? ' is-dark' : ''}">
                            <div class="pz-proj-card-hdr">
                                <div style="min-width:0;flex:1;">
                                    <span class="pz-proj-badge" style="background:${card.badgeBg};color:${card.badgeFg};">${this._escHtml(card.badge)}</span>
                                    <div class="pz-proj-title">${this._escHtml(card.title)}</div>
                                    ${card.meta ? `<div class="pz-proj-meta">${this._escHtml(card.meta)}</div>` : ''}
                                </div>
                            </div>
                            ${bodyHtml}
                        </div>
                    </div>
                </div>
            `;
            if (outClone && navDir) {
                const sv = document.getElementById('pz-proj-slide-viewport');
                if (sv) {
                    outClone.classList.add(navDir === 'right' ? 'pz-anim-out-left' : 'pz-anim-out-right');
                    sv.appendChild(outClone);
                    setTimeout(() => { if (outClone && outClone.parentNode) outClone.remove(); }, 320);
                }
            }
            layer.scrollTop = 0;
        },

        renderTopicBar: function () {
            const bar = document.getElementById('pz-topic-bar');
            if (!bar) return;
            if (!this.state.projPlan) {
                bar.classList.remove('open');
                bar.innerHTML = '';
                return;
            }
            const prof = this._getTopicProfile(this.state.projPlan);
            const curBg = (this._curPage() && this._curPage().bg) || 'white';
            bar.innerHTML = `
                <span style="font-size:10.5px;font-weight:900;color:#64748b;text-transform:uppercase;letter-spacing:0.04em;white-space:nowrap;flex-shrink:0;">Según tema · ${this._escHtml(prof.label)}:</span>
                ${prof.actions.map(act => {
                    const isAct = (act.id === 'table' && this.state.projMode === 'cards' && this.state.projTabView === 'table')
                        || (act.id === 'bg_' + curBg)
                        || (act.id === 'ruler' && this.state.rulerOn)
                        || (act.id === 'protractor' && this.state.protractorOn)
                        || (act.id === 'spotlight' && this.state.spotlightOn)
                        || (act.id === 'curtain' && this.state.curtainOn);
                    return `<button type="button" class="pz-topic-pill${act.id === 'table' ? ' primary' : ''}${isAct ? ' active' : ''}" onclick="PizarraStudio.runTopicAction('${act.id}')"><span>${act.icon}</span><span>${this._escHtml(act.label)}</span></button>`;
                }).join('')}
            `;
            bar.classList.add('open');
        },

        _bindProjectionGestures: function () {
            const layer = document.getElementById('pz-proj-layer');
            if (!layer) return;
            let sx = 0, sy = 0, curDx = 0, tracking = false, sliding = false;
            const isBlockedTarget = (t) => Boolean(t && t.closest && t.closest('.pz-proj-tbl-wrap, table, button, a, input, select, textarea, .pz-proj-top, .pz-edge-nav'));
            const getWrap = () => layer.querySelector('.pz-proj-card-wrap');

            const onStart = (x, y, tgt) => {
                if (this.state.projMode !== 'cards' || this.state.tool !== 'select') return false;
                if (isBlockedTarget(tgt)) return false;
                sx = x; sy = y; curDx = 0;
                tracking = true; sliding = false;
                return true;
            };
            const onMove = (x, y, evt) => {
                if (!tracking) return;
                const dx = x - sx;
                const dy = y - sy;
                if (!sliding) {
                    if (Math.abs(dy) > 16 && Math.abs(dy) >= Math.abs(dx)) {
                        tracking = false;
                        return;
                    }
                    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                        sliding = true;
                    } else {
                        return;
                    }
                }
                if (evt && evt.cancelable) evt.preventDefault();
                curDx = dx;
                const wrap = getWrap();
                if (wrap) {
                    wrap.classList.remove('pz-anim-in-right', 'pz-anim-in-left');
                    wrap.style.transition = 'none';
                    wrap.style.transform = `translate3d(${Math.round(dx * 0.92)}px, 0, 0)`;
                }
            };
            const onEnd = (x) => {
                if (!tracking) return;
                tracking = false;
                const dx = curDx || (x - sx);
                const wasSliding = sliding;
                sliding = false;
                const wrap = getWrap();
                if (wasSliding && Math.abs(dx) >= 44) {
                    if (dx < 0) this.navRight();
                    else this.navLeft();
                    return;
                }
                if (wrap) {
                    wrap.style.transition = 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)';
                    wrap.style.transform = 'translate3d(0, 0, 0)';
                    setTimeout(() => { if (wrap) { wrap.style.transition = ''; wrap.style.transform = ''; } }, 210);
                }
            };

            layer.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) { tracking = false; return; }
                onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
            }, { passive: true });
            layer.addEventListener('touchmove', (e) => {
                if (e.touches.length !== 1) return;
                onMove(e.touches[0].clientX, e.touches[0].clientY, e);
            }, { passive: false });
            layer.addEventListener('touchend', (e) => {
                const cx = (e.changedTouches && e.changedTouches.length) ? e.changedTouches[0].clientX : sx;
                onEnd(cx);
            }, { passive: true });
            layer.addEventListener('touchcancel', () => onEnd(sx), { passive: true });

            layer.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                onStart(e.clientX, e.clientY, e.target);
            });
            window.addEventListener('mousemove', (e) => { if (tracking) onMove(e.clientX, e.clientY, e); });
            window.addEventListener('mouseup', (e) => { if (tracking) onEnd(e.clientX); });
        },

        toggleImmersive: function () {
            const ov = document.getElementById('a360-pizarra-overlay');
            if (!ov) return;
            this.closePopover();
            this.state.immersive = !this.state.immersive;
            ov.classList.toggle('immersive', this.state.immersive);
            if (this.state.immersive && ov.requestFullscreen && !document.fullscreenElement) {
                ov.requestFullscreen().then(() => {
                    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
                }).catch(() => {});
            } else if (!this.state.immersive && document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
            }
            requestAnimationFrame(() => this._resizeCanvas());
            setTimeout(() => this._resizeCanvas(), 180);
        },

        exportPNG: function () {
            const bgC = document.getElementById('pz-bg-canvas'), drC = document.getElementById('pz-draw-canvas');
            if (!bgC || !drC) return;
            const out = document.createElement('canvas');
            out.width = bgC.width; out.height = bgC.height;
            const ctx = out.getContext('2d');
            ctx.drawImage(bgC, 0, 0);
            ctx.drawImage(drC, 0, 0);
            const a = document.createElement('a');
            a.href = out.toDataURL('image/png');
            a.download = `Pizarra_Aula360_Hoja${this.state.pageIdx + 1}.png`;
            a.click();
        },

        syncUI: function () {
            const isCards = this.state.projMode === 'cards' && Boolean(this.state.projPlan);
            const lbl = document.getElementById('pz-page-label');
            if (lbl) lbl.textContent = isCards ? `${(this.state.projCardIdx || 0) + 1}/3` : `${this.state.pageIdx + 1}/${this.state.pages.length}`;
            const mCards = document.getElementById('pz-mode-cards');
            const mCanvas = document.getElementById('pz-mode-canvas');
            if (mCards) mCards.classList.toggle('active', isCards);
            if (mCanvas) mCanvas.classList.toggle('active', !isCards);

            const ov = document.getElementById('a360-pizarra-overlay');
            if (ov) {
                ov.classList.toggle('pz-proj-active', isCards);
                ov.classList.toggle('pz-proj-scroll', isCards && this.state.tool === 'select');
            }

            const dot = document.getElementById('pz-color-dot');
            if (dot) dot.style.background = this.state.color;

            const isShape = ['line', 'arrow', 'rect', 'circle', 'triangle', 'smart'].includes(this.state.tool);
            document.querySelectorAll('.pz-tool').forEach(b => b.classList.remove('active'));
            const actId = isShape ? 'pz-t-shapes' : ('pz-t-' + this.state.tool);
            const actEl = document.getElementById(actId);
            if (actEl) actEl.classList.add('active');
            if (this.state.activePopover) {
                const popBtn = document.getElementById('pz-t-' + this.state.activePopover);
                if (popBtn) popBtn.classList.add('active');
            }
            const tplLayer = document.getElementById('pz-tpl-layer');
            if (tplLayer) tplLayer.classList.toggle('pz-drawing-pass', this.state.tool !== 'select');
        }
    };
})();
