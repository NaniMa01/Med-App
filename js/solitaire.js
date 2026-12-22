/* ==========================================================================
   MEDCHECK – SOLITAIRE ASSOCIATIONS JOURNEY MODULE V5.3 (js/solitaire.js)
   ULTRA SMOOTH 1:1 EDITION FÜR PC, MAC, IPAD & MOBILTELEFON
   ==========================================================================
   UPGRADES V5.3:
   01. Zero-Lag Mobile & iPad Performance:
       - Persistente Spielbühne (#saj-stage & #saj-fx-canvas bleiben über Züge
         erhalten → keine Canvas-Neuallokation, keine abgebrochenen Partikel,
         minimaler DOM-Churn für MediCheckers globale MutationObserver).
       - Cached Bounding-Box Hit-Testing statt document.elementsFromPoint() im
         60/120Hz pointermove-Loop (beseitigt Layout-Thrashing auf iPad/iPhone).
       - Event-Delegation auf #saj-board-area statt Listener-Churn pro Zug.
       - WebKit-GPU-Tuning: Kein SVG-feTurbulence-Filter, kein filter:drop-shadow
         auf bewegten Karten, kein ctx.shadowBlur, DPR-Cap 1.5 auf Touch,
         direktes 1:1-Fingertracking auf Touchscreens.
   02. Erweiterte Kategoriekarten-Info (ⓘ):
       - Zeigt alle bereits zugeordneten Karten der jeweiligen Diagnose
         übersichtlich inkl. Kategorie-Farbbalken UND vollständiger Erklärung.
   03. 100% V4.3 Regelwerk, 1:1 Original-Design, Anytime JSON-Importer,
       Dashboard-Ordner- & Supabase-Cloud-Sync unverändert erhalten.
   ========================================================================== */

