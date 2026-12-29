/**
 * MedCheck – Klinik-Duell Module V4.2 (Quizduell Edition – Adaptive Viewport & Live Profile Avatars)
 * Features:
 *  - Authentischer Quizduell-Look: Kobaltblau-Sunburst-Arena, 3D-Glanz-Kacheln, interaktives Kategorie-Tortenrad
 *  - Adaptive Multi-Device Viewport Engine: Passt sich automatisch an PC, Laptop, Tablet & Smartphone (Hoch- & Querformat) an
 *  - Live ResizeObserver + CSS-Variablen (--qd-stage-h, --qd-wheel-size) + 2-Spalten-Desktop-Lobby + Landscape-Split + 1-Klick-Vollbild
 *  - Echte Profilbilder (ProfileAvatarManager + Supabase-Sync + Match-State-Fallback + 1-Klick-Foto-Editor)
 *  - WebAudio Sound-Engine (klick, richtig, falsch, sieg) mit Mute-Toggle (Zero Dependencies)
 *  - 100 % kompatibel mit Supabase (`duel_matches`), Leitner-SRS, Lern-Depot, XP-System & 3 Bot-Stufen
 *  - Deterministischer State-Reconciler, interaktiver Runden-Inspektor & Tastatursteuerung (1-4 / A-D / Space / Esc)
 */

