/* ==========================================================================
   MEDCHECK – SOLITAIRE ASSOCIATIONS JOURNEY V5.2 (ULTRA HD 1:1 EDITION)
   Ersetzt Sektion 25 in style.css (oder als css/solitaire-saj.css einbinden)
   ========================================================================== */

:root {
    --saj-css-loaded: 1;
    --saj-card-w: 112px;
    --saj-card-h: 156px;
    --saj-gap: 12px;
    --saj-overlap-down: 18px;
    --saj-overlap-up: 28px;
    --saj-radius: 12px;
    --saj-felt-top: #1c9860;
    --saj-felt-mid: #137c4c;
    --saj-felt-deep: #0b5634;
    --saj-felt-edge: #073d24;
    --saj-royal-1: #2563eb;
    --saj-royal-2: #1d4ed8;
    --saj-royal-3: #1e3a8a;
    --saj-gold-1: #fde68a;
    --saj-gold-2: #f59e0b;
    --saj-gold-3: #b45309;
    --saj-spring: cubic-bezier(0.22, 1.28, 0.36, 1);
    --saj-ease: cubic-bezier(0.16, 1, 0.3, 1);
}

/* Container-Reset innerhalb von MediChecker #solitaire-view */
#solitaire-view {
    position: relative;
    width: 100%;
    max-width: 100%;
    min-width: 0;
}

#solitaire-view.saj-in-game-view {
    padding: 0 !important;
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
}

/* ==========================================================================
   01. LOBBY (THEMENKOMPATIBEL MIT MEDCHECK MIDNIGHT / DAYLIGHT / SCRUBS / NEURO / TROPICAL)
   ========================================================================== */
.saj-lobby {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    color: var(--text-main, #f8fafc);
    user-select: none;
    -webkit-user-select: none;
}

.saj-lobby-hero {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    padding: 20px 24px;
    background:
        radial-gradient(circle at 88% 22%, rgba(250, 204, 21, 0.22) 0%, transparent 42%),
        radial-gradient(circle at 12% 88%, rgba(52, 211, 153, 0.22) 0%, transparent 45%),
        linear-gradient(135deg, #0b5a36 0%, #117a4b 48%, #0a492c 100%);
    border: 1px solid rgba(110, 231, 183, 0.32);
    box-shadow: 0 14px 36px -10px rgba(6, 78, 59, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.16);
    color: #ffffff;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
}

.saj-lobby-hero-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 240px;
    flex: 1;
}

.saj-lobby-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.68rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #fde68a;
}

.saj-lobby-title {
    margin: 0;
    font-size: clamp(1.2rem, 2vw, 1.55rem);
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #ffffff;
}

.saj-lobby-sub {
    margin: 0;
    font-size: 0.83rem;
    color: rgba(236, 253, 245, 0.86);
    line-height: 1.45;
    max-width: 62ch;
}

.saj-lobby-hero-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.saj-btn-emerald {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 9px 16px;
    border-radius: 12px;
    font-weight: 800;
    font-size: 0.82rem;
    font-family: inherit;
    cursor: pointer;
    border: 1px solid rgba(255, 255, 255, 0.25);
    color: #ffffff;
    background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
    box-shadow: 0 4px 0 #0369a1, 0 8px 18px rgba(2, 132, 199, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.4);
    transition: transform 0.16s var(--saj-spring), box-shadow 0.16s ease, filter 0.16s ease;
}
.saj-btn-emerald:hover {
    transform: translateY(-2px);
    filter: brightness(1.06);
}
.saj-btn-emerald:active {
    transform: translateY(2px);
    box-shadow: 0 1px 0 #0369a1, 0 2px 6px rgba(2, 132, 199, 0.3);
}

.saj-btn-gold {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 9px 16px;
    border-radius: 12px;
    font-weight: 800;
    font-size: 0.82rem;
    font-family: inherit;
    cursor: pointer;
    border: 1px solid rgba(254, 243, 199, 0.65);
    color: #451a03;
    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);
    box-shadow: 0 4px 0 #b45309, 0 8px 18px rgba(245, 158, 11, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.6);
    transition: transform 0.16s var(--saj-spring), box-shadow 0.16s ease;
}
.saj-btn-gold:hover { transform: translateY(-2px); }
.saj-btn-gold:active { transform: translateY(2px); box-shadow: 0 1px 0 #b45309; }

.saj-btn-glass {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 13px;
    border-radius: 10px;
    font-weight: 700;
    font-size: 0.78rem;
    font-family: inherit;
    cursor: pointer;
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.28);
    color: #ffffff;
    backdrop-filter: blur(8px);
    transition: background 0.16s ease, transform 0.16s ease;
}
.saj-btn-glass:hover {
    background: rgba(255, 255, 255, 0.24);
    transform: translateY(-1px);
}

/* Mixer-Launchpad */
.saj-mixer-card {
    background: var(--surface-card, rgba(15, 23, 42, 0.85));
    border: 1px solid var(--border-subtle, var(--card-border));
    border-left: 4px solid #f59e0b;
    border-radius: 16px;
    padding: 16px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
    box-shadow: var(--elevation-card-shadow, var(--shadow-sm));
}

.saj-mixer-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.saj-select,
.saj-search-input {
    background: var(--surface-subtle, rgba(15, 23, 42, 0.7));
    border: 1px solid var(--border-subtle, var(--card-border));
    color: var(--text-strong, var(--text-main));
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 0.8rem;
    font-weight: 600;
    font-family: inherit;
    outline: none;
}
.saj-select:focus,
.saj-search-input:focus {
    border-color: var(--accent-blue, #38bdf8);
}

/* Lobby Toolbar */
.saj-lobby-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
}

