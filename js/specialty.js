/**
 * js/specialty.js – Lernen nach Fachrichtung (Blind-Modus & Überordner-Architektur)
 * - Single Source of Truth: Liest Fälle ungefiltert über getRegisteredCases({ ignoreSpecialtyFilter: true })
 *   und nutzt exakt dasselbe Überordner-Mapping wie Dashboard & Bookshelf.
 * - Integrierte, Lazy-Load-sichere Überordner-Filterleiste (kein stilles Ausblenden mehr).
 * - Volle Kompatibilität mit Dark Mode & Clear Mode (CSS-Variablen, minimalistisches Design).
 * - Live-Sync mit dem Mindmap-Labor über window.MEDCHECK_DASHBOARD_FOLDERS.
 */

(function () {
    'use strict';

    const SPECIALTY_STORAGE_KEY = 'medcheck_specialty_progress';
    const SPECIALTY_EXCLUDED_KEY = 'medcheck_specialty_excluded_supers_v1';
    const MODAL_ID = 'specialty-reveal-modal';

    const specialtySession = {
        field: null,       // Aktiver Überordner oder '__ALL_SUPER_FOLDERS__'
        queue: [],         // Zufällige Queue der case_ids
        totalCount: 0,
        currentIndex: 0,
        currentId: null,
        recorded: false
    };

    // Reihenfolge wichtig: Spezifische Fächer (Psyche/Ethik/Recht, Reproduktion) VOR allgemeinen Begriffen
    const SUPER_FOLDER_STYLE_RULES = [
        {
            match: ['psyche', 'ethik', 'recht', 'forens'],
            icon: '⚖️',
            color: '#6366f1',
            keywords: [
                '0.30.', 'psych', 'ethik', 'recht', 'legal', 'forens', 'rechtsmedizin', 'toxikologie',
                'thanatologie', 'leichenschau', 'dna', 'sucht', 'schizophren', 'neurotisch', 'neurot',
                'anpassung', 'affektiv', 'persönlichkeits', 'suizid', 'sozial', 'depression', 'bipolar',
                'angststörung', 'zwangsstörung', 'delir'
            ]
        },
        {
            match: ['reproduktion', 'gyn', 'geburt'],
            icon: '🧬',
            color: '#ec4899',
            keywords: [
                'repro', 'gyn', 'geburt', 'schwanger', 'fertilit', 'zyklus', 'ovari', 'uterus', 'mamma',
                'plazenta', 'perinatal', 'androlog'
            ]
        },
        {
            match: ['nervensystem', 'sinnesorgane', 'neuro'],
            icon: '🧠',
            color: '#3b82f6',
            keywords: [
                '29.2.', 'neuro', 'nerv', 'sinnes', 'auge', 'ophthal', 'hno', 'hals-nasen', 'ohr',
                'myelon', 'rückenmark', 'hirn', 'hydrocephal', 'hydrozephal', 'liquor',
                'anfallsleiden', 'epilep', 'bewegungsstörung', 'parkinson', 'demenz',
                'infektionen des zentralen', 'hirntumor', 'zns-tumor', 'schwindel', 'kopfschmerz',
                'stroke', 'schlaganfall', 'cjk', 'ftd', 'lbd', 'zns', 'cns', 'mening'
            ]
        },
        {
            match: ['kardio', 'herz', 'kreislauf', 'gefäss', 'gefaess'],
            icon: '🫀',
            color: '#ef4444',
            keywords: ['kardio', 'herz', 'kreislauf', 'stemi', 'acs', 'ekg', 'gefäss', 'angiologie']
        },
        {
            match: ['pneumo', 'lunge', 'atemweg', 'thorax'],
            icon: '🫁',
            color: '#06b6d4',
            keywords: ['pneumo', 'lunge', 'lae', 'embolie', 'asthma', 'copd', 'thorax']
        },
        {
            match: ['hämato', 'haemato', 'onko', 'blut'],
            icon: '🩸',
            color: '#e11d48',
            keywords: ['hämato', 'haemato', 'onko', 'lymph', 'leukämie', 'anämie', 'gerinnung']
        },
        {
            match: ['gastro', 'verdauung', 'leber', 'viszeral'],
            icon: '🩺',
            color: '#f59e0b',
            keywords: ['gastro', 'leber', 'hepato', 'darm', 'pankreas', 'magen', 'viszeral']
        },
        {
            match: ['nephro', 'niere', 'uro'],
            icon: '💧',
            color: '#0ea5e9',
            keywords: ['nephro', 'niere', 'uro', 'elektrolyt', 'säure-basen']
        },
        {
            match: ['endokrin', 'stoffwechsel', 'hormon'],
            icon: '⚗️',
            color: '#10b981',
            keywords: ['endokrin', 'diabetes', 'schilddrüse', 'hormon', 'stoffwechsel']
        },
        {
            match: ['infekt', 'immun', 'rheuma'],
            icon: '🦠',
            color: '#22c55e',
            keywords: ['infekt', 'immun', 'sepsis', 'mikrobio', 'rheuma', 'autoimmun']
        },
        {
            match: ['chirurg', 'ortho', 'trauma', 'bewegungsapparat'],
            icon: '🦴',
            color: '#f97316',
            keywords: ['chirurg', 'ortho', 'trauma', 'fraktur', 'unfall', 'bewegungsapparat']
        },
        {
            match: ['notfall', 'intensiv', 'anästhes', 'anaesthes'],
            icon: '🚑',
            color: '#dc2626',
            keywords: ['notfall', 'intensiv', 'anästhesie', 'schock', 'reanimation']
        },
        {
            match: ['pharma', 'medikament'],
            icon: '💊',
            color: '#14b8a6',
            keywords: ['pharma', 'medikament', 'wirkstoff', 'antibiotika']
        },
        {
            match: ['pädiatr', 'paediatr', 'kind'],
            icon: '🧸',
            color: '#38bdf8',
            keywords: ['pädiatr', 'kind', 'säugling', 'neonat']
        },
        {
            match: ['derma', 'haut'],
            icon: '🩹',
            color: '#fb7185',
            keywords: ['derma', 'haut', 'ekzem', 'exanthem']
        }
    ];

    let manualDashboardFoldersOverride = null;

    // ============================================================================
    // 0. SCOPED STYLES (DARK MODE + CLEAR MODE, MINIMAL CLINICAL PRO)
    // ============================================================================
    function ensureSpecialtyStyles() {
        if (document.getElementById('mc-specialty-pro-css')) return;
        const style = document.createElement('style');
        style.id = 'mc-specialty-pro-css';
        style.textContent = `
            .sp-hub-stack {
                display: flex;
                flex-direction: column;
                gap: 14px;
                width: 100%;
                grid-column: 1 / -1;
            }
            .sp-filter-strip {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                padding: 10px 14px;
                border-radius: 12px;
                background: var(--surface-card, #131c31);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.14));
                box-shadow: var(--elevation-card-shadow, none);
            }
            .sp-filter-chips {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 6px;
            }
            .sp-chip {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 5px 11px;
                border-radius: 999px;
                font-size: 0.76rem;
                font-weight: 600;
                font-family: inherit;
                cursor: pointer;
                transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
                background: var(--surface-subtle, #0f172a);
                color: var(--text-strong, #f8fafc);
            }
            .sp-chip.is-active {
                background: var(--badge-primary-bg, rgba(59, 130, 246, 0.16));
                border-color: var(--primary-action, #2563eb);
                color: var(--text-strong, #f8fafc);
            }
            .sp-chip.is-excluded {
                opacity: 0.5;
                border-style: dashed;
                color: var(--text-muted, #94a3b8);
                text-decoration: line-through;
            }
            .sp-chip-count {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.68rem;
                color: var(--text-muted, #94a3b8);
            }
            .sp-filter-actions {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .sp-link-btn {
                background: transparent;
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.18));
                color: var(--text-muted, #94a3b8);
                border-radius: 7px;
                padding: 4px 9px;
                font-size: 0.72rem;
                font-weight: 600;
                font-family: inherit;
                cursor: pointer;
                transition: color 0.15s ease, border-color 0.15s ease;
            }
            .sp-link-btn:hover {
                color: var(--text-strong, #f8fafc);
                border-color: var(--primary-action, #2563eb);
            }

            .sp-master-banner {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
                padding: 16px 20px;
                border-radius: 14px;
                background: var(--hero-gradient, linear-gradient(108deg, #1e3a8a 0%, #2563eb 55%, #0d9488 100%));
                color: #ffffff;
                cursor: pointer;
                box-shadow: 0 8px 22px -10px rgba(37, 99, 235, 0.38);
                transition: transform 0.16s ease, box-shadow 0.16s ease;
            }
            .sp-master-banner:hover {
                transform: translateY(-1px);
                box-shadow: 0 12px 26px -10px rgba(37, 99, 235, 0.48);
            }
            .sp-master-banner.is-disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none;
            }
            .sp-master-title {
                font-size: 0.96rem;
                font-weight: 800;
                color: #ffffff;
                letter-spacing: -0.015em;
            }
            .sp-master-sub {
                font-size: 0.78rem;
                color: rgba(255, 255, 255, 0.84);
                margin-top: 2px;
            }
            .sp-master-cta {
                background: #ffffff;
                color: #0f172a;
                border: none;
                border-radius: 8px;
                padding: 8px 15px;
                font-size: 0.8rem;
                font-weight: 700;
                font-family: inherit;
                cursor: pointer;
                white-space: nowrap;
            }

            .sp-cards-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
                gap: 14px;
            }
            .sp-card {
                background: var(--surface-card, #131c31);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.14));
                border-top: 3px solid var(--sp-accent, #3b82f6);
                border-radius: 14px;
                padding: 16px 18px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                gap: 14px;
                cursor: pointer;
                box-shadow: var(--elevation-card-shadow, none);
                transition: transform 0.16s ease, border-color 0.16s ease, background 0.16s ease, opacity 0.16s ease;
            }
            .sp-card:hover:not(.is-empty) {
                background: var(--pro-card-hover, var(--surface-card));
                border-color: var(--border-hover, rgba(59, 130, 246, 0.55));
                transform: translateY(-2px);
            }
            .sp-card.is-empty {
                opacity: 0.62;
                cursor: default;
            }
            .sp-card.is-excluded {
                opacity: 0.68;
                border-style: dashed;
                border-top-style: solid;
            }
            .sp-card-head {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 10px;
            }
            .sp-card-title {
                margin: 0;
                font-size: 0.96rem;
                font-weight: 700;
                color: var(--text-strong, #f8fafc);
                line-height: 1.3;
            }
            .sp-card-count-pill {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.7rem;
                font-weight: 700;
                color: var(--text-muted, #94a3b8);
                background: var(--surface-subtle, #0f172a);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.16));
                padding: 2px 8px;
                border-radius: 999px;
                white-space: nowrap;
            }
            .sp-topics-wrap {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                max-height: 112px;
                overflow-y: auto;
            }
            .sp-topic-pill {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                padding: 3px 8px;
                border-radius: 7px;
                font-size: 0.72rem;
                font-weight: 500;
                background: var(--surface-subtle, #0f172a);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.14));
                color: var(--text-body, #cbd5e1);
                max-width: 100%;
            }
            .sp-topic-pill-name {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .sp-topic-pill-num {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.66rem;
                color: var(--text-muted, #94a3b8);
                flex-shrink: 0;
            }
            .sp-empty-hint {
                font-size: 0.76rem;
                color: var(--text-dim, #64748b);
            }
            .sp-card-foot {
                border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.1));
                padding-top: 10px;
                display: flex;
                flex-direction: column;
                gap: 7px;
            }
            .sp-prog-meta {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 0.74rem;
                font-weight: 600;
                color: var(--text-muted, #94a3b8);
            }
            .sp-prog-pct {
                font-family: 'JetBrains Mono', monospace;
                font-weight: 700;
                color: var(--text-strong, #f8fafc);
            }
            .sp-prog-track {
                width: 100%;
                height: 5px;
                border-radius: 999px;
                background: var(--surface-subtle, rgba(148, 163, 184, 0.16));
                overflow: hidden;
            }
            .sp-prog-fill {
                height: 100%;
                border-radius: 999px;
                background: var(--pro-prog-fill, var(--primary-action, #2563eb));
                transition: width 0.3s ease;
            }
            .sp-card-foot-actions {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-top: 2px;
            }
            .sp-paused-tag {
                font-size: 0.68rem;
                font-weight: 700;
                color: var(--warning, #f59e0b);
            }
            .sp-mini-action {
                background: var(--surface-subtle, #0f172a);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.18));
                color: var(--text-body, #cbd5e1);
                padding: 4px 9px;
                border-radius: 7px;
                font-size: 0.71rem;
                font-weight: 600;
                font-family: inherit;
                cursor: pointer;
                margin-left: auto;
            }
            .sp-mini-action:hover {
                border-color: var(--primary-action, #2563eb);
                color: var(--text-strong, #f8fafc);
            }

            /* Player Blind-Mode Top Controls */
            .sp-top-btn {
                padding: 5px 11px;
                border-radius: 7px;
                font-size: 0.76rem;
                font-weight: 700;
                font-family: inherit;
                cursor: pointer;
                flex-shrink: 0;
                transition: background 0.15s ease, border-color 0.15s ease;
            }
            .sp-top-btn-outline {
                background: var(--surface-subtle, rgba(59, 130, 246, 0.12));
                color: var(--accent-blue, #3b82f6);
                border: 1px solid var(--border-subtle, rgba(59, 130, 246, 0.35));
            }
            .sp-top-btn-outline:hover {
                border-color: var(--primary-action, #2563eb);
            }
            .sp-top-btn-primary {
                background: var(--primary-action, #2563eb);
                color: #ffffff;
                border: 1px solid transparent;
            }
            .sp-top-btn-primary:hover {
                background: var(--primary-action-hover, #1d4ed8);
            }
            .sp-top-btn-primary.is-done {
                background: #10b981;
            }

            /* Reveal & Finish Modal (Dark + Clear Mode) */
            .sp-modal-backdrop {
                position: fixed;
                inset: 0;
                background: rgba(2, 6, 23, 0.72);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                z-index: 9999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .sp-modal-card {
                background: var(--surface-card, #131c31);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
                border-radius: 16px;
                max-width: 540px;
                width: 100%;
                padding: 22px 24px;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
                color: var(--text-strong, #f8fafc);
            }
            .sp-modal-tags {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
            }
            .sp-modal-tag {
                font-size: 0.72rem;
                font-weight: 700;
                padding: 3px 9px;
                border-radius: 999px;
                background: var(--surface-subtle, #0f172a);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
                color: var(--text-body, #cbd5e1);
            }
            .sp-modal-tag.is-primary {
                background: var(--badge-primary-bg, rgba(37, 99, 235, 0.16));
                border-color: transparent;
                color: var(--badge-primary-text, #60a5fa);
            }
            .sp-modal-box {
                background: var(--surface-subtle, #0f172a);
                border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.15));
                border-left: 3px solid var(--primary-action, #2563eb);
                border-radius: 10px;
                padding: 12px 14px;
                margin-bottom: 12px;
                font-size: 0.85rem;
                line-height: 1.5;
                color: var(--text-body, #cbd5e1);
            }
            .sp-modal-box.is-pearl {
                border-left-color: #10b981;
            }
            .sp-modal-actions {
                display: flex;
                justify-content: flex-end;
                gap: 8px;
                margin-top: 16px;
                flex-wrap: wrap;
            }
        `;
        document.head.appendChild(style);
    }

    // ============================================================================
    // 1. SPEICHER & PERSISTENZ
    // ============================================================================
    const SpecialtyStore = {
        getAll() {
            try {
                const data = JSON.parse(localStorage.getItem(SPECIALTY_STORAGE_KEY));
                return data && typeof data === 'object' ? data : {};
            } catch (_e) {
                return {};
            }
        },
        get(field) {
            const e = this.getAll()[field] || {};
            return {
                completedCaseIds: Array.isArray(e.completedCaseIds) ? e.completedCaseIds : [],
                totalScore: e.totalScore || 0,
                lastPlayed: e.lastPlayed || null
            };
        },
        save(field, entry) {
            const all = this.getAll();
            all[field] = entry;
            try {
                localStorage.setItem(SPECIALTY_STORAGE_KEY, JSON.stringify(all));
            } catch (e) {
                console.error('Specialty-Progress Schreibfehler:', e);
            }
            if (window.Cloud && typeof window.Cloud.scheduleProgressSync === 'function') {
                window.Cloud.scheduleProgressSync();
            }
        },
        resetCompleted(field) {
            const e = this.get(field);
            this.save(field, { ...e, completedCaseIds: [] });
        }
    };

    // ============================================================================
    // 2. HELPER & ÜBERORDNER-AUFLÖSUNG (100% SYNCHRON MIT APP.JS)
    // ============================================================================
    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/[&<>'"]/g,
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    function escapeInlineJsArg(str) {
        return String(str || '')
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/\r/g, '')
            .replace(/\n/g, ' ')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function normalizeFolderSlug(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .replace(/ä/g, 'ae')
            .replace(/ö/g, 'oe')
            .replace(/ü/g, 'ue')
            .replace(/ß/g, 'ss')
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    function formatTopicLabel(rawName) {
        const clean = String(rawName || '').trim();
        const match = clean.match(/^(\d+(?:\.\d+)+)[\s_-]+(.+)$/);
        return match ? match[2].trim() : clean;
    }

    /**
     * Holt IMMER alle registrierten Fälle UNGEFILTERT (Single Source of Truth).
     * Verhindert, dass Überordner durch einen unsichtbaren Blind-Filter auf 0 fallen.
     */
    function getAllCasesUnfiltered() {
        if (typeof window.getRegisteredCases === 'function') {
            return window.getRegisteredCases({ ignoreSpecialtyFilter: true }) || [];
        }
        if (typeof window.getCustomCases === 'function') {
            return window.getCustomCases({ ignoreSpecialtyFilter: true }) || [];
        }
        return [];
    }

    function getExcludedSuperFolders() {
        if (typeof window.getExcludedSpecialtySuperFolders === 'function') {
            try {
                const list = window.getExcludedSpecialtySuperFolders();
                if (Array.isArray(list)) return list;
            } catch (_e) {}
        }
        try {
            const raw = JSON.parse(localStorage.getItem(SPECIALTY_EXCLUDED_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_e) {
            return [];
        }
    }

    function toggleExcludedSuperFolder(superTitle) {
        if (typeof window.toggleSpecialtySuperFolderFilter === 'function') {
            window.toggleSpecialtySuperFolderFilter(superTitle);
            return;
        }
        const clean = String(superTitle || '').trim();
        if (!clean) return;
        const current = getExcludedSuperFolders();
        const next = current.includes(clean)
            ? current.filter(s => s !== clean)
            : [...current, clean];
        try {
            localStorage.setItem(SPECIALTY_EXCLUDED_KEY, JSON.stringify(next));
        } catch (_e) {}
        renderSpecialtyHub();
    }

    function setAllExcludedSuperFolders(enableAll) {
        if (typeof window.setAllSpecialtySuperFolderFilters === 'function') {
            window.setAllSpecialtySuperFolderFilters(enableAll);
            return;
        }
        const next = enableAll ? [] : getActiveSuperFoldersList();
        try {
            localStorage.setItem(SPECIALTY_EXCLUDED_KEY, JSON.stringify(next));
        } catch (_e) {}
        renderSpecialtyHub();
    }

    function getActiveSuperFoldersList() {
        const defaults = [
            'Nervensystem und Sinnesorgane',
            'Psyche / Ethik / Recht',
            'Reproduktion',
            'Allgemein'
        ];

        let rawList = null;
        if (typeof window.getSuperFolderOrder === 'function') {
            try {
                const fromApp = window.getSuperFolderOrder();
                if (Array.isArray(fromApp) && fromApp.length > 0) {
                    rawList = fromApp;
                }
            } catch (_e) {}
        }

        if (!rawList) {
            try {
                const savedOrder = JSON.parse(localStorage.getItem('medcheck_super_folder_order_v1') || 'null');
                if (Array.isArray(savedOrder) && savedOrder.length > 0) {
                    rawList = savedOrder;
                }
            } catch (_e) {}
        }

        const list = (rawList || defaults)
            .map(s => String(s || '').trim())
            .filter(Boolean);

        return Array.from(new Set(list.length > 0 ? list : defaults));
    }

    function matchSuperFolderName(candidate, availableSupers) {
        if (!candidate) return null;
        const clean = String(candidate).trim();
        if (availableSupers.includes(clean)) return clean;

        const cleanLower = clean.toLowerCase();
        const ciMatch = availableSupers.find(s => s.toLowerCase() === cleanLower);
        if (ciMatch) return ciMatch;

        const cleanSlug = normalizeFolderSlug(clean);
        if (cleanSlug) {
            const slugMatch = availableSupers.find(s => normalizeFolderSlug(s) === cleanSlug);
            if (slugMatch) return slugMatch;
        }
        return null;
    }

    /**
     * Ordnet jeden Unterordner exakt wie im Dashboard seinem Überordner zu:
     * 1. Manuelles Mapping (exakt, case-insensitiv & slug-normalisiert)
     * 2. Direkter Treffer mit einem Überordner
     * 3. Korrekte Fach-Heuristik (Psyche/Recht & Reproduktion VOR Neuro/Tumor!)
     * 4. Fallback auf window.getSuperFolderForCategory aus app.js
     */
    function getSuperFolderForSubTopic(subTopicName) {
        if (!subTopicName) return 'Allgemein';
        const clean = String(subTopicName).trim();
        const cleanLower = clean.toLowerCase();
        const cleanSlug = normalizeFolderSlug(clean);
        const availableSupers = getActiveSuperFoldersList();

        // 1. Gespeichertes Drag&Drop-Mapping aus dem Dashboard prüfen
        try {
            const mapping = JSON.parse(localStorage.getItem('medcheck_folder_super_mapping') || '{}');
            if (mapping && typeof mapping === 'object') {
                let mappedTarget = mapping[clean];
                if (!mappedTarget) {
                    const matchedKey = Object.keys(mapping).find(k =>
                        k.trim().toLowerCase() === cleanLower ||
                        (cleanSlug && normalizeFolderSlug(k) === cleanSlug)
                    );
                    if (matchedKey) mappedTarget = mapping[matchedKey];
                }
                const resolvedSuper = matchSuperFolderName(mappedTarget, availableSupers);
                if (resolvedSuper) return resolvedSuper;
            }
        } catch (_e) {}

        // 2. Direkter Treffer, falls der Unterordner bereits wie ein Überordner heisst
        const directMatch = matchSuperFolderName(clean, availableSupers);
        if (directMatch) return directMatch;

        // 3. Explizites "Allgemein"
        if (cleanLower === 'allgemein' || cleanLower.startsWith('allgemein') || cleanLower === 'sonstiges' || cleanLower === 'uncategorized') {
            return matchSuperFolderName('Allgemein', availableSupers) || 'Allgemein';
        }

        // 4. Fach-Heuristik in strikter Prioritätsreihenfolge (Psyche & Repro VOR Neuro!)
        const findSuperByTokens = (tokens) =>
            availableSupers.find(s => tokens.some(t => s.toLowerCase().includes(t))) || null;

        const psycheSuper = findSuperByTokens(['psyche', 'ethik', 'recht', 'forens']);
        if (
            psycheSuper && (
                cleanLower.includes('0.30.') || cleanLower.includes('psych') || cleanLower.includes('ethik') ||
                cleanLower.includes('recht') || cleanLower.includes('legal') || cleanLower.includes('forens') ||
                cleanLower.includes('thanatolog') || cleanLower.includes('leichenschau') || cleanLower.includes('toxikolog') ||
                cleanLower.includes('sucht') || cleanLower.includes('schizophren') || cleanLower.includes('neurot') ||
                cleanLower.includes('anpassung') || cleanLower.includes('affektiv') || cleanLower.includes('persönlichkeits') ||
                cleanLower.includes('suizid') || cleanLower.includes('sozial') || cleanLower.includes('delir') ||
                cleanLower.includes('depression') || cleanLower.includes('bipolar') || cleanLower.includes('angst')
            )
        ) {
            return psycheSuper;
        }

        const reproSuper = findSuperByTokens(['repro', 'gyn', 'geburt']);
        if (
            reproSuper && (
                cleanLower.includes('repro') || cleanLower.includes('gyn') || cleanLower.includes('geburt') ||
                cleanLower.includes('schwanger') || cleanLower.includes('fertilit') || cleanLower.includes('zyklus') ||
                cleanLower.includes('ovari') || cleanLower.includes('uterus') || cleanLower.includes('mamma') ||
                cleanLower.includes('plazenta') || cleanLower.includes('perinatal')
            )
        ) {
            return reproSuper;
        }

        const neuroSuper = findSuperByTokens(['nervensystem', 'sinnesorgane', 'neuro']);
        if (
            neuroSuper && (
                cleanLower.includes('29.2.') || cleanLower.includes('neuro') || cleanLower.includes('nerv') ||
                cleanLower.includes('sinnes') || cleanLower.includes('auge') || cleanLower.includes('ophthal') ||
                cleanLower.includes('hno') || cleanLower.includes('hals-nasen') || cleanLower.includes('ohr') ||
                cleanLower.includes('myelon') || cleanLower.includes('rückenmark') || cleanLower.includes('hirn') ||
                cleanLower.includes('gehirn') || cleanLower.includes('spinal') || cleanLower.includes('mening') ||
                cleanLower.includes('hydrocephal') || cleanLower.includes('hydrozephal') || cleanLower.includes('liquor') ||
                cleanLower.includes('anfallsleiden') || cleanLower.includes('epilep') || cleanLower.includes('bewegungsstörung') ||
                cleanLower.includes('parkinson') || cleanLower.includes('demenz') || cleanLower.includes('infektionen des zentralen') ||
                cleanLower.includes('schwindel') || cleanLower.includes('kopfschmerz') || cleanLower.includes('zns') ||
                cleanLower.includes('cns') || cleanLower.includes('cjk')
            )
        ) {
            return neuroSuper;
        }

        // 5. Fallback auf app.js (deckt auch weitere benutzerdefinierte Überordner ab)
        if (typeof window.getSuperFolderForCategory === 'function') {
            const fromApp = window.getSuperFolderForCategory(clean);
            const matched = matchSuperFolderName(fromApp, availableSupers);
            if (matched) return matched;
        }

        return matchSuperFolderName('Allgemein', availableSupers) || 'Allgemein';
    }

    function resolveSubTopicForCase(caseObj) {
        if (!caseObj) return 'Allgemein';
        return (caseObj.folder_name || caseObj.metadata?.medical_field || caseObj.medical_field || 'Allgemein').trim();
    }

    function resolveSuperFolderForCase(caseObj) {
        if (!caseObj) return 'Allgemein';
        return getSuperFolderForSubTopic(resolveSubTopicForCase(caseObj));
    }

    // ============================================================================
    // 2B. LIVE-SYNCHRONISATION DER DASHBOARD-ORDNER FÜR MINDMAP.JS
    // ============================================================================
    function getMindmapFolderIdForSuperTitle(superTitle) {
        const clean = String(superTitle || '').trim();
        if (clean.toLowerCase() === 'allgemein') return 'sonstige';
        return normalizeFolderSlug(clean) || 'sonstige';
    }

    function getStyleMetaForSuperFolder(superTitle) {
        const lower = String(superTitle || '').toLowerCase();
        if (lower === 'allgemein') {
            return { icon: '📂', color: '#64748b', keywords: [] };
        }
        const matched = SUPER_FOLDER_STYLE_RULES.find(rule =>
            rule.match.some(token => lower.includes(token))
        );
        if (matched) {
            return { icon: matched.icon, color: matched.color, keywords: [...matched.keywords] };
        }
        return { icon: '📁', color: '#3b82f6', keywords: [lower] };
    }

    function buildDashboardFoldersForMindmap() {
        if (Array.isArray(manualDashboardFoldersOverride) && manualDashboardFoldersOverride.length > 0) {
            return manualDashboardFoldersOverride;
        }

        const superFolders = getActiveSuperFoldersList();
        const extraKeywordsBySuper = new Map();
        superFolders.forEach(s => extraKeywordsBySuper.set(s, new Set()));

        try {
            const mapping = JSON.parse(localStorage.getItem('medcheck_folder_super_mapping') || '{}');
            if (mapping && typeof mapping === 'object') {
                Object.entries(mapping).forEach(([subTopic, superName]) => {
                    const resolvedSuper = matchSuperFolderName(superName, superFolders);
                    if (resolvedSuper && extraKeywordsBySuper.has(resolvedSuper) && subTopic) {
                        extraKeywordsBySuper.get(resolvedSuper).add(String(subTopic).trim().toLowerCase());
                    }
                });
            }
        } catch (_e) {}

        // Immer ungefiltert lesen, damit der Mindmap-Sync nicht von Blind-Filtern abhängt
        const allCases = getAllCasesUnfiltered();
        allCases.forEach(c => {
            const sTitle = resolveSuperFolderForCase(c);
            const subTopic = resolveSubTopicForCase(c);
            if (extraKeywordsBySuper.has(sTitle) && subTopic && subTopic.toLowerCase() !== 'allgemein') {
                extraKeywordsBySuper.get(sTitle).add(subTopic.toLowerCase());
            }
        });

        const seenIds = new Set();
        return superFolders.map((superTitle, idx) => {
            let id = getMindmapFolderIdForSuperTitle(superTitle);
            if (seenIds.has(id)) id = `${id}_${idx + 1}`;
            seenIds.add(id);

            const styleMeta = getStyleMetaForSuperFolder(superTitle);
            const dynamicKws = Array.from(extraKeywordsBySuper.get(superTitle) || []);
            const combinedKeywords = id === 'sonstige'
                ? []
                : Array.from(new Set([
                    superTitle.toLowerCase(),
                    ...styleMeta.keywords,
                    ...dynamicKws
                ])).filter(Boolean);

            return {
                id,
                label: superTitle,
                icon: styleMeta.icon,
                color: styleMeta.color,
                keywords: combinedKeywords,
                orderIndex: idx
            };
        });
    }

    function openMindmapsForSuperFolder(superTitle) {
        if (!window.MindmapModule || typeof window.MindmapModule.openFolder !== 'function') return;
        const folderId = getMindmapFolderIdForSuperTitle(superTitle);

        if (typeof window.switchTab === 'function') {
            try {
                const mindmapNavBtn = document.querySelector('[data-view="mindmap"], [data-tab="mindmap"], [onclick*="mindmap"]');
                window.switchTab('mindmap', mindmapNavBtn || undefined);
            } catch (_e) {}
        }
        window.MindmapModule.openFolder(folderId);
    }

    /**
     * Holt alle Fälle eines Überordners (oder alle aktiven Überordner bei '__ALL_SUPER_FOLDERS__').
     * Ein gezielt angeklickter Überordner liefert IMMER alle seine Fälle – unabhängig vom Gesamt-Filter.
     */
    function getSpecialtyCases(superFolderName) {
        const all = getAllCasesUnfiltered();
        if (superFolderName === '__ALL_SUPER_FOLDERS__') {
            const excluded = new Set(getExcludedSuperFolders());
            return all.filter(c => !excluded.has(resolveSuperFolderForCase(c)));
        }
        const target = String(superFolderName || '').trim();
        return all.filter(c => resolveSuperFolderForCase(c) === target);
    }

    function shuffleFisherYates(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function buildQueue(superFolderName) {
        const allMatching = getSpecialtyCases(superFolderName);
        const allIds = allMatching.map(c => c.case_id).filter(Boolean);
        const doneSet = new Set(SpecialtyStore.get(superFolderName).completedCaseIds.filter(id => allIds.includes(id)));

        const unsolved = shuffleFisherYates(allIds.filter(id => !doneSet.has(id)));
        return unsolved.length > 0 ? unsolved : shuffleFisherYates(allIds);
    }

    // ============================================================================
    // 3. TOP-BUTTONS IM PLAYER ("Diagnose" & "Nächstes Thema")
    // ============================================================================
    function ensureTopNewCaseButton() {
        ensureSpecialtyStyles();
        const badge = document.getElementById('player-case-badge-title');
        const wrap = badge ? badge.parentElement : null;
        if (!wrap) return;

        wrap.style.display = 'inline-flex';
        wrap.style.alignItems = 'center';
        wrap.style.gap = '8px';
        wrap.style.flexWrap = 'wrap';

        let revealBtn = document.getElementById('btn-top-reveal-case');
        if (!revealBtn) {
            revealBtn = document.createElement('button');
            revealBtn.id = 'btn-top-reveal-case';
            revealBtn.type = 'button';
            revealBtn.className = 'sp-top-btn sp-top-btn-outline';
            revealBtn.textContent = 'Diagnose';
            revealBtn.title = 'Diagnose & Take-Home-Pearl aufdecken';
            revealBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.revealDiagnosis();
            };
            wrap.appendChild(revealBtn);
        }

        let newBtn = document.getElementById('btn-top-new-case');
        if (!newBtn) {
            newBtn = document.createElement('button');
            newBtn.id = 'btn-top-new-case';
            newBtn.type = 'button';
            newBtn.className = 'sp-top-btn sp-top-btn-primary';
            newBtn.textContent = 'Nächster Fall →';
            newBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                window.nextSpecialtyCase();
            };
            wrap.appendChild(newBtn);
        }

        const showBlindControls = !!window.isSpecialtyBlindMode;
        revealBtn.style.display = showBlindControls ? 'inline-flex' : 'none';
        newBtn.style.display = showBlindControls ? 'inline-flex' : 'none';
    }

    // ============================================================================
    // 4. STEUERUNG DES FACHRICHTUNGS-MODUS (ÜBERORDNER-SESSION)
    // ============================================================================
    function startSpecialty(superFolderName) {
        const cases = getSpecialtyCases(superFolderName);
        if (!cases.length) {
            const msg = superFolderName === '__ALL_SUPER_FOLDERS__'
                ? 'Aktiviere zuerst mindestens einen Überordner mit Fällen im Filter oben.'
                : `Im Überordner „${superFolderName}“ befinden sich aktuell noch keine Fälle.`;
            if (window.MedUI && typeof window.MedUI.openDialog === 'function') {
                window.MedUI.openDialog({
                    kicker: 'Blind-Modus',
                    title: 'Keine Fälle im Pool',
                    message: msg,
                    confirmText: 'OK',
                    cancelText: ''
                });
            } else {
                alert(msg);
            }
            return;
        }

        const validIds = new Set(cases.map(c => c.case_id));
        const completedInSuper = SpecialtyStore.get(superFolderName).completedCaseIds.filter(id => validIds.has(id));

        if (completedInSuper.length >= cases.length) {
            SpecialtyStore.resetCompleted(superFolderName);
        }

        specialtySession.field = superFolderName;
        specialtySession.queue = buildQueue(superFolderName);
        specialtySession.totalCount = specialtySession.queue.length;
        specialtySession.currentIndex = 0;
        specialtySession.currentId = null;
        specialtySession.recorded = false;

        window.isSpecialtyBlindMode = true;
        window.nextSpecialtyCase();
    }

    function nextSpecialtyCase() {
        window.closeRevealModal();

        const allById = new Map(getAllCasesUnfiltered().map(c => [c.case_id, c]));

        while (specialtySession.queue && specialtySession.queue.length > 0) {
            const nextId = specialtySession.queue.shift();
            const targetCaseObj = allById.get(nextId);
            if (!targetCaseObj) continue;

            specialtySession.currentIndex++;
            specialtySession.currentId = nextId;
            specialtySession.recorded = false;

            const nextBtn = document.getElementById('btn-top-new-case');
            if (nextBtn) {
                nextBtn.classList.remove('is-done');
                const remaining = specialtySession.queue.length;
                nextBtn.textContent = remaining > 0
                    ? `Nächster (${specialtySession.currentIndex}/${specialtySession.totalCount}) →`
                    : 'Abschließen ✓';
            }

            if (typeof window.loadCaseById === 'function') {
                // overrideCase verhindert, dass ein einzelner Überordner-Klick von einem
                // aktiven Gesamt-Filter in app.js blockiert wird
                window.loadCaseById(nextId, { specialty: true, overrideCase: targetCaseObj });
            }
            setTimeout(ensureTopNewCaseButton, 50);
            return;
        }

        showSpecialtyFinished();
    }

    function applyBlindHeader(blind, caseData) {
        ensureTopNewCaseButton();

        const badge = document.getElementById('player-case-badge-title');
        const wrap = badge ? badge.parentElement : null;

        if (wrap && wrap.firstChild && wrap.firstChild.nodeType === Node.TEXT_NODE) {
            wrap.firstChild.nodeValue = blind ? 'Blind-Modus: ' : 'Aktiver Fall: ';
        }

        if (badge) {
            if (blind) {
                const rawField = specialtySession.field || resolveSuperFolderForCase(caseData);
                const displayField = rawField === '__ALL_SUPER_FOLDERS__' ? 'Gesamt-Rotation' : rawField;
                const progressText = specialtySession.totalCount > 0
                    ? ` · ${specialtySession.currentIndex}/${specialtySession.totalCount}`
                    : '';
                badge.innerText = `${displayField}${progressText}`;
            } else if (caseData) {
                badge.innerText = caseData.metadata?.title || caseData.case_id || '';
            }
        }

        const overviewTab = document.getElementById('tab-btn-overview');
        if (overviewTab) {
            overviewTab.style.display = blind ? 'none' : '';
        }
    }

    // ============================================================================
    // 5. FORTSCHRITT & REVEAL-MODALS
    // ============================================================================
    function recordSpecialtyCompletion() {
        if (specialtySession.recorded || !window.activeCaseData) return;
        specialtySession.recorded = true;

        const superField = specialtySession.field || resolveSuperFolderForCase(window.activeCaseData);
        if (!superField) return;

        const reward = window.activeCaseData.metadata?.xp_reward || 900;
        const entry = SpecialtyStore.get(superField);

        if (!entry.completedCaseIds.includes(window.activeCaseData.case_id)) {
            entry.completedCaseIds.push(window.activeCaseData.case_id);
        }
        entry.totalScore += reward;
        entry.lastPlayed = new Date().toISOString();
        SpecialtyStore.save(superField, entry);

        if (superField === '__ALL_SUPER_FOLDERS__') {
            const actualSuper = resolveSuperFolderForCase(window.activeCaseData);
            const subEntry = SpecialtyStore.get(actualSuper);
            if (!subEntry.completedCaseIds.includes(window.activeCaseData.case_id)) {
                subEntry.completedCaseIds.push(window.activeCaseData.case_id);
                SpecialtyStore.save(actualSuper, subEntry);
            }
        }
    }

    function onSpecialtyCompletionChange(allCompleted) {
        if (window.isSpecialtyBlindMode && allCompleted) {
            recordSpecialtyCompletion();
            const nextBtn = document.getElementById('btn-top-new-case');
            if (nextBtn) {
                nextBtn.classList.add('is-done');
                const hasMore = specialtySession.queue && specialtySession.queue.length > 0;
                nextBtn.textContent = hasMore
                    ? `✓ Gelöst · Weiter (${specialtySession.currentIndex}/${specialtySession.totalCount}) →`
                    : '✓ Gelöst · Abschließen';
            }
        }
    }

    function closeRevealModal() {
        document.getElementById(MODAL_ID)?.remove();
        const staticModal = document.getElementById('reveal-modal');
        if (staticModal) staticModal.style.display = 'none';
    }

    function revealDiagnosis() {
        if (!window.activeCaseData) return;
        ensureSpecialtyStyles();

        const meta = window.activeCaseData.metadata || {};
        const doc = window.activeCaseData.extra_tasks?.doctordle;
        const pearl = (Array.isArray(doc) ? doc[0] : doc)?.learning_pearl || '';
        const summary = window.activeCaseData.case_overview?.summary || '';
        const superField = resolveSuperFolderForCase(window.activeCaseData);
        const subTopic = formatTopicLabel(resolveSubTopicForCase(window.activeCaseData));
        const primary = meta.primary_disease || meta.title || window.activeCaseData.case_id;
        const hasMore = specialtySession.queue && specialtySession.queue.length > 0;

        const modalHtml = `
            <div id="${MODAL_ID}" class="sp-modal-backdrop" onclick="if(event.target === this) window.closeRevealModal()">
                <div class="sp-modal-card" role="dialog" aria-modal="true">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:14px;">
                        <div class="sp-modal-tags">
                            <span class="sp-modal-tag is-primary">${escapeHtml(superField)}</span>
                            <span class="sp-modal-tag">${escapeHtml(subTopic)}</span>
                        </div>
                        <button type="button" onclick="window.closeRevealModal()" style="background:none; border:none; color:var(--text-muted); font-size:1.35rem; cursor:pointer; line-height:1;">&times;</button>
                    </div>
                    <h2 style="color:var(--accent-blue); margin:0 0 6px 0; font-size:1.25rem; font-weight:800;">${escapeHtml(primary)}</h2>
                    <p style="color:var(--text-muted); font-size:0.86rem; margin:0 0 16px 0;">${escapeHtml(meta.title || '')}</p>

                    ${summary ? `
                        <div class="sp-modal-box">
                            <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:4px;">Synthese</div>
                            <div>${escapeHtml(summary)}</div>
                        </div>
                    ` : ''}

                    ${pearl ? `
                        <div class="sp-modal-box is-pearl">
                            <div style="font-size:0.72rem; font-weight:700; text-transform:uppercase; color:#10b981; margin-bottom:4px;">Take-Home-Pearl</div>
                            <div>${escapeHtml(pearl)}</div>
                        </div>
                    ` : ''}

                    <div class="sp-modal-actions">
                        <button type="button" class="action-btn secondary btn-sm" onclick="window.closeRevealModal()">Im Fall bleiben</button>
                        <button type="button" class="action-btn btn-sm" onclick="window.nextSpecialtyCase()">
                            ${hasMore ? 'Nächster Fall →' : 'Abschließen'}
                        </button>
                    </div>
                </div>
            </div>
        `;

        closeRevealModal();
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function showSpecialtyFinished() {
        ensureSpecialtyStyles();
        const rawField = specialtySession.field || 'Fachrichtung';
        const displayField = rawField === '__ALL_SUPER_FOLDERS__' ? 'Gesamt-Rotation' : rawField;
        const escapedFieldJs = escapeInlineJsArg(rawField);
        const totalPlayed = specialtySession.totalCount || getSpecialtyCases(rawField).length;

        const modalHtml = `
            <div id="${MODAL_ID}" class="sp-modal-backdrop" onclick="if(event.target === this) window.closeRevealModal()">
                <div class="sp-modal-card" role="dialog" aria-modal="true" style="text-align:center; max-width:460px;">
                    <h2 style="color:var(--accent-blue); margin:0 0 8px 0; font-size:1.2rem;">Durchlauf abgeschlossen</h2>
                    <p style="color:var(--text-body); font-size:0.88rem; line-height:1.5; margin:0 0 20px 0;">
                        Alle <strong>${totalPlayed} Fälle</strong> aus <strong>${escapeHtml(displayField)}</strong> durchgespielt.
                    </p>
                    <div style="display:flex; flex-direction:column; gap:8px;">
                        <button type="button" class="action-btn" onclick="window.SpecialtyStore.resetCompleted('${escapedFieldJs}'); window.startSpecialty('${escapedFieldJs}');">
                            Neu mischen &amp; wiederholen
                        </button>
                        <button type="button" class="action-btn secondary" onclick="window.closeRevealModal(); window.isSpecialtyBlindMode = false; window.switchTab('dashboard', document.getElementById('nav-dashboard')); window.setLearningMode('specialty');">
                            Zurück zur Übersicht
                        </button>
                    </div>
                </div>
            </div>
        `;
        closeRevealModal();
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    // ============================================================================
    // 6. DASHBOARD-HUB RENDERING (ÜBERORDNER-KARTEN + LAZY-SAFE FILTERLEISTE)
    // ============================================================================
    function renderSpecialtyHub() {
        ensureSpecialtyStyles();
        const hub = document.getElementById('specialty-hub');
        if (!hub) return;

        // Sicherstellen, dass der Container vollbreit rendert (app.js setzt ggf. display: grid)
        if (hub.style.display !== 'none') {
            hub.style.display = 'block';
        }

        // IMMER ungefiltert laden -> kein Überordner erscheint mehr fälschlich leer!
        const allCases = getAllCasesUnfiltered();
        const superOrder = getActiveSuperFoldersList();
        const excludedList = getExcludedSuperFolders();
        const excludedSet = new Set(excludedList);

        const mindmapCountByFolderId = new Map();
        const hasMindmapModule = Boolean(window.MindmapModule && typeof window.MindmapModule.openFolder === 'function');
        if (hasMindmapModule && typeof window.MindmapModule.getFoldersWithStats === 'function') {
            try {
                window.MindmapModule.getFoldersWithStats().forEach(f => {
                    mindmapCountByFolderId.set(f.id, Array.isArray(f.maps) ? f.maps.length : 0);
                });
            } catch (_e) {}
        }

        const superMap = new Map();
        superOrder.forEach(sTitle => {
            superMap.set(sTitle, { cases: [], subTopics: new Map() });
        });

        allCases.forEach(c => {
            const sTitle = resolveSuperFolderForCase(c);
            const subTopic = resolveSubTopicForCase(c);

            if (!superMap.has(sTitle)) {
                superMap.set(sTitle, { cases: [], subTopics: new Map() });
            }
            const entry = superMap.get(sTitle);
            entry.cases.push(c);
            entry.subTopics.set(subTopic, (entry.subTopics.get(subTopic) || 0) + 1);
        });

        const entries = Array.from(superMap.entries());
        if (!entries.length) {
            hub.innerHTML = '<div class="sp-empty-hint" style="padding:20px;">Keine Fachrichtungen verfügbar.</div>';
            return;
        }

        const activeTotalCases = entries
            .filter(([sTitle]) => !excludedSet.has(sTitle))
            .reduce((sum, [, d]) => sum + d.cases.length, 0);

        const hasExcluded = entries.some(([sTitle]) => excludedSet.has(sTitle));

        const filterChipsHtml = entries.map(([sTitle, data]) => {
            const isExcluded = excludedSet.has(sTitle);
            const escapedJs = escapeInlineJsArg(sTitle);
            return `
                <button type="button"
                        class="sp-chip ${isExcluded ? 'is-excluded' : 'is-active'}"
                        onclick="window.SpecialtyModule.toggleFilter('${escapedJs}')"
                        title="${isExcluded ? 'Für Gesamt-Rotation aktivieren' : 'Aus Gesamt-Rotation ausblenden'}">
                    <span>${escapeHtml(sTitle)}</span>
                    <span class="sp-chip-count">${data.cases.length}</span>
                </button>
            `;
        }).join('');

        const cardsHtml = entries.map(([superTitle, data]) => {
            const count = data.cases.length;
            const isExcluded = excludedSet.has(superTitle);
            const subTopicsEntries = Array.from(data.subTopics.entries());
            const validIds = new Set(data.cases.map(c => c.case_id));
            const done = SpecialtyStore.get(superTitle).completedCaseIds.filter(id => validIds.has(id)).length;
            const pct = count > 0 ? Math.round((done / count) * 100) : 0;
            const escapedSuperJs = escapeInlineJsArg(superTitle);
            const styleMeta = getStyleMetaForSuperFolder(superTitle);
            const folderId = getMindmapFolderIdForSuperTitle(superTitle);
            const mmCount = mindmapCountByFolderId.get(folderId) || 0;

            const topicsPillsHtml = subTopicsEntries.length > 0
                ? subTopicsEntries.map(([topicName, topicCaseCount]) => {
                    const cleanLabel = formatTopicLabel(topicName);
                    return `
                        <span class="sp-topic-pill" title="${escapeHtml(topicName)}">
                            <span class="sp-topic-pill-name">${escapeHtml(cleanLabel)}</span>
                            <span class="sp-topic-pill-num">${topicCaseCount}</span>
                        </span>`;
                }).join('')
                : `<span class="sp-empty-hint">Keine Fälle</span>`;

            return `
                <div class="sp-card specialty-card ${count === 0 ? 'is-empty' : ''} ${isExcluded ? 'is-excluded' : ''}"
                     style="--sp-accent: ${escapeHtml(styleMeta.color)};"
                     role="button"
                     tabindex="0"
                     onclick="window.startSpecialty('${escapedSuperJs}')"
                     onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.startSpecialty('${escapedSuperJs}');}">
                    <div>
                        <div class="sp-card-head">
                            <h3 class="sp-card-title">${escapeHtml(superTitle)}</h3>
                            <span class="sp-card-count-pill">${count}</span>
                        </div>
                        <div class="sp-topics-wrap" style="margin-top: 12px;">
                            ${topicsPillsHtml}
                        </div>
                    </div>

                    <div class="sp-card-foot">
                        <div class="sp-prog-meta">
                            <span>${done}/${count} gelöst</span>
                            <span class="sp-prog-pct">${pct}%</span>
                        </div>
                        <div class="sp-prog-track">
                            <div class="sp-prog-fill" style="width:${pct}%; ${pct === 100 && count > 0 ? 'background:#10b981;' : ''}"></div>
                        </div>
                        ${(isExcluded || hasMindmapModule) ? `
                            <div class="sp-card-foot-actions">
                                ${isExcluded ? `<span class="sp-paused-tag">Aus Gesamt-Rotation ausgeblendet</span>` : ''}
                                ${hasMindmapModule ? `
                                    <button type="button"
                                            class="sp-mini-action"
                                            onclick="event.stopPropagation(); window.SpecialtyModule.openMindmaps('${escapedSuperJs}');"
                                            title="Mindmaps dieses Fachs öffnen">
                                        Mindmaps (${mmCount})
                                    </button>
                                ` : ''}
                            </div>
                        ` : ''}
                    </div>
                </div>`;
        }).join('');

        hub.innerHTML = `
            <div class="sp-hub-stack">
                <div class="sp-filter-strip">
                    <div class="sp-filter-chips">
                        ${filterChipsHtml}
                    </div>
                    <div class="sp-filter-actions">
                        ${hasExcluded ? `<button type="button" class="sp-link-btn" onclick="window.SpecialtyModule.setAllFilters(true)">Alle aktivieren</button>` : ''}
                    </div>
                </div>

                <div class="sp-master-banner ${activeTotalCases === 0 ? 'is-disabled' : ''}"
                     onclick="window.startSpecialty('__ALL_SUPER_FOLDERS__')"
                     onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.startSpecialty('__ALL_SUPER_FOLDERS__');}"
                     role="button"
                     tabindex="0">
                    <div>
                        <div class="sp-master-title">Blind-Triage · Alle aktiven Fächer</div>
                        <div class="sp-master-sub">${activeTotalCases} Fälle gemischt ohne Hinweis auf das Organsystem</div>
                    </div>
                    <button type="button"
                            class="sp-master-cta"
                            onclick="event.stopPropagation(); window.startSpecialty('__ALL_SUPER_FOLDERS__');">
                        Starten
                    </button>
                </div>

                <div class="sp-cards-grid">
                    ${cardsHtml}
                </div>
            </div>
        `;
    }

    // Fallback-setLearningMode nur falls app.js keins bereitgestellt hat
    function fallbackSetLearningMode(mode) {
        const isSpecialty = mode === 'specialty';
        const topicWrapper = document.getElementById('super-folders-wrapper') || document.getElementById('topic-grid');
        const specialtyHub = document.getElementById('specialty-hub');

        if (topicWrapper) topicWrapper.style.display = isSpecialty ? 'none' : 'flex';
        if (specialtyHub) specialtyHub.style.display = isSpecialty ? 'block' : 'none';

        document.getElementById('seg-topic')?.classList.toggle('active', !isSpecialty);
        document.getElementById('seg-specialty')?.classList.toggle('active', isSpecialty);

        if (isSpecialty) renderSpecialtyHub();
    }

    // ============================================================================
    // 7. GLOBAL-BINDING, LIVE DASHBOARD-FOLDER-EXPORT & KEYBOARD-SHORTCUT
    // ============================================================================
    function defineLiveDashboardFoldersProperty() {
        try {
            Object.defineProperty(window, 'MEDCHECK_DASHBOARD_FOLDERS', {
                configurable: true,
                enumerable: true,
                get() {
                    return buildDashboardFoldersForMindmap();
                },
                set(val) {
                    manualDashboardFoldersOverride = Array.isArray(val) ? val : null;
                }
            });
        } catch (_e) {
            window.MEDCHECK_DASHBOARD_FOLDERS = buildDashboardFoldersForMindmap();
        }
    }

    function bindSpecialtyGlobals() {
        window.SpecialtyStore = SpecialtyStore;
        window.startSpecialty = startSpecialty;
        window.startSpecialtyMode = startSpecialty;
        window.nextSpecialtyCase = nextSpecialtyCase;
        window.applyBlindHeader = applyBlindHeader;
        window.onSpecialtyCompletionChange = onSpecialtyCompletionChange;
        window.closeRevealModal = closeRevealModal;
        window.revealDiagnosis = revealDiagnosis;
        renderSpecialtyHub._isWrappedWithSuperFilter = true;
        window.renderSpecialtyHub = renderSpecialtyHub;

        // WICHTIG: app.js's setLearningMode NICHT überschreiben, damit currentLearningMode
        // beim Zurückwechseln auf "Alle Themen-Ordner" sauber zurückgesetzt wird!
        if (typeof window.setLearningMode !== 'function') {
            window.setLearningMode = fallbackSetLearningMode;
        }

        window.SpecialtyEngine = {
            start: (name) => startSpecialty(name),
            nextCase: () => nextSpecialtyCase()
        };
        window.SpecialtyModule = {
            getFolders: buildDashboardFoldersForMindmap,
            getActiveSuperFoldersList,
            getSuperFolderForSubTopic,
            getMindmapFolderIdForSuperTitle,
            openMindmaps: openMindmapsForSuperFolder,
            toggleFilter: toggleExcludedSuperFolder,
            setAllFilters: setAllExcludedSuperFolders
        };
        defineLiveDashboardFoldersProperty();
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.getElementById(MODAL_ID)) {
            closeRevealModal();
        }
    });

    bindSpecialtyGlobals();

    document.addEventListener('DOMContentLoaded', () => {
        bindSpecialtyGlobals();
        ensureTopNewCaseButton();
    });
    window.addEventListener('load', () => {
        bindSpecialtyGlobals();
    });
})();