const SolitaireModule = (() => {
    const STORAGE_DECKS_KEY = 'medcheck_solitaire_custom_decks_v1';
    const STORAGE_STATS_KEY = 'medcheck_solitaire_stats_v1';
    const STORAGE_HIDDEN_CLOUD_DECKS_KEY = 'medcheck_solitaire_hidden_cloud_v1';
    const STORAGE_SOL_FOLDERS_KEY = 'medcheck_solitaire_folders_v1';
    const STORAGE_SOL_DECK_FOLDER_MAP_KEY = 'medcheck_solitaire_deck_folder_map_v1';
    const STORAGE_SOL_FOLDER_SUPER_MAP_KEY = 'medcheck_solitaire_folder_super_map_v1';
    const STORAGE_SOUND_KEY = 'medcheck_solitaire_sound_enabled_v1';

    const CLOUD_DECK_PREFIX = '__SOL_DECK__';
    const CLOUD_DECK_FIELD = '__SOLITAIRE_DECK__';

    const FOUNDATION_SLOTS_COUNT = 4;
    const TABLEAU_COLS_COUNT = 6;

    const FALLBACK_SAJ_CSS = "/* ==========================================================================\n   MEDCHECK \u2013 SOLITAIRE ASSOCIATIONS JOURNEY V5.3 (ULTRA SMOOTH MOBILE & IPAD)\n   Ersetzt Sektion 25 in style.css (oder als css/solitaire-saj-v2.css einbinden)\n   ========================================================================== */\n\n:root {\n    --saj-css-loaded: 1;\n    --saj-card-w: 112px;\n    --saj-card-h: 156px;\n    --saj-gap: 12px;\n    --saj-overlap-down: 18px;\n    --saj-overlap-up: 28px;\n    --saj-radius: 12px;\n    --saj-felt-top: #1c9860;\n    --saj-felt-mid: #137c4c;\n    --saj-felt-deep: #0b5634;\n    --saj-felt-edge: #073d24;\n    --saj-royal-1: #2563eb;\n    --saj-royal-2: #1d4ed8;\n    --saj-royal-3: #1e3a8a;\n    --saj-gold-1: #fde68a;\n    --saj-gold-2: #f59e0b;\n    --saj-gold-3: #b45309;\n    --saj-spring: cubic-bezier(0.22, 1.28, 0.36, 1);\n    --saj-ease: cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n/* Container-Reset innerhalb von MediChecker #solitaire-view */\n#solitaire-view {\n    position: relative;\n    width: 100%;\n    max-width: 100%;\n    min-width: 0;\n}\n\n#solitaire-view.saj-in-game-view {\n    padding: 0 !important;\n    background: transparent !important;\n    border: none !important;\n    box-shadow: none !important;\n}\n\n/* ==========================================================================\n   01. LOBBY (THEMENKOMPATIBEL MIT MEDCHECK MIDNIGHT / DAYLIGHT / SCRUBS / NEURO / TROPICAL)\n   ========================================================================== */\n.saj-lobby {\n    display: flex;\n    flex-direction: column;\n    gap: 16px;\n    width: 100%;\n    color: var(--text-main, #f8fafc);\n    user-select: none;\n    -webkit-user-select: none;\n}\n\n.saj-lobby-hero {\n    position: relative;\n    overflow: hidden;\n    border-radius: 18px;\n    padding: 20px 24px;\n    background:\n        radial-gradient(circle at 88% 22%, rgba(250, 204, 21, 0.22) 0%, transparent 42%),\n        radial-gradient(circle at 12% 88%, rgba(52, 211, 153, 0.22) 0%, transparent 45%),\n        linear-gradient(135deg, #0b5a36 0%, #117a4b 48%, #0a492c 100%);\n    border: 1px solid rgba(110, 231, 183, 0.32);\n    box-shadow: 0 14px 36px -10px rgba(6, 78, 59, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.16);\n    color: #ffffff;\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    flex-wrap: wrap;\n    gap: 16px;\n}\n\n.saj-lobby-hero-left {\n    display: flex;\n    flex-direction: column;\n    gap: 4px;\n    min-width: 240px;\n    flex: 1;\n}\n\n.saj-lobby-kicker {\n    display: inline-flex;\n    align-items: center;\n    gap: 6px;\n    font-size: 0.68rem;\n    font-weight: 800;\n    letter-spacing: 0.08em;\n    text-transform: uppercase;\n    color: #fde68a;\n}\n\n.saj-lobby-title {\n    margin: 0;\n    font-size: clamp(1.2rem, 2vw, 1.55rem);\n    font-weight: 800;\n    letter-spacing: -0.02em;\n    color: #ffffff;\n}\n\n.saj-lobby-sub {\n    margin: 0;\n    font-size: 0.83rem;\n    color: rgba(236, 253, 245, 0.86);\n    line-height: 1.45;\n    max-width: 62ch;\n}\n\n.saj-lobby-hero-actions {\n    display: flex;\n    align-items: center;\n    gap: 8px;\n    flex-wrap: wrap;\n}\n\n.saj-btn-emerald {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 7px;\n    padding: 9px 16px;\n    border-radius: 12px;\n    font-weight: 800;\n    font-size: 0.82rem;\n    font-family: inherit;\n    cursor: pointer;\n    border: 1px solid rgba(255, 255, 255, 0.25);\n    color: #ffffff;\n    background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);\n    box-shadow: 0 4px 0 #0369a1, 0 8px 18px rgba(2, 132, 199, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.4);\n    transition: transform 0.16s var(--saj-spring), box-shadow 0.16s ease;\n}\n.saj-btn-emerald:hover { transform: translateY(-2px); }\n.saj-btn-emerald:active { transform: translateY(2px); box-shadow: 0 1px 0 #0369a1; }\n\n.saj-btn-gold {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 7px;\n    padding: 9px 16px;\n    border-radius: 12px;\n    font-weight: 800;\n    font-size: 0.82rem;\n    font-family: inherit;\n    cursor: pointer;\n    border: 1px solid rgba(254, 243, 199, 0.65);\n    color: #451a03;\n    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);\n    box-shadow: 0 4px 0 #b45309, 0 8px 18px rgba(245, 158, 11, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.6);\n    transition: transform 0.16s var(--saj-spring), box-shadow 0.16s ease;\n}\n.saj-btn-gold:hover { transform: translateY(-2px); }\n.saj-btn-gold:active { transform: translateY(2px); box-shadow: 0 1px 0 #b45309; }\n\n.saj-btn-glass {\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 6px;\n    padding: 8px 13px;\n    border-radius: 10px;\n    font-weight: 700;\n    font-size: 0.78rem;\n    font-family: inherit;\n    cursor: pointer;\n    background: rgba(255, 255, 255, 0.16);\n    border: 1px solid rgba(255, 255, 255, 0.28);\n    color: #ffffff;\n    transition: background 0.16s ease, transform 0.16s ease;\n}\n.saj-btn-glass:hover {\n    background: rgba(255, 255, 255, 0.26);\n    transform: translateY(-1px);\n}\n\n/* Mixer-Launchpad */\n.saj-mixer-card {\n    background: var(--surface-card, rgba(15, 23, 42, 0.85));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    border-left: 4px solid #f59e0b;\n    border-radius: 16px;\n    padding: 16px 20px;\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    flex-wrap: wrap;\n    gap: 14px;\n    box-shadow: var(--elevation-card-shadow, var(--shadow-sm));\n}\n\n.saj-mixer-controls {\n    display: flex;\n    align-items: center;\n    gap: 8px;\n    flex-wrap: wrap;\n}\n\n.saj-select,\n.saj-search-input {\n    background: var(--surface-subtle, rgba(15, 23, 42, 0.7));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    color: var(--text-strong, var(--text-main));\n    border-radius: 10px;\n    padding: 8px 12px;\n    font-size: 0.8rem;\n    font-weight: 600;\n    font-family: inherit;\n    outline: none;\n}\n.saj-select:focus,\n.saj-search-input:focus {\n    border-color: var(--accent-blue, #38bdf8);\n}\n\n/* Lobby Toolbar */\n.saj-lobby-toolbar {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    flex-wrap: wrap;\n    gap: 10px;\n}\n\n.saj-toolbar-group {\n    display: flex;\n    align-items: center;\n    gap: 8px;\n    flex-wrap: wrap;\n}\n\n/* Ordner- & Deck-Karten in der Lobby */\n.saj-super-folder {\n    background: var(--surface-card, rgba(15, 23, 42, 0.72));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    border-radius: 15px;\n    overflow: hidden;\n    transition: border-color 0.2s ease, box-shadow 0.2s ease;\n}\n.saj-super-folder.drag-over {\n    border-color: #38bdf8 !important;\n    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.35);\n}\n\n.saj-super-header {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    padding: 13px 16px;\n    cursor: pointer;\n    gap: 10px;\n    background: rgba(148, 163, 184, 0.04);\n}\n.saj-super-header:hover { background: rgba(56, 189, 248, 0.07); }\n\n.saj-super-body {\n    padding: 10px 14px 14px;\n    display: flex;\n    flex-direction: column;\n    gap: 12px;\n    border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.12));\n}\n\n.saj-sub-folder {\n    background: var(--surface-subtle, rgba(10, 15, 29, 0.45));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    border-radius: 12px;\n    overflow: hidden;\n    transition: border-color 0.18s ease, background 0.18s ease;\n}\n.saj-sub-folder.drag-over {\n    border-color: #10b981 !important;\n    background: rgba(16, 185, 129, 0.08) !important;\n}\n\n.saj-sub-header {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    padding: 10px 14px;\n    cursor: pointer;\n    gap: 8px;\n}\n\n.saj-decks-grid {\n    display: grid;\n    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));\n    gap: 12px;\n    padding: 10px 12px 12px;\n}\n\n.saj-deck-card {\n    background: var(--surface-card, rgba(15, 23, 42, 0.9));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    border-radius: 13px;\n    padding: 14px 16px;\n    display: flex;\n    flex-direction: column;\n    justify-content: space-between;\n    gap: 10px;\n    transition: transform 0.2s var(--saj-spring), border-color 0.18s ease;\n}\n.saj-deck-card:hover {\n    transform: translateY(-2px);\n    border-color: #10b981;\n}\n.saj-deck-meta-row {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    gap: 6px;\n    flex-wrap: wrap;\n}\n.saj-deck-pill {\n    font-size: 0.67rem;\n    font-weight: 800;\n    padding: 2px 8px;\n    border-radius: 999px;\n    background: rgba(16, 185, 129, 0.14);\n    color: #10b981;\n    border: 1px solid rgba(16, 185, 129, 0.3);\n}\n.saj-deck-pill.is-cloud {\n    background: rgba(56, 189, 248, 0.14);\n    color: #38bdf8;\n    border-color: rgba(56, 189, 248, 0.35);\n}\n.saj-deck-title {\n    margin: 0;\n    font-size: 0.94rem;\n    font-weight: 800;\n    line-height: 1.35;\n    color: var(--text-strong, var(--text-main));\n}\n.saj-deck-desc {\n    margin: 0;\n    font-size: 0.77rem;\n    line-height: 1.45;\n    color: var(--text-muted, #94a3b8);\n    display: -webkit-box;\n    -webkit-line-clamp: 2;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n}\n.saj-deck-stats {\n    display: flex;\n    align-items: center;\n    gap: 10px;\n    font-size: 0.72rem;\n    font-family: 'JetBrains Mono', monospace;\n    color: var(--text-dim, #64748b);\n}\n.saj-deck-actions {\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    padding-top: 8px;\n    border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.12));\n}\n.saj-deck-play-btn {\n    flex: 1;\n    padding: 8px 12px;\n    border-radius: 10px;\n    border: none;\n    cursor: pointer;\n    font-weight: 800;\n    font-size: 0.79rem;\n    font-family: inherit;\n    color: #ffffff;\n    background: linear-gradient(180deg, #16a34a 0%, #15803d 100%);\n    box-shadow: 0 3px 0 #14532d, inset 0 1px 0 rgba(255, 255, 255, 0.35);\n    transition: transform 0.15s var(--saj-spring);\n}\n.saj-deck-play-btn:hover { transform: translateY(-1px); }\n.saj-deck-play-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #14532d; }\n\n.saj-icon-mini-btn {\n    width: 30px;\n    height: 30px;\n    border-radius: 8px;\n    border: 1px solid var(--border-subtle, var(--card-border));\n    background: var(--surface-subtle, rgba(15, 23, 42, 0.6));\n    color: var(--text-muted, #94a3b8);\n    cursor: pointer;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    font-size: 0.78rem;\n    transition: border-color 0.15s ease, color 0.15s ease, transform 0.15s ease;\n}\n.saj-icon-mini-btn:hover {\n    border-color: #38bdf8;\n    color: var(--text-strong, #f8fafc);\n    transform: translateY(-1px);\n}\n.saj-icon-mini-btn.danger:hover {\n    border-color: #ef4444;\n    color: #ef4444;\n    background: rgba(239, 68, 68, 0.12);\n}\n\n/* ==========================================================================\n   02. 1:1 SOLITAIRE ASSOCIATIONS JOURNEY \u2013 GPU-OPTIMIERTE EMERALD FELT STAGE\n   ========================================================================== */\n.saj-stage {\n    position: relative;\n    width: 100%;\n    height: calc(100dvh - 88px);\n    min-height: 540px;\n    border-radius: 20px;\n    overflow: hidden;\n    display: flex;\n    flex-direction: column;\n    justify-content: space-between;\n    /* Reines, GPU-freundliches Filz-Licht ohne teuren SVG-feTurbulence-Filter */\n    background:\n        radial-gradient(ellipse 72% 48% at 50% 24%, rgba(110, 231, 183, 0.14) 0%, transparent 65%),\n        radial-gradient(ellipse 88% 78% at 50% 34%, var(--saj-felt-top) 0%, var(--saj-felt-mid) 46%, var(--saj-felt-deep) 82%, var(--saj-felt-edge) 100%) !important;\n    border: 3px solid #093b23;\n    box-shadow:\n        0 18px 42px rgba(0, 0, 0, 0.42),\n        inset 0 0 64px rgba(0, 0, 0, 0.24),\n        inset 0 1px 0 rgba(255, 255, 255, 0.18);\n    color: #ffffff !important;\n    user-select: none;\n    -webkit-user-select: none;\n    touch-action: manipulation;\n    isolation: isolate;\n    contain: layout style paint;\n}\n\n/* Combo-Flow Gold-Aura ab 3er Streak */\n.saj-stage.is-combo-flow {\n    box-shadow:\n        0 18px 42px rgba(0, 0, 0, 0.45),\n        inset 0 0 54px rgba(250, 204, 21, 0.2),\n        inset 0 0 0 2px rgba(253, 224, 71, 0.45);\n}\n\n/* Fullscreen / Immersive Modus in MediChecker */\n.saj-stage.is-fullscreen {\n    position: fixed !important;\n    inset: 0 !important;\n    width: 100vw !important;\n    height: 100dvh !important;\n    min-height: 100dvh !important;\n    border-radius: 0 !important;\n    border: none !important;\n    z-index: 9500 !important;\n}\n\n/* Retina Canvas FX Overlay (eigenes GPU-Layer) */\n.saj-fx-canvas {\n    position: absolute;\n    inset: 0;\n    width: 100%;\n    height: 100%;\n    pointer-events: none;\n    z-index: 80;\n    transform: translateZ(0);\n}\n\n/* ==========================================================================\n   03. TOP HUD & 1:1 H\u00c4NGENDES HELLGR\u00dcNES MOVES-BANNER\n   ========================================================================== */\n.saj-topbar {\n    position: relative;\n    z-index: 25;\n    display: flex;\n    align-items: flex-start;\n    justify-content: space-between;\n    gap: 10px;\n    padding: 0 14px 4px 14px;\n    flex-shrink: 0;\n}\n\n.saj-topbar-left {\n    display: flex;\n    align-items: flex-start;\n    gap: 10px;\n    min-width: 0;\n}\n\n/* Das originale h\u00e4ngende hellgr\u00fcne Moves-Banner */\n.saj-moves-banner {\n    position: relative;\n    min-width: 68px;\n    padding: 6px 14px 12px 14px;\n    background: linear-gradient(180deg, #9ef074 0%, #65d64a 52%, #42b830 100%);\n    border: 2px solid #d9fca9;\n    border-top: none;\n    border-radius: 0 0 18px 18px;\n    box-shadow:\n        0 5px 0 #267c19,\n        0 8px 16px rgba(0, 0, 0, 0.3),\n        inset 0 -3px 6px rgba(255, 255, 255, 0.3);\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    justify-content: center;\n    line-height: 1;\n    transform-origin: top center;\n    transition: transform 0.22s var(--saj-spring);\n}\n\n.saj-moves-banner.is-bounce {\n    animation: sajBannerBounce 0.34s var(--saj-spring);\n}\n@keyframes sajBannerBounce {\n    0%   { transform: scale3d(1, 1, 1); }\n    35%  { transform: scale3d(0.96, 1.1, 1); }\n    70%  { transform: scale3d(1.03, 0.96, 1); }\n    100% { transform: scale3d(1, 1, 1); }\n}\n\n.saj-moves-banner.is-warning {\n    background: linear-gradient(180deg, #fde047 0%, #f59e0b 100%);\n    border-color: #fef9c3;\n    box-shadow: 0 5px 0 #b45309, 0 8px 16px rgba(0, 0, 0, 0.32);\n}\n.saj-moves-banner.is-critical {\n    background: linear-gradient(180deg, #fca5a5 0%, #ef4444 100%);\n    border-color: #fee2e2;\n    box-shadow: 0 5px 0 #991b1b, 0 8px 16px rgba(239, 68, 68, 0.38);\n    animation: sajPulseCrit 0.9s ease-in-out infinite alternate;\n}\n@keyframes sajPulseCrit {\n    from { transform: scale3d(1, 1, 1); }\n    to   { transform: scale3d(1.04, 1.04, 1); }\n}\n\n.saj-moves-num {\n    font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;\n    font-size: clamp(1.2rem, 2.2vw, 1.55rem);\n    font-weight: 900;\n    color: #ffffff;\n    text-shadow: 0 2px 0 rgba(16, 70, 12, 0.55);\n    font-variant-numeric: tabular-nums;\n}\n\n.saj-moves-lbl {\n    font-size: 0.58rem;\n    font-weight: 900;\n    letter-spacing: 0.08em;\n    text-transform: uppercase;\n    color: #0d4b12;\n    margin-top: 2px;\n}\n.saj-moves-banner.is-critical .saj-moves-lbl { color: #fef2f2; }\n\n.saj-topbar-center {\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    gap: 8px;\n    padding-top: 9px;\n    flex-wrap: wrap;\n    min-width: 0;\n}\n\n.saj-hud-pill {\n    display: inline-flex;\n    align-items: center;\n    gap: 5px;\n    padding: 5px 11px;\n    border-radius: 999px;\n    background: rgba(6, 46, 27, 0.68);\n    border: 1.5px solid rgba(167, 243, 208, 0.28);\n    font-size: 0.75rem;\n    font-weight: 800;\n    color: #ecfdf5;\n    white-space: nowrap;\n}\n\n.saj-hud-pill.is-combo {\n    background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);\n    border-color: #fef08a;\n    color: #ffffff;\n    box-shadow: 0 2px 12px rgba(251, 191, 36, 0.45);\n    animation: sajPopIn 0.28s var(--saj-spring);\n}\n\n.saj-deck-title-chip {\n    font-size: 0.74rem;\n    font-weight: 700;\n    color: rgba(236, 253, 245, 0.9);\n    max-width: 240px;\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n}\n\n.saj-topbar-right {\n    display: flex;\n    align-items: center;\n    gap: 6px;\n    padding-top: 8px;\n    flex-shrink: 0;\n}\n\n.saj-top-btn {\n    height: 32px;\n    padding: 0 10px;\n    border-radius: 10px;\n    background: rgba(7, 50, 29, 0.72);\n    border: 1.5px solid rgba(167, 243, 208, 0.28);\n    color: #ecfdf5;\n    font-size: 0.74rem;\n    font-weight: 800;\n    font-family: inherit;\n    cursor: pointer;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 5px;\n    transition: transform 0.14s var(--saj-spring), background 0.14s ease;\n    white-space: nowrap;\n}\n.saj-top-btn:hover {\n    background: rgba(16, 85, 50, 0.92);\n    border-color: rgba(167, 243, 208, 0.65);\n}\n.saj-top-btn.is-active {\n    background: linear-gradient(180deg, #f59e0b 0%, #d97706 100%);\n    border-color: #fef08a;\n    color: #ffffff;\n}\n.saj-top-btn.is-json {\n    background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);\n    border-color: #bae6fd;\n    color: #ffffff;\n    box-shadow: 0 2px 0 #0369a1;\n}\n\n/* Floating Toast innerhalb des Spieltischs (ohne teures backdrop-filter auf Mobile!) */\n.saj-toast-bar {\n    position: absolute;\n    top: 52px;\n    left: 50%;\n    transform: translate3d(-50%, -8px, 0);\n    z-index: 65;\n    max-width: min(92%, 620px);\n    padding: 8px 16px;\n    border-radius: 14px;\n    font-size: 0.78rem;\n    font-weight: 700;\n    line-height: 1.38;\n    text-align: center;\n    opacity: 0;\n    pointer-events: none;\n    transition: opacity 0.2s ease, transform 0.22s var(--saj-spring);\n    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.34);\n    will-change: opacity, transform;\n}\n.saj-toast-bar.is-visible {\n    opacity: 1;\n    transform: translate3d(-50%, 0, 0);\n    pointer-events: auto;\n}\n.saj-toast-bar.positive {\n    background: rgba(6, 78, 59, 0.96);\n    border: 1.5px solid #34d399;\n    color: #ecfdf5;\n}\n.saj-toast-bar.error {\n    background: rgba(127, 29, 29, 0.96);\n    border: 1.5px solid #f87171;\n    color: #fef2f2;\n}\n.saj-toast-bar.neutral {\n    background: rgba(15, 23, 42, 0.96);\n    border: 1.5px solid #38bdf8;\n    color: #e0f2fe;\n}\n\n/* ==========================================================================\n   04. SPIELFELD-BRETT (OBERE 6 SLOTS + UNTERE 6 TREPPEN-SPALTEN)\n   ========================================================================== */\n.saj-board-area {\n    position: relative;\n    z-index: 10;\n    flex: 1;\n    min-height: 0;\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    justify-content: flex-start;\n    padding: 6px 10px 4px 10px;\n    gap: 10px;\n    overflow: hidden;\n    contain: layout style;\n}\n\n.saj-upper-row {\n    display: grid;\n    grid-template-columns: repeat(6, var(--saj-card-w));\n    gap: var(--saj-gap);\n    justify-content: center;\n    align-items: start;\n    flex-shrink: 0;\n}\n\n.saj-tableau-row {\n    display: grid;\n    grid-template-columns: repeat(6, var(--saj-card-w));\n    gap: var(--saj-gap);\n    justify-content: center;\n    align-items: start;\n    flex: 1;\n    min-height: 0;\n}\n\n.saj-stage.is-mobile-3x2 .saj-board-area {\n    overflow-y: auto;\n    -webkit-overflow-scrolling: touch;\n}\n.saj-stage.is-mobile-3x2 .saj-upper-row,\n.saj-stage.is-mobile-3x2 .saj-tableau-row {\n    grid-template-columns: repeat(3, var(--saj-card-w));\n}\n\n/* Gel\u00f6ste Krankheitsbilder Ribbon */\n.saj-completed-ribbon {\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    gap: 6px;\n    flex-wrap: wrap;\n    max-width: 100%;\n    padding: 0 8px;\n    flex-shrink: 0;\n}\n.saj-completed-ribbon:empty {\n    display: none;\n}\n.saj-completed-chip {\n    display: inline-flex;\n    align-items: center;\n    gap: 4px;\n    padding: 3px 10px;\n    border-radius: 999px;\n    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);\n    border: 1.5px solid #fffbeb;\n    color: #451a03;\n    font-size: 0.67rem;\n    font-weight: 900;\n    cursor: pointer;\n    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.22);\n    transition: transform 0.14s var(--saj-spring);\n}\n.saj-completed-chip:hover { transform: scale3d(1.05, 1.05, 1); }\n\n/* ==========================================================================\n   05. SLOTS (STOCK, WASTE, 4 FOUNDATIONS, EMPTY TABLEAU)\n   ========================================================================== */\n.saj-slot {\n    width: var(--saj-card-w);\n    height: var(--saj-card-h);\n    border-radius: var(--saj-radius);\n    position: relative;\n    box-sizing: border-box;\n    flex-shrink: 0;\n}\n\n.saj-slot-recessed {\n    background: rgba(5, 42, 24, 0.44);\n    border: 2px solid rgba(167, 243, 208, 0.22);\n    box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.28);\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    justify-content: center;\n    text-align: center;\n    transition: transform 0.16s var(--saj-spring), border-color 0.16s ease, background 0.16s ease;\n}\n\n/* Stock-Slot */\n.saj-stock-slot {\n    cursor: pointer;\n    touch-action: none;\n}\n.saj-stock-slot:active { transform: scale3d(0.97, 0.97, 1); }\n\n.saj-stock-depth {\n    width: 100%;\n    height: 100%;\n    border-radius: var(--saj-radius);\n    box-shadow:\n        0 3px 0 #d6e2f5,\n        0 5px 0 #1d4ed8,\n        0 8px 16px rgba(0, 0, 0, 0.32);\n}\n\n.saj-stock-badge {\n    position: absolute;\n    bottom: 6px;\n    right: 6px;\n    min-width: 24px;\n    height: 22px;\n    padding: 0 6px;\n    border-radius: 999px;\n    background: linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%);\n    color: #1e3a8a;\n    border: 1.5px solid #93c5fd;\n    font-family: 'JetBrains Mono', monospace;\n    font-size: 0.7rem;\n    font-weight: 900;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.25);\n    z-index: 5;\n}\n\n.saj-stock-recycle {\n    font-size: 1.6rem;\n    color: rgba(236, 253, 245, 0.85);\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    gap: 3px;\n}\n.saj-stock-recycle span {\n    font-size: 0.6rem;\n    font-weight: 800;\n    text-transform: uppercase;\n    letter-spacing: 0.05em;\n    color: rgba(209, 250, 229, 0.78);\n}\n\n/* Waste-Slot */\n.saj-waste-slot { position: relative; }\n.saj-waste-under-ghost {\n    position: absolute;\n    inset: 0;\n    border-radius: var(--saj-radius);\n    background: #f1f5f9;\n    border: 1.5px solid #cbd5e1;\n    transform: translate3d(-3px, 2px, 0);\n    opacity: 0.65;\n    pointer-events: none;\n}\n\n/* 4 Foundation-Slots oben */\n.saj-foundation-slot {\n    cursor: pointer;\n    touch-action: none;\n}\n.saj-foundation-slot.is-empty {\n    background: radial-gradient(circle at 50% 45%, rgba(253, 224, 71, 0.09) 0%, rgba(5, 42, 24, 0.48) 100%);\n    border: 2px dashed rgba(253, 224, 71, 0.45);\n    gap: 4px;\n    padding: 6px;\n}\n.saj-foundation-crown-ghost {\n    font-size: clamp(1.15rem, 2.2vw, 1.6rem);\n    opacity: 0.85;\n}\n.saj-foundation-empty-lbl {\n    font-size: clamp(0.5rem, 0.85vw, 0.62rem);\n    font-weight: 800;\n    color: rgba(254, 249, 195, 0.8);\n    line-height: 1.2;\n}\n\n/* Aktiver Foundation-Stapel (1:1 goldene Spielkarte oben) */\n.saj-foundation-slot.is-filled {\n    background: linear-gradient(170deg, #fffdf5 0%, #fef3c7 100%);\n    border: 2.5px solid #f59e0b;\n    padding: 6px 6px 5px 6px;\n    display: flex;\n    flex-direction: column;\n    justify-content: space-between;\n    text-align: center;\n    box-shadow:\n        0 3px 0 #d97706,\n        0 7px 14px rgba(0, 0, 0, 0.3),\n        inset 0 1px 0 #ffffff;\n    overflow: hidden;\n}\n.saj-foundation-slot.is-filled::after {\n    content: \"\";\n    position: absolute;\n    inset: 3px;\n    border-radius: calc(var(--saj-radius) - 4px);\n    border: 1px solid rgba(245, 158, 11, 0.35);\n    pointer-events: none;\n}\n\n.saj-found-top {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    gap: 3px;\n    width: 100%;\n    z-index: 2;\n}\n.saj-found-progress-pill {\n    font-family: 'JetBrains Mono', monospace;\n    font-size: clamp(0.52rem, 0.8vw, 0.64rem);\n    font-weight: 900;\n    padding: 1px 6px;\n    border-radius: 999px;\n    background: #fef08a;\n    color: #92400e;\n    border: 1px solid #f59e0b;\n}\n.saj-found-name {\n    font-size: clamp(0.56rem, 0.92vw, 0.76rem);\n    font-weight: 900;\n    color: #1e293b;\n    line-height: 1.18;\n    margin: auto 0;\n    display: -webkit-box;\n    -webkit-line-clamp: 3;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n    z-index: 2;\n    word-break: break-word;\n    hyphens: auto;\n}\n.saj-found-bar {\n    width: 100%;\n    height: 5px;\n    border-radius: 999px;\n    background: rgba(180, 83, 9, 0.16);\n    overflow: hidden;\n    z-index: 2;\n}\n.saj-found-bar-fill {\n    height: 100%;\n    border-radius: 999px;\n    background: linear-gradient(90deg, #10b981, #34d399);\n    transition: width 0.3s var(--saj-spring);\n}\n.saj-found-last-term {\n    font-size: clamp(0.48rem, 0.72vw, 0.59rem);\n    font-weight: 700;\n    color: #475569;\n    background: rgba(255, 255, 255, 0.88);\n    border: 1px solid rgba(203, 213, 225, 0.9);\n    border-radius: 6px;\n    padding: 2px 5px;\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n    z-index: 2;\n}\n\n/* ==========================================================================\n   06. 1:1 SPIELKARTEN (ARGYLE-R\u00dcCKSEITE, PORZELLAN-WEISS & GOLD-KRONE)\n   ========================================================================== */\n.saj-tableau-col {\n    width: var(--saj-card-w);\n    min-height: var(--saj-card-h);\n    position: relative;\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    border-radius: var(--saj-radius);\n    transition: background 0.14s ease, box-shadow 0.14s ease;\n}\n\n.saj-card-wrap {\n    width: var(--saj-card-w);\n    position: relative;\n    flex-shrink: 0;\n    transition: transform 0.18s var(--saj-spring);\n}\n\n.saj-card-wrap.is-facedown {\n    height: var(--saj-overlap-down);\n    overflow: visible;\n    z-index: 1;\n}\n.saj-card-wrap.is-facedown .saj-card {\n    height: var(--saj-card-h);\n}\n\n.saj-card-wrap.is-covered-up {\n    height: var(--saj-overlap-up);\n    overflow: visible;\n}\n\n.saj-card {\n    width: var(--saj-card-w);\n    height: var(--saj-card-h);\n    border-radius: var(--saj-radius);\n    position: relative;\n    box-sizing: border-box;\n    display: flex;\n    flex-direction: column;\n    justify-content: space-between;\n    overflow: hidden;\n    backface-visibility: hidden;\n    -webkit-backface-visibility: hidden;\n}\n\n/* 1:1 K\u00d6NIGSBLAUER ARGYLE-KARTENR\u00dcCKEN (Vektor-SVG, Retina-perfekt!) */\n.saj-card.is-back {\n    background: #ffffff;\n    padding: 4px;\n    border: 1.5px solid #e2e8f0;\n    box-shadow: 0 3px 0 #cbd5e1, 0 5px 10px rgba(0, 0, 0, 0.26);\n}\n\n.saj-card-back-pattern {\n    width: 100%;\n    height: 100%;\n    border-radius: calc(var(--saj-radius) - 4px);\n    border: 1.5px solid #93c5fd;\n    background-color: #1d4ed8;\n    background-image: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%231d4ed8'/%3E%3Cpath d='M12 0L24 12L12 24L0 12Z' fill='%232563eb'/%3E%3Cpath d='M12 3L21 12L12 21L3 12Z' fill='none' stroke='%2360a5fa' stroke-opacity='0.45' stroke-width='0.9'/%3E%3Cpath d='M0 0L24 24M24 0L0 24' stroke='%2393c5fd' stroke-opacity='0.22' stroke-width='0.7'/%3E%3Ccircle cx='12' cy='12' r='1.7' fill='%23dbeafe' fill-opacity='0.7'/%3E%3C/svg%3E\");\n    background-size: 20px 20px;\n    box-shadow: inset 0 0 14px rgba(15, 23, 42, 0.36);\n    display: flex;\n    align-items: center;\n    justify-content: center;\n}\n\n.saj-back-emblem {\n    width: 30px;\n    height: 30px;\n    border-radius: 50%;\n    background: radial-gradient(circle, rgba(255, 255, 255, 0.25), rgba(30, 58, 138, 0.72));\n    border: 1.5px solid rgba(191, 219, 254, 0.7);\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    font-size: 0.85rem;\n    color: #ffffff;\n}\n\n/* 1:1 PORZELLAN-WEISSE BEGRIFFS-KARTE */\n.saj-card.is-term {\n    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 78%, #eef2f6 100%);\n    border: 1.5px solid #e2e8f0;\n    border-top: 3.5px solid var(--cat-color, #2563eb);\n    padding: 6px 6px 5px 6px;\n    color: #0f172a;\n    box-shadow: 0 3px 0 #cbd5e1, 0 6px 12px rgba(0, 0, 0, 0.24);\n}\n\n/* 1:1 GOLD-UMRANDETE KRANKHEITSBILD-KARTE (\ud83d\udc51) */\n.saj-card.is-disease {\n    background: linear-gradient(168deg, #fffef7 0%, #fef3c7 62%, #fde68a 100%);\n    border: 2.5px solid #f59e0b;\n    padding: 6px 6px 5px 6px;\n    color: #451a03;\n    box-shadow: 0 3px 0 #b45309, 0 7px 14px rgba(0, 0, 0, 0.28);\n}\n\n/* GPU-composited Lichtglanz NUR auf Desktop (Hover-Ger\u00e4te) via transform */\n@media (hover: hover) and (pointer: fine) {\n    .saj-card.is-disease::after {\n        content: \"\";\n        position: absolute;\n        top: -20%;\n        left: 0;\n        width: 55%;\n        height: 140%;\n        background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.65) 50%, transparent 80%);\n        transform: translate3d(-190%, 0, 0) skewX(-18deg);\n        animation: sajGoldSheenGpu 5.6s ease-in-out infinite;\n        pointer-events: none;\n        will-change: transform;\n    }\n    @keyframes sajGoldSheenGpu {\n        0%, 74% { transform: translate3d(-190%, 0, 0) skewX(-18deg); }\n        100%    { transform: translate3d(320%, 0, 0) skewX(-18deg); }\n    }\n    .saj-card-wrap.is-playable:hover {\n        transform: translate3d(0, -4px, 0);\n        z-index: 18;\n    }\n    .saj-card-wrap.is-playable:hover .saj-peek-slice {\n        margin-bottom: -1px;\n    }\n    .saj-stock-slot:hover { transform: translate3d(0, -2px, 0); }\n    .saj-foundation-slot.is-empty:hover {\n        border-color: #fde047;\n        background: rgba(253, 224, 71, 0.16);\n        transform: translate3d(0, -2px, 0);\n    }\n}\n\n/* Karten-Kopfzeile */\n.saj-card-head {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    gap: 3px;\n    width: 100%;\n    z-index: 3;\n}\n\n.saj-suit-chip {\n    display: inline-flex;\n    align-items: center;\n    gap: 2px;\n    padding: 1px 5px;\n    border-radius: 6px;\n    font-size: clamp(0.46rem, 0.74vw, 0.58rem);\n    font-weight: 800;\n    background: var(--cat-bg, rgba(37, 99, 235, 0.12));\n    color: var(--cat-color, #1d4ed8);\n    max-width: calc(100% - 22px);\n    overflow: hidden;\n    white-space: nowrap;\n    text-overflow: ellipsis;\n}\n\n.saj-card.is-disease .saj-suit-chip {\n    background: rgba(245, 158, 11, 0.22);\n    color: #92400e;\n}\n\n.saj-head-right {\n    display: flex;\n    align-items: center;\n    gap: 2px;\n    flex-shrink: 0;\n}\n\n.saj-stack-count-pill {\n    font-family: 'JetBrains Mono', monospace;\n    font-size: clamp(0.46rem, 0.7vw, 0.56rem);\n    font-weight: 900;\n    padding: 1px 4px;\n    border-radius: 999px;\n    background: #10b981;\n    color: #ffffff;\n}\n\n/* Spoilerfreier \u24d8 Button oben rechts */\n.saj-info-btn {\n    width: 19px;\n    height: 19px;\n    border-radius: 50%;\n    border: 1.5px solid rgba(37, 99, 235, 0.35);\n    background: rgba(239, 246, 255, 0.95);\n    color: #1d4ed8;\n    font-size: 0.62rem;\n    font-weight: 900;\n    line-height: 1;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    cursor: pointer;\n    padding: 0;\n    position: relative;\n    z-index: 6;\n    touch-action: manipulation;\n    transition: transform 0.14s var(--saj-spring), background 0.14s ease;\n}\n.saj-info-btn::after {\n    content: \"\";\n    position: absolute;\n    inset: -8px;\n}\n.saj-info-btn:hover {\n    background: #2563eb;\n    color: #ffffff;\n    transform: scale3d(1.14, 1.14, 1);\n}\n.saj-card.is-disease .saj-info-btn,\n.saj-foundation-slot .saj-info-btn {\n    border-color: rgba(180, 83, 9, 0.45);\n    background: rgba(255, 251, 235, 0.96);\n    color: #92400e;\n}\n.saj-card.is-disease .saj-info-btn:hover,\n.saj-foundation-slot .saj-info-btn:hover {\n    background: #d97706;\n    color: #ffffff;\n}\n\n/* Mittlerer Karteninhalt */\n.saj-card-body {\n    flex: 1;\n    display: flex;\n    flex-direction: column;\n    align-items: center;\n    justify-content: center;\n    text-align: center;\n    padding: 2px 2px;\n    position: relative;\n    z-index: 2;\n    min-height: 0;\n}\n\n.saj-card-term-text {\n    font-size: clamp(0.56rem, 0.96vw, 0.78rem);\n    font-weight: 800;\n    line-height: 1.18;\n    color: #0f172a;\n    word-break: break-word;\n    overflow-wrap: anywhere;\n    hyphens: auto;\n    -webkit-hyphens: auto;\n    display: -webkit-box;\n    -webkit-line-clamp: 5;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n}\n\n.saj-card-disease-crown {\n    font-size: clamp(0.95rem, 1.5vw, 1.28rem);\n    line-height: 1;\n    margin-bottom: 2px;\n}\n\n.saj-card-disease-name {\n    font-size: clamp(0.56rem, 0.94vw, 0.77rem);\n    font-weight: 900;\n    line-height: 1.16;\n    color: #451a03;\n    word-break: break-word;\n    overflow-wrap: anywhere;\n    hyphens: auto;\n    display: -webkit-box;\n    -webkit-line-clamp: 4;\n    -webkit-box-orient: vertical;\n    overflow: hidden;\n}\n\n/* Karten-Fu\u00dfzeile */\n.saj-card-foot {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    width: 100%;\n    z-index: 2;\n}\n.saj-icd-badge {\n    font-family: 'JetBrains Mono', monospace;\n    font-size: clamp(0.44rem, 0.68vw, 0.54rem);\n    font-weight: 800;\n    padding: 1px 5px;\n    border-radius: 5px;\n    background: rgba(180, 83, 9, 0.14);\n    color: #92400e;\n}\n.saj-foot-suit-mirror {\n    font-size: clamp(0.54rem, 0.8vw, 0.68rem);\n    opacity: 0.65;\n    transform: rotate(180deg);\n}\n.saj-foot-accent-bar {\n    height: 3px;\n    width: 24px;\n    border-radius: 999px;\n    opacity: 0.65;\n}\n\n/* Pre-Stack Peeking Slices */\n.saj-peeking-stack {\n    display: flex;\n    flex-direction: column;\n    width: 100%;\n    z-index: 1;\n}\n.saj-peek-slice {\n    width: 100%;\n    height: 22px;\n    padding: 0 6px;\n    margin-bottom: -4px;\n    border-radius: 9px 9px 0 0;\n    background: linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%);\n    border: 1.5px solid #cbd5e1;\n    border-top: 2.5px solid var(--cat-color, #2563eb);\n    color: #0f172a;\n    font-size: clamp(0.48rem, 0.72vw, 0.6rem);\n    font-weight: 800;\n    display: flex;\n    align-items: center;\n    gap: 4px;\n    box-sizing: border-box;\n}\n.saj-peek-slice span {\n    white-space: nowrap;\n    overflow: hidden;\n    text-overflow: ellipsis;\n}\n\n/* Interaktive Zust\u00e4nde (rein GPU-composited) */\n.saj-card-wrap.is-playable {\n    cursor: grab;\n    touch-action: none !important;\n    z-index: 5;\n}\n\n.saj-card-wrap.is-selected {\n    transform: translate3d(0, -6px, 0) scale3d(1.03, 1.03, 1) !important;\n    z-index: 25 !important;\n}\n.saj-card-wrap.is-selected .saj-card {\n    box-shadow: 0 0 0 3px #38bdf8, 0 10px 20px rgba(0, 0, 0, 0.36) !important;\n}\n\n.saj-card-wrap.is-hinted .saj-card,\n.saj-foundation-slot.is-hinted,\n.saj-stock-slot.is-hinted {\n    box-shadow: 0 0 0 3.5px #fde047, 0 8px 20px rgba(253, 224, 71, 0.45) !important;\n    animation: sajHintPulse 0.85s ease-in-out infinite alternate;\n}\n@keyframes sajHintPulse {\n    from { transform: translate3d(0, 0, 0); }\n    to   { transform: translate3d(0, -3px, 0) scale3d(1.025, 1.025, 1); }\n}\n\n.saj-card-wrap.is-dragging-origin {\n    opacity: 0.16 !important;\n    transform: scale3d(0.95, 0.95, 1) !important;\n}\n\n.saj-foundation-slot.is-drop-hover,\n.saj-tableau-col.is-drop-hover {\n    box-shadow: 0 0 0 3px #fde047 !important;\n    background: rgba(253, 224, 71, 0.2) !important;\n    transform: scale3d(1.025, 1.025, 1);\n}\n\n/* 3D Flip Animation beim Aufdecken */\n@keyframes sajCardFlip3D {\n    0%   { transform: perspective(650px) rotateY(165deg) scale3d(0.94, 0.94, 1); }\n    55%  { transform: perspective(650px) rotateY(-10deg) scale3d(1.03, 1.03, 1); }\n    100% { transform: perspective(650px) rotateY(0deg) scale3d(1, 1, 1); }\n}\n.saj-anim-flip .saj-card {\n    animation: sajCardFlip3D 0.32s var(--saj-spring) both;\n    will-change: transform;\n}\n\n/* Gestaffelte Deal-Animation */\n@keyframes sajDealIn {\n    0%   { opacity: 0; transform: translate3d(0, -38px, 0) scale3d(0.86, 0.86, 1); }\n    100% { opacity: 1; transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }\n}\n.saj-anim-deal {\n    animation: sajDealIn 0.3s var(--saj-spring) both;\n    animation-delay: var(--deal-delay, 0ms);\n}\n\n/* Match-Pop & Error-Shake */\n@keyframes sajPopIn {\n    0%   { transform: scale3d(0.88, 0.88, 1); }\n    55%  { transform: scale3d(1.05, 1.05, 1); }\n    100% { transform: scale3d(1, 1, 1); }\n}\n.saj-anim-pop {\n    animation: sajPopIn 0.3s var(--saj-spring) both;\n}\n\n@keyframes sajShakeErr {\n    0%, 100% { transform: translate3d(0, 0, 0); }\n    20% { transform: translate3d(-6px, 0, 0) rotate(-1.2deg); }\n    40% { transform: translate3d(6px, 0, 0) rotate(1.2deg); }\n    60% { transform: translate3d(-4px, 0, 0); }\n    80% { transform: translate3d(4px, 0, 0); }\n}\n.saj-anim-shake {\n    animation: sajShakeErr 0.36s ease-out both;\n}\n.saj-anim-shake .saj-card,\n.saj-foundation-slot.saj-anim-shake {\n    box-shadow: 0 0 0 3px #ef4444 !important;\n}\n\n/* 60/120fps GPU Drag Ghost (KEIN filter: drop-shadow! Reine box-shadow auf .saj-card!) */\nbody.saj-pointer-dragging,\nbody.saj-pointer-dragging * {\n    user-select: none !important;\n    -webkit-user-select: none !important;\n    -webkit-touch-callout: none !important;\n    cursor: grabbing !important;\n}\n.saj-drag-ghost {\n    position: fixed !important;\n    top: 0;\n    left: 0;\n    margin: 0 !important;\n    pointer-events: none !important;\n    z-index: 10090 !important;\n    will-change: transform;\n    contain: layout style;\n}\n.saj-drag-ghost .saj-card {\n    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.44), 0 0 0 2px rgba(255, 255, 255, 0.7) !important;\n}\n\n/* Fliegender FLIP-Kartenklon (ohne teuren filter: drop-shadow) */\n.saj-flying-card {\n    position: fixed !important;\n    top: 0;\n    left: 0;\n    margin: 0 !important;\n    pointer-events: none !important;\n    z-index: 10085 !important;\n    will-change: transform;\n    contain: layout style;\n}\n.saj-flying-card .saj-card {\n    box-shadow: 0 14px 28px rgba(0, 0, 0, 0.38) !important;\n}\n\n/* ==========================================================================\n   07. 1:1 UNTERE GL\u00c4NZENDE BLAUE 3D-ACTION-BUTTONS (TIPP / UNDO / JOKER)\n   ========================================================================== */\n.saj-bottom-dock {\n    position: relative;\n    z-index: 25;\n    display: flex;\n    align-items: center;\n    justify-content: center;\n    gap: 12px;\n    padding: 6px 14px calc(10px + env(safe-area-inset-bottom, 0px)) 14px;\n    flex-shrink: 0;\n}\n\n.saj-3d-btn {\n    position: relative;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    gap: 7px;\n    min-width: 96px;\n    height: 44px;\n    padding: 0 18px;\n    border-radius: 16px;\n    border: 2px solid #bae6fd;\n    background: linear-gradient(180deg, #60c8ff 0%, #258ef7 48%, #1565d8 100%);\n    color: #ffffff;\n    font-family: inherit;\n    font-size: 0.84rem;\n    font-weight: 900;\n    letter-spacing: 0.01em;\n    text-shadow: 0 1.5px 0 rgba(12, 42, 102, 0.55);\n    box-shadow:\n        0 5px 0 #0e469e,\n        0 8px 16px rgba(0, 0, 0, 0.3),\n        inset 0 2px 1px rgba(255, 255, 255, 0.5);\n    cursor: pointer;\n    touch-action: manipulation;\n    transition: transform 0.12s var(--saj-spring), box-shadow 0.12s ease;\n}\n\n.saj-3d-btn::before {\n    content: \"\";\n    position: absolute;\n    top: 3px;\n    left: 10px;\n    right: 10px;\n    height: 36%;\n    border-radius: 999px;\n    background: linear-gradient(180deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0.04) 100%);\n    pointer-events: none;\n}\n\n.saj-3d-btn:hover:not(:disabled) { transform: translate3d(0, -2px, 0); }\n.saj-3d-btn:active:not(:disabled) {\n    transform: translate3d(0, 3px, 0);\n    box-shadow: 0 2px 0 #0e469e, 0 4px 8px rgba(0, 0, 0, 0.28);\n}\n.saj-3d-btn:disabled {\n    opacity: 0.45;\n    cursor: not-allowed;\n}\n\n.saj-3d-btn.is-joker {\n    border-color: #c7d2fe;\n    background: linear-gradient(180deg, #818cf8 0%, #4f46e5 52%, #3730a3 100%);\n    box-shadow:\n        0 5px 0 #261e7a,\n        0 8px 16px rgba(0, 0, 0, 0.3),\n        inset 0 2px 1px rgba(255, 255, 255, 0.48);\n}\n.saj-3d-btn.is-autofinish {\n    border-color: #fef08a;\n    background: linear-gradient(180deg, #facc15 0%, #eab308 50%, #ca8a04 100%);\n    color: #422006;\n    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);\n    box-shadow:\n        0 5px 0 #854d0e,\n        0 8px 18px rgba(234, 179, 8, 0.38),\n        inset 0 2px 1px rgba(255, 255, 255, 0.62);\n    animation: sajPopIn 0.3s var(--saj-spring);\n}\n\n.saj-btn-badge {\n    position: absolute;\n    top: -7px;\n    right: -6px;\n    min-width: 22px;\n    height: 22px;\n    padding: 0 5px;\n    border-radius: 999px;\n    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);\n    border: 2px solid #ffffff;\n    color: #451a03;\n    font-family: 'JetBrains Mono', monospace;\n    font-size: 0.68rem;\n    font-weight: 900;\n    display: inline-flex;\n    align-items: center;\n    justify-content: center;\n    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);\n    text-shadow: none;\n}\n\n/* ==========================================================================\n   08. MODALS (KATEGORIEN-INFO MIT ERKL\u00c4RUNGEN, JSON-IMPORTER, DEBRIEFING)\n   ========================================================================== */\n.saj-modal-backdrop {\n    position: fixed;\n    inset: 0;\n    z-index: 10100;\n    background: rgba(3, 14, 10, 0.78);\n    display: none;\n    align-items: center;\n    justify-content: center;\n    padding: 14px;\n}\n.saj-modal-backdrop.is-open {\n    display: flex;\n    animation: fadeIn 0.14s ease-out both;\n}\n\n.saj-modal-card {\n    width: 100%;\n    max-width: 620px;\n    max-height: 88dvh;\n    overflow-y: auto;\n    -webkit-overflow-scrolling: touch;\n    overscroll-behavior: contain;\n    border-radius: 20px;\n    background: var(--surface-card, #0f172a);\n    border: 1.5px solid var(--border-subtle, rgba(148, 163, 184, 0.25));\n    box-shadow: 0 22px 54px rgba(0, 0, 0, 0.55);\n    color: var(--text-strong, #f8fafc);\n    padding: 20px 22px;\n    animation: modalScaleIn 0.2s var(--saj-spring) both;\n}\n\n.saj-modal-head {\n    display: flex;\n    justify-content: space-between;\n    align-items: flex-start;\n    gap: 12px;\n    padding-bottom: 12px;\n    margin-bottom: 14px;\n    border-bottom: 1px solid var(--divider-color, rgba(148, 163, 184, 0.18));\n}\n.saj-modal-close {\n    width: 32px;\n    height: 32px;\n    border-radius: 10px;\n    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));\n    background: var(--surface-subtle, rgba(30, 41, 59, 0.7));\n    color: var(--text-strong, #f8fafc);\n    font-weight: 800;\n    cursor: pointer;\n    flex-shrink: 0;\n}\n\n/* Zugeordnete Karten-Liste in der Kategoriekarten-Info */\n.saj-collected-list {\n    display: flex;\n    flex-direction: column;\n    gap: 9px;\n    max-height: 44vh;\n    overflow-y: auto;\n    -webkit-overflow-scrolling: touch;\n    padding-right: 2px;\n}\n\n.saj-collected-item {\n    padding: 11px 13px;\n    border-radius: 12px;\n    background: var(--surface-subtle, rgba(15, 23, 42, 0.65));\n    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));\n    border-left: 4px solid var(--item-color, #10b981);\n}\n\n.saj-collected-item-head {\n    display: flex;\n    justify-content: space-between;\n    align-items: center;\n    gap: 8px;\n    margin-bottom: 5px;\n    flex-wrap: wrap;\n}\n\n.saj-collected-item-term {\n    font-size: 0.88rem;\n    font-weight: 800;\n    color: var(--text-strong, #f8fafc);\n}\n\n.saj-collected-item-cat {\n    font-size: 0.66rem;\n    font-weight: 800;\n    padding: 2px 8px;\n    border-radius: 999px;\n}\n\n.saj-collected-item-expl {\n    font-size: 0.81rem;\n    line-height: 1.52;\n    color: var(--text-muted, #cbd5e1);\n}\n\n.saj-dropzone {\n    border: 2px dashed #10b981;\n    border-radius: 14px;\n    padding: 18px 14px;\n    text-align: center;\n    background: rgba(16, 185, 129, 0.08);\n    color: var(--text-strong, #f8fafc);\n    cursor: pointer;\n    transition: background 0.16s ease, border-color 0.16s ease;\n    margin-bottom: 12px;\n}\n.saj-dropzone:hover,\n.saj-dropzone.is-dragover {\n    background: rgba(16, 185, 129, 0.18);\n    border-color: #34d399;\n}\n\n.saj-json-textarea {\n    width: 100%;\n    min-height: 155px;\n    border-radius: 12px;\n    padding: 12px;\n    font-family: 'JetBrains Mono', monospace;\n    font-size: 0.78rem;\n    line-height: 1.5;\n    background: var(--input-bg, rgba(6, 9, 19, 0.8));\n    color: var(--text-strong, #f8fafc);\n    border: 1.5px solid var(--border-subtle, rgba(148, 163, 184, 0.28));\n    outline: none;\n    resize: vertical;\n}\n.saj-json-textarea:focus { border-color: #10b981; }\n\n.saj-preview-box {\n    margin-top: 10px;\n    padding: 10px 14px;\n    border-radius: 12px;\n    font-size: 0.79rem;\n    line-height: 1.45;\n}\n.saj-preview-box.valid {\n    background: rgba(16, 185, 129, 0.14);\n    border: 1px solid rgba(16, 185, 129, 0.45);\n    color: var(--text-strong, #ecfdf5);\n}\n.saj-preview-box.invalid {\n    background: rgba(239, 68, 68, 0.14);\n    border: 1px solid rgba(239, 68, 68, 0.45);\n    color: #fca5a5;\n}\n\n/* Debriefing KPIs */\n.saj-debrief-kpis {\n    display: grid;\n    grid-template-columns: repeat(4, 1fr);\n    gap: 8px;\n    margin-bottom: 14px;\n}\n.saj-debrief-kpi {\n    background: var(--surface-subtle, rgba(15, 23, 42, 0.65));\n    border: 1px solid var(--border-subtle, var(--card-border));\n    border-radius: 12px;\n    padding: 10px 8px;\n    text-align: center;\n}\n.saj-debrief-kpi strong {\n    display: block;\n    font-family: 'JetBrains Mono', monospace;\n    font-size: 1.08rem;\n    color: #10b981;\n}\n.saj-debrief-kpi span {\n    font-size: 0.66rem;\n    color: var(--text-muted, #94a3b8);\n    font-weight: 700;\n}\n\n/* ==========================================================================\n   09. RESPONSIVE FEINSCHLIFF (PC, MAC, IPAD & SMARTPHONE)\n   ========================================================================== */\n@media screen and (max-width: 768px) {\n    .saj-stage:not(.is-fullscreen) {\n        height: calc(100dvh - 118px);\n        min-height: 490px;\n        border-radius: 14px;\n        border-width: 2px;\n    }\n    .saj-topbar {\n        padding: 0 8px 2px 8px;\n        gap: 6px;\n    }\n    .saj-moves-banner {\n        min-width: 54px;\n        padding: 4px 9px 9px 9px;\n        border-radius: 0 0 14px 14px;\n    }\n    .saj-deck-title-chip { display: none; }\n    .saj-top-btn .saj-btn-txt { display: none; }\n    .saj-top-btn { padding: 0 8px; height: 30px; }\n    .saj-hud-pill { padding: 4px 8px; font-size: 0.68rem; }\n    .saj-board-area { padding: 4px 5px 2px 5px; gap: 7px; }\n    .saj-bottom-dock { gap: 8px; padding: 4px 8px calc(8px + env(safe-area-inset-bottom, 0px)) 8px; }\n    .saj-3d-btn {\n        min-width: 78px;\n        height: 40px;\n        padding: 0 12px;\n        font-size: 0.76rem;\n        border-radius: 13px;\n    }\n    .saj-info-btn {\n        width: 16px;\n        height: 16px;\n        font-size: 0.56rem;\n    }\n    .saj-debrief-kpis {\n        grid-template-columns: repeat(2, 1fr);\n    }\n}\n\n@media screen and (max-width: 480px) {\n    .saj-card.is-back { padding: 2.5px; }\n    .saj-back-emblem { width: 20px; height: 20px; font-size: 0.62rem; }\n    .saj-card.is-term,\n    .saj-card.is-disease {\n        padding: 4px 4px 3px 4px;\n    }\n    .saj-foundation-slot.is-filled {\n        padding: 4px 4px 3px 4px;\n    }\n    .saj-found-last-term { display: none; }\n    .saj-suit-chip .saj-suit-lbl { display: none; }\n    .saj-3d-btn {\n        min-width: 68px;\n        height: 38px;\n        padding: 0 10px;\n        font-size: 0.72rem;\n    }\n}\n";

    function ensureSajStylesLoaded() {
        try {
            const loaded = getComputedStyle(document.documentElement).getPropertyValue('--saj-css-loaded').trim();
            if (loaded === '1') return;
        } catch (_e) {}
        if (document.getElementById('saj-medcheck-inline-css')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'saj-medcheck-inline-css';
        styleEl.textContent = FALLBACK_SAJ_CSS;
        document.head.appendChild(styleEl);
    }

    function isTouchDevice() {
        return (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
               (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    }

    // Cloud & Lobby Runtime States
    let cloudPublishedDeckIds = new Set();
    let isSyncingCloud = false;
    let solSuperFolderStates = {};
    let solSubFolderStates = {};
    let draggedSolDeckId = null;
    let draggedSolSubFolder = null;
    let solSearchQuery = '';

    let mixerConfig = {
        difficulty: 'easy',
        sourceScope: 'ALL'
    };

    const MIXER_PRESETS = {
        easy:   { id: 'easy',   label: 'Einfach (≥ 35 Karten)',     minCards: 35, targetCards: 38, maxCards: 43, desc: '5–6 zufällige Krankheitsbilder • Mindestens 35 Spielkarten' },
        medium: { id: 'medium', label: 'Mittel (~ 50 Karten)',      minCards: 46, targetCards: 52, maxCards: 57, desc: '7–8 zufällige Krankheitsbilder • Klinisches Dienst-Niveau' },
        hard:   { id: 'hard',   label: 'Schwierig (bis 70 Karten)', minCards: 62, targetCards: 68, maxCards: 70, desc: '10–11 Krankheitsbilder im Marathon • Bis zu 70 Spielkarten' }
    };

    // ----------------------------------------------------------------------
    // 01. INTEGRIERTE STAATSEXAMENS-DEMODECKS
    // ----------------------------------------------------------------------
    const BUILTIN_DECKS = [
        {
            deck_id: 'builtin_ddx_neuro_degen_01',
            title: 'DDx: Atypische Parkinson-Syndrome & Demenzen',
            medical_field: 'Neurologie',
            folder_name: 'Neurologie',
            difficulty: 'Staatsexamen',
            description: 'Differentialdiagnostische Abgrenzung von PSP, MSA, Lewy-Body-Demenz und Kortikobasaler Degeneration anhand Klinik, MRT-Zeichen und Neuropathologie.',
            is_builtin: true,
            diseases: [
                {
                    disease_id: 'psp',
                    name: 'Progressive supranukleäre Blickparese (PSP)',
                    icd10: 'G23.1',
                    color_accent: '#38bdf8',
                    clinical_pearl: '4R-Tauopathie mit charakteristischer Mittelhirnatrophie, vertikaler Blickparese und früher posturaler Instabilität.',
                    cards: [
                        { term: 'Vertikale Blickparese (v.a. nach unten)', category: 'Klinik', explanation: 'Schädigung des rostralen interstitiellen Kerns des Fasciculus longitudinalis medialis (riMLF) im Mittelhirn. Patienten können beim Essen oft nicht auf den Teller blicken.' },
                        { term: 'Hummingbird-Sign (Kolibri-Zeichen)', category: 'Diagnostik', explanation: 'Atrophie des Mesencephalons (Schnabel/Kopf des Kolibris) bei erhaltenem Pons (Bauch des Kolibris) im mediosagittalen T1-MRT.' },
                        { term: '4-Repeat-Tau (Tufted Astrocytes)', category: 'Pathophysiologie', explanation: 'Pathognomonische neuropathologische Ablagerung von 4R-Tau-Isoformen in büschelförmigen Astrozyten und subkortikalen Neurofibrillenbündeln.' },
                        { term: 'Frühe ungebremste Stürze nach hinten', category: 'Klinik', explanation: 'Ausgeprägte posturale Instabilität und axiale Rigidität bereits im 1. Krankheitsjahr (wichtige Red Flag gegen den idiopathischen Morbus Parkinson).' },
                        { term: 'Mickey-Mouse-Sign im axialen MRT', category: 'Diagnostik', explanation: 'Verschmächtigung des anteroposterioren Mittelhirndurchmessers mit konkaver Einziehung der Hirnschenkel im axialen Schnittbild.' },
                        { term: 'Kaum / kein Ansprechen auf L-Dopa', category: 'Therapie', explanation: 'Durch den Untergang postsynaptischer striataler Dopaminrezeptoren bleibt die dopaminerge Substitutionstherapie meist wirkungslos.' }
                    ]
                },
                {
                    disease_id: 'msa',
                    name: 'Multisystematrophie (MSA-P / MSA-C)',
                    icd10: 'G90.3',
                    color_accent: '#a855f7',
                    clinical_pearl: 'Alpha-Synukleinopathie mit schwerer früher autonomer Dysfunktion sowie parkinsonoidem (MSA-P) oder zerebellärem (MSA-C) Phänotyp.',
                    cards: [
                        { term: 'Hot-Cross-Bun-Zeichen im Pons', category: 'Diagnostik', explanation: 'Kreuzförmige T2-Hyperintensität in der Brücke durch selektive Degeneration pontozerebellärer Fasern.' },
                        { term: 'Gliale Einschlüsse (Papp-Lantos-Körper)', category: 'Pathophysiologie', explanation: 'Alpha-Synuklein-Aggregate lagern sich primär in Oligodendrozyten (Glia) statt nur in Neuronen ab.' },
                        { term: 'Frühe schwere Orthostase & Inkontinenz', category: 'Klinik', explanation: 'Ausgeprägte autonome Beteiligung durch Degeneration präganglionärer sympathischer Neurone im Nucleus intermediolateralis und Onuf-Kern.' },
                        { term: 'Nächtlicher inspiratorischer Larynxstridor', category: 'Klinik', explanation: 'Gefährliche Stimmbandabduktionsparese (M. cricoarytaenoideus posterior) mit Risiko des plötzlichen nächtlichen Herztodes.' },
                        { term: 'Putaminale Randatrophie (T2-Randsaum)', category: 'Diagnostik', explanation: 'Typisches dorsolaterales T2-MRT-Korrelat der striatonigralen Degeneration beim parkinsonoiden Subtyp.' },
                        { term: 'Fludrocortison / Midodrin', category: 'Therapie', explanation: 'Symptomatische Volumensubstitution (Mineralokortikoid) und Alpha-1-Agonismus bei schwerer neurogener orthostatischer Hypotonie.' }
                    ]
                },
                {
                    disease_id: 'lbd',
                    name: 'Lewy-Körperchen-Demenz (LBD)',
                    icd10: 'G31.82',
                    color_accent: '#10b981',
                    clinical_pearl: 'Synukleinopathie mit der 1-Jahres-Regel (Demenz vor oder gleichzeitig mit Parkinsonismus), optischen Halluzinationen und extremer Neuroleptika-Sensitivität.',
                    cards: [
                        { term: 'Szenische optische Halluzinationen', category: 'Klinik', explanation: 'Detaillierte, oft wiederkehrende visuelle Trugwahrnehmungen (z.B. Personen oder Tiere im Raum) bereits im Frühstadium.' },
                        { term: 'Starke Fluktuationen der Vigilanz', category: 'Klinik', explanation: 'Ausgeprägte Tagesschwankungen zwischen nahezu luziden Phasen und starker Verwirrtheit oder Tagesmüdigkeit.' },
                        { term: 'Paradoxe Neuroleptika-Überempfindlichkeit', category: 'Therapie', explanation: 'Klassische D2-Rezeptorantagonisten (z.B. Haloperidol) können schwerste akinetische Krisen und ein malignes neuroleptisches Syndrom auslösen!' },
                        { term: 'REM-Schlaf-Verhaltensstörung (RBD)', category: 'Klinik', explanation: 'Fehlende physiologische Muskelatonie im REM-Schlaf mit motorischem Ausagieren von Träumen (oft Jahre vor Demenzbeginn).' },
                        { term: 'Erhalt des medialen Temporallappens', category: 'Diagnostik', explanation: 'Im cMRT wichtige strukturelle Abgrenzung zur Alzheimer-Demenz, welche frühzeitig eine Hippocampusatrophie zeigt.' },
                        { term: 'Rivastigmin (AChE-Hemmer)', category: 'Therapie', explanation: 'Durch das schwere kortikale cholinerge Defizit bessert die ChE-Hemmung sowohl Kognition als auch visuelle Halluzinationen.' }
                    ]
                },
                {
                    disease_id: 'cbd',
                    name: 'Kortikobasale Degeneration (CBD)',
                    icd10: 'G31.8',
                    color_accent: '#f59e0b',
                    clinical_pearl: 'Stark asymmetrische 4R-Tauopathie mit Kombination aus basalganglionären und kortikalen Funktionsstörungen.',
                    cards: [
                        { term: 'Alien-Limb-Phänomen (Fremde Hand)', category: 'Klinik', explanation: 'Unwillkürliche, scheinbar zweckgebundene autonome Bewegungen einer Extremität, die vom Patienten als fremd erlebt wird.' },
                        { term: 'Asymmetrische Apraxie & Dystonie', category: 'Klinik', explanation: 'Einseitiger Beginn mit Unfähigkeit, erlernte zweckgerichtete Bewegungen auszuführen, trotz intakter Primärmotorik.' },
                        { term: 'Astereognosie (kortikale Sensibilität ↓)', category: 'Klinik', explanation: 'Unfähigkeit, Gegenstände allein durch Betasten zu erkennen, infolge einer Beteiligung des somatosensorischen Parietalkortex.' },
                        { term: 'Asymmetrische frontoparietale Atrophie', category: 'Diagnostik', explanation: 'Im MRT streng kontralateral zur klinisch stärker betroffenen Körperseite betonte Hirnrindenverschmächtigung.' },
                        { term: 'Astrocytic Plaques & Ballonierte Neurone', category: 'Pathophysiologie', explanation: 'Charakteristisches histopathologisches Korrelat der 4R-Tau-Pathologie im frontoparietalen Kortex und Striatum.' },
                        { term: 'Kortikaler aktionsinduzierter Myoklonus', category: 'Klinik', explanation: 'Durch Berührung oder Willkürbewegung ausgelöstes, blitzartiges Muskelzucken der betroffenen Extremität.' }
                    ]
                }
            ]
        },
        {
            deck_id: 'builtin_ddx_myelopathy_02',
            title: 'DDx: Akute & subakute Myelopathien',
            medical_field: 'Neurologie / Notfallmedizin',
            folder_name: 'Neurologie',
            difficulty: 'Staatsexamen',
            description: 'Triage und Differenzierung vaskulärer, autoimmun-entzündlicher, metabolischer und kompressiver Rückenmarksläsionen.',
            is_builtin: true,
            diseases: [
                {
                    disease_id: 'asa_syndrom',
                    name: 'Arteria-spinalis-anterior-Syndrom',
                    icd10: 'G95.1',
                    color_accent: '#ef4444',
                    clinical_pearl: 'Ischämie der ventralen 2/3 des Myelons mit dissoziierter Sensibilitätsstörung bei erhaltenem Hinterstrang.',
                    cards: [
                        { term: 'Dissoziierte Sensibilitätsstörung', category: 'Klinik', explanation: 'Bilaterales Erlöschen des Schmerz- und Temperaturempfindens (Tractus spinothalamicus) bei intaktem Lagesinn und Vibrationsempfinden (Hinterstränge).' },
                        { term: 'Eulenaugen-Zeichen (Snake-Eyes) im MRT', category: 'Diagnostik', explanation: 'Bilaterale punktförmige T2-Hyperintensität der metabolisch besonders vulnerablen Vorderhörner im axialen Schnittbild.' },
                        { term: 'Verlegung der A. radicularis magna', category: 'Pathophysiologie', explanation: 'Häufig durch ein Aortenaneurysma oder eine Aortendissektion ausgelöste Unterbrechung des wichtigsten thorakolumbalen Zuflusses (Adamkiewicz).' },
                        { term: 'Perakuter Schmerz & schlaffe Paraparese', category: 'Klinik', explanation: 'Schlagartiger Beginn innerhalb von Minuten mit initialem spinalem Schock (schlaffe Parese, Areflexie und Harnverhalt).' },
                        { term: 'Sofortiges Angio-CT Thorax/Abdomen', category: 'Diagnostik', explanation: 'Zwingender notfallmäßiger Ausschluss einer zugrundeliegenden Aortendissektion vor jeder gerinnungsaktiven Therapie.' }
                    ]
                },
                {
                    disease_id: 'nmosd',
                    name: 'NMOSD (Neuromyelitis-optica-Spektrum)',
                    icd10: 'G36.0',
                    color_accent: '#38bdf8',
                    clinical_pearl: 'Primäre Autoimmun-Astrozytopathie (AQP4-IgG) mit langstreckiger Myelitis und schwerer Optikusneuritis.',
                    cards: [
                        { term: 'LETM (Myelonläsion ≥ 3 Segmente)', category: 'Diagnostik', explanation: 'Longitudinale extensive transversale Myelitis, die sich im sagittalen Spinal-MRT zentral über 3 oder mehr Wirbelkörpersegmente erstreckt.' },
                        { term: 'Anti-Aquaporin-4-IgG (AQP4-Ak)', category: 'Diagnostik', explanation: 'Hochspezifischer Serum-Autoantikörper gegen Wasserkanäle auf den Astrozyten-Endfüßchen der Blut-Hirn-Schranke.' },
                        { term: 'CAVE: Interferon-beta triggert Schübe!', category: 'Therapie', explanation: 'Klassische MS-Basistherapeutika (Interferon-beta, Fingolimod, Natalizumab) führen zu fatalen Exazerbationen und sind kontraindiziert.' },
                        { term: 'Area-postrema-Syndrom (Singultus)', category: 'Klinik', explanation: 'Unstillbarer Schluckauf und Erbrechen durch Entzündung des Brechzentrums am Boden des 4. Ventrikels.' },
                        { term: 'Neutrophile Pleozytose meist OHNE OKB', category: 'Diagnostik', explanation: 'Im akuten Schub oft ausgeprägte Zellzahlerhöhung im Liquor bei typischerweise fehlenden oligoklonalen Banden.' }
                    ]
                },
                {
                    disease_id: 'funikulaere_myelose',
                    name: 'Funikuläre Myelose (Vitamin-B12-Mangel)',
                    icd10: 'E53.8',
                    color_accent: '#10b981',
                    clinical_pearl: 'Subakute kombinierte Degeneration der Hinterstränge und Pyramidenbahnen durch Cobalaminmangel oder Lachgas-Abusus.',
                    cards: [
                        { term: 'Umgekehrtes V-Zeichen dorsal im MRT', category: 'Diagnostik', explanation: 'Symmetrische dorsale T2-Hyperintensität der Hinterstränge (Fasciculus gracilis und cuneatus) im axialen Spinal-MRT.' },
                        { term: 'Lachgas (N2O) oxidiert Cobalt-Ion', category: 'Pathophysiologie', explanation: 'Inaktiviert die Methionin-Synthase und provoziert einen akuten funktionellen Substratmangel trotz oft noch normalem Gesamt-B12 im Serum.' },
                        { term: 'Methylmalonsäure (MMA) sensitiv ↑↑', category: 'Diagnostik', explanation: 'Hochsensitiver metabolischer Frühmarker eines intrazellulären Mangels, noch bevor eine megaloblastäre Anämie auftritt.' },
                        { term: 'Spinale Ataxie + Babinski + ASR ↓', category: 'Klinik', explanation: 'Klassische Trias aus Hinterstrangschädigung, Pyramidenbahnzeichen und gleichzeitiger peripherer Polyneuropathie.' },
                        { term: 'Parenterales Hydroxocobalamin', category: 'Therapie', explanation: 'Muss zwingend vor einer etwaigen Folsäure-Gabe erfolgen, um eine Dekompensation der neurologischen Symptomatik zu verhindern.' }
                    ]
                },
                {
                    disease_id: 'spinaler_epiduralabszess',
                    name: 'Spinaler Epiduralabszess (SEA)',
                    icd10: 'G06.1',
                    color_accent: '#f59e0b',
                    clinical_pearl: 'Neurochirurgischer Notfall (meist S. aureus) mit klassischer Trias aus lokalem Rückenschmerz, Fieber und progredientem neurologischem Defizit.',
                    cards: [
                        { term: 'Trias: Klopfschmerz + Fieber + Parese', category: 'Klinik', explanation: 'Typische klinische Befundkonstellation bei raumfordernder Eiteransammlung zwischen Dura mater und Wirbelperiost.' },
                        { term: 'Staphylococcus aureus (häufigster Erreger)', category: 'Pathophysiologie', explanation: 'Hämatogene Streuung (z.B. bei i.v.-Drogenabusus, Endokarditis) oder Fortleitung einer Spondylodiszitis.' },
                        { term: 'Ringförmiges KM-Enhancement epidural', category: 'Diagnostik', explanation: 'Beweisender Befund im Kontrastmittel-MRT der gesamten Wirbelsäule mit Kompression des Duralsacks.' },
                        { term: 'CAVE: Keine LP durch infiziertes Gewebe!', category: 'Komplikation', explanation: 'Eine Lumbalpunktion auf Höhe der Läsion birgt das hohe Risiko einer iatrogenen Keimverschleppung in den Subarachnoidalraum.' },
                        { term: 'Notfall-Laminektomie + i.v.-Antibiose', category: 'Therapie', explanation: 'Sofortige chirurgische Dekompression innerhalb weniger Stunden kombiniert mit kalkulierter bakterizider Antibiotikatherapie.' }
                    ]
                }
            ]
        },
        {
            deck_id: 'builtin_ddx_neuro_autoimmun_03',
            title: 'DDx: Neuromuskuläre & ZNS-Autoimmunsyndrome',
            medical_field: 'Neurologie',
            folder_name: 'Neurologie',
            difficulty: 'Staatsexamen',
            description: 'Abgrenzung von Myasthenia gravis, Lambert-Eaton-Syndrom, Guillain-Barré-Syndrom und Creutzfeldt-Jakob-Erkrankung.',
            is_builtin: true,
            diseases: [
                {
                    disease_id: 'myasthenia_gravis',
                    name: 'Myasthenia gravis (MG)',
                    icd10: 'G70.0',
                    color_accent: '#ec4899',
                    clinical_pearl: 'Postsynaptische Autoimmunerkrankung gegen ACh-Rezeptoren oder MuSK mit belastungsabhängiger Ermüdbarkeit.',
                    cards: [
                        { term: 'Dekrement in der 3-Hz-Serienstimulation', category: 'Diagnostik', explanation: 'Elektrophysiologischer Amplitudenabfall des Summenmuskelaktionspotentials um mehr als 10 Prozent bei repetitiver Reizung.' },
                        { term: 'Postsynaptische Anti-AChR- / Anti-MuSK-Ak', category: 'Pathophysiologie', explanation: 'Komplementvermittelte Zerstörung und Internalisierung nikotinerger Acetylcholinrezeptoren an der motorischen Endplatte.' },
                        { term: 'Positiver Simpson-Test & Ice-Pack-Test', category: 'Diagnostik', explanation: 'Zunahme der Ptosis beim Aufwärtsblicken für 60 Sekunden; Besserung durch lokale Kühlung infolge reduzierter Cholinesterase-Aktivität.' },
                        { term: 'Thymushyperplasie / Thymom-Assoziation', category: 'Pathophysiologie', explanation: 'Zwingende Schnittbildgebung des vorderen Mediastinums (CT-Thorax) bei Erstdiagnose.' },
                        { term: 'Pyridostigmin + Thymektomie / Steroide', category: 'Therapie', explanation: 'Symptomatische Hemmung des synaptischen ACh-Abbaus kombiniert mit kausaler Immunsuppression.' },
                        { term: 'CAVE: Aminoglykoside & Fluorchinolone!', category: 'Komplikation', explanation: 'Bestimmte Antibiotika, Magnesium und Betablocker können eine lebensbedrohliche myasthene Krise triggern.' }
                    ]
                },
                {
                    disease_id: 'lems',
                    name: 'Lambert-Eaton-Myasthenie-Syndrom (LEMS)',
                    icd10: 'G73.1',
                    color_accent: '#6366f1',
                    clinical_pearl: 'Präsynaptische paraneoplastische Autoimmunerkrankung (v.a. SCLC) gegen spannungsabhängige P/Q-Calciumkanäle.',
                    cards: [
                        { term: 'Präsynaptische Anti-VGCC-Antikörper (P/Q)', category: 'Pathophysiologie', explanation: 'Autoantikörper blockieren den Calciumeinstrom in die präsynaptische Nervenendigung und reduzieren die ACh-Vesikelfreisetzung.' },
                        { term: 'Inkrement (>60%) nach Maximalinnervation', category: 'Diagnostik', explanation: 'Deutliche Amplitudenzunahme (Fazilitierung) bei hochfrequenter 20–50 Hz Stimulation durch präsynaptische Calcium-Akkumulation.' },
                        { term: 'Lambert-Zeichen (Händedruck wird stärker)', category: 'Klinik', explanation: 'Initial abgeschwächte Muskelkraft und Eigenreflexe nehmen nach kurzer maximaler Willkürkontraktion vorübergehend zu.' },
                        { term: 'Assoziation mit kleinzelligem Bronchial-Ca', category: 'Pathophysiologie', explanation: 'In über 50 Prozent der Fälle paraneoplastische Erstmanifestation eines SCLC (neuroendokriner Tumor).' },
                        { term: 'Autonome Mundtrockenheit & Hyporeflexie', category: 'Klinik', explanation: 'Cholinerges autonomes Defizit kombiniert mit proximal betonter Beinschwäche.' },
                        { term: 'Amifampridin (3,4-Diaminopyridin)', category: 'Therapie', explanation: 'Blockiert präsynaptische Kaliumkanäle, verlängert das Aktionspotential und erhöht so den Calciumeinstrom.' }
                    ]
                },
                {
                    disease_id: 'gbs_aidp',
                    name: 'Guillain-Barré-Syndrom (AIDP)',
                    icd10: 'G61.0',
                    color_accent: '#14b8a6',
                    clinical_pearl: 'Akute postinfektiöse entzündliche Polyradikuloneuropathie mit aufsteigenden schlaffen Paresen und autonomer Instabilität.',
                    cards: [
                        { term: 'Zytalbuminäre Dissoziation im Liquor', category: 'Diagnostik', explanation: 'Stark erhöhtes Liquorgesamteiweiß durch Schrankenstörung der Nervenwurzeln bei normaler Zellzahl (< 5/µl).' },
                        { term: 'Molekulares Mimikry nach C. jejuni', category: 'Pathophysiologie', explanation: 'Kreuzreagierende Antigangliosid-Antikörper (z.B. Anti-GM1, Anti-GD1a) nach vorausgegangener Gastroenteritis oder Atemwegsinfekt.' },
                        { term: 'Verlust der F-Wellen in der Elektroneurografie', category: 'Diagnostik', explanation: 'Frühzeitiger elektrophysiologischer Nachweis einer proximalen demyelinisierenden Leitungsblockade an den Spinalwurzeln.' },
                        { term: 'Symmetrisch aufsteigende Areflexie & Parese', category: 'Klinik', explanation: 'Beginn meist an den unteren Extremitäten mit Gefahr der Zwerchfellparese (Überwachung der Vitalkapazität!).' },
                        { term: 'IVIG oder Plasmapherese (KEINE Steroide!)', category: 'Therapie', explanation: 'Intravenöse Immunglobuline und Plasmaaustausch sind gleichwertig wirksam; Glukokortikoide sind beim klassischen GBS unwirksam.' }
                    ]
                },
                {
                    disease_id: 's_cjk',
                    name: 'Sporadische Creutzfeldt-Jakob-Krankheit (sCJK)',
                    icd10: 'A81.0',
                    color_accent: '#f97316',
                    clinical_pearl: 'Letale Prionenerkrankung (PrPSc) mit subakut-rapider Demenz, Myoklonien und charakteristischem DWI-MRT.',
                    cards: [
                        { term: 'RT-QuIC im Liquor hochspezifisch positiv', category: 'Diagnostik', explanation: 'Real-Time Quaking-Induced Conversion weist fehlgefaltetes Prion-Protein mit nahezu 100 Prozent Spezifität nach.' },
                        { term: 'Protein 14-3-3 & Tau massiv erhöht (Liquor)', category: 'Diagnostik', explanation: 'Surrogatmarker des fulminanten neuroaxonalen Zelluntergangs im Liquor cerebrospinalis.' },
                        { term: 'Cortical Ribboning & Pulvinar-Sign (DWI)', category: 'Diagnostik', explanation: 'Bandförmige Diffusionsrestriktionen des Kortex sowie symmetrische Hyperintensität der Basalganglien im DWI-MRT.' },
                        { term: 'Periodische Sharp-Wave-Komplexe (PSWC)', category: 'Diagnostik', explanation: 'Typisches triphasisches EEG-Muster im Frequenzbereich von 1 bis 2 Hz.' },
                        { term: 'Spongiforme Enzephalopathie (Beta-Faltblatt)', category: 'Pathophysiologie', explanation: 'Autokatalytische Konformationsänderung von physiologischem PrPC in das Protease-resistente PrPSc.' },
                        { term: 'Rapide Demenz + Schreck-Myoklonus', category: 'Klinik', explanation: 'Innerhalb von Wochen fortschreitender kognitiver Abbau mit Ataxie, Startle-Myoklonien und akinetischem Mutismus.' }
                    ]
                }
            ]
        }
    ];

    const SKILL_EXTRACTION_PROMPT = `# ROLLE & AUFGABE
Du bist ein medizinischer Facharzt, IMPP/SMPP-Prüfungsarchitekt und Senior Game-Designer für den Spielmodus "Solitaire Associations Journey" in MedCheck. Deine Aufgabe: Extrahiere aus dem bereitgestellten medizinischen Fachtext / Vorlesungsskript / Leitlinientext ALLE relevanten Krankheitsbilder (Entitäten) und ihre zugehörigen klinischen Fakten zu 100 % vollständig in ein direkt spielbares, syntaktisch valides JSON-Kartendeck.
1. KRITISCHE TECHNISCHE REGELN (ZERO-TOLERANCE)
- REINES ROHTEXT-JSON: Antworte AUSSCHLIESSLICH mit dem validen JSON-Objekt (Erstes Zeichen {, letztes Zeichen }). KEIN einleitender oder abschließender Text, KEINE Markdown-Codeblöcke, KEINE Kommentare.
- STRIKTES ZITATIONS- & TAG-VERBOT: Verwende NIEMALS Zitationsmarker oder Tags wie [1], (Quelle: ...), <span> oder HTML-Fragmente. Alle Strings müssen reiner Plain-Text sein.
- VOLLSTÄNDIGKEIT (100% EXTRACTION): Jedes im Quelltext behandelte Krankheitsbild (bzw. jede klinische Hauptentität/Subform) wird als eigenes Objekt im Array "diseases" angelegt (ideal: 4 bis 8 Krankheitsbilder pro Deck). Jedes Krankheitsbild erhält 5 bis 8 hochspezifische Begriffskarten im Array "cards".
2. SPIELKARTEN-ERGONOMIE (HOCHKANT-FORMAT 5:7 FÜR 6 SPALTEN)
- "term": Prägnanter klinischer Stichpunkt, Befund, Zeichen, Gen/Antikörper, Laborparameter oder Wirkstoff.
- LÄNGEN-LIMIT FÜR "term": Maximal 2 bis 6 Wörter (strikt max. 40 Zeichen!), damit der Begriff auf dem Hochkant-Kartenblatt perfekt lesbar zentriert sitzt.
- Alle ausführlichen Details, Grenzwerte, Dosierungen und Mechanismen gehören NICHT in "term", sondern zwingend in das Feld "explanation"!
3. STRIKTES ANTI-SPOILER-PROTOKOLL FÜR "explanation" (ⓘ BUTTON)
- ABSOLUTES SPOILER-VERBOT: Im Feld "explanation" einer Karte darf NIEMALS der Name des zugehörigen Krankheitsbildes ("name"), dessen Abkürzung (z.B. "PSP", "NMOSD", "MSA"), dessen direkter Eigenname oder ICD-10-Code genannt werden!
- STATTDESSEN: Erkläre in "explanation" (1 bis 2 dichte Sätze auf Staatsexamensniveau) präzise die zugrundeliegende Pathophysiologie, das anatomische Korrelat, den Rezeptor-/Wirkmechanismus oder die genaue klinische Bedeutung des Befundes, sodass der Studierende durch medizinisches Mitdenken selbst deduzieren kann, zu welchem Krankheitsbild die Karte gehört!
4. KATEGORIEN & FARBEN
- "category" jeder Karte MUSS exakt einer dieser 5 Werte sein:
  1. "Pathophysiologie" (Ätiologie, Genetik, Erreger, Molekularpathologie, Histologie)
  2. "Klinik" (Leitsymptome, klinische Zeichen, Red Flags, Verlauf)
  3. "Diagnostik" (Goldstandard, MRT/CT-Zeichen, Labor, Antikörper, Liquor, Funktionstests)
  4. "Therapie" (Erstlinientherapie, Notfallmanagement, spezifische Kontraindikationen / Cave)
  5. "Komplikation" (Prognose, spezifische Organkomplikationen, Spätfolgen)
- "color_accent": Vergib für jedes Krankheitsbild im Deck eine visuell gut unterscheidbare Hex-Akzentfarbe aus dieser Palette: "#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#6366f1", "#14b8a6".
5. JSON-SCHEMA (EXAKTES TEMPLATE)
{
  "deck_id": "ddx_fachgebiet_thema_01",
  "title": "DDx: Prägnanter Titel des Kartendecks",
  "medical_field": "Fachgebiet (z.B. Neurologie, Innere Medizin, Kardiologie)",
  "difficulty": "Staatsexamen",
  "description": "1-2 Sätze zum differentialdiagnostischen Fokus dieses Decks.",
  "diseases": [
    {
      "disease_id": "eindeutige_kurz_id",
      "name": "Exakter Name des Krankheitsbildes",
      "icd10": "ICD-10 Code",
      "color_accent": "#38bdf8",
      "clinical_pearl": "Prägnante klinische Synthese / Merksatz (1-2 Sätze) zum gesamten Krankheitsbild.",
      "cards": [
        {
          "term": "Kompakter Begriff (max. 40 Zeichen)",
          "category": "Diagnostik",
          "explanation": "Spoilerfreie, tiefgehende pathophysiologische oder klinische Erklärung dieses Befundes (OHNE den Namen der Krankheit zu verraten!)."
        }
      ]
    }
  ]
}`;

    // ----------------------------------------------------------------------
    // 02. RUNTIME STATE, SOUND ENGINE & GPU-OPTIMIERTE CANVAS FX ENGINE
    // ----------------------------------------------------------------------
    let currentViewMode = 'lobby';
    let activeDeck = null;
    let hardMode = false;
    let soundEnabled = localStorage.getItem(STORAGE_SOUND_KEY) !== 'false';
    let isFullscreen = false;
    let mobile3x2Mode = false;
    let keyboardBound = false;
    let globalPointerBound = false;
    let stageResizeObserver = null;
    let toastTimer = null;
    let isFirstDealRender = false;
    let newlyFlippedUid = null;
    let lastMovesDisplay = null;
    let lastStageMetricsKey = '';

    const CATEGORY_COLORS = {
        'Pathophysiologie': { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.13)', label: 'Patho', suit: '🧬' },
        'Klinik':           { color: '#059669', bg: 'rgba(5, 150, 105, 0.13)', label: 'Klinik', suit: '🩺' },
        'Diagnostik':       { color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.13)', label: 'Diag.',  suit: '🔬' },
        'Therapie':         { color: '#0284c7', bg: 'rgba(2, 132, 199, 0.13)', label: 'Ther.',  suit: '💊' },
        'Komplikation':     { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)', label: 'Kompl.', suit: '⚡' }
    };

    const ACCENT_PALETTE = ['#38bdf8', '#a855f7', '#10b981', '#f59e0b', '#ec4899', '#6366f1', '#14b8a6', '#f97316'];

    let gameState = createEmptyGameState();

    function createEmptyGameState() {
        return {
            movesLeft: 0,
            maxMoves: 0,
            overtimeUsed: false,
            totalCardsInSession: 0,
            score: 0,
            comboStreak: 0,
            maxCombo: 0,
            correctMoves: 0,
            wrongMoves: 0,
            sessionMistakes: [],
            hintsLeft: 2,
            jokersLeft: 1,
            foundations: Array(FOUNDATION_SLOTS_COUNT).fill(null),
            completedDiseases: [],
            tableau: Array.from({ length: TABLEAU_COLS_COUNT }, () => []),
            stock: [],
            waste: [],
            selectedSource: null,
            hintHighlight: null,
            historyStack: [],
            lastSuccessAnim: null,
            gameEnded: false
        };
    }

    // 60/120fps Zero-Layout-Thrash Drag State
    let dragSession = {
        active: false,
        hasMoved: false,
        pointerId: null,
        pointerType: 'mouse',
        sourceObj: null,
        originEl: null,
        originRect: null,
        startX: 0,
        startY: 0,
        targetX: 0,
        targetY: 0,
        currX: 0,
        currY: 0,
        velX: 0,
        offsetX: 0,
        offsetY: 0,
        ghostEl: null,
        dropZones: [],
        hoveredTarget: null,
        hoveredEl: null,
        rafId: null,
        lastTapTime: 0,
        lastTapUid: null
    };

    // --- Prozedurales Web-Audio Studio-Sounddesign ---
    const SoundFX = (() => {
        let ctx = null;
        function ensureCtx() {
            if (!soundEnabled) return null;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                if (!ctx) ctx = new AudioCtx();
                if (ctx.state === 'suspended') ctx.resume().catch(() => {});
                return ctx;
            } catch (_e) {
                return null;
            }
        }
        function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, endFreq = null) {
            const c = ensureCtx();
            if (!c) return;
            const now = c.currentTime + delay;
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(vol, now + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        }
        function noiseSnap(dur = 0.045, vol = 0.055, filterFreq = 2600) {
            const c = ensureCtx();
            if (!c) return;
            const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
            const buf = c.createBuffer(1, bufSize, c.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
            const src = c.createBufferSource();
            src.buffer = buf;
            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = filterFreq;
            const gain = c.createGain();
            gain.gain.setValueAtTime(vol, c.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(c.destination);
            src.start();
        }

        return {
            deal: () => { noiseSnap(0.04, 0.05, 2900); tone(320, 0.05, 'triangle', 0.03, 0, 460); },
            flip: () => { noiseSnap(0.05, 0.06, 3200); tone(420, 0.07, 'sine', 0.04, 0, 620); },
            place: () => { noiseSnap(0.04, 0.05, 1600); tone(210, 0.06, 'triangle', 0.055, 0, 140); },
            prestack: () => { tone(523.25, 0.09, 'triangle', 0.07); tone(659.25, 0.11, 'sine', 0.06, 0.055); },
            match: (combo = 1) => {
                const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
                const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
                tone(base, 0.13, 'triangle', 0.085);
                tone(base * 1.25, 0.16, 'sine', 0.07, 0.06);
            },
            diseaseComplete: () => {
                [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => tone(f, 0.24, 'triangle', 0.085, idx * 0.07));
            },
            victory: () => {
                [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => tone(f, 0.34, 'triangle', 0.09, idx * 0.08));
            },
            error: () => { tone(190, 0.14, 'sawtooth', 0.045, 0, 125); tone(150, 0.16, 'triangle', 0.055, 0.06, 110); },
            hint: () => { tone(660, 0.12, 'sine', 0.06); tone(990, 0.18, 'sine', 0.055, 0.07); },
            joker: () => { [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.16, 'sine', 0.06, i * 0.045)); }
        };
    })();

    // --- GPU-Optimierte Canvas FX Engine (Mobile & iPad 60/120fps) ---
    const FxEngine = (() => {
        let canvas = null;
        let ctx = null;
        let dpr = 1;
        let w = 0;
        let h = 0;
        let rectCache = null;
        let rafId = null;
        let particles = [];
        let shockwaves = [];
        let arcs = [];
        let confetti = [];
        let floaters = [];

        function attach(stageEl) {
            if (!stageEl) return;
            const found = stageEl.querySelector('#saj-fx-canvas');
            if (!found) return;
            if (canvas !== found) {
                canvas = found;
                ctx = canvas.getContext('2d', { alpha: true });
            }
            resize(stageEl);
        }

        function resize(stageEl) {
            if (!canvas || !stageEl) return;
            const rect = stageEl.getBoundingClientRect();
            rectCache = rect;
            // DPR-Cap 1.5 auf Touch/iPad → bis zu 3x geringere Fillrate-Last bei gestochen scharfen Partikeln
            const maxDpr = isTouchDevice() ? 1.5 : 2;
            const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
            const nextW = Math.max(1, Math.round(rect.width));
            const nextH = Math.max(1, Math.round(rect.height));

            if (nextW === w && nextH === h && nextDpr === dpr) return;
            dpr = nextDpr;
            w = nextW;
            h = nextH;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function toLocal(clientX, clientY) {
            const r = canvas ? canvas.getBoundingClientRect() : rectCache;
            if (!r) return { x: clientX, y: clientY };
            return { x: clientX - r.left, y: clientY - r.top };
        }

        function wake() {
            if (!rafId && canvas && ctx) {
                rafId = requestAnimationFrame(tick);
            }
        }

        function burst(clientX, clientY, accent = '#fde047', isGrand = false) {
            if (!canvas) return;
            const pt = toLocal(clientX, clientY);
            const mobile = isTouchDevice();
            shockwaves.push({
                x: pt.x, y: pt.y,
                r: 14, maxR: isGrand ? (mobile ? 105 : 135) : (mobile ? 62 : 78),
                color: accent, alpha: 0.92, lineW: isGrand ? 4 : 2.8
            });
            const count = mobile ? (isGrand ? 24 : 12) : (isGrand ? 40 : 18);
            const palette = [accent, '#ffffff', '#fde047', '#34d399', '#38bdf8'];
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
                const speed = (isGrand ? 3.2 : 2.0) + Math.random() * (isGrand ? 4.8 : 2.8);
                particles.push({
                    x: pt.x, y: pt.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - (isGrand ? 1.5 : 0.7),
                    size: (isGrand ? 4.0 : 2.8) + Math.random() * 2.5,
                    color: palette[i % palette.length],
                    life: 1,
                    decay: 0.022 + Math.random() * 0.015,
                    star: i % 3 === 0
                });
            }
            wake();
        }

        function trail(clientX, clientY, color = '#fde047') {
            if (!canvas) return;
            const pt = toLocal(clientX, clientY);
            particles.push({
                x: pt.x + (Math.random() - 0.5) * 10,
                y: pt.y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 0.9,
                vy: (Math.random() - 0.5) * 0.9 - 0.3,
                size: 2.4 + Math.random() * 1.8,
                color,
                life: 0.85,
                decay: 0.055,
                star: true
            });
            wake();
        }

        function hintArc(fromRect, toRect) {
            if (!canvas || !fromRect || !toRect) return;
            const p0 = toLocal(fromRect.left + fromRect.width / 2, fromRect.top + fromRect.height / 2);
            const p2 = toLocal(toRect.left + toRect.width / 2, toRect.top + toRect.height / 2);
            const midX = (p0.x + p2.x) / 2;
            const midY = Math.min(p0.y, p2.y) - 60;
            arcs = [{ p0, p1: { x: midX, y: midY }, p2, startTime: performance.now(), duration: 2200 }];
            wake();
        }

        function spawnConfetti() {
            if (!canvas) return;
            const colors = ['#fde047', '#34d399', '#38bdf8', '#f472b6', '#ffffff', '#fb923c'];
            const count = isTouchDevice() ? 56 : 100;
            for (let i = 0; i < count; i++) {
                const fromLeft = i % 2 === 0;
                confetti.push({
                    x: fromLeft ? w * 0.16 : w * 0.84,
                    y: h * 0.62,
                    vx: (fromLeft ? 1 : -1) * (3 + Math.random() * 6.5) + (Math.random() - 0.5) * 2.5,
                    vy: -(7 + Math.random() * 8.5),
                    w: 6 + Math.random() * 5,
                    h: 4 + Math.random() * 3.5,
                    rot: Math.random() * Math.PI * 2,
                    vRot: (Math.random() - 0.5) * 0.24,
                    color: colors[i % colors.length]
                });
            }
            wake();
        }

        function floatText(clientX, clientY, text, color = '#fde047', isGrand = false) {
            if (!canvas) return;
            const pt = toLocal(clientX, clientY);
            floaters.push({
                x: Math.max(76, Math.min(w - 76, pt.x)),
                y: Math.max(42, pt.y - 10),
                vy: -1.1,
                text: String(text || ''),
                color,
                isGrand,
                age: 0,
                maxAge: isGrand ? 68 : 50
            });
            wake();
        }

        function drawStar(c, x, y, r) {
            c.beginPath();
            for (let i = 0; i < 4; i++) {
                const a = (i * Math.PI) / 2;
                c.lineTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45);
                c.lineTo(x + Math.cos(a + Math.PI / 4) * r * 0.45, y + Math.sin(a + Math.PI / 4) * r * 0.45);
            }
            c.closePath();
            c.fill();
        }

        function drawPillPath(c, x, y, pw, ph, rad) {
            const r = Math.min(rad, ph / 2, pw / 2);
            c.beginPath();
            c.moveTo(x + r, y);
            c.lineTo(x + pw - r, y);
            c.quadraticCurveTo(x + pw, y, x + pw, y + r);
            c.lineTo(x + pw, y + ph - r);
            c.quadraticCurveTo(x + pw, y + ph, x + pw - r, y + ph);
            c.lineTo(x + r, y + ph);
            c.quadraticCurveTo(x, y + ph, x, y + ph - r);
            c.lineTo(x, y + r);
            c.quadraticCurveTo(x, y, x + r, y);
            c.closePath();
        }

        function tick(now) {
            if (!ctx || !canvas) { rafId = null; return; }
            ctx.clearRect(0, 0, w, h);

            // Shockwaves
            for (let i = shockwaves.length - 1; i >= 0; i--) {
                const s = shockwaves[i];
                s.r += (s.maxR - s.r) * 0.18;
                s.alpha *= 0.87;
                if (s.alpha < 0.03) { shockwaves.splice(i, 1); continue; }
                ctx.globalAlpha = s.alpha;
                ctx.strokeStyle = s.color;
                ctx.lineWidth = s.lineW;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Particles
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vx *= 0.95;
                p.vy = p.vy * 0.95 + 0.09;
                p.life -= p.decay;
                if (p.life <= 0) { particles.splice(i, 1); continue; }
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                if (p.star) {
                    drawStar(ctx, p.x, p.y, p.size * p.life);
                } else {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Hint Light-Arc (OHNE teures shadowBlur!)
            for (let i = arcs.length - 1; i >= 0; i--) {
                const a = arcs[i];
                const elapsed = now - a.startTime;
                if (elapsed >= a.duration) { arcs.splice(i, 1); continue; }
                const progress = (elapsed % 1050) / 1050;
                const fade = elapsed > a.duration - 380 ? (a.duration - elapsed) / 380 : 1;

                ctx.save();
                ctx.globalAlpha = 0.72 * fade;
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3.2;
                ctx.setLineDash([8, 8]);
                ctx.lineDashOffset = -elapsed * 0.04;
                ctx.beginPath();
                ctx.moveTo(a.p0.x, a.p0.y);
                ctx.quadraticCurveTo(a.p1.x, a.p1.y, a.p2.x, a.p2.y);
                ctx.stroke();

                const inv = 1 - progress;
                const cx = inv * inv * a.p0.x + 2 * inv * progress * a.p1.x + progress * progress * a.p2.x;
                const cy = inv * inv * a.p0.y + 2 * inv * progress * a.p1.y + progress * progress * a.p2.y;
                ctx.setLineDash([]);
                // GPU-freier Halo statt shadowBlur
                ctx.globalAlpha = 0.34 * fade;
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(cx, cy, 13, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = fade;
                ctx.fillStyle = '#ffffff';
                drawStar(ctx, cx, cy, 6.5);
                ctx.restore();
            }

            // Confetti
            for (let i = confetti.length - 1; i >= 0; i--) {
                const c = confetti[i];
                c.x += c.vx;
                c.y += c.vy;
                c.vx *= 0.99;
                c.vy += 0.25;
                c.rot += c.vRot;
                if (c.y > h + 30) { confetti.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = 1;
                ctx.translate(c.x, c.y);
                ctx.rotate(c.rot);
                ctx.fillStyle = c.color;
                ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                ctx.restore();
            }

            // Floating Telemetry Labels
            for (let i = floaters.length - 1; i >= 0; i--) {
                const f = floaters[i];
                f.y += f.vy;
                f.vy *= 0.965;
                f.age++;
                if (f.age >= f.maxAge) { floaters.splice(i, 1); continue; }
                const fade = f.age > f.maxAge - 14 ? (f.maxAge - f.age) / 14 : Math.min(1, f.age / 5);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.font = `900 ${f.isGrand ? 15 : 13}px "Plus Jakarta Sans", -apple-system, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const textW = ctx.measureText(f.text).width + 20;
                const pillH = f.isGrand ? 28 : 23;
                drawPillPath(ctx, f.x - textW / 2, f.y - pillH / 2, textW, pillH, 999);
                ctx.fillStyle = 'rgba(6, 42, 26, 0.94)';
                ctx.fill();
                ctx.strokeStyle = f.color;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.fillText(f.text, f.x, f.y + 0.5);
                ctx.restore();
            }

            ctx.globalAlpha = 1;
            if (particles.length || shockwaves.length || arcs.length || confetti.length || floaters.length) {
                rafId = requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        function clear() {
            particles = []; shockwaves = []; arcs = []; confetti = []; floaters = [];
            if (ctx) ctx.clearRect(0, 0, w, h);
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        }

        return { attach, resize, burst, trail, hintArc, spawnConfetti, floatText, clear };
    })();

    // --- Parabolischer FLIP-Kartenflug (GPU-only) ---
    function animateCardFlight(cardHtml, fromRect, toRect, accentColor = '#fde047', duration = 230) {
        if (!fromRect || !toRect) return;
        const flyer = document.createElement('div');
        flyer.className = 'saj-flying-card';
        flyer.style.width = `${fromRect.width}px`;
        flyer.style.height = `${fromRect.height}px`;
        flyer.innerHTML = cardHtml;
        document.body.appendChild(flyer);

        const startX = fromRect.left;
        const startY = fromRect.top;
        const endX = toRect.left + (toRect.width - fromRect.width) / 2;
        const endY = toRect.top + (toRect.height - fromRect.height) / 2;
        const ctrlX = (startX + endX) / 2;
        const ctrlY = Math.min(startY, endY) - Math.min(72, Math.max(30, Math.abs(endX - startX) * 0.18));
        const startTime = performance.now();
        const trailChance = isTouchDevice() ? 0.28 : 0.55;

        function step(now) {
            const rawT = Math.min(1, (now - startTime) / duration);
            const t = 1 - Math.pow(1 - rawT, 3);
            const inv = 1 - t;
            const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
            const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
            const scale = 1 + Math.sin(t * Math.PI) * 0.08;
            const rot = Math.sin(t * Math.PI) * (endX >= startX ? 4.5 : -4.5);

            flyer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale3d(${scale.toFixed(3)}, ${scale.toFixed(3)}, 1) rotate(${rot.toFixed(2)}deg)`;

            if (rawT < 0.88 && Math.random() < trailChance) {
                FxEngine.trail(x + fromRect.width / 2, y + fromRect.height / 2, accentColor);
            }

            if (rawT < 1) {
                requestAnimationFrame(step);
            } else {
                flyer.remove();
            }
        }
        requestAnimationFrame(step);
    }

    // ----------------------------------------------------------------------
    // 03. ORDNER- & ÜBERORDNER-ENGINE (SYNCHRON ZUM MEDCHECK-DASHBOARD)
    // ----------------------------------------------------------------------
    function getSolitaireSuperFolderOrder() {
        if (typeof window.getSuperFolderOrder === 'function') return window.getSuperFolderOrder();
        return ['Nervensystem und Sinnesorgane', 'Psyche / Ethik / Recht', 'Reproduktion', 'Allgemein'];
    }

    function getSolitaireCustomSubFolders() {
        try { return JSON.parse(localStorage.getItem(STORAGE_SOL_FOLDERS_KEY) || '[]'); } catch (_e) { return []; }
    }

    function saveSolitaireCustomSubFolders(list) {
        const clean = Array.from(new Set(list.map(s => String(s || '').trim()).filter(Boolean)));
        localStorage.setItem(STORAGE_SOL_FOLDERS_KEY, JSON.stringify(clean));
    }

    function getDeckFolderMap() {
        try { return JSON.parse(localStorage.getItem(STORAGE_SOL_DECK_FOLDER_MAP_KEY) || '{}'); } catch (_e) { return {}; }
    }

    function saveDeckFolderMap(map) {
        localStorage.setItem(STORAGE_SOL_DECK_FOLDER_MAP_KEY, JSON.stringify(map));
    }

    function getSolFolderSuperMap() {
        try { return JSON.parse(localStorage.getItem(STORAGE_SOL_FOLDER_SUPER_MAP_KEY) || '{}'); } catch (_e) { return {}; }
    }

    function saveSolFolderSuperMap(map) {
        localStorage.setItem(STORAGE_SOL_FOLDER_SUPER_MAP_KEY, JSON.stringify(map));
    }

    function resolveDeckSubFolder(deck) {
        if (!deck) return 'Allgemein';
        const map = getDeckFolderMap();
        if (deck.deck_id && map[deck.deck_id]) return map[deck.deck_id];
        const raw = (deck.folder_name || deck.medical_field || 'Allgemein').trim();
        if (raw.includes('_')) {
            const parts = raw.split('_');
            const clean = parts.slice(1).join('_').trim();
            if (clean.length > 2) return clean;
        }
        return raw || 'Allgemein';
    }

    function resolveSuperFolderForSolSubFolder(subFolderName) {
        if (!subFolderName) return 'Allgemein';
        const clean = subFolderName.trim();
        const availableSupers = getSolitaireSuperFolderOrder();
        const solSuperMap = getSolFolderSuperMap();
        if (solSuperMap[clean] && availableSupers.includes(solSuperMap[clean])) return solSuperMap[clean];
        if (typeof window.getSuperFolderForCategory === 'function') return window.getSuperFolderForCategory(clean);
        return 'Allgemein';
    }

    function getAllKnownSolitaireSubFolders() {
        const subSet = new Set(getSolitaireCustomSubFolders());
        try {
            const dashSubOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
            dashSubOrder.forEach(f => { if (f && f.trim()) subSet.add(f.trim()); });
        } catch (_e) {}
        getAllDecks().forEach(d => subSet.add(resolveDeckSubFolder(d)));
        return Array.from(subSet);
    }

    function createSolitaireSuperFolder() {
        if (typeof window.createNewSuperFolderModal === 'function') {
            window.createNewSuperFolderModal().then(() => renderView());
            return;
        }
        const name = window.prompt('Name für den neuen Überordner:');
        if (!name || !name.trim()) return;
        if (typeof window.createCustomSuperFolder === 'function') window.createCustomSuperFolder(name.trim());
        solSuperFolderStates[name.trim()] = true;
        renderView();
    }

    function createSolitaireSubFolder(preselectedSuper = null) {
        const name = window.prompt("Name für den neuen Solitaire-Ordner (z.B. 'Neurodegeneration', 'Kardiologie'):");
        if (!name || !name.trim()) return;
        const cleanName = name.trim();

        const availableSupers = getSolitaireSuperFolderOrder();
        let chosenSuper = preselectedSuper;
        if (!chosenSuper) {
            const defaultSuper = resolveSuperFolderForSolSubFolder(cleanName);
            const defaultIdx = Math.max(0, availableSupers.indexOf(defaultSuper)) + 1;
            const optionsText = availableSupers.map((s, idx) => `${idx + 1}: ${s}${s === defaultSuper ? ' (Vorschlag)' : ''}`).join('\n');
            const superChoice = window.prompt(`In welchem Überordner soll "${cleanName}" angelegt werden?\n\nGib die Ziffer ein:\n${optionsText}`, String(defaultIdx));
            chosenSuper = defaultSuper;
            if (superChoice !== null && superChoice.trim() !== '') {
                const num = parseInt(superChoice.trim(), 10);
                if (!isNaN(num) && num >= 1 && num <= availableSupers.length) chosenSuper = availableSupers[num - 1];
            }
        }

        const list = getSolitaireCustomSubFolders();
        if (!list.includes(cleanName)) {
            list.push(cleanName);
            saveSolitaireCustomSubFolders(list);
        }
        const solSuperMap = getSolFolderSuperMap();
        solSuperMap[cleanName] = chosenSuper;
        saveSolFolderSuperMap(solSuperMap);

        if (typeof window.createNewFolder === 'function') window.createNewFolder(cleanName, chosenSuper);

        solSuperFolderStates[chosenSuper] = true;
        solSubFolderStates[cleanName] = true;
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        renderView();
    }

    function renameSolitaireSubFolder(oldName) {
        if (!oldName) return;
        const newNameRaw = window.prompt(`Neuer Name für den Ordner "${oldName}":`, oldName);
        if (!newNameRaw || !newNameRaw.trim() || newNameRaw.trim() === oldName) return;
        const newName = newNameRaw.trim();

        const list = getSolitaireCustomSubFolders().map(f => f === oldName ? newName : f);
        if (!list.includes(newName)) list.push(newName);
        saveSolitaireCustomSubFolders(list);

        const solSuperMap = getSolFolderSuperMap();
        solSuperMap[newName] = solSuperMap[oldName] || resolveSuperFolderForSolSubFolder(oldName);
        delete solSuperMap[oldName];
        saveSolFolderSuperMap(solSuperMap);

        const deckMap = getDeckFolderMap();
        getAllDecks().forEach(d => {
            if (resolveDeckSubFolder(d) === oldName) deckMap[d.deck_id] = newName;
        });
        saveDeckFolderMap(deckMap);

        const customDecks = getCustomDecks();
        customDecks.forEach(d => {
            if ((d.folder_name || d.medical_field) === oldName) {
                d.folder_name = newName;
                d.medical_field = newName;
            }
        });
        saveCustomDecks(customDecks);

        solSubFolderStates[newName] = true;
        delete solSubFolderStates[oldName];
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        renderView();
    }

    function deleteSolitaireSubFolder(folderName, deckCount = 0) {
        if (!folderName || folderName.toLowerCase() === 'allgemein') {
            alert('Der Standardordner "Allgemein" kann nicht gelöscht werden.');
            return;
        }
        const msg = deckCount > 0
            ? `Möchtest du den Ordner "${folderName}" entfernen?\n\nDie ${deckCount} enthaltenen Kartendecks bleiben erhalten und werden nach "Allgemein" verschoben.`
            : `Möchtest du den leeren Ordner "${folderName}" entfernen?`;
        if (!window.confirm(msg)) return;

        saveSolitaireCustomSubFolders(getSolitaireCustomSubFolders().filter(f => f !== folderName));
        const deckMap = getDeckFolderMap();
        getAllDecks().forEach(d => {
            if (resolveDeckSubFolder(d) === folderName) deckMap[d.deck_id] = 'Allgemein';
        });
        saveDeckFolderMap(deckMap);

        const customDecks = getCustomDecks();
        customDecks.forEach(d => {
            if ((d.folder_name || d.medical_field) === folderName) {
                d.folder_name = 'Allgemein';
                d.medical_field = 'Allgemein';
            }
        });
        saveCustomDecks(customDecks);

        delete solSubFolderStates[folderName];
        solSuperFolderStates['Allgemein'] = true;
        solSubFolderStates['Allgemein'] = true;
        renderView();
    }

    function moveSolitaireFolderToSuper(subFolderName, targetSuper) {
        if (!subFolderName || !targetSuper) return;
        const solSuperMap = getSolFolderSuperMap();
        solSuperMap[subFolderName.trim()] = targetSuper.trim();
        saveSolFolderSuperMap(solSuperMap);
        if (typeof window.moveFolderToSuperFolder === 'function') window.moveFolderToSuperFolder(subFolderName.trim(), targetSuper.trim());
        solSuperFolderStates[targetSuper.trim()] = true;
        solSubFolderStates[subFolderName.trim()] = true;
        renderView();
    }

    function promptMoveSolitaireFolderToSuper(subFolderName) {
        const availableSupers = getSolitaireSuperFolderOrder();
        const currentSuper = resolveSuperFolderForSolSubFolder(subFolderName);
        const optionsText = availableSupers.map((s, idx) => `${idx + 1}: ${s}${s === currentSuper ? ' (aktuell)' : ''}`).join('\n');
        const choice = window.prompt(`In welchen Überordner möchtest du den Ordner "${subFolderName}" verschieben?\n\nGib die Ziffer ein:\n${optionsText}`);
        if (!choice || !choice.trim()) return;
        const num = parseInt(choice.trim(), 10);
        if (!isNaN(num) && num >= 1 && num <= availableSupers.length) moveSolitaireFolderToSuper(subFolderName, availableSupers[num - 1]);
    }

    async function moveDeckToFolder(deckId, targetSubFolder) {
        if (!deckId || !targetSubFolder) return;
        const cleanFolder = targetSubFolder.trim();
        const list = getSolitaireCustomSubFolders();
        if (!list.includes(cleanFolder)) {
            list.push(cleanFolder);
            saveSolitaireCustomSubFolders(list);
        }
        const deckMap = getDeckFolderMap();
        deckMap[deckId] = cleanFolder;
        saveDeckFolderMap(deckMap);

        const customDecks = getCustomDecks();
        const targetDeck = customDecks.find(d => d.deck_id === deckId);
        if (targetDeck) {
            targetDeck.folder_name = cleanFolder;
            targetDeck.medical_field = cleanFolder;
            saveCustomDecks(customDecks);
            if (targetDeck.is_cloud_published || cloudPublishedDeckIds.has(deckId)) {
                publishDeckToCloud(deckId, null);
            }
        }
        const parentSuper = resolveSuperFolderForSolSubFolder(cleanFolder);
        solSuperFolderStates[parentSuper] = true;
        solSubFolderStates[cleanFolder] = true;
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
        renderView();
    }

    function promptMoveDeckToFolder(deckId) {
        const deck = getAllDecks().find(d => d.deck_id === deckId);
        if (!deck) return;
        const currentFolder = resolveDeckSubFolder(deck);
        const knownFolders = getAllKnownSolitaireSubFolders();
        if (!knownFolders.includes(currentFolder)) knownFolders.unshift(currentFolder);
        const optionsText = knownFolders.map((f, idx) => `${idx + 1}: ${f}${f === currentFolder ? ' (aktuell)' : ''}`).join('\n');
        const choice = window.prompt(`In welchen Ordner möchtest du „${deck.title}“ verschieben?\n\nGib die Ziffer ein (oder tippe direkt einen neuen Ordnernamen ein):\n${optionsText}`);
        if (!choice || !choice.trim()) return;
        const trimmed = choice.trim();
        const num = parseInt(trimmed, 10);
        if (!isNaN(num) && num >= 1 && num <= knownFolders.length) {
            moveDeckToFolder(deckId, knownFolders[num - 1]);
        } else {
            moveDeckToFolder(deckId, trimmed);
        }
    }

    // ----------------------------------------------------------------------
    // 04. ZUFÄLLIGES DECK & CROSS-DECK KATEGORIEN-MIXER (35–70 KARTEN)
    // ----------------------------------------------------------------------
    function filterDecksByScope(scopeStr) {
        const allDecks = getAllDecks();
        if (!scopeStr || scopeStr === 'ALL') return allDecks;
        if (scopeStr === 'CUSTOM_ONLY') {
            const customOnly = allDecks.filter(d => !d.is_builtin);
            return customOnly.length > 0 ? customOnly : allDecks;
        }
        if (scopeStr.startsWith('SUPER:')) {
            const targetSuper = scopeStr.slice(6);
            return allDecks.filter(d => resolveSuperFolderForSolSubFolder(resolveDeckSubFolder(d)) === targetSuper);
        }
        if (scopeStr.startsWith('FOLDER:')) {
            const targetFolder = scopeStr.slice(7);
            return allDecks.filter(d => resolveDeckSubFolder(d) === targetFolder);
        }
        return allDecks;
    }

    function startRandomDeckGame(scopeStr = null) {
        const effectiveScope = scopeStr || mixerConfig.sourceScope || 'ALL';
        let pool = filterDecksByScope(effectiveScope);
        if (pool.length === 0) pool = getAllDecks();
        if (pool.length === 0) return;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic([8, 25, 8]);
        startNewGame(chosen.deck_id);
        showToast(`🎲 Zufälliges Deck gezogen: <strong>${escapeHtml(chosen.title)}</strong>`, 'positive');
    }

    function harvestUniqueDiseasesFromDecks(decksList) {
        const diseaseMap = new Map();
        decksList.forEach(deck => {
            (deck.diseases || []).forEach(dis => {
                if (!dis || !dis.name || !Array.isArray(dis.cards) || dis.cards.length === 0) return;
                const key = dis.name.trim().toLowerCase();
                if (!diseaseMap.has(key)) {
                    diseaseMap.set(key, {
                        disease_id: (dis.disease_id || 'mix_' + key.replace(/[^a-z0-9]/g, '_')).slice(0, 28),
                        name: dis.name.trim(),
                        icd10: dis.icd10 || 'DDx',
                        color_accent: dis.color_accent || '#38bdf8',
                        clinical_pearl: dis.clinical_pearl || `Aus Deck „${deck.title}“`,
                        cards: dis.cards.map(c => ({
                            term: String(c.term || '').trim(),
                            category: c.category || 'Klinik',
                            explanation: c.explanation || ''
                        })).filter(c => c.term.length > 0)
                    });
                } else {
                    const existing = diseaseMap.get(key);
                    dis.cards.forEach(c => {
                        const t = String(c.term || '').trim();
                        if (t && !existing.cards.some(ec => ec.term.toLowerCase() === t.toLowerCase())) {
                            existing.cards.push({ term: t, category: c.category || 'Klinik', explanation: c.explanation || '' });
                        }
                    });
                }
            });
        });
        return Array.from(diseaseMap.values()).filter(d => d.cards.length >= 4);
    }

    function harvestDiseasesFromAppCases() {
        const registeredCases = typeof window.getRegisteredCases === 'function' ? window.getRegisteredCases({ ignoreSpecialtyFilter: true }) : [];
        const tempMap = new Map();
        registeredCases.forEach(c => {
            const tasks = c.extra_tasks || {};
            if (tasks.synapses_matrix && Array.isArray(tasks.synapses_matrix.variables)) {
                const groups = Array.isArray(tasks.synapses_matrix.groups) ? tasks.synapses_matrix.groups : [];
                tasks.synapses_matrix.variables.forEach(v => {
                    if (!v.disease || !v.term) return;
                    const dName = v.disease.trim();
                    const key = dName.toLowerCase();
                    if (!tempMap.has(key)) {
                        const grp = groups.find(g => g.title === dName);
                        tempMap.set(key, {
                            disease_id: 'case_' + key.replace(/[^a-z0-9]/g, '_').slice(0, 22),
                            name: dName,
                            icd10: 'DDx',
                            clinical_pearl: grp?.explanation || `Aus Fall „${c.metadata?.title || c.case_id}“`,
                            cards: []
                        });
                    }
                    const entry = tempMap.get(key);
                    const catMap = { 'Risikofaktor/Pathophysiologie': 'Pathophysiologie', 'Symptom': 'Klinik', 'Diagnostik': 'Diagnostik', 'Therapie': 'Therapie' };
                    if (!entry.cards.some(ec => ec.term.toLowerCase() === v.term.trim().toLowerCase())) {
                        entry.cards.push({
                            term: v.term.trim(),
                            category: catMap[v.type] || 'Klinik',
                            explanation: `Charakteristischer Befund der Kategorie ${v.type || 'Klinik'} im Rahmen der Differentialdiagnose.`
                        });
                    }
                });
            }
        });
        return Array.from(tempMap.values()).filter(d => d.cards.length >= 4);
    }

    function startMixedCategoriesGame(difficultyKey = null, scopeKey = null) {
        const diff = MIXER_PRESETS[difficultyKey || mixerConfig.difficulty] || MIXER_PRESETS.easy;
        const scope = scopeKey || mixerConfig.sourceScope || 'ALL';
        const primaryDecks = filterDecksByScope(scope);
        let candidateDiseases = shuffleArray(harvestUniqueDiseasesFromDecks(primaryDecks));
        const countTotalCardsInPool = (list) => list.reduce((sum, d) => sum + 1 + Math.min(d.cards.length, 7), 0);

        if (countTotalCardsInPool(candidateDiseases) < diff.minCards) {
            shuffleArray(harvestUniqueDiseasesFromDecks(getAllDecks())).forEach(fd => {
                if (!candidateDiseases.some(cd => cd.name.toLowerCase() === fd.name.toLowerCase())) candidateDiseases.push(fd);
            });
        }
        if (countTotalCardsInPool(candidateDiseases) < diff.minCards) {
            shuffleArray(harvestDiseasesFromAppCases()).forEach(cd => {
                if (!candidateDiseases.some(existing => existing.name.toLowerCase() === cd.name.toLowerCase())) candidateDiseases.push(cd);
            });
        }

        const selectedDiseases = [];
        let currentCardSum = 0;
        for (let i = 0; i < candidateDiseases.length; i++) {
            const dCopy = JSON.parse(JSON.stringify(candidateDiseases[i]));
            dCopy.cards = shuffleArray(dCopy.cards).slice(0, 7);
            const diseaseCardWeight = 1 + dCopy.cards.length;

            if (currentCardSum + diseaseCardWeight <= diff.maxCards) {
                selectedDiseases.push(dCopy);
                currentCardSum += diseaseCardWeight;
            } else if (currentCardSum < diff.minCards) {
                const needed = Math.max(4, diff.targetCards - currentCardSum - 1);
                dCopy.cards = dCopy.cards.slice(0, needed);
                selectedDiseases.push(dCopy);
                currentCardSum += 1 + dCopy.cards.length;
                break;
            }
            if (currentCardSum >= diff.targetCards && currentCardSum >= diff.minCards) break;
        }

        selectedDiseases.forEach((d, idx) => {
            d.disease_id = `mix_${idx}_${Date.now()}`;
            d.color_accent = ACCENT_PALETTE[idx % ACCENT_PALETTE.length];
        });

        const totalCardsFinal = selectedDiseases.reduce((sum, d) => sum + 1 + d.cards.length, 0);
        const scopeLabel = scope === 'CUSTOM_ONLY' ? 'Importierte Decks'
            : scope.startsWith('SUPER:') ? scope.slice(6)
            : scope.startsWith('FOLDER:') ? scope.slice(7) : 'Alle Decks';

        const virtualMixedDeck = {
            deck_id: `mixed_session_${diff.id}`,
            title: `🔀 DDx-Mixer (${diff.id === 'hard' ? 'Schwierig' : diff.id === 'medium' ? 'Mittel' : 'Einfach'}): ${selectedDiseases.length} Entitäten`,
            medical_field: `Mix: ${scopeLabel}`,
            folder_name: scopeLabel,
            difficulty: diff.label,
            description: `Dynamisch gemischtes Kartendeck aus ${selectedDiseases.length} Krankheitsbildern (${totalCardsFinal} Karten).`,
            is_virtual_mix: true,
            mixer_difficulty: diff.id,
            mixer_scope: scope,
            diseases: selectedDiseases
        };

        startGameWithDeckObject(virtualMixedDeck);
        showToast(`🔀 <strong>Kategorien-Mixer:</strong> ${selectedDiseases.length} Krankheitsbilder • <strong>${totalCardsFinal} Karten</strong> gemischt!`, 'positive');
    }

    // ----------------------------------------------------------------------
    // 05. SUPABASE CLOUD-SYNC & PUBLISHING
    // ----------------------------------------------------------------------
    function getSupabaseClient() {
        return window.supabaseClient || window.supabase || window.sb || window.supabase_client || null;
    }

    function getHiddenCloudDecks() {
        try { return JSON.parse(localStorage.getItem(STORAGE_HIDDEN_CLOUD_DECKS_KEY) || '[]'); } catch (_e) { return []; }
    }

    function addHiddenCloudDeck(deckId) {
        const list = getHiddenCloudDecks();
        if (!list.includes(deckId)) {
            list.push(deckId);
            localStorage.setItem(STORAGE_HIDDEN_CLOUD_DECKS_KEY, JSON.stringify(list));
        }
    }

    function removeHiddenCloudDeck(deckId) {
        localStorage.setItem(STORAGE_HIDDEN_CLOUD_DECKS_KEY, JSON.stringify(getHiddenCloudDecks().filter(id => id !== deckId)));
    }

    async function syncDecksFromCloud() {
        ensureSajStylesLoaded();
        const solView = document.getElementById('solitaire-view');
        if (solView && solView.style.display !== 'none') {
            if (solView.innerHTML.trim() === '') {
                renderView();
            } else if (currentViewMode === 'game') {
                requestAnimationFrame(() => updateResponsiveCardMetrics(true));
            }
        }

        const sb = getSupabaseClient();
        if (!sb || isSyncingCloud) return;
        isSyncingCloud = true;

        try {
            const { data, error } = await sb
                .from('cases')
                .select('case_id, title, medical_field, is_public, content')
                .eq('medical_field', CLOUD_DECK_FIELD)
                .order('created_at', { ascending: false });

            if (error) return;

            const newCloudSet = new Set();
            const hiddenIds = getHiddenCloudDecks();
            let customDecks = getCustomDecks();
            const deckFolderMap = getDeckFolderMap();
            let changed = false;

            (data || []).forEach(row => {
                const deckObj = row.content;
                if (!deckObj || !deckObj.deck_id || !Array.isArray(deckObj.diseases)) return;
                newCloudSet.add(deckObj.deck_id);
                if (hiddenIds.includes(deckObj.deck_id)) return;

                deckObj.is_cloud_published = true;
                if (deckObj.folder_name && !deckFolderMap[deckObj.deck_id]) {
                    deckFolderMap[deckObj.deck_id] = deckObj.folder_name;
                }
                const existingIdx = customDecks.findIndex(d => d.deck_id === deckObj.deck_id);
                if (existingIdx !== -1) {
                    customDecks[existingIdx] = { ...customDecks[existingIdx], ...deckObj, is_cloud_published: true };
                    changed = true;
                } else {
                    customDecks.push(deckObj);
                    changed = true;
                }
            });

            cloudPublishedDeckIds = newCloudSet;
            if (changed) {
                saveDeckFolderMap(deckFolderMap);
                saveCustomDecks(customDecks);
            }
            if (solView && solView.style.display !== 'none' && currentViewMode === 'lobby') {
                renderView();
            }
        } catch (err) {
            console.warn('[Solitaire Cloud] Sync-Fehler:', err);
        } finally {
            isSyncingCloud = false;
        }
    }

    async function publishDeckToCloud(deckId, btnEl = null) {
        const sb = getSupabaseClient();
        if (!sb || !sb.auth) { alert('Keine Verbindung zu Supabase gefunden.'); return false; }

        const { data: { session } } = await sb.auth.getSession();
        const currentUser = session?.user;
        if (!currentUser) { alert('Bitte melde dich zuerst unter „Einstellungen“ an, um Decks online zu stellen.'); return false; }

        const targetDeck = getAllDecks().find(d => d.deck_id === deckId);
        if (!targetDeck) return false;
        if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳'; }

        const cloudRowId = CLOUD_DECK_PREFIX + targetDeck.deck_id;
        const resolvedFolder = resolveDeckSubFolder(targetDeck);
        const deckPayload = {
            ...targetDeck,
            folder_name: resolvedFolder,
            medical_field: resolvedFolder,
            is_cloud_published: true,
            published_at: new Date().toISOString(),
            published_by: currentUser.email || currentUser.id
        };

        try {
            const { error } = await sb.from('cases').upsert({
                case_id: cloudRowId,
                title: targetDeck.title || targetDeck.deck_id,
                medical_field: CLOUD_DECK_FIELD,
                is_public: true,
                user_id: currentUser.id,
                created_by: currentUser.id,
                content: deckPayload
            }, { onConflict: 'case_id' });
            if (error) throw error;

            removeHiddenCloudDeck(targetDeck.deck_id);
            cloudPublishedDeckIds.add(targetDeck.deck_id);
            const customDecks = getCustomDecks();
            const idx = customDecks.findIndex(d => d.deck_id === targetDeck.deck_id);
            if (idx !== -1) {
                customDecks[idx].is_cloud_published = true;
                customDecks[idx].folder_name = resolvedFolder;
                saveCustomDecks(customDecks);
            }
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([10, 40, 10]);
            if (typeof window.showScorePopup === 'function') window.showScorePopup(`☁️ Deck „${targetDeck.title}“ ist online!`, 'positive');
            renderView();
            return true;
        } catch (err) {
            alert(`Online-Stellen fehlgeschlagen: ${err.message}`);
            if (btnEl) { btnEl.disabled = false; btnEl.textContent = '☁️'; }
            return false;
        }
    }

    async function publishAllLocalDecksToCloud(btnEl = null) {
        const unpublished = getCustomDecks().filter(d => !d.is_builtin && !cloudPublishedDeckIds.has(d.deck_id));
        if (unpublished.length === 0) {
            alert('Alle deine eigenen Kartendecks sind bereits in der Cloud synchronisiert!');
            return;
        }
        if (btnEl) { btnEl.disabled = true; btnEl.textContent = `⏳ Synchronisiere (${unpublished.length})...`; }
        let okCount = 0;
        for (const d of unpublished) {
            if (await publishDeckToCloud(d.deck_id, null)) okCount++;
        }
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '☁️ Alle online stellen'; }
        if (okCount > 0) {
            if (typeof window.showScorePopup === 'function') window.showScorePopup(`☁️ ${okCount} Deck(s) online synchronisiert!`, 'positive');
            renderView();
        }
    }

    async function unpublishDeckFromCloud(deckId) {
        const targetDeck = getAllDecks().find(d => d.deck_id === deckId);
        if (!window.confirm(`Deck „${targetDeck?.title || deckId}“ wieder aus der Cloud entfernen? (Bleibt lokal erhalten.)`)) return;
        const sb = getSupabaseClient();
        if (!sb) return;
        try {
            const { error } = await sb.from('cases').delete().eq('case_id', CLOUD_DECK_PREFIX + deckId);
            if (error) throw error;
            cloudPublishedDeckIds.delete(deckId);
            const customDecks = getCustomDecks();
            const idx = customDecks.findIndex(d => d.deck_id === deckId);
            if (idx !== -1) { customDecks[idx].is_cloud_published = false; saveCustomDecks(customDecks); }
            renderView();
        } catch (err) {
            alert(`Fehler: ${err.message}`);
        }
    }

    function exportDeckAsJsonFile(deckId) {
        const deck = getAllDecks().find(d => d.deck_id === deckId);
        if (!deck) return;
        const cleanCopy = { ...deck };
        delete cleanCopy.is_cloud_published;
        const blob = new Blob([JSON.stringify(cleanCopy, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${deck.deck_id || 'solitaire_deck'}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function deleteCustomDeck(deckId) {
        const deck = getCustomDecks().find(d => d.deck_id === deckId);
        if (!deck) return;
        if (!window.confirm(`Eigenes Kartendeck „${deck.title}“ wirklich löschen?`)) return;
        if (cloudPublishedDeckIds.has(deckId)) addHiddenCloudDeck(deckId);
        saveCustomDecks(getCustomDecks().filter(d => d.deck_id !== deckId));
        renderView();
    }

    // ----------------------------------------------------------------------
    // 06. PERSISTENZ, JSON-VALIDATOR & ANYTIME JSON-IMPORTER
    // ----------------------------------------------------------------------
    function getCustomDecks() {
        try { return JSON.parse(localStorage.getItem(STORAGE_DECKS_KEY) || '[]'); } catch (_e) { return []; }
    }

    function saveCustomDecks(decks) {
        try { localStorage.setItem(STORAGE_DECKS_KEY, JSON.stringify(decks)); } catch (e) { console.error(e); }
    }

    function getAllDecks() {
        const custom = getCustomDecks();
        const customIds = new Set(custom.map(d => d.deck_id));
        const builtins = BUILTIN_DECKS.filter(d => !customIds.has(d.deck_id));
        return [...custom, ...builtins];
    }

    function getDeckStats() {
        try { return JSON.parse(localStorage.getItem(STORAGE_STATS_KEY) || '{}'); } catch (_e) { return {}; }
    }

    function recordDeckWin(deckId, movesRemaining, score) {
        const stats = getDeckStats();
        const prev = stats[deckId] || { wins: 0, bestScore: 0, bestMovesLeft: 0 };
        stats[deckId] = {
            wins: prev.wins + 1,
            bestScore: Math.max(prev.bestScore, score),
            bestMovesLeft: Math.max(prev.bestMovesLeft, movesRemaining),
            lastPlayed: Date.now()
        };
        try { localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(stats)); } catch (_e) {}
    }

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str).replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
    }

    function escapeJs(str) {
        return escapeHtml(String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' '));
    }

    function sanitizeJsonString(raw) {
        return String(raw || '')
            .replace(/^\uFEFF/, '')
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
    }

    function parseAndNormalizeDeckJson(rawText, chosenFolder = '') {
        const cleaned = sanitizeJsonString(rawText);
        if (!cleaned) throw new Error('Bitte JSON-Inhalt einfügen oder eine .json-Datei auswählen.');

        let parsed;
        try {
            parsed = JSON.parse(cleaned);
        } catch (err) {
            const repaired = cleaned.replace(/[\u201E\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
            try {
                parsed = JSON.parse(repaired);
            } catch (_e2) {
                throw new Error(`Ungültiges JSON-Format: ${err.message}`);
            }
        }

        if (Array.isArray(parsed)) parsed = parsed[0];
        if (!parsed || typeof parsed !== 'object') throw new Error('JSON muss ein Deck-Objekt sein.');
        if (!Array.isArray(parsed.diseases) || parsed.diseases.length < 2) {
            throw new Error('Das Deck benötigt mindestens 2 Krankheitsbilder im Array "diseases".');
        }

        const validCats = Object.keys(CATEGORY_COLORS);
        const warnings = [];
        let totalTermCards = 0;

        const normDiseases = parsed.diseases.map((dis, dIdx) => {
            if (!dis || !dis.name || !Array.isArray(dis.cards) || dis.cards.length === 0) {
                throw new Error(`Krankheitsbild #${dIdx + 1} benötigt "name" und mindestens eine Karte in "cards".`);
            }
            const dName = String(dis.name).trim();
            const normCards = dis.cards.map((c, cIdx) => {
                const term = String(c?.term || '').trim();
                if (!term) throw new Error(`Karte #${cIdx + 1} bei „${dName}“ hat keinen "term".`);
                if (term.length > 44) warnings.push(`Langer Begriff (${term.length} Z.): „${term.slice(0, 28)}…“`);
                const rawCat = String(c?.category || 'Klinik').trim();
                const matchedCat = validCats.find(vc => vc.toLowerCase() === rawCat.toLowerCase()) || 'Klinik';
                const expl = String(c?.explanation || '').trim();
                if (expl.toLowerCase().includes(dName.toLowerCase())) {
                    warnings.push(`Möglicher Spoiler in Erklärung von „${term}“ (wird im Spiel automatisch maskiert).`);
                }
                totalTermCards++;
                return { term, category: matchedCat, explanation: expl };
            });

            return {
                disease_id: String(dis.disease_id || `dis_${dIdx}_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
                name: dName,
                icd10: String(dis.icd10 || 'DDx').trim(),
                color_accent: dis.color_accent || ACCENT_PALETTE[dIdx % ACCENT_PALETTE.length],
                clinical_pearl: String(dis.clinical_pearl || '').trim(),
                cards: normCards
            };
        });

        const folderFinal = (chosenFolder || parsed.folder_name || parsed.medical_field || 'Allgemein').trim();
        const deckId = String(parsed.deck_id || `custom_sol_${Date.now()}`).trim().replace(/[^a-zA-Z0-9_-]/g, '_');

        const deckObj = {
            deck_id: deckId,
            title: String(parsed.title || 'Neues Solitaire-Kartendeck').trim(),
            medical_field: String(parsed.medical_field || folderFinal).trim(),
            folder_name: folderFinal,
            difficulty: String(parsed.difficulty || 'Staatsexamen').trim(),
            description: String(parsed.description || `${normDiseases.length} Krankheitsbilder • ${totalTermCards} Begriffskarten`).trim(),
            is_builtin: false,
            diseases: normDiseases
        };

        return { deck: deckObj, totalCards: totalTermCards + normDiseases.length, warnings };
    }

    function openJsonImporter() {
        ensureModalsMounted();
        const modal = document.getElementById('saj-import-modal');
        if (!modal) return;
        const folderSel = document.getElementById('saj-import-folder');
        if (folderSel) {
            const folders = getAllKnownSolitaireSubFolders();
            if (!folders.includes('Allgemein')) folders.push('Allgemein');
            folderSel.innerHTML = `<option value="">Automatisch aus JSON (medical_field)</option>` +
                folders.map(f => `<option value="${escapeHtml(f)}">📁 ${escapeHtml(f)}</option>`).join('');
        }
        const ta = document.getElementById('saj-import-textarea');
        const prev = document.getElementById('saj-import-preview');
        if (ta) ta.value = '';
        if (prev) { prev.style.display = 'none'; prev.innerHTML = ''; }
        modal.classList.add('is-open');
        setTimeout(() => ta?.focus(), 60);
    }

    function closeJsonImporter() {
        document.getElementById('saj-import-modal')?.classList.remove('is-open');
    }

    function previewImportJson() {
        const ta = document.getElementById('saj-import-textarea');
        const prev = document.getElementById('saj-import-preview');
        const folderVal = document.getElementById('saj-import-folder')?.value || '';
        if (!ta || !prev) return;
        const raw = ta.value.trim();
        if (!raw) { prev.style.display = 'none'; return; }

        try {
            const res = parseAndNormalizeDeckJson(raw, folderVal);
            prev.style.display = 'block';
            prev.className = 'saj-preview-box valid';
            prev.innerHTML = `
                <div><strong>✓ Valides Kartendeck erkannt:</strong> ${escapeHtml(res.deck.title)}</div>
                <div style="margin-top:4px; opacity:0.9;">
                    👑 <strong>${res.deck.diseases.length}</strong> Krankheitsbilder • 🃏 <strong>${res.totalCards}</strong> Spielkarten • 📁 Ordner: <strong>${escapeHtml(res.deck.folder_name)}</strong>
                </div>
                <div style="margin-top:5px; font-size:0.74rem; opacity:0.85;">
                    Entitäten: ${res.deck.diseases.map(d => escapeHtml(d.name)).join(' · ')}
                </div>
                ${res.warnings.length > 0 ? `<div style="margin-top:6px; color:#fcd34d; font-size:0.72rem;">⚠️ Hinweise: ${escapeHtml(res.warnings.slice(0, 2).join(' | '))}</div>` : ''}
            `;
        } catch (err) {
            prev.style.display = 'block';
            prev.className = 'saj-preview-box invalid';
            prev.innerHTML = `<strong>✕ JSON-Fehler:</strong> ${escapeHtml(err.message)}`;
        }
    }

    function commitImportedJson(playImmediately = false) {
        const ta = document.getElementById('saj-import-textarea');
        const folderVal = document.getElementById('saj-import-folder')?.value || '';
        if (!ta) return;

        try {
            const { deck, totalCards } = parseAndNormalizeDeckJson(ta.value, folderVal);
            const custom = getCustomDecks().filter(d => d.deck_id !== deck.deck_id);
            custom.unshift(deck);
            saveCustomDecks(custom);

            removeHiddenCloudDeck(deck.deck_id);
            const deckMap = getDeckFolderMap();
            deckMap[deck.deck_id] = deck.folder_name;
            saveDeckFolderMap(deckMap);

            const subList = getSolitaireCustomSubFolders();
            if (!subList.includes(deck.folder_name)) {
                subList.push(deck.folder_name);
                saveSolitaireCustomSubFolders(subList);
            }
            const parentSuper = resolveSuperFolderForSolSubFolder(deck.folder_name);
            solSuperFolderStates[parentSuper] = true;
            solSubFolderStates[deck.folder_name] = true;

            closeJsonImporter();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([10, 30, 10]);
            if (typeof window.showScorePopup === 'function') {
                window.showScorePopup(`🃏 Deck „${deck.title}“ (${totalCards} Karten) erstellt!`, 'positive');
            }

            if (playImmediately) {
                startNewGame(deck.deck_id);
            } else {
                renderView();
            }
        } catch (err) {
            previewImportJson();
            alert(`Import fehlgeschlagen: ${err.message}`);
        }
    }

    async function handleJsonFileImport(files) {
        if (!files || files.length === 0) return;
        const fileList = Array.from(files).filter(f => f.name.toLowerCase().endsWith('.json'));
        if (fileList.length === 0) {
            alert('Bitte wähle mindestens eine gültige .json-Datei aus.');
            return;
        }
        if (fileList.length === 1) {
            const text = await fileList[0].text();
            const ta = document.getElementById('saj-import-textarea');
            if (ta) {
                ta.value = text;
                previewImportJson();
            }
            return;
        }
        let importedCount = 0;
        const folderVal = document.getElementById('saj-import-folder')?.value || '';
        const custom = getCustomDecks();
        const deckMap = getDeckFolderMap();
        for (const f of fileList) {
            try {
                const { deck } = parseAndNormalizeDeckJson(await f.text(), folderVal);
                const idx = custom.findIndex(d => d.deck_id === deck.deck_id);
                if (idx !== -1) custom[idx] = deck; else custom.unshift(deck);
                deckMap[deck.deck_id] = deck.folder_name;
                importedCount++;
            } catch (e) {
                console.warn(`Fehler bei ${f.name}:`, e.message);
            }
        }
        saveCustomDecks(custom);
        saveDeckFolderMap(deckMap);
        closeJsonImporter();
        if (importedCount > 0) {
            if (typeof window.showScorePopup === 'function') window.showScorePopup(`🃏 ${importedCount} Decks importiert!`, 'positive');
            renderView();
        }
    }

    async function copyExtractionPrompt(btnEl = null) {
        let ok = false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try { await navigator.clipboard.writeText(SKILL_EXTRACTION_PROMPT); ok = true; } catch (_e) {}
        }
        if (!ok) {
            try {
                const tmp = document.createElement('textarea');
                tmp.value = SKILL_EXTRACTION_PROMPT;
                tmp.style.position = 'fixed';
                tmp.style.left = '-9999px';
                document.body.appendChild(tmp);
                tmp.select();
                ok = document.execCommand('copy');
                document.body.removeChild(tmp);
            } catch (_e) {}
        }
        if (btnEl && ok) {
            const orig = btnEl.innerHTML;
            btnEl.innerHTML = '✓ KI-Prompt kopiert!';
            setTimeout(() => { btnEl.innerHTML = orig; }, 2200);
        }
    }

    async function generateDecksFromExistingCases() {
        const validDiseases = harvestDiseasesFromAppCases().map((d, idx) => ({
            ...d,
            color_accent: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
            cards: d.cards.slice(0, 7)
        }));
        if (validDiseases.length < 2) {
            alert('Noch nicht genügend Falldaten (mind. 2 Krankheiten mit je ≥4 Synapsen-Begriffen) vorhanden.');
            return;
        }
        const generatedDeck = {
            deck_id: 'auto_cases_deck_' + Date.now(),
            title: `App-Synthese: ${Math.min(6, validDiseases.length)} Krankheitsbilder`,
            medical_field: 'Interdisziplinär',
            folder_name: 'Allgemein',
            difficulty: 'Staatsexamen',
            description: `Automatisch aus deinen MedCheck-Fällen generiert (${validDiseases.map(d => d.name).slice(0, 4).join(', ')}).`,
            diseases: validDiseases.slice(0, 6)
        };
        const custom = getCustomDecks();
        custom.unshift(generatedDeck);
        saveCustomDecks(custom);
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);
        renderView();
    }

    // ----------------------------------------------------------------------
    // 07. KARTEN-INSPEKTOR (SPOILERFREI FÜR BEGRIFFE • MIT ERKLÄRUNGEN FÜR KATEGORIEN)
    // ----------------------------------------------------------------------
    function getSpoilerFreeExplanation(explanationText, diseaseName, icd10) {
        if (!explanationText) return 'Klinischer Befund im Rahmen der Differentialdiagnose.';
        let clean = String(explanationText);
        (activeDeck?.diseases || []).forEach(d => {
            const rawName = (d.name || '').trim();
            if (!rawName) return;
            const escFull = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            clean = clean.replace(new RegExp(escFull, 'gi'), '[Gesuchte Entität]');
            rawName.split(/[\(\)\/–-]/).map(s => s.trim()).filter(s => s.length >= 3).forEach(part => {
                const escPart = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                clean = clean.replace(new RegExp(`\\b${escPart}\\b`, 'gi'), '[Gesuchte Entität]');
            });
        });
        if (icd10 && icd10.length >= 3) {
            const escIcd = icd10.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            clean = clean.replace(new RegExp(escIcd, 'gi'), '[ICD-10]');
        }
        return clean;
    }

    function resolveCollectedCardExplanation(diseaseId, termItem) {
        if (termItem && termItem.explanation && String(termItem.explanation).trim()) {
            return String(termItem.explanation).trim();
        }
        // Fallback-Lookup direkt aus dem aktiven Deck
        const disease = (activeDeck?.diseases || []).find(d => d.disease_id === diseaseId);
        if (disease && Array.isArray(disease.cards)) {
            const match = disease.cards.find(c => String(c.term || '').trim().toLowerCase() === String(termItem?.term || '').trim().toLowerCase());
            if (match && match.explanation) return String(match.explanation).trim();
        }
        return 'Korrekt diesem Krankheitsbild zugeordneter klinischer Befund.';
    }

    function openCardInfoByUid(cardUid) {
        ensureModalsMounted();
        let foundCard = null;
        if (gameState.waste.length > 0 && gameState.waste[gameState.waste.length - 1].uid === cardUid) {
            foundCard = gameState.waste[gameState.waste.length - 1];
        }
        if (!foundCard) {
            for (const f of gameState.foundations) {
                if (f && f.uid === cardUid) { foundCard = f; break; }
            }
        }
        if (!foundCard) {
            for (const cd of gameState.completedDiseases) {
                if (cd && cd.uid === cardUid) { foundCard = cd; break; }
            }
        }
        if (!foundCard) {
            for (const col of gameState.tableau) {
                const match = col.find(c => c.uid === cardUid);
                if (match && match.faceUp) { foundCard = match; break; }
            }
        }
        if (!foundCard) return;

        const modal = document.getElementById('saj-inspect-modal');
        const body = document.getElementById('saj-inspect-body');
        if (!modal || !body) return;

        if (foundCard.isCategoryCard) {
            const collected = foundCard.collectedTerms || [];
            const pct = Math.min(100, Math.round((collected.length / Math.max(1, foundCard.totalRequired)) * 100));

            const collectedHtml = collected.length > 0
                ? `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin:14px 0 8px 0;">
                        <div style="font-size:0.74rem; font-weight:900; text-transform:uppercase; letter-spacing:0.06em; color:#10b981;">
                            ✓ Bereits zugeordnete Karten (${collected.length} / ${foundCard.totalRequired})
                        </div>
                        <span style="font-size:0.7rem; font-family:'JetBrains Mono',monospace; opacity:0.75;">${pct}%</span>
                    </div>
                    <div class="saj-collected-list">
                        ${collected.map((t, idx) => {
                            const catCfg = CATEGORY_COLORS[t.category] || CATEGORY_COLORS['Klinik'];
                            const fullExpl = resolveCollectedCardExplanation(foundCard.diseaseId, t);
                            return `
                                <div class="saj-collected-item" style="--item-color:${catCfg.color};">
                                    <div class="saj-collected-item-head">
                                        <span class="saj-collected-item-term">${catCfg.suit} ${idx + 1}. ${escapeHtml(t.term)}</span>
                                        <span class="saj-collected-item-cat" style="background:${catCfg.bg}; color:${catCfg.color};">
                                            ${escapeHtml(t.category || 'Klinik')}
                                        </span>
                                    </div>
                                    <div class="saj-collected-item-expl">${escapeHtml(fullExpl)}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `
                : `
                    <div style="margin-top:12px; padding:12px 14px; border-radius:12px; background:var(--surface-subtle, rgba(15,23,42,0.5)); border:1px dashed var(--border-subtle, rgba(148,163,184,0.28)); font-size:0.8rem; opacity:0.85; line-height:1.5;">
                        <strong>Noch keine Karten zugeordnet (0 / ${foundCard.totalRequired}):</strong><br>
                        Lege diese goldene Krankheitsbild-Karte oben in einen freien Ziel-Slot und sammle die zugehörigen Befunde darauf. Sobald Karten zugeordnet sind, erscheinen sie hier direkt mit ihrer vollständigen Erklärung.
                    </div>
                `;

            body.innerHTML = `
                <div class="saj-modal-head">
                    <div>
                        <span style="font-size:0.7rem; font-weight:900; color:#f59e0b; letter-spacing:0.06em;">👑 KRANKHEITSBILD-KARTE • ${escapeHtml(foundCard.icd10 || 'DDx')}</span>
                        <h3 style="margin:4px 0 0 0; font-size:1.12rem;">${escapeHtml(foundCard.diseaseName)}</h3>
                    </div>
                    <button type="button" class="saj-modal-close" onclick="document.getElementById('saj-inspect-modal').classList.remove('is-open')">✕</button>
                </div>
                <div style="padding:11px 14px; border-radius:12px; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.38); font-size:0.84rem; line-height:1.52;">
                    <div style="font-weight:800; color:#f59e0b; margin-bottom:3px;">📘 Klinische Synthese</div>
                    ${escapeHtml(foundCard.clinicalPearl || 'Sammle alle zugehörigen Befunde dieses Krankheitsbildes im Ziel-Slot oben.')}
                </div>
                ${collectedHtml}
                <div style="margin-top:14px; padding-top:10px; border-top:1px dashed var(--divider-color, rgba(148,163,184,0.22)); display:flex; justify-content:flex-end;">
                    <button type="button" class="saj-btn-emerald" style="padding:7px 16px;" onclick="document.getElementById('saj-inspect-modal').classList.remove('is-open')">Schließen</button>
                </div>
            `;
        } else {
            const bundle = [
                { term: foundCard.term, category: foundCard.category, explanation: foundCard.explanation },
                ...(foundCard.stackedCards || [])
            ];
            body.innerHTML = `
                <div class="saj-modal-head">
                    <div>
                        <div style="font-size:0.68rem; font-weight:800; color:#38bdf8; letter-spacing:0.06em;">ⓘ SPOILERFREIE KARTEN-ZUSATZINFO</div>
                        <h3 style="margin:4px 0 0 0; font-size:1.06rem;">
                            ${bundle.length > 1 ? `Gebündelter ${bundle.length}er Karten-Stack` : escapeHtml(foundCard.term)}
                        </h3>
                    </div>
                    <button type="button" class="saj-modal-close" onclick="document.getElementById('saj-inspect-modal').classList.remove('is-open')">✕</button>
                </div>
                <div class="saj-collected-list" style="max-height:52vh;">
                    ${bundle.map((item, idx) => {
                        const catCfg = CATEGORY_COLORS[item.category] || CATEGORY_COLORS['Klinik'];
                        const safeExpl = getSpoilerFreeExplanation(item.explanation, foundCard.diseaseName, '');
                        return `
                            <div class="saj-collected-item" style="--item-color:${catCfg.color};">
                                <div class="saj-collected-item-head">
                                    <span class="saj-collected-item-term">${hardMode ? '🃏' : catCfg.suit} ${idx + 1}. ${escapeHtml(item.term)}</span>
                                    ${hardMode ? '' : `<span class="saj-collected-item-cat" style="background:${catCfg.bg}; color:${catCfg.color};">${escapeHtml(item.category)}</span>`}
                                </div>
                                <div class="saj-collected-item-expl">${escapeHtml(safeExpl)}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
                <div style="margin-top:14px; padding-top:10px; border-top:1px dashed var(--divider-color, rgba(148,163,184,0.22)); display:flex; justify-content:space-between; align-items:center; font-size:0.74rem; opacity:0.8;">
                    <span>🔒 Ziel-Diagnose bleibt bis zur korrekten Zuordnung verdeckt.</span>
                    <button type="button" class="saj-btn-emerald" style="padding:6px 14px;" onclick="document.getElementById('saj-inspect-modal').classList.remove('is-open')">Verstanden</button>
                </div>
            `;
        }
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
        modal.classList.add('is-open');
    }

    // ----------------------------------------------------------------------
    // 08. SPIELSTART, KLASSISCHE TREPPENFORM [1..6] & ADAPTIVES MOVE-BUDGET
    // ----------------------------------------------------------------------
    function shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function computeSolitaireStaircaseSizes(numCols, maxTableauCards) {
        const colSizes = Array(numCols).fill(0);
        let allocated = 0;
        for (let pass = 0; pass < numCols; pass++) {
            for (let col = pass; col < numCols; col++) {
                if (allocated < maxTableauCards) {
                    colSizes[col]++;
                    allocated++;
                }
            }
        }
        return colSizes;
    }

    function calculateAdaptiveMoveBudget(totalCardsCount, tableauCardsCount, stockCardsCount) {
        const theoreticalMinMoves = tableauCardsCount + (stockCardsCount * 2);
        const tightRankAllowance = Math.max(4, Math.round(totalCardsCount * 0.14));
        return theoreticalMinMoves + tightRankAllowance;
    }

    function startNewGame(deckId) {
        if (deckId && deckId.startsWith('mixed_session_') && activeDeck?.is_virtual_mix) {
            startMixedCategoriesGame(activeDeck.mixer_difficulty, activeDeck.mixer_scope);
            return;
        }
        const allDecks = getAllDecks();
        const found = allDecks.find(d => d.deck_id === deckId) || allDecks[0];
        if (!found) return;
        startGameWithDeckObject(found);
    }

    function startGameWithDeckObject(deckTemplate) {
        if (!deckTemplate) return;
        ensureSajStylesLoaded();
        activeDeck = JSON.parse(JSON.stringify(deckTemplate));
        currentViewMode = 'game';
        isFirstDealRender = true;
        newlyFlippedUid = null;
        lastMovesDisplay = null;
        FxEngine.clear();

        const shuffledDiseases = shuffleArray(activeDeck.diseases || []);
        const WAVE_SIZE = 3;
        const waves = [];
        const guaranteedInitialCats = [];

        shuffledDiseases.forEach((disease, dIdx) => {
            const waveIdx = Math.floor(dIdx / WAVE_SIZE);
            if (!waves[waveIdx]) waves[waveIdx] = { cats: [], terms: [] };

            const dId = disease.disease_id || `dis_${dIdx}`;
            const accent = disease.color_accent || ACCENT_PALETTE[dIdx % ACCENT_PALETTE.length];
            const totalTerms = (disease.cards || []).length;

            const catCardObj = {
                uid: `cat_${dId}`,
                isCategoryCard: true,
                diseaseId: dId,
                diseaseName: disease.name,
                icd10: disease.icd10 || '',
                accent: accent,
                clinicalPearl: disease.clinical_pearl || '',
                totalRequired: totalTerms,
                collectedTerms: [],
                faceUp: false
            };

            if (dIdx < 2) guaranteedInitialCats.push(catCardObj);
            else waves[waveIdx].cats.push(catCardObj);

            (disease.cards || []).forEach((c, cIdx) => {
                waves[waveIdx].terms.push({
                    uid: `term_${dId}_${cIdx}`,
                    isCategoryCard: false,
                    diseaseId: dId,
                    diseaseName: disease.name,
                    accent: accent,
                    term: c.term,
                    category: c.category || 'Klinik',
                    explanation: c.explanation || '',
                    stackedCards: [],
                    faceUp: false
                });
            });
        });

        const generalPool = [];
        waves.forEach(w => generalPool.push(...shuffleArray([...w.cats, ...w.terms])));

        const numCols = TABLEAU_COLS_COUNT;
        const tableau = Array.from({ length: numCols }, () => []);
        const totalCardsCount = guaranteedInitialCats.length + generalPool.length;
        const availableForTableau = generalPool.length + (guaranteedInitialCats[0] ? 1 : 0);
        const maxTableauBudget = Math.min(21, Math.max(numCols, availableForTableau - 2));
        const staircaseSizes = computeSolitaireStaircaseSizes(numCols, maxTableauBudget);
        const openCatCol = Math.floor(Math.random() * numCols);

        for (let colIdx = 0; colIdx < numCols; colIdx++) {
            const targetColSize = staircaseSizes[colIdx];
            const faceDownCount = Math.max(0, targetColSize - 1);
            for (let d = 0; d < faceDownCount; d++) {
                const downCard = generalPool.shift();
                if (downCard) { downCard.faceUp = false; tableau[colIdx].push(downCard); }
            }
            if (targetColSize > 0) {
                if (colIdx === openCatCol && guaranteedInitialCats[0]) {
                    guaranteedInitialCats[0].faceUp = true;
                    tableau[colIdx].push(guaranteedInitialCats[0]);
                } else {
                    const topCard = generalPool.shift();
                    if (topCard) { topCard.faceUp = true; tableau[colIdx].push(topCard); }
                }
            }
        }

        const stock = [...generalPool];
        if (guaranteedInitialCats[1]) {
            stock.splice(Math.min(stock.length, 1), 0, guaranteedInitialCats[1]);
        }
        stock.forEach(c => { c.faceUp = false; });

        const actualTableauCount = tableau.reduce((sum, col) => sum + col.length, 0);
        const calculatedMaxMoves = calculateAdaptiveMoveBudget(totalCardsCount, actualTableauCount, stock.length);

        gameState = createEmptyGameState();
        gameState.movesLeft = calculatedMaxMoves;
        gameState.maxMoves = calculatedMaxMoves;
        gameState.totalCardsInSession = totalCardsCount;
        gameState.hintsLeft = totalCardsCount >= 60 ? 4 : totalCardsCount >= 45 ? 3 : 2;
        gameState.jokersLeft = totalCardsCount >= 45 ? 2 : 1;
        gameState.tableau = tableau;
        gameState.stock = stock;

        SoundFX.deal();
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
        renderView();
        setTimeout(() => { isFirstDealRender = false; }, 600);
    }

    // ----------------------------------------------------------------------
    // 09. UNDO, HINT, JOKER & AUTO-FINISH
    // ----------------------------------------------------------------------
    function saveHistorySnapshot() {
        const snap = JSON.stringify({
            movesLeft: gameState.movesLeft,
            score: gameState.score,
            comboStreak: gameState.comboStreak,
            foundations: gameState.foundations,
            completedDiseases: gameState.completedDiseases,
            tableau: gameState.tableau,
            stock: gameState.stock,
            waste: gameState.waste
        });
        gameState.historyStack.push(snap);
        if (gameState.historyStack.length > 25) gameState.historyStack.shift();
    }

    function undoLastMove() {
        if (gameState.historyStack.length === 0) {
            showToast('Kein Zug zum Rückgängigmachen vorhanden.', 'neutral');
            return;
        }
        const prev = JSON.parse(gameState.historyStack.pop());
        Object.assign(gameState, prev, { selectedSource: null, hintHighlight: null, lastSuccessAnim: null });
        SoundFX.flip();
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        renderView();
    }

    function canAutoFinishGame() {
        if (gameState.gameEnded) return false;
        if (gameState.stock.length > 0 || gameState.waste.length > 0) return false;
        const hasHidden = gameState.tableau.some(col => col.some(c => !c.faceUp));
        const hasAny = gameState.tableau.some(col => col.length > 0);
        return !hasHidden && hasAny;
    }

    function triggerAutoFinish() {
        if (!activeDeck) return;
        saveHistorySnapshot();
        (activeDeck.diseases || []).forEach((d, idx) => {
            const dId = d.disease_id || `dis_${idx}`;
            if (!gameState.completedDiseases.some(cd => cd.diseaseId === dId)) {
                gameState.completedDiseases.push({
                    uid: `cat_${dId}`,
                    isCategoryCard: true,
                    diseaseId: dId,
                    diseaseName: d.name,
                    icd10: d.icd10 || '',
                    accent: d.color_accent || ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
                    clinicalPearl: d.clinical_pearl || '',
                    totalRequired: (d.cards || []).length,
                    collectedTerms: (d.cards || []).map(c => ({ term: c.term, category: c.category || 'Klinik', explanation: c.explanation || '' }))
                });
                gameState.score += 200;
            }
        });
        gameState.foundations = Array(FOUNDATION_SLOTS_COUNT).fill(null);
        gameState.tableau = Array.from({ length: TABLEAU_COLS_COUNT }, () => []);
        gameState.stock = [];
        gameState.waste = [];
        renderView();
        checkGameOverState();
    }

    function findBestAvailableMove() {
        const sources = [];
        if (gameState.waste.length > 0) {
            sources.push({ zone: 'waste', card: gameState.waste[gameState.waste.length - 1] });
        }
        gameState.tableau.forEach((col, colIdx) => {
            if (col.length > 0) sources.push({ zone: 'tableau', colIdx, card: col[col.length - 1] });
        });

        for (const s of sources) {
            if (!s.card.isCategoryCard) {
                const fIdx = gameState.foundations.findIndex(f => f && f.diseaseId === s.card.diseaseId);
                if (fIdx !== -1) return { source: s, target: { zone: 'foundation', idx: fIdx }, priority: 1 };
            }
        }
        const emptyFIdx = gameState.foundations.findIndex(f => !f);
        if (emptyFIdx !== -1) {
            for (const s of sources) {
                if (s.card.isCategoryCard) return { source: s, target: { zone: 'foundation', idx: emptyFIdx }, priority: 2 };
            }
        }
        for (const s of sources) {
            if (s.card.isCategoryCard) continue;
            for (let cIdx = 0; cIdx < TABLEAU_COLS_COUNT; cIdx++) {
                if (s.zone === 'tableau' && s.colIdx === cIdx) continue;
                const col = gameState.tableau[cIdx];
                if (col.length > 0) {
                    const top = col[col.length - 1];
                    if (!top.isCategoryCard && top.diseaseId === s.card.diseaseId) {
                        return { source: s, target: { zone: 'tableau', idx: cIdx }, priority: 3 };
                    }
                }
            }
        }
        if (gameState.stock.length > 0 || gameState.waste.length > 0) {
            return { source: { zone: 'stock' }, target: { zone: 'stock' }, priority: 4 };
        }
        return null;
    }

    function useHint() {
        if (gameState.hintsLeft <= 0) {
            showToast('Keine Tipps mehr übrig in dieser Runde.', 'neutral');
            return;
        }
        const best = findBestAvailableMove();
        if (!best) {
            showToast('Kein offensichtlicher Zug gefunden – probiere den Joker 🃏!', 'neutral');
            return;
        }

        gameState.hintsLeft--;
        gameState.selectedSource = null;

        if (best.source.zone === 'stock') {
            gameState.hintHighlight = { sourceUid: 'STOCK', targetType: 'stock', targetIdx: 0 };
            SoundFX.hint();
            renderView();
            showToast('💡 Tipp: Ziehe eine neue Karte vom <strong>Nachziehstapel</strong> links oben!', 'neutral');
            return;
        }

        gameState.hintHighlight = {
            sourceUid: best.source.card.uid,
            targetType: best.target.zone,
            targetIdx: best.target.idx
        };
        SoundFX.hint();
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        renderView();

        requestAnimationFrame(() => {
            const srcEl = document.querySelector(`[data-card-uid="${CSS.escape(best.source.card.uid)}"]`);
            const tgtEl = best.target.zone === 'foundation'
                ? document.querySelector(`[data-foundation-idx="${best.target.idx}"]`)
                : document.querySelector(`.saj-tableau-col[data-tableau-col="${best.target.idx}"]`);
            if (srcEl && tgtEl) FxEngine.hintArc(srcEl.getBoundingClientRect(), tgtEl.getBoundingClientRect());
        });

        const msg = best.priority === 1
            ? `💡 Tipp: <strong>${escapeHtml(best.source.card.term)}</strong> passt in den leuchtenden Ziel-Slot oben!`
            : best.priority === 2
            ? `💡 Tipp: Lege <strong>👑 ${escapeHtml(best.source.card.diseaseName)}</strong> in den freien Ziel-Slot oben!`
            : `💡 Tipp: Du kannst <strong>${escapeHtml(best.source.card.term)}</strong> unten auf die passende Karte stapeln!`;
        showToast(msg, 'neutral');
    }

    function useJoker() {
        if (gameState.jokersLeft <= 0) {
            showToast('Kein Joker mehr verfügbar.', 'neutral');
            return;
        }

        const best = findBestAvailableMove();
        if (best && best.source.zone !== 'stock') {
            gameState.jokersLeft--;
            SoundFX.joker();
            if (best.target.zone === 'foundation') {
                attemptMoveToFoundation(best.source, best.target.idx, true);
            } else {
                attemptMoveToTableauColumn(best.source, best.target.idx, true);
            }
            return;
        }

        const emptyFIdx = gameState.foundations.findIndex(f => !f);
        const activeDiseaseIds = new Set(gameState.foundations.filter(Boolean).map(f => f.diseaseId));

        let pickedIdx = gameState.stock.findIndex(c =>
            (c.isCategoryCard && emptyFIdx !== -1) || (!c.isCategoryCard && activeDiseaseIds.has(c.diseaseId))
        );
        if (pickedIdx === -1) pickedIdx = gameState.stock.findIndex(c => c.isCategoryCard);

        if (pickedIdx !== -1) {
            saveHistorySnapshot();
            gameState.jokersLeft--;
            const pulled = gameState.stock.splice(pickedIdx, 1)[0];
            pulled.faceUp = true;
            SoundFX.joker();

            const stockDom = document.querySelector('[data-saj-stock="true"]');
            const fromRect = stockDom ? stockDom.getBoundingClientRect() : null;

            if (pulled.isCategoryCard && emptyFIdx !== -1) {
                gameState.foundations[emptyFIdx] = pulled;
                gameState.score += 50;
                renderView();
                const tgtDom = document.querySelector(`[data-foundation-idx="${emptyFIdx}"]`);
                if (fromRect && tgtDom) {
                    const tr = tgtDom.getBoundingClientRect();
                    animateCardFlight(buildCardFaceHtml(pulled), fromRect, tr, '#fde047', 280);
                    setTimeout(() => FxEngine.burst(tr.left + tr.width / 2, tr.top + tr.height / 2, '#fde047', false), 220);
                }
                showToast(`🃏 <strong>Joker-Zauber:</strong> 👑 ${escapeHtml(pulled.diseaseName)} direkt aus dem Stapel eröffnet!`, 'positive');
                checkGameOverState();
                return;
            }

            const fIdx = gameState.foundations.findIndex(f => f && f.diseaseId === pulled.diseaseId);
            if (!pulled.isCategoryCard && fIdx !== -1) {
                const slot = gameState.foundations[fIdx];
                slot.collectedTerms.push({ term: pulled.term, category: pulled.category, explanation: pulled.explanation });
                gameState.score += 45;
                gameState.comboStreak++;
                renderView();
                const tgtDom = document.querySelector(`[data-foundation-idx="${fIdx}"]`);
                const tr = tgtDom ? tgtDom.getBoundingClientRect() : null;
                if (fromRect && tr) animateCardFlight(buildCardFaceHtml(pulled), fromRect, tr, '#38bdf8', 280);
                checkFoundationSlotCompletion(fIdx, tr);
                showToast(`🃏 <strong>Joker-Zauber:</strong> „${escapeHtml(pulled.term)}“ direkt zugeordnet!`, 'positive');
                checkGameOverState();
                return;
            }

            gameState.waste.push(pulled);
            renderView();
            showToast(`🃏 Joker hat <strong>${escapeHtml(pulled.isCategoryCard ? pulled.diseaseName : pulled.term)}</strong> aufgedeckt!`, 'positive');
            return;
        }

        showToast('🃏 Kein passendes Joker-Ziel im Stapel gefunden.', 'neutral');
    }

    // ----------------------------------------------------------------------
    // 10. SPIELZÜGE, KRONEN-REGEL, PRE-STACKING & VALIDIERUNG
    // ----------------------------------------------------------------------
    function getPlayableCardFromSource(source) {
        if (!source) return null;
        if (source.zone === 'waste') return gameState.waste.length ? gameState.waste[gameState.waste.length - 1] : null;
        if (source.zone === 'tableau') {
            const col = gameState.tableau[source.colIdx];
            return (col && col.length) ? col[col.length - 1] : null;
        }
        return null;
    }

    function removeCardFromSource(source) {
        newlyFlippedUid = null;
        if (source.zone === 'waste') return gameState.waste.pop();
        if (source.zone === 'tableau') {
            const col = gameState.tableau[source.colIdx];
            const removed = col.pop();
            if (col.length > 0 && !col[col.length - 1].faceUp) {
                col[col.length - 1].faceUp = true;
                newlyFlippedUid = col[col.length - 1].uid;
                gameState.score += 5;
                SoundFX.flip();
            }
            return removed;
        }
        return null;
    }

    function getSourceRect(source) {
        const card = getPlayableCardFromSource(source);
        if (!card) return null;
        const el = document.querySelector(`[data-card-uid="${CSS.escape(card.uid)}"]`);
        return el ? el.getBoundingClientRect() : null;
    }

    function drawFromStock() {
        if (gameState.gameEnded) return;
        if (gameState.stock.length === 0 && gameState.waste.length === 0) return;
        if (gameState.movesLeft <= 0) { checkGameOverState(); return; }

        gameState.selectedSource = null;
        gameState.hintHighlight = null;
        gameState.lastSuccessAnim = null;

        const stockDom = document.querySelector('[data-saj-stock="true"]');
        const wasteDom = document.querySelector('[data-saj-waste="true"]');
        const fromRect = stockDom ? stockDom.getBoundingClientRect() : null;
        const toRect = wasteDom ? wasteDom.getBoundingClientRect() : null;

        if (gameState.stock.length > 0) {
            saveHistorySnapshot();
            const card = gameState.stock.shift();
            card.faceUp = true;
            gameState.waste.push(card);
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            SoundFX.deal();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
            renderView();
            if (fromRect && toRect) {
                animateCardFlight(buildCardFaceHtml(card), fromRect, toRect, '#38bdf8', 200);
            }
            checkGameOverState();
        } else if (gameState.waste.length > 0) {
            saveHistorySnapshot();
            gameState.stock = gameState.waste.reverse().map(c => ({ ...c, faceUp: false }));
            gameState.waste = [];
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            SoundFX.flip();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
            showToast('Ablagestapel neu gemischt (-1 Zug)', 'neutral');
            renderView();
            checkGameOverState();
        }
    }

    function getPenaltyHintText() {
        return hardMode ? '(-1 Zug im 🎓 Hard-Mode)' : '(Kein Zug-Abzug)';
    }

    function triggerWrongMoveFeedback(source, htmlMsg, targetDom, mistakeMeta = null) {
        gameState.comboStreak = 0;
        gameState.wrongMoves++;
        if (mistakeMeta) {
            const exists = gameState.sessionMistakes.some(m => m.term === mistakeMeta.term && m.attemptedDisease === mistakeMeta.attemptedDisease);
            if (!exists) gameState.sessionMistakes.push(mistakeMeta);
        }

        if (hardMode && gameState.movesLeft > 0) {
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
        }

        SoundFX.error();
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic([18, 40, 18]);

        const card = getPlayableCardFromSource(source);
        const srcDom = card ? document.querySelector(`[data-card-uid="${CSS.escape(card.uid)}"]`) : null;
        [srcDom, targetDom].forEach(el => {
            if (!el) return;
            el.classList.remove('saj-anim-shake');
            void el.offsetWidth;
            el.classList.add('saj-anim-shake');
            setTimeout(() => el.classList.remove('saj-anim-shake'), 400);
        });

        gameState.selectedSource = null;
        showToast(htmlMsg, 'error');
        if (hardMode) {
            renderView();
            checkGameOverState();
        }
    }

    function checkFoundationSlotCompletion(slotIdx, targetRect) {
        const slot = gameState.foundations[slotIdx];
        if (!slot) return false;
        if (slot.collectedTerms.length >= slot.totalRequired) {
            gameState.completedDiseases.push(slot);
            gameState.foundations[slotIdx] = null;
            gameState.score += hardMode ? 250 : 200;

            SoundFX.diseaseComplete();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([15, 40, 20, 40, 25]);
            if (typeof window.applyXpDelta === 'function') {
                window.applyXpDelta(40, `👑 ${slot.diseaseName} gemeistert`);
            }
            if (targetRect) {
                const cx = targetRect.left + targetRect.width / 2;
                const cy = targetRect.top + targetRect.height / 2;
                FxEngine.burst(cx, cy, '#fde047', true);
                FxEngine.floatText(cx, targetRect.top, `👑 ${slot.diseaseName} komplett! +${hardMode ? 250 : 200}`, '#fde047', true);
            }
            showToast(`👑 <strong>${escapeHtml(slot.diseaseName)} komplett!</strong> <em>${escapeHtml(slot.clinicalPearl || '')}</em>`, 'positive', 4600);
            return true;
        }
        return false;
    }

    function attemptMoveToFoundation(source, slotIdx, isFromJokerOrClick = false) {
        const card = getPlayableCardFromSource(source);
        if (!card) return false;

        const targetSlot = gameState.foundations[slotIdx];
        const slotDom = document.querySelector(`[data-foundation-idx="${slotIdx}"]`);
        const targetRect = slotDom ? slotDom.getBoundingClientRect() : null;
        const fromRect = isFromJokerOrClick ? getSourceRect(source) : null;

        if (!targetSlot) {
            if (!card.isCategoryCard) {
                triggerWrongMoveFeedback(
                    source,
                    `In einen freien Ziel-Slot oben muss zuerst eine <strong>goldene Krankheitsbild-Karte (👑)</strong> gelegt werden. <em>${getPenaltyHintText()}</em>`,
                    slotDom
                );
                return false;
            }

            saveHistorySnapshot();
            const movedCat = removeCardFromSource(source);
            gameState.foundations[slotIdx] = movedCat;
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            gameState.comboStreak++;
            gameState.maxCombo = Math.max(gameState.maxCombo, gameState.comboStreak);
            gameState.correctMoves++;
            const pts = hardMode ? 65 : 50;
            gameState.score += pts;
            gameState.selectedSource = null;
            gameState.hintHighlight = null;
            gameState.lastSuccessAnim = { type: 'foundation', idx: slotIdx };

            SoundFX.match(gameState.comboStreak);
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);

            const doneNow = checkFoundationSlotCompletion(slotIdx, targetRect);
            renderView();

            if (fromRect && targetRect) {
                animateCardFlight(buildCardFaceHtml(movedCat), fromRect, targetRect, '#fde047', 230);
            }
            if (!doneNow && targetRect) {
                const cx = targetRect.left + targetRect.width / 2;
                const cy = targetRect.top + targetRect.height / 2;
                FxEngine.burst(cx, cy, '#fde047', false);
                FxEngine.floatText(cx, targetRect.top, `👑 Eröffnet! +${pts}`, '#fde047', false);
            }

            showToast(`👑 <strong>${escapeHtml(movedCat.diseaseName)}</strong> eröffnet! Ordne nun die ${movedCat.totalRequired} passenden Befunde zu.`, 'positive');
            checkGameOverState();
            return true;
        }

        if (card.isCategoryCard) {
            triggerWrongMoveFeedback(
                source,
                `Slot bereits durch <strong>${escapeHtml(targetSlot.diseaseName)}</strong> belegt. Wähle einen freien Ziel-Slot oben! <em>${getPenaltyHintText()}</em>`,
                slotDom
            );
            return false;
        }

        if (card.diseaseId !== targetSlot.diseaseId) {
            if (typeof window.trackSkill === 'function') window.trackSkill('Diagnostik', false);
            triggerWrongMoveFeedback(
                source,
                `<strong>DDx-Konflikt ${getPenaltyHintText()}:</strong> „${escapeHtml(card.term)}“ gehört <u>nicht</u> zu <strong>${escapeHtml(targetSlot.diseaseName)}</strong>. Tipp auf <strong>ⓘ</strong> für Details!`,
                slotDom,
                {
                    term: card.term,
                    attemptedDisease: targetSlot.diseaseName,
                    correctDisease: card.diseaseName,
                    explanation: card.explanation
                }
            );
            return false;
        }

        saveHistorySnapshot();
        const movedTerm = removeCardFromSource(source);
        const allTerms = [
            { term: movedTerm.term, category: movedTerm.category, explanation: movedTerm.explanation },
            ...(movedTerm.stackedCards || [])
        ];
        targetSlot.collectedTerms.push(...allTerms);
        gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
        gameState.comboStreak++;
        gameState.maxCombo = Math.max(gameState.maxCombo, gameState.comboStreak);
        gameState.correctMoves += allTerms.length;

        const comboMult = gameState.comboStreak >= 3 ? 1.5 : 1;
        const hardMult = hardMode ? 1.25 : 1;
        const earnedPts = Math.round(35 * allTerms.length * comboMult * hardMult);
        gameState.score += earnedPts;
        gameState.selectedSource = null;
        gameState.hintHighlight = null;
        gameState.lastSuccessAnim = { type: 'foundation', idx: slotIdx };

        if (typeof window.triggerHaptic === 'function') window.triggerHaptic([10, 28, 10]);
        if (typeof window.trackSkill === 'function') window.trackSkill('Diagnostik', true);
        if (typeof window.applyXpDelta === 'function') {
            window.applyXpDelta(12 * allTerms.length, allTerms.length > 1 ? `Solitaire Stack +${allTerms.length}` : 'Solitaire DDx');
        }

        const wasCompleted = checkFoundationSlotCompletion(slotIdx, targetRect);
        if (!wasCompleted) SoundFX.match(gameState.comboStreak);
        renderView();

        if (fromRect && targetRect) {
            animateCardFlight(buildCardFaceHtml(movedTerm), fromRect, targetRect, targetSlot.accent || '#34d399', 220);
        }
        if (!wasCompleted && targetRect) {
            const cx = targetRect.left + targetRect.width / 2;
            const cy = targetRect.top + targetRect.height / 2;
            FxEngine.burst(cx, cy, targetSlot.accent || '#34d399', false);
            const lbl = allTerms.length > 1
                ? `📚 +${allTerms.length} Stack! +${earnedPts}`
                : `+${earnedPts} Pkt${gameState.comboStreak >= 2 ? ` 🔥${gameState.comboStreak}x` : ''}`;
            FxEngine.floatText(cx, targetRect.top, lbl, '#34d399', false);
            showToast(`✓ <strong>${escapeHtml(movedTerm.term)}</strong> → ${escapeHtml(targetSlot.diseaseName)}: <em>${escapeHtml(movedTerm.explanation || 'Korrekt!')}</em>`, 'positive');
        }

        checkGameOverState();
        return true;
    }

    function attemptMoveToTableauColumn(source, targetColIdx, isFromJokerOrClick = false) {
        if (source.zone === 'tableau' && source.colIdx === targetColIdx) {
            gameState.selectedSource = null;
            renderView();
            return false;
        }
        const card = getPlayableCardFromSource(source);
        if (!card) return false;

        const targetCol = gameState.tableau[targetColIdx];
        const colDom = document.querySelector(`.saj-tableau-col[data-tableau-col="${targetColIdx}"]`);
        const lastCardDom = colDom ? colDom.querySelector('.saj-card-wrap:last-child') : null;
        const targetRect = (lastCardDom || colDom)?.getBoundingClientRect();
        const fromRect = isFromJokerOrClick ? getSourceRect(source) : null;

        if (targetCol.length === 0) {
            saveHistorySnapshot();
            const moved = removeCardFromSource(source);
            targetCol.push(moved);
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            gameState.selectedSource = null;
            gameState.hintHighlight = null;
            gameState.lastSuccessAnim = { type: 'tableau', idx: targetColIdx, uid: moved.uid };
            SoundFX.place();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
            renderView();
            if (fromRect && targetRect) animateCardFlight(buildCardFaceHtml(moved), fromRect, targetRect, '#ffffff', 200);
            checkGameOverState();
            return true;
        }

        const topTarget = targetCol[targetCol.length - 1];

        if (topTarget.isCategoryCard) {
            triggerWrongMoveFeedback(
                source,
                `<strong>Gesperrter Stapel ${getPenaltyHintText()}:</strong> Auf die Krankheitsbild-Karte „${escapeHtml(topTarget.diseaseName)}“ (👑) kann unten <u>nichts</u> gelegt werden! Ziehe sie zuerst nach oben in einen freien Ziel-Slot.`,
                lastCardDom
            );
            return false;
        }

        if (card.isCategoryCard) {
            triggerWrongMoveFeedback(
                source,
                `<strong>Regel-Hinweis ${getPenaltyHintText()}:</strong> Die Krankheitsbild-Karte „${escapeHtml(card.diseaseName)}“ (👑) gehört oben in einen freien Ziel-Slot (oder unten auf eine komplett leere Spalte).`,
                lastCardDom
            );
            return false;
        }

        if (topTarget.diseaseId === card.diseaseId) {
            saveHistorySnapshot();
            const movedTerm = removeCardFromSource(source);
            topTarget.stackedCards = topTarget.stackedCards || [];
            topTarget.stackedCards.push(
                { term: movedTerm.term, category: movedTerm.category, explanation: movedTerm.explanation },
                ...(movedTerm.stackedCards || [])
            );
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            gameState.comboStreak++;
            gameState.maxCombo = Math.max(gameState.maxCombo, gameState.comboStreak);
            gameState.correctMoves++;
            const pts = hardMode ? 40 : 30;
            gameState.score += pts;
            gameState.selectedSource = null;
            gameState.hintHighlight = null;
            gameState.lastSuccessAnim = { type: 'tableau', idx: targetColIdx, uid: topTarget.uid };

            SoundFX.prestack();
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([8, 24, 8]);
            const stackSize = 1 + topTarget.stackedCards.length;
            renderView();

            if (fromRect && targetRect) animateCardFlight(buildCardFaceHtml(movedTerm), fromRect, targetRect, '#34d399', 210);
            if (targetRect) {
                const cx = targetRect.left + targetRect.width / 2;
                const cy = targetRect.top + targetRect.height / 2;
                FxEngine.burst(cx, cy, '#34d399', false);
                FxEngine.floatText(cx, targetRect.top, `📚 ${stackSize}er Stack! +${pts}`, '#34d399', false);
            }
            showToast(`📚 <strong>Pre-Stack (${stackSize} Karten):</strong> „${escapeHtml(movedTerm.term)}“ + „${escapeHtml(topTarget.term)}“ gehören zur selben Entität!`, 'positive');
            checkGameOverState();
            return true;
        }

        triggerWrongMoveFeedback(
            source,
            `<strong>Keine gemeinsame Diagnose ${getPenaltyHintText()}:</strong> „${escapeHtml(card.term)}“ und „${escapeHtml(topTarget.term)}“ gehören zu <u>unterschiedlichen</u> Krankheitsbildern!`,
            lastCardDom,
            {
                term: card.term,
                attemptedDisease: `Stapel mit „${topTarget.term}“ (${topTarget.diseaseName})`,
                correctDisease: card.diseaseName,
                explanation: card.explanation
            }
        );
        return false;
    }

    function attemptSmartAutoMove(source) {
        const card = getPlayableCardFromSource(source);
        if (!card) return false;

        if (card.isCategoryCard) {
            const emptyFIdx = gameState.foundations.findIndex(f => !f);
            if (emptyFIdx !== -1) return attemptMoveToFoundation(source, emptyFIdx, true);
            return false;
        }
        const matchFIdx = gameState.foundations.findIndex(f => f && f.diseaseId === card.diseaseId);
        if (matchFIdx !== -1) return attemptMoveToFoundation(source, matchFIdx, true);

        for (let colIdx = 0; colIdx < TABLEAU_COLS_COUNT; colIdx++) {
            if (source.zone === 'tableau' && source.colIdx === colIdx) continue;
            const col = gameState.tableau[colIdx];
            if (col.length > 0 && !col[col.length - 1].isCategoryCard && col[col.length - 1].diseaseId === card.diseaseId) {
                return attemptMoveToTableauColumn(source, colIdx, true);
            }
        }
        return false;
    }

    function checkGameOverState() {
        if (!activeDeck || gameState.gameEnded) return;
        const totalDiseases = (activeDeck.diseases || []).length;

        if (gameState.completedDiseases.length >= totalDiseases && totalDiseases > 0) {
            gameState.gameEnded = true;
            const moveBonus = gameState.movesLeft * 15;
            gameState.score += moveBonus;
            recordDeckWin(activeDeck.deck_id, gameState.movesLeft, gameState.score);
            SoundFX.victory();
            FxEngine.spawnConfetti();
            setTimeout(() => FxEngine.spawnConfetti(), 450);
            if (typeof window.applyXpDelta === 'function') {
                window.applyXpDelta(gameState.overtimeUsed ? 75 : 150, '🏆 Solitaire Deck gemeistert');
            }
            setTimeout(() => openDebriefingModal(true, moveBonus), 420);
            return;
        }

        if (gameState.movesLeft <= 0) {
            gameState.gameEnded = true;
            SoundFX.error();
            setTimeout(() => openDebriefingModal(false, 0), 260);
        }
    }

    function grantOvertimeMoves() {
        gameState.movesLeft += 10;
        gameState.overtimeUsed = true;
        gameState.gameEnded = false;
        document.getElementById('saj-debrief-modal')?.classList.remove('is-open');
        SoundFX.joker();
        showToast('⚡ <strong>+10 Züge Verlängerung</strong> aktiviert! Schließe das Deck in Ruhe ab.', 'positive');
        renderView();
    }

    // ----------------------------------------------------------------------
    // 11. EXAM DEBRIEFING & FEHLER-RADAR MODAL
    // ----------------------------------------------------------------------
    function openDebriefingModal(isWin, moveBonus) {
        ensureModalsMounted();
        const modal = document.getElementById('saj-debrief-modal');
        const body = document.getElementById('saj-debrief-body');
        if (!modal || !body || !activeDeck) return;

        const totalAttempts = gameState.correctMoves + gameState.wrongMoves;
        const accuracy = totalAttempts > 0 ? Math.round((gameState.correctMoves / totalAttempts) * 100) : 100;
        const solvedCount = gameState.completedDiseases.length;
        const totalDiseases = (activeDeck.diseases || []).length;

        const mistakesHtml = gameState.sessionMistakes.length === 0
            ? `<div style="padding:10px 14px; border-radius:11px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.35); font-size:0.82rem;">✓ <strong>Makellose Differentialdiagnostik!</strong> Keine Verwechslungen in dieser Runde.</div>`
            : `
                <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#f87171; margin-bottom:6px;">
                    🎯 Fehler-Radar (${gameState.sessionMistakes.length} Verwechslungen zum Merken)
                </div>
                <div style="display:flex; flex-direction:column; gap:7px; max-height:24vh; overflow-y:auto;">
                    ${gameState.sessionMistakes.map(m => `
                        <div style="padding:9px 12px; border-radius:10px; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.32); font-size:0.8rem; line-height:1.45;">
                            <div><strong>${escapeHtml(m.term)}</strong> → gehört zu <strong style="color:#34d399;">${escapeHtml(m.correctDisease)}</strong></div>
                            <div style="font-size:0.74rem; opacity:0.82; margin-top:2px;">${escapeHtml(m.explanation || '')}</div>
                        </div>
                    `).join('')}
                </div>
            `;

        const pearlsHtml = (activeDeck.diseases || []).map(d => `
            <div style="padding:9px 12px; border-radius:10px; background:var(--surface-subtle, rgba(15,23,42,0.6)); border:1px solid var(--border-subtle, var(--card-border)); border-left:3.5px solid ${d.color_accent || '#f59e0b'}; font-size:0.8rem;">
                <div style="font-weight:800;">👑 ${escapeHtml(d.name)} <span style="opacity:0.65; font-family:'JetBrains Mono',monospace; font-size:0.72rem;">${escapeHtml(d.icd10 || '')}</span></div>
                <div style="opacity:0.86; margin-top:3px; line-height:1.45;">${escapeHtml(d.clinical_pearl || '')}</div>
            </div>
        `).join('');

        body.innerHTML = `
            <div class="saj-modal-head">
                <div>
                    <div style="font-size:0.7rem; font-weight:900; color:${isWin ? '#10b981' : '#f59e0b'}; letter-spacing:0.08em;">
                        ${isWin ? '🏆 STAATSEXAMENS-RUNDE GEMEISTERT' : '⏳ ZÜGE AUFGEBRAUCHT'}
                    </div>
                    <h3 style="margin:4px 0 0 0; font-size:1.18rem;">${escapeHtml(activeDeck.title)}</h3>
                </div>
                <button type="button" class="saj-modal-close" onclick="document.getElementById('saj-debrief-modal').classList.remove('is-open')">✕</button>
            </div>

            <div class="saj-debrief-kpis">
                <div class="saj-debrief-kpi"><strong>${gameState.score}</strong><span>Punkte${moveBonus ? ` (+${moveBonus})` : ''}</span></div>
                <div class="saj-debrief-kpi"><strong>${accuracy}%</strong><span>DDx-Präzision</span></div>
                <div class="saj-debrief-kpi"><strong>${solvedCount}/${totalDiseases}</strong><span>Entitäten</span></div>
                <div class="saj-debrief-kpi"><strong>🔥 ${gameState.maxCombo}x</strong><span>Max Combo</span></div>
            </div>

            <div style="margin-bottom:14px;">${mistakesHtml}</div>

            <details ${isWin ? 'open' : ''} style="margin-bottom:16px;">
                <summary style="cursor:pointer; font-size:0.78rem; font-weight:800; color:#f59e0b; margin-bottom:8px;">
                    📘 Clinical Pearls dieses Decks (${totalDiseases})
                </summary>
                <div style="display:flex; flex-direction:column; gap:7px; max-height:26vh; overflow-y:auto;">
                    ${pearlsHtml}
                </div>
            </details>

            <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
                ${!isWin ? `<button type="button" class="saj-btn-gold" onclick="SolitaireModule.grantOvertimeMoves()">⚡ +10 Züge Verlängerung</button>` : ''}
                <button type="button" class="saj-btn-emerald" onclick="document.getElementById('saj-debrief-modal').classList.remove('is-open'); SolitaireModule.startNewGame('${escapeJs(activeDeck.deck_id)}')">🔄 Nochmal spielen</button>
                <button type="button" class="action-btn secondary btn-sm" onclick="document.getElementById('saj-debrief-modal').classList.remove('is-open'); SolitaireModule.backToLobby()">← Zur Lobby</button>
            </div>
        `;
        modal.classList.add('is-open');
    }

    // ----------------------------------------------------------------------
    // 12. ZERO-LAG 60/120FPS DRAG (CACHED HIT-BOXES), TOUCH & SHORTCUTS
    // ----------------------------------------------------------------------
    function bindGlobalInteractionOnce() {
        if (!globalPointerBound) {
            globalPointerBound = true;
            window.addEventListener('pointermove', onGlobalPointerMove, { passive: false });
            window.addEventListener('pointerup', onGlobalPointerUp);
            window.addEventListener('pointercancel', onGlobalPointerCancel);
        }
        if (!keyboardBound) {
            keyboardBound = true;
            document.addEventListener('keydown', (e) => {
                const solView = document.getElementById('solitaire-view');
                if (!solView || solView.style.display === 'none' || solView.classList.contains('hidden')) return;
                if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

                if (e.key === 'Escape') {
                    const openModal = document.querySelector('.saj-modal-backdrop.is-open');
                    if (openModal) { openModal.classList.remove('is-open'); return; }
                    if (isFullscreen) { toggleFullscreen(); return; }
                    if (gameState.selectedSource) { gameState.selectedSource = null; renderView(); }
                    return;
                }
                if (currentViewMode !== 'game') return;
                if (document.querySelector('.saj-modal-backdrop.is-open')) return;

                if (e.code === 'Space') { e.preventDefault(); drawFromStock(); }
                else if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey || !e.shiftKey)) { e.preventDefault(); undoLastMove(); }
                else if (e.key.toLowerCase() === 'h') { e.preventDefault(); useHint(); }
                else if (e.key.toLowerCase() === 'j') { e.preventDefault(); useJoker(); }
                else if (e.key.toLowerCase() === 'f') { e.preventDefault(); toggleFullscreen(); }
            });
        }
    }

    function cacheDropZonesForDrag() {
        const zones = [];
        document.querySelectorAll('#saj-upper-row .saj-foundation-slot').forEach(el => {
            const r = el.getBoundingClientRect();
            zones.push({
                zone: 'foundation',
                idx: parseInt(el.dataset.foundationIdx, 10),
                el,
                left: r.left - 10,
                right: r.right + 10,
                top: r.top - 10,
                bottom: r.bottom + 12,
                cx: r.left + r.width / 2,
                cy: r.top + r.height / 2
            });
        });
        document.querySelectorAll('#saj-tableau-row .saj-tableau-col').forEach(el => {
            const idx = parseInt(el.dataset.tableauCol, 10);
            if (dragSession.sourceObj?.zone === 'tableau' && dragSession.sourceObj?.colIdx === idx) return;
            const r = el.getBoundingClientRect();
            zones.push({
                zone: 'tableau',
                idx,
                el,
                left: r.left - 6,
                right: r.right + 6,
                top: r.top - 8,
                bottom: Math.max(r.bottom, r.top + 170) + 18,
                cx: r.left + r.width / 2,
                cy: r.top + r.height / 2
            });
        });
        dragSession.dropZones = zones;
    }

    function startCardPointerDown(e, sourceObj, wrapEl) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (!wrapEl) return;

        e.preventDefault();
        const rect = wrapEl.getBoundingClientRect();

        dragSession.active = true;
        dragSession.hasMoved = false;
        dragSession.pointerId = e.pointerId;
        dragSession.pointerType = e.pointerType || 'mouse';
        dragSession.sourceObj = sourceObj;
        dragSession.originEl = wrapEl;
        dragSession.originRect = rect;
        dragSession.startX = e.clientX;
        dragSession.startY = e.clientY;
        dragSession.offsetX = e.clientX - rect.left;
        dragSession.offsetY = e.clientY - rect.top;
        dragSession.targetX = rect.left;
        dragSession.targetY = rect.top;
        dragSession.currX = rect.left;
        dragSession.currY = rect.top;
        dragSession.velX = 0;
        dragSession.dropZones = [];
        dragSession.hoveredTarget = null;
        dragSession.hoveredEl = null;
    }

    function startDragSpringLoop() {
        if (dragSession.rafId) return;
        const isTouch = dragSession.pointerType === 'touch' || isTouchDevice();
        // Auf Touch 1:1 reaktionsschnell ohne Trägheit (0.86), am Desktop weicher Spring (0.48)
        const lerp = isTouch ? 0.86 : 0.48;
        const maxTilt = isTouch ? 7.5 : 13;

        function loop() {
            if (!dragSession.active || !dragSession.ghostEl) {
                dragSession.rafId = null;
                return;
            }
            const prevX = dragSession.currX;
            dragSession.currX += (dragSession.targetX - dragSession.currX) * lerp;
            dragSession.currY += (dragSession.targetY - dragSession.currY) * lerp;
            dragSession.velX = dragSession.velX * 0.6 + (dragSession.currX - prevX) * 0.4;
            const tilt = Math.max(-maxTilt, Math.min(maxTilt, dragSession.velX * 0.72));

            dragSession.ghostEl.style.transform =
                `translate3d(${dragSession.currX.toFixed(1)}px, ${dragSession.currY.toFixed(1)}px, 0) scale3d(1.05, 1.05, 1) rotate(${tilt.toFixed(2)}deg)`;
            dragSession.rafId = requestAnimationFrame(loop);
        }
        dragSession.rafId = requestAnimationFrame(loop);
    }

    function onGlobalPointerMove(e) {
        if (!dragSession.active || e.pointerId !== dragSession.pointerId) return;
        const dx = e.clientX - dragSession.startX;
        const dy = e.clientY - dragSession.startY;

        if (!dragSession.hasMoved && Math.hypot(dx, dy) > 6) {
            dragSession.hasMoved = true;
            document.body.classList.add('saj-pointer-dragging');
            dragSession.originEl.classList.add('is-dragging-origin');
            cacheDropZonesForDrag();

            const ghost = dragSession.originEl.cloneNode(true);
            ghost.classList.remove('is-dragging-origin', 'is-selected', 'is-hinted', 'saj-anim-deal', 'saj-anim-flip');
            ghost.classList.add('saj-drag-ghost');
            ghost.style.width = `${dragSession.originRect.width}px`;
            ghost.style.transform = `translate3d(${dragSession.currX.toFixed(1)}px, ${dragSession.currY.toFixed(1)}px, 0) scale3d(1.05, 1.05, 1)`;
            document.body.appendChild(ghost);
            dragSession.ghostEl = ghost;
            startDragSpringLoop();
        }

        if (!dragSession.hasMoved) return;
        e.preventDefault();
        dragSession.targetX = e.clientX - dragSession.offsetX;
        dragSession.targetY = e.clientY - dragSession.offsetY;

        // Reine Arithmetik gegen gecachte Boxen (0 Layout-Flushes, 0 elementsFromPoint!)
        updateMagneticDropHover(
            e.clientX,
            e.clientY,
            dragSession.targetX + dragSession.originRect.width / 2,
            dragSession.targetY + dragSession.originRect.height / 2
        );
    }

    function updateMagneticDropHover(px, py, cardCx, cardCy) {
        let best = null;
        let bestDist = Infinity;

        for (let i = 0; i < dragSession.dropZones.length; i++) {
            const z = dragSession.dropZones[i];
            const pointerHit = px >= z.left && px <= z.right && py >= z.top && py <= z.bottom;
            const centerHit = cardCx >= z.left && cardCx <= z.right && cardCy >= z.top && cardCy <= z.bottom;
            if (pointerHit || centerHit) {
                const dist = Math.hypot((pointerHit ? px : cardCx) - z.cx, (pointerHit ? py : cardCy) - z.cy);
                // Foundations leicht bevorzugen, wenn Pointer direkt drüber ist
                const weightedDist = z.zone === 'foundation' ? dist * 0.85 : dist;
                if (weightedDist < bestDist) {
                    bestDist = weightedDist;
                    best = z;
                }
            }
        }

        const nextEl = best ? best.el : null;
        if (nextEl !== dragSession.hoveredEl) {
            if (dragSession.hoveredEl) dragSession.hoveredEl.classList.remove('is-drop-hover');
            if (nextEl) nextEl.classList.add('is-drop-hover');
            dragSession.hoveredEl = nextEl;
        }
        dragSession.hoveredTarget = best ? { zone: best.zone, idx: best.idx } : null;
    }

    function cleanupDragVisuals() {
        document.body.classList.remove('saj-pointer-dragging');
        if (dragSession.rafId) { cancelAnimationFrame(dragSession.rafId); dragSession.rafId = null; }
        if (dragSession.ghostEl) { dragSession.ghostEl.remove(); dragSession.ghostEl = null; }
        if (dragSession.originEl) { dragSession.originEl.classList.remove('is-dragging-origin'); }
        if (dragSession.hoveredEl) { dragSession.hoveredEl.classList.remove('is-drop-hover'); dragSession.hoveredEl = null; }
        dragSession.dropZones = [];
    }

    function onGlobalPointerUp(e) {
        if (!dragSession.active || e.pointerId !== dragSession.pointerId) return;
        const wasDrag = dragSession.hasMoved;
        const source = dragSession.sourceObj;
        const target = dragSession.hoveredTarget;

        cleanupDragVisuals();
        dragSession.active = false;
        dragSession.hasMoved = false;

        if (wasDrag) {
            if (target) {
                if (target.zone === 'foundation') attemptMoveToFoundation(source, target.idx, false);
                else if (target.zone === 'tableau') attemptMoveToTableauColumn(source, target.idx, false);
            }
            return;
        }
        handleCardTap(source);
    }

    function onGlobalPointerCancel() {
        if (!dragSession.active) return;
        cleanupDragVisuals();
        dragSession.active = false;
        dragSession.hasMoved = false;
    }

    function handleCardTap(source) {
        const card = getPlayableCardFromSource(source);
        if (!card) return;
        const now = Date.now();

        if (gameState.selectedSource) {
            const selCard = getPlayableCardFromSource(gameState.selectedSource);
            if (selCard && selCard.uid === card.uid) {
                if (now - dragSession.lastTapTime < 450 && dragSession.lastTapUid === card.uid) {
                    dragSession.lastTapTime = 0;
                    if (attemptSmartAutoMove(source)) return;
                }
                gameState.selectedSource = null;
                renderView();
                return;
            }
            if (source.zone === 'tableau') {
                attemptMoveToTableauColumn(gameState.selectedSource, source.colIdx, true);
                return;
            }
        }

        if (now - dragSession.lastTapTime < 340 && dragSession.lastTapUid === card.uid) {
            dragSession.lastTapTime = 0;
            if (attemptSmartAutoMove(source)) return;
        }

        dragSession.lastTapTime = now;
        dragSession.lastTapUid = card.uid;
        gameState.selectedSource = source;
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
        renderView();
    }

    // ----------------------------------------------------------------------
    // 13. RESPONSIVE CARD METRICS (PERFEKT AUF PC, MAC, IPAD & SMARTPHONE)
    // ----------------------------------------------------------------------
    function updateResponsiveCardMetrics(force = false) {
        const stage = document.getElementById('saj-stage');
        if (!stage) return;

        const rect = stage.getBoundingClientRect();
        if (rect.width < 50 || rect.height < 50) return;

        const key = `${Math.round(rect.width)}x${Math.round(rect.height)}_${mobile3x2Mode ? 1 : 0}`;
        if (!force && key === lastStageMetricsKey) return;
        lastStageMetricsKey = key;

        const availW = Math.max(280, rect.width - 18);
        const availH = Math.max(420, rect.height);
        const isSmallMobile = rect.width <= 520;

        const cols = (mobile3x2Mode && isSmallMobile) ? 3 : 6;
        const gap = rect.width <= 420 ? 4 : rect.width <= 768 ? 6 : 12;

        const widthBasedCardW = Math.floor((availW - gap * (cols - 1)) / cols);
        const playH = availH - (isSmallMobile ? 114 : 132);
        const heightBasedCardW = Math.floor((playH / 3.28) / 1.38);

        let cardW = Math.min(widthBasedCardW, heightBasedCardW, 132);
        if (mobile3x2Mode && isSmallMobile) {
            cardW = Math.min(widthBasedCardW, 118);
        } else {
            cardW = Math.max(46, cardW);
        }

        const cardH = Math.round(cardW * (isSmallMobile ? 1.44 : 1.38));
        const overlapDown = Math.max(11, Math.min(20, Math.round(cardH * 0.135)));
        const overlapUp = Math.max(20, Math.min(30, Math.round(cardH * 0.21)));
        const radius = Math.max(7, Math.min(13, Math.round(cardW * 0.11)));

        stage.style.setProperty('--saj-card-w', `${cardW}px`);
        stage.style.setProperty('--saj-card-h', `${cardH}px`);
        stage.style.setProperty('--saj-gap', `${gap}px`);
        stage.style.setProperty('--saj-overlap-down', `${overlapDown}px`);
        stage.style.setProperty('--saj-overlap-up', `${overlapUp}px`);
        stage.style.setProperty('--saj-radius', `${radius}px`);

        FxEngine.resize(stage);
    }

    function attachStageObserver(stage) {
        if (!stage) return;
        if (stageResizeObserver) stageResizeObserver.disconnect();
        if (typeof ResizeObserver !== 'undefined') {
            stageResizeObserver = new ResizeObserver(() => updateResponsiveCardMetrics(false));
            stageResizeObserver.observe(stage);
        }
        updateResponsiveCardMetrics(true);
    }

    function showToast(htmlText, tone = 'neutral', duration = 3400) {
        const toast = document.getElementById('saj-toast-bar');
        if (!toast) return;
        toast.className = `saj-toast-bar ${tone} is-visible`;
        toast.innerHTML = htmlText;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('is-visible');
        }, duration);
    }

    // ----------------------------------------------------------------------
    // 14. RENDERING: PERSISTENTE BÜHNE & EVENT-DELEGATION
    // ----------------------------------------------------------------------
    function buildCardFaceHtml(card) {
        if (!card.faceUp) {
            return `
                <div class="saj-card is-back">
                    <div class="saj-card-back-pattern">
                        <div class="saj-back-emblem">✦</div>
                    </div>
                </div>
            `;
        }

        if (card.isCategoryCard) {
            return `
                <div class="saj-card is-disease">
                    <div class="saj-card-head">
                        <span class="saj-suit-chip">👑 <span class="saj-suit-lbl">DDx</span></span>
                        <button type="button" class="saj-info-btn" title="Krankheitsbild & zugeordnete Karten" onclick="event.stopPropagation(); SolitaireModule.openCardInfoByUid('${escapeJs(card.uid)}')">i</button>
                    </div>
                    <div class="saj-card-body">
                        <div class="saj-card-disease-crown">👑</div>
                        <div class="saj-card-disease-name">${escapeHtml(card.diseaseName)}</div>
                    </div>
                    <div class="saj-card-foot">
                        <span class="saj-icd-badge">${escapeHtml(card.icd10 || 'DDx')}</span>
                        <span class="saj-icd-badge">${(card.collectedTerms || []).length}/${card.totalRequired}</span>
                    </div>
                </div>
            `;
        }

        const catCfg = CATEGORY_COLORS[card.category] || CATEGORY_COLORS['Klinik'];
        const stacked = card.stackedCards || [];
        const stackTotal = 1 + stacked.length;
        const suitSymbol = hardMode ? '🃏' : catCfg.suit;
        const suitLabel = hardMode ? 'Hard' : catCfg.label;
        const accentColor = hardMode ? '#334155' : catCfg.color;
        const accentBg = hardMode ? 'rgba(51,65,85,0.12)' : catCfg.bg;

        return `
            <div class="saj-card is-term" style="--cat-color:${accentColor}; --cat-bg:${accentBg};">
                <div class="saj-card-head">
                    <span class="saj-suit-chip">${suitSymbol} <span class="saj-suit-lbl">${escapeHtml(suitLabel)}</span></span>
                    <div class="saj-head-right">
                        ${stackTotal > 1 ? `<span class="saj-stack-count-pill">×${stackTotal}</span>` : ''}
                        <button type="button" class="saj-info-btn" title="Spoilerfreie Erklärung" onclick="event.stopPropagation(); SolitaireModule.openCardInfoByUid('${escapeJs(card.uid)}')">i</button>
                    </div>
                </div>
                <div class="saj-card-body">
                    <div class="saj-card-term-text">${escapeHtml(card.term)}</div>
                </div>
                <div class="saj-card-foot">
                    <span class="saj-foot-accent-bar" style="background:${accentColor};"></span>
                    <span class="saj-foot-suit-mirror">${suitSymbol}</span>
                </div>
            </div>
        `;
    }

    function buildPlayableCardWrapHtml(card, sourceZone, colIdx, isPlayable, isCoveredFaceUp, dealIndex = 0) {
        const isSelected = gameState.selectedSource &&
            gameState.selectedSource.zone === sourceZone &&
            (sourceZone === 'waste' || gameState.selectedSource.colIdx === colIdx) &&
            isPlayable;
        const isHinted = gameState.hintHighlight && gameState.hintHighlight.sourceUid === card.uid;
        const isFlipping = newlyFlippedUid === card.uid;
        const isPopped = gameState.lastSuccessAnim && gameState.lastSuccessAnim.type === 'tableau' && gameState.lastSuccessAnim.uid === card.uid;

        const classes = ['saj-card-wrap'];
        if (!card.faceUp) classes.push('is-facedown');
        if (isCoveredFaceUp) classes.push('is-covered-up');
        if (isPlayable && card.faceUp) classes.push('is-playable');
        if (isSelected) classes.push('is-selected');
        if (isHinted) classes.push('is-hinted');
        if (isFlipping) classes.push('saj-anim-flip');
        if (isPopped) classes.push('saj-anim-pop');
        if (isFirstDealRender) classes.push('saj-anim-deal');

        const stacked = card.stackedCards || [];
        const peeksHtml = (card.faceUp && !card.isCategoryCard && stacked.length > 0)
            ? `<div class="saj-peeking-stack">
                ${stacked.slice(0, 3).map(s => {
                    const cfg = CATEGORY_COLORS[s.category] || CATEGORY_COLORS['Klinik'];
                    return `<div class="saj-peek-slice" style="--cat-color:${hardMode ? '#334155' : cfg.color};">
                        <span>${hardMode ? '🃏' : cfg.suit} ${escapeHtml(s.term)}</span>
                    </div>`;
                }).join('')}
               </div>`
            : '';

        return `
            <div class="${classes.join(' ')}"
                 data-card-uid="${escapeHtml(card.uid)}"
                 data-source-zone="${sourceZone}"
                 data-col-idx="${colIdx}"
                 data-playable="${isPlayable && card.faceUp ? 'true' : 'false'}"
                 style="--deal-delay:${dealIndex * 20}ms;">
                ${peeksHtml}
                ${buildCardFaceHtml(card)}
            </div>
        `;
    }

    function ensurePersistentGameStage(container) {
        let stage = container.querySelector('#saj-stage');
        if (stage) return stage;

        container.innerHTML = `
            <div id="saj-stage" class="saj-stage" data-preserve-dark="true">
                <canvas id="saj-fx-canvas" class="saj-fx-canvas"></canvas>
                <div id="saj-toast-bar" class="saj-toast-bar"></div>
                <div id="saj-topbar" class="saj-topbar"></div>
                <div id="saj-board-area" class="saj-board-area">
                    <div id="saj-upper-row" class="saj-upper-row"></div>
                    <div id="saj-completed-ribbon" class="saj-completed-ribbon"></div>
                    <div id="saj-tableau-row" class="saj-tableau-row"></div>
                </div>
                <div id="saj-bottom-dock" class="saj-bottom-dock"></div>
            </div>
        `;

        stage = container.querySelector('#saj-stage');
        const boardArea = stage.querySelector('#saj-board-area');
        // Einmalige Event-Delegation für alle spielbaren Karten (kein Listener-Churn!)
        boardArea.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.saj-info-btn')) return;
            const wrap = e.target.closest('.saj-card-wrap[data-playable="true"]');
            if (!wrap) return;
            const zone = wrap.dataset.sourceZone;
            const colIdx = parseInt(wrap.dataset.colIdx, 10);
            startCardPointerDown(e, { zone, colIdx }, wrap);
        });

        lastStageMetricsKey = '';
        FxEngine.attach(stage);
        attachStageObserver(stage);
        return stage;
    }

    function renderGameBoard(container) {
        container.classList.add('saj-in-game-view');
        const stage = ensurePersistentGameStage(container);

        stage.classList.toggle('is-combo-flow', gameState.comboStreak >= 3);
        stage.classList.toggle('is-fullscreen', isFullscreen);
        stage.classList.toggle('is-mobile-3x2', mobile3x2Mode);

        const totalDiseases = (activeDeck?.diseases || []).length;
        const solvedCount = gameState.completedDiseases.length;
        const movesBounce = lastMovesDisplay !== null && lastMovesDisplay !== gameState.movesLeft;
        lastMovesDisplay = gameState.movesLeft;

        const movesStateClass = gameState.movesLeft <= 5 ? 'is-critical' : gameState.movesLeft <= 10 ? 'is-warning' : '';
        const showAutoFinish = canAutoFinishGame();
        const stockHinted = gameState.hintHighlight?.sourceUid === 'STOCK';

        // 1. Topbar
        const topbarEl = stage.querySelector('#saj-topbar');
        if (topbarEl) {
            topbarEl.innerHTML = `
                <div class="saj-topbar-left">
                    <div class="saj-moves-banner ${movesStateClass} ${movesBounce ? 'is-bounce' : ''}" title="Verbleibende Züge">
                        <span class="saj-moves-num">${gameState.movesLeft}</span>
                        <span class="saj-moves-lbl">Züge</span>
                    </div>
                    <div class="saj-topbar-center">
                        <span class="saj-hud-pill">👑 ${solvedCount}/${totalDiseases}</span>
                        <span class="saj-hud-pill">★ ${gameState.score}</span>
                        ${gameState.comboStreak >= 2 ? `<span class="saj-hud-pill is-combo">🔥 ${gameState.comboStreak}x</span>` : ''}
                        <span class="saj-deck-title-chip" title="${escapeHtml(activeDeck?.title || '')}">${escapeHtml(activeDeck?.title || '')}</span>
                    </div>
                </div>
                <div class="saj-topbar-right">
                    <button type="button" class="saj-top-btn is-json" onclick="SolitaireModule.openJsonImporter()" title="Neues JSON-Kartendeck importieren">＋ <span class="saj-btn-txt">JSON</span></button>
                    <button type="button" class="saj-top-btn ${hardMode ? 'is-active' : ''}" onclick="SolitaireModule.toggleHardMode()" title="Hard-Mode: Kategorie-Icons aus, -1 Zug bei Fehler, +25% Punkte">🎓<span class="saj-btn-txt"> Hard</span></button>
                    <button type="button" class="saj-top-btn" onclick="SolitaireModule.toggleSound()" title="Ton an/aus">${soundEnabled ? '🔊' : '🔇'}</button>
                    ${window.innerWidth <= 540 ? `<button type="button" class="saj-top-btn ${mobile3x2Mode ? 'is-active' : ''}" onclick="SolitaireModule.toggleMobileGridMode()" title="Zwischen 6 Spalten und großem 3×2-Layout wechseln">${mobile3x2Mode ? '6er' : '3×2'}</button>` : ''}
                    <button type="button" class="saj-top-btn" onclick="SolitaireModule.toggleFullscreen()" title="Vollbild (F)">${isFullscreen ? '✕' : '⛶'}</button>
                    <button type="button" class="saj-top-btn" onclick="SolitaireModule.backToLobby()" title="Zurück zur Deck-Lobby">← <span class="saj-btn-txt">Lobby</span></button>
                </div>
            `;
        }

        // 2. Upper Row (Stock + Waste + 4 Foundations)
        const stockHtml = gameState.stock.length > 0
            ? `
                <div class="saj-slot saj-stock-slot ${stockHinted ? 'is-hinted' : ''}" data-saj-stock="true" onclick="SolitaireModule.drawFromStock()" title="Karte ziehen (Leertaste)">
                    <div class="saj-stock-depth">
                        <div class="saj-card is-back">
                            <div class="saj-card-back-pattern"><div class="saj-back-emblem">✦</div></div>
                        </div>
                    </div>
                    <span class="saj-stock-badge">${gameState.stock.length}</span>
                </div>
            `
            : `
                <div class="saj-slot saj-slot-recessed saj-stock-slot ${stockHinted ? 'is-hinted' : ''}" data-saj-stock="true" onclick="SolitaireModule.drawFromStock()" title="Ablagestapel umdrehen">
                    <div class="saj-stock-recycle">
                        ${gameState.waste.length > 0 ? '↻<span>Neu</span>' : '✓<span>Leer</span>'}
                    </div>
                </div>
            `;

        const topWaste = gameState.waste.length > 0 ? gameState.waste[gameState.waste.length - 1] : null;
        const wasteHtml = `
            <div class="saj-slot ${topWaste ? '' : 'saj-slot-recessed'} saj-waste-slot" data-saj-waste="true">
                ${gameState.waste.length > 1 ? '<div class="saj-waste-under-ghost"></div>' : ''}
                ${topWaste ? buildPlayableCardWrapHtml(topWaste, 'waste', -1, true, false, 0) : '<span style="font-size:0.62rem; font-weight:800; color:rgba(209,250,229,0.5);">Ablage</span>'}
            </div>
        `;

        const foundationsHtml = gameState.foundations.map((slot, idx) => {
            const isHinted = gameState.hintHighlight?.targetType === 'foundation' && gameState.hintHighlight?.targetIdx === idx;
            const isPopped = gameState.lastSuccessAnim?.type === 'foundation' && gameState.lastSuccessAnim?.idx === idx;

            if (!slot) {
                return `
                    <div class="saj-slot saj-slot-recessed saj-foundation-slot is-empty ${isHinted ? 'is-hinted' : ''}"
                         data-foundation-idx="${idx}"
                         onclick="SolitaireModule.onFoundationClick(${idx})">
                        <div class="saj-foundation-crown-ghost">👑</div>
                        <div class="saj-foundation-empty-lbl">Diagnose</div>
                    </div>
                `;
            }

            const pct = Math.min(100, Math.round((slot.collectedTerms.length / Math.max(1, slot.totalRequired)) * 100));
            const lastTerm = slot.collectedTerms[slot.collectedTerms.length - 1];
            return `
                <div class="saj-slot saj-foundation-slot is-filled ${isHinted ? 'is-hinted' : ''} ${isPopped ? 'saj-anim-pop' : ''}"
                     data-foundation-idx="${idx}"
                     onclick="SolitaireModule.onFoundationClick(${idx})">
                    <div class="saj-found-top">
                        <span class="saj-found-progress-pill">👑 ${slot.collectedTerms.length}/${slot.totalRequired}</span>
                        <button type="button" class="saj-info-btn" title="Bereits zugeordnete Karten & Erklärungen" onclick="event.stopPropagation(); SolitaireModule.openCardInfoByUid('${escapeJs(slot.uid)}')">i</button>
                    </div>
                    <div class="saj-found-name">${escapeHtml(slot.diseaseName)}</div>
                    <div class="saj-found-bar"><div class="saj-found-bar-fill" style="width:${pct}%;"></div></div>
                    ${lastTerm ? `<div class="saj-found-last-term">✓ ${escapeHtml(lastTerm.term)}</div>` : `<div class="saj-found-last-term" style="opacity:0.65;">Befunde hierher</div>`}
                </div>
            `;
        }).join('');

        const upperRowEl = stage.querySelector('#saj-upper-row');
        if (upperRowEl) upperRowEl.innerHTML = stockHtml + wasteHtml + foundationsHtml;

        // 3. Completed Ribbon
        const ribbonEl = stage.querySelector('#saj-completed-ribbon');
        if (ribbonEl) {
            ribbonEl.innerHTML = gameState.completedDiseases.map(cd => `
                <button type="button" class="saj-completed-chip" onclick="SolitaireModule.openCardInfoByUid('${escapeJs(cd.uid)}')">
                    ✓ 👑 ${escapeHtml(cd.diseaseName)}
                </button>
            `).join('');
        }

        // 4. Tableau Row (6 Spalten)
        let dealCounter = 0;
        const tableauHtml = gameState.tableau.map((col, colIdx) => {
            const isHintTarget = gameState.hintHighlight?.targetType === 'tableau' && gameState.hintHighlight?.targetIdx === colIdx;
            if (col.length === 0) {
                return `
                    <div class="saj-tableau-col ${isHintTarget ? 'is-drop-hover' : ''}"
                         data-tableau-col="${colIdx}"
                         onclick="SolitaireModule.onEmptyTableauClick(${colIdx})">
                        <div class="saj-slot saj-slot-recessed" style="opacity:0.55;">
                            <span style="font-size:0.62rem; font-weight:800; color:rgba(209,250,229,0.55);">Frei</span>
                        </div>
                    </div>
                `;
            }
            return `
                <div class="saj-tableau-col ${isHintTarget ? 'is-drop-hover' : ''}" data-tableau-col="${colIdx}">
                    ${col.map((card, cIdx) => {
                        const isTop = cIdx === col.length - 1;
                        const isCoveredUp = !isTop && card.faceUp;
                        return buildPlayableCardWrapHtml(card, 'tableau', colIdx, isTop, isCoveredUp, dealCounter++);
                    }).join('')}
                </div>
            `;
        }).join('');

        const tableauRowEl = stage.querySelector('#saj-tableau-row');
        if (tableauRowEl) tableauRowEl.innerHTML = tableauHtml;

        // 5. Bottom Dock
        const dockEl = stage.querySelector('#saj-bottom-dock');
        if (dockEl) {
            dockEl.innerHTML = `
                <button type="button" class="saj-3d-btn" onclick="SolitaireModule.useHint()" ${gameState.hintsLeft <= 0 ? 'disabled' : ''} title="Tipp anzeigen (H)">
                    💡 Tipp
                    <span class="saj-btn-badge">${gameState.hintsLeft}</span>
                </button>
                <button type="button" class="saj-3d-btn" onclick="SolitaireModule.undoLastMove()" ${gameState.historyStack.length === 0 ? 'disabled' : ''} title="Letzten Zug rückgängig machen (Z)">
                    ↩️ Zurück
                </button>
                <button type="button" class="saj-3d-btn is-joker" onclick="SolitaireModule.useJoker()" ${gameState.jokersLeft <= 0 ? 'disabled' : ''} title="Joker-Zug automatisch ausspielen (J)">
                    🃏 Joker
                    <span class="saj-btn-badge">${gameState.jokersLeft}</span>
                </button>
                ${showAutoFinish ? `
                    <button type="button" class="saj-3d-btn is-autofinish" onclick="SolitaireModule.triggerAutoFinish()">
                        ✨ Auto-Abschluss
                    </button>
                ` : ''}
            `;
        }

        gameState.lastSuccessAnim = null;
        newlyFlippedUid = null;
    }

    function onFoundationClick(slotIdx) {
        if (gameState.selectedSource) {
            attemptMoveToFoundation(gameState.selectedSource, slotIdx, true);
        } else if (gameState.foundations[slotIdx]) {
            openCardInfoByUid(gameState.foundations[slotIdx].uid);
        }
    }

    function onEmptyTableauClick(colIdx) {
        if (gameState.selectedSource) {
            attemptMoveToTableauColumn(gameState.selectedSource, colIdx, true);
        }
    }

    // --- LOBBY RENDERING ---
    function renderLobby(container) {
        container.classList.remove('saj-in-game-view');
        if (stageResizeObserver) { stageResizeObserver.disconnect(); stageResizeObserver = null; }
        lastStageMetricsKey = '';

        const allDecks = getAllDecks();
        const stats = getDeckStats();
        const q = solSearchQuery.trim().toLowerCase();

        const filteredDecks = q
            ? allDecks.filter(d => {
                const hay = `${d.title} ${d.medical_field} ${d.description} ${(d.diseases || []).map(x => x.name).join(' ')}`.toLowerCase();
                return hay.includes(q);
            })
            : allDecks;

        const superOrder = getSolitaireSuperFolderOrder();
        const subFoldersSet = new Set(getSolitaireCustomSubFolders());
        filteredDecks.forEach(d => subFoldersSet.add(resolveDeckSubFolder(d)));

        const grouped = {};
        superOrder.forEach(s => { grouped[s] = {}; });

        Array.from(subFoldersSet).forEach(sub => {
            const sup = resolveSuperFolderForSolSubFolder(sub);
            if (!grouped[sup]) grouped[sup] = {};
            if (!grouped[sup][sub]) grouped[sup][sub] = [];
        });

        filteredDecks.forEach(d => {
            const sub = resolveDeckSubFolder(d);
            const sup = resolveSuperFolderForSolSubFolder(sub);
            if (!grouped[sup]) grouped[sup] = {};
            if (!grouped[sup][sub]) grouped[sup][sub] = [];
            grouped[sup][sub].push(d);
        });

        const scopeOptions = [
            `<option value="ALL" ${mixerConfig.sourceScope === 'ALL' ? 'selected' : ''}>Alle Decks (${allDecks.length})</option>`,
            `<option value="CUSTOM_ONLY" ${mixerConfig.sourceScope === 'CUSTOM_ONLY' ? 'selected' : ''}>Nur eigene JSON-Decks</option>`,
            ...superOrder.map(s => `<option value="SUPER:${escapeHtml(s)}" ${mixerConfig.sourceScope === 'SUPER:' + s ? 'selected' : ''}>📂 ${escapeHtml(s)}</option>`),
            ...getAllKnownSolitaireSubFolders().map(f => `<option value="FOLDER:${escapeHtml(f)}" ${mixerConfig.sourceScope === 'FOLDER:' + f ? 'selected' : ''}>📁 ${escapeHtml(f)}</option>`)
        ].join('');

        const foldersHtml = Object.entries(grouped).map(([superTitle, subMap]) => {
            const subEntries = Object.entries(subMap).filter(([_k, arr]) => !q || arr.length > 0);
            const totalInSuper = subEntries.reduce((s, [_k, arr]) => s + arr.length, 0);
            if (q && totalInSuper === 0) return '';
            const isSuperOpen = q ? true : (solSuperFolderStates[superTitle] !== false && (totalInSuper > 0 || solSuperFolderStates[superTitle] === true));

            return `
                <div class="saj-super-folder" data-saj-super="${escapeHtml(superTitle)}">
                    <div class="saj-super-header" onclick="SolitaireModule.toggleSuperFolder('${escapeJs(superTitle)}')">
                        <div style="display:flex; align-items:center; gap:8px; font-weight:800; font-size:0.95rem;">
                            <span>${isSuperOpen ? '▼' : '▶'}</span>
                            <span>📂 ${escapeHtml(superTitle)}</span>
                            <span class="saj-deck-pill">${totalInSuper} ${totalInSuper === 1 ? 'Deck' : 'Decks'}</span>
                        </div>
                        <button type="button" class="saj-icon-mini-btn" title="Neuer Unterordner" onclick="event.stopPropagation(); SolitaireModule.createSolitaireSubFolder('${escapeJs(superTitle)}')">＋</button>
                    </div>
                    ${isSuperOpen ? `
                        <div class="saj-super-body">
                            ${subEntries.length === 0 ? `<div style="font-size:0.78rem; opacity:0.65; padding:4px 8px;">Noch keine Decks in diesem Überordner.</div>` : subEntries.map(([subName, decks]) => {
                                const isSubOpen = q ? true : (solSubFolderStates[subName] !== false);
                                return `
                                    <div class="saj-sub-folder" draggable="true" data-saj-sub="${escapeHtml(subName)}">
                                        <div class="saj-sub-header" onclick="SolitaireModule.toggleSubFolder('${escapeJs(subName)}')">
                                            <div style="display:flex; align-items:center; gap:7px; font-weight:700; font-size:0.86rem;">
                                                <span>${isSubOpen ? '▾' : '▸'}</span>
                                                <span>📁 ${escapeHtml(subName)}</span>
                                                <span style="font-size:0.72rem; opacity:0.65; font-family:'JetBrains Mono',monospace;">(${decks.length})</span>
                                            </div>
                                            <div style="display:flex; gap:4px;" onclick="event.stopPropagation()">
                                                <button type="button" class="saj-icon-mini-btn" title="In anderen Überordner verschieben" onclick="SolitaireModule.promptMoveSolitaireFolderToSuper('${escapeJs(subName)}')">⇄</button>
                                                <button type="button" class="saj-icon-mini-btn" title="Umbenennen" onclick="SolitaireModule.renameSolitaireSubFolder('${escapeJs(subName)}')">✏️</button>
                                                ${subName.toLowerCase() !== 'allgemein' ? `<button type="button" class="saj-icon-mini-btn danger" title="Löschen" onclick="SolitaireModule.deleteSolitaireSubFolder('${escapeJs(subName)}', ${decks.length})">🗑️</button>` : ''}
                                            </div>
                                        </div>
                                        ${isSubOpen ? `
                                            <div class="saj-decks-grid">
                                                ${decks.length === 0 ? `<div style="font-size:0.76rem; opacity:0.6; padding:6px;">Ziehe ein Deck hierher oder importiere ein JSON-Deck.</div>` : decks.map(d => {
                                                    const st = stats[d.deck_id];
                                                    const cardCount = (d.diseases || []).reduce((s, x) => s + 1 + (x.cards?.length || 0), 0);
                                                    const isCloud = cloudPublishedDeckIds.has(d.deck_id) || d.is_cloud_published;
                                                    return `
                                                        <div class="saj-deck-card" draggable="true" data-saj-deck="${escapeHtml(d.deck_id)}">
                                                            <div>
                                                                <div class="saj-deck-meta-row" style="margin-bottom:6px;">
                                                                    <span class="saj-deck-pill">👑 ${d.diseases?.length || 0} Entitäten • ${cardCount} Karten</span>
                                                                    ${isCloud ? `<span class="saj-deck-pill is-cloud">☁️ Online</span>` : (d.is_builtin ? `<span class="saj-deck-pill" style="opacity:0.75;">Demo</span>` : '')}
                                                                </div>
                                                                <h4 class="saj-deck-title">${escapeHtml(d.title)}</h4>
                                                                <p class="saj-deck-desc" style="margin-top:4px;">${escapeHtml(d.description || '')}</p>
                                                            </div>
                                                            <div>
                                                                <div class="saj-deck-stats" style="margin-bottom:8px;">
                                                                    <span>${st ? `🏆 ${st.wins}× gelöst • Best: ${st.bestScore}` : 'Noch ungespielt'}</span>
                                                                </div>
                                                                <div class="saj-deck-actions">
                                                                    <button type="button" class="saj-deck-play-btn" onclick="SolitaireModule.startNewGame('${escapeJs(d.deck_id)}')">▶ Spielen</button>
                                                                    <button type="button" class="saj-icon-mini-btn" title="In Ordner verschieben" onclick="SolitaireModule.promptMoveDeckToFolder('${escapeJs(d.deck_id)}')">⇄</button>
                                                                    <button type="button" class="saj-icon-mini-btn" title="Als JSON exportieren" onclick="SolitaireModule.exportDeckAsJsonFile('${escapeJs(d.deck_id)}')">⬇️</button>
                                                                    ${!d.is_builtin ? (isCloud
                                                                        ? `<button type="button" class="saj-icon-mini-btn" title="Aus Cloud entfernen" onclick="SolitaireModule.unpublishDeckFromCloud('${escapeJs(d.deck_id)}')">☁️✕</button>`
                                                                        : `<button type="button" class="saj-icon-mini-btn" title="In Cloud synchronisieren" onclick="SolitaireModule.publishDeckToCloud('${escapeJs(d.deck_id)}', this)">☁️</button>`) : ''}
                                                                    ${!d.is_builtin ? `<button type="button" class="saj-icon-mini-btn danger" title="Deck löschen" onclick="SolitaireModule.deleteCustomDeck('${escapeJs(d.deck_id)}')">🗑️</button>` : ''}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    `;
                                                }).join('')}
                                            </div>
                                        ` : ''}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="saj-lobby">
                <div class="saj-lobby-hero">
                    <div class="saj-lobby-hero-left">
                        <span class="saj-lobby-kicker">👑 MEDCHECK SOLITAIRE ASSOCIATIONS JOURNEY • ULTRA SMOOTH 1:1</span>
                        <h2 class="saj-lobby-title">Spielerische Differentialdiagnostik auf Staatsexamensniveau</h2>
                        <p class="saj-lobby-sub">Lege goldene Krankheitsbild-Karten (👑) oben in die 4 Ziel-Slots, kombiniere zusammengehörige Befunde mit Pre-Stacking und importiere jederzeit neue Vorlesungs-Decks per JSON.</p>
                    </div>
                    <div class="saj-lobby-hero-actions">
                        <button type="button" class="saj-btn-emerald" onclick="SolitaireModule.openJsonImporter()">＋ JSON-Deck einfügen</button>
                        <button type="button" class="saj-btn-gold" onclick="SolitaireModule.startRandomDeckGame()">🎲 Zufälliges Deck</button>
                        <button type="button" class="saj-btn-glass" onclick="SolitaireModule.generateDecksFromExistingCases()">✨ Aus Fällen bauen</button>
                    </div>
                </div>

                <div class="saj-mixer-card">
                    <div>
                        <div style="font-size:0.68rem; font-weight:800; color:#f59e0b; letter-spacing:0.07em; text-transform:uppercase;">🔀 CROSS-DECK KATEGORIEN-MIXER</div>
                        <div style="font-size:0.98rem; font-weight:800; margin-top:2px;">Dynamisches Misch-Deck (35 bis 70 Spielkarten)</div>
                        <div style="font-size:0.76rem; opacity:0.78;">${escapeHtml(MIXER_PRESETS[mixerConfig.difficulty]?.desc || '')}</div>
                    </div>
                    <div class="saj-mixer-controls">
                        <select class="saj-select" onchange="SolitaireModule.setMixerDifficulty(this.value)">
                            ${Object.values(MIXER_PRESETS).map(p => `<option value="${p.id}" ${mixerConfig.difficulty === p.id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('')}
                        </select>
                        <select class="saj-select" onchange="SolitaireModule.setMixerScope(this.value)">${scopeOptions}</select>
                        <button type="button" class="saj-btn-gold" onclick="SolitaireModule.startMixedCategoriesGame()">🔀 Mix starten</button>
                    </div>
                </div>

                <div class="saj-lobby-toolbar">
                    <input type="text" class="saj-search-input" style="min-width:240px; flex:1; max-width:380px;"
                           placeholder="🔍 Decks, Krankheitsbilder oder Fächer suchen..."
                           value="${escapeHtml(solSearchQuery)}"
                           oninput="SolitaireModule.setSearchQuery(this.value)">
                    <div class="saj-toolbar-group">
                        <button type="button" class="ghost-tool-btn" onclick="SolitaireModule.createSolitaireSuperFolder()">+ Überordner</button>
                        <button type="button" class="ghost-tool-btn" onclick="SolitaireModule.createSolitaireSubFolder()">+ Ordner</button>
                        <button type="button" class="ghost-tool-btn" onclick="SolitaireModule.publishAllLocalDecksToCloud(this)">☁️ Alle online stellen</button>
                        <button type="button" class="ghost-tool-btn" onclick="SolitaireModule.copyExtractionPrompt(this)">📋 KI-Prompt kopieren</button>
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:12px;">
                    ${foldersHtml || `<div style="text-align:center; padding:32px; opacity:0.7;">Keine passenden Kartendecks gefunden.</div>`}
                </div>
            </div>
        `;

        container.querySelectorAll('[data-saj-deck]').forEach(card => {
            card.addEventListener('dragstart', (e) => {
                e.stopPropagation();
                draggedSolDeckId = card.dataset.sajDeck;
                draggedSolSubFolder = null;
            });
            card.addEventListener('dragend', () => { draggedSolDeckId = null; });
        });
        container.querySelectorAll('[data-saj-sub]').forEach(subEl => {
            const subName = subEl.dataset.sajSub;
            subEl.addEventListener('dragstart', (e) => {
                if (e.target.closest('[data-saj-deck]')) return;
                draggedSolSubFolder = subName;
                draggedSolDeckId = null;
            });
            subEl.addEventListener('dragover', (e) => {
                if (!draggedSolDeckId) return;
                e.preventDefault();
                subEl.classList.add('drag-over');
            });
            subEl.addEventListener('dragleave', () => subEl.classList.remove('drag-over'));
            subEl.addEventListener('drop', (e) => {
                if (!draggedSolDeckId) return;
                e.preventDefault();
                e.stopPropagation();
                subEl.classList.remove('drag-over');
                const id = draggedSolDeckId;
                draggedSolDeckId = null;
                moveDeckToFolder(id, subName);
            });
        });
        container.querySelectorAll('[data-saj-super]').forEach(supEl => {
            const supName = supEl.dataset.sajSuper;
            supEl.addEventListener('dragover', (e) => {
                if (!draggedSolSubFolder) return;
                e.preventDefault();
                supEl.classList.add('drag-over');
            });
            supEl.addEventListener('dragleave', () => supEl.classList.remove('drag-over'));
            supEl.addEventListener('drop', (e) => {
                if (!draggedSolSubFolder) return;
                e.preventDefault();
                e.stopPropagation();
                supEl.classList.remove('drag-over');
                const sub = draggedSolSubFolder;
                draggedSolSubFolder = null;
                moveSolitaireFolderToSuper(sub, supName);
            });
        });
    }

    // ----------------------------------------------------------------------
    // 15. GLOBALE MODALS (EINMALIG AM BODY MOUNTEN)
    // ----------------------------------------------------------------------
    function ensureModalsMounted() {
        if (!document.getElementById('saj-inspect-modal')) {
            const m = document.createElement('div');
            m.id = 'saj-inspect-modal';
            m.className = 'saj-modal-backdrop';
            m.innerHTML = `<div class="saj-modal-card" id="saj-inspect-body"></div>`;
            m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('is-open'); });
            document.body.appendChild(m);
        }

        if (!document.getElementById('saj-debrief-modal')) {
            const m = document.createElement('div');
            m.id = 'saj-debrief-modal';
            m.className = 'saj-modal-backdrop';
            m.innerHTML = `<div class="saj-modal-card" id="saj-debrief-body"></div>`;
            m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('is-open'); });
            document.body.appendChild(m);
        }

        if (!document.getElementById('saj-import-modal')) {
            const m = document.createElement('div');
            m.id = 'saj-import-modal';
            m.className = 'saj-modal-backdrop';
            m.innerHTML = `
                <div class="saj-modal-card">
                    <div class="saj-modal-head">
                        <div>
                            <div style="font-size:0.68rem; font-weight:900; color:#10b981; letter-spacing:0.08em;">🃏 NEUES KARTENDECK ERSTELLEN</div>
                            <h3 style="margin:4px 0 0 0; font-size:1.1rem;">JSON-Kartendeck importieren</h3>
                        </div>
                        <button type="button" class="saj-modal-close" onclick="SolitaireModule.closeJsonImporter()">✕</button>
                    </div>

                    <div id="saj-json-dropzone" class="saj-dropzone">
                        <div style="font-size:1.4rem; margin-bottom:4px;">📂</div>
                        <div style="font-weight:800; font-size:0.86rem;">.json-Datei(en) hierher ziehen oder klicken</div>
                        <div style="font-size:0.74rem; opacity:0.78; margin-top:2px;">Einzel-Deck mit Live-Vorschau oder mehrere Dateien gleichzeitig</div>
                        <input type="file" id="saj-json-file-input" accept=".json,application/json" multiple style="display:none;">
                    </div>

                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                        <select id="saj-import-folder" class="saj-select" style="flex:1; min-width:190px;"></select>
                        <button type="button" class="ghost-tool-btn" onclick="SolitaireModule.copyExtractionPrompt(this)">📋 KI-Extraktions-Prompt kopieren</button>
                    </div>

                    <textarea id="saj-import-textarea" class="saj-json-textarea"
                              placeholder='Oder JSON-Code direkt hier einfügen: { "deck_id": "...", "title": "...", "diseases": [...] }'
                              oninput="SolitaireModule.previewImportJson()"></textarea>

                    <div id="saj-import-preview" style="display:none;"></div>

                    <div style="display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; margin-top:14px;">
                        <button type="button" class="action-btn secondary btn-sm" onclick="SolitaireModule.closeJsonImporter()">Abbrechen</button>
                        <button type="button" class="action-btn secondary btn-sm" onclick="SolitaireModule.commitImportedJson(false)">💾 Speichern</button>
                        <button type="button" class="saj-btn-emerald" onclick="SolitaireModule.commitImportedJson(true)">▶ Speichern & Spielen</button>
                    </div>
                </div>
            `;
            m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('is-open'); });
            document.body.appendChild(m);

            const dz = document.getElementById('saj-json-dropzone');
            const fi = document.getElementById('saj-json-file-input');
            dz?.addEventListener('click', () => fi?.click());
            fi?.addEventListener('change', (e) => {
                if (e.target.files?.length) handleJsonFileImport(e.target.files);
                fi.value = '';
            });
            dz?.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-dragover'); });
            dz?.addEventListener('dragleave', () => dz.classList.remove('is-dragover'));
            dz?.addEventListener('drop', (e) => {
                e.preventDefault();
                dz.classList.remove('is-dragover');
                if (e.dataTransfer?.files?.length) handleJsonFileImport(e.dataTransfer.files);
            });
        }
    }

    // ----------------------------------------------------------------------
    // 16. HAUPT-RENDERER & UI-TOGGLES
    // ----------------------------------------------------------------------
    function renderView() {
        ensureSajStylesLoaded();
        ensureModalsMounted();
        bindGlobalInteractionOnce();

        const container = document.getElementById('solitaire-view');
        if (!container) return;

        if (currentViewMode === 'game' && activeDeck) {
            renderGameBoard(container);
        } else {
            currentViewMode = 'lobby';
            isFullscreen = false;
            renderLobby(container);
        }
    }

    function backToLobby() {
        currentViewMode = 'lobby';
        isFullscreen = false;
        FxEngine.clear();
        renderView();
    }

    function toggleHardMode() {
        hardMode = !hardMode;
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        renderView();
        showToast(hardMode
            ? '🎓 <strong>Hard-Mode aktiv:</strong> Kategorie-Icons verborgen, Fehlzüge kosten -1 Zug, Treffer geben +25% Punkte!'
            : '🎓 Hard-Mode deaktiviert – Kategorie-Icons wieder sichtbar.', 'neutral');
    }

    function toggleSound() {
        soundEnabled = !soundEnabled;
        localStorage.setItem(STORAGE_SOUND_KEY, String(soundEnabled));
        if (soundEnabled) SoundFX.flip();
        renderView();
    }

    function toggleFullscreen() {
        isFullscreen = !isFullscreen;
        renderView();
        setTimeout(() => updateResponsiveCardMetrics(true), 30);
    }

    function toggleMobileGridMode() {
        mobile3x2Mode = !mobile3x2Mode;
        renderView();
        setTimeout(() => updateResponsiveCardMetrics(true), 30);
    }

    function toggleSuperFolder(title) {
        solSuperFolderStates[title] = solSuperFolderStates[title] === false ? true : false;
        renderView();
    }

    function toggleSubFolder(name) {
        solSubFolderStates[name] = solSubFolderStates[name] === false ? true : false;
        renderView();
    }

    function setMixerDifficulty(val) {
        if (MIXER_PRESETS[val]) { mixerConfig.difficulty = val; renderView(); }
    }

    function setMixerScope(val) {
        mixerConfig.sourceScope = val || 'ALL';
    }

    function setSearchQuery(val) {
        solSearchQuery = String(val || '');
        renderView();
        const input = document.querySelector('.saj-search-input');
        if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
    }

    document.addEventListener('DOMContentLoaded', () => {
        ensureSajStylesLoaded();
        const solView = document.getElementById('solitaire-view');
        if (solView && solView.style.display !== 'none' && !solView.classList.contains('hidden')) {
            syncDecksFromCloud();
        }
    });

    return {
        openView: syncDecksFromCloud,
        syncDecksFromCloud,
        renderView,
        startNewGame,
        startRandomDeckGame,
        startMixedCategoriesGame,
        backToLobby,
        drawFromStock,
        undoLastMove,
        useHint,
        useJoker,
        triggerAutoFinish,
        grantOvertimeMoves,
        toggleHardMode,
        toggleSound,
        toggleFullscreen,
        toggleMobileGridMode,
        onFoundationClick,
        onEmptyTableauClick,
        openCardInfoByUid,
        openJsonImporter,
        closeJsonImporter,
        previewImportJson,
        commitImportedJson,
        copyExtractionPrompt,
        generateDecksFromExistingCases,
        createSolitaireSuperFolder,
        createSolitaireSubFolder,
        renameSolitaireSubFolder,
        deleteSolitaireSubFolder,
        promptMoveSolitaireFolderToSuper,
        promptMoveDeckToFolder,
        publishDeckToCloud,
        publishAllLocalDecksToCloud,
        unpublishDeckFromCloud,
        exportDeckAsJsonFile,
        deleteCustomDeck,
        toggleSuperFolder,
        toggleSubFolder,
        setMixerDifficulty,
        setMixerScope,
        setSearchQuery
    };
})();

window.SolitaireModule = SolitaireModule;