.saj-toolbar-group {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

/* Ordner- & Deck-Karten in der Lobby */
.saj-super-folder {
    background: var(--surface-card, rgba(15, 23, 42, 0.72));
    border: 1px solid var(--border-subtle, var(--card-border));
    border-radius: 15px;
    overflow: hidden;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.saj-super-folder.drag-over {
    border-color: #38bdf8 !important;
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.35);
}

.saj-super-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 13px 16px;
    cursor: pointer;
    gap: 10px;
    background: rgba(148, 163, 184, 0.04);
}
.saj-super-header:hover { background: rgba(56, 189, 248, 0.07); }

.saj-super-body {
    padding: 10px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.12));
}

.saj-sub-folder {
    background: var(--surface-subtle, rgba(10, 15, 29, 0.45));
    border: 1px solid var(--border-subtle, var(--card-border));
    border-radius: 12px;
    overflow: hidden;
    transition: border-color 0.18s ease, background 0.18s ease;
}
.saj-sub-folder.drag-over {
    border-color: #10b981 !important;
    background: rgba(16, 185, 129, 0.08) !important;
}

.saj-sub-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    cursor: pointer;
    gap: 8px;
}

.saj-decks-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 12px;
    padding: 10px 12px 12px;
}

.saj-deck-card {
    background: var(--surface-card, rgba(15, 23, 42, 0.9));
    border: 1px solid var(--border-subtle, var(--card-border));
    border-radius: 13px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    transition: transform 0.2s var(--saj-spring), border-color 0.18s ease, box-shadow 0.2s ease;
}
.saj-deck-card:hover {
    transform: translateY(-2px);
    border-color: #10b981;
    box-shadow: 0 10px 24px -8px rgba(16, 185, 129, 0.24);
}
.saj-deck-meta-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}
.saj-deck-pill {
    font-size: 0.67rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.14);
    color: #10b981;
    border: 1px solid rgba(16, 185, 129, 0.3);
}
.saj-deck-pill.is-cloud {
    background: rgba(56, 189, 248, 0.14);
    color: #38bdf8;
    border-color: rgba(56, 189, 248, 0.35);
}
.saj-deck-title {
    margin: 0;
    font-size: 0.94rem;
    font-weight: 800;
    line-height: 1.35;
    color: var(--text-strong, var(--text-main));
}
.saj-deck-desc {
    margin: 0;
    font-size: 0.77rem;
    line-height: 1.45;
    color: var(--text-muted, #94a3b8);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
.saj-deck-stats {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.72rem;
    font-family: 'JetBrains Mono', monospace;
    color: var(--text-dim, #64748b);
}
.saj-deck-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.12));
}
.saj-deck-play-btn {
    flex: 1;
    padding: 8px 12px;
    border-radius: 10px;
    border: none;
    cursor: pointer;
    font-weight: 800;
    font-size: 0.79rem;
    font-family: inherit;
    color: #ffffff;
    background: linear-gradient(180deg, #16a34a 0%, #15803d 100%);
    box-shadow: 0 3px 0 #14532d, inset 0 1px 0 rgba(255, 255, 255, 0.35);
    transition: transform 0.15s var(--saj-spring), filter 0.15s ease;
}
.saj-deck-play-btn:hover { transform: translateY(-1px); filter: brightness(1.07); }
.saj-deck-play-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #14532d; }

.saj-icon-mini-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid var(--border-subtle, var(--card-border));
    background: var(--surface-subtle, rgba(15, 23, 42, 0.6));
    color: var(--text-muted, #94a3b8);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.78rem;
    transition: all 0.15s ease;
}
.saj-icon-mini-btn:hover {
    border-color: #38bdf8;
    color: var(--text-strong, #f8fafc);
    transform: translateY(-1px);
}
.saj-icon-mini-btn.danger:hover {
    border-color: #ef4444;
    color: #ef4444;
    background: rgba(239, 68, 68, 0.12);
}

/* ==========================================================================
   02. 1:1 SOLITAIRE ASSOCIATIONS JOURNEY – ULTRA HD EMERALD FELT STAGE
   ========================================================================== */
.saj-stage {
    position: relative;
    width: 100%;
    height: calc(100dvh - 88px);
    min-height: 540px;
    border-radius: 20px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background:
        radial-gradient(ellipse 85% 75% at 50% 34%, var(--saj-felt-top) 0%, var(--saj-felt-mid) 46%, var(--saj-felt-deep) 82%, var(--saj-felt-edge) 100%) !important;
    border: 3px solid #093b23;
    box-shadow:
        0 20px 50px rgba(0, 0, 0, 0.45),
        inset 0 0 80px rgba(0, 0, 0, 0.28),
        inset 0 1px 0 rgba(255, 255, 255, 0.18);
    color: #ffffff !important;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
    isolation: isolate;
}

/* Subtile Vektor-Filz-Mikrotextur (Retina-scharf) */
.saj-stage::before {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
    opacity: 0.085;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.9'/%3E%3C/svg%3E");
    mix-blend-mode: overlay;
}

/* Combo-Flow Gold-Aura ab 3er Streak */
.saj-stage.is-combo-flow {
    box-shadow:
        0 20px 50px rgba(0, 0, 0, 0.48),
        inset 0 0 60px rgba(250, 204, 21, 0.22),
        inset 0 0 0 2px rgba(253, 224, 71, 0.45);
}

/* Fullscreen / Immersive Modus in MediChecker */
.saj-stage.is-fullscreen {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100dvh !important;
    min-height: 100dvh !important;
    border-radius: 0 !important;
    border: none !important;
    z-index: 9500 !important;
}

/* Retina Canvas FX Overlay */
.saj-fx-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 80;
}

/* ==========================================================================
   03. TOP HUD & 1:1 HÄNGENDES HELLGRÜNES MOVES-BANNER
   ========================================================================== */
.saj-topbar {
    position: relative;
    z-index: 25;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 0 14px 4px 14px;
    flex-shrink: 0;
}

.saj-topbar-left {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
}

/* Das originale hängende hellgrüne Moves-Banner (Ribbon/Pennant) */
.saj-moves-banner {
    position: relative;
    min-width: 68px;
    padding: 6px 14px 12px 14px;
    background: linear-gradient(180deg, #9ef074 0%, #65d64a 52%, #42b830 100%);
    border: 2px solid #d9fca9;
    border-top: none;
    border-radius: 0 0 18px 18px;
    box-shadow:
        0 6px 0 #267c19,
        0 10px 20px rgba(0, 0, 0, 0.34),
        inset 0 -3px 6px rgba(255, 255, 255, 0.32);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    line-height: 1;
    transform-origin: top center;
    transition: transform 0.25s var(--saj-spring), background 0.25s ease;
}

.saj-moves-banner.is-bounce {
    animation: sajBannerBounce 0.38s var(--saj-spring);
}
@keyframes sajBannerBounce {
    0%   { transform: scaleY(1); }
    35%  { transform: scaleY(1.12) scaleX(0.96); }
    70%  { transform: scaleY(0.95) scaleX(1.03); }
    100% { transform: scaleY(1); }
}

.saj-moves-banner.is-warning {
    background: linear-gradient(180deg, #fde047 0%, #f59e0b 100%);
    border-color: #fef9c3;
    box-shadow: 0 6px 0 #b45309, 0 10px 20px rgba(0, 0, 0, 0.36);
}
.saj-moves-banner.is-critical {
    background: linear-gradient(180deg, #fca5a5 0%, #ef4444 100%);
    border-color: #fee2e2;
    box-shadow: 0 6px 0 #991b1b, 0 10px 20px rgba(239, 68, 68, 0.45);
    animation: sajPulseCrit 0.9s ease-in-out infinite alternate;
}
@keyframes sajPulseCrit {
    from { transform: scale(1); }
    to   { transform: scale(1.05); }
}

.saj-moves-num {
    font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
    font-size: clamp(1.2rem, 2.2vw, 1.55rem);
    font-weight: 900;
    color: #ffffff;
    text-shadow: 0 2px 0 rgba(16, 70, 12, 0.55);
    font-variant-numeric: tabular-nums;
}

.saj-moves-lbl {
    font-size: 0.58rem;
    font-weight: 900;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #0d4b12;
    margin-top: 2px;
}
.saj-moves-banner.is-critical .saj-moves-lbl { color: #fef2f2; }

/* Mittlere Status-Pills */
.saj-topbar-center {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding-top: 9px;
    flex-wrap: wrap;
    min-width: 0;
}

.saj-hud-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 11px;
    border-radius: 999px;
    background: rgba(6, 46, 27, 0.62);
    border: 1.5px solid rgba(167, 243, 208, 0.28);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
    font-size: 0.75rem;
    font-weight: 800;
    color: #ecfdf5;
    white-space: nowrap;
}

.saj-hud-pill.is-combo {
    background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
    border-color: #fef08a;
    color: #ffffff;
    box-shadow: 0 0 16px rgba(251, 191, 36, 0.55);
    animation: sajPopIn 0.3s var(--saj-spring);
}

.saj-deck-title-chip {
    font-size: 0.74rem;
    font-weight: 700;
    color: rgba(236, 253, 245, 0.9);
    max-width: 240px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Rechte kompakte Steuertasten */
.saj-topbar-right {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-top: 8px;
    flex-shrink: 0;
}

.saj-top-btn {
    height: 32px;
    padding: 0 10px;
    border-radius: 10px;
    background: rgba(7, 50, 29, 0.68);
    border: 1.5px solid rgba(167, 243, 208, 0.28);
    color: #ecfdf5;
    font-size: 0.74rem;
    font-weight: 800;
    font-family: inherit;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    transition: transform 0.15s var(--saj-spring), background 0.15s ease, border-color 0.15s ease;
    white-space: nowrap;
}
.saj-top-btn:hover {
    background: rgba(16, 85, 50, 0.9);
    border-color: rgba(167, 243, 208, 0.65);
    transform: translateY(-1px);
}
.saj-top-btn.is-active {
    background: linear-gradient(180deg, #f59e0b 0%, #d97706 100%);
    border-color: #fef08a;
    color: #ffffff;
}
.saj-top-btn.is-json {
    background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
    border-color: #bae6fd;
    color: #ffffff;
    box-shadow: 0 2px 0 #0369a1;
}

/* Floating Toast innerhalb des Spieltischs */
.saj-toast-bar {
    position: absolute;
    top: 52px;
    left: 50%;
    transform: translateX(-50%) translateY(-8px);
    z-index: 65;
    max-width: min(92%, 620px);
    padding: 8px 16px;
    border-radius: 14px;
    font-size: 0.78rem;
    font-weight: 700;
    line-height: 1.38;
    text-align: center;
    opacity: 0;
    pointer-events: none;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    transition: opacity 0.22s ease, transform 0.26s var(--saj-spring);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
}
.saj-toast-bar.is-visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
    pointer-events: auto;
}
.saj-toast-bar.positive {
    background: rgba(6, 78, 59, 0.94);
    border: 1.5px solid #34d399;
    color: #ecfdf5;
}
.saj-toast-bar.error {
    background: rgba(127, 29, 29, 0.95);
    border: 1.5px solid #f87171;
    color: #fef2f2;
}
.saj-toast-bar.neutral {
    background: rgba(15, 23, 42, 0.94);
    border: 1.5px solid #38bdf8;
    color: #e0f2fe;
}

/* ==========================================================================
   04. SPIELFELD-BRETT (OBERE 6 SLOTS + UNTERE 6 TREPPEN-SPALTEN)
   ========================================================================== */
.saj-board-area {
    position: relative;
    z-index: 10;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding: 6px 10px 4px 10px;
    gap: 10px;
    overflow: hidden;
}

.saj-upper-row {
    display: grid;
    grid-template-columns: repeat(6, var(--saj-card-w));
    gap: var(--saj-gap);
    justify-content: center;
    align-items: start;
    flex-shrink: 0;
}

.saj-tableau-row {
    display: grid;
    grid-template-columns: repeat(6, var(--saj-card-w));
    gap: var(--saj-gap);
    justify-content: center;
    align-items: start;
    flex: 1;
    min-height: 0;
}

/* Kompakter Mobile-3x2-Modus optional umschaltbar */
.saj-stage.is-mobile-3x2 .saj-board-area {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
}
.saj-stage.is-mobile-3x2 .saj-upper-row,
.saj-stage.is-mobile-3x2 .saj-tableau-row {
    grid-template-columns: repeat(3, var(--saj-card-w));
}

/* Gelöste Krankheitsbilder Ribbon */
.saj-completed-ribbon {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex-wrap: wrap;
    max-width: 100%;
    padding: 0 8px;
    flex-shrink: 0;
}
.saj-completed-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border-radius: 999px;
    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);
    border: 1.5px solid #fffbeb;
    color: #451a03;
    font-size: 0.67rem;
    font-weight: 900;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
    transition: transform 0.16s var(--saj-spring);
}
.saj-completed-chip:hover { transform: scale(1.06); }

/* ==========================================================================
   05. SLOTS (STOCK, WASTE, 4 FOUNDATIONS, EMPTY TABLEAU)
   ========================================================================== */
.saj-slot {
    width: var(--saj-card-w);
    height: var(--saj-card-h);
    border-radius: var(--saj-radius);
    position: relative;
    box-sizing: border-box;
    flex-shrink: 0;
}

.saj-slot-recessed {
    background: rgba(5, 42, 24, 0.42);
    border: 2px solid rgba(167, 243, 208, 0.22);
    box-shadow: inset 0 3px 10px rgba(0, 0, 0, 0.32);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    transition: transform 0.18s var(--saj-spring), border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
}

/* Stock-Slot */
.saj-stock-slot {
    cursor: pointer;
    touch-action: none;
}
.saj-stock-slot:hover { transform: translateY(-2px); }
.saj-stock-slot:active { transform: scale(0.97); }

/* 3D Deck-Dicke unter dem Nachziehstapel */
.saj-stock-depth {
    width: 100%;
    height: 100%;
    border-radius: var(--saj-radius);
    box-shadow:
        0 3px 0 #d6e2f5,
        0 5px 0 #1d4ed8,
        0 7px 0 #cbd5e1,
        0 10px 22px rgba(0, 0, 0, 0.38);
}

.saj-stock-badge {
    position: absolute;
    bottom: 6px;
    right: 6px;
    min-width: 24px;
    height: 22px;
    padding: 0 6px;
    border-radius: 999px;
    background: linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%);
    color: #1e3a8a;
    border: 1.5px solid #93c5fd;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
    z-index: 5;
}

.saj-stock-recycle {
    font-size: 1.6rem;
    color: rgba(236, 253, 245, 0.85);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
}
.saj-stock-recycle span {
    font-size: 0.6rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: rgba(209, 250, 229, 0.78);
}

/* Waste-Slot */
.saj-waste-slot {
    position: relative;
}
.saj-waste-under-ghost {
    position: absolute;
    inset: 0;
    border-radius: var(--saj-radius);
    background: #f1f5f9;
    border: 1.5px solid #cbd5e1;
    transform: translate(-3px, 2px);
    opacity: 0.65;
    pointer-events: none;
}

/* 4 Foundation-Slots oben */
.saj-foundation-slot {
    cursor: pointer;
    touch-action: none;
}
.saj-foundation-slot.is-empty {
    background: radial-gradient(circle at 50% 45%, rgba(253, 224, 71, 0.09) 0%, rgba(5, 42, 24, 0.48) 100%);
    border: 2px dashed rgba(253, 224, 71, 0.45);
    gap: 4px;
    padding: 6px;
}
.saj-foundation-slot.is-empty:hover {
    border-color: #fde047;
    background: rgba(253, 224, 71, 0.16);
    transform: translateY(-2px);
}
.saj-foundation-crown-ghost {
    font-size: clamp(1.15rem, 2.2vw, 1.6rem);
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
    opacity: 0.82;
}
.saj-foundation-empty-lbl {
    font-size: clamp(0.5rem, 0.85vw, 0.62rem);
    font-weight: 800;
    color: rgba(254, 249, 195, 0.78);
    line-height: 1.2;
}

/* Aktiver Foundation-Stapel (1:1 goldene Spielkarte oben) */
.saj-foundation-slot.is-filled {
    background: linear-gradient(170deg, #fffdf5 0%, #fef3c7 100%);
    border: 2.5px solid #f59e0b;
    padding: 6px 6px 5px 6px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
    box-shadow:
        0 3px 0 #d97706,
        0 6px 0 rgba(180, 83, 9, 0.55),
        0 10px 22px rgba(0, 0, 0, 0.36),
        inset 0 1px 0 #ffffff;
    overflow: hidden;
}
.saj-foundation-slot.is-filled::after {
    content: "";
    position: absolute;
    inset: 3px;
    border-radius: calc(var(--saj-radius) - 4px);
    border: 1px solid rgba(245, 158, 11, 0.35);
    pointer-events: none;
}

.saj-found-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 3px;
    width: 100%;
    z-index: 2;
}
.saj-found-progress-pill {
    font-family: 'JetBrains Mono', monospace;
    font-size: clamp(0.52rem, 0.8vw, 0.64rem);
    font-weight: 900;
    padding: 1px 6px;
    border-radius: 999px;
    background: #fef08a;
    color: #92400e;
    border: 1px solid #f59e0b;
}
.saj-found-name {
    font-size: clamp(0.56rem, 0.92vw, 0.76rem);
    font-weight: 900;
    color: #1e293b;
    line-height: 1.18;
    margin: auto 0;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    z-index: 2;
    word-break: break-word;
    hyphens: auto;
}
.saj-found-bar {
    width: 100%;
    height: 5px;
    border-radius: 999px;
    background: rgba(180, 83, 9, 0.16);
    overflow: hidden;
    z-index: 2;
}
.saj-found-bar-fill {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, #10b981, #34d399);
    transition: width 0.35s var(--saj-spring);
}
.saj-found-last-term {
    font-size: clamp(0.48rem, 0.72vw, 0.59rem);
    font-weight: 700;
    color: #475569;
    background: rgba(255, 255, 255, 0.85);
    border: 1px solid rgba(203, 213, 225, 0.9);
    border-radius: 6px;
    padding: 2px 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    z-index: 2;
}

/* ==========================================================================
   06. 1:1 SPIELKARTEN (ARGYLE-RÜCKSEITE, PORZELLAN-WEISS & GOLD-KRONE)
   ========================================================================== */
.saj-tableau-col {
    width: var(--saj-card-w);
    min-height: var(--saj-card-h);
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    border-radius: var(--saj-radius);
    transition: background 0.16s ease, box-shadow 0.16s ease;
}

.saj-card-wrap {
    width: var(--saj-card-w);
    position: relative;
    flex-shrink: 0;
    transition: transform 0.2s var(--saj-spring);
}

/* Verdeckte Karte im Treppen-Tableau */
.saj-card-wrap.is-facedown {
    height: var(--saj-overlap-down);
    overflow: visible;
    z-index: 1;
}
.saj-card-wrap.is-facedown .saj-card {
    height: var(--saj-card-h);
}

/* Offene bedeckte Karte */
.saj-card-wrap.is-covered-up {
    height: var(--saj-overlap-up);
    overflow: visible;
}

/* Die eigentliche 5:7 Hochkant-Spielkarte */
.saj-card {
    width: var(--saj-card-w);
    height: var(--saj-card-h);
    border-radius: var(--saj-radius);
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    transform-style: preserve-3d;
    backface-visibility: hidden;
}

/* 1:1 KÖNIGSBLAUER ARGYLE-KARTENRÜCKEN (Vektor-SVG, Retina-perfekt!) */
.saj-card.is-back {
    background: #ffffff;
    padding: 4px;
    border: 1.5px solid #e2e8f0;
    box-shadow: 0 3px 0 #cbd5e1, 0 6px 14px rgba(0, 0, 0, 0.3);
}

.saj-card-back-pattern {
    width: 100%;
    height: 100%;
    border-radius: calc(var(--saj-radius) - 4px);
    border: 1.5px solid #93c5fd;
    background-color: #1d4ed8;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%231d4ed8'/%3E%3Cpath d='M12 0L24 12L12 24L0 12Z' fill='%232563eb'/%3E%3Cpath d='M12 3L21 12L12 21L3 12Z' fill='none' stroke='%2360a5fa' stroke-opacity='0.45' stroke-width='0.9'/%3E%3Cpath d='M0 0L24 24M24 0L0 24' stroke='%2393c5fd' stroke-opacity='0.22' stroke-width='0.7'/%3E%3Ccircle cx='12' cy='12' r='1.7' fill='%23dbeafe' fill-opacity='0.7'/%3E%3C/svg%3E");
    background-size: 20px 20px;
    box-shadow: inset 0 0 18px rgba(15, 23, 42, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
}

.saj-back-emblem {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.25), rgba(30, 58, 138, 0.72));
    border: 1.5px solid rgba(191, 219, 254, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.85rem;
    color: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

/* 1:1 PORZELLAN-WEISSE BEGRIFFS-KARTE */
.saj-card.is-term {
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 78%, #eef2f6 100%);
    border: 1.5px solid #e2e8f0;
    border-top: 3.5px solid var(--cat-color, #2563eb);
    padding: 6px 6px 5px 6px;
    color: #0f172a;
    box-shadow:
        0 3px 0 #cbd5e1,
        0 7px 16px rgba(0, 0, 0, 0.28),
        inset 0 1px 0 #ffffff;
}

/* 1:1 GOLD-UMRANDETE KRANKHEITSBILD-KARTE (👑) */
.saj-card.is-disease {
    background: linear-gradient(168deg, #fffef7 0%, #fef3c7 62%, #fde68a 100%);
    border: 2.5px solid #f59e0b;
    padding: 6px 6px 5px 6px;
    color: #451a03;
    box-shadow:
        0 3px 0 #b45309,
        0 8px 20px rgba(0, 0, 0, 0.34),
        0 0 14px rgba(251, 191, 36, 0.28),
        inset 0 1px 0 #ffffff;
}

/* Metallischer Lichtglanz-Sweep über Goldkarten */
.saj-card.is-disease::after {
    content: "";
    position: absolute;
    top: -20%;
    left: -130%;
    width: 60%;
    height: 140%;
    background: linear-gradient(110deg, transparent 20%, rgba(255, 255, 255, 0.72) 50%, transparent 80%);
    transform: skewX(-18deg);
    animation: sajGoldSheen 5.2s ease-in-out infinite;
    pointer-events: none;
}
@keyframes sajGoldSheen {
    0%, 72% { left: -130%; }
    100%    { left: 165%; }
}

/* Karten-Kopfzeile */
.saj-card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 3px;
    width: 100%;
    z-index: 3;
}

.saj-suit-chip {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 1px 5px;
    border-radius: 6px;
    font-size: clamp(0.46rem, 0.74vw, 0.58rem);
    font-weight: 800;
    background: var(--cat-bg, rgba(37, 99, 235, 0.12));
    color: var(--cat-color, #1d4ed8);
    max-width: calc(100% - 22px);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.saj-card.is-disease .saj-suit-chip {
    background: rgba(245, 158, 11, 0.22);
    color: #92400e;
}

.saj-head-right {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
}

.saj-stack-count-pill {
    font-family: 'JetBrains Mono', monospace;
    font-size: clamp(0.46rem, 0.7vw, 0.56rem);
    font-weight: 900;
    padding: 1px 4px;
    border-radius: 999px;
    background: #10b981;
    color: #ffffff;
}

/* Spoilerfreier ⓘ Button oben rechts */
.saj-info-btn {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 1.5px solid rgba(37, 99, 235, 0.32);
    background: rgba(239, 246, 255, 0.92);
    color: #1d4ed8;
    font-size: 0.62rem;
    font-weight: 900;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0;
    position: relative;
    z-index: 6;
    touch-action: manipulation;
    transition: transform 0.15s var(--saj-spring), background 0.15s ease, color 0.15s ease;
}
.saj-info-btn::after {
    content: "";
    position: absolute;
    inset: -7px;
}
.saj-info-btn:hover {
    background: #2563eb;
    color: #ffffff;
    transform: scale(1.16);
}
.saj-card.is-disease .saj-info-btn {
    border-color: rgba(180, 83, 9, 0.45);
    background: rgba(255, 251, 235, 0.95);
    color: #92400e;
}
.saj-card.is-disease .saj-info-btn:hover {
    background: #d97706;
    color: #ffffff;
}

/* Mittlerer Karteninhalt */
.saj-card-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 2px 2px;
    position: relative;
    z-index: 2;
    min-height: 0;
}

.saj-card-term-text {
    font-size: clamp(0.56rem, 0.96vw, 0.78rem);
    font-weight: 800;
    line-height: 1.18;
    color: #0f172a;
    word-break: break-word;
    overflow-wrap: anywhere;
    hyphens: auto;
    -webkit-hyphens: auto;
    display: -webkit-box;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.saj-card-disease-crown {
    font-size: clamp(0.95rem, 1.5vw, 1.28rem);
    line-height: 1;
    margin-bottom: 2px;
    filter: drop-shadow(0 2px 3px rgba(180, 83, 9, 0.3));
}

.saj-card-disease-name {
    font-size: clamp(0.56rem, 0.94vw, 0.77rem);
    font-weight: 900;
    line-height: 1.16;
    color: #451a03;
    word-break: break-word;
    overflow-wrap: anywhere;
    hyphens: auto;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

/* Karten-Fußzeile */
.saj-card-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    z-index: 2;
}
.saj-icd-badge {
    font-family: 'JetBrains Mono', monospace;
    font-size: clamp(0.44rem, 0.68vw, 0.54rem);
    font-weight: 800;
    padding: 1px 5px;
    border-radius: 5px;
    background: rgba(180, 83, 9, 0.14);
    color: #92400e;
}
.saj-foot-suit-mirror {
    font-size: clamp(0.54rem, 0.8vw, 0.68rem);
    opacity: 0.65;
    transform: rotate(180deg);
}
.saj-foot-accent-bar {
    height: 3px;
    width: 24px;
    border-radius: 999px;
    opacity: 0.65;
}

/* Pre-Stack Peeking Slices über gebündelten Karten */
.saj-peeking-stack {
    display: flex;
    flex-direction: column;
    width: 100%;
    z-index: 1;
}
.saj-peek-slice {
    width: 100%;
    height: 22px;
    padding: 0 6px;
    margin-bottom: -4px;
    border-radius: 9px 9px 0 0;
    background: linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%);
    border: 1.5px solid #cbd5e1;
    border-top: 2.5px solid var(--cat-color, #2563eb);
    color: #0f172a;
    font-size: clamp(0.48rem, 0.72vw, 0.6rem);
    font-weight: 800;
    display: flex;
    align-items: center;
    gap: 4px;
    box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.16);
    box-sizing: border-box;
    transition: margin-bottom 0.18s var(--saj-spring);
}
.saj-peek-slice span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Interaktive Zustände: Spielbar, Auswahl, Tipp, Magnet-Drop, Flip, Deal, Shake */
.saj-card-wrap.is-playable {
    cursor: grab;
    touch-action: none !important;
    z-index: 5;
}
.saj-card-wrap.is-playable:hover {
    transform: translateY(-4px);
    z-index: 18;
}
.saj-card-wrap.is-playable:hover .saj-peek-slice {
    margin-bottom: -1px;
}

.saj-card-wrap.is-selected {
    transform: translateY(-7px) scale(1.03) !important;
    z-index: 25 !important;
}
.saj-card-wrap.is-selected .saj-card {
    box-shadow:
        0 0 0 3px #38bdf8,
        0 0 24px rgba(56, 189, 248, 0.75),
        0 12px 24px rgba(0, 0, 0, 0.4) !important;
}

.saj-card-wrap.is-hinted .saj-card,
.saj-foundation-slot.is-hinted,
.saj-stock-slot.is-hinted {
    box-shadow:
        0 0 0 3.5px #fde047,
        0 0 28px rgba(253, 224, 71, 0.85) !important;
    animation: sajHintPulse 0.9s ease-in-out infinite alternate;
}
@keyframes sajHintPulse {
    from { transform: translateY(0) scale(1); }
    to   { transform: translateY(-3px) scale(1.03); }
}

.saj-card-wrap.is-dragging-origin {
    opacity: 0.18 !important;
    transform: scale(0.95) !important;
}

.saj-foundation-slot.is-drop-hover,
.saj-tableau-col.is-drop-hover {
    box-shadow:
        0 0 0 3px #fde047,
        0 0 26px rgba(253, 224, 71, 0.65) !important;
    background: rgba(253, 224, 71, 0.18) !important;
    transform: scale(1.03);
}

/* 3D Flip Animation beim Aufdecken */
@keyframes sajCardFlip3D {
    0%   { transform: perspective(700px) rotateY(170deg) scale(0.94); }
    55%  { transform: perspective(700px) rotateY(-12deg) scale(1.04); }
    100% { transform: perspective(700px) rotateY(0deg) scale(1); }
}
.saj-anim-flip .saj-card {
    animation: sajCardFlip3D 0.36s var(--saj-spring) both;
}

/* Gestaffelte Deal-Animation beim Spielstart */
@keyframes sajDealIn {
    0%   { opacity: 0; transform: translateY(-48px) scale(0.84) rotate(-4deg); }
    100% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
}
.saj-anim-deal {
    animation: sajDealIn 0.36s var(--saj-spring) both;
    animation-delay: var(--deal-delay, 0ms);
}

/* Match-Pop & Error-Shake */
@keyframes sajPopIn {
    0%   { transform: scale(0.86); }
    50%  { transform: scale(1.06); }
    100% { transform: scale(1); }
}
.saj-anim-pop {
    animation: sajPopIn 0.34s var(--saj-spring) both;
}

@keyframes sajShakeErr {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-7px) rotate(-1.5deg); }
    40% { transform: translateX(7px) rotate(1.5deg); }
    60% { transform: translateX(-5px); }
    80% { transform: translateX(5px); }
}
.saj-anim-shake {
    animation: sajShakeErr 0.4s ease-out both;
}
.saj-anim-shake .saj-card,
.saj-foundation-slot.saj-anim-shake {
    box-shadow: 0 0 0 3px #ef4444, 0 0 22px rgba(239, 68, 68, 0.65) !important;
}

/* 60/120fps Spring Drag Ghost */
body.saj-pointer-dragging,
body.saj-pointer-dragging * {
    user-select: none !important;
    -webkit-user-select: none !important;
    -webkit-touch-callout: none !important;
    cursor: grabbing !important;
}
.saj-drag-ghost {
    position: fixed !important;
    top: 0;
    left: 0;
    margin: 0 !important;
    pointer-events: none !important;
    z-index: 10090 !important;
    will-change: transform;
    filter: drop-shadow(0 22px 30px rgba(0, 0, 0, 0.5));
}

/* Fliegender FLIP-Kartenklon */
.saj-flying-card {
    position: fixed !important;
    top: 0;
    left: 0;
    margin: 0 !important;
    pointer-events: none !important;
    z-index: 10085 !important;
    will-change: transform;
    filter: drop-shadow(0 18px 26px rgba(0, 0, 0, 0.45));
}

/* ==========================================================================
   07. 1:1 UNTERE GLÄNZENDE BLAUE 3D-ACTION-BUTTONS (TIPP / UNDO / JOKER)
   ========================================================================== */
.saj-bottom-dock {
    position: relative;
    z-index: 25;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 6px 14px calc(10px + env(safe-area-inset-bottom, 0px)) 14px;
    flex-shrink: 0;
}

.saj-3d-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-width: 96px;
    height: 44px;
    padding: 0 18px;
    border-radius: 16px;
    border: 2px solid #bae6fd;
    background: linear-gradient(180deg, #60c8ff 0%, #258ef7 48%, #1565d8 100%);
    color: #ffffff;
    font-family: inherit;
    font-size: 0.84rem;
    font-weight: 900;
    letter-spacing: 0.01em;
    text-shadow: 0 1.5px 0 rgba(12, 42, 102, 0.55);
    box-shadow:
        0 5px 0 #0e469e,
        0 10px 20px rgba(0, 0, 0, 0.34),
        inset 0 2px 1px rgba(255, 255, 255, 0.52);
    cursor: pointer;
    transition: transform 0.14s var(--saj-spring), box-shadow 0.14s ease, filter 0.14s ease;
}

.saj-3d-btn::before {
    content: "";
    position: absolute;
    top: 3px;
    left: 10px;
    right: 10px;
    height: 36%;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.04) 100%);
    pointer-events: none;
}

.saj-3d-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    filter: brightness(1.07);
}
.saj-3d-btn:active:not(:disabled) {
    transform: translateY(3px);
    box-shadow: 0 2px 0 #0e469e, 0 4px 10px rgba(0, 0, 0, 0.3);
}
.saj-3d-btn:disabled {
    opacity: 0.45;
    filter: grayscale(0.35);
    cursor: not-allowed;
}

