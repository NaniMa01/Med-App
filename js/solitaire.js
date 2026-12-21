<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
    <title>MedCheck – Solitaire Associations Journey (Ultra HD 1:1 Edition)</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@600;700;800;900&display=swap" rel="stylesheet">
    <style>
        /* ==========================================================================
           MEDCHECK – SOLITAIRE ASSOCIATIONS JOURNEY (ULTRA HD 1:1 EDITION)
           Retina HiDPI Emerald Felt • Porcelain 3D Cards • Royal Cobalt Argyle
           ========================================================================== */
        :root {
            --felt-spot: #1d8a46;
            --felt-mid: #0f6130;
            --felt-deep: #073c1c;
            --well-bg: rgba(4, 34, 17, 0.42);
            --well-rim: rgba(167, 243, 208, 0.22);

            --card-w: 112px;
            --card-h: 156.8px;
            --col-gap: 10px;
            --down-offset: 13px;
            --up-offset: 26px;

            --gold-1: #fffbeb;
            --gold-2: #fef3c7;
            --gold-3: #fde68a;
            --gold-border: #d97706;
            --gold-edge: #b45309;

            --btn-blue-1: #60a5fa;
            --btn-blue-2: #2563eb;
            --btn-blue-3: #1d4ed8;
            --btn-blue-base: #1e3a8a;

            --safe-top: env(safe-area-inset-top, 0px);
            --safe-bottom: env(safe-area-inset-bottom, 0px);
        }

        * {
            box-sizing: border-box;
            -webkit-tap-highlight-color: transparent;
        }

        html, body {
            margin: 0;
            padding: 0;
            width: 100%;
            min-height: 100dvh;
            background-color: var(--felt-deep);
            background-image: radial-gradient(ellipse 85% 65% at 50% 30%, var(--felt-spot) 0%, var(--felt-mid) 56%, var(--felt-deep) 100%);
            color: #ffffff;
            font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            overscroll-behavior: none;
        }

        body.mode-game {
            height: 100dvh;
            overflow: hidden;
        }

        body.mode-lobby {
            overflow-x: hidden;
            overflow-y: auto;
        }

        /* Ultra-Fine SVG Felt Micro-Texture */
        body::before {
            content: '';
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 0;
            opacity: 0.16;
            mix-blend-mode: overlay;
            background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E");
        }

        /* Subtle Vignette Frame */
        body::after {
            content: '';
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 0;
            box-shadow: inset 0 0 90px rgba(2, 24, 10, 0.55);
        }

        body.is-dragging {
            user-select: none;
            -webkit-user-select: none;
            cursor: grabbing !important;
        }

        /* HiDPI Retina FX Canvas */
        #fx-canvas {
            position: fixed;
            inset: 0;
            width: 100vw;
            height: 100dvh;
            pointer-events: none;
            z-index: 9400;
        }

        .app-shell {
            position: relative;
            z-index: 2;
            width: 100%;
            max-width: 900px;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
        }

        body.mode-game .app-shell {
            height: 100dvh;
            padding-top: var(--safe-top);
            padding-bottom: calc(6px + var(--safe-bottom));
        }

        /* ==========================================================================
           GAME TOP BAR & ICONIC HANGING MOVES BANNER
           ========================================================================== */
        .game-topbar {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            padding: 0 clamp(8px, 2vw, 18px) 4px;
            gap: 8px;
            flex-shrink: 0;
            min-height: 62px;
        }

        .hud-left {
            display: flex;
            align-items: flex-start;
            gap: 8px;
        }

        .moves-banner {
            position: relative;
            width: clamp(64px, 11vw, 78px);
            padding: 6px 6px 15px;
            background: linear-gradient(180deg, #4ade80 0%, #22c55e 48%, #16a34a 100%);
            clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            filter: drop-shadow(0 5px 8px rgba(0, 0, 0, 0.34));
            user-select: none;
            flex-shrink: 0;
            transition: filter 0.25s ease;
        }

        .moves-banner::before {
            content: '';
            position: absolute;
            top: 0;
            left: 3px;
            right: 3px;
            height: 3px;
            background: rgba(255, 255, 255, 0.78);
            border-radius: 0 0 4px 4px;
        }

        .moves-banner.is-critical {
            background: linear-gradient(180deg, #fbbf24 0%, #f97316 55%, #dc2626 100%);
            animation: bannerPulse 0.9s ease-in-out infinite;
        }

        .moves-banner.pop {
            animation: bannerSpring 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        @keyframes bannerSpring {
            0% { transform: scale(1); }
            45% { transform: scale(1.14, 0.92); }
            100% { transform: scale(1); }
        }

        @keyframes bannerPulse {
            0%, 100% { filter: drop-shadow(0 5px 8px rgba(220, 38, 38, 0.45)); transform: scale(1); }
            50% { filter: drop-shadow(0 5px 16px rgba(251, 191, 36, 0.8)); transform: scale(1.04); }
        }

        .moves-label {
            font-size: 0.62rem;
            font-weight: 900;
            letter-spacing: 0.08em;
            color: #052e16;
            text-transform: uppercase;
            line-height: 1;
        }

        .moves-banner.is-critical .moves-label,
        .moves-banner.is-critical .moves-num {
            color: #ffffff;
            text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
        }

        .moves-num {
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: clamp(1.38rem, 2.8vw, 1.72rem);
            font-weight: 700;
            font-variant-numeric: tabular-nums;
            color: #052e16;
            line-height: 1.08;
            margin-top: 2px;
        }

        .hud-stat-pill {
            margin-top: 9px;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(4, 34, 17, 0.52);
            border: 1.5px solid rgba(255, 255, 255, 0.2);
            border-radius: 999px;
            padding: 4px 10px;
            font-weight: 800;
            font-size: 0.8rem;
            font-variant-numeric: tabular-nums;
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.25);
        }

        .combo-chip {
            margin-top: 9px;
            display: inline-flex;
            align-items: center;
            gap: 3px;
            background: linear-gradient(135deg, #f59e0b, #ef4444);
            border: 1.5px solid #fef08a;
            border-radius: 999px;
            padding: 3px 9px;
            font-weight: 900;
            font-size: 0.74rem;
            box-shadow: 0 3px 10px rgba(245, 158, 11, 0.45);
            animation: bannerSpring 0.35s ease;
        }

        .hud-center {
            flex: 1;
            text-align: center;
            padding-top: 7px;
            min-width: 0;
        }

        .hud-title {
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: clamp(0.9rem, 2.1vw, 1.16rem);
            font-weight: 700;
            color: #ffffff;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .hud-sub-row {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            margin-top: 2px;
        }

        .trophy-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: rgba(4, 34, 17, 0.52);
            border: 1.5px solid rgba(251, 191, 36, 0.55);
            color: #fde047;
            padding: 2px 9px;
            border-radius: 999px;
            font-size: 0.72rem;
            font-weight: 800;
            cursor: pointer;
            transition: transform 0.14s ease, background 0.15s ease;
        }

        .trophy-pill:hover {
            background: rgba(4, 34, 17, 0.78);
            transform: translateY(-1px);
        }

        .hard-badge {
            background: rgba(220, 38, 38, 0.35);
            border: 1.5px solid rgba(252, 165, 165, 0.65);
            color: #fecaca;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 0.68rem;
            font-weight: 900;
        }

        .hud-right {
            display: flex;
            align-items: center;
            gap: 6px;
            padding-top: 8px;
            flex-shrink: 0;
        }

        .top-pill-btn {
            border: 2px solid #ffffff;
            background: linear-gradient(180deg, #fde047 0%, #eab308 100%);
            color: #422006;
            font-family: inherit;
            font-weight: 900;
            font-size: 0.75rem;
            padding: 5px 11px;
            border-radius: 999px;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            box-shadow: 0 3px 0 #a16207, 0 4px 10px rgba(0, 0, 0, 0.28);
            transition: transform 0.12s ease, box-shadow 0.12s ease;
        }

        .top-pill-btn:hover { transform: translateY(-1px); }
        .top-pill-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #a16207; }

        .top-icon-btn {
            width: 34px;
            height: 34px;
            border-radius: 50%;
            border: 2px solid rgba(255, 255, 255, 0.85);
            background: rgba(4, 34, 17, 0.48);
            color: #ffffff;
            font-size: 0.92rem;
            font-weight: 900;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 3px 8px rgba(0, 0, 0, 0.25);
            transition: transform 0.12s ease, background 0.15s ease;
        }

        .top-icon-btn:hover { background: rgba(4, 34, 17, 0.75); transform: scale(1.06); }
        .top-icon-btn:active { transform: scale(0.94); }

        /* ==========================================================================
           GAME BOARD (DYNAMICALLY SIZED TO FIT 100dvh)
           ========================================================================== */
        .board-wrap {
            flex: 1;
            min-height: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding: 4px clamp(6px, 1.6vw, 16px) 0;
        }

        .play-grid-width {
            width: calc(var(--card-w) * 6 + var(--col-gap) * 5);
            max-width: 100%;
        }

        /* Top Row: Stock (Col 1) + Waste (Col 2) + 4 Foundations (Cols 3-6) */
        .top-play-row {
            display: grid;
            grid-template-columns: repeat(6, var(--card-w));
            gap: var(--col-gap);
            margin-bottom: clamp(8px, 1.5vh, 16px);
            align-items: start;
            flex-shrink: 0;
        }

        .well-slot {
            width: var(--card-w);
            height: var(--card-h);
            border-radius: clamp(8px, 1.1vw, 12px);
            background: var(--well-bg);
            border: 1.5px dashed var(--well-rim);
            box-shadow: inset 0 3px 10px rgba(0, 0, 0, 0.34);
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.16s ease, box-shadow 0.16s ease;
        }

        .well-slot.is-occupied {
            background: transparent;
            border: none;
            box-shadow: none;
        }

        .well-slot.is-drop-hover,
        .tableau-col.is-drop-hover .tableau-drop-target {
            border-color: #fde047 !important;
            box-shadow: 0 0 0 3px rgba(253, 224, 71, 0.8), 0 0 22px rgba(253, 224, 71, 0.5) !important;
            transform: scale(1.03);
        }

        .well-watermark {
            width: 42%;
            height: auto;
            opacity: 0.36;
            pointer-events: none;
        }

        /* Waste Fan */
        .waste-zone {
            position: relative;
            width: var(--card-w);
            height: var(--card-h);
        }

        .waste-item {
            position: absolute;
            inset: 0;
            transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* ==========================================================================
           ROYAL-BLUE ARGYLE VECTOR CARD BACK (ULTRA-CRISP RETINA SVG)
           ========================================================================== */
        .argyle-back {
            background-color: #1e3a8a;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%231d4ed8'/%3E%3Cpolygon points='12,0 24,12 12,24 0,12' fill='%232563eb'/%3E%3Cpolygon points='12,3 21,12 12,21 3,12' fill='%231e3a8a' opacity='0.55'/%3E%3Cpath d='M0 12 L12 0 L24 12 L12 24 Z' fill='none' stroke='%2393c5fd' stroke-width='0.75' opacity='0.55'/%3E%3Cpath d='M6 6 L18 18 M18 6 L6 18' stroke='%23fde047' stroke-width='0.55' opacity='0.45'/%3E%3Ccircle cx='12' cy='12' r='1.6' fill='%23fef08a' opacity='0.85'/%3E%3C/svg%3E");
            background-size: 20px 20px;
            border: 3px solid #ffffff !important;
            box-shadow: 0 3px 0 #1e3a8a, 0 5px 12px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 255, 255, 0.35);
            position: relative;
        }

        .argyle-back::after {
            content: '';
            position: absolute;
            inset: 5px;
            border-radius: 5px;
            border: 1px solid rgba(254, 240, 138, 0.38);
            pointer-events: none;
        }

        .stock-btn {
            width: var(--card-w);
            height: var(--card-h);
            border-radius: clamp(8px, 1.1vw, 12px);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.14s ease, box-shadow 0.14s ease;
        }

        .stock-btn.has-cards {
            box-shadow: 0 3px 0 #e2e8f0, 0 6px 0 #1e3a8a, 0 9px 16px rgba(0, 0, 0, 0.38);
        }

        .stock-btn:hover { transform: translateY(-2px); }
        .stock-btn:active { transform: scale(0.96); }

        .stock-emblem {
            width: 38%;
            aspect-ratio: 1;
            border-radius: 50%;
            background: radial-gradient(circle, #fef08a 0%, #eab308 100%);
            border: 2px solid #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
            color: #1e3a8a;
            font-weight: 900;
            font-size: clamp(0.75rem, 1.6vw, 1rem);
        }

        .stock-count-pill {
            position: absolute;
            bottom: 6px;
            background: rgba(15, 23, 42, 0.85);
            color: #ffffff;
            font-size: clamp(0.64rem, 1.2vw, 0.78rem);
            font-weight: 900;
            font-variant-numeric: tabular-nums;
            padding: 1px 8px;
            border-radius: 999px;
            border: 1.5px solid rgba(255, 255, 255, 0.85);
        }

        .stock-empty-btn {
            width: var(--card-w);
            height: var(--card-h);
            border-radius: clamp(8px, 1.1vw, 12px);
            background: var(--well-bg);
            border: 2px dashed rgba(255, 255, 255, 0.32);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            cursor: pointer;
            color: rgba(255, 255, 255, 0.9);
            padding: 6px;
            transition: background 0.15s ease;
        }

        .stock-empty-btn:hover { background: rgba(4, 34, 17, 0.65); }

        /* ==========================================================================
           6-COLUMN STAIRCASE TABLEAU
           ========================================================================== */
        .tableau-grid {
            display: grid;
            grid-template-columns: repeat(6, var(--card-w));
            gap: var(--col-gap);
            align-items: start;
            flex: 1;
            min-height: 0;
        }

        .tableau-col {
            position: relative;
            width: var(--card-w);
            min-height: var(--card-h);
        }

        .t-card-slot {
            position: relative;
            width: var(--card-w);
            height: var(--card-h);
        }

        .t-card-slot + .t-card-slot.prev-down {
            margin-top: calc(-1 * var(--card-h) + var(--down-offset));
        }

        .t-card-slot + .t-card-slot.prev-up {
            margin-top: calc(-1 * var(--card-h) + var(--up-offset));
        }

        /* ==========================================================================
           PORCELAIN-WHITE & GOLD-TRIMMED 3D PLAYING CARDS (5:7)
           ========================================================================== */
        .sol-card {
            width: var(--card-w);
            height: var(--card-h);
            border-radius: clamp(8px, 1.1vw, 12px);
            background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
            border: 1px solid #d8e1e8;
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.95),
                0 3px 0 #cbd5e1,
                0 6px 14px rgba(0, 0, 0, 0.24);
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: clamp(4px, 0.7vw, 7px);
            overflow: hidden;
            user-select: none;
            -webkit-user-select: none;
            color: #0f172a;
            transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.16s ease;
            will-change: transform;
        }

        .sol-card.is-playable {
            cursor: grab;
            touch-action: none;
        }

        .sol-card.is-playable:hover {
            transform: translateY(-3px);
            box-shadow: inset 0 1px 0 #fff, 0 6px 0 #cbd5e1, 0 12px 22px rgba(0, 0, 0, 0.32);
        }

        .sol-card.is-selected {
            border: 2.5px solid #38bdf8 !important;
            box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.55), 0 10px 22px rgba(0, 0, 0, 0.36) !important;
            transform: translateY(-6px) scale(1.03);
            z-index: 20;
        }

        .sol-card.is-dragging-origin {
            opacity: 0.18;
            transform: scale(0.95);
        }

        .sol-card.is-facedown {
            padding: 0;
        }

        /* Physical Pre-Stacked Card Ridges Underneath */
        .sol-card.has-stack {
            box-shadow:
                inset 0 1px 0 #fff,
                0 3px 0 #cbd5e1,
                0 5px 0 #f8fafc,
                0 7px 0 #94a3b8,
                0 10px 18px rgba(0, 0, 0, 0.3);
        }

        /* Gold-Trimmed Disease / Category Card (👑) */
        .sol-card.is-category {
            background: linear-gradient(180deg, var(--gold-1) 0%, var(--gold-2) 55%, var(--gold-3) 100%);
            border: 2.5px solid var(--gold-border);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.9),
                0 3px 0 var(--gold-edge),
                0 6px 16px rgba(0, 0, 0, 0.28),
                0 0 16px rgba(251, 191, 36, 0.32);
        }

        .sol-card.is-category::after {
            content: '';
            position: absolute;
            top: -50%;
            left: -120%;
            width: 65%;
            height: 200%;
            background: linear-gradient(105deg, transparent 20%, rgba(255, 255, 255, 0.55) 50%, transparent 80%);
            transform: rotate(18deg);
            animation: goldSheen 5.5s ease-in-out infinite;
            pointer-events: none;
        }

        @keyframes goldSheen {
            0%, 75% { left: -120%; }
            100% { left: 160%; }
        }

        .card-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 2px;
            min-height: 18px;
            position: relative;
            z-index: 2;
        }

        .cat-pill {
            display: inline-flex;
            align-items: center;
            gap: 2px;
            font-size: clamp(0.46rem, 0.85vw, 0.62rem);
            font-weight: 900;
            padding: 1px 5px;
            border-radius: 5px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 76%;
        }

        .icd-pill {
            font-size: clamp(0.46rem, 0.8vw, 0.6rem);
            font-weight: 900;
            color: #92400e;
            background: rgba(255, 255, 255, 0.75);
            border: 1px solid rgba(217, 119, 6, 0.35);
            padding: 1px 4px;
            border-radius: 5px;
        }

        .info-btn {
            width: clamp(16px, 2vw, 20px);
            height: clamp(16px, 2vw, 20px);
            border-radius: 50%;
            border: 1px solid #cbd5e1;
            background: #f1f5f9;
            color: #475569;
            font-size: clamp(0.56rem, 0.9vw, 0.68rem);
            font-weight: 900;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            padding: 0;
            flex-shrink: 0;
            z-index: 5;
            transition: background 0.14s ease, color 0.14s ease;
        }

        .info-btn:hover {
            background: #2563eb;
            color: #ffffff;
            border-color: #2563eb;
        }

        .card-center {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 2px 1px;
            min-height: 0;
            position: relative;
            z-index: 2;
        }

        .card-term {
            font-size: clamp(0.56rem, 1.12vw, 0.8rem);
            font-weight: 800;
            line-height: 1.16;
            color: #0f172a;
            overflow-wrap: break-word;
            word-break: break-word;
            hyphens: auto;
        }

        .card-term.is-long {
            font-size: clamp(0.5rem, 0.96vw, 0.71rem);
        }

        .sol-card.is-category .card-term {
            font-weight: 900;
            color: #1e293b;
        }

        .card-bottom {
            display: flex;
            flex-direction: column;
            gap: 3px;
            position: relative;
            z-index: 2;
        }

        .card-bottom-meta {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 2px;
        }

        .stack-pill {
            font-size: clamp(0.5rem, 0.85vw, 0.64rem);
            font-weight: 900;
            background: linear-gradient(180deg, #3b82f6, #1d4ed8);
            color: #ffffff;
            padding: 1px 6px;
            border-radius: 999px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
        }

        .accent-bar {
            width: 100%;
            height: 3px;
            border-radius: 999px;
            opacity: 0.85;
        }

        .liquid-progress {
            width: 100%;
            height: 6px;
            border-radius: 999px;
            background: rgba(180, 83, 9, 0.18);
            overflow: hidden;
            box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15);
        }

        .liquid-fill {
            height: 100%;
            border-radius: 999px;
            transition: width 0.36s cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* ==========================================================================
           BOTTOM GLOSSY COBALT-BLUE 3D ARCADE DOCK
           ========================================================================== */
        .bottom-dock {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: clamp(14px, 3.2vw, 24px);
            padding: 8px 12px 2px;
            flex-shrink: 0;
        }

        .dock-3d-btn {
            position: relative;
            width: clamp(54px, 12vw, 64px);
            height: clamp(50px, 11vw, 58px);
            border-radius: 16px;
            border: 2.5px solid #ffffff;
            background: linear-gradient(180deg, var(--btn-blue-1) 0%, var(--btn-blue-2) 48%, var(--btn-blue-3) 100%);
            box-shadow: 0 5px 0 var(--btn-blue-base), 0 9px 18px rgba(0, 0, 0, 0.34);
            display: inline-flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            color: #ffffff;
            transition: transform 0.1s ease, box-shadow 0.1s ease;
        }

        .dock-3d-btn::before {
            content: '';
            position: absolute;
            top: 3px;
            left: 6px;
            right: 6px;
            height: 40%;
            border-radius: 10px 10px 16px 16px;
            background: linear-gradient(180deg, rgba(255, 255, 255, 0.48), rgba(255, 255, 255, 0));
            pointer-events: none;
        }

        .dock-3d-btn:hover:not(:disabled) { transform: translateY(-2px); }
        .dock-3d-btn:active:not(:disabled) {
            transform: translateY(4px);
            box-shadow: 0 1px 0 var(--btn-blue-base), 0 3px 8px rgba(0, 0, 0, 0.28);
        }
        .dock-3d-btn:disabled {
            opacity: 0.48;
            filter: grayscale(0.4);
            cursor: not-allowed;
        }

        .dock-label {
            font-size: 0.56rem;
            font-weight: 900;
            letter-spacing: 0.03em;
            margin-top: 1px;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
        }

        .dock-badge {
            position: absolute;
            top: -8px;
            right: -8px;
            min-width: 23px;
            height: 23px;
            padding: 0 5px;
            border-radius: 999px;
            background: linear-gradient(180deg, #4ade80, #16a34a);
            border: 2px solid #ffffff;
            color: #ffffff;
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: 0.76rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
        }

        .dock-badge.gold {
            background: linear-gradient(180deg, #fde047, #d97706);
            color: #422006;
        }

        /* Glossy 3D Pill Buttons */
        .glossy-btn {
            position: relative;
            border: 2.5px solid #ffffff;
            border-radius: 14px;
            padding: 10px 18px;
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: 0.92rem;
            font-weight: 700;
            color: #ffffff;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            transition: transform 0.1s ease, box-shadow 0.1s ease;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        }
        .glossy-btn:active { transform: translateY(3px); }
        .glossy-green { background: linear-gradient(180deg, #4ade80 0%, #16a34a 100%); box-shadow: 0 4px 0 #14532d, 0 6px 14px rgba(0, 0, 0, 0.24); }
        .glossy-blue { background: linear-gradient(180deg, #60a5fa 0%, #2563eb 100%); box-shadow: 0 4px 0 #1e3a8a, 0 6px 14px rgba(0, 0, 0, 0.24); }
        .glossy-gold { background: linear-gradient(180deg, #fde047 0%, #f59e0b 100%); color: #422006; text-shadow: none; box-shadow: 0 4px 0 #b45309, 0 6px 14px rgba(0, 0, 0, 0.26); }
        .glossy-gray { background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%); color: #334155; border-color: #cbd5e1; text-shadow: none; box-shadow: 0 4px 0 #94a3b8; }
        .glossy-sm { padding: 7px 12px; font-size: 0.8rem; border-radius: 11px; }

        /* ==========================================================================
           ANIMATIONS (3D FLIP, LANDING SPRING, SHAKE, HINT)
           ========================================================================== */
        .anim-flip {
            animation: flip3D 0.36s cubic-bezier(0.22, 1, 0.36, 1);
            transform-style: preserve-3d;
        }
        @keyframes flip3D {
            0% { transform: perspective(800px) rotateY(180deg) scale(0.92); }
            100% { transform: perspective(800px) rotateY(0deg) scale(1); }
        }

        .anim-land {
            animation: landBounce 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @keyframes landBounce {
            0% { transform: scale(1.08); }
            100% { transform: scale(1); }
        }

        .anim-shake {
            animation: wrongShake 0.4s ease-in-out !important;
            border-color: #ef4444 !important;
            box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.65), 0 6px 16px rgba(239, 68, 68, 0.35) !important;
        }
        @keyframes wrongShake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-7px) rotate(-2.5deg); }
            40% { transform: translateX(7px) rotate(2.5deg); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
        }

        .anim-hint {
            border: 2.5px solid #fde047 !important;
            box-shadow: 0 0 0 3px rgba(253, 224, 71, 0.6), 0 0 22px rgba(253, 224, 71, 0.85) !important;
        }

        .drag-ghost {
            position: fixed;
            z-index: 9500;
            pointer-events: none;
            margin: 0;
            box-shadow: 0 22px 42px rgba(0, 0, 0, 0.45) !important;
            will-change: transform;
        }

        /* ==========================================================================
           LOBBY VIEW (COHESIVE EMERALD & GOLD DESIGN)
           ========================================================================== */
        .lobby-wrap {
            padding: calc(14px + var(--safe-top)) clamp(10px, 2.4vw, 20px) calc(28px + var(--safe-bottom));
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .lobby-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
        }

        .brand-lockup {
            display: flex;
            align-items: center;
            gap: 11px;
        }

        .brand-emblem {
            width: 46px;
            height: 46px;
            border-radius: 14px;
            background: linear-gradient(180deg, #fde047 0%, #eab308 100%);
            border: 3px solid #ffffff;
            box-shadow: 0 4px 0 #a16207, 0 8px 18px rgba(0, 0, 0, 0.3);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.45rem;
        }

        .brand-lockup h1 {
            margin: 0;
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: clamp(1.22rem, 3vw, 1.6rem);
            line-height: 1.08;
            text-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
        }

        .brand-lockup span {
            font-size: 0.76rem;
            font-weight: 800;
            color: #bbf7d0;
        }

        .hero-panel {
            background: rgba(255, 255, 255, 0.97);
            color: #0f172a;
            border-radius: 22px;
            padding: 16px;
            box-shadow: 0 6px 0 rgba(4, 34, 17, 0.32), 0 14px 28px rgba(0, 0, 0, 0.25);
        }

        .mixer-pills {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
            margin: 10px 0 12px;
        }

        .mixer-opt {
            border: 2px solid #e2e8f0;
            background: #f8fafc;
            color: #475569;
            border-radius: 12px;
            padding: 8px 6px;
            font-family: inherit;
            font-size: 0.78rem;
            font-weight: 800;
            cursor: pointer;
            transition: all 0.15s ease;
        }

        .mixer-opt.active {
            border-color: #16a34a;
            background: #dcfce7;
            color: #14532d;
        }

        .lobby-controls {
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
        }

        .search-input {
            flex: 1;
            min-width: 180px;
            background: rgba(4, 34, 17, 0.45);
            border: 1.5px solid rgba(255, 255, 255, 0.28);
            border-radius: 999px;
            padding: 8px 14px;
            color: #ffffff;
            font-family: inherit;
            font-size: 0.84rem;
            font-weight: 700;
            outline: none;
        }
        .search-input::placeholder { color: rgba(255, 255, 255, 0.65); }
        .search-input:focus { border-color: #fde047; background: rgba(4, 34, 17, 0.65); }

        .folder-bar {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
        }

        .folder-pill {
            padding: 6px 13px;
            border-radius: 999px;
            border: 2px solid rgba(255, 255, 255, 0.32);
            background: rgba(4, 34, 17, 0.45);
            color: #ffffff;
            font-family: inherit;
            font-size: 0.78rem;
            font-weight: 800;
            cursor: pointer;
            transition: all 0.14s ease;
        }

        .folder-pill.active {
            background: #ffffff;
            color: #0f6130;
            border-color: #ffffff;
        }

        .deck-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
            gap: 13px;
        }

        .deck-card {
            background: #ffffff;
            color: #0f172a;
            border-radius: 18px;
            padding: 15px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            box-shadow: 0 5px 0 #cbd5e1, 0 10px 22px rgba(0, 0, 0, 0.24);
            transition: transform 0.16s ease;
        }

        .deck-card:hover { transform: translateY(-3px); }
        .deck-card h3 { margin: 0; font-family: 'Fredoka', 'Nunito', sans-serif; font-size: 1rem; line-height: 1.25; }
        .deck-card p { margin: 0; font-size: 0.8rem; color: #64748b; line-height: 1.4; flex: 1; }

        /* ==========================================================================
           MODALS & TOASTS
           ========================================================================== */
        .modal-backdrop {
            position: fixed;
            inset: 0;
            z-index: 9600;
            background: rgba(3, 24, 12, 0.72);
            backdrop-filter: blur(6px);
            display: none;
            align-items: center;
            justify-content: center;
            padding: 16px;
        }
        .modal-backdrop.open { display: flex; }

        .modal-card {
            width: 100%;
            max-width: 540px;
            max-height: 88dvh;
            overflow-y: auto;
            background: #ffffff;
            color: #0f172a;
            border-radius: 24px;
            padding: 22px;
            box-shadow: 0 8px 0 #cbd5e1, 0 24px 50px rgba(0, 0, 0, 0.45);
            animation: modalPop 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes modalPop {
            from { opacity: 0; transform: scale(0.9) translateY(12px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }

        .modal-head {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 10px;
            padding-bottom: 12px;
            margin-bottom: 14px;
            border-bottom: 1.5px solid #f1f5f9;
        }

        .modal-head h3 {
            margin: 0;
            font-family: 'Fredoka', 'Nunito', sans-serif;
            font-size: 1.24rem;
        }

        .close-x {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: none;
            background: #f1f5f9;
            color: #475569;
            font-size: 1rem;
            font-weight: 900;
            cursor: pointer;
            flex-shrink: 0;
        }
        .close-x:hover { background: #e2e8f0; }

        .dropzone {
            border: 2.5px dashed #38bdf8;
            background: #f0f9ff;
            color: #0369a1;
            border-radius: 16px;
            padding: 16px 12px;
            text-align: center;
            cursor: pointer;
            margin-bottom: 12px;
            transition: all 0.16s ease;
        }
        .dropzone.drag-over { background: #e0f2fe; transform: scale(1.01); }

        .light-input, .light-textarea {
            width: 100%;
            background: #f8fafc;
            border: 2px solid #e2e8f0;
            border-radius: 12px;
            padding: 9px 12px;
            color: #0f172a;
            font-family: inherit;
            font-size: 0.85rem;
            outline: none;
        }
        .light-textarea {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 0.75rem;
            min-height: 118px;
            resize: vertical;
        }
        .light-input:focus, .light-textarea:focus { border-color: #2563eb; }

        .toast-wrap {
            position: fixed;
            top: calc(70px + var(--safe-top));
            left: 50%;
            transform: translateX(-50%);
            z-index: 9550;
            width: min(92vw, 480px);
            pointer-events: none;
            display: flex;
            flex-direction: column;
            gap: 6px;
            align-items: center;
        }

        .toast-pill {
            background: #ffffff;
            color: #0f172a;
            border-radius: 14px;
            padding: 9px 14px;
            font-size: 0.8rem;
            font-weight: 700;
            line-height: 1.35;
            box-shadow: 0 4px 0 #cbd5e1, 0 10px 24px rgba(0, 0, 0, 0.3);
            border-left: 5px solid #2563eb;
            width: 100%;
            animation: modalPop 0.2s ease;
        }
        .toast-pill.positive { border-left-color: #16a34a; }
        .toast-pill.negative { border-left-color: #ef4444; }

        @media (max-width: 540px) {
            .hud-stat-pill { display: none; }
            .sol-card { padding: 3px 4px; border-radius: 7px; }
            .card-term { font-size: 0.56rem; }
            .card-term.is-long { font-size: 0.5rem; }
            .cat-pill { font-size: 0.44rem; padding: 1px 3px; }
            .info-btn { width: 15px; height: 15px; font-size: 0.5rem; }
        }
    </style>
</head>
<body class="mode-lobby">
    <canvas id="fx-canvas"></canvas>
    <div class="app-shell" id="app-root"></div>
    <div class="toast-wrap" id="toast-wrap"></div>

    <!-- MODAL: SPOILER-FREE INSPECT / COMPLETED TROPHY DRAWER -->
    <div class="modal-backdrop" id="modal-inspect">
        <div class="modal-card" id="modal-inspect-body"></div>
    </div>

    <!-- MODAL: IN-GAME MENU -->
    <div class="modal-backdrop" id="modal-menu">
        <div class="modal-card" style="max-width:380px;">
            <div class="modal-head">
                <h3>⚙️ Spielmenü</h3>
                <button type="button" class="close-x" id="btn-close-menu">✕</button>
            </div>
            <div style="display:flex; flex-direction:column; gap:10px;">
                <button type="button" class="glossy-btn glossy-blue" id="menu-hardmode-btn">🎓 Hard-Mode: AUS</button>
                <button type="button" class="glossy-btn glossy-gold" id="menu-restart-btn">↺ Runde neu mischen</button>
                <button type="button" class="glossy-btn glossy-gray" id="menu-lobby-btn">🏠 Zurück zur Lobby</button>
            </div>
        </div>
    </div>

    <!-- MODAL: JSON IMPORTER -->
    <div class="modal-backdrop" id="modal-importer">
        <div class="modal-card">
            <div class="modal-head">
                <div>
                    <h3>📥 JSON-Kartendeck importieren</h3>
                    <div style="font-size:0.78rem; color:#64748b;">Datei ablegen, auswählen oder Rohtext-JSON einfügen</div>
                </div>
                <button type="button" class="close-x" id="btn-close-importer">✕</button>
            </div>

            <div class="dropzone" id="json-dropzone">
                <div style="font-size:1.5rem;">📄</div>
                <div style="font-weight:800; font-size:0.86rem; margin-top:4px;">.json Datei hierher ziehen oder klicken</div>
                <input type="file" id="json-file-input" accept=".json,application/json" style="display:none;">
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label for="json-paste-area" style="font-size:0.78rem; font-weight:800; color:#475569;">Oder JSON direkt einfügen:</label>
                <button type="button" class="glossy-btn glossy-gray glossy-sm" id="btn-copy-prompt">📋 KI-Prompt kopieren</button>
            </div>
            <textarea id="json-paste-area" class="light-textarea" placeholder='{"deck_id": "ddx_...", "title": "DDx: ...", "diseases": [...]}'></textarea>

            <div id="json-feedback"></div>

            <div id="json-preview" style="display:none; margin-top:12px; background:#f0fdf4; border:2px solid #86efac; border-radius:14px; padding:12px;">
                <div style="font-size:0.72rem; font-weight:900; color:#15803d; text-transform:uppercase;">✓ Gültiges Deck erkannt</div>
                <div id="preview-title" style="font-size:1rem; font-weight:900; color:#0f172a; margin:3px 0;"></div>
                <div id="preview-stats" style="font-size:0.78rem; color:#475569; margin-bottom:8px;"></div>
                <input type="text" id="preview-folder" class="light-input" placeholder="Ordnername (z.B. Neurologie)">
                <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:12px; flex-wrap:wrap;">
                    <button type="button" class="glossy-btn glossy-gray glossy-sm" id="btn-save-only">💾 Nur in Bibliothek speichern</button>
                    <button type="button" class="glossy-btn glossy-green glossy-sm" id="btn-save-play">▶ Importieren &amp; direkt spielen</button>
                </div>
            </div>
        </div>
    </div>

    <!-- MODAL: DEBRIEFING / GAME OVER -->
    <div class="modal-backdrop" id="modal-debrief">
        <div class="modal-card" id="modal-debrief-body"></div>
    </div>

    <script>
    (() => {
        'use strict';

        // ==========================================================================
        // 01. KONSTANTEN, KATEGORIEN & ALLE 3 BUILTIN STAATSEXAMENS-DECKS
        // ==========================================================================
        const STORAGE_DECKS_KEY = 'medcheck_solitaire_custom_decks_v1';
        const STORAGE_STATS_KEY = 'medcheck_solitaire_stats_v1';
        const STORAGE_SOUND_KEY = 'medcheck_solitaire_sound_v1';

        const FOUNDATION_COUNT = 4;
        const TABLEAU_COLS = 6;

        const CATEGORY_STYLE = {
            'Pathophysiologie': { color: '#dc2626', bg: '#fee2e2', label: 'Patho', suit: '🧬' },
            'Klinik':           { color: '#059669', bg: '#d1fae5', label: 'Klinik', suit: '🩺' },
            'Diagnostik':       { color: '#7c3aed', bg: '#ede9fe', label: 'Diag.',  suit: '🔬' },
            'Therapie':         { color: '#0284c7', bg: '#e0f2fe', label: 'Ther.',  suit: '💊' },
            'Komplikation':     { color: '#d97706', bg: '#fef3c7', label: 'Kompl.', suit: '⚡' }
        };

        const ACCENT_PALETTE = ['#38bdf8', '#a855f7', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6'];

        const MIXER_PRESETS = {
            easy:   { id: 'easy',   label: 'Einfach (≥ 35)', minCards: 35, targetCards: 38, maxCards: 43 },
            medium: { id: 'medium', label: 'Mittel (~ 50)',  minCards: 46, targetCards: 52, maxCards: 57 },
            hard:   { id: 'hard',   label: 'Schwierig (70)', minCards: 62, targetCards: 68, maxCards: 70 }
        };

        const SKILL_EXTRACTION_PROMPT = `# ROLLE & AUFGABE
Du bist ein medizinischer Facharzt, IMPP/SMPP-Prüfungsarchitekt und Senior Game-Designer für den Spielmodus "Solitaire Associations Journey" in MedCheck. Extrahiere aus dem bereitgestellten medizinischen Fachtext ALLE relevanten Krankheitsbilder und ihre zugehörigen klinischen Fakten zu 100 % vollständig in ein direkt spielbares, syntaktisch valides JSON-Kartendeck.
1. REINES ROHTEXT-JSON: Antworte AUSSCHLIESSLICH mit dem validen JSON-Objekt (Erstes Zeichen {, letztes Zeichen }). KEIN Markdown, KEINE Zitationsmarker wie [1].
2. 4 bis 8 Krankheitsbilder im Array "diseases", jedes mit 5 bis 8 Begriffskarten in "cards".
3. LÄNGEN-LIMIT FÜR "term": Maximal 2 bis 6 Wörter (strikt max. 40 Zeichen!).
4. ANTI-SPOILER-PROTOKOLL FÜR "explanation": Im Feld "explanation" darf NIEMALS der Name, die Abkürzung oder der ICD-10-Code der Krankheit genannt werden!
5. "category" MUSS exakt einer dieser 5 Werte sein: "Pathophysiologie", "Klinik", "Diagnostik", "Therapie", "Komplikation".
6. SCHEMA:
{"deck_id":"ddx_fach_01","title":"DDx: Titel","medical_field":"Fachgebiet","difficulty":"Staatsexamen","description":"1-2 Sätze","diseases":[{"disease_id":"id","name":"Krankheitsbild","icd10":"Code","color_accent":"#38bdf8","clinical_pearl":"Merksatz","cards":[{"term":"Begriff (max. 40 Zeichen)","category":"Diagnostik","explanation":"Spoilerfreie Erklärung"}]}]}`;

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
                medical_field: 'Notfallmedizin',
                folder_name: 'Notfallmedizin',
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

        // ==========================================================================
        // 02. CRISP INLINE VECTOR SVG ICONS
        // ==========================================================================
        const SVG_CROWN_WELL = `<svg class="well-watermark" viewBox="0 0 64 48" fill="none"><path d="M8 38L4 14L20 24L32 8L44 24L60 14L56 38H8Z" fill="#4ade80"/><rect x="8" y="40" width="48" height="5" rx="2.5" fill="#4ade80"/></svg>`;
        const SVG_CROWN_GOLD = `<svg width="16" height="13" viewBox="0 0 64 48" fill="none"><path d="M8 38L4 14L20 24L32 8L44 24L60 14L56 38H8Z" fill="#facc15" stroke="#b45309" stroke-width="3"/><rect x="8" y="40" width="48" height="5" rx="2.5" fill="#facc15"/></svg>`;
        const SVG_BULB = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>`;
        const SVG_UNDO = `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`;
        const SVG_JOKER = `<svg width="26" height="26" viewBox="0 0 32 32" fill="none"><path d="M6 22C6 15 11 10 16 10C21 10 26 15 26 22H6Z" fill="#fde047" stroke="#ffffff" stroke-width="2"/><path d="M16 10L10 4L4 12" stroke="#f87171" stroke-width="3" stroke-linecap="round"/><path d="M16 10L22 4L28 12" stroke="#93c5fd" stroke-width="3" stroke-linecap="round"/><circle cx="4" cy="12" r="2.5" fill="#fde047"/><circle cx="28" cy="12" r="2.5" fill="#fde047"/><circle cx="16" cy="5" r="2.5" fill="#4ade80"/><rect x="5" y="22" width="22" height="4" rx="2" fill="#ffffff"/></svg>`;

        // ==========================================================================
        // 03. STUDIO PROCEDURAL WEB AUDIO SYNTHESIZER
        // ==========================================================================
        const SoundFX = (() => {
            let ctx = null;
            let enabled = localStorage.getItem(STORAGE_SOUND_KEY) !== 'off';

            function getCtx() {
                if (!enabled) return null;
                if (!ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (AC) ctx = new AC();
                }
                if (ctx && ctx.state === 'suspended') ctx.resume();
                return ctx;
            }

            function tone(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
                const c = getCtx();
                if (!c) return;
                const t = c.currentTime + delay;
                const osc = c.createOscillator();
                const g = c.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                osc.connect(g);
                g.connect(c.destination);
                osc.start(t);
                osc.stop(t + dur + 0.02);
            }

            function swish(dur = 0.09, vol = 0.045) {
                const c = getCtx();
                if (!c) return;
                const bufferSize = Math.floor(c.sampleRate * dur);
                const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
                const noise = c.createBufferSource();
                noise.buffer = buffer;
                const filter = c.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1400, c.currentTime);
                filter.frequency.exponentialRampToValueAtTime(2800, c.currentTime + dur);
                const g = c.createGain();
                g.gain.setValueAtTime(vol, c.currentTime);
                g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
                noise.connect(filter);
                filter.connect(g);
                g.connect(c.destination);
                noise.start();
            }

            return {
                isEnabled: () => enabled,
                toggle() {
                    enabled = !enabled;
                    localStorage.setItem(STORAGE_SOUND_KEY, enabled ? 'on' : 'off');
                    if (enabled) this.click();
                    return enabled;
                },
                click() { tone(680, 0.035, 'triangle', 0.05); },
                swish() { swish(0.08, 0.05); },
                place() { tone(240, 0.055, 'sine', 0.05); },
                match(streak = 1) {
                    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
                    const base = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, streak - 1))];
                    tone(base, 0.16, 'triangle', 0.085);
                    tone(base * 1.5, 0.2, 'sine', 0.06, 0.055);
                },
                complete() {
                    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, i * 0.06));
                },
                error() {
                    tone(155, 0.13, 'triangle', 0.07);
                    tone(125, 0.16, 'sine', 0.06, 0.06);
                },
                win() {
                    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.38, 'triangle', 0.09, i * 0.075));
                }
            };
        })();

        // ==========================================================================
        // 04. HiDPI RETINA CANVAS FX ENGINE (ON-DEMAND rAF LOOP)
        // ==========================================================================
        const FX = (() => {
            const canvas = document.getElementById('fx-canvas');
            const ctx = canvas.getContext('2d');
            let width = window.innerWidth;
            let height = window.innerHeight;
            let rafId = null;

            const particles = [];
            const rings = [];
            const confetti = [];
            const floatTexts = [];
            let hintArc = null;
            let dustMotes = [];
            let comboFlowActive = false;

            function resize() {
                const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
                width = window.innerWidth;
                height = window.innerHeight;
                canvas.width = Math.floor(width * dpr);
                canvas.height = Math.floor(height * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }

            window.addEventListener('resize', resize);
            resize();

            function wake() {
                if (!rafId) rafId = requestAnimationFrame(tick);
            }

            function setComboFlow(active) {
                comboFlowActive = active;
                if (active && dustMotes.length < 18) {
                    for (let i = dustMotes.length; i < 18; i++) {
                        dustMotes.push({
                            x: Math.random() * width,
                            y: Math.random() * height,
                            r: 1.2 + Math.random() * 2.2,
                            vy: -0.25 - Math.random() * 0.45,
                            phase: Math.random() * Math.PI * 2
                        });
                    }
                    wake();
                } else if (!active) {
                    dustMotes = [];
                }
            }

            function drawStar(x, y, r, color, alpha) {
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = color;
                ctx.translate(x, y);
                ctx.beginPath();
                for (let i = 0; i < 4; i++) {
                    const ang = (i * Math.PI) / 2;
                    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
                    ctx.lineTo(Math.cos(ang + Math.PI / 4) * (r * 0.35), Math.sin(ang + Math.PI / 4) * (r * 0.35));
                }
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            function burst(x, y, color = '#fde047', label = '', isGrand = false) {
                rings.push({ x, y, r: 10, maxR: isGrand ? 115 : 64, color, alpha: 0.95 });
                const count = isGrand ? 34 : 16;
                const palette = [color, '#ffffff', '#fde047', '#4ade80'];
                for (let i = 0; i < count; i++) {
                    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
                    const spd = (isGrand ? 3.5 : 2.1) + Math.random() * (isGrand ? 5.2 : 3.2);
                    particles.push({
                        x, y,
                        vx: Math.cos(ang) * spd,
                        vy: Math.sin(ang) * spd - (isGrand ? 2.2 : 0.8),
                        r: (isGrand ? 6 : 4.2) + Math.random() * 3.5,
                        color: palette[i % palette.length],
                        alpha: 1,
                        decay: isGrand ? 0.018 : 0.026,
                        star: i % 2 === 0
                    });
                }
                if (label) {
                    floatTexts.push({ x, y: Math.max(60, y - 14), text: label, alpha: 1, vy: -1.15, isGrand });
                }
                wake();
            }

            function trail(x, y, color = '#fde047') {
                particles.push({
                    x: x + (Math.random() - 0.5) * 14,
                    y: y + (Math.random() - 0.5) * 14,
                    vx: (Math.random() - 0.5) * 0.8,
                    vy: (Math.random() - 0.5) * 0.8,
                    r: 3 + Math.random() * 3.5,
                    color,
                    alpha: 0.9,
                    decay: 0.045,
                    star: true
                });
                wake();
            }

            function showHintArc(fromRect, toRect) {
                if (!fromRect || !toRect) return;
                hintArc = {
                    x1: fromRect.left + fromRect.width / 2,
                    y1: fromRect.top + fromRect.height / 2,
                    x2: toRect.left + toRect.width / 2,
                    y2: toRect.top + toRect.height / 2,
                    start: performance.now(),
                    duration: 3500
                };
                wake();
            }

            function clearHintArc() {
                hintArc = null;
            }

            function victoryConfetti() {
                const colors = ['#fde047', '#4ade80', '#38bdf8', '#f472b6', '#fb923c', '#ffffff'];
                for (let i = 0; i < 95; i++) {
                    confetti.push({
                        x: width * (0.15 + Math.random() * 0.7),
                        y: height * 0.35 + (Math.random() - 0.5) * 80,
                        vx: (Math.random() - 0.5) * 10,
                        vy: -6 - Math.random() * 8,
                        w: 6 + Math.random() * 6,
                        h: 4 + Math.random() * 4,
                        rot: Math.random() * Math.PI * 2,
                        vrot: (Math.random() - 0.5) * 0.25,
                        color: colors[i % colors.length],
                        alpha: 1
                    });
                }
                wake();
            }

            function tick(now) {
                ctx.clearRect(0, 0, width, height);

                // Ambient Combo Dust Motes
                if (comboFlowActive) {
                    for (const m of dustMotes) {
                        m.y += m.vy;
                        m.x += Math.sin(now * 0.0015 + m.phase) * 0.35;
                        if (m.y < -10) { m.y = height + 10; m.x = Math.random() * width; }
                        ctx.save();
                        ctx.globalAlpha = 0.28 + Math.sin(now * 0.003 + m.phase) * 0.16;
                        ctx.fillStyle = '#fde047';
                        ctx.beginPath();
                        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                }

                // Shockwave Rings
                for (let i = rings.length - 1; i >= 0; i--) {
                    const r = rings[i];
                    r.r += (r.maxR - r.r) * 0.16;
                    r.alpha -= 0.036;
                    if (r.alpha <= 0) { rings.splice(i, 1); continue; }
                    ctx.save();
                    ctx.globalAlpha = r.alpha;
                    ctx.strokeStyle = r.color;
                    ctx.lineWidth = 3.5;
                    ctx.beginPath();
                    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                // Sparkle Particles
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.08;
                    p.alpha -= p.decay;
                    if (p.alpha <= 0) { particles.splice(i, 1); continue; }
                    if (p.star) drawStar(p.x, p.y, p.r, p.color, p.alpha);
                    else {
                        ctx.save();
                        ctx.globalAlpha = p.alpha;
                        ctx.fillStyle = p.color;
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                }

                // Victory Confetti
                for (let i = confetti.length - 1; i >= 0; i--) {
                    const c = confetti[i];
                    c.x += c.vx;
                    c.y += c.vy;
                    c.vy += 0.22;
                    c.vx *= 0.99;
                    c.rot += c.vrot;
                    if (c.y > height + 30) { confetti.splice(i, 1); continue; }
                    ctx.save();
                    ctx.translate(c.x, c.y);
                    ctx.rotate(c.rot);
                    ctx.fillStyle = c.color;
                    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
                    ctx.restore();
                }

                // Floating Score Badges
                for (let i = floatTexts.length - 1; i >= 0; i--) {
                    const f = floatTexts[i];
                    f.y += f.vy;
                    f.alpha -= 0.017;
                    if (f.alpha <= 0) { floatTexts.splice(i, 1); continue; }
                    ctx.save();
                    ctx.globalAlpha = Math.min(1, f.alpha * 1.4);
                    ctx.font = `700 ${f.isGrand ? 18 : 15}px Fredoka, Nunito, sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.lineWidth = 4;
                    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
                    ctx.strokeText(f.text, f.x, f.y);
                    ctx.fillStyle = f.isGrand ? '#fde047' : '#ffffff';
                    ctx.fillText(f.text, f.x, f.y);
                    ctx.restore();
                }

                // Smart Hint Animated Arc
                if (hintArc) {
                    const elapsed = now - hintArc.start;
                    if (elapsed >= hintArc.duration) {
                        hintArc = null;
                    } else {
                        const fade = elapsed > hintArc.duration - 500 ? (hintArc.duration - elapsed) / 500 : 1;
                        const mx = (hintArc.x1 + hintArc.x2) / 2;
                        const my = Math.min(hintArc.y1, hintArc.y2) - 70;
                        ctx.save();
                        ctx.globalAlpha = fade * 0.92;
                        ctx.strokeStyle = '#fde047';
                        ctx.lineWidth = 4;
                        ctx.setLineDash([10, 8]);
                        ctx.lineDashOffset = -(elapsed * 0.045);
                        ctx.shadowColor = '#facc15';
                        ctx.shadowBlur = 12;
                        ctx.beginPath();
                        ctx.moveTo(hintArc.x1, hintArc.y1);
                        ctx.quadraticCurveTo(mx, my, hintArc.x2, hintArc.y2);
                        ctx.stroke();

                        // Traveling light orb along quadratic curve
                        const t = (elapsed % 1100) / 1100;
                        const ox = (1 - t) * (1 - t) * hintArc.x1 + 2 * (1 - t) * t * mx + t * t * hintArc.x2;
                        const oy = (1 - t) * (1 - t) * hintArc.y1 + 2 * (1 - t) * t * my + t * t * hintArc.y2;
                        drawStar(ox, oy, 11, '#ffffff', fade);
                        ctx.restore();
                    }
                }

                if (particles.length || rings.length || confetti.length || floatTexts.length || hintArc || comboFlowActive) {
                    rafId = requestAnimationFrame(tick);
                } else {
                    rafId = null;
                }
            }

            return { burst, trail, showHintArc, clearHintArc, victoryConfetti, setComboFlow };
        })();

        // ==========================================================================
        // 05. DYNAMIC 100dvh LAYOUT ENGINE (ZERO SCROLL ON DESKTOP & MOBILE)
        // ==========================================================================
        function updateBoardMetrics() {
            if (viewMode !== 'game') return;
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const padX = vw < 540 ? 12 : 32;
            const gap = vw < 540 ? 4 : vw < 760 ? 7 : 10;
            const maxW = Math.min(860, vw - padX);

            // Width-constrained card width
            let cardW = Math.floor((maxW - gap * 5) / 6);

            // Height-constrained card width (topbar ~64, dock ~72, margins ~24)
            const availH = vh - 164;
            const maxCardH = availH / 2.65;
            const cardWFromH = Math.floor(maxCardH / 1.4);
            cardW = Math.max(48, Math.min(cardW, cardWFromH, 128));
            const cardH = Math.round(cardW * 1.4);

            // Dynamic cascade offsets so tallest 6-card column fits cleanly
            const tableauAvail = Math.max(cardH + 40, availH - cardH - 18);
            const downOff = Math.max(7, Math.min(15, Math.floor((tableauAvail - cardH) / 6.2)));
            const upOff = Math.max(16, Math.min(28, Math.floor(downOff * 1.95)));

            const rootStyle = document.documentElement.style;
            rootStyle.setProperty('--card-w', `${cardW}px`);
            rootStyle.setProperty('--card-h', `${cardH}px`);
            rootStyle.setProperty('--col-gap', `${gap}px`);
            rootStyle.setProperty('--down-offset', `${downOff}px`);
            rootStyle.setProperty('--up-offset', `${upOff}px`);
        }

        window.addEventListener('resize', updateBoardMetrics);

        // ==========================================================================
        // 06. RUNTIME STATE & PERSISTENZ
        // ==========================================================================
        let viewMode = 'lobby';
        let activeDeck = null;
        let hardMode = false;
        let mixerDifficulty = 'easy';
        let lobbyFolder = 'ALL';
        let lobbySearch = '';
        let parsedImportDecks = [];
        let isAnimatingFlight = false;
        let newlyFlippedUids = new Set();
        let landedUid = null;
        let movesJustPopped = false;

        let gameState = {
            movesLeft: 0, maxMoves: 0, overtimeUsed: false, score: 0,
            comboStreak: 0, maxCombo: 0, correctAttempts: 0, wrongAttempts: 0, mistakes: [],
            hintsLeft: 2, jokersLeft: 1,
            foundations: Array(FOUNDATION_COUNT).fill(null),
            completedDiseases: [],
            tableau: Array.from({ length: TABLEAU_COLS }, () => []),
            stock: [], waste: [],
            selectedSource: null, hintHighlightIds: [], historyStack: []
        };

        // Spring-Interpolated Drag State
        let drag = {
            active: false, hasMoved: false, source: null, originEl: null, originRect: null,
            ghostEl: null, startX: 0, startY: 0, offsetX: 0, offsetY: 0,
            targetX: 0, targetY: 0, curX: 0, curY: 0, vx: 0, rafId: null,
            lastTapTime: 0, lastTapUid: null
        };

        const getCustomDecks = () => { try { return JSON.parse(localStorage.getItem(STORAGE_DECKS_KEY) || '[]'); } catch (_e) { return []; } };
        const saveCustomDecks = (l) => { try { localStorage.setItem(STORAGE_DECKS_KEY, JSON.stringify(l)); } catch (_e) {} };
        const getAllDecks = () => {
            const custom = getCustomDecks();
            const ids = new Set(custom.map(d => d.deck_id));
            return [...custom, ...BUILTIN_DECKS.filter(d => !ids.has(d.deck_id))];
        };
        const getStats = () => { try { return JSON.parse(localStorage.getItem(STORAGE_STATS_KEY) || '{}'); } catch (_e) { return {}; } };
        const recordWin = (deckId, score) => {
            const st = getStats();
            const prev = st[deckId] || { wins: 0, bestScore: 0 };
            st[deckId] = { wins: prev.wins + 1, bestScore: Math.max(prev.bestScore, score) };
            try { localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(st)); } catch (_e) {}
        };

        const escapeHtml = (s) => s ? String(s).replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t])) : '';
        const shuffle = (arr) => {
            const c = [...arr];
            for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
            return c;
        };

        function showToast(html, type = 'neutral') {
            const wrap = document.getElementById('toast-wrap');
            if (!wrap) return;
            const el = document.createElement('div');
            el.className = `toast-pill ${type}`;
            el.innerHTML = html;
            wrap.appendChild(el);
            while (wrap.children.length > 2) wrap.firstChild.remove();
            setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.25s'; setTimeout(() => el.remove(), 260); }, 3200);
        }

        function copyText(text) {
            const ta = document.createElement('textarea');
            ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); showToast('📋 KI-Prompt in die Zwischenablage kopiert!', 'positive'); }
            catch (_e) { showToast('Kopieren fehlgeschlagen.', 'negative'); }
            ta.remove();
        }

        // ==========================================================================
        // 07. TRUE FLIP PARABOLIC CARD FLIGHT ANIMATION
        // ==========================================================================
        function flyCard(fromRect, toRect, cardHtml, accentColor, onArrive) {
            if (!fromRect || !toRect) { onArrive(); return; }
            isAnimatingFlight = true;
            const wrapper = document.createElement('div');
            wrapper.innerHTML = cardHtml.trim();
            const ghost = wrapper.firstElementChild;
            ghost.classList.add('drag-ghost');
            ghost.style.left = `${fromRect.left}px`;
            ghost.style.top = `${fromRect.top}px`;
            ghost.style.width = `${fromRect.width}px`;
            ghost.style.height = `${fromRect.height}px`;
            document.body.appendChild(ghost);

            const dx = toRect.left - fromRect.left;
            const dy = toRect.top - fromRect.top;
            const dur = 260;
            const start = performance.now();
            SoundFX.swish();

            function step(now) {
                const t = Math.min(1, (now - start) / dur);
                const ease = 1 - Math.pow(1 - t, 3);
                const arcY = -Math.sin(t * Math.PI) * 38;
                const x = dx * ease;
                const y = dy * ease + arcY;
                const scale = 1 + Math.sin(t * Math.PI) * 0.08;
                const rot = Math.sin(t * Math.PI) * (dx >= 0 ? 5 : -5);
                ghost.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rot}deg)`;
                if (t < 0.9 && Math.random() < 0.55) {
                    FX.trail(fromRect.left + x + fromRect.width / 2, fromRect.top + y + fromRect.height / 2, accentColor || '#fde047');
                }
                if (t < 1) {
                    requestAnimationFrame(step);
                } else {
                    ghost.remove();
                    isAnimatingFlight = false;
                    onArrive();
                }
            }
            requestAnimationFrame(step);
        }

        // ==========================================================================
        // 08. SPOILER-FREE INSPECT & COMPLETED TROPHY DRAWER
        // ==========================================================================
        function spoilerFree(text, icd) {
            if (!text) return 'Klinischer Befund im Rahmen der Differentialdiagnose.';
            let clean = String(text);
            (activeDeck?.diseases || []).forEach(d => {
                const n = (d.name || '').trim();
                if (!n) return;
                clean = clean.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[Gesuchte Entität]');
                n.split(/[\(\)\/–-]/).map(x => x.trim()).filter(x => x.length >= 3).forEach(p => {
                    clean = clean.replace(new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), '[Gesuchte Entität]');
                });
            });
            if (icd && icd.length >= 3) clean = clean.replace(new RegExp(icd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[ICD-10]');
            return clean;
        }

        function findCard(uid) {
            for (const w of gameState.waste) if (w.uid === uid) return w;
            for (const f of gameState.foundations) if (f && f.uid === uid) return f;
            for (const col of gameState.tableau) {
                const c = col.find(x => x.uid === uid && x.faceUp);
                if (c) return c;
            }
            return null;
        }

        function openInspect(card) {
            if (!card) return;
            const modal = document.getElementById('modal-inspect');
            const body = document.getElementById('modal-inspect-body');
            if (card.isCategoryCard) {
                const coll = card.collectedTerms || [];
                body.innerHTML = `
                    <div class="modal-head">
                        <div>
                            <span class="icd-pill">👑 ${escapeHtml(card.icd10 || 'DDx')}</span>
                            <h3 style="margin-top:6px;">${escapeHtml(card.diseaseName)}</h3>
                        </div>
                        <button type="button" class="close-x" id="ins-close">✕</button>
                    </div>
                    <div style="background:#fffbeb; border:2px solid #fde047; border-radius:14px; padding:12px; margin-bottom:12px; font-size:0.84rem; line-height:1.5;">
                        <strong>📘 Clinical Pearl:</strong><br>${escapeHtml(card.clinicalPearl || 'Sammle alle zugehörigen Karten auf dieser Diagnose.')}
                    </div>
                    <div style="font-size:0.8rem; color:#64748b; margin-bottom:8px;">Gesammelt: <strong>${coll.length} / ${card.totalRequired}</strong></div>
                    ${coll.map(t => `<div style="padding:7px 10px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:6px; font-size:0.8rem;"><strong>${escapeHtml(t.term)}</strong> <span style="color:#64748b;">(${escapeHtml(t.category)})</span></div>`).join('')}
                `;
            } else {
                const bundle = [{ term: card.term, category: card.category, explanation: card.explanation }, ...(card.stackedCards || [])];
                body.innerHTML = `
                    <div class="modal-head">
                        <div>
                            <div style="font-size:0.72rem; font-weight:900; color:#0284c7; text-transform:uppercase;">ⓘ Spoilerfreie Karten-Info</div>
                            <h3 style="margin-top:2px;">${bundle.length > 1 ? `Gebündelter ${bundle.length}er Stack` : escapeHtml(card.term)}</h3>
                        </div>
                        <button type="button" class="close-x" id="ins-close">✕</button>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:8px; max-height:52vh; overflow-y:auto;">
                        ${bundle.map((it, i) => {
                            const st = CATEGORY_STYLE[it.category] || CATEGORY_STYLE['Klinik'];
                            return `
                                <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-left:4px solid ${st.color}; border-radius:12px; padding:10px 12px;">
                                    <div style="display:flex; justify-content:space-between; gap:6px; margin-bottom:4px;">
                                        <strong style="font-size:0.86rem;">${st.suit} ${i + 1}. ${escapeHtml(it.term)}</strong>
                                        <span class="cat-pill" style="background:${st.bg}; color:${st.color};">${escapeHtml(it.category)}</span>
                                    </div>
                                    <div style="font-size:0.82rem; color:#475569; line-height:1.5;">${escapeHtml(spoilerFree(it.explanation, ''))}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                    <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:0.74rem; color:#64748b;">🔒 Ziel-Erkrankung bleibt verdeckt</span>
                        <button type="button" class="glossy-btn glossy-blue glossy-sm" id="ins-ok">Verstanden</button>
                    </div>
                `;
            }
            modal.classList.add('open');
            const close = () => modal.classList.remove('open');
            document.getElementById('ins-close')?.addEventListener('click', close);
            document.getElementById('ins-ok')?.addEventListener('click', close);
        }

        function openTrophyDrawer() {
            const modal = document.getElementById('modal-inspect');
            const body = document.getElementById('modal-inspect-body');
            const done = gameState.completedDiseases;
            body.innerHTML = `
                <div class="modal-head">
                    <h3>🏆 Abgeschlossene Diagnosen (${done.length}/${(activeDeck?.diseases || []).length})</h3>
                    <button type="button" class="close-x" id="ins-close">✕</button>
                </div>
                ${done.length === 0 ? `<div style="text-align:center; padding:18px 8px; color:#64748b; font-size:0.88rem;">Noch keine Diagnose vollständig gesammelt. Lege eine goldene 👑 Karte in einen oberen Ziel-Slot!</div>` : `
                    <div style="display:flex; flex-direction:column; gap:10px; max-height:58vh; overflow-y:auto;">
                        ${done.map(d => `
                            <div style="background:#fffbeb; border:1.5px solid #fde047; border-left:5px solid ${d.accent || '#d97706'}; border-radius:14px; padding:12px;">
                                <div style="font-weight:900; font-size:0.95rem; color:#0f172a;">👑 ${escapeHtml(d.diseaseName)} <span class="icd-pill">${escapeHtml(d.icd10 || 'DDx')}</span></div>
                                <div style="font-size:0.82rem; color:#475569; margin-top:4px; line-height:1.45;">${escapeHtml(d.clinicalPearl || '')}</div>
                            </div>
                        `).join('')}
                    </div>
                `}
            `;
            modal.classList.add('open');
            document.getElementById('ins-close')?.addEventListener('click', () => modal.classList.remove('open'));
        }

        // ==========================================================================
        // 09. JSON IMPORTER & EXPORT (SINGLE DECK OR ARRAY OF DECKS)
        // ==========================================================================
        function normalizeDeck(obj, idxOffset = 0) {
            if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'Jedes Deck muss ein JSON-Objekt { ... } sein.' };
            if (!obj.title) return { ok: false, error: 'Pflichtfeld "title" fehlt.' };
            if (!Array.isArray(obj.diseases) || obj.diseases.length < 2) return { ok: false, error: '"diseases" benötigt mindestens 2 Krankheitsbilder.' };

            let totalTerms = 0;
            const normDiseases = [];
            for (let i = 0; i < obj.diseases.length; i++) {
                const d = obj.diseases[i];
                if (!d || !d.name || !Array.isArray(d.cards) || d.cards.length === 0) {
                    return { ok: false, error: `Krankheitsbild #${i + 1} benötigt "name" und "cards".` };
                }
                const cards = d.cards.filter(c => c && c.term).map(c => ({
                    term: String(c.term).trim(),
                    category: CATEGORY_STYLE[c.category] ? c.category : 'Klinik',
                    explanation: String(c.explanation || '').trim()
                }));
                if (!cards.length) return { ok: false, error: `Keine gültigen Karten in „${d.name}“.` };
                totalTerms += cards.length;
                normDiseases.push({
                    disease_id: String(d.disease_id || `dis_${i}_${Date.now()}`),
                    name: String(d.name).trim(),
                    icd10: String(d.icd10 || 'DDx').trim(),
                    color_accent: d.color_accent || ACCENT_PALETTE[i % ACCENT_PALETTE.length],
                    clinical_pearl: String(d.clinical_pearl || '').trim(),
                    cards
                });
            }

            return {
                ok: true,
                totalCards: normDiseases.length + totalTerms,
                deck: {
                    deck_id: String(obj.deck_id || `custom_${Date.now()}_${idxOffset}`),
                    title: String(obj.title).trim(),
                    medical_field: String(obj.medical_field || obj.folder_name || 'Eigene Decks').trim(),
                    folder_name: String(obj.folder_name || obj.medical_field || 'Eigene Decks').trim(),
                    difficulty: String(obj.difficulty || 'Staatsexamen'),
                    description: String(obj.description || `${normDiseases.length} Krankheitsbilder • ${totalTerms} Begriffe`),
                    is_builtin: false,
                    diseases: normDiseases
                }
            };
        }

        function updateJsonPreview(raw) {
            const fb = document.getElementById('json-feedback');
            const pv = document.getElementById('json-preview');
            if (!raw || !raw.trim()) { parsedImportDecks = []; fb.innerHTML = ''; pv.style.display = 'none'; return; }
            const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
            let parsed;
            try { parsed = JSON.parse(cleaned); } catch (e) {
                parsedImportDecks = [];
                fb.innerHTML = `<div style="margin-top:8px; padding:10px; border-radius:12px; background:#fef2f2; border:1.5px solid #fca5a5; color:#b91c1c; font-size:0.8rem; font-weight:700;">⚠️ JSON-Syntaxfehler: ${escapeHtml(e.message)}</div>`;
                pv.style.display = 'none';
                return;
            }

            const arr = Array.isArray(parsed) ? parsed : [parsed];
            const valid = [];
            let totalCards = 0;
            for (let i = 0; i < arr.length; i++) {
                const res = normalizeDeck(arr[i], i);
                if (!res.ok) {
                    parsedImportDecks = [];
                    fb.innerHTML = `<div style="margin-top:8px; padding:10px; border-radius:12px; background:#fef2f2; border:1.5px solid #fca5a5; color:#b91c1c; font-size:0.8rem; font-weight:700;">⚠️ ${escapeHtml(res.error)}</div>`;
                    pv.style.display = 'none';
                    return;
                }
                valid.push(res.deck);
                totalCards += res.totalCards;
            }

            parsedImportDecks = valid;
            fb.innerHTML = '';
            pv.style.display = 'block';
            document.getElementById('preview-title').textContent = valid.length === 1 ? valid[0].title : `${valid.length} Kartendecks erkannt`;
            document.getElementById('preview-stats').textContent = `${valid.reduce((s, d) => s + d.diseases.length, 0)} Krankheitsbilder • ${totalCards} Spielkarten`;
            document.getElementById('preview-folder').value = valid[0].folder_name;
        }

        function saveImported(andPlay) {
            if (!parsedImportDecks.length) return;
            const folder = document.getElementById('preview-folder').value.trim() || 'Eigene Decks';
            const list = getCustomDecks();
            parsedImportDecks.forEach(d => {
                d.folder_name = folder;
                d.medical_field = folder;
                const idx = list.findIndex(x => x.deck_id === d.deck_id);
                if (idx !== -1) list[idx] = d; else list.unshift(d);
            });
            saveCustomDecks(list);
            const firstDeck = parsedImportDecks[0];

            document.getElementById('modal-importer').classList.remove('open');
            document.getElementById('json-paste-area').value = '';
            updateJsonPreview('');
            showToast(`✓ <strong>${escapeHtml(firstDeck.title)}</strong> importiert!`, 'positive');
            if (andPlay) startGame(firstDeck); else renderApp();
        }

        function exportDeck(deckId) {
            const d = getAllDecks().find(x => x.deck_id === deckId);
            if (!d) return;
            const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `${d.deck_id}.json`;
            document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
        }

        // ==========================================================================
        // 10. GAME SETUP, MIXER & RULES ENGINE
        // ==========================================================================
        function staircaseSizes(cols, maxCards) {
            const sizes = Array(cols).fill(0);
            let used = 0;
            for (let pass = 0; pass < cols; pass++) {
                for (let c = pass; c < cols; c++) {
                    if (used < maxCards) { sizes[c]++; used++; }
                }
            }
            return sizes;
        }

        function startRandom() {
            const all = getAllDecks();
            if (!all.length) return;
            const pick = all[Math.floor(Math.random() * all.length)];
            startGame(pick);
            showToast(`🎲 Zufälliges Deck: <strong>${escapeHtml(pick.title)}</strong>`, 'positive');
        }

        function startMixer(diffKey) {
            const diff = MIXER_PRESETS[diffKey || mixerDifficulty] || MIXER_PRESETS.easy;
            const map = new Map();
            getAllDecks().forEach(deck => (deck.diseases || []).forEach(dis => {
                if (dis?.name && Array.isArray(dis.cards)) {
                    const k = dis.name.trim().toLowerCase();
                    if (!map.has(k)) map.set(k, JSON.parse(JSON.stringify(dis)));
                }
            }));
            const pool = shuffle(Array.from(map.values()));
            const chosen = [];
            let sum = 0;
            for (const dis of pool) {
                dis.cards = shuffle(dis.cards).slice(0, 7);
                const w = 1 + dis.cards.length;
                if (sum + w <= diff.maxCards) { chosen.push(dis); sum += w; }
                else if (sum < diff.minCards) {
                    dis.cards = dis.cards.slice(0, Math.max(4, diff.targetCards - sum - 1));
                    chosen.push(dis); sum += 1 + dis.cards.length; break;
                }
                if (sum >= diff.targetCards && sum >= diff.minCards) break;
            }
            chosen.forEach((d, i) => { d.disease_id = `mix_${i}_${Date.now()}`; d.color_accent = ACCENT_PALETTE[i % ACCENT_PALETTE.length]; });
            startGame({
                deck_id: `mixed_${diff.id}`,
                title: `🔀 DDx-Mixer (${diff.label})`,
                medical_field: 'Mix', folder_name: 'Mix',
                is_virtual_mix: true, mixer_difficulty: diff.id,
                diseases: chosen
            });
        }

        function startGame(deckTemplate) {
            if (!deckTemplate) return;
            activeDeck = JSON.parse(JSON.stringify(deckTemplate));
            viewMode = 'game';
            document.body.className = 'mode-game';
            FX.clearHintArc();
            FX.setComboFlow(false);
            newlyFlippedUids.clear();
            landedUid = null;

            const shuffledDis = shuffle(activeDeck.diseases || []);
            const waves = [];
            const guaranteedCats = [];

            shuffledDis.forEach((dis, idx) => {
                const wIdx = Math.floor(idx / 3);
                if (!waves[wIdx]) waves[wIdx] = { cats: [], terms: [] };
                const dId = dis.disease_id || `dis_${idx}`;
                const accent = dis.color_accent || ACCENT_PALETTE[idx % ACCENT_PALETTE.length];

                const catObj = {
                    uid: `cat_${dId}`, isCategoryCard: true, diseaseId: dId,
                    diseaseName: dis.name, icd10: dis.icd10 || '', accent,
                    clinicalPearl: dis.clinical_pearl || '',
                    totalRequired: (dis.cards || []).length, collectedTerms: [], faceUp: false
                };
                if (idx < 2) guaranteedCats.push(catObj); else waves[wIdx].cats.push(catObj);

                (dis.cards || []).forEach((c, cIdx) => {
                    waves[wIdx].terms.push({
                        uid: `term_${dId}_${cIdx}`, isCategoryCard: false, diseaseId: dId,
                        diseaseName: dis.name, accent, term: c.term,
                        category: c.category || 'Klinik', explanation: c.explanation || '',
                        stackedCards: [], faceUp: false
                    });
                });
            });

            const pool = [];
            waves.forEach(w => pool.push(...shuffle([...w.cats, ...w.terms])));

            const tableau = Array.from({ length: TABLEAU_COLS }, () => []);
            const totalCards = guaranteedCats.length + pool.length;
            const maxTab = Math.min(21, Math.max(TABLEAU_COLS, pool.length + (guaranteedCats[0] ? 1 : 0) - 2));
            const sizes = staircaseSizes(TABLEAU_COLS, maxTab);
            const openCatCol = Math.floor(Math.random() * TABLEAU_COLS);

            for (let col = 0; col < TABLEAU_COLS; col++) {
                const target = sizes[col];
                for (let d = 0; d < Math.max(0, target - 1); d++) {
                    const card = pool.shift();
                    if (card) { card.faceUp = false; tableau[col].push(card); }
                }
                if (target > 0) {
                    if (col === openCatCol && guaranteedCats[0]) {
                        guaranteedCats[0].faceUp = true; tableau[col].push(guaranteedCats[0]);
                    } else {
                        const top = pool.shift();
                        if (top) { top.faceUp = true; tableau[col].push(top); }
                    }
                }
            }

            const stock = [...pool];
            if (guaranteedCats[1]) stock.splice(Math.min(stock.length, 1), 0, guaranteedCats[1]);
            stock.forEach(c => { c.faceUp = false; });

            const tabCount = tableau.reduce((s, c) => s + c.length, 0);
            const maxMoves = tabCount + (stock.length * 2) + Math.max(3, Math.round(totalCards * 0.12));

            gameState = {
                movesLeft: maxMoves, maxMoves, overtimeUsed: false, score: 0,
                comboStreak: 0, maxCombo: 0, correctAttempts: 0, wrongAttempts: 0, mistakes: [],
                hintsLeft: totalCards >= 60 ? 4 : totalCards >= 45 ? 3 : 2,
                jokersLeft: totalCards >= 45 ? 2 : 1,
                foundations: Array(FOUNDATION_COUNT).fill(null),
                completedDiseases: [], tableau, stock, waste: [],
                selectedSource: null, hintHighlightIds: [], historyStack: []
            };

            updateBoardMetrics();
            renderApp();
            SoundFX.swish();
        }

        function saveSnap() {
            gameState.historyStack.push(JSON.stringify({
                movesLeft: gameState.movesLeft, score: gameState.score, comboStreak: gameState.comboStreak,
                foundations: gameState.foundations, completedDiseases: gameState.completedDiseases,
                tableau: gameState.tableau, stock: gameState.stock, waste: gameState.waste
            }));
            if (gameState.historyStack.length > 25) gameState.historyStack.shift();
        }

        function undoMove() {
            if (isAnimatingFlight || !gameState.historyStack.length) {
                if (!gameState.historyStack.length) showToast('Kein Zug zum Rückgängigmachen.', 'neutral');
                return;
            }
            Object.assign(gameState, JSON.parse(gameState.historyStack.pop()));
            gameState.selectedSource = null;
            gameState.hintHighlightIds = [];
            FX.clearHintArc();
            FX.setComboFlow(gameState.comboStreak >= 3);
            SoundFX.place();
            renderApp();
        }

        function getPlayable(src) {
            if (!src) return null;
            if (src.zone === 'waste') return gameState.waste[gameState.waste.length - 1] || null;
            if (src.zone === 'tableau') { const c = gameState.tableau[src.colIdx]; return c?.length ? c[c.length - 1] : null; }
            return null;
        }

        function popPlayable(src) {
            if (src.zone === 'waste') return gameState.waste.pop();
            if (src.zone === 'tableau') {
                const col = gameState.tableau[src.colIdx];
                const rem = col.pop();
                if (col.length > 0 && !col[col.length - 1].faceUp) {
                    col[col.length - 1].faceUp = true;
                    newlyFlippedUids.add(col[col.length - 1].uid);
                    gameState.score += 5;
                }
                return rem;
            }
            return null;
        }

        function decrementMoves() {
            gameState.movesLeft = Math.max(0, gameState.movesLeft - 1);
            movesJustPopped = true;
        }

        function drawStock() {
            if (isAnimatingFlight) return;
            if (gameState.movesLeft <= 0) { checkGameOver(); return; }
            gameState.selectedSource = null; gameState.hintHighlightIds = []; FX.clearHintArc(); newlyFlippedUids.clear();

            if (gameState.stock.length > 0) {
                const stockEl = document.getElementById('btn-stock-draw');
                const wasteEl = document.querySelector('.waste-zone');
                const cardPreview = gameState.stock[0];
                const fromR = stockEl?.getBoundingClientRect();
                const toR = wasteEl?.getBoundingClientRect();

                flyCard(fromR, toR, renderCard({ ...cardPreview, faceUp: true }), cardPreview.accent, () => {
                    saveSnap();
                    const card = gameState.stock.shift();
                    card.faceUp = true;
                    landedUid = card.uid;
                    gameState.waste.push(card);
                    decrementMoves();
                    SoundFX.place();
                    renderApp();
                    checkGameOver();
                });
            } else if (gameState.waste.length > 0) {
                saveSnap();
                gameState.stock = gameState.waste.reverse().map(c => ({ ...c, faceUp: false }));
                gameState.waste = [];
                decrementMoves();
                SoundFX.swish();
                showToast('Nachziehstapel wiederhergestellt (-1 Zug)', 'neutral');
                renderApp();
                checkGameOver();
            }
        }

        function wrongMove(msg, el, cardObj = null, wrongDis = null) {
            gameState.comboStreak = 0;
            FX.setComboFlow(false);
            gameState.wrongAttempts++;
            if (hardMode) decrementMoves();
            if (cardObj && !cardObj.isCategoryCard && wrongDis && !gameState.mistakes.some(m => m.term === cardObj.term)) {
                gameState.mistakes.push({ term: cardObj.term, correctDisease: cardObj.diseaseName, explanation: cardObj.explanation });
            }
            SoundFX.error();
            if (el) { el.classList.remove('anim-shake'); void el.offsetWidth; el.classList.add('anim-shake'); setTimeout(() => el.classList.remove('anim-shake'), 420); }
            showToast(msg, 'negative');
            gameState.selectedSource = null;
            renderApp();
            checkGameOver();
        }

        function checkFoundationDone(idx, rect) {
            const slot = gameState.foundations[idx];
            if (!slot || slot.collectedTerms.length < slot.totalRequired) return false;
            gameState.completedDiseases.push(slot);
            gameState.foundations[idx] = null;
            gameState.score += hardMode ? 250 : 200;
            SoundFX.complete();
            if (rect) FX.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, slot.accent || '#fde047', `👑 ${slot.diseaseName} komplett!`, true);
            return true;
        }

        function moveToFoundation(src, idx, withFlight = false) {
            const card = getPlayable(src);
            if (!card) return false;
            const slot = gameState.foundations[idx];
            const el = document.querySelector(`[data-foundation-idx="${idx}"]`);
            const rect = el?.getBoundingClientRect();
            const pen = hardMode ? '(-1 Zug)' : '';

            if (!slot && !card.isCategoryCard) {
                wrongMove(`In einen freien Ziel-Slot oben muss zuerst eine goldene <strong>👑 Krankheitsbild-Karte</strong>! ${pen}`, el);
                return false;
            }
            if (slot && card.isCategoryCard) {
                wrongMove(`Dieser Slot ist bereits durch <strong>${escapeHtml(slot.diseaseName)}</strong> belegt. ${pen}`, el);
                return false;
            }
            if (slot && card.diseaseId !== slot.diseaseId) {
                wrongMove(`„${escapeHtml(card.term)}“ gehört <u>nicht</u> zu <strong>${escapeHtml(slot.diseaseName)}</strong>. Nutze <strong>ⓘ</strong>! ${pen}`, el, card, slot.diseaseName);
                return false;
            }

            const execute = () => {
                saveSnap(); newlyFlippedUids.clear(); FX.clearHintArc();
                const moved = popPlayable(src);
                decrementMoves();
                gameState.comboStreak++;
                gameState.maxCombo = Math.max(gameState.maxCombo, gameState.comboStreak);
                gameState.correctAttempts++;
                FX.setComboFlow(gameState.comboStreak >= 3);
                gameState.selectedSource = null; gameState.hintHighlightIds = [];

                if (!slot) {
                    gameState.foundations[idx] = moved;
                    landedUid = moved.uid;
                    gameState.score += hardMode ? 65 : 50;
                    SoundFX.match(gameState.comboStreak);
                    if (!checkFoundationDone(idx, rect) && rect) {
                        FX.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, moved.accent, `👑 Eröffnet!`, false);
                    }
                } else {
                    const items = [{ term: moved.term, category: moved.category, explanation: moved.explanation }, ...(moved.stackedCards || [])];
                    slot.collectedTerms.push(...items);
                    landedUid = slot.uid;
                    const pts = Math.round(35 * items.length * (gameState.comboStreak >= 3 ? 1.5 : 1) * (hardMode ? 1.25 : 1));
                    gameState.score += pts;
                    if (!checkFoundationDone(idx, rect)) {
                        SoundFX.match(gameState.comboStreak);
                        if (rect) FX.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, slot.accent, `+${pts}${gameState.comboStreak >= 3 ? ` 🔥${gameState.comboStreak}x` : ''}`, false);
                    }
                }
                renderApp();
                checkGameOver();
            };

            if (withFlight) {
                const srcEl = document.querySelector(`.sol-card[data-uid="${card.uid}"]`);
                flyCard(srcEl?.getBoundingClientRect(), rect, renderCard(card), card.accent, execute);
            } else {
                execute();
            }
            return true;
        }

        function moveToTableau(src, colIdx, withFlight = false) {
            if (src.zone === 'tableau' && src.colIdx === colIdx) { gameState.selectedSource = null; renderApp(); return false; }
            const card = getPlayable(src);
            if (!card) return false;
            const col = gameState.tableau[colIdx];
            const colEl = document.querySelector(`.tableau-col[data-tableau-col="${colIdx}"]`);
            const topEl = colEl?.querySelector('.sol-card:last-of-type') || colEl;
            const rect = topEl?.getBoundingClientRect();
            const pen = hardMode ? '(-1 Zug)' : '';

            if (col.length > 0) {
                const top = col[col.length - 1];
                if (top.isCategoryCard) {
                    wrongMove(`<strong>Gesperrt:</strong> Auf die goldene <strong>👑 Krankheitsbild-Karte</strong> darf unten nichts abgelegt werden! ${pen}`, topEl);
                    return false;
                }
                if (card.isCategoryCard) {
                    wrongMove(`Eine <strong>👑 Krankheitsbild-Karte</strong> gehört oben in einen freien Ziel-Slot (oder auf eine leere Spalte). ${pen}`, topEl);
                    return false;
                }
                if (top.diseaseId !== card.diseaseId) {
                    wrongMove(`Keine Übereinstimmung: „${escapeHtml(card.term)}“ & „${escapeHtml(top.term)}“ gehören zu verschiedenen Diagnosen. ${pen}`, topEl, card, top.diseaseName);
                    return false;
                }
            }

            const execute = () => {
                saveSnap(); newlyFlippedUids.clear(); FX.clearHintArc();
                const moved = popPlayable(src);
                decrementMoves();
                gameState.selectedSource = null; gameState.hintHighlightIds = [];

                if (col.length === 0) {
                    col.push(moved);
                    landedUid = moved.uid;
                    SoundFX.place();
                } else {
                    const top = col[col.length - 1];
                    top.stackedCards = top.stackedCards || [];
                    top.stackedCards.push(
                        { term: moved.term, category: moved.category, explanation: moved.explanation },
                        ...(moved.stackedCards || [])
                    );
                    landedUid = top.uid;
                    gameState.comboStreak++;
                    gameState.maxCombo = Math.max(gameState.maxCombo, gameState.comboStreak);
                    gameState.correctAttempts++;
                    FX.setComboFlow(gameState.comboStreak >= 3);
                    gameState.score += hardMode ? 40 : 30;
                    SoundFX.match(gameState.comboStreak);
                    if (rect) FX.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, top.accent, `📚 ×${1 + top.stackedCards.length} Stack!`, false);
                }
                renderApp();
                checkGameOver();
            };

            if (withFlight) {
                const srcEl = document.querySelector(`.sol-card[data-uid="${card.uid}"]`);
                flyCard(srcEl?.getBoundingClientRect(), rect, renderCard(card), card.accent, execute);
            } else {
                execute();
            }
            return true;
        }

        function tryAutoMove(src) {
            if (isAnimatingFlight) return false;
            const card = getPlayable(src);
            if (!card) return false;
            if (card.isCategoryCard) {
                const empty = gameState.foundations.findIndex(f => !f);
                return empty !== -1 ? moveToFoundation(src, empty, true) : false;
            }
            const match = gameState.foundations.findIndex(f => f && f.diseaseId === card.diseaseId);
            return match !== -1 ? moveToFoundation(src, match, true) : false;
        }

        function findBestMove() {
            const srcs = [];
            if (gameState.waste.length) srcs.push({ zone: 'waste', card: gameState.waste[gameState.waste.length - 1] });
            gameState.tableau.forEach((col, colIdx) => { if (col.length) srcs.push({ zone: 'tableau', colIdx, card: col[col.length - 1] }); });

            for (const s of srcs) if (!s.card.isCategoryCard) {
                const fi = gameState.foundations.findIndex(f => f && f.diseaseId === s.card.diseaseId);
                if (fi !== -1) return { src: s, type: 'foundation', idx: fi, ids: [s.card.uid, `f_${fi}`] };
            }
            const emptyF = gameState.foundations.findIndex(f => !f);
            if (emptyF !== -1) {
                for (const s of srcs) if (s.card.isCategoryCard) return { src: s, type: 'foundation', idx: emptyF, ids: [s.card.uid, `f_${emptyF}`] };
            }
            for (const s of srcs) if (!s.card.isCategoryCard) {
                for (let c = 0; c < TABLEAU_COLS; c++) {
                    if (s.zone === 'tableau' && s.colIdx === c) continue;
                    const col = gameState.tableau[c];
                    if (col.length && !col[col.length - 1].isCategoryCard && col[col.length - 1].diseaseId === s.card.diseaseId) {
                        return { src: s, type: 'tableau', idx: c, ids: [s.card.uid, col[col.length - 1].uid] };
                    }
                }
            }
            return null;
        }

        function useHint() {
            if (isAnimatingFlight) return;
            if (gameState.hintsLeft <= 0) { showToast('Keine Tipps mehr übrig.', 'neutral'); return; }
            const best = findBestMove();
            if (!best) { showToast('💡 Ziehe eine neue Karte vom Nachziehstapel!', 'neutral'); return; }
            gameState.hintsLeft--;
            gameState.hintHighlightIds = best.ids;
            SoundFX.click();
            renderApp();

            const fromEl = document.querySelector(`.sol-card[data-uid="${best.src.card.uid}"]`);
            const toEl = best.type === 'foundation'
                ? document.querySelector(`[data-foundation-idx="${best.idx}"]`)
                : document.querySelector(`.tableau-col[data-tableau-col="${best.idx}"] .sol-card:last-of-type`);
            FX.showHintArc(fromEl?.getBoundingClientRect(), toEl?.getBoundingClientRect());
            setTimeout(() => { gameState.hintHighlightIds = []; renderApp(); }, 3500);
        }

        function useJoker() {
            if (isAnimatingFlight) return;
            if (gameState.jokersLeft <= 0) { showToast('Kein Joker mehr übrig.', 'neutral'); return; }
            let best = findBestMove();
            if (!best && gameState.stock.length > 0) {
                // Smart Joker: pulls a needed card directly from stock!
                const emptyF = gameState.foundations.findIndex(f => !f);
                const stockIdx = gameState.stock.findIndex(c => (c.isCategoryCard && emptyF !== -1) || (!c.isCategoryCard && gameState.foundations.some(f => f && f.diseaseId === c.diseaseId)));
                if (stockIdx !== -1) {
                    gameState.jokersLeft--;
                    const [pulled] = gameState.stock.splice(stockIdx, 1);
                    pulled.faceUp = true;
                    gameState.waste.push(pulled);
                    renderApp();
                    best = findBestMove();
                    if (best) {
                        if (best.type === 'foundation') moveToFoundation(best.src, best.idx, true);
                        else moveToTableau(best.src, best.idx, true);
                        return;
                    }
                }
            }
            if (!best) { showToast('🃏 Ziehe zuerst eine Karte vom Stapel!', 'neutral'); return; }
            gameState.jokersLeft--;
            SoundFX.complete();
            if (best.type === 'foundation') moveToFoundation(best.src, best.idx, true);
            else moveToTableau(best.src, best.idx, true);
        }

        function canAutoFinish() {
            return gameState.stock.length === 0 && gameState.waste.length === 0 &&
                !gameState.tableau.some(col => col.some(c => !c.faceUp)) &&
                gameState.tableau.some(col => col.length > 0);
        }

        function triggerAutoFinish() {
            saveSnap();
            (activeDeck?.diseases || []).forEach((d, i) => {
                const dId = d.disease_id || `dis_${i}`;
                if (!gameState.completedDiseases.some(x => x.diseaseId === dId)) {
                    gameState.completedDiseases.push({
                        uid: `cat_${dId}`, isCategoryCard: true, diseaseId: dId, diseaseName: d.name,
                        icd10: d.icd10 || '', accent: d.color_accent || ACCENT_PALETTE[i % ACCENT_PALETTE.length],
                        clinicalPearl: d.clinical_pearl || '',
                        totalRequired: (d.cards || []).length, collectedTerms: d.cards || []
                    });
                    gameState.score += 200;
                }
            });
            gameState.foundations = Array(FOUNDATION_COUNT).fill(null);
            gameState.tableau = Array.from({ length: TABLEAU_COLS }, () => []);
            renderApp();
            checkGameOver();
        }

        function checkGameOver() {
            const totalDis = (activeDeck?.diseases || []).length;
            if (totalDis > 0 && gameState.completedDiseases.length >= totalDis) {
                SoundFX.win();
                FX.victoryConfetti();
                recordWin(activeDeck.deck_id, gameState.score);
                openDebrief(true);
                return;
            }
            if (gameState.movesLeft <= 0) openDebrief(false);
        }

        function openDebrief(isWin) {
            const modal = document.getElementById('modal-debrief');
            const body = document.getElementById('modal-debrief-body');

            if (!isWin) {
                body.innerHTML = `
                    <div style="text-align:center; padding:6px 0;">
                        <div style="font-size:2.8rem; margin-bottom:6px;">⏳</div>
                        <h3 style="margin:0; font-family:Fredoka,sans-serif; font-size:1.5rem;">Keine Züge mehr!</h3>
                        <p style="font-size:0.86rem; color:#64748b; margin:6px 0 18px;">Du hast <strong>${gameState.completedDiseases.length} von ${(activeDeck?.diseases || []).length}</strong> Diagnosen gelöst.</p>
                        <div style="display:flex; flex-direction:column; gap:10px;">
                            ${!gameState.overtimeUsed ? `<button type="button" class="glossy-btn glossy-green" id="deb-overtime">⚡ +5 Züge (Overtime-Rettung)</button>` : ''}
                            <button type="button" class="glossy-btn glossy-gold" id="deb-replay">↺ Neu starten</button>
                            <button type="button" class="glossy-btn glossy-gray" id="deb-lobby">Zur Lobby</button>
                        </div>
                    </div>
                `;
            } else {
                const totalAtt = gameState.correctAttempts + gameState.wrongAttempts;
                const acc = totalAtt > 0 ? Math.round((gameState.correctAttempts / totalAtt) * 100) : 100;
                const stars = acc >= 85 ? '⭐⭐⭐' : acc >= 65 ? '⭐⭐' : '⭐';
                body.innerHTML = `
                    <div style="text-align:center; margin-bottom:14px;">
                        <div style="font-size:2.4rem;">👑</div>
                        <div style="font-size:1.65rem; letter-spacing:4px; margin:2px 0;">${stars}</div>
                        <h3 style="margin:0; font-family:Fredoka,sans-serif; font-size:1.45rem; color:#15803d;">Staatsexamens-Runde gemeistert!</h3>
                        <div style="font-size:0.82rem; color:#64748b; margin-top:2px;">${escapeHtml(activeDeck?.title || '')}</div>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:14px;">
                        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:8px; text-align:center;">
                            <div style="font-size:0.66rem; font-weight:800; color:#64748b;">SCORE</div>
                            <div style="font-size:1.1rem; font-weight:900; color:#0284c7;">${gameState.score}</div>
                        </div>
                        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:8px; text-align:center;">
                            <div style="font-size:0.66rem; font-weight:800; color:#64748b;">TREFFERQUOTE</div>
                            <div style="font-size:1.1rem; font-weight:900; color:#16a34a;">${acc}%</div>
                        </div>
                        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:12px; padding:8px; text-align:center;">
                            <div style="font-size:0.66rem; font-weight:800; color:#64748b;">MAX COMBO</div>
                            <div style="font-size:1.1rem; font-weight:900; color:#d97706;">🔥 ${gameState.maxCombo}x</div>
                        </div>
                    </div>
                    ${gameState.mistakes.length > 0 ? `
                        <div style="margin-bottom:12px;">
                            <div style="font-size:0.74rem; font-weight:900; color:#dc2626; text-transform:uppercase; margin-bottom:5px;">🎯 Fehler-Radar (${gameState.mistakes.length})</div>
                            <div style="max-height:18vh; overflow-y:auto; display:flex; flex-direction:column; gap:5px;">
                                ${gameState.mistakes.map(m => `<div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:7px 10px; font-size:0.76rem;"><strong>${escapeHtml(m.term)}</strong> → <span style="color:#15803d; font-weight:800;">${escapeHtml(m.correctDisease)}</span></div>`).join('')}
                            </div>
                        </div>
                    ` : ''}
                    <div style="margin-bottom:14px;">
                        <div style="font-size:0.74rem; font-weight:900; color:#b45309; text-transform:uppercase; margin-bottom:5px;">📘 Clinical Pearls</div>
                        <div style="max-height:22vh; overflow-y:auto; display:flex; flex-direction:column; gap:5px;">
                            ${(activeDeck?.diseases || []).map(d => `<div style="background:#fffbeb; border:1px solid #fde047; border-radius:10px; padding:7px 10px; font-size:0.76rem;"><strong>${escapeHtml(d.name)}</strong><div style="color:#475569; margin-top:2px;">${escapeHtml(d.clinical_pearl)}</div></div>`).join('')}
                        </div>
                    </div>
                    <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
                        <button type="button" class="glossy-btn glossy-gray glossy-sm" id="deb-lobby">Zur Lobby</button>
                        <button type="button" class="glossy-btn glossy-green glossy-sm" id="deb-replay">▶ Nochmal spielen</button>
                    </div>
                `;
            }

            modal.classList.add('open');
            const close = () => modal.classList.remove('open');
            document.getElementById('deb-overtime')?.addEventListener('click', () => {
                gameState.overtimeUsed = true; gameState.movesLeft += 5; close();
                SoundFX.match(3); renderApp();
            });
            document.getElementById('deb-replay')?.addEventListener('click', () => {
                close();
                if (activeDeck?.is_virtual_mix) startMixer(activeDeck.mixer_difficulty); else startGame(activeDeck);
            });
            document.getElementById('deb-lobby')?.addEventListener('click', () => { close(); viewMode = 'lobby'; document.body.className = 'mode-lobby'; renderApp(); });
        }

        // ==========================================================================
        // 11. 60/120FPS SPRING-INTERPOLATED DRAG & DROP WITH PHYSICS TILT
        // ==========================================================================
        function updateDropHover(x, y) {
            document.querySelectorAll('.is-drop-hover').forEach(el => el.classList.remove('is-drop-hover'));
            const el = document.elementFromPoint(x, y);
            if (!el) return;
            const fEl = el.closest('[data-foundation-idx]');
            if (fEl) { fEl.classList.add('is-drop-hover'); return; }
            const tEl = el.closest('.tableau-col[data-tableau-col]');
            if (tEl) tEl.classList.add('is-drop-hover');
        }

        function dragLoop() {
            if (!drag.active || !drag.ghostEl) return;
            const prevX = drag.curX;
            drag.curX += (drag.targetX - drag.curX) * 0.38;
            drag.curY += (drag.targetY - drag.curY) * 0.38;
            drag.vx = drag.curX - prevX;
            const tilt = Math.max(-14, Math.min(14, drag.vx * 0.85));
            drag.ghostEl.style.transform = `translate3d(${drag.curX}px, ${drag.curY}px, 0) scale(1.07) rotate(${tilt}deg)`;
            drag.rafId = requestAnimationFrame(dragLoop);
        }

        function onCardPointerDown(e, src, el) {
            if (isAnimatingFlight || e.target.closest('.info-btn')) return;
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const card = getPlayable(src);
            if (!card) return;

            const now = Date.now();
            if (drag.lastTapUid === card.uid && (now - drag.lastTapTime) < 330) {
                drag.lastTapUid = null;
                if (tryAutoMove(src)) return;
            }
            drag.lastTapUid = card.uid; drag.lastTapTime = now;

            const rect = el.getBoundingClientRect();
            drag.active = true; drag.hasMoved = false; drag.source = src; drag.originEl = el; drag.originRect = rect;
            drag.startX = e.clientX; drag.startY = e.clientY;
            drag.offsetX = e.clientX - rect.left; drag.offsetY = e.clientY - rect.top;
            drag.curX = rect.left; drag.curY = rect.top; drag.targetX = rect.left; drag.targetY = rect.top;
            try { el.setPointerCapture(e.pointerId); } catch (_err) {}
        }

        function onPointerMove(e) {
            if (!drag.active) return;
            if (!drag.hasMoved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
                drag.hasMoved = true;
                document.body.classList.add('is-dragging');
                const ghost = drag.originEl.cloneNode(true);
                ghost.classList.add('drag-ghost');
                ghost.style.left = '0px'; ghost.style.top = '0px';
                ghost.style.width = `${drag.originRect.width}px`; ghost.style.height = `${drag.originRect.height}px`;
                ghost.style.transform = `translate3d(${drag.curX}px, ${drag.curY}px, 0) scale(1.07)`;
                document.body.appendChild(ghost);
                drag.ghostEl = ghost;
                drag.originEl.classList.add('is-dragging-origin');
                drag.rafId = requestAnimationFrame(dragLoop);
            }
            if (drag.hasMoved) {
                drag.targetX = e.clientX - drag.offsetX;
                drag.targetY = e.clientY - drag.offsetY;
                updateDropHover(e.clientX, e.clientY);
            }
        }

        function onPointerUp(e) {
            if (!drag.active) return;
            const wasDrag = drag.hasMoved, src = drag.source, ghost = drag.ghostEl, originEl = drag.originEl, originRect = drag.originRect;
            if (drag.rafId) { cancelAnimationFrame(drag.rafId); drag.rafId = null; }
            document.body.classList.remove('is-dragging');
            document.querySelectorAll('.is-drop-hover').forEach(el => el.classList.remove('is-drop-hover'));
            drag.active = false; drag.hasMoved = false; drag.source = null; drag.originEl = null; drag.ghostEl = null;

            if (!wasDrag) {
                if (gameState.selectedSource) {
                    const same = gameState.selectedSource.zone === src.zone && gameState.selectedSource.colIdx === src.colIdx;
                    if (same) { gameState.selectedSource = null; renderApp(); }
                    else if (src.zone === 'tableau') moveToTableau(gameState.selectedSource, src.colIdx, true);
                    else { gameState.selectedSource = src; SoundFX.click(); renderApp(); }
                } else {
                    gameState.selectedSource = src; SoundFX.click(); renderApp();
                }
                return;
            }

            const dropEl = document.elementFromPoint(e.clientX, e.clientY);
            let moved = false;
            if (dropEl) {
                const fEl = dropEl.closest('[data-foundation-idx]');
                if (fEl) moved = moveToFoundation(src, parseInt(fEl.dataset.foundationIdx, 10), false);
                else {
                    const tEl = dropEl.closest('.tableau-col[data-tableau-col]');
                    if (tEl) moved = moveToTableau(src, parseInt(tEl.dataset.tableauCol, 10), false);
                }
            }

            if (moved) {
                if (ghost) ghost.remove();
            } else if (ghost && originRect) {
                // Smooth spring-back to origin
                ghost.style.transition = 'transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1)';
                ghost.style.transform = `translate3d(${originRect.left}px, ${originRect.top}px, 0) scale(1) rotate(0deg)`;
                setTimeout(() => { ghost.remove(); if (originEl) originEl.classList.remove('is-dragging-origin'); }, 240);
            } else {
                if (ghost) ghost.remove();
                if (originEl) originEl.classList.remove('is-dragging-origin');
            }
        }

        // ==========================================================================
        // 12. RENDERING: CARD, GAME & LOBBY
        // ==========================================================================
        function renderCard(card, opts = {}) {
            const { playable = false, selected = false, hint = false } = opts;
            const stackLen = 1 + (card.stackedCards ? card.stackedCards.length : 0);
            const cls = [
                'sol-card',
                card.isCategoryCard ? 'is-category' : '',
                !card.faceUp ? 'is-facedown argyle-back' : '',
                playable ? 'is-playable' : '',
                selected ? 'is-selected' : '',
                hint ? 'anim-hint' : '',
                stackLen > 1 ? 'has-stack' : '',
                newlyFlippedUids.has(card.uid) ? 'anim-flip' : '',
                landedUid === card.uid ? 'anim-land' : ''
            ].filter(Boolean).join(' ');

            if (!card.faceUp) return `<div class="${cls}"></div>`;

            if (card.isCategoryCard) {
                const coll = (card.collectedTerms || []).length;
                const pct = card.totalRequired > 0 ? Math.round((coll / card.totalRequired) * 100) : 0;
                const isLong = (card.diseaseName || '').length > 26;
                return `
                    <div class="${cls}" data-uid="${card.uid}">
                        <div class="card-top">
                            <span class="icd-pill">${coll}/${card.totalRequired}</span>
                            <div style="display:flex; align-items:center; gap:2px;">
                                ${SVG_CROWN_GOLD}
                                <button type="button" class="info-btn" data-info-uid="${card.uid}">i</button>
                            </div>
                        </div>
                        <div class="card-center">
                            <div class="card-term ${isLong ? 'is-long' : ''}">${escapeHtml(card.diseaseName)}</div>
                        </div>
                        <div class="card-bottom">
                            <div class="liquid-progress"><div class="liquid-fill" style="width:${pct}%; background:${card.accent || '#f59e0b'};"></div></div>
                        </div>
                    </div>
                `;
            }

            const catSt = CATEGORY_STYLE[card.category] || CATEGORY_STYLE['Klinik'];
            const isLong = (card.term || '').length > 28;
            return `
                <div class="${cls}" data-uid="${card.uid}">
                    <div class="card-top">
                        ${hardMode ? `<span></span>` : `<span class="cat-pill" style="background:${catSt.bg}; color:${catSt.color};">${catSt.suit} ${catSt.label}</span>`}
                        <button type="button" class="info-btn" data-info-uid="${card.uid}">i</button>
                    </div>
                    <div class="card-center">
                        <div class="card-term ${isLong ? 'is-long' : ''}">${escapeHtml(card.term)}</div>
                    </div>
                    <div class="card-bottom">
                        <div class="card-bottom-meta">
                            ${stackLen > 1 ? `<span class="stack-pill">📚 ×${stackLen}</span>` : `<span></span>`}
                            <span></span>
                        </div>
                        <div class="accent-bar" style="background:${hardMode ? '#cbd5e1' : catSt.color};"></div>
                    </div>
                </div>
            `;
        }

        function renderGame() {
            const root = document.getElementById('app-root');
            const totalDis = (activeDeck?.diseases || []).length;
            const doneDis = gameState.completedDiseases.length;
            const visibleWaste = gameState.waste.slice(-3);
            const showAuto = canAutoFinish();

            root.innerHTML = `
                <header class="game-topbar">
                    <div class="hud-left">
                        <div class="moves-banner ${gameState.movesLeft <= 6 ? 'is-critical' : ''} ${movesJustPopped ? 'pop' : ''}">
                            <span class="moves-label">ZÜGE</span>
                            <span class="moves-num">${gameState.movesLeft}</span>
                        </div>
                        <div class="hud-stat-pill">🪙 ${gameState.score}</div>
                        ${gameState.comboStreak >= 2 ? `<div class="combo-chip">🔥 ${gameState.comboStreak}x</div>` : ''}
                    </div>
                    <div class="hud-center">
                        <div class="hud-title">${escapeHtml(activeDeck?.title || '')}</div>
                        <div class="hud-sub-row">
                            <button type="button" class="trophy-pill" id="btn-trophy-drawer">👑 ${doneDis} / ${totalDis}</button>
                            ${hardMode ? `<span class="hard-badge">🎓 HARD</span>` : ''}
                        </div>
                    </div>
                    <div class="hud-right">
                        <button type="button" class="top-pill-btn" id="btn-game-import">＋ JSON</button>
                        <button type="button" class="top-icon-btn" id="btn-game-sound" title="Sound (M)">${SoundFX.isEnabled() ? '🔊' : '🔇'}</button>
                        <button type="button" class="top-icon-btn" id="btn-game-menu" title="Menü">⋯</button>
                    </div>
                </header>

                <main class="board-wrap">
                    <!-- TOP ROW: STOCK (1) + WASTE (2) + 4 FOUNDATIONS (3-6) -->
                    <section class="top-play-row play-grid-width">
                        <div>
                            ${gameState.stock.length > 0 ? `
                                <div class="stock-btn argyle-back has-cards" id="btn-stock-draw" title="Karte ziehen (Leertaste)">
                                    <div class="stock-emblem">✦</div>
                                    <span class="stock-count-pill">${gameState.stock.length}</span>
                                </div>
                            ` : `
                                <div class="stock-empty-btn" id="btn-stock-draw" title="Stapel neu mischen">
                                    <div style="font-size:1.35rem; font-weight:900;">↻</div>
                                    <div style="font-size:0.62rem; font-weight:800; margin-top:2px;">${gameState.waste.length > 0 ? 'Neu mischen' : 'Leer'}</div>
                                </div>
                            `}
                        </div>

                        <div class="waste-zone">
                            ${visibleWaste.length === 0 ? `<div class="well-slot"></div>` : visibleWaste.map((c, i) => {
                                const isTop = i === visibleWaste.length - 1;
                                const shift = i * 8;
                                return `
                                    <div class="waste-item" style="transform:translateX(${shift}px); z-index:${i + 1};">
                                        ${renderCard(c, {
                                            playable: isTop,
                                            selected: isTop && gameState.selectedSource?.zone === 'waste',
                                            hint: isTop && gameState.hintHighlightIds.includes(c.uid)
                                        })}
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        ${gameState.foundations.map((slot, idx) => {
                            const isHint = gameState.hintHighlightIds.includes(`f_${idx}`);
                            return `
                                <div class="well-slot ${slot ? 'is-occupied' : ''} ${isHint ? 'anim-hint' : ''}" data-foundation-idx="${idx}">
                                    ${slot ? renderCard(slot) : SVG_CROWN_WELL}
                                </div>
                            `;
                        }).join('')}
                    </section>

                    <!-- LOWER 6-COLUMN STAIRCASE TABLEAU -->
                    <section class="tableau-grid play-grid-width">
                        ${gameState.tableau.map((col, colIdx) => `
                            <div class="tableau-col" data-tableau-col="${colIdx}">
                                ${col.length === 0 ? `<div class="well-slot tableau-drop-target"></div>` : col.map((card, cIdx) => {
                                    const isTop = cIdx === col.length - 1;
                                    const prev = cIdx > 0 ? col[cIdx - 1] : null;
                                    const wrapCls = prev ? (prev.faceUp ? 'prev-up' : 'prev-down') : '';
                                    const isSel = isTop && gameState.selectedSource?.zone === 'tableau' && gameState.selectedSource.colIdx === colIdx;
                                    return `
                                        <div class="t-card-slot ${wrapCls} ${isTop ? 'tableau-drop-target' : ''}">
                                            ${renderCard(card, {
                                                playable: isTop && card.faceUp,
                                                selected: isSel,
                                                hint: gameState.hintHighlightIds.includes(card.uid)
                                            })}
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `).join('')}
                    </section>

                    <!-- BOTTOM GLOSSY COBALT-BLUE 3D ARCADE DOCK -->
                    <footer class="bottom-dock">
                        ${showAuto ? `<button type="button" class="glossy-btn glossy-gold" id="btn-autofinish">✨ Auto-Abschluss</button>` : ''}
                        <button type="button" class="dock-3d-btn" id="btn-hint" ${gameState.hintsLeft <= 0 ? 'disabled' : ''} title="Tipp (H)">
                            ${SVG_BULB}
                            <span class="dock-label">Tipp</span>
                            <span class="dock-badge">${gameState.hintsLeft}</span>
                        </button>
                        <button type="button" class="dock-3d-btn" id="btn-undo" ${gameState.historyStack.length === 0 ? 'disabled' : ''} title="Zurück (Z)">
                            ${SVG_UNDO}
                            <span class="dock-label">Zurück</span>
                        </button>
                        <button type="button" class="dock-3d-btn" id="btn-joker" ${gameState.jokersLeft <= 0 ? 'disabled' : ''} title="Joker (J)">
                            ${SVG_JOKER}
                            <span class="dock-label">Joker</span>
                            <span class="dock-badge gold">${gameState.jokersLeft}</span>
                        </button>
                    </footer>
                </main>
            `;

            movesJustPopped = false;
            landedUid = null;

            document.getElementById('btn-trophy-drawer')?.addEventListener('click', openTrophyDrawer);
            document.getElementById('btn-game-import')?.addEventListener('click', () => document.getElementById('modal-importer').classList.add('open'));
            document.getElementById('btn-game-sound')?.addEventListener('click', () => { SoundFX.toggle(); renderApp(); });
            document.getElementById('btn-game-menu')?.addEventListener('click', () => {
                document.getElementById('menu-hardmode-btn').textContent = `🎓 Hard-Mode: ${hardMode ? 'AN' : 'AUS'}`;
                document.getElementById('modal-menu').classList.add('open');
            });

            document.getElementById('btn-stock-draw')?.addEventListener('click', drawStock);
            document.getElementById('btn-hint')?.addEventListener('click', useHint);
            document.getElementById('btn-undo')?.addEventListener('click', undoMove);
            document.getElementById('btn-joker')?.addEventListener('click', useJoker);
            document.getElementById('btn-autofinish')?.addEventListener('click', triggerAutoFinish);

            document.querySelectorAll('[data-info-uid]').forEach(btn => {
                btn.addEventListener('click', e => { e.stopPropagation(); openInspect(findCard(btn.dataset.infoUid)); });
            });

            document.querySelectorAll('[data-foundation-idx]').forEach(el => {
                el.addEventListener('click', () => {
                    if (gameState.selectedSource) moveToFoundation(gameState.selectedSource, parseInt(el.dataset.foundationIdx, 10), true);
                });
            });

            document.querySelectorAll('.tableau-col').forEach(el => {
                const idx = parseInt(el.dataset.tableauCol, 10);
                if (gameState.tableau[idx].length === 0) {
                    el.addEventListener('click', () => { if (gameState.selectedSource) moveToTableau(gameState.selectedSource, idx, true); });
                }
            });

            if (gameState.waste.length > 0) {
                const topW = gameState.waste[gameState.waste.length - 1];
                const wEl = document.querySelector(`.waste-zone .sol-card[data-uid="${topW.uid}"]`);
                if (wEl) wEl.addEventListener('pointerdown', e => onCardPointerDown(e, { zone: 'waste' }, wEl));
            }
            gameState.tableau.forEach((col, cIdx) => {
                if (col.length > 0) {
                    const top = col[col.length - 1];
                    const cEl = document.querySelector(`.tableau-col[data-tableau-col="${cIdx}"] .sol-card[data-uid="${top.uid}"]`);
                    if (cEl) cEl.addEventListener('pointerdown', e => onCardPointerDown(e, { zone: 'tableau', colIdx: cIdx }, cEl));
                }
            });
        }

        function renderLobby() {
            const all = getAllDecks();
            const stats = getStats();
            const folders = Array.from(new Set(all.map(d => d.folder_name || d.medical_field || 'Allgemein')));
            const q = lobbySearch.trim().toLowerCase();
            const filtered = all.filter(d => {
                const fMatch = lobbyFolder === 'ALL' || (d.folder_name || d.medical_field || 'Allgemein') === lobbyFolder;
                const qMatch = !q || d.title.toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q);
                return fMatch && qMatch;
            });

            const root = document.getElementById('app-root');
            root.innerHTML = `
                <div class="lobby-wrap">
                    <header class="lobby-header">
                        <div class="brand-lockup">
                            <div class="brand-emblem">👑</div>
                            <div>
                                <h1>Solitaire Associations</h1>
                                <span>MedCheck Ultra HD 1:1 Edition</span>
                            </div>
                        </div>
                        <div style="display:flex; gap:6px; align-items:center;">
                            <button type="button" class="top-pill-btn" id="lob-import">＋ JSON Deck</button>
                            <button type="button" class="top-icon-btn" id="lob-sound">${SoundFX.isEnabled() ? '🔊' : '🔇'}</button>
                        </div>
                    </header>

                    <section class="hero-panel">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                            <div>
                                <div style="font-family:Fredoka,sans-serif; font-size:1.05rem;">🔀 Kategorien-Mixer &amp; Schnellstart</div>
                                <div style="font-size:0.78rem; color:#64748b;">Mische 35 bis 70 Karten aus allen Decks für das Staatsexamen</div>
                            </div>
                            <button type="button" class="glossy-btn glossy-sm ${hardMode ? 'glossy-gold' : 'glossy-gray'}" id="lob-hardmode">🎓 Hard-Mode: ${hardMode ? 'AN' : 'AUS'}</button>
                        </div>
                        <div class="mixer-pills">
                            ${Object.values(MIXER_PRESETS).map(p => `<button type="button" class="mixer-opt ${mixerDifficulty === p.id ? 'active' : ''}" data-mix="${p.id}">${p.label}</button>`).join('')}
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="glossy-btn glossy-green glossy-sm" style="flex:1;" id="lob-start-mix">🔀 Mixer starten</button>
                            <button type="button" class="glossy-btn glossy-gold glossy-sm" style="flex:1;" id="lob-random">🎲 Zufälliges Deck</button>
                            <button type="button" class="glossy-btn glossy-gray glossy-sm" id="lob-prompt">📋 KI-Prompt</button>
                        </div>
                    </section>

                    <div class="lobby-controls">
                        <input type="search" class="search-input" id="lob-search" placeholder="🔍 Kartendecks durchsuchen..." value="${escapeHtml(lobbySearch)}">
                    </div>

                    <div class="folder-bar">
                        <button type="button" class="folder-pill ${lobbyFolder === 'ALL' ? 'active' : ''}" data-f="ALL">Alle (${all.length})</button>
                        ${folders.map(f => `<button type="button" class="folder-pill ${lobbyFolder === f ? 'active' : ''}" data-f="${escapeHtml(f)}">${escapeHtml(f)}</button>`).join('')}
                    </div>

                    <section class="deck-grid">
                        ${filtered.map(deck => {
                            const disCount = (deck.diseases || []).length;
                            const termCount = (deck.diseases || []).reduce((s, d) => s + (d.cards || []).length, 0);
                            const st = stats[deck.deck_id];
                            return `
                                <article class="deck-card">
                                    <div style="display:flex; justify-content:space-between; font-size:0.72rem; font-weight:800;">
                                        <span style="background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:999px;">${escapeHtml(deck.folder_name || deck.medical_field || 'Allgemein')}</span>
                                        <span style="color:#94a3b8;">${deck.is_builtin ? 'Staatsexamen' : 'Eigenes Deck'}</span>
                                    </div>
                                    <h3>${escapeHtml(deck.title)}</h3>
                                    <p>${escapeHtml(deck.description || '')}</p>
                                    <div style="font-size:0.74rem; font-weight:800; color:#475569; display:flex; gap:10px;">
                                        <span>👑 ${disCount}</span>
                                        <span>🃏 ${disCount + termCount} Karten</span>
                                        ${st ? `<span style="color:#16a34a;">🏆 ${st.wins}x (${st.bestScore})</span>` : ''}
                                    </div>
                                    <div style="display:flex; gap:6px; margin-top:4px;">
                                        <button type="button" class="glossy-btn glossy-green glossy-sm" style="flex:1;" data-play="${escapeHtml(deck.deck_id)}">▶ Spielen</button>
                                        <button type="button" class="glossy-btn glossy-gray glossy-sm" data-exp="${escapeHtml(deck.deck_id)}" title="Als JSON exportieren">⬇</button>
                                        ${!deck.is_builtin ? `<button type="button" class="glossy-btn glossy-gray glossy-sm" data-del="${escapeHtml(deck.deck_id)}" title="Löschen">🗑</button>` : ''}
                                    </div>
                                </article>
                            `;
                        }).join('')}
                    </section>
                </div>
            `;

            document.getElementById('lob-import')?.addEventListener('click', () => document.getElementById('modal-importer').classList.add('open'));
            document.getElementById('lob-sound')?.addEventListener('click', () => { SoundFX.toggle(); renderApp(); });
            document.getElementById('lob-hardmode')?.addEventListener('click', () => { hardMode = !hardMode; renderLobby(); });
            document.getElementById('lob-start-mix')?.addEventListener('click', () => startMixer(mixerDifficulty));
            document.getElementById('lob-random')?.addEventListener('click', startRandom);
            document.getElementById('lob-prompt')?.addEventListener('click', () => copyText(SKILL_EXTRACTION_PROMPT));
            document.getElementById('lob-search')?.addEventListener('input', e => { lobbySearch = e.target.value; renderLobby(); });

            document.querySelectorAll('[data-mix]').forEach(b => b.addEventListener('click', () => { mixerDifficulty = b.dataset.mix; renderLobby(); }));
            document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => { lobbyFolder = b.dataset.f; renderLobby(); }));
            document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => {
                const d = getAllDecks().find(x => x.deck_id === b.dataset.play);
                if (d) startGame(d);
            }));
            document.querySelectorAll('[data-exp]').forEach(b => b.addEventListener('click', () => exportDeck(b.dataset.exp)));
            document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
                saveCustomDecks(getCustomDecks().filter(x => x.deck_id !== b.dataset.del));
                showToast('Eigenes Deck entfernt.', 'neutral');
                renderLobby();
            }));
        }

        function renderApp() {
            if (viewMode === 'lobby') renderLobby(); else renderGame();
        }

        // ==========================================================================
        // 13. INITIALISIERUNG & GLOBALE EVENTS
        // ==========================================================================
        function init() {
            const menuModal = document.getElementById('modal-menu');
            document.getElementById('btn-close-menu').addEventListener('click', () => menuModal.classList.remove('open'));
            document.getElementById('menu-hardmode-btn').addEventListener('click', () => {
                hardMode = !hardMode; menuModal.classList.remove('open');
                showToast(hardMode ? '🎓 Hard-Mode aktiviert (-1 Zug bei Fehler, +25% Punkte)!' : '🎓 Hard-Mode deaktiviert.', 'neutral');
                renderApp();
            });
            document.getElementById('menu-restart-btn').addEventListener('click', () => {
                menuModal.classList.remove('open');
                if (activeDeck?.is_virtual_mix) startMixer(activeDeck.mixer_difficulty); else startGame(activeDeck);
            });
            document.getElementById('menu-lobby-btn').addEventListener('click', () => {
                menuModal.classList.remove('open'); viewMode = 'lobby'; document.body.className = 'mode-lobby'; FX.setComboFlow(false); renderApp();
            });

            const impModal = document.getElementById('modal-importer');
            document.getElementById('btn-close-importer').addEventListener('click', () => impModal.classList.remove('open'));
            document.getElementById('btn-copy-prompt').addEventListener('click', () => copyText(SKILL_EXTRACTION_PROMPT));
            const paste = document.getElementById('json-paste-area');
            paste.addEventListener('input', e => updateJsonPreview(e.target.value));

            const dz = document.getElementById('json-dropzone');
            const fi = document.getElementById('json-file-input');
            dz.addEventListener('click', () => fi.click());
            dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
            dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
            dz.addEventListener('drop', e => {
                e.preventDefault(); dz.classList.remove('drag-over');
                const file = e.dataTransfer?.files?.[0];
                if (file) { const r = new FileReader(); r.onload = ev => { paste.value = ev.target.result; updateJsonPreview(paste.value); }; r.readAsText(file); }
            });
            fi.addEventListener('change', e => {
                const file = e.target.files?.[0];
                if (file) { const r = new FileReader(); r.onload = ev => { paste.value = ev.target.result; updateJsonPreview(paste.value); }; r.readAsText(file); }
                fi.value = '';
            });
            document.getElementById('btn-save-only').addEventListener('click', () => saveImported(false));
            document.getElementById('btn-save-play').addEventListener('click', () => saveImported(true));

            document.querySelectorAll('.modal-backdrop').forEach(bg => bg.addEventListener('click', e => { if (e.target === bg) bg.classList.remove('open'); }));

            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            window.addEventListener('pointercancel', onPointerUp);

            window.addEventListener('keydown', e => {
                if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
                if (e.key === 'Escape') {
                    document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
                    if (gameState.selectedSource) { gameState.selectedSource = null; renderApp(); }
                    return;
                }
                if (e.key.toLowerCase() === 'm') { SoundFX.toggle(); renderApp(); return; }
                if (viewMode !== 'game') return;
                if (e.code === 'Space') { e.preventDefault(); drawStock(); }
                else if (e.key.toLowerCase() === 'z') undoMove();
                else if (e.key.toLowerCase() === 'h') useHint();
                else if (e.key.toLowerCase() === 'j') useJoker();
            });

            renderApp();
        }

        window.addEventListener('DOMContentLoaded', init);
    })();
    </script>
</body>
</html>