(function () {
    'use strict';

    const TOTAL_ROUNDS = 5;
    const QUESTIONS_PER_ROUND = 3;
    const QUESTION_TIME_LIMIT_SEC = 20;
    const SOUND_STORAGE_KEY = 'medcheck_duel_sound_enabled';

    const BOT_PROFILES = {
        'pj@klinik-bot.ch': {
            email: 'pj@klinik-bot.ch',
            name: 'PJ-Student',
            role: 'Training',
            avatar: '🧑‍🎓',
            avatarBg: 'linear-gradient(145deg, #38bdf8, #0284c7)',
            accuracy: 0.60,
            minTime: 6.5,
            maxTime: 14.0
        },
        'dr.house@klinik-bot.ch': {
            email: 'dr.house@klinik-bot.ch',
            name: 'Dr. House',
            role: 'Oberarzt',
            avatar: '🩺',
            avatarBg: 'linear-gradient(145deg, #f59e0b, #d97706)',
            accuracy: 0.78,
            minTime: 3.5,
            maxTime: 8.5
        },
        'chefarzt@klinik-bot.ch': {
            email: 'chefarzt@klinik-bot.ch',
            name: 'Chefarzt',
            role: 'IMPP-Endgegner',
            avatar: '🧠',
            avatarBg: 'linear-gradient(145deg, #a855f7, #7e22ce)',
            accuracy: 0.92,
            minTime: 2.2,
            maxTime: 5.2
        }
    };
    const DEFAULT_BOT_EMAIL = 'dr.house@klinik-bot.ch';

    // Quizduell-Farbpalette für das Kategorierad & Kategorie-Ribbons
    const QD_SLICE_PALETTE = [
        { top: '#5d55d6', bottom: '#3f389c', ribbon: '#4840b5' }, // Quizduell Indigo-Violett
        { top: '#00a392', bottom: '#006e62', ribbon: '#008274' }, // Quizduell Smaragd-Teal
        { top: '#ee5ad8', bottom: '#b931a7', ribbon: '#c73cb5' }, // Quizduell Magenta-Pink
        { top: '#fb923c', bottom: '#c2410c', ribbon: '#d95d16' }  // Fallback 4. Slice (Alt-Matches)
    ];

    const QD_AVATAR_POOL = [
        { emoji: '👩‍⚕️', bg: 'linear-gradient(145deg, #fb7185, #e11d48)' },
        { emoji: '👨‍⚕️', bg: 'linear-gradient(145deg, #60a5fa, #2563eb)' },
        { emoji: '🧑‍🔬', bg: 'linear-gradient(145deg, #34d399, #059669)' },
        { emoji: '🦸‍♀️', bg: 'linear-gradient(145deg, #c084fc, #7c3aed)' },
        { emoji: '🦸‍♂️', bg: 'linear-gradient(145deg, #fbbf24, #d97706)' },
        { emoji: '🦊', bg: 'linear-gradient(145deg, #fb923c, #ea580c)' },
        { emoji: '🦉', bg: 'linear-gradient(145deg, #2dd4bf, #0d9488)' }
    ];

    const BUILTIN_DUEL_QUESTIONS = [
        {
            category: 'Kardiologie & Angiologie',
            question: 'Welches EKG-Kriterium beweist am ehesten einen posterioren Myokardinfarkt in den Standardableitungen V1–V3?',
            options: [
                'Horizontale ST-Senkung in V1–V3 mit überhöhter, breiter R-Zacke (Spiegelbild)',
                'Isolierte T-Negativierung in aVR und V1 ohne R-Progression',
                'Biphasische P-Welle in Ableitung II mit verkürzter PQ-Zeit < 120 ms',
                'Konkave ST-Hebung aus dem absteigenden S in allen Brustwandableitungen'
            ],
            correct_index: 0,
            explanation: 'Da V1–V3 auf der Vorderwand kleben, bildet sich eine transmurale Ischämie der posterioren Wand spiegelbildlich als ST-Senkung mit großer R-Zacke ab.'
        },
        {
            category: 'Kardiologie & Angiologie',
            question: 'Ein 68-jähriger Patient mit Vorhofflimmern und eGFR 22 ml/min benötigt eine therapeutische Antikoagulation. Was gilt für Dabigatran?',
            options: [
                'Kontraindiziert, da Dabigatran zu über 80 % renal eliminiert wird',
                'Mittel der 1. Wahl ohne Dosisanpassung wegen rein biliärer Elimination',
                'Wirkverlust durch fehlende renale Aktivierung des Prodrugs Dabigatran-Etexilat',
                'Nur in Kombination mit Clopidogrel zugelassen, um Thrombozyten zu hemmen'
            ],
            correct_index: 0,
            explanation: 'Dabigatran wird zu ca. 80–85 % unverändert renal ausgeschieden und ist bei einer Kreatinin-Clearance < 30 ml/min kontraindiziert.'
        },
        {
            category: 'Kardiologie & Angiologie',
            question: 'Welcher Auskultationsbefund ist klassisch für eine hochgradige Aortenklappenstenose?',
            options: [
                'Spindelförmiges Systolikum im 2. ICR rechts mit Fortleitung in die Karotiden',
                'Decrescendo-Diastolikum im 3. ICR links am Erb-Punkt im Sitzen',
                'Holosystolisches Bandgeräusch über der Herzspitze mit Fortleitung in die Axilla',
                'Spät-diastolisches Rollen mit Öffnungston über dem 4. ICR parasternal'
            ],
            correct_index: 0,
            explanation: 'Die Aortenklappenstenose erzeugt ein raues, spindelförmiges Austreibungsgeräusch (Crescendo-Decrescendo) mit Punctum maximum im 2. ICR rechts und Fortleitung in die Karotiden.'
        },
        {
            category: 'Neurologie & ZNS',
            question: 'Welche Befundkonstellation charakterisiert das Arteria-spinalis-anterior-Syndrom (Beck-Syndrom)?',
            options: [
                'Paraparese mit Ausfall von Schmerz-/Temperatursinn bei erhaltenem Lagesinn',
                'Isolierter Verlust der Propriozeption und Vibration bei intakter Motorik',
                'Ipsilaterale schlaffe Parese mit kontralateralem Verlust des Berührungssinns',
                'Spastische Tetraparese mit frühzeitiger Okulomotorikstörung und Doppelbildern'
            ],
            correct_index: 0,
            explanation: 'Die A. spinalis anterior versorgt die vorderen 2/3 des Myelons (Pyramidenbahn + Tractus spinothalamicus). Die Hinterstränge (Lagesinn/Vibration) bleiben über die Aa. spinales posteriores intakt.'
        },
        {
            category: 'Neurologie & ZNS',
            question: 'Warum ist Interferon-beta bei einer Neuromyelitis-optica-Spektrum-Erkrankung (NMOSD, AQP4-IgG+) kontraindiziert?',
            options: [
                'Es triggert über Typ-I-Interferon-Signalwege und B-Zell-Stimulation schwere Schübe',
                'Es führt durch direkte Blockade von Aquaporin-4 zu einem zytotoxischen Hirnödem',
                'Es wird über CYP2D6 in einen neurotoxischen Metaboliten für Astrozyten gespalten',
                'Es induziert innerhalb weniger Tage eine irreversible funikuläre Myelose'
            ],
            correct_index: 0,
            explanation: 'Klassische MS-Basistherapien wie Interferon-beta verschlechtern eine Th17/B-Zell-vermittelte NMOSD drastisch und lösen schwere Schübe aus.'
        },
        {
            category: 'Neurologie & ZNS',
            question: 'Welcher Laborparameter deckt einen funktionellen Vitamin-B12-Mangel (z. B. nach Lachgas-Abusus) am sensitivsten auf?',
            options: [
                'Deutlich erhöhte Methylmalonsäure (MMA) und Homocystein im Serum',
                'Erniedrigtes Coeruloplasmin bei gleichzeitig erhöhter Kupferausscheidung',
                'Isoliert erhöhtes Ferritin bei mikrozytärer, hypochromer Erythropoese',
                'Verminderte Aktivität der Glucose-6-Phosphat-Dehydrogenase im Erythrozyten'
            ],
            correct_index: 0,
            explanation: 'Lachgas (N2O) oxidiert das Cobalt-Ion im Vitamin B12 irreversibel. Selbst bei noch normwertigem Gesamt-B12 im Serum steigen Methylmalonsäure (MMA) und Homocystein massiv an.'
        },
        {
            category: 'Klinische Pharmakologie',
            question: 'Warum darf Morphin bei schwerer Niereninsuffizienz (eGFR < 30 ml/min) nicht eingesetzt werden?',
            options: [
                'Kumulation von Morphin-6-Glucuronid (Atemdepression) und Morphin-3-Glucuronid (Neuroexzitation)',
                'Vollständiger Wirkverlust durch fehlende renale 1-alpha-Hydroxylierung zum aktiven Metaboliten',
                'Direkte kristalline Ausfällung von Morphin-Sulfat im proximalen Nierentubulus',
                'Kompetitive Hemmung der tubulären Kaliumsekretion mit fulminanter Hyperkaliämie'
            ],
            correct_index: 0,
            explanation: 'Morphin wird hepatisch zu M6G (potent analgetisch/atemdepressiv) und M3G (neuroexzitatorisch) glucuronidiert, welche beide renal eliminiert werden.'
        },
        {
            category: 'Klinische Pharmakologie',
            question: 'Welche pharmakologische Eigenschaft unterscheidet Buprenorphin von reinem Fentanyl oder Morphin?',
            options: [
                'Partialagonist am μ-Rezeptor (Ceiling-Effekt für Atemdepression) und κ-Antagonist',
                'Reiner Antagonist am μ-Rezeptor mit einer extrem kurzen Halbwertszeit von 15 Minuten',
                'Reines Prodrug, das erst durch CYP2D6 in der Leber zu Hydromorphon aktiviert wird',
                'Ausschließliche Wirkung an peripheren Opioidrezeptoren im Darm wegen P-gp-Efflux'
            ],
            correct_index: 0,
            explanation: 'Buprenorphin bindet hochaffin als Partialagonist an den μ-Opioid-Rezeptor (Ceiling-Effekt für Atemdepression) und wirkt antagonistisch am κ-Rezeptor.'
        },
        {
            category: 'Klinische Pharmakologie',
            question: 'Um wie viel Prozent sollte die berechnete Äquivalenzdosis bei einer regulären Opioidrotation (ausgenommen Methadon) initial reduziert werden?',
            options: [
                'Reduktion der berechneten Äquivalenzdosis um 30 bis 50 Prozent',
                'Erhöhung der berechneten Äquivalenzdosis um 25 bis 40 Prozent',
                'Exakte 1:1-Übernahme ohne Dosisreduktion zur Vermeidung von Schmerzspitzen',
                'Reduktion der Dosis um exakt 95 Prozent für die ersten sieben Therapietage'
            ],
            correct_index: 0,
            explanation: 'Wegen unvollständiger Kreuztoleranz wird die errechnete Äquivalenzdosis bei einer Opioidrotation um 30–50 % (bei Wechsel auf Methadon um 75–90 %) reduziert.'
        },
        {
            category: 'Pneumologie & Intensivmedizin',
            question: 'Wann ist bei einer akuten Lungenarterienembolie (LAE) primär eine systemische Thrombolyse (z. B. mit rt-PA) indiziert?',
            options: [
                'Bei High-Risk-LAE mit hämodynamischer Instabilität (obstruktiver Schock, RRsys < 90 mmHg)',
                'Bei jedem positiven D-Dimer-Test in Kombination mit einer Sinustachykardie > 100/min',
                'Bei isoliertem Nachweis eines subsegmentalen Embolus ohne Rechtsherzbelastung',
                'Grundsätzlich bei allen Patienten unter 65 Jahren zur Prävention einer tiefen Venenthrombose'
            ],
            correct_index: 0,
            explanation: 'Die systemische Thrombolyse ist der High-Risk-LAE (hämodynamische Instabilität / obstruktiver Schock mit RRsys < 90 mmHg) vorbehalten.'
        },
        {
            category: 'Pneumologie & Intensivmedizin',
            question: 'Welcher Pathomechanismus führt bei der schweren akuten Lungenembolie primär zum kardiogenen/obstruktiven Kreislaufversagen?',
            options: [
                'Abrupter Nachlastanstieg des rechten Ventrikels mit Septumshift und linksventrikulärem Vorlastmangel',
                'Direkte Koronarembolie über das Foramen ovale als obligate Ursache des Linksherzversagens',
                'Neurogener Vagusreflex mit sofortiger Asystolie durch Dehnung der Pleura parietalis',
                'Massiver Flüssigkeitsverlust in das Interstitium durch histaminvermittelte Kapillarleckage'
            ],
            correct_index: 0,
            explanation: 'Die Verlegung der Pulmonalstrombahn erhöht abrupt die RV-Nachlast. Der rechte Ventrikel dilatiert, komprimiert über den Septumshift den linken Ventrikel und führt zum Vorlastmangel.'
        },
        {
            category: 'Pneumologie & Intensivmedizin',
            question: 'Welche Kombination bildet die klassische Kriterien-Gruppe des CURB-65-Scores bei ambulant erworbener Pneumonie?',
            options: [
                'Verwirrtheit, Harnstoff > 7 mmol/l, Atemfrequenz ≥ 30/min, RR < 90/60 mmHg, Alter ≥ 65 J.',
                'CRP > 100 mg/l, Urobilinogenurie, Ruhedyspnoe, Bradykardie < 50/min, Alter ≥ 65 J.',
                'Cyanose, Urinausscheidung < 20 ml/h, Rasselgeräusche basal, Bilirubin > 2 mg/dl, Alter ≥ 65 J.',
                'Chronische Bronchitis, Untergewicht, Röntgen-Infiltrat, Blutkultur positiv, Alter ≥ 65 J.'
            ],
            correct_index: 0,
            explanation: 'CURB-65 steht für: Confusion, Urea (> 7 mmol/l), Respiratory rate (≥ 30/min), Blood pressure (< 90/60 mmHg) und Alter ≥ 65 Jahre.'
        },
        {
            category: 'Hämatologie & Onkologie',
            question: 'Welche zytogenetische Translokation ist pathognomonisch für das klassische follikuläre Lymphom?',
            options: [
                'Translokation t(14;18) mit Überexpression des anti-apoptotischen BCL2-Proteins',
                'Translokation t(9;22) mit Bildung des konstitutiv aktiven BCR-ABL1-Fusionsgens',
                'Translokation t(15;17) mit Fusion des PML-RARA-Rezeptors und Differenzierungsblock',
                'Translokation t(8;14) mit Fusion des MYC-Protoonkogens an den IgH-Promotor'
            ],
            correct_index: 0,
            explanation: 'Beim follikulären Lymphom führt t(14;18) zur konstitutiven Überexpression von BCL2, was die Apoptose der Keimzentrums-B-Zellen verhindert.'
        },
        {
            category: 'Hämatologie & Onkologie',
            question: 'Welche Elektrolytstörung tritt beim akuten Tumorlysesyndrom (TLS) typischerweise NICHT auf?',
            options: [
                'Ausgeprägte Hyperkalzämie (stattdessen entsteht eine sekundäre Hypokalzämie)',
                'Schwere Hyperkaliämie durch massiven Austritt intrazellulärer Kaliumionen',
                'Ausgeprägte Hyperphosphatämie durch Freisetzung intrazellulärer Phosphate',
                'Massive Hyperurikämie durch den Abbau freigesetzter Nukleinsäuren (Purine)'
            ],
            correct_index: 0,
            explanation: 'Beim Tumorlysesyndrom fällt das hohe Phosphat mit Kalzium zu Kalziumphosphat aus, was zu einer sekundären HYPOkalzämie führt.'
        },
        {
            category: 'Hämatologie & Onkologie',
            question: 'Welcher Wirkmechanismus liegt dem Einsatz von Rasburicase beim Hochrisiko-Tumorlysesyndrom zugrunde?',
            options: [
                'Rekombinante Uratoxidase, die Harnsäure direkt in gut wasserlösliches Allantoin umwandelt',
                'Kompetitive Hemmung der Xanthinoxidase zur Blockade der Harnsäure-Neusynthese',
                'Steigerung der tubulären Harnsäuresekretion durch Alkalisierung des Primärharns',
                'Direkte Chelatbildung mit freiem Kalziumphosphat im renalen Sammelrohrsystem'
            ],
            correct_index: 0,
            explanation: 'Rasburicase baut als rekombinante Uratoxidase bereits vorhandene Harnsäure enzymatisch zu gut wasserlöslichem Allantoin ab.'
        },
        {
            category: 'Psychiatrie & Psychosomatik',
            question: 'Welche zusätzliche Symptom-Trias (Störung der Selbstorganisation, DSO) unterscheidet in der ICD-11 die komplexe PTBS (KPTBS) von der klassischen PTBS?',
            options: [
                'Affektregulationsstörung, chronisch negatives Selbstkonzept und Beziehungsstörungen',
                'Akute optische Halluzinationen, formale Denkstörungen und katatone Erstarrung',
                'Ausgeprägte manische Phasen, Ideenflucht und vermindertes Schlafbedürfnis',
                'Zwanghaftes Kontrollverhalten, isolierte Tierphobien und hypochondrische Ängste'
            ],
            correct_index: 0,
            explanation: 'Die KPTBS erfordert in der ICD-11 neben den 3 PTBS-Kernkriterien die 3 DSO-Cluster: Affektregulationsstörung, negatives Selbstkonzept und Beziehungsstörungen.'
        },
        {
            category: 'Psychiatrie & Psychosomatik',
            question: 'Warum sind Benzodiazepine in der Akutphase unmittelbar nach einem psychischen Trauma kontraindiziert?',
            options: [
                'Sie hemmen die erforderliche Furchtextinktion/Gedächtniskonsolidierung und fördern Chronifizierung',
                'Sie lösen über eine direkte Dopamin-Freisetzung im Striatum sofortige Psychosen aus',
                'Sie führen in Kombination mit körpereigenem Adrenalin zu maligner Hyperthermie',
                'Sie blockieren selektiv die Wirkung einer späteren SSRI-Therapie durch Enzyminduktion'
            ],
            correct_index: 0,
            explanation: 'Benzodiazepine unterdrücken die physiologische Traumaverarbeitung und Furchtextinktion und erhöhen das Risiko einer späteren PTBS.'
        },
        {
            category: 'Psychiatrie & Psychosomatik',
            question: 'Welche Therapieform gilt laut Leitlinien als Behandlung der 1. Wahl bei einer manifesten Posttraumatischen Belastungsstörung (PTBS)?',
            options: [
                'Traumafokussierte kognitive Verhaltenstherapie (TF-KVT) oder EMDR',
                'Hochdosierte Monotherapie mit Haloperidol über mindestens sechs Monate',
                'Unstrukturierte, rein stützende Gesprächstherapie unter strikter Traumavermeidung',
                'Langzeitgabe von Lorazepam kombiniert mit abendlichem Zolpidem'
            ],
            correct_index: 0,
            explanation: 'Traumafokussierte Psychotherapie (TF-KVT oder EMDR) hat die höchste Effektstärke und ist Goldstandard.'
        }
    ];

    const state = {
        myEmail: '',
        myUserId: null,
        isAuthenticated: false,
        matches: [],
        activeMatch: null,
        viewMode: 'lobby', // 'lobby' | 'match_overview' | 'category_select' | 'playing_round'
        selectedBotEmail: DEFAULT_BOT_EMAIL,
        inspectedRoundNum: null,
        searchQueryEmail: '',
        statusMessage: null,
        activeRoundNum: 1,
        activeQuestionIdx: 0,
        activeQuestions: [],
        roundAnswers: [],
        questionLocked: false,
        timerRafId: null,
        questionStartTime: 0,
        remainingMs: QUESTION_TIME_LIMIT_SEC * 1000,
        realtimeChannel: null,
        pollIntervalId: null,
        keyboardBound: false,
        soundEnabled: true,
        audioCtx: null,
        isSubmittingRound: false,
        isFullscreen: false,
        viewportBound: false,
        resizeObserver: null,
        viewVisibilityObserver: null,
        viewportRafId: null,
        avatarUrlByEmail: new Map(),
        avatarListenerBound: false
    };

    try {
        const storedSound = localStorage.getItem(SOUND_STORAGE_KEY);
        if (storedSound !== null) state.soundEnabled = storedSound === '1';
    } catch (_e) {}

    // ========================================================================
    // 0. QUIZ-DUELL SOUND-SYNTHESIZER & STYLESHEET-INJECTION
    // ========================================================================

    function playDuelSound(kind) {
        if (!state.soundEnabled) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (!state.audioCtx) state.audioCtx = new AudioCtx();
            const ctx = state.audioCtx;
            if (ctx.state === 'suspended') ctx.resume();

            const now = ctx.currentTime;
            const playTone = (freq, startOffset, duration, type = 'sine', gainPeak = 0.11) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, now + startOffset);
                gain.gain.setValueAtTime(0.0001, now + startOffset);
                gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + startOffset);
                osc.stop(now + startOffset + duration + 0.02);
            };

            if (kind === 'correct') {
                playTone(587.33, 0, 0.13, 'triangle', 0.12);     // D5
                playTone(880.0, 0.08, 0.24, 'triangle', 0.13);   // A5
            } else if (kind === 'wrong') {
                playTone(230, 0, 0.16, 'sawtooth', 0.08);
                playTone(175, 0.11, 0.24, 'sawtooth', 0.09);
            } else if (kind === 'pick') {
                playTone(523.25, 0, 0.09, 'sine', 0.09);         // C5
                playTone(659.25, 0.06, 0.12, 'sine', 0.09);      // E5
            } else if (kind === 'win') {
                playTone(523.25, 0, 0.12, 'triangle', 0.12);
                playTone(659.25, 0.1, 0.12, 'triangle', 0.12);
                playTone(783.99, 0.2, 0.15, 'triangle', 0.13);
                playTone(1046.5, 0.32, 0.32, 'triangle', 0.14);
            }
        } catch (_e) {}
    }

    function toggleSoundSetting() {
        state.soundEnabled = !state.soundEnabled;
        try {
            localStorage.setItem(SOUND_STORAGE_KEY, state.soundEnabled ? '1' : '0');
        } catch (_e) {}
        if (state.soundEnabled) playDuelSound('pick');

        const btn = document.getElementById('qd-sound-toggle-btn');
        if (btn) {
            btn.textContent = state.soundEnabled ? '🔊' : '🔇';
            btn.title = state.soundEnabled ? 'Ton ausschalten' : 'Ton einschalten';
        }
    }

    function injectQuizduellStyles() {
        if (document.getElementById('mc-klinikduell-qd-v42-styles')) return;
        ['mc-klinikduell-qd-v4-styles', 'mc-klinikduell-qd-v41-styles'].forEach(oldId => {
            const el = document.getElementById(oldId);
            if (el) el.remove();
        });

        const style = document.createElement('style');
        style.id = 'mc-klinikduell-qd-v42-styles';
        style.textContent = `
            /* ==================================================================
               KLINIK-DUELL V4.1 – ADAPTIVE QUIZ-DUELL ENGINE (PC / LAPTOP / TABLET / MOBILE)
               ================================================================== */
            #duel-view.qd-host-panel {
                padding: 0 !important;
                margin: 0 !important;
                background: transparent !important;
                border: none !important;
                box-shadow: none !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                width: 100% !important;
                max-width: 100% !important;
                min-width: 0 !important;
            }

            /* --- MEDCHECK SHELL-INTEGRATION AUF MOBILE & TABLET (<= 1024px) --- */
            @media screen and (max-width: 1024px) {
                body.mc-duel-active .bento-topbar,
                body:has(#duel-view:not(.hidden)) .bento-topbar {
                    flex-wrap: nowrap !important;
                    align-items: center !important;
                    justify-content: space-between !important;
                    min-height: calc(40px + env(safe-area-inset-top, 0px)) !important;
                    padding: max(4px, env(safe-area-inset-top, 0px)) 8px 4px 8px !important;
                    gap: 6px !important;
                }

                body.mc-duel-active .bento-topbar-left,
                body:has(#duel-view:not(.hidden)) .bento-topbar-left {
                    width: auto !important;
                    flex: 0 0 auto !important;
                }

                body.mc-duel-active .bento-global-search-pill,
                body:has(#duel-view:not(.hidden)) .bento-global-search-pill {
                    display: none !important;
                }

                body.mc-duel-active .bento-topbar .menu-toggle,
                body:has(#duel-view:not(.hidden)) .bento-topbar .menu-toggle {
                    width: 34px !important;
                    height: 34px !important;
                    min-width: 34px !important;
                    min-height: 34px !important;
                }

                body.mc-duel-active .bento-topbar .user-hud,
                body:has(#duel-view:not(.hidden)) .bento-topbar .user-hud {
                    width: auto !important;
                    flex: 0 1 auto !important;
                    justify-content: flex-end !important;
                    gap: 5px !important;
                    padding-bottom: 0 !important;
                }

                body.mc-duel-active .bento-icon-circle-btn,
                body:has(#duel-view:not(.hidden)) .bento-icon-circle-btn {
                    width: 30px !important;
                    height: 30px !important;
                }

                body.mc-duel-active .bento-topbar .hud-stat,
                body:has(#duel-view:not(.hidden)) .bento-topbar .hud-stat {
                    height: 28px !important;
                    padding: 0 7px !important;
                    font-size: 0.7rem !important;
                }

                body.mc-duel-active .main-wrapper,
                body:has(#duel-view:not(.hidden)) .main-wrapper {
                    overflow: hidden !important;
                    padding-top: 0 !important;
                    padding-bottom: env(safe-area-inset-bottom, 0px) !important;
                    padding-left: env(safe-area-inset-left, 0px) !important;
                    padding-right: env(safe-area-inset-right, 0px) !important;
                    display: flex !important;
                    flex-direction: column !important;
                    height: 100dvh !important;
                }

                body.mc-duel-active .bento-center-workspace .content-body,
                body:has(#duel-view:not(.hidden)) .bento-center-workspace .content-body,
                body.mc-duel-active .content-body,
                body:has(#duel-view:not(.hidden)) .content-body {
                    flex: 1 1 auto !important;
                    min-height: 0 !important;
                    display: flex !important;
                    flex-direction: column !important;
                    padding: 4px 6px calc(6px + env(safe-area-inset-bottom, 0px)) 6px !important;
                    gap: 0 !important;
                    overflow: hidden !important;
                }

                body.mc-duel-active .content-body > div,
                body:has(#duel-view:not(.hidden)) .content-body > div {
                    flex: 1 1 auto !important;
                    min-height: 0 !important;
                    display: flex !important;
                    flex-direction: column !important;
                    height: 100% !important;
                    gap: 0 !important;
                }

                #duel-view.qd-host-panel {
                    flex: 1 1 auto !important;
                    min-height: 0 !important;
                    height: 100% !important;
                    display: flex !important;
                    flex-direction: column !important;
                    overflow: hidden !important;
                }
            }

            /* --- HAUPT-STAGE (PASST SICH DYNAMISCH AN JEDEN VIEWPORT AN) --- */
            .qd-stage {
                --qd-stage-h: clamp(520px, calc(100dvh - 104px), 880px);
                --qd-wheel-size: clamp(210px, min(42vh, 66vw), 360px);
                position: relative;
                width: 100%;
                max-width: min(1080px, 100%);
                height: var(--qd-stage-h);
                max-height: var(--qd-stage-h);
                min-height: 0;
                margin: 0 auto;
                border-radius: 20px;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                color: #ffffff;
                background: radial-gradient(circle at 50% 34%, #2ca3e0 0%, #1978bb 52%, #0e5890 100%);
                border: 2px solid rgba(147, 217, 255, 0.32);
                box-shadow:
                    0 20px 50px rgba(4, 24, 48, 0.45),
                    inset 0 1px 0 rgba(255, 255, 255, 0.25);
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                isolation: isolate;
                box-sizing: border-box;
            }

            .qd-stage.is-fullscreen {
                position: fixed !important;
                inset: 0 !important;
                width: 100vw !important;
                max-width: 100vw !important;
                height: 100dvh !important;
                max-height: 100dvh !important;
                border-radius: 0 !important;
                border: none !important;
                z-index: 9500 !important;
                padding-top: env(safe-area-inset-top, 0px);
                padding-bottom: env(safe-area-inset-bottom, 0px);
                padding-left: env(safe-area-inset-left, 0px);
                padding-right: env(safe-area-inset-right, 0px);
            }

            /* Quizduell Sunburst-Strahlen im Hintergrund */
            .qd-stage::before {
                content: '';
                position: absolute;
                inset: -50%;
                z-index: 0;
                pointer-events: none;
                background: repeating-conic-gradient(
                    from 0deg at 50% 46%,
                    rgba(255, 255, 255, 0.055) 0deg 10deg,
                    transparent 10deg 20deg
                );
            }

            .qd-stage > * {
                position: relative;
                z-index: 1;
            }

            /* --- TOP NAVBAR (FIXIERT OBEN) --- */
            .qd-navbar {
                flex: 0 0 auto;
                display: grid;
                grid-template-columns: 44px 1fr auto;
                align-items: center;
                gap: 8px;
                padding: 10px 14px;
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(12, 74, 120, 0.24) 100%);
                border-bottom: 1px solid rgba(255, 255, 255, 0.18);
                box-shadow: 0 2px 10px rgba(6, 36, 64, 0.18);
            }

            .qd-nav-brand {
                text-align: center;
                font-size: clamp(1.12rem, 2.2vw, 1.5rem);
                font-weight: 900;
                letter-spacing: -0.02em;
                color: #ffffff;
                text-shadow: 0 2px 4px rgba(5, 36, 66, 0.38);
                user-select: none;
                line-height: 1.1;
            }

            .qd-nav-btn {
                width: 36px;
                height: 34px;
                border-radius: 10px;
                border: 1.5px solid rgba(255, 255, 255, 0.28);
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(14, 96, 150, 0.45) 100%);
                color: #ffffff;
                font-size: 0.95rem;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 3px 0 rgba(7, 45, 78, 0.42);
                transition: transform 0.12s ease, background 0.15s ease;
                touch-action: manipulation;
            }

            .qd-nav-btn:hover {
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.32) 0%, rgba(20, 114, 175, 0.55) 100%);
                transform: translateY(-1px);
            }

            .qd-nav-btn:active {
                transform: translateY(2px);
                box-shadow: 0 1px 0 rgba(7, 45, 78, 0.42);
            }

            .qd-nav-right-group {
                display: flex;
                align-items: center;
                gap: 6px;
                justify-content: flex-end;
            }

            /* Scrollbarer Innenbereich: nur wenn nötig (z. B. lange Lobby / Inspektor / Erklärung) */
            .qd-body {
                flex: 1 1 auto;
                min-height: 0;
                display: flex;
                flex-direction: column;
                padding: clamp(10px, 1.8vh, 18px) clamp(12px, 2vw, 22px) clamp(12px, 2vh, 20px);
                gap: clamp(10px, 1.6vh, 16px);
                overflow-y: auto;
                overflow-x: hidden;
                -webkit-overflow-scrolling: touch;
                overscroll-behavior-y: contain;
            }

            .qd-body::-webkit-scrollbar { width: 6px; }
            .qd-body::-webkit-scrollbar-track { background: rgba(6, 36, 62, 0.25); }
            .qd-body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.28); border-radius: 999px; }

            /* --- GLOSSY 3D BUTTONS --- */
            .qd-3d-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 7px;
                padding: 11px 20px;
                min-height: 42px;
                border-radius: 12px;
                border: 1.5px solid rgba(255, 255, 255, 0.35);
                font-family: inherit;
                font-size: 0.9rem;
                font-weight: 900;
                letter-spacing: 0.02em;
                color: #ffffff;
                text-shadow: 0 1.5px 2px rgba(0, 0, 0, 0.28);
                cursor: pointer;
                touch-action: manipulation;
                transition: transform 0.12s ease, filter 0.15s ease, box-shadow 0.12s ease;
                white-space: nowrap;
            }

            .qd-3d-btn:hover:not(:disabled) {
                filter: brightness(1.06);
                transform: translateY(-1px);
            }

            .qd-3d-btn:active:not(:disabled) {
                transform: translateY(3px);
            }

            .qd-3d-btn:disabled {
                opacity: 0.55;
                cursor: not-allowed;
            }

            .qd-3d-btn.is-blue {
                background: linear-gradient(180deg, #32a8ec 0%, #1483cf 100%);
                box-shadow: 0 4px 0 #0a5690, 0 8px 18px rgba(4, 34, 62, 0.35);
            }

            .qd-3d-btn.is-blue:active:not(:disabled) {
                box-shadow: 0 1px 0 #0a5690;
            }

            .qd-3d-btn.is-green {
                background: linear-gradient(180deg, #8ae031 0%, #61b916 100%);
                box-shadow: 0 4px 0 #3f7e0a, 0 8px 18px rgba(20, 62, 6, 0.32);
            }

            .qd-3d-btn.is-green:active:not(:disabled) {
                box-shadow: 0 1px 0 #3f7e0a;
            }

            .qd-3d-btn.is-glass {
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(12, 76, 124, 0.45) 100%);
                box-shadow: 0 4px 0 rgba(7, 45, 78, 0.48);
                font-size: 0.84rem;
                padding: 10px 15px;
            }

            .qd-3d-btn.is-lg {
                font-size: clamp(0.92rem, 1.8vw, 1.04rem);
                padding: 12px 26px;
                text-transform: uppercase;
            }

            /* --- ALERT BOX --- */
            .qd-alert {
                padding: 10px 14px;
                border-radius: 12px;
                font-size: 0.82rem;
                font-weight: 700;
                line-height: 1.45;
                background: rgba(185, 28, 28, 0.9);
                border: 1.5px solid rgba(254, 202, 202, 0.55);
                color: #ffffff;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
            }

            .qd-alert.info {
                background: rgba(10, 62, 102, 0.78);
                border-color: rgba(186, 230, 253, 0.45);
            }

            /* ==================================================================
               SCREEN 0: LOBBY (1-SPALTIG MOBIL, 2-SPALTIG AUF BREITEM PC/TABLET)
               ================================================================== */
            .qd-lobby-account-strip {
                flex: 0 0 auto;
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 6px 12px;
                padding: 8px 13px;
                border-radius: 12px;
                background: rgba(7, 50, 84, 0.45);
                border: 1px solid rgba(255, 255, 255, 0.18);
                font-size: 0.77rem;
            }

            .qd-lobby-pill-meta {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-weight: 700;
                color: #e0f2fe;
                min-width: 0;
                overflow-wrap: anywhere;
            }

            .qd-lobby-grid {
                display: flex;
                flex-direction: column;
                gap: 12px;
                flex: 1 1 auto;
                min-height: 0;
            }

            .qd-lobby-col-setup,
            .qd-lobby-col-matches {
                display: flex;
                flex-direction: column;
                gap: 12px;
                min-width: 0;
            }

            /* Auf breiten Desktops / iPad Landscape: elegantes 2-Spalten-Dashboard */
            .qd-stage.is-wide-desktop .qd-lobby-grid {
                display: grid;
                grid-template-columns: minmax(300px, 0.92fr) minmax(360px, 1.25fr);
                align-items: start;
                gap: 16px;
            }

            .qd-lobby-card {
                background: rgba(7, 48, 82, 0.42);
                border: 1.5px solid rgba(255, 255, 255, 0.18);
                border-radius: 15px;
                padding: 13px 15px;
                display: flex;
                flex-direction: column;
                gap: 11px;
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
            }

            .qd-section-title {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 0.74rem;
                font-weight: 900;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                color: #bae6fd;
            }

            .qd-challenge-form-row {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                align-items: stretch;
            }

            .qd-input-wrap {
                flex: 1 1 190px;
                min-width: 0;
                position: relative;
                display: flex;
                align-items: center;
            }

            .qd-input-icon {
                position: absolute;
                left: 11px;
                font-size: 0.92rem;
                pointer-events: none;
                z-index: 2;
            }

            .qd-input {
                width: 100%;
                padding: 10px 12px 10px 35px !important;
                border-radius: 11px !important;
                border: 2px solid rgba(255, 255, 255, 0.7) !important;
                background: #ffffff !important;
                color: #0f172a !important;
                font-size: 0.88rem !important;
                font-weight: 600 !important;
                font-family: inherit !important;
                outline: none !important;
                box-shadow: inset 0 2px 4px rgba(15, 23, 42, 0.08) !important;
            }

            .qd-input::placeholder { color: #64748b !important; }

            .qd-input:focus {
                border-color: #8ae031 !important;
                box-shadow: 0 0 0 3px rgba(138, 224, 49, 0.35) !important;
            }

            .qd-bot-row {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                align-items: stretch;
                padding-top: 10px;
                border-top: 1px dashed rgba(255, 255, 255, 0.18);
            }

            .qd-select {
                flex: 1 1 170px;
                min-width: 0;
                padding: 9px 11px !important;
                border-radius: 10px !important;
                border: 2px solid rgba(255, 255, 255, 0.65) !important;
                background: #ffffff !important;
                color: #0f172a !important;
                font-size: 0.84rem !important;
                font-weight: 700 !important;
                font-family: inherit !important;
                cursor: pointer;
            }

            .qd-recent-chips {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 6px;
            }

            .qd-quick-chip {
                padding: 5px 11px;
                border-radius: 999px;
                border: 1px solid rgba(255, 255, 255, 0.32);
                background: rgba(255, 255, 255, 0.14);
                color: #ffffff;
                font-size: 0.74rem;
                font-weight: 700;
                cursor: pointer;
                transition: background 0.14s ease, transform 0.14s ease;
            }

            .qd-quick-chip:hover {
                background: rgba(255, 255, 255, 0.28);
                transform: translateY(-1px);
            }

            /* Match-Liste */
            .qd-match-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .qd-match-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 12px;
                border-radius: 13px;
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(11, 70, 114, 0.52) 100%);
                border: 1.5px solid rgba(255, 255, 255, 0.22);
                cursor: pointer;
                transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
                box-shadow: 0 4px 12px rgba(5, 31, 56, 0.2);
            }

            .qd-match-row:hover {
                transform: translateY(-2px);
                border-color: rgba(255, 255, 255, 0.55);
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(14, 84, 136, 0.6) 100%);
            }

            .qd-match-row.is-my-turn {
                border-left: 5px solid #8ae031;
            }

            .qd-match-row-left {
                display: flex;
                align-items: center;
                gap: 10px;
                min-width: 0;
                flex: 1;
            }

            .qd-mini-avatar,
            .qd-avatar-sm,
            .qd-avatar-wheel,
            .qd-avatar-lg {
                position: relative;
                border-radius: 50%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                flex-shrink: 0;
                user-select: none;
            }

            .qd-mini-avatar {
                width: 40px;
                height: 40px;
                font-size: 1.3rem;
                border: 2.5px solid rgba(255, 255, 255, 0.88);
                box-shadow: 0 3px 8px rgba(0, 0, 0, 0.28);
            }

            .qd-avatar-sm {
                width: 28px;
                height: 28px;
                font-size: 0.92rem;
                border: 2px solid rgba(255, 255, 255, 0.88);
                box-shadow: 0 2px 6px rgba(0, 0, 0, 0.28);
            }

            .qd-avatar-wheel {
                width: clamp(38px, 6vh, 48px);
                height: clamp(38px, 6vh, 48px);
                font-size: clamp(1.2rem, 2.4vh, 1.5rem);
                border: 2.5px solid rgba(255, 255, 255, 0.9);
                box-shadow: 0 5px 14px rgba(4, 30, 56, 0.36);
            }

            .qd-avatar-fallback {
                position: relative;
                z-index: 1;
                line-height: 1;
            }

            .qd-avatar-photo {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
                border-radius: 50%;
                display: block;
                z-index: 2;
            }

            .qd-avatar-editable {
                cursor: pointer;
                transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
            }

            .qd-avatar-editable:hover,
            .qd-avatar-editable:focus-visible {
                transform: scale(1.06);
                border-color: #bef264;
                box-shadow: 0 0 0 3px rgba(190, 242, 100, 0.42), 0 8px 18px rgba(4, 30, 56, 0.45);
                outline: none;
            }

            .qd-avatar-cam-overlay {
                position: absolute;
                inset: 0;
                z-index: 3;
                background: rgba(5, 30, 54, 0.62);
                color: #ffffff;
                font-size: 0.64rem;
                font-weight: 800;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                opacity: 0;
                transition: opacity 0.15s ease;
                pointer-events: none;
            }

            .qd-avatar-editable:hover .qd-avatar-cam-overlay,
            .qd-avatar-editable:focus-visible .qd-avatar-cam-overlay {
                opacity: 1;
            }

            .qd-wheel-opp-row {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                margin: 2px 0;
            }

            .qd-match-info {
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 2px;
            }

            .qd-match-opp-name {
                font-size: 0.92rem;
                font-weight: 800;
                color: #ffffff;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .qd-match-subline {
                font-size: 0.72rem;
                font-weight: 700;
                color: #bae6fd;
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
            }

            .qd-match-subline.is-turn { color: #bef264; }

            .qd-match-row-right {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-shrink: 0;
            }

            .qd-score-chip {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.98rem;
                font-weight: 900;
                padding: 4px 10px;
                border-radius: 9px;
                background: rgba(5, 36, 64, 0.56);
                border: 1px solid rgba(255, 255, 255, 0.22);
                color: #ffffff;
                white-space: nowrap;
            }

            .qd-status-pill {
                font-size: 0.66rem;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.04em;
                padding: 4px 9px;
                border-radius: 999px;
                white-space: nowrap;
            }

            .qd-status-pill.play { background: #76ca23; color: #ffffff; box-shadow: 0 2px 0 #4a8c0e; }
            .qd-status-pill.wait { background: rgba(15, 23, 42, 0.42); color: #cbd5e1; }
            .qd-status-pill.won  { background: #76ca23; color: #ffffff; }
            .qd-status-pill.lost { background: #e53935; color: #ffffff; }
            .qd-status-pill.draw { background: #f59e0b; color: #ffffff; }

            .qd-trash-btn {
                width: 30px;
                height: 30px;
                border-radius: 8px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: rgba(7, 42, 72, 0.4);
                color: rgba(255, 255, 255, 0.78);
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.82rem;
                transition: background 0.14s ease, color 0.14s ease;
            }

            .qd-trash-btn:hover {
                background: rgba(229, 57, 53, 0.85);
                color: #ffffff;
                border-color: rgba(254, 202, 202, 0.65);
            }

            .qd-empty-box {
                text-align: center;
                padding: 20px 14px;
                border-radius: 12px;
                border: 1.5px dashed rgba(255, 255, 255, 0.28);
                background: rgba(6, 44, 76, 0.28);
                color: #e0f2fe;
                font-size: 0.84rem;
                line-height: 1.5;
            }

            /* ==================================================================
               SCREEN 3: MATCH OVERVIEW / SCOREBOARD
               ================================================================== */
            .qd-overview-inner {
                width: 100%;
                max-width: 740px;
                margin: 0 auto;
                flex: 1 1 auto;
                display: flex;
                flex-direction: column;
                gap: clamp(8px, 1.5vh, 14px);
            }

            .qd-hero-score {
                flex: 0 0 auto;
                display: grid;
                grid-template-columns: 1fr auto 1fr;
                align-items: center;
                gap: 10px;
                padding: 4px 4px 2px 4px;
                text-align: center;
            }

            .qd-hero-player {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                min-width: 0;
            }

            .qd-avatar-lg {
                width: clamp(50px, 8.5vh, 68px);
                height: clamp(50px, 8.5vh, 68px);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: clamp(1.55rem, 3.2vh, 2.15rem);
                border: 3px solid rgba(255, 255, 255, 0.92);
                box-shadow: 0 8px 18px rgba(4, 30, 56, 0.42), inset 0 2px 4px rgba(255, 255, 255, 0.35);
            }

            .qd-hero-name {
                font-size: clamp(0.84rem, 1.6vw, 0.96rem);
                font-weight: 800;
                color: #ffffff;
                text-shadow: 0 1px 3px rgba(0, 0, 0, 0.32);
                max-width: 100%;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .qd-hero-time {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.68rem;
                color: #bae6fd;
                opacity: 0.9;
            }

            .qd-score-big {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                font-size: clamp(2rem, 5vh, 3.2rem);
                font-weight: 900;
                line-height: 1;
                color: #ffffff;
                text-shadow: 0 4px 10px rgba(4, 28, 52, 0.42);
                font-variant-numeric: tabular-nums;
            }

            .qd-score-dash {
                opacity: 0.85;
                font-weight: 700;
            }

            .qd-result-banner {
                text-align: center;
                padding: 7px 14px;
                border-radius: 12px;
                font-size: 0.84rem;
                font-weight: 800;
                background: rgba(7, 46, 80, 0.5);
                border: 1px solid rgba(255, 255, 255, 0.24);
                color: #ffffff;
            }

            .qd-result-banner.is-won {
                background: rgba(101, 185, 22, 0.32);
                border-color: rgba(190, 242, 100, 0.65);
                color: #ecfccb;
            }

            /* 5-Runden-Matrix */
            .qd-rounds-board {
                display: flex;
                flex-direction: column;
                border-top: 1px solid rgba(255, 255, 255, 0.16);
                border-bottom: 1px solid rgba(255, 255, 255, 0.16);
                background: rgba(6, 44, 74, 0.24);
                border-radius: 14px;
                overflow: hidden;
            }

            .qd-round-row {
                display: grid;
                grid-template-columns: 1fr minmax(112px, 1.08fr) 1fr;
                align-items: center;
                gap: 8px;
                padding: clamp(7px, 1.35vh, 12px) 12px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.14);
                transition: background 0.15s ease;
            }

            .qd-round-row:last-child { border-bottom: none; }
            .qd-round-row.is-clickable { cursor: pointer; }
            .qd-round-row.is-clickable:hover { background: rgba(255, 255, 255, 0.09); }
            .qd-round-row.is-active-round {
                background: rgba(255, 255, 255, 0.12);
                box-shadow: inset 3px 0 0 #8ae031;
            }

            .qd-tiles-group {
                display: flex;
                align-items: center;
                gap: 5px;
            }

            .qd-tiles-group.is-left { justify-content: flex-end; }
            .qd-tiles-group.is-right { justify-content: flex-start; }

            .qd-tile {
                width: clamp(26px, 4.8vw, 40px);
                height: clamp(20px, 3vh, 26px);
                border-radius: 6px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.74rem;
                font-weight: 900;
                position: relative;
                box-sizing: border-box;
                transition: transform 0.16s ease;
            }

            .qd-tile.is-empty {
                background: rgba(5, 38, 66, 0.48);
                border: 1px solid rgba(255, 255, 255, 0.18);
                box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.28);
            }

            .qd-tile.is-hit {
                background: linear-gradient(180deg, #91e539 0%, #68c118 100%);
                border: 1px solid rgba(220, 252, 175, 0.75);
                box-shadow: 0 3px 0 #42830a, inset 0 1px 0 rgba(255, 255, 255, 0.5);
                color: #ffffff;
            }

            .qd-tile.is-miss {
                background: linear-gradient(180deg, #f3534d 0%, #d42b26 100%);
                border: 1px solid rgba(254, 202, 202, 0.65);
                box-shadow: 0 3px 0 #8f1613, inset 0 1px 0 rgba(255, 255, 255, 0.35);
                color: #ffffff;
            }

            .qd-tile.is-masked {
                background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
                border: 1px solid rgba(254, 243, 199, 0.75);
                box-shadow: 0 3px 0 #92400e;
                color: #ffffff;
            }

            .qd-tile.is-current {
                background: rgba(255, 255, 255, 0.26);
                border: 2px solid #ffffff;
                box-shadow: 0 0 12px rgba(255, 255, 255, 0.45);
            }

            .qd-round-center {
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                gap: 1px;
                min-width: 0;
            }

            .qd-round-num {
                font-size: 0.68rem;
                font-weight: 900;
                letter-spacing: 0.06em;
                text-transform: uppercase;
                color: #ffffff;
            }

            .qd-round-cat {
                font-size: 0.72rem;
                font-weight: 600;
                color: #e0f2fe;
                line-height: 1.18;
                word-break: break-word;
            }

            .qd-round-inspect-tag {
                font-size: 0.62rem;
                color: #bae6fd;
                opacity: 0.85;
            }

            /* Aufklappbarer Runden-Inspektor */
            .qd-inspector-drawer {
                background: rgba(6, 36, 62, 0.76);
                padding: 12px 14px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.16);
                display: flex;
                flex-direction: column;
                gap: 9px;
                animation: qdFadeSlide 0.2s ease-out both;
            }

            .qd-inspector-card {
                background: #f3f6f9;
                color: #0f172a;
                border-radius: 12px;
                padding: 11px 13px;
                box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
                display: flex;
                flex-direction: column;
                gap: 6px;
            }

            .qd-inspector-q {
                font-size: 0.84rem;
                font-weight: 800;
                color: #0f172a;
                line-height: 1.4;
            }

            .qd-inspector-correct {
                font-size: 0.78rem;
                font-weight: 800;
                color: #15803d;
            }

            .qd-inspector-compare {
                display: flex;
                flex-wrap: wrap;
                gap: 8px 12px;
                font-size: 0.75rem;
                color: #334155;
            }

            .qd-inspector-expl {
                font-size: 0.77rem;
                line-height: 1.48;
                color: #475569;
                padding-top: 6px;
                border-top: 1px dashed #cbd5e1;
            }

            .qd-depot-mini-btn {
                padding: 4px 9px;
                border-radius: 8px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #0369a1;
                font-size: 0.72rem;
                font-weight: 800;
                cursor: pointer;
                flex-shrink: 0;
            }

            .qd-depot-mini-btn:hover:not(:disabled) {
                background: #e0f2fe;
                border-color: #0284c7;
            }

            .qd-depot-mini-btn:disabled {
                opacity: 0.6;
                cursor: default;
            }

            .qd-bottom-dock {
                flex: 0 0 auto;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-wrap: wrap;
                gap: 10px;
                margin-top: auto;
                padding-top: 4px;
            }

            .qd-waiting-pill {
                text-align: center;
                padding: 10px 16px;
                border-radius: 12px;
                background: rgba(6, 42, 72, 0.55);
                border: 1px solid rgba(255, 255, 255, 0.22);
                font-size: 0.82rem;
                line-height: 1.42;
                color: #e0f2fe;
            }

            /* ==================================================================
               SCREEN 2: KATEGORIE-TORTENRAD (PASST IN JEDEN SCREEN)
               ================================================================== */
            .qd-wheel-screen {
                flex: 1 1 auto;
                min-height: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                gap: clamp(6px, 1.4vh, 12px);
                padding: 4px 6px;
            }

            .qd-wheel-header {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
            }

            .qd-wheel-kicker {
                font-size: clamp(0.92rem, 1.8vw, 1.08rem);
                font-weight: 700;
                color: #e0f2fe;
                text-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
            }

            .qd-wheel-opponent {
                font-size: clamp(1.3rem, 3.2vw, 1.95rem);
                font-weight: 900;
                color: #ffffff;
                line-height: 1.12;
                text-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
            }

            .qd-wheel-subpill {
                font-size: 0.72rem;
                font-weight: 800;
                letter-spacing: 0.05em;
                text-transform: uppercase;
                padding: 4px 12px;
                border-radius: 999px;
                background: rgba(5, 38, 66, 0.45);
                border: 1px solid rgba(255, 255, 255, 0.22);
                color: #bae6fd;
            }

            .qd-wheel-bezel {
                width: var(--qd-wheel-size);
                height: var(--qd-wheel-size);
                max-width: 100%;
                border-radius: 50%;
                padding: clamp(8px, 1.8%, 12px);
                background: radial-gradient(circle at 50% 50%, #093b63 0%, #0c4d7e 72%, #196da8 100%);
                box-shadow:
                    inset 0 8px 18px rgba(3, 22, 40, 0.65),
                    0 2px 0 rgba(255, 255, 255, 0.24),
                    0 14px 32px rgba(4, 24, 48, 0.35);
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                animation: qdWheelPop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) both;
            }

            .qd-wheel-svg {
                width: 100%;
                height: 100%;
                overflow: visible;
                filter: drop-shadow(0 8px 16px rgba(3, 22, 40, 0.45));
            }

            .qd-wheel-slice {
                cursor: pointer;
                transform-origin: 180px 180px;
                transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.16s ease;
                touch-action: manipulation;
            }

            .qd-wheel-slice:hover,
            .qd-wheel-slice:focus-visible {
                transform: scale(1.035);
                filter: brightness(1.1);
                outline: none;
            }

            .qd-wheel-slice:active { transform: scale(0.98); }

            .qd-wheel-label {
                fill: #ffffff;
                font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
                font-weight: 800;
                font-size: 14.5px;
                text-anchor: middle;
                pointer-events: none;
                filter: drop-shadow(0 1.5px 2px rgba(0, 0, 0, 0.42));
            }

            /* ==================================================================
               SCREEN 1: FRAGE-ARENA (VOLL ANGEPASST AUF HOCH-, QUER- & DESKTOP-FORMAT)
               ================================================================== */
            .qd-arena-top {
                flex: 0 0 auto;
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: nowrap;
                gap: 10px;
                padding: 10px 16px 6px 16px;
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, transparent 100%);
                border-bottom: 1px solid rgba(255, 255, 255, 0.12);
            }

            .qd-arena-top-right {
                display: flex;
                align-items: center;
                gap: 8px;
                min-width: 0;
            }

            .qd-arena-round-label {
                font-size: clamp(0.78rem, 1.6vw, 0.94rem);
                font-weight: 800;
                color: #ffffff;
                text-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .qd-arena-layout {
                width: 100%;
                max-width: 820px;
                margin: 0 auto;
                flex: 1 1 auto;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: clamp(9px, 1.6vh, 14px);
            }

            .qd-arena-primary {
                flex: 1 1 auto;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: clamp(9px, 1.5vh, 14px);
            }

            .qd-question-card {
                position: relative;
                flex: 1 1 auto;
                background: linear-gradient(180deg, #f8fafc 0%, #eaeff4 100%);
                color: #1e293b;
                border-radius: 14px;
                padding: clamp(36px, 5.2vh, 48px) clamp(14px, 2.5vw, 26px) clamp(16px, 2.8vh, 26px);
                min-height: clamp(112px, 22vh, 210px);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                overflow: hidden;
                box-shadow:
                    0 5px 0 rgba(7, 46, 80, 0.34),
                    0 12px 26px rgba(4, 24, 48, 0.25);
            }

            .qd-question-watermark {
                position: absolute;
                right: 12px;
                bottom: 8px;
                font-size: clamp(1.5rem, 3vw, 2.3rem);
                font-weight: 900;
                letter-spacing: -0.03em;
                color: rgba(15, 23, 42, 0.045);
                transform: rotate(-8deg);
                pointer-events: none;
                user-select: none;
            }

            .qd-cat-ribbon {
                position: absolute;
                top: 0;
                left: 50%;
                transform: translateX(-50%);
                padding: 5px 20px 6px 20px;
                border-radius: 0 0 12px 12px;
                font-size: clamp(0.72rem, 1.3vw, 0.82rem);
                font-weight: 800;
                color: #ffffff;
                letter-spacing: 0.01em;
                box-shadow: 0 3px 8px rgba(0, 0, 0, 0.18);
                max-width: 88%;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .qd-question-stem {
                position: relative;
                z-index: 2;
                font-size: clamp(0.9rem, 1.9vw, 1.16rem);
                font-weight: 700;
                line-height: 1.46;
                color: #1e293b;
                max-width: 60ch;
                overflow-wrap: anywhere;
            }

            .qd-answers-grid {
                flex: 0 0 auto;
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: clamp(8px, 1.3vh, 11px);
            }

            .qd-answer-btn {
                position: relative;
                min-height: clamp(62px, 10.5vh, 92px);
                padding: 12px 14px 12px 34px;
                border-radius: 11px;
                border: 1.5px solid rgba(255, 255, 255, 0.12);
                background: linear-gradient(180deg, #434950 0%, #31363b 100%);
                color: #ffffff;
                font-family: inherit;
                font-size: clamp(0.8rem, 1.45vw, 0.9rem);
                font-weight: 700;
                line-height: 1.35;
                text-align: center;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                touch-action: manipulation;
                box-shadow: 0 4px 0 #1c2024, 0 6px 14px rgba(4, 24, 48, 0.28);
                transition: transform 0.12s ease, background 0.16s ease, box-shadow 0.12s ease, opacity 0.2s ease;
                overflow-wrap: anywhere;
                word-break: break-word;
            }

            .qd-answer-btn:hover:not(:disabled) {
                background: linear-gradient(180deg, #525962 0%, #3b4148 100%);
                transform: translateY(-2px);
            }

            .qd-answer-btn:active:not(:disabled) {
                transform: translateY(2px);
                box-shadow: 0 1px 0 #1c2024;
            }

            .qd-answer-btn:disabled { cursor: default; }

            .qd-answer-key {
                position: absolute;
                top: 7px;
                left: 8px;
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.66rem;
                font-weight: 800;
                color: rgba(255, 255, 255, 0.58);
                background: rgba(0, 0, 0, 0.26);
                padding: 1px 6px;
                border-radius: 5px;
            }

            .qd-answer-btn.is-correct {
                background: linear-gradient(180deg, #8de335 0%, #65be16 100%) !important;
                border-color: #d9f99d !important;
                box-shadow: 0 4px 0 #3f7e0a, 0 0 22px rgba(134, 224, 49, 0.45) !important;
                color: #ffffff !important;
                animation: qdPopHit 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
            }

            .qd-answer-btn.is-wrong {
                background: linear-gradient(180deg, #f3534d 0%, #d42b26 100%) !important;
                border-color: #fecaca !important;
                box-shadow: 0 4px 0 #8f1613 !important;
                color: #ffffff !important;
                animation: qdShakeMiss 0.35s ease-out;
            }

            .qd-answer-btn.is-dimmed { opacity: 0.52; }

            .qd-timer-wrap {
                flex: 0 0 auto;
                display: flex;
                align-items: center;
                gap: 10px;
            }

            .qd-timer-track {
                flex: 1;
                height: clamp(18px, 2.8vh, 24px);
                border-radius: 9px;
                background: rgba(5, 34, 58, 0.62);
                border: 2px solid rgba(255, 255, 255, 0.26);
                box-shadow: inset 0 3px 6px rgba(0, 0, 0, 0.4);
                overflow: hidden;
                position: relative;
            }

            .qd-timer-fill {
                height: 100%;
                width: 100%;
                border-radius: 6px;
                background: linear-gradient(180deg, #95ea3d 0%, #65bd16 100%);
                box-shadow: inset 0 2px 2px rgba(255, 255, 255, 0.45);
                transition: background 0.2s ease;
            }

            .qd-timer-track.is-critical {
                border-color: #fca5a5;
                animation: qdTimerPulse 0.55s ease-in-out infinite alternate;
            }

            .qd-timer-seconds {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.86rem;
                font-weight: 900;
                min-width: 48px;
                text-align: right;
                color: #ffffff;
                text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
            }

            .qd-feedback-card {
                flex: 0 0 auto;
                background: #f8fafc;
                color: #0f172a;
                border-radius: 13px;
                padding: 13px 15px;
                box-shadow: 0 8px 22px rgba(4, 24, 48, 0.32);
                animation: qdFadeSlide 0.22s ease-out both;
            }

            .qd-feedback-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
                margin-bottom: 6px;
            }

            .qd-feedback-title { font-size: 0.92rem; font-weight: 900; }
            .qd-feedback-title.is-correct { color: #15803d; }
            .qd-feedback-title.is-wrong   { color: #b91c1c; }

            .qd-feedback-expl {
                font-size: 0.83rem;
                line-height: 1.5;
                color: #334155;
                margin-bottom: 10px;
            }

            /* ==================================================================
               ADAPTIVE GERÄTE-MODI (GESETZT DURCH VIEWPORT-ENGINE & MEDIA QUERIES)
               ================================================================== */

            /* 1. Kompakte Höhe (z. B. 13"-Laptop 1280x720 / iPad Landscape) */
            .qd-stage.is-compact-height .qd-navbar { padding: 7px 12px; }
            .qd-stage.is-compact-height .qd-body { padding: 9px 14px 11px; gap: 9px; }
            .qd-stage.is-compact-height .qd-avatar-lg { width: 46px; height: 46px; font-size: 1.45rem; }
            .qd-stage.is-compact-height .qd-score-big { font-size: 2.1rem; }
            .qd-stage.is-compact-height .qd-round-row { padding: 6px 10px; }
            .qd-stage.is-compact-height .qd-tile { height: 20px; }
            .qd-stage.is-compact-height .qd-question-card { min-height: 104px; padding: 34px 16px 14px; }
            .qd-stage.is-compact-height .qd-answer-btn { min-height: 58px; padding: 9px 12px 9px 30px; }

            /* 2. Smartphone Querformat (< 500px Höhe, breit): 2-Spalten-Split ohne Scrollen! */
            .qd-stage.is-phone-landscape .qd-navbar { padding: 5px 10px; }
            .qd-stage.is-phone-landscape .qd-nav-btn { width: 32px; height: 30px; font-size: 0.85rem; }
            .qd-stage.is-phone-landscape .qd-body { padding: 7px 10px 8px; gap: 8px; }

            .qd-stage.is-phone-landscape .qd-wheel-screen {
                flex-direction: row;
                justify-content: space-evenly;
                text-align: left;
                gap: 16px;
            }
            .qd-stage.is-phone-landscape .qd-wheel-header {
                align-items: flex-start;
                max-width: 44%;
            }

            .qd-stage.is-phone-landscape .qd-arena-primary {
                display: grid;
                grid-template-columns: 1fr 1.15fr;
                gap: 10px;
                align-items: stretch;
            }
            .qd-stage.is-phone-landscape .qd-question-card {
                min-height: 0;
                height: 100%;
                padding: 32px 12px 12px;
            }
            .qd-stage.is-phone-landscape .qd-answers-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 7px;
            }
            .qd-stage.is-phone-landscape .qd-answer-btn {
                min-height: 54px;
                padding: 8px 8px 8px 26px;
                font-size: 0.76rem;
                line-height: 1.25;
            }
            .qd-stage.is-phone-landscape .qd-arena-top { padding: 6px 12px 4px; }

            /* 3. Schmale Smartphones Hochformat (<= 560px) */
            @media screen and (max-width: 560px) {
                .qd-stage:not(.is-fullscreen) {
                    border-radius: 14px;
                    border-width: 1.5px;
                }
                .qd-input,
                .qd-select {
                    font-size: 16px !important; /* Verhindert iOS Safari Auto-Zoom */
                }
                .qd-challenge-form-row .qd-3d-btn,
                .qd-bot-row .qd-3d-btn {
                    width: 100%;
                }
                .qd-stage:not(.is-phone-landscape) .qd-answers-grid {
                    grid-template-columns: 1fr;
                    gap: 8px;
                }
                .qd-stage:not(.is-phone-landscape) .qd-answer-btn {
                    min-height: 54px;
                    padding: 10px 12px 10px 32px;
                    text-align: left;
                    justify-content: flex-start;
                    font-size: 0.84rem;
                }
                .qd-round-row {
                    grid-template-columns: auto 1fr auto;
                    gap: 6px;
                    padding: 8px 8px;
                }
                .qd-tiles-group { gap: 4px; }
                .qd-tile { width: 24px; height: 20px; border-radius: 5px; }
                .qd-match-row {
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .qd-match-row-right {
                    width: 100%;
                    justify-content: space-between;
                    padding-top: 6px;
                    border-top: 1px solid rgba(255, 255, 255, 0.12);
                }
            }

            /* 4. Tablet & Mobile <= 1024px: Stage füllt 100% der freien Flex-Höhe */
            @media screen and (max-width: 1024px) {
                .qd-stage:not(.is-fullscreen) {
                    max-width: 100%;
                    height: 100%;
                    max-height: 100%;
                    flex: 1 1 auto;
                }
            }

            /* Keyframes */
            @keyframes qdFadeSlide {
                from { opacity: 0; transform: translateY(8px); }
                to   { opacity: 1; transform: translateY(0); }
            }
            @keyframes qdWheelPop {
                from { opacity: 0; transform: scale(0.86) rotate(-14deg); }
                to   { opacity: 1; transform: scale(1) rotate(0deg); }
            }
            @keyframes qdPopHit {
                0%   { transform: scale(1); }
                45%  { transform: scale(1.035); }
                100% { transform: scale(1); }
            }
            @keyframes qdShakeMiss {
                0%, 100% { transform: translateX(0); }
                20% { transform: translateX(-6px); }
                40% { transform: translateX(6px); }
                60% { transform: translateX(-4px); }
                80% { transform: translateX(4px); }
            }
            @keyframes qdTimerPulse {
                from { box-shadow: inset 0 3px 6px rgba(0,0,0,0.4), 0 0 0 rgba(239,68,68,0.3); }
                to   { box-shadow: inset 0 3px 6px rgba(0,0,0,0.4), 0 0 16px rgba(239,68,68,0.85); }
            }
        `;
        document.head.appendChild(style);
    }

    // ========================================================================
    // 0b. ADAPTIVE MULTI-DEVICE VIEWPORT ENGINE (PC, LAPTOP, TABLET, SMARTPHONE)
    // ========================================================================

    function syncBodyDuelActiveClass() {
        const visible = isDuelViewVisible();
        document.body.classList.toggle('mc-duel-active', Boolean(visible));
        if (!visible) {
            if (state.isFullscreen) {
                state.isFullscreen = false;
                document.querySelector('#duel-view .qd-stage')?.classList.remove('is-fullscreen');
            }
            stopQuestionTimer();
        }
    }

    function syncDuelViewportMetrics() {
        syncBodyDuelActiveClass();
        const viewEl = document.getElementById('duel-view');
        const stage = viewEl ? viewEl.querySelector('.qd-stage') : null;
        if (!viewEl || !stage || !isDuelViewVisible()) return;

        const vv = window.visualViewport;
        const vpW = vv ? vv.width : window.innerWidth;
        const vpH = vv ? vv.height : window.innerHeight;
        const isDesktop = vpW > 1024;

        let availW;
        let availH;

        if (state.isFullscreen) {
            availW = vpW;
            availH = vpH;
        } else if (isDesktop) {
            const rect = viewEl.getBoundingClientRect();
            const topOffset = Math.max(60, rect.top || 80);
            availH = Math.max(460, Math.floor(vpH - topOffset - 18));
            availW = Math.max(320, Math.floor(viewEl.clientWidth || (vpW - 300)));
            stage.style.setProperty('--qd-stage-h', `${availH}px`);
        } else {
            // Auf Tablet & Mobile übernimmt flex: 1 + height: 100% die volle Bildschirmhöhe
            stage.style.removeProperty('--qd-stage-h');
            const stageRect = stage.getBoundingClientRect();
            availW = Math.max(280, Math.floor(stageRect.width || vpW - 12));
            availH = Math.max(320, Math.floor(stageRect.height || (vpH - 56)));
        }

        // Layout-Klassen nach echter Stage-Größe setzen (funktioniert auch bei geöffneten/geschlossenen Sidebars!)
        const isPhoneLandscape = availH < 500 && availW > availH;
        const isCompactHeight = !isPhoneLandscape && availH < 660;
        const isWideDesktop = availW >= 820 && availH >= 520;

        stage.classList.toggle('is-fullscreen', state.isFullscreen);
        stage.classList.toggle('is-phone-landscape', isPhoneLandscape);
        stage.classList.toggle('is-compact-height', isCompactHeight);
        stage.classList.toggle('is-wide-desktop', isWideDesktop);

        // Exakte Größe des SVG-Kategorierads berechnen, damit es niemals überläuft
        let wheelMax;
        if (isPhoneLandscape) {
            wheelMax = Math.min(availH - 72, availW * 0.46, 300);
        } else {
            const reservedHeaderH = isCompactHeight ? 155 : 195;
            wheelMax = Math.min(availW - 44, availH - reservedHeaderH, 380);
        }
        const wheelPx = Math.max(176, Math.floor(wheelMax));
        stage.style.setProperty('--qd-wheel-size', `${wheelPx}px`);
    }

    function scheduleDuelViewportSync() {
        if (state.viewportRafId) cancelAnimationFrame(state.viewportRafId);
        state.viewportRafId = requestAnimationFrame(() => {
            state.viewportRafId = null;
            syncDuelViewportMetrics();
        });
    }

    function toggleDuelFullscreen() {
        state.isFullscreen = !state.isFullscreen;
        playDuelSound('pick');
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(6);

        const btn = document.getElementById('qd-fullscreen-toggle-btn');
        if (btn) {
            btn.textContent = state.isFullscreen ? '⤡' : '⛶';
            btn.title = state.isFullscreen ? 'Vollbild verlassen (ESC)' : 'Vollbildmodus';
        }
        syncDuelViewportMetrics();
        requestAnimationFrame(syncDuelViewportMetrics);
    }

    function bindViewportObservers() {
        if (state.viewportBound) return;
        state.viewportBound = true;

        window.addEventListener('resize', scheduleDuelViewportSync, { passive: true });
        window.addEventListener('orientationchange', () => {
            setTimeout(scheduleDuelViewportSync, 80);
        }, { passive: true });

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', scheduleDuelViewportSync, { passive: true });
        }

        const viewEl = document.getElementById('duel-view');
        if (viewEl && typeof ResizeObserver !== 'undefined' && !state.resizeObserver) {
            state.resizeObserver = new ResizeObserver(scheduleDuelViewportSync);
            state.resizeObserver.observe(viewEl);
        }

        if (viewEl && typeof MutationObserver !== 'undefined' && !state.viewVisibilityObserver) {
            state.viewVisibilityObserver = new MutationObserver(() => {
                syncBodyDuelActiveClass();
                if (isDuelViewVisible()) {
                    scheduleDuelViewportSync();
                }
            });
            state.viewVisibilityObserver.observe(viewEl, {
                attributes: true,
                attributeFilter: ['class', 'style']
            });
        }
    }

    // ========================================================================
    // 1. INITIALISIERUNG, AUTH, KEYBOARD-SHORTCUTS & POLLING
    // ========================================================================

    function getSupabase() {
        return window.supabaseClient || window.supabase || window.sb || (window.Auth && window.Auth.supabase) || null;
    }

    function isBotEmail(email) {
        const clean = String(email || '').toLowerCase().trim();
        return Boolean(BOT_PROFILES[clean]);
    }

    async function resolveCurrentUserEmail() {
        const sb = getSupabase();
        if (sb && sb.auth) {
            try {
                const { data } = await sb.auth.getSession();
                const user = data?.session?.user || window.currentSessionUser;
                if (user && user.email) {
                    state.myEmail = user.email.toLowerCase().trim();
                    state.myUserId = user.id;
                    state.isAuthenticated = true;
                    return state.myEmail;
                }
            } catch (_e) {}
        }

        if (window.currentSessionUser && window.currentSessionUser.email) {
            state.myEmail = window.currentSessionUser.email.toLowerCase().trim();
            state.myUserId = window.currentSessionUser.id || null;
            state.isAuthenticated = true;
            return state.myEmail;
        }

        const domEmail = document.getElementById('auth-user-email')?.textContent?.trim();
        if (domEmail && domEmail.includes('@')) {
            state.myEmail = domEmail.toLowerCase().trim();
            state.isAuthenticated = true;
            return state.myEmail;
        }

        state.isAuthenticated = false;
        state.myUserId = null;
        state.myEmail = localStorage.getItem('medcheck_guest_duel_email') || 'gast-arzt@medcheck.ch';
        return state.myEmail;
    }

    function ensureDomStructure() {
        injectQuizduellStyles();
        let viewSection = document.getElementById('duel-view');
        if (!viewSection) {
            const mainEl = document.querySelector('.content-body > div') || document.querySelector('main') || document.body;
            viewSection = document.createElement('section');
            viewSection.id = 'duel-view';
            viewSection.className = 'panel view-section hidden qd-host-panel';
            viewSection.style.display = 'none';
            mainEl.appendChild(viewSection);
        } else {
            viewSection.classList.add('qd-host-panel');
        }
        return viewSection;
    }

    function setupKeyboardShortcuts() {
        if (state.keyboardBound) return;
        state.keyboardBound = true;

        window.addEventListener('keydown', (e) => {
            if (!isDuelViewVisible()) return;
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

            if (e.code === 'Escape' && state.isFullscreen) {
                e.preventDefault();
                toggleDuelFullscreen();
                return;
            }

            if (state.viewMode === 'playing_round') {
                if (!state.questionLocked) {
                    const keyMap = {
                        'Digit1': 0, 'Numpad1': 0, 'KeyA': 0,
                        'Digit2': 1, 'Numpad2': 1, 'KeyB': 1,
                        'Digit3': 2, 'Numpad3': 2, 'KeyC': 2,
                        'Digit4': 3, 'Numpad4': 3, 'KeyD': 3
                    };
                    if (keyMap[e.code] !== undefined) {
                        e.preventDefault();
                        handleAnswerSubmission(keyMap[e.code], false);
                    }
                } else if (e.code === 'Space' || e.code === 'Enter') {
                    const nextBtn = document.getElementById('duel-next-q-btn');
                    if (nextBtn && !nextBtn.disabled) {
                        e.preventDefault();
                        advanceToNextQuestionOrFinishRound();
                    }
                }
            }
        });
    }

    async function init() {
        ensureDomStructure();
        bindViewportObservers();
        setupKeyboardShortcuts();
        await resolveCurrentUserEmail();
        await loadMatches();
        subscribeRealtimeUpdates();
        startBackgroundPolling();
        updateSidebarBadge();

        if (!state.avatarListenerBound) {
            state.avatarListenerBound = true;
            window.addEventListener('medcheck:avatarUpdated', (e) => {
                const detail = e?.detail || {};
                const myMail = (state.myEmail || '').toLowerCase().trim();
                if (myMail) {
                    if (isSafeAvatarSrc(detail.avatarUrl)) {
                        state.avatarUrlByEmail.set(myMail, detail.avatarUrl.trim());
                    } else {
                        state.avatarUrlByEmail.delete(myMail);
                    }
                }
                if (isDuelViewVisible() && state.viewMode !== 'playing_round') {
                    render();
                }
            });
        }

        const sb = getSupabase();
        if (sb && sb.auth) {
            sb.auth.onAuthStateChange(async () => {
                await resolveCurrentUserEmail();
                await loadMatches();
                if (isDuelViewVisible() && state.viewMode !== 'playing_round') {
                    render();
                }
            });
        }
    }

    async function openView() {
        stopQuestionTimer();
        ensureDomStructure();
        bindViewportObservers();
        syncBodyDuelActiveClass();
        await resolveCurrentUserEmail();
        await loadMatches();
        state.viewMode = 'lobby';
        state.inspectedRoundNum = null;
        render();
    }

    function startBackgroundPolling() {
        if (state.pollIntervalId) clearInterval(state.pollIntervalId);
        state.pollIntervalId = setInterval(async () => {
            if (!isDuelViewVisible() || state.viewMode === 'playing_round' || state.viewMode === 'category_select') {
                return;
            }
            const prevUpdated = state.activeMatch?.updated_at;
            const prevCount = state.matches.length;
            await loadMatches();

            const newUpdated = state.activeMatch?.updated_at;
            if (prevUpdated !== newUpdated || state.matches.length !== prevCount) {
                render();
            }
        }, 5000);
    }

    // ========================================================================
    // 2. ERWEITERTER FRAGEN-POOL (BUILT-IN + FÄLLE + PHARMAKOLOGIE-KOMPASS)
    // ========================================================================

    function cleanMedicalExplanation(rawExplanation) {
        if (!rawExplanation) return 'Klinische Kernfakten aus dem MedCheck-Fragenpool.';
        return String(rawExplanation)
            .replace(/\\n/g, '\n')
            .replace(/^Zeichenvergleich:\s*[\s\S]*?\(Maximale Varianz:[^)]+\)\s*/i, '')
            .trim();
    }

    function buildQuestionBankByCategory() {
        const bank = {};

        const addQ = (catRaw, qObj) => {
            const cat = cleanCategoryName(catRaw);
            if (!bank[cat]) bank[cat] = [];
            if (!Array.isArray(qObj.options) || qObj.options.length < 2) return;
            if (bank[cat].some(existing => existing.question === qObj.question)) return;

            let opts = [...qObj.options];
            let corrIdx = Number(qObj.correct_index) || 0;
            if (opts.length > 4) {
                const correctText = opts[corrIdx];
                const distractors = shuffleArray(opts.filter((_, idx) => idx !== corrIdx)).slice(0, 3);
                opts = shuffleArray([correctText, ...distractors]);
                corrIdx = opts.indexOf(correctText);
            }

            bank[cat].push({
                category: cat,
                question: qObj.question,
                options: opts,
                correct_index: corrIdx,
                explanation: cleanMedicalExplanation(qObj.explanation),
                target_disease: qObj.target_disease || cat
            });
        };

        BUILTIN_DUEL_QUESTIONS.forEach(q => addQ(q.category, q));

        const registeredCases = typeof window.getRegisteredCases === 'function'
            ? window.getRegisteredCases({ ignoreSpecialtyFilter: true })
            : [];
        registeredCases.forEach(c => {
            const rawCat = c.folder_name || c.metadata?.medical_field || 'Allgemeinmedizin';
            const quizzes = c.extra_tasks?.master_quiz || [];
            quizzes.forEach(q => addQ(rawCat, {
                ...q,
                target_disease: q.target_disease || c.metadata?.primary_disease || rawCat
            }));
        });

        try {
            const pharmaSets = JSON.parse(localStorage.getItem('medcheck_pharma_sets') || '[]');
            if (Array.isArray(pharmaSets)) {
                pharmaSets.forEach(set => {
                    if (set.game_type === 'drag_matrix' || !Array.isArray(set.questions)) return;
                    const cat = set.folder_name || set.medical_field || 'Klinische Pharmakologie';
                    set.questions.forEach(pq => {
                        if (!pq.directions) return;
                        const dirList = ['up', 'right', 'down', 'left']
                            .map(k => pq.directions[k])
                            .filter(Boolean);
                        if (dirList.length < 4) return;
                        const corrIdx = dirList.findIndex(d => d.is_correct);
                        if (corrIdx === -1) return;

                        addQ(cat, {
                            question: `${pq.patient_context ? pq.patient_context + ' — ' : ''}${pq.prompt || 'Welcher Wirkstoff ist hier indiziert?'}`,
                            options: dirList.map(d => `${d.drug}${d.class ? ' (' + d.class + ')' : ''}`),
                            correct_index: corrIdx,
                            explanation: `${dirList[corrIdx].feedback || ''} ${pq.pearl ? '💡 Pearl: ' + pq.pearl : ''}`.trim()
                        });
                    });
                });
            }
        } catch (_e) {}

        return bank;
    }

    function cleanCategoryName(raw) {
        if (!raw) return 'Allgemeinmedizin';
        let str = String(raw).trim();
        if (str.includes('_')) {
            str = str.split('_').slice(1).join('_').trim() || str;
        }
        return str.length > 36 ? str.slice(0, 34) + '…' : str;
    }

    // 3 Kategorien wie im klassischen Quizduell-Tortenrad (bestehende 4er-Matches bleiben voll kompatibel)
    function getRandomCategoryChoices(excludeCategories = []) {
        const bank = buildQuestionBankByCategory();
        let validCats = Object.keys(bank).filter(c => bank[c].length >= 3 && !excludeCategories.includes(c));
        if (validCats.length < 3) {
            validCats = Object.keys(bank);
        }
        return shuffleArray(validCats).slice(0, 3);
    }

    function pickThreeQuestionsForCategory(categoryName) {
        const bank = buildQuestionBankByCategory();
        let pool = bank[categoryName] || [];
        if (pool.length < 3) {
            const allQs = Object.values(bank).flat();
            pool = [...pool, ...allQs];
        }
        return shuffleArray(pool).slice(0, QUESTIONS_PER_ROUND).map(q => {
            const correctOptionText = q.options[q.correct_index];
            const shuffledOptions = shuffleArray([...q.options]);
            return {
                category: categoryName,
                target_disease: q.target_disease || categoryName,
                question: q.question,
                options: shuffledOptions,
                correct_index: shuffledOptions.indexOf(correctOptionText),
                explanation: q.explanation
            };
        });
    }

    // ========================================================================
    // 3. ROBUSTE CLOUD-PERSISTENZ & DETERMINISTISCHER STATE-RECONCILER
    // ========================================================================

    function getLocalMatches() {
        try {
            return JSON.parse(localStorage.getItem('medcheck_duel_matches_v1') || '[]');
        } catch (_e) {
            return [];
        }
    }

    function saveLocalMatches(list) {
        try {
            localStorage.setItem('medcheck_duel_matches_v1', JSON.stringify(list));
        } catch (_e) {}
    }

    function getHiddenMatchIds() {
        try {
            return new Set(JSON.parse(localStorage.getItem('medcheck_duel_hidden_ids_v1') || '[]'));
        } catch (_e) {
            return new Set();
        }
    }

    function markMatchHiddenLocally(matchId) {
        const set = getHiddenMatchIds();
        set.add(matchId);
        try {
            localStorage.setItem('medcheck_duel_hidden_ids_v1', JSON.stringify(Array.from(set)));
        } catch (_e) {}
    }

    async function loadMatches() {
        await resolveCurrentUserEmail();
        const localList = getLocalMatches();
        const hiddenIds = getHiddenMatchIds();
        const mapById = new Map();

        localList.forEach(m => {
            if (!m || hiddenIds.has(m.id)) return;
            const p1 = (m.player1_email || '').toLowerCase();
            const p2 = (m.player2_email || '').toLowerCase();
            if (p1 === state.myEmail || p2 === state.myEmail) {
                mapById.set(m.id, m);
            }
        });

        const sb = getSupabase();
        if (sb && state.isAuthenticated) {
            try {
                const cleanMail = state.myEmail.replace(/,/g, '');
                const { data, error } = await sb
                    .from('duel_matches')
                    .select('*')
                    .or(`player1_email.ilike.${cleanMail},player2_email.ilike.${cleanMail}`)
                    .order('updated_at', { ascending: false });

                if (!error && Array.isArray(data)) {
                    data.forEach(row => {
                        if (hiddenIds.has(row.id)) return;
                        const cloudMatch = normalizeMatchRow(row);
                        mapById.set(cloudMatch.id, cloudMatch);
                    });
                    saveLocalMatches(Array.from(mapById.values()));
                } else if (error) {
                    console.warn('[Duel] Fehler beim Abrufen aus Supabase:', error.message);
                }
            } catch (err) {
                console.warn('[Duel] Supabase-Abfrage im Offline-Fallback:', err);
            }
        }

        state.matches = Array.from(mapById.values()).sort(
            (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );

        if (state.activeMatch) {
            const refreshed = state.matches.find(m => m.id === state.activeMatch.id);
            if (refreshed) state.activeMatch = refreshed;
        }

        await prefetchMatchAvatars(state.matches);
        updateSidebarBadge();
    }

    function normalizeMatchRow(row) {
        const ms = typeof row.match_state === 'string' ? JSON.parse(row.match_state) : (row.match_state || {});
        const p2Mail = (row.player2_email || '').toLowerCase().trim();
        return {
            id: row.id,
            player1_id: row.player1_id || null,
            player1_email: (row.player1_email || '').toLowerCase().trim(),
            player2_email: p2Mail,
            status: row.status || 'active',
            current_round: Number(row.current_round) || 1,
            turn_email: (row.turn_email || '').toLowerCase().trim(),
            p1_score: Number(row.p1_score) || 0,
            p2_score: Number(row.p2_score) || 0,
            winner_email: row.winner_email || null,
            is_local_only: isBotEmail(p2Mail),
            match_state: ms,
            created_at: row.created_at || new Date().toISOString(),
            updated_at: row.updated_at || new Date().toISOString()
        };
    }

    function reconcileMatchProgress(match) {
        recalculateTotalScores(match);

        for (let r = 1; r <= TOTAL_ROUNDS; r++) {
            const rData = match.match_state.rounds[r];
            if (!rData) continue;

            const p1Done = Array.isArray(rData.p1_answers) && rData.p1_answers.length >= QUESTIONS_PER_ROUND;
            const p2Done = Array.isArray(rData.p2_answers) && rData.p2_answers.length >= QUESTIONS_PER_ROUND;

            if (!p1Done || !p2Done) {
                match.status = 'active';
                match.current_round = r;
                match.winner_email = null;

                const chooserRole = getCategoryChooserRole(r);
                if (!rData.chosen_category) {
                    match.turn_email = chooserRole === 'p1' ? match.player1_email : match.player2_email;
                    if (!Array.isArray(rData.category_options) || rData.category_options.length === 0) {
                        const usedCats = Object.values(match.match_state.rounds)
                            .map(x => x.chosen_category)
                            .filter(Boolean);
                        rData.category_options = getRandomCategoryChoices(usedCats);
                    }
                } else if (!p1Done && !p2Done) {
                    match.turn_email = chooserRole === 'p1' ? match.player1_email : match.player2_email;
                } else if (!p1Done) {
                    match.turn_email = match.player1_email;
                } else {
                    match.turn_email = match.player2_email;
                }
                return;
            }
        }

        match.status = 'finished';
        match.current_round = TOTAL_ROUNDS;
        match.turn_email = '';

        if (match.p1_score > match.p2_score) {
            match.winner_email = match.player1_email;
        } else if (match.p2_score > match.p1_score) {
            match.winner_email = match.player2_email;
        } else {
            match.winner_email = 'draw';
        }
    }

    async function insertNewMatchToDb(matchObj) {
        const local = getLocalMatches().filter(m => m.id !== matchObj.id);
        local.unshift(matchObj);
        saveLocalMatches(local);

        const sb = getSupabase();
        if (sb && !matchObj.is_local_only) {
            if (!state.isAuthenticated) {
                setStatusMessage('error', 'Hinweis: Du bist aktuell nicht in der Cloud angemeldet (Einstellungen). Das Duell wurde nur lokal gespeichert.');
                return;
            }
            try {
                const { data, error } = await sb
                    .from('duel_matches')
                    .insert([{
                        id: matchObj.id,
                        player1_id: state.myUserId,
                        player1_email: matchObj.player1_email,
                        player2_email: matchObj.player2_email,
                        status: matchObj.status,
                        current_round: matchObj.current_round,
                        turn_email: matchObj.turn_email,
                        p1_score: matchObj.p1_score,
                        p2_score: matchObj.p2_score,
                        winner_email: matchObj.winner_email,
                        match_state: matchObj.match_state,
                        updated_at: matchObj.updated_at
                    }])
                    .select();

                if (error) {
                    console.error('[Duel] Supabase INSERT Fehler:', error);
                    setStatusMessage('error', `Cloud-Speicherfehler: ${error.message}. Bitte prüfe die SQL-Policy in Supabase.`);
                } else if (data && data[0]) {
                    matchObj = normalizeMatchRow(data[0]);
                }
            } catch (err) {
                console.error('[Duel] Netzwerkfehler beim Erstellen:', err);
            }
        }

        await loadMatches();
    }

    async function updateExistingMatchInDb(matchObj) {
        matchObj.updated_at = new Date().toISOString();

        const sb = getSupabase();
        if (sb && !matchObj.is_local_only) {
            if (!state.isAuthenticated) {
                setStatusMessage('error', 'Du bist nicht angemeldet! Bitte logge dich unter „Einstellungen“ ein, damit dein Gegner deinen Spielstand erhält.');
                return;
            }

            try {
                const { data: latestRows } = await sb
                    .from('duel_matches')
                    .select('*')
                    .eq('id', matchObj.id)
                    .maybeSingle();

                if (latestRows && latestRows.match_state) {
                    const cloudState = typeof latestRows.match_state === 'string'
                        ? JSON.parse(latestRows.match_state)
                        : latestRows.match_state;

                    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
                        const localRound = matchObj.match_state.rounds[r] || {};
                        const cloudRound = cloudState.rounds?.[r] || {};

                        matchObj.match_state.rounds[r] = {
                            ...cloudRound,
                            ...localRound,
                            chosen_category: localRound.chosen_category || cloudRound.chosen_category || null,
                            questions: (localRound.questions && localRound.questions.length > 0)
                                ? localRound.questions
                                : (cloudRound.questions || []),
                            p1_answers: localRound.p1_answers || cloudRound.p1_answers || null,
                            p2_answers: localRound.p2_answers || cloudRound.p2_answers || null
                        };
                    }
                    if (!matchObj.match_state.p1_avatar_url && isCloudAvatarUrl(cloudState.p1_avatar_url)) {
                        matchObj.match_state.p1_avatar_url = cloudState.p1_avatar_url;
                    }
                    if (!matchObj.match_state.p2_avatar_url && isCloudAvatarUrl(cloudState.p2_avatar_url)) {
                        matchObj.match_state.p2_avatar_url = cloudState.p2_avatar_url;
                    }
                }

                syncOwnAvatarIntoMatchState(matchObj);
                reconcileMatchProgress(matchObj);

                const { data: updatedRows, error: updateErr } = await sb
                    .from('duel_matches')
                    .update({
                        status: matchObj.status,
                        current_round: matchObj.current_round,
                        turn_email: matchObj.turn_email,
                        p1_score: matchObj.p1_score,
                        p2_score: matchObj.p2_score,
                        winner_email: matchObj.winner_email,
                        match_state: matchObj.match_state,
                        updated_at: matchObj.updated_at
                    })
                    .eq('id', matchObj.id)
                    .select();

                if (updateErr) {
                    console.error('[Duel] Supabase UPDATE Fehler:', updateErr);
                    setStatusMessage('error', `Spielstand konnte nicht übertragen werden: ${updateErr.message}`);
                } else if (updatedRows && updatedRows[0]) {
                    state.activeMatch = normalizeMatchRow(updatedRows[0]);
                }
            } catch (err) {
                console.error('[Duel] Fehler beim Cloud-Update:', err);
            }
        } else {
            syncOwnAvatarIntoMatchState(matchObj);
            reconcileMatchProgress(matchObj);
        }

        const local = getLocalMatches().filter(m => m.id !== matchObj.id);
        local.unshift(matchObj);
        saveLocalMatches(local);

        await loadMatches();
    }

    async function deleteMatchById(matchId) {
        if (!matchId) return;
        const target = state.matches.find(m => m.id === matchId);
        const oppName = target
            ? formatPlayerDisplayName(getMyRole(target) === 'p1' ? target.player2_email : target.player1_email)
            : matchId;

        if (!window.confirm(`Möchtest du das Duell gegen „${oppName}“ wirklich aus deiner Liste entfernen?`)) {
            return;
        }

        markMatchHiddenLocally(matchId);
        const filtered = getLocalMatches().filter(m => m.id !== matchId);
        saveLocalMatches(filtered);

        const sb = getSupabase();
        if (sb && state.isAuthenticated && target && !target.is_local_only) {
            try {
                await sb.from('duel_matches').delete().eq('id', matchId);
            } catch (_e) {}
        }

        if (state.activeMatch && state.activeMatch.id === matchId) {
            state.activeMatch = null;
            state.viewMode = 'lobby';
        }

        await loadMatches();
        render();
    }

    function subscribeRealtimeUpdates() {
        const sb = getSupabase();
        if (!sb || typeof sb.channel !== 'function' || state.realtimeChannel) return;

        try {
            state.realtimeChannel = sb
                .channel('duel_matches_realtime')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'duel_matches' }, async () => {
                    await loadMatches();
                    if (isDuelViewVisible() && state.viewMode !== 'playing_round' && state.viewMode !== 'category_select') {
                        render();
                    }
                })
                .subscribe();
        } catch (_e) {}
    }

    function isDuelViewVisible() {
        const el = document.getElementById('duel-view');
        return el && !el.classList.contains('hidden') && el.style.display !== 'none';
    }

    function updateSidebarBadge() {
        const badge = document.getElementById('nav-duel-badge');
        if (!badge) return;
        const myTurnCount = state.matches.filter(
            m => m.status === 'active' && m.turn_email.toLowerCase() === state.myEmail.toLowerCase()
        ).length;

        if (myTurnCount > 0) {
            badge.style.display = 'inline-flex';
            badge.textContent = String(myTurnCount);
        } else {
            badge.style.display = 'none';
        }
    }

    // ========================================================================
    // 4. SPIELFLUSS-LOGIK (5 RUNDEN, KATEGORIEWAHL, ZUGWECHSEL & 3 BOT-STUFEN)
    // ========================================================================

    function getCategoryChooserRole(roundNum) {
        return (roundNum % 2 === 1) ? 'p1' : 'p2';
    }

    function getMyRole(match) {
        return match.player1_email.toLowerCase().trim() === state.myEmail.toLowerCase().trim() ? 'p1' : 'p2';
    }

    async function createNewDuel(opponentEmailRaw) {
        await resolveCurrentUserEmail();
        const opponentEmail = String(opponentEmailRaw || '').trim().toLowerCase();

        if (!opponentEmail || !opponentEmail.includes('@')) {
            setStatusMessage('error', 'Bitte gib eine gültige E-Mail-Adresse deines Freundes ein (z. B. clara@stud.unibas.ch).');
            return;
        }

        if (!isBotEmail(opponentEmail) && !state.isAuthenticated) {
            setStatusMessage('error', 'Für ein Online-Duell mit Freunden musst du unter „Einstellungen“ mit deiner E-Mail angemeldet sein!');
            return;
        }

        if (opponentEmail === state.myEmail.toLowerCase()) {
            setStatusMessage('error', 'Du kannst dich nicht selbst herausfordern. Nutze eine andere E-Mail oder spiele gegen einen Klinik-Bot!');
            return;
        }

        const matchId = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'duel_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

        const roundsObj = {};
        for (let r = 1; r <= TOTAL_ROUNDS; r++) {
            roundsObj[r] = {
                round_number: r,
                chooser_role: getCategoryChooserRole(r),
                category_options: r === 1 ? getRandomCategoryChoices() : [],
                chosen_category: null,
                questions: [],
                p1_answers: null,
                p2_answers: null
            };
        }

        const newMatch = {
            id: matchId,
            player1_id: state.myUserId,
            player1_email: state.myEmail.toLowerCase().trim(),
            player2_email: opponentEmail,
            status: 'active',
            current_round: 1,
            turn_email: state.myEmail.toLowerCase().trim(),
            p1_score: 0,
            p2_score: 0,
            winner_email: null,
            is_local_only: isBotEmail(opponentEmail),
            match_state: {
                rounds: roundsObj,
                p1_total_time_sec: 0,
                p2_total_time_sec: 0,
                p1_avatar_url: getOwnCloudAvatarUrl() || null,
                p2_avatar_url: getKnownCloudAvatarUrl(opponentEmail) || null
            },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        playDuelSound('pick');
        await insertNewMatchToDb(newMatch);
        state.activeMatch = newMatch;
        state.searchQueryEmail = '';
        state.statusMessage = null;
        state.inspectedRoundNum = null;
        state.viewMode = 'match_overview';
        render();
    }

    async function startTurnAction() {
        await loadMatches();
        const match = state.activeMatch;
        if (!match || match.status !== 'active') return;

        const rNum = match.current_round;
        const roundData = match.match_state.rounds[rNum];
        if (!roundData) return;

        state.activeRoundNum = rNum;
        playDuelSound('pick');

        if (!roundData.chosen_category || !Array.isArray(roundData.questions) || roundData.questions.length === 0) {
            if (!Array.isArray(roundData.category_options) || roundData.category_options.length === 0) {
                const usedCats = Object.values(match.match_state.rounds)
                    .map(r => r.chosen_category)
                    .filter(Boolean);
                roundData.category_options = getRandomCategoryChoices(usedCats);
            }
            state.viewMode = 'category_select';
            render();
        } else {
            beginThreeQuestionSequence(roundData.questions);
        }
    }

    async function selectCategoryForRound(chosenCat) {
        const match = state.activeMatch;
        if (!match) return;

        playDuelSound('pick');
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);

        const rNum = match.current_round;
        const roundData = match.match_state.rounds[rNum];
        roundData.chosen_category = chosenCat;
        roundData.questions = pickThreeQuestionsForCategory(chosenCat);

        await updateExistingMatchInDb(match);
        beginThreeQuestionSequence(roundData.questions);
    }

    function beginThreeQuestionSequence(questionsArray) {
        state.activeQuestions = questionsArray;
        state.activeQuestionIdx = 0;
        state.roundAnswers = [];
        state.questionLocked = false;
        state.isSubmittingRound = false;
        state.viewMode = 'playing_round';
        render();
        startQuestionTimer();
    }

    // ========================================================================
    // 5. DER 20-SEKUNDEN QUIZ-DUELL BOTTOM-TIMER (60FPS + VIEW-GUARD)
    // ========================================================================

    function startQuestionTimer() {
        stopQuestionTimer();
        state.questionStartTime = performance.now();
        state.remainingMs = QUESTION_TIME_LIMIT_SEC * 1000;

        function tick(now) {
            if (!isDuelViewVisible() || state.viewMode !== 'playing_round') {
                stopQuestionTimer();
                return;
            }

            const elapsed = now - state.questionStartTime;
            const remaining = Math.max(0, QUESTION_TIME_LIMIT_SEC * 1000 - elapsed);
            state.remainingMs = remaining;

            updateTimerBannerDOM(remaining);

            if (remaining <= 0) {
                state.timerRafId = null;
                handleAnswerSubmission(-1, true);
                return;
            }
            state.timerRafId = requestAnimationFrame(tick);
        }

        state.timerRafId = requestAnimationFrame(tick);
    }

    function stopQuestionTimer() {
        if (state.timerRafId) {
            cancelAnimationFrame(state.timerRafId);
            state.timerRafId = null;
        }
    }

    function updateTimerBannerDOM(remainingMs) {
        const fillEl = document.getElementById('duel-timer-bar-fill');
        const textEl = document.getElementById('duel-timer-seconds-text');
        const trackEl = document.getElementById('qd-timer-track');
        if (!fillEl || !textEl) return;

        const pct = (remainingMs / (QUESTION_TIME_LIMIT_SEC * 1000)) * 100;
        const secFloat = (remainingMs / 1000).toFixed(1);

        fillEl.style.width = `${pct.toFixed(2)}%`;
        textEl.textContent = `${secFloat}s`;

        if (remainingMs <= 4000) {
            fillEl.style.background = 'linear-gradient(180deg, #f87171 0%, #dc2626 100%)';
            trackEl?.classList.add('is-critical');
        } else if (remainingMs <= 8000) {
            fillEl.style.background = 'linear-gradient(180deg, #fcd34d 0%, #f59e0b 100%)';
            trackEl?.classList.remove('is-critical');
        } else {
            fillEl.style.background = 'linear-gradient(180deg, #95ea3d 0%, #65bd16 100%)';
            trackEl?.classList.remove('is-critical');
        }
    }

    function updateLiveProgressTilesDOM() {
        const wrap = document.getElementById('qd-live-progress-tiles');
        if (!wrap) return;
        wrap.innerHTML = renderLiveArenaTilesHTML();
    }

    function handleAnswerSubmission(selectedIdx, isTimeout = false) {
        if (state.questionLocked) return;
        state.questionLocked = true;
        stopQuestionTimer();

        const currentQ = state.activeQuestions[state.activeQuestionIdx];
        const isCorrect = !isTimeout && selectedIdx === Number(currentQ.correct_index);
        const timeSpentSec = Number(((QUESTION_TIME_LIMIT_SEC * 1000 - state.remainingMs) / 1000).toFixed(1));

        playDuelSound(isCorrect ? 'correct' : 'wrong');
        if (typeof window.triggerHaptic === 'function') {
            window.triggerHaptic(isCorrect ? 10 : [20, 40, 20]);
        }

        state.roundAnswers.push({
            selectedIdx,
            isCorrect,
            isTimeout,
            timeSec: timeSpentSec
        });

        updateLiveProgressTilesDOM();

        const conceptName = currentQ.target_disease || currentQ.category || 'Klinik-Duell';
        if (window.SpacedRepetitionEngine) {
            if (isCorrect && timeSpentSec <= 12 && typeof window.SpacedRepetitionEngine.logConceptSuccess === 'function') {
                window.SpacedRepetitionEngine.logConceptSuccess(null, conceptName);
            } else if (!isCorrect && typeof window.SpacedRepetitionEngine.logConceptStruggle === 'function') {
                window.SpacedRepetitionEngine.logConceptStruggle(null, conceptName, isTimeout ? 'duel_timeout' : 'duel_miss');
            }
        }

        const optionBtns = document.querySelectorAll('.qd-answer-btn');
        optionBtns.forEach((btn, idx) => {
            btn.disabled = true;
            if (idx === Number(currentQ.correct_index)) {
                btn.classList.add('is-correct');
            } else if (idx === selectedIdx && !isCorrect) {
                btn.classList.add('is-wrong');
            } else {
                btn.classList.add('is-dimmed');
            }
        });

        const fbBox = document.getElementById('duel-instant-feedback');
        if (fbBox) {
            const titleClass = isCorrect ? 'is-correct' : 'is-wrong';
            const statusText = isTimeout
                ? '⏰ Zeit abgelaufen (20.0s)'
                : (isCorrect
                    ? `✅ Richtig! +1 Punkt (${timeSpentSec}s)`
                    : '❌ Leider falsch!');

            const isLastInRound = state.activeQuestionIdx >= QUESTIONS_PER_ROUND - 1;
            const nextBtnLabel = isLastInRound
                ? '🏁 RUNDE ABSCHLIESSEN ➔'
                : `WEITER (FRAGE ${state.activeQuestionIdx + 2}/3) ➔`;

            fbBox.style.display = 'block';
            fbBox.innerHTML = `
                <div class="qd-feedback-head">
                    <div class="qd-feedback-title ${titleClass}">${statusText}</div>
                    <button type="button" class="qd-depot-mini-btn" id="duel-save-depot-live-btn">
                        📌 Ins Lern-Depot
                    </button>
                </div>
                <div class="qd-feedback-expl">${escapeHtml(cleanMedicalExplanation(currentQ.explanation))}</div>
                <button type="button" class="qd-3d-btn is-blue" id="duel-next-q-btn" style="width:100%;">
                    ${nextBtnLabel}
                </button>
            `;

            document.getElementById('duel-save-depot-live-btn')?.addEventListener('click', (e) => {
                saveQuestionToDepot(currentQ, e.currentTarget);
            });

            document.getElementById('duel-next-q-btn')?.addEventListener('click', () => {
                advanceToNextQuestionOrFinishRound();
            });

            requestAnimationFrame(() => {
                fbBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        }
    }

    async function saveQuestionToDepot(qObj, btnEl) {
        if (!qObj || typeof window.createDepotEntry !== 'function') return;
        const correctOpt = qObj.options?.[qObj.correct_index] || '';
        const cleanExpl = cleanMedicalExplanation(qObj.explanation).slice(0, 340);

        await window.createDepotEntry({
            case_id: 'duel_arena',
            case_title: `Klinik-Duell: ${qObj.category || 'Allgemein'}`,
            category: qObj.category || 'Klinik-Duell',
            cue_context: qObj.target_disease || 'Prüfungsfrage',
            highlighted_text: `Frage: ${qObj.question} — ✓ ${correctOpt} (${cleanExpl})`
        });

        if (btnEl) {
            btnEl.textContent = '✓ Im Depot gespeichert';
            btnEl.disabled = true;
        }
    }

    async function advanceToNextQuestionOrFinishRound() {
        if (state.isSubmittingRound) return;

        if (state.activeQuestionIdx < QUESTIONS_PER_ROUND - 1) {
            state.activeQuestionIdx += 1;
            state.questionLocked = false;
            render();
            startQuestionTimer();
            return;
        }

        state.isSubmittingRound = true;
        const nextBtn = document.getElementById('duel-next-q-btn');
        if (nextBtn) {
            nextBtn.disabled = true;
            nextBtn.textContent = '☁️ Übertrage Spielstand...';
        }

        try {
            const match = state.activeMatch;
            const myRole = getMyRole(match);
            const rNum = state.activeRoundNum;
            const roundData = match.match_state.rounds[rNum];
            const prevStatus = match.status;

            if (myRole === 'p1') {
                roundData.p1_answers = state.roundAnswers;
            } else {
                roundData.p2_answers = state.roundAnswers;
            }

            reconcileMatchProgress(match);

            if (isBotEmail(match.player2_email) && match.status === 'active' && match.turn_email === match.player2_email) {
                simulateBotTurn(match);
                reconcileMatchProgress(match);
            }

            await updateExistingMatchInDb(match);

            if (prevStatus !== 'finished' && state.activeMatch?.status === 'finished') {
                const won = state.activeMatch.winner_email?.toLowerCase().trim() === state.myEmail.toLowerCase().trim();
                if (won) playDuelSound('win');
                if (typeof window.applyXpDelta === 'function') {
                    const myScore = myRole === 'p1' ? state.activeMatch.p1_score : state.activeMatch.p2_score;
                    window.applyXpDelta(won ? 300 : 120, won ? 'Duell-Sieg 🏆' : `Duell beendet (${myScore}/15)`);
                }
            }

            state.inspectedRoundNum = rNum;
            state.viewMode = 'match_overview';
            render();
        } finally {
            state.isSubmittingRound = false;
        }
    }

    function simulateBotTurn(match) {
        const botProfile = BOT_PROFILES[match.player2_email] || BOT_PROFILES[DEFAULT_BOT_EMAIL];
        let rNum = match.current_round;
        let roundData = match.match_state.rounds[rNum];

        const generateBotAnswers = (questions) => questions.map(q => {
            const botHits = Math.random() < botProfile.accuracy;
            const wrongIndices = [0, 1, 2, 3].filter(idx => idx !== Number(q.correct_index) && idx < q.options.length);
            const selectedIdx = botHits
                ? Number(q.correct_index)
                : wrongIndices[Math.floor(Math.random() * wrongIndices.length)] ?? 0;
            const timeSec = Number((botProfile.minTime + Math.random() * (botProfile.maxTime - botProfile.minTime)).toFixed(1));
            return {
                selectedIdx,
                isCorrect: botHits,
                isTimeout: false,
                timeSec
            };
        });

        if (roundData && roundData.chosen_category && !roundData.p2_answers) {
            roundData.p2_answers = generateBotAnswers(roundData.questions);
            reconcileMatchProgress(match);
        }

        rNum = match.current_round;
        roundData = match.match_state.rounds[rNum];
        if (match.status === 'active' && match.turn_email === match.player2_email && roundData && !roundData.chosen_category) {
            const usedCats = Object.values(match.match_state.rounds).map(r => r.chosen_category).filter(Boolean);
            const options = getRandomCategoryChoices(usedCats);
            roundData.category_options = options;
            const botChosenCat = options[Math.floor(Math.random() * options.length)] || options[0];
            roundData.chosen_category = botChosenCat;
            roundData.questions = pickThreeQuestionsForCategory(botChosenCat);
            roundData.p2_answers = generateBotAnswers(roundData.questions);
        }
    }

    function recalculateTotalScores(match) {
        let s1 = 0;
        let s2 = 0;
        let t1 = 0;
        let t2 = 0;

        Object.values(match.match_state.rounds || {}).forEach(r => {
            if (Array.isArray(r.p1_answers)) {
                s1 += r.p1_answers.filter(a => a && a.isCorrect).length;
                t1 += r.p1_answers.reduce((acc, a) => acc + (Number(a?.timeSec) || 0), 0);
            }
            if (Array.isArray(r.p2_answers)) {
                s2 += r.p2_answers.filter(a => a && a.isCorrect).length;
                t2 += r.p2_answers.reduce((acc, a) => acc + (Number(a?.timeSec) || 0), 0);
            }
        });

        match.p1_score = s1;
        match.p2_score = s2;
        match.match_state.p1_total_time_sec = Number(t1.toFixed(1));
        match.match_state.p2_total_time_sec = Number(t2.toFixed(1));
    }

    // ========================================================================
    // 6. HELPER FÜR AVATARE, FARBEN & SVG-KATEGORIENRAD
    // ========================================================================

    function setStatusMessage(type, text) {
        state.statusMessage = { type, text };
        if (isDuelViewVisible()) render();
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function shuffleArray(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function hashString(str) {
        let h = 0;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            h = ((h << 5) - h) + s.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h);
    }

    function getCategoryRibbonColor(categoryName) {
        const idx = hashString(categoryName) % QD_SLICE_PALETTE.length;
        return QD_SLICE_PALETTE[idx].ribbon;
    }

    function isSafeAvatarSrc(val) {
        if (!val || typeof val !== 'string') return false;
        const s = val.trim();
        return /^https?:\/\//i.test(s) || /^data:image\/(webp|jpeg|jpg|png|gif);base64,/i.test(s);
    }

    function isCloudAvatarUrl(val) {
        return typeof val === 'string' && /^https?:\/\//i.test(val.trim());
    }

    function getOwnCloudAvatarUrl() {
        const myMail = (state.myEmail || '').toLowerCase().trim();
        if (window.ProfileAvatarManager && typeof window.ProfileAvatarManager.getMyAvatar === 'function') {
            const mine = window.ProfileAvatarManager.getMyAvatar();
            if (isCloudAvatarUrl(mine?.avatarUrl)) return mine.avatarUrl.trim();
        }
        const cached = myMail ? state.avatarUrlByEmail.get(myMail) : '';
        return isCloudAvatarUrl(cached) ? cached : '';
    }

    function getKnownCloudAvatarUrl(email) {
        const clean = String(email || '').toLowerCase().trim();
        if (!clean || isBotEmail(clean)) return '';
        if (window.ProfileAvatarManager && typeof window.ProfileAvatarManager.getAvatarForEmail === 'function') {
            const found = window.ProfileAvatarManager.getAvatarForEmail(clean);
            if (isCloudAvatarUrl(found)) return found.trim();
        }
        const cached = state.avatarUrlByEmail.get(clean);
        return isCloudAvatarUrl(cached) ? cached : '';
    }

    function syncOwnAvatarIntoMatchState(matchObj) {
        if (!matchObj || !matchObj.match_state) return;
        const url = getOwnCloudAvatarUrl();
        const myRole = getMyRole(matchObj);
        if (myRole === 'p1') {
            matchObj.match_state.p1_avatar_url = url || null;
        } else {
            matchObj.match_state.p2_avatar_url = url || null;
        }
    }

    async function prefetchMatchAvatars(matchesList) {
        const emailsSet = new Set();
        const myMail = (state.myEmail || '').toLowerCase().trim();
        if (myMail && myMail.includes('@') && !isBotEmail(myMail)) {
            emailsSet.add(myMail);
        }

        (Array.isArray(matchesList) ? matchesList : []).forEach(m => {
            if (!m) return;
            const p1 = (m.player1_email || '').toLowerCase().trim();
            const p2 = (m.player2_email || '').toLowerCase().trim();

            // Zuerst direkt aus match_state seeden (funktioniert auch bei strengem RLS auf user_profiles!)
            if (p1 && !isBotEmail(p1)) {
                emailsSet.add(p1);
                if (isCloudAvatarUrl(m.match_state?.p1_avatar_url) && !state.avatarUrlByEmail.has(p1)) {
                    state.avatarUrlByEmail.set(p1, m.match_state.p1_avatar_url.trim());
                }
            }
            if (p2 && !isBotEmail(p2)) {
                emailsSet.add(p2);
                if (isCloudAvatarUrl(m.match_state?.p2_avatar_url) && !state.avatarUrlByEmail.has(p2)) {
                    state.avatarUrlByEmail.set(p2, m.match_state.p2_avatar_url.trim());
                }
            }
        });

        const emails = Array.from(emailsSet);
        if (emails.length === 0) return;

        // 1. Primär über ProfileAvatarManager laden (synchronisiert App-weiten Cache)
        if (window.ProfileAvatarManager && typeof window.ProfileAvatarManager.prefetchAvatarsForEmails === 'function') {
            try {
                await window.ProfileAvatarManager.prefetchAvatarsForEmails(emails);
                emails.forEach(mail => {
                    const url = window.ProfileAvatarManager.getAvatarForEmail(mail);
                    if (isSafeAvatarSrc(url)) {
                        state.avatarUrlByEmail.set(mail, url.trim());
                    }
                });
                return;
            } catch (_e) {}
        }

        // 2. Direkter Supabase-Fallback, falls ProfileAvatarManager nicht geladen ist
        const sb = getSupabase();
        if (!sb) return;
        const missing = emails.filter(e => !state.avatarUrlByEmail.has(e));
        if (missing.length === 0) return;

        try {
            const { data, error } = await sb
                .from('user_profiles')
                .select('email, avatar_url')
                .in('email', missing);
            if (!error && Array.isArray(data)) {
                data.forEach(row => {
                    if (row?.email && isSafeAvatarSrc(row.avatar_url)) {
                        state.avatarUrlByEmail.set(row.email.toLowerCase().trim(), row.avatar_url.trim());
                    }
                });
            }
        } catch (_e) {}
    }

    function getAvatarForEmail(email, match = null) {
        const clean = String(email || '').toLowerCase().trim();
        if (BOT_PROFILES[clean]) {
            return { emoji: BOT_PROFILES[clean].avatar, bg: BOT_PROFILES[clean].avatarBg, imageUrl: '' };
        }

        const entry = QD_AVATAR_POOL[hashString(clean) % QD_AVATAR_POOL.length];
        let emoji = entry.emoji;
        let imageUrl = '';

        // 1. Eigener Account: Live-Stand aus ProfileAvatarManager (Foto oder gewähltes Emoji)
        if (clean && clean === (state.myEmail || '').toLowerCase().trim()) {
            if (window.ProfileAvatarManager && typeof window.ProfileAvatarManager.getMyAvatar === 'function') {
                const mine = window.ProfileAvatarManager.getMyAvatar() || {};
                if (isSafeAvatarSrc(mine.avatarUrl)) {
                    imageUrl = mine.avatarUrl.trim();
                } else if (mine.avatarEmoji) {
                    emoji = mine.avatarEmoji;
                }
            }
        }

        // 2. ProfileAvatarManager Email-Cache
        if (!imageUrl && clean && window.ProfileAvatarManager && typeof window.ProfileAvatarManager.getAvatarForEmail === 'function') {
            const found = window.ProfileAvatarManager.getAvatarForEmail(clean);
            if (isSafeAvatarSrc(found)) imageUrl = found.trim();
        }

        // 3. Lokaler Duell-Cache
        if (!imageUrl && clean) {
            const cached = state.avatarUrlByEmail.get(clean);
            if (isSafeAvatarSrc(cached)) imageUrl = cached.trim();
        }

        // 4. Match-State Snapshot (garantiert Sichtbarkeit auch bei strengem user_profiles-RLS)
        if (!imageUrl && match && match.match_state && clean) {
            const p1Mail = (match.player1_email || '').toLowerCase().trim();
            const p2Mail = (match.player2_email || '').toLowerCase().trim();
            const snap = clean === p1Mail
                ? match.match_state.p1_avatar_url
                : (clean === p2Mail ? match.match_state.p2_avatar_url : '');
            if (isSafeAvatarSrc(snap)) imageUrl = snap.trim();
        }

        return { emoji, bg: entry.bg, imageUrl };
    }

    function renderAvatarCircleHTML(avatar, { sizeClass = 'qd-mini-avatar', alt = 'Profilbild', id = '', editable = false, title = '' } = {}) {
        const canEdit = Boolean(editable && window.ProfileAvatarManager && typeof window.ProfileAvatarManager.openModal === 'function');
        const idAttr = id ? ` id="${escapeHtml(id)}"` : '';
        const roleAttr = canEdit ? ' role="button" tabindex="0"' : '';
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : (canEdit ? ' title="Profilbild ändern"' : '');
        const editCls = canEdit ? ' qd-avatar-editable' : '';

        return `
            <div class="${sizeClass}${editCls}"${idAttr} style="background:${avatar.bg};"${roleAttr}${titleAttr}>
                <span class="qd-avatar-fallback" aria-hidden="true">${avatar.emoji}</span>
                ${avatar.imageUrl ? `<img src="${escapeHtml(avatar.imageUrl)}" alt="${escapeHtml(alt)}" class="qd-avatar-photo" loading="lazy" decoding="async" onerror="this.remove()" />` : ''}
                ${canEdit ? `<span class="qd-avatar-cam-overlay" aria-hidden="true">📷</span>` : ''}
            </div>
        `;
    }

    function formatPlayerDisplayName(email) {
        if (!email) return 'Unbekannt';
        const clean = email.toLowerCase().trim();
        if (BOT_PROFILES[clean]) return BOT_PROFILES[clean].name;
        const prefix = clean.split('@')[0] || clean;
        return prefix.length > 18 ? prefix.slice(0, 16) + '…' : prefix;
    }

    function getRecentHumanOpponents() {
        const set = new Set();
        state.matches.forEach(m => {
            const opp = getMyRole(m) === 'p1' ? m.player2_email : m.player1_email;
            if (opp && !isBotEmail(opp) && opp !== state.myEmail) {
                set.add(opp);
            }
        });
        return Array.from(set).slice(0, 5);
    }

    function wrapTextForWheel(label, maxLineChars = 13, maxLines = 3) {
        const words = String(label || '').trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) return ['Allgemein'];

        const lines = [];
        let current = '';

        for (const word of words) {
            if (!current) {
                current = word;
            } else if ((current.length + 1 + word.length) <= maxLineChars) {
                current += ' ' + word;
            } else {
                lines.push(current);
                current = word;
                if (lines.length >= maxLines - 1) break;
            }
        }
        if (current) lines.push(current);

        // Falls Restwörter übrig sind, sauber kürzen
        const consumedWords = lines.join(' ').split(/\s+/).length;
        if (consumedWords < words.length && lines.length > 0) {
            const last = lines[lines.length - 1];
            lines[lines.length - 1] = last.length > maxLineChars - 1
                ? last.slice(0, maxLineChars - 1) + '…'
                : last + '…';
        }

        return lines.map(l => (l.length > maxLineChars + 2 ? l.slice(0, maxLineChars + 1) + '…' : l));
    }

    /**
     * Erzeugt das authentische Quizduell SVG-Kategorierad (3 Tortenstücke wie im Screenshot,
     * oder 4 Stücke für ältere Cloud-Matches mit 4 gespeicherten Optionen).
     */
    function buildCategoryPieWheelSvg(options) {
        const cats = (Array.isArray(options) && options.length >= 2) ? options.slice(0, 4) : getRandomCategoryChoices();
        const count = cats.length;
        const cx = 180;
        const cy = 180;
        const r = 166;
        // Startwinkel so gewählt, dass bei 3 Stücken links-oben Indigo, rechts-oben Teal, unten Magenta liegt (exakt wie Quizduell!)
        const startOffsetDeg = count === 3 ? -210 : -135;
        const stepDeg = 360 / count;

        const degToRad = (deg) => (deg * Math.PI) / 180;

        const defsHtml = cats.map((_, idx) => {
            const pal = QD_SLICE_PALETTE[idx % QD_SLICE_PALETTE.length];
            return `
                <radialGradient id="qdSliceGrad${idx}" cx="45%" cy="35%" r="75%">
                    <stop offset="0%" stop-color="${pal.top}" />
                    <stop offset="100%" stop-color="${pal.bottom}" />
                </radialGradient>
            `;
        }).join('');

        const slicesHtml = cats.map((catName, idx) => {
            const a0 = startOffsetDeg + idx * stepDeg;
            const a1 = a0 + stepDeg;
            const mid = a0 + stepDeg / 2;

            const x1 = cx + r * Math.cos(degToRad(a0));
            const y1 = cy + r * Math.sin(degToRad(a0));
            const x2 = cx + r * Math.cos(degToRad(a1));
            const y2 = cy + r * Math.sin(degToRad(a1));
            const largeArc = stepDeg > 180 ? 1 : 0;

            const pathD = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

            // Text-Position im Schwerpunkt des Tortenstücks
            const labelRadius = count === 3 ? r * 0.56 : r * 0.59;
            const lx = cx + labelRadius * Math.cos(degToRad(mid));
            const ly = cy + labelRadius * Math.sin(degToRad(mid));

            const lines = wrapTextForWheel(catName, count === 3 ? 14 : 11, 3);
            const lineHeight = 18;
            const startY = ly - ((lines.length - 1) * lineHeight) / 2;

            const tspans = lines.map((line, lIdx) =>
                `<tspan x="${lx.toFixed(1)}" y="${(startY + lIdx * lineHeight).toFixed(1)}">${escapeHtml(line)}</tspan>`
            ).join('');

            return `
                <g class="qd-wheel-slice"
                   role="button"
                   tabindex="0"
                   data-cat="${escapeHtml(catName)}"
                   aria-label="Kategorie wählen: ${escapeHtml(catName)}">
                    <path d="${pathD}"
                          fill="url(#qdSliceGrad${idx})"
                          stroke="rgba(255,255,255,0.22)"
                          stroke-width="2" />
                    <text class="qd-wheel-label">${tspans}</text>
                </g>
            `;
        }).join('');

        return `
            <svg viewBox="0 0 360 360" class="qd-wheel-svg" role="group" aria-label="Kategorie-Auswahlrad">
                <defs>
                    ${defsHtml}
                    <radialGradient id="qdWheelGloss" cx="50%" cy="22%" r="65%">
                        <stop offset="0%" stop-color="rgba(255,255,255,0.24)" />
                        <stop offset="65%" stop-color="rgba(255,255,255,0.02)" />
                        <stop offset="100%" stop-color="rgba(0,0,0,0.12)" />
                    </radialGradient>
                </defs>
                ${slicesHtml}
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#qdWheelGloss)" pointer-events="none" />
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="2.5" pointer-events="none" />
            </svg>
        `;
    }

    // ========================================================================
    // 7. UI-RENDERING (QUIZDUELL SCREENS)
    // ========================================================================

    function render() {
        const container = ensureDomStructure();
        if (state.viewMode === 'lobby') {
            container.innerHTML = renderLobbyHTML();
            bindLobbyEvents();
        } else if (state.viewMode === 'match_overview') {
            container.innerHTML = renderMatchOverviewHTML();
            bindMatchOverviewEvents();
        } else if (state.viewMode === 'category_select') {
            container.innerHTML = renderCategorySelectHTML();
            bindCategorySelectEvents();
        } else if (state.viewMode === 'playing_round') {
            container.innerHTML = renderPlayingQuestionHTML();
            bindPlayingQuestionEvents();
        }
        syncDuelViewportMetrics();
        requestAnimationFrame(syncDuelViewportMetrics);
    }

    function renderNavbarHTML({ showBack = false, backId = '', showSync = true, syncId = 'qd-nav-sync-btn' } = {}) {
        return `
            <header class="qd-navbar">
                <div>
                    ${showBack ? `
                        <button type="button" class="qd-nav-btn" id="${escapeHtml(backId)}" title="Zurück" aria-label="Zurück">
                            ◀
                        </button>
                    ` : ''}
                </div>
                <div class="qd-nav-brand">Klinikduell</div>
                <div class="qd-nav-right-group">
                    <button type="button" class="qd-nav-btn" id="qd-sound-toggle-btn" title="${state.soundEnabled ? 'Ton ausschalten' : 'Ton einschalten'}" aria-label="Ton umschalten">
                        ${state.soundEnabled ? '🔊' : '🔇'}
                    </button>
                    <button type="button" class="qd-nav-btn" id="qd-fullscreen-toggle-btn" title="${state.isFullscreen ? 'Vollbild verlassen (ESC)' : 'Vollbildmodus'}" aria-label="Vollbild umschalten">
                        ${state.isFullscreen ? '⤡' : '⛶'}
                    </button>
                    ${showSync ? `
                        <button type="button" class="qd-nav-btn" id="${escapeHtml(syncId)}" title="Spielstände synchronisieren" aria-label="Synchronisieren">
                            🔄
                        </button>
                    ` : ''}
                </div>
            </header>
        `;
    }

    function renderLobbyHTML() {
        const activeMatches = state.matches.filter(m => m.status === 'active');
        const myTurnMatches = activeMatches.filter(m => m.turn_email.toLowerCase().trim() === state.myEmail.toLowerCase().trim());
        const waitingMatches = activeMatches.filter(m => m.turn_email.toLowerCase().trim() !== state.myEmail.toLowerCase().trim());
        const finishedMatches = state.matches.filter(m => m.status === 'finished');
        const recentOpponents = getRecentHumanOpponents();

        return `
            <div class="qd-stage">
                ${renderNavbarHTML({ showBack: false, showSync: true, syncId: 'duel-refresh-btn' })}

                <div class="qd-body">
                    <div class="qd-lobby-account-strip">
                        <span class="qd-lobby-pill-meta">
                            ${renderAvatarCircleHTML(getAvatarForEmail(state.myEmail), { sizeClass: 'qd-avatar-sm', alt: 'Dein Profilbild', id: 'qd-lobby-my-avatar', editable: true, title: 'Dein Profilbild ändern' })}
                            <span>${state.isAuthenticated ? '🟢' : '🟠'} <strong>${escapeHtml(formatPlayerDisplayName(state.myEmail))}</strong></span>
                        </span>
                        <span class="qd-lobby-pill-meta">5 Runden · 15 Pkt. · 20s</span>
                    </div>

                    ${!state.isAuthenticated ? `
                        <div class="qd-alert">
                            ⚠️ Für Online-Duelle mit Freunden bitte unter <strong>„Einstellungen“</strong> anmelden (Bot-Training funktioniert auch ohne Login).
                        </div>
                    ` : ''}

                    <div class="qd-lobby-grid">
                        <div class="qd-lobby-col-setup">
                            <!-- NEUES SPIEL STARTEN -->
                            <div class="qd-lobby-card">
                                <div class="qd-section-title">
                                    <span>⚔️ Neues Spiel starten</span>
                                </div>

                                <div class="qd-challenge-form-row">
                                    <div class="qd-input-wrap">
                                        <span class="qd-input-icon">✉️</span>
                                        <input type="email"
                                               id="duel-friend-email-input"
                                               class="qd-input"
                                               placeholder="E-Mail-Adresse deines Freundes..."
                                               value="${escapeHtml(state.searchQueryEmail)}"
                                               autocomplete="email" />
                                    </div>
                                    <button type="button" id="duel-start-friend-btn" class="qd-3d-btn is-green">
                                        ⚔️ Herausfordern
                                    </button>
                                </div>

                                <div class="qd-bot-row">
                                    <select id="duel-bot-select" class="qd-select" aria-label="Klinik-Bot Schwierigkeit wählen">
                                        ${Object.values(BOT_PROFILES).map(b => `
                                            <option value="${escapeHtml(b.email)}" ${state.selectedBotEmail === b.email ? 'selected' : ''}>
                                                ${escapeHtml(b.avatar + ' ' + b.name + ' (' + b.role + ')')}
                                            </option>
                                        `).join('')}
                                    </select>
                                    <button type="button" id="duel-start-bot-btn" class="qd-3d-btn is-blue">
                                        🤖 Bot-Duell
                                    </button>
                                </div>

                                ${recentOpponents.length > 0 ? `
                                    <div class="qd-recent-chips">
                                        <span style="font-size:0.72rem; font-weight:800; color:#bae6fd;">Letzte Gegner:</span>
                                        ${recentOpponents.map(mail => `
                                            <button type="button" class="qd-quick-chip" data-opp-email="${escapeHtml(mail)}">
                                                + ${escapeHtml(formatPlayerDisplayName(mail))}
                                            </button>
                                        `).join('')}
                                    </div>
                                ` : ''}

                                ${state.statusMessage ? `
                                    <div class="qd-alert ${state.statusMessage.type === 'error' ? '' : 'info'}">
                                        ${escapeHtml(state.statusMessage.text)}
                                    </div>
                                ` : ''}
                            </div>
                        </div>

                        <div class="qd-lobby-col-matches">
                            <!-- DU BIST DRAN -->
                            ${myTurnMatches.length > 0 ? `
                                <div class="qd-lobby-card">
                                    <div class="qd-section-title">
                                        <span>🟢 Du bist dran (${myTurnMatches.length})</span>
                                    </div>
                                    <div class="qd-match-list">
                                        ${myTurnMatches.map(m => renderMatchRowHTML(m)).join('')}
                                    </div>
                                </div>
                            ` : ''}

                            <!-- WARTE AUF GEGNER / LEERZUSTAND -->
                            <div class="qd-lobby-card">
                                <div class="qd-section-title">
                                    <span>⏳ ${myTurnMatches.length > 0 ? `Warte auf Gegner (${waitingMatches.length})` : `Aktive Spiele (${activeMatches.length})`}</span>
                                </div>
                                ${(myTurnMatches.length > 0 ? waitingMatches : activeMatches).length === 0 ? `
                                    <div class="qd-empty-box">
                                        ${myTurnMatches.length > 0
                                            ? 'Alle offenen Züge liegen aktuell bei dir!'
                                            : 'Noch kein laufendes Klinikduell. Fordere links einen Freund per E-Mail heraus oder starte sofort ein Bot-Duell!'}
                                    </div>
                                ` : `
                                    <div class="qd-match-list">
                                        ${(myTurnMatches.length > 0 ? waitingMatches : activeMatches).map(m => renderMatchRowHTML(m)).join('')}
                                    </div>
                                `}
                            </div>

                            <!-- BEENDETE SPIELE -->
                            ${finishedMatches.length > 0 ? `
                                <div class="qd-lobby-card">
                                    <div class="qd-section-title">
                                        <span>🏆 Beendete Spiele (${finishedMatches.length})</span>
                                    </div>
                                    <div class="qd-match-list">
                                        ${finishedMatches.slice(0, 8).map(m => renderMatchRowHTML(m)).join('')}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderMatchRowHTML(match) {
        const myRole = getMyRole(match);
        const myScore = myRole === 'p1' ? match.p1_score : match.p2_score;
        const oppScore = myRole === 'p1' ? match.p2_score : match.p1_score;
        const oppEmail = myRole === 'p1' ? match.player2_email : match.player1_email;
        const oppAvatar = getAvatarForEmail(oppEmail, match);
        const isMyTurn = match.status === 'active' && match.turn_email.toLowerCase().trim() === state.myEmail.toLowerCase().trim();

        let pillHtml = '';
        let sublineText = '';
        if (match.status === 'finished') {
            if (match.winner_email === 'draw') {
                pillHtml = `<span class="qd-status-pill draw">Remis</span>`;
                sublineText = 'Endstand · 5 Runden';
            } else if (match.winner_email?.toLowerCase().trim() === state.myEmail.toLowerCase().trim()) {
                pillHtml = `<span class="qd-status-pill won">Sieg</span>`;
                sublineText = 'Gewonnen · 5 Runden';
            } else {
                pillHtml = `<span class="qd-status-pill lost">Verloren</span>`;
                sublineText = 'Beendet · 5 Runden';
            }
        } else if (isMyTurn) {
            pillHtml = `<span class="qd-status-pill play">▶ Spielen</span>`;
            sublineText = `Runde ${match.current_round} von 5 · Dein Zug!`;
        } else {
            pillHtml = `<span class="qd-status-pill wait">Wartet</span>`;
            sublineText = `Runde ${match.current_round} von 5 · Gegner spielt`;
        }

        return `
            <div class="qd-match-row ${isMyTurn ? 'is-my-turn' : ''}" data-match-id="${escapeHtml(match.id)}">
                <div class="qd-match-row-left">
                    ${renderAvatarCircleHTML(oppAvatar, { sizeClass: 'qd-mini-avatar', alt: formatPlayerDisplayName(oppEmail) })}
                    <div class="qd-match-info">
                        <div class="qd-match-opp-name">${escapeHtml(formatPlayerDisplayName(oppEmail))}</div>
                        <div class="qd-match-subline ${isMyTurn ? 'is-turn' : ''}">${escapeHtml(sublineText)}</div>
                    </div>
                </div>
                <div class="qd-match-row-right">
                    <div class="qd-score-chip">${myScore} - ${oppScore}</div>
                    ${pillHtml}
                    <button type="button"
                            class="qd-trash-btn duel-delete-match-btn"
                            data-delete-match-id="${escapeHtml(match.id)}"
                            title="Duell entfernen"
                            aria-label="Duell entfernen">🗑️</button>
                </div>
            </div>
        `;
    }

    function renderMatchOverviewHTML() {
        const m = state.activeMatch;
        if (!m) return '';

        const myRole = getMyRole(m);
        const myScore = myRole === 'p1' ? m.p1_score : m.p2_score;
        const oppScore = myRole === 'p1' ? m.p2_score : m.p1_score;
        const oppEmail = myRole === 'p1' ? m.player2_email : m.player1_email;
        const myAvatar = getAvatarForEmail(state.myEmail, m);
        const oppAvatar = getAvatarForEmail(oppEmail, m);
        const isMyTurn = m.status === 'active' && m.turn_email.toLowerCase().trim() === state.myEmail.toLowerCase().trim();

        const myTotalTime = myRole === 'p1' ? (m.match_state.p1_total_time_sec || 0) : (m.match_state.p2_total_time_sec || 0);
        const oppTotalTime = myRole === 'p1' ? (m.match_state.p2_total_time_sec || 0) : (m.match_state.p1_total_time_sec || 0);

        let rowsHtml = '';
        for (let r = 1; r <= TOTAL_ROUNDS; r++) {
            const rData = m.match_state.rounds[r] || {};
            const myAns = myRole === 'p1' ? rData.p1_answers : rData.p2_answers;
            const oppAns = myRole === 'p1' ? rData.p2_answers : rData.p1_answers;
            const bothPlayed = Array.isArray(myAns) && Array.isArray(oppAns);
            const iPlayedThisRound = Array.isArray(myAns) && myAns.length > 0;
            const isInspected = state.inspectedRoundNum === r;
            const isCurrent = (r === m.current_round && m.status === 'active');

            rowsHtml += `
                <div class="qd-round-row ${isCurrent ? 'is-active-round' : ''} ${iPlayedThisRound ? 'is-clickable' : ''}"
                     data-inspect-round="${iPlayedThisRound ? r : ''}"
                     title="${iPlayedThisRound ? 'Klicken für Fragen, Antworten & Erklärungen' : ''}">
                    <div class="qd-tiles-group is-left">
                        ${renderThreeAnswerTiles(myAns, false)}
                    </div>
                    <div class="qd-round-center">
                        <span class="qd-round-num">RUNDE ${r}</span>
                        <span class="qd-round-cat">
                            ${rData.chosen_category ? escapeHtml(rData.chosen_category) : 'Offen'}
                        </span>
                        ${iPlayedThisRound ? `<span class="qd-round-inspect-tag">${isInspected ? '▴ Ausblenden' : '▾ Nachbesprechung'}</span>` : ''}
                    </div>
                    <div class="qd-tiles-group is-right">
                        ${renderThreeAnswerTiles(oppAns, !bothPlayed && Array.isArray(oppAns))}
                    </div>
                </div>
                ${isInspected && iPlayedThisRound ? renderRoundInspectorHTML(r, rData, myAns, oppAns, bothPlayed) : ''}
            `;
        }

        let finishedBannerHtml = '';
        if (m.status === 'finished') {
            const won = m.winner_email?.toLowerCase().trim() === state.myEmail.toLowerCase().trim();
            const isDraw = m.winner_email === 'draw';
            let tieText = '';
            if (isDraw && myTotalTime > 0 && oppTotalTime > 0) {
                tieText = ` · ⚡ Reflex-Tiebreaker: ${myTotalTime < oppTotalTime ? 'Du warst schneller!' : 'Gegner war schneller'} (${myTotalTime.toFixed(1)}s vs. ${oppTotalTime.toFixed(1)}s)`;
            }
            const headline = isDraw
                ? `🤝 Unentschieden!${tieText}`
                : (won ? '🏆 Sieg! Stark gespielt!' : '⚔️ Knapp unterlegen – Revanche gefällig?');
            finishedBannerHtml = `<div class="qd-result-banner ${won ? 'is-won' : ''}">${escapeHtml(headline)}</div>`;
        }

        return `
            <div class="qd-stage">
                ${renderNavbarHTML({ showBack: true, backId: 'duel-back-lobby-btn', showSync: true, syncId: 'duel-sync-match-btn' })}

                <div class="qd-body">
                    <div class="qd-overview-inner">
                    ${state.statusMessage ? `
                        <div class="qd-alert ${state.statusMessage.type === 'error' ? '' : 'info'}">
                            ${escapeHtml(state.statusMessage.text)}
                        </div>
                    ` : ''}

                    <!-- HERO SCOREBOARD (EXAKT WIE QUIZ-DUELL RECHTS) -->
                    <div class="qd-hero-score">
                        <div class="qd-hero-player">
                            ${renderAvatarCircleHTML(myAvatar, { sizeClass: 'qd-avatar-lg', alt: formatPlayerDisplayName(state.myEmail), id: 'qd-hero-my-avatar', editable: true, title: 'Profilbild ändern' })}
                            <div class="qd-hero-name" title="${escapeHtml(state.myEmail)}">${escapeHtml(formatPlayerDisplayName(state.myEmail))}</div>
                            ${myTotalTime > 0 ? `<div class="qd-hero-time">⏱ ${myTotalTime.toFixed(1)}s</div>` : ''}
                        </div>

                        <div class="qd-score-big" aria-label="Spielstand ${myScore} zu ${oppScore}">
                            <span>${myScore}</span>
                            <span class="qd-score-dash">-</span>
                            <span>${oppScore}</span>
                        </div>

                        <div class="qd-hero-player">
                            ${renderAvatarCircleHTML(oppAvatar, { sizeClass: 'qd-avatar-lg', alt: formatPlayerDisplayName(oppEmail) })}
                            <div class="qd-hero-name" title="${escapeHtml(oppEmail)}">${escapeHtml(formatPlayerDisplayName(oppEmail))}</div>
                            ${oppTotalTime > 0 && m.status === 'finished' ? `<div class="qd-hero-time">⏱ ${oppTotalTime.toFixed(1)}s</div>` : ''}
                        </div>
                    </div>

                    ${finishedBannerHtml}

                    <!-- 5-RUNDEN-MATRIX -->
                    <div class="qd-rounds-board">
                        ${rowsHtml}
                    </div>

                    <!-- BOTTOM DOCK (NOCHMAL / SPIELEN) -->
                    <div class="qd-bottom-dock">
                        ${m.status === 'finished' ? `
                            <button type="button" class="qd-3d-btn is-blue is-lg" id="duel-rematch-btn">
                                NOCHMAL
                            </button>
                            <button type="button" class="qd-3d-btn is-glass" id="duel-overview-lobby-btn">
                                + Gegner
                            </button>
                        ` : (isMyTurn ? `
                            <button type="button" class="qd-3d-btn is-green is-lg" id="duel-play-round-btn">
                                ▶ SPIELEN (RUNDE ${m.current_round})
                            </button>
                        ` : `
                            <div class="qd-waiting-pill">
                                ⏳ <strong>${escapeHtml(formatPlayerDisplayName(oppEmail))}</strong> ist gerade in Runde ${m.current_round} am Zug.<br>
                                <span style="font-size:0.74rem; opacity:0.85;">Tippe auf eine deiner gespielten Runden für die Nachbesprechung.</span>
                            </div>
                        `)}
                    </div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderRoundInspectorHTML(roundNum, rData, myAns, oppAns, bothPlayed) {
        const questions = rData.questions || [];
        if (questions.length === 0) return '';

        return `
            <div class="qd-inspector-drawer">
                ${questions.map((q, qIdx) => {
                    const myA = myAns?.[qIdx];
                    const oppA = oppAns?.[qIdx];
                    const correctText = q.options?.[q.correct_index] || '';
                    const myChoiceText = (myA && myA.selectedIdx >= 0) ? q.options?.[myA.selectedIdx] : '⏰ Zeit abgelaufen';
                    const oppChoiceText = bothPlayed
                        ? ((oppA && oppA.selectedIdx >= 0) ? q.options?.[oppA.selectedIdx] : '⏰ Zeit abgelaufen')
                        : '⏳ Noch geheim';

                    return `
                        <div class="qd-inspector-card">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                                <div class="qd-inspector-q">${qIdx + 1}. ${escapeHtml(q.question)}</div>
                                <button type="button"
                                        class="qd-depot-mini-btn duel-inspector-depot-btn"
                                        data-r="${roundNum}"
                                        data-q="${qIdx}">
                                    📌 Depot
                                </button>
                            </div>
                            <div class="qd-inspector-correct">✓ ${escapeHtml(correctText)}</div>
                            <div class="qd-inspector-compare">
                                <span><strong>Du (${myA?.timeSec ?? 20}s):</strong> <span style="color:${myA?.isCorrect ? '#15803d' : '#b91c1c'}; font-weight:700;">${escapeHtml(myChoiceText)}</span></span>
                                <span><strong>Gegner${bothPlayed && oppA ? ` (${oppA.timeSec}s)` : ''}:</strong> <span style="color:${!bothPlayed ? '#64748b' : (oppA?.isCorrect ? '#15803d' : '#b91c1c')}; font-weight:700;">${escapeHtml(oppChoiceText)}</span></span>
                            </div>
                            <div class="qd-inspector-expl">💡 ${escapeHtml(cleanMedicalExplanation(q.explanation))}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderThreeAnswerTiles(answersArray, maskSecret) {
        if (!Array.isArray(answersArray)) {
            return `
                <span class="qd-tile is-empty"></span>
                <span class="qd-tile is-empty"></span>
                <span class="qd-tile is-empty"></span>
            `;
        }
        return [0, 1, 2].map(idx => {
            const ans = answersArray[idx];
            if (!ans) return `<span class="qd-tile is-empty"></span>`;
            if (maskSecret) return `<span class="qd-tile is-masked" title="Gegner hat bereits geantwortet">?</span>`;
            return ans.isCorrect
                ? `<span class="qd-tile is-hit" title="Richtig (${ans.timeSec}s)"></span>`
                : `<span class="qd-tile is-miss" title="Falsch / Zeit abgelaufen"></span>`;
        }).join('');
    }

    function renderLiveArenaTilesHTML() {
        return [0, 1, 2].map(idx => {
            const ans = state.roundAnswers[idx];
            if (ans) {
                return ans.isCorrect
                    ? `<span class="qd-tile is-hit" title="Frage ${idx + 1}: Richtig"></span>`
                    : `<span class="qd-tile is-miss" title="Frage ${idx + 1}: Falsch"></span>`;
            }
            if (idx === state.activeQuestionIdx) {
                return `<span class="qd-tile is-current" title="Aktuelle Frage"></span>`;
            }
            return `<span class="qd-tile is-empty"></span>`;
        }).join('');
    }

    function renderCategorySelectHTML() {
        const m = state.activeMatch;
        if (!m) return '';
        const rNum = m.current_round;
        const myRole = getMyRole(m);
        const oppEmail = myRole === 'p1' ? m.player2_email : m.player1_email;
        const oppAvatar = getAvatarForEmail(oppEmail, m);
        const options = m.match_state.rounds[rNum]?.category_options || getRandomCategoryChoices();

        return `
            <div class="qd-stage">
                ${renderNavbarHTML({ showBack: true, backId: 'duel-cancel-cat-btn', showSync: false })}

                <div class="qd-body">
                    <div class="qd-wheel-screen">
                        <div class="qd-wheel-header">
                            <div class="qd-wheel-kicker">Wähle Kategorie gegen</div>
                            <div class="qd-wheel-opp-row">
                                ${renderAvatarCircleHTML(oppAvatar, { sizeClass: 'qd-avatar-wheel', alt: formatPlayerDisplayName(oppEmail) })}
                                <div class="qd-wheel-opponent">${escapeHtml(formatPlayerDisplayName(oppEmail))}</div>
                            </div>
                            <div class="qd-wheel-subpill">Runde ${rNum} von 5 · 3 Fragen</div>
                        </div>

                        <div class="qd-wheel-bezel">
                            ${buildCategoryPieWheelSvg(options)}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderPlayingQuestionHTML() {
        const q = state.activeQuestions[state.activeQuestionIdx];
        const m = state.activeMatch;
        if (!q || !m) return '';

        const myRole = getMyRole(m);
        const oppEmail = myRole === 'p1' ? m.player2_email : m.player1_email;
        const oppAvatar = getAvatarForEmail(oppEmail, m);
        const ribbonBg = getCategoryRibbonColor(q.category);

        return `
            <div class="qd-stage">
                <!-- OBEN: 3 PROGRESS-KACHELN + RUNDE GEGEN GEGNER + VOLLBILD -->
                <div class="qd-arena-top">
                    <div class="qd-tiles-group" id="qd-live-progress-tiles">
                        ${renderLiveArenaTilesHTML()}
                    </div>
                    <div class="qd-arena-top-right">
                        ${renderAvatarCircleHTML(oppAvatar, { sizeClass: 'qd-avatar-sm', alt: formatPlayerDisplayName(oppEmail) })}
                        <div class="qd-arena-round-label">
                            Runde ${state.activeRoundNum} gegen ${escapeHtml(formatPlayerDisplayName(oppEmail))}
                        </div>
                        <button type="button" class="qd-nav-btn" id="qd-fullscreen-toggle-btn" title="${state.isFullscreen ? 'Vollbild verlassen (ESC)' : 'Vollbildmodus'}" aria-label="Vollbild umschalten">
                            ${state.isFullscreen ? '⤡' : '⛶'}
                        </button>
                    </div>
                </div>

                <div class="qd-body" style="padding-top:10px;">
                    <div class="qd-arena-layout">
                        <div class="qd-arena-primary">
                            <!-- WEISSE FRAGENKARTE MIT FARBIGEM KATEGORIE-RIBBON -->
                            <div class="qd-question-card">
                                <div class="qd-cat-ribbon" style="background:${ribbonBg};">
                                    ${escapeHtml(q.category)}
                                </div>
                                <div class="qd-question-stem">${escapeHtml(q.question)}</div>
                                <div class="qd-question-watermark" aria-hidden="true">Klinikduell</div>
                            </div>

                            <!-- 2x2 ANTHRAZIT ANTWORT-KACHELN -->
                            <div class="qd-answers-grid">
                                ${q.options.map((optText, idx) => `
                                    <button type="button"
                                            class="qd-answer-btn"
                                            data-opt-idx="${idx}"
                                            title="Tastatur: ${idx + 1} oder ${String.fromCharCode(65 + idx)}">
                                        <span class="qd-answer-key">${String.fromCharCode(65 + idx)}</span>
                                        <span>${escapeHtml(optText)}</span>
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <!-- DICKER GRÜNER QUIZ-DUELL TIMERBALKEN UNTEN -->
                        <div class="qd-timer-wrap">
                            <div class="qd-timer-track" id="qd-timer-track">
                                <div class="qd-timer-fill" id="duel-timer-bar-fill"></div>
                            </div>
                            <div class="qd-timer-seconds" id="duel-timer-seconds-text">20.0s</div>
                        </div>

                        <!-- SOFORT-FEEDBACK & ERKLÄRUNG -->
                        <div id="duel-instant-feedback" class="qd-feedback-card" style="display:none;"></div>
                    </div>
                </div>
            </div>
        `;
    }

    // ========================================================================
    // 8. EVENT-LISTENERS BINDEN
    // ========================================================================

    function bindCommonNavbarEvents() {
        document.getElementById('qd-sound-toggle-btn')?.addEventListener('click', () => {
            toggleSoundSetting();
        });
        document.getElementById('qd-fullscreen-toggle-btn')?.addEventListener('click', () => {
            toggleDuelFullscreen();
        });
    }

    function bindEditableAvatarTrigger(elementId) {
        const el = document.getElementById(elementId);
        if (!el || !window.ProfileAvatarManager || typeof window.ProfileAvatarManager.openModal !== 'function') return;
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            window.ProfileAvatarManager.openModal();
        });
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.ProfileAvatarManager.openModal();
            }
        });
    }

    function bindLobbyEvents() {
        bindCommonNavbarEvents();
        bindEditableAvatarTrigger('qd-lobby-my-avatar');

        const emailInput = document.getElementById('duel-friend-email-input');
        emailInput?.addEventListener('input', e => {
            state.searchQueryEmail = e.target.value;
        });

        emailInput?.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                createNewDuel(emailInput.value);
            }
        });

        document.getElementById('duel-start-friend-btn')?.addEventListener('click', () => {
            createNewDuel(emailInput?.value || state.searchQueryEmail);
        });

        const botSelect = document.getElementById('duel-bot-select');
        botSelect?.addEventListener('change', (e) => {
            state.selectedBotEmail = e.target.value;
        });

        document.getElementById('duel-start-bot-btn')?.addEventListener('click', () => {
            const chosenBot = botSelect?.value || state.selectedBotEmail || DEFAULT_BOT_EMAIL;
            createNewDuel(chosenBot);
        });

        document.querySelectorAll('.qd-quick-chip[data-opp-email]').forEach(chip => {
            chip.addEventListener('click', () => {
                const mail = chip.getAttribute('data-opp-email');
                if (mail) createNewDuel(mail);
            });
        });

        document.getElementById('duel-refresh-btn')?.addEventListener('click', async () => {
            await loadMatches();
            render();
        });

        document.querySelectorAll('.duel-delete-match-btn[data-delete-match-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const mId = btn.getAttribute('data-delete-match-id');
                deleteMatchById(mId);
            });
        });

        document.querySelectorAll('.qd-match-row[data-match-id]').forEach(card => {
            card.addEventListener('click', () => {
                const mId = card.getAttribute('data-match-id');
                const found = state.matches.find(m => m.id === mId);
                if (found) {
                    state.activeMatch = found;
                    state.statusMessage = null;
                    state.inspectedRoundNum = null;
                    state.viewMode = 'match_overview';
                    render();
                }
            });
        });
    }

    function bindMatchOverviewEvents() {
        bindCommonNavbarEvents();
        bindEditableAvatarTrigger('qd-hero-my-avatar');

        const goLobby = async () => {
            state.statusMessage = null;
            state.inspectedRoundNum = null;
            await loadMatches();
            state.viewMode = 'lobby';
            render();
        };

        document.getElementById('duel-back-lobby-btn')?.addEventListener('click', goLobby);
        document.getElementById('duel-overview-lobby-btn')?.addEventListener('click', goLobby);

        document.getElementById('duel-sync-match-btn')?.addEventListener('click', async () => {
            await loadMatches();
            render();
        });

        document.getElementById('duel-play-round-btn')?.addEventListener('click', () => {
            startTurnAction();
        });

        document.getElementById('duel-rematch-btn')?.addEventListener('click', () => {
            if (!state.activeMatch) return;
            const myRole = getMyRole(state.activeMatch);
            const oppEmail = myRole === 'p1' ? state.activeMatch.player2_email : state.activeMatch.player1_email;
            createNewDuel(oppEmail);
        });

        document.querySelectorAll('.qd-round-row[data-inspect-round]').forEach(row => {
            const rVal = row.getAttribute('data-inspect-round');
            if (!rVal) return;
            row.addEventListener('click', () => {
                const rNum = Number(rVal);
                state.inspectedRoundNum = (state.inspectedRoundNum === rNum) ? null : rNum;
                if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
                render();
            });
        });

        document.querySelectorAll('.duel-inspector-depot-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const rNum = Number(btn.getAttribute('data-r'));
                const qIdx = Number(btn.getAttribute('data-q'));
                const qObj = state.activeMatch?.match_state?.rounds?.[rNum]?.questions?.[qIdx];
                if (qObj) saveQuestionToDepot(qObj, btn);
            });
        });
    }

    function bindCategorySelectEvents() {
        bindCommonNavbarEvents();

        document.getElementById('duel-cancel-cat-btn')?.addEventListener('click', () => {
            state.viewMode = 'match_overview';
            render();
        });

        document.querySelectorAll('.qd-wheel-slice[data-cat]').forEach(slice => {
            const triggerPick = () => {
                const chosen = slice.getAttribute('data-cat');
                if (chosen) selectCategoryForRound(chosen);
            };
            slice.addEventListener('click', triggerPick);
            slice.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerPick();
                }
            });
        });
    }

    function bindPlayingQuestionEvents() {
        document.getElementById('qd-fullscreen-toggle-btn')?.addEventListener('click', () => {
            toggleDuelFullscreen();
        });
        document.querySelectorAll('.qd-answer-btn[data-opt-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-opt-idx'));
                handleAnswerSubmission(idx, false);
            });
        });
    }

    window.DuelModule = {
        init,
        openView,
        syncViewport: syncDuelViewportMetrics
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