.saj-3d-btn.is-joker {
    border-color: #c7d2fe;
    background: linear-gradient(180deg, #818cf8 0%, #4f46e5 52%, #3730a3 100%);
    box-shadow:
        0 5px 0 #261e7a,
        0 10px 20px rgba(0, 0, 0, 0.34),
        inset 0 2px 1px rgba(255, 255, 255, 0.5);
}
.saj-3d-btn.is-autofinish {
    border-color: #fef08a;
    background: linear-gradient(180deg, #facc15 0%, #eab308 50%, #ca8a04 100%);
    color: #422006;
    text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
    box-shadow:
        0 5px 0 #854d0e,
        0 10px 22px rgba(234, 179, 8, 0.42),
        inset 0 2px 1px rgba(255, 255, 255, 0.65);
    animation: sajPopIn 0.35s var(--saj-spring);
}

.saj-btn-badge {
    position: absolute;
    top: -7px;
    right: -6px;
    min-width: 22px;
    height: 22px;
    padding: 0 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, #fef08a 0%, #f59e0b 100%);
    border: 2px solid #ffffff;
    color: #451a03;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.68rem;
    font-weight: 900;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.32);
    text-shadow: none;
}

/* ==========================================================================
   08. MODALS (SPOILERFREIE INFO, JSON-IMPORTER, DEBRIEFING / OVERTIME)
   ========================================================================== */
.saj-modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 10100;
    background: rgba(3, 12, 10, 0.72);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    display: none;
    align-items: center;
    justify-content: center;
    padding: 14px;
}
.saj-modal-backdrop.is-open {
    display: flex;
    animation: fadeIn 0.16s ease-out both;
}

