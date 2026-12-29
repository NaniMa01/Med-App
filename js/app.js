/* ==========================================================================
   MEDCHECK – CORE APPLICATION ENGINE (js/app.js)
   ==========================================================================
   INHALTSVERZEICHNIS:
   01. GLOBALE STATES, KONSTANTEN & BUILT-IN DEMO CASE
   02. THEME ENGINE & LIGHT-MODE INLINE-SANITIZER
   03. PROGRESS MANAGER & PERSISTENCE (LOCALSTORAGE)
   04. GLOBALE DIFFERENZIALDIAGNOSE-BIBLIOTHEK (DD-POOL)
   05. ÜBERORDNER- & ORDNER-ENGINE (MAPPING & HEURISTIK)
   06. TOMBSTONE-ENGINE & PERSISTENTE ORDNER-OVERRIDES (SUPABASE-SYNC)
   07. FALL- & ORDNER-VERWALTUNG (RENAME, DELETE, MOVE)
   08. ALLGEMEINE UI-UTILS, NAVIGATION & SIDEBAR-RESIZER
   09. STATS, XP-SYSTEM & SKILL-TRACKING
   --- (Ab Teil 2) ---
   10. DASHBOARD ECHTZEIT-SUCHE & DEEP-INDEXING ENGINE
   11. DASHBOARD RENDERING & NOTABILITY-BOOKSHELF ENGINE
   12. PLAYER-LOGIK, CORNELL-OVERVIEW & MINDMAP-KONVERTER
   13. FORGE, GEMINI-API & DIDAKTISCHER MASTERPROMPT
   14. LERN-DEPOT V2.1 (THEMENGEBIETE-ORDNER-TRESOR & KI-PRÜFUNGS-GENERATOR)
   15. CREATOR HUB, FILE-DROPZONE & SUPABASE CLOUD-SYNC
   16. MOBILE CHALLENGE-PICKER, AUTO-SCROLL & EDITORIAL UX ENGINE
   17. ZENTRALER APPLICATION BOOTLOADER (DOMContentLoaded)
   18. BENTO DASHBOARD ENGINE (MINI-CARDS, KARUSSELL, DUAL-RING & DEEP-FOCUS)
   19. FULLSCREEN BOOKSHELF STUDIO
   20. FACHRICHTUNGS-FILTER & ORDNER-RESTORE
   21. LAZY LOADING ENGINE FÜR MODULE
   22. PERSISTENTE LEITNER SPACED REPETITION & KONZEPT-TELEMETRIE
   23. CLINICAL DIDACTICS ENGINE (HOTSPOT-GUARD, CBM-QUIZ, CASCADE-INTERCEPT)
   24. RADIOPAEDIA BILD-TRESOR & QUICK-ACCESS ENGINE
   25. INTERAKTIVER FACHBEGRIFF-TOOLTIP-POPOVER
   26. SOURCE COMPLETENESS AUDITOR & KI-LÜCKEN-NACHGENERATOR
   27. DUAL SIDEBAR COLLAPSE & FULL-BLEED CENTER WORKSPACE ENGINE (V2.1)
   28. EXECUTIVE UI ENGINE V8.1 (5-THEME NEURAL-DNA HERO, GLOWING RING & SHELL)
   29. MOBILE PARITY ENGINE V1.0 (TOUCH-SAFE NAV, SWIPE-TO-CLOSE & DRAG GUARD)
   ========================================================================== */
// ==========================================================================
// 01. GLOBALE STATES, KONSTANTEN & BUILT-IN DEMO CASE
// ==========================================================================
const CREATOR_EMAIL = 'marco.claudio.nani@gmail.com';
let activeCaseData = null;
let currentActiveChallenge = 'overview';

// Challenge States
let selectedSynapses = [], totalSynapseDiseases = 0, solvedSynapseDiseases = 0, tilesPerDisease = 4;
let cascadesSolvedCount = 0, totalCascades = 0;
let categorizationSolved = false;
let quizSolved = false, userQuizAnswers = {};
let doctordleSolved = false, totalDoctordlePuzzles = 0, solvedDoctordlePuzzles = 0;
let flashcardsSolved = true, totalFlashcardsCount = 0, solvedFlashcardsCount = 0;
let clearedStepsCount = 0, totalStepsCount = 0;

// Super-Folder & Dashboard Storage Keys
const DEFAULT_SUPER_FOLDERS = [
    'Nervensystem und Sinnesorgane',
    'Psyche / Ethik / Recht',
    'Reproduktion',
    'Allgemein'
];

const SUPER_FOLDER_ORDER_KEY     = 'medcheck_super_folder_order_v1';
const CUSTOM_SUPERS_LEGACY_KEY   = 'medcheck_custom_supers';
const FOLDER_SUPER_MAPPING_KEY   = 'medcheck_folder_super_mapping';
const DASHBOARD_FOLDER_ORDER_KEY = 'medcheck_dashboard_folder_order';
const CASE_FOLDER_OVERRIDES_KEY  = 'medcheck_case_folder_overrides_v1';
const DELETED_FOLDERS_SET_KEY    = 'medcheck_deleted_folders_v1';
const HIDDEN_CLOUD_CASES_KEY     = 'medcheck_hidden_cloud_cases_v1';
const SIDEBAR_STORAGE_KEY        = 'medcheck_sidebar_width';
const DEPOT_STORAGE_KEY          = 'medcheck_learning_depot_v1';
const DD_POOL_KEY                = 'medcheck_global_dd_pool';
const SPECIALTY_EXCLUDED_SUPERS_KEY = 'medcheck_specialty_excluded_supers_v1';

let openFolders = {};
let superFolderStates = {
    'Nervensystem und Sinnesorgane': false,
    'Psyche / Ethik / Recht': false,
    'Reproduktion': false,
    'Allgemein': false
};

let bookshelfSuperFolderState = {
    'Nervensystem und Sinnesorgane': false,
    'Psyche / Ethik / Recht': false,
    'Reproduktion': false,
    'Allgemein': false
};

let bookshelfFolderState = {};
let draggedItemState = null;
let draggedDashboardFolder = null;
let draggedSuperFolderTitle = null;
let dragHoverTimer = null;
let currentLearningMode = 'topic';

// Fachrichtungs-Modus Queue
let specialtyQueue = [];
let specialtyIndex = 0;
let activeSpecialtyName = '';

// Cloud & Auth Runtime States
window.cloudCaseIds = new Set();
window.currentSessionUser = null;

window.privateCloudCaseIds = new Set();
window.currentUserRole = window.currentUserRole || 'student';
window._medcheckCasesMemoryCache = null;

// Absturzsicheres JSON-Parsing für localStorage (ersetzt alle ungeschützten JSON.parse-Aufrufe)
function safeJsonParse(raw, fallback) {
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
        const parsed = JSON.parse(raw);
        return (parsed === null || parsed === undefined) ? fallback : parsed;
    } catch (_e) {
        return fallback;
    }
}

// Sicheres Escaping für String-Argumente in HTML-onclick="..." Attributen (ERST JS, DANN HTML!)
function escapeJsAttr(str) {
    const jsEscaped = String(str ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r?\n/g, ' ');
    return escapeHtml(jsEscaped);
}

// Konsistente "In Arbeit"-Prüfung über Dashboard, Suche, Bento & Sidebar
function isCaseInProgress(caseId, isSolved) {
    if (isSolved || !caseId) return false;
    const savedState = ProgressManager.getCaseProgress(caseId);
    return !!(savedState && Object.keys(savedState).filter(k => k !== 'updatedAt').length > 0);
}

// RFC-4122 UUIDv4 Fallback (verhindert Postgres uuid-Typfehler im Lern-Depot)
function generateUuidV4() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}
const defaultSkills = {
    "Triage": { hits: 0, total: 0 },
    "Diagnostik": { hits: 0, total: 0 },
    "Pharmakologie": { hits: 0, total: 0 },
    "Pathophysiologie": { hits: 0, total: 0 }
};

// V6.0 BUILT-IN DEMO CASE
const BUILTIN_DEMO_CASE = {
    "case_id": "MYELON_MASTER_001_USB",
    "metadata": {
        "title": "Akute & subakute Myelopathien: Vaskuläre, autoimmune und metabolische Querschnitte",
        "medical_field": "29.2.10_Erkrankungen des Rückenmarks und des peripheren Nervensystems",
        "bloom_level": "Evaluation & Synthese",
        "difficulty": 5,
        "xp_reward": 500
    },
    "case_overview": {
        "topic": "Differenzialdiagnose Rückenmarkserkrankungen",
        "cornell_notes": [
            {
                "cues": ["A. spinalis anterior", "Dissoziierte Empfindungsstörung", "Eulenaugen-Zeichen", "Wann? Perakut!"],
                "notes": "<strong>Vaskuläre Myelopathien:</strong><br><br>Oft durch eine <em>Aortendissektion</em> (Verlegung der A. radicularis magna) ausgelöst.<br><br>Führt zur Ischämie der ventralen 2/3 des Myelons (Vorderhörner = Motorikausfall; Tractus spinothalamicus = Schmerz-/Temperaturausfall).<br><br><em>Warum bleibt der Lagesinn intakt?</em> Die Hinterstränge werden separat durch die posterioren Spinalarterien versorgt."
            },
            {
                "cues": ["NMOSD", "LETM (≥3 Segmente)", "AQP4-IgG", "Wer? Meist Frauen", "Vorsicht: Kein Interferon!"],
                "notes": "<strong>Autoimmun-Demyelinisierend:</strong><br><br>Neuromyelitis-optica-Spektrum-Erkrankungen sind primär <em>Astrozytopathien</em>. <br><br>Diagnostisch beweisend ist eine longitudinale extensive transversale Myelitis (LETM) im MRT sowie eine massive neutrophile Pleozytose (meist <em>ohne</em> oligoklonale Banden).<br><br>Normale MS-Basismedikation ist absolut kontraindiziert und triggert Schübe."
            },
            {
                "cues": ["Funikuläre Myelose", "Lachgas (N2O)", "MMA erhöht", "Was? Spinale Ataxie"],
                "notes": "<strong>Metabolisch/Toxisch:</strong><br><br>Degeneration der Hinterstränge und kortikospinalen Bahnen.<br><br><em>Mechanismus:</em> Lachgas oxidiert das Cobalt-Ion im Vitamin B12, was die Methionin-Synthase inaktiviert.<br><br><em>Marker:</em> Methylmalonsäure (MMA) ist massiv erhöht, selbst wenn der absolute B12-Wert im Serum noch normal erscheint."
            }
        ],
        "summary": "Die Triage von Myelopathien erfordert exakte Klinik: Perakuter Schmerz weist auf eine Ischämie hin, eine LETM mit Neutrophilie auf eine NMOSD. Funktionelle B12-Mängel (z. B. durch Lachgas) müssen frühzeitig über MMA-Bestimmung aufgedeckt und substituiert werden."
    },
    "timeline": [
        {
            "step_id": 1,
            "phase": "Akutphase Notfallstation (Vaskulär & Null-Fehler)",
            "content": "Eine 45-jährige Patientin erwacht nachts mit reissenden thorakolumbalen Schmerzen und einer schlaffen Paraparese. Die Untersuchung demonstriert einen Harnverhalt sowie eine [beidseitige dissoziierte Sensibilitätsstörung mit aufgehobenem Schmerz- und Temperaturempfinden bei erhaltenem Lagesinn]. Der Dienstarzt veranlasst [ein sofortiges Angio-CT von Thorax und Abdomen zum Ausschluss einer Aortendissektion] sowie ein Spine-MRT mit Darstellung des [bilateralen T2-Hyperintensitätsmusters der Vorderhörner (Eulenaugen-Zeichen)].",
            "hotspots": [
                { "phrase": "beidseitige dissoziierte Sensibilitätsstörung mit aufgehobenem Schmerz- und Temperaturempfinden bei erhaltenem Lagesinn", "is_error": false, "skill_tag": "Diagnostik", "feedback": "Korrekt auditiert (Null-Fehler): A. spinalis anterior versorgt die vorderen zwei Drittel; die Hinterstränge bleiben intakt." },
                { "phrase": "ein sofortiges Angio-CT von Thorax und Abdomen zum Ausschluss einer Aortendissektion", "is_error": false, "skill_tag": "Triage", "feedback": "Korrekt: Eine Aortendissektion mit Verlegung der A. radicularis magna muss vital ausgeschlossen werden." },
                { "phrase": "bilateralen T2-Hyperintensitätsmusters der Vorderhörner (Eulenaugen-Zeichen)", "is_error": false, "skill_tag": "Diagnostik", "feedback": "Korrekt: Die stoffwechselaktiven Vorderhornneurone dekompensieren bei Ischämie zuerst." }
            ]
        },
        {
            "step_id": 2,
            "phase": "Autoimmun-entzündliche Differenzierung",
            "content": "Ein 77-jähriger Patient stellt sich mit einer subakuten Paraplegie ab T5 vor. Das Spine-MRT zeigt eine [longitudinale extensive transversale Myelitis (LETM) über 4 vertebrale Segmente]. Im Liquor findet sich eine neutrophile Pleozytose ohne oligoklonale Banden. Die Stationsärztin diagnostiziert einen [primären Schub einer Multiplen Sklerose und initiiert eine Langzeittherapie mit Interferon-beta].",
            "hotspots": [
                { "phrase": "longitudinale extensive transversale Myelitis (LETM) über 4 vertebrale Segmente", "is_error": false, "skill_tag": "Diagnostik", "feedback": "Richtig: Eine Myelonläsion ≥3 Segmente definiert eine LETM und schließt eine typische MS weitgehend aus." },
                { "phrase": "primären Schub einer Multiplen Sklerose und initiiert eine Langzeittherapie mit Interferon-beta", "is_error": true, "skill_tag": "Pharmakologie", "socratic_trap": "Welche autoimmunologische Entität verursacht eine LETM ohne OKB, und warum führt Interferon-beta hier zu fatalen Exazerbationen?", "correct_pathophysiology": "Das Bild entspricht einer Neuromyelitis-optica-Spektrum-Erkrankung (NMOSD, AQP4-IgG). Klassische MS-Medikamente wie Interferon-beta triggern bei NMOSD schwere Schübe und sind kontraindiziert!" }
            ]
        }
    ],
    "extra_tasks": {
        "flashcards": [
            {
                "id": "fc_01",
                "category": "Diagnostische Triade",
                "difficulty": "basic",
                "front": "Aus welchen drei Kardinalsymptomen besteht die klassische Menière-Triade?",
                "back": "Drehschwindel (anfallsartig, 20 min bis 12 h), fluktuierende Schallempfindungsschwerhörigkeit (v. a. Tieftonbereich) und Tinnitus bzw. Ohrdruckgefühl.",
                "mnemonic_or_context": "Triade: Schwindel + Tiefton-Hypakusis + Tinnitus/Völlegefühl."
            }
        ],
        "doctordle": [
            {
                "puzzle_id": 1,
                "title": "Deduktion 1: Perakute spinale Symptomatik",
                "target_diagnosis": "Arteria-spinalis-anterior-Syndrom",
                "synonyms": ["A. spinalis anterior Syndrom", "Spinaler Insult", "Rückenmarksinfarkt", "Anteriore Myelonischämie"],
                "hints": [
                    "Stufe 1: 52-jähriger Patient erleidet perakut einschießende interskapuläre Schmerzen mit rascher Parese.",
                    "Stufe 2: Schlaffe Paraparese, dissoziierte Sensibilitätsstörung.",
                    "Stufe 3: D-Dimere leicht erhöht; Ausschluss GBS."
                ],
                "learning_pearl": "Die dissoziierte Sensibilitätsstörung beweist das Arteria-spinalis-anterior-Syndrom."
            }
        ],
        "library_entries": [
            "Arteria-spinalis-anterior-Syndrom", "Spinaler Insult", "Neuromyelitis-optica-Spektrum-Erkrankung"
        ],
        "master_quiz": [
            {
                "question": "Welcher Befund im Spinal-MRT spricht am ehesten für eine NMOSD und schließt eine klassische Multiple Sklerose weitgehend aus?",
                "options": ["Kurzstreckige posterolaterale Läsion <1 Segment", "Longitudinale extensive transversale Myelitis (LETM) ≥3 Segmente", "Bilaterale Hyperintensität der Vorderhörner (Eulenaugen-Zeichen)", "Symmetrisches umgekehrtes V-Zeichen der Hinterstränge"],
                "correct_index": 1,
                "explanation": "Eine Läsionsausdehnung über 3 oder mehr Wirbelkörpersegmente (LETM) ist das radiologische Hauptkriterium der NMOSD."
            }
        ]
    }
};

// ==========================================================================
// 02. UNIVERSAL THEME ENGINE, BRIGHT-MODE CSS & SAFE PROPERTY-SANITIZER (V3.0)
// ==========================================================================
const THEME_STORAGE_KEY = 'medcheck_ui_theme';
const THEME_META_COLORS = {
    midnight: '#070b14',
    daylight: '#f4f7fb',
    scrubs:   '#04100e',
    neuro:    '#080512',
    tropical: '#fdf8f0'
};

let lightSanitizeRaf = null;
let isSanitizingLightTheme = false;

function isBrightThemeActive(themeName = document.documentElement.getAttribute('data-theme')) {
    return themeName === 'daylight' || themeName === 'tropical';
}

// Injiziert ein globales, WCAG-AA-geprüftes Stylesheet für Daylight & Tropical
function ensureUniversalBrightModeStyles() {
    if (document.getElementById('mc-universal-bright-mode-css')) return;

    const style = document.createElement('style');
    style.id = 'mc-universal-bright-mode-css';
    style.textContent = `
        /* ==================================================================
           1. GLOBALE DESIGN-TOKENS FÜR BRIGHT MODE (WCAG AA >= 4.5:1)
           ================================================================== */
        html[data-theme="daylight"] {
            color-scheme: light;
            --bg-app: #f1f5f9;
            --bg-panel: #ffffff;
            --bg-card: #ffffff;
            --bg-elevated: #ffffff;
            --surface-primary: #ffffff;
            --surface-secondary: #f8fafc;
            --surface-subtle: #e2e8f0;
            --surface-elevated: #ffffff;
            --card-bg: #ffffff;
            --card-border: #cbd5e1;
            --border-subtle: #e2e8f0;
            --divider-color: #e2e8f0;
            --text-main: #0f172a;
            --text-secondary: #334155;
            --text-muted: #475569;
            --text-muted-token: #475569;
            --text-dim: #475569;
            --accent-blue: #0369a1;
            --accent-cyan: #0369a1;
            --accent-purple: #6d28d9;
            --primary-action: #0369a1;
            --success: #047857;
            --warning: #b45309;
            --error: #b91c1c;
            --color-symptom: #047857;
            --color-risk: #b91c1c;
            --color-diagnostics: #0369a1;
            --color-therapy: #6d28d9;
            --badge-primary-bg: rgba(3, 105, 161, 0.12);
            --badge-primary-text: #0369a1;
        }

        html[data-theme="tropical"] {
            color-scheme: light;
            --bg-app: #fdf8f0;
            --bg-panel: #fffdf9;
            --bg-card: #fffdf9;
            --bg-elevated: #ffffff;
            --surface-primary: #fffdf9;
            --surface-secondary: #f7f0e4;
            --surface-subtle: #f3eadb;
            --surface-elevated: #ffffff;
            --card-bg: #fffdf9;
            --card-border: rgba(180, 118, 56, 0.22);
            --border-subtle: rgba(180, 118, 56, 0.18);
            --divider-color: rgba(180, 118, 56, 0.14);
            --text-main: #132a2e;
            --text-secondary: #335156;
            --text-muted: #587377;
            --text-muted-token: #587377;
            --text-dim: #7e979b;
            --accent-blue: #0d9488;
            --accent-cyan: #0891b2;
            --accent-purple: #6d28d9;
            --primary-action: #0d9488;
            --success: #047857;
            --warning: #b45309;
            --error: #b91c1c;
            --color-symptom: #047857;
            --color-risk: #b91c1c;
            --color-diagnostics: #0d9488;
            --color-therapy: #6d28d9;
            --badge-primary-bg: rgba(13, 148, 136, 0.12);
            --badge-primary-text: #0f766e;
        }

        /* ==================================================================
           2. APP-SHELL, SIDEBARS, TOPBAR, BENTO & NAVIGATION
           ================================================================== */
        html[data-theme="daylight"] body:not(.bento-app-shell),
        html[data-theme="tropical"] body:not(.bento-app-shell) {
            background: var(--bg-app) !important;
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .bento-inner-box,
        html[data-theme="daylight"] .specialty-card,
        html[data-theme="daylight"] .sr-topic-group,
        html[data-theme="daylight"] .sr-card,
        html[data-theme="daylight"] .editorial-sticky-context-bar,
        html[data-theme="tropical"] .bento-inner-box,
        html[data-theme="tropical"] .specialty-card,
        html[data-theme="tropical"] .sr-topic-group,
        html[data-theme="tropical"] .sr-card,
        html[data-theme="tropical"] .editorial-sticky-context-bar {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04) !important;
        }

        html[data-theme="daylight"] .case-card:not(.sr-frame-critical):not(.sr-frame-watch):not(.sr-frame-stable),
        html[data-theme="tropical"] .case-card:not(.sr-frame-critical):not(.sr-frame-watch):not(.sr-frame-stable) {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
        }

        html[data-theme="tropical"] .category-header {
            background: var(--surface-primary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .bento-folder-prog-name,
        html[data-theme="daylight"] .bento-table-desc,
        html[data-theme="daylight"] .bento-media-mentor-name,
        html[data-theme="daylight"] .case-card h3,
        html[data-theme="tropical"] .nav-item,
        html[data-theme="tropical"] .folder-case-item,
        html[data-theme="tropical"] .bento-folder-prog-name,
        html[data-theme="tropical"] .bento-table-desc,
        html[data-theme="tropical"] .bento-media-mentor-name,
        html[data-theme="tropical"] .case-card h3 {
            color: var(--text-main) !important;
        }

        html[data-theme="tropical"] .nav-item.active {
            background: var(--badge-primary-bg) !important;
            color: var(--badge-primary-text) !important;
            border-color: var(--accent-blue) !important;
        }

        html[data-theme="daylight"] .case-meta-source-pill,
        html[data-theme="daylight"] .case-meta-xp,
        html[data-theme="daylight"] .category-badge,
        html[data-theme="daylight"] .super-count-pill,
        html[data-theme="daylight"] .tag,
        html[data-theme="tropical"] .case-meta-source-pill,
        html[data-theme="tropical"] .case-meta-xp,
        html[data-theme="tropical"] .category-badge,
        html[data-theme="tropical"] .super-count-pill,
        html[data-theme="tropical"] .tag {
            background: var(--surface-secondary) !important;
            color: var(--text-secondary) !important;
            border-color: var(--card-border) !important;
        }

        /* ==================================================================
           3. BUTTONS, FORMULARE & STATUS-PILLS (KONTRASTSICHER)
           ================================================================== */
        html[data-theme="daylight"] input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
        html[data-theme="daylight"] textarea,
        html[data-theme="daylight"] select,
        html[data-theme="tropical"] input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
        html[data-theme="tropical"] textarea,
        html[data-theme="tropical"] select {
            background: var(--surface-primary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] input::placeholder,
        html[data-theme="daylight"] textarea::placeholder,
        html[data-theme="tropical"] input::placeholder,
        html[data-theme="tropical"] textarea::placeholder {
            color: var(--text-muted) !important;
            opacity: 0.85;
        }

        html[data-theme="daylight"] .action-btn:not(.secondary):not(.mc-dialog-btn-danger),
        html[data-theme="tropical"] .action-btn:not(.secondary):not(.mc-dialog-btn-danger) {
            background: var(--primary-action) !important;
            color: #ffffff !important;
            border-color: transparent !important;
        }

        html[data-theme="daylight"] .action-btn.mc-dialog-btn-danger,
        html[data-theme="tropical"] .action-btn.mc-dialog-btn-danger {
            background: #b91c1c !important;
            color: #ffffff !important;
            border-color: transparent !important;
        }

        html[data-theme="daylight"] .action-btn.secondary,
        html[data-theme="daylight"] .ghost-tool-btn,
        html[data-theme="daylight"] .folder-action-btn,
        html[data-theme="daylight"] .bookshelf-add-btn,
        html[data-theme="daylight"] .search-status-pill,
        html[data-theme="daylight"] .bento-scope-pill,
        html[data-theme="daylight"] .bento-action-circle-btn,
        html[data-theme="tropical"] .action-btn.secondary,
        html[data-theme="tropical"] .ghost-tool-btn,
        html[data-theme="tropical"] .folder-action-btn,
        html[data-theme="tropical"] .bookshelf-add-btn,
        html[data-theme="tropical"] .search-status-pill,
        html[data-theme="tropical"] .bento-scope-pill,
        html[data-theme="tropical"] .bento-action-circle-btn {
            background: var(--surface-secondary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .search-status-pill.active,
        html[data-theme="daylight"] .bento-scope-pill.active,
        html[data-theme="tropical"] .search-status-pill.active,
        html[data-theme="tropical"] .bento-scope-pill.active {
            background: var(--badge-primary-bg) !important;
            color: var(--badge-primary-text) !important;
            border-color: var(--accent-blue) !important;
        }

        html[data-theme="daylight"] .case-status-pill.status-solved,
        html[data-theme="tropical"] .case-status-pill.status-solved {
            background: #d1fae5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .case-status-pill.status-progress,
        html[data-theme="tropical"] .case-status-pill.status-progress {
            background: #fef3c7 !important;
            color: #92400e !important;
            border-color: #fcd34d !important;
        }

        html[data-theme="daylight"] .case-status-pill.status-open,
        html[data-theme="tropical"] .case-status-pill.status-open {
            background: #e2e8f0 !important;
            color: #334155 !important;
            border-color: #cbd5e1 !important;
        }

        /* ==================================================================
           4. FEEDBACK-BOXEN & SPRINGER-CALLOUTS (MERKE / CAVE / PERLE)
           ================================================================== */
        html[data-theme="daylight"] .feedback-box,
        html[data-theme="daylight"] .feedback-neutral,
        html[data-theme="tropical"] .feedback-box,
        html[data-theme="tropical"] .feedback-neutral {
            background: var(--surface-secondary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .feedback-box.feedback-success,
        html[data-theme="tropical"] .feedback-box.feedback-success {
            background: #ecfdf5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .feedback-box.feedback-error,
        html[data-theme="tropical"] .feedback-box.feedback-error {
            background: #fef2f2 !important;
            color: #991b1b !important;
            border-color: #fca5a5 !important;
        }

        html[data-theme="daylight"] .sm-callout-box.sm-merke,
        html[data-theme="tropical"] .sm-callout-box.sm-merke {
            background: #eff6ff !important;
            color: #1e3a8a !important;
            border-color: #93c5fd !important;
        }

        html[data-theme="daylight"] .sm-callout-box.sm-cave,
        html[data-theme="tropical"] .sm-callout-box.sm-cave {
            background: #fef2f2 !important;
            color: #991b1b !important;
            border-color: #fca5a5 !important;
        }

        html[data-theme="daylight"] .sm-callout-box.sm-pearl,
        html[data-theme="tropical"] .sm-callout-box.sm-pearl {
            background: #ecfdf5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .sm-deep-dive-card,
        html[data-theme="daylight"] .sm-deep-dive-trigger,
        html[data-theme="daylight"] .sm-deep-dive-content,
        html[data-theme="tropical"] .sm-deep-dive-card,
        html[data-theme="tropical"] .sm-deep-dive-trigger,
        html[data-theme="tropical"] .sm-deep-dive-content {
            background: var(--surface-secondary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .med-term-highlight,
        html[data-theme="tropical"] .med-term-highlight {
            color: var(--accent-blue) !important;
            border-bottom-color: var(--accent-blue) !important;
        }

        /* ==================================================================
           5. PLAYER CHALLENGES (CORNELL, AUDIT, SYNAPSEN, KASKADE, QUIZ,
              DOCTORDLE, FLASHCARDS, DEPOT, PHARMA, OSCE, COMMENTS)
           ================================================================== */
        html[data-theme="daylight"] .cornell-wrapper,
        html[data-theme="daylight"] .cornell-grid,
        html[data-theme="daylight"] .cornell-cues,
        html[data-theme="daylight"] .cornell-notes,
        html[data-theme="daylight"] .cornell-summary,
        html[data-theme="daylight"] .cornell-sync-note-col,
        html[data-theme="daylight"] .synapses-container,
        html[data-theme="daylight"] .synapse-tile,
        html[data-theme="daylight"] .synapse-solved-row,
        html[data-theme="daylight"] .audit-step-container,
        html[data-theme="daylight"] .step-card,
        html[data-theme="daylight"] .audit-epikrise-card,
        html[data-theme="daylight"] .audit-epikrise-row,
        html[data-theme="daylight"] .cascade-disease-container,
        html[data-theme="daylight"] .cascade-slot,
        html[data-theme="daylight"] .cascade-chip,
        html[data-theme="daylight"] .cat-column,
        html[data-theme="daylight"] .cat-item-chip,
        html[data-theme="daylight"] .quiz-card,
        html[data-theme="daylight"] .quiz-opt-btn,
        html[data-theme="daylight"] .quiz-option,
        html[data-theme="daylight"] .doctordle-hint-card,
        html[data-theme="daylight"] .doctordle-input-wrapper input,
        html[data-theme="daylight"] .flashcard-card,
        html[data-theme="daylight"] .flashcard-front,
        html[data-theme="daylight"] .flashcard-back,
        html[data-theme="daylight"] .depot-card,
        html[data-theme="daylight"] .depot-q-card,
        html[data-theme="daylight"] .comment-card,
        html[data-theme="daylight"] .osce-card,
        html[data-theme="daylight"] .pharma-card,
        html[data-theme="tropical"] .cornell-wrapper,
        html[data-theme="tropical"] .cornell-grid,
        html[data-theme="tropical"] .cornell-cues,
        html[data-theme="tropical"] .cornell-notes,
        html[data-theme="tropical"] .cornell-summary,
        html[data-theme="tropical"] .cornell-sync-note-col,
        html[data-theme="tropical"] .synapses-container,
        html[data-theme="tropical"] .synapse-tile,
        html[data-theme="tropical"] .synapse-solved-row,
        html[data-theme="tropical"] .audit-step-container,
        html[data-theme="tropical"] .step-card,
        html[data-theme="tropical"] .audit-epikrise-card,
        html[data-theme="tropical"] .audit-epikrise-row,
        html[data-theme="tropical"] .cascade-disease-container,
        html[data-theme="tropical"] .cascade-slot,
        html[data-theme="tropical"] .cascade-chip,
        html[data-theme="tropical"] .cat-column,
        html[data-theme="tropical"] .cat-item-chip,
        html[data-theme="tropical"] .quiz-card,
        html[data-theme="tropical"] .quiz-opt-btn,
        html[data-theme="tropical"] .quiz-option,
        html[data-theme="tropical"] .doctordle-hint-card,
        html[data-theme="tropical"] .doctordle-input-wrapper input,
        html[data-theme="tropical"] .flashcard-card,
        html[data-theme="tropical"] .flashcard-front,
        html[data-theme="tropical"] .flashcard-back,
        html[data-theme="tropical"] .depot-card,
        html[data-theme="tropical"] .depot-q-card,
        html[data-theme="tropical"] .comment-card,
        html[data-theme="tropical"] .osce-card,
        html[data-theme="tropical"] .pharma-card {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .audit-editorial-body,
        html[data-theme="daylight"] .audit-paragraph,
        html[data-theme="daylight"] .audit-step-title,
        html[data-theme="daylight"] .audit-fb-title,
        html[data-theme="daylight"] .audit-fb-text,
        html[data-theme="daylight"] .stealth-word,
        html[data-theme="daylight"] .stealth-hotspot,
        html[data-theme="daylight"] .cornell-prose-flow,
        html[data-theme="daylight"] .cornell-summary p,
        html[data-theme="tropical"] .audit-editorial-body,
        html[data-theme="tropical"] .audit-paragraph,
        html[data-theme="tropical"] .audit-step-title,
        html[data-theme="tropical"] .audit-fb-title,
        html[data-theme="tropical"] .audit-fb-text,
        html[data-theme="tropical"] .stealth-word,
        html[data-theme="tropical"] .stealth-hotspot,
        html[data-theme="tropical"] .cornell-prose-flow,
        html[data-theme="tropical"] .cornell-summary p {
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .stealth-hotspot.resolved-signal,
        html[data-theme="tropical"] .stealth-hotspot.resolved-signal {
            background: #fee2e2 !important;
            color: #991b1b !important;
            border-color: #f87171 !important;
        }

        html[data-theme="daylight"] .stealth-hotspot.resolved-corrected,
        html[data-theme="tropical"] .stealth-hotspot.resolved-corrected {
            background: #d1fae5 !important;
            color: #065f46 !important;
            border-color: #34d399 !important;
        }

        html[data-theme="daylight"] .stealth-word.resolved-noise,
        html[data-theme="daylight"] .stealth-hotspot.resolved-noise,
        html[data-theme="tropical"] .stealth-word.resolved-noise,
        html[data-theme="tropical"] .stealth-hotspot.resolved-noise {
            background: #e2e8f0 !important;
            color: #475569 !important;
        }

        html[data-theme="daylight"] .quiz-opt-btn.correct-highlight,
        html[data-theme="tropical"] .quiz-opt-btn.correct-highlight {
            background: #d1fae5 !important;
            border-color: #059669 !important;
            color: #065f46 !important;
        }

        html[data-theme="daylight"] .quiz-opt-btn.wrong-highlight,
        html[data-theme="tropical"] .quiz-opt-btn.wrong-highlight {
            background: #fee2e2 !important;
            border-color: #dc2626 !important;
            color: #991b1b !important;
        }

        html[data-theme="daylight"] .synapse-tile.selected,
        html[data-theme="tropical"] .synapse-tile.selected {
            background: var(--badge-primary-bg) !important;
            border-color: var(--accent-blue) !important;
            color: var(--badge-primary-text) !important;
        }

        html[data-theme="daylight"] .challenge-nav-bar,
        html[data-theme="daylight"] .segmented-control,
        html[data-theme="tropical"] .challenge-nav-bar,
        html[data-theme="tropical"] .segmented-control {
            background: var(--surface-secondary) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .challenge-tab-btn,
        html[data-theme="daylight"] .segmented-btn,
        html[data-theme="tropical"] .challenge-tab-btn,
        html[data-theme="tropical"] .segmented-btn {
            color: var(--text-muted) !important;
        }

        html[data-theme="daylight"] .challenge-tab-btn.active,
        html[data-theme="daylight"] .segmented-btn.active,
        html[data-theme="tropical"] .challenge-tab-btn.active,
        html[data-theme="tropical"] .segmented-btn.active {
            background: var(--surface-primary) !important;
            color: var(--accent-blue) !important;
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08) !important;
        }

        /* ==================================================================
           6. SOLITAIRE ASSOCIATIONS JOURNEY
           ================================================================== */
        html[data-theme="daylight"] .sol-lobby-wrapper,
        html[data-theme="daylight"] .sol-game-wrapper,
        html[data-theme="tropical"] .sol-lobby-wrapper,
        html[data-theme="tropical"] .sol-game-wrapper {
            background: transparent !important;
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .sol-topbar,
        html[data-theme="daylight"] .sol-mixer-launchpad,
        html[data-theme="daylight"] .sol-upload-panel,
        html[data-theme="daylight"] .sol-deck-card,
        html[data-theme="daylight"] .sol-rule-pill,
        html[data-theme="daylight"] .sol-completed-strip,
        html[data-theme="tropical"] .sol-topbar,
        html[data-theme="tropical"] .sol-mixer-launchpad,
        html[data-theme="tropical"] .sol-upload-panel,
        html[data-theme="tropical"] .sol-deck-card,
        html[data-theme="tropical"] .sol-rule-pill,
        html[data-theme="tropical"] .sol-completed-strip {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05) !important;
        }

        html[data-theme="daylight"] .sol-playing-card.sol-card-term,
        html[data-theme="tropical"] .sol-playing-card.sol-card-term {
            background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%) !important;
            border: 1.5px solid #cbd5e1 !important;
            color: #0f172a !important;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08) !important;
        }

        html[data-theme="daylight"] .sol-playing-card.sol-card-category,
        html[data-theme="tropical"] .sol-playing-card.sol-card-category {
            background: linear-gradient(165deg, #fffbeb 0%, #fef3c7 100%) !important;
            border: 1.5px solid #d97706 !important;
            color: #1c1917 !important;
            box-shadow: 0 4px 14px rgba(217, 119, 6, 0.16) !important;
        }

        html[data-theme="daylight"] .sol-playing-card.sol-card-back,
        html[data-theme="tropical"] .sol-playing-card.sol-card-back {
            background: linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%) !important;
            border: 1.5px solid #38bdf8 !important;
            color: #0369a1 !important;
        }

        html[data-theme="daylight"] .sol-card-back-inner,
        html[data-theme="tropical"] .sol-card-back-inner {
            border-color: rgba(3, 105, 161, 0.28) !important;
            color: #0369a1 !important;
        }

        html[data-theme="daylight"] .sol-term-main-text,
        html[data-theme="daylight"] .sol-cat-disease-title,
        html[data-theme="daylight"] .sol-collapsed-inline-title,
        html[data-theme="daylight"] .sol-peek-term,
        html[data-theme="daylight"] .sol-foundation-title,
        html[data-theme="daylight"] .sol-foundation-layered-text,
        html[data-theme="tropical"] .sol-term-main-text,
        html[data-theme="tropical"] .sol-cat-disease-title,
        html[data-theme="tropical"] .sol-collapsed-inline-title,
        html[data-theme="tropical"] .sol-peek-term,
        html[data-theme="tropical"] .sol-foundation-title,
        html[data-theme="tropical"] .sol-foundation-layered-text {
            color: #0f172a !important;
        }

        html[data-theme="daylight"] .sol-stack-peek-slice,
        html[data-theme="daylight"] .sol-foundation-slot,
        html[data-theme="daylight"] .sol-card-slot-frame,
        html[data-theme="daylight"] .sol-foundation-layered-card,
        html[data-theme="daylight"] .sol-col-header-pill,
        html[data-theme="tropical"] .sol-stack-peek-slice,
        html[data-theme="tropical"] .sol-foundation-slot,
        html[data-theme="tropical"] .sol-card-slot-frame,
        html[data-theme="tropical"] .sol-foundation-layered-card,
        html[data-theme="tropical"] .sol-col-header-pill {
            background: var(--surface-secondary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .sol-card-info-btn,
        html[data-theme="tropical"] .sol-card-info-btn {
            background: rgba(15, 23, 42, 0.06) !important;
            color: #334155 !important;
            border-color: rgba(15, 23, 42, 0.18) !important;
        }

        /* ==================================================================
           7. KLINIK-DUELL & FRIENDS
           ================================================================== */
        html[data-theme="daylight"] .duel-header-card,
        html[data-theme="daylight"] .duel-search-card,
        html[data-theme="daylight"] .duel-match-card,
        html[data-theme="daylight"] .duel-scoreboard-hero,
        html[data-theme="daylight"] .duel-round-row,
        html[data-theme="daylight"] .duel-cat-select-card,
        html[data-theme="daylight"] .duel-cat-choice-btn,
        html[data-theme="daylight"] .duel-timer-top-banner,
        html[data-theme="daylight"] .duel-question-card,
        html[data-theme="daylight"] .duel-opt-btn,
        html[data-theme="daylight"] .duel-empty-box,
        html[data-theme="tropical"] .duel-header-card,
        html[data-theme="tropical"] .duel-search-card,
        html[data-theme="tropical"] .duel-match-card,
        html[data-theme="tropical"] .duel-scoreboard-hero,
        html[data-theme="tropical"] .duel-round-row,
        html[data-theme="tropical"] .duel-cat-select-card,
        html[data-theme="tropical"] .duel-cat-choice-btn,
        html[data-theme="tropical"] .duel-timer-top-banner,
        html[data-theme="tropical"] .duel-question-card,
        html[data-theme="tropical"] .duel-opt-btn,
        html[data-theme="tropical"] .duel-empty-box {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05) !important;
        }

        html[data-theme="daylight"] .duel-email-input-wrap,
        html[data-theme="daylight"] .duel-email-input,
        html[data-theme="daylight"] .duel-score-box,
        html[data-theme="tropical"] .duel-email-input-wrap,
        html[data-theme="tropical"] .duel-email-input,
        html[data-theme="tropical"] .duel-score-box {
            background: var(--surface-secondary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        /* ==================================================================
           8. MINDMAP-LABOR & MODALS
           ================================================================== */
        html[data-theme="daylight"] .mm-header,
        html[data-theme="daylight"] .mm-preset-bar,
        html[data-theme="daylight"] .mm-statusbar,
        html[data-theme="daylight"] .mm-inspector-panel,
        html[data-theme="daylight"] .mm-inspector-branch,
        html[data-theme="daylight"] .mm-pool-box,
        html[data-theme="daylight"] .mm-tutor-box,
        html[data-theme="daylight"] .mm-chip,
        html[data-theme="daylight"] .mm-node,
        html[data-theme="daylight"] .mm-edge-html-badge,
        html[data-theme="daylight"] .mm-canvas-HUD,
        html[data-theme="daylight"] .mm-canvas-help-pill,
        html[data-theme="tropical"] .mm-header,
        html[data-theme="tropical"] .mm-preset-bar,
        html[data-theme="tropical"] .mm-statusbar,
        html[data-theme="tropical"] .mm-inspector-panel,
        html[data-theme="tropical"] .mm-inspector-branch,
        html[data-theme="tropical"] .mm-pool-box,
        html[data-theme="tropical"] .mm-tutor-box,
        html[data-theme="tropical"] .mm-chip,
        html[data-theme="tropical"] .mm-node,
        html[data-theme="tropical"] .mm-edge-html-badge,
        html[data-theme="tropical"] .mm-canvas-HUD,
        html[data-theme="tropical"] .mm-canvas-help-pill {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06) !important;
        }

        html[data-theme="daylight"] #mm-canvas-viewport,
        html[data-theme="daylight"] .mm-canvas-container,
        html[data-theme="tropical"] #mm-canvas-viewport,
        html[data-theme="tropical"] .mm-canvas-container {
            background: radial-gradient(circle at center, #ffffff 0%, #f1f5f9 100%) !important;
            border: 1px solid var(--card-border) !important;
        }

        html[data-theme="daylight"] .mm-stage,
        html[data-theme="tropical"] .mm-stage {
            background-image: radial-gradient(rgba(15, 23, 42, 0.12) 1px, transparent 1px) !important;
            background-size: 28px 28px !important;
        }

        html[data-theme="daylight"] .mm-node-root,
        html[data-theme="tropical"] .mm-node-root {
            background: linear-gradient(135deg, #e0f2fe 0%, #ffffff 100%) !important;
            border: 2px solid #0369a1 !important;
            color: #0f172a !important;
        }

        html[data-theme="daylight"] .mm-root-title,
        html[data-theme="daylight"] .mm-solved-title,
        html[data-theme="daylight"] .mm-chip-label,
        html[data-theme="daylight"] .mm-rel-verb,
        html[data-theme="tropical"] .mm-root-title,
        html[data-theme="tropical"] .mm-solved-title,
        html[data-theme="tropical"] .mm-chip-label,
        html[data-theme="tropical"] .mm-rel-verb {
            color: #0f172a !important;
        }

        html[data-theme="daylight"] .mm-preset-btn,
        html[data-theme="daylight"] .mm-btn,
        html[data-theme="daylight"] .mm-select,
        html[data-theme="tropical"] .mm-preset-btn,
        html[data-theme="tropical"] .mm-btn,
        html[data-theme="tropical"] .mm-select {
            background: var(--surface-secondary) !important;
            color: var(--text-main) !important;
            border-color: var(--card-border) !important;
        }

        html[data-theme="daylight"] .mm-preset-btn.active,
        html[data-theme="daylight"] .mm-btn.active,
        html[data-theme="tropical"] .mm-preset-btn.active,
        html[data-theme="tropical"] .mm-btn.active {
            background: rgba(3, 105, 161, 0.14) !important;
            border-color: #0369a1 !important;
            color: #0369a1 !important;
        }

        html[data-theme="daylight"] .mm-synapse-modal-backdrop,
        html[data-theme="daylight"] .mm-modal-backdrop,
        html[data-theme="daylight"] .reveal-modal,
        html[data-theme="daylight"] .mc-dialog-backdrop,
        html[data-theme="daylight"] .bs-studio-backdrop,
        html[data-theme="tropical"] .mm-synapse-modal-backdrop,
        html[data-theme="tropical"] .mm-modal-backdrop,
        html[data-theme="tropical"] .reveal-modal,
        html[data-theme="tropical"] .mc-dialog-backdrop,
        html[data-theme="tropical"] .bs-studio-backdrop {
            background: rgba(15, 23, 42, 0.45) !important;
            backdrop-filter: blur(8px) !important;
        }

        html[data-theme="daylight"] .mm-synapse-modal,
        html[data-theme="daylight"] .mm-modal,
        html[data-theme="daylight"] .reveal-card,
        html[data-theme="daylight"] .mc-dialog-card,
        html[data-theme="daylight"] .bs-studio-window,
        html[data-theme="daylight"] .bs-studio-column,
        html[data-theme="daylight"] .bs-studio-folder-card,
        html[data-theme="tropical"] .mm-synapse-modal,
        html[data-theme="tropical"] .mm-modal,
        html[data-theme="tropical"] .reveal-card,
        html[data-theme="tropical"] .mc-dialog-card,
        html[data-theme="tropical"] .bs-studio-window,
        html[data-theme="tropical"] .bs-studio-column,
        html[data-theme="tropical"] .bs-studio-folder-card {
            background: var(--surface-primary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
            box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18) !important;
        }

        html[data-theme="daylight"] .mm-synapse-chain-box,
        html[data-theme="daylight"] .mm-mastery-question-box,
        html[data-theme="daylight"] .mm-recall-first-box,
        html[data-theme="daylight"] .mm-recall-textarea,
        html[data-theme="daylight"] .mm-synapse-opt-btn,
        html[data-theme="daylight"] .mm-synapse-node-pill,
        html[data-theme="daylight"] .mm-root-deduce-input,
        html[data-theme="tropical"] .mm-synapse-chain-box,
        html[data-theme="tropical"] .mm-mastery-question-box,
        html[data-theme="tropical"] .mm-recall-first-box,
        html[data-theme="tropical"] .mm-recall-textarea,
        html[data-theme="tropical"] .mm-synapse-opt-btn,
        html[data-theme="tropical"] .mm-synapse-node-pill,
        html[data-theme="tropical"] .mm-root-deduce-input {
            background: var(--surface-secondary) !important;
            border-color: var(--card-border) !important;
            color: var(--text-main) !important;
        }

        html[data-theme="daylight"] .mm-synapse-opt-btn:hover:not(:disabled),
        html[data-theme="tropical"] .mm-synapse-opt-btn:hover:not(:disabled) {
            background: rgba(3, 105, 161, 0.12) !important;
            border-color: #0369a1 !important;
        }

        html[data-theme="daylight"] .mm-mastery-rationale-box,
        html[data-theme="tropical"] .mm-mastery-rationale-box {
            background: #ecfdf5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .mm-mastery-nudge-box,
        html[data-theme="tropical"] .mm-mastery-nudge-box {
            background: #fef3c7 !important;
            color: #92400e !important;
            border-left-color: #b45309 !important;
        }

        /* Medizinische Bild-Viewer (CT/MRT/Röntgen) bleiben im Light Mode kontrastoptimiert dunkel */
        html[data-theme="daylight"] [data-preserve-dark],
        html[data-theme="tropical"] [data-preserve-dark] {
            background: #0b1121 !important;
            color: #f8fafc !important;
        }
    `;
    document.head.appendChild(style);
}

// --- WCAG Farb- & Luminanz-Helfer für präzise Kontrast-Korrektur ---
function parseCssColorToRgb(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return null;
    const raw = colorStr.trim().toLowerCase();
    if (!raw || raw === 'transparent' || raw === 'inherit' || raw === 'initial' || raw === 'unset' || raw.startsWith('var(')) {
        return null;
    }
    if (raw === 'white') return { r: 255, g: 255, b: 255, a: 1 };
    if (raw === 'black') return { r: 0, g: 0, b: 0, a: 1 };

    const hexMatch = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hexMatch) {
        const hex = hexMatch[1];
        if (hex.length === 3) {
            return {
                r: parseInt(hex[0] + hex[0], 16),
                g: parseInt(hex[1] + hex[1], 16),
                b: parseInt(hex[2] + hex[2], 16),
                a: 1
            };
        }
        return {
            r: parseInt(hex.slice(0, 2), 16),
            g: parseInt(hex.slice(2, 4), 16),
            b: parseInt(hex.slice(4, 6), 16),
            a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
        };
    }

    const rgbMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (rgbMatch) {
        let a = 1;
        if (rgbMatch[4] !== undefined) {
            a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
        }
        return {
            r: Math.min(255, Math.max(0, Number(rgbMatch[1]))),
            g: Math.min(255, Math.max(0, Number(rgbMatch[2]))),
            b: Math.min(255, Math.max(0, Number(rgbMatch[3]))),
            a: isNaN(a) ? 1 : a
        };
    }

    return null;
}

function getRelativeLuminance({ r, g, b }) {
    const channel = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// Wählt für zu helle Pastell-/Neonfarben eine kontraststarke dunkle Entsprechung im selben Farbton
function mapLowContrastTextColorForBrightMode(rgb) {
    const { r, g, b } = rgb;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;

    // Neutrales Weiß / Hellgrau
    if (sat < 0.18) return 'var(--text-main)';

    // Rot / Rosa / Koralle
    if (r >= g && r >= b && (r - g) > 35 && (r - b) > 20) return '#b91c1c';
    // Gelb / Gold / Amber / Orange
    if (r >= b && g >= b && r > 170 && g > 120) return '#92400e';
    // Grün / Smaragd / Mint
    if (g >= r && g >= b && (g - r) > 20) return '#065f46';
    // Violett / Indigo / Magenta
    if (b >= g && r > 120 && b > 140 && (r - g) > 15) return '#6d28d9';
    // Cyan / Hellblau
    if (b >= r) return '#0369a1';

    return 'var(--text-main)';
}

const TRACKED_CSS_PROPS = {
    bgColor: 'background-color',
    bgImage: 'background-image',
    color: 'color',
    borderColor: 'border-color'
};

function isProtectedFromLightSanitizer(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (tag === 'IMG' || tag === 'VIDEO' || tag === 'PICTURE' || tag === 'CANVAS' || tag === 'SVG' || tag === 'IFRAME' || tag === 'SOURCE') {
        return true;
    }
    if (typeof el.closest === 'function' && el.closest('svg')) {
        return true;
    }
    return !!el.closest(
        '.theme-card, [data-preserve-dark], .imaging-viewer, .rad-viewer, .mc-rad-viewer, .mc-rad-lightbox, .radiopaedia-viewer, .dicom-viewer, .lightbox-stage'
    );
}
function readBackupMap(el) {
    try {
        const raw = el.getAttribute('data-mc-theme-backup');
        return raw ? JSON.parse(raw) : {};
    } catch (_e) {
        return {};
    }
}

function writeBackupMap(el, map) {
    if (Object.keys(map).length > 0) {
        el.setAttribute('data-mc-theme-backup', JSON.stringify(map));
    }
}

function restoreElementThemeProperties(el) {
    const backup = readBackupMap(el);
    Object.entries(backup).forEach(([key, saved]) => {
        const cssProp = TRACKED_CSS_PROPS[key];
        if (!cssProp) return;
        if (saved && saved.val) {
            el.style.setProperty(cssProp, saved.val, saved.prio || '');
        } else {
            el.style.removeProperty(cssProp);
        }
    });
    el.removeAttribute('data-mc-theme-backup');
    // Altlast-Attribut früherer Versionen bereinigen, OHNE el.setAttribute('style', ...) auszuführen!
    if (el.hasAttribute('data-mc-orig-style')) {
        el.removeAttribute('data-mc-orig-style');
    }
}

// Reversibler Property-Sanitizer:
// Ändert NUR Farb-/Hintergrund-Properties (NIEMALS display, visibility, opacity, transform oder url()-Bilder!)
function sanitizeLightThemeInlineStyles(rootEl = document.body) {
    if (!rootEl || isSanitizingLightTheme) return;
    isSanitizingLightTheme = true;

    try {
        const isLight = isBrightThemeActive();

        if (!isLight) {
            // Dark Mode aktiv: Ausschließlich die zuvor geänderten Farb-Properties präzise zurücksetzen
            rootEl.querySelectorAll('[data-mc-theme-backup], [data-mc-orig-style]').forEach(restoreElementThemeProperties);
            return;
        }

        const elements = rootEl.querySelectorAll('[style]');
        elements.forEach(el => {
            if (isProtectedFromLightSanitizer(el)) return;

            const backup = readBackupMap(el);
            let backupChanged = false;

            const setTracked = (key, newVal) => {
                const cssProp = TRACKED_CSS_PROPS[key];
                if (!cssProp) return;
                if (!(key in backup)) {
                    backup[key] = {
                        val: el.style.getPropertyValue(cssProp),
                        prio: el.style.getPropertyPriority(cssProp)
                    };
                    backupChanged = true;
                }
                el.style.setProperty(cssProp, newVal);
            };

            const origBgColorStr = ('bgColor' in backup) ? backup.bgColor.val : el.style.getPropertyValue('background-color');
            const origBgImageStr = ('bgImage' in backup) ? backup.bgImage.val : el.style.getPropertyValue('background-image');
            const origColorStr   = ('color' in backup)   ? backup.color.val   : el.style.getPropertyValue('color');

            // 1. Echte url(...)-Hintergrundbilder (z. B. Fallbilder, Radiologie-Thumbnails) NIEMALS löschen!
            const hasUrlBg = /url\s*\(/i.test(origBgImageStr || '');
            let bgWasLightened = false;

            if (!hasUrlBg) {
                const bgRgb = parseCssColorToRgb(origBgColorStr);
                const isDarkInlineBg = !!(
                    bgRgb &&
                    bgRgb.a >= 0.25 &&
                    getRelativeLuminance(bgRgb) < 0.14 &&
                    // Gesättigte Akzent-Buttons (z. B. sattes Blau/Grün/Rot) intakt lassen
                    (Math.max(bgRgb.r, bgRgb.g, bgRgb.b) - Math.min(bgRgb.r, bgRgb.g, bgRgb.b)) < 55
                );

                // Sehr schwache weiße Glassmorphism-Pills aus dem Dark Mode (rgba(255,255,255,0.03..0.12))
                const isGhostWhitePill = !!(
                    bgRgb &&
                    bgRgb.r > 235 && bgRgb.g > 235 && bgRgb.b > 235 &&
                    bgRgb.a > 0 && bgRgb.a <= 0.15
                );

                // Dunkle Inline-Gradients (ohne url) erkennen
                const isDarkGradient = !!(
                    origBgImageStr &&
                    /gradient\s*\(/i.test(origBgImageStr) &&
                    /(rgba?\(\s*(0|4|6|9|10|11|15|16|17|23|30)\s*,|#(020617|04110f|060913|090614|0a0f1d|0b1121|0f172a|111827|1e293b))/i.test(origBgImageStr)
                );

                // Modal-Backdrops nicht aufhellen (diese sollen den Hintergrund dimmen)
                const isBackdrop = el.classList.contains('modal') ||
                    el.classList.contains('sidebar-overlay') ||
                    /backdrop|overlay/i.test(el.className || '');

                if (!isBackdrop && (isDarkInlineBg || isDarkGradient)) {
                    setTracked('bgColor', 'var(--surface-secondary)');
                    if (isDarkGradient) setTracked('bgImage', 'none');
                    setTracked('borderColor', 'var(--card-border)');
                    bgWasLightened = true;
                } else if (!isBackdrop && isGhostWhitePill) {
                    setTracked('bgColor', 'var(--surface-secondary)');
                    setTracked('borderColor', 'var(--card-border)');
                    bgWasLightened = true;
                }
            }

            // 2. Kontrastprüfung für Inline-Textfarben (nur wenn Element KEINEN dunklen/gesättigten Hintergrund hat)
            const textRgb = parseCssColorToRgb(origColorStr);
            if (textRgb && textRgb.a >= 0.4) {
                const textLum = getRelativeLuminance(textRgb);
                // Luminanz > 0.34 hat auf weißem/hellem Hintergrund < 4.5:1 Kontrast -> gezielt abdunkeln
                if (textLum > 0.34) {
                    let sittingOnDarkBg = false;
                    if (!bgWasLightened) {
                        const computedBg = parseCssColorToRgb(getComputedStyle(el).backgroundColor);
                        if (computedBg && computedBg.a >= 0.7 && getRelativeLuminance(computedBg) < 0.25) {
                            sittingOnDarkBg = true;
                        }
                    }

                    if (!sittingOnDarkBg) {
                        setTracked('color', mapLowContrastTextColorForBrightMode(textRgb));
                    }
                }
            }

            if (backupChanged) {
                writeBackupMap(el, backup);
            }
        });
    } finally {
        isSanitizingLightTheme = false;
    }
}

function applyAppTheme(themeName) {
    ensureUniversalBrightModeStyles();
    const validTheme = THEME_META_COLORS[themeName] ? themeName : 'midnight';

    if (validTheme === 'midnight') {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', validTheme);
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute('content', THEME_META_COLORS[validTheme]);
    }

    document.querySelectorAll('.theme-card').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-theme-value') === validTheme);
    });

    try {
        localStorage.setItem(THEME_STORAGE_KEY, validTheme);
        if (isBrightThemeActive(validTheme)) {
            localStorage.setItem('medcheck_last_light_theme', validTheme);
        } else {
            localStorage.setItem('medcheck_last_dark_theme', validTheme);
        }
    } catch (_e) {}

    if (typeof updateBentoThemeToggleIcon === 'function') {
        updateBentoThemeToggleIcon();
    }
    if (typeof ExecutiveUIEngine !== 'undefined' && ExecutiveUIEngine && typeof ExecutiveUIEngine.syncThemeVisuals === 'function') {
        ExecutiveUIEngine.syncThemeVisuals(validTheme);
    }

    // Sofort kompletten Body farb-synchronisieren, ohne Layout-/Display-Zustände anzutasten
    requestAnimationFrame(() => sanitizeLightThemeInlineStyles(document.body));
}
window.applyAppTheme = applyAppTheme;

// Überwacht dynamisch nachgeladene Views & Challenges im Bright Mode
function initPlayerLightModeObserver() {
    ensureUniversalBrightModeStyles();
    if (!document.body || typeof MutationObserver === 'undefined') return;

    const observer = new MutationObserver(() => {
        if (!isBrightThemeActive() || isSanitizingLightTheme) return;
        if (lightSanitizeRaf) cancelAnimationFrame(lightSanitizeRaf);
        lightSanitizeRaf = requestAnimationFrame(() => {
            sanitizeLightThemeInlineStyles(document.body);
        });
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

// ==========================================================================
// 02b. MOBILE FULLSCREEN ENGINE, SYNAPSES-FIT & HORIZONTAL-SCROLL SYSTEM (V2.0)
// ==========================================================================
function ensureMobileResponsiveStyles() {
    if (document.getElementById('mc-mobile-responsive-css')) return;

    const style = document.createElement('style');
    style.id = 'mc-mobile-responsive-css';
    style.textContent = `
        /* ==================================================================
           1. GLOBALER OVERFLOW- & TEXT-UMBRUCH-SCHUTZ (ALLE GERÄTE)
           ================================================================== */
        *, *::before, *::after {
            box-sizing: border-box;
        }

        html, body {
            width: 100%;
            max-width: 100%;
            overflow-x: clip;
            -webkit-text-size-adjust: 100%;
        }

        .main-wrapper,
        .content-body,
        .player-mode-pane {
            min-width: 0;
            max-width: 100%;
        }

        /* Automatischer Wrapper für breite Tabellen & Inhalte */
        .mc-hscroll-wrap {
            position: relative;
            width: 100%;
            max-width: 100%;
            overflow-x: auto;
            overflow-y: visible;
            -webkit-overflow-scrolling: touch;
            overscroll-behavior-x: contain;
            scrollbar-width: thin;
            padding-bottom: 4px;
        }

        .mc-hscroll-wrap > table {
            width: 100%;
            border-collapse: collapse;
        }

        /* Dezenter Hinweis-Schatten, wenn ein Container horizontal scrollbar ist */
        .mc-can-scroll-x {
            position: relative;
            background-image: linear-gradient(to left, rgba(56, 189, 248, 0.14), transparent 22px);
            background-position: right center;
            background-repeat: no-repeat;
            background-size: 22px 100%;
        }

        .mc-can-scroll-x.mc-scrolled-end {
            background-image: none;
        }

        /* ==================================================================
           2. TABLET & MOBILE SHELL: VOLLE BILDSCHIRMNUTZUNG (<= 1024px)
           ================================================================== */
        @media (max-width: 1024px) {
            html {
                --sidebar-width: 0px !important;
                --right-sidebar-width: 0px !important;
                height: auto !important;
                min-height: 100% !important;
                min-height: 100dvh !important;
                overflow-y: auto !important;
                overflow-x: hidden !important;
                background-color: var(--exec-canvas, var(--surface-canvas, #060913)) !important;
            }

            body,
            body.bento-app-shell {
                width: 100% !important;
                max-width: 100% !important;
                height: auto !important;
                min-height: 100vh !important;
                min-height: 100dvh !important;
                margin: 0 !important;
                padding: 0 !important;
                display: flex !important;
                flex-direction: column !important;
                overflow-y: visible !important;
                overflow-x: hidden !important;
                background-color: var(--exec-canvas, var(--surface-canvas, #060913)) !important;
            }

            /* Scroll-Lock NUR bei offenem Drawer oder Vollbild-Spielmodi (Solitaire / Klinik-Duell) */
            html:has(body.mc-drawer-open),
            html:has(body.mc-solitaire-game-active),
            html:has(body.mc-duel-active),
            body.mc-drawer-open,
            body.mc-solitaire-game-active,
            body.mc-duel-active {
                height: 100dvh !important;
                max-height: 100dvh !important;
                overflow: hidden !important;
            }

            /* Mehrspaltige Desktop-Layouts komplett auf 1 volle Spalte umstellen */
            .app-shell,
            .app-container,
            .app-layout,
            .app-wrapper,
            .bento-shell,
            .bento-layout,
            .bento-app,
            .bento-wrapper,
            .bento-grid,
            .bento-dashboard-grid,
            .dashboard-layout {
                grid-template-columns: minmax(0, 1fr) !important;
                width: 100% !important;
                max-width: 100% !important;
                margin-left: 0 !important;
                margin-right: 0 !important;
            }

            /* Haupt-Workspace füllt die gesamte mobile Ansicht nativ ohne Leerraum unten */
            .main-wrapper,
            body.bento-app-shell .main-wrapper.bento-center-workspace {
                position: relative !important;
                top: auto !important;
                right: auto !important;
                bottom: auto !important;
                left: auto !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                height: auto !important;
                min-height: 100dvh !important;
                margin: 0 !important;
                padding: 0 !important;
                flex: 1 0 auto !important;
                display: flex !important;
                flex-direction: column !important;
                overflow: visible !important;
            }

            body.mc-solitaire-game-active .main-wrapper,
            body.mc-duel-active .main-wrapper {
                height: 100dvh !important;
                max-height: 100dvh !important;
                min-height: 0 !important;
                overflow: hidden !important;
            }

            main,
            .bento-main,
            .bento-main-content,
            .bento-center-column,
            .content-body,
            [id$="-view"],
            .player-container,
            .challenge-wrapper,
            .dashboard-container,
            #super-folders-wrapper,
            .cornell-wrapper,
            .player-mode-pane {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                margin-left: 0 !important;
                margin-right: 0 !important;
            }

            .bento-center-workspace .content-body {
                flex: 1 0 auto !important;
                padding: 10px 10px calc(18px + env(safe-area-inset-bottom, 0px)) 10px !important;
            }

            /* Slide-out Drawer behalten eigene Breite trotz --sidebar-width: 0px */
            .bento-left-sidebar,
            sidebar,
            .sidebar,
            .bento-right-sidebar {
                width: min(86vw, 330px) !important;
                max-width: min(86vw, 330px) !important;
                height: 100vh !important;
                height: 100dvh !important;
                overflow-y: auto;
                -webkit-overflow-scrolling: touch;
                padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
            }

            .bento-topbar {
                width: 100% !important;
                max-width: 100% !important;
                flex-wrap: wrap !important;
                gap: 6px 8px !important;
                height: auto !important;
                min-height: 48px;
                padding: 6px 8px !important;
                margin: 0 !important;
            }

            .bento-topbar > * {
                min-width: 0;
            }

            /* Touch-Geräte haben kein :hover -> Ordner-Aktionen immer bedienbar */
            .folder-hover-tools {
                opacity: 1 !important;
                visibility: visible !important;
                pointer-events: auto !important;
                display: inline-flex !important;
                align-items: center;
                gap: 4px;
            }

            .folder-action-btn,
            .delete-case-btn,
            .unpublish-case-btn {
                min-width: 30px;
                min-height: 30px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }

            /* Bookshelf Studio auf Tablet/Mobile als Vollbild + horizontales Kanban-Board */
            .bs-studio-window {
                width: 100vw !important;
                max-width: 100vw !important;
                height: 100vh !important;
                height: 100dvh !important;
                max-height: 100dvh !important;
                border-radius: 0 !important;
                margin: 0 !important;
                display: flex;
                flex-direction: column;
            }

            .bs-studio-header {
                flex-direction: column !important;
                align-items: stretch !important;
                gap: 8px !important;
                padding: 10px 12px !important;
            }

            .bs-studio-actions {
                display: flex !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch;
                gap: 8px !important;
                padding-bottom: 4px;
                align-items: center;
            }

            .bs-studio-actions > * {
                flex: 0 0 auto !important;
                white-space: nowrap;
            }

            .bs-studio-search-wrap {
                min-width: 170px;
            }

            .bs-studio-board {
                display: flex !important;
                flex-direction: row !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                overflow-y: auto !important;
                -webkit-overflow-scrolling: touch;
                scroll-snap-type: x proximity;
                gap: 10px !important;
                padding: 10px !important;
                align-items: flex-start !important;
                flex: 1 1 auto !important;
            }

            .bs-studio-column {
                flex: 0 0 min(88vw, 340px) !important;
                min-width: min(88vw, 340px) !important;
                max-width: 340px !important;
                scroll-snap-align: start;
            }
        }

        /* ==================================================================
           3. SMARTPHONE HOCHFORMAT: EDGE-TO-EDGE FULLSCREEN (<= 768px)
           ================================================================== */
        @media (max-width: 768px) {
            /* Kein iOS Safari Auto-Zoom beim Tippen in Eingabefelder */
            input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),
            select,
            textarea {
                font-size: 16px !important;
            }

            /* Volle Breite & volle Höhe bis an alle Bildschirmkanten (kein leerer Balken unten) */
            .main-wrapper {
                width: 100% !important;
                max-width: 100% !important;
                padding: 0 !important;
                overflow: visible !important;
            }

            .bento-center-workspace .content-body {
                padding: 8px max(8px, env(safe-area-inset-right, 0px)) calc(14px + env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px)) !important;
                margin: 0 !important;
            }

            [id$="-view"],
            .player-mode-pane {
                padding-left: 0 !important;
                padding-right: 0 !important;
                margin: 0 !important;
            }

            /* Alle Karten & Panels nutzen 100 % der verfügbaren Breite */
            .bento-stat-card,
            .bento-inner-box,
            .bento-lesson-table-card,
            .super-folder,
            .category-folder,
            .case-card,
            .specialty-super-filter-bar,
            .specialty-card,
            .cornell-wrapper,
            .audit-step-container,
            .step-card,
            .quiz-card,
            .depot-card,
            .dv-folder-card,
            .dv-entry-card,
            .depot-q-card,
            .cascade-disease-container,
            .sr-topic-group,
            .sr-card,
            .synapses-container {
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                margin-left: 0 !important;
                margin-right: 0 !important;
            }

            /* Lange medizinische Fachbegriffe sauber umbrechen */
            h1, h2, h3, h4,
            .case-card h3,
            .category-name-text,
            .super-folder-title span,
            .audit-editorial-body,
            .audit-paragraph,
            .audit-step-title,
            .cornell-notes,
            .cornell-summary p,
            .depot-quote-text,
            .dv-entry-quote,
            .dv-folder-title,
            .depot-q-stem,
            .quiz-opt-btn,
            .quiz-option,
            .duel-opt-btn,
            .mm-synapse-opt-btn,
            .feedback-box {
                overflow-wrap: anywhere !important;
                word-break: break-word !important;
                hyphens: auto;
                -webkit-hyphens: auto;
            }

            /* --- BENTO MINI-CARDS: Horizontales Wisch-Karussell --- */
            #bento-mini-cards-container {
                display: flex !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch;
                scroll-snap-type: x proximity;
                gap: 8px !important;
                padding: 2px 0 8px !important;
                width: 100% !important;
                max-width: 100% !important;
            }

            #bento-mini-cards-container .bento-mini-card {
                flex: 0 0 74vw !important;
                min-width: 215px !important;
                max-width: 270px !important;
                scroll-snap-align: start;
            }

            .bento-mini-meta {
                min-width: 0;
                flex: 1;
            }

            .bento-mini-title {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            /* --- BENTO "YOUR LESSON" KARTEN: 1-spaltig ohne Tabellen-Überlauf --- */
            .bento-lesson-table-card {
                overflow-x: visible !important;
                padding: 0 !important;
            }

            .bento-lesson-table-card table {
                min-width: 0 !important;
                width: 100% !important;
            }

            .bento-table-desc {
                max-width: 220px;
                white-space: normal !important;
                line-height: 1.3;
            }

            /* --- MONATS-CHART: Kompakte Achsen ohne Überlappung --- */
            #bento-activity-bars,
            #bento-chart-x-axis {
                gap: 4px !important;
            }

            #bento-chart-x-axis span {
                font-size: 0.64rem !important;
                white-space: nowrap;
            }

            /* --- TOOL-LEISTEN & FILTER-CHIPS: Horizontal scrollbar --- */
            .dashboard-quick-folder-btns,
            .specialty-filter-chips-row,
            .specialty-filter-actions,
            .mm-preset-bar,
            .sol-topbar {
                display: flex !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch;
                gap: 6px !important;
                padding-bottom: 6px !important;
                width: 100% !important;
                max-width: 100% !important;
                align-items: center;
            }

            .dashboard-quick-folder-btns > *,
            .specialty-filter-chips-row > *,
            .specialty-filter-actions > *,
            .mm-preset-bar > *,
            .sol-topbar > * {
                flex: 0 0 auto !important;
                white-space: nowrap !important;
            }

            .specialty-filter-header {
                flex-direction: column !important;
                align-items: stretch !important;
                gap: 8px !important;
            }

            /* --- ÜBERORDNER & UNTERORDNER --- */
            .super-folder-header,
            .category-header,
            .bs-studio-folder-top {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                gap: 6px 8px !important;
                padding: 9px 10px !important;
                height: auto !important;
                min-height: 44px;
            }

            .super-folder-body {
                padding: 5px !important;
                gap: 8px !important;
            }

            .super-folder-title,
            .category-title-wrap,
            .bs-studio-folder-title-wrap {
                flex: 1 1 160px !important;
                min-width: 0 !important;
                display: flex !important;
                align-items: center !important;
                gap: 6px !important;
            }

            .super-folder-title span,
            .category-name-text,
            .bs-studio-folder-name {
                white-space: normal !important;
                line-height: 1.3 !important;
                font-size: 0.9rem !important;
            }

            .super-folder-right,
            .category-header-right,
            .bs-studio-folder-right {
                flex: 0 0 auto !important;
                margin-left: auto !important;
                display: flex !important;
                align-items: center !important;
                gap: 5px !important;
            }

            /* --- FALL-KARTEN GRID: 1 Spalte über gesamte Breite --- */
            .category-cases-body {
                grid-template-columns: minmax(0, 1fr) !important;
                gap: 8px !important;
                padding: 5px !important;
            }

            .case-card {
                padding: 10px 12px !important;
            }

            .case-card h3 {
                font-size: 0.94rem !important;
                line-height: 1.35 !important;
                margin: 6px 0 !important;
            }

            .case-card-top,
            .case-card-footer {
                display: flex !important;
                flex-wrap: wrap !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 6px !important;
            }

            .case-meta-source-pill,
            .case-meta-xp {
                font-size: 0.72rem !important;
                white-space: nowrap;
            }

            /* --- PLAYER: KEINE DOPPELTE NAV-BAR AUF MOBILE --- */
            body:has(#mc-mobile-picker-wrap) .challenge-nav-bar {
                display: none !important;
            }

            .challenge-nav-bar {
                display: flex;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch;
                gap: 6px !important;
                padding: 5px !important;
                width: 100% !important;
                max-width: 100% !important;
            }

            .challenge-tab-btn {
                flex: 0 0 auto !important;
                white-space: nowrap !important;
                padding: 7px 10px !important;
                font-size: 0.78rem !important;
            }

            .mc-mobile-picker-wrap {
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 0 6px 0 !important;
                padding: 0 !important;
            }

            .mc-mobile-picker-inner {
                display: flex !important;
                flex-wrap: nowrap !important;
                align-items: center !important;
                gap: 8px !important;
                width: 100%;
                padding: 6px 8px !important;
            }

            .mc-mobile-picker-label {
                flex: 0 0 auto !important;
                font-size: 0.76rem !important;
                white-space: nowrap !important;
            }

            .mc-mobile-picker-select {
                flex: 1 1 auto !important;
                min-width: 0 !important;
                max-width: 100% !important;
                padding: 6px 8px !important;
            }

            .editorial-sticky-context-bar {
                flex-wrap: wrap !important;
                gap: 4px 8px !important;
                padding: 6px 8px !important;
                width: 100% !important;
                max-width: 100% !important;
            }

            .editorial-context-left {
                min-width: 0 !important;
                flex: 1 1 180px !important;
                overflow: hidden;
            }

            .editorial-context-section-title {
                display: block;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            /* --- CORNELL NOTES: Volle Breite --- */
            .cornell-wrapper {
                padding: 6px !important;
            }

            .cornell-grid {
                display: flex !important;
                flex-direction: column !important;
                grid-template-columns: minmax(0, 1fr) !important;
                gap: 8px !important;
                padding: 10px !important;
            }

            .cornell-cues {
                width: 100% !important;
                max-width: 100% !important;
                border-right: none !important;
                border-bottom: 1px solid var(--card-border, rgba(148, 163, 184, 0.25)) !important;
                padding-right: 0 !important;
                padding-bottom: 8px !important;
                display: flex !important;
                flex-wrap: wrap !important;
                gap: 6px !important;
            }

            .cornell-cue-item {
                flex: 0 1 auto;
                max-width: 100%;
            }

            .cornell-notes,
            .cornell-sync-note-col {
                width: 100% !important;
                min-width: 0 !important;
                padding-left: 0 !important;
                line-height: 1.6 !important;
            }

            /* ==============================================================
               SYNAPSEN 4x4 MATRIX: PASST KOMPLETT AUF DEN MOBILE-SCREEN!
               (Kein horizontales Scrollen, alle 16 Kacheln + Buttons im Blick)
               ============================================================== */
            #mode-container-synapses {
                width: 100% !important;
                max-width: 100% !important;
                padding: 0 !important;
                overflow-x: hidden !important;
            }

            #mode-container-synapses .synapses-container,
            .synapses-container {
                width: 100% !important;
                max-width: 100% !important;
                overflow-x: hidden !important;
                padding: 6px 4px !important;
                margin: 0 !important;
                border-radius: 12px !important;
            }

            #mode-container-synapses h2,
            #mode-container-synapses h3,
            .synapses-container h2,
            .synapses-container h3 {
                font-size: 0.95rem !important;
                margin: 0 0 4px 0 !important;
                line-height: 1.25 !important;
            }

            #mode-container-synapses p,
            .synapses-container > p,
            .synapses-description {
                font-size: 0.76rem !important;
                line-height: 1.3 !important;
                margin: 0 0 8px 0 !important;
            }

            /* Das 4x4 Kachel-Grid exakt auf 100 % Bildschirmbreite (4 gleichbreite Spalten) */
            #mode-container-synapses .synapses-grid,
            #mode-container-synapses #synapses-grid,
            #mode-container-synapses .synapse-grid,
            #mode-container-synapses .synapses-board,
            #mode-container-synapses :has(> .synapse-tile):not(#mode-container-synapses):not(.synapses-container),
            .synapses-grid,
            #synapses-grid {
                display: grid !important;
                grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
                gap: 5px !important;
                margin: 0 !important;
                padding: 0 !important;
            }

            .synapse-tile {
                width: 100% !important;
                min-width: 0 !important;
                max-width: 100% !important;
                aspect-ratio: auto !important;
                min-height: clamp(54px, 10.5dvh, 74px) !important;
                height: auto !important;
                padding: 5px 3px !important;
                border-radius: 9px !important;
                font-size: clamp(0.60rem, 2.65vw, 0.76rem) !important;
                font-weight: 600 !important;
                line-height: 1.15 !important;
                letter-spacing: -0.01em !important;
                white-space: normal !important;
                overflow-wrap: anywhere !important;
                word-break: break-word !important;
                hyphens: auto !important;
                -webkit-hyphens: auto !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                overflow: hidden !important;
            }

            /* Gelöste Synapsen-Gruppen kompakt halten, damit der Rest im Bild bleibt */
            .synapse-solved-row {
                width: 100% !important;
                padding: 6px 8px !important;
                margin-bottom: 6px !important;
                border-radius: 9px !important;
                font-size: 0.74rem !important;
                line-height: 1.25 !important;
            }

            /* Synapsen-Buttons (Prüfen, Mischen, Auswahl leeren, Hinweis) kompakt in einer Reihe */
            #mode-container-synapses .synapses-controls,
            #mode-container-synapses .synapse-controls,
            #mode-container-synapses .synapses-actions,
            #mode-container-synapses .challenge-actions {
                display: flex !important;
                flex-wrap: wrap !important;
                justify-content: center !important;
                gap: 6px !important;
                margin-top: 8px !important;
            }

            #mode-container-synapses .synapses-controls button,
            #mode-container-synapses .synapse-controls button,
            #mode-container-synapses .synapses-actions button,
            #mode-container-synapses .action-btn {
                padding: 7px 10px !important;
                font-size: 0.78rem !important;
                min-height: 36px !important;
            }

            /* --- TAXONOMIE: Horizontales Spalten-Board --- */
            .cat-columns-container,
            .cat-board,
            .categorization-columns {
                display: flex !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                -webkit-overflow-scrolling: touch;
                scroll-snap-type: x proximity;
                gap: 8px !important;
                padding-bottom: 8px !important;
                width: 100% !important;
            }

            .cat-column {
                flex: 0 0 78vw !important;
                min-width: 230px !important;
                max-width: 300px !important;
                scroll-snap-align: start;
            }

            /* --- QUIZ & AUDIT: Mehrzeilige Optionen niemals abschneiden --- */
            .quiz-opt-btn,
            .quiz-option,
            .duel-opt-btn,
            .mm-synapse-opt-btn {
                height: auto !important;
                min-height: 44px !important;
                padding: 10px 12px !important;
                white-space: normal !important;
                text-align: left !important;
                line-height: 1.4 !important;
                align-items: flex-start !important;
            }

            .audit-step-container,
            .step-card,
            .quiz-card {
                padding: 10px 10px !important;
            }

            .audit-editorial-body,
            .audit-paragraph {
                line-height: 1.65 !important;
                font-size: 0.93rem !important;
            }

            /* --- SOLITAIRE & MINDMAP: Volle Breite & Zero-Scroll Fit --- */
            .sol-game-wrapper {
                width: 100% !important;
                max-width: 100% !important;
                overflow: hidden !important;
            }

            .sol-tableau-row,
            .sol-foundations-row {
                width: 100% !important;
                max-width: 100% !important;
            }

            #mm-canvas-viewport,
            .mm-canvas-container {
                width: 100% !important;
                max-width: 100% !important;
                min-height: calc(100dvh - 160px) !important;
                touch-action: none;
            }

            /* --- LERN-DEPOT V2.1: Block-Container & 1-Spalten-Grids --- */
            #depot-items-container {
                display: block !important;
                width: 100% !important;
            }

            .depot-card-meta,
            .depot-card-actions,
            .dv-entry-footer {
                flex-wrap: wrap !important;
                gap: 6px !important;
            }

            /* --- MODALS, DIALOGE & LANDSCAPE-FAB --- */
            .mc-dialog-card,
            .reveal-card,
            .mm-synapse-modal,
            .mm-modal {
                width: calc(100vw - 12px) !important;
                max-width: calc(100vw - 12px) !important;
                max-height: 88dvh !important;
                overflow-y: auto !important;
                -webkit-overflow-scrolling: touch;
                padding: 14px !important;
            }

            .mc-dialog-actions {
                flex-wrap: wrap !important;
                justify-content: flex-end !important;
                gap: 8px !important;
            }

            .landscape-fab-container {
                bottom: calc(14px + env(safe-area-inset-bottom, 0px)) !important;
                right: 12px !important;
            }

            .landscape-fab-menu {
                max-height: 62dvh !important;
                overflow-y: auto !important;
                -webkit-overflow-scrolling: touch;
                max-width: calc(100vw - 24px) !important;
            }
        }

        /* ==================================================================
           4. SEHR KOMPAKTE SMARTPHONES (<= 390px, z. B. iPhone SE / Mini)
           ================================================================== */
        @media (max-width: 390px) {
            #mode-container-synapses .synapses-grid,
            #mode-container-synapses #synapses-grid,
            #mode-container-synapses .synapse-grid,
            #mode-container-synapses .synapses-board,
            #mode-container-synapses :has(> .synapse-tile):not(#mode-container-synapses):not(.synapses-container),
            .synapses-grid,
            #synapses-grid {
                gap: 4px !important;
            }

            .synapse-tile {
                min-height: 52px !important;
                padding: 4px 2px !important;
                font-size: 0.58rem !important;
                line-height: 1.12 !important;
            }
        }
    `;
    document.head.appendChild(style);
}

let mobileScrollEnhanceTimer = null;
let isEnhancingMobileScroll = false;

// Passt überlange medizinische Begriffe in Synapsen-Kacheln auf Smartphones automatisch ein,
// sodass alle 16 Kacheln ohne Überlappung und ohne Abschneiden ins Bild passen
function fitSynapsesTilesForMobile() {
    const tiles = document.querySelectorAll('#mode-container-synapses .synapse-tile, .synapses-container .synapse-tile');
    if (!tiles.length) return;

    const isMobile = window.innerWidth <= 768;

    tiles.forEach((tile) => {
        if (!isMobile) {
            if (tile.dataset.mcAutoFont === 'true') {
                tile.style.removeProperty('font-size');
                delete tile.dataset.mcAutoFont;
            }
            return;
        }

        // Ausgangsgröße aus CSS messen (nur wenn Kachel sichtbar ist)
        tile.style.removeProperty('font-size');
        if (tile.clientWidth <= 0) return;

        let fontSizePx = parseFloat(getComputedStyle(tile).fontSize) || 11;
        let guard = 0;

        while (
            guard < 8 &&
            fontSizePx > 8.8 &&
            (tile.scrollWidth > tile.clientWidth + 2 || tile.scrollHeight > 88)
        ) {
            fontSizePx -= 0.6;
            tile.style.setProperty('font-size', `${fontSizePx.toFixed(1)}px`, 'important');
            tile.dataset.mcAutoFont = 'true';
            guard++;
        }
    });
}
window.fitSynapsesTilesForMobile = fitSynapsesTilesForMobile;

function refreshMobileHorizontalScrollContainers() {
    if (isEnhancingMobileScroll || !document.body) return;
    isEnhancingMobileScroll = true;

    try {
        // 1. Synapsen-Kacheln exakt ins Hochformat einpassen
        fitSynapsesTilesForMobile();

        // 2. Alle rohen Tabellen in Content-Bereichen automatisch horizontal scrollbar einpacken
        const tableSelectors = [
            '.cornell-notes table',
            '.audit-step-container table',
            '.bento-lesson-table-card table',
            '.pharma-card table',
            '.osce-card table',
            '.depot-card table',
            '.dv-entry-card table'
        ].join(', ');

        document.querySelectorAll(tableSelectors).forEach((table) => {
            if (!table.parentNode || table.closest('.mc-hscroll-wrap')) return;
            const wrap = document.createElement('div');
            wrap.className = 'mc-hscroll-wrap';
            table.parentNode.insertBefore(wrap, table);
            wrap.appendChild(table);
        });

        // 3. Scroll-Indikatoren für breit angelegte Container aktualisieren (OHNE Synapses!)
        const scrollTargets = document.querySelectorAll([
            '.mc-hscroll-wrap',
            '.bento-lesson-table-card',
            '#bento-mini-cards-container',
            '.challenge-nav-bar',
            '.specialty-filter-chips-row',
            '.dashboard-quick-folder-btns',
            '.cat-columns-container',
            '.cat-board',
            '.bs-studio-board'
        ].join(', '));

        scrollTargets.forEach((el) => {
            const canScroll = (el.scrollWidth - el.clientWidth) > 8;
            el.classList.toggle('mc-can-scroll-x', canScroll);

            if (canScroll && el.dataset.mcHscrollBound !== 'true') {
                el.dataset.mcHscrollBound = 'true';
                el.addEventListener('scroll', () => {
                    const atEnd = (el.scrollLeft + el.clientWidth) >= (el.scrollWidth - 6);
                    el.classList.toggle('mc-scrolled-end', atEnd);
                }, { passive: true });
            }

            if (canScroll) {
                const atEnd = (el.scrollLeft + el.clientWidth) >= (el.scrollWidth - 6);
                el.classList.toggle('mc-scrolled-end', atEnd);
            } else {
                el.classList.remove('mc-scrolled-end');
            }
        });
    } finally {
        isEnhancingMobileScroll = false;
    }
}

function initMobileHorizontalScrollEnhancer() {
    ensureMobileResponsiveStyles();
    refreshMobileHorizontalScrollContainers();

    if (typeof MutationObserver !== 'undefined' && document.body && !window._mcMobileScrollObserverBound) {
        window._mcMobileScrollObserverBound = true;
        const obs = new MutationObserver(() => {
            if (isEnhancingMobileScroll) return;
            clearTimeout(mobileScrollEnhanceTimer);
            mobileScrollEnhanceTimer = setTimeout(refreshMobileHorizontalScrollContainers, 120);
        });
        obs.observe(document.body, { childList: true, subtree: true });
    }

    if (!window._mcMobileScrollResizeBound) {
        window._mcMobileScrollResizeBound = true;
        const onResize = () => {
            clearTimeout(mobileScrollEnhanceTimer);
            mobileScrollEnhanceTimer = setTimeout(refreshMobileHorizontalScrollContainers, 100);
        };
        window.addEventListener('resize', onResize, { passive: true });
        window.addEventListener('orientationchange', onResize, { passive: true });
    }
}
window.refreshMobileHorizontalScrollContainers = refreshMobileHorizontalScrollContainers;
// ==========================================================================
// 03. PROGRESS MANAGER & PERSISTENCE (LOCALSTORAGE)
// ==========================================================================
const ProgressManager = {
    STORAGE_KEY: 'medcheck_user_progress_v1',

    getAll() {
        try {
            const parsed = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}');
            return (parsed && typeof parsed === 'object') ? parsed : {};
        } catch (e) {
            console.error('Fehler beim Lesen des Progress-Speichers:', e);
            return {};
        }
    },

    getCaseProgress(caseId) {
        if (!caseId) return null;
        const all = this.getAll();
        return all[caseId] || null;
    },

    saveCaseState(caseId, partialState) {
        if (!caseId || window.isSpecialtyBlindMode) return;
        const all = this.getAll();
        all[caseId] = {
            ...(all[caseId] || {}),
            ...partialState,
            updatedAt: Date.now()
        };
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(all));
        } catch (e) {
            console.error('LocalStorage Schreibfehler:', e);
        }
    },

    resetChallenge(caseId, challengeKey) {
        if (!caseId || window.isSpecialtyBlindMode) return;
        const all = this.getAll();
        if (all[caseId] && all[caseId][challengeKey]) {
            delete all[caseId][challengeKey];
            try {
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(all));
            } catch (e) {
                console.error('LocalStorage Schreibfehler:', e);
            }
        }
    },

    // Setzt alle interaktiven Challenges für eine Spaced-Repetition-Wiederholung zurück,
    // behält den Fall aber in 'solved_cases'!
    resetCaseChallengesForReview(caseId) {
        if (!caseId) return;

        const all = this.getAll();
        if (all[caseId]) {
            delete all[caseId];
            try {
                localStorage.setItem(this.STORAGE_KEY, JSON.stringify(all));
            } catch (_e) {}
        }

        try {
            localStorage.removeItem(`doctordle_state_${caseId}`);
        } catch (_e) {}

        if (window.doctordleGame && window.doctordleGame.currentCaseId === caseId) {
            window.doctordleGame.currentCaseId = null;
        }
    },

    resetEntireCase(caseId) {
        if (!caseId || window.isSpecialtyBlindMode) return;
        this.resetCaseChallengesForReview(caseId);

        try {
            let solved = JSON.parse(localStorage.getItem('solved_cases') || '[]');
            if (!Array.isArray(solved)) solved = [];
            solved = solved.filter(id => id !== caseId);
            localStorage.setItem('solved_cases', JSON.stringify(solved));
        } catch (_e) {}
    }
};
window.ProgressManager = ProgressManager;

window.saveChallengeProgress = function(challengeKey, data) {
    const currentCase = window.activeCaseData || (typeof activeCaseData !== 'undefined' ? activeCaseData : null);
    if (!currentCase || !currentCase.case_id) return;
    ProgressManager.saveCaseState(currentCase.case_id, {
        [challengeKey]: data
    });
};
// ==========================================================================
// 04. GLOBALE DIFFERENZIALDIAGNOSE-BIBLIOTHEK (DD-POOL)
// ==========================================================================
window.MedCheckDDLibrary = new Set();
const ddLibraryKeys = new Set();

function addToDDLibrary(term) {
    if (typeof term !== 'string') return false;
    const clean = term.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return false;
    const key = clean.toLowerCase();
    if (ddLibraryKeys.has(key)) return false;
    ddLibraryKeys.add(key);
    window.MedCheckDDLibrary.add(clean);
    return true;
}

function saveDDLibrary() {
    try {
        localStorage.setItem(DD_POOL_KEY, JSON.stringify(Array.from(window.MedCheckDDLibrary)));
    } catch (_e) {}
}

function loadDDLibrary() {
    try {
        const stored = JSON.parse(localStorage.getItem(DD_POOL_KEY) || '[]');
        if (Array.isArray(stored)) stored.forEach(addToDDLibrary);
    } catch (_e) {}
}

window.registerCaseDDs = function(caseData) {
    const tasks = caseData?.extra_tasks;
    if (!tasks) return;
    let changed = false;
    const add = t => { if (addToDDLibrary(t)) changed = true; };

    (Array.isArray(tasks.library_entries) ? tasks.library_entries : []).forEach(add);
    const puzzles = Array.isArray(tasks.doctordle) ? tasks.doctordle : (tasks.doctordle ? [tasks.doctordle] : []);
    puzzles.forEach(p => {
        add(p?.target_diagnosis);
        (Array.isArray(p?.synonyms) ? p.synonyms : []).forEach(add);
    });
    if (changed) saveDDLibrary();
};

async function prefetchManifestDDs() {
    try {
        const res = await fetch('manifest.json');
        if (!res.ok) return;
        const manifest = await res.json();
        const files = (manifest.cases || []).map(c => c.file_path).filter(Boolean);
        await Promise.all(files.map(async path => {
            try {
                const r = await fetch(path);
                if (r.ok) window.registerCaseDDs(await r.json());
            } catch (_e) {}
        }));
    } catch (_e) {}
}

loadDDLibrary();

// ==========================================================================
// 05. ÜBERORDNER- & ORDNER-ENGINE (MAPPING & HEURISTIK)
// ==========================================================================
function getSuperFolderOrder() {
    try {
        let order = JSON.parse(localStorage.getItem(SUPER_FOLDER_ORDER_KEY) || 'null');
        const legacyCustom = JSON.parse(localStorage.getItem(CUSTOM_SUPERS_LEGACY_KEY) || '[]')
            .map(item => (typeof item === 'string' ? item : item?.name))
            .filter(Boolean);

        if (!Array.isArray(order) || order.length === 0) {
            order = [...DEFAULT_SUPER_FOLDERS];
            legacyCustom.forEach(c => {
                if (!order.includes(c)) order.push(c);
            });
            if (!order.includes('Allgemein')) order.push('Allgemein');
            localStorage.setItem(SUPER_FOLDER_ORDER_KEY, JSON.stringify(order));
        } else {
            let changed = false;
            legacyCustom.forEach(c => {
                if (!order.includes(c)) {
                    order.push(c);
                    changed = true;
                }
            });
            if (!order.includes('Allgemein')) {
                order.push('Allgemein');
                changed = true;
            }
            if (changed) localStorage.setItem(SUPER_FOLDER_ORDER_KEY, JSON.stringify(order));
        }
        return order;
    } catch (_e) {
        return [...DEFAULT_SUPER_FOLDERS];
    }
}
window.getSuperFolderOrder = getSuperFolderOrder;

function saveSuperFolderOrder(orderArray) {
    try {
        const clean = Array.from(new Set(orderArray.map(s => s.trim()).filter(Boolean)));
        if (!clean.includes('Allgemein')) clean.push('Allgemein');
        localStorage.setItem(SUPER_FOLDER_ORDER_KEY, JSON.stringify(clean));

        const customOnly = clean.filter(name => !DEFAULT_SUPER_FOLDERS.includes(name));
        localStorage.setItem(CUSTOM_SUPERS_LEGACY_KEY, JSON.stringify(customOnly));
    } catch (e) {
        console.error('Fehler beim Speichern der Überordner-Reihenfolge:', e);
    }
}

function getCustomSuperFolders() {
    const order = getSuperFolderOrder();
    return order
        .filter(name => !DEFAULT_SUPER_FOLDERS.includes(name))
        .map(name => ({ id: name, name: name, icon: '📂' }));
}
window.getCustomSuperFolders = getCustomSuperFolders;

function initCustomSuperFoldersState() {
    try {
        const allSupers = getSuperFolderOrder();
        Object.keys(superFolderStates).forEach(k => {
            if (!allSupers.includes(k)) delete superFolderStates[k];
        });
        allSupers.forEach(sName => {
            if (superFolderStates[sName] === undefined) {
                superFolderStates[sName] = false;
            }
            if (bookshelfSuperFolderState[sName] === undefined) {
                bookshelfSuperFolderState[sName] = false;
            }
        });
    } catch (e) {
        console.error("Fehler beim Laden der Super-Folders:", e);
    }
}

initCustomSuperFoldersState();

function getFolderSuperMapping() {
    try {
        return JSON.parse(localStorage.getItem(FOLDER_SUPER_MAPPING_KEY) || '{}');
    } catch (_e) {
        return {};
    }
}

function saveFolderSuperMapping(mapping) {
    try {
        localStorage.setItem(FOLDER_SUPER_MAPPING_KEY, JSON.stringify(mapping));
    } catch (e) {
        console.error('Fehler beim Speichern der Überordner-Zuweisung:', e);
    }
}

function getSuperFolderForCategoryHeuristic(cleanName) {
    const lower = (cleanName || '').toLowerCase();
    const availableSupers = getSuperFolderOrder();

    const directMatch = availableSupers.find(s => s.toLowerCase() === lower);
    if (directMatch) return directMatch;

    if (lower === 'allgemein' || lower.startsWith('allgemein') || lower === 'sonstiges' || lower === 'uncategorized') {
        return 'Allgemein';
    }
    if (lower.includes('0.30.') || lower.includes('psych') || lower.includes('neurot') || lower.includes('ethik') || lower.includes('recht') || lower.includes('legal') || lower.includes('forensik') || lower.includes('sozial') || lower.includes('sucht') || lower.includes('affektiv') || lower.includes('schizophren')) {
        return availableSupers.includes('Psyche / Ethik / Recht') ? 'Psyche / Ethik / Recht' : 'Allgemein';
    }
    if (lower.includes('repro') || lower.includes('gyn') || lower.includes('geburt') || lower.includes('fertilit') || lower.includes('schwanger') || lower.includes('zyklus') || lower.includes('ovard')) {
        return availableSupers.includes('Reproduktion') ? 'Reproduktion' : 'Allgemein';
    }
    if (
        lower.includes('neuro') || lower.includes('nerv') || lower.includes('sinnes') ||
        lower.includes('auge') || lower.includes('ophthal') || lower.includes('hno') ||
        lower.includes('hals-nase') || lower.includes('ohr') || lower.includes('29.2') ||
        lower.includes('myelon') || lower.includes('hirn') || lower.includes('gehirn') ||
        lower.includes('spinal') || lower.includes('mening') || lower.includes('cns') ||
        lower.includes('zns') || lower.includes('cjk') || lower.includes('demenz')
    ) {
        return availableSupers.includes('Nervensystem und Sinnesorgane') ? 'Nervensystem und Sinnesorgane' : 'Allgemein';
    }
    return 'Allgemein';
}

function getSuperFolderForCategory(categoryName) {
    if (!categoryName) return 'Allgemein';
    const cleanName = categoryName.trim();
    const availableSupers = getSuperFolderOrder();

    const mapping = getFolderSuperMapping();
    if (mapping[cleanName] && availableSupers.includes(mapping[cleanName])) {
        return mapping[cleanName];
    }

    return getSuperFolderForCategoryHeuristic(cleanName);
}
window.getSuperFolderForCategory = getSuperFolderForCategory;

function resolveCaseFolderName(caseData) {
    if (!caseData) return 'Allgemein';

    const explicitFolder = (caseData.folder_name || '').trim();
    if (explicitFolder && explicitFolder.toLowerCase() !== 'allgemein') {
        return explicitFolder;
    }

    const rawField = (caseData.metadata?.medical_field || caseData.medical_field || '').trim();
    if (rawField) {
        if (rawField.includes('_')) {
            const parts = rawField.split('_');
            const cleanTitle = parts.slice(1).join('_').trim();
            if (cleanTitle.length > 2) return cleanTitle;
        }
        return rawField;
    }

    const topic = (caseData.case_overview?.topic || '').trim();
    if (topic && topic.length > 2) {
        return topic;
    }

    return 'Allgemein';
}

function autoAssignSuperFolder(folderName) {
    if (!folderName) return 'Allgemein';
    return getSuperFolderForCategory(folderName.trim());
}

function registerDynamicFolder(folderName, targetSuperFolder = null) {
    if (!folderName || folderName.toLowerCase() === 'allgemein') return;

    let order = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    if (!order.includes(folderName)) {
        order.push(folderName);
        localStorage.setItem('medcheck_folder_order', JSON.stringify(order));
    }

    const superTarget = targetSuperFolder || autoAssignSuperFolder(folderName);
    const mapping = getFolderSuperMapping();
    if (!mapping[folderName]) {
        mapping[folderName] = superTarget;
        saveFolderSuperMapping(mapping);
    }
}

// ==========================================================================
// 06. CLOUD FOLDER SYNC ENGINE & PERSISTENTE ORDNER-OVERRIDES (PRO USER!)
// ==========================================================================
const FOLDER_CONFIG_CLOUD_ID = '__MEDCHECK_FOLDER_CONFIG_V1__';
const FOLDER_SYNC_TIMESTAMP_KEY = 'medcheck_folder_sync_updated_at_v1';
const SOLITAIRE_DECK_CLOUD_PREFIX = '__SOL_DECK__';
let folderSyncDebounceTimer = null;

// Einmalige Migration alter Keys (ohne _v1) in die einheitlichen _v1-Keys
(function migrateLegacyFolderStorageKeys() {
    try {
        const legacyDeleted = JSON.parse(localStorage.getItem('medcheck_deleted_folders') || '[]');
        const currentDeleted = JSON.parse(localStorage.getItem(DELETED_FOLDERS_SET_KEY) || '[]');
        if (Array.isArray(legacyDeleted) && legacyDeleted.length > 0) {
            const merged = Array.from(new Set([...currentDeleted, ...legacyDeleted]));
            localStorage.setItem(DELETED_FOLDERS_SET_KEY, JSON.stringify(merged));
            localStorage.removeItem('medcheck_deleted_folders');
        }

        const legacyHidden = JSON.parse(localStorage.getItem('medcheck_hidden_cloud_cases') || '[]');
        const currentHidden = JSON.parse(localStorage.getItem(HIDDEN_CLOUD_CASES_KEY) || '[]');
        if (Array.isArray(legacyHidden) && legacyHidden.length > 0) {
            const mergedHidden = Array.from(new Set([...currentHidden, ...legacyHidden]));
            localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, JSON.stringify(mergedHidden));
            localStorage.removeItem('medcheck_hidden_cloud_cases');
        }
    } catch (e) {
        console.warn('[StorageMigration] Übersprungen:', e);
    }
})();

// Rohzugriff auf custom_cases mit In-Memory-Cache (überlebt iOS/iPadOS 5-MB-localStorage-Limit!)
function getRawCustomCases() {
    if (Array.isArray(window._medcheckCasesMemoryCache)) {
        return window._medcheckCasesMemoryCache
            .filter(c => c && !isSystemOrSolitaireCloudRow(c))
            .map(c => JSON.parse(JSON.stringify(c)));
    }
    const parsed = safeJsonParse(localStorage.getItem('custom_cases'), []);
    const clean = Array.isArray(parsed) ? parsed.filter(c => c && !isSystemOrSolitaireCloudRow(c)) : [];
    window._medcheckCasesMemoryCache = clean;
    return clean.map(c => JSON.parse(JSON.stringify(c)));
}
window.getRawCustomCases = getRawCustomCases;

function saveRawCustomCases(casesList) {
    const clean = Array.isArray(casesList) ? casesList.filter(c => c && !isSystemOrSolitaireCloudRow(c)) : [];
    // Immer zuerst im RAM sichern -> kein Datenverlust auf iPad/iPhone bei >5 MB!
    window._medcheckCasesMemoryCache = clean.map(c => JSON.parse(JSON.stringify(c)));
    try {
        localStorage.setItem('custom_cases', JSON.stringify(clean));
    } catch (e) {
        if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
            console.warn('[Storage] localStorage-Limit (5 MB) erreicht – alle Fälle laufen sicher im RAM weiter und werden aus Supabase geladen.');
        } else {
            console.error('[Storage] Fehler beim Speichern von custom_cases:', e);
        }
    }
}

// WICHTIG: Jeder User bekommt seine EIGENE Ordner-Konfigurations-ID!
function getUserFolderConfigCloudId(userId) {
    const uid = userId || window.currentSessionUser?.id;
    return uid ? `${FOLDER_CONFIG_CLOUD_ID}_${uid}` : FOLDER_CONFIG_CLOUD_ID;
}
function isCreatorUser(user = window.currentSessionUser) {
    if (window.currentUserRole === 'creator') return true;
    return !!(user && user.email && user.email.toLowerCase() === CREATOR_EMAIL.toLowerCase());
}

function getLocalFolderSyncTimestamp() {
    return parseInt(localStorage.getItem(FOLDER_SYNC_TIMESTAMP_KEY) || '0', 10);
}

function setLocalFolderSyncTimestamp(ts = Date.now()) {
    localStorage.setItem(FOLDER_SYNC_TIMESTAMP_KEY, String(ts));
    return ts;
}

function isSystemOrSolitaireCloudRow(caseIdOrObj) {
    if (!caseIdOrObj) return false;
    const cId = typeof caseIdOrObj === 'string' ? caseIdOrObj : (caseIdOrObj.case_id || caseIdOrObj.id || '');
    const field = typeof caseIdOrObj === 'object' ? (caseIdOrObj.medical_field || caseIdOrObj.folder_name || '') : '';
    return cId === FOLDER_CONFIG_CLOUD_ID ||
           cId.startsWith(FOLDER_CONFIG_CLOUD_ID) ||
           cId.startsWith(SOLITAIRE_DECK_CLOUD_PREFIX) ||
           field === '__SOLITAIRE_DECK__' ||
           field === '__SYSTEM__';
}

function getDeletedFoldersSet() {
    try {
        const arr = JSON.parse(localStorage.getItem(DELETED_FOLDERS_SET_KEY) || '[]');
        return new Set(Array.isArray(arr) ? arr : []);
    } catch (_e) {
        return new Set();
    }
}
window.getDeletedFoldersSet = getDeletedFoldersSet;

function markFolderAsDeleted(folderName) {
    if (!folderName) return;
    const clean = folderName.trim();
    if (!clean || clean.toLowerCase() === 'allgemein') return;
    try {
        const set = getDeletedFoldersSet();
        set.add(clean);
        localStorage.setItem(DELETED_FOLDERS_SET_KEY, JSON.stringify(Array.from(set)));
    } catch (e) {
        console.warn('Konnte Ordner nicht als gelöscht markieren:', e);
    }
}

function unmarkFolderAsDeleted(folderName) {
    if (!folderName) return;
    const clean = folderName.trim();
    try {
        const set = getDeletedFoldersSet();
        if (set.has(clean)) {
            set.delete(clean);
            localStorage.setItem(DELETED_FOLDERS_SET_KEY, JSON.stringify(Array.from(set)));
        }
    } catch (e) {
        console.warn('Konnte gelöschten Ordner-Status nicht aufheben:', e);
    }
}

function getHiddenCloudCaseIds() {
    try {
        const arr = JSON.parse(localStorage.getItem(HIDDEN_CLOUD_CASES_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
    } catch (_e) {
        return [];
    }
}
window.getHiddenCloudCaseIds = getHiddenCloudCaseIds;

function addHiddenCloudCaseId(caseId) {
    if (!caseId) return;
    try {
        const list = getHiddenCloudCaseIds();
        if (!list.includes(caseId)) {
            list.push(caseId);
            localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, JSON.stringify(list));
        }
    } catch (e) {
        console.warn('Konnte versteckte Fall-ID nicht speichern:', e);
    }
}
window.addHiddenCloudCaseId = addHiddenCloudCaseId;

function removeHiddenCloudCaseId(caseId) {
    if (!caseId) return;
    try {
        const list = getHiddenCloudCaseIds();
        if (list.includes(caseId)) {
            localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, JSON.stringify(list.filter(id => id !== caseId)));
        }
    } catch (e) {
        console.warn('Konnte versteckte Fall-ID nicht entfernen:', e);
    }
}
window.removeHiddenCloudCaseId = removeHiddenCloudCaseId;

// Sofort-Hilfe: Stellt alle versehentlich ausgeblendeten Cloud-Fälle & gelöschten Ordner-Sperren wieder her
window.restoreAllHiddenCasesAndFolders = async function() {
    localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, '[]');
    localStorage.setItem(DELETED_FOLDERS_SET_KEY, '[]');
    await pushFolderConfigToSupabase(true);
    if (typeof loadCasesFromDatabase === 'function') {
        await loadCasesFromDatabase();
    } else if (typeof renderDashboardCases === 'function') {
        renderDashboardCases();
    }
    if (typeof showScorePopup === 'function') {
        showScorePopup('♻️ Alle ausgeblendeten Fälle wiederhergestellt!', 'positive');
    }
};

function exportLocalFolderConfigPayload(customTimestamp = null) {
    const ts = customTimestamp || Date.now();
    return {
        schema_version: 2,
        updatedAt: ts,
        superFolderOrder: getSuperFolderOrder(),
        folderSuperMapping: getFolderSuperMapping(),
        subFolderOrder: JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]'),
        dashboardFolderOrder: getDashboardFolderOrder(),
        caseFolderOverrides: getCaseFolderOverrides(),
        deletedFolders: Array.from(getDeletedFoldersSet()),
        hiddenCloudCases: getHiddenCloudCaseIds(),
        excludedSpecialtySupers: typeof getExcludedSpecialtySuperFolders === 'function'
            ? getExcludedSpecialtySuperFolders()
            : []
    };
}

function applyCloudFolderConfigIfNewer(cloudPayload, forceApply = false) {
    if (!cloudPayload || typeof cloudPayload !== 'object') return false;

    const cloudTs = parseInt(cloudPayload.updatedAt || '0', 10);
    const localTs = getLocalFolderSyncTimestamp();

    if (!forceApply && localTs > 0 && cloudTs <= localTs) {
        return false;
    }

    try {
        if (Array.isArray(cloudPayload.superFolderOrder) && cloudPayload.superFolderOrder.length > 0) {
            saveSuperFolderOrder(cloudPayload.superFolderOrder);
        }
        if (cloudPayload.folderSuperMapping && typeof cloudPayload.folderSuperMapping === 'object') {
            saveFolderSuperMapping(cloudPayload.folderSuperMapping);
        }
        if (Array.isArray(cloudPayload.subFolderOrder)) {
            localStorage.setItem('medcheck_folder_order', JSON.stringify(cloudPayload.subFolderOrder));
        }
        if (Array.isArray(cloudPayload.dashboardFolderOrder)) {
            saveDashboardFolderOrder(cloudPayload.dashboardFolderOrder);
        }
        if (cloudPayload.caseFolderOverrides && typeof cloudPayload.caseFolderOverrides === 'object') {
            saveCaseFolderOverrides(cloudPayload.caseFolderOverrides);
        }
        if (Array.isArray(cloudPayload.deletedFolders)) {
            localStorage.setItem(DELETED_FOLDERS_SET_KEY, JSON.stringify(cloudPayload.deletedFolders));
        }
        if (Array.isArray(cloudPayload.hiddenCloudCases)) {
            localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, JSON.stringify(cloudPayload.hiddenCloudCases));
        }
        if (Array.isArray(cloudPayload.excludedSpecialtySupers)) {
            localStorage.setItem(SPECIALTY_EXCLUDED_SUPERS_KEY, JSON.stringify(cloudPayload.excludedSpecialtySupers));
        }

        setLocalFolderSyncTimestamp(cloudTs || Date.now());
        initCustomSuperFoldersState();
        updateFolderSyncStatusBadge('synced');
        return true;
    } catch (err) {
        console.error('[FolderSync] Fehler beim Anwenden der Cloud-Ordnerstruktur:', err);
        return false;
    }
}

function updateFolderSyncStatusBadge(state = 'synced') {
    const btn = document.getElementById('folder-cloud-sync-btn');
    if (!btn) return;
    if (state === 'syncing') {
        btn.innerHTML = '<span class="sync-status-dot is-syncing"></span>';
        btn.title = 'Synchronisiere Ordnerstruktur...';
    } else if (state === 'error') {
        btn.innerHTML = '<span class="sync-status-dot is-offline"></span>';
        btn.title = 'Lokal gespeichert (Cloud-Login prüfen)';
    } else {
        btn.innerHTML = '<span class="sync-status-dot is-synced"></span>';
        btn.title = 'Ordner synchron – klicken zum Aktualisieren';
    }
}

// Speichert die Ordnerstruktur NUR für den jeweiligen User (fehlertolerant je Ziel)
async function pushFolderConfigToSupabase(immediate = false) {
    const ts = setLocalFolderSyncTimestamp(Date.now());
    const payload = exportLocalFolderConfigPayload(ts);
    updateFolderSyncStatusBadge('syncing');

    const executePush = async () => {
        const sb = getActiveSupabaseClient();
        if (!sb || !sb.auth) {
            updateFolderSyncStatusBadge('error');
            return;
        }
        try {
            const { data: { session } } = await sb.auth.getSession();
            const currentUser = session?.user;

            if (!currentUser) {
                updateFolderSyncStatusBadge('error');
                return;
            }

            let anySucceeded = false;

            // 1. Primär: user_profiles.folder_config (triggert KEIN Auth-USER_UPDATED-Loop!)
            const { error: profileErr } = await sb.from('user_profiles').upsert({
                id: currentUser.id,
                user_id: currentUser.id,
                email: currentUser.email?.toLowerCase(),
                folder_config: payload,
                updated_at: new Date().toISOString()
            }, { onConflict: 'id' });

            if (!profileErr) {
                anySucceeded = true;
            } else {
                console.warn('[FolderSync] user_profiles upsert fehlgeschlagen:', profileErr.message);
            }

            // 2. Backup in Auth-Metadaten NUR wenn user_profiles fehlgeschlagen ist (verhindert Sync-Sturm)
            if (!anySucceeded) {
                const { error: metaErr } = await sb.auth.updateUser({
                    data: { medcheck_folder_config_v1: payload }
                });
                if (!metaErr) {
                    anySucceeded = true;
                } else {
                    console.warn('[FolderSync] auth.updateUser fehlgeschlagen:', metaErr.message);
                }
            }

            updateFolderSyncStatusBadge(anySucceeded ? 'synced' : 'error');
        } catch (err) {
            console.warn('[FolderSync] Cloud-Push fehlgeschlagen:', err);
            updateFolderSyncStatusBadge('error');
        }
    };

    if (immediate) {
        if (folderSyncDebounceTimer) clearTimeout(folderSyncDebounceTimer);
        await executePush();
    } else {
        if (folderSyncDebounceTimer) clearTimeout(folderSyncDebounceTimer);
        folderSyncDebounceTimer = setTimeout(executePush, 350);
    }
}

window.forceSyncFoldersAcrossDevices = async function() {
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
    updateFolderSyncStatusBadge('syncing');
    await pushFolderConfigToSupabase(true);
    if (typeof loadCasesFromDatabase === 'function') {
        await loadCasesFromDatabase();
    }
    if (typeof showScorePopup === 'function') {
        showScorePopup('☁️ Ordnerstruktur synchronisiert!', 'positive');
    }
};

function getCaseFolderOverrides() {
    try {
        return JSON.parse(localStorage.getItem(CASE_FOLDER_OVERRIDES_KEY) || '{}');
    } catch (_e) {
        return {};
    }
}

function saveCaseFolderOverrides(map) {
    try {
        localStorage.setItem(CASE_FOLDER_OVERRIDES_KEY, JSON.stringify(map));
    } catch (_e) {}
}

function setCaseFolderOverride(caseId, folderName) {
    if (!caseId || !folderName || isSystemOrSolitaireCloudRow(caseId)) return;
    const map = getCaseFolderOverrides();
    map[caseId] = folderName.trim();
    saveCaseFolderOverrides(map);
}

function applyFolderOverridesToCase(caseObj) {
    if (!caseObj) return caseObj;
    const cId = caseObj.case_id || caseObj.id;
    if (isSystemOrSolitaireCloudRow(cId)) return caseObj;

    const overrides = getCaseFolderOverrides();
    const deletedFolders = getDeletedFoldersSet();

    let currentFolder = (caseObj.folder_name || caseObj.metadata?.medical_field || 'Allgemein').trim();

    if (cId && overrides[cId]) {
        currentFolder = overrides[cId];
    }

    // Gelöschte/umbenannte Alt-Ordner landen sicher in 'Allgemein' statt den Fall verschwinden zu lassen
    if (deletedFolders.has(currentFolder)) {
        currentFolder = 'Allgemein';
        if (cId) {
            overrides[cId] = 'Allgemein';
            saveCaseFolderOverrides(overrides);
        }
    }

    caseObj.folder_name = currentFolder;
    if (caseObj.metadata) {
        caseObj.metadata.medical_field = currentFolder;
    }
    return caseObj;
}

function getActiveSupabaseClient() {
    return window.supabaseClient || window.supabase || window.sb || window.supabase_client || null;
}
const getSupabaseInstance = getActiveSupabaseClient;
async function syncModifiedCasesToSupabase(casesList) {
    await pushFolderConfigToSupabase(false);

    if (!Array.isArray(casesList) || casesList.length === 0) return;
    const sb = getActiveSupabaseClient();
    if (!sb || !sb.auth) return;

    try {
        const { data: { session } } = await sb.auth.getSession();
        const currentUser = session?.user;
        if (!currentUser) return;

        const userIsCreator = isCreatorUser(currentUser);
        const nowIso = new Date().toISOString();

        for (const c of casesList) {
            const cId = c.case_id || c.id;
            if (!cId || cId === BUILTIN_DEMO_CASE.case_id || isSystemOrSolitaireCloudRow(cId)) continue;
            const folder = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
            const title = c.metadata?.title || c.title || cId;

            // 1. Creator-Update für veröffentlichte Fälle in public.cases
            if (userIsCreator && window.cloudCaseIds instanceof Set && window.cloudCaseIds.has(cId)) {
                const { error } = await sb.from('cases')
                    .update({
                        title,
                        medical_field: folder,
                        content: c,
                        updated_at: nowIso
                    })
                    .eq('case_id', cId);

                if (error) {
                    console.warn(`[Sync] Cloud-Update (cases) für ${cId} fehlgeschlagen:`, error.message);
                }
            }

            // 2. Privater Fall-Sync für jeden User in public.medical_cases
            if (window.privateCloudCaseIds instanceof Set && window.privateCloudCaseIds.has(cId)) {
                const { error } = await sb.from('medical_cases')
                    .update({
                        title,
                        medical_field: folder,
                        folder_name: folder,
                        case_data: c,
                        updated_at: nowIso
                    })
                    .eq('user_id', currentUser.id)
                    .eq('case_id', cId);

                if (error) {
                    console.warn(`[Sync] Privates Update (medical_cases) für ${cId} fehlgeschlagen:`, error.message);
                }
            }
        }
    } catch (err) {
        console.warn('[Sync] Hintergrund-Sync zu Supabase übersprungen:', err);
    }
}

// ==========================================================================
// EXPORTIERTER CASE-PERSISTENZ-HELPER (FÜR AUDIT-BILDER & IN-PLACE-UPDATES)
// ==========================================================================
window.isCurrentUserCreator = function() {
    return isCreatorUser(window.currentSessionUser);
};

window.persistCaseDataUpdate = async function(updatedCase) {
    if (!updatedCase || typeof updatedCase !== 'object') {
        return { localSaved: false, cloudSynced: false, cloudTarget: 'none', error: 'Ungültige Falldaten.' };
    }

    const cId = updatedCase.case_id || updatedCase.id;
    if (!cId || isSystemOrSolitaireCloudRow(cId)) {
        return { localSaved: false, cloudSynced: false, cloudTarget: 'none', error: 'Ungültige case_id.' };
    }

    if (typeof BUILTIN_DEMO_CASE !== 'undefined' && cId === BUILTIN_DEMO_CASE.case_id) {
        return {
            localSaved: false,
            cloudSynced: false,
            cloudTarget: 'demo',
            error: 'Der integrierte System-Demofall ist schreibgeschützt. Öffne einen eigenen oder Cloud-Fall.'
        };
    }

    const nowIso = new Date().toISOString();
    const cleanCase = JSON.parse(JSON.stringify(updatedCase));
    cleanCase.case_id = cId;
    cleanCase.updated_at = nowIso;

    // 1. Laufenden Player-State synchron halten
    if (activeCaseData && (activeCaseData.case_id === cId || activeCaseData.id === cId)) {
        activeCaseData = JSON.parse(JSON.stringify(cleanCase));
        window.activeCaseData = activeCaseData;
    }

    // 2. Sofort in RAM-Cache + localStorage schreiben (überlebt Schließen & Neuöffnen)
    const customCases = getRawCustomCases();
    const existingIdx = customCases.findIndex(c => (c.case_id || c.id) === cId);
    if (existingIdx !== -1) {
        customCases[existingIdx] = cleanCase;
    } else {
        customCases.push(cleanCase);
    }
    saveRawCustomCases(customCases);

    // 3. In Supabase synchronisieren (public.cases für alle Nutzer / medical_cases privat)
    const sb = getActiveSupabaseClient();
    if (!sb || !sb.auth) {
        return { localSaved: true, cloudSynced: false, cloudTarget: 'local', error: null };
    }

    try {
        const { data: { session } } = await sb.auth.getSession();
        const currentUser = session?.user;
        if (!currentUser) {
            return { localSaved: true, cloudSynced: false, cloudTarget: 'local', error: null };
        }

        const userIsCreator = isCreatorUser(currentUser);
        const folder = (cleanCase.folder_name || cleanCase.metadata?.medical_field || 'Allgemein').trim();
        const title = cleanCase.metadata?.title || cleanCase.title || cId;
        const isPublicCloud = !!(window.cloudCaseIds instanceof Set && window.cloudCaseIds.has(cId));
        const isPrivateCloud = !!(window.privateCloudCaseIds instanceof Set && window.privateCloudCaseIds.has(cId));

        let cloudSynced = false;
        let cloudTarget = 'local';
        const syncErrors = [];

        if (isPublicCloud && userIsCreator) {
            const { error } = await sb.from('cases')
                .update({
                    title,
                    medical_field: folder,
                    content: cleanCase,
                    updated_at: nowIso
                })
                .eq('case_id', cId);

            if (error) {
                syncErrors.push(`Public-Cloud: ${error.message}`);
            } else {
                cloudSynced = true;
                cloudTarget = 'public';
            }
        }

        if (isPrivateCloud) {
            const { error } = await sb.from('medical_cases')
                .update({
                    title,
                    medical_field: folder,
                    folder_name: folder,
                    case_data: cleanCase,
                    updated_at: nowIso
                })
                .eq('user_id', currentUser.id)
                .eq('case_id', cId);

            if (error) {
                syncErrors.push(`Privat-Cloud: ${error.message}`);
            } else {
                cloudSynced = true;
                if (cloudTarget === 'local') cloudTarget = 'private';
            }
        }

        return {
            localSaved: true,
            cloudSynced,
            cloudTarget,
            error: syncErrors.length > 0 ? syncErrors.join(' | ') : null
        };
    } catch (err) {
        return {
            localSaved: true,
            cloudSynced: false,
            cloudTarget: 'local',
            error: err?.message || String(err)
        };
    }
};

// ==========================================================================
// 07. FALL- & ORDNER-VERWALTUNG (CREATE, RENAME, DELETE, MOVE, STEP-ORDER)
// ==========================================================================
// ==========================================================================
// MEDCHECK SVG ICON REGISTRY & CUSTOM DIALOG ENGINE (MedUI)
// ==========================================================================
const MedIcons = {
    edit: `<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    move: `<svg viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    plus: `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    cloudOff: `<svg viewBox="0 0 24 24"><path d="M22.61 16.95A5 5 0 0 0 18 10h-1.26a8 8 0 0 0-7.05-6M5 5a8 8 0 0 0 4 15h9a5 5 0 0 0 1.7-.3"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    folder: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`
};

// --- SICHERE FALLBACKS FÜR GLOBALE HELFER (Verhindert Totalabstürze) ---
if (typeof window.escapeHtml !== 'function') {
    window.escapeHtml = function(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };
}

if (typeof window.getCustomCases !== 'function') {
    window.getCustomCases = function() {
        try {
            return JSON.parse(localStorage.getItem('custom_cases') || '[]');
        } catch (e) {
            return [];
        }
    };
}

const MedUI = {
    openDialog({ kicker = 'System', title = '', message = '', fields = [], confirmText = 'Bestätigen', cancelText = 'Abbrechen', danger = false }) {
        return new Promise((resolve) => {
            const existing = document.getElementById('mc-custom-dialog');
            if (existing) existing.remove();

            const backdrop = document.createElement('div');
            backdrop.id = 'mc-custom-dialog';
            backdrop.className = 'mc-dialog-backdrop';

            const fieldsHtml = fields.map(f => {
                if (f.type === 'select') {
                    const opts = (f.options || []).map(o =>
                        `<option value="${escapeHtml(o.value)}" ${o.value === f.defaultValue ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
                    ).join('');
                    return `
                        <div class="mc-dialog-field">
                            <label class="mc-dialog-label" for="mc-dlg-${f.id}">${escapeHtml(f.label)}</label>
                            <select id="mc-dlg-${f.id}" class="mc-dialog-select">${opts}</select>
                        </div>`;
                }
                return `
                    <div class="mc-dialog-field">
                        <label class="mc-dialog-label" for="mc-dlg-${f.id}">${escapeHtml(f.label)}</label>
                        <input type="text" id="mc-dlg-${f.id}" class="mc-dialog-input" value="${escapeHtml(f.defaultValue || '')}" placeholder="${escapeHtml(f.placeholder || '')}" autocomplete="off">
                    </div>`;
            }).join('');

            backdrop.innerHTML = `
                <div class="mc-dialog-card" role="dialog" aria-modal="true">
                    <div class="mc-dialog-kicker">${escapeHtml(kicker)}</div>
                    <div class="mc-dialog-title">${escapeHtml(title)}</div>
                    ${message ? `<div class="mc-dialog-message">${escapeHtml(message)}</div>` : ''}
                    ${fieldsHtml}
                    <div class="mc-dialog-actions">
                        ${cancelText ? `<button type="button" class="action-btn secondary btn-sm" id="mc-dlg-cancel">${escapeHtml(cancelText)}</button>` : ''}
                        <button type="button" class="action-btn btn-sm ${danger ? 'mc-dialog-btn-danger' : ''}" id="mc-dlg-confirm">${escapeHtml(confirmText)}</button>
                    </div>
                </div>
            `;

            document.body.appendChild(backdrop);

            const firstInput = backdrop.querySelector('input, select');
            if (firstInput) {
                setTimeout(() => {
                    firstInput.focus();
                    if (firstInput.select) firstInput.select();
                }, 20);
            } else {
                setTimeout(() => backdrop.querySelector('#mc-dlg-confirm')?.focus(), 20);
            }

            const close = (result) => {
                document.removeEventListener('keydown', onKey);
                backdrop.remove();
                resolve(result);
            };

            const submit = () => {
                if (fields.length === 0) return close(true);
                const values = {};
                fields.forEach(f => {
                    const el = backdrop.querySelector(`#mc-dlg-${f.id}`);
                    values[f.id] = el ? el.value.trim() : '';
                });
                close(values);
            };

            const onKey = (e) => {
                if (e.key === 'Escape') { e.preventDefault(); close(null); }
                if (e.key === 'Enter') { e.preventDefault(); submit(); }
            };

            document.addEventListener('keydown', onKey);
            backdrop.querySelector('#mc-dlg-cancel')?.addEventListener('click', () => close(null));
            backdrop.querySelector('#mc-dlg-confirm')?.addEventListener('click', submit);
            backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(null); });
        });
    }
};
window.MedUI = MedUI;


window.addHiddenCloudCaseId = addHiddenCloudCaseId;

function createCustomSuperFolder(folderName) {
    if (!folderName || !folderName.trim()) return;
    const cleanName = folderName.trim();
    unmarkFolderAsDeleted(cleanName);

    const order = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : ['Allgemein'];
    if (order.some(s => s.toLowerCase() === cleanName.toLowerCase())) {
        alert(`Der Überordner "${cleanName}" existiert bereits.`);
        return;
    }

    const allgIdx = order.indexOf('Allgemein');
    if (allgIdx !== -1) {
        order.splice(allgIdx, 0, cleanName);
    } else {
        order.push(cleanName);
    }
    if (typeof saveSuperFolderOrder === 'function') saveSuperFolderOrder(order);

    if (typeof superFolderStates !== 'undefined') superFolderStates[cleanName] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState[cleanName] = true;

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);

    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
}
window.createCustomSuperFolder = createCustomSuperFolder;

window.createNewSuperFolderModal = async function() {
    const res = await MedUI.openDialog({
        kicker: 'Ordner-Architektur',
        title: 'Neuen Überordner anlegen',
        message: 'Überordner bündeln deine Fachgebiete auf oberster Ebene.',
        fields: [
            { id: 'name', label: 'Name des Überordners', placeholder: 'z.B. Innere Medizin, Chirurgie, Staatsexamen Fokus...' }
        ],
        confirmText: 'Überordner erstellen'
    });
    if (!res || !res.name) return;
    createCustomSuperFolder(res.name);
};

function promptNewSuperFolder() {
    window.createNewSuperFolderModal();
}
window.promptNewSuperFolder = promptNewSuperFolder;

window.renameSuperFolder = function(oldTitle) {
    if (!oldTitle) return;
    if (oldTitle === 'Allgemein') {
        alert('Der Standard-Sammelordner "Allgemein" kann nicht umbenannt werden.');
        return;
    }

    const newTitleRaw = window.prompt(`Neuer Name für den Überordner "${oldTitle}":`, oldTitle);
    if (!newTitleRaw || !newTitleRaw.trim() || newTitleRaw.trim() === oldTitle) return;
    const newTitle = newTitleRaw.trim();

    const order = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : ['Allgemein'];
    if (order.some(s => s.toLowerCase() === newTitle.toLowerCase() && s !== oldTitle)) {
        alert(`Ein Überordner mit dem Namen "${newTitle}" existiert bereits.`);
        return;
    }

    const idx = order.indexOf(oldTitle);
    if (idx !== -1) {
        order[idx] = newTitle;
    } else {
        order.push(newTitle);
    }
    if (typeof saveSuperFolderOrder === 'function') saveSuperFolderOrder(order);

    if (typeof superFolderStates !== 'undefined') {
        superFolderStates[newTitle] = superFolderStates[oldTitle] !== undefined ? superFolderStates[oldTitle] : true;
        delete superFolderStates[oldTitle];
    }
    if (typeof bookshelfSuperFolderState !== 'undefined') {
        bookshelfSuperFolderState[newTitle] = bookshelfSuperFolderState[oldTitle] !== undefined ? bookshelfSuperFolderState[oldTitle] : true;
        delete bookshelfSuperFolderState[oldTitle];
    }

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    Object.keys(mapping).forEach(subFolder => {
        if (mapping[subFolder] === oldTitle) {
            mapping[subFolder] = newTitle;
        }
    });
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    if (typeof getExcludedSpecialtySuperFolders === 'function' && typeof saveExcludedSpecialtySuperFolders === 'function') {
        const excluded = getExcludedSpecialtySuperFolders();
        if (excluded.includes(oldTitle)) {
            saveExcludedSpecialtySuperFolders(excluded.map(s => (s === oldTitle ? newTitle : s)));
        }
    }

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
};

function removeCustomSuperFolder(superTitle) {
    if (!superTitle) return;
    if (superTitle === 'Allgemein') {
        alert('Der Basis-Überordner "Allgemein" wird als Fallback benötigt und kann nicht gelöscht werden.');
        return;
    }

    if (!window.confirm(`Möchtest du den Überordner "${superTitle}" wirklich entfernen?\n\nAlle darin liegenden Unterordner und Fälle bleiben erhalten und werden sicher in den Überordner "Allgemein" verschoben.`)) {
        return;
    }

    const order = (typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : []).filter(s => s !== superTitle);
    if (typeof saveSuperFolderOrder === 'function') saveSuperFolderOrder(order);

    if (typeof superFolderStates !== 'undefined') delete superFolderStates[superTitle];
    if (typeof bookshelfSuperFolderState !== 'undefined') delete bookshelfSuperFolderState[superTitle];

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    Object.keys(mapping).forEach(subFolder => {
        if (mapping[subFolder] === superTitle) {
            mapping[subFolder] = 'Allgemein';
        }
    });
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    if (typeof getExcludedSpecialtySuperFolders === 'function' && typeof saveExcludedSpecialtySuperFolders === 'function') {
        saveExcludedSpecialtySuperFolders(getExcludedSpecialtySuperFolders().filter(s => s !== superTitle));
    }

    if (typeof superFolderStates !== 'undefined') superFolderStates['Allgemein'] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState['Allgemein'] = true;

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
}
window.removeCustomSuperFolder = removeCustomSuperFolder;
window.deleteSuperFolder = removeCustomSuperFolder;

function reorderSuperFolders(draggedTitle, targetTitle) {
    if (!draggedTitle || !targetTitle || draggedTitle === targetTitle) return;
    const order = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : [];
    const fromIdx = order.indexOf(draggedTitle);
    const toIdx = order.indexOf(targetTitle);
    if (fromIdx === -1 || toIdx === -1) return;

    order.splice(fromIdx, 1);
    order.splice(toIdx, 0, draggedTitle);
    if (typeof saveSuperFolderOrder === 'function') saveSuperFolderOrder(order);

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
}
window.reorderSuperFolders = reorderSuperFolders;

window.stepSuperFolderOrder = function(superTitle, directionDelta) {
    const order = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : [];
    const idx = order.indexOf(superTitle);
    if (idx === -1) return;
    const newIdx = idx + directionDelta;
    if (newIdx < 0 || newIdx >= order.length) return;
    const targetTitle = order[newIdx];
    reorderSuperFolders(superTitle, targetTitle);
};

window.createSubfolderInSuperFolder = function(superTitle) {
    const targetSuper = superTitle || 'Allgemein';
    const subName = window.prompt(`Neuen Unterordner in "${targetSuper}" erstellen:\n\nName des Unterordners:`);
    if (!subName || !subName.trim()) return;
    const cleanSub = subName.trim();

    unmarkFolderAsDeleted(cleanSub);

    let order = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    if (!order.includes(cleanSub)) {
        order.push(cleanSub);
        localStorage.setItem('medcheck_folder_order', JSON.stringify(order));
    }

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    mapping[cleanSub] = targetSuper;
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    if (typeof superFolderStates !== 'undefined') superFolderStates[targetSuper] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState[targetSuper] = true;
    if (typeof bookshelfFolderState !== 'undefined') bookshelfFolderState[cleanSub] = true;
    if (typeof openFolders !== 'undefined') openFolders[cleanSub] = true;

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
};

function toggleBookshelfSuperGroup(superTitle) {
    if (typeof bookshelfSuperFolderState !== 'undefined') {
        bookshelfSuperFolderState[superTitle] = bookshelfSuperFolderState[superTitle] === false ? true : false;
    }
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
}
window.toggleBookshelfSuperGroup = toggleBookshelfSuperGroup;

window.renderBookshelfHeader = function() {
    return `
        <div class="bookshelf-header-row">
            <span class="bookshelf-title">Bücherregal & Ordner</span>
            <div style="display:flex; gap:4px; align-items:center;">
                <button type="button" class="bookshelf-add-btn" onclick="window.createNewSuperFolderModal()" title="Neuen Überordner erstellen" style="font-size:0.7rem; padding:2px 6px; width:auto;">+ Über</button>
                <button type="button" class="bookshelf-add-btn" onclick="window.promptCreateNewFolderWithSuper()" title="Neuen Unterordner erstellen">+</button>
            </div>
        </div>
    `;
};

function ensureBookshelfHeaderButtons() {
    const titleEl = document.querySelector('.bookshelf-title');
    if (titleEl && titleEl.dataset.fullscreenBound !== 'true') {
        titleEl.dataset.fullscreenBound = 'true';
        titleEl.classList.add('bookshelf-title-clickable');
        titleEl.title = 'Ordner-Manager im Vollbild öffnen';
        titleEl.innerHTML = `<span>Fächer</span> <span class="bookshelf-expand-icon">⤢</span>`;
        titleEl.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.openBookshelfFullscreenModal === 'function') window.openBookshelfFullscreenModal();
        });
    }

    const quickBtns = document.querySelector('.dashboard-quick-folder-btns');
    if (quickBtns && !document.getElementById('folder-cloud-sync-btn')) {
        const syncBtn = document.createElement('button');
        syncBtn.type = 'button';
        syncBtn.id = 'folder-cloud-sync-btn';
        syncBtn.className = 'ghost-tool-btn ghost-sync-dot-btn';
        syncBtn.title = 'Ordner synchron – klicken zum Aktualisieren';
        syncBtn.innerHTML = '<span class="sync-status-dot is-synced"></span>';
        syncBtn.onclick = () => {
            if (typeof window.forceSyncFoldersAcrossDevices === 'function') window.forceSyncFoldersAcrossDevices();
        };
        quickBtns.prepend(syncBtn);
    }
}

window.promptCreateNewFolderWithSuper = async function() {
    const availableSupers = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : ['Allgemein'];
    const res = await MedUI.openDialog({
        kicker: 'Ordner-Architektur',
        title: 'Neuen Unterordner erstellen',
        fields: [
            { id: 'name', label: 'Name des Unterordners', placeholder: 'z.B. Kardiologie, Vaskuläre Neurologie...' },
            {
                id: 'superFolder',
                type: 'select',
                label: 'Übergeordneter Bereich',
                defaultValue: availableSupers[0] || 'Allgemein',
                options: availableSupers.map(s => ({ value: s, label: s }))
            }
        ],
        confirmText: 'Ordner anlegen'
    });
    if (!res || !res.name) return;
    const fallbackSuper = typeof getSuperFolderForCategoryHeuristic === 'function'
        ? getSuperFolderForCategoryHeuristic(res.name)
        : 'Allgemein';
    createNewFolder(res.name, res.superFolder || fallbackSuper);
};

function createNewFolder(folderName, targetSuperFolder = null) {
    if (!folderName || !folderName.trim()) return;
    const cleanName = folderName.trim();
    unmarkFolderAsDeleted(cleanName);

    let order = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    if (!order.includes(cleanName)) {
        order.push(cleanName);
        localStorage.setItem('medcheck_folder_order', JSON.stringify(order));
    }

    const chosenSuper = targetSuperFolder || (typeof getSuperFolderForCategory === 'function' ? getSuperFolderForCategory(cleanName) : 'Allgemein');
    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    mapping[cleanName] = chosenSuper;
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    if (typeof superFolderStates !== 'undefined') superFolderStates[chosenSuper] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState[chosenSuper] = true;
    if (typeof bookshelfFolderState !== 'undefined') bookshelfFolderState[cleanName] = true;
    if (typeof openFolders !== 'undefined') openFolders[cleanName] = true;

    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
}
window.createNewFolder = createNewFolder;

window.moveFolderToSuperFolder = function(folderName, targetSuperFolder) {
    if (!folderName || !targetSuperFolder) return;
    const cleanFolder = folderName.trim();
    const cleanSuper = targetSuperFolder.trim();

    unmarkFolderAsDeleted(cleanFolder);

    const order = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : [];
    if (!order.includes(cleanSuper)) {
        order.push(cleanSuper);
        if (typeof saveSuperFolderOrder === 'function') saveSuperFolderOrder(order);
    }

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    mapping[cleanFolder] = cleanSuper;
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    let subOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    if (!subOrder.includes(cleanFolder)) {
        subOrder.push(cleanFolder);
        localStorage.setItem('medcheck_folder_order', JSON.stringify(subOrder));
    }

    if (typeof superFolderStates !== 'undefined') superFolderStates[cleanSuper] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState[cleanSuper] = true;

    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
};
window.assignFolderToSuperFolder = window.moveFolderToSuperFolder;

window.promptMoveFolderToSuperFolder = async function(folderName) {
    if (!folderName) return;
    const currentSuper = typeof getSuperFolderForCategory === 'function' ? getSuperFolderForCategory(folderName) : 'Allgemein';
    const availableSupers = typeof getSuperFolderOrder === 'function' ? getSuperFolderOrder() : ['Allgemein'];

    const res = await MedUI.openDialog({
        kicker: 'Struktur anpassen',
        title: `„${folderName}“ verschieben`,
        fields: [
            {
                id: 'targetSuper',
                type: 'select',
                label: 'Ziel-Überordner wählen',
                defaultValue: currentSuper,
                options: availableSupers.map(s => ({
                    value: s,
                    label: s === currentSuper ? `${s} (aktuell)` : s
                }))
            },
            {
                id: 'newSuper',
                label: 'Oder neuen Überordner anlegen (optional)',
                placeholder: 'Leer lassen für Auswahl oben...'
            }
        ],
        confirmText: 'Verschieben'
    });

    if (!res) return;
    if (res.newSuper) {
        createCustomSuperFolder(res.newSuper);
        window.moveFolderToSuperFolder(folderName, res.newSuper);
    } else if (res.targetSuper) {
        window.moveFolderToSuperFolder(folderName, res.targetSuper);
    }
};

window.promptRenameSubfolder = async function(oldName) {
    const res = await MedUI.openDialog({
        kicker: 'Ordner umbenennen',
        title: `„${oldName}“ umbenennen`,
        fields: [{ id: 'newName', label: 'Neuer Ordnername', defaultValue: oldName }],
        confirmText: 'Speichern'
    });
    if (res && res.newName && res.newName !== oldName) {
        window.renameFolder(oldName, res.newName);
    }
};

window.renameFolder = async function(oldName, newName) {
    if (!oldName || !newName || oldName === newName) return;
    const cleanOld = oldName.trim();
    const cleanNew = newName.trim();

    unmarkFolderAsDeleted(cleanNew);
    markFolderAsDeleted(cleanOld);

    let order = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    const idx = order.indexOf(cleanOld);
    if (idx !== -1) {
        order[idx] = cleanNew;
    } else {
        order.push(cleanNew);
    }
    order = Array.from(new Set(order));
    localStorage.setItem('medcheck_folder_order', JSON.stringify(order));

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    if (mapping[cleanOld]) {
        mapping[cleanNew] = mapping[cleanOld];
        delete mapping[cleanOld];
        if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);
    } else {
        mapping[cleanNew] = typeof getSuperFolderForCategory === 'function' ? getSuperFolderForCategory(cleanOld) : 'Allgemein';
        if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);
    }

    const overrides = typeof getCaseFolderOverrides === 'function' ? getCaseFolderOverrides() : {};
    Object.keys(overrides).forEach(cId => {
        if (overrides[cId] === cleanOld) overrides[cId] = cleanNew;
    });

    if (typeof BUILTIN_DEMO_CASE !== 'undefined') {
        const demoFolder = (overrides[BUILTIN_DEMO_CASE.case_id] || BUILTIN_DEMO_CASE.folder_name || BUILTIN_DEMO_CASE.metadata?.medical_field || '').trim();
        if (demoFolder === cleanOld) {
            overrides[BUILTIN_DEMO_CASE.case_id] = cleanNew;
        }
    }

    // WICHTIG: Rohdaten lesen, damit gefilterte Fälle nicht verloren gehen!
    let customCases = getRawCustomCases();
    let modifiedCases = [];
    customCases.forEach(c => {
        const cId = c.case_id || c.id;
        const cFolder = (overrides[cId] || c.folder_name || c.metadata?.medical_field || '').trim();
        if (cFolder === cleanOld) {
            c.folder_name = cleanNew;
            if (c.metadata) c.metadata.medical_field = cleanNew;
            if (cId) overrides[cId] = cleanNew;
            modifiedCases.push(c);
        }
    });

    if (typeof saveCaseFolderOverrides === 'function') saveCaseFolderOverrides(overrides);
    saveRawCustomCases(customCases);

    if (typeof openFolders !== 'undefined' && openFolders[cleanOld] !== undefined) {
        openFolders[cleanNew] = openFolders[cleanOld];
        delete openFolders[cleanOld];
    }
    if (typeof bookshelfFolderState !== 'undefined' && bookshelfFolderState[cleanOld] !== undefined) {
        bookshelfFolderState[cleanNew] = bookshelfFolderState[cleanOld];
        delete bookshelfFolderState[cleanOld];
    }

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();

    if (typeof syncModifiedCasesToSupabase === 'function') await syncModifiedCasesToSupabase(modifiedCases);
};

window.deleteFolder = async function(folderName, caseCount = 0) {
    if (!folderName) return;
    const clean = folderName.trim();

    if (clean.toLowerCase() === 'allgemein') {
        alert('Der Standardordner "Allgemein" kann nicht gelöscht werden.');
        return;
    }

    const res = await MedUI.openDialog({
        kicker: 'Ordner-Verwaltung',
        title: `Ordner „${clean}“ entfernen`,
        message: caseCount > 0
            ? `In „${clean}“ befinden sich ${caseCount} Fall/Fälle. Möchtest du den Ordner samt Fällen für dich entfernen oder die Fälle in „Allgemein“ behalten?`
            : `Möchtest du den leeren Ordner „${clean}“ wirklich löschen?`,
        fields: caseCount > 0 ? [
            {
                id: 'deleteMode',
                type: 'select',
                label: 'Umgang mit enthaltenen Fällen',
                defaultValue: 'move_general',
                options: [
                    { value: 'move_general', label: `Nur Ordner auflösen (${caseCount} Fälle nach „Allgemein“ verschieben – Sicher)` },
                    { value: 'delete_all', label: `Ordner inkl. aller ${caseCount} Fälle für mich ausblenden/entfernen` }
                ]
            }
        ] : [],
        confirmText: 'Ordner löschen',
        danger: true
    });

    if (!res) return;
    const deleteMode = (typeof res === 'object' && res.deleteMode) ? res.deleteMode : 'move_general';

    markFolderAsDeleted(clean);

    let order = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    order = order.filter(f => f !== clean);
    localStorage.setItem('medcheck_folder_order', JSON.stringify(order));

    let dashOrder = typeof getDashboardFolderOrder === 'function' ? getDashboardFolderOrder().filter(f => f !== clean) : [];
    if (typeof saveDashboardFolderOrder === 'function') saveDashboardFolderOrder(dashOrder);

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    delete mapping[clean];
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    const overrides = typeof getCaseFolderOverrides === 'function' ? getCaseFolderOverrides() : {};
    let customCases = getRawCustomCases();
    let modifiedCases = [];

    const demoCurrentFolder = typeof BUILTIN_DEMO_CASE !== 'undefined'
        ? (overrides[BUILTIN_DEMO_CASE.case_id] || BUILTIN_DEMO_CASE.folder_name || BUILTIN_DEMO_CASE.metadata?.medical_field || '').trim()
        : '';

    if (deleteMode === 'delete_all') {
        if (typeof BUILTIN_DEMO_CASE !== 'undefined' && demoCurrentFolder === clean) {
            addHiddenCloudCaseId(BUILTIN_DEMO_CASE.case_id);
            delete overrides[BUILTIN_DEMO_CASE.case_id];
        }

        const keptCustomCases = [];
        customCases.forEach(c => {
            if (!c) return;
            const cId = c.case_id || c.id;
            const cFolder = (overrides[cId] || c.folder_name || c.metadata?.medical_field || '').trim();
            if (cFolder === clean) {
                if (cId) {
                    addHiddenCloudCaseId(cId);
                    delete overrides[cId];
                }
            } else {
                keptCustomCases.push(c);
            }
        });
        customCases = keptCustomCases;
    } else {
        Object.keys(overrides).forEach(cId => {
            if (overrides[cId] === clean) overrides[cId] = 'Allgemein';
        });

        if (typeof BUILTIN_DEMO_CASE !== 'undefined' && demoCurrentFolder === clean) {
            overrides[BUILTIN_DEMO_CASE.case_id] = 'Allgemein';
        }

        customCases.forEach(c => {
            if (!c) return;
            const cId = c.case_id || c.id;
            const cFolder = (overrides[cId] || c.folder_name || c.metadata?.medical_field || '').trim();
            if (cFolder === clean) {
                c.folder_name = 'Allgemein';
                if (c.metadata) c.metadata.medical_field = 'Allgemein';
                if (cId) overrides[cId] = 'Allgemein';
                modifiedCases.push(c);
            }
        });
        if (typeof openFolders !== 'undefined') openFolders['Allgemein'] = true;
    }

    if (typeof saveCaseFolderOverrides === 'function') saveCaseFolderOverrides(overrides);
    saveRawCustomCases(customCases);

    if (typeof openFolders !== 'undefined') delete openFolders[clean];
    if (typeof bookshelfFolderState !== 'undefined') delete bookshelfFolderState[clean];

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();

    if (typeof syncModifiedCasesToSupabase === 'function') await syncModifiedCasesToSupabase(modifiedCases);
};

window.moveCaseToFolder = async function(caseId, targetFolder) {
    if (!caseId || !targetFolder || isSystemOrSolitaireCloudRow(caseId)) return;
    const cleanFolder = targetFolder.trim();

    unmarkFolderAsDeleted(cleanFolder);
    removeHiddenCloudCaseId(caseId);
    if (typeof setCaseFolderOverride === 'function') setCaseFolderOverride(caseId, cleanFolder);

    let customCases = getRawCustomCases();
    let targetCase = customCases.find(c => (c.case_id || c.id) === caseId);

    if (!targetCase && typeof BUILTIN_DEMO_CASE !== 'undefined' && caseId === BUILTIN_DEMO_CASE.case_id) {
        targetCase = JSON.parse(JSON.stringify(BUILTIN_DEMO_CASE));
    }

    if (!targetCase) {
        const allRegistered = window.getRegisteredCases ? window.getRegisteredCases({ ignoreSpecialtyFilter: true }) : [];
        const found = allRegistered.find(c => (c.case_id || c.id) === caseId);
        if (found) {
            targetCase = JSON.parse(JSON.stringify(found));
        }
    }

    if (!targetCase) {
        console.warn('Fall nicht gefunden zum Verschieben:', caseId);
        return;
    }

    targetCase.folder_name = cleanFolder;
    if (targetCase.metadata) {
        targetCase.metadata.medical_field = cleanFolder;
    }

    if (typeof BUILTIN_DEMO_CASE === 'undefined' || caseId !== BUILTIN_DEMO_CASE.case_id) {
        customCases = customCases.filter(c => (c.case_id || c.id) !== caseId);
        customCases.push(targetCase);
        saveRawCustomCases(customCases);
    }

    if (typeof registerDynamicFolder === 'function') registerDynamicFolder(cleanFolder);
    if (typeof openFolders !== 'undefined') openFolders[cleanFolder] = true;

    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(14);

    if (typeof syncModifiedCasesToSupabase === 'function') await syncModifiedCasesToSupabase([targetCase]);
};

async function moveCaseToSuperFolder(caseId, targetSuperTitle) {
    if (!caseId || !targetSuperTitle) return;
    const allCases = window.getRegisteredCases
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getRawCustomCases()].filter(Boolean);
    const targetCase = allCases.find(c => (c.case_id || c.id) === caseId);
    if (!targetCase) return;

    const currentFolder = (targetCase.folder_name || targetCase.metadata?.medical_field || 'Allgemein').trim();

    let destinationSubfolder = currentFolder;
    if (currentFolder.toLowerCase() === 'allgemein') {
        destinationSubfolder = targetSuperTitle;
    }

    unmarkFolderAsDeleted(destinationSubfolder);

    const mapping = typeof getFolderSuperMapping === 'function' ? getFolderSuperMapping() : {};
    mapping[destinationSubfolder] = targetSuperTitle;
    if (typeof saveFolderSuperMapping === 'function') saveFolderSuperMapping(mapping);

    if (typeof superFolderStates !== 'undefined') superFolderStates[targetSuperTitle] = true;
    if (typeof bookshelfSuperFolderState !== 'undefined') bookshelfSuperFolderState[targetSuperTitle] = true;
    if (typeof openFolders !== 'undefined') openFolders[destinationSubfolder] = true;
    if (typeof bookshelfFolderState !== 'undefined') bookshelfFolderState[destinationSubfolder] = true;

    await window.moveCaseToFolder(caseId, destinationSubfolder);
}

window.deleteCaseById = async function(caseId) {
    if (!caseId) return;

    if (typeof BUILTIN_DEMO_CASE !== 'undefined' && caseId === BUILTIN_DEMO_CASE.case_id) {
        alert('Der integrierte System-Demofall kann nicht gelöscht werden.');
        return;
    }

    const allCases = window.getRegisteredCases
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getRawCustomCases()];

    const targetCase = allCases.find(c => (c.case_id || c.id) === caseId);
    const title = targetCase?.metadata?.title || targetCase?.title || caseId;
    const isPublicCloudCase = !!(window.cloudCaseIds && window.cloudCaseIds.has(caseId));
    const isPrivateCloudCase = !!(window.privateCloudCaseIds && window.privateCloudCaseIds.has(caseId));
    const isCurrentUserCreator = isCreatorUser();

    const confirmMsg = isPublicCloudCase
        ? `Möchtest du den Online-Fall „${title}“ für dich ausblenden?`
        : `Möchtest du deinen Fall „${title}“ (${caseId}) wirklich löschen?\n\nDein Lernfortschritt für diesen Fall wird dabei ebenfalls zurückgesetzt.`;

    if (!window.confirm(confirmMsg)) return;

    const sb = getActiveSupabaseClient();

    if (isPublicCloudCase && isCurrentUserCreator) {
        const alsoUnpublish = window.confirm(
            `Creator-Option: Dieser Fall ist in der Supabase-Cloud für alle veröffentlicht.\n\nSoll „${title}“ AUCH komplett aus der Online-Bibliothek für alle User gelöscht werden?\n(Klicke „Abbrechen“, um ihn nur für dich auszublenden.)`
        );
        if (alsoUnpublish && sb) {
            try {
                const { error } = await sb.from('cases').delete().eq('case_id', caseId);
                if (error) throw error;
                if (window.cloudCaseIds instanceof Set) window.cloudCaseIds.delete(caseId);
            } catch (err) {
                console.error('Fehler beim Löschen aus der Cloud:', err);
                alert(`Cloud-Löschung fehlgeschlagen: ${err.message}`);
            }
        } else {
            addHiddenCloudCaseId(caseId);
        }
    } else if (isPublicCloudCase) {
        addHiddenCloudCaseId(caseId);
    }

    // Eigenen privaten Cloud-Fall auch in medical_cases löschen (Sync über alle Geräte)
    if (isPrivateCloudCase && sb && window.currentSessionUser?.id) {
        try {
            const { error } = await sb
                .from('medical_cases')
                .delete()
                .eq('user_id', window.currentSessionUser.id)
                .eq('case_id', caseId);
            if (error) {
                console.warn('Privates Cloud-Löschen fehlgeschlagen:', error.message);
            } else if (window.privateCloudCaseIds instanceof Set) {
                window.privateCloudCaseIds.delete(caseId);
            }
        } catch (err) {
            console.warn('Fehler beim Löschen aus medical_cases:', err);
        }
    }

    const customCases = getRawCustomCases().filter(c => (c.case_id || c.id) !== caseId);
    saveRawCustomCases(customCases);

    if (typeof ProgressManager !== 'undefined' && ProgressManager && typeof ProgressManager.resetEntireCase === 'function') {
        ProgressManager.resetEntireCase(caseId);
    }

    if (typeof activeCaseData !== 'undefined' && activeCaseData && (activeCaseData.case_id === caseId || activeCaseData.id === caseId)) {
        activeCaseData = null;
        window.activeCaseData = null;
        const playerView = document.getElementById('player-view');
        if (playerView && playerView.style.display !== 'none') {
            if (typeof window.switchTab === 'function') window.switchTab('dashboard', document.querySelectorAll('.nav-item')[0]);
        }
    }

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(14);

    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();
    if (window.SpacedRepetitionEngine && typeof window.SpacedRepetitionEngine.renderDashboardWidget === 'function') {
        const currentFilter = document.getElementById('sr-folder-filter')?.value || 'ALL';
        window.SpacedRepetitionEngine.renderDashboardWidget('sr-dashboard-widget', currentFilter);
    }
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
};

// ==========================================================================
// 08. ALLGEMEINE UI-UTILS, NAVIGATION & SIDEBAR-RESIZER
// ==========================================================================
window.triggerHaptic = function(ms = 8) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate(ms); } catch (_e) {}
    }
};

window.closeAllMobileDrawers = function() {
    const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar') || document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) {
        sidebar.classList.remove('open');
        if ('inert' in sidebar) sidebar.inert = false;
        sidebar.removeAttribute('inert');
        sidebar.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.remove('bento-right-force-open', 'mc-drawer-open');
    if (overlay) overlay.classList.remove('active');
};

window.toggleSidebar = function(forceOpen) {
    const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar') || document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (!sidebar) return;

    // Desktop-Collapse-Sperre auf Mobile/Tablet zwingend aufheben (verhindert inert-Blockade)
    document.body.classList.remove('mc-left-sidebar-hidden', 'mc-sidebar-hidden');
    if ('inert' in sidebar) sidebar.inert = false;
    sidebar.removeAttribute('inert');
    sidebar.setAttribute('aria-hidden', 'false');

    // Falls auf Mobile das rechte Statistik-Panel offen war, dieses zuerst schließen
    if (document.body.classList.contains('bento-right-force-open') && forceOpen !== true) {
        window.closeAllMobileDrawers();
        window.triggerHaptic(6);
        return;
    }

    document.body.classList.remove('bento-right-force-open');

    const isNowOpen = typeof forceOpen === 'boolean'
        ? sidebar.classList.toggle('open', forceOpen)
        : sidebar.classList.toggle('open');

    document.body.classList.toggle('mc-drawer-open', isNowOpen);
    if (overlay) overlay.classList.toggle('active', isNowOpen);
    window.triggerHaptic(6);
};

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>'"]/g,
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}
// Alias für Lern-Depot Abwärtskompatibilität
const escapeDepotHtml = escapeHtml;

window.switchTab = function(tab, el) {
    window.triggerHaptic(6);

    if (tab !== 'player' && window.EmergencyManager && typeof window.EmergencyManager.exitSession === 'function') {
        window.EmergencyManager.exitSession();
    }

    if (tab === 'auth') {
        tab = 'settings';
    }

    document.querySelectorAll('.nav-item').forEach(e => e.classList.remove('active'));
    if (el) {
        el.classList.add('active');
    } else {
        document.querySelectorAll('.nav-item').forEach(item => {
            if (item.getAttribute('onclick')?.includes(`'${tab}'`) || item.getAttribute('data-view') === tab) {
                item.classList.add('active');
            }
        });
    }

    const allViews = [
        'dashboard-view',
        'player-view',
        'forge-view',
        'settings-view',
        'depot-view',
        'pharmacology-view',
        'mindmap-view',
        'duel-view',
       'solitaire-view',
       'friends-view'

    ];

    allViews.forEach(viewId => {
        const element = document.getElementById(viewId);
        if (element) {
            element.style.display = 'none';
            element.classList.add('hidden');
        }
    });

    if (typeof window.closeAllMobileDrawers === 'function') {
        window.closeAllMobileDrawers();
    } else {
        const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar') || document.querySelector('.sidebar') || document.querySelector('aside');
        const overlay = document.querySelector('.sidebar-overlay');
        if (sidebar) sidebar.classList.remove('open');
        document.body.classList.remove('bento-right-force-open', 'mc-drawer-open');
        if (overlay) overlay.classList.remove('active');
    }

    const navPlayer = document.getElementById('nav-player');
    if (navPlayer) navPlayer.style.display = (tab === 'player') ? 'flex' : 'none';

    if (tab === 'mindmap') {
        window.isSpecialtyBlindMode = false;
        const mmView = document.getElementById('mindmap-view');
        if (mmView) {
            mmView.classList.remove('hidden');
            mmView.style.display = 'block';
        }
        if (window.MindmapModule && typeof window.MindmapModule.openView === 'function') {
            window.MindmapModule.openView();
        }
        return;
    }

    if (tab === 'duel') {
        window.isSpecialtyBlindMode = false;
        const duelView = document.getElementById('duel-view');
        if (duelView) {
            duelView.classList.remove('hidden');
            duelView.style.display = 'block';
        }
        if (window.DuelModule && typeof window.DuelModule.openView === 'function') {
            window.DuelModule.openView();
        }
        return;
    }

   if (tab === 'solitaire') {
        window.isSpecialtyBlindMode = false;
        const solView = document.getElementById('solitaire-view');
        if (solView) {
            solView.classList.remove('hidden');
            solView.style.display = 'block';
        }
        // Solitaire-Decks in der Cloud direkt an das Solitaire-Modul weiterleiten
        if (window.SolitaireModule && typeof window.SolitaireModule.syncDecksFromCloud === 'function') {
            window.SolitaireModule.syncDecksFromCloud();
        }
        return;
    }

    if (tab === 'friends') {
        window.isSpecialtyBlindMode = false;
        const friendsView = document.getElementById('friends-view');
        if (friendsView) {
            friendsView.classList.remove('hidden');
            friendsView.style.display = 'block';
        }
        if (window.FriendsModule && typeof window.FriendsModule.openView === 'function') {
            window.FriendsModule.openView();
        }
        return;
    }

    const targetViewMap = {
        'dashboard': 'dashboard-view',
        'player': 'player-view',
        'forge': 'forge-view',
        'settings': 'settings-view',
        'depot': 'depot-view',
        'pharmacology': 'pharmacology-view'
    };

    const activeViewId = targetViewMap[tab];
    if (activeViewId) {
        const targetElement = document.getElementById(activeViewId);
        if (targetElement) {
            targetElement.classList.remove('hidden');
            targetElement.style.display = 'block';
        }
    }

    if (tab === 'dashboard') {
        window.isSpecialtyBlindMode = false;
        if (typeof renderDashboardCases === 'function') renderDashboardCases();
        if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();
    } else if (tab === 'depot') {
        if (typeof renderDepotView === 'function') renderDepotView();
    } else if (tab === 'pharmacology') {
        window.isSpecialtyBlindMode = false;
        if (typeof PharmacologyModule !== 'undefined' && typeof PharmacologyModule.init === 'function') {
            PharmacologyModule.init('pharmacology-container');
        }
    }
};

window.switchPlayerMode = function(mode) {
    currentActiveChallenge = mode;
    window.triggerHaptic(6);

    document.querySelectorAll('.player-mode-pane').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.challenge-tab-btn').forEach(btn => btn.classList.remove('active'));

    const targetPane = document.getElementById('mode-container-' + mode);
    const targetTab = document.getElementById('tab-btn-' + mode);
    if (targetPane) targetPane.style.display = 'block';
    if (targetTab) targetTab.classList.add('active');

    if (mode === 'doctordle' && window.initDoctordle && activeCaseData) {
        window.initDoctordle(activeCaseData);
    }

    if (mode === 'flashcards' && typeof window.renderFlashcards === 'function') {
        window.renderFlashcards();
    }

    if (typeof window.refreshMobileHorizontalScrollContainers === 'function') {
        requestAnimationFrame(() => window.refreshMobileHorizontalScrollContainers());
    }
};
window.showTutorHint = function(taskKey) {
    if (!activeCaseData || !activeCaseData.extra_tasks) return;
    let hint = "Kein spezifischer Hinweis hinterlegt.";

    if (taskKey === 'clinical_cascades' && activeCaseData.extra_tasks.clinical_cascades) {
        hint = activeCaseData.extra_tasks.clinical_cascades[0]?.tutor_hint || activeCaseData.extra_tasks.clinical_cascades[0]?.hint || hint;
    } else if (activeCaseData.extra_tasks[taskKey]) {
        hint = activeCaseData.extra_tasks[taskKey].tutor_hint || activeCaseData.extra_tasks[taskKey].hint || hint;
    }

    const tutorText = document.getElementById('tutor-text');
    const tutorModal = document.getElementById('tutor-modal');
    if (tutorText) tutorText.innerText = hint;
    if (tutorModal) tutorModal.style.display = 'flex';
};

window.toggleSuperFolder = function(superFolderTitle) {
    superFolderStates[superFolderTitle] = superFolderStates[superFolderTitle] !== undefined ? !superFolderStates[superFolderTitle] : false;
    renderDashboardCases();
};

// Dynamisches Resizing der Sidebar
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 500;

function setSidebarWidth(widthPx) {
    if (window.innerWidth <= 1024) {
        document.documentElement.style.removeProperty('--sidebar-width');
        return;
    }
    const clamped = Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, widthPx));
    document.documentElement.style.setProperty('--sidebar-width', `${clamped}px`);
    localStorage.setItem(SIDEBAR_STORAGE_KEY, clamped.toString());
}

function stepSidebarWidth(deltaPx) {
    if (window.innerWidth <= 1024) return;
    const current = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-width')) || 260;
    setSidebarWidth(current + deltaPx);
}
window.stepSidebarWidth = stepSidebarWidth;

function initSidebarResizer() {
    const resizer = document.getElementById('sidebar-resizer');
    if (!resizer || resizer.dataset.bound === 'true') return;
    resizer.dataset.bound = 'true';

    const syncSidebarWidthForViewport = () => {
        if (window.innerWidth <= 1024) {
            document.documentElement.style.removeProperty('--sidebar-width');
        } else {
            const savedWidth = localStorage.getItem(SIDEBAR_STORAGE_KEY);
            if (savedWidth) setSidebarWidth(parseInt(savedWidth, 10));
        }
    };

    syncSidebarWidthForViewport();
    window.addEventListener('resize', syncSidebarWidthForViewport, { passive: true });
    window.addEventListener('orientationchange', syncSidebarWidthForViewport, { passive: true });

    let isResizing = false;

    resizer.addEventListener('mousedown', (e) => {
        if (window.innerWidth <= 1024 || e.target.tagName === 'BUTTON') return;
        isResizing = true;
        document.body.classList.add('is-resizing');
        e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        setSidebarWidth(e.clientX);
    });

    window.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            document.body.classList.remove('is-resizing');
        }
    });
}
// ==========================================================================
// 09. STATS, XP-SYSTEM & SKILL-TRACKING
// ==========================================================================
function initUserData() {
    if (!localStorage.getItem('user_xp')) localStorage.setItem('user_xp', '0');
    const rawSkills = safeJsonParse(localStorage.getItem('user_skills'), null);
    if (!rawSkills || rawSkills.Diagnostics !== undefined) {
        const cleaned = JSON.parse(JSON.stringify(defaultSkills));
        if (rawSkills) {
            cleaned["Triage"].hits += (rawSkills.Triage?.hits || 0);
            cleaned["Triage"].total += (rawSkills.Triage?.total || 0);
            cleaned["Diagnostik"].hits += (rawSkills.Diagnostik?.hits || 0) + (rawSkills.Diagnostics?.hits || 0);
            cleaned["Diagnostik"].total += (rawSkills.Diagnostik?.total || 0) + (rawSkills.Diagnostics?.total || 0);
            cleaned["Pharmakologie"].hits += (rawSkills.Pharmakologie?.hits || 0) + (rawSkills.Pharmacology?.hits || 0);
            cleaned["Pharmakologie"].total += (rawSkills.Pharmakologie?.total || 0) + (rawSkills.Pharmacology?.total || 0);
            cleaned["Pathophysiologie"].hits += (rawSkills.Pathophysiologie?.hits || 0) + (rawSkills.Pathophysiology?.hits || 0);
            cleaned["Pathophysiologie"].total += (rawSkills.Pathophysiologie?.total || 0) + (rawSkills.Pathophysiology?.total || 0);
        }
        localStorage.setItem('user_skills', JSON.stringify(cleaned));
    }

    try {
        const customCases = getRawCustomCases();
        if (window.MedicalDictionary && typeof window.MedicalDictionary.registerAllCases === 'function') {
            window.MedicalDictionary.registerAllCases([BUILTIN_DEMO_CASE, ...customCases]);
        }
    } catch (_dictErr) {}

    updateStatsUI();
}

function updateStatsUI() {
    const xp = parseInt(localStorage.getItem('user_xp') || '0');
    const statXp = document.getElementById('stat-xp');
    if (statXp) statXp.innerText = xp;

    let rank = xp >= 1500 ? 'Oberarzt' : (xp >= 800 ? 'Facharzt' : (xp >= 300 ? 'Assistenzarzt' : 'Famulus'));
    const statRank = document.getElementById('stat-rank');
    if (statRank) statRank.innerText = rank;
}

function applyXpDelta(delta, label) {
    let finalDelta = delta;
    let multSuffix = '';

    if (delta > 0 && window.Gamification) {
        window.Gamification.recordActivity('xp_earned');
        const mult = window.Gamification.getXpMultiplier();
        if (mult > 1.0) {
            finalDelta = Math.round(delta * mult);
            multSuffix = ` 🔥${mult}x`;
        }
    }

    let currentXp = Math.max(0, parseInt(localStorage.getItem('user_xp') || '0') + finalDelta);
    localStorage.setItem('user_xp', currentXp);
    updateStatsUI();
    if (window.Cloud) window.Cloud.scheduleProgressSync();

    const container = document.getElementById('hud-popup-container');
    if (!container) return;
    const popup = document.createElement('div');
    popup.className = `score-popup ${finalDelta >= 0 ? 'positive' : 'negative'}`;
    popup.innerText = `${finalDelta >= 0 ? '+' : ''}${finalDelta} XP (${label}${multSuffix})`;
    container.appendChild(popup);
    setTimeout(() => popup.remove(), 1500);
}

function trackSkill(skillTag, isHit) {
    const skills = safeJsonParse(localStorage.getItem('user_skills'), JSON.parse(JSON.stringify(defaultSkills)));
    const map = {
        "Diagnostics": "Diagnostik",
        "Diagnostik": "Diagnostik",
        "Pharmacology": "Pharmakologie",
        "Pharmakologie": "Pharmakologie",
        "Pathophysiology": "Pathophysiologie",
        "Pathophysiologie": "Pathophysiologie",
        "Triage": "Triage"
    };
    const tag = map[skillTag] || "Diagnostik";
    if (!skills[tag]) skills[tag] = { hits: 0, total: 0 };
    skills[tag].total += 1;
    if (isHit) skills[tag].hits += 1;
    localStorage.setItem('user_skills', JSON.stringify(skills));
    renderSkillsSidebar();
    if (window.Cloud) window.Cloud.scheduleProgressSync();
}

// ==========================================================================
// ERSATZ FÜR renderSkillsSidebar() (Zeigt jetzt deine Fachgebiets-Ordner!)
// ==========================================================================
let bentoFolderProgressScope = localStorage.getItem('medcheck_folder_prog_scope') || 'subfolders'; // 'subfolders' | 'superfolders'

window.setBentoFolderProgressScope = function(scope) {
    bentoFolderProgressScope = (scope === 'superfolders') ? 'superfolders' : 'subfolders';
    localStorage.setItem('medcheck_folder_prog_scope', bentoFolderProgressScope);
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
    renderSkillsSidebar();
};

window.jumpToBentoFolder = function(folderName, isSuperFolder = false) {
    if (!folderName) return;
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    if (typeof window.closeAllMobileDrawers === 'function') window.closeAllMobileDrawers();

    // Falls wir gerade nicht auf dem Dashboard sind, erst zum Dashboard wechseln
    const dashView = document.getElementById('dashboard-view');
    if (dashView && dashView.style.display === 'none') {
        window.switchTab('dashboard', document.getElementById('nav-dashboard'));
    }

    if (isSuperFolder) {
        superFolderStates[folderName] = true;
        renderDashboardCases();
        setTimeout(() => {
            const safeSuper = encodeURIComponent(folderName);
            const el = document.querySelector(`.super-folder[data-super-title="${safeSuper}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
    } else {
        const parentSuper = getSuperFolderForCategory(folderName);
        superFolderStates[parentSuper] = true;
        openFolders[folderName] = true;
        renderDashboardCases();
        setTimeout(() => {
            const safeCat = encodeURIComponent(folderName);
            const el = document.querySelector(`.category-folder[data-category="${safeCat}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
    }
};

// Hilfsfunktion: Trennt Vorlesungscodes wie "29.2.10_Erkrankungen..." in Code + lesbaren Namen
function formatClinicalFolderLabel(rawName) {
    const clean = String(rawName || '').trim();
    const match = clean.match(/^(\d+(?:\.\d+)+)[\s_-]+(.+)$/);
    if (match) {
        return { code: match[1], title: match[2].trim() };
    }
    return { code: null, title: clean };
}

function renderSkillsSidebar() {
    const container = document.getElementById('skills-sidebar-container');
    if (!container) return;

    const allCases = typeof window.getRegisteredCases === 'function'
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getCustomCases({ ignoreSpecialtyFilter: true })];
    const solvedIds = safeJsonParse(localStorage.getItem('solved_cases'), []);

    const statsMap = {};

    if (bentoFolderProgressScope === 'superfolders') {
        getSuperFolderOrder().forEach(sName => {
            statsMap[sName] = { total: 0, solved: 0, active: 0, isSuper: true };
        });
        allCases.forEach(c => {
            const rawCat = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
            const superTitle = getSuperFolderForCategory(rawCat);
            if (!statsMap[superTitle]) statsMap[superTitle] = { total: 0, solved: 0, active: 0, isSuper: true };
            statsMap[superTitle].total += 1;

            const isSolved = solvedIds.includes(c.case_id);
            const inProgress = isCaseInProgress(c.case_id, isSolved);
            if (isSolved) statsMap[superTitle].solved += 1;
            else if (inProgress) statsMap[superTitle].active += 1;
        });
    } else {
        const savedOrder = safeJsonParse(localStorage.getItem('medcheck_folder_order'), []);
        savedOrder.forEach(fName => {
            if (fName && fName.trim()) {
                statsMap[fName.trim()] = { total: 0, solved: 0, active: 0, isSuper: false };
            }
        });

        allCases.forEach(c => {
            const folder = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
            if (!statsMap[folder]) statsMap[folder] = { total: 0, solved: 0, active: 0, isSuper: false };
            statsMap[folder].total += 1;

            const isSolved = solvedIds.includes(c.case_id);
            const inProgress = isCaseInProgress(c.case_id, isSolved);
            if (isSolved) statsMap[folder].solved += 1;
            else if (inProgress) statsMap[folder].active += 1;
        });
    }

    const entries = Object.entries(statsMap)
        .filter(([name, st]) => st.total > 0 || name !== 'Allgemein')
        .sort((a, b) => {
            const pctA = a[1].total > 0 ? a[1].solved / a[1].total : 0;
            const pctB = b[1].total > 0 ? b[1].solved / b[1].total : 0;
            if (pctB !== pctA) return pctB - pctA;
            return b[1].total - a[1].total;
        });

    const rowsHtml = entries.length === 0
        ? `<div style="font-size:0.75rem; color:var(--text-muted-token); text-align:center; padding:8px;">Keine Fächer</div>`
        : entries.map(([folderName, data]) => {
            const solvedPct = data.total > 0 ? Math.round((data.solved / data.total) * 100) : 0;
            const activePct = data.total > 0 ? Math.round((data.active / data.total) * 100) : 0;
            const isComplete = data.total > 0 && data.solved === data.total;
            const safeJsName = escapeJsAttr(folderName);
            const parsedLabel = formatClinicalFolderLabel(folderName);

            return `
                <div class="bento-folder-prog-item" onclick="window.jumpToBentoFolder('${safeJsName}', ${data.isSuper})" title="${escapeHtml(folderName)} · ${data.solved} von ${data.total} gelöst">
                    <div class="bento-folder-prog-top">
                        <span class="bento-folder-prog-name">${escapeHtml(parsedLabel.title)}</span>
                        <span class="bento-folder-prog-stats" style="color: ${isComplete ? 'var(--color-symptom, #10b981)' : 'var(--text-muted)'};">
                            ${solvedPct}%
                        </span>
                    </div>
                    <div class="bento-folder-prog-track">
                        <div class="bento-folder-prog-fill-solved" style="width: ${solvedPct}%; background: ${isComplete ? 'var(--color-symptom, #10b981)' : 'var(--pro-prog-fill, var(--primary-action))'};"></div>
                        ${activePct > 0 ? `<div class="bento-folder-prog-fill-active" style="width: ${activePct}%;"></div>` : ''}
                    </div>
                </div>
            `;
        }).join('');

    container.innerHTML = `
        <div class="bento-folder-prog-header">
            <span class="bento-folder-prog-title">Fortschritt</span>
            <div class="bento-scope-Switch">
                <button type="button" class="bento-scope-pill ${bentoFolderProgressScope === 'subfolders' ? 'active' : ''}" onclick="window.setBentoFolderProgressScope('subfolders')">Ordner</button>
                <button type="button" class="bento-scope-pill ${bentoFolderProgressScope === 'superfolders' ? 'active' : ''}" onclick="window.setBentoFolderProgressScope('superfolders')">Fächer</button>
            </div>
        </div>
        <div class="bento-folder-prog-list">
            ${rowsHtml}
        </div>
    `;
}

// ==========================================================================
// 10. DASHBOARD ECHTZEIT-SUCHE & DEEP-INDEXING ENGINE
// ==========================================================================
let dashboardSearchQuery = '';
let dashboardSearchStatusFilter = 'all'; // 'all' | 'open' | 'progress' | 'solved'
let isDashboardSearchOpen = false;

window.toggleDashboardSearch = function(forceOpen) {
    const panel = document.getElementById('dashboard-search-panel');
    const toggleBtn = document.getElementById('dashboard-search-toggle-btn');
    const input = document.getElementById('dashboard-case-search-input');
    if (!panel) return;

    isDashboardSearchOpen = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');

    if (isDashboardSearchOpen) {
        panel.classList.remove('hidden');
        if (toggleBtn) toggleBtn.classList.add('active');
        setTimeout(() => input?.focus(), 40);
    } else {
        panel.classList.add('hidden');
        if (toggleBtn) toggleBtn.classList.remove('active');
        if (dashboardSearchQuery !== '' || dashboardSearchStatusFilter !== 'all') {
            window.clearDashboardSearch(true);
        }
    }
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
};

window.handleDashboardSearchInput = function(val) {
    dashboardSearchQuery = (val || '').trim();
    const clearBtn = document.getElementById('dashboard-search-clear-btn');
    if (clearBtn) {
        clearBtn.classList.toggle('hidden', dashboardSearchQuery.length === 0 && dashboardSearchStatusFilter === 'all');
    }
    renderDashboardCases();
};

window.setDashboardSearchStatus = function(statusKey, btnEl) {
    dashboardSearchStatusFilter = statusKey || 'all';
    document.querySelectorAll('.search-status-pill').forEach(btn => btn.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    const clearBtn = document.getElementById('dashboard-search-clear-btn');
    if (clearBtn) {
        clearBtn.classList.toggle('hidden', dashboardSearchQuery.length === 0 && dashboardSearchStatusFilter === 'all');
    }
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
    renderDashboardCases();
};

window.clearDashboardSearch = function(keepClosed = false) {
    dashboardSearchQuery = '';
    dashboardSearchStatusFilter = 'all';

    const input = document.getElementById('dashboard-case-search-input');
    if (input) {
        input.value = '';
        if (!keepClosed && isDashboardSearchOpen) input.focus();
    }

    document.querySelectorAll('.search-status-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-status-filter') === 'all');
    });

    const clearBtn = document.getElementById('dashboard-search-clear-btn');
    if (clearBtn) clearBtn.classList.add('hidden');

    const statsEl = document.getElementById('dashboard-search-stats');
    if (statsEl) statsEl.textContent = '';

    renderDashboardCases();
};

function evaluateCaseSearchMatch(caseObj, queryLower, statusFilter, solvedList) {
    const isSolved = solvedList.includes(caseObj.case_id);
    const inProgress = isCaseInProgress(caseObj.case_id, isSolved);

    if (statusFilter === 'solved' && !isSolved) return { matches: false, reason: null };
    if (statusFilter === 'progress' && !inProgress) return { matches: false, reason: null };
    if (statusFilter === 'open' && (isSolved || inProgress)) return { matches: false, reason: null };

    if (!queryLower) return { matches: true, reason: null };

    const title = (caseObj.metadata?.title || caseObj.case_id || '');
    const primary = (caseObj.metadata?.primary_disease || '');
    const folder = (caseObj.folder_name || caseObj.metadata?.medical_field || '');
    const topic = (caseObj.case_overview?.topic || '');
    const summary = (caseObj.case_overview?.summary || '');

    if (title.toLowerCase().includes(queryLower)) return { matches: true, reason: 'Falltitel' };
    if (primary.toLowerCase().includes(queryLower)) return { matches: true, reason: `Leitdiagnose: ${primary}` };
    if (folder.toLowerCase().includes(queryLower)) return { matches: true, reason: `Ordner: ${folder}` };
    if (topic.toLowerCase().includes(queryLower)) return { matches: true, reason: `Thema: ${topic}` };

    const cornell = Array.isArray(caseObj.case_overview?.cornell_notes) ? caseObj.case_overview.cornell_notes : [];
    for (const row of cornell) {
        const hitCue = (row.cues || []).find(cue => String(cue).toLowerCase().includes(queryLower));
        if (hitCue) return { matches: true, reason: `Cornell-Cue: „${hitCue}“` };
        const cleanNotes = String(row.notes || '').replace(/<[^>]*>/g, ' ');
        if (cleanNotes.toLowerCase().includes(queryLower)) {
            return { matches: true, reason: 'Cornell-Notizen' };
        }
    }

    if (summary.toLowerCase().includes(queryLower)) return { matches: true, reason: 'Take-Home Summary' };

    const libEntries = Array.isArray(caseObj.extra_tasks?.library_entries) ? caseObj.extra_tasks.library_entries : [];
    const hitLib = libEntries.find(e => String(e).toLowerCase().includes(queryLower));
    if (hitLib) return { matches: true, reason: `DD: ${hitLib}` };

    return { matches: false, reason: null };
}

function highlightSearchTerm(text, query) {
    const safeText = escapeHtml(text || '');
    if (!query || query.length < 2) return safeText;
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    return safeText.replace(regex, '<mark class="mc-search-highlight">$1</mark>');
}

// ==========================================================================
// 11. DASHBOARD RENDERING & NOTABILITY-BOOKSHELF ENGINE
// ==========================================================================
function getDashboardFolderOrder() {
    try { return JSON.parse(localStorage.getItem(DASHBOARD_FOLDER_ORDER_KEY) || '[]'); } catch (_e) { return []; }
}

function saveDashboardFolderOrder(orderArray) {
    try { localStorage.setItem(DASHBOARD_FOLDER_ORDER_KEY, JSON.stringify(orderArray)); } catch (_e) {}
}

function reorderDashboardFolders(draggedCat, targetCat) {
    if (!draggedCat || !targetCat || draggedCat === targetCat) return;
    let order = getDashboardFolderOrder();
    const fromIdx = order.indexOf(draggedCat);
    const toIdx = order.indexOf(targetCat);
    if (fromIdx !== -1 && toIdx !== -1) {
        order.splice(fromIdx, 1);
        order.splice(toIdx, 0, draggedCat);
        saveDashboardFolderOrder(order);
    }

    let bsOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    if (!bsOrder.includes(draggedCat)) bsOrder.push(draggedCat);
    if (!bsOrder.includes(targetCat)) bsOrder.push(targetCat);
    const bsFrom = bsOrder.indexOf(draggedCat);
    const bsTo = bsOrder.indexOf(targetCat);
    if (bsFrom !== -1 && bsTo !== -1) {
        bsOrder.splice(bsFrom, 1);
        bsOrder.splice(bsTo, 0, draggedCat);
        localStorage.setItem('medcheck_folder_order', JSON.stringify(bsOrder));
    }

    renderDashboardCases();
    pushFolderConfigToSupabase();
}

function toggleFolder(category) {
    if (!category) return;
    openFolders[category] = !openFolders[category];

    const safeCat = encodeURIComponent(category);
    const folderEl = document.querySelector(`.category-folder[data-category="${safeCat}"]`);
    if (folderEl) {
        const body = folderEl.querySelector('.category-cases-body');
        const arrow = folderEl.querySelector('.category-arrow');
        const isNowOpen = !!openFolders[category];

        if (body) body.style.display = isNowOpen ? 'grid' : 'none';
        if (arrow) arrow.classList.toggle('expanded', isNowOpen);
    } else {
        renderDashboardCases();
    }
}
window.toggleFolder = toggleFolder;

function computeCaseTelemetry(caseObj, isSolved, savedState) {
    const tasks = caseObj.extra_tasks || {};
    const modules = [
        { key: 'audit', label: 'Audit', active: Array.isArray(caseObj.timeline) && caseObj.timeline.length > 0 },
        { key: 'synapses', label: 'Synapsen', active: !!(tasks.synapses_matrix?.diseases?.length) },
        { key: 'cascades', label: 'Kaskade', active: !!(tasks.clinical_cascades?.length) },
        { key: 'categorization', label: 'Taxonomie', active: !!(tasks.categorization?.items?.length) },
        { key: 'quiz', label: 'Exam', active: !!(tasks.master_quiz?.length) },
        { key: 'doctordle', label: 'Doctordle', active: !!(tasks.doctordle && (Array.isArray(tasks.doctordle) ? tasks.doctordle.length : tasks.doctordle.hints)) }
    ].filter(m => m.active);

    if (modules.length === 0) return { html: '', completedCount: 0, totalCount: 0 };

    let completedCount = 0;
    const segmentsHtml = modules.map(m => {
        let done = false;
        let partial = false;
        if (isSolved) {
            done = true;
        } else if (savedState) {
            if (m.key === 'audit') {
                const total = caseObj.timeline?.length || 0;
                const cleared = savedState.audit?.clearedStepsCount || 0;
                done = total > 0 && cleared >= total;
                partial = cleared > 0 && !done;
            } else if (m.key === 'synapses') {
                const total = tasks.synapses_matrix?.diseases?.length || 0;
                const solved = savedState.synapses?.solvedCount || 0;
                done = total > 0 && solved >= total;
                partial = solved > 0 && !done;
            } else if (m.key === 'cascades') {
                const total = tasks.clinical_cascades?.length || 0;
                const solved = savedState.cascades?.solvedCount || 0;
                done = total > 0 && solved >= total;
                partial = solved > 0 && !done;
            } else if (m.key === 'categorization') {
                done = !!savedState.categorization?.solved;
            } else if (m.key === 'quiz') {
                done = !!savedState.quiz?.solved;
                partial = !done && savedState.quiz?.answers && Object.keys(savedState.quiz.answers).length > 0;
            } else if (m.key === 'doctordle') {
                done = !!savedState.doctordle?.solved;
                partial = !done && (savedState.doctordle?.solvedCount || 0) > 0;
            }
        }
        if (done) completedCount++;
        const stateClass = done ? 'is-done' : (partial ? 'is-active' : '');
        return `<span class="case-micro-seg ${stateClass}" title="${m.label}: ${done ? 'Gelöst' : (partial ? 'In Arbeit' : 'Offen')}"></span>`;
    }).join('');

    return {
        completedCount,
        totalCount: modules.length,
        html: `
            <div class="case-micro-progress-wrap">
                <div class="case-micro-segments" style="--seg-count: ${modules.length};">
                    ${segmentsHtml}
                </div>
            </div>`
    };
}

// ==========================================================================
// EXECUTIVE VISUAL META & 4-COLUMN LESELISTE HELPERS (V8.0)
// ==========================================================================
function getSuperFolderVisualMeta(superTitle) {
    const lower = String(superTitle || '').toLowerCase();
    if (lower.includes('nerv') || lower.includes('neuro') || lower.includes('sinnes')) {
        return {
            accent: 'neuro',
            iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-1.04Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-1.04Z"/></svg>`
        };
    }
    if (lower.includes('psych') || lower.includes('ethik') || lower.includes('recht') || lower.includes('forens')) {
        return {
            accent: 'psyche',
            iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>`
        };
    }
    if (lower.includes('repro') || lower.includes('gyn') || lower.includes('geburt')) {
        return {
            accent: 'repro',
            iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m17 6-2.5-2.5"/><path d="m14 8-1-1"/><path d="m7 18 2.5 2.5"/><path d="m3.5 14.5.5.5"/><path d="m20 9 .5.5"/><path d="m6.5 12.5 1 1"/><path d="m16.5 10.5 1 1"/><path d="m10 16 1.5 1.5"/></svg>`
        };
    }
    if (lower === 'allgemein' || lower.startsWith('allgemein')) {
        return {
            accent: 'general',
            iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/></svg>`
        };
    }
    return {
        accent: 'custom',
        iconSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`
    };
}
window.getSuperFolderVisualMeta = getSuperFolderVisualMeta;

function estimateCaseDurationMinutes(caseObj) {
    if (!caseObj) return 10;
    const steps = Array.isArray(caseObj.timeline) ? caseObj.timeline.length : 0;
    const quizCount = Array.isArray(caseObj.extra_tasks?.master_quiz) ? caseObj.extra_tasks.master_quiz.length : 0;
    const casCount = Array.isArray(caseObj.extra_tasks?.clinical_cascades) ? caseObj.extra_tasks.clinical_cascades.length : 0;
    const raw = Math.round(4 + steps * 0.9 + quizCount * 0.6 + casCount * 1.1);
    return Math.max(8, Math.min(25, raw));
}

function buildExecutiveLessonCardHtml(c, sr, solvedList) {
    const isSolved = sr ? !!sr.isSolved : (Array.isArray(solvedList) && solvedList.includes(c.case_id));
    const inProgress = sr ? !!sr.inProgress : isCaseInProgress(c.case_id, isSolved);
    const rawCategory = (c.folder_name || c.metadata?.medical_field || 'Klinik').trim();
    const parsedCat = formatClinicalFolderLabel(rawCategory);
    const safeCaseId = escapeJsAttr(c.case_id);
    const estMinutes = estimateCaseDurationMinutes(c);

    let frameClass = 'sr-frame-new';
    let badgeLabel = 'Mittelschwer';
    let badgeClass = 'exec-pill-diff-mid';
    let shouldResetForReview = false;

    const diffNum = Number(c.metadata?.difficulty || 3);
    if (diffNum >= 4) {
        badgeLabel = 'Fortgeschritten';
        badgeClass = 'exec-pill-diff-hard';
    } else if (diffNum <= 2) {
        badgeLabel = 'Grundlagen';
        badgeClass = 'exec-pill-diff-basic';
    }

    if (sr) {
        if (sr.triageState === 'critical') {
            frameClass = 'sr-frame-critical';
            badgeLabel = 'Kritisch';
            badgeClass = 'exec-pill-diff-hard';
        } else if (sr.isDue || sr.triageState === 'watch' || inProgress) {
            frameClass = 'sr-frame-watch';
            badgeLabel = sr.isDue ? 'Fällig' : 'In Arbeit';
            badgeClass = 'exec-pill-diff-mid';
        } else if (isSolved || sr.triageState === 'stable') {
            frameClass = 'sr-frame-stable';
            badgeLabel = 'Stabil';
            badgeClass = 'exec-pill-diff-done';
        }
        shouldResetForReview = isSolved && (sr.isDue || sr.triageState === 'critical');
    } else {
        if (isSolved) {
            frameClass = 'sr-frame-stable';
            badgeLabel = 'Gelöst';
            badgeClass = 'exec-pill-diff-done';
        } else if (inProgress) {
            frameClass = 'sr-frame-watch';
            badgeLabel = 'In Arbeit';
            badgeClass = 'exec-pill-diff-mid';
        }
    }

    const secondaryTag = sr && sr.topStruggleConcept
        ? sr.topStruggleConcept
        : (sr ? `Box ${sr.box}` : 'Klinischer Fall');

    return `
        <tr class="sr-lesson-row exec-lesson-card ${frameClass}"
            onclick="window.loadCaseById('${safeCaseId}', { resetForReview: ${shouldResetForReview} })"
            title="${escapeHtml((c.metadata?.title || c.case_id) + ' · ' + parsedCat.title)}">
            <td colspan="4">
                <div class="exec-lesson-head">
                    <div class="exec-lesson-title">${escapeHtml(c.metadata?.title || c.case_id)}</div>
                    <div class="exec-lesson-sub">${escapeHtml(parsedCat.title)}</div>
                </div>
                <div class="exec-lesson-footer">
                    <div class="exec-lesson-pills-row">
                        <span class="exec-pill ${badgeClass}">${escapeHtml(badgeLabel)}</span>
                        <span class="exec-pill exec-pill-muted">⏱ ${estMinutes} Min</span>
                        <span class="exec-pill exec-pill-muted">${escapeHtml(secondaryTag)}</span>
                    </div>
                </div>
            </td>
        </tr>
    `;
}

function renderDashboardCases() {
    initCustomSuperFoldersState();
    ensureBookshelfHeaderButtons();

    const solved = safeJsonParse(localStorage.getItem('solved_cases'), []);

    let wrapper = document.getElementById('super-folders-wrapper');
    if (!wrapper) {
        const topicGrid = document.getElementById('topic-grid');
        if (topicGrid) {
            wrapper = document.createElement('div');
            wrapper.id = 'super-folders-wrapper';
            wrapper.style.cssText = 'display: flex; flex-direction: column; gap: 12px; margin-top: 12px;';
            topicGrid.parentNode.replaceChild(wrapper, topicGrid);
        }
    }
    if (!wrapper) return;

    const allCases = window.getRegisteredCases({ ignoreSpecialtyFilter: true });

    const queryLower = dashboardSearchQuery.toLowerCase();
    const isFilteringActive = queryLower.length > 0 || dashboardSearchStatusFilter !== 'all';
    const caseMatchMap = {};
    let totalMatchedCasesCount = 0;

    const savedSubOrder = safeJsonParse(localStorage.getItem('medcheck_folder_order'), []);
    const grouped = {};
    savedSubOrder.forEach(folderName => {
        if (folderName && folderName.trim()) {
            grouped[folderName.trim()] = [];
        }
    });

    allCases.forEach(c => {
        const matchResult = evaluateCaseSearchMatch(c, queryLower, dashboardSearchStatusFilter, solved);
        if (!matchResult.matches) return;

        caseMatchMap[c.case_id] = matchResult.reason;
        totalMatchedCasesCount++;

        const cat = (c.folder_name || c.metadata?.medical_field || "Allgemein").trim();
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(c);
    });

    const statsEl = document.getElementById('dashboard-search-stats');
    if (statsEl) {
        statsEl.textContent = isFilteringActive ? `${totalMatchedCasesCount} Treffer` : '';
    }

    const orderedSuperTitles = getSuperFolderOrder();
    const superFolders = {};
    orderedSuperTitles.forEach(key => {
        superFolders[key] = [];
    });

    Object.keys(grouped).forEach(cat => {
        if (isFilteringActive && grouped[cat].length === 0 && (!queryLower || !cat.toLowerCase().includes(queryLower))) {
            return;
        }
        const targetSuper = getSuperFolderForCategory(cat);
        if (!superFolders[targetSuper]) superFolders[targetSuper] = [];
        superFolders[targetSuper].push(cat);
    });

    const isCurrentUserCreator = isCreatorUser();

    let superFoldersHtml = '';
    const subFolderOrderList = safeJsonParse(localStorage.getItem('medcheck_folder_order'), []);
    let renderedSuperCount = 0;

    Object.entries(superFolders).forEach(([superTitle, categories], superIdx) => {
        if (isFilteringActive && categories.length === 0) return;
        renderedSuperCount++;

        const isOpen = isFilteringActive ? true : !!superFolderStates[superTitle];
        const arrowSymbol = isOpen ? '▼' : '▶';
        const isProtectedDefault = (superTitle === 'Allgemein');

        let totalCasesInSuper = 0;
        let solvedCasesInSuper = 0;
        categories.forEach(cName => {
            const list = grouped[cName] || [];
            totalCasesInSuper += list.length;
            solvedCasesInSuper += list.filter(c => solved.includes(c.case_id)).length;
        });

        let categoriesHtml = '';
        if (categories.length === 0) {
            categoriesHtml = `
                <div class="empty-superfolder-hint">
                    <span>Ordner leer</span>
                    <button type="button" class="ghost-tool-btn" onclick="event.stopPropagation(); window.createSubfolderInSuperFolder('${escapeJsAttr(superTitle)}')">+ Unterordner</button>
                </div>`;
        } else {
            categories.sort((a, b) => {
                const idxA = subFolderOrderList.indexOf(a);
                const idxB = subFolderOrderList.indexOf(b);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                if (idxA !== -1) return -1;
                if (idxB !== -1) return 1;
                return a.localeCompare(b);
            });

            categoriesHtml = categories.map((category, catIdx) => {
                const cases = grouped[category] || [];
                const solvedCount = cases.filter(c => solved.includes(c.case_id)).length;
                const isExpanded = isFilteringActive ? true : !!openFolders[category];

                const cardsHtml = cases.length === 0
                    ? `<div class="empty-subfolder-hint">Keine Fälle</div>`
                    : cases.map(c => {
                        const isSolved = solved.includes(c.case_id);
                        const savedState = ProgressManager.getCaseProgress(c.case_id);
                        const inProgress = isCaseInProgress(c.case_id, isSolved);
                        const isPublicCloudCase = !!(window.cloudCaseIds && window.cloudCaseIds.has(c.case_id));
                        const matchReason = caseMatchMap[c.case_id];
                        const telemetry = computeCaseTelemetry(c, isSolved, savedState);

                        const sr = window.SpacedRepetitionEngine && typeof window.SpacedRepetitionEngine.getCaseLeitnerTelemetry === 'function'
                            ? window.SpacedRepetitionEngine.getCaseLeitnerTelemetry(c, solved)
                            : null;
                        const srState = sr
                            ? sr.triageState
                            : (isSolved ? 'stable' : (inProgress ? 'watch' : 'new'));
                        const srFrameClass = `sr-frame-${srState}`;
                        const srTooltipLabel = srState === 'critical'
                            ? 'Kritisch'
                            : (srState === 'watch' ? 'Fällig / In Arbeit' : (srState === 'stable' ? 'Stabil' : 'Offen'));
                        const cardTooltip = `${c.metadata?.title || c.case_id} · ${srTooltipLabel}${sr ? ` (Box ${sr.box})` : ''} · ${telemetry.completedCount}/${telemetry.totalCount} Module`;

                        const deleteBtn = c.case_id === BUILTIN_DEMO_CASE.case_id
                            ? ''
                            : `<button type="button" class="delete-case-btn" aria-label="Fall löschen" title="Fall entfernen">${MedIcons.trash}</button>`;

                        const unpublishBtn = (isCurrentUserCreator && isPublicCloudCase)
                            ? `<button type="button" class="unpublish-case-btn" data-unpublish-id="${encodeURIComponent(c.case_id)}" title="Aus Online-Bibliothek entfernen">${MedIcons.cloudOff}</button>`
                            : '';

                        const matchBadgeHtml = (queryLower && matchReason && matchReason !== 'Falltitel')
                            ? `<div class="case-search-match-pill">${escapeHtml(matchReason)}</div>`
                            : '';

                        return `
                        <div class="case-card case-card-minimal ${srFrameClass} ${inProgress ? 'in-progress' : ''} ${isSolved ? 'is-solved-card' : ''}"
                             draggable="true"
                             data-case-id="${encodeURIComponent(c.case_id)}"
                             title="${escapeHtml(cardTooltip)}"
                             role="button"
                             tabindex="0">

                            <div class="case-card-actions case-card-hover-actions">
                                ${unpublishBtn}
                                ${deleteBtn}
                            </div>

                            <h3>${highlightSearchTerm(c.metadata?.title || c.case_id, dashboardSearchQuery)}</h3>
                            ${matchBadgeHtml}
                            ${telemetry.html}
                        </div>`;
                    }).join('');

                const escapedCatJs = escapeJsAttr(category);

                return `
                    <div class="category-folder" draggable="true" data-category="${encodeURIComponent(category)}" data-super="${encodeURIComponent(superTitle)}" id="dashboard-folder-${superIdx}-${catIdx}">
                        <div class="category-header">
                            <div class="category-title-wrap">
                                <span class="category-drag-handle" title="Ziehen zum Verschieben">⠿</span>
                                <span class="category-arrow ${isExpanded ? 'expanded' : ''}" id="arrow-${superIdx}-${catIdx}">▶</span>
                                <span class="category-name-text">${highlightSearchTerm(category, dashboardSearchQuery)}</span>
                            </div>
                            <div class="category-header-right">
                                <div class="folder-hover-tools">
                                    <button type="button" class="folder-action-btn move-btn" onclick="event.stopPropagation(); promptMoveFolderToSuperFolder('${escapedCatJs}')" title="In anderen Überordner verschieben">${MedIcons.move}</button>
                                    <button type="button" class="folder-action-btn edit-btn" onclick="event.stopPropagation(); window.promptRenameSubfolder('${escapedCatJs}')" title="Umbenennen">${MedIcons.edit}</button>
                                    <button type="button" class="folder-action-btn delete-folder-btn" onclick="event.stopPropagation(); deleteFolder('${escapedCatJs}', ${cases.length});" title="Löschen">${MedIcons.trash}</button>
                                </div>
                                <span class="category-badge">${solvedCount}/${cases.length}</span>
                            </div>
                        </div>
                        <div class="category-cases-body" id="folder-body-${superIdx}-${catIdx}" style="display:${isExpanded ? 'grid' : 'none'};">${cardsHtml}</div>
                    </div>`;
            }).join('');
        }

        const escapedSuperJs = escapeJsAttr(superTitle);
        const superEditControls = !isProtectedDefault
            ? `
                <button type="button" class="folder-action-btn" onclick="event.stopPropagation(); window.createSubfolderInSuperFolder('${escapedSuperJs}')" title="Neuer Unterordner">${MedIcons.plus}</button>
                <button type="button" class="folder-action-btn edit-btn" onclick="event.stopPropagation(); window.renameSuperFolder('${escapedSuperJs}')" title="Umbenennen">${MedIcons.edit}</button>
                <button type="button" class="folder-action-btn delete-folder-btn" onclick="event.stopPropagation(); window.removeCustomSuperFolder('${escapedSuperJs}')" title="Löschen">${MedIcons.trash}</button>
              `
            : `
                <button type="button" class="folder-action-btn" onclick="event.stopPropagation(); window.createSubfolderInSuperFolder('${escapedSuperJs}')" title="Neuer Unterordner">${MedIcons.plus}</button>
              `;

        const visualMeta = getSuperFolderVisualMeta(superTitle);
        const superSolvedPct = totalCasesInSuper > 0 ? Math.round((solvedCasesInSuper / totalCasesInSuper) * 100) : 0;

        superFoldersHtml += `
            <div class="super-folder" draggable="true" data-super-title="${encodeURIComponent(superTitle)}" data-super-accent="${visualMeta.accent}">
                <div class="super-folder-header" onclick="toggleSuperFolder('${escapedSuperJs}')">
                    <div class="super-folder-title">
                        <span class="super-drag-handle" title="Ziehen zum Umsortieren">⠿</span>
                        <span class="super-domain-badge-icon" aria-hidden="true">${visualMeta.iconSvg}</span>
                        <div class="super-folder-title-stack">
                            <span class="super-folder-name-main">${escapeHtml(superTitle)}</span>
                            <span class="super-folder-submeta">${solvedCasesInSuper} / ${totalCasesInSuper} gelöst · ${superSolvedPct}%</span>
                        </div>
                    </div>
                    <div class="super-folder-right">
                        <div class="folder-hover-tools">
                            ${superEditControls}
                        </div>
                        <div class="super-inline-prog-wrap">
                            <div class="super-inline-prog-track" aria-hidden="true">
                                <div class="super-inline-prog-fill" style="width: ${superSolvedPct}%;"></div>
                            </div>
                            <span class="super-count-pill">${totalCasesInSuper} ${totalCasesInSuper === 1 ? 'Fall' : 'Fälle'}</span>
                        </div>
                        <span class="super-chevron">${arrowSymbol}</span>
                    </div>
                </div>
                <div class="super-folder-body" style="display:${isOpen ? 'flex' : 'none'}; flex-direction:column; gap:10px;">
                    ${categoriesHtml}
                </div>
            </div>
        `;
    });

    if (isFilteringActive && renderedSuperCount === 0) {
        superFoldersHtml += `
            <div class="dashboard-search-empty-state">
                <div style="font-size: 1.5rem; margin-bottom: 6px;">🔍</div>
                <div style="font-weight: 700; color: var(--text-main); font-size: 0.92rem; margin-bottom: 4px;">
                    Keine passenden Fälle gefunden
                </div>
                <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">
                    Für „${escapeHtml(dashboardSearchQuery)}“ wurden keine Treffer gefunden.
                </div>
                <button type="button" class="action-btn secondary btn-sm" onclick="window.clearDashboardSearch()">
                    Filter zurücksetzen
                </button>
            </div>
        `;
    }

    wrapper.innerHTML = superFoldersHtml;

    // Drag & Drop für Überordner
    wrapper.querySelectorAll('.super-folder').forEach(superEl => {
        const sTitle = decodeURIComponent(superEl.dataset.superTitle);
        const superHeader = superEl.querySelector('.super-folder-header');

        if (superHeader) {
            superEl.addEventListener('dragstart', (e) => {
                if (e.target.closest('.category-folder') || e.target.closest('.case-card')) return;
                draggedSuperFolderTitle = sTitle;
                draggedItemState = { type: 'super-folder', name: sTitle };
                superEl.classList.add('folder-dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', sTitle);
                if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
            });

            superEl.addEventListener('dragend', () => {
                superEl.classList.remove('folder-dragging');
                draggedSuperFolderTitle = null;
                if (draggedItemState?.type === 'super-folder') draggedItemState = null;
                wrapper.querySelectorAll('.super-folder').forEach(f => f.classList.remove('super-folder-drag-over'));
            });
        }

        superEl.addEventListener('dragover', (e) => {
            const hasDragPayload = draggedDashboardFolder || draggedSuperFolderTitle || draggedItemState;
            if (!hasDragPayload) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            superEl.classList.add('super-folder-drag-over');
        });

        superEl.addEventListener('dragleave', (e) => {
            if (!superEl.contains(e.relatedTarget)) {
                superEl.classList.remove('super-folder-drag-over');
            }
        });

        superEl.addEventListener('drop', async (e) => {
            if (e.target.closest('.category-folder') && !draggedSuperFolderTitle && draggedItemState?.type !== 'super-folder') {
                superEl.classList.remove('super-folder-drag-over');
                return;
            }
            e.preventDefault();
            e.stopPropagation();
            superEl.classList.remove('super-folder-drag-over');

            if (draggedSuperFolderTitle || draggedItemState?.type === 'super-folder') {
                const sourceSuper = draggedSuperFolderTitle || draggedItemState.name;
                draggedSuperFolderTitle = null;
                draggedItemState = null;
                reorderSuperFolders(sourceSuper, sTitle);
                return;
            }

            if (draggedDashboardFolder) {
                const folderToMove = draggedDashboardFolder;
                draggedDashboardFolder = null;
                window.moveFolderToSuperFolder(folderToMove, sTitle);
                return;
            }

            if (draggedItemState) {
                if (draggedItemState.type === 'folder') {
                    const fName = draggedItemState.name;
                    draggedItemState = null;
                    window.moveFolderToSuperFolder(fName, sTitle);
                } else if (draggedItemState.type === 'case') {
                    const cId = draggedItemState.id;
                    draggedItemState = null;
                    await moveCaseToSuperFolder(cId, sTitle);
                }
            }
        });
    });

    // Klick- & Drag-Handler für Unterordner
    wrapper.querySelectorAll('.category-folder').forEach(folderEl => {
        const catName = decodeURIComponent(folderEl.dataset.category);
        const header = folderEl.querySelector('.category-header');
        if (header) {
            header.addEventListener('click', (e) => {
                if (e.target.closest('.category-drag-handle') || e.target.closest('.folder-action-btn')) return;
                toggleFolder(catName);
            });
        }

        folderEl.addEventListener('dragstart', (e) => {
            if (e.target.closest('.case-card')) return;
            e.stopPropagation();
            draggedDashboardFolder = catName;
            draggedItemState = { type: 'folder', name: catName };
            folderEl.classList.add('folder-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', catName);
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
        });

        folderEl.addEventListener('dragend', () => {
            folderEl.classList.remove('folder-dragging');
            draggedDashboardFolder = null;
            if (draggedItemState?.type === 'folder') draggedItemState = null;
            wrapper.querySelectorAll('.super-folder').forEach(f => f.classList.remove('super-folder-drag-over'));
            wrapper.querySelectorAll('.category-folder').forEach(f => f.classList.remove('drag-over-folder'));
        });

        folderEl.addEventListener('dragover', (e) => {
            if (draggedSuperFolderTitle || draggedItemState?.type === 'super-folder') return;
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';
            folderEl.classList.add('drag-over-folder');
        });

        folderEl.addEventListener('dragleave', (e) => {
            if (!folderEl.contains(e.relatedTarget)) {
                folderEl.classList.remove('drag-over-folder');
            }
        });

        folderEl.addEventListener('drop', async (e) => {
            if (draggedSuperFolderTitle || draggedItemState?.type === 'super-folder') return;
            e.preventDefault();
            e.stopPropagation();
            folderEl.classList.remove('drag-over-folder');

            const droppedCaseId = (draggedItemState?.type === 'case' && draggedItemState.id) || e.dataTransfer.getData('application/medcheck-case-id');
            if (droppedCaseId) {
                draggedItemState = null;
                openFolders[catName] = true;
                await window.moveCaseToFolder(droppedCaseId, catName);
                return;
            }

            const sourceFolder = draggedDashboardFolder || (draggedItemState?.type === 'folder' ? draggedItemState.name : null);
            if (sourceFolder && sourceFolder !== catName) {
                draggedDashboardFolder = null;
                draggedItemState = null;
                const targetSuper = getSuperFolderForCategory(catName);
                window.moveFolderToSuperFolder(sourceFolder, targetSuper);
                reorderDashboardFolders(sourceFolder, catName);
            }
        });
    });

    // Fall-Karten Handler
    wrapper.querySelectorAll('.case-card[data-case-id]').forEach(card => {
        const caseId = decodeURIComponent(card.dataset.caseId);

        card.addEventListener('click', () => window.loadCaseById(caseId));
        card.addEventListener('keydown', event => {
            if (event.target !== card) return;
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                window.loadCaseById(caseId);
            }
        });

        card.addEventListener('dragstart', (e) => {
            e.stopPropagation();
            draggedItemState = { type: 'case', id: caseId };
            e.dataTransfer.effectAllowed = 'copyMove';
            e.dataTransfer.setData('text/plain', caseId);
            e.dataTransfer.setData('application/medcheck-case-id', caseId);
            card.classList.add('case-card-dragging');
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        });

        card.addEventListener('dragend', () => {
            card.classList.remove('case-card-dragging');
            if (draggedItemState?.type === 'case') draggedItemState = null;
        });

        const deleteBtn = card.querySelector('.delete-case-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', event => {
                event.stopPropagation();
                window.deleteCaseById(caseId);
            });
        }

        const unpublishBtn = card.querySelector('.unpublish-case-btn');
        if (unpublishBtn) {
            unpublishBtn.addEventListener('click', async (event) => {
                event.stopPropagation();
                await unpublishCaseFromCloud(caseId);
            });
        }
    });

    try {
        renderBookshelf(allCases);
    } catch (bsErr) {
        console.error("Bookshelf Fehler:", bsErr);
    }
}

// Notability-Style Bookshelf mit dynamischer Einrückung
let activeDropIndicator = null;
let currentDropTargetInfo = null;

function removeDropIndicator() {
    if (activeDropIndicator) {
        activeDropIndicator.remove();
        activeDropIndicator = null;
    }
    currentDropTargetInfo = null;
}

function renderBookshelf(casesArray) {
    const bookshelfContainer = document.getElementById('bookshelf-container');
    if (!bookshelfContainer) return;

    ensureBookshelfHeaderButtons();
    bookshelfContainer.innerHTML = '';

    const solved = JSON.parse(localStorage.getItem('solved_cases') || '[]');
    let savedOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');

    const folders = {};
    savedOrder.forEach(name => { folders[name] = []; });

    casesArray.forEach(c => {
        const folder = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
        if (!folders[folder]) {
            folders[folder] = [];
            if (!savedOrder.includes(folder)) savedOrder.push(folder);
        }
        folders[folder].push(c);
    });

    localStorage.setItem('medcheck_folder_order', JSON.stringify(savedOrder));

    const orderedSuperTitles = getSuperFolderOrder();
    const superFolders = {};
    orderedSuperTitles.forEach(key => { superFolders[key] = []; });

    savedOrder.forEach(folderName => {
        const targetSuper = getSuperFolderForCategory(folderName);
        if (!superFolders[targetSuper]) {
            superFolders[targetSuper] = [];
        }
        superFolders[targetSuper].push(folderName);
    });

    Object.entries(superFolders).forEach(([superTitle, subfolderNames]) => {
        const isSuperOpen = !!bookshelfSuperFolderState[superTitle];
        const isProtectedDefault = (superTitle === 'Allgemein');

        let totalCasesInSuper = 0;
        let solvedCasesInSuper = 0;
        subfolderNames.forEach(fName => {
            const list = folders[fName] || [];
            totalCasesInSuper += list.length;
            solvedCasesInSuper += list.filter(c => solved.includes(c.case_id)).length;
        });

        const superDiv = document.createElement('div');
        superDiv.className = 'bookshelf-super-group';
        superDiv.dataset.folderName = superTitle;
        superDiv.dataset.isSuper = 'true';
        superDiv.draggable = true;

        const bsMeta = getSuperFolderVisualMeta(superTitle);
        const superHeader = document.createElement('div');
        superHeader.className = 'bookshelf-super-header';
        superHeader.innerHTML = `
            <div class="bookshelf-super-title-wrap" style="display:flex; align-items:center; gap:7px; overflow:hidden; flex:1; min-width:0;">
                <span class="bookshelf-super-arrow ${isSuperOpen ? 'open' : ''}">›</span>
                <span class="bookshelf-domain-icon accent-${bsMeta.accent}" aria-hidden="true">${bsMeta.iconSvg}</span>
                <span class="bookshelf-super-title" title="${escapeHtml(superTitle)}" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(superTitle)}</span>
            </div>
            <div class="bookshelf-row-right">
                <div class="bookshelf-hover-tools">
                    <button type="button" class="folder-action-btn add-sub-btn" title="Neuer Unterordner">${MedIcons.plus}</button>
                    ${!isProtectedDefault ? `
                        <button type="button" class="folder-action-btn edit-super-btn" title="Umbenennen">${MedIcons.edit}</button>
                        <button type="button" class="folder-action-btn delete-super-btn" title="Löschen">${MedIcons.trash}</button>
                    ` : ''}
                </div>
                <span class="bookshelf-super-badge" title="${solvedCasesInSuper} von ${totalCasesInSuper} gelöst">${totalCasesInSuper}</span>
            </div>
        `;

        superHeader.querySelector('.add-sub-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            window.createSubfolderInSuperFolder(superTitle);
        });
        superHeader.querySelector('.edit-super-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            window.renameSuperFolder(superTitle);
        });
        superHeader.querySelector('.delete-super-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            removeCustomSuperFolder(superTitle);
        });

        superHeader.addEventListener('click', (e) => {
            if (e.target.closest('.folder-action-btn') || e.target.closest('.super-drag-handle')) return;
            bookshelfSuperFolderState[superTitle] = !isSuperOpen;
            renderBookshelf(casesArray);
        });

        const superBody = document.createElement('div');
        superBody.className = `bookshelf-super-body ${isSuperOpen ? '' : 'collapsed'}`;

        subfolderNames.forEach(folderName => {
            const casesInFolder = folders[folderName] || [];
            const isOpen = !!bookshelfFolderState[folderName];
            const solvedCount = casesInFolder.filter(c => solved.includes(c.case_id)).length;

            const folderDiv = document.createElement('div');
            folderDiv.className = 'folder-group is-subfolder';
            folderDiv.dataset.folderName = folderName;
            folderDiv.dataset.parentSuper = superTitle;
            folderDiv.dataset.isSuper = 'false';
            folderDiv.draggable = true;

            const header = document.createElement('div');
            header.className = 'folder-header';
            header.innerHTML = `
                <div class="folder-header-left" style="display:flex; align-items:center; overflow:hidden; gap:6px; flex:1; min-width:0;">
                    <span class="folder-toggle-arrow ${isOpen ? 'open' : ''}">›</span>
                    <span class="folder-title-text" style="white-space:nowrap; text-overflow:ellipsis; overflow:hidden;" title="${escapeHtml(folderName)}">${escapeHtml(folderName)}</span>
                </div>
                <div class="bookshelf-row-right">
                    <div class="bookshelf-hover-tools">
                        <button type="button" class="folder-action-btn edit-btn" title="Umbenennen">${MedIcons.edit}</button>
                        <button type="button" class="folder-action-btn delete-folder-btn" title="Löschen">${MedIcons.trash}</button>
                    </div>
                    <span class="folder-badge-mini" title="${solvedCount} von ${casesInFolder.length} gelöst">${casesInFolder.length}</span>
                </div>
            `;

            header.querySelector('.edit-btn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                const newName = window.prompt("Neuer Name für den Ordner:", folderName);
                if (newName && newName.trim() && newName.trim() !== folderName) {
                    window.renameFolder(folderName, newName.trim());
                }
            });

            header.querySelector('.delete-folder-btn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                window.deleteFolder(folderName, casesInFolder.length);
            });

            header.addEventListener('click', (e) => {
                if (e.target.closest('.folder-action-btn') || e.target.closest('.folder-drag-handle')) return;
                bookshelfFolderState[folderName] = !isOpen;
                renderBookshelf(casesArray);
            });

            const list = document.createElement('ul');
            list.className = `folder-cases-list ${isOpen ? '' : 'collapsed'}`;
            casesInFolder.forEach(caseItem => {
                const li = document.createElement('li');
                const isSolved = solved.includes(caseItem.case_id);
                li.className = `folder-case-item ${isSolved ? 'case-solved' : ''}`;
                li.textContent = caseItem.metadata?.title || caseItem.case_id;
                li.dataset.caseId = caseItem.case_id;
                li.draggable = true;

                li.addEventListener('dragstart', (e) => {
                    e.stopPropagation();
                    draggedItemState = { type: 'case', id: caseItem.case_id };
                    e.dataTransfer.setData('text/plain', caseItem.case_id);
                    e.dataTransfer.setData('application/medcheck-case-id', caseItem.case_id);
                });
                li.addEventListener('click', () => window.loadCaseById(caseItem.case_id));
                list.appendChild(li);
            });

            folderDiv.appendChild(header);
            folderDiv.appendChild(list);
            superBody.appendChild(folderDiv);
        });

        superDiv.appendChild(superHeader);
        superDiv.appendChild(superBody);
        bookshelfContainer.appendChild(superDiv);
    });

    const draggableRows = bookshelfContainer.querySelectorAll('.bookshelf-super-group, .folder-group.is-subfolder');

    function clearRowGlows() {
        bookshelfContainer.querySelectorAll('.drop-target-active, .drop-target-sub-active').forEach(r => {
            r.classList.remove('drop-target-active');
            r.classList.remove('drop-target-sub-active');
        });
    }

    draggableRows.forEach(row => {
        row.addEventListener('dragstart', (e) => {
            if (e.target.closest('.folder-case-item')) return;
            e.stopPropagation();

            const name = row.dataset.folderName;
            const isSuper = row.dataset.isSuper === 'true';

            draggedItemState = {
                type: 'bookshelf-folder',
                name: name,
                isSuper: isSuper,
                parentSuper: row.dataset.parentSuper || null
            };

            row.classList.add('bookshelf-item-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', name);
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
        });

        row.addEventListener('dragend', () => {
            row.classList.remove('bookshelf-item-dragging');
            clearRowGlows();
            removeDropIndicator();
            draggedItemState = null;
        });

        row.addEventListener('dragover', (e) => {
            const isCaseDrag = draggedItemState?.type === 'case' || e.dataTransfer.types.includes('application/medcheck-case-id');
            if (isCaseDrag) {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'move';
                clearRowGlows();
                row.classList.add('drop-target-active');
                return;
            }

            if (!draggedItemState || draggedItemState.type !== 'bookshelf-folder') return;
            if (draggedItemState.name === row.dataset.folderName) return;

            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';

            const containerRect = bookshelfContainer.getBoundingClientRect();
            const mouseXRelative = e.clientX - containerRect.left;
            const makeSubfolder = mouseXRelative >= 38;

            clearRowGlows();
            if (makeSubfolder) {
                row.classList.add('drop-target-sub-active');
            } else {
                row.classList.add('drop-target-active');
            }

            if (!activeDropIndicator) {
                activeDropIndicator = document.createElement('div');
                activeDropIndicator.className = 'bookshelf-drop-indicator';
            }

            activeDropIndicator.className = `bookshelf-drop-indicator ${makeSubfolder ? 'as-sub' : 'as-super'}`;
            row.after(activeDropIndicator);

            currentDropTargetInfo = {
                targetName: row.dataset.folderName,
                targetIsSuper: row.dataset.isSuper === 'true',
                targetParentSuper: row.dataset.parentSuper || null,
                makeSubfolder: makeSubfolder
            };
        });

        row.addEventListener('dragleave', (e) => {
            if (!row.contains(e.relatedTarget)) {
                row.classList.remove('drop-target-active');
                row.classList.remove('drop-target-sub-active');
            }
        });

      row.addEventListener('drop', async (e) => {
    // KRITISCH: Ziel-Info ZUERST sichern, bevor removeDropIndicator() sie auf null setzt!
    const info = currentDropTargetInfo ? { ...currentDropTargetInfo } : null;
    const dragged = draggedItemState ? { ...draggedItemState } : null;

    clearRowGlows();
    removeDropIndicator();

    const droppedCaseId = (dragged?.type === 'case' && dragged.id)
        || e.dataTransfer.getData('application/medcheck-case-id')
        || e.dataTransfer.getData('text/plain');

    if (dragged?.type === 'case' || e.dataTransfer.types.includes('application/medcheck-case-id')) {
        e.preventDefault();
        e.stopPropagation();
        draggedItemState = null;

        const targetFolderName = row.dataset.folderName;
        const isSuper = row.dataset.isSuper === 'true';

        if (isSuper) {
            await moveCaseToSuperFolder(droppedCaseId, targetFolderName);
        } else {
            await window.moveCaseToFolder(droppedCaseId, targetFolderName);
        }
        return;
    }

    if (!dragged || dragged.type !== 'bookshelf-folder') return;
    e.preventDefault();
    e.stopPropagation();
    draggedItemState = null;

    if (!info || dragged.name === info.targetName) return;
    applyNotabilityFolderHierarchy(dragged, info);
});

});

    // Memory-Leak Fix: Container-Dragleave nur einmalig binden!
    if (bookshelfContainer.dataset.dragleaveBound !== 'true') {
        bookshelfContainer.dataset.dragleaveBound = 'true';
        bookshelfContainer.addEventListener('dragleave', (e) => {
            if (!bookshelfContainer.contains(e.relatedTarget)) {
                clearRowGlows();
                removeDropIndicator();
            }
        });
    }
}

function applyNotabilityFolderHierarchy(dragged, targetInfo) {
    const draggedName = dragged.name;
    let superOrder = getSuperFolderOrder();
    let subOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    let mapping = getFolderSuperMapping();

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);

    if (!targetInfo.makeSubfolder) {
        if (mapping[draggedName]) {
            delete mapping[draggedName];
            saveFolderSuperMapping(mapping);
        }

        if (!superOrder.includes(draggedName)) {
            const targetIdx = superOrder.indexOf(targetInfo.targetIsSuper ? targetInfo.targetName : targetInfo.targetParentSuper);
            if (targetIdx !== -1) {
                superOrder.splice(targetIdx + 1, 0, draggedName);
            } else {
                superOrder.push(draggedName);
            }
            saveSuperFolderOrder(superOrder);
        }

        bookshelfSuperFolderState[draggedName] = true;
        superFolderStates[draggedName] = true;
    } else {
        const destinationSuper = targetInfo.targetIsSuper ? targetInfo.targetName : targetInfo.targetParentSuper;
        if (!destinationSuper || destinationSuper === draggedName) return;

        if (superOrder.includes(draggedName) && draggedName !== 'Allgemein') {
            superOrder = superOrder.filter(s => s !== draggedName);
            saveSuperFolderOrder(superOrder);
            delete bookshelfSuperFolderState[draggedName];
            delete superFolderStates[draggedName];
        }

        if (!subOrder.includes(draggedName)) {
            subOrder.push(draggedName);
            localStorage.setItem('medcheck_folder_order', JSON.stringify(subOrder));
        }

        mapping[draggedName] = destinationSuper;
        saveFolderSuperMapping(mapping);

        bookshelfSuperFolderState[destinationSuper] = true;
        superFolderStates[destinationSuper] = true;
    }

    renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') {
        renderSubjectProgressDrawer();
    }
   if (typeof pushFolderConfigToSupabase === 'function') {
        pushFolderConfigToSupabase();
    }
}



// ==========================================================================
// 12. PLAYER-LOGIK, CORNELL-OVERVIEW & MINDMAP-KONVERTER
// ==========================================================================
function getCustomCases(opts = {}) {
    try {
        const raw = getRawCustomCases();
        const hiddenIds = new Set(getHiddenCloudCaseIds());

        let list = raw
            .filter(c => {
                if (!c || isSystemOrSolitaireCloudRow(c)) return false;
                const cId = c.case_id || c.id;
                if (cId && hiddenIds.has(cId)) return false;
                return true;
            })
            .map(c => applyFolderOverridesToCase(JSON.parse(JSON.stringify(c))));

        if (!opts.ignoreSpecialtyFilter && window._shouldFilterForSpecialtyMode && window._shouldFilterForSpecialtyMode()) {
            list = list.filter(c => !window.isCaseExcludedBySpecialtyFilter(c));
        }
        return list;
    } catch (_e) {
        return [];
    }
}
window.getCustomCases = getCustomCases;

window.getRegisteredCases = function(opts = {}) {
    const hiddenIds = new Set(getHiddenCloudCaseIds());
    const demoId = BUILTIN_DEMO_CASE.case_id;

    const result = [];
    if (!hiddenIds.has(demoId)) {
        const demoCopy = applyFolderOverridesToCase(JSON.parse(JSON.stringify(BUILTIN_DEMO_CASE)));
        result.push(demoCopy);
    }

    const custom = getCustomCases({ ignoreSpecialtyFilter: true }).filter(c => c.case_id !== demoId);
    result.push(...custom);

    if (!opts.ignoreSpecialtyFilter && window._shouldFilterForSpecialtyMode && window._shouldFilterForSpecialtyMode()) {
        return result.filter(c => !window.isCaseExcludedBySpecialtyFilter(c));
    }
    return result;
};

function applySpecialtyFilters(caseData) {
    if (Array.isArray(caseData.timeline)) {
        caseData.timeline = caseData.timeline.slice(0, 3).map((step, idx) => ({
            ...step,
            step_id: idx + 1
        }));
    }

    const tasks = caseData.extra_tasks;
    if (!tasks) return;
    const primary = caseData.metadata?.primary_disease;

    if (Array.isArray(tasks.clinical_cascades) && tasks.clinical_cascades.length) {
        const match = primary ? tasks.clinical_cascades.find(c => c.disease === primary) : null;
        tasks.clinical_cascades = [match || tasks.clinical_cascades[0]];
    }

    if (Array.isArray(tasks.master_quiz) && tasks.master_quiz.length) {
        let pool = tasks.master_quiz.filter(q => q.is_primary === true || (primary && q.target_disease === primary));
        if (!pool.length) pool = [tasks.master_quiz[0]];
        tasks.master_quiz = [pool[Math.floor(Math.random() * pool.length)]];
    }
}
window.applySpecialtyFilters = applySpecialtyFilters;

window.loadCaseById = function(caseId, opts = {}) {
    if (window.CaseEditorModule && window.CaseEditorModule.isEditing()) {
        window.CaseEditorModule.close(true);
    }

    if (!opts.isEmergency && window.EmergencyManager && typeof window.EmergencyManager.exitSession === 'function') {
        window.EmergencyManager.exitSession();
    }
    const specialtyMode = !!opts.specialty || !!window.isSpecialtyBlindMode;
    window.isSpecialtyBlindMode = specialtyMode;

    const targetCase = opts.overrideCase || window.getRegisteredCases({ ignoreSpecialtyFilter: !specialtyMode }).find(c => c.case_id === caseId);

    if (!targetCase) {
        alert("Fall nicht gefunden!");
        return;
    }

    if (opts.resetForReview) {
        ProgressManager.resetCaseChallengesForReview(caseId);
    }

    activeCaseData = JSON.parse(JSON.stringify(targetCase));
    window.activeCaseData = activeCaseData;
    if (specialtyMode) applySpecialtyFilters(activeCaseData);
    const saved = (specialtyMode || opts.resetForReview) ? {} : (ProgressManager.getCaseProgress(caseId) || {});

    if (typeof window.applyBlindHeader === 'function') {
        window.applyBlindHeader(specialtyMode, activeCaseData);
    }

    if (!Array.isArray(activeCaseData.timeline)) activeCaseData.timeline = [];
    totalStepsCount = activeCaseData.timeline.length;
    clearedStepsCount = saved.audit?.clearedStepsCount || 0;
    selectedSynapses = [];
    flashcardsSolved = true;
    window.flashcardsSolved = true;

    const badgeAudit = document.getElementById('badge-mode-audit');
    if (badgeAudit) {
        badgeAudit.innerText = `${clearedStepsCount}/${totalStepsCount}`;
        badgeAudit.style.background = '';
    }

    const tasks = activeCaseData.extra_tasks || {};

    const show = (id, on) => {
        const el = document.getElementById(id);
        if (el) el.style.display = on ? 'inline-flex' : 'none';
    };

    const hasSyn = !!(tasks.synapses_matrix && tasks.synapses_matrix.variables?.length && tasks.synapses_matrix.diseases?.length);
    const hasCas = !!(tasks.clinical_cascades && tasks.clinical_cascades.length);
    const hasCat = !!(tasks.categorization && tasks.categorization.items?.length && tasks.categorization.categories?.length);
    const hasQuiz = !!(tasks.master_quiz && tasks.master_quiz.length);
    const doctordleData = tasks.doctordle;
    const hasDoctordle = !!(doctordleData && (Array.isArray(doctordleData) ? doctordleData.length > 0 : !!doctordleData.hints));

    show('tab-btn-synapses', hasSyn);
    show('tab-btn-cascade', hasCas);
    show('tab-btn-cat', hasCat);
    show('tab-btn-quiz', hasQuiz);
    show('tab-btn-doctordle', hasDoctordle);
    show('tab-btn-flashcards', true);

    totalSynapseDiseases = hasSyn ? tasks.synapses_matrix.diseases.length : 0;
    solvedSynapseDiseases = saved.synapses?.solvedCount || 0;

    totalCascades = hasCas ? tasks.clinical_cascades.length : 0;
    cascadesSolvedCount = saved.cascades?.solvedCount || 0;

    categorizationSolved = !hasCat || !!saved.categorization?.solved;
    quizSolved = !hasQuiz || !!saved.quiz?.solved;
    userQuizAnswers = saved.quiz?.answers || {};

    if (hasDoctordle) {
        totalDoctordlePuzzles = Array.isArray(doctordleData) ? doctordleData.length : 1;
        solvedDoctordlePuzzles = saved.doctordle?.solvedCount || 0;
        doctordleSolved = solvedDoctordlePuzzles >= totalDoctordlePuzzles;
        const doctordleBadge = document.getElementById('badge-mode-doctordle');
        if (doctordleBadge) doctordleBadge.innerText = `${solvedDoctordlePuzzles}/${totalDoctordlePuzzles}`;
    } else {
        doctordleSolved = true;
    }

    const safely = (label, fn) => {
        try { if (typeof fn === 'function') fn(); }
        catch (err) { console.error(`Fehler bei Modul '${label}':`, err); }
    };

    safely('Übersicht', window.renderOverview);
    safely('Audit', window.renderTimeline);
    if (hasSyn) safely('Synapsen', window.renderSynapsesMatrix);
    if (hasCas) safely('Kaskade', window.renderCascades);
    if (hasCat) safely('Taxonomie', window.renderCategorization);
    if (hasQuiz) safely('Quiz', window.renderQuiz);
    if (hasDoctordle && window.initDoctordle) safely('Doctordle', () => window.initDoctordle(activeCaseData));
    safely('Flashcards', window.renderFlashcards);

    if (specialtyMode && window.doctordleGame) window.doctordleGame.currentCaseId = null;

    window.switchTab('player', document.getElementById('nav-player'));

    const initialMode = opts.startMode || (specialtyMode ? 'audit' : 'overview');
    window.switchPlayerMode(initialMode);

    const mainWrapper = document.querySelector('.main-wrapper');
    if (mainWrapper) mainWrapper.scrollTop = 0;
    if (window.innerWidth <= 1024) window.scrollTo(0, 0);

    if (typeof window.checkFinalCompletion === 'function') {
        window.checkFinalCompletion();
    }
};

window.applyUpdatedCaseToPlayer = function(updatedCase, targetTab = 'overview') {
    if (!updatedCase || !updatedCase.case_id) return;
    window.loadCaseById(updatedCase.case_id, {
        overrideCase: updatedCase,
        startMode: targetTab,
        specialty: !!window.isSpecialtyBlindMode
    });
};

window.renderOverview = function() {
    // 1. Primär: Ausgelagertes Synchronized Cornell Notes Modul nutzen (js/cornell.js)
    if (window.CornellNotesModule && typeof window.CornellNotesModule.render === 'function') {
        return window.CornellNotesModule.render();
    }

    // 2. Sicherer Fallback, falls js/cornell.js noch nicht geladen wurde
    const container = document.getElementById('overview-container');
    if (!container) return;

    const data = activeCaseData?.case_overview;
    if (!data) {
        container.innerHTML = '<div class="feedback-box feedback-neutral" style="display:block;">Für diesen Fall ist keine detaillierte Übersicht verfügbar.</div>';
        return;
    }

    const notesHtml = (Array.isArray(data.cornell_notes) ? data.cornell_notes : []).map((note, index) => {
        const cuesArray = Array.isArray(note.cues) ? note.cues : (note.cues ? [note.cues] : []);
        const targetId = `cornell-note-target-${index}`;
        const rowId = `cornell-row-${index}`;

        return `
            <div class="cornell-grid" id="${rowId}">
                <div class="cornell-cues">
                    ${cuesArray.map((cueText) => `
                        <div class="cornell-cue-item"
                             data-target="${targetId}"
                             data-row="${rowId}"
                             tabindex="0"
                             role="button">
                            <span class="cornell-cue-bullet"></span>
                            <span class="cornell-cue-label">${escapeHtml(cueText)}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="cornell-notes" id="${targetId}" data-row="${rowId}">
                    ${note.notes || ''}
                </div>
            </div>
        `;
    }).join('');

    const topicTitle = window.isSpecialtyBlindMode
        ? 'Klinisches Krankheitsbild (Blind-Training)'
        : escapeHtml(data.topic || 'Thematische Übersicht');

    container.innerHTML = `
        <div class="cornell-wrapper">
            <div class="cornell-header">
                <h2>${topicTitle}</h2>
                <div class="cornell-header-subtitle">Systematische Übersicht & Evidenzbasierte Leitlinien</div>
            </div>
            <div class="cornell-body">${notesHtml}</div>
            <div class="cornell-summary">
                <div class="cornell-summary-badge">Take-Home Message</div>
                <p>${escapeHtml(data.summary || 'Keine Zusammenfassung hinterlegt.')}</p>
            </div>
        </div>
    `;
};

// Auto-Konverter V2.0: Aktiver Fall -> Logische Kausal-Mindmap
window.practiceCurrentCaseAsMindmap = function() {
    if (!activeCaseData) {
        alert('Bitte öffne zuerst einen klinischen Fall.');
        return;
    }

    const caseId = activeCaseData.case_id || 'custom_case';
    const mindmapId = `mm_case_${caseId}`;
    const title = activeCaseData.metadata?.title || activeCaseData.case_overview?.topic || caseId;
    const specialty = resolveCaseFolderName(activeCaseData);
    const centralConcept = activeCaseData.metadata?.primary_disease || activeCaseData.case_overview?.topic || title.slice(0, 42);

    const nodes = [];
    let nodeCounter = 1;

    const synVars = activeCaseData.extra_tasks?.synapses_matrix?.variables || [];
    const primaryDisease = activeCaseData.metadata?.primary_disease;
    const primaryVars = synVars.filter(v => !primaryDisease || v.disease === primaryDisease);

    const typeMap = {
        'Risikofaktor/Pathophysiologie': { cat: 'pathophysiology', rel: 'Pathomechanismus / Risiko' },
        'Symptom': { cat: 'clinical', rel: 'Klinisches Leitsymptom' },
        'Diagnostik': { cat: 'diagnostics', rel: 'Diagnostischer Nachweis' },
        'Therapie': { cat: 'therapy', rel: 'Therapeutische Säule' }
    };

    const parentByCategory = {};

    primaryVars.slice(0, 4).forEach(v => {
        const cfg = typeMap[v.type] || { cat: 'clinical', rel: 'Klinischer Aspekt' };
        const nId = `n${nodeCounter++}`;
        parentByCategory[cfg.cat] = nId;

        nodes.push({
            id: nId,
            label: String(v.term || '').slice(0, 48),
            category: cfg.cat,
            parent_id: 'root',
            relation_label: cfg.rel,
            socratic_hint: `Welches Kernkonzept aus dem Bereich „${v.type}“ charakterisiert ${centralConcept}?`,
            explanation: `Bestandteil der klinischen Synapsen-Matrix für ${centralConcept} (${v.type}).`
        });
    });

    const firstCascadeObj = activeCaseData.extra_tasks?.clinical_cascades?.[0];
    const cascadeSteps = firstCascadeObj?.cascade || [];

    if (cascadeSteps.length >= 6) {
        const trigId = `n${nodeCounter++}`;
        nodes.push({
            id: trigId,
            label: String(cascadeSteps[0].content || '').slice(0, 48),
            category: 'etiology',
            parent_id: 'root',
            relation_label: 'Primärer Auslöser',
            socratic_hint: 'Welcher initiale Faktor steht ganz am Beginn der pathophysiologischen Kaskade?',
            explanation: `Stufe 1 (Auslöser) der Kaskade zu ${firstCascadeObj.disease || centralConcept}.`
        });

        nodes.push({
            id: `n${nodeCounter++}`,
            label: String(cascadeSteps[1].content || '').slice(0, 48),
            category: 'pathophysiology',
            parent_id: trigId,
            relation_label: 'löst unmittelbar aus',
            socratic_hint: `Welcher direkte pathophysiologische Prozess wird durch „${String(cascadeSteps[0].content || '').slice(0, 35)}“ in Gang gesetzt?`,
            explanation: `Stufe 2 (Pathophysiologie) als direkte Folge des Auslösers.`
        });

        if (cascadeSteps[4] && cascadeSteps[5]) {
            const clinParentId = parentByCategory.clinical || `n${nodeCounter++}`;
            if (!parentByCategory.clinical) {
                nodes.push({
                    id: clinParentId,
                    label: String(cascadeSteps[4].content || '').slice(0, 48),
                    category: 'clinical',
                    parent_id: 'root',
                    relation_label: 'Klinische Manifestation',
                    socratic_hint: 'Wie manifestiert sich die anatomische Schädigung klinisch beim Patienten?',
                    explanation: 'Klinische Manifestation innerhalb der Krankheitskaskade.'
                });
            }
            nodes.push({
                id: `n${nodeCounter++}`,
                label: String(cascadeSteps[5].content || '').slice(0, 48),
                category: 'diagnostics',
                parent_id: clinParentId,
                relation_label: 'weist man nach durch',
                socratic_hint: 'Welcher spezifische diagnostische Befund objektiviert diese klinische Symptomatik?',
                explanation: 'Diagnostischer Korrelatbefund in der klinischen Kaskade.'
            });
        }
    }

    const cornellNotes = activeCaseData.case_overview?.cornell_notes || [];
    const catCycle = ['pathophysiology', 'diagnostics', 'therapy', 'clinical', 'etiology'];

    cornellNotes.forEach((row, rIdx) => {
        if (nodes.length >= 10) return;
        const cues = Array.isArray(row.cues) ? row.cues : [];
        const cleanNotes = String(row.notes || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        if (cues.length === 0) return;

        const mainCue = String(cues[0] || '').trim();
        if (!mainCue || nodes.some(n => n.label.toLowerCase() === mainCue.toLowerCase())) return;

        const cat = catCycle[rIdx % catCycle.length];
        const pId = `n${nodeCounter++}`;
        nodes.push({
            id: pId,
            label: mainCue.slice(0, 48),
            category: cat,
            parent_id: 'root',
            relation_label: `Schwerpunkt ${rIdx + 1}`,
            socratic_hint: `Welcher Leitbegriff steht im Zentrum dieses Abschnitts: „${cleanNotes.slice(0, 95)}…“?`,
            explanation: cleanNotes.slice(0, 220)
        });

        if (cues.length >= 2 && nodes.length < 10) {
            const subCue = String(cues[1] || '').trim();
            if (subCue && !nodes.some(n => n.label.toLowerCase() === subCue.toLowerCase())) {
                nodes.push({
                    id: `n${nodeCounter++}`,
                    label: subCue.slice(0, 48),
                    category: cat,
                    parent_id: pId,
                    relation_label: 'spezifisches Detail',
                    socratic_hint: `Welches spezifische Detail oder Kriterium gehört im Kontext von „${mainCue}“ unmittelbar dazu?`,
                    explanation: cleanNotes.slice(0, 220)
                });
            }
        }
    });

    const generatedMindmap = {
        id: mindmapId,
        title: `Fall-Mindmap: ${title}`,
        specialty: specialty,
        central_concept: centralConcept,
        nodes: nodes
    };

    try {
        const localSaved = JSON.parse(localStorage.getItem('medcheck_custom_mindmaps') || '[]');
        const filtered = localSaved.filter(m => m.id !== mindmapId);
        filtered.unshift(generatedMindmap);
        localStorage.setItem('medcheck_custom_mindmaps', JSON.stringify(filtered));
    } catch (e) {
        console.warn('Konnte generierte Fall-Mindmap nicht zwischenspeichern:', e);
    }

    window.switchTab('mindmap', document.getElementById('nav-mindmap'));

    if (window.MindmapModule) {
        if (typeof window.MindmapModule.init === 'function') {
            window.MindmapModule.init().then(() => {
                window.MindmapModule.selectMindmap(mindmapId);
            });
        } else if (typeof window.MindmapModule.selectMindmap === 'function') {
            window.MindmapModule.selectMindmap(mindmapId);
        }
    }
};

// Abschluss & Resets im Player
window.onDoctordlePuzzleSolved = function(solvedCount, totalCount) {
    solvedDoctordlePuzzles = solvedCount;
    totalDoctordlePuzzles = totalCount;
    const badge = document.getElementById('badge-mode-doctordle');
    if (badge) {
        if (solvedCount >= totalCount && totalCount > 0) {
            badge.innerText = 'Gelöst';
            badge.style.background = 'var(--color-symptom, #10b981)';
        } else {
            badge.innerText = `${solvedCount}/${totalCount}`;
            badge.style.background = '';
        }
    }

    if (solvedCount >= totalCount) {
        doctordleSolved = true;
    }

    if (activeCaseData) {
        ProgressManager.saveCaseState(activeCaseData.case_id, {
            doctordle: {
                solvedCount: solvedCount,
                totalCount: totalCount,
                solved: solvedCount >= totalCount
            }
        });
    }

    window.checkFinalCompletion();
};

window.checkFinalCompletion = function() {
    const stepsDone = (clearedStepsCount === totalStepsCount);
    const synDone = (solvedSynapseDiseases === totalSynapseDiseases);
    const casDone = (cascadesSolvedCount === totalCascades);
    const docDone = doctordleSolved;
    const fcDone = window.flashcardsSolved !== undefined ? window.flashcardsSolved : true;

    const allCompleted = stepsDone && synDone && casDone && categorizationSolved && quizSolved && docDone && fcDone;

    const finishBtn = document.getElementById('finish-case-btn');
    if (finishBtn) {
        finishBtn.style.display = allCompleted ? 'block' : 'none';
        if (window.isSpecialtyBlindMode) {
            finishBtn.innerText = '🎉 Krankheitsbild aufdecken & abschließen';
        } else {
            finishBtn.innerText = 'Fall abschließen & XP sichern';
        }
    }
    if (window.onSpecialtyCompletionChange) window.onSpecialtyCompletionChange(allCompleted);
};

window.finishCase = async function() {
    if (!activeCaseData || window._isFinishingCase) return;
    window._isFinishingCase = true;

    try {
        let solved = safeJsonParse(localStorage.getItem('solved_cases'), []);
        if (!Array.isArray(solved)) solved = [];
        const isFirstSolve = !solved.includes(activeCaseData.case_id);
        const earnedXp = isFirstSolve ? (activeCaseData.metadata?.xp_reward || 900) : 50;

        if (isFirstSolve) {
            solved.push(activeCaseData.case_id);
            localStorage.setItem('solved_cases', JSON.stringify(solved));
            if (window.Cloud) window.Cloud.scheduleProgressSync();
            applyXpDelta(earnedXp, 'Fall abgeschlossen');
        } else {
            applyXpDelta(earnedXp, 'Review Bonus');
        }

        if (window.SpacedRepetitionEngine) {
            window.SpacedRepetitionEngine.recordCaseReview(activeCaseData.case_id, 'good');
        }

        const title = activeCaseData?.metadata?.title || activeCaseData?.case_id || 'Klinischer Fall';
        const primaryDisease = activeCaseData?.metadata?.primary_disease || '';

        await MedUI.openDialog({
            kicker: isFirstSolve ? 'Fall gemeistert' : 'Spaced Repetition Review',
            title: title,
            message: `${primaryDisease ? `Leitdiagnose: ${primaryDisease}\n\n` : ''}Gutschrift: +${earnedXp} XP.\nDer Fall wurde im Spaced-Repetition-Planer für das nächste optimale Wiederholungs-Intervall terminiert.`,
            confirmText: window.isSpecialtyBlindMode ? 'Nächstes Krankheitsbild →' : 'Zurück zum Dashboard',
            cancelText: ''
        });

        if (window.isSpecialtyBlindMode) {
            window.nextSpecialtyCase();
            return;
        }

        const navItems = document.querySelectorAll('.nav-item');
        if (navItems.length > 0) window.switchTab('dashboard', navItems[0]);
    } finally {
        window._isFinishingCase = false;
    }
};
window.resetCurrentChallenge = function() {
    if (!activeCaseData || currentActiveChallenge === 'overview') return;

    const confirmReset = window.confirm(`Möchtest du die Challenge "${currentActiveChallenge.toUpperCase()}" wirklich zurücksetzen?`);
    if (!confirmReset) return;

    const caseId = activeCaseData.case_id;

    switch (currentActiveChallenge) {
        case 'audit':
            ProgressManager.resetChallenge(caseId, 'audit');
            clearedStepsCount = 0;
            const badgeAudit = document.getElementById('badge-mode-audit');
            if (badgeAudit) badgeAudit.innerText = `0/${totalStepsCount}`;
            if (window.renderTimeline) window.renderTimeline();
            break;

        case 'quiz':
            ProgressManager.resetChallenge(caseId, 'quiz');
            quizSolved = false;
            userQuizAnswers = {};
            if (window.renderQuiz) window.renderQuiz();
            break;

        case 'synapses':
            ProgressManager.resetChallenge(caseId, 'synapses');
            solvedSynapseDiseases = 0;
            selectedSynapses = [];
            if (window.renderSynapsesMatrix) window.renderSynapsesMatrix();
            break;

        case 'cascade':
            ProgressManager.resetChallenge(caseId, 'cascades');
            cascadesSolvedCount = 0;
            if (window.renderCascades) window.renderCascades();
            break;

        case 'cat':
            ProgressManager.resetChallenge(caseId, 'categorization');
            categorizationSolved = false;
            if (window.renderCategorization) window.renderCategorization();
            break;

        case 'doctordle':
            ProgressManager.resetChallenge(caseId, 'doctordle');
            solvedDoctordlePuzzles = 0;
            doctordleSolved = false;
            const docBadge = document.getElementById('badge-mode-doctordle');
            if (docBadge) {
                docBadge.innerText = `0/${totalDoctordlePuzzles}`;
                docBadge.style.background = '';
            }
            if (window.doctordleGame) {
                window.doctordleGame.resetGame();
            }
            break;

        case 'flashcards':
            ProgressManager.resetChallenge(caseId, 'flashcards');
            if (window.restartFlashcardDeck) window.restartFlashcardDeck(false);
            break;
    }

    window.checkFinalCompletion();
};

window.resetCurrentCaseEntirely = function() {
    if (!activeCaseData) return;
    const blind = !!window.isSpecialtyBlindMode;
    const title = blind ? 'dieses Krankheitsbild' : (activeCaseData.metadata?.title || activeCaseData.case_id);
    if (!window.confirm(`Gesamten Fall "${title}" komplett neu starten? Alle Teilergebnisse werden gelöscht.`)) return;

    ProgressManager.resetEntireCase(activeCaseData.case_id);
    window.loadCaseById(activeCaseData.case_id, { specialty: blind });
};

// Themen-Fortschritt Modal
window.toggleSubjectProgressModal = function(forceOpen) {
    const modal = document.getElementById('subject-progress-modal');
    if (!modal) return;
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : (modal.style.display === 'none');

    if (shouldOpen) {
        renderSubjectProgressDrawer();
        modal.style.display = 'flex';
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
    } else {
        modal.style.display = 'none';
    }
};

window.toggleSubjectDrawer = function() {
    window.toggleSubjectProgressModal();
};

function getSubjectColorClass(pct) {
    if (pct <= 32) return 'bar-red';
    if (pct <= 66) return 'bar-orange';
    return 'bar-green';
}

function renderSubjectProgressDrawer() {
    const listEl = document.getElementById('dynamic-subjects-list');
    if (!listEl) return;

    const solvedIds = safeJsonParse(localStorage.getItem('solved_cases'), []);
    const superStats = {};
    getSuperFolderOrder().forEach(name => {
        superStats[name] = { total: 0, solved: 0 };
    });

    const allAvailableCases = typeof window.getRegisteredCases === 'function'
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getCustomCases({ ignoreSpecialtyFilter: true })];

    allAvailableCases.forEach(c => {
        const rawCategory = (c.folder_name || c.metadata?.medical_field || c.medical_field || 'Allgemein').trim();
        const superFolder = typeof getSuperFolderForCategory === 'function'
            ? getSuperFolderForCategory(rawCategory)
            : 'Allgemein';

        if (!superStats[superFolder]) {
            superStats[superFolder] = { total: 0, solved: 0 };
        }
        superStats[superFolder].total += 1;

        const caseId = c.case_id || c.id;
        if (solvedIds.includes(caseId)) {
            superStats[superFolder].solved += 1;
        }
    });

    const entries = Object.entries(superStats);
    entries.sort((a, b) => {
        const pctA = a[1].total > 0 ? (a[1].solved / a[1].total) * 100 : 0;
        const pctB = b[1].total > 0 ? (b[1].solved / b[1].total) * 100 : 0;
        return pctA - pctB;
    });

    listEl.innerHTML = entries.map(([folderName, stats]) => {
        const pct = stats.total > 0 ? Math.round((stats.solved / stats.total) * 100) : 0;
        const colorClass = getSubjectColorClass(pct);
        const safeFolderJs = escapeJsAttr(folderName);

        return `
            <div class="subject-item" style="cursor: pointer; background: rgba(15, 23, 42, 0.6); border: 1px solid var(--card-border); border-radius: 10px; padding: 10px 12px;" onclick="window.toggleSubjectProgressModal(false); if(typeof window.selectSrFolder === 'function') window.selectSrFolder('${safeFolderJs}')" title="Klicken, um Spaced Repetition auf '${escapeHtml(folderName)}' zu filtern">
                <div class="subject-item-top" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                    <span class="subject-item-name" style="font-size:0.82rem; font-weight:700; color:var(--text-main);">📁 ${escapeHtml(folderName)}</span>
                    <span class="subject-item-stats" style="font-family:'JetBrains Mono', monospace; font-size:0.75rem; color:var(--accent-blue); font-weight:700;">${pct}% (${stats.solved}/${stats.total})</span>
                </div>
                <div class="subject-bar-track" style="width:100%; height:6px; background:rgba(255,255,255,0.08); border-radius:999px; overflow:hidden;">
                    <div class="subject-bar-fill ${colorClass}" style="width: ${pct}%;"></div>
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================================================
// 13. FORGE, GEMINI-API & DIDAKTISCHER MASTERPROMPT
// ==========================================================================
function showForgeFeedback(type, message) {
    const fb = document.getElementById('forge-fb');
    if (!fb) return;
    fb.style.display = 'block';
    fb.className = `feedback-box ${type}`;
    fb.innerHTML = message;
}

function sanitizeForgeJsonInput(rawValue) {
    return rawValue
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .replace(/[\u201E\u201C\u201D]/g, "'") // Deutsche & englische Anführungszeichen zu sicheren einfachen ' machen!
        .replace(/[\u2018\u2019]/g, "'")
        .trim();
}

window.generateCaseWithGemini = async function() {
    const promptInput = document.getElementById('forge-topic');
    const outputInput = document.getElementById('forge-input');
    const generateBtn = document.getElementById('forge-generate-btn');

    if (!promptInput || !outputInput || !generateBtn) return;

    const prompt = promptInput.value.trim();

    if (!prompt) {
        showForgeFeedback('feedback-error', 'Bitte gib zuerst ein Thema oder einen Prompt ein.');
        return;
    }

    if (prompt.length > 50000) {
        showForgeFeedback('feedback-error', 'Prompt zu lang. Bitte auf maximal 50000 Zeichen kürzen.');
        return;
    }

    const originalBtnText = generateBtn.innerHTML;
    generateBtn.disabled = true;
    generateBtn.innerText = 'Generiere...';
    showForgeFeedback('feedback-neutral', 'Gemini wird kontaktiert. Bitte warten...');

    try {
        const res = await fetch('/api/gemini', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const responseText = await res.text();
        let data = null;
        try {
            data = JSON.parse(responseText);
        } catch (_error) {
            data = null;
        }

        if (!res.ok || !data) {
            const serverMessage = data?.error || responseText.trim().slice(0, 200);
            throw new Error(
                `Serverfehler (HTTP ${res.status})${serverMessage ? ': ' + serverMessage : ''}. Die Anfrage hat evtl. das Zeitlimit überschritten.`
            );
        }

        const rawResult = typeof data.generatedText === 'string' ? data.generatedText : '';
        const sanitized = sanitizeForgeJsonInput(rawResult);

        try {
            const parsed = JSON.parse(sanitized);
            outputInput.value = JSON.stringify(parsed, null, 2);
        } catch (_error) {
            outputInput.value = sanitized;
        }

        showForgeFeedback('feedback-success', 'Fall generiert. Bitte prüfen, ggf. anpassen und validieren/speichern.');
    } catch (error) {
        showForgeFeedback('feedback-error', `Generierungsfehler: ${error.message}`);
    } finally {
        generateBtn.disabled = false;
        generateBtn.innerHTML = originalBtnText;
    }
};

const MEDCHECK_MASTER_PROMPT = `# ROLLE & ZIELGRUPPE

Facharzt, IMPP/NBME-Prüfungsbeauftragter & Software-Architect für MedCheck. Generiere aus dem Fachtext/Skript genau EINEN maximal vollständigen Fall als syntaktisch valides JSON.

- Zielgruppe: Medizinstudierende vor dem Staatsexamen (2. Masterjahr).
- Fokus: 100 % verlustfreie Nutzung ALLER Informationen der Quelle, Differenzialdiagnosen, Pathophysiologie-Kausalketten, Goldstandards, Leitlinien und Fallstricke (Cognitive Biases, Behandlungsfehler).
- Sprache: Höchste Fachterminologie, anatomische Leitstrukturen, exakte Laborparameter (mit Einheiten/Grenzwerten), Bildgebung, Medikamente inkl. Wirkmechanismen.

# 0. DIDAKTISCHE ARCHITEKTUR: VOLLSTÄNDIGKEIT, SUBTILITÄT & ZERO-LOSS-SWEEP

Erstelle vor der JSON-Generierung intern ein lückenloses Inventar aller in der Quelle enthaltenen Diagnosen, Subtypen, Pathomechanismen, Labor-Cut-offs, Scores, Medikamente, Dosierungen, Kontraindikationen und klinischen Randnotizen ([Diagnose_1 ... Diagnose_M] sowie [Fakt_1 ... Fakt_N]) und verteile sie nach diesen vier Prinzipien:

1. MAXIMALE DIAGNOSEN- & THEMENBREITE (VOLLSTÄNDIGKEITS-PRIORITÄT):
   - Der primäre Fokus liegt darauf, möglichst ALLE Diagnosen, Subtypen und Kernthemen der Quelle abzuarbeiten, sodass nichts auf der Strecke bleibt.
   - Verteile die verschiedenen Krankheitsbilder der Quelle breit und komplementär auf Audit, Doctordle, Synapsen-Matrix, Taxonomie und Master-Quiz.

2. KONTROLLIERTE WIEDERHOLUNG NUR BEI KNAPPER QUELLE & IN KASKADEN (OHNE SPOILER):
   - Enthält die Quelle weniger eigenständige Diagnosen als Challenge-Slots vorhanden sind, dürfen Diagnosen modulübergreifend wiederholt werden – jedoch strikt ohne dass ein Modul die Lösung eines anderen verrät (keine Diagnosenamen in Audit-Phasen, keine Früh-Spoiler im Doctordle).
   - In Clinical Cascades ('extra_tasks.clinical_cascades') wird gezielt die tiefe Pathophysiologie geprüft: Dort dürfen und sollen zentrale Diagnosen aus der Quelle (auch wenn sie in anderen Challenges bereits vorkamen) als vollständige 8-stufige Kausalkette abgefragt werden.

3. SUBTILITÄTS-TRICHTER & ANTI-SPOILER-PROTOKOLL:
   - Audit-Phasen: Schreibe in 'timeline[].phase' NIEMALS den Diagnosenamen (z. B. "Patient 1: Akutvorstellung & Erst-Triage" statt "Patient 1: Lewy-Body-Demenz").
   - Doctordle-Früh-Spoiler-Verbot: Die ersten beiden Hinweise (Index 0 und Index 1) dürfen NIEMALS den Diagnosenamen, Synonyme, pathognomonische Buzzwords, Eponyme, spezifische Autoantikörper oder beweisende Bildgebungszeichen enthalten! Sie müssen auf mindestens 5–10 Differenzialdiagnosen passen und den Fall erst schrittweise über Clue 3 bis Clue 6 engführen.

4. 100-%-VOLLSTÄNDIGKEITS-SWEEP IN MASTER-QUIZ & FLASHCARDS (ZERO-LOSS):
   - Master-Quiz (dynamisch 6–12+ Fragen je nach Quellenumfang): Prüft die Hauptdiagnosen (Bloom 3–5) UND deckt systematisch sämtliche Nebenentitäten, Komplikationen und Differenzialdiagnosen der Quelle ab.
   - Flashcards (dynamisch 12–25+ Karten je nach Quellenumfang): Verpflichtender Reste-Sweep! Jeder einzelne Grenzwert, Score, Rezeptor, Wirkstoff, jede Dosierung, Kontraindikation und jede Randnotiz aus deinem internen Quellen-Inventar, die in den anderen Modulen noch nicht abgefragt wurden, MUSS als atomare Karte erstellt werden, bis 100 % der Quelle abgefragt sind!

# 1. KRITISCHE TECHNISCHE REGELN (ZERO-TOLERANCE)

1. ZWINGENDE CASE_ID ZUERST: "case_id": "STRING_IDENTIFIER" MUSS die allererste Eigenschaft im JSON sein. Darf niemals fehlen oder leer sein.
2. REINES ROHTEXT-JSON & VALIDE TYPEN (TRUNCATION- & PARSE-SCHUTZ): Antworte AUSSCHLIESSLICH mit dem JSON-Objekt (Erstes Zeichen {, letztes Zeichen }). KEIN einleitender/erklärender Text, KEINE Markdown-Codeblöcke, KEINE Kommentare. Numerische Felder ('difficulty', 'xp_reward', 'step_id', 'puzzle_id', 'level', 'correct_index') müssen reine Ganzzahlen ohne Pluszeichen oder führende Nullen sein (z. B. 5, niemals +5 oder 05).
3. STRIKTES ZITATIONSVERBOT & VERBOT VON SPAN- UND ZITAT-TAGS: Absolut verboten sind Zitationsmarker, Quellenverweise, Span-Markierungen oder Tags jeder Art wie [1], (Quelle: ...), [span_...], (start_span), (end_span) oder generische <span>...</span>-Tags (einzige erlaubte Ausnahme in 'cornell_notes[].notes': <span class='med-term-highlight' ...>). Der Text muss ausnahmslos sauberer Fließtext ohne jegliche Zitations-Fragmente sein!
4. STRIKTES STRING-ESCAPING (JSON-CRASH-PRÄVENTION): Unescapte doppelte Anführungszeichen innerhalb von JSON-Strings sind ABSOLUT VERBOTEN. Nutze für HTML-Attribute ausschließlich einfache Anführungszeichen (z. B. <div class='sm-deep-dive-card'>). Zeilenumbrüche in Strings zwingend als \n\n escapen (keine echten Returns). Keine unmaskierten LaTeX-Backslashes (nutze Unicode wie ≥, ≤, ±, →).
5. HTML-GÜLTIGKEITSBEREICH: HTML-Tags (<p>, <b>, <ul>, <li>, <span class='med-term-highlight'>, <div class='sm-deep-dive-card'>) sind AUSSCHLIESSLICH in 'case_overview.cornell_notes[].notes' erlaubt. Alle anderen Felder ('cues', 'summary', 'content', 'hotspots', 'hints', 'cascades', 'explanation', 'flashcards' etc.) sind ausnahmslos reiner Plain-Text! Im Feld 'cues' sind absolut KEINE HTML-Tags gestattet (z. B. "Epidemiologie", NIEMALS "<b>Epidemiologie</b>").
6. SYSTEMANKER ('metadata.primary_disease'): Exakte Zielerkrankung des Falls als primärer Filter-Anker.

# 2. SEKTIONSSPEZIFISCHE ANFORDERUNGEN

## A. CASE_OVERVIEW

- 'cornell_notes':
  - Kein ausschweifender Fließtext & Striktes Satzlimit: Pro thematischem Abschnitt mit Übertitel (bzw. Cue-Korrespondenz) dürfen maximal 2 bis 3 prägnante Sätze stehen. Kein unnötiger Fließtext.
  - Lückenlose Abdeckung: Trotz der Begrenzung auf maximal 2–3 Sätze pro Abschnitt müssen ALLE essenziellen Themenblöcke, Entitäten, Anatomie-Details, Physiologie, Leitsymptome, Diagnostik- und Therapieschemata des Quelltextes hochkonzentriert und vollständig abgedeckt werden.
  - 1:1 Höhen-Synchronisation & Reiner Plain-Text in 'cues': 'cues' (Array von reinen Plain-Text-Strings OHNE HTML-Tags wie <b>, z. B. Übertitel/Kategorie) müssen vertikal exakt 1:1 mit den Absätzen/Bullets in 'notes' korrespondieren (Cue 1 = Absatz/Bullet 1, Cue 2 = Absatz/Bullet 2).
  - ZWINGENDE INTENSIVE FETTMARKIERUNG IN 'notes': In 'notes' MÜSSEN alle klinischen Schlüsselbegriffe, Grenzwerte, Leitstrukturen, Goldstandards, Erreger, Medikamente, Dosierungen, Warnzeichen ('Cave') und Leitsymptome konsequent, lückenlos und extrem dicht mit <b>...</b> hervorgehoben werden! Unformatierte Fließtextpassagen ohne <b>...</b> sind in 'notes' streng verboten. Nutze <p>, <b> und <ul><li>.
- 'summary' (Take-Home-Message):
  - Reiner Plain-Text (2–4 prägnante Sätze, eigene Worte, keine Zitate).
  - Implizites 3-Schritte-Schema (ohne Labels wie "Das Was"): 1. Kern/Definition, 2. Pathophysiologischer Mechanismus/Warum, 3. Klinische Konsequenz/Nutzen.

### Formatierungs-Vorgaben für redaktionelle Inhalte (SpringerMedizin-Stil):

Bette in 'case_overview.cornell_notes[].notes' (und bei Merksätzen als reinen Text-Prefix in 'timeline[].content') strukturierte Elemente ein, wann immer es klinisch sinnvoll ist. NUTZE DABEI ZWINGEND EINFACHE ANFÜHRUNGSZEICHEN (SINGLE QUOTES) FÜR HTML-ATTRIBUTE UM JSON-FEHLER ZU VERMEIDEN:

1. Wichtige Merksätze & Caven (Plain-Text-Prefix am Absatzanfang):
   - "Merke: [Text]" -> Wird automatisch in eine blaue Info-Box umgewandelt.
   - "Cave: [Text]" -> Wird automatisch in eine rote Warn-Box (Red Flag) umgewandelt.
   - "Klinik-Perle: [Text]" -> Wird automatisch in eine grüne Praxis-Box umgewandelt.

2. Interaktive Fachbegriffe & Laborwerte (nur in 'cornell_notes[].notes'):
   <span class='med-term-highlight' tabindex='0' data-med-info='[Kurze Definition oder Referenzbereich hier einfügen]'>Fachbegriff</span>

3. Aufklappbare Pathophysiologie-Exkurse (nur in 'cornell_notes[].notes'):
   <div class='sm-deep-dive-card'><button type='button' class='sm-deep-dive-trigger' onclick='toggleDeepDive(this)'><span>[Titel des Exkurses, z.B. Pathophysiologischer Hintergrund]</span><span class='sm-deep-dive-chevron'>▼</span></button><div class='sm-deep-dive-grid-wrapper'><div class='sm-deep-dive-inner'><div class='sm-deep-dive-content'>[Detaillierter Text des Exkurses...]</div></div></div></div>

## B. AUDIT & TIMELINE ('timeline' – 9 Schritte)

- STRUKTUR: 9 Schritte in 3 Patientenszenarien ('patient_1', 'patient_2', 'patient_3' à 3 Schritte, je 70–160 Wörter). Nutze die 3 Patienten, um möglichst 3 unterschiedliche Krankheitsbilder aus der Quelle abzudecken.
- SPOILER-SCHUTZ IN 'phase': Keine Diagnosenamen in 'phase' verwenden (z. B. "Patient 1: Initiale Triage & Notaufnahme").
- LINGUISTIK-REGEL (KEINE ABSOLUTISMEN): Verwende NIEMALS absolute Signalwörter wie "immer", "nie", "ausschließlich", "stets" oder "beweist". Klinische Fallbeschreibungen müssen nuanciert und realistisch bleiben, um "Test-Wiseness" zu verhindern.
- HOTSPOTS ('phrase'): Muss ein exakter Substring aus 'content' sein (ca. 4–15 Wörter). ZWINGEND: Wähle ausschließlich logische, klinische Sinneinheiten, die zusammengehören (z. B. "sofortige Gabe von 500 mg Ceftriaxon i.v." oder "Verzicht auf die nativradiologische Bildgebung" – niemals nur isolierte Wörter wie "Ceftriaxon").
- FEHLER-DESIGN ('is_error': true): In 6–7 Schritten existiert genau EIN subtiler klinischer Fehler im Text, der exakt vom Hotspot abgedeckt wird. Dieser Fehler muss knifflig sein, tiefes pathophysiologisches oder pharmakologisches Wissen erfordern (z. B. übersehene relative Kontraindikationen, falsche Dosierung bei Niereninsuffizienz, subtile Leitlinien-Abweichung). Keine offensichtlichen Anfängerfehler!
- DISTRAKTOREN ('is_error': false): In den restlichen 2–3 Schritten ist der im Hotspot markierte Text klinisch KORREKT, fungiert aber als starker Distraktor. Er muss wie ein typischer Behandlungsfehler oder eine Falle wirken (z. B. eine paradoxe, aber bei genauem Nachdenken leitliniengerechte Maßnahme).
- FEEDBACK & TRAPS:
  -> Bei 'is_error': true: Generiere einen 'socratic_trap' (sokratischer Impuls, der durch gezielte Fragen selbst auf den Denkfehler bringt, statt die Lösung zu verraten) sowie 'correct_pathophysiology'.
  -> Bei 'is_error': false: Generiere ein präzises 'feedback' mit pathophysiologischer Begründung, warum diese auf den ersten Blick fragwürdige Maßnahme korrekt ist.

## C. FLASHCARDS ('extra_tasks.flashcards' – dynamisch 12 bis 25+ Karten)

- Konzept: Reines deklaratives Faktenwissen (Bloom-Stufe 1: Grenzwerte, Triaden, Goldstandards, Erstlinienmedikamente, Dosierungen, Kontraindikationen, Genetik/Antikörper). Minimum Information Principle: Exakt EIN atomarer Fakt pro Karte (keine Fallgeschichten!).
- Vollständigkeits-Sweep: Deckt zwingend ALLE Zahlenwerte, Scores, Medikamente und Randnotizen der Quelle ab, die in den anderen Challenges noch nicht abgefragt wurden.
- Felder: 'id' ("fc_01"...), 'category', 'difficulty' ("basic", "intermediate", "advanced"), 'front' (eindeutige Kurzfrage), 'back' (max. 1–2 Sätze oder 3–5 Bullets, < 2 Sek. Lesezeit), 'mnemonic_or_context' (Merksatz/Pearl, max. 140 Zeichen).

## D. DOCTORDLE & LIBRARY ('extra_tasks.doctordle' & 'library_entries')

- 'doctordle': 3 bis 5 Objekte ('puzzle_id': 1..N, je nach Quellenumfang). 'title' lautet exakt "Fall 1", "Fall 2", "Fall 3" usw. (keine Zusätze). Bevorzuge Diagnosen der Quelle, die im Audit noch nicht im Mittelpunkt standen, sofern genügend Entitäten vorhanden sind.
- ECHTES DOCTORDLE-SCHEMA (6 PROGRESSIVE CLUES OHNE PREFIX & OHNE FRÜH-SPOILER):
  - Die Strings im Array 'hints' dürfen KEINE Präfixe wie "Hinweis 1:" oder "Clue 1:" enthalten. Sie formulieren reine, flüssige klinische Fallbausteine.
  - Die 6 Stufen müssen die klinische Deduktion des echten Doctordle exakt nachbilden:
    - Index 0 (Clue 1 – Demografie & unspezifisches Leitsymptom): Alter, Geschlecht und breites, mehrdeutiges Hauptsymptom (muss auf 5–10 Differenzialdiagnosen passen; KEINE Buzzwords, Eponyme oder Diagnoseteile!).
    - Index 1 (Clue 2 – Symptomcharakterisierung & Verlauf): Zeitliche Dynamik, Schmerzqualität, Trigger oder begleitende Beschwerden (weiterhin subtil ohne Eponyme/Buzzwords).
    - Index 2 (Clue 3 – Anamnestischer Kontext & Exposition): Spezifische Risikofaktoren, Vorerkrankungen, Noxen/Reiseanamnese oder Familienanamnese.
    - Index 3 (Clue 4 – Körperlicher Untersuchungsbefund): Objektiver klinischer Status inklusive richtungsweisender Negativbefunde.
    - Index 4 (Clue 5 – Fokussierte Diagnostik): Spezifischer Befund aus Basislabor, EKG, Lungenfunktion, Liquor oder Bildgebung.
    - Index 5 (Clue 6 – Pathognomonischer Schlüsselbefund / Goldstandard): Nahezu beweisender Befund, histopathologisches Korrelat oder Goldstandard, der die Zielerkrankung auflöst (ohne den Diagnosenamen selbst auszuschreiben).
- Felder: 'puzzle_id', 'title', 'target_diagnosis', 'synonyms' (3–6 Strings), 'learning_pearl' (1–2 Sätze Kausalität/klinische Perle), 'hints' (genau 6 progressive Strings nach obigem Schema).
- 'library_entries': Array aus 20–30 Strings (alle 'target_diagnoses' + 'synonyms' + ALLE übrigen Krankheitsbilder und Differenzialdiagnosen aus der Quelle, damit die Autovervollständigung nichts verrät).

## E. TAXONOMIE ('extra_tasks.categorization')

- Konzept: Zuordnung von 10–14 anspruchsvollen Befunden/Subtypen/Manövern ('items': { "term": "...", "category": "..." }) zu 3–4 spezifischen Krankheitsentitäten/Syndromen/Subtypen ('categories') aus der Quelle.
- Verbot generischer Bins: Kategorien wie "Diagnostik", "Symptom", "Therapie" sind VERBOTEN. Hinweisfeld heißt rein 'hint'.
- SHUFFLE-PFLICHT: 'items' MUSS komplett willkürlich durchmischt sein (keine A-A-B-B-Blöcke, keine A-B-C-D-Zyklen).

## F. CLINICAL CASCADES ('extra_tasks.clinical_cascades')

- 3 bis 5 Erkrankungen (je nach Quellenumfang) à 8 Stufen ('01_Auslöser' bis '08_Outcome'). Hinweisfeld heißt rein 'hint'.
- Pflicht: Index 0 behandelt 'metadata.primary_disease' ('disease' identisch mit 'primary_disease'). Index 1 bis N decken weitere Hauptdiagnosen und Pathomechanismen aus der Quelle ab (Wiederholung zentraler Quell-Diagnosen aus Audit/Doctordle/Synapsen ist hier erwünscht, um die gesamte Pathophysiologie-Kausalkette zu festigen).

## G. SYNAPSES MATRIX ('extra_tasks.synapses_matrix' – 4x4 Board)

- Konzept: 4 distinkte Krankheiten der Quelle ('diseases', Index 0 = 'primary_disease' + 3 weitere Entitäten der Quelle) x 4 feste Dimensionen ("Risikofaktor/Pathophysiologie", "Diagnostik", "Therapie", "Symptom") = 16 Kacheln. Jede Krankheit steuert exakt 1 Begriff pro Dimension bei.
- Kachel-Ergonomie: Jeder Begriff ('term' / 'items') max. 1–4 Wörter (ideal < 28 Zeichen, keine Sätze). Hohe Trennschärfe mit Red Herrings, aber eindeutiger 4x4-Lösung.
- Felder: 'description', 'hint', 'diseases' (4 Strings), 'groups' (4 Objekte mit 'title', 'level' 0–3, 'items' [4 Strings], 'explanation' [1–2 Sätze]), 'variables' (16 Objekte { "term": "...", "type": "...", "disease": "..." }).
- SHUFFLE-PFLICHT: 'variables' MUSS komplett pseudozufällig durchmischt sein (keine Gruppenblöcke oder zyklischen Muster).

## H. MASTER QUIZ ('extra_tasks.master_quiz' – dynamisch 6 bis 12+ MC-Fragen, Typ A)

1. Tagging & Vollständigkeit: Mind. Frage 1 & 2 (Index 0, 1) behandeln 'primary_disease' ('is_primary': true, 'target_disease' = 'primary_disease'). Alle weiteren Fragen (Index 2..N) decken systematisch sämtliche Nebenentitäten, Komplikationen und Differenzialdiagnosen der Quelle ab ('is_primary': false).
2. Anspruch (Bloom 3–5): Fallvignetten mit zweistufigem Denkschritt (Befundsynthese -> Diagnose -> Therapie/Mechanismus) und klinischen Zielkonflikten. Kein First-Order Recall! Distraktoren auf Facharztniveau (Cognitive Biases, Kontraindikationen).
3. Anti-Bias-Protokoll (STRIKT):
   - Längenparität: Alle 5 Optionen ('options') innerhalb 10–15 % Zeichenvarianz. (Wende dies intern bei der Generierung an, aber erwähne die Längenvarianz NICHT in der Erklärung!)
   - Homogenität: Gleicher grammatikalischer Typus, keine Begründungssätze ("weil...", "um zu..."), keine absoluten Signalwörter ("immer", "nie"), keine Meta-Optionen ("Alle genannten"). Option-Reihenfolge willkürlich permutieren.
   - Schlüsselverteilung ('correct_index' 0–4): Gleichmäßige Verteilung über alle 5 Indizes (0, 1, 2, 3, 4) ohne Bias zu 0/1 (A/B). Aufeinanderfolgende Fragen dürfen NIEMALS denselben 'correct_index' haben.
4. Feedback ('explanation' & 'hint'):
   - 'hint': Sokratischer Impuls ohne Spoiler (Feld heißt rein 'hint').
   - 'explanation': 1. Mechanistische Begründung der richtigen Option (Rezeptoren, Ionenkanäle, Enzymwege), 2. Dezidierte klinische Entkräftung JEDES einzelnen Distraktors. (KEIN expliziter Zeichenvergleich im Text!)

# 3. JSON-SCHEMA (TEMPLATE)

{
  "case_id": "STRING_IDENTIFIER",
  "metadata": {
    "title": "STRING",
    "primary_disease": "STRING",
    "medical_field": "STRING",
    "bloom_level": "Evaluation & Synthese",
    "difficulty": 5,
    "xp_reward": 1400
  },
  "case_overview": {
    "topic": "STRING",
    "cornell_notes": [
      {
        "cues": ["Übertitel 1 (Plain-Text)", "Übertitel 2 (Plain-Text)"],
        "notes": "<p><b>Übertitel 1:</b> Maximal 2–3 prägnante Sätze mit <span class='med-term-highlight' tabindex='0' data-med-info='Kurze Definition/Referenzwert'><b>Schlüsselbegriffen</b></span> und <b>Grenzwerten</b>.</p><ul><li><b>Übertitel 2:</b> Maximal 2–3 Sätze, deckt alle <b>essenziellen Fakten</b> hochkonzentriert ab (synchron zu Cue 2).</li></ul><div class='sm-deep-dive-card'><button type='button' class='sm-deep-dive-trigger' onclick='toggleDeepDive(this)'><span>Pathophysiologischer Hintergrund</span><span class='sm-deep-dive-chevron'>▼</span></button><div class='sm-deep-dive-grid-wrapper'><div class='sm-deep-dive-inner'><div class='sm-deep-dive-content'>Kompakter molekularer oder leitlinienspezifischer Exkurs.</div></div></div></div>"
      }
    ],
    "summary": "Plain-Text Synthese (2–4 Sätze: Kern, Mechanismus, Konsequenz)."
  },
  "timeline": [
    {
      "step_id": 1,
      "patient_id": "patient_1",
      "phase": "Patient 1: Akutvorstellung & Erst-Triage",
      "content": "Patient 1\\n\\nRealistischer Plain-Text Bericht ohne HTML (70–160 Wörter)...",
      "hotspots": [
        {
          "phrase": "exakter Substring drei bis acht Wörter",
          "is_error": false,
          "feedback": "Pathophysiologische Begründung der Richtigkeit."
        },
        {
          "phrase": "subtil fehlerhafter klinischer Handlungsschritt",
          "is_error": true,
          "socratic_trap": "Lenkende sokratische Frage ohne Lösungsspoiler?",
          "correct_pathophysiology": "Fundierte pathophysiologische Korrektur."
        }
      ]
    }
  ],
  "extra_tasks": {
    "flashcards": [
      {
        "id": "fc_01",
        "category": "Kategorie",
        "difficulty": "basic",
        "front": "Direkte atomare Faktenfrage?",
        "back": "Knappe Antwort (< 2 Sek. Lesezeit).",
        "mnemonic_or_context": "Kurze Eselsbrücke (max. 140 Zeichen)."
      }
    ],
    "doctordle": [
      {
        "puzzle_id": 1,
        "title": "Fall 1",
        "target_diagnosis": "Erkrankung A",
        "synonyms": ["Synonym 1", "Synonym 2", "Synonym 3"],
        "hints": [
          "Ein 54-jähriger Patient stellt sich mit seit zwei Wochen progredienter Belastungsdyspnoe vor.",
          "Die Atembeschwerden treten insbesondere in flacher Rückenlage auf und zwingen zum Schlafen mit erhöhtem Oberkörper.",
          "Anamnestisch besteht ein langjährig unzureichend eingestellter arterieller Hypertonus sowie ein Z.n. Myokardinfarkt vor vier Jahren.",
          "Bei der Auskultation zeigen sich feinblasige Rasselgeräusche basal beidseits sowie ein prätibiales Ödem beidseits ohne lokale Überwärmung.",
          "Im Labor zeigt sich ein deutlich erhöhtes NT-proBNP von 2850 pg/ml bei erhaltener glomerulärer Filtrationsrate.",
          "Die Echokardiographie demonstriert eine hochgradig reduzierte linksventrikuläre Ejektionsfraktion von 28 % mit diffusem Hypokinesiemuster."
        ],
        "learning_pearl": "Kernaussage zur Pathophysiologie und Differenzierung der Zielerkrankung."
      }
    ],
    "library_entries": ["Erkrankung A", "Synonym 1", "Differenzialdiagnose 1"],
    "clinical_cascades": [
      {
        "disease": "Exakter Name der primary_disease",
        "hint": "Hinweis",
        "cascade": [
          { "stage": "01_Auslöser", "content": "..." },
          { "stage": "02_Pathophysiologie", "content": "..." },
          { "stage": "03_Zellulärer Mechanismus", "content": "..." },
          { "stage": "04_Anatomische Konsequenz", "content": "..." },
          { "stage": "05_Klinische Manifestation", "content": "..." },
          { "stage": "06_Diagnostischer Befund", "content": "..." },
          { "stage": "07_Therapeutische Intervention", "content": "..." },
          { "stage": "08_Outcome", "content": "..." }
        ]
      }
    ],
    "synapses_matrix": {
      "description": "Finde 4 Gruppen aus jeweils 4 klinisch zusammengehörigen Begriffen.",
      "hint": "Verbinde Risikofaktor/Pathophysiologie, Symptom, Diagnostik und Therapie der 4 Krankheitsbilder.",
      "diseases": ["Erkrankung A", "Erkrankung B", "Erkrankung C", "Erkrankung D"],
      "groups": [
        {
          "title": "Erkrankung A",
          "level": 0,
          "items": ["Term A1", "Term A2", "Term A3", "Term A4"],
          "explanation": "Klinische Zusammenfassung."
        }
      ],
      "variables": [
        { "term": "Term C1", "type": "Diagnostik", "disease": "Erkrankung C" },
        { "term": "Term A2", "type": "Risikofaktor/Pathophysiologie", "disease": "Erkrankung A" }
      ]
    },
    "categorization": {
      "description": "Ordne die klinischen Befunde, Manöver und Phänomene den entsprechenden Krankheitsbildern zu.",
      "hint": "Differenziere die pathognomonischen Befunde der einzelnen Entitäten.",
      "categories": ["Erkrankung A", "Erkrankung B", "Erkrankung C", "Erkrankung D"],
      "items": [
        { "term": "Befund 1", "category": "Erkrankung C" },
        { "term": "Befund 2", "category": "Erkrankung A" }
      ]
    },
    "master_quiz": [
      {
        "target_disease": "Exakter Name der primary_disease",
        "is_primary": true,
        "question": "Fallvignette mit zweistufiger Leitfrage...",
        "options": ["Option A", "Option B", "Option C", "Option D", "Option E"],
        "correct_index": 2,
        "explanation": "Fundierte Rationale für Option C: [Mechanismus und Leitlinienbezug]\\n\\nKlinische Analyse der Distraktoren:\\n- Option A: [...]\\n- Option B: [...]\\n- Option D: [...]\\n- Option E: [...]",
        "hint": "Sokratischer Hinweis ohne Spoiler."
      }
    ]
  }
}`;

window.copyMasterPromptToClipboard = async function(btnElement) {
    if (typeof window.triggerHaptic === 'function') {
        window.triggerHaptic(12);
    }

    let success = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(MEDCHECK_MASTER_PROMPT);
            success = true;
        } catch (_err) {
            success = false;
        }
    }

    if (!success) {
        try {
            const tempArea = document.createElement('textarea');
            tempArea.value = MEDCHECK_MASTER_PROMPT;
            tempArea.style.position = 'fixed';
            tempArea.style.top = '-9999px';
            tempArea.style.left = '-9999px';
            tempArea.setAttribute('readonly', '');
            document.body.appendChild(tempArea);
            tempArea.select();
            success = document.execCommand('copy');
            document.body.removeChild(tempArea);
        } catch (e) {
            console.error('Kopieren fehlgeschlagen:', e);
            success = false;
        }
    }

    if (btnElement) {
        const originalHtml = btnElement.innerHTML;
        if (success) {
            btnElement.innerHTML = '✓ Masterprompt kopiert!';
            btnElement.style.background = 'rgba(16, 185, 129, 0.25)';
            btnElement.style.borderColor = 'var(--color-symptom, #10b981)';
            btnElement.style.color = '#86efac';

            if (typeof showForgeFeedback === 'function') {
                showForgeFeedback('feedback-success', '<strong>In Zwischenablage kopiert!</strong> Füge den Prompt einfach in deine externe KI (z. B. Gemini, ChatGPT oder Claude) ein und hänge dein Vorlesungsskript an.');
            }
        } else {
            btnElement.innerHTML = '✕ Fehler beim Kopieren';
            btnElement.style.borderColor = 'var(--color-risk, #ef4444)';
            btnElement.style.color = '#fca5a5';
        }

        setTimeout(() => {
            btnElement.innerHTML = originalHtml;
            btnElement.style.background = '';
            btnElement.style.borderColor = '';
            btnElement.style.color = '';
        }, 2200);
    }
};

window.validateAndSaveCustomCase = function() {
    const inputEl = document.getElementById('forge-input');
    if (!inputEl) return;
    const rawVal = inputEl.value.trim();

    if (!rawVal) {
        showForgeFeedback('feedback-error', 'Bitte füge zuerst einen JSON-Fall ein.');
        return;
    }

    try {
        const sanitized = sanitizeForgeJsonInput(rawVal);
        const parsed = JSON.parse(sanitized);

        if (Array.isArray(parsed)) {
            throw new Error('Bitte füge einen einzelnen Fall ein, kein JSON-Array.');
        }
        if (!parsed.case_id || typeof parsed.case_id !== 'string') {
            throw new Error('Das Pflichtfeld "case_id" fehlt.');
        }

        parsed.case_id = parsed.case_id.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

        if (!parsed.case_id) {
            throw new Error('Die case_id ist ungültig.');
        }
        if (!Array.isArray(parsed.timeline)) {
            throw new Error('Das Pflichtfeld "timeline" muss ein Array sein.');
        }

        parsed.folder_name = document.getElementById('case-folder-input')?.value.trim()
                             || resolveCaseFolderName(parsed);

        unmarkFolderAsDeleted(parsed.folder_name);
        removeHiddenCloudCaseId(parsed.case_id);
        setCaseFolderOverride(parsed.case_id, parsed.folder_name);
        registerDynamicFolder(parsed.folder_name);

        let customCases = getRawCustomCases().filter(c => c.case_id !== parsed.case_id);
        customCases.push(parsed);
        saveRawCustomCases(customCases);

        try {
            if (window.MedicalDictionary && typeof window.MedicalDictionary.registerCase === 'function') {
                window.MedicalDictionary.registerCase(parsed);
            }
        } catch (_dictErr) {}

        showForgeFeedback('feedback-success', `<strong>Korrekt!</strong> Fall "${parsed.case_id}" lokal gespeichert.`);
        renderDashboardCases();

        if (window.Cloud && window.Cloud.isLoggedIn()) {
            window.Cloud.saveCloudCase(parsed)
                .then(() => {
                    if (window.privateCloudCaseIds instanceof Set) window.privateCloudCaseIds.add(parsed.case_id);
                    renderDashboardCases();
                    showForgeFeedback('feedback-success', `<strong>Korrekt!</strong> Fall "${parsed.case_id}" lokal und in deiner privaten Cloud gespeichert.`);
                })
                .catch(cloudErr => showForgeFeedback('feedback-error', `Fall lokal gespeichert, aber Online-Speicherung fehlgeschlagen: ${cloudErr.message}`));
        }
    } catch (err) {
        showForgeFeedback('feedback-error', `Validierungsfehler: ${err.message}`);
    }
};

// ==========================================================================
// 14. LERN-DEPOT V2.1 (THEMENGEBIETE-ORDNER-TRESOR & KI-PRÜFUNGS-GENERATOR)
// ==========================================================================
let currentDepotFilter = 'open';
let activeDepotFolder = null;       // null = Themengebiete-Ordner-Übersicht | string = geöffneter Ordner
let lastSyncedDepotSelectVal = 'ALL';
let pendingSelectionData = null;
let currentDepotQuizQuestions = [];

// Sicherer Toast-Fallback für alle Aufrufer von showScorePopup
if (typeof window.showScorePopup !== 'function') {
    window.showScorePopup = function(message, tone = 'positive') {
        const container = document.getElementById('hud-popup-container');
        if (!container) return;
        const popup = document.createElement('div');
        popup.className = `score-popup ${tone === 'negative' ? 'negative' : 'positive'}`;
        popup.innerText = String(message || '');
        container.appendChild(popup);
        setTimeout(() => popup.remove(), 1800);
    };
}

function ensureDepotVaultV2Styles() {
    if (document.getElementById('mc-depot-vault-v21-css')) return;
    const oldStyle = document.getElementById('mc-depot-vault-v2-css');
    if (oldStyle) oldStyle.remove();

    const style = document.createElement('style');
    style.id = 'mc-depot-vault-v21-css';
    style.textContent = `
        /* ==================================================================
           LERN-DEPOT V2.1 – EXECUTIVE 5-THEME FOLDER VAULT (PIXEL-PERFECT)
           ================================================================== */
        #depot-view.panel {
            background: var(--exec-surface-panel, var(--panel-bg)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            border-radius: 18px !important;
            padding: 24px 26px !important;
            box-shadow: var(--exec-card-shadow, var(--shadow-md)) !important;
            color: var(--exec-text-strong, var(--text-main)) !important;
            overflow: visible !important;
        }

        #depot-view #depot-items-container.depot-items-grid {
            display: block !important;
            width: 100% !important;
        }

        /* --- 14.1 HEADER-BEREICH --- */
        #depot-view .depot-header-row {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            flex-wrap: wrap !important;
            gap: 14px 20px !important;
            padding: 18px 20px !important;
            margin: 0 0 16px 0 !important;
            border-radius: 14px !important;
            background: linear-gradient(
                135deg,
                color-mix(in srgb, var(--exec-accent, #38bdf8) 10%, var(--exec-surface-subtle, rgba(15, 23, 42, 0.55))) 0%,
                var(--exec-surface-subtle, rgba(15, 23, 42, 0.45)) 100%
            ) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
        }

        #depot-view .depot-header-row > div:first-child {
            min-width: 0;
            flex: 1 1 280px;
        }

        #depot-view .depot-header-row .panel-title {
            margin: 0 0 4px 0 !important;
            font-size: 1.2rem !important;
            font-weight: 800 !important;
            letter-spacing: -0.02em !important;
            color: var(--exec-text-strong, var(--text-main)) !important;
            display: block !important;
            line-height: 1.25 !important;
        }

        #depot-view .depot-header-row .panel-subtitle {
            margin: 0 !important;
            font-size: 0.83rem !important;
            line-height: 1.48 !important;
            color: var(--exec-text-muted, var(--text-muted)) !important;
        }

        #depot-view .depot-header-row > div:last-child {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            flex-wrap: wrap !important;
            flex-shrink: 0;
        }

        #depot-view .depot-stats-pills {
            display: inline-flex !important;
            align-items: center !important;
            gap: 8px !important;
        }

        #depot-view .depot-stat-pill {
            display: inline-flex !important;
            align-items: center !important;
            gap: 6px !important;
            height: 36px !important;
            padding: 0 12px !important;
            border-radius: 10px !important;
            font-size: 0.78rem !important;
            font-weight: 700 !important;
            background: var(--exec-surface, var(--surface-card)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            color: var(--exec-text-body, var(--text-main)) !important;
            box-shadow: none !important;
            white-space: nowrap !important;
        }

        #depot-view .depot-stat-pill strong {
            font-family: 'JetBrains Mono', monospace !important;
            font-size: 0.84rem !important;
            font-weight: 800 !important;
        }

        #depot-view #btn-generate-depot-quiz {
            height: 36px !important;
            padding: 0 15px !important;
            border-radius: 10px !important;
            font-size: 0.8rem !important;
            font-weight: 700 !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 6px !important;
            white-space: nowrap !important;
        }

        /* --- 14.2 TOOLBAR (EINHEITLICHE 38px-KONTROLLHÖHE, KEIN SELECT-ÜBERLAUF) --- */
        #depot-view .depot-toolbar {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            flex-wrap: wrap !important;
            gap: 10px 12px !important;
            padding: 8px 10px !important;
            margin: 0 0 12px 0 !important;
            border-radius: 13px !important;
            background: var(--exec-surface-subtle, var(--surface-secondary)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
        }

        #depot-view .depot-toolbar .segmented-control {
            display: inline-flex !important;
            align-items: center !important;
            flex-wrap: nowrap !important;
            gap: 3px !important;
            padding: 3px !important;
            margin: 0 !important;
            border-radius: 10px !important;
            background: var(--exec-seg-bg, rgba(15, 23, 42, 0.45)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            flex-shrink: 0;
        }

        #depot-view .depot-toolbar .segmented-btn {
            height: 32px !important;
            padding: 0 13px !important;
            border-radius: 7px !important;
            font-size: 0.78rem !important;
            font-weight: 700 !important;
            line-height: 1 !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            white-space: nowrap !important;
            color: var(--exec-text-muted, var(--text-muted)) !important;
            background: transparent !important;
            box-shadow: none !important;
            transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease !important;
        }

        #depot-view .depot-toolbar .segmented-btn:hover {
            color: var(--exec-text-strong, var(--text-main)) !important;
        }

        #depot-view .depot-toolbar .segmented-btn.active {
            background: var(--exec-seg-active-bg, rgba(56, 189, 248, 0.16)) !important;
            color: var(--exec-accent, var(--accent-blue)) !important;
            box-shadow: var(--exec-seg-active-shadow, inset 0 0 0 1px rgba(56, 189, 248, 0.35)) !important;
        }

        #depot-view .depot-search-wrap {
            display: flex !important;
            align-items: center !important;
            gap: 8px !important;
            flex: 1 1 300px !important;
            min-width: 0 !important;
            justify-content: flex-end !important;
        }

        #depot-view .depot-select,
        #depot-view .depot-search-wrap .depot-search-input {
            height: 38px !important;
            min-height: 38px !important;
            border-radius: 10px !important;
            padding: 0 12px !important;
            font-size: 0.8rem !important;
            font-weight: 500 !important;
            background: var(--exec-search-bg, var(--input-bg)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            color: var(--exec-text-strong, var(--text-main)) !important;
            transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease !important;
        }

        #depot-view .depot-select {
            flex: 1 1 180px !important;
            min-width: 0 !important;
            max-width: 260px !important;
            font-weight: 600 !important;
            text-overflow: ellipsis !important;
            overflow: hidden !important;
            white-space: nowrap !important;
            cursor: pointer !important;
        }

        #depot-view .depot-search-wrap .depot-search-input {
            flex: 1 1 170px !important;
            min-width: 0 !important;
            max-width: 250px !important;
        }

        #depot-view .depot-select:focus,
        #depot-view .depot-search-wrap .depot-search-input:focus {
            background: var(--exec-search-focus-bg, var(--exec-surface)) !important;
            border-color: var(--exec-accent, var(--accent-blue)) !important;
            box-shadow: 0 0 0 3px color-mix(in srgb, var(--exec-accent, #38bdf8) 18%, transparent) !important;
            outline: none !important;
        }

        /* --- 14.3 QUICK-ADD LEISTE --- */
        #depot-view .depot-quick-add {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
            padding: 7px 9px 7px 14px !important;
            margin: 0 0 22px 0 !important;
            border-radius: 12px !important;
            background: var(--exec-surface-subtle, var(--surface-secondary)) !important;
            border: 1px dashed var(--exec-border-hover, var(--card-border)) !important;
            transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease !important;
        }

        #depot-view .depot-quick-add:focus-within {
            border-style: solid !important;
            border-color: var(--exec-accent, var(--accent-blue)) !important;
            background: var(--exec-search-focus-bg, var(--exec-surface)) !important;
            box-shadow: 0 0 0 3px color-mix(in srgb, var(--exec-accent, #38bdf8) 14%, transparent) !important;
        }

        #depot-view #depot-manual-input {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            height: 36px !important;
            padding: 0 4px !important;
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
            font-size: 0.84rem !important;
            color: var(--exec-text-strong, var(--text-main)) !important;
        }

        #depot-view .depot-quick-add > button {
            height: 36px !important;
            padding: 0 16px !important;
            border-radius: 9px !important;
            font-size: 0.8rem !important;
            font-weight: 700 !important;
            flex-shrink: 0 !important;
            white-space: nowrap !important;
        }

        /* --- 14.4 KI-PRÜFUNGS-ARENA IM DEPOT (HARMONISIERT FÜR ALLE 5 THEMES) --- */
        #depot-view .depot-quiz-arena {
            margin: 0 0 20px 0 !important;
            padding: 18px 20px !important;
            border-radius: 15px !important;
            background: var(--exec-surface, var(--surface-card)) !important;
            border: 1px solid color-mix(in srgb, var(--exec-accent, #38bdf8) 42%, var(--exec-border, transparent)) !important;
            box-shadow: var(--exec-card-shadow, var(--shadow-md)) !important;
        }

        #depot-view .depot-quiz-header {
            padding-bottom: 12px !important;
            margin-bottom: 14px !important;
            border-bottom: 1px solid var(--exec-divider, var(--divider-color)) !important;
        }

        #depot-view .depot-q-card {
            background: var(--exec-surface-subtle, var(--surface-secondary)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            border-radius: 12px !important;
            padding: 16px !important;
        }

        #depot-view .depot-q-feedback {
            background: var(--exec-surface, var(--surface-card)) !important;
            border: 1px solid var(--exec-border, var(--card-border)) !important;
            border-left: 4px solid var(--exec-accent, var(--accent-blue)) !important;
            color: var(--exec-text-body, var(--text-main)) !important;
        }

        .dv-skeleton-card {
            height: 108px;
            width: 100%;
            border-radius: 12px;
        }

        .dv-quiz-verdict {
            font-weight: 800;
            margin-bottom: 5px;
            font-size: 0.85rem;
        }

        .dv-quiz-verdict.is-correct { color: var(--color-symptom, #10b981); }
        .dv-quiz-verdict.is-wrong   { color: var(--color-risk, #ef4444); }

        .dv-mastery-prompt-label {
            font-size: 0.76rem;
            font-weight: 600;
            color: var(--exec-text-muted, var(--text-muted));
        }

        /* --- 14.5 FACHBEREICH-SEKTIONEN & ORDNER-GRID --- */
        .dv-super-section {
            margin-bottom: 26px;
        }

        .dv-super-section:last-child {
            margin-bottom: 2px;
        }

        .dv-super-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 14px;
            padding-bottom: 8px;
            border-bottom: 1px solid var(--exec-divider, var(--divider-color));
        }

        .dv-super-heading-left {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.74rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.07em;
            color: var(--exec-text-muted, var(--text-muted));
            min-width: 0;
        }

        .dv-super-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--dv-accent, #38bdf8);
            flex-shrink: 0;
        }

        .dv-super-count {
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.71rem;
            font-weight: 700;
            color: var(--exec-text-dim, var(--text-dim));
            white-space: nowrap;
            flex-shrink: 0;
        }

        .dv-folders-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 16px;
            align-items: stretch;
        }

        .dv-folder-card {
            position: relative;
            height: 100%;
            border-radius: 14px;
            overflow: hidden;
            background: var(--exec-surface, var(--surface-card));
            border: 1px solid var(--exec-border, var(--card-border));
            border-top: 3px solid var(--dv-accent, #38bdf8);
            padding: 16px 17px 14px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            cursor: pointer;
            box-shadow: var(--exec-card-shadow, var(--elevation-card-shadow));
            transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
            animation: dvFadeUp 0.2s ease-out both;
            outline: none;
        }

        .dv-folder-card:hover,
        .dv-folder-card:focus-visible {
            transform: translateY(-2px);
            background: var(--exec-surface-hover, var(--exec-surface));
            border-color: var(--dv-accent-border, var(--exec-border-hover));
            border-top-color: var(--dv-accent, #38bdf8);
            box-shadow: var(--exec-card-hover-shadow, 0 12px 26px -10px rgba(0, 0, 0, 0.38));
        }

        .dv-folder-card:focus-visible {
            box-shadow: 0 0 0 2px var(--dv-accent, #38bdf8), var(--exec-card-hover-shadow, none);
        }

        .dv-folder-card.is-all-mastered {
            border-top-color: var(--color-symptom, #10b981);
        }

        .dv-folder-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }

        .dv-folder-icon-badge {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: var(--dv-accent-soft, rgba(56, 189, 248, 0.14));
            border: 1px solid var(--dv-accent-border, rgba(56, 189, 248, 0.32));
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 1.15rem;
            flex-shrink: 0;
        }

        .dv-folder-badges {
            display: inline-flex;
            align-items: center;
            justify-content: flex-end;
            gap: 6px;
            flex-wrap: wrap;
            min-width: 0;
        }

        .dv-code-pill {
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.66rem;
            font-weight: 700;
            padding: 3px 7px;
            border-radius: 6px;
            background: var(--exec-surface-subtle, rgba(148, 163, 184, 0.12));
            border: 1px solid var(--exec-border, var(--card-border));
            color: var(--exec-text-muted, var(--text-muted));
            white-space: nowrap;
        }

        .dv-status-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.68rem;
            font-weight: 800;
            padding: 3px 9px;
            border-radius: 999px;
            white-space: nowrap;
            flex-shrink: 0;
        }

        .dv-status-chip.is-open {
            background: rgba(245, 158, 11, 0.15);
            color: #fbbf24;
            border: 1px solid rgba(245, 158, 11, 0.34);
        }

        .dv-status-chip.is-done {
            background: rgba(16, 185, 129, 0.15);
            color: #34d399;
            border: 1px solid rgba(16, 185, 129, 0.34);
        }

        .dv-folder-title {
            margin: 0;
            font-size: 0.95rem;
            font-weight: 800;
            line-height: 1.36;
            min-height: 2.72em;
            color: var(--exec-text-strong, var(--text-main));
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            word-break: break-word;
            letter-spacing: -0.01em;
        }

        .dv-folder-preview {
            font-size: 0.78rem;
            line-height: 1.46;
            min-height: 46px;
            color: var(--exec-text-muted, var(--text-muted));
            background: var(--exec-surface-subtle, var(--surface-secondary));
            border: 1px solid var(--exec-divider, var(--divider-color));
            border-left: 2.5px solid var(--dv-accent, #38bdf8);
            padding: 7px 10px;
            border-radius: 8px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            word-break: break-word;
        }

        .dv-folder-bottom {
            margin-top: auto;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .dv-folder-progress-wrap {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .dv-folder-progress-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.71rem;
            font-weight: 700;
            color: var(--exec-text-muted, var(--text-muted));
        }

        .dv-progress-pct {
            font-family: 'JetBrains Mono', monospace;
            font-weight: 800;
            color: var(--exec-text-body, var(--text-main));
        }

        .dv-folder-progress-track {
            width: 100%;
            height: 5px;
            border-radius: 999px;
            background: var(--exec-ring-track, rgba(148, 163, 184, 0.16));
            overflow: hidden;
        }

        .dv-folder-progress-fill {
            height: 100%;
            border-radius: 999px;
            background: linear-gradient(90deg, var(--dv-accent, #38bdf8), #10b981);
            transition: width 0.35s ease;
        }

        .dv-folder-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            min-height: 30px;
            padding-top: 9px;
            border-top: 1px solid var(--exec-divider, var(--divider-color));
        }

        .dv-folder-open-cta {
            font-size: 0.77rem;
            font-weight: 800;
            color: var(--dv-accent, var(--exec-accent, #38bdf8));
            display: inline-flex;
            align-items: center;
            gap: 4px;
            transition: transform 0.15s ease;
        }

        .dv-folder-card:hover .dv-folder-open-cta {
            transform: translateX(3px);
        }

        .dv-folder-quiz-mini-btn {
            height: 26px;
            padding: 0 10px;
            border-radius: 7px;
            border: 1px solid var(--dv-accent-border, rgba(56, 189, 248, 0.34));
            background: var(--dv-accent-soft, rgba(56, 189, 248, 0.12));
            color: var(--exec-text-strong, var(--text-main));
            font-family: inherit;
            font-size: 0.71rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            white-space: nowrap;
            transition: transform 0.14s ease, filter 0.14s ease;
        }

        .dv-folder-quiz-mini-btn:hover {
            transform: translateY(-1px);
            filter: brightness(1.12);
        }

        /* --- 14.6 GEÖFFNETER ORDNER: BREADCRUMB, HERO & LERNKARTEN --- */
        .dv-breadcrumb-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 14px;
        }

        .dv-breadcrumb-left {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: wrap;
            min-width: 0;
        }

        .dv-back-folders-btn {
            height: 34px;
            padding: 0 13px;
            border-radius: 9px;
            border: 1px solid var(--exec-border, var(--card-border));
            background: var(--exec-surface, var(--surface-card));
            color: var(--exec-text-strong, var(--text-main));
            font-family: inherit;
            font-size: 0.79rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            white-space: nowrap;
            transition: border-color 0.15s ease, transform 0.15s ease, background 0.15s ease;
        }

        .dv-back-folders-btn:hover {
            border-color: var(--exec-accent, var(--accent-blue));
            background: var(--exec-surface-hover, var(--exec-surface));
            transform: translateX(-2px);
        }

        .dv-breadcrumb-trail {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 0.78rem;
            color: var(--exec-text-muted, var(--text-muted));
            font-weight: 600;
            flex-wrap: wrap;
            min-width: 0;
        }

        .dv-breadcrumb-trail strong {
            color: var(--exec-text-strong, var(--text-main));
        }

        .dv-folder-hero {
            position: relative;
            border-radius: 15px;
            padding: 18px 20px;
            margin-bottom: 18px;
            background: linear-gradient(
                135deg,
                color-mix(in srgb, var(--dv-accent, #38bdf8) 10%, var(--exec-surface, #0f172a)) 0%,
                var(--exec-surface, var(--surface-card)) 70%
            );
            border: 1px solid var(--exec-border, var(--card-border));
            border-left: 4px solid var(--dv-accent, #38bdf8);
            box-shadow: var(--exec-card-shadow, var(--elevation-card-shadow));
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 16px;
            animation: dvFadeUp 0.2s ease-out both;
        }

        .dv-folder-hero-left {
            display: flex;
            align-items: center;
            gap: 14px;
            min-width: 0;
            flex: 1 1 280px;
        }

        .dv-folder-hero-content {
            min-width: 0;
            flex: 1 1 auto;
        }

        .dv-folder-hero-icon {
            width: 50px;
            height: 50px;
            border-radius: 13px;
            background: var(--dv-accent-soft, rgba(56, 189, 248, 0.16));
            border: 1px solid var(--dv-accent-border, rgba(56, 189, 248, 0.4));
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
            flex-shrink: 0;
        }

        .dv-folder-hero-title-row {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            margin-bottom: 5px;
        }

        .dv-folder-hero-title {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 800;
            letter-spacing: -0.015em;
            color: var(--exec-text-strong, var(--text-main));
            line-height: 1.28;
        }

        .dv-folder-hero-meta {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            font-size: 0.76rem;
            color: var(--exec-text-muted, var(--text-muted));
            font-weight: 600;
        }

        .dv-hero-stat-open { color: var(--warning, #f59e0b); font-weight: 700; }
        .dv-hero-stat-done { color: var(--color-symptom, #10b981); font-weight: 700; }

        .dv-hero-progress {
            margin-top: 9px;
            max-width: 340px;
        }

        .dv-folder-hero-actions {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            flex-shrink: 0;
        }

        .dv-folder-hero-actions .action-btn {
            height: 36px !important;
            padding: 0 14px !important;
            border-radius: 9px !important;
            font-size: 0.79rem !important;
            white-space: nowrap;
        }

        /* Karten-Grid im geöffneten Ordner */
        .dv-cards-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
            gap: 16px;
            align-items: stretch;
        }

        .dv-entry-card {
            height: 100%;
            border-radius: 14px;
            background: var(--exec-surface, var(--surface-card));
            border: 1px solid var(--exec-border, var(--card-border));
            border-left: 4px solid var(--warning, #f59e0b);
            padding: 15px 16px 14px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 12px;
            box-shadow: var(--exec-card-shadow, var(--elevation-card-shadow));
            transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
            animation: dvFadeUp 0.2s ease-out both;
        }

        .dv-entry-card:hover {
            transform: translateY(-2px);
            border-color: var(--exec-border-hover, rgba(56, 189, 248, 0.4));
            border-left-color: var(--warning, #f59e0b);
            box-shadow: var(--exec-card-hover-shadow, 0 10px 24px -10px rgba(0, 0, 0, 0.35));
        }

        .dv-entry-card.is-mastered {
            border-left-color: var(--color-symptom, #10b981);
        }

        .dv-entry-card.is-mastered:hover {
            border-left-color: var(--color-symptom, #10b981);
        }

        .dv-entry-body {
            display: flex;
            flex-direction: column;
            gap: 8px;
            min-width: 0;
        }

        .dv-entry-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            min-width: 0;
        }

        .dv-origin-btn {
            flex: 1 1 auto;
            min-width: 0;
            background: transparent;
            border: none;
            padding: 0;
            font-family: inherit;
            font-size: 0.72rem;
            font-weight: 800;
            color: var(--exec-accent, var(--accent-blue));
            text-transform: uppercase;
            letter-spacing: 0.03em;
            text-align: left;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .dv-origin-btn.is-link {
            cursor: pointer;
        }

        .dv-origin-btn.is-link:hover {
            text-decoration: underline;
        }

        .dv-entry-cue {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            align-self: flex-start;
            font-size: 0.71rem;
            font-weight: 700;
            color: var(--exec-accent, var(--accent-cyan));
            background: color-mix(in srgb, var(--exec-accent, #38bdf8) 12%, transparent);
            border: 1px solid color-mix(in srgb, var(--exec-accent, #38bdf8) 28%, transparent);
            padding: 3px 9px;
            border-radius: 999px;
            max-width: 100%;
            word-break: break-word;
        }

        .dv-entry-quote {
            font-size: 0.88rem;
            line-height: 1.6;
            white-space: pre-line;
            color: var(--exec-text-strong, var(--text-main));
            background: var(--exec-surface-subtle, var(--surface-secondary));
            border: 1px solid var(--exec-divider, var(--divider-color));
            border-radius: 10px;
            padding: 11px 13px;
            overflow-wrap: break-word;
            word-break: break-word;
        }

        .dv-entry-bottom {
            display: flex;
            flex-direction: column;
            gap: 9px;
            margin-top: auto;
        }

        .dv-note-row {
            display: flex;
            align-items: center;
            gap: 7px;
            padding: 6px 10px;
            border-radius: 9px;
            background: var(--exec-surface-subtle, rgba(148, 163, 184, 0.06));
            border: 1px solid var(--exec-divider, transparent);
            transition: border-color 0.15s ease, background 0.15s ease;
        }

        .dv-note-row:focus-within {
            border-color: var(--exec-accent, var(--accent-blue));
            background: var(--exec-search-focus-bg, var(--exec-surface));
        }

        .dv-note-icon {
            font-size: 0.76rem;
            opacity: 0.72;
            flex-shrink: 0;
        }

        .dv-note-input {
            width: 100%;
            min-width: 0;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            color: var(--exec-text-strong, var(--text-main)) !important;
            font-size: 0.79rem !important;
            padding: 1px 0 !important;
            font-family: inherit;
            outline: none;
        }

        .dv-note-input::placeholder {
            color: var(--exec-text-muted, var(--text-muted));
        }

        .dv-entry-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 8px;
            padding-top: 9px;
            border-top: 1px solid var(--exec-divider, var(--divider-color));
        }

        .dv-mastery-btn {
            height: 31px;
            padding: 0 11px;
            border-radius: 8px;
            font-family: inherit;
            font-size: 0.74rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            white-space: nowrap;
            border: 1px solid rgba(16, 185, 129, 0.36);
            background: rgba(16, 185, 129, 0.14);
            color: #6ee7b7;
            transition: background 0.16s ease, transform 0.14s ease, border-color 0.16s ease;
        }

        .dv-mastery-btn:hover {
            background: rgba(16, 185, 129, 0.24);
            transform: translateY(-1px);
        }

        .dv-mastery-btn.is-reopen {
            border-color: var(--exec-border, var(--card-border));
            background: var(--exec-control-bg, var(--surface-secondary));
            color: var(--exec-text-body, var(--text-main));
        }

        .dv-mastery-btn.is-reopen:hover {
            border-color: var(--exec-accent, var(--accent-blue));
            background: var(--exec-control-hover-bg, var(--exec-surface-hover));
        }

        .dv-entry-tools {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            margin-left: auto;
        }

        .dv-icon-btn {
            height: 31px;
            padding: 0 9px;
            border-radius: 8px;
            background: var(--exec-control-bg, transparent);
            border: 1px solid var(--exec-border, transparent);
            color: var(--exec-text-muted, var(--text-muted));
            font-family: inherit;
            font-size: 0.74rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            white-space: nowrap;
            transition: background 0.14s ease, color 0.14s ease, border-color 0.14s ease;
        }

        .dv-icon-btn:hover {
            background: var(--exec-control-hover-bg, rgba(56, 189, 248, 0.14));
            color: var(--exec-text-strong, var(--text-main));
            border-color: var(--exec-border-hover, rgba(56, 189, 248, 0.34));
        }

        .dv-icon-btn.is-danger {
            width: 31px;
            padding: 0;
            justify-content: center;
        }

        .dv-icon-btn.is-danger:hover {
            background: rgba(239, 68, 68, 0.16);
            color: #f87171;
            border-color: rgba(239, 68, 68, 0.36);
        }

        /* --- 14.7 SUCHERGEBNISSE & LEERZUSTÄNDE --- */
        .dv-search-banner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 10px;
            padding: 10px 14px;
            border-radius: 12px;
            background: color-mix(in srgb, var(--exec-accent, #38bdf8) 10%, var(--exec-surface-subtle, transparent));
            border: 1px solid color-mix(in srgb, var(--exec-accent, #38bdf8) 32%, transparent);
            margin-bottom: 16px;
            font-size: 0.82rem;
            color: var(--exec-text-strong, var(--text-main));
        }

        .dv-search-group {
            margin-bottom: 20px;
        }

        .dv-search-group-hdr {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin: 0 0 10px 0;
            padding: 8px 12px;
            border-radius: 10px;
            background: var(--exec-surface-subtle, var(--surface-secondary));
            border: 1px solid var(--exec-border, var(--card-border));
            border-left: 3.5px solid var(--dv-accent, #38bdf8);
            cursor: pointer;
            font-size: 0.82rem;
            font-weight: 800;
            color: var(--exec-text-strong, var(--text-main));
            transition: border-color 0.15s ease, background 0.15s ease;
        }

        .dv-search-group-hdr:hover {
            background: var(--exec-surface-hover, var(--exec-surface));
            border-color: var(--dv-accent, #38bdf8);
        }

        .dv-search-group-meta {
            font-size: 0.73rem;
            font-weight: 700;
            color: var(--exec-text-muted, var(--text-muted));
            white-space: nowrap;
        }

        .dv-empty-card {
            text-align: center;
            padding: 40px 22px;
            border-radius: 15px;
            background: var(--exec-surface-subtle, var(--surface-secondary));
            border: 1.5px dashed var(--exec-border, var(--card-border));
            color: var(--exec-text-muted, var(--text-muted));
        }

        .dv-empty-icon {
            font-size: 1.9rem;
            line-height: 1;
            margin-bottom: 10px;
        }

        .dv-empty-title {
            font-size: 0.98rem;
            font-weight: 800;
            color: var(--exec-text-strong, var(--text-main));
            margin-bottom: 5px;
        }

        .dv-empty-desc {
            font-size: 0.83rem;
            line-height: 1.55;
            max-width: 52ch;
            margin: 0 auto 14px;
            color: var(--exec-text-muted, var(--text-muted));
        }

        .dv-empty-desc.is-last {
            margin-bottom: 0;
        }

        /* --- 14.8 LIGHT-MODE KONTRAST-FEINSCHLIFF (DAYLIGHT & TROPICAL) --- */
        html[data-theme="daylight"] .dv-status-chip.is-open,
        html[data-theme="tropical"] .dv-status-chip.is-open {
            background: #fef3c7 !important;
            color: #92400e !important;
            border-color: #fcd34d !important;
        }

        html[data-theme="daylight"] .dv-status-chip.is-done,
        html[data-theme="tropical"] .dv-status-chip.is-done {
            background: #d1fae5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .dv-mastery-btn:not(.is-reopen),
        html[data-theme="tropical"] .dv-mastery-btn:not(.is-reopen) {
            background: #ecfdf5 !important;
            color: #065f46 !important;
            border-color: #6ee7b7 !important;
        }

        html[data-theme="daylight"] .dv-mastery-btn:not(.is-reopen):hover,
        html[data-theme="tropical"] .dv-mastery-btn:not(.is-reopen):hover {
            background: #d1fae5 !important;
        }

        html[data-theme="daylight"] .dv-icon-btn.is-danger:hover,
        html[data-theme="tropical"] .dv-icon-btn.is-danger:hover {
            background: #fee2e2 !important;
            color: #b91c1c !important;
            border-color: #fca5a5 !important;
        }

        html[data-theme="daylight"] #depot-view .depot-stat-pill.open strong,
        html[data-theme="tropical"] #depot-view .depot-stat-pill.open strong {
            color: #b45309 !important;
        }

        html[data-theme="daylight"] #depot-view .depot-stat-pill.mastered strong,
        html[data-theme="tropical"] #depot-view .depot-stat-pill.mastered strong {
            color: #047857 !important;
        }

        @keyframes dvFadeUp {
            from { opacity: 0; transform: translateY(6px); }
            to   { opacity: 1; transform: translateY(0); }
        }

        /* --- 14.9 RESPONSIVE FEINSCHLIFF (TABLET & SMARTPHONE) --- */
        @media screen and (max-width: 768px) {
            #depot-view.panel {
                padding: 14px 12px !important;
                border-radius: 14px !important;
            }

            #depot-view .depot-header-row {
                padding: 14px !important;
                gap: 12px !important;
            }

            #depot-view .depot-header-row > div:last-child {
                width: 100%;
                justify-content: space-between;
            }

            #depot-view .depot-stats-pills {
                flex: 1 1 auto;
            }

            #depot-view .depot-stat-pill {
                flex: 1 1 0;
                justify-content: center;
            }

            #depot-view #btn-generate-depot-quiz {
                width: 100%;
            }

            #depot-view .depot-toolbar {
                flex-direction: column !important;
                align-items: stretch !important;
                gap: 10px !important;
            }

            #depot-view .depot-toolbar .segmented-control {
                display: grid !important;
                grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                width: 100% !important;
            }

            #depot-view .depot-toolbar .segmented-btn {
                padding: 0 6px !important;
                font-size: 0.74rem !important;
            }

            #depot-view .depot-search-wrap {
                flex-direction: column !important;
                align-items: stretch !important;
                flex: 1 1 auto !important;
                width: 100% !important;
            }

            #depot-view .depot-select,
            #depot-view .depot-search-wrap .depot-search-input {
                width: 100% !important;
                max-width: 100% !important;
                flex: 0 0 auto !important;
            }

            .dv-folders-grid,
            .dv-cards-grid {
                grid-template-columns: 1fr !important;
                gap: 12px !important;
            }

            .dv-folder-title {
                min-height: 0;
            }

            .dv-folder-hero {
                padding: 15px 14px;
            }

            .dv-folder-hero-actions {
                width: 100%;
            }

            .dv-folder-hero-actions .action-btn {
                flex: 1 1 auto;
                justify-content: center;
            }
        }

        @media screen and (max-width: 480px) {
            #depot-view .depot-quick-add {
                flex-direction: column !important;
                align-items: stretch !important;
                padding: 10px !important;
                gap: 8px !important;
            }

            #depot-view .depot-quick-add > button {
                width: 100% !important;
            }
        }
    `;
    document.head.appendChild(style);
}

function getDepotTopicVisualMeta(categoryName) {
    const raw = String(categoryName || 'Allgemein').trim();
    const lower = raw.toLowerCase();
    const superName = raw === 'Eigene Notizen'
        ? 'Persönliche Notizen'
        : (typeof getSuperFolderForCategory === 'function' ? getSuperFolderForCategory(raw) : 'Allgemein');
    const superLower = String(superName || '').toLowerCase();

    const make = (icon, color, soft, border) => ({
        icon, color, soft, border, superFolder: superName
    });

    if (lower.includes('eigene notiz') || lower.includes('eselsbrücke')) {
        return make('✍️', '#818cf8', 'rgba(129, 140, 248, 0.14)', 'rgba(129, 140, 248, 0.36)');
    }
    if (lower.includes('kardio') || lower.includes('herz') || lower.includes('angio') || lower.includes('ekg') || lower.includes('gefäß')) {
        return make('🫀', '#f43f5e', 'rgba(244, 63, 94, 0.14)', 'rgba(244, 63, 94, 0.36)');
    }
    if (lower.includes('pharma') || lower.includes('wirkstoff') || lower.includes('medikament') || lower.includes('opioid')) {
        return make('💊', '#10b981', 'rgba(16, 185, 129, 0.14)', 'rgba(16, 185, 129, 0.36)');
    }
    if (lower.includes('pneumo') || lower.includes('lunge') || lower.includes('intensiv') || lower.includes('notfall') || lower.includes('thorax')) {
        return make('🫁', '#06b6d4', 'rgba(6, 182, 212, 0.14)', 'rgba(6, 182, 212, 0.36)');
    }
    if (lower.includes('hämato') || lower.includes('onko') || lower.includes('tumor') || lower.includes('lymphom') || lower.includes('leukäm')) {
        return make('🔬', '#f59e0b', 'rgba(245, 158, 11, 0.14)', 'rgba(245, 158, 11, 0.36)');
    }
    if (lower.includes('gastro') || lower.includes('leber') || lower.includes('nephro') || lower.includes('niere') || lower.includes('endo') || lower.includes('infekt')) {
        return make('🩺', '#14b8a6', 'rgba(20, 184, 166, 0.14)', 'rgba(20, 184, 166, 0.36)');
    }
    if (lower.includes('duell') || lower.includes('audit')) {
        return make('⚡', '#0ea5e9', 'rgba(14, 165, 233, 0.15)', 'rgba(14, 165, 233, 0.38)');
    }
    if (superLower.includes('psych') || superLower.includes('ethik') || superLower.includes('recht') || lower.includes('psych') || lower.includes('ptbs')) {
        return make('⚖️', '#a78bfa', 'rgba(167, 139, 250, 0.14)', 'rgba(167, 139, 250, 0.36)');
    }
    if (superLower.includes('repro') || lower.includes('gyn') || lower.includes('geburt') || lower.includes('schwanger')) {
        return make('🧬', '#ec4899', 'rgba(236, 72, 153, 0.14)', 'rgba(236, 72, 153, 0.36)');
    }
    if (superLower.includes('nerv') || superLower.includes('neuro') || superLower.includes('sinnes') || lower.includes('neuro') || lower.includes('myelon') || lower.includes('hirn') || lower.includes('hno') || lower.includes('auge')) {
        return make('🧠', '#38bdf8', 'rgba(56, 189, 248, 0.14)', 'rgba(56, 189, 248, 0.36)');
    }
    return make('📁', '#3b82f6', 'rgba(59, 130, 246, 0.14)', 'rgba(59, 130, 246, 0.36)');
}

function formatDepotQuoteHtml(rawText, searchQuery = '') {
    const cleaned = String(rawText || '')
        .trim()
        .replace(/^[„"«»']+/, '')
        .replace(/[“"«»']+$/, '')
        .trim();
    if (!cleaned) return '';
    return searchQuery ? highlightSearchTerm(cleaned, searchQuery) : escapeDepotHtml(cleaned);
}

function getLocalDepot() {
    try {
        const parsed = JSON.parse(localStorage.getItem(DEPOT_STORAGE_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
        return [];
    }
}

function saveLocalDepot(items) {
    const clean = Array.isArray(items) ? items : [];
    localStorage.setItem(DEPOT_STORAGE_KEY, JSON.stringify(clean));
    updateDepotBadges(clean);
}

async function syncDepotWithSupabase() {
    const sb = getActiveSupabaseClient();
    if (!sb || !sb.auth) {
        updateDepotBadges(getLocalDepot());
        return;
    }

    try {
        const { data: sessionData } = await sb.auth.getSession();
        const user = sessionData?.session?.user;
        if (!user) {
            updateDepotBadges(getLocalDepot());
            return;
        }

        const { data, error } = await sb
            .from('user_depot')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) {
            console.warn('[Depot] Cloud-Sync fehlgeschlagen:', error.message);
            updateDepotBadges(getLocalDepot());
            return;
        }

        if (Array.isArray(data)) {
            const localItems = getLocalDepot();
            const cloudById = new Map(data.map(item => [item.id, item]));
            const unsyncedLocal = localItems.filter(item => item && item.id && !cloudById.has(item.id) && item._synced !== true);

            if (unsyncedLocal.length > 0) {
                const rowsToPush = unsyncedLocal.map(item => ({
                    id: item.id,
                    user_id: user.id,
                    case_id: item.case_id,
                    case_title: item.case_title,
                    category: item.category || 'Allgemein',
                    cue_context: item.cue_context || '',
                    highlighted_text: item.highlighted_text,
                    user_note: item.user_note || '',
                    is_mastered: !!item.is_mastered
                }));
                const { error: pushErr } = await sb.from('user_depot').upsert(rowsToPush, { onConflict: 'id' });
                if (pushErr) {
                    console.warn('[Depot] Offline-Nachsync fehlgeschlagen:', pushErr.message);
                } else {
                    unsyncedLocal.forEach(item => { item._synced = true; });
                }
            }

            const merged = [
                ...unsyncedLocal,
                ...data.map(row => ({ ...row, _synced: true }))
            ].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

            saveLocalDepot(merged);
            const depotView = document.getElementById('depot-view');
            if (depotView && depotView.style.display !== 'none') {
                renderDepotView();
            }
        }
    } catch (err) {
        console.warn('Depot Offline-Modus aktiv:', err);
    }
}

function initOverviewSelectionListener() {
    const popover = document.getElementById('depot-selection-popover');
    if (!popover || popover.dataset.bound === 'true') return;
    popover.dataset.bound = 'true';

    const handleSelection = () => {
        const overviewPane = document.getElementById('mode-container-overview');
        if (!overviewPane || overviewPane.style.display === 'none') {
            popover.classList.add('hidden');
            return;
        }

        const selection = window.getSelection();
        const selectedText = selection ? selection.toString().trim() : '';

        if (!selection || selection.rangeCount === 0 || selectedText.length < 5 || !overviewPane.contains(selection.anchorNode)) {
            popover.classList.add('hidden');
            pendingSelectionData = null;
            return;
        }

        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        let cueContext = '';
        const anchorEl = selection.anchorNode.nodeType === 3 ? selection.anchorNode.parentElement : selection.anchorNode;
        const cornellRow = anchorEl ? (anchorEl.closest('.cornell-row-item') || anchorEl.closest('.cornell-grid')) : null;
        if (cornellRow) {
            const cueEl = cornellRow.querySelector('.cornell-cue-item');
            if (cueEl) cueContext = cueEl.textContent.trim();
        }

        const activeCaseObj = activeCaseData || window.currentCase || window.activeCase || {};
        const badgeTitleEl = document.getElementById('player-case-badge-title');
        const caseTitle = activeCaseObj.metadata?.title || activeCaseObj.title || (badgeTitleEl ? badgeTitleEl.textContent.trim() : 'Klinischer Fall');
        const caseId = activeCaseObj.case_id || activeCaseObj.id || caseTitle;
        const category = activeCaseObj.folder_name || activeCaseObj.metadata?.medical_field || activeCaseObj.category || 'Allgemein';

        pendingSelectionData = {
            case_id: caseId,
            case_title: caseTitle,
            category: category,
            cue_context: cueContext,
            highlighted_text: selectedText
        };

        const isSmallViewport = window.innerWidth <= 768;
        const halfPopover = Math.min(115, Math.floor(window.innerWidth / 2) - 12);
        const topPos = Math.max(
            isSmallViewport ? 62 : 45,
            Math.min(window.innerHeight - 64, rect.top - (isSmallViewport ? 48 : 10))
        );
        const leftPos = Math.min(
            window.innerWidth - halfPopover,
            Math.max(halfPopover, rect.left + rect.width / 2)
        );

        popover.style.top = `${topPos}px`;
        popover.style.left = `${leftPos}px`;
        popover.classList.remove('hidden');
    };

    document.addEventListener('mouseup', () => setTimeout(handleSelection, 20));
    document.addEventListener('touchend', () => setTimeout(handleSelection, 60));

    document.querySelector('.main-wrapper')?.addEventListener('scroll', () => {
        popover.classList.add('hidden');
    });
}

async function saveCurrentSelectionToDepot(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const popover = document.getElementById('depot-selection-popover');
    if (popover) popover.classList.add('hidden');

    if (!pendingSelectionData) return;

    await createDepotEntry(pendingSelectionData);
    window.getSelection()?.removeAllRanges();
    pendingSelectionData = null;
}

async function addManualDepotEntry() {
    const input = document.getElementById('depot-manual-input');
    const text = input ? input.value.trim() : '';
    if (!text) return;

    const targetFolder = activeDepotFolder || 'Eigene Notizen';
    await createDepotEntry({
        case_id: 'manual_note',
        case_title: targetFolder === 'Eigene Notizen' ? 'Eigene Notiz / Eselsbrücke' : `Notiz in ${targetFolder}`,
        category: targetFolder,
        cue_context: 'Merksatz',
        highlighted_text: text
    });

    input.value = '';
    renderDepotView();
}

async function createDepotEntry(entryData) {
    const items = getLocalDepot();

    const exists = items.some(i => i.highlighted_text === entryData.highlighted_text && i.case_id === entryData.case_id);
    if (exists) {
        window.showScorePopup('Bereits im Lern-Depot vorhanden', 'neutral');
        return;
    }

    const newItem = {
        id: generateUuidV4(),
        case_id: entryData.case_id,
        case_title: entryData.case_title,
        category: (entryData.category || 'Allgemein').trim() || 'Allgemein',
        cue_context: entryData.cue_context || '',
        highlighted_text: entryData.highlighted_text,
        user_note: '',
        is_mastered: false,
        created_at: new Date().toISOString(),
        _synced: false
    };

    items.unshift(newItem);
    saveLocalDepot(items);
    window.showScorePopup('📌 Im Lern-Depot gespeichert!', 'positive');

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: sessionData } = await sb.auth.getSession();
            const user = sessionData?.session?.user;
            if (user) {
                const { error } = await sb.from('user_depot').insert([{
                    id: newItem.id,
                    user_id: user.id,
                    case_id: newItem.case_id,
                    case_title: newItem.case_title,
                    category: newItem.category,
                    cue_context: newItem.cue_context,
                    highlighted_text: newItem.highlighted_text,
                    user_note: newItem.user_note,
                    is_mastered: newItem.is_mastered
                }]);
                if (error) {
                    console.warn('[Depot] Cloud-Insert fehlgeschlagen (lokal gesichert):', error.message);
                } else {
                    newItem._synced = true;
                    saveLocalDepot(getLocalDepot().map(i => i.id === newItem.id ? { ...i, _synced: true } : i));
                }
            }
        } catch (e) {
            console.warn('Supabase Insert im Hintergrund fehlgeschlagen (lokal gesichert):', e);
        }
    }
}

async function toggleDepotItemMastered(itemId) {
    const items = getLocalDepot();
    const target = items.find(i => i.id === itemId);
    if (!target) return;

    target.is_mastered = !target.is_mastered;
    saveLocalDepot(items);
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    renderDepotView();

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.user) return;
            const { error } = await sb.from('user_depot')
                .update({ is_mastered: target.is_mastered })
                .eq('id', itemId)
                .eq('user_id', session.user.id);
            if (error) console.warn('[Depot] Update fehlgeschlagen:', error.message);
        } catch (_e) {}
    }
}

async function updateDepotItemNote(itemId, noteText) {
    const items = getLocalDepot();
    const target = items.find(i => i.id === itemId);
    if (!target) return;

    target.user_note = noteText.trim();
    saveLocalDepot(items);
    window.showScorePopup('✓ Notiz gespeichert', 'positive');

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.user) return;
            const { error } = await sb.from('user_depot')
                .update({ user_note: target.user_note })
                .eq('id', itemId)
                .eq('user_id', session.user.id);
            if (error) console.warn('[Depot] Notiz-Update fehlgeschlagen:', error.message);
        } catch (_e) {}
    }
}

async function deleteDepotItem(itemId) {
    const items = getLocalDepot().filter(i => i.id !== itemId);
    saveLocalDepot(items);
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
    renderDepotView();

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.user) return;
            const { error } = await sb.from('user_depot')
                .delete()
                .eq('id', itemId)
                .eq('user_id', session.user.id);
            if (error) console.warn('[Depot] Löschen fehlgeschlagen:', error.message);
        } catch (_e) {}
    }
}

window.moveDepotItemToFolder = async function(itemId) {
    const items = getLocalDepot();
    const target = items.find(i => i.id === itemId);
    if (!target) return;

    const existingCats = Array.from(new Set(items.map(i => (i.category || 'Allgemein').trim()).filter(Boolean))).sort();
    const currentCat = (target.category || 'Allgemein').trim();
    if (!existingCats.includes(currentCat)) existingCats.unshift(currentCat);

    let newCategory = null;
    if (typeof MedUI !== 'undefined' && typeof MedUI.openDialog === 'function') {
        const res = await MedUI.openDialog({
            kicker: 'Lern-Depot organisieren',
            title: 'Eintrag in anderen Themen-Ordner verschieben',
            fields: [
                {
                    id: 'existing',
                    type: 'select',
                    label: 'Bestehenden Ordner wählen',
                    defaultValue: currentCat,
                    options: existingCats.map(c => ({ value: c, label: c === currentCat ? `${c} (aktuell)` : c }))
                },
                {
                    id: 'custom',
                    label: 'Oder neuen Themengebiet-Ordner erstellen (optional)',
                    placeholder: 'z. B. Kardiologie, Notfallmedizin, Pharmakologie...'
                }
            ],
            confirmText: 'Verschieben'
        });
        if (!res) return;
        newCategory = (res.custom || res.existing || '').trim();
    } else {
        const raw = window.prompt('Neuer Themengebiet-Ordner:', currentCat);
        if (!raw || !raw.trim()) return;
        newCategory = raw.trim();
    }

    if (!newCategory || newCategory === currentCat) return;

    target.category = newCategory;
    saveLocalDepot(items);
    window.showScorePopup(`📁 In „${newCategory}“ verschoben`, 'positive');
    renderDepotView();

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.user) return;
            const { error } = await sb.from('user_depot')
                .update({ category: newCategory })
                .eq('id', itemId)
                .eq('user_id', session.user.id);
            if (error) console.warn('[Depot] Ordner-Update fehlgeschlagen:', error.message);
        } catch (_e) {}
    }
};

window.markAllInDepotFolderMastered = async function(folderName) {
    const cleanFolder = String(folderName || '').trim();
    if (!cleanFolder) return;

    const items = getLocalDepot();
    const toUpdate = items.filter(i => (i.category || 'Allgemein').trim() === cleanFolder && !i.is_mastered);
    if (toUpdate.length === 0) return;

    toUpdate.forEach(i => { i.is_mastered = true; });
    saveLocalDepot(items);
    window.showScorePopup(`✓ ${toUpdate.length} Einträge als gemeistert markiert!`, 'positive');
    renderDepotView();

    const sb = getActiveSupabaseClient();
    if (sb && sb.auth) {
        try {
            const { data: { session } } = await sb.auth.getSession();
            if (!session?.user) return;
            const ids = toUpdate.map(i => i.id);
            await sb.from('user_depot')
                .update({ is_mastered: true })
                .in('id', ids)
                .eq('user_id', session.user.id);
        } catch (_e) {}
    }
};

window.openDepotFolder = function(folderName) {
    const clean = String(folderName || '').trim();
    activeDepotFolder = clean || null;
    lastSyncedDepotSelectVal = activeDepotFolder || 'ALL';

    const categorySelect = document.getElementById('depot-category-select');
    if (categorySelect && activeDepotFolder) {
        const hasOpt = Array.from(categorySelect.options).some(o => o.value === activeDepotFolder);
        if (hasOpt) categorySelect.value = activeDepotFolder;
    }

    const searchInput = document.getElementById('depot-search-input');
    if (searchInput && searchInput.value.trim()) {
        searchInput.value = '';
    }

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
    renderDepotView();
};

window.closeDepotFolder = function() {
    activeDepotFolder = null;
    lastSyncedDepotSelectVal = 'ALL';
    const categorySelect = document.getElementById('depot-category-select');
    if (categorySelect) categorySelect.value = 'ALL';
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
    renderDepotView();
};

window.clearDepotSearchQuery = function() {
    const searchInput = document.getElementById('depot-search-input');
    if (searchInput) searchInput.value = '';
    renderDepotView();
};

window.openCaseFromDepot = function(caseId) {
    if (!caseId || caseId === 'manual_note' || caseId === 'duel_arena') return;
    if (typeof window.loadCaseById === 'function') {
        window.loadCaseById(caseId);
    }
};

function setDepotFilter(filterType) {
    currentDepotFilter = filterType;
    ['open', 'mastered', 'all'].forEach(type => {
        const btn = document.getElementById(`depot-filter-${type}`);
        if (btn) btn.classList.toggle('active', type === filterType);
    });
    renderDepotView();
}

function updateDepotBadges(items = getLocalDepot()) {
    const openCount = items.filter(i => !i.is_mastered).length;
    const masteredCount = items.filter(i => i.is_mastered).length;

    const navBadge = document.getElementById('nav-depot-badge');
    if (navBadge) navBadge.textContent = openCount;

    const openEl = document.getElementById('depot-count-open');
    if (openEl) openEl.textContent = openCount;

    const masteredEl = document.getElementById('depot-count-mastered');
    if (masteredEl) masteredEl.textContent = masteredCount;
}

function buildDepotEntryCardHtml(item, searchQuery = '', registeredCaseIds = null) {
    const safeIdJs = escapeJsAttr(item.id || '');
    const safeCaseIdJs = escapeJsAttr(item.case_id || '');
    const canOpenCase = Boolean(
        item.case_id &&
        item.case_id !== 'manual_note' &&
        item.case_id !== 'duel_arena' &&
        registeredCaseIds &&
        registeredCaseIds.has(item.case_id)
    );

    const quoteHtml = formatDepotQuoteHtml(item.highlighted_text || '', searchQuery);
    const cueHtml = item.cue_context
        ? (searchQuery ? highlightSearchTerm(item.cue_context, searchQuery) : escapeDepotHtml(item.cue_context))
        : '';

    return `
        <article class="dv-entry-card ${item.is_mastered ? 'is-mastered' : ''}">
            <div class="dv-entry-body">
                <div class="dv-entry-top">
                    ${canOpenCase ? `
                        <button type="button"
                                class="dv-origin-btn is-link"
                                onclick="window.openCaseFromDepot('${safeCaseIdJs}')"
                                title="Direkt zum Fall „${escapeDepotHtml(item.case_title)}“ springen">
                            📄 ${escapeDepotHtml(item.case_title)} ↗
                        </button>
                    ` : `
                        <span class="dv-origin-btn" title="${escapeDepotHtml(item.case_title)}">
                            📄 ${escapeDepotHtml(item.case_title)}
                        </span>
                    `}
                    <span class="dv-status-chip ${item.is_mastered ? 'is-done' : 'is-open'}">
                        ${item.is_mastered ? '✓ Sitzt' : '● Offen'}
                    </span>
                </div>

                ${cueHtml ? `<div class="dv-entry-cue">💡 ${cueHtml}</div>` : ''}
                <div class="dv-entry-quote">„${quoteHtml}“</div>
            </div>

            <div class="dv-entry-bottom">
                <div class="dv-note-row">
                    <span class="dv-note-icon" aria-hidden="true">✏️</span>
                    <input type="text"
                           class="dv-note-input"
                           placeholder="Eigene Eselsbrücke oder Notiz ergänzen..."
                           value="${escapeDepotHtml(item.user_note)}"
                           onchange="updateDepotItemNote('${safeIdJs}', this.value)" />
                </div>

                <div class="dv-entry-footer">
                    <button type="button"
                            class="dv-mastery-btn ${item.is_mastered ? 'is-reopen' : ''}"
                            onclick="toggleDepotItemMastered('${safeIdJs}')">
                        ${item.is_mastered ? '↺ Wieder öffnen' : '✓ Gelernt'}
                    </button>
                    <div class="dv-entry-tools">
                        <button type="button"
                                class="dv-icon-btn"
                                onclick="window.moveDepotItemToFolder('${safeIdJs}')"
                                title="In anderen Themen-Ordner verschieben">
                            📁 Ordner
                        </button>
                        <button type="button"
                                class="dv-icon-btn is-danger"
                                onclick="deleteDepotItem('${safeIdJs}')"
                                title="Eintrag löschen"
                                aria-label="Eintrag löschen">
                            🗑️
                        </button>
                    </div>
                </div>
            </div>
        </article>
    `;
}

function renderDepotView() {
    ensureDepotVaultV2Styles();

    const container = document.getElementById('depot-items-container');
    const categorySelect = document.getElementById('depot-category-select');
    const searchInput = document.getElementById('depot-search-input');
    const manualInput = document.getElementById('depot-manual-input');
    if (!container) return;

    // Enter-Taste im Quick-Add-Feld einmalig binden
    if (manualInput && manualInput.dataset.enterBound !== 'true') {
        manualInput.dataset.enterBound = 'true';
        manualInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addManualDepotEntry();
            }
        });
    }

    const allItems = getLocalDepot();
    updateDepotBadges(allItems);

    // 1. Dropdown-Wechsel erkennen (ohne Ordner-Klicks zu überschreiben)
    if (categorySelect && categorySelect.options.length > 0 && categorySelect.value !== lastSyncedDepotSelectVal) {
        activeDepotFolder = categorySelect.value === 'ALL' ? null : categorySelect.value;
        lastSyncedDepotSelectVal = categorySelect.value;
    }

    // 2. Alle Themengebiete-Ordner aufbauen
    const folderMap = new Map();
    allItems.forEach(item => {
        if (!item) return;
        const cat = (item.category || 'Allgemein').trim() || 'Allgemein';
        if (!folderMap.has(cat)) {
            folderMap.set(cat, {
                name: cat,
                items: [],
                openCount: 0,
                masteredCount: 0,
                meta: getDepotTopicVisualMeta(cat),
                parsedLabel: typeof formatClinicalFolderLabel === 'function'
                    ? formatClinicalFolderLabel(cat)
                    : { code: null, title: cat }
            });
        }
        const f = folderMap.get(cat);
        f.items.push(item);
        if (item.is_mastered) f.masteredCount++;
        else f.openCount++;
    });

    // Falls der aktuell geöffnete Ordner leer gelöscht wurde, sauber zur Übersicht zurück
    if (activeDepotFolder && !folderMap.has(activeDepotFolder)) {
        activeDepotFolder = null;
        lastSyncedDepotSelectVal = 'ALL';
    }

    // Dropdown mit allen Themengebieten synchronisieren
    if (categorySelect) {
        const sortedCatNames = Array.from(folderMap.keys()).sort((a, b) => a.localeCompare(b, 'de'));
        categorySelect.innerHTML = `<option value="ALL">📁 Alle Themengebiete (${sortedCatNames.length})</option>` +
            sortedCatNames.map(cat => {
                const f = folderMap.get(cat);
                return `<option value="${escapeDepotHtml(cat)}">${escapeDepotHtml(f.meta.icon + ' ' + f.parsedLabel.title)} (${f.items.length})</option>`;
            }).join('');
        categorySelect.value = activeDepotFolder && folderMap.has(activeDepotFolder) ? activeDepotFolder : 'ALL';
        lastSyncedDepotSelectVal = categorySelect.value;
    }

    // Quick-Add-Placeholder kontextsensitiv anpassen
    if (manualInput) {
        manualInput.placeholder = activeDepotFolder
            ? `Neue Notiz direkt in „${folderMap.get(activeDepotFolder)?.parsedLabel?.title || activeDepotFolder}“ speichern...`
            : 'Eigene klinische Eselsbrücke oder Lernlücke schnell notieren...';
    }

    const rawQuery = (searchInput ? searchInput.value : '').trim();
    const queryLower = rawQuery.toLowerCase();

    const registeredCaseIds = new Set(
        (typeof window.getRegisteredCases === 'function' ? window.getRegisteredCases({ ignoreSpecialtyFilter: true }) : [])
            .map(c => c && c.case_id)
            .filter(Boolean)
    );

    const matchesStatusFilter = (item) => {
        if (currentDepotFilter === 'open' && item.is_mastered) return false;
        if (currentDepotFilter === 'mastered' && !item.is_mastered) return false;
        return true;
    };

    // ----------------------------------------------------------------------
    // MODUS A: AKTIVE ECHTZEIT-SUCHE (ÜBER ALLE ODER DEN GEÖFFNETEN ORDNER)
    // ----------------------------------------------------------------------
    if (queryLower.length > 0) {
        const searchPool = activeDepotFolder
            ? (folderMap.get(activeDepotFolder)?.items || [])
            : allItems;

        const hits = searchPool.filter(item => {
            if (!matchesStatusFilter(item)) return false;
            const hay = `${item.highlighted_text || ''} ${item.case_title || ''} ${item.cue_context || ''} ${item.user_note || ''} ${item.category || ''}`.toLowerCase();
            return hay.includes(queryLower);
        });

        if (hits.length === 0) {
            container.innerHTML = `
                <div class="dv-empty-card">
                    <div class="dv-empty-icon">🔍</div>
                    <div class="dv-empty-title">Keine Treffer für „${escapeDepotHtml(rawQuery)}“</div>
                    <div class="dv-empty-desc">Prüfe den Status-Filter oben oder suche nach einem anderen Stichwort.</div>
                    <button type="button" class="action-btn secondary btn-sm" onclick="window.clearDepotSearchQuery()">Suche zurücksetzen</button>
                </div>
            `;
            return;
        }

        const hitsByFolder = new Map();
        hits.forEach(h => {
            const cat = (h.category || 'Allgemein').trim() || 'Allgemein';
            if (!hitsByFolder.has(cat)) hitsByFolder.set(cat, []);
            hitsByFolder.get(cat).push(h);
        });

        const groupsHtml = Array.from(hitsByFolder.entries()).map(([cat, list]) => {
            const meta = getDepotTopicVisualMeta(cat);
            const parsedCat = typeof formatClinicalFolderLabel === 'function' ? formatClinicalFolderLabel(cat) : { code: null, title: cat };
            const safeCatJs = escapeJsAttr(cat);
            return `
                <div class="dv-search-group">
                    <div class="dv-search-group-hdr"
                         style="--dv-accent:${meta.color};"
                         onclick="window.openDepotFolder('${safeCatJs}')"
                         title="Ordner „${escapeDepotHtml(cat)}“ öffnen">
                        <span>${meta.icon} ${escapeDepotHtml(parsedCat.title)}</span>
                        <span class="dv-search-group-meta">${list.length} Treffer · Ordner öffnen →</span>
                    </div>
                    <div class="dv-cards-grid">
                        ${list.map(item => buildDepotEntryCardHtml(item, rawQuery, registeredCaseIds)).join('')}
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="dv-search-banner">
                <span>🔍 <strong>${hits.length}</strong> Treffer in <strong>${hitsByFolder.size}</strong> ${hitsByFolder.size === 1 ? 'Themengebiet' : 'Themengebieten'} für „${escapeDepotHtml(rawQuery)}“</span>
                <button type="button" class="ghost-tool-btn" onclick="window.clearDepotSearchQuery()">✕ Suche schließen</button>
            </div>
            ${groupsHtml}
        `;
        return;
    }

    // ----------------------------------------------------------------------
    // MODUS B: GEÖFFNETER THEMENGEBIET-ORDNER (EINZELANSICHT MIT KARTEN)
    // ----------------------------------------------------------------------
    if (activeDepotFolder && folderMap.has(activeDepotFolder)) {
        const folder = folderMap.get(activeDepotFolder);
        const visibleItems = folder.items.filter(matchesStatusFilter);
        const total = folder.items.length;
        const pct = total > 0 ? Math.round((folder.masteredCount / total) * 100) : 0;
        const safeFolderJs = escapeJsAttr(folder.name);

        const cardsAreaHtml = visibleItems.length === 0
            ? `
                <div class="dv-empty-card">
                    <div class="dv-empty-icon">${currentDepotFilter === 'open' ? '🎉' : '📂'}</div>
                    <div class="dv-empty-title">
                        ${currentDepotFilter === 'open'
                            ? 'Alle Lernlücken in diesem Themengebiet gemeistert!'
                            : 'Keine Einträge für diesen Status-Filter in diesem Ordner.'}
                    </div>
                    <div class="dv-empty-desc">
                        Wechsle oben auf „Alle“ oder „Gemeistert“, um alle ${total} Einträge dieses Ordners anzusehen.
                    </div>
                    <button type="button" class="action-btn secondary btn-sm" onclick="setDepotFilter('all')">Alle ${total} Einträge anzeigen</button>
                </div>
            `
            : `
                <div class="dv-cards-grid">
                    ${visibleItems.map(item => buildDepotEntryCardHtml(item, '', registeredCaseIds)).join('')}
                </div>
            `;

        container.innerHTML = `
            <div class="dv-breadcrumb-bar">
                <div class="dv-breadcrumb-left">
                    <button type="button" class="dv-back-folders-btn" onclick="window.closeDepotFolder()">
                        ← Alle Themengebiete
                    </button>
                    <div class="dv-breadcrumb-trail">
                        <span>${escapeDepotHtml(folder.meta.superFolder)}</span>
                        <span>/</span>
                        <strong>${escapeDepotHtml(folder.parsedLabel.title)}</strong>
                    </div>
                </div>
            </div>

            <div class="dv-folder-hero" style="--dv-accent:${folder.meta.color}; --dv-accent-soft:${folder.meta.soft}; --dv-accent-border:${folder.meta.border};">
                <div class="dv-folder-hero-left">
                    <div class="dv-folder-hero-icon">${folder.meta.icon}</div>
                    <div class="dv-folder-hero-content">
                        <div class="dv-folder-hero-title-row">
                            <h3 class="dv-folder-hero-title">${escapeDepotHtml(folder.parsedLabel.title)}</h3>
                            ${folder.parsedLabel.code ? `<span class="dv-code-pill">${escapeDepotHtml(folder.parsedLabel.code)}</span>` : ''}
                        </div>
                        <div class="dv-folder-hero-meta">
                            <span>📌 ${total} ${total === 1 ? 'Eintrag' : 'Einträge'}</span>
                            <span>·</span>
                            <span class="${folder.openCount > 0 ? 'dv-hero-stat-open' : 'dv-hero-stat-done'}">${folder.openCount} offen</span>
                            <span>·</span>
                            <span class="dv-hero-stat-done">${folder.masteredCount} gemeistert (${pct}%)</span>
                        </div>
                        <div class="dv-folder-progress-track dv-hero-progress">
                            <div class="dv-folder-progress-fill" style="width:${pct}%;"></div>
                        </div>
                    </div>
                </div>
                <div class="dv-folder-hero-actions">
                    ${folder.openCount > 0 ? `
                        <button type="button" class="action-btn btn-sm" onclick="generateDepotQuizWithAI('${safeFolderJs}')">
                            ✨ Ordner-Quiz starten
                        </button>
                        <button type="button" class="action-btn secondary btn-sm" onclick="window.markAllInDepotFolderMastered('${safeFolderJs}')">
                            ✓ Alle abhaken
                        </button>
                    ` : ''}
                </div>
            </div>

            ${cardsAreaHtml}
        `;
        return;
    }

    // ----------------------------------------------------------------------
    // MODUS C: THEMENGEBIETE-ORDNER-ÜBERSICHT (STANDARDANSICHT)
    // ----------------------------------------------------------------------
    if (allItems.length === 0) {
        container.innerHTML = `
            <div class="dv-empty-card">
                <div class="dv-empty-icon">🗂️</div>
                <div class="dv-empty-title">Dein Lern-Depot ist noch leer</div>
                <div class="dv-empty-desc is-last">
                    Markiere in der <strong>„🧭 Übersicht“</strong> eines Falls beliebige Textstellen, speichere Audit-Synthesen oder Duell-Fragen – sie werden hier automatisch nach <strong>Themengebieten in Ordnern</strong> einsortiert.
                </div>
            </div>
        `;
        return;
    }

    const visibleFolders = Array.from(folderMap.values())
        .map(f => ({
            ...f,
            matchingItems: f.items.filter(matchesStatusFilter)
        }))
        .filter(f => f.matchingItems.length > 0);

    if (visibleFolders.length === 0) {
        container.innerHTML = `
            <div class="dv-empty-card">
                <div class="dv-empty-icon">${currentDepotFilter === 'open' ? '🏆' : '📂'}</div>
                <div class="dv-empty-title">
                    ${currentDepotFilter === 'open'
                        ? 'Stark! Alle gespeicherten Lernlücken sind aktuell gemeistert.'
                        : 'Noch keine gemeisterten Einträge in dieser Ansicht.'}
                </div>
                <div class="dv-empty-desc">
                    Du hast insgesamt ${allItems.length} Einträge in ${folderMap.size} Themengebiet-Ordnern gespeichert.
                </div>
                <button type="button" class="action-btn secondary btn-sm" onclick="setDepotFilter('all')">
                    Alle ${folderMap.size} Themen-Ordner anzeigen
                </button>
            </div>
        `;
        return;
    }

    // Nach Fachbereich (Überordner) gruppieren
    const superOrder = typeof getSuperFolderOrder === 'function' ? [...getSuperFolderOrder(), 'Persönliche Notizen'] : ['Allgemein', 'Persönliche Notizen'];
    const bySuper = new Map();
    visibleFolders.forEach(f => {
        const sName = f.meta.superFolder || 'Allgemein';
        if (!bySuper.has(sName)) bySuper.set(sName, []);
        bySuper.get(sName).push(f);
    });

    const sortedSuperEntries = Array.from(bySuper.entries()).sort((a, b) => {
        const idxA = superOrder.indexOf(a[0]);
        const idxB = superOrder.indexOf(b[0]);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a[0].localeCompare(b[0], 'de');
    });

    const showSuperHeaders = sortedSuperEntries.length > 1;

    container.innerHTML = sortedSuperEntries.map(([superTitle, folders]) => {
        folders.sort((a, b) => {
            if (currentDepotFilter === 'open' && b.openCount !== a.openCount) return b.openCount - a.openCount;
            if (b.matchingItems.length !== a.matchingItems.length) return b.matchingItems.length - a.matchingItems.length;
            return a.parsedLabel.title.localeCompare(b.parsedLabel.title, 'de');
        });

        const totalMatchingInSuper = folders.reduce((acc, f) => acc + f.matchingItems.length, 0);
        const accentColor = folders[0]?.meta?.color || '#38bdf8';

        const cardsHtml = folders.map(f => {
            const total = f.items.length;
            const pct = total > 0 ? Math.round((f.masteredCount / total) * 100) : 0;
            const latest = f.matchingItems[0] || f.items[0];
            const previewText = latest
                ? (latest.cue_context ? `${latest.cue_context}: ${latest.highlighted_text}` : latest.highlighted_text)
                : '';
            const safeFolderJs = escapeJsAttr(f.name);
            const allMastered = f.openCount === 0;

            return `
                <div class="dv-folder-card ${allMastered ? 'is-all-mastered' : ''}"
                     style="--dv-accent:${f.meta.color}; --dv-accent-soft:${f.meta.soft}; --dv-accent-border:${f.meta.border};"
                     role="button"
                     tabindex="0"
                     onclick="window.openDepotFolder('${safeFolderJs}')"
                     onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.openDepotFolder('${safeFolderJs}');}"
                     title="Ordner „${escapeDepotHtml(f.name)}“ öffnen">

                    <div class="dv-folder-top">
                        <div class="dv-folder-icon-badge">${f.meta.icon}</div>
                        <div class="dv-folder-badges">
                            ${f.parsedLabel.code ? `<span class="dv-code-pill">${escapeDepotHtml(f.parsedLabel.code)}</span>` : ''}
                            ${f.openCount > 0
                                ? `<span class="dv-status-chip is-open">● ${f.openCount} offen</span>`
                                : `<span class="dv-status-chip is-done">✓ Sitzt</span>`
                            }
                        </div>
                    </div>

                    <h3 class="dv-folder-title">${escapeDepotHtml(f.parsedLabel.title)}</h3>

                    ${previewText ? `<div class="dv-folder-preview">${escapeDepotHtml(previewText)}</div>` : ''}

                    <div class="dv-folder-bottom">
                        <div class="dv-folder-progress-wrap">
                            <div class="dv-folder-progress-meta">
                                <span>${f.masteredCount} / ${total} gemeistert</span>
                                <span class="dv-progress-pct">${pct}%</span>
                            </div>
                            <div class="dv-folder-progress-track">
                                <div class="dv-folder-progress-fill" style="width:${pct}%;"></div>
                            </div>
                        </div>

                        <div class="dv-folder-footer">
                            <span class="dv-folder-open-cta">
                                Ordner öffnen (${f.matchingItems.length}) →
                            </span>
                            ${f.openCount > 0 ? `
                                <button type="button"
                                        class="dv-folder-quiz-mini-btn"
                                        onclick="event.stopPropagation(); generateDepotQuizWithAI('${safeFolderJs}')"
                                        title="KI-Prüfung direkt für dieses Themengebiet starten">
                                    ✨ Quiz
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <section class="dv-super-section">
                ${showSuperHeaders ? `
                    <div class="dv-super-heading" style="--dv-accent:${accentColor};">
                        <div class="dv-super-heading-left">
                            <span class="dv-super-dot"></span>
                            <span>${escapeDepotHtml(superTitle)}</span>
                        </div>
                        <span class="dv-super-count">${folders.length} Ordner · ${totalMatchingInSuper} ${totalMatchingInSuper === 1 ? 'Eintrag' : 'Einträge'}</span>
                    </div>
                ` : ''}
                <div class="dv-folders-grid">
                    ${cardsHtml}
                </div>
            </section>
        `;
    }).join('');
}

// KI-Prüfungs-Generator aus dem Lern-Depot (unterstützt optionalen Ordner-Fokus)
function closeDepotQuizArena() {
    const arena = document.getElementById('depot-quiz-arena');
    if (arena) arena.classList.add('hidden');
}

async function generateDepotQuizWithAI(forcedCategory = null) {
    const allItems = getLocalDepot();
    const categorySelect = document.getElementById('depot-category-select');
    const selectedCat = (typeof forcedCategory === 'string' && forcedCategory.trim())
        ? forcedCategory.trim()
        : (activeDepotFolder || (categorySelect ? categorySelect.value : 'ALL'));

    let targetItems = allItems.filter(item => !item.is_mastered && (selectedCat === 'ALL' || (item.category || 'Allgemein').trim() === selectedCat));

    if (targetItems.length === 0) {
        targetItems = allItems.filter(item => !item.is_mastered);
    }

    if (targetItems.length === 0) {
        window.showScorePopup('Keine offenen Lernlücken im Depot vorhanden!', 'neutral');
        return;
    }

    const sampledItems = [...targetItems]
        .sort(() => Math.random() - 0.5)
        .slice(0, 6);

    const arena = document.getElementById('depot-quiz-arena');
    const body = document.getElementById('depot-quiz-body');
    const subtitle = document.getElementById('depot-quiz-subtitle');
    const btn = document.getElementById('btn-generate-depot-quiz');

    if (!arena || !body) return;

    arena.classList.remove('hidden');
    arena.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (btn) btn.disabled = true;
    const scopeLabel = selectedCat !== 'ALL' ? ` (Ordner: ${selectedCat})` : '';
    if (subtitle) subtitle.textContent = `Analysiere ${sampledItems.length} offene Lernlücken${scopeLabel} und konstruiere klinische Prüfungsfragen...`;

    body.innerHTML = `
        <div class="skeleton dv-skeleton-card"></div>
        <div class="skeleton dv-skeleton-card"></div>
    `;

    const notesContext = sampledItems.map((item) =>
        `[ID: ${item.id}] (Thema: ${item.cue_context || item.category}): "${item.highlighted_text}" ${item.user_note ? `(Eigene Notiz des Studenten: ${item.user_note})` : ''}`
    ).join('\n');

    try {
        const questions = await fetchQuizFromGeminiEndpoint(notesContext);
        currentDepotQuizQuestions = questions;
        if (subtitle) subtitle.textContent = `${questions.length} klinische Fragen aus deinen offenen Lernlücken${scopeLabel} bereit:`;
        renderDepotQuizQuestions(questions);
    } catch (err) {
        console.warn('KI-Endpunkt nicht erreichbar, nutze intelligenten lokalen Recall-Generator:', err);
        const fallbackQuestions = buildLocalFallbackQuiz(sampledItems);
        currentDepotQuizQuestions = fallbackQuestions;
        if (subtitle) subtitle.textContent = `${fallbackQuestions.length} Active-Recall-Fragen (Offline-Modus)${scopeLabel} bereit:`;
        renderDepotQuizQuestions(fallbackQuestions);
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function fetchQuizFromGeminiEndpoint(promptText) {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            prompt: promptText,
            mode: 'depot_quiz'
        })
    });

    const rawData = await response.json().catch(() => ({}));

    if (!response.ok) {
        const serverReason = rawData.details || rawData.error || `HTTP ${response.status}`;
        throw new Error(`Server-Antwort (${response.status}): ${serverReason}`);
    }

    if (Array.isArray(rawData.result)) {
        return rawData.result;
    } else if (Array.isArray(rawData)) {
        return rawData;
    }

    throw new Error('Unerwartetes Antwortformat vom Server.');
}

function buildLocalFallbackQuiz(sampledItems) {
    const allItems = getLocalDepot();
    return sampledItems.slice(0, 4).map(item => {
        const otherQuotes = allItems
            .filter(other => other.id !== item.id)
            .map(other => other.highlighted_text)
            .slice(0, 3);

        while (otherQuotes.length < 3) {
            otherQuotes.push('Unauffälliger Normalbefund ohne pathologische Relevanz im beschriebenen Kontext.');
        }

        const options = [item.highlighted_text, ...otherQuotes].sort(() => Math.random() - 0.5);
        const correctIndex = options.indexOf(item.highlighted_text);

        return {
            source_depot_id: item.id,
            topic: item.category || 'Active Recall',
            question: `Welche klinische Aussage bzw. welcher Pathomechanismus gehört zum Fall „${item.case_title}“ ${item.cue_context ? `(Fokus: ${item.cue_context})` : ''}?`,
            options: options,
            correct_index: correctIndex,
            explanation: `Original-Markierung aus deinem Depot zu „${item.case_title}“: ${item.highlighted_text}`
        };
    });
}

function renderDepotQuizQuestions(questions) {
    const body = document.getElementById('depot-quiz-body');
    if (!body) return;

    body.innerHTML = questions.map((q, qIdx) => `
        <div class="depot-q-card" id="depot-q-card-${qIdx}">
            <div class="depot-q-meta">
                <span>Frage ${qIdx + 1} / ${questions.length}</span>
                <span>${escapeHtml(q.topic || 'Klinische Prüfung')}</span>
            </div>
            <div class="depot-q-stem">${escapeHtml(q.question)}</div>
            <div class="depot-q-options">
                ${(q.options || []).map((opt, optIdx) => `
                    <button type="button"
                            class="quiz-opt-btn"
                            id="depot-q-${qIdx}-opt-${optIdx}"
                            onclick="evaluateDepotQuizAnswer(${qIdx}, ${optIdx})">
                        <span><strong>${String.fromCharCode(65 + optIdx)})</strong> ${escapeHtml(opt)}</span>
                    </button>
                `).join('')}
            </div>
            <div class="depot-q-feedback" id="depot-q-fb-${qIdx}"></div>
        </div>
    `).join('');
}

function evaluateDepotQuizAnswer(qIdx, selectedOptIdx) {
    const q = currentDepotQuizQuestions[qIdx];
    if (!q || q.answered) return;
    q.answered = true;

    const isCorrect = selectedOptIdx === Number(q.correct_index);

    (q.options || []).forEach((_, idx) => {
        const btn = document.getElementById(`depot-q-${qIdx}-opt-${idx}`);
        if (!btn) return;
        btn.disabled = true;
        if (idx === Number(q.correct_index)) {
            btn.classList.add('correct-highlight');
        } else if (idx === selectedOptIdx && !isCorrect) {
            btn.classList.add('wrong-highlight');
        }
    });

    if (isCorrect) {
        if (typeof applyXpDelta === 'function') {
            applyXpDelta(50, 'Lernlücke gelöst');
        } else {
            window.showScorePopup('+50 XP (Lernlücke gelöst!)', 'positive');
        }
    }

    const fbEl = document.getElementById(`depot-q-fb-${qIdx}`);
    if (fbEl) {
        const safeDepotIdJs = escapeJsAttr(q.source_depot_id || '');
        fbEl.style.display = 'block';
        fbEl.innerHTML = `
            <div class="dv-quiz-verdict ${isCorrect ? 'is-correct' : 'is-wrong'}">
                ${isCorrect ? '✓ Exakt richtig deduziert!' : '✕ Nicht ganz – hier ist der klinische Hintergrund:'}
            </div>
            <div>${escapeHtml(q.explanation || '')}</div>
            ${q.source_depot_id ? `
                <div class="depot-mastery-prompt">
                    <span class="dv-mastery-prompt-label">Sitzt dieses Konzept jetzt sicher?</span>
                    <button type="button" class="dv-mastery-btn" onclick="markDepotMasteredFromQuiz('${safeDepotIdJs}', this)">
                        ✓ Im Depot als gelernt abhaken
                    </button>
                </div>
            ` : ''}
        `;
    }
}

async function markDepotMasteredFromQuiz(depotId, btnEl) {
    await toggleDepotItemMastered(depotId);
    if (btnEl) {
        btnEl.textContent = '✓ Als gelernt gespeichert!';
        btnEl.disabled = true;
        btnEl.style.opacity = '0.6';
    }
}

// Pharma-Compass & Matrix Cloud-Delegatoren
window.savePharmaSet = async function() {
    if (window.PharmacologyModule && typeof window.PharmacologyModule.syncFromCloud === 'function') {
        return await window.PharmacologyModule.syncFromCloud();
    }
};

window.syncPharmaSetsFromCloud = async function() {
    if (window.PharmacologyModule && typeof window.PharmacologyModule.syncFromCloud === 'function') {
        return await window.PharmacologyModule.syncFromCloud();
    }
};
// ==========================================================================
// 15. CREATOR HUB, FILE-DROPZONE & SUPABASE CLOUD-SYNC
// ==========================================================================
const LAST_SYNCED_USER_KEY = 'medcheck_last_synced_user_id_v1';
let isLoadingCloudCases = false;
let pendingCloudCasesReload = false;
let lastVisibilitySyncAt = 0;

window.addEventListener('dragover', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
    }
}, false);

window.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
    }
}, false);

// Wartet bis js/auth.js den Supabase-Client (via /api/config) initialisiert hat
async function waitForSupabaseClient(timeoutMs = 8000) {
    const existing = getActiveSupabaseClient();
    if (existing && existing.auth) return existing;

    const startedAt = Date.now();
    return new Promise((resolve) => {
        const timer = setInterval(() => {
            const client = getActiveSupabaseClient();
            if (client && client.auth) {
                clearInterval(timer);
                resolve(client);
            } else if (Date.now() - startedAt >= timeoutMs) {
                clearInterval(timer);
                resolve(getActiveSupabaseClient());
            }
        }, 120);
    });
}

// Schema-resistenter Upsert in die cases-Tabelle (fängt fehlende optionale Spalten ab)
async function upsertCaseRowToSupabase(sb, payload) {
    const attempt = async (row) => sb.from('cases').upsert(row, { onConflict: 'case_id' });

    let { error } = await attempt(payload);
    if (!error) return { error: null };

    // Falls älteres DB-Schema z. B. created_by oder is_public noch nicht hat, sauber zurückfallen
    const msg = String(error.message || '').toLowerCase();
    if (msg.includes('column') && msg.includes('does not exist')) {
        const reduced = { ...payload };
        if (msg.includes('created_by')) delete reduced.created_by;
        if (msg.includes('user_id')) delete reduced.user_id;
        if (msg.includes('is_public')) delete reduced.is_public;
        console.warn('[CloudUpsert] Schema-Fallback aktiviert wegen:', error.message);
        const retry = await attempt(reduced);
        return retry;
    }

    return { error };
}

async function initCreatorHubAndCloudCases() {
    const sb = await waitForSupabaseClient(8000);
    if (!sb || !sb.auth) {
        console.warn('[CloudSync] Supabase-Client nach Timeout nicht verfügbar – Offline-Modus aktiv.');
        return;
    }

    try {
        const { data: { session } } = await sb.auth.getSession();
        window.currentSessionUser = session?.user || null;

        await loadCasesFromDatabase();
        await syncDepotWithSupabase();
        if (window.PharmacologyModule && typeof window.PharmacologyModule.syncFromCloud === 'function') {
            window.PharmacologyModule.syncFromCloud();
        }

        // Auth-State-Listener nur einmalig registrieren – ignoriert USER_UPDATED & TOKEN_REFRESHED!
        if (!window._medcheckAuthListenerBound) {
            window._medcheckAuthListenerBound = true;
            sb.auth.onAuthStateChange(async (event, nextSession) => {
                const prevUserId = window.currentSessionUser?.id || null;
                const nextUser = nextSession?.user || null;
                window.currentSessionUser = nextUser;

                if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
                    setupCreatorHub(nextUser);
                    return;
                }

                // Bei Account-Wechsel oder Logout user-spezifische Caches sauber zurücksetzen
                if (event === 'SIGNED_OUT' || (nextUser && prevUserId && nextUser.id !== prevUserId)) {
                    window.currentUserRole = 'student';
                    window._medcheckCasesMemoryCache = null;
                    localStorage.setItem(FOLDER_SYNC_TIMESTAMP_KEY, '0');
                    localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, '[]');
                    localStorage.setItem(DELETED_FOLDERS_SET_KEY, '[]');
                }

                await loadCasesFromDatabase();
                await syncDepotWithSupabase();
                if (window.PharmacologyModule && typeof window.PharmacologyModule.syncFromCloud === 'function') {
                    window.PharmacologyModule.syncFromCloud();
                }
            });
        }
    } catch (e) {
        console.warn('Creator Hub Auth-Prüfung fehlgeschlagen:', e);
    }
}
function setupCreatorHub(currentUser) {
    const uploadSection = document.getElementById('creatorUploadSection');
    if (!uploadSection) return;

    const isCreator = isCreatorUser(currentUser);

    if (isCreator) {
        uploadSection.style.display = 'block';
        initDropZone();
    } else {
        uploadSection.style.display = 'none';
    }
}

function initDropZone() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('caseFileInput');
    if (!dropZone || !fileInput) return;

    if (dropZone.dataset.initialized === 'true') return;
    dropZone.dataset.initialized = 'true';

    dropZone.onclick = (e) => {
        if (e.target !== fileInput) fileInput.click();
    };

    fileInput.onchange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleCaseFiles(e.target.files);
            fileInput.value = '';
        }
    };

    const highlight = (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
    };

    const unhighlight = (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');
    };

    ['dragenter', 'dragover'].forEach(name => dropZone.addEventListener(name, highlight, false));
    ['dragleave', 'dragend'].forEach(name => dropZone.addEventListener(name, unhighlight, false));

    dropZone.addEventListener('drop', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');

        const dt = e.dataTransfer;
        if (!dt) return;

        const rawId = dt.getData('application/medcheck-case-id') || dt.getData('text/plain');
        const internalCaseId = rawId ? rawId.trim() : '';

        if (internalCaseId && !/\s/.test(internalCaseId) && (!dt.files || dt.files.length === 0)) {
            await handleInternalCaseUpload(internalCaseId);
            return;
        }

        if (dt.files && dt.files.length > 0) {
            await handleCaseFiles(dt.files);
        }
    }, false);
}

async function handleInternalCaseUpload(caseId) {
    const sb = getActiveSupabaseClient();
    if (!sb) {
        alert('Fehler: Verbindung zu Supabase nicht gefunden.');
        return;
    }

    const { data: { session } } = await sb.auth.getSession();
    const currentUser = session?.user;

    if (!currentUser || !isCreatorUser(currentUser)) {
        renderStatus(caseId, 'error', 'Nur der Creator darf Fälle für alle online stellen.');
        return;
    }

    const allCases = window.getRegisteredCases({ ignoreSpecialtyFilter: true });
    const targetCase = allCases.find(c => (c.case_id || c.id) === caseId);

    if (!targetCase) {
        renderStatus(caseId, 'error', 'Fall nicht im lokalen Speicher gefunden.');
        return;
    }

    const title = targetCase.metadata?.title || targetCase.title || caseId;
    const field = targetCase.folder_name || targetCase.metadata?.medical_field || targetCase.medical_field || 'Allgemein';

    renderStatus(title, 'loading', 'Wird für alle User in der Supabase-Cloud veröffentlicht...');

    try {
        unhideCloudCaseLocally(caseId);
        unmarkFolderAsDeleted(field);

        const { error } = await upsertCaseRowToSupabase(sb, {
            case_id: caseId,
            title: title,
            medical_field: field,
            is_public: true,
            user_id: currentUser.id,
            created_by: currentUser.id,
            content: targetCase,
            updated_at: new Date().toISOString()
        });

        if (error) throw error;

        if (window.cloudCaseIds instanceof Set) window.cloudCaseIds.add(caseId);
        renderStatus(title, 'success', `Online für alle User veröffentlicht (${caseId})`);
        window.triggerHaptic([10, 40, 10]);

        await loadCasesFromDatabase();
    } catch (err) {
        console.error('Upload Error:', err);
        renderStatus(title, 'error', `Upload fehlgeschlagen: ${err.message}`);
    }
}

async function handleCaseFiles(files) {
    const sb = getActiveSupabaseClient();
    if (!sb) {
        alert('Fehler: Keine Supabase-Verbindung vorhanden.');
        return;
    }

    const { data: { session } } = await sb.auth.getSession();
    const currentUser = session?.user;

    if (!currentUser || !isCreatorUser(currentUser)) {
        alert('Nur der Creator darf Fälle online stellen.');
        return;
    }

    let uploadedCount = 0;

    for (const file of Array.from(files)) {
        if (!file.name.toLowerCase().endsWith('.json')) {
            renderStatus(file.name, 'error', 'Keine gültige .json-Datei');
            continue;
        }

        renderStatus(file.name, 'loading', 'Validierung und Veröffentlichung...');

        try {
            const rawContent = await file.text();
            const caseData = JSON.parse(sanitizeForgeJsonInput(rawContent));

            const rawId = (caseData.case_id || caseData.id || '').trim();
            const caseId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
            if (!caseId) throw new Error("Pflichtfeld 'case_id' fehlt oder ist ungültig.");
            if (!Array.isArray(caseData.timeline)) throw new Error("Pflichtfeld 'timeline' muss ein Array sein.");
            caseData.case_id = caseId;

            caseData.folder_name = caseData.folder_name || resolveCaseFolderName(caseData);
            unmarkFolderAsDeleted(caseData.folder_name);
            unhideCloudCaseLocally(caseId);
            registerDynamicFolder(caseData.folder_name);

            const field = caseData.folder_name || caseData.metadata?.medical_field || caseData.medical_field || 'Allgemein';
            const title = caseData.metadata?.title || caseData.title || caseId;

            const { error } = await upsertCaseRowToSupabase(sb, {
                case_id: caseId,
                title: title,
                medical_field: field,
                is_public: true,
                user_id: currentUser.id,
                created_by: currentUser.id,
                content: caseData,
                updated_at: new Date().toISOString()
            });

            if (error) throw error;

            uploadedCount++;
            renderStatus(file.name, 'success', `Online veröffentlicht (${caseId})`);
        } catch (err) {
            console.error('Upload Error:', err);
            renderStatus(file.name, 'error', `Fehler: ${err.message}`);
        }
    }

    if (uploadedCount > 0) {
        await loadCasesFromDatabase();
    }
}

// Einheitlich auf HIDDEN_CLOUD_CASES_KEY (keine 3 divergierenden Keys mehr!)
function unhideCloudCaseLocally(caseId) {
    if (!caseId) return;
    if (typeof removeHiddenCloudCaseId === 'function') {
        removeHiddenCloudCaseId(caseId);
    }
    // Legacy-Key ebenfalls bereinigen, falls noch vorhanden
    try {
        const legacy = JSON.parse(localStorage.getItem('hidden_cloud_cases') || '[]');
        if (Array.isArray(legacy) && legacy.includes(caseId)) {
            localStorage.setItem('hidden_cloud_cases', JSON.stringify(legacy.filter(id => id !== caseId)));
        }
    } catch (_e) {}
}

async function unpublishCaseFromCloud(caseId) {
    if (!isCreatorUser()) {
        alert('Nur der Creator darf veröffentlichte Fälle aus der Cloud entfernen.');
        return;
    }
    if (!window.confirm(`Möchtest du den Fall "${caseId}" nur aus der Online-Bibliothek entfernen?\n\nEr bleibt privat für dich erhalten, ist aber für andere Nutzer nicht mehr sichtbar.`)) {
        return;
    }

    const sb = getActiveSupabaseClient();
    if (!sb) return;

    try {
        const { error } = await sb
            .from('cases')
            .delete()
            .eq('case_id', caseId);

        if (error) throw error;

        if (window.cloudCaseIds instanceof Set) window.cloudCaseIds.delete(caseId);

        const rawCases = getRawCustomCases().map(c =>
            (c.case_id || c.id) === caseId ? { ...c, _syncedFromCloud: false, is_public: false } : c
        );
        saveRawCustomCases(rawCases);

        renderStatus(caseId, 'success', 'Aus der Online-Bibliothek entfernt');
        await loadCasesFromDatabase();
    } catch (err) {
        alert(`Fehler beim Entfernen aus der Cloud: ${err.message}`);
    }
}

async function deleteCaseCompletely(caseId, options = {}) {
    if (!caseId) return;

    const isCloudCase = window.cloudCaseIds instanceof Set && window.cloudCaseIds.has(caseId);
    const isPrivateCloudCase = window.privateCloudCaseIds instanceof Set && window.privateCloudCaseIds.has(caseId);
    const isCreator = isCreatorUser();

    if (!options.skipConfirm) {
        const msg = (isCloudCase && isCreator)
            ? `Möchtest du den Fall "${caseId}" KOMPLETT löschen (aus deinem Dashboard UND aus der Supabase-Cloud)?`
            : `Möchtest du den Fall "${caseId}" komplett aus deinem Dashboard entfernen?`;

        if (!window.confirm(msg)) return;
    }

    const sb = getActiveSupabaseClient();
    const shouldDeleteCloud = options.alsoDeleteFromCloud !== undefined
        ? options.alsoDeleteFromCloud
        : (isCloudCase && isCreator);

    if (shouldDeleteCloud && sb) {
        try {
            const { error } = await sb
                .from('cases')
                .delete()
                .eq('case_id', caseId);

            if (error) console.warn('Cloud-Löschung fehlgeschlagen:', error.message);
            if (window.cloudCaseIds instanceof Set) window.cloudCaseIds.delete(caseId);
        } catch (err) {
            console.warn('Fehler beim Löschen aus Supabase:', err);
        }
    }

    if (isPrivateCloudCase && sb && window.currentSessionUser?.id) {
        try {
            const { error } = await sb
                .from('medical_cases')
                .delete()
                .eq('user_id', window.currentSessionUser.id)
                .eq('case_id', caseId);
            if (error) console.warn('Privates Cloud-Löschen fehlgeschlagen:', error.message);
            else window.privateCloudCaseIds.delete(caseId);
        } catch (err) {
            console.warn('Fehler beim Löschen aus medical_cases:', err);
        }
    }

    if (isCloudCase) {
        addHiddenCloudCaseId(caseId);
    }

    const filteredCases = getRawCustomCases().filter(c => (c.case_id || c.id) !== caseId);
    saveRawCustomCases(filteredCases);

    try {
        const overrides = getCaseFolderOverrides();
        if (overrides && overrides[caseId]) {
            delete overrides[caseId];
            saveCaseFolderOverrides(overrides);
        }
    } catch (e) {
        console.warn('Konnte Ordner-Override nicht bereinigen:', e);
    }

    renderStatus(caseId, 'success', 'Fall komplett aus dem Dashboard entfernt');
    if (typeof renderDashboardCases === 'function') renderDashboardCases();
    if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
    if (typeof pushFolderConfigToSupabase === 'function') pushFolderConfigToSupabase();
}

window.deleteCaseCompletely = deleteCaseCompletely;
window.unpublishCaseFromCloud = unpublishCaseFromCloud;

function renderStatus(fileName, state, message) {
    const statusContainer = document.getElementById('uploadStatusList');
    if (!statusContainer) return;

    const safeId = 'status-' + String(fileName).replace(/[^a-zA-Z0-9]/g, '_');
    let item = document.getElementById(safeId);
    if (!item) {
        item = document.createElement('div');
        item.id = safeId;
        statusContainer.prepend(item);
    }

    item.className = `upload-status-item ${state}`;
    item.innerHTML = `<span><strong>${escapeHtml(String(fileName))}</strong>: ${escapeHtml(String(message))}</span>`;
}

// Creator-Utility: Repariert bestehende Cloud-Fälle mit is_public = NULL/false per Knopfdruck
window.publishAllCreatorCasesToPublic = async function() {
    const sb = getActiveSupabaseClient();
    if (!sb || !isCreatorUser()) {
        alert('Diese Aktion ist nur für den Creator verfügbar.');
        return;
    }
    const { data: { session } } = await sb.auth.getSession();
    const uid = session?.user?.id;
    if (!uid) return;

    const { data: rows, error } = await sb.from('cases').select('case_id, medical_field, is_public');
    if (error) {
        alert(`Fehler beim Lesen der Cloud-Fälle: ${error.message}`);
        return;
    }

    const targets = (rows || []).filter(r => !isSystemOrSolitaireCloudRow(r) && r.is_public !== true);
    if (targets.length === 0) {
        window.showScorePopup('✓ Alle Cloud-Fälle sind bereits öffentlich!', 'positive');
        return;
    }

    const ids = targets.map(t => t.case_id);
    const { error: updErr } = await sb
        .from('cases')
        .update({ is_public: true })
        .in('case_id', ids);

    if (updErr) {
        alert(`Freischaltung fehlgeschlagen: ${updErr.message}`);
        return;
    }

    window.showScorePopup(`☁️ ${ids.length} Fälle für alle User freigeschaltet!`, 'positive');
    await loadCasesFromDatabase();
};

async function loadCasesFromDatabase() {
    const sb = getActiveSupabaseClient();
    if (!sb) return;

    if (isLoadingCloudCases) {
        pendingCloudCasesReload = true;
        return;
    }
    isLoadingCloudCases = true;

    try {
        const { data: { session } } = await sb.auth.getSession();
        const currentUser = session?.user || null;
        window.currentSessionUser = currentUser;

        if (currentUser) {
            const lastUid = localStorage.getItem(LAST_SYNCED_USER_KEY);
            if (lastUid && lastUid !== currentUser.id) {
                window._medcheckCasesMemoryCache = null;
                localStorage.setItem(FOLDER_SYNC_TIMESTAMP_KEY, '0');
                localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, '[]');
                localStorage.setItem(DELETED_FOLDERS_SET_KEY, '[]');
            }
            localStorage.setItem(LAST_SYNCED_USER_KEY, currentUser.id);
        }

        // 1. Profil (role + folder_config) laden
        let profileRow = null;
        if (currentUser) {
            try {
                const { data: prof } = await sb
                    .from('user_profiles')
                    .select('role, folder_config')
                    .eq('id', currentUser.id)
                    .maybeSingle();
                profileRow = prof || null;
            } catch (_profErr) {}
        }

        window.currentUserRole = profileRow?.role || (
            currentUser?.email?.toLowerCase() === CREATOR_EMAIL.toLowerCase() ? 'creator' : 'student'
        );
        setupCreatorHub(currentUser);
        window.CaseEditorModule?.syncCreatorButtonVisibility?.();

        // 2. Parallel laden: (A) öffentliche Creator-Fälle aus 'cases' UND (B) eigene private Fälle aus 'medical_cases'
        const publicCasesPromise = sb
            .from('cases')
            .select('*')
            .order('updated_at', { ascending: false })
            .then(async res => {
                if (res.error && String(res.error.message || '').toLowerCase().includes('updated_at')) {
                    return await sb.from('cases').select('*');
                }
                return res;
            });

        const privateCasesPromise = currentUser
            ? sb.from('medical_cases')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('updated_at', { ascending: false })
            : Promise.resolve({ data: [], error: null });

        const [publicRes, privateRes] = await Promise.all([publicCasesPromise, privateCasesPromise]);

        if (publicRes.error) {
            console.error('[CloudSync] Fehler beim Laden von public.cases:', publicRes.error.message);
            updateFolderSyncStatusBadge('error');
        }
        if (privateRes.error) {
            console.error('[CloudSync] Fehler beim Laden von public.medical_cases:', privateRes.error.message);
        }

        const allPublicRows = Array.isArray(publicRes.data) ? publicRes.data : [];
        const allPrivateRows = Array.isArray(privateRes.data) ? privateRes.data : [];

        // 3. Ordner-Konfiguration nach neuestem Timestamp anwenden
        if (currentUser) {
            const configCandidates = [];
            if (profileRow?.folder_config) configCandidates.push(profileRow.folder_config);
            if (currentUser.user_metadata?.medcheck_folder_config_v1) {
                configCandidates.push(currentUser.user_metadata.medcheck_folder_config_v1);
            }
            const myConfigId = getUserFolderConfigCloudId(currentUser.id);
            const myConfigRow = allPublicRows.find(d => d.case_id === myConfigId);
            if (myConfigRow?.content) configCandidates.push(myConfigRow.content);

            if (configCandidates.length > 0) {
                configCandidates.sort((a, b) => parseInt(b.updatedAt || '0', 10) - parseInt(a.updatedAt || '0', 10));
                applyCloudFolderConfigIfNewer(configCandidates[0]);
            }
        }

        // 4. Sichtbare öffentliche Fälle (public.cases) filtern
        const realPublicRows = allPublicRows.filter(dbRow => {
            const cId = dbRow.case_id;
            if (!cId || isSystemOrSolitaireCloudRow(dbRow)) return false;
            const isOwnRow = !!(currentUser && (dbRow.user_id === currentUser.id || dbRow.created_by === currentUser.id));
            return dbRow.is_public === true || isOwnRow;
        });

        // 5. Eigene private Fälle (public.medical_cases) filtern
        const realPrivateRows = allPrivateRows.filter(dbRow => {
            const cId = dbRow.case_id;
            return !!(cId && !isSystemOrSolitaireCloudRow(dbRow));
        });

        window.cloudCaseIds = new Set(realPublicRows.map(d => d.case_id));
        window.privateCloudCaseIds = new Set(realPrivateRows.map(d => d.case_id));

        const hiddenCloudIds = new Set(getHiddenCloudCaseIds());
        const deletedFolders = getDeletedFoldersSet();
        const overrides = getCaseFolderOverrides();

        // 6. Atomarer, deterministischer Merge (rein lokale Offline-Fälle bleiben erhalten)
        const mergedMap = new Map();

        getRawCustomCases().forEach(localCase => {
            const cId = localCase.case_id || localCase.id;
            if (!cId) return;
            // Nur rein lokale (noch nie gesyncte) Fälle als Basis behalten
            if (!localCase._syncedFromCloud && !localCase._syncedFromPrivateCloud) {
                mergedMap.set(cId, localCase);
            }
        });

        const mergeRowIntoMap = (rawObj, dbRow, sourceType) => {
            if (!rawObj || typeof rawObj !== 'object') return;
            const cId = rawObj.case_id || rawObj.id || dbRow.case_id;
            if (!cId || isSystemOrSolitaireCloudRow(cId)) return;
            if (sourceType === 'public' && hiddenCloudIds.has(cId)) return;

            const normalized = JSON.parse(JSON.stringify(rawObj));
            normalized.case_id = cId;
            normalized.updated_at = dbRow.updated_at || dbRow.created_at || normalized.updated_at || null;

            if (sourceType === 'public') {
                normalized._syncedFromCloud = true;
                normalized.is_public = dbRow.is_public !== false;
            } else {
                normalized._syncedFromPrivateCloud = true;
                if (normalized.is_public === undefined) normalized.is_public = false;
            }

            const originalFolder = (
                (dbRow.folder_name && dbRow.folder_name !== 'Allgemein' ? dbRow.folder_name : '') ||
                (dbRow.medical_field && dbRow.medical_field !== 'Allgemein' ? dbRow.medical_field : '') ||
                normalized.metadata?.medical_field ||
                normalized.folder_name ||
                'Allgemein'
            ).trim();

            if (!overrides[cId]) {
                normalized.folder_name = deletedFolders.has(originalFolder) ? 'Allgemein' : originalFolder;
                if (normalized.metadata) normalized.metadata.medical_field = normalized.folder_name;
            }

            applyFolderOverridesToCase(normalized);
            registerDynamicFolder(normalized.folder_name);

            const existing = mergedMap.get(cId);
            if (!existing) {
                mergedMap.set(cId, normalized);
            } else {
                // Neueres updated_at gewinnt; Public-Status bleibt erhalten
                const existingTs = new Date(existing.updated_at || 0).getTime();
                const nextTs = new Date(normalized.updated_at || 0).getTime();
                const winner = nextTs >= existingTs ? normalized : existing;
                winner._syncedFromCloud = Boolean(existing._syncedFromCloud || normalized._syncedFromCloud);
                winner._syncedFromPrivateCloud = Boolean(existing._syncedFromPrivateCloud || normalized._syncedFromPrivateCloud);
                winner.is_public = Boolean(existing.is_public || normalized.is_public);
                mergedMap.set(cId, winner);
            }
        };

        realPrivateRows.forEach(row => mergeRowIntoMap(row.case_data, row, 'private'));
        realPublicRows.forEach(row => mergeRowIntoMap(row.content, row, 'public'));

        const finalCases = Array.from(mergedMap.values());
        finalCases.forEach(c => {
            if (typeof window.registerCaseDDs === 'function') window.registerCaseDDs(c);
        });

        saveCaseFolderOverrides(overrides);
        saveRawCustomCases(finalCases);

        if (currentUser && window.SpacedRepetitionEngine && typeof window.SpacedRepetitionEngine.syncFromSupabase === 'function') {
            window.SpacedRepetitionEngine.syncFromSupabase().catch(() => {});
        }

        console.info(`[CloudSync] ${realPublicRows.length} Online-Fälle + ${realPrivateRows.length} private Fälle synchronisiert.`);

        renderDashboardCases();
        if (typeof renderSubjectProgressDrawer === 'function') renderSubjectProgressDrawer();
        if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();

        window.dispatchEvent(new CustomEvent('cloudCasesSynced', {
            detail: { count: finalCases.length, fromAppSync: true }
        }));
    } catch (err) {
        console.error('Fehler bei loadCasesFromDatabase:', err);
    } finally {
        isLoadingCloudCases = false;
        if (pendingCloudCasesReload) {
            pendingCloudCasesReload = false;
            setTimeout(() => loadCasesFromDatabase(), 150);
        }
    }
}
window.loadCasesFromDatabase = loadCasesFromDatabase;

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastVisibilitySyncAt > 15000) {
            lastVisibilitySyncAt = now;
            loadCasesFromDatabase();
        }
    }
});

window.addEventListener('online', () => {
    const now = Date.now();
    if (now - lastVisibilitySyncAt > 5000) {
        lastVisibilitySyncAt = now;
        loadCasesFromDatabase();
    }
});
// ==========================================================================
// 16. MOBILE CHALLENGE-PICKER, AUTO-SCROLL & EDITORIAL UX ENGINE
// ==========================================================================
(function initMobileChallengePicker() {
    function syncMobileChallengePicker() {
        const navBar = document.querySelector('.challenge-nav-bar');
        if (!navBar || !navBar.parentElement) return;

        let mobileWrapper = document.getElementById('mc-mobile-picker-wrap');
        if (!mobileWrapper) {
            mobileWrapper = document.createElement('div');
            mobileWrapper.id = 'mc-mobile-picker-wrap';
            mobileWrapper.className = 'mc-mobile-picker-wrap';
            navBar.parentElement.insertBefore(mobileWrapper, navBar);
        }

        const buttons = Array.from(navBar.querySelectorAll('.challenge-tab-btn')).filter(btn => {
            return btn.style.display !== 'none';
        });

        const optionsHtml = buttons.map(btn => {
            const mode = btn.id.replace('tab-btn-', '');
            const badgeText = btn.querySelector('.tab-badge')?.innerText || '';
            const clone = btn.cloneNode(true);
            const b = clone.querySelector('.tab-badge');
            if (b) b.remove();
            const label = clone.innerText.trim();
            const selected = (mode === currentActiveChallenge) ? 'selected' : '';
            return `<option value="${escapeHtml(mode)}" ${selected}>${escapeHtml(label)}${badgeText ? ' (' + escapeHtml(badgeText) + ')' : ''}</option>`;
        }).join('');

        mobileWrapper.innerHTML = `
            <div class="mc-mobile-picker-inner">
                <label for="mc-mobile-challenge-select" class="mc-mobile-picker-label">🎯 Challenge wählen:</label>
                <select id="mc-mobile-challenge-select" class="mc-mobile-picker-select">
                    ${optionsHtml}
                </select>
            </div>
        `;

        const selectEl = document.getElementById('mc-mobile-challenge-select');
        if (selectEl) {
            selectEl.addEventListener('change', (e) => {
                window.switchPlayerMode(e.target.value);
            });
        }

        let fabContainer = document.getElementById('landscape-fab-container');
        if (!fabContainer) {
            fabContainer = document.createElement('div');
            fabContainer.id = 'landscape-fab-container';
            fabContainer.className = 'landscape-fab-container';

            fabContainer.innerHTML = `
                <div class="landscape-fab-menu" id="landscape-fab-menu"></div>
                <button type="button" class="landscape-fab-btn" id="landscape-fab-btn" title="Menü öffnen">+</button>
            `;
            document.body.appendChild(fabContainer);

            document.getElementById('landscape-fab-btn').addEventListener('click', () => {
                const menu = document.getElementById('landscape-fab-menu');
                const btn = document.getElementById('landscape-fab-btn');
                menu.classList.toggle('open');
                btn.classList.toggle('active');
                window.triggerHaptic(8);
            });
        }

        const playerView = document.getElementById('player-view');
        if (playerView && playerView.style.display !== 'none') {
            fabContainer.classList.add('visible');
        } else {
            fabContainer.classList.remove('visible');
            document.getElementById('landscape-fab-menu')?.classList.remove('open');
            document.getElementById('landscape-fab-btn')?.classList.remove('active');
        }

        const fabMenu = document.getElementById('landscape-fab-menu');
        if (fabMenu) {
            fabMenu.innerHTML = buttons.map(btn => {
                const mode = btn.id.replace('tab-btn-', '');
                const clone = btn.cloneNode(true);
                const b = clone.querySelector('.tab-badge');
                if (b) b.remove();
                const label = clone.innerText.trim();
                const isActive = (mode === currentActiveChallenge) ? 'active' : '';
                const safeModeJs = escapeJsAttr(mode);

                return `<button type="button" class="${isActive}" onclick="window.triggerHaptic(5); window.switchPlayerMode('${safeModeJs}'); document.getElementById('landscape-fab-menu')?.classList.remove('open'); document.getElementById('landscape-fab-btn')?.classList.remove('active');">${escapeHtml(label)}</button>`;
            }).join('');
        }
    }

    const origSwitchPlayerMode = window.switchPlayerMode;
    if (typeof origSwitchPlayerMode === 'function') {
        window.switchPlayerMode = function(mode) {
            origSwitchPlayerMode(mode);
            syncMobileChallengePicker();
        };
    }

    const origLoadCaseById = window.loadCaseById;
    if (typeof origLoadCaseById === 'function') {
        window.loadCaseById = function(caseId, opts) {
            origLoadCaseById(caseId, opts);
            setTimeout(syncMobileChallengePicker, 50);
        };
    }

    const origSwitchTab = window.switchTab;
    if (typeof origSwitchTab === 'function') {
        window.switchTab = function(tab, el) {
            origSwitchTab(tab, el);
            setTimeout(syncMobileChallengePicker, 50);
        };
    }

    window.syncMobileChallengePicker = syncMobileChallengePicker;
})();

// Drag & Drop Auto-Scroll Engine V4.1 (Text-Node-Safe & Multi-Container)
(function initDragAutoScroll() {
    const EDGE_ZONE = 105;
    const MAX_SPEED = 26;

    let isNativeDragging = false;
    let activeDragOrigin = null;
    let mouseY = -1;
    let mouseX = -1;
    let animFrame = null;

    function isCustomPointerDragging() {
        return document.body.classList.contains('mm-dragging-active') ||
               document.body.classList.contains('cas-touch-dragging') ||
               document.body.classList.contains('sol-touch-dragging');
    }

    function hasActiveInternalDragState() {
        return !!(
            isNativeDragging ||
            isCustomPointerDragging() ||
            draggedItemState ||
            draggedDashboardFolder ||
            draggedSuperFolderTitle ||
            (typeof bsModalDraggedPayload !== 'undefined' && bsModalDraggedPayload)
        );
    }

    function stopDrag() {
        isNativeDragging = false;
        activeDragOrigin = null;
        mouseY = -1;
        mouseX = -1;
        if (animFrame) {
            cancelAnimationFrame(animFrame);
            animFrame = null;
        }
    }

    window.stopMedCheckAutoScroll = stopDrag;

    function calcEdgeDelta(cursorY, topEdge, bottomEdge, zoneSize, maxSpeed) {
        if (cursorY < topEdge + zoneSize) {
            const distIntoZone = (topEdge + zoneSize) - cursorY;
            const factor = Math.min(1, Math.max(0.15, distIntoZone / zoneSize));
            return -Math.ceil((factor * factor) * maxSpeed);
        }
        if (cursorY > bottomEdge - zoneSize) {
            const distIntoZone = cursorY - (bottomEdge - zoneSize);
            const factor = Math.min(1, Math.max(0.15, distIntoZone / zoneSize));
            return Math.ceil((factor * factor) * maxSpeed);
        }
        return 0;
    }

    function scrollLoop() {
        if (!hasActiveInternalDragState()) {
            stopDrag();
            return;
        }

        if (mouseY >= -200 && mouseX >= -200) {
            const vh = window.innerHeight;
            let didScroll = false;

            const studioModal = document.getElementById('bookshelf-fullscreen-modal');
            const studioBoard = document.getElementById('bs-studio-board');
            if (studioModal && !studioModal.classList.contains('hidden') && studioBoard) {
                const rect = studioBoard.getBoundingClientRect();
                const delta = calcEdgeDelta(mouseY, rect.top, rect.bottom, EDGE_ZONE, MAX_SPEED);
                if (delta !== 0) {
                    studioBoard.scrollTop += delta;
                    didScroll = true;
                }
            }

            if (!didScroll) {
                const bookshelf = document.getElementById('bookshelf-container');
                const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar');
                if (bookshelf && sidebar) {
                    const sbRect = sidebar.getBoundingClientRect();
                    const bsRect = bookshelf.getBoundingClientRect();
                    const isCursorInSidebarColumn = (mouseX <= sbRect.right + 35) || activeDragOrigin === 'bookshelf';

                    if (isCursorInSidebarColumn && sbRect.right > 0) {
                        const delta = calcEdgeDelta(mouseY, bsRect.top, bsRect.bottom, 75, 20);
                        if (delta !== 0) {
                            if (bookshelf.scrollHeight > bookshelf.clientHeight) bookshelf.scrollTop += delta;
                            if (sidebar.scrollHeight > sidebar.clientHeight) sidebar.scrollTop += delta;
                            didScroll = true;
                        }
                    }
                }
            }

            if (!didScroll) {
                const mainWrapper = document.querySelector('.main-wrapper');
                const container = (mainWrapper && mainWrapper.scrollHeight > mainWrapper.clientHeight)
                    ? mainWrapper
                    : (document.scrollingElement || document.documentElement || document.body);

                const delta = calcEdgeDelta(mouseY, 0, vh, EDGE_ZONE, MAX_SPEED);
                if (delta !== 0) {
                    if (container === document.documentElement || container === document.body) {
                        window.scrollBy(0, delta);
                    } else {
                        container.scrollTop += delta;
                    }
                }
            }
        }

        animFrame = requestAnimationFrame(scrollLoop);
    }

    window.addEventListener('dragstart', (e) => {
        if (!e.target || typeof e.target.closest !== 'function' || !e.target.closest('[draggable="true"]')) {
            return;
        }
        isNativeDragging = true;
        mouseY = e.clientY;
        mouseX = e.clientX;

        if (e.target.closest('#bookshelf-container')) {
            activeDragOrigin = 'bookshelf';
        } else if (e.target.closest('#bs-studio-board')) {
            activeDragOrigin = 'studio';
        } else {
            activeDragOrigin = 'main';
        }

        if (!animFrame) animFrame = requestAnimationFrame(scrollLoop);
    }, { capture: true, passive: true });

    window.addEventListener('dragover', (e) => {
        if (!isNativeDragging && e.dataTransfer?.types?.includes('Files')) {
            isNativeDragging = true;
        }
        if (!hasActiveInternalDragState()) return;

        e.preventDefault();
        mouseY = e.clientY;
        mouseX = e.clientX;
        if (!animFrame) animFrame = requestAnimationFrame(scrollLoop);
    }, { capture: true, passive: false });

    window.addEventListener('drag', (e) => {
        if (!isNativeDragging) return;
        if (e.clientX === 0 && e.clientY === 0) return;
        mouseY = e.clientY;
        mouseX = e.clientX;
    }, { capture: true, passive: true });

    window.addEventListener('drop', stopDrag, { capture: true, passive: true });
    window.addEventListener('dragend', stopDrag, { capture: true, passive: true });
    window.addEventListener('mouseup', stopDrag, { capture: true, passive: true });
    window.addEventListener('touchend', stopDrag, { capture: true, passive: true });
    window.addEventListener('touchcancel', stopDrag, { capture: true, passive: true });

    window.addEventListener('mousemove', (e) => {
        if (e.buttons === 0 && (isNativeDragging || animFrame)) stopDrag();
    }, { capture: true, passive: true });

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse' && e.buttons === 0) {
            if (isNativeDragging || animFrame) stopDrag();
            return;
        }
        if (isCustomPointerDragging() && e.buttons > 0) {
            mouseY = e.clientY;
            mouseX = e.clientX;
            if (!animFrame) animFrame = requestAnimationFrame(scrollLoop);
        }
    }, { capture: true, passive: true });

    window.addEventListener('pointerup', stopDrag, { capture: true, passive: true });
    window.addEventListener('pointercancel', stopDrag, { capture: true, passive: true });
    window.addEventListener('blur', stopDrag);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') stopDrag();
    }, { capture: true, passive: true });
})();

// Editorial UX & Scroll-Reveal Engine (SpringerMedizin / AMBOSS Style - V2.1)
const EditorialScrollEngine = (() => {
    let observer = null;
    let mainScroller = null;
    let progressBar = null;
    let stickyBar = null;
    let stickySectionTitle = null;
    let stickyReadPct = null;
    let mutationThrottleTimer = null;
    let initRetries = 0;

    function init() {
        mainScroller = document.querySelector('.main-wrapper');
        if (!mainScroller) {
            if (++initRetries < 60) requestAnimationFrame(init);
            return;
        }

        injectEditorialHUD();
        setupIntersectionObserver();
        setupScrollListener();
        setupMutationWatcher();

        refreshScrollElements();
    }

    function injectEditorialHUD() {
        const topbar = document.querySelector('topbar') || document.querySelector('.topbar') || document.querySelector('header');
        if (topbar && !document.querySelector('.editorial-scroll-progress-wrap')) {
            const progWrap = document.createElement('div');
            progWrap.className = 'editorial-scroll-progress-wrap';
            progWrap.innerHTML = `<div class="editorial-scroll-progress-bar" id="editorial-progress-bar"></div>`;
            topbar.insertAdjacentElement('afterend', progWrap);
            progressBar = document.getElementById('editorial-progress-bar');
        }

        const playerView = document.getElementById('player-view');
        if (playerView && !document.getElementById('editorial-sticky-bar')) {
            stickyBar = document.createElement('div');
            stickyBar.id = 'editorial-sticky-bar';
            stickyBar.className = 'editorial-sticky-context-bar';
            stickyBar.innerHTML = `
                <div class="editorial-context-left">
                    <span class="editorial-context-kicker">Lernfokus</span>
                    <span class="editorial-context-section-title" id="editorial-active-section">Übersicht & klinischer Verlauf</span>
                </div>
                <div class="editorial-context-meta">
                    <span id="editorial-read-progress-text">0% gelesen</span>
                </div>
            `;
            playerView.prepend(stickyBar);
            stickySectionTitle = document.getElementById('editorial-active-section');
            stickyReadPct = document.getElementById('editorial-read-progress-text');
        }
    }

    function setupIntersectionObserver() {
        if (observer) observer.disconnect();
        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-in-view');

                    const cueEl = entry.target.querySelector('.cornell-cue-item, .audit-step-title');
                    if (cueEl && stickySectionTitle) {
                        stickySectionTitle.textContent = cueEl.textContent.trim();
                    }
                }
            });
        }, {
            root: mainScroller,
            rootMargin: '0px 0px -45px 0px',
            threshold: 0.08
        });
    }

    function setupScrollListener() {
        let ticking = false;
        const onScrollTick = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    updateScrollHUD();
                    ticking = false;
                });
                ticking = true;
            }
        };
        mainScroller.addEventListener('scroll', onScrollTick, { passive: true });
        window.addEventListener('scroll', onScrollTick, { passive: true });
    }

    function updateScrollHUD() {
        const useWindowScroll = window.innerWidth <= 1024 || !mainScroller || mainScroller.scrollHeight <= mainScroller.clientHeight + 4;
        const scrollTop = useWindowScroll
            ? (window.scrollY || document.documentElement.scrollTop || 0)
            : mainScroller.scrollTop;
        const scrollHeight = useWindowScroll
            ? (document.documentElement.scrollHeight - window.innerHeight)
            : (mainScroller.scrollHeight - mainScroller.clientHeight);
        const pct = scrollHeight > 0 ? Math.min(100, Math.round((scrollTop / scrollHeight) * 100)) : 0;

        if (progressBar) progressBar.style.width = `${pct}%`;
        if (stickyReadPct) stickyReadPct.textContent = `${pct}% erarbeitet`;

        const playerView = document.getElementById('player-view');
        const isPlayerActive = playerView && !playerView.classList.contains('hidden');
        if (stickyBar) {
            if (isPlayerActive && scrollTop > 180) {
                stickyBar.classList.add('is-visible');
            } else {
                stickyBar.classList.remove('is-visible');
            }
        }
    }

    function upgradeEditorialCallouts() {
        const paragraphs = document.querySelectorAll('.cornell-notes p:not(.sm-upgraded), .step-content p:not(.sm-upgraded)');
        paragraphs.forEach((p) => {
            p.classList.add('sm-upgraded');
            const rawText = p.innerHTML.trim();

            if (/^(<strong>|<b>)?\s*(Merke|MERKE|Take-Home)[:\s]/i.test(rawText)) {
                wrapInCallout(p, 'sm-merke', '📘 Merke', rawText.replace(/^(<strong>|<b>)?\s*(Merke|MERKE|Take-Home)[:\s]*(<\/strong>|<\/b>)?/i, ''));
            } else if (/^(<strong>|<b>)?\s*(Cave|CAVE|Red Flag|Achtung)[:\s]/i.test(rawText)) {
                wrapInCallout(p, 'sm-cave', '⚠️ Cave / Red Flag', rawText.replace(/^(<strong>|<b>)?\s*(Cave|CAVE|Red Flag|Achtung)[:\s]*(<\/strong>|<\/b>)?/i, ''));
            } else if (/^(<strong>|<b>)?\s*(Klinik-Perle|Clinical Pearl|Praxis-Tipp)[:\s]/i.test(rawText)) {
                wrapInCallout(p, 'sm-pearl', '💡 Klinische Perle', rawText.replace(/^(<strong>|<b>)?\s*(Klinik-Perle|Clinical Pearl|Praxis-Tipp)[:\s]*(<\/strong>|<\/b>)?/i, ''));
            }
        });
    }

    function wrapInCallout(targetParagraph, modifierClass, badgeTitle, cleanHTML) {
        const box = document.createElement('div');
        box.className = `sm-callout-box ${modifierClass} scroll-reveal-aside`;
        box.innerHTML = `
            <div class="sm-callout-header">
                <span class="sm-callout-badge">${badgeTitle}</span>
            </div>
            <div class="sm-callout-body">${cleanHTML}</div>
        `;
        targetParagraph.replaceWith(box);
        if (observer) observer.observe(box);
    }

    function refreshScrollElements() {
        upgradeEditorialCallouts();

        const selectors = [
            '.cornell-grid',
            '.audit-step-container',
            '.quiz-card',
            '.case-card',
            '.specialty-card',
            '.depot-card',
            '.dv-folder-card',
            '.dv-entry-card',
            '.cascade-disease-container',
            '.sr-topic-group'
        ].join(', ');

        const elements = document.querySelectorAll(selectors);
        elements.forEach((el, index) => {
            if (!el.classList.contains('scroll-reveal-item')) {
                el.classList.add('scroll-reveal-item');
                const stagger = (index % 6) * 40;
                el.style.setProperty('--stagger-delay', `${stagger}ms`);
                if (observer) observer.observe(el);
            }
        });

        updateScrollHUD();
    }

    function setupMutationWatcher() {
        const contentBody = document.querySelector('.content-body');
        if (!contentBody) return;

        const domObserver = new MutationObserver(() => {
            clearTimeout(mutationThrottleTimer);
            mutationThrottleTimer = setTimeout(() => {
                refreshScrollElements();
            }, 150);
        });

        domObserver.observe(contentBody, {
            childList: true,
            subtree: true
        });
    }

    window.toggleDeepDive = function(btnElement) {
        const card = btnElement.closest('.sm-deep-dive-card');
        if (card) {
            card.classList.toggle('is-open');
        }
    };

    return { init, refresh: refreshScrollElements };
})();


// ==========================================================================
// 17. ZENTRALER APPLICATION BOOTLOADER (DOMContentLoaded & Global Events)
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const runBootStep = (label, fn) => {
        try {
            fn();
        } catch (err) {
            console.error(`[Bootloader] Fehler in Schritt "${label}":`, err);
        }
    };

    // 1. Theme, Mobile-Layout & Horizontal-Scroll-Engine initialisieren
    runBootStep('Theme & Mobile', () => {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'midnight';
        applyAppTheme(savedTheme);
        if (typeof ensureMobileResponsiveStyles === 'function') ensureMobileResponsiveStyles();
        if (typeof initMobileHorizontalScrollEnhancer === 'function') initMobileHorizontalScrollEnhancer();
        initPlayerLightModeObserver();
        initSidebarResizer();
    });

    // 2. User-Daten, Bookshelf-Header & Cloud-Sync starten
    runBootStep('User & Cloud', () => {
        ensureBookshelfHeaderButtons();
        initUserData();
        initCreatorHubAndCloudCases();
    });

    // 3. Fälle, DD-Bibliothek & Dashboard initialisieren
    runBootStep('Dashboard & Cases', () => {
        [BUILTIN_DEMO_CASE, ...getCustomCases()].forEach(window.registerCaseDDs);
        prefetchManifestDDs();
        renderSkillsSidebar();
        renderDashboardCases();
        if (typeof window.renderSpecialtyHub === 'function') {
            window.renderSpecialtyHub();
        }
    });

    // 4. Spaced Repetition Widget starten
    runBootStep('Spaced Repetition', () => {
        if (window.SpacedRepetitionEngine) {
            window.SpacedRepetitionEngine.renderDashboardWidget('sr-dashboard-widget', 'ALL');
        }
    });

    // 5. Lern-Depot & Editorial Scroll Engine starten
    runBootStep('Depot & Scroll Engine', () => {
        initOverviewSelectionListener();
        syncDepotWithSupabase();
        EditorialScrollEngine.init();
    });

    // 6. Mobile Challenge Picker & Subject Progress Drawer verzögert synchronisieren
    if (typeof window.syncMobileChallengePicker === 'function') {
        setTimeout(window.syncMobileChallengePicker, 200);
    }
    setTimeout(renderSubjectProgressDrawer, 500);

    // 7. Bookshelf "+ Ordner" Button binden
    const addFolderBtn = document.getElementById('add-bookshelf-folder-btn');
    if (addFolderBtn) {
        addFolderBtn.onclick = (e) => {
            e.preventDefault();
            window.promptCreateNewFolderWithSuper();
        };
    }

    // 8. Globale Click-Delegation (Specialty Blind-Mode Actions)
    document.addEventListener('click', (e) => {
        if (e.target && e.target.closest('#btn-next-specialty-case')) window.nextSpecialtyCase();
        if (e.target && e.target.closest('#btn-exit-specialty')) {
            window.isSpecialtyBlindMode = false;
            if (typeof window.applyBlindHeader === 'function') window.applyBlindHeader(false, null);
            window.switchTab('dashboard', document.querySelectorAll('.nav-item')[0]);
        }
        if (e.target && e.target.closest('#btn-reveal-diagnosis')) {
            if (typeof window.revealDiagnosis === 'function') window.revealDiagnosis();
        }
    });
});

// Globale Custom-Events & Tastatur-Shortcuts
window.addEventListener('sr:updated', () => {
    if (window.SpacedRepetitionEngine) {
        const currentFilter = document.getElementById('sr-folder-filter')?.value || 'ALL';
        window.SpacedRepetitionEngine.renderDashboardWidget('sr-dashboard-widget', currentFilter);
    }
});

window.addEventListener('cloudCasesSynced', (e) => {
    if (e?.detail?.fromAppSync) return;
    getCustomCases().forEach(window.registerCaseDDs);
    if (typeof renderDashboardCases === 'function') {
        renderDashboardCases();
    }
    if (typeof window.renderSpecialtyHub === 'function') {
        window.renderSpecialtyHub();
    }
    if (window.PharmacologyModule && typeof window.PharmacologyModule.syncFromCloud === 'function') {
        window.PharmacologyModule.syncFromCloud();
    }
});

document.addEventListener('keydown', (e) => {
    const dashboardView = document.getElementById('dashboard-view');
    const isDashboardVisible = dashboardView && dashboardView.style.display !== 'none';
    if (!isDashboardVisible) return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.toggleDashboardSearch(true);
    } else if (e.key === 'Escape' && isDashboardSearchOpen) {
        const input = document.getElementById('dashboard-case-search-input');
        if (dashboardSearchQuery.length > 0 || dashboardSearchStatusFilter !== 'all') {
            window.clearDashboardSearch(false);
        } else {
            window.toggleDashboardSearch(false);
            input?.blur();
        }
    }
});

// ==========================================================================
// 18. BENTO DASHBOARD ENGINE (MINI-CARDS, LESSON-TABELLE, RING & MONATS-CHART)
// ==========================================================================
window.toggleLightDarkMode = function() {
    const current = document.documentElement.getAttribute('data-theme') || 'midnight';
    let nextTheme;
    if (isBrightThemeActive(current)) {
        const savedDark = localStorage.getItem('medcheck_last_dark_theme') || 'midnight';
        nextTheme = (savedDark && !isBrightThemeActive(savedDark) && THEME_META_COLORS[savedDark]) ? savedDark : 'midnight';
    } else {
        const savedLight = localStorage.getItem('medcheck_last_light_theme') || 'daylight';
        nextTheme = (savedLight && isBrightThemeActive(savedLight) && THEME_META_COLORS[savedLight]) ? savedLight : 'daylight';
    }
    applyAppTheme(nextTheme);
    updateBentoThemeToggleIcon();
};

function updateBentoThemeToggleIcon() {
    const iconEl = document.getElementById('bento-theme-toggle-icon');
    if (!iconEl) return;
    const current = document.documentElement.getAttribute('data-theme') || 'midnight';
    iconEl.textContent = (current === 'daylight' || current === 'tropical') ? '🌙' : '☀️';
}

window.toggleRightBentoPanel = function(forceState) {
    const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (window.innerWidth <= 1280) {
        if (sidebar) sidebar.classList.remove('open');

        const isNowOpen = typeof forceState === 'boolean'
            ? document.body.classList.toggle('bento-right-force-open', forceState)
            : document.body.classList.toggle('bento-right-force-open');

        document.body.classList.toggle('mc-drawer-open', isNowOpen);
        if (overlay) overlay.classList.toggle('active', isNowOpen);
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
        window.SidebarToggle?.syncRightButton?.();
        return;
    }

    const nextCollapsed = typeof forceState === 'boolean'
        ? !forceState
        : !document.body.classList.contains('bento-right-collapsed');

    document.body.classList.toggle('bento-right-collapsed', nextCollapsed);
    try {
        localStorage.setItem('medcheck_right_sidebar_hidden_v1', nextCollapsed ? '1' : '0');
    } catch (_e) {}

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
    window.SidebarToggle?.syncRightButton?.();
    setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
    }, 260);
};

window.startNextRecommendedCase = function() {
    const allCases = window.getRegisteredCases ? window.getRegisteredCases() : [BUILTIN_DEMO_CASE, ...getCustomCases()];
    const solved = JSON.parse(localStorage.getItem('solved_cases') || '[]');
    const nextOpen = allCases.find(c => !solved.includes(c.case_id)) || allCases[0];
    if (nextOpen) {
        window.loadCaseById(nextOpen.case_id);
    }
};

function renderBentoMonthlyProgress(allCases, solvedIds) {
    const barsContainer = document.getElementById('bento-activity-bars');
    const yAxisEl = document.getElementById('bento-chart-y-axis');
    const xAxisEl = document.getElementById('bento-chart-x-axis');
    const monthLabelEl = document.getElementById('bento-month-label');
    const totalPillEl = document.getElementById('bento-month-total-pill');
    const kpiSolvedEl = document.getElementById('bento-kpi-solved');
    const kpiProgressEl = document.getElementById('bento-kpi-progress');
    const kpiDaysEl = document.getElementById('bento-kpi-days');

    if (!barsContainer) return;

    const visibleCaseIdSet = new Set(allCases.map(c => c.case_id));
    const visibleSolvedIds = (Array.isArray(solvedIds) ? solvedIds : []).filter(id => visibleCaseIdSet.has(id));

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDay = now.getDate();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    const monthNamesShort = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const mName = monthNamesShort[currentMonth];

    if (monthLabelEl) {
        monthLabelEl.textContent = `Aktivität`;
    }

    const buckets = [
        { label: `01–07`, start: 1, end: 7, count: 0 },
        { label: `08–14`, start: 8, end: 14, count: 0 },
        { label: `15–21`, start: 15, end: 21, count: 0 },
        { label: `22–28`, start: 22, end: 28, count: 0 },
        { label: `29–${daysInMonth}`, start: 29, end: daysInMonth, count: 0 }
    ];

    const currentBucketIdx = Math.min(4, Math.floor((currentDay - 1) / 7));

    const allProgress = ProgressManager.getAll() || {};
    const activeDaysSet = new Set();
    let monthlyTouchedCases = 0;

    allCases.forEach(c => {
        const cId = c.case_id;
        const state = allProgress[cId];
        if (state && state.updatedAt) {
            const dt = new Date(state.updatedAt);
            if (dt.getFullYear() === currentYear && dt.getMonth() === currentMonth) {
                const day = dt.getDate();
                const bIdx = Math.min(4, Math.floor((day - 1) / 7));
                buckets[bIdx].count += 1;
                activeDaysSet.add(day);
                monthlyTouchedCases += 1;
            }
        }
    });

    if (monthlyTouchedCases === 0 && visibleSolvedIds.length > 0) {
        buckets[currentBucketIdx].count = visibleSolvedIds.length;
        monthlyTouchedCases = visibleSolvedIds.length;
        activeDaysSet.add(currentDay);
    }

    const maxCount = Math.max(...buckets.map(b => b.count), 4);
    const yTop = maxCount <= 4 ? 4 : (maxCount <= 10 ? 10 : Math.ceil(maxCount / 5) * 5);
    const yMid = Math.round(yTop / 2);

    if (yAxisEl) {
        yAxisEl.innerHTML = `
            <span>${yTop}</span>
            <span>${yMid}</span>
            <span>0</span>
        `;
    }

    barsContainer.innerHTML = buckets.map((b, idx) => {
        const isCurrent = idx === currentBucketIdx;
        const heightPct = b.count > 0 ? Math.max(14, Math.min(100, Math.round((b.count / yTop) * 100))) : 8;
        const barClass = b.count === 0
            ? 'bar-empty'
            : (isCurrent ? 'bar-current' : (idx % 2 === 0 ? 'bar-pastel' : 'bar-primary'));
        return `
            <div class="bento-bar-col ${isCurrent ? 'is-current-week' : ''}" title="${b.label}. ${mName}: ${b.count} ${b.count === 1 ? 'Fall' : 'Fälle'} bearbeitet">
                <span class="bento-bar-val">${b.count}</span>
                <div class="bento-bar ${barClass}" style="height: ${heightPct}%;"></div>
            </div>
        `;
    }).join('');

    if (xAxisEl) {
        xAxisEl.innerHTML = buckets.map((b, idx) =>
            `<span class="${idx === currentBucketIdx ? 'is-current-week' : ''}">${b.label}</span>`
        ).join('');
    }

    if (totalPillEl) {
        totalPillEl.textContent = mName;
        totalPillEl.title = `${monthlyTouchedCases} Fälle im ${mName} ${currentYear}`;
    }

    const totalInProgressOverall = allCases.filter(c => {
        const isSolved = visibleSolvedIds.includes(c.case_id);
        return isCaseInProgress(c.case_id, isSolved);
    }).length;

    if (kpiSolvedEl) {
        kpiSolvedEl.textContent = `${visibleSolvedIds.length}`;
        if (kpiSolvedEl.parentElement) kpiSolvedEl.parentElement.title = `${visibleSolvedIds.length} gelöst`;
    }
    if (kpiProgressEl) {
        kpiProgressEl.textContent = `${totalInProgressOverall}`;
        if (kpiProgressEl.parentElement) kpiProgressEl.parentElement.title = `${totalInProgressOverall} in Arbeit`;
    }
    if (kpiDaysEl) {
        kpiDaysEl.textContent = `${activeDaysSet.size}d`;
        if (kpiDaysEl.parentElement) kpiDaysEl.parentElement.title = `${activeDaysSet.size} Lerntage im ${mName}`;
    }
}

window.updateBentoDashboardWidgets = function() {
    const allCases = window.getRegisteredCases
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getCustomCases({ ignoreSpecialtyFilter: true })];
    const solved = safeJsonParse(localStorage.getItem('solved_cases'), []);
    const visibleSolvedCount = allCases.filter(c => solved.includes(c.case_id)).length;

    // 1. DREI KATEGORIE-FORTSCHRITTS-KARTEN (SCHLICHT & MINIMAL)
    const miniContainer = document.getElementById('bento-mini-cards-container');
    if (miniContainer) {
        const superOrder = getSuperFolderOrder().slice(0, 3);

        miniContainer.innerHTML = superOrder.map((superTitle) => {
            const casesInSuper = allCases.filter(c => {
                const cat = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
                return getSuperFolderForCategory(cat) === superTitle;
            });
            const solvedCount = casesInSuper.filter(c => solved.includes(c.case_id)).length;
            const pct = casesInSuper.length > 0 ? Math.round((solvedCount / casesInSuper.length) * 100) : 0;
            const escapedSuper = escapeJsAttr(superTitle);
            const miniMeta = getSuperFolderVisualMeta(superTitle);

            return `
                <div class="bento-mini-card bento-mini-card-clean" data-super-accent="${miniMeta.accent}" onclick="window.jumpToBentoFolder('${escapedSuper}', true)" title="${escapeHtml(superTitle)} · ${solvedCount} von ${casesInSuper.length} gelöst">
                    <div class="bento-mini-clean-row">
                        <span class="bento-mini-title">${escapeHtml(superTitle)}</span>
                        <span class="bento-mini-fraction">${solvedCount}/${casesInSuper.length}</span>
                    </div>
                    <div class="bento-mini-progress-track">
                        <div class="bento-mini-progress-fill" style="width: ${pct}%;"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // 2. „NÄCHSTE FÄLLE“ (OHNE TEXT-OVERLOAD, REINER SR-FARBRAHMEN)
    const tbody = document.getElementById('bento-your-lesson-tbody');
    if (tbody) {
        const sortedForLesson = [...allCases].sort((a, b) => {
            const aSolved = solved.includes(a.case_id);
            const bSolved = solved.includes(b.case_id);
            if (aSolved !== bSolved) return aSolved ? 1 : -1;
            const aActive = isCaseInProgress(a.case_id, aSolved);
            const bActive = isCaseInProgress(b.case_id, bSolved);
            return (bActive ? 1 : 0) - (aActive ? 1 : 0);
        });

        const topLessons = sortedForLesson.slice(0, 4);
        tbody.innerHTML = topLessons.map((c) => buildExecutiveLessonCardHtml(c, null, solved)).join('');
    }

    // 3. DUAL-RING SVG AKTUALISIEREN
    const solvedPct = allCases.length > 0
        ? Math.min(100, Math.round((visibleSolvedCount / allCases.length) * 100))
        : 0;
    const outerCircle = document.getElementById('bento-ring-outer');
    const pctBadge = document.getElementById('bento-ring-pct-badge');
    if (outerCircle) {
        const circumference = 364.4;
        outerCircle.style.strokeDashoffset = String(circumference - (circumference * solvedPct) / 100);
    }
    if (pctBadge) pctBadge.textContent = `${solvedPct}%`;

    const touchedCount = allCases.filter(c => {
        if (solved.includes(c.case_id)) return true;
        return isCaseInProgress(c.case_id, false);
    }).length;
    const touchedPct = allCases.length > 0 ? Math.round((touchedCount / allCases.length) * 100) : 0;
    const innerCircle = document.getElementById('bento-ring-inner');
    if (innerCircle) {
        const innerCircumference = 301.6;
        innerCircle.style.strokeDashoffset = String(innerCircumference - (innerCircumference * touchedPct) / 100);
    }

    // 4. REALEN MONATSFORTSCHRITT & FACHGEBIETE RENDERN
    renderBentoMonthlyProgress(allCases, solved);
    renderSkillsSidebar();

    // 5. BEGRÜSSUNG, AVATAR & USERNAME
    const hour = new Date().getHours();
    const greetingPrefix = hour < 12 ? 'Guten Morgen' : (hour < 18 ? 'Hallo' : 'Guten Abend');
    const sessionUser = window.currentSessionUser;
    const userEmail = sessionUser?.email || '';
    const metaName = sessionUser?.user_metadata?.display_name || sessionUser?.user_metadata?.full_name || '';

    let displayFullName = 'Gast';
    let cleanFirstName = 'Doc';
    let initials = '🩺';

    if (metaName) {
        displayFullName = metaName.trim();
        cleanFirstName = displayFullName.split(/\s+/)[0];
        const parts = displayFullName.split(/\s+/);
        initials = (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
    } else if (userEmail) {
        const nameParts = userEmail.split('@')[0].split(/[._-]+/).filter(Boolean);
        const capParts = nameParts.map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase());
        displayFullName = capParts.join(' ');
        cleanFirstName = capParts[0] || 'Doc';
        initials = (capParts[0]?.[0] || 'U') + (capParts[1]?.[0] || '');
    }

    const greetingEl = document.getElementById('bento-greeting-title');
    if (greetingEl) greetingEl.textContent = `${greetingPrefix}, ${cleanFirstName}`;

    const topNameEl = document.getElementById('bento-top-username');
    if (topNameEl) topNameEl.textContent = displayFullName;

    const topAvatarEl = document.getElementById('bento-top-avatar');
    if (topAvatarEl) topAvatarEl.textContent = initials;

    updateBentoThemeToggleIcon();
};

// Lifecycle Hooks für automatische Synchronisation
(function bindBentoLifecycleHooks() {
    const origRenderDashboard = window.renderDashboardCases;
    if (typeof origRenderDashboard === 'function') {
        window.renderDashboardCases = function() {
            origRenderDashboard.apply(this, arguments);
            window.updateBentoDashboardWidgets();
        };
    }

    const origApplyTheme = window.applyAppTheme;
    if (typeof origApplyTheme === 'function') {
        window.applyAppTheme = function(themeName) {
            origApplyTheme.apply(this, arguments);
            updateBentoThemeToggleIcon();
        };
    }

    const origSwitchTab = window.switchTab;
    if (typeof origSwitchTab === 'function') {
        window.switchTab = function(tab, el) {
            origSwitchTab.apply(this, arguments);
            if (window.innerWidth > 1280) {
                const isFocusView = (tab === 'player' || tab === 'mindmap' || tab === 'solitaire');
                let userPrefHidden = false;
                try { userPrefHidden = localStorage.getItem('medcheck_right_sidebar_hidden_v1') === '1'; } catch (_e) {}
                document.body.classList.toggle('bento-right-collapsed', isFocusView || userPrefHidden);
                window.SidebarToggle?.syncRightButton?.();
            }
            if (tab === 'dashboard') {
                window.updateBentoDashboardWidgets();
            }
        };
    }

    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            window.updateBentoDashboardWidgets();
        }, 120);
    });
})();

// ==========================================================================
// 19. FULLSCREEN BOOKSHELF STUDIO (DEFAULT GESCHLOSSENE ORDNER & DRAG-BOARD)
// ==========================================================================
let isBookshelfModalOpen = false;
let bookshelfModalSearchQuery = '';
let bookshelfModalShowCases = true;
let bsModalSubfolderOpenState = {}; // Default leer -> alle Unterordner sind geschlossen (false)!
let bsModalDraggedPayload = null;

// Stellt sicher, dass beim Start alle Bookshelf-Ordner in Sidebar & Studio geschlossen sind
function closeAllBookshelfFoldersByDefault() {
    Object.keys(bookshelfSuperFolderState).forEach(k => { bookshelfSuperFolderState[k] = false; });
    bookshelfFolderState = {};
    bsModalSubfolderOpenState = {};
}
closeAllBookshelfFoldersByDefault();

// 1-Klick Funktion: Alle Ordner im Bookshelf Studio ein- oder ausklappen
window.toggleAllBookshelfStudioFolders = function() {
    const savedOrder = JSON.parse(localStorage.getItem('medcheck_folder_order') || '[]');
    const anyOpen = Object.values(bsModalSubfolderOpenState).some(v => v === true);
    const nextState = !anyOpen;

    savedOrder.forEach(fName => {
        if (fName && fName.trim()) {
            bsModalSubfolderOpenState[fName.trim()] = nextState;
        }
    });

    const btn = document.getElementById('bs-studio-toggle-all-btn');
    if (btn) {
        btn.textContent = nextState ? '📁 Alle Ordner zuklappen' : '📂 Alle Ordner aufklappen';
    }
    renderBookshelfFullscreenBoard();
};

function ensureBookshelfModalDOM() {
    let modal = document.getElementById('bookshelf-fullscreen-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'bookshelf-fullscreen-modal';
    modal.className = 'bs-studio-backdrop hidden';
    modal.innerHTML = `
        <div class="bs-studio-window" role="dialog" aria-modal="true" aria-label="Bookshelf Vollbild-Manager">
            <!-- Header -->
            <div class="bs-studio-header">
                <div class="bs-studio-title-group">
                    <div class="bs-studio-kicker">ORGANISATION & ARCHITEKTUR</div>
                    <h2 class="bs-studio-title">📚 Bookshelf Studio</h2>
                    <p class="bs-studio-subtitle">Alle Ordner sind für maximale Übersicht eingeklappt. Klicke auf einen Ordner für Details oder ziehe ihn in eine andere Spalte.</p>
                </div>

                <div class="bs-studio-actions">
                    <div class="bs-studio-search-wrap">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <input type="text" id="bs-studio-search-input" class="bs-studio-search-input" placeholder="Ordner oder Fall suchen..." autocomplete="off">
                    </div>

                    <button type="button" class="ghost-tool-btn" id="bs-studio-toggle-all-btn" onclick="window.toggleAllBookshelfStudioFolders()">
                        📂 Alle Ordner aufklappen
                    </button>
                    <button type="button" class="ghost-tool-btn" onclick="window.createNewSuperFolderModal()">
                        + Überordner
                    </button>
                    <button type="button" class="action-btn btn-sm" onclick="window.promptCreateNewFolderWithSuper()">
                        + Neuer Ordner
                    </button>
                    <button type="button" class="bs-studio-close-btn" onclick="window.closeBookshelfFullscreenModal()" title="Schließen (ESC)">
                        ✕
                    </button>
                </div>
            </div>

            <!-- Info-Strip -->
            <div class="bs-studio-infobar">
                <div class="bs-studio-stats" id="bs-studio-stats-text">Lade Struktur...</div>
                <div class="bs-studio-hint">
                    <span>💡 <strong>Auto-Scroll aktiv:</strong> Ziehe Ordner oder Fälle an den oberen/unteren Fensterrand, um automatisch zu scrollen.</span>
                </div>
            </div>

            <!-- Kanban / Bento Grid für alle Überordner -->
            <div class="bs-studio-board" id="bs-studio-board"></div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeBookshelfFullscreenModal();
    });

    const searchInput = modal.querySelector('#bs-studio-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            bookshelfModalSearchQuery = (e.target.value || '').trim().toLowerCase();
            renderBookshelfFullscreenBoard();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isBookshelfModalOpen) {
            if (document.getElementById('mc-custom-dialog')) return;
            window.closeBookshelfFullscreenModal();
        }
    });

    return modal;
}

window.openBookshelfFullscreenModal = function() {
    const modal = ensureBookshelfModalDOM();
    isBookshelfModalOpen = true;
    bsModalSubfolderOpenState = {};
    const toggleBtn = document.getElementById('bs-studio-toggle-all-btn');
    if (toggleBtn) toggleBtn.textContent = '📂 Alle Ordner aufklappen';

    modal.classList.remove('hidden');

    const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    document.body.classList.remove('bento-right-force-open');
    if (overlay) overlay.classList.remove('active');

    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    renderBookshelfFullscreenBoard();
};

window.closeBookshelfFullscreenModal = function() {
    const modal = document.getElementById('bookshelf-fullscreen-modal');
    if (modal) modal.classList.add('hidden');
    isBookshelfModalOpen = false;
    if (typeof window.stopMedCheckAutoScroll === 'function') window.stopMedCheckAutoScroll();
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
};

window.toggleBsStudioSubfolder = function(folderName) {
    if (!folderName) return;
    bsModalSubfolderOpenState[folderName] = !bsModalSubfolderOpenState[folderName];
    renderBookshelfFullscreenBoard();
};

function renderBookshelfFullscreenBoard() {
    if (!isBookshelfModalOpen) return;
    const board = document.getElementById('bs-studio-board');
    const statsEl = document.getElementById('bs-studio-stats-text');
    if (!board) return;

    const allCases = typeof window.getRegisteredCases === 'function'
        ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
        : [BUILTIN_DEMO_CASE, ...getCustomCases({ ignoreSpecialtyFilter: true })];
    const solved = safeJsonParse(localStorage.getItem('solved_cases'), []);
    const visibleSolvedCount = allCases.filter(c => solved.includes(c.case_id)).length;
    const savedOrder = safeJsonParse(localStorage.getItem('medcheck_folder_order'), []);

    const folders = {};
    savedOrder.forEach(name => {
        if (name && name.trim()) folders[name.trim()] = [];
    });

    allCases.forEach(c => {
        const folder = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
        if (!folders[folder]) {
            folders[folder] = [];
            if (!savedOrder.includes(folder)) savedOrder.push(folder);
        }
        folders[folder].push(c);
    });

    const orderedSuperTitles = getSuperFolderOrder();
    const superFolders = {};
    orderedSuperTitles.forEach(key => { superFolders[key] = []; });

    savedOrder.forEach(folderName => {
        const clean = folderName.trim();
        if (!clean) return;
        const targetSuper = getSuperFolderForCategory(clean);
        if (!superFolders[targetSuper]) superFolders[targetSuper] = [];
        if (!superFolders[targetSuper].includes(clean)) {
            superFolders[targetSuper].push(clean);
        }
    });

    const totalSuperCount = Object.keys(superFolders).length;
    const totalSubCount = Object.keys(folders).length;
    if (statsEl) {
        statsEl.innerHTML = `<strong>${totalSuperCount}</strong> Überordner · <strong>${totalSubCount}</strong> Fach-Ordner · <strong>${allCases.length}</strong> Klinische Fälle (${visibleSolvedCount} gelöst)`;
    }

    board.innerHTML = '';

    Object.entries(superFolders).forEach(([superTitle, subfolderNames], superIdx) => {
        const isProtectedDefault = (superTitle === 'Allgemein');

        const filteredSubfolders = subfolderNames.filter(fName => {
            if (!bookshelfModalSearchQuery) return true;
            if (fName.toLowerCase().includes(bookshelfModalSearchQuery)) return true;
            if (superTitle.toLowerCase().includes(bookshelfModalSearchQuery)) return true;
            const cList = folders[fName] || [];
            return cList.some(c => (c.metadata?.title || c.case_id || '').toLowerCase().includes(bookshelfModalSearchQuery));
        });

        if (bookshelfModalSearchQuery && filteredSubfolders.length === 0 && !superTitle.toLowerCase().includes(bookshelfModalSearchQuery)) {
            return;
        }

        let totalCasesInSuper = 0;
        let solvedCasesInSuper = 0;
        subfolderNames.forEach(fName => {
            const list = folders[fName] || [];
            totalCasesInSuper += list.length;
            solvedCasesInSuper += list.filter(c => solved.includes(c.case_id)).length;
        });
        const superPct = totalCasesInSuper > 0 ? Math.round((solvedCasesInSuper / totalCasesInSuper) * 100) : 0;

        const colEl = document.createElement('div');
        colEl.className = 'bs-studio-column';
        colEl.dataset.superTitle = superTitle;

        const escapedSuperJs = escapeJsAttr(superTitle);

        colEl.innerHTML = `
            <div class="bs-studio-col-header">
                <div class="bs-studio-col-title-row">
                    <div class="bs-studio-col-title-left">
                        <span class="bs-studio-col-dot"></span>
                        <h3 class="bs-studio-col-title">${escapeHtml(superTitle)}</h3>
                    </div>
                    <span class="bs-studio-col-badge">${solvedCasesInSuper}/${totalCasesInSuper} (${superPct}%)</span>
                </div>

                <div class="bs-studio-col-toolbar">
                    <div class="bs-studio-col-order-btns">
                        <button type="button" class="bs-studio-mini-btn" onclick="window.stepSuperFolderOrder('${escapedSuperJs}', -1)" title="Spalte nach links schieben" ${superIdx === 0 ? 'disabled' : ''}>◀</button>
                        <button type="button" class="bs-studio-mini-btn" onclick="window.stepSuperFolderOrder('${escapedSuperJs}', 1)" title="Spalte nach rechts schieben" ${superIdx === orderedSuperTitles.length - 1 ? 'disabled' : ''}>▶</button>
                    </div>
                    <div class="bs-studio-col-edit-btns">
                        <button type="button" class="bs-studio-mini-btn primary" onclick="window.createSubfolderInSuperFolder('${escapedSuperJs}')">+ Ordner</button>
                        ${!isProtectedDefault ? `
                            <button type="button" class="bs-studio-mini-btn" onclick="window.renameSuperFolder('${escapedSuperJs}')" title="Überordner umbenennen">${MedIcons.edit}</button>
                            <button type="button" class="bs-studio-mini-btn danger" onclick="window.removeCustomSuperFolder('${escapedSuperJs}')" title="Überordner löschen">${MedIcons.trash}</button>
                        ` : ''}
                    </div>
                </div>

                <div class="bs-studio-col-prog-track">
                    <div class="bs-studio-col-prog-fill" style="width: ${superPct}%;"></div>
                </div>
            </div>

            <div class="bs-studio-subfolders-list"></div>
        `;

        const subListEl = colEl.querySelector('.bs-studio-subfolders-list');

        if (filteredSubfolders.length === 0) {
            subListEl.innerHTML = `
                <div class="bs-studio-empty-drop">
                    <span>Keine Unterordner in dieser Spalte.</span>
                    <small>Ziehe einen Ordner hierher oder klicke oben auf „+ Ordner“.</small>
                </div>
            `;
        } else {
            filteredSubfolders.forEach(folderName => {
                const casesInFolder = folders[folderName] || [];
                const solvedCount = casesInFolder.filter(c => solved.includes(c.case_id)).length;
                const parsedLabel = formatClinicalFolderLabel(folderName);
                const escapedFolderJs = escapeJsAttr(folderName);

                const isSubOpen = bookshelfModalSearchQuery ? true : !!bsModalSubfolderOpenState[folderName];

                const subCard = document.createElement('div');
                subCard.className = 'bs-studio-folder-card';
                subCard.draggable = true;
                subCard.dataset.folderName = folderName;
                subCard.dataset.parentSuper = superTitle;

                const casesHtml = (!bookshelfModalShowCases || !isSubOpen)
                    ? ''
                    : (casesInFolder.length === 0
                        ? `<div class="bs-studio-case-empty">Leer – Fall hierher ziehen</div>`
                        : `<div class="bs-studio-cases-wrap">
                            ${casesInFolder.map(c => {
                                const isCaseSolved = solved.includes(c.case_id);
                                const safeCaseIdJs = escapeJsAttr(c.case_id);
                                return `
                                    <div class="bs-studio-case-chip ${isCaseSolved ? 'is-solved' : ''}"
                                         draggable="true"
                                         data-case-id="${escapeHtml(c.case_id)}"
                                         title="Klicken zum Starten · Ziehen zum Verschieben">
                                        <span class="bs-case-status-dot ${isCaseSolved ? 'solved' : ''}"></span>
                                        <span class="bs-case-chip-title" onclick="window.closeBookshelfFullscreenModal(); window.loadCaseById('${safeCaseIdJs}');">${escapeHtml(c.metadata?.title || c.case_id)}</span>
                                    </div>
                                `;
                            }).join('')}
                        </div>`
                    );

                subCard.innerHTML = `
                    <div class="bs-studio-folder-top" onclick="window.toggleBsStudioSubfolder('${escapedFolderJs}')">
                        <div class="bs-studio-folder-title-wrap">
                            <span class="bs-studio-drag-grip" title="Ziehen zum Verschieben">⠿</span>
                            <span class="bs-studio-folder-chevron ${isSubOpen && bookshelfModalShowCases ? 'open' : ''}">▶</span>
                            ${parsedLabel.code ? `<span class="bs-studio-code-pill">${escapeHtml(parsedLabel.code)}</span>` : `<span class="bs-studio-folder-icon">📁</span>`}
                            <span class="bs-studio-folder-name">${escapeHtml(parsedLabel.title)}</span>
                        </div>

                        <div class="bs-studio-folder-right" onclick="event.stopPropagation();">
                            <span class="bs-studio-folder-count">${solvedCount}/${casesInFolder.length}</span>
                            <button type="button" class="folder-action-btn move-btn" onclick="window.promptMoveFolderToSuperFolder('${escapedFolderJs}')" title="In anderen Überordner verschieben">${MedIcons.move}</button>
                            <button type="button" class="folder-action-btn edit-btn" onclick="window.promptRenameSubfolder('${escapedFolderJs}')" title="Ordner umbenennen">${MedIcons.edit}</button>
                            <button type="button" class="folder-action-btn delete-folder-btn" onclick="window.deleteFolder('${escapedFolderJs}', ${casesInFolder.length})" title="Ordner löschen">${MedIcons.trash}</button>
                        </div>
                    </div>
                    ${casesHtml}
                `;

                subCard.addEventListener('dragstart', (e) => {
                    if (e.target.closest('.bs-studio-case-chip')) return;
                    e.stopPropagation();
                    bsModalDraggedPayload = { type: 'folder', name: folderName, fromSuper: superTitle };
                    subCard.classList.add('is-dragging');
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', folderName);
                    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
                });

                subCard.addEventListener('dragend', () => {
                    subCard.classList.remove('is-dragging');
                    bsModalDraggedPayload = null;
                    if (typeof window.stopMedCheckAutoScroll === 'function') window.stopMedCheckAutoScroll();
                    board.querySelectorAll('.drag-target-hover').forEach(el => el.classList.remove('drag-target-hover'));
                });

                subCard.addEventListener('dragover', (e) => {
                    if (!bsModalDraggedPayload) return;
                    e.preventDefault();
                    e.stopPropagation();
                    e.dataTransfer.dropEffect = 'move';
                    subCard.classList.add('drag-target-hover');
                });

                subCard.addEventListener('dragleave', (e) => {
                    if (!subCard.contains(e.relatedTarget)) {
                        subCard.classList.remove('drag-target-hover');
                    }
                });

                subCard.addEventListener('drop', async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    subCard.classList.remove('drag-target-hover');
                    if (typeof window.stopMedCheckAutoScroll === 'function') window.stopMedCheckAutoScroll();
                    if (!bsModalDraggedPayload) return;

                    if (bsModalDraggedPayload.type === 'case') {
                        const cId = bsModalDraggedPayload.id;
                        bsModalDraggedPayload = null;
                        await window.moveCaseToFolder(cId, folderName);
                    } else if (bsModalDraggedPayload.type === 'folder' && bsModalDraggedPayload.name !== folderName) {
                        const sourceFolder = bsModalDraggedPayload.name;
                        bsModalDraggedPayload = null;
                        window.moveFolderToSuperFolder(sourceFolder, superTitle);
                        reorderDashboardFolders(sourceFolder, folderName);
                    }
                });

                subCard.querySelectorAll('.bs-studio-case-chip').forEach(chip => {
                    const cId = chip.dataset.caseId;
                    chip.addEventListener('dragstart', (e) => {
                        e.stopPropagation();
                        bsModalDraggedPayload = { type: 'case', id: cId, fromFolder: folderName };
                        chip.classList.add('is-dragging');
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', cId);
                        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
                    });
                    chip.addEventListener('dragend', () => {
                        chip.classList.remove('is-dragging');
                        bsModalDraggedPayload = null;
                        if (typeof window.stopMedCheckAutoScroll === 'function') window.stopMedCheckAutoScroll();
                        board.querySelectorAll('.drag-target-hover').forEach(el => el.classList.remove('drag-target-hover'));
                    });
                });

                subListEl.appendChild(subCard);
            });
        }

        colEl.addEventListener('dragover', (e) => {
            if (!bsModalDraggedPayload) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            colEl.classList.add('drag-target-hover');
        });

        colEl.addEventListener('dragleave', (e) => {
            if (!colEl.contains(e.relatedTarget)) {
                colEl.classList.remove('drag-target-hover');
            }
        });

        colEl.addEventListener('drop', async (e) => {
            e.preventDefault();
            colEl.classList.remove('drag-target-hover');
            if (typeof window.stopMedCheckAutoScroll === 'function') window.stopMedCheckAutoScroll();
            if (!bsModalDraggedPayload) return;

            if (bsModalDraggedPayload.type === 'folder') {
                const fName = bsModalDraggedPayload.name;
                bsModalDraggedPayload = null;
                window.moveFolderToSuperFolder(fName, superTitle);
            } else if (bsModalDraggedPayload.type === 'case') {
                const cId = bsModalDraggedPayload.id;
                bsModalDraggedPayload = null;
                await moveCaseToSuperFolder(cId, superTitle);
            }
        });

        board.appendChild(colEl);
    });
}


(function hookFullscreenBookshelfSync() {
    const origRenderDashboardCases = window.renderDashboardCases;
    if (typeof origRenderDashboardCases === 'function') {
        window.renderDashboardCases = function() {
            origRenderDashboardCases.apply(this, arguments);
            if (isBookshelfModalOpen) {
                renderBookshelfFullscreenBoard();
            }
        };
    }
})();

// ==========================================================================
// 20. FACHRICHTUNGS-FILTER (ÜBERORDNER AUSSORTIEREN) & ORDNER-RESTORE
// ==========================================================================
let _isRenderingSpecialtyHubInternal = false;

function getExcludedSpecialtySuperFolders() {
    try {
        const raw = JSON.parse(localStorage.getItem(SPECIALTY_EXCLUDED_SUPERS_KEY) || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch (_e) {
        return [];
    }
}
window.getExcludedSpecialtySuperFolders = getExcludedSpecialtySuperFolders;

function saveExcludedSpecialtySuperFolders(list) {
    try {
        const clean = Array.from(new Set((list || []).map(s => String(s).trim()).filter(Boolean)));
        localStorage.setItem(SPECIALTY_EXCLUDED_SUPERS_KEY, JSON.stringify(clean));
    } catch (_e) {}
}

window.isSuperFolderExcludedInSpecialty = function(superTitle) {
    if (!superTitle) return false;
    const excluded = getExcludedSpecialtySuperFolders();
    return excluded.includes(superTitle.trim());
};

window.isCaseExcludedBySpecialtyFilter = function(caseObj) {
    if (!caseObj) return false;
    const folder = (caseObj.folder_name || caseObj.metadata?.medical_field || 'Allgemein').trim();
    const superFolder = getSuperFolderForCategory(folder);
    return window.isSuperFolderExcludedInSpecialty(superFolder);
};

window._shouldFilterForSpecialtyMode = function() {
    return _isRenderingSpecialtyHubInternal || currentLearningMode === 'specialty' || !!window.isSpecialtyBlindMode;
};

window.toggleSpecialtySuperFolderFilter = function(superTitle) {
    if (!superTitle) return;
    const clean = superTitle.trim();
    let excluded = getExcludedSpecialtySuperFolders();

    if (excluded.includes(clean)) {
        excluded = excluded.filter(s => s !== clean);
    } else {
        excluded.push(clean);
    }

    saveExcludedSpecialtySuperFolders(excluded);
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
    if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();
    pushFolderConfigToSupabase();
};

window.setAllSpecialtySuperFolderFilters = function(enableAll = true) {
    if (enableAll) {
        saveExcludedSpecialtySuperFolders([]);
    } else {
        const allSupers = getSuperFolderOrder();
        saveExcludedSpecialtySuperFolders(allSupers);
    }
    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
    if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();
    pushFolderConfigToSupabase();
};

// Gelöschte Online-Ordner & ausgeblendete Cloud-Fälle bei Bedarf wiederherstellen
window.restoreDeletedOnlineFoldersModal = async function() {
    const deletedFolders = Array.from(getDeletedFoldersSet());
    const hiddenCases = getHiddenCloudCaseIds();

    if (deletedFolders.length === 0 && hiddenCases.length === 0) {
        await MedUI.openDialog({
            kicker: 'Ordner-Architektur',
            title: 'Keine gelöschten Online-Ordner',
            message: 'Aktuell sind alle verfügbaren Online-Ordner und Fälle für dich eingeblendet.',
            confirmText: 'OK',
            cancelText: ''
        });
        return;
    }

    const options = [
        { value: '__ALL__', label: `Alle wiederherstellen (${deletedFolders.length} Ordner, ${hiddenCases.length} Fälle)` },
        ...deletedFolders.map(f => ({ value: f, label: `Nur Ordner „${f}“ wiederherstellen` }))
    ];

    const res = await MedUI.openDialog({
        kicker: 'Online-Bibliothek',
        title: 'Gelöschte Ordner wiederherstellen',
        message: 'Wähle aus, welche zuvor ausgeblendeten Online-Ordner wieder aus der Cloud geladen werden sollen:',
        fields: [
            {
                id: 'target',
                type: 'select',
                label: 'Wiederherzustellende Elemente',
                defaultValue: '__ALL__',
                options
            }
        ],
        confirmText: 'Wiederherstellen'
    });

    if (!res || !res.target) return;

    if (res.target === '__ALL__') {
        localStorage.setItem(DELETED_FOLDERS_SET_KEY, '[]');
        localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, '[]');
    } else {
        unmarkFolderAsDeleted(res.target);
        // Alle Fälle in hiddenCloudCases freigeben, damit loadCasesFromDatabase den Ordner neu befüllt
        localStorage.setItem(HIDDEN_CLOUD_CASES_KEY, '[]');
    }

    await pushFolderConfigToSupabase(true);
    await loadCasesFromDatabase();
    renderDashboardCases();
    if (typeof window.renderSpecialtyHub === 'function') window.renderSpecialtyHub();
};

function renderSpecialtySuperFilterBarHTML() {
    const allCasesUnfiltered = window.getRegisteredCases({ ignoreSpecialtyFilter: true });
    const excluded = getExcludedSpecialtySuperFolders();
    const superOrder = getSuperFolderOrder();

    const superCounts = {};
    superOrder.forEach(s => { superCounts[s] = 0; });
    allCasesUnfiltered.forEach(c => {
        const cat = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
        const sName = getSuperFolderForCategory(cat);
        superCounts[sName] = (superCounts[sName] || 0) + 1;
    });

    const relevantSupers = superOrder.filter(s => superCounts[s] > 0 || DEFAULT_SUPER_FOLDERS.includes(s));
    const activeSupersCount = relevantSupers.filter(s => !excluded.includes(s)).length;
    const activeCasesCount = allCasesUnfiltered.filter(c => !window.isCaseExcludedBySpecialtyFilter(c)).length;

    const chipsHtml = relevantSupers.map(sTitle => {
        const isExcluded = excluded.includes(sTitle);
        const count = superCounts[sTitle] || 0;
        const safeJs = escapeJsAttr(sTitle);
        return `
            <button type="button"
                    class="specialty-filter-chip ${isExcluded ? 'is-excluded' : 'is-active'}"
                    onclick="window.toggleSpecialtySuperFolderFilter('${safeJs}')"
                    title="${isExcluded ? 'Klicken zum Einblenden' : 'Klicken zum Aussortieren'}">
                <span class="chip-status-icon">${isExcluded ? '✕' : '✓'}</span>
                <span class="chip-name">${escapeHtml(sTitle)}</span>
                <span class="chip-count">${count}</span>
            </button>
        `;
    }).join('');

    const deletedCount = getDeletedFoldersSet().size + getHiddenCloudCaseIds().length;
    const restoreBtnHtml = deletedCount > 0
        ? `<button type="button" class="specialty-filter-action-btn" onclick="window.restoreDeletedOnlineFoldersModal()" title="Gelöschte Online-Ordner wiederherstellen">🔄 Gelöschte Ordner (${getDeletedFoldersSet().size})</button>`
        : '';

    return `
        <div id="specialty-super-filter-bar" class="specialty-super-filter-bar">
            <div class="specialty-filter-header">
                <div class="specialty-filter-title-wrap">
                    <span class="specialty-filter-kicker">FACHRICHTUNGS-FILTER (ÜBERORDNER)</span>
                    <span class="specialty-filter-sub">Klicke Überordner an, um unerwünschte Fachrichtungen und deren Themen auszusortieren.</span>
                </div>
                <div class="specialty-filter-actions">
                    <span class="specialty-filter-stat-pill">${activeSupersCount}/${relevantSupers.length} Fachrichtungen · ${activeCasesCount} Fälle aktiv</span>
                    <button type="button" class="specialty-filter-action-btn" onclick="window.setAllSpecialtySuperFolderFilters(true)">Alle an</button>
                    <button type="button" class="specialty-filter-action-btn" onclick="window.setAllSpecialtySuperFolderFilters(false)">Alle aus</button>
                    ${restoreBtnHtml}
                </div>
            </div>
            <div class="specialty-filter-chips-row">
                ${chipsHtml}
            </div>
        </div>
    `;
}
(function bindSpecialtySuperFilterEngine() {
    const attachWrapper = () => {
        const origRenderSpecialtyHub = window.renderSpecialtyHub;
        if (typeof origRenderSpecialtyHub !== 'function' || origRenderSpecialtyHub._isWrappedWithSuperFilter) return;

        const wrappedRender = function() {
            const hub = document.getElementById('specialty-hub');
            if (!hub) return;

            _isRenderingSpecialtyHubInternal = true;
            try {
                origRenderSpecialtyHub.apply(this, arguments);
            } finally {
                _isRenderingSpecialtyHubInternal = false;
            }

            const excluded = getExcludedSpecialtySuperFolders();
            if (excluded.length > 0) {
                hub.querySelectorAll('.specialty-card').forEach(card => {
                    const titleEl = card.querySelector('h3');
                    const cardTitle = titleEl ? titleEl.textContent.trim() : '';
                    if (!cardTitle) return;
                    if (excluded.includes(cardTitle) || excluded.includes(getSuperFolderForCategory(cardTitle))) {
                        card.remove();
                    }
                });
            }

            const existingBar = document.getElementById('specialty-super-filter-bar');
            if (existingBar) existingBar.remove();
            hub.insertAdjacentHTML('afterbegin', renderSpecialtySuperFilterBarHTML());

            const remainingCards = hub.querySelectorAll('.specialty-card');
            const emptyHint = hub.querySelector('.specialty-filter-empty-state');
            if (remainingCards.length === 0 && !emptyHint) {
                hub.insertAdjacentHTML('beforeend', `
                    <div class="specialty-filter-empty-state" style="grid-column: 1 / -1;">
                        <div style="font-size: 1.4rem; margin-bottom: 6px;">🎯</div>
                        <div style="font-weight: 700; color: var(--text-main); margin-bottom: 4px;">Alle Fachrichtungen sind aktuell ausgefiltert</div>
                        <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">Aktiviere oben mindestens einen Überordner, um die zugehörigen Themen im Blind-Modus zu trainieren.</div>
                        <button type="button" class="action-btn secondary btn-sm" onclick="window.setAllSpecialtySuperFolderFilters(true)">Alle Überordner aktivieren</button>
                    </div>
                `);
            }
        };

        wrappedRender._isWrappedWithSuperFilter = true;
        window.renderSpecialtyHub = wrappedRender;
    };

    attachWrapper();
    document.addEventListener('DOMContentLoaded', attachWrapper);
})();


// ==========================================================================
// 21. ARCHITEKTUR & PERFORMANCE: LAZY LOADING ENGINE FÜR MODULE
// ==========================================================================
const LazyModuleEngine = (() => {
    const loadedModules = new Map();

    // Zuordnung aller Feature- und Challenge-Module zu ihren Dateipfaden
    const MODULE_REGISTRY = {
        // Player Challenge-Module
        audit:        { path: 'js/audit.js',        globalCheck: () => typeof window.renderTimeline === 'function' },
        synapses:     { path: 'js/synapses.js',     globalCheck: () => typeof window.renderSynapsesMatrix === 'function' },
        cascade:      { path: 'js/cascade.js',      globalCheck: () => typeof window.renderCascades === 'function' },
        cat:          { path: 'js/taxonomy.js',     globalCheck: () => typeof window.renderCategorization === 'function' },
        quiz:         { path: 'js/quiz.js',         globalCheck: () => typeof window.renderQuiz === 'function' },
        doctordle:    { path: 'js/doctordle.js',    globalCheck: () => typeof window.initDoctordle === 'function' },
        flashcards:   { path: 'js/flashcards.js',   globalCheck: () => typeof window.renderFlashcards === 'function', optional: true },

        // Haupt-Views & Spezial-Modi
        pharmacology: { path: 'js/pharmacology.js', globalCheck: () => typeof window.PharmacologyModule !== 'undefined' },
        specialty:    { path: 'js/specialty.js',    globalCheck: () => typeof window.renderSpecialtyHub === 'function' && !window.renderSpecialtyHub._isLazyStub },
        mindmap:      { path: 'js/mindmap.js',      globalCheck: () => typeof window.MindmapModule !== 'undefined' },
        duel:         { path: 'js/duel.js',         globalCheck: () => typeof window.DuelModule !== 'undefined' },
        solitaire:    { path: 'js/solitaire.js',    globalCheck: () => typeof window.SolitaireModule !== 'undefined' },
        friends:      { path: 'js/friends.js',      globalCheck: () => typeof window.FriendsModule !== 'undefined' },
        emergency:    { path: 'js/emergency.js',    globalCheck: () => typeof window.EmergencyManager !== 'undefined', optional: true }
    };

    // Synchronisiert Top-Level `let`-Variablen aus app.js mit `window`, damit sowohl
    // ES-Module (`import()`) als auch klassische Skripte nahtlos darauf zugreifen können.
    function bindGlobalStateBridges() {
        const stateBridges = {
            activeCaseData:        { get: () => activeCaseData,        set: (v) => { activeCaseData = v; } },
            currentActiveChallenge:{ get: () => currentActiveChallenge,set: (v) => { currentActiveChallenge = v; } },
            clearedStepsCount:     { get: () => clearedStepsCount,     set: (v) => { clearedStepsCount = v; } },
            totalStepsCount:       { get: () => totalStepsCount,       set: (v) => { totalStepsCount = v; } },
            selectedSynapses:      { get: () => selectedSynapses,      set: (v) => { selectedSynapses = v; } },
            totalSynapseDiseases:  { get: () => totalSynapseDiseases,  set: (v) => { totalSynapseDiseases = v; } },
            solvedSynapseDiseases: { get: () => solvedSynapseDiseases, set: (v) => { solvedSynapseDiseases = v; } },
            cascadesSolvedCount:   { get: () => cascadesSolvedCount,   set: (v) => { cascadesSolvedCount = v; } },
            totalCascades:         { get: () => totalCascades,         set: (v) => { totalCascades = v; } },
            categorizationSolved:  { get: () => categorizationSolved,  set: (v) => { categorizationSolved = v; } },
            quizSolved:            { get: () => quizSolved,            set: (v) => { quizSolved = v; } },
            userQuizAnswers:       { get: () => userQuizAnswers,       set: (v) => { userQuizAnswers = v; } },
            doctordleSolved:       { get: () => doctordleSolved,       set: (v) => { doctordleSolved = v; } },
            totalDoctordlePuzzles: { get: () => totalDoctordlePuzzles, set: (v) => { totalDoctordlePuzzles = v; } },
            solvedDoctordlePuzzles:{ get: () => solvedDoctordlePuzzles,set: (v) => { solvedDoctordlePuzzles = v; } },
            currentLearningMode:   { get: () => currentLearningMode,   set: (v) => { currentLearningMode = v; } }
        };

        Object.entries(stateBridges).forEach(([key, accessor]) => {
            if (!Object.getOwnPropertyDescriptor(window, key)) {
                try {
                    Object.defineProperty(window, key, {
                        get: accessor.get,
                        set: accessor.set,
                        configurable: true
                    });
                } catch (_e) {}
            }
        });
    }

    // Lädt ein Skript erst bei Bedarf (Hybrid: klassisches Script-Tag + ES-Modul-Support)
    function loadModule(moduleKey) {
        const meta = MODULE_REGISTRY[moduleKey];
        if (!meta) return Promise.resolve(false);

        if (meta.globalCheck()) {
            loadedModules.set(moduleKey, Promise.resolve(true));
            return Promise.resolve(true);
        }

        if (loadedModules.has(moduleKey)) {
            return loadedModules.get(moduleKey);
        }

        const loadPromise = new Promise((resolve) => {
            // Prüfen, ob das Skript bereits im DOM liegt
            const existingScript = document.querySelector(`script[data-lazy-module="${moduleKey}"], script[src="${meta.path}"]`);
            if (existingScript) {
                existingScript.addEventListener('load', () => resolve(true), { once: true });
                existingScript.addEventListener('error', () => resolve(false), { once: true });
                return;
            }

            const script = document.createElement('script');
            script.src = meta.path;
            script.async = true;
            script.dataset.lazyModule = moduleKey;

            script.onload = () => {
                console.info(`⚡ [LazyLoader] Modul "${moduleKey}" (${meta.path}) erfolgreich geladen.`);
                resolve(true);
            };

            script.onerror = async () => {
                // Fallback: Versuche dynamischen ES-Module import(), falls als reines ESM bereitgestellt
                try {
                    const esm = await import(`../${meta.path}`);
                    if (esm && typeof esm === 'object') {
                        Object.entries(esm).forEach(([exportName, exportVal]) => {
                            if (exportName !== 'default' && !window[exportName]) {
                                window[exportName] = exportVal;
                            }
                        });
                    }
                    resolve(true);
                } catch (_err) {
                    if (!meta.optional) {
                        console.warn(`⚠️ [LazyLoader] Modul "${moduleKey}" (${meta.path}) nicht erreichbar – nutze internen Fallback.`);
                    }
                    resolve(false);
                }
            };

            document.body.appendChild(script);
        });

        loadedModules.set(moduleKey, loadPromise);
        return loadPromise;
    }

    function showLazySkeleton(containerId, label = 'Lade klinisches Modul...') {
        const el = document.getElementById(containerId);
        if (!el || el.children.length > 0) return;
        el.innerHTML = `
            <div class="lazy-module-loader" style="padding: 28px 20px; text-align: center; color: var(--text-muted);">
                <div class="skeleton" style="height: 18px; width: 45%; margin: 0 auto 12px auto; border-radius: 6px;"></div>
                <div style="font-size: 0.82rem; font-weight: 600; color: var(--accent-cyan, #38bdf8);">⚡ ${escapeHtml(label)}</div>
            </div>
        `;
    }

    // Prefetcht wichtige Module lautlos im Hintergrund, wenn der Browser im Leerlauf ist
    function scheduleIdlePrefetch(moduleKeys = []) {
        const runner = () => {
            moduleKeys.forEach(k => loadModule(k));
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(runner, { timeout: 2500 });
        } else {
            setTimeout(runner, 1400);
        }
    }

    return {
        init: bindGlobalStateBridges,
        load: loadModule,
        showSkeleton: showLazySkeleton,
        prefetch: scheduleIdlePrefetch
    };
})();

LazyModuleEngine.init();

// Eingebauter Fallback-Renderer für Flashcards, falls kein separates js/flashcards.js existiert
function ensureBuiltinFlashcardsRenderer() {
    if (typeof window.renderFlashcards === 'function') return;

    let fcIndex = 0;
    let fcFlipped = false;

    window.renderFlashcards = function() {
        const wrapper = document.getElementById('flashcards-wrapper');
        const badge = document.getElementById('badge-mode-flashcards');
        if (!wrapper || !activeCaseData) return;

        const cards = activeCaseData.extra_tasks?.flashcards || [];
        totalFlashcardsCount = cards.length;

        if (cards.length === 0) {
            wrapper.innerHTML = `<div class="feedback-box feedback-neutral" style="display:block;">Für diesen Fall sind keine Flashcards hinterlegt.</div>`;
            if (badge) badge.innerText = '0/0';
            window.flashcardsSolved = true;
            return;
        }

        if (fcIndex >= cards.length) fcIndex = 0;
        const card = cards[fcIndex];
        if (badge) badge.innerText = `${fcIndex + 1}/${cards.length}`;

        wrapper.innerHTML = `
            <div class="bento-stat-card" style="padding: 22px; margin-top: 10px; cursor: pointer; border: 1px solid var(--card-border);" onclick="window.flipActiveFlashcard()">
                <div style="display:flex; justify-content:space-between; font-size:0.75rem; color:var(--accent-cyan); font-weight:700; margin-bottom:10px;">
                    <span>${escapeHtml(card.category || 'Faktenwissen')} · Karte ${fcIndex + 1}/${cards.length}</span>
                    <span>${fcFlipped ? '🔄 Antwort' : '👆 Klicken zum Aufdecken'}</span>
                </div>
                <div style="font-size:1.02rem; font-weight:700; color:var(--text-main); line-height:1.5; min-height:64px; display:flex; align-items:center;">
                    ${escapeHtml(fcFlipped ? card.back : card.front)}
                </div>
                ${fcFlipped && card.mnemonic_or_context ? `
                    <div style="margin-top:12px; padding-top:10px; border-top:1px dashed var(--card-border); font-size:0.8rem; color:var(--text-muted);">
                        💡 <strong>Merksatz:</strong> ${escapeHtml(card.mnemonic_or_context)}
                    </div>
                ` : ''}
            </div>
            <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
                <button type="button" class="action-btn secondary btn-sm" style="flex:1; border-color:rgba(239,68,68,0.4); color:#fca5a5;" onclick="window.rateActiveFlashcard('hard')">1 · Unsicher (Wiederholen)</button>
                <button type="button" class="action-btn secondary btn-sm" style="flex:1; border-color:rgba(56,189,248,0.4); color:#38bdf8;" onclick="window.rateActiveFlashcard('good')">2 · Gut gewusst</button>
                <button type="button" class="action-btn btn-sm" style="flex:1;" onclick="window.rateActiveFlashcard('easy')">3 · Sitzt perfekt →</button>
            </div>
        `;
    };

    window.flipActiveFlashcard = function() {
        fcFlipped = !fcFlipped;
        window.triggerHaptic(5);
        window.renderFlashcards();
    };

    window.rateActiveFlashcard = function(rating) {
        const cards = activeCaseData?.extra_tasks?.flashcards || [];
        if (rating === 'hard' && window.SpacedRepetitionEngine && activeCaseData) {
            window.SpacedRepetitionEngine.logConceptStruggle(
                activeCaseData.case_id,
                cards[fcIndex]?.category || 'Faktenwissen',
                'flashcard_hard'
            );
        }
        fcFlipped = false;
        if (fcIndex < cards.length - 1) {
            fcIndex++;
        } else {
            window.flashcardsSolved = true;
            solvedFlashcardsCount = cards.length;
            const badge = document.getElementById('badge-mode-flashcards');
            if (badge) badge.innerText = `${cards.length}/${cards.length}`;
            window.checkFinalCompletion();
        }
        window.renderFlashcards();
    };

    window.restartFlashcardDeck = function() {
        fcIndex = 0;
        fcFlipped = false;
        window.renderFlashcards();
    };
}

// 1. Lazy-Loading Interceptor für `window.switchTab`
(function upgradeSwitchTabWithLazyLoading() {
    const baseSwitchTab = window.switchTab;

    window.switchTab = async function(tab, el) {
        // Zuerst synchron das UI umschalten (sofortiges visuelles Feedback)
        if (typeof baseSwitchTab === 'function') {
            baseSwitchTab.call(this, tab, el);
        }

        // Danach benötigtes Feature-Modul on-demand nachladen
        if (tab === 'pharmacology') {
            LazyModuleEngine.showSkeleton('pharmacology-container', 'Lade Pharmakologie-Kompass...');
            await LazyModuleEngine.load('pharmacology');
            if (window.PharmacologyModule && typeof window.PharmacologyModule.init === 'function') {
                window.PharmacologyModule.init('pharmacology-container');
            }
        } else if (tab === 'mindmap') {
            LazyModuleEngine.showSkeleton('mindmap-view', 'Lade interaktives Mindmap-Labor...');
            await LazyModuleEngine.load('mindmap');
            if (window.MindmapModule && typeof window.MindmapModule.openView === 'function') {
                window.MindmapModule.openView();
            }
        } else if (tab === 'duel') {
            LazyModuleEngine.showSkeleton('duel-view', 'Lade Klinik-Duell Arena...');
            await LazyModuleEngine.load('duel');
            if (window.DuelModule && typeof window.DuelModule.openView === 'function') {
                window.DuelModule.openView();
            }
        } else if (tab === 'solitaire') {
            LazyModuleEngine.showSkeleton('solitaire-view', 'Lade Solitaire DDx-Journey...');
            await LazyModuleEngine.load('solitaire');
            if (window.SolitaireModule) {
                if (typeof window.SolitaireModule.openView === 'function') window.SolitaireModule.openView();
                if (typeof window.SolitaireModule.syncDecksFromCloud === 'function') window.SolitaireModule.syncDecksFromCloud();
            }
        } else if (tab === 'friends') {
            LazyModuleEngine.showSkeleton('friends-view', 'Lade Community & Netzwerk...');
            await LazyModuleEngine.load('friends');
            if (window.FriendsModule && typeof window.FriendsModule.openView === 'function') {
                window.FriendsModule.openView();
            }
        }
    };
})();

// 2. Lazy-Loading Interceptor für `window.switchPlayerMode` & `window.loadCaseById`
(function upgradePlayerWithLazyLoading() {
    const baseSwitchPlayerMode = window.switchPlayerMode;

    const CHALLENGE_RENDERERS = {
        overview:   () => window.renderOverview && window.renderOverview(),
        audit:      () => window.renderTimeline && window.renderTimeline(),
        synapses:   () => window.renderSynapsesMatrix && window.renderSynapsesMatrix(),
        cascade:    () => window.renderCascades && window.renderCascades(),
        cat:        () => window.renderCategorization && window.renderCategorization(),
        quiz:       () => window.renderQuiz && window.renderQuiz(),
        doctordle:  () => window.initDoctordle && activeCaseData && window.initDoctordle(activeCaseData),
        flashcards: () => {
            ensureBuiltinFlashcardsRenderer();
            if (window.renderFlashcards) window.renderFlashcards();
        }
    };

    const CHALLENGE_CONTAINERS = {
        audit:      'player-container',
        synapses:   'synapses-grid',
        cascade:    'cascades-wrapper',
        cat:        'categorization-task',
        quiz:       'quiz-wrapper',
        doctordle:  'doctordle-hints-container',
        flashcards: 'flashcards-wrapper'
    };

    window.switchPlayerMode = async function(mode) {
        // Telemetrie: Vorherigen Challenge-Timer auswerten, neuen starten
        if (window.SpacedRepetitionEngine && typeof window.SpacedRepetitionEngine.onChallengeModeSwitch === 'function') {
            window.SpacedRepetitionEngine.onChallengeModeSwitch(mode);
        }

        if (typeof baseSwitchPlayerMode === 'function') {
            baseSwitchPlayerMode.call(this, mode);
        }

        if (mode !== 'overview') {
            const targetContainer = CHALLENGE_CONTAINERS[mode];
            if (targetContainer) {
                const el = document.getElementById(targetContainer);
                const needsRender = !el || el.innerHTML.trim() === '' || el.querySelector('.lazy-module-loader');
                if (needsRender) {
                    LazyModuleEngine.showSkeleton(targetContainer, `Lade ${mode.toUpperCase()}-Challenge...`);
                }
                await LazyModuleEngine.load(mode);
                if (needsRender && CHALLENGE_RENDERERS[mode]) {
                    try {
                        CHALLENGE_RENDERERS[mode]();
                    } catch (err) {
                        console.error(`[LazyLoader] Render-Fehler in Challenge "${mode}":`, err);
                    }
                }
            }
        } else {
            // Während der Student die Cornell-Übersicht liest, Audit-Modul im Idle-Hintergrund vorladen
            LazyModuleEngine.prefetch(['audit']);
        }

        if (typeof window.syncMobileChallengePicker === 'function') {
            window.syncMobileChallengePicker();
        }
    };

    const baseLoadCaseById = window.loadCaseById;
    window.loadCaseById = async function(caseId, opts = {}) {
        // Vor dem Öffnen eines Falls die Challenge-Container leeren, damit Lazy-Render sauber greift
        Object.values(CHALLENGE_CONTAINERS).forEach(cId => {
            const el = document.getElementById(cId);
            if (el) el.innerHTML = '';
        });

        const startMode = opts.startMode || ((opts.specialty || window.isSpecialtyBlindMode) ? 'audit' : 'overview');
        if (startMode !== 'overview') {
            await LazyModuleEngine.load(startMode);
        }

        if (typeof baseLoadCaseById === 'function') {
            baseLoadCaseById.call(this, caseId, opts);
        }

        if (window.SpacedRepetitionEngine && typeof window.SpacedRepetitionEngine.startCaseSession === 'function') {
            window.SpacedRepetitionEngine.startCaseSession(caseId, startMode);
        }
    };
})();

// 3. Lazy-Loading Proxies für Blind-Fachrichtungen (`specialty.js`), Notaufnahme & Challenge-Buttons
window.setLearningMode = async function(mode) {
    currentLearningMode = mode;
    const segTopic = document.getElementById('seg-topic');
    const segSpec = document.getElementById('seg-specialty');
    const superWrapper = document.getElementById('super-folders-wrapper');
    const specHub = document.getElementById('specialty-hub');

    if (segTopic) segTopic.classList.toggle('active', mode === 'topic');
    if (segSpec) segSpec.classList.toggle('active', mode === 'specialty');

    if (mode === 'specialty') {
        if (superWrapper) superWrapper.style.display = 'none';
        if (specHub) {
            specHub.style.display = 'grid';
            LazyModuleEngine.showSkeleton('specialty-hub', 'Lade Blind-Fachrichtungen...');
        }
        await LazyModuleEngine.load('specialty');
        if (typeof window.renderSpecialtyHub === 'function') {
            window.renderSpecialtyHub();
        }
    } else {
        if (specHub) specHub.style.display = 'none';
        if (superWrapper) superWrapper.style.display = 'flex';
        renderDashboardCases();
    }
};

window.evalCategorization = async function() {
    await LazyModuleEngine.load('cat');
    if (typeof window.evalCategorization === 'function') {
        return window.evalCategorization();
    }
};

window.evalQuiz = async function() {
    await LazyModuleEngine.load('quiz');
    if (typeof window.evalQuiz === 'function') {
        return window.evalQuiz();
    }
};

window.startEmergencyMode = async function() {
    window.triggerHaptic(12);
    const loaded = await LazyModuleEngine.load('emergency');
    if (loaded && window.EmergencyManager && typeof window.EmergencyManager.startSession === 'function') {
        window.EmergencyManager.startSession();
        return;
    }
    // Intelligenter Leitner-Notaufnahme-Fallback: Startet sofort den dringendsten Fall im Audit-Modus
    const urgentCaseId = window.SpacedRepetitionEngine?.getTopRecommendedCaseId() || BUILTIN_DEMO_CASE.case_id;
    window.loadCaseById(urgentCaseId, { startMode: 'audit', isEmergency: true });
};


// ==========================================================================
// 22. PERSISTENTE LEITNER SPACED REPETITION & KONZEPT-TELEMETRIE (SUPABASE)
// ==========================================================================
const SpacedRepetitionEngine = (() => {
    const SR_STORAGE_KEY = 'medcheck_leitner_sr_v2';
    const SR_CLOUD_ROW_PREFIX = '__MEDCHECK_SR_V2__';

    // Leitner-Intervalle in Tagen für Box 1 bis Box 5
    const LEITNER_INTERVAL_DAYS = {
        1: 1,   // Box 1: Akut / Kritisch (täglich)
        2: 3,   // Box 2: Überwachung (alle 3 Tage)
        3: 7,   // Box 3: Normalstation (alle 7 Tage)
        4: 14,  // Box 4: Ambulant (alle 14 Tage)
        5: 30   // Box 5: Langzeitgedächtnis (alle 30 Tage)
    };

    // Schwellenwert in Sekunden, ab dem eine Challenge als "Zeitverlust / Unsicherheit" gewertet wird
    const DWELL_TIME_THRESHOLD_SEC = {
        audit: 95,
        cat: 65,        // Taxonomie
        synapses: 80,
        cascade: 75,
        quiz: 90,
        doctordle: 70,
        flashcards: 60
    };

    const CHALLENGE_TO_CONCEPT_LABEL = {
        cat: 'Taxonomie',
        audit: 'Klinisches Audit & Triage',
        synapses: 'Pathophysiologie & Synapsen',
        cascade: 'Kausalkette / Kaskade',
        quiz: 'Staatsexamen-Prüfung',
        doctordle: 'Differenzialdiagnostik',
        flashcards: 'Faktenwissen',
        pharmacology: 'Pharmakologie'
    };

    let activeSession = {
        caseId: null,
        mode: 'overview',
        modeEnteredAt: 0,
        accumulatedDwellSec: {},
        sessionStruggles: []
    };

    let syncDebounceTimer = null;

    function createEmptyState() {
        return {
            version: 2,
            updatedAt: 0,
            cases: {},      // caseId -> { box, nextReviewAt, lastReviewedAt, reviewCount, lapses, totalDwellSec, struggles: { [concept]: count }, lastDiagnosis }
            concepts: {}    // conceptName -> { hits, misses, slowCount, box, lastTouchedAt }
        };
    }

    function getState() {
        try {
            const raw = JSON.parse(localStorage.getItem(SR_STORAGE_KEY) || 'null');
            if (!raw || typeof raw !== 'object') return createEmptyState();
            raw.cases = raw.cases || {};
            raw.concepts = raw.concepts || {};
            return raw;
        } catch (_e) {
            return createEmptyState();
        }
    }

    function saveState(state, triggerCloudSync = true) {
        state.updatedAt = Date.now();
        try {
            localStorage.setItem(SR_STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error('[Leitner-SR] Fehler beim lokalen Speichern:', e);
        }
        if (triggerCloudSync) {
            scheduleSupabaseSync();
        }
    }

    function ensureCaseEntry(state, caseId, caseObj = null) {
        if (!state.cases[caseId]) {
            const primaryDiag = caseObj?.metadata?.primary_disease || caseObj?.case_overview?.topic || '';
            state.cases[caseId] = {
                box: 1,
                nextReviewAt: Date.now(),
                lastReviewedAt: 0,
                reviewCount: 0,
                lapses: 0,
                totalDwellSec: 0,
                struggles: {},
                lastDiagnosis: primaryDiag
            };
        }
        return state.cases[caseId];
    }

    function ensureConceptEntry(state, conceptName) {
        const clean = String(conceptName || 'Allgemein').trim();
        if (!state.concepts[clean]) {
            state.concepts[clean] = {
                hits: 0,
                misses: 0,
                slowCount: 0,
                box: 3,
                lastTouchedAt: Date.now()
            };
        }
        return state.concepts[clean];
    }

    // ----------------------------------------------------------------------
    // 1. DWELL-TIME & UNSICHERHEITS-TRACKING
    // ----------------------------------------------------------------------
    function startCaseSession(caseId, initialMode = 'overview') {
        flushActiveModeDwellTime();
        activeSession = {
            caseId: caseId,
            mode: initialMode,
            modeEnteredAt: Date.now(),
            accumulatedDwellSec: {},
            sessionStruggles: []
        };
    }

    function flushActiveModeDwellTime() {
        if (!activeSession.caseId || !activeSession.modeEnteredAt) return;
        const elapsedSec = Math.round((Date.now() - activeSession.modeEnteredAt) / 1000);
        activeSession.modeEnteredAt = Date.now();

        // Ignoriere reines Lesen in der Übersicht oder unplausible Inaktivität (> 15 Min Tab offen gelassen)
        if (activeSession.mode === 'overview' || elapsedSec < 3 || elapsedSec > 900) return;

        const mode = activeSession.mode;
        activeSession.accumulatedDwellSec[mode] = (activeSession.accumulatedDwellSec[mode] || 0) + elapsedSec;

        const state = getState();
        const entry = ensureCaseEntry(state, activeSession.caseId, activeCaseData);
        entry.totalDwellSec = (entry.totalDwellSec || 0) + elapsedSec;

        const threshold = DWELL_TIME_THRESHOLD_SEC[mode] || 80;
        if (activeSession.accumulatedDwellSec[mode] >= threshold) {
            const conceptLabel = CHALLENGE_TO_CONCEPT_LABEL[mode] || mode;
            entry.struggles[conceptLabel] = (entry.struggles[conceptLabel] || 0) + 1;

            const cEntry = ensureConceptEntry(state, conceptLabel);
            cEntry.slowCount += 1;
            cEntry.box = Math.max(1, cEntry.box - 1);
            cEntry.lastTouchedAt = Date.now();

            // Schwellenwert hochsetzen, damit nicht jede Sekunde erneut getriggert wird
            activeSession.accumulatedDwellSec[mode] = -30;
        }

        saveState(state, false);
    }

    function onChallengeModeSwitch(newMode) {
        flushActiveModeDwellTime();
        activeSession.mode = newMode;
        activeSession.modeEnteredAt = Date.now();
    }

    // Loggt gezielt einen Fehler oder eine Unsicherheit bei einem Konzept (Taxonomie, Pharma, Diagnose)
    function logConceptStruggle(caseId, conceptName, reason = 'error') {
        const targetCaseId = caseId || activeCaseData?.case_id || activeSession.caseId;
        const cleanConcept = String(conceptName || 'Diagnostik').trim();
        const state = getState();

        const cEntry = ensureConceptEntry(state, cleanConcept);
        cEntry.misses += 1;
        cEntry.box = 1; // Sofort zurück in Leitner-Box 1!
        cEntry.lastTouchedAt = Date.now();

        if (targetCaseId) {
            const caseEntry = ensureCaseEntry(state, targetCaseId, activeCaseData);
            caseEntry.struggles[cleanConcept] = (caseEntry.struggles[cleanConcept] || 0) + 1;
            caseEntry.lapses = (caseEntry.lapses || 0) + 1;
            // Bei Unsicherheit/Fehler rutscht der Fall in Box 1 und wird für sofortiges Re-Training fällig
            caseEntry.box = 1;
            caseEntry.nextReviewAt = Date.now() + (6 * 60 * 60 * 1000); // In 6 Stunden wieder hochpriorisiert

            // Auch die Primärdiagnose des Falls als Konzept verknüpfen
            const primaryDiag = activeCaseData?.metadata?.primary_disease;
            if (primaryDiag && primaryDiag !== cleanConcept) {
                caseEntry.struggles[primaryDiag] = (caseEntry.struggles[primaryDiag] || 0) + 1;
                caseEntry.lastDiagnosis = primaryDiag;
            }
        }

        if (!activeSession.sessionStruggles.includes(cleanConcept)) {
            activeSession.sessionStruggles.push(cleanConcept);
        }

        saveState(state, true);
    }

    function logConceptSuccess(caseId, conceptName) {
        const cleanConcept = String(conceptName || 'Diagnostik').trim();
        const state = getState();
        const cEntry = ensureConceptEntry(state, cleanConcept);
        cEntry.hits += 1;
        cEntry.box = Math.min(5, (cEntry.box || 2) + 1);
        cEntry.lastTouchedAt = Date.now();
        saveState(state, false);
    }

    // ----------------------------------------------------------------------
    // 2. LEITNER BOX-ALGORITHMUS BEI FALL-ABSCHLUSS
    // ----------------------------------------------------------------------
    function recordCaseReview(caseId, quality = 'good') {
        if (!caseId) return;
        flushActiveModeDwellTime();

        const state = getState();
        const allCases = window.getRegisteredCases ? window.getRegisteredCases({ ignoreSpecialtyFilter: true }) : [];
        const caseObj = allCases.find(c => c.case_id === caseId) || activeCaseData;
        const entry = ensureCaseEntry(state, caseId, caseObj);

        const hadSessionStruggles = activeSession.caseId === caseId && activeSession.sessionStruggles.length > 0;
        const effectiveQuality = (quality === 'again' || quality === 'hard')
            ? quality
            : (hadSessionStruggles ? 'hard' : 'good');

        entry.reviewCount = (entry.reviewCount || 0) + 1;
        entry.lastReviewedAt = Date.now();

        if (effectiveQuality === 'again') {
            entry.box = 1;
            entry.lapses = (entry.lapses || 0) + 1;
        } else if (effectiveQuality === 'hard') {
            // Bei Unsicherheiten während des Falls maximal Box 2 (kurzes 3-Tage-Intervall)
            entry.box = Math.max(1, Math.min(2, entry.box));
        } else {
            // Sauber gelöst -> Aufstieg in die nächste Leitner-Box (bis Box 5)
            entry.box = Math.min(5, (entry.box || 1) + 1);
            // Alte Struggle-Counter bei fehlerfreiem Durchlauf um 1 abbauen
            Object.keys(entry.struggles || {}).forEach(k => {
                entry.struggles[k] = Math.max(0, entry.struggles[k] - 1);
                if (entry.struggles[k] === 0) delete entry.struggles[k];
            });
        }

        const intervalDays = LEITNER_INTERVAL_DAYS[entry.box] || 1;
        entry.nextReviewAt = Date.now() + (intervalDays * 24 * 60 * 60 * 1000);

        saveState(state, true);
        window.dispatchEvent(new CustomEvent('sr:updated'));
    }

    // ----------------------------------------------------------------------
    // 3. PRIORISIERUNGS-ALGORITHMUS FÜR DEN FEED ("YOUR LESSON" & VISITE)
    // ----------------------------------------------------------------------
    function getCaseLeitnerTelemetry(caseObj, solvedIds = null, stateOverride = null) {
        const state = stateOverride || getState();
        const solved = solvedIds || JSON.parse(localStorage.getItem('solved_cases') || '[]');
        const cId = caseObj.case_id;
        const entry = state.cases[cId];
        const isSolved = solved.includes(cId);
        const savedProgress = ProgressManager.getCaseProgress(cId);
        const inProgress = !isSolved && savedProgress && Object.keys(savedProgress).filter(k => k !== 'updatedAt').length > 0;

        const now = Date.now();
        const box = entry?.box || (isSolved ? 2 : 1);
        const nextReviewAt = entry?.nextReviewAt || 0;
        const isDue = isSolved && nextReviewAt > 0 && now >= nextReviewAt;
        const overdueDays = (isSolved && nextReviewAt > 0)
            ? Math.max(0, (now - nextReviewAt) / (24 * 60 * 60 * 1000))
            : 0;

        // Dominantes Problem-Konzept dieses Falls ermitteln
        const strugglesMap = entry?.struggles || {};
        const topStruggleEntry = Object.entries(strugglesMap).sort((a, b) => b[1] - a[1])[0];
        const topStruggleConcept = topStruggleEntry ? topStruggleEntry[0] : null;
        const totalStruggleCount = Object.values(strugglesMap).reduce((acc, v) => acc + v, 0);

        // Leitner-Prioritäts-Score berechnen (je höher, desto weiter oben im Feed)
        let priorityScore = 0;

        if (inProgress) {
            priorityScore += 140; // Angefangene Fälle zuerst beenden
        }
        if (totalStruggleCount > 0) {
            priorityScore += Math.min(180, totalStruggleCount * 35); // Fälle mit Konzept-Unsicherheiten stark pushen
        }
        if (isDue) {
            priorityScore += 160 + Math.min(100, overdueDays * 15); // Fällige Leitner-Wiederholungen
        }
        if (!isSolved && !inProgress) {
            priorityScore += 95; // Neue, noch ungelöste Fälle
        }

        // Niedrige Leitner-Boxen höher gewichten als Box 4/5
        priorityScore += (6 - box) * 18;

        // Klinische Triage-Kategorie bestimmen
        let triageState = 'new'; // 'critical' | 'watch' | 'stable' | 'new'
        if (totalStruggleCount >= 2 || (isSolved && box === 1) || (isDue && box <= 2)) {
            triageState = 'critical';
        } else if (isDue || inProgress || (isSolved && box === 2) || totalStruggleCount === 1) {
            triageState = 'watch';
        } else if (isSolved && box >= 3) {
            triageState = 'stable';
        }

        return {
            caseId: cId,
            box,
            isSolved,
            inProgress,
            isDue,
            overdueDays,
            topStruggleConcept,
            totalStruggleCount,
            triageState,
            priorityScore,
            nextReviewAt
        };
    }

    function getPrioritizedCases(allCasesInput = null, folderFilter = 'ALL') {
        const allCases = allCasesInput || (window.getRegisteredCases ? window.getRegisteredCases() : [BUILTIN_DEMO_CASE, ...getCustomCases()]);
        const solved = JSON.parse(localStorage.getItem('solved_cases') || '[]');
        const state = getState();

        const filtered = allCases.filter(c => {
            if (!folderFilter || folderFilter === 'ALL') return true;
            const rawCat = (c.folder_name || c.metadata?.medical_field || 'Allgemein').trim();
            const superCat = getSuperFolderForCategory(rawCat);
            return rawCat === folderFilter || superCat === folderFilter;
        });

        return filtered
            .map(c => ({
                caseObj: c,
                sr: getCaseLeitnerTelemetry(c, solved, state)
            }))
            .sort((a, b) => b.sr.priorityScore - a.sr.priorityScore);
    }

    function getTopRecommendedCaseId() {
        const ranked = getPrioritizedCases();
        return ranked[0]?.caseObj?.case_id || BUILTIN_DEMO_CASE.case_id;
    }

    // ----------------------------------------------------------------------
    // 4. SUPABASE CLOUD-SYNCHRONISATION (MULTI-CHANNEL FALLBACK)
    // ----------------------------------------------------------------------
    function getUserSrCloudRowId(userId) {
        return `${SR_CLOUD_ROW_PREFIX}_${userId}`;
    }

    async function pushToSupabaseNow() {
        const sb = getActiveSupabaseClient();
        if (!sb || !sb.auth) return;

        try {
            const { data: { session } } = await sb.auth.getSession();
            const user = session?.user;
            if (!user) return;

            const state = getState();

            // 1. Speichern als privater System-Datensatz in `cases` (funktioniert garantiert mit bestehendem Schema)
            await sb.from('cases').upsert({
                case_id: getUserSrCloudRowId(user.id),
                title: '__SYSTEM_SPACED_REPETITION_V2__',
                medical_field: '__SYSTEM__',
                is_public: false,
                user_id: user.id,
                created_by: user.id,
                content: state
            }, { onConflict: 'case_id' });

            // 2. Zusätzlich in `spaced_repetition` Tabelle synchronisieren (falls in schema.sql angelegt)
            const srRows = Object.entries(state.cases || {}).map(([cId, entry]) => ({
                user_id: user.id,
                case_id: cId,
                leitner_box: entry.box || 1,
                next_review_at: new Date(entry.nextReviewAt || Date.now()).toISOString(),
                last_reviewed_at: entry.lastReviewedAt ? new Date(entry.lastReviewedAt).toISOString() : null,
                review_count: entry.reviewCount || 0,
                lapses: entry.lapses || 0,
                struggle_concepts: entry.struggles || {},
                total_dwell_sec: entry.totalDwellSec || 0
            }));

            if (srRows.length > 0) {
                await sb.from('spaced_repetition')
                    .upsert(srRows, { onConflict: 'user_id,case_id' })
                    .catch(() => {});
            }
        } catch (err) {
            console.warn('[Leitner-SR] Cloud-Sync im Hintergrund übersprungen:', err);
        }
    }

    function scheduleSupabaseSync() {
        if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
        syncDebounceTimer = setTimeout(pushToSupabaseNow, 800);
    }

    async function syncFromSupabase(prefetchedCasesData = null, currentUser = null) {
        const sb = getActiveSupabaseClient();
        if (!sb || !sb.auth) return;

        try {
            let user = currentUser;
            if (!user) {
                const { data: { session } } = await sb.auth.getSession();
                user = session?.user;
            }
            if (!user) return;

            const localState = getState();
            const srRowId = getUserSrCloudRowId(user.id);
            let cloudRow = Array.isArray(prefetchedCasesData)
                ? prefetchedCasesData.find(r => r.case_id === srRowId)
                : null;

            if (!cloudRow) {
                const { data } = await sb.from('cases')
                    .select('content')
                    .eq('case_id', srRowId)
                    .maybeSingle();
                cloudRow = data;
            }

            const cloudState = cloudRow?.content;
            if (cloudState && cloudState.version === 2 && (cloudState.updatedAt || 0) > (localState.updatedAt || 0)) {
                localStorage.setItem(SR_STORAGE_KEY, JSON.stringify(cloudState));
                window.dispatchEvent(new CustomEvent('sr:updated'));
            }
        } catch (_e) {}
    }

    // ----------------------------------------------------------------------
    // 5. DASHBOARD WIDGET ("STATIONS-VISITE & PATIENTEN-MONITORING")
    // ----------------------------------------------------------------------
    function renderDashboardWidget(containerId = 'sr-dashboard-widget', activeFilter = 'ALL') {
        const container = document.getElementById(containerId);
        if (!container) return;

        const ranked = getPrioritizedCases(null, activeFilter);
        const criticalList = ranked.filter(item => item.sr.triageState === 'critical');
        const watchList = ranked.filter(item => item.sr.triageState === 'watch');
        const stableList = ranked.filter(item => item.sr.triageState === 'stable');

        // Schwächstes globales Konzept ermitteln
        const state = getState();
        const weakConceptEntry = Object.entries(state.concepts || {})
            .filter(([, data]) => (data.misses + data.slowCount) > 0)
            .sort((a, b) => (b[1].misses * 2 + b[1].slowCount) - (a[1].misses * 2 + a[1].slowCount))[0];

        const weakConceptText = weakConceptEntry
            ? `Fokus-Konzept: <strong>${escapeHtml(weakConceptEntry[0])}</strong>`
            : `${criticalList.length > 0 ? `${criticalList.length} Fälle benötigen akute Leitner-Visite` : 'Alle Stationen stabil – bereit für neue Fälle'}`;

        const nextVisiteCase = criticalList[0]?.caseObj || watchList[0]?.caseObj || ranked[0]?.caseObj;
        const safeNextId = escapeHtml(nextVisiteCase?.case_id || BUILTIN_DEMO_CASE.case_id).replace(/'/g, "\\'");

        const focusTag = weakConceptEntry
            ? `<span class="sr-minimal-focus" title="Fokus-Konzept">${escapeHtml(weakConceptEntry[0])}</span>`
            : '';

        container.innerHTML = `
            <div class="sr-minimal-bar">
                <div class="sr-minimal-left">
                    <span class="sr-minimal-title">Visite</span>
                    ${focusTag}
                </div>

                <div class="sr-minimal-right">
                    <div class="sr-dot-legend">
                        <span class="sr-dot-count is-critical" title="${criticalList.length} Kritisch"><i></i>${criticalList.length}</span>
                        <span class="sr-dot-count is-watch" title="${watchList.length} Überwachung / Fällig"><i></i>${watchList.length}</span>
                        <span class="sr-dot-count is-stable" title="${stableList.length} Stabil"><i></i>${stableList.length}</span>
                    </div>
                    <button type="button" class="action-btn btn-sm sr-minimal-start-btn" onclick="window.loadCaseById('${safeNextId}', { resetForReview: ${criticalList.length > 0 || watchList.some(w => w.sr.isDue)} })">
                        Starten
                    </button>
                </div>
            </div>
        `;
    }

    return {
        getState,
        startCaseSession,
        onChallengeModeSwitch,
        logConceptStruggle,
        logConceptSuccess,
        recordCaseReview,
        getCaseLeitnerTelemetry,
        getPrioritizedCases,
        getTopRecommendedCaseId,
        renderDashboardWidget,
        syncFromSupabase,
        pushToSupabaseNow
    };
})();

window.SpacedRepetitionEngine = SpacedRepetitionEngine;

window.selectSrFolder = function(folderName) {
    SpacedRepetitionEngine.renderDashboardWidget('sr-dashboard-widget', folderName || 'ALL');
};

// Automatische Hooks in Skill-Tracking & Bento-Dashboard-Feed
(function bindLeitnerTelemetryHooks() {
    // 1. `trackSkill` erweitern: Jeder Fehlgriff im Audit/Quiz/Taxonomie fließt sofort in die Leitner-Engine
    const origTrackSkill = window.trackSkill || trackSkill;
    window.trackSkill = function(skillTag, isHit) {
        if (typeof origTrackSkill === 'function') {
            origTrackSkill(skillTag, isHit);
        }
        const map = {
            "Diagnostics": "Diagnostik",
            "Pharmacology": "Pharmakologie",
            "Pathophysiology": "Pathophysiologie",
            "Triage": "Triage"
        };
        const cleanConcept = map[skillTag] || skillTag || "Diagnostik";
        if (isHit) {
            SpacedRepetitionEngine.logConceptSuccess(activeCaseData?.case_id, cleanConcept);
        } else {
            SpacedRepetitionEngine.logConceptStruggle(activeCaseData?.case_id, cleanConcept, 'skill_miss');
        }
    };

    // 2. Hero-Button "Join Now" startet immer den am höchsten priorisierten Leitner-Fall
    window.startNextRecommendedCase = function() {
        const topId = SpacedRepetitionEngine.getTopRecommendedCaseId();
        if (topId) {
            const solved = JSON.parse(localStorage.getItem('solved_cases') || '[]');
            const isReview = solved.includes(topId);
            window.loadCaseById(topId, { resetForReview: isReview });
        }
    };

    // 3. „Your Lesson“-Tabelle (#bento-your-lesson-tbody) mit Leitner-Priorisierung & Konzept-Badges upgraden
    const origUpdateBento = window.updateBentoDashboardWidgets;
    window.updateBentoDashboardWidgets = function() {
        if (typeof origUpdateBento === 'function') {
            origUpdateBento.apply(this, arguments);
        }

        const tbody = document.getElementById('bento-your-lesson-tbody');
        if (tbody) {
            const solvedIds = safeJsonParse(localStorage.getItem('solved_cases'), []);
            const prioritized = SpacedRepetitionEngine.getPrioritizedCases().slice(0, 4);
            tbody.innerHTML = prioritized.map(({ caseObj: c, sr }) => buildExecutiveLessonCardHtml(c, sr, solvedIds)).join('');
        }

        SpacedRepetitionEngine.renderDashboardWidget('sr-dashboard-widget', 'ALL');
    };
})();

// ==========================================================================
// 23. CLINICAL DIDACTICS ENGINE (HOTSPOT-GUARD, CBM-QUIZ, CASCADE-INTERCEPT)
// ==========================================================================
const ClinicalDidacticsEngine = (() => {
    // Speichert die Selbstsicherheit (Confidence) pro Quiz-Frage: 'sure' | 'unsure' | 'guess'
    let quizConfidenceMap = {};
    // Speichert durchgestrichene Distraktoren: { "qIdx_optIdx": true }
    let struckOptionsMap = {};

    // ----------------------------------------------------------------------
    // 1. FUZZY-HOTSPOT-SANITIZER (Verhindert unlösbare 8/9 Audit-Fälle!)
    // ----------------------------------------------------------------------
    function sanitizeCaseHotspots(caseData) {
        if (!caseData || !Array.isArray(caseData.timeline)) return caseData;

        const normalizeQuotesAndDashes = (str) => String(str || '')
            .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
            .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\u00A0/g, ' ')
            .replace(/\s+/g, ' ');

        caseData.timeline.forEach((step) => {
            if (!step || typeof step.content !== 'string' || !Array.isArray(step.hotspots)) return;

            step.hotspots.forEach((hs) => {
                if (!hs || typeof hs.phrase !== 'string') return;
                const rawPhrase = hs.phrase.trim();
                if (!rawPhrase) return;

                // Exakter Treffer vorhanden -> alles perfekt
                if (step.content.includes(rawPhrase)) return;

                // Falls kein exakter Treffer: Normalisierten Vergleich durchführen
                const normContent = normalizeQuotesAndDashes(step.content);
                const normPhrase = normalizeQuotesAndDashes(rawPhrase);

                const idx = normContent.toLowerCase().indexOf(normPhrase.toLowerCase());
                if (idx !== -1) {
                    // Übernehme die normalisierte Form in beide Strings, damit audit.js garantiert matcht!
                    step.content = normContent;
                    hs.phrase = normContent.slice(idx, idx + normPhrase.length);
                    console.info(`🛠️ [Hotspot-Guard] Substring in Schritt ${step.step_id} automatisch synchronisiert: "${hs.phrase}"`);
                } else {
                    // Fallback: Suche über erstes und letztes Wort der Phrase (falls KI ein Wort verändert hat)
                    const words = normPhrase.split(' ').filter(Boolean);
                    if (words.length >= 3) {
                        const firstWord = words[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                        const lastWord = words[words.length - 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                        const fuzzyRegex = new RegExp(`${firstWord}[\\s\\S]{1,140}?${lastWord}`, 'i');
                        const match = step.content.match(fuzzyRegex);
                        if (match && match[0]) {
                            hs.phrase = match[0];
                            console.info(`🛠️ [Hotspot-Guard] Fuzzy-Repair in Schritt ${step.step_id} erfolgreich: "${hs.phrase}"`);
                        }
                    }
                }
            });
        });

        return caseData;
    }

    // ----------------------------------------------------------------------
    // 2. QUIZ UPGRADE: DISTRAKTOR-STRIKEOUT & CONFIDENCE-BASED MARKING (CBM)
    // ----------------------------------------------------------------------
    function enhanceQuizDOM() {
        const quizWrapper = document.getElementById('quiz-wrapper');
        if (!quizWrapper || !activeCaseData?.extra_tasks?.master_quiz) return;

        const questions = activeCaseData.extra_tasks.master_quiz;
        const cards = quizWrapper.querySelectorAll('.quiz-card, .depot-q-card, [data-question-index]');

        // Falls quiz.js eigene Container nutzt, iterieren wir über die Kinder von #quiz-wrapper
        const targetBlocks = cards.length > 0 ? Array.from(cards) : Array.from(quizWrapper.children);

        targetBlocks.forEach((block, qIdx) => {
            if (qIdx >= questions.length) return;
            if (block.dataset.didacticsEnhanced === 'true') return;
            block.dataset.didacticsEnhanced = 'true';

            // A) Rechtsklick / Doppelklick zum Durchstreichen von Distraktoren (USMLE/IMPP-Style)
            const optButtons = block.querySelectorAll('button, .quiz-option, .quiz-opt-btn');
            optButtons.forEach((btn, optIdx) => {
                btn.title = 'Links-Klick: Auswählen · Rechts-Klick: Als Distraktor durchstreichen';
                btn.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    toggleOptionStrikeout(qIdx, optIdx, btn);
                });
            });

            // B) Confidence-Selector unter jede Frage injizieren
            const currentConf = quizConfidenceMap[qIdx] || 'sure';
            const confBar = document.createElement('div');
            confBar.className = 'cbm-confidence-bar';
            confBar.style.cssText = 'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-top:10px; padding:8px 12px; border-radius:8px; background:rgba(15,23,42,0.45); border:1px dashed var(--card-border); font-size:0.74rem;';
            confBar.innerHTML = `
                <span style="color:var(--text-muted); font-weight:600;">🎯 Deine Diagnosesicherheit (CBM):</span>
                <div style="display:flex; gap:6px;">
                    <button type="button" class="cbm-pill ${currentConf === 'sure' ? 'active' : ''}" data-q="${qIdx}" data-conf="sure" style="padding:3px 9px; border-radius:6px; border:1px solid rgba(16,185,129,0.4); background:${currentConf === 'sure' ? 'rgba(16,185,129,0.22)' : 'transparent'}; color:#6ee7b7; cursor:pointer; font-weight:700; font-size:0.72rem;">
                        ✓ Sicher
                    </button>
                    <button type="button" class="cbm-pill ${currentConf === 'unsure' ? 'active' : ''}" data-q="${qIdx}" data-conf="unsure" style="padding:3px 9px; border-radius:6px; border:1px solid rgba(245,158,11,0.4); background:${currentConf === 'unsure' ? 'rgba(245,158,11,0.22)' : 'transparent'}; color:#fcd34d; cursor:pointer; font-weight:700; font-size:0.72rem;">
                        🤔 50:50
                    </button>
                    <button type="button" class="cbm-pill ${currentConf === 'guess' ? 'active' : ''}" data-q="${qIdx}" data-conf="guess" style="padding:3px 9px; border-radius:6px; border:1px solid rgba(239,68,68,0.4); background:${currentConf === 'guess' ? 'rgba(239,68,68,0.22)' : 'transparent'}; color:#fca5a5; cursor:pointer; font-weight:700; font-size:0.72rem;">
                        🎲 Geraten
                    </button>
                </div>
            `;

            confBar.querySelectorAll('.cbm-pill').forEach(pill => {
                pill.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const q = Number(pill.dataset.q);
                    const conf = pill.dataset.conf;
                    quizConfidenceMap[q] = conf;

                    confBar.querySelectorAll('.cbm-pill').forEach(p => {
                        const isSel = p.dataset.conf === conf;
                        p.classList.toggle('active', isSel);
                        if (p.dataset.conf === 'sure') p.style.background = isSel ? 'rgba(16,185,129,0.22)' : 'transparent';
                        if (p.dataset.conf === 'unsure') p.style.background = isSel ? 'rgba(245,158,11,0.22)' : 'transparent';
                        if (p.dataset.conf === 'guess') p.style.background = isSel ? 'rgba(239,68,68,0.22)' : 'transparent';
                    });
                    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(4);
                });
            });

            block.appendChild(confBar);
        });
    }

    function toggleOptionStrikeout(qIdx, optIdx, btnEl) {
        const key = `${qIdx}_${optIdx}`;
        struckOptionsMap[key] = !struckOptionsMap[key];
        const isStruck = struckOptionsMap[key];

        btnEl.style.textDecoration = isStruck ? 'line-through' : 'none';
        btnEl.style.opacity = isStruck ? '0.42' : '1';
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
    }

    // Wertet nach `evalQuiz()` die Confidence-Matrix aus und speist sie in Leitner & Lern-Depot ein
    function evaluateQuizConfidenceTelemetry() {
        if (!activeCaseData?.extra_tasks?.master_quiz) return;
        const questions = activeCaseData.extra_tasks.master_quiz;
        let highConfidenceErrors = [];
        let luckyGuesses = [];

        questions.forEach((q, qIdx) => {
            const userAns = userQuizAnswers?.[qIdx];
            if (userAns === undefined || userAns === null) return;

            const isCorrect = Number(userAns) === Number(q.correct_index);
            const conf = quizConfidenceMap[qIdx] || 'sure';
            const targetConcept = q.target_disease || activeCaseData.metadata?.primary_disease || 'Staatsexamen-Quiz';

            if (!isCorrect && conf === 'sure') {
                // KRITISCH: Student war sich 100 % sicher, lag aber falsch (Cognitive Bias!)
                highConfidenceErrors.push({ qIdx: qIdx + 1, concept: targetConcept, question: q.question, correctOpt: q.options?.[q.correct_index] });
                if (window.SpacedRepetitionEngine) {
                    window.SpacedRepetitionEngine.logConceptStruggle(activeCaseData.case_id, targetConcept, 'high_confidence_bias');
                }
                // Automatisch als Warn-Eintrag ins persönliche Lern-Depot sichern
                if (typeof createDepotEntry === 'function' && q.options?.[q.correct_index]) {
                    createDepotEntry({
                        case_id: activeCaseData.case_id,
                        case_title: activeCaseData.metadata?.title || activeCaseData.case_id,
                        category: activeCaseData.folder_name || 'Cognitive Bias',
                        cue_context: `⚠️ High-Confidence Irrtum (${targetConcept})`,
                        highlighted_text: `Korrekte Antwort: ${q.options[q.correct_index]}`
                    });
                }
            } else if (isCorrect && (conf === 'guess' || conf === 'unsure')) {
                // LUCKY GUESS: Richtig geraten -> Trotzdem in Leitner-Box 1/2 wiederholen!
                luckyGuesses.push({ qIdx: qIdx + 1, concept: targetConcept });
                if (window.SpacedRepetitionEngine) {
                    window.SpacedRepetitionEngine.logConceptStruggle(activeCaseData.case_id, targetConcept, 'lucky_guess');
                }
            }
        });

        // VisuellesMetakognitions-Feedback unter #quiz-fb anhängen
        const quizFb = document.getElementById('quiz-fb');
        if (quizFb && (highConfidenceErrors.length > 0 || luckyGuesses.length > 0)) {
            const metaBox = document.createElement('div');
            metaBox.style.cssText = 'margin-top:12px; padding:12px 14px; border-radius:10px; background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.3); font-size:0.82rem; line-height:1.5;';
            metaBox.innerHTML = `
                <div style="font-weight:800; color:var(--accent-cyan, #38bdf8); margin-bottom:6px;">
                    🧠 Metakognitive Prüfungs-Analyse (Confidence-Based Marking)
                </div>
                ${highConfidenceErrors.length > 0 ? `
                    <div style="color:#fca5a5; margin-bottom:4px;">
                        ⚠️ <strong>Blinder Fleck detektiert (Frage ${highConfidenceErrors.map(e => e.qIdx).join(', ')}):</strong> Du warst dir sicher, lagst aber falsch. Die korrekte Kernaussage wurde automatisch in dein <strong>📌 Lern-Depot</strong> übertragen und für die Leitner-Visite (Box 1) markiert!
                    </div>
                ` : ''}
                ${luckyGuesses.length > 0 ? `
                    <div style="color:#fcd34d;">
                        🎲 <strong>Zufallstreffer erkannt (Frage ${luckyGuesses.map(e => e.qIdx).join(', ')}):</strong> Du hast richtig getippt, warst aber unsicher. Das Konzept <em>${escapeHtml(luckyGuesses[0].concept)}</em> bleibt im kurzen Wiederholungsintervall, bis es sicher sitzt.
                    </div>
                ` : ''}
            `;
            quizFb.appendChild(metaBox);
        }
    }

    // ----------------------------------------------------------------------
    // 3. CLINICAL CASCADES UPGRADE: "BREAK THE CASCADE" (PHARMA-SYNTHESE)
    // ----------------------------------------------------------------------
    function injectCascadePharmacologyPrompt() {
        const wrapper = document.getElementById('cascades-wrapper');
        if (!wrapper || !activeCaseData?.extra_tasks?.clinical_cascades) return;
        if (document.getElementById('cascade-pharma-synthesis-box')) return;

        // Nur anzeigen, wenn mindestens eine Kaskade vorhanden ist
        const firstCascade = activeCaseData.extra_tasks.clinical_cascades[0];
        if (!firstCascade || !Array.isArray(firstCascade.cascade) || firstCascade.cascade.length < 6) return;

        const targetStageObj = firstCascade.cascade[6] || firstCascade.cascade[firstCascade.cascade.length - 2]; // 07_Therapeutische Intervention
        const pathoStageObj = firstCascade.cascade[2] || firstCascade.cascade[1]; // 03_Zellulärer Mechanismus

        const synthBox = document.createElement('div');
        synthBox.id = 'cascade-pharma-synthesis-box';
        synthBox.style.cssText = 'margin-top: 18px; padding: 16px; border-radius: 12px; background: rgba(2, 132, 199, 0.08); border: 1px dashed rgba(56, 189, 248, 0.35);';
        synthBox.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                <span style="font-size:0.84rem; font-weight:800; color:var(--accent-cyan, #38bdf8);">
                    💊 Sokratischer Transfer (Bloom Stufe 5): Break the Cascade
                </span>
                <span style="font-size:0.7rem; padding:2px 8px; border-radius:999px; background:rgba(56,189,248,0.15); color:#38bdf8; font-weight:700;">
                    Pathophysiologie × Therapie
                </span>
            </div>
            <div style="font-size:0.83rem; color:var(--text-main); line-height:1.5; margin-bottom:10px;">
                Überlege dir vor dem Weiterklicken: Durch welchen exakten molekularen oder klinischen Eingriff durchbrichst du bei <strong>${escapeHtml(firstCascade.disease || activeCaseData.metadata?.primary_disease || 'diesem Krankheitsbild')}</strong> den Übergang von <em>„${escapeHtml(pathoStageObj?.content || 'Pathophysiologie')}“</em> zum Endschaden?
            </div>
            <button type="button" class="action-btn secondary btn-sm" onclick="this.nextElementSibling.style.display='block'; this.style.display='none'; window.triggerHaptic(6);">
                🔍 Therapeutischen Angriffspunkt prüfen
            </button>
            <div style="display:none; margin-top:10px; padding:10px 12px; border-radius:8px; background:rgba(16,185,129,0.12); border:1px solid rgba(16,185,129,0.3); font-size:0.82rem; color:var(--text-main);">
                <strong>✓ Kausale Intervention (Stufe 07):</strong> ${escapeHtml(targetStageObj?.content || 'Siehe Leitlinien-Therapie in der Übersicht.')}
            </div>
        `;
        wrapper.appendChild(synthBox);
    }

    // ----------------------------------------------------------------------
    // 4. SOKRATISCHER KI-TUTOR ON-DEMAND (NUTZT DEINE /api/gemini.js)
    // ----------------------------------------------------------------------
    window.askSocraticAiTutor = async function(contextType = 'general', btnEl = null) {
        if (!activeCaseData) return;
        const origText = btnEl ? btnEl.innerHTML : '';
        if (btnEl) {
            btnEl.disabled = true;
            btnEl.innerHTML = '⏳ Sokratischer Tutor analysiert...';
        }

        const primaryDisease = activeCaseData.metadata?.primary_disease || activeCaseData.metadata?.title || 'Klinischer Fall';
        let specificContext = '';

        if (contextType === 'quiz') {
            const firstQ = activeCaseData.extra_tasks?.master_quiz?.[0];
            specificContext = firstQ ? `Prüfungsfrage: "${firstQ.question}" (Zielkonzept: ${primaryDisease})` : primaryDisease;
        } else if (contextType === 'cat') {
            const catTask = activeCaseData.extra_tasks?.categorization;
            specificContext = `Taxonomie-Zuordnung zwischen: ${(catTask?.categories || []).join(', ')}`;
        } else if (contextType === 'synapses') {
            const synTask = activeCaseData.extra_tasks?.synapses_matrix;
            specificContext = `Differentialdiagnostische Abgrenzung zwischen: ${(synTask?.diseases || []).join(', ')}`;
        } else {
            specificContext = activeCaseData.case_overview?.summary || primaryDisease;
        }

        const tutorModal = document.getElementById('tutor-modal');
        const tutorText = document.getElementById('tutor-text');

        try {
            const res = await fetch('/api/gemini', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'socratic_hint',
                    prompt: `Du bist ein sokratischer medizinischer Oberarzt-Tutor für einen Medizinstudenten im 5. Studienjahr (2. Master). Stelle EINE kurze, hochpräzise sokratische Leitfrage (max. 2-3 Sätze, OHNE die Lösung direkt zu verraten!), die ihm hilft, folgenden klinischen Sachverhalt pathophysiologisch selbst herzuleiten: ${specificContext}`
                })
            });

            let socraticReply = '';
            if (res.ok) {
                const data = await res.json().catch(() => ({}));
                socraticReply = data.generatedText || data.result || '';
            }

            // Intelligenter lokaler Fallback, falls /api/gemini keinen Text-String liefert
            if (!socraticReply || typeof socraticReply !== 'string' || socraticReply.trim().startsWith('{')) {
                const auditTrap = activeCaseData.timeline?.flatMap(s => s.hotspots || []).find(h => h.socratic_trap)?.socratic_trap;
                socraticReply = auditTrap || `Vergleiche bei „${primaryDisease}“ den primären Pathomechanismus mit der akut-vitalen Konsequenz: Welcher Rezeptor, welche Leitstruktur oder welcher Laborparameter trennt diese Entität eindeutig von ihren engsten Differenzialdiagnosen?`;
            }

            if (tutorText && tutorModal) {
                tutorText.innerHTML = `<div style="line-height:1.55; font-size:0.88rem;">${escapeHtml(socraticReply.trim())}</div>`;
                tutorModal.style.display = 'flex';
            }
        } catch (_err) {
            if (tutorText && tutorModal) {
                tutorText.innerText = `Fokussiere auf die Pathophysiologie von ${primaryDisease}: Welcher diagnostische Goldstandard schließt hier die gefährlichste Differenzialdiagnose aus?`;
                tutorModal.style.display = 'flex';
            }
        } finally {
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.innerHTML = origText;
            }
        }
    };

    // Fügt den "🧠 Sokratischer KI-Impuls"-Button automatisch in die Challenge-Header ein
    function injectSocraticAiButtons() {
        const targets = [
            { paneId: 'mode-container-quiz', type: 'quiz' },
            { paneId: 'mode-container-cat', type: 'cat' },
            { paneId: 'mode-container-synapses', type: 'synapses' }
        ];

        targets.forEach(({ paneId, type }) => {
            const pane = document.getElementById(paneId);
            if (!pane || pane.querySelector('.socratic-ai-trigger-btn')) return;
            const titleEl = pane.querySelector('.panel-title');
            if (!titleEl) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'action-btn secondary btn-sm socratic-ai-trigger-btn';
            btn.style.cssText = 'margin-left:auto; padding:4px 10px; font-size:0.72rem; border-color:rgba(56,189,248,0.4); color:var(--accent-cyan, #38bdf8);';
            btn.innerHTML = '🧠 Sokratischer Impuls';
            btn.onclick = (e) => {
                e.stopPropagation();
                window.askSocraticAiTutor(type, btn);
            };
            titleEl.style.display = 'flex';
            titleEl.style.alignItems = 'center';
            titleEl.style.justifyContent = 'space-between';
            titleEl.style.gap = '8px';
            titleEl.appendChild(btn);
        });
    }

    // ----------------------------------------------------------------------
    // 5. LIFECYCLE-HOOKS & TASTATUR-ERGONOMIE (ALT + 1..7)
    // ----------------------------------------------------------------------
    function initHooks() {
        // A) Vor jedem Fall-Start: Hotspots reparieren & Quiz-Confidence zurücksetzen
        const origLoadCase = window.loadCaseById;
        if (typeof origLoadCase === 'function') {
            window.loadCaseById = async function(caseId, opts = {}) {
                quizConfidenceMap = {};
                struckOptionsMap = {};
                const res = await origLoadCase.apply(this, arguments);
                if (activeCaseData) {
                    sanitizeCaseHotspots(activeCaseData);
                    if (currentActiveChallenge === 'audit' && typeof window.renderTimeline === 'function') {
                        window.renderTimeline();
                    }
                }
                injectSocraticAiButtons();
                return res;
            };
        }

        // B) Beim Wechsel in Quiz oder Kaskade die didaktischen Erweiterungen einblenden
        const origSwitchMode = window.switchPlayerMode;
        if (typeof origSwitchMode === 'function') {
            window.switchPlayerMode = async function(mode) {
                const res = await origSwitchMode.apply(this, arguments);
                injectSocraticAiButtons();
                if (mode === 'quiz') {
                    setTimeout(enhanceQuizDOM, 60);
                } else if (mode === 'cascade') {
                    setTimeout(injectCascadePharmacologyPrompt, 60);
                }
                return res;
            };
        }

        // C) Nach `evalQuiz()` automatisch die Confidence-Matrix (CBM) auswerten
        const origEvalQuiz = window.evalQuiz;
        window.evalQuiz = async function() {
            if (typeof origEvalQuiz === 'function') {
                await origEvalQuiz.apply(this, arguments);
            }
            setTimeout(evaluateQuizConfidenceTelemetry, 50);
        };

        // D) Globale Schnellnavigation im Player: Alt + 1..8 wechselt sofort zwischen den Challenge-Tabs
        document.addEventListener('keydown', (e) => {
            const playerView = document.getElementById('player-view');
            if (!playerView || playerView.style.display === 'none') return;
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            if (e.altKey && e.key >= '1' && e.key <= '8') {
                const modes = ['overview', 'audit', 'synapses', 'cascade', 'cat', 'quiz', 'doctordle', 'flashcards'];
                const targetMode = modes[parseInt(e.key, 10) - 1];
                const btn = document.getElementById(`tab-btn-${targetMode}`);
                if (targetMode && btn && btn.style.display !== 'none') {
                    e.preventDefault();
                    window.switchPlayerMode(targetMode);
                }
            }
        });
    }

    return {
        init: initHooks,
        sanitizeCaseHotspots,
        enhanceQuizDOM
    };
})();

ClinicalDidacticsEngine.init();

// ==========================================================================
// 24. RADIOPAEDIA BILD-TRESOR & QUICK-ACCESS ENGINE (RadiopaediaLinkEngine)
// ==========================================================================
const RadiopaediaLinkEngine = (() => {
    const LOCAL_LINKS_MAP_KEY = 'medcheck_case_radiopaedia_links_v1';
    const MODALITIES = ['cMRT', 'cCT', 'Röntgen', 'Sonographie', 'Angiographie', 'Klinik / Foto', 'EKG / Sonstiges'];

    function escapeSafe(str) {
        return String(str || '').replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag] || tag));
    }

    function sanitizeHttpUrl(rawUrl) {
        const trimmed = String(rawUrl || '').trim();
        if (!trimmed) return '';
        const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        try {
            const parsed = new URL(withProtocol);
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                return parsed.toString();
            }
        } catch (_e) {}
        return '';
    }

    // Liest den URL-Slug aus (z. B. "subdural-haematoma-1" -> "Subdural haematoma 1")
    function deriveTitleFromRadiopaediaUrl(rawUrl) {
        try {
            const parsed = new URL(sanitizeHttpUrl(rawUrl));
            const caseMatch = parsed.pathname.match(/\/(?:cases|articles)\/([^/?#]+)/i);
            if (caseMatch && caseMatch[1] && !/^\d+$/.test(caseMatch[1])) {
                const readable = decodeURIComponent(caseMatch[1])
                    .replace(/-\d+$/, '')
                    .replace(/[-_]+/g, ' ')
                    .trim();
                if (readable.length > 2) {
                    return readable.charAt(0).toUpperCase() + readable.slice(1);
                }
            }
        } catch (_e) {}
        return '';
    }

    // ----------------------------------------------------------------------
    // 1. PERSISTENZ (FALL-JSON + LOCALSTORAGE BACKUP + SUPABASE SYNC)
    // ----------------------------------------------------------------------
    function getLocalLinksMap() {
        try {
            return JSON.parse(localStorage.getItem(LOCAL_LINKS_MAP_KEY) || '{}');
        } catch (_e) {
            return {};
        }
    }

    function saveLocalLinksForCase(caseId, linksArray) {
        if (!caseId) return;
        try {
            const map = getLocalLinksMap();
            map[caseId] = linksArray;
            localStorage.setItem(LOCAL_LINKS_MAP_KEY, JSON.stringify(map));
        } catch (_e) {}
    }

    function getLinksForCase(caseData = activeCaseData) {
        if (!caseData) return [];
        const caseId = caseData.case_id || caseData.id;
        const caseLinks = Array.isArray(caseData.radiopaedia_links) ? caseData.radiopaedia_links : [];
        const localBackupLinks = (caseId && Array.isArray(getLocalLinksMap()[caseId])) ? getLocalLinksMap()[caseId] : [];

        // Beide Quellen dedupliziert nach URL zusammenführen
        const mergedMap = new Map();
        [...caseLinks, ...localBackupLinks].forEach((item, idx) => {
            if (!item || !item.url) return;
            const cleanUrl = sanitizeHttpUrl(item.url);
            if (!cleanUrl) return;
            if (!mergedMap.has(cleanUrl)) {
                mergedMap.set(cleanUrl, {
                    id: item.id || `rad_${idx}_${Date.now()}`,
                    url: cleanUrl,
                    title: String(item.title || deriveTitleFromRadiopaediaUrl(cleanUrl) || 'Radiopaedia Bildserie').trim(),
                    modality: String(item.modality || 'Radiopaedia').trim(),
                    stepIndex: (item.stepIndex !== undefined && item.stepIndex !== null && item.stepIndex !== '')
                        ? Number(item.stepIndex)
                        : null,
                    note: String(item.note || '').trim(),
                    addedAt: item.addedAt || Date.now()
                });
            }
        });

        return Array.from(mergedMap.values());
    }

    async function persistCaseLinks(caseData, updatedLinks) {
        if (!caseData) return;
        const caseId = caseData.case_id || caseData.id;
        caseData.radiopaedia_links = updatedLinks;
        saveLocalLinksForCase(caseId, updatedLinks);

        // In custom_cases aktualisieren (falls kein Built-in Demo-Case)
        if (caseId && caseId !== BUILTIN_DEMO_CASE.case_id) {
            let customCases = JSON.parse(localStorage.getItem('custom_cases') || '[]');
            const idx = customCases.findIndex(c => (c.case_id || c.id) === caseId);
            if (idx !== -1) {
                customCases[idx] = caseData;
            } else {
                customCases.push(caseData);
            }
            localStorage.setItem('custom_cases', JSON.stringify(customCases));
        }

        // In Supabase synchronisieren (für Creator / eigene Cloud-Fälle)
        if (typeof syncModifiedCasesToSupabase === 'function' && caseId !== BUILTIN_DEMO_CASE.case_id) {
            await syncModifiedCasesToSupabase([caseData]);
        }

        refreshUI();
        if (typeof window.renderTimeline === 'function') {
            window.renderTimeline();
        }
    }

    // ----------------------------------------------------------------------
    // 2. STYLESHEET (DARK- & BRIGHT-MODE KOMPATIBEL)
    // ----------------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('mc-radiopaedia-vault-css')) return;
        const style = document.createElement('style');
        style.id = 'mc-radiopaedia-vault-css';
        style.textContent = `
            .mc-rad-trigger-btn {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                padding: 6px 13px;
                border-radius: 999px;
                background: rgba(2, 132, 199, 0.14);
                border: 1px solid rgba(56, 189, 248, 0.45);
                color: var(--accent-cyan, #38bdf8);
                font-size: 0.78rem;
                font-weight: 800;
                cursor: pointer;
                transition: all 0.18s ease;
                white-space: nowrap;
            }
            .mc-rad-trigger-btn:hover {
                transform: translateY(-1px);
                background: rgba(2, 132, 199, 0.24);
                border-color: var(--accent-cyan, #38bdf8);
            }
            .mc-rad-audit-bar {
                margin: 0 0 16px 0;
                padding: 13px 16px;
                border-radius: 14px;
                background: var(--surface-secondary, rgba(15, 23, 42, 0.72));
                border: 1px solid var(--card-border, rgba(56, 189, 248, 0.28));
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 12px;
            }
            .mc-rad-link-pill {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 5px 11px;
                border-radius: 8px;
                background: rgba(16, 185, 129, 0.14);
                border: 1px solid rgba(16, 185, 129, 0.4);
                color: #6ee7b7;
                font-size: 0.76rem;
                font-weight: 700;
                text-decoration: none;
                cursor: pointer;
                transition: all 0.15s ease;
            }
            html[data-theme="daylight"] .mc-rad-link-pill,
            html[data-theme="tropical"] .mc-rad-link-pill {
                color: #065f46;
            }
            .mc-rad-link-pill:hover {
                background: rgba(16, 185, 129, 0.24);
                transform: translateY(-1px);
            }
            .mc-rad-vault-card {
                padding: 12px 14px;
                border-radius: 12px;
                background: var(--surface-secondary, rgba(15, 23, 42, 0.65));
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.22));
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                flex-wrap: wrap;
            }
            .mc-rad-modality-tag {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.68rem;
                font-weight: 800;
                padding: 2px 8px;
                border-radius: 6px;
                background: rgba(2, 132, 199, 0.18);
                border: 1px solid rgba(56, 189, 248, 0.35);
                color: var(--accent-cyan, #38bdf8);
            }
            .mc-rad-step-tag {
                font-size: 0.68rem;
                font-weight: 700;
                padding: 2px 8px;
                border-radius: 6px;
                background: rgba(245, 158, 11, 0.14);
                color: #fbbf24;
            }
            html[data-theme="daylight"] .mc-rad-step-tag,
            html[data-theme="tropical"] .mc-rad-step-tag {
                color: #92400e;
            }
        `;
        document.head.appendChild(style);
    }

    // ----------------------------------------------------------------------
    // 3. DAS RADIOPAEDIA-LINK-FENSTER (MODAL)
    // ----------------------------------------------------------------------
    function openVaultModal(editingLinkId = null, preselectedStepIndex = null) {
        if (!activeCaseData) return;
        injectStyles();

        const existing = document.getElementById('mc-radiopaedia-vault-modal');
        if (existing) existing.remove();

        const links = getLinksForCase(activeCaseData);
        const editingItem = editingLinkId ? links.find(l => l.id === editingLinkId) : null;
        const timeline = Array.isArray(activeCaseData.timeline) ? activeCaseData.timeline : [];

        const searchTerm = encodeURIComponent(
            activeCaseData.metadata?.primary_disease || activeCaseData.case_overview?.topic || activeCaseData.metadata?.title || 'radiology'
        );
        const radiopaediaSearchUrl = `https://radiopaedia.org/search?q=${searchTerm}&scope=cases`;

        const stepOptionsHtml = [
            `<option value="">Allgemein (für den gesamten Fall)</option>`,
            ...timeline.map((st, idx) => {
                const isSel = editingItem
                    ? editingItem.stepIndex === idx
                    : (preselectedStepIndex !== null && Number(preselectedStepIndex) === idx);
                return `<option value="${idx}" ${isSel ? 'selected' : ''}>Abschnitt ${idx + 1}: ${escapeSafe((st.phase || '').slice(0, 45))}</option>`;
            })
        ].join('');

        const modalityOptionsHtml = MODALITIES.map(mod => {
            const selected = editingItem ? editingItem.modality === mod : mod === 'cMRT';
            return `<option value="${escapeSafe(mod)}" ${selected ? 'selected' : ''}>${escapeSafe(mod)}</option>`;
        }).join('');

        const savedCardsHtml = links.length === 0
            ? `
                <div style="padding:18px; border-radius:12px; border:1px dashed var(--card-border); text-align:center; color:var(--text-muted); font-size:0.82rem; margin-bottom:16px;">
                    <div style="font-size:1.3rem; margin-bottom:4px;">🩻</div>
                    <div>Für diesen Fall sind noch keine Radiopaedia-Links gespeichert.</div>
                    <div style="margin-top:8px;">
                        <a href="${radiopaediaSearchUrl}" target="_blank" rel="noopener noreferrer" class="mc-rad-link-pill">
                            🔍 Passende Fälle auf Radiopaedia.org suchen ↗
                        </a>
                    </div>
                </div>
            `
            : `
                <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px; max-height:260px; overflow-y:auto;">
                    ${links.map(item => `
                        <div class="mc-rad-vault-card">
                            <div style="flex:1; min-width:210px;">
                                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
                                    <span class="mc-rad-modality-tag">${escapeSafe(item.modality)}</span>
                                    ${item.stepIndex !== null ? `<span class="mc-rad-step-tag">Abschnitt ${item.stepIndex + 1}</span>` : ''}
                                    <strong style="font-size:0.86rem; color:var(--text-main);">${escapeSafe(item.title)}</strong>
                                </div>
                                ${item.note ? `<div style="font-size:0.76rem; color:var(--text-muted); margin-bottom:3px;">🧭 ${escapeSafe(item.note)}</div>` : ''}
                                <div style="font-family:'JetBrains Mono',monospace; font-size:0.68rem; color:var(--text-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:390px;">
                                    ${escapeSafe(item.url)}
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                                <a href="${escapeSafe(item.url)}" target="_blank" rel="noopener noreferrer" class="action-btn btn-sm" style="text-decoration:none;">
                                    ↗ Bilder öffnen
                                </a>
                                <button type="button" class="folder-action-btn edit-btn" onclick="window.RadiopaediaLinkEngine.open('${escapeSafe(item.id)}')" title="Link bearbeiten">✏️</button>
                                <button type="button" class="folder-action-btn delete-folder-btn" onclick="window.RadiopaediaLinkEngine.remove('${escapeSafe(item.id)}')" title="Link löschen">🗑️</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;

        const backdrop = document.createElement('div');
        backdrop.id = 'mc-radiopaedia-vault-modal';
        backdrop.className = 'mc-dialog-backdrop';
        backdrop.style.zIndex = '10030';
        backdrop.innerHTML = `
            <div class="mc-dialog-card" role="dialog" aria-modal="true" style="max-width: 720px; width: 95%; max-height: 90vh; overflow-y: auto;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                    <div>
                        <div class="mc-dialog-kicker">RADIOPAEDIA BILD-TRESOR</div>
                        <div class="mc-dialog-title">🩻 Gespeicherte Radiopaedia-Bildserien (${links.length})</div>
                    </div>
                    <a href="${radiopaediaSearchUrl}" target="_blank" rel="noopener noreferrer" class="ghost-tool-btn" style="text-decoration:none; font-size:0.74rem;">
                        🔍 Auf Radiopaedia suchen ↗
                    </a>
                </div>

                <div class="mc-dialog-message" style="margin-top:4px;">
                    Speichere hier die direkten Links zu deinen Radiopaedia-Fällen oder Studien. Sie bleiben dauerhaft in diesem Fall gespeichert und sind jederzeit mit einem Klick abrufbar.
                </div>

                ${savedCardsHtml}

                <div style="padding:14px; border-radius:12px; background:var(--surface-secondary, rgba(15,23,42,0.5)); border:1px solid var(--card-border);">
                    <div style="font-size:0.78rem; font-weight:800; color:var(--accent-blue, #38bdf8); margin-bottom:10px;">
                        ${editingItem ? '✏️ Gespeicherten Radiopaedia-Link bearbeiten' : '➕ Neuen Radiopaedia-Link einfügen & speichern'}
                    </div>

                    <div class="mc-dialog-field">
                        <label class="mc-dialog-label" for="mc-rad-form-url">Radiopaedia-URL (Fall oder Studie) *</label>
                        <input type="url" id="mc-rad-form-url" class="mc-dialog-input"
                               value="${escapeSafe(editingItem?.url || '')}"
                               placeholder="https://radiopaedia.org/cases/..."
                               oninput="window.RadiopaediaLinkEngine.handleUrlAutoTitle(this.value)">
                    </div>

                    <div style="display:grid; grid-template-columns: 1fr 160px; gap:8px; margin-bottom:10px;">
                        <div>
                            <label class="mc-dialog-label" for="mc-rad-form-title">Titel der Bildserie *</label>
                            <input type="text" id="mc-rad-form-title" class="mc-dialog-input"
                                   value="${escapeSafe(editingItem?.title || '')}"
                                   placeholder="z.B. cCT nativ: Akutes Subduralhämatom">
                        </div>
                        <div>
                            <label class="mc-dialog-label" for="mc-rad-form-modality">Modalität</label>
                            <select id="mc-rad-form-modality" class="mc-dialog-select">${modalityOptionsHtml}</select>
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
                        <div>
                            <label class="mc-dialog-label" for="mc-rad-form-step">Im Audit verknüpfen (optional)</label>
                            <select id="mc-rad-form-step" class="mc-dialog-select">${stepOptionsHtml}</select>
                        </div>
                        <div>
                            <label class="mc-dialog-label" for="mc-rad-form-note">Beobachtungs-Hinweis (optional)</label>
                            <input type="text" id="mc-rad-form-note" class="mc-dialog-input"
                                   value="${escapeSafe(editingItem?.note || '')}"
                                   placeholder="z.B. Achte auf Mittellinienverlagerung">
                        </div>
                    </div>

                    <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
                        ${editingItem ? `
                            <button type="button" class="action-btn secondary btn-sm" onclick="window.RadiopaediaLinkEngine.open()">Abbrechen</button>
                        ` : ''}
                        <button type="button" class="action-btn btn-sm" onclick="window.RadiopaediaLinkEngine.saveFromForm('${escapeSafe(editingItem?.id || '')}')">
                            💾 ${editingItem ? 'Änderungen speichern' : 'Link dauerhaft speichern'}
                        </button>
                    </div>
                </div>

                <div class="mc-dialog-actions" style="margin-top:14px;">
                    <button type="button" class="action-btn secondary btn-sm" onclick="document.getElementById('mc-radiopaedia-vault-modal')?.remove()">Schließen</button>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) backdrop.remove();
        });
        setTimeout(() => document.getElementById('mc-rad-form-url')?.focus(), 30);
    }

    function handleUrlAutoTitle(rawUrl) {
        const titleInput = document.getElementById('mc-rad-form-title');
        if (!titleInput || titleInput.dataset.userEdited === 'true') return;
        const derived = deriveTitleFromRadiopaediaUrl(rawUrl);
        if (derived) titleInput.value = derived;
    }

    async function saveFromForm(existingId = '') {
        if (!activeCaseData) return;

        const rawUrl = document.getElementById('mc-rad-form-url')?.value || '';
        const cleanUrl = sanitizeHttpUrl(rawUrl);
        if (!cleanUrl) {
            alert('Bitte gib eine gültige URL ein (z. B. https://radiopaedia.org/cases/...).');
            return;
        }

        const title = (document.getElementById('mc-rad-form-title')?.value || '').trim()
            || deriveTitleFromRadiopaediaUrl(cleanUrl)
            || 'Radiopaedia Bildserie';
        const modality = document.getElementById('mc-rad-form-modality')?.value || 'Radiopaedia';
        const stepRaw = document.getElementById('mc-rad-form-step')?.value;
        const stepIndex = (stepRaw !== '' && stepRaw !== undefined && stepRaw !== null) ? Number(stepRaw) : null;
        const note = (document.getElementById('mc-rad-form-note')?.value || '').trim();

        let links = getLinksForCase(activeCaseData);

        if (existingId) {
            links = links.map(l => l.id === existingId
                ? { ...l, url: cleanUrl, title, modality, stepIndex, note }
                : l
            );
        } else {
            // Falls exakt dieselbe URL schon existiert, aktualisieren statt duplizieren
            const dupIdx = links.findIndex(l => l.url === cleanUrl);
            const newEntry = {
                id: 'rad_' + Date.now().toString(36),
                url: cleanUrl,
                title,
                modality,
                stepIndex,
                note,
                addedAt: Date.now()
            };
            if (dupIdx !== -1) links[dupIdx] = newEntry;
            else links.push(newEntry);
        }

        await persistCaseLinks(activeCaseData, links);
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
        openVaultModal();
    }

    async function removeLink(linkId) {
        if (!activeCaseData || !linkId) return;
        const updated = getLinksForCase(activeCaseData).filter(l => l.id !== linkId);
        await persistCaseLinks(activeCaseData, updated);
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
        openVaultModal();
    }

    // ----------------------------------------------------------------------
    // 4. UI-INTEGRATION IM PLAYER, ÜBERSICHT & AUDIT
    // ----------------------------------------------------------------------
    function refreshUI() {
        injectStyles();
        if (!activeCaseData) return;

        const links = getLinksForCase(activeCaseData);

        // A) Button in der Player-Tab-Leiste (.challenge-nav-bar)
        const navBar = document.querySelector('.challenge-nav-bar');
        if (navBar) {
            let navBtn = document.getElementById('mc-player-rad-vault-btn');
            if (!navBtn) {
                navBtn = document.createElement('button');
                navBtn.type = 'button';
                navBtn.id = 'mc-player-rad-vault-btn';
                navBtn.className = 'mc-rad-trigger-btn';
                navBar.appendChild(navBtn);
            }
            navBtn.innerHTML = links.length > 0
                ? `🩻 Radiopaedia-Bilder (${links.length})`
                : `🩻 + Radiopaedia-Link`;
            navBtn.onclick = () => openVaultModal();
        }

        // B) Schnellzugriffs-Leiste oben im Audit-Tab (#player-container)
        const auditContainer = document.getElementById('player-container');
        if (auditContainer) {
            const oldBar = document.getElementById('mc-audit-rad-vault-bar');
            if (oldBar) oldBar.remove();

            const bar = document.createElement('div');
            bar.id = 'mc-audit-rad-vault-bar';
            bar.className = 'mc-rad-audit-bar';

            const directPillsHtml = links.map(l => `
                <a href="${escapeSafe(l.url)}" target="_blank" rel="noopener noreferrer" class="mc-rad-link-pill" title="${escapeSafe(l.note || l.url)}">
                    🩻 ${escapeSafe(l.modality)}: ${escapeSafe(l.title.slice(0, 32))}${l.title.length > 32 ? '…' : ''} ↗
                </a>
            `).join('');

            bar.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px; min-width:200px;">
                    <span style="font-size:1.25rem;">🩻</span>
                    <div>
                        <div style="font-size:0.68rem; font-weight:800; color:var(--accent-blue, #38bdf8); text-transform:uppercase; letter-spacing:0.06em;">
                            KLINISCHE BILDGEBUNG (RADIOPAEDIA)
                        </div>
                        <div style="font-size:0.79rem; color:var(--text-main); font-weight:600;">
                            ${links.length > 0
                                ? `${links.length} gespeicherte ${links.length === 1 ? 'Bildserie' : 'Bildserien'} zum direkten Öffnen:`
                                : 'Noch kein Radiopaedia-Link für diesen Fall hinterlegt'}
                        </div>
                    </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    ${directPillsHtml}
                    <button type="button" class="action-btn secondary btn-sm" onclick="window.RadiopaediaLinkEngine.open()">
                        ${links.length > 0 ? '⚙️ Links verwalten / +' : '➕ Radiopaedia-Link einfügen'}
                    </button>
                </div>
            `;
            auditContainer.prepend(bar);
        }
    }

    function init() {
        injectStyles();

        const origLoadCase = window.loadCaseById;
        if (typeof origLoadCase === 'function') {
            window.loadCaseById = async function(caseId, opts = {}) {
                const res = await origLoadCase.apply(this, arguments);
                setTimeout(refreshUI, 50);
                return res;
            };
        }

        const origRenderOverview = window.renderOverview;
        if (typeof origRenderOverview === 'function') {
            window.renderOverview = function() {
                origRenderOverview.apply(this, arguments);
                refreshUI();
            };
        }
    }

    return {
        init,
        open: openVaultModal,
        saveFromForm,
        remove: removeLink,
        handleUrlAutoTitle,
        getLinksForCase,
        refreshUI
    };
})();

window.RadiopaediaLinkEngine = RadiopaediaLinkEngine;
RadiopaediaLinkEngine.init();

// ==========================================================================
// 25. INTERAKTIVER FACHBEGRIFF-TOOLTIP-POPOVER (MedTermTooltipEngine)
// ==========================================================================
const MedTermTooltipEngine = (() => {
    let popoverEl = null;
    let activeTargetEl = null;
    let hoverOpenTimer = null;
    let hoverCloseTimer = null;
    let isPinnedByClick = false;

    function escapeSafe(str) {
        return String(str || '').replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag] || tag));
    }

    function injectStyles() {
        if (document.getElementById('mc-med-term-popover-css')) return;
        const style = document.createElement('style');
        style.id = 'mc-med-term-popover-css';
        style.textContent = `
            .med-term-highlight {
                color: var(--accent-cyan, #38bdf8);
                font-weight: 700;
                border-bottom: 1.5px dashed rgba(56, 189, 248, 0.65);
                background: rgba(56, 189, 248, 0.08);
                padding: 0 4px;
                border-radius: 4px;
                cursor: help;
                transition: background 0.15s ease, border-color 0.15s ease;
            }
            .med-term-highlight:hover,
            .med-term-highlight:focus,
            .med-term-highlight.is-popover-open {
                background: rgba(56, 189, 248, 0.2);
                border-bottom-style: solid;
                border-bottom-color: var(--accent-cyan, #38bdf8);
                outline: none;
            }
            html[data-theme="daylight"] .med-term-highlight,
            html[data-theme="tropical"] .med-term-highlight {
                color: #0369a1;
                background: rgba(2, 132, 199, 0.09);
                border-bottom-color: rgba(2, 132, 199, 0.6);
            }
            .mc-med-popover {
                position: fixed;
                z-index: 10050;
                width: min(360px, calc(100vw - 24px));
                padding: 13px 15px;
                border-radius: 13px;
                background: var(--surface-elevated, #0f172a);
                border: 1px solid rgba(56, 189, 248, 0.45);
                box-shadow: 0 16px 38px rgba(2, 6, 23, 0.55);
                color: var(--text-main, #f8fafc);
                font-size: 0.82rem;
                line-height: 1.5;
                opacity: 0;
                transform: translateY(4px) scale(0.98);
                pointer-events: none;
                transition: opacity 0.16s ease, transform 0.16s ease;
            }
            .mc-med-popover.is-visible {
                opacity: 1;
                transform: translateY(0) scale(1);
                pointer-events: auto;
            }
            html[data-theme="daylight"] .mc-med-popover,
            html[data-theme="tropical"] .mc-med-popover {
                background: #ffffff;
                border-color: #0284c7;
                color: #0f172a;
                box-shadow: 0 14px 34px rgba(15, 23, 42, 0.18);
            }
            .mc-med-popover-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 6px;
                padding-bottom: 6px;
                border-bottom: 1px solid var(--card-border, rgba(148, 163, 184, 0.2));
            }
            .mc-med-popover-kicker {
                font-size: 0.65rem;
                font-weight: 800;
                letter-spacing: 0.06em;
                text-transform: uppercase;
                color: var(--accent-cyan, #38bdf8);
            }
            html[data-theme="daylight"] .mc-med-popover-kicker,
            html[data-theme="tropical"] .mc-med-popover-kicker {
                color: #0369a1;
            }
            .mc-med-popover-term {
                font-weight: 800;
                font-size: 0.9rem;
                color: var(--text-main, #f8fafc);
                margin-bottom: 4px;
            }
            .mc-med-popover-body {
                color: var(--text-muted, #cbd5e1);
                font-size: 0.81rem;
            }
            html[data-theme="daylight"] .mc-med-popover-body,
            html[data-theme="tropical"] .mc-med-popover-body {
                color: #334155;
            }
            .mc-med-popover-footer {
                display: flex;
                justify-content: flex-end;
                margin-top: 10px;
                padding-top: 8px;
                border-top: 1px dashed var(--card-border, rgba(148, 163, 184, 0.2));
            }
        `;
        document.head.appendChild(style);
    }

    function ensurePopoverElement() {
        if (popoverEl) return popoverEl;
        injectStyles();

        popoverEl = document.createElement('div');
        popoverEl.id = 'mc-med-term-popover';
        popoverEl.className = 'mc-med-popover';
        popoverEl.setAttribute('role', 'tooltip');
        document.body.appendChild(popoverEl);

        popoverEl.addEventListener('mouseenter', () => {
            clearTimeout(hoverCloseTimer);
        });

        popoverEl.addEventListener('mouseleave', () => {
            if (!isPinnedByClick) {
                scheduleHide();
            }
        });

        return popoverEl;
    }

    function positionPopover(targetEl) {
        if (!popoverEl || !targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const popRect = popoverEl.getBoundingClientRect();
        const popW = popRect.width || 340;
        const popH = popRect.height || 130;
        const margin = 12;

        // Horizontal mittig über dem Begriff ausrichten, aber innerhalb des Viewports halten
        let left = rect.left + (rect.width / 2) - (popW / 2);
        left = Math.max(margin, Math.min(window.innerWidth - popW - margin, left));

        // Vertikal bevorzugt oberhalb anzeigen; falls oben zu wenig Platz, nach unten klappen
        let top = rect.top - popH - 10;
        if (top < margin) {
            top = rect.bottom + 10;
        }
        if (top + popH > window.innerHeight - margin) {
            top = Math.max(margin, window.innerHeight - popH - margin);
        }

        popoverEl.style.left = `${Math.round(left)}px`;
        popoverEl.style.top = `${Math.round(top)}px`;
    }

    function showForElement(targetEl, pin = false) {
        if (!targetEl) return;
        const infoText = (targetEl.getAttribute('data-med-info') || targetEl.getAttribute('title') || '').trim();
        if (!infoText) return;

        clearTimeout(hoverCloseTimer);
        const pop = ensurePopoverElement();

        if (activeTargetEl && activeTargetEl !== targetEl) {
            activeTargetEl.classList.remove('is-popover-open');
        }
        activeTargetEl = targetEl;
        activeTargetEl.classList.add('is-popover-open');
        if (pin) isPinnedByClick = true;

        const termLabel = targetEl.textContent.trim();

        pop.innerHTML = `
            <div class="mc-med-popover-header">
                <span class="mc-med-popover-kicker">📖 Klinische Definition & Referenz</span>
                <button type="button" class="ghost-tool-btn" id="mc-med-popover-close" style="padding:1px 7px; font-size:0.72rem;" title="Schließen (ESC)">✕</button>
            </div>
            <div class="mc-med-popover-term">${escapeSafe(termLabel)}</div>
            <div class="mc-med-popover-body">${escapeSafe(infoText)}</div>
            <div class="mc-med-popover-footer">
                <button type="button" class="ghost-tool-btn" id="mc-med-popover-depot-btn" style="font-size:0.72rem; padding:4px 9px;">
                    📌 Ins Lern-Depot speichern
                </button>
            </div>
        `;

        pop.querySelector('#mc-med-popover-close')?.addEventListener('click', (e) => {
            e.stopPropagation();
            hide(true);
        });

        pop.querySelector('#mc-med-popover-depot-btn')?.addEventListener('click', async (e) => {
            e.stopPropagation();
            const btn = e.currentTarget;
            if (typeof createDepotEntry === 'function') {
                await createDepotEntry({
                    case_id: activeCaseData?.case_id || 'med_term_ref',
                    case_title: activeCaseData?.metadata?.title || activeCaseData?.case_id || 'Klinischer Fachbegriff',
                    category: activeCaseData?.folder_name || activeCaseData?.metadata?.medical_field || 'Fachbegriffe',
                    cue_context: termLabel,
                    highlighted_text: `${termLabel}: ${infoText}`
                });
                btn.textContent = '✓ Gespeichert!';
                btn.disabled = true;
            }
        });

        pop.classList.add('is-visible');
        requestAnimationFrame(() => positionPopover(targetEl));
    }

    function scheduleHide() {
        clearTimeout(hoverOpenTimer);
        clearTimeout(hoverCloseTimer);
        hoverCloseTimer = setTimeout(() => {
            if (!isPinnedByClick) hide(false);
        }, 180);
    }

    function hide(force = false) {
        clearTimeout(hoverOpenTimer);
        clearTimeout(hoverCloseTimer);
        if (!force && isPinnedByClick) return;

        isPinnedByClick = false;
        if (activeTargetEl) {
            activeTargetEl.classList.remove('is-popover-open');
            activeTargetEl = null;
        }
        if (popoverEl) {
            popoverEl.classList.remove('is-visible');
        }
    }

    function init() {
        injectStyles();

        // Hover auf Desktop
        document.addEventListener('mouseover', (e) => {
            const termEl = e.target.closest?.('.med-term-highlight[data-med-info], [data-med-info]');
            if (!termEl) return;
            clearTimeout(hoverCloseTimer);
            if (isPinnedByClick && activeTargetEl === termEl) return;

            clearTimeout(hoverOpenTimer);
            hoverOpenTimer = setTimeout(() => {
                isPinnedByClick = false;
                showForElement(termEl, false);
            }, 140);
        });

        document.addEventListener('mouseout', (e) => {
            const termEl = e.target.closest?.('.med-term-highlight[data-med-info], [data-med-info]');
            if (!termEl) return;
            if (e.relatedTarget && (termEl.contains(e.relatedTarget) || popoverEl?.contains(e.relatedTarget))) {
                return;
            }
            scheduleHide();
        });

        // Klick / Tap (iPad, Mobile & Desktop-Fixieren)
        document.addEventListener('click', (e) => {
            if (popoverEl && popoverEl.contains(e.target)) return;

            const termEl = e.target.closest?.('.med-term-highlight[data-med-info], [data-med-info]');
            if (termEl) {
                e.preventDefault();
                e.stopPropagation();
                if (activeTargetEl === termEl && isPinnedByClick) {
                    hide(true);
                } else {
                    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
                    showForElement(termEl, true);
                }
                return;
            }

            if (activeTargetEl) {
                hide(true);
            }
        });

        // Tastatur-Fokus (Barrierefreiheit)
        document.addEventListener('focusin', (e) => {
            const termEl = e.target.closest?.('.med-term-highlight[data-med-info], [data-med-info]');
            if (termEl) {
                showForElement(termEl, false);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && activeTargetEl) {
                hide(true);
            }
        });

        // Bei Scrollen neu positionieren oder ausblenden
        window.addEventListener('scroll', () => {
            if (activeTargetEl) hide(true);
        }, { capture: true, passive: true });
    }

    return { init, showForElement, hide };
})();

window.MedTermTooltipEngine = MedTermTooltipEngine;
MedTermTooltipEngine.init();


// ==========================================================================
// 26. SOURCE COMPLETENESS AUDITOR & KI-LÜCKEN-NACHGENERATOR (app.js)
// ==========================================================================
const SourceCompletenessAuditor = (() => {
    const GENERIC_STOPWORDS = new Set([
        'syndrom', 'krankheit', 'erkrankung', 'störung', 'demenz', 'infarkt',
        'insuffizienz', 'karzinom', 'lymphom', 'tumor', 'akut', 'chronisch',
        'primär', 'sekundär', 'typ', 'form', 'stadium', 'grad', 'maligne', 'benigne',
        'klinik', 'therapie', 'diagnostik', 'ätiologie', 'pathophysiologie', 'prognose',
        'epidemiologie', 'definition', 'übersicht', 'merke', 'cave', 'allgemein'
    ]);

    function escapeSafe(str) {
        return typeof escapeHtml === 'function'
            ? escapeHtml(str)
            : String(str || '').replace(/[&<>'"]/g, t => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
            }[t] || t));
    }

    function normalizeText(str) {
        return String(str || '')
            .replace(/<[^>]*>/g, ' ')
            .toLowerCase()
            .replace(/[^a-zäöüß0-9\s-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /**
     * Extrahiert alle Cues UND alle fett markierten Schlüsselbegriffe (<b>...</b>)
     * aus case_overview.cornell_notes und prüft, ob sie in den Challenges abgefragt werden.
     */
    function analyzeSourceCoverage(caseData) {
        if (!caseData) {
            return {
                coveragePercent: 100,
                totalConcepts: 0,
                coveredConcepts: [],
                missingCues: [],
                missingBoldTerms: [],
                missingContextBlocks: [],
                stats: {}
            };
        }

        const tasks = caseData.extra_tasks || {};
        const cornellNotes = Array.isArray(caseData.case_overview?.cornell_notes)
            ? caseData.case_overview.cornell_notes
            : [];

        // Gesamten Text aller interaktiven Challenges zu einem Suchkorpus zusammenbauen
        const challengeCorpus = normalizeText([
            ...(caseData.timeline || []).map(s => `${s.content || ''} ${(s.hotspots || []).map(h => `${h.phrase || ''} ${h.feedback || ''} ${h.correct_pathophysiology || ''}`).join(' ')}`),
            ...(tasks.flashcards || []).map(f => `${f.category || ''} ${f.front || ''} ${f.back || ''} ${f.mnemonic_or_context || ''}`),
            ...(tasks.master_quiz || []).map(q => `${q.target_disease || ''} ${q.question || ''} ${(q.options || []).join(' ')} ${q.explanation || ''}`),
            ...(tasks.clinical_cascades || []).map(c => `${c.disease || ''} ${(c.cascade || []).map(st => st.content || '').join(' ')}`),
            ...(tasks.synapses_matrix?.diseases || []),
            ...(tasks.synapses_matrix?.variables || []).map(v => `${v.term || ''} ${v.disease || ''}`),
            ...(tasks.categorization?.categories || []),
            ...(tasks.categorization?.items || []).map(i => `${i.term || ''} ${i.category || ''}`),
            ...(Array.isArray(tasks.doctordle) ? tasks.doctordle : []).map(d => `${d.target_diagnosis || ''} ${(d.synonyms || []).join(' ')} ${(d.hints || []).join(' ')} ${d.learning_pearl || ''}`)
        ].join(' '));

        const checkTermCovered = (rawLabel) => {
            const stripped = normalizeText(
                String(rawLabel || '').replace(/^(wann|wer|was|wie|warum|cave|merke|therapie|diagnostik|klinik|ätiologie|pathophysiologie)\s*[:?!]\s*/i, '')
            );
            const tokens = stripped.split(' ').filter(w => w.length >= 4 && !GENERIC_STOPWORDS.has(w));
            if (tokens.length === 0) return true;
            return tokens.some(tok => challengeCorpus.includes(tok));
        };

        const seenConcepts = new Set();
        const coveredConcepts = [];
        const missingCues = [];
        const missingBoldTerms = [];
        const missingContextBlocks = [];

        cornellNotes.forEach(row => {
            const rowMissingItems = [];

            // 1. Cues prüfen
            (row.cues || []).forEach(cue => {
                const cleanCue = String(cue || '').replace(/<[^>]*>/g, '').trim();
                const normKey = cleanCue.toLowerCase();
                if (cleanCue.length < 3 || seenConcepts.has(normKey)) return;
                seenConcepts.add(normKey);

                if (checkTermCovered(cleanCue)) {
                    coveredConcepts.push(cleanCue);
                } else {
                    missingCues.push(cleanCue);
                    rowMissingItems.push(cleanCue);
                }
            });

            // 2. Fett markierte Begriffe (<b>...</b>) in notes prüfen (für Grenzwerte, Medikamente, Scores!)
            const notesHtml = String(row.notes || '');
            const boldMatches = notesHtml.match(/<b>([^<]{3,65})<\/b>/gi) || [];
            boldMatches.forEach(tag => {
                const cleanBold = tag.replace(/<\/?b>/gi, '').replace(/[:?!]+$/, '').trim();
                const normKey = cleanBold.toLowerCase();
                if (cleanBold.length < 4 || seenConcepts.has(normKey) || GENERIC_STOPWORDS.has(normKey)) return;
                seenConcepts.add(normKey);

                if (checkTermCovered(cleanBold)) {
                    coveredConcepts.push(cleanBold);
                } else {
                    missingBoldTerms.push(cleanBold);
                    rowMissingItems.push(cleanBold);
                }
            });

            if (rowMissingItems.length > 0) {
                const plainNoteSnippet = notesHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                missingContextBlocks.push({
                    missingTerms: rowMissingItems,
                    sourceContext: plainNoteSnippet
                });
            }
        });

        const totalConcepts = coveredConcepts.length + missingCues.length + missingBoldTerms.length;
        const coveragePercent = totalConcepts > 0
            ? Math.round((coveredConcepts.length / totalConcepts) * 100)
            : 100;

        return {
            coveragePercent,
            totalConcepts,
            coveredConcepts,
            missingCues,
            missingBoldTerms,
            missingContextBlocks,
            stats: {
                quizCount: (tasks.master_quiz || []).length,
                flashcardCount: (tasks.flashcards || []).length,
                cascadeCount: (tasks.clinical_cascades || []).length,
                doctordleCount: Array.isArray(tasks.doctordle) ? tasks.doctordle.length : (tasks.doctordle ? 1 : 0)
            }
        };
    }

    /**
     * Laufzeit-Schutz für Doctordle & Audit:
     * - Maskiert versehentliche Diagnosenamen in Hinweis 1 & 2 von Doctordle
     * - Entfernt Diagnosenamen aus Audit-Phasenüberschriften
     * - Erweitert library_entries mit allen Entitäten des Falls (gegen Autocomplete-Spoiler)
     */
    function applySubtleDeductionGuards(caseData) {
        if (!caseData) return caseData;

        // A) Audit-Phasen neutralisieren
        if (Array.isArray(caseData.timeline)) {
            caseData.timeline.forEach((step, idx) => {
                if (!step || !step.phase) return;
                const patientMatch = String(step.phase).match(/^(Patient\s*\d+)/i);
                const prefix = patientMatch ? patientMatch[1] : `Abschnitt ${idx + 1}`;
                step.phase = `${prefix} · Klinische Evaluation (${idx + 1}/${caseData.timeline.length})`;
            });
        }

        const tasks = caseData.extra_tasks;
        if (!tasks) return caseData;

        // B) Doctordle-Früh-Spoiler in Hinweis 1 & 2 entschärfen
        const puzzles = Array.isArray(tasks.doctordle)
            ? tasks.doctordle
            : (tasks.doctordle ? [tasks.doctordle] : []);

        puzzles.forEach(puzzle => {
            if (!puzzle || !Array.isArray(puzzle.hints)) return;

            const forbiddenTerms = [puzzle.target_diagnosis, ...(puzzle.synonyms || [])]
                .filter(Boolean)
                .map(t => String(t).trim())
                .filter(t => t.length >= 4 && !GENERIC_STOPWORDS.has(t.toLowerCase()));

            for (let i = 0; i < Math.min(2, puzzle.hints.length); i++) {
                let hintText = String(puzzle.hints[i] || '');
                forbiddenTerms.forEach(term => {
                    const escapedRegex = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                    const rx = new RegExp(escapedRegex, 'gi');
                    if (rx.test(hintText)) {
                        hintText = hintText.replace(rx, '[gesuchte Entität]');
                    }
                });
                puzzle.hints[i] = hintText;
            }
        });

        // C) Autocomplete-Pool mit allen Entitäten des Falls anreichern
        const allFallEntities = [
            ...(tasks.library_entries || []),
            ...puzzles.flatMap(p => [p.target_diagnosis, ...(p.synonyms || [])]),
            ...(tasks.clinical_cascades || []).map(c => c.disease),
            ...(tasks.synapses_matrix?.diseases || []),
            ...(tasks.categorization?.categories || []),
            ...(tasks.master_quiz || []).map(q => q.target_disease)
        ].filter(Boolean);

        const mergedLib = Array.from(new Set(allFallEntities.map(s => String(s).trim())));
        tasks.library_entries = mergedLib;
        mergedLib.forEach(term => {
            if (typeof addToDDLibrary === 'function') addToDDLibrary(term);
        });

        return caseData;
    }

    /**
     * KI-LÜCKEN-NACHGENERATOR:
     * Generiert fehlende Fakten/Cues über /api/gemini als zusätzliche Flashcards & Quiz-Fragen
     * und fügt sie nahtlos in den gespeicherten Fall ein.
     */
    async function fillMissingGapsForCase(caseId, btnEl = null) {
        const inputEl = document.getElementById('forge-input');
        let targetCase = null;

        // 1. Fall aus custom_cases oder direkt aus #forge-input laden
        let customCases = [];
        try {
            customCases = JSON.parse(localStorage.getItem('custom_cases') || '[]');
        } catch (_e) {}

        if (caseId) {
            targetCase = customCases.find(c => c.case_id === caseId);
        }
        if (!targetCase && inputEl && inputEl.value.trim()) {
            try {
                const rawSan = typeof sanitizeForgeJsonInput === 'function'
                    ? sanitizeForgeJsonInput(inputEl.value.trim())
                    : inputEl.value.trim();
                targetCase = JSON.parse(rawSan);
            } catch (_e) {}
        }

        if (!targetCase) {
            alert('Kein gültiger Fall zum Nachgenerieren gefunden.');
            return;
        }

        const report = analyzeSourceCoverage(targetCase);
        const allMissing = [...report.missingCues, ...report.missingBoldTerms];

        if (allMissing.length === 0) {
            if (typeof showScorePopup === 'function') {
                showScorePopup('✓ Bereits 100 % aller Fakten abgedeckt!', 'positive');
            }
            return;
        }

        const origBtnHtml = btnEl ? btnEl.innerHTML : '';
        if (btnEl) {
            btnEl.disabled = true;
            btnEl.innerHTML = `⏳ Generiere Flashcards & Prüfungsfragen für ${allMissing.length} fehlende Fakten...`;
        }

        const contextSummary = report.missingContextBlocks
            .slice(0, 12)
            .map((b, i) => `Abschnitt ${i + 1} [Fehlende Begriffe: ${b.missingTerms.join(', ')}]: ${b.sourceContext}`)
            .join('\n\n');

        const existingCardCount = (targetCase.extra_tasks?.flashcards || []).length;
        const primaryDisease = targetCase.metadata?.primary_disease || targetCase.case_overview?.topic || 'Klinischer Fall';

        const gapPrompt = `Du bist ein medizinischer Prüfungs-Architect für MedCheck (Staatsexamen / 2. Masterjahr).
In einem bestehenden Lernfall zum Thema "${primaryDisease}" wurden folgende wichtige Fakten/Begriffe aus den Vorlesungsnotizen noch NICHT in den interaktiven Challenges abgefragt:

FEHLENDE BEGRIFFE: ${allMissing.slice(0, 22).join(', ')}

QUELL-KONTEXT AUS DEN CORNELL NOTES:
${contextSummary}

AUFGABE:
Generiere ausschließlich für diese fehlenden Fakten ein reines, syntaktisch valides JSON-Objekt (KEIN Markdown, KEINE Erklärungen, erstes Zeichen {, letztes Zeichen }) mit exakt dieser Struktur:
{
  "additional_flashcards": [
    {
      "id": "fc_${String(existingCardCount + 1).padStart(2, '0')}",
      "category": "Fakten-Sweep",
      "difficulty": "intermediate",
      "front": "Präzise atomare Faktenfrage zu einem der fehlenden Begriffe?",
      "back": "Knappe, exakte Antwort mit Grenzwert/Mechanismus.",
      "mnemonic_or_context": "Kurzer klinischer Merksatz (max. 130 Zeichen)."
    }
  ],
  "additional_quiz_questions": [
    {
      "target_disease": "${primaryDisease}",
      "is_primary": false,
      "question": "Anspruchsvolle klinische Fallvignette (Bloom Stufe 3–5), die die wichtigsten fehlenden Konzepte abprüft...",
      "options": ["Option A", "Option B", "Option C", "Option D", "Option E"],
      "correct_index": 2,
      "explanation": "Fundierte Rationale für die richtige Option.\\n\\nKlinische Analyse der Distraktoren:\\n- Option A: ...\\n- Option B: ...\\n- Option D: ...\\n- Option E: ...",
      "hint": "Sokratischer Impuls ohne Lösungsspoiler."
    }
  ]
}

REGELN:
1. Erstelle für JEDEN der fehlenden Begriffe eine atomare Flashcard (insgesamt ${Math.min(18, Math.max(4, allMissing.length))} Karten).
2. Erstelle 2 bis 4 zusätzliche Typ-A MC-Fragen (je 5 Optionen mit ähnlicher Zeichenlänge, korrekter Index zwischen 0 und 4 variiert).
3. Reiner Plain-Text ohne HTML-Tags und ohne Zitationsmarker.`;

        try {
            const res = await fetch('/api/gemini', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: gapPrompt })
            });

            const rawText = await res.text();
            let apiPayload = null;
            try { apiPayload = JSON.parse(rawText); } catch (_e) {}

            if (!res.ok || !apiPayload) {
                throw new Error(apiPayload?.error || `Serverfehler HTTP ${res.status}`);
            }

            let generatedRaw = typeof apiPayload.generatedText === 'string'
                ? apiPayload.generatedText
                : JSON.stringify(apiPayload.result || apiPayload);

            // Bereinigen & äußeres JSON-Objekt extrahieren
            generatedRaw = typeof sanitizeForgeJsonInput === 'function'
                ? sanitizeForgeJsonInput(generatedRaw)
                : generatedRaw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

            const firstBrace = generatedRaw.indexOf('{');
            const lastBrace = generatedRaw.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace !== -1) {
                generatedRaw = generatedRaw.slice(firstBrace, lastBrace + 1);
            }

            const gapData = JSON.parse(generatedRaw);
            const newCards = Array.isArray(gapData.additional_flashcards) ? gapData.additional_flashcards : [];
            const newQuiz = Array.isArray(gapData.additional_quiz_questions) ? gapData.additional_quiz_questions : [];

            if (newCards.length === 0 && newQuiz.length === 0) {
                throw new Error('KI hat keine neuen Karten oder Fragen zurückgegeben.');
            }

            // In targetCase integrieren
            if (!targetCase.extra_tasks) targetCase.extra_tasks = {};
            if (!Array.isArray(targetCase.extra_tasks.flashcards)) targetCase.extra_tasks.flashcards = [];
            if (!Array.isArray(targetCase.extra_tasks.master_quiz)) targetCase.extra_tasks.master_quiz = [];

            let addedCardsCount = 0;
            newCards.forEach((card, idx) => {
                if (!card || !card.front || !card.back) return;
                const isDup = targetCase.extra_tasks.flashcards.some(
                    existing => existing.front.trim().toLowerCase() === card.front.trim().toLowerCase()
                );
                if (!isDup) {
                    card.id = `fc_gap_${Date.now().toString(36)}_${idx + 1}`;
                    targetCase.extra_tasks.flashcards.push(card);
                    addedCardsCount++;
                }
            });

            let addedQuizCount = 0;
            newQuiz.forEach(q => {
                if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 4) return;
                const isDup = targetCase.extra_tasks.master_quiz.some(
                    existing => existing.question.trim().toLowerCase() === q.question.trim().toLowerCase()
                );
                if (!isDup) {
                    targetCase.extra_tasks.master_quiz.push(q);
                    addedQuizCount++;
                }
            });

            // Im Forge-Textarea aktualisieren
            if (inputEl) {
                inputEl.value = JSON.stringify(targetCase, null, 2);
            }

            // Lokal in custom_cases speichern
            const updatedList = customCases.filter(c => c.case_id !== targetCase.case_id);
            updatedList.push(targetCase);
            localStorage.setItem('custom_cases', JSON.stringify(updatedList));

            // Falls dieser Fall gerade im Player geöffnet ist, live aktualisieren
            if (activeCaseData && activeCaseData.case_id === targetCase.case_id) {
                activeCaseData = JSON.parse(JSON.stringify(targetCase));
            }

            // Cloud-Sync anstoßen
            if (window.Cloud && typeof window.Cloud.isLoggedIn === 'function' && window.Cloud.isLoggedIn()) {
                await window.Cloud.saveCloudCase(targetCase).catch(() => {});
            } else if (typeof syncModifiedCasesToSupabase === 'function') {
                await syncModifiedCasesToSupabase([targetCase]).catch(() => {});
            }

            if (typeof renderDashboardCases === 'function') {
                renderDashboardCases();
            }

            const newReport = analyzeSourceCoverage(targetCase);
            renderCoverageReportInForge(targetCase, newReport, addedCardsCount, addedQuizCount);

            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([10, 40, 10]);
        } catch (err) {
            console.error('[GapFiller] Fehler beim Nachgenerieren:', err);
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.innerHTML = origBtnHtml;
            }
            alert(`Fehler beim Nachgenerieren der Lücken: ${err.message}`);
        }
    }

    function renderCoverageReportInForge(caseObj, report, justAddedCards = 0, justAddedQuiz = 0) {
        const fb = document.getElementById('forge-fb');
        if (!fb) return;

        const allMissing = [...report.missingCues, ...report.missingBoldTerms];
        const color = report.coveragePercent >= 90 ? '#6ee7b7' : (report.coveragePercent >= 70 ? '#38bdf8' : '#fbbf24');
        const safeCaseId = escapeSafe(caseObj.case_id).replace(/'/g, "\\'");

        const addedNoticeHtml = (justAddedCards > 0 || justAddedQuiz > 0)
            ? `<div style="margin-bottom:6px; color:#6ee7b7; font-weight:700;">✨ +${justAddedCards} Flashcards und +${justAddedQuiz} Prüfungsfragen automatisch ergänzt & gespeichert!</div>`
            : '';

        const missingSectionHtml = allMissing.length > 0
            ? `
                <div style="margin-top:6px; color:#fbbf24;">
                    ⚠️ <strong>Noch offene Schlüsselbegriffe/Cues (${allMissing.length}):</strong>
                    ${escapeSafe(allMissing.slice(0, 10).join(', '))}${allMissing.length > 10 ? ' …' : ''}
                </div>
                <div style="margin-top:10px;">
                    <button type="button"
                            class="action-btn btn-sm"
                            style="background: linear-gradient(135deg, #0284c7, #0ea5e9); color: #fff; border: none;"
                            onclick="window.SourceCompletenessAuditor.fillGaps('${safeCaseId}', this)">
                        🪄 Fehlende Themen (${allMissing.length}) automatisch nachgenerieren
                    </button>
                </div>
              `
            : `<div style="margin-top:6px; color:#6ee7b7;">✓ <strong>100 % Quellen-Sweep erreicht:</strong> Alle Cues und Schlüsselbegriffe werden in den Challenges abgefragt!</div>`;

        // Bestehenden Report ersetzen oder neu anhängen
        let reportBox = document.getElementById('forge-coverage-audit-box');
        if (!reportBox) {
            reportBox = document.createElement('div');
            reportBox.id = 'forge-coverage-audit-box';
            reportBox.style.cssText = 'margin-top:10px; padding-top:10px; border-top:1px dashed rgba(255,255,255,0.22); font-size:0.82rem; line-height:1.5;';
            fb.appendChild(reportBox);
        }

        reportBox.innerHTML = `
            ${addedNoticeHtml}
            <div>
                📊 <strong>Quellen-Abdeckung:</strong> <span style="color:${color}; font-weight:800;">${report.coveragePercent}%</span>
                (${report.coveredConcepts.length}/${report.totalConcepts} Fakten · ${report.stats.quizCount} Quiz-Fragen, ${report.stats.flashcardCount} Flashcards, ${report.stats.cascadeCount} Kaskaden)
            </div>
            ${missingSectionHtml}
        `;
    }

    function init() {
        // Hook 1: Vor jedem Fall-Start Subtilitäts- & Anti-Spoiler-Guard anwenden
        const origLoadCase = window.loadCaseById;
        if (typeof origLoadCase === 'function') {
            window.loadCaseById = async function(caseId, opts = {}) {
                const res = await origLoadCase.apply(this, arguments);
                if (activeCaseData) {
                    applySubtleDeductionGuards(activeCaseData);
                    if (currentActiveChallenge === 'audit' && typeof window.renderTimeline === 'function') {
                        window.renderTimeline();
                    }
                }
                return res;
            };
        }

        // Hook 2: Nach dem Speichern in der Forge Vollständigkeits-Audit & Lücken-Button anzeigen
        const origValidateSave = window.validateAndSaveCustomCase;
        if (typeof origValidateSave === 'function') {
            window.validateAndSaveCustomCase = function() {
                origValidateSave.apply(this, arguments);

                const inputEl = document.getElementById('forge-input');
                const fb = document.getElementById('forge-fb');
                if (!inputEl || !fb || !fb.classList.contains('feedback-success')) return;

                try {
                    const rawSanitized = typeof sanitizeForgeJsonInput === 'function'
                        ? sanitizeForgeJsonInput(inputEl.value.trim())
                        : inputEl.value.trim();
                    const parsed = JSON.parse(rawSanitized);
                    parsed.case_id = parsed.case_id.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

                    const report = analyzeSourceCoverage(parsed);
                    renderCoverageReportInForge(parsed, report);
                } catch (_e) {}
            };
        }
    }

    return {
        init,
        analyzeSourceCoverage,
        applySubtleDeductionGuards,
        fillGaps: fillMissingGapsForCase
    };
})();

window.SourceCompletenessAuditor = SourceCompletenessAuditor;
SourceCompletenessAuditor.init();

// ==========================================================================
// 27. DUAL SIDEBAR COLLAPSE & FULL-BLEED CENTER WORKSPACE ENGINE (V2.1)
// ==========================================================================
const SidebarCollapseEngine = (() => {
    const STORAGE_KEY_LEFT = 'medcheck_left_sidebar_hidden_v1';
    const STORAGE_KEY_RIGHT = 'medcheck_right_sidebar_hidden_v1';
    const HIDDEN_CLASS = 'mc-left-sidebar-hidden';

    function findLeftSidebar() {
        return (
            document.querySelector('sidebar') ||
            document.querySelector('.bento-left-sidebar') ||
            document.getElementById('sidebar') ||
            document.querySelector('aside.sidebar') ||
            document.querySelector('.sidebar')
        );
    }

    function injectStyles() {
        if (document.getElementById('mc-left-sidebar-collapse-v21-css')) return;
        ['mc-left-sidebar-collapse-css', 'mc-left-sidebar-collapse-v2-css'].forEach(oldId => {
            const el = document.getElementById(oldId);
            if (el) el.remove();
        });

        const style = document.createElement('style');
        style.id = 'mc-left-sidebar-collapse-v21-css';
        style.textContent = `
            /* Alten schwebenden Rand-Pfeil dauerhaft entfernen */
            .mc-sidebar-edge-toggle,
            #mc-sidebar-edge-toggle {
                display: none !important;
            }

            /* Alten Emoji-Statistik-Button in der Topbar durch das einheitliche Sidebar-Icon ersetzen */
            .bento-topbar .user-hud > button[onclick*="toggleRightBentoPanel"]:not(#mc-right-sidebar-expand-btn) {
                display: none !important;
            }

            /* Einheitlicher Stil für Einblend-Icons (Links & Rechts in der Topbar) */
            .mc-expand-left-btn,
            .mc-expand-right-btn {
                width: 34px !important;
                height: 34px !important;
                min-width: 34px !important;
                padding: 0 !important;
                border-radius: var(--pro-radius-control, 8px) !important;
                background: var(--exec-control-bg, var(--surface-subtle)) !important;
                border: 1px solid var(--exec-border, var(--border-subtle)) !important;
                color: var(--exec-text-body, var(--text-main)) !important;
                align-items: center !important;
                justify-content: center !important;
                cursor: pointer !important;
                flex-shrink: 0 !important;
                transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease, transform 0.14s ease !important;
            }

            .mc-expand-left-btn:hover,
            .mc-expand-right-btn:hover {
                color: var(--exec-accent-soft, var(--primary-400, #38bdf8)) !important;
                border-color: var(--exec-border-hover, var(--primary-400, #38bdf8)) !important;
                background: var(--exec-control-hover-bg, var(--badge-primary-bg)) !important;
            }

            /* Rechter Button: Auf <= 1280px (Drawer-Modus) IMMER sichtbar rechts in der Topbar */
            .mc-expand-right-btn {
                display: inline-flex !important;
                margin-left: 2px !important;
            }

            /* --- 1. DESKTOP (>= 1025px): MITTELBEREICH BÜNDIG BIS AN BEIDE SEITENLEISTEN --- */
            @media (min-width: 1025px) {
                sidebar,
                .bento-left-sidebar,
                #sidebar {
                    transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                                min-width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                                transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                                opacity 0.18s ease,
                                padding 0.24s ease,
                                border-color 0.2s ease;
                }

                body.bento-app-shell .main-wrapper.bento-center-workspace {
                    position: fixed !important;
                    top: 0 !important;
                    bottom: 0 !important;
                    left: var(--sidebar-width, 248px) !important;
                    right: var(--right-sidebar-width, 296px) !important;
                    width: auto !important;
                    max-width: none !important;
                    min-width: 0 !important;
                    margin-left: 0 !important;
                    margin-right: 0 !important;
                    flex: none !important;
                    transition: left 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                                right 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;
                }

                @media (max-width: 1280px) {
                    body.bento-app-shell .main-wrapper.bento-center-workspace {
                        right: 0 !important;
                    }
                }

                body.bento-app-shell.bento-right-collapsed .main-wrapper.bento-center-workspace {
                    right: 0 !important;
                }

                body.bento-app-shell.bento-right-collapsed .bento-right-sidebar {
                    transform: translateX(100%) !important;
                    pointer-events: none !important;
                    visibility: hidden !important;
                }

                body.bento-app-shell.${HIDDEN_CLASS} .main-wrapper.bento-center-workspace {
                    left: 0 !important;
                }

                body.bento-app-shell .bento-center-workspace .bento-topbar {
                    width: 100% !important;
                    max-width: none !important;
                    margin: 0 !important;
                    padding: 0 24px !important;
                    box-sizing: border-box !important;
                }

                body.bento-app-shell .bento-center-workspace .content-body {
                    width: 100% !important;
                    max-width: none !important;
                    margin: 0 !important;
                    padding: 20px 24px 36px 24px !important;
                    box-sizing: border-box !important;
                }

                body.bento-app-shell .bento-center-workspace .content-body > div {
                    width: 100% !important;
                    max-width: none !important;
                }

                body.is-resizing sidebar,
                body.is-resizing .bento-left-sidebar,
                body.is-resizing .main-wrapper.bento-center-workspace {
                    transition: none !important;
                }

                body.${HIDDEN_CLASS} {
                    --sidebar-width: 0px !important;
                }

                body.${HIDDEN_CLASS} sidebar,
                body.${HIDDEN_CLASS} .bento-left-sidebar,
                body.${HIDDEN_CLASS} #sidebar {
                    width: 0 !important;
                    min-width: 0 !important;
                    max-width: 0 !important;
                    flex: 0 0 0px !important;
                    padding-left: 0 !important;
                    padding-right: 0 !important;
                    margin: 0 !important;
                    border-right-width: 0 !important;
                    opacity: 0 !important;
                    overflow: hidden !important;
                    pointer-events: none !important;
                    transform: translateX(-100%);
                }

                body.${HIDDEN_CLASS} #sidebar-resizer {
                    display: none !important;
                }

                /* --- 2. LINKES EINKLAPP-ICON IN DER LINKEN SIDEBAR (.brand) --- */
                .bento-left-sidebar .brand {
                    display: flex !important;
                    align-items: center !important;
                    gap: 8px !important;
                }

                .bento-left-sidebar .brand .brand-badge {
                    margin-left: 0 !important;
                }

                .mc-collapse-left-btn {
                    margin-left: auto !important;
                    width: 32px !important;
                    height: 32px !important;
                    min-width: 32px !important;
                    padding: 0 !important;
                    border-radius: var(--pro-radius-control, 8px) !important;
                    background: var(--exec-control-bg, var(--surface-subtle)) !important;
                    border: 1px solid var(--exec-border, var(--border-subtle)) !important;
                    color: var(--exec-sidebar-text, var(--text-muted)) !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    cursor: pointer !important;
                    flex-shrink: 0 !important;
                    transition: color 0.16s ease, border-color 0.16s ease, background 0.16s ease !important;
                }

                .mc-collapse-left-btn:hover {
                    color: var(--exec-accent-soft, var(--primary-400, #38bdf8)) !important;
                    border-color: var(--exec-border-hover, var(--primary-400, #38bdf8)) !important;
                    background: var(--exec-control-hover-bg, var(--badge-primary-bg)) !important;
                }

                /* --- 3. LINKES EINBLEND-ICON IN DER TOPBAR (NUR WENN LINKS AUSGEBLENDET) --- */
                .mc-expand-left-btn {
                    display: none !important;
                }

                body.${HIDDEN_CLASS} .mc-expand-left-btn {
                    display: inline-flex !important;
                }
            }

            /* --- 4. RECHTES EINBLEND-ICON AUF BREITEM DESKTOP (> 1280px) ---
               Offen: Button sitzt oben rechts in der rechten Sidebar (.bento-collapse-right-btn).
               Eingeklappt: Button erscheint sofort bündig oben rechts in der Topbar! */
            @media (min-width: 1281px) {
                .mc-expand-right-btn {
                    display: none !important;
                }

                body.bento-right-collapsed .mc-expand-right-btn {
                    display: inline-flex !important;
                }
            }

            @media (max-width: 1024px) {
                .mc-collapse-left-btn,
                .mc-expand-left-btn {
                    display: none !important;
                }

                .mc-expand-right-btn {
                    width: 32px !important;
                    height: 32px !important;
                    min-width: 32px !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function applyLeftState(sidebarEl, collapseBtn, expandBtn, isHidden, { persist = true, notifyResize = true } = {}) {
        if (!sidebarEl) return;

        if (window.innerWidth <= 1024) {
            document.body.classList.remove(HIDDEN_CLASS);
            if ('inert' in sidebarEl) sidebarEl.inert = false;
            sidebarEl.removeAttribute('inert');
            sidebarEl.setAttribute('aria-hidden', 'false');
            return;
        }

        if (!isHidden) {
            document.body.classList.remove(HIDDEN_CLASS);
            if ('inert' in sidebarEl) sidebarEl.inert = false;
            sidebarEl.removeAttribute('inert');
            sidebarEl.setAttribute('aria-hidden', 'false');
        } else {
            document.body.classList.add(HIDDEN_CLASS);
            if ('inert' in sidebarEl) sidebarEl.inert = true;
            sidebarEl.setAttribute('aria-hidden', 'true');
        }

        if (collapseBtn) collapseBtn.setAttribute('aria-expanded', String(!isHidden));
        if (expandBtn) expandBtn.setAttribute('aria-expanded', String(!isHidden));

        if (persist) {
            try {
                localStorage.setItem(STORAGE_KEY_LEFT, isHidden ? '1' : '0');
            } catch (_e) {}
        }

        if (notifyResize) {
            setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
            }, 260);
        }
    }

    function syncRightToggleAria(rightExpandBtn) {
        const btn = rightExpandBtn || document.getElementById('mc-right-sidebar-expand-btn');
        const rightCollapseBtn = document.querySelector('.bento-collapse-right-btn');
        const isRightVisible = window.innerWidth <= 1280
            ? document.body.classList.contains('bento-right-force-open')
            : !document.body.classList.contains('bento-right-collapsed');

        if (btn) {
            btn.setAttribute('aria-expanded', String(isRightVisible));
            btn.title = isRightVisible
                ? 'Statistik-Seitenleiste ausblenden (⌘⇧B)'
                : 'Statistik-Seitenleiste einblenden (⌘⇧B)';
        }
        if (rightCollapseBtn) {
            rightCollapseBtn.setAttribute('aria-expanded', String(isRightVisible));
        }
    }

    function mount() {
        const sidebarEl = findLeftSidebar();
        if (!sidebarEl) return;

        injectStyles();

        document.getElementById('mc-sidebar-edge-toggle')?.remove();
        document.querySelectorAll('#sidebar-resizer button, .sidebar-collapse-btn, #sidebar-toggle-btn').forEach(oldBtn => {
            oldBtn.style.display = 'none';
        });

        // 1. Linkes Einklapp-Icon oben in der linken Sidebar (.brand)
        let collapseBtn = document.getElementById('mc-left-sidebar-collapse-btn');
        const brandEl = sidebarEl.querySelector('.brand');
        if (!collapseBtn && brandEl) {
            collapseBtn = document.createElement('button');
            collapseBtn.id = 'mc-left-sidebar-collapse-btn';
            collapseBtn.type = 'button';
            collapseBtn.className = 'bento-utility-circle mc-collapse-left-btn';
            collapseBtn.title = 'Linke Seitenleiste ausblenden (⌘B / Ctrl+B)';
            collapseBtn.setAttribute('aria-label', 'Linke Seitenleiste ausblenden');
            collapseBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="9" y1="3" x2="9" y2="21"></line>
                    <polyline points="15 9 12 12 15 15"></polyline>
                </svg>
            `;
            brandEl.appendChild(collapseBtn);
        }

        // 2. Linkes Einblend-Icon links in der Topbar (sichtbar, wenn links eingeklappt)
        let expandBtn = document.getElementById('mc-left-sidebar-expand-btn');
        const topbarLeft = document.querySelector('.bento-topbar-left');
        if (!expandBtn && topbarLeft) {
            expandBtn = document.createElement('button');
            expandBtn.id = 'mc-left-sidebar-expand-btn';
            expandBtn.type = 'button';
            expandBtn.className = 'bento-icon-circle-btn mc-expand-left-btn';
            expandBtn.title = 'Linke Seitenleiste einblenden (⌘B / Ctrl+B)';
            expandBtn.setAttribute('aria-label', 'Linke Seitenleiste einblenden');
            expandBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="9" y1="3" x2="9" y2="21"></line>
                    <polyline points="13 9 16 12 13 15"></polyline>
                </svg>
            `;
            const searchPill = topbarLeft.querySelector('.bento-global-search-pill');
            if (searchPill) {
                topbarLeft.insertBefore(expandBtn, searchPill);
            } else {
                topbarLeft.appendChild(expandBtn);
            }
        }

        // 3. Rechtes Einblend-Icon ganz rechts in der Topbar (immer sichtbar, wenn rechts eingeklappt)
        let rightExpandBtn = document.getElementById('mc-right-sidebar-expand-btn');
        const userHud = document.querySelector('.bento-topbar .user-hud');
        if (!rightExpandBtn && userHud) {
            rightExpandBtn = document.createElement('button');
            rightExpandBtn.id = 'mc-right-sidebar-expand-btn';
            rightExpandBtn.type = 'button';
            rightExpandBtn.className = 'bento-icon-circle-btn mc-expand-right-btn';
            rightExpandBtn.title = 'Statistik-Seitenleiste einblenden (⌘⇧B)';
            rightExpandBtn.setAttribute('aria-label', 'Statistik-Seitenleiste einblenden');
            rightExpandBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="15" y1="3" x2="15" y2="21"></line>
                    <polyline points="12 9 9 12 12 15"></polyline>
                </svg>
            `;
            rightExpandBtn.addEventListener('click', () => {
                if (typeof window.toggleRightBentoPanel === 'function') {
                    window.toggleRightBentoPanel(window.innerWidth <= 1280 ? undefined : true);
                }
            });
            userHud.appendChild(rightExpandBtn);
        }

        let savedLeftHidden = false;
        let savedRightHidden = false;
        try {
            savedLeftHidden = localStorage.getItem(STORAGE_KEY_LEFT) === '1';
            savedRightHidden = localStorage.getItem(STORAGE_KEY_RIGHT) === '1';
        } catch (_e) {}

        applyLeftState(sidebarEl, collapseBtn, expandBtn, savedLeftHidden, { persist: false, notifyResize: false });
        if (window.innerWidth > 1280 && savedRightHidden) {
            document.body.classList.add('bento-right-collapsed');
        }
        syncRightToggleAria(rightExpandBtn);

        const toggleLeft = () => {
            const nextHidden = !document.body.classList.contains(HIDDEN_CLASS);
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);
            applyLeftState(sidebarEl, collapseBtn, expandBtn, nextHidden);
        };

        collapseBtn?.addEventListener('click', () => applyLeftState(sidebarEl, collapseBtn, expandBtn, true));
        expandBtn?.addEventListener('click', () => applyLeftState(sidebarEl, collapseBtn, expandBtn, false));

        // Tastaturkürzel: ⌘B (Links) & ⌘⇧B (Rechts)
        document.addEventListener('keydown', e => {
            if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'b') {
                const tag = document.activeElement?.tagName;
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
                    return;
                }
                e.preventDefault();
                if (e.shiftKey) {
                    if (typeof window.toggleRightBentoPanel === 'function') window.toggleRightBentoPanel();
                } else {
                    toggleLeft();
                }
            }
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth <= 1024) {
                document.body.classList.remove(HIDDEN_CLASS);
                if ('inert' in sidebarEl) sidebarEl.inert = false;
                sidebarEl.removeAttribute('inert');
                sidebarEl.setAttribute('aria-hidden', 'false');
            } else {
                let wantLeftHidden = false;
                try { wantLeftHidden = localStorage.getItem(STORAGE_KEY_LEFT) === '1'; } catch (_e) {}
                applyLeftState(sidebarEl, collapseBtn, expandBtn, wantLeftHidden, { persist: false, notifyResize: false });
            }
            syncRightToggleAria(rightExpandBtn);
        });

        window.SidebarToggle = {
            hide: () => applyLeftState(sidebarEl, collapseBtn, expandBtn, true),
            show: () => applyLeftState(sidebarEl, collapseBtn, expandBtn, false),
            toggle: toggleLeft,
            isHidden: () => document.body.classList.contains(HIDDEN_CLASS),
            syncRightButton: () => syncRightToggleAria(rightExpandBtn)
        };
    }

    function init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', mount);
        } else {
            mount();
        }
    }

    return { init };
})();

SidebarCollapseEngine.init();
// ==========================================================================
// 28. EXECUTIVE UI ENGINE V8.1 (5-THEME NEURAL-DNA HERO, GLOWING RING & SHELL)
// ==========================================================================
const ExecutiveUIEngine = (() => {
    const THEME_SVG_PALETTES = {
        midnight: {
            ring:    ['#38bdf8', '#3b82f6', '#818cf8'],
            glow1:   ['#38bdf8', '#3b82f6'],
            glow2:   ['#a78bfa', '#6366f1'],
            strandA: ['#38bdf8', '#818cf8', '#38bdf8'],
            strandB: ['#c084fc', '#60a5fa', '#22d3ee'],
            stroke:  '#7dd3fc',
            rung:    '#93c5fd',
            node:    '#bae6fd'
        },
        daylight: {
            ring:    ['#0ea5e9', '#2563eb', '#6366f1'],
            glow1:   ['#7dd3fc', '#38bdf8'],
            glow2:   ['#a5f3fc', '#2dd4bf'],
            strandA: ['#ffffff', '#bae6fd', '#38bdf8'],
            strandB: ['#e0f2fe', '#99f6e4', '#60a5fa'],
            stroke:  '#e0f2fe',
            rung:    '#bae6fd',
            node:    '#ffffff'
        },
        scrubs: {
            ring:    ['#2dd4bf', '#10b981', '#059669'],
            glow1:   ['#2dd4bf', '#10b981'],
            glow2:   ['#34d399', '#0d9488'],
            strandA: ['#5eead4', '#10b981', '#2dd4bf'],
            strandB: ['#6ee7b7', '#14b8a6', '#34d399'],
            stroke:  '#99f6e4',
            rung:    '#6ee7b7',
            node:    '#ccfbf1'
        },
        neuro: {
            ring:    ['#e879f9', '#c084fc', '#8b5cf6'],
            glow1:   ['#e879f9', '#a855f7'],
            glow2:   ['#c084fc', '#7c3aed'],
            strandA: ['#f0abfc', '#c084fc', '#a855f7'],
            strandB: ['#e879f9', '#a78bfa', '#818cf8'],
            stroke:  '#f0abfc',
            rung:    '#d8b4fe',
            node:    '#fae8ff'
        },
        tropical: {
            ring:    ['#14b8a6', '#0d9488', '#f59e0b'],
            glow1:   ['#99f6e4', '#14b8a6'],
            glow2:   ['#fde68a', '#f59e0b'],
            strandA: ['#ffffff', '#99f6e4', '#2dd4bf'],
            strandB: ['#fef3c7', '#fdba74', '#5eead4'],
            stroke:  '#ccfbf1',
            rung:    '#fde68a',
            node:    '#ffffff'
        }
    };

    const NEURAL_DNA_HERO_SVG = `
        <svg class="bento-hero-sparkles exec-neural-dna-art" id="mc-exec-hero-svg" viewBox="0 0 540 190" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
            <defs>
                <radialGradient id="mcNeuronGlow1" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.95"/>
                    <stop offset="45%" stop-color="#3b82f6" stop-opacity="0.4"/>
                    <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
                </radialGradient>
                <radialGradient id="mcNeuronGlow2" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#a78bfa" stop-opacity="0.9"/>
                    <stop offset="50%" stop-color="#6366f1" stop-opacity="0.35"/>
                    <stop offset="100%" stop-color="#6366f1" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="mcHelixStrandA" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.88"/>
                    <stop offset="55%" stop-color="#818cf8" stop-opacity="0.72"/>
                    <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.18"/>
                </linearGradient>
                <linearGradient id="mcHelixStrandB" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="#c084fc" stop-opacity="0.82"/>
                    <stop offset="50%" stop-color="#60a5fa" stop-opacity="0.65"/>
                    <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.16"/>
                </linearGradient>
                <filter id="mcSoftBlur" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="4"/>
                </filter>
            </defs>

            <!-- Ambient Bioluminescence -->
            <circle cx="215" cy="88" r="64" fill="url(#mcNeuronGlow1)"/>
            <circle cx="408" cy="96" r="88" fill="url(#mcNeuronGlow2)"/>

            <!-- Neural Dendrite & Synapse Network -->
            <g id="mc-hero-neural-lines" stroke="#7dd3fc" stroke-opacity="0.38" stroke-width="1.3" stroke-linecap="round">
                <path d="M88 142 C132 128, 168 106, 214 88"/>
                <path d="M126 32 C164 44, 186 68, 214 88"/>
                <path d="M158 176 C178 142, 198 112, 214 88"/>
                <path d="M214 88 C252 66, 294 52, 342 46"/>
                <path d="M214 88 C256 106, 292 126, 336 144"/>
                <path d="M214 88 C222 46, 236 22, 256 4"/>
                <path d="M214 88 C196 124, 214 158, 248 186"/>
                <path d="M126 32 C166 18, 212 18, 256 4" stroke-opacity="0.22"/>
                <path d="M88 142 C112 162, 134 172, 158 176" stroke-opacity="0.22"/>
            </g>

            <!-- Central Soma & Glowing Synaptic Nodes -->
            <circle cx="214" cy="88" r="18" fill="url(#mcNeuronGlow1)" filter="url(#mcSoftBlur)"/>
            <circle cx="214" cy="88" r="7.5" fill="#ffffff" fill-opacity="0.92"/>
            <circle id="mc-hero-soma-ring" cx="214" cy="88" r="12" stroke="#38bdf8" stroke-opacity="0.6" stroke-width="1.4"/>

            <g id="mc-hero-neural-nodes" fill="#bae6fd">
                <circle cx="126" cy="32" r="3.5" fill-opacity="0.85"/>
                <circle cx="88" cy="142" r="3" fill-opacity="0.72"/>
                <circle cx="158" cy="176" r="3" fill-opacity="0.65"/>
                <circle cx="256" cy="4" r="3" fill-opacity="0.7"/>
                <circle cx="342" cy="46" r="4" fill-opacity="0.88"/>
                <circle cx="336" cy="144" r="3.8" fill-opacity="0.85"/>
                <circle cx="286" cy="108" r="2.4" fill-opacity="0.75"/>
                <circle cx="176" cy="58" r="2.2" fill-opacity="0.7"/>
            </g>

            <!-- Luminous Glass DNA Double Helix -->
            <g transform="translate(275, -18) rotate(14 135 110)">
                <g id="mc-hero-dna-rungs" stroke="#93c5fd" stroke-opacity="0.36" stroke-width="2" stroke-linecap="round">
                    <line x1="68" y1="36" x2="112" y2="54"/>
                    <line x1="88" y1="58" x2="132" y2="74"/>
                    <line x1="114" y1="82" x2="152" y2="92"/>
                    <line x1="138" y1="106" x2="178" y2="114"/>
                    <line x1="162" y1="130" x2="204" y2="142"/>
                    <line x1="184" y1="154" x2="226" y2="168"/>
                </g>

                <path d="M36 10 C82 26, 98 82, 142 108 C186 134, 208 178, 256 196"
                      stroke="url(#mcHelixStrandA)" stroke-width="4.2" stroke-linecap="round"/>
                <path d="M84 -6 C126 30, 108 86, 152 114 C196 142, 184 188, 232 214"
                      stroke="url(#mcHelixStrandB)" stroke-width="3.6" stroke-linecap="round"/>
                <path d="M36 10 C82 26, 98 82, 142 108 C186 134, 208 178, 256 196"
                      stroke="#ffffff" stroke-opacity="0.34" stroke-width="1.1" stroke-linecap="round"/>

                <g id="mc-hero-dna-nodes" fill="#bae6fd">
                    <circle cx="112" cy="54" r="3.4"/>
                    <circle cx="152" cy="92" r="3.8"/>
                    <circle cx="178" cy="114" r="3.2"/>
                    <circle cx="204" cy="142" r="3.6"/>
                </g>
            </g>

            <!-- Ambient Micro-Particles -->
            <g fill="#ffffff" fill-opacity="0.44">
                <circle cx="304" cy="24" r="1.4"/>
                <circle cx="496" cy="38" r="1.8"/>
                <circle cx="468" cy="164" r="1.5"/>
                <circle cx="184" cy="18" r="1.3"/>
                <circle cx="268" cy="158" r="1.6"/>
            </g>
        </svg>
    `;

    function setGradientStops(gradId, colors) {
        const grad = document.getElementById(gradId);
        if (!grad || !Array.isArray(colors)) return;
        const stops = grad.querySelectorAll('stop');
        stops.forEach((stop, idx) => {
            const col = colors[Math.min(idx, colors.length - 1)];
            if (col) stop.setAttribute('stop-color', col);
        });
    }

    function upgradeHeroBanner() {
        const hero = document.querySelector('.bento-hero-banner');
        if (!hero) return;

        const oldArt = hero.querySelector('.bento-hero-sparkles');
        if (oldArt && !oldArt.classList.contains('exec-neural-dna-art')) {
            const temp = document.createElement('div');
            temp.innerHTML = NEURAL_DNA_HERO_SVG.trim();
            const newSvg = temp.firstElementChild;
            if (newSvg) oldArt.replaceWith(newSvg);
        } else if (!oldArt) {
            hero.insertAdjacentHTML('beforeend', NEURAL_DNA_HERO_SVG);
        }

        const content = hero.querySelector('.bento-hero-content');
        const headline = content?.querySelector('.bento-hero-headline');
        if (content && headline && !content.querySelector('.bento-hero-subtitle')) {
            const sub = document.createElement('p');
            sub.className = 'bento-hero-subtitle';
            sub.textContent = 'Trainiere reale Patientenfälle in einer hochmodernen, interaktiven Lernumgebung';
            headline.insertAdjacentElement('afterend', sub);
        }

        const ctaSpan = hero.querySelector('.bento-hero-cta-btn span');
        if (ctaSpan && /^join now$/i.test(ctaSpan.textContent.trim())) {
            ctaSpan.textContent = 'Jetzt Starten →';
        }
    }

    function upgradeBrandAndLabels() {
        const brandBadge = document.querySelector('.bento-left-sidebar .brand-badge');
        if (brandBadge) {
            brandBadge.textContent = 'PRO';
        }

        const lessonSection = document.getElementById('bento-your-lesson-tbody')?.closest('.bento-section-block');
        const titleEl = lessonSection?.querySelector('.bento-section-title');
        if (titleEl && !titleEl.dataset.execRenamed) {
            titleEl.dataset.execRenamed = 'true';
            titleEl.textContent = 'Deine Leseliste';
        }
    }

    function ensureStatisticRingGradient() {
        const svg = document.querySelector('.bento-progress-ring-svg');
        if (!svg || svg.querySelector('#mc-exec-ring-grad')) return;

        const ns = 'http://www.w3.org/2000/svg';
        const defs = document.createElementNS(ns, 'defs');
        const grad = document.createElementNS(ns, 'linearGradient');
        grad.setAttribute('id', 'mc-exec-ring-grad');
        grad.setAttribute('x1', '0%');
        grad.setAttribute('y1', '0%');
        grad.setAttribute('x2', '100%');
        grad.setAttribute('y2', '100%');

        ['0%', '55%', '100%'].forEach((offset, idx) => {
            const stop = document.createElementNS(ns, 'stop');
            stop.setAttribute('offset', offset);
            stop.setAttribute('stop-color', THEME_SVG_PALETTES.midnight.ring[idx]);
            grad.appendChild(stop);
        });

        defs.appendChild(grad);
        svg.insertBefore(defs, svg.firstChild);
    }

    function syncThemeVisuals(themeName) {
        const activeTheme = themeName || document.documentElement.getAttribute('data-theme') || 'midnight';
        const p = THEME_SVG_PALETTES[activeTheme] || THEME_SVG_PALETTES.midnight;

        ensureStatisticRingGradient();
        setGradientStops('mc-exec-ring-grad', p.ring);
        setGradientStops('mcNeuronGlow1', [p.glow1[0], p.glow1[1], p.glow1[1]]);
        setGradientStops('mcNeuronGlow2', [p.glow2[0], p.glow2[1], p.glow2[1]]);
        setGradientStops('mcHelixStrandA', p.strandA);
        setGradientStops('mcHelixStrandB', p.strandB);

        const neuralLines = document.getElementById('mc-hero-neural-lines');
        if (neuralLines) neuralLines.setAttribute('stroke', p.stroke);

        const somaRing = document.getElementById('mc-hero-soma-ring');
        if (somaRing) somaRing.setAttribute('stroke', p.glow1[0]);

        const neuralNodes = document.getElementById('mc-hero-neural-nodes');
        if (neuralNodes) neuralNodes.setAttribute('fill', p.node);

        const dnaRungs = document.getElementById('mc-hero-dna-rungs');
        if (dnaRungs) dnaRungs.setAttribute('stroke', p.rung);

        const dnaNodes = document.getElementById('mc-hero-dna-nodes');
        if (dnaNodes) dnaNodes.setAttribute('fill', p.node);
    }

    function applyAll() {
        upgradeHeroBanner();
        upgradeBrandAndLabels();
        ensureStatisticRingGradient();
        syncThemeVisuals();
    }

    function init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', applyAll);
        } else {
            applyAll();
        }
    }

    return { init, applyAll, syncThemeVisuals };
})();

ExecutiveUIEngine.init();
// ==========================================================================
// 29. MOBILE PARITY ENGINE V1.0 (TOUCH-SAFE NAV, SWIPE-TO-CLOSE & DRAG GUARD)
// ==========================================================================
const MobileParityEngine = (() => {
    const isTouchViewport = () =>
        window.innerWidth <= 1024 ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches);

    function disableTouchDragInterference() {
        if (!isTouchViewport()) return;
        document.querySelectorAll(
            '#bookshelf-container [draggable="true"], #super-folders-wrapper [draggable="true"]'
        ).forEach(el => {
            el.setAttribute('draggable', 'false');
        });
    }

    function ensureMobileCloseButton() {
        const brand = document.querySelector('.bento-left-sidebar .brand');
        if (!brand || brand.querySelector('.mc-mobile-sidebar-close')) return;

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'mc-mobile-sidebar-close';
        closeBtn.setAttribute('aria-label', 'Menü schliessen');
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.closeAllMobileDrawers === 'function') {
                window.closeAllMobileDrawers();
            } else if (typeof window.toggleSidebar === 'function') {
                window.toggleSidebar(false);
            }
        });
        brand.appendChild(closeBtn);
    }

    function bindSidebarTouchDelegation() {
        const sidebar = document.querySelector('sidebar') || document.querySelector('.bento-left-sidebar');
        if (!sidebar || sidebar.dataset.mobileNavBound === 'true') return;
        sidebar.dataset.mobileNavBound = 'true';

        // Sicherheitsnetz: Garantiert, dass Taps auf Kategorien/Views im linken Menü immer umschalten
        sidebar.addEventListener('click', (e) => {
            const navItem = e.target.closest('.nav-item[data-view]');
            if (!navItem) return;

            const viewName = navItem.getAttribute('data-view');
            if (!viewName) return;

            setTimeout(() => {
                if (typeof window.closeAllMobileDrawers === 'function') {
                    window.closeAllMobileDrawers();
                }
                const mainWrapper = document.querySelector('.main-wrapper');
                if (mainWrapper) mainWrapper.scrollTop = 0;
                if (window.innerWidth <= 1024) window.scrollTo(0, 0);

                const viewEl = document.getElementById(`${viewName}-view`);
                if (viewEl && (viewEl.classList.contains('hidden') || viewEl.style.display === 'none')) {
                    if (typeof window.switchTab === 'function') {
                        window.switchTab(viewName, navItem);
                    }
                }
            }, 0);
        });

        // Swipe nach links schliesst die linke Sidebar
        let startX = 0;
        let startY = 0;
        sidebar.addEventListener('touchstart', (e) => {
            const t = e.touches?.[0];
            if (!t) return;
            startX = t.clientX;
            startY = t.clientY;
        }, { passive: true });

        sidebar.addEventListener('touchend', (e) => {
            const t = e.changedTouches?.[0];
            if (!t || !sidebar.classList.contains('open')) return;
            const dx = t.clientX - startX;
            const dy = Math.abs(t.clientY - startY);
            if (dx < -55 && dy < 60 && typeof window.closeAllMobileDrawers === 'function') {
                window.closeAllMobileDrawers();
            }
        }, { passive: true });

        // Swipe nach rechts schliesst die rechte Statistik-Sidebar
        const rightSidebar = document.getElementById('bento-right-sidebar');
        if (rightSidebar) {
            let rStartX = 0;
            let rStartY = 0;
            rightSidebar.addEventListener('touchstart', (e) => {
                const t = e.touches?.[0];
                if (!t) return;
                rStartX = t.clientX;
                rStartY = t.clientY;
            }, { passive: true });

            rightSidebar.addEventListener('touchend', (e) => {
                const t = e.changedTouches?.[0];
                if (!t || !document.body.classList.contains('bento-right-force-open')) return;
                const dx = t.clientX - rStartX;
                const dy = Math.abs(t.clientY - rStartY);
                if (dx > 55 && dy < 60 && typeof window.closeAllMobileDrawers === 'function') {
                    window.closeAllMobileDrawers();
                }
            }, { passive: true });
        }
    }

    let solFitTimer = null;

    function syncSolitaireMobileViewport() {
        const solView = document.getElementById('solitaire-view');
        const isVisible = !!(solView && !solView.classList.contains('hidden') && solView.style.display !== 'none');
        const wrapper = isVisible ? solView.querySelector('.sol-game-wrapper') : null;
        const isActiveGame = !!(isVisible && (wrapper || solView.classList.contains('sol-in-game-mode')));

        document.body.classList.toggle('mc-solitaire-game-active', isActiveGame);

        if (!wrapper) return;

        // Auf Desktop (> 1024px) eventuelle Mobile-Inline-Overrides entfernen
        if (window.innerWidth > 1024) {
            ['--sol-upper-h', '--sol-card-h', '--sol-hidden-h', '--sol-covered-h', '--sol-peek-h', '--sol-board-gap'].forEach(p => {
                wrapper.style.removeProperty(p);
            });
            return;
        }

        // 1. Basiswerte aus CSS zurücksetzen und realen verfügbaren Viewport messen
        ['--sol-upper-h', '--sol-card-h', '--sol-hidden-h', '--sol-covered-h', '--sol-peek-h', '--sol-board-gap'].forEach(p => {
            wrapper.style.removeProperty(p);
        });

        const rect = wrapper.getBoundingClientRect();
        const availableH = Math.max(240, window.innerHeight - rect.top - 4);
        if (wrapper.scrollHeight <= availableH + 2) return;

        // 2. Stufe 1: Stapel-Überlappungen dynamisch verdichten (Karten bleiben groß & lesbar)
        wrapper.style.setProperty('--sol-hidden-h', '7px');
        wrapper.style.setProperty('--sol-covered-h', '16px');
        wrapper.style.setProperty('--sol-peek-h', '13px');
        wrapper.style.setProperty('--sol-board-gap', '3px');

        if (wrapper.scrollHeight <= availableH + 2) return;

        // 3. Stufe 2: Kartenhöhen proportional zum verbleibenden Überhang nachjustieren
        const excess = wrapper.scrollHeight - availableH;
        const isLandscape = window.innerHeight <= 560 && window.innerWidth > window.innerHeight;
        const isCompactGrid = !isLandscape && window.innerWidth <= 640;
        const cardRows = isCompactGrid ? 4 : 2; // 2 Upper-Reihen + 2 Tableau-Reihen vs. 1 + 1

        const upperSlot = wrapper.querySelector('.sol-upper-table-row .sol-card-slot-frame');
        const tableauCard = wrapper.querySelector('.sol-tableau-grid .sol-playing-card:not(.sol-card-back)');
        const curUpperH = upperSlot ? upperSlot.getBoundingClientRect().height : 72;
        const curCardH = tableauCard ? tableauCard.getBoundingClientRect().height : 90;

        const shrinkPerRow = Math.ceil(excess / cardRows) + 2;
        const minUpper = isLandscape ? 50 : 48;
        const minCard = isLandscape ? 58 : 60;

        const nextUpperH = Math.max(minUpper, Math.floor(curUpperH - shrinkPerRow * 0.85));
        const nextCardH = Math.max(minCard, Math.floor(curCardH - shrinkPerRow * 1.1));

        wrapper.style.setProperty('--sol-upper-h', `${nextUpperH}px`);
        wrapper.style.setProperty('--sol-card-h', `${nextCardH}px`);

        // 4. Stufe 3 (Extrem-Stapel mit 7+ Karten): Notfall-Verdichtung auf 5px Hidden-Step
        if (wrapper.scrollHeight > availableH + 2) {
            wrapper.style.setProperty('--sol-hidden-h', '5px');
            wrapper.style.setProperty('--sol-peek-h', '11px');
            wrapper.style.setProperty('--sol-covered-h', '14px');
        }
    }

    function scheduleSolitaireFit() {
        clearTimeout(solFitTimer);
        solFitTimer = setTimeout(() => {
            requestAnimationFrame(syncSolitaireMobileViewport);
        }, 35);
    }

    function init() {
        const boot = () => {
            ensureMobileCloseButton();
            bindSidebarTouchDelegation();
            disableTouchDragInterference();
            syncSolitaireMobileViewport();

            const origRender = window.renderDashboardCases;
            if (typeof origRender === 'function' && !origRender._mobileDragGuarded) {
                const wrapped = function() {
                    const res = origRender.apply(this, arguments);
                    disableTouchDragInterference();
                    return res;
                };
                wrapped._mobileDragGuarded = true;
                window.renderDashboardCases = wrapped;
            }

            // Solitaire-View & Tab-Wechsel automatisch beobachten
            const solView = document.getElementById('solitaire-view');
            if (solView && typeof MutationObserver !== 'undefined' && solView.dataset.solFitObserved !== 'true') {
                solView.dataset.solFitObserved = 'true';
                const obs = new MutationObserver(scheduleSolitaireFit);
                obs.observe(solView, {
                    attributes: true,
                    attributeFilter: ['class', 'style'],
                    childList: true,
                    subtree: true
                });
            }

            window.addEventListener('resize', scheduleSolitaireFit, { passive: true });
            window.addEventListener('orientationchange', scheduleSolitaireFit, { passive: true });
            window.syncSolitaireMobileViewport = syncSolitaireMobileViewport;
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
        } else {
            boot();
        }
    }

    return { init, syncSolitaireMobileViewport };
})();

MobileParityEngine.init();