.saj-modal-card {
    width: 100%;
    max-width: 600px;
    max-height: 90dvh;
    overflow-y: auto;
    border-radius: 20px;
    background: var(--surface-card, #0f172a);
    border: 1.5px solid var(--border-subtle, rgba(148, 163, 184, 0.25));
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
    color: var(--text-strong, #f8fafc);
    padding: 20px 22px;
    animation: modalScaleIn 0.22s var(--saj-spring) both;
}

.saj-modal-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 12px;
    margin-bottom: 14px;
    border-bottom: 1px solid var(--divider-color, rgba(148, 163, 184, 0.18));
}
.saj-modal-close {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
    background: var(--surface-subtle, rgba(30, 41, 59, 0.7));
    color: var(--text-strong, #f8fafc);
    font-weight: 800;
    cursor: pointer;
    flex-shrink: 0;
}

.saj-dropzone {
    border: 2px dashed #10b981;
    border-radius: 14px;
    padding: 18px 14px;
    text-align: center;
    background: rgba(16, 185, 129, 0.08);
    color: var(--text-strong, #f8fafc);
    cursor: pointer;
    transition: all 0.18s ease;
    margin-bottom: 12px;
}
.saj-dropzone:hover,
.saj-dropzone.is-dragover {
    background: rgba(16, 185, 129, 0.18);
    border-color: #34d399;
    transform: scale(1.01);
}

.saj-json-textarea {
    width: 100%;
    min-height: 155px;
    border-radius: 12px;
    padding: 12px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.78rem;
    line-height: 1.5;
    background: var(--input-bg, rgba(6, 9, 19, 0.8));
    color: var(--text-strong, #f8fafc);
    border: 1.5px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
    outline: none;
    resize: vertical;
}
.saj-json-textarea:focus { border-color: #10b981; }

.saj-preview-box {
    margin-top: 10px;
    padding: 10px 14px;
    border-radius: 12px;
    font-size: 0.79rem;
    line-height: 1.45;
}
.saj-preview-box.valid {
    background: rgba(16, 185, 129, 0.14);
    border: 1px solid rgba(16, 185, 129, 0.45);
    color: var(--text-strong, #ecfdf5);
}
.saj-preview-box.invalid {
    background: rgba(239, 68, 68, 0.14);
    border: 1px solid rgba(239, 68, 68, 0.45);
    color: #fca5a5;
}

/* Debriefing KPIs */
.saj-debrief-kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin-bottom: 14px;
}
.saj-debrief-kpi {
    background: var(--surface-subtle, rgba(15, 23, 42, 0.65));
    border: 1px solid var(--border-subtle, var(--card-border));
    border-radius: 12px;
    padding: 10px 8px;
    text-align: center;
}
.saj-debrief-kpi strong {
    display: block;
    font-family: 'JetBrains Mono', monospace;
    font-size: 1.08rem;
    color: #10b981;
}
.saj-debrief-kpi span {
    font-size: 0.66rem;
    color: var(--text-muted, #94a3b8);
    font-weight: 700;
}

/* ==========================================================================
   09. RESPONSIVE FEINSCHLIFF (PC, MAC, IPAD & SMARTPHONE)
   ========================================================================== */
@media screen and (max-width: 768px) {
    .saj-stage:not(.is-fullscreen) {
        height: calc(100dvh - 118px);
        min-height: 490px;
        border-radius: 14px;
        border-width: 2px;
    }
    .saj-topbar {
        padding: 0 8px 2px 8px;
        gap: 6px;
    }
    .saj-moves-banner {
        min-width: 54px;
        padding: 4px 9px 9px 9px;
        border-radius: 0 0 14px 14px;
    }
    .saj-deck-title-chip { display: none; }
    .saj-top-btn .saj-btn-txt { display: none; }
    .saj-top-btn { padding: 0 8px; height: 30px; }
    .saj-hud-pill { padding: 4px 8px; font-size: 0.68rem; }
    .saj-board-area { padding: 4px 5px 2px 5px; gap: 7px; }
    .saj-bottom-dock { gap: 8px; padding: 4px 8px calc(8px + env(safe-area-inset-bottom, 0px)) 8px; }
    .saj-3d-btn {
        min-width: 78px;
        height: 40px;
        padding: 0 12px;
        font-size: 0.76rem;
        border-radius: 13px;
    }
    .saj-info-btn {
        width: 15px;
        height: 15px;
        font-size: 0.54rem;
    }
    .saj-debrief-kpis {
        grid-template-columns: repeat(2, 1fr);
    }
}

@media screen and (max-width: 480px) {
    .saj-card.is-back { padding: 2.5px; }
    .saj-back-emblem { width: 20px; height: 20px; font-size: 0.62rem; }
    .saj-card.is-term,
    .saj-card.is-disease {
        padding: 4px 4px 3px 4px;
    }
    .saj-foundation-slot.is-filled {
        padding: 4px 4px 3px 4px;
    }
    .saj-found-last-term { display: none; }
    .saj-suit-chip .saj-suit-lbl { display: none; }
    .saj-3d-btn {
        min-width: 68px;
        height: 38px;
        padding: 0 10px;
        font-size: 0.72rem;
    }
}
