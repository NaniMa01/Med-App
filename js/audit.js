// ==========================================================================
// js/audit.js – Editorial Clinical Audit, Stealth Multi-Error & Active-Recall Engine (V5.0)
// Features:
// - 100 % Stealth-Sub-Chunking: Hotspots & Normaltext in identischen 2–5-Wort-Chunks
// - Zero-Tell DOM: Ungelöste Hotspots strukturell & visuell nicht von Normaltext unterscheidbar
// - Multi-Error-Support: 0 bis N Fehler + Distraktoren pro Abschnitt mit Befund-Tabs & Draft-Sync
// - Stealth-Arztbrief-Toggle: Messwert-Highlighting standardmässig AUS (kein Zahlen-Magnet)
// - Premature-Closure-Schutz ohne Spoiler der exakten verbleibenden Fehlerzahl
// - Selbstheilender Container-/Tab-Visibility-Guard, Error Boundary, Patienten-Filter & Epikrise
// ==========================================================================

(function initEditorialAuditEngine() {
    let lastUnlockedStudyId = null;
    let lastRenderedCaseId = null;
    let activePatientFilter = 'ALL'; // 'ALL' | 'patient_1' | 'patient_2' | 'patient_3'
    let sentenceHintActiveMap = {};  // { [stepIndex]: paragraphIndex }
    let activeFindingIndexMap = {};  // { [stepIndex]: hotspotIndex }
    let socraticRevealedMap = {};    // { [hsKey]: true } -> verhindert doppelten XP-Abzug
    let liveHypothesisDrafts = {};   // { [hsKey]: string } -> verhindert Textverlust bei Tabwechsel
    let draftSaveTimers = {};        // { [hsKey]: timeoutId }

    // Interne Stealth-Registry (hält Hotspot-Zuordnung aus dem ungelösten DOM heraus)
    let chunkRegistry = {};          // { [cid]: { type: 'hotspot'|'noise', stepIndex, hotspotIndex?, noiseKey? } }
    let hotspotChunkIdsMap = {};     // { [`${stepIndex}_${hotspotIndex}`]: string[] }

    const METRIC_HIGHLIGHT_STORAGE_KEY = 'medcheck_audit_highlight_metrics';

    function isMetricHighlightEnabled() {
        try {
            return localStorage.getItem(METRIC_HIGHLIGHT_STORAGE_KEY) === '1';
        } catch (_e) {
            return false;
        }
    }

    function setMetricHighlightEnabled(enabled) {
        try {
            localStorage.setItem(METRIC_HIGHLIGHT_STORAGE_KEY, enabled ? '1' : '0');
        } catch (_e) {}
    }

    function escapeAuditHtml(str) {
        return String(str || '').replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag] || tag));
    }

    function normalizeForMatch(str) {
        return String(str || '')
            .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
            .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
            .replace(/[\u2013\u2014]/g, '-')
            .replace(/\u00A0/g, ' ');
    }

    // Robuster Case-Resolver: funktioniert mit window.activeCaseData UND globalem `let activeCaseData` aus app.js
    function getActiveCase() {
        if (window.activeCaseData && typeof window.activeCaseData === 'object') {
            return window.activeCaseData;
        }
        try {
            if (typeof activeCaseData !== 'undefined' && activeCaseData && typeof activeCaseData === 'object') {
                return activeCaseData;
            }
        } catch (_e) {}
        return window.currentCase || window.activeCase || null;
    }

    function setGlobalClearedStepsCount(count) {
        window.clearedStepsCount = count;
        try {
            if (typeof clearedStepsCount !== 'undefined') {
                clearedStepsCount = count;
            }
        } catch (_e) {}
    }

    // Findet #player-container oder legt ihn als Fallback sauber in #mode-container-audit an
    function getAuditContainer() {
        let container = document.getElementById('player-container');
        if (container) return container;

        const pane = document.getElementById('mode-container-audit');
        if (pane) {
            container = pane.querySelector('#audit-container, .audit-container');
            if (container) return container;

            const created = document.createElement('div');
            created.id = 'player-container';
            pane.appendChild(created);
            return created;
        }
        return null;
    }

    function renderAuditDiagnosticBox(container, title, details) {
        if (!container) return;
        container.innerHTML = `
            <div class="feedback-box feedback-error" style="display:block; margin:12px 0;">
                <div style="font-weight:800; margin-bottom:6px;">⚠️ ${escapeAuditHtml(title)}</div>
                <div style="font-size:0.84rem; line-height:1.5; margin-bottom:10px;">${escapeAuditHtml(details)}</div>
                <button type="button" class="action-btn secondary btn-sm" onclick="window.renderTimeline()">
                    ↻ Audit erneut laden
                </button>
            </div>
        `;
    }

    // ----------------------------------------------------------------------
    // 1. PERSISTENZ (FORTSCHRITT, HOTSPOTS, NOISE & ACTIVE RECALL)
    // ----------------------------------------------------------------------
    function getDefaultAuditState() {
        return {
            clearedStepsCount: 0,
            clearedStepsMap: {},
            resolvedHotspotsMap: {},
            resolvedNoiseMap: {},
            userHypothesesMap: {},
            hypothesisRewardedMap: {},
            errorCategoryMap: {},
            aiEvaluationsMap: {},
            prematureClosureCount: 0
        };
    }

    function getAuditProgressState() {
        const caseData = getActiveCase();
        if (!caseData || !caseData.case_id || window.isSpecialtyBlindMode || typeof ProgressManager === 'undefined') {
            return getDefaultAuditState();
        }
        try {
            const rawSaved = ProgressManager.getCaseProgress(caseData.case_id)?.audit;
            const saved = (rawSaved && typeof rawSaved === 'object') ? rawSaved : {};
            return {
                clearedStepsCount: Number(saved.clearedStepsCount) || 0,
                clearedStepsMap: { ...(saved.clearedStepsMap && typeof saved.clearedStepsMap === 'object' ? saved.clearedStepsMap : {}) },
                resolvedHotspotsMap: { ...(saved.resolvedHotspotsMap && typeof saved.resolvedHotspotsMap === 'object' ? saved.resolvedHotspotsMap : {}) },
                resolvedNoiseMap: { ...(saved.resolvedNoiseMap && typeof saved.resolvedNoiseMap === 'object' ? saved.resolvedNoiseMap : {}) },
                userHypothesesMap: { ...(saved.userHypothesesMap && typeof saved.userHypothesesMap === 'object' ? saved.userHypothesesMap : {}) },
                hypothesisRewardedMap: { ...(saved.hypothesisRewardedMap && typeof saved.hypothesisRewardedMap === 'object' ? saved.hypothesisRewardedMap : {}) },
                errorCategoryMap: { ...(saved.errorCategoryMap && typeof saved.errorCategoryMap === 'object' ? saved.errorCategoryMap : {}) },
                aiEvaluationsMap: { ...(saved.aiEvaluationsMap && typeof saved.aiEvaluationsMap === 'object' ? saved.aiEvaluationsMap : {}) },
                prematureClosureCount: Number(saved.prematureClosureCount) || 0
            };
        } catch (err) {
            console.warn('[Audit] Progress-State korrupt, nutze Fallback:', err);
            return getDefaultAuditState();
        }
    }

    function saveAuditProgressState(partialAuditState) {
        const caseData = getActiveCase();
        if (!caseData || !caseData.case_id || window.isSpecialtyBlindMode || typeof ProgressManager === 'undefined') {
            return;
        }
        try {
            const current = getAuditProgressState();
            const nextState = {
                ...current,
                ...partialAuditState,
                clearedStepsMap: { ...current.clearedStepsMap, ...(partialAuditState.clearedStepsMap || {}) },
                resolvedHotspotsMap: { ...current.resolvedHotspotsMap, ...(partialAuditState.resolvedHotspotsMap || {}) },
                resolvedNoiseMap: { ...current.resolvedNoiseMap, ...(partialAuditState.resolvedNoiseMap || {}) },
                userHypothesesMap: { ...current.userHypothesesMap, ...(partialAuditState.userHypothesesMap || {}) },
                hypothesisRewardedMap: { ...current.hypothesisRewardedMap, ...(partialAuditState.hypothesisRewardedMap || {}) },
                errorCategoryMap: { ...current.errorCategoryMap, ...(partialAuditState.errorCategoryMap || {}) },
                aiEvaluationsMap: { ...current.aiEvaluationsMap, ...(partialAuditState.aiEvaluationsMap || {}) }
            };
            ProgressManager.saveCaseState(caseData.case_id, { audit: nextState });
        } catch (err) {
            console.warn('[Audit] Progress konnte nicht gespeichert werden:', err);
        }
    }

    // ----------------------------------------------------------------------
    // 2. KLINISCHER MESSWERT-HIGHLIGHTER (OPTIONAL & 100 % SAFARI-SICHER)
    // ----------------------------------------------------------------------
    function formatClinicalNumbersInHtml(escapedText, forceEnable = null) {
        const active = forceEnable !== null ? forceEnable : isMetricHighlightEnabled();
        if (!active) return escapedText;

        const pattern = /(^|[^A-Za-zÄÖÜäöüß0-9_#])((?:≥|≤|&gt;|&lt;)\s*\d+(?:[.,]\d+)?|\d{2,3}\/\d{2,3}\s*mmHg|\d+(?:[.,]\d+)?\s*(?:mg\/dl|mg\/m²|mmol\/l|µmol\/l|nmol\/l|pmol\/l|g\/dl|µg\/l|ng\/ml|pg\/ml|IU\/l|U\/l|G\/l|T\/l|mmHg|Gy|\/min|bpm|°C|kg\/m²|mg|g|µg|ml|IE|fl|pg|cm|mm|%|Segmente?|Segment|Jahre|J\.)|pH\s*\d+[.,]\d+|(?:Th|[CTLS])\d{1,2})(?![A-Za-zÄÖÜäöüß0-9_])/g;
        return escapedText.replace(pattern, '$1<span class="audit-clinical-metric">$2</span>');
    }

    // ----------------------------------------------------------------------
    // 3. STEALTH-SUB-CHUNKING & VERLUSTFREIER KLAUSEL-/ABSATZ-PARSER
    // ----------------------------------------------------------------------
    function findPhraseRangesInText(cleanText, normCleanText, phrase) {
        const matches = [];
        const cleanPhrase = String(phrase || '').replace(/^\[|\]$/g, '').trim();
        if (!cleanPhrase) return matches;

        const normPhrase = normalizeForMatch(cleanPhrase);
        let searchStart = 0;

        while (searchStart < normCleanText.length) {
            let foundPos = normCleanText.indexOf(normPhrase, searchStart);
            if (foundPos === -1) {
                foundPos = normCleanText.toLowerCase().indexOf(normPhrase.toLowerCase(), searchStart);
            }
            if (foundPos === -1) break;

            const foundEnd = foundPos + normPhrase.length;
            matches.push({ start: foundPos, end: foundEnd });
            searchStart = foundEnd;
        }

        // Whitespace-toleranter Fallback, falls im JSON doppelte Leerzeichen/Zeilenumbrüche vorkommen
        if (matches.length === 0) {
            const escapedTokens = normPhrase
                .split(/\s+/)
                .filter(Boolean)
                .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            if (escapedTokens.length > 0) {
                const flexRegex = new RegExp(escapedTokens.join('\\s+'), 'gi');
                let m;
                while ((m = flexRegex.exec(normCleanText)) !== null) {
                    if (m[0].length === 0) break;
                    matches.push({ start: m.index, end: m.index + m[0].length });
                }
            }
        }

        return matches;
    }

    function splitIntoNaturalClauses(text, maxWords = 5) {
        if (!text || !text.trim()) return [];

        const tokens = text.trim().split(/\s+/);
        const conjunctions = new Set([
            'und', 'oder', 'sowie', 'während', 'sodass', 'da', 'weil',
            'obwohl', 'jedoch', 'aber', 'denn', 'wobei', 'woraufhin', 'zumal',
            'sondern', 'indem', 'falls', 'sofern', 'trotz', 'mittels'
        ]);

        const clauses = [];
        let currentWords = [];

        for (let i = 0; i < tokens.length; i++) {
            const word = tokens[i];
            const cleanWord = word.toLowerCase().replace(/[^a-zäöüß]/g, '');

            if (conjunctions.has(cleanWord) && currentWords.length >= 3) {
                clauses.push(currentWords.join(' '));
                currentWords = [word];
                continue;
            }

            currentWords.push(word);

            const endsWithPunct = /[,;:.!?]$/.test(word);
            const remainingWords = tokens.length - 1 - i;

            if (endsWithPunct || (currentWords.length >= maxWords && remainingWords >= 2)) {
                clauses.push(currentWords.join(' '));
                currentWords = [];
            }
        }

        if (currentWords.length > 0) {
            if (clauses.length > 0 && currentWords.length === 1 && !/[,;:.!?]$/.test(clauses[clauses.length - 1])) {
                clauses[clauses.length - 1] += ' ' + currentWords[0];
            } else {
                clauses.push(currentWords.join(' '));
            }
        }

        return clauses;
    }

    function parseParagraphIntoSegments(paragraphText, hotspots = []) {
        if (!paragraphText) return [];

        const cleanText = String(paragraphText).replace(/\[([^\]]+)\]/g, '$1');
        const normCleanText = normalizeForMatch(cleanText);

        const ranges = [];
        (Array.isArray(hotspots) ? hotspots : []).forEach((hs, idx) => {
            if (!hs || !hs.phrase) return;
            const foundList = findPhraseRangesInText(cleanText, normCleanText, hs.phrase);
            foundList.forEach(({ start, end }) => {
                const overlaps = ranges.some(r => !(end <= r.start || start >= r.end));
                if (!overlaps) {
                    ranges.push({
                        start,
                        end,
                        hotspotIndex: idx,
                        text: cleanText.slice(start, end)
                    });
                } else {
                    console.warn(`[Audit] Überlappender Hotspot #${idx} übersprungen:`, hs.phrase);
                }
            });
        });

        ranges.sort((a, b) => a.start - b.start);

        const blocks = [];
        let cursor = 0;

        ranges.forEach(r => {
            if (r.start > cursor) {
                blocks.push({ type: 'plain', text: cleanText.slice(cursor, r.start) });
            }
            blocks.push({
                type: 'hotspot',
                text: r.text,
                hotspotIndex: r.hotspotIndex
            });
            cursor = r.end;
        });

        if (cursor < cleanText.length) {
            blocks.push({ type: 'plain', text: cleanText.slice(cursor) });
        }

        const finalSegments = [];

        blocks.forEach(block => {
            if (block.type === 'hotspot') {
                // STEALTH-SUB-CHUNKING: Auch Hotspots werden nach identischen Regeln in 2–5-Wort-Chunks zerlegt!
                const subClauses = splitIntoNaturalClauses(block.text, 5);
                if (subClauses.length > 0) {
                    subClauses.forEach(clause => {
                        if (clause.trim().length > 0) {
                            finalSegments.push({
                                text: clause.trim(),
                                isHotspot: true,
                                hotspotIndex: block.hotspotIndex
                            });
                        }
                    });
                } else if (block.text.trim()) {
                    finalSegments.push({
                        text: block.text.trim(),
                        isHotspot: true,
                        hotspotIndex: block.hotspotIndex
                    });
                }
            } else {
                let textToChunk = block.text;
                const leadingPunctMatch = textToChunk.match(/^([.,;:!?]+)(\s*)/);
                if (leadingPunctMatch && finalSegments.length > 0) {
                    finalSegments[finalSegments.length - 1].text += leadingPunctMatch[1];
                    textToChunk = textToChunk.slice(leadingPunctMatch[0].length);
                }

                const clauses = splitIntoNaturalClauses(textToChunk, 5);
                clauses.forEach(clause => {
                    if (clause.trim().length > 0) {
                        finalSegments.push({
                            text: clause.trim(),
                            isHotspot: false,
                            hotspotIndex: null
                        });
                    }
                });
            }
        });

        if (finalSegments.length === 0 && cleanText.trim()) {
            return [{ text: cleanText.trim(), isHotspot: false, hotspotIndex: null }];
        }

        return finalSegments;
    }

    // 100 % verlustfreier Satz-/Absatz-Splitter (schützt Abkürzungen, Ordinalzahlen & Hotspots)
    function splitStepIntoEditorialParagraphs(rawText, hotspots = []) {
        if (!rawText) return [];

        const textString = Array.isArray(rawText) ? rawText.join('\n\n') : String(rawText);
        const normalizedRaw = textString
            .replace(/\r\n/g, '\n')
            .replace(/\\n/g, '\n')
            .replace(/^Patient\s*\d+\s*\n+/i, '')
            .trim();

        if (!normalizedRaw) return [];

        const explicitParagraphs = normalizedRaw
            .split(/\n\s*\n|<br\s*\/?>\s*<br\s*\/?>/i)
            .map(p => p.trim())
            .filter(Boolean);

        let paragraphs = [];

        if (explicitParagraphs.length > 1) {
            paragraphs = explicitParagraphs;
        } else {
            const singleBlock = explicitParagraphs[0] || normalizedRaw;
            const words = singleBlock.split(/\s+/).filter(Boolean);

            const abbrevPattern = /^(?:[A-ZÄÖÜa-zäöüß]|ca|bzw|inkl|ggf|evtl|sog|vgl|mind|max|Nr|Abb|Tab|Dr|Prof|med|St|Lig|Art|Proc|Gl|etc|usw|o\.ä|z\.B|u\.a|d\.h|v\.a|s\.o|s\.u|i\.v|i\.m|s\.c|p\.o|p\.i)\.$/i;
            const ordinalPattern = /^\d+\.$/;
            const nextStartsSentence = /^[A-ZÄÖÜ0-9"„(]/;

            const sentences = [];
            let current = [];

            for (let i = 0; i < words.length; i++) {
                const word = words[i];
                current.push(word);

                const isSentenceEndPunct = /[.!?]["”»)\]]*$/.test(word);
                if (!isSentenceEndPunct) continue;

                const strippedWord = word.replace(/["”»)\]]+$/, '');
                const isAbbrev = abbrevPattern.test(strippedWord);
                const isOrdinal = ordinalPattern.test(strippedWord);
                const nextWord = words[i + 1];
                const looksLikeNewSentence = !nextWord || nextStartsSentence.test(nextWord);

                if (!isAbbrev && !isOrdinal && looksLikeNewSentence && current.length >= 4) {
                    sentences.push(current.join(' '));
                    current = [];
                }
            }

            if (current.length > 0) {
                if (sentences.length > 0 && current.length < 3) {
                    sentences[sentences.length - 1] += ' ' + current.join(' ');
                } else {
                    sentences.push(current.join(' '));
                }
            }

            if (sentences.length <= 2) {
                paragraphs = [singleBlock];
            } else {
                for (let i = 0; i < sentences.length; i += 2) {
                    paragraphs.push(sentences.slice(i, i + 2).join(' '));
                }
            }
        }

        // Hotspot-Boundary-Schutz: Falls ein Hotspot über zwei Absätze getrennt wurde, zusammenführen
        if (paragraphs.length > 1 && Array.isArray(hotspots) && hotspots.length > 0) {
            const merged = [paragraphs[0]];
            for (let i = 1; i < paragraphs.length; i++) {
                const prev = merged[merged.length - 1];
                const curr = paragraphs[i];
                const combined = `${prev} ${curr}`;
                const normPrev = normalizeForMatch(prev.replace(/\[([^\]]+)\]/g, '$1')).toLowerCase();
                const normCurr = normalizeForMatch(curr.replace(/\[([^\]]+)\]/g, '$1')).toLowerCase();
                const normCombined = normalizeForMatch(combined.replace(/\[([^\]]+)\]/g, '$1')).toLowerCase();

                const spansBoundary = hotspots.some(hs => {
                    if (!hs || !hs.phrase) return false;
                    const p = normalizeForMatch(String(hs.phrase).replace(/^\[|\]$/g, '').trim()).toLowerCase();
                    if (!p) return false;
                    return !normPrev.includes(p) && !normCurr.includes(p) && normCombined.includes(p);
                });

                if (spansBoundary) {
                    merged[merged.length - 1] = combined;
                } else {
                    merged.push(curr);
                }
            }
            paragraphs = merged;
        }

        return paragraphs.length > 0 ? paragraphs : [normalizedRaw];
    }

    // ----------------------------------------------------------------------
    // 4. STYLESHEET (UNIFORM STEALTH + MULTI-FINDING-TABS + DARK/LIGHT MODE)
    // ----------------------------------------------------------------------
    function injectAuditEnhancementStyles() {
        if (document.getElementById('mc-audit-v5-styles')) return;
        const style = document.createElement('style');
        style.id = 'mc-audit-v5-styles';
        style.textContent = `
            /* Schutz vor EditorialScrollEngine & versehentlichem Ausblenden */
            #player-container,
            #player-container .audit-step-container,
            #player-container .audit-step-container.scroll-reveal-item,
            #player-container .audit-editorial-body,
            #player-container .audit-paragraph {
                opacity: 1 !important;
                transform: none !important;
                visibility: visible !important;
            }
            #player-container .audit-editorial-body {
                display: block !important;
                color: var(--text-main, #f1f5f9);
            }
            #player-container .audit-paragraph {
                display: block !important;
                margin: 0 0 12px 0;
                line-height: 1.74;
                font-size: 0.95rem;
                color: var(--text-main, #f1f5f9);
            }
            #player-container .audit-paragraph:last-child {
                margin-bottom: 0;
            }
            /* Uniform Stealth Chunk: 100 % identisches Verhalten für Fehler, Distraktoren & Normaltext */
            #player-container .audit-stealth-chunk {
                opacity: 1;
                visibility: visible;
                cursor: pointer;
                border-radius: 4px;
                padding: 1px 2px;
                margin: 0 -1px;
                transition: background-color 0.14s ease, color 0.14s ease;
                text-decoration: none;
            }
            #player-container .audit-stealth-chunk:hover,
            #player-container .audit-stealth-chunk:focus-visible {
                background: rgba(148, 163, 184, 0.14);
                outline: none;
            }
            html[data-theme="daylight"] #player-container .audit-stealth-chunk:hover,
            html[data-theme="tropical"] #player-container .audit-stealth-chunk:hover {
                background: rgba(15, 23, 42, 0.08);
            }
            /* Aktiver Befund-Fokus bei bereits aufgedeckten Multi-Hotspots */
            #player-container .audit-stealth-chunk.is-active-finding {
                box-shadow: 0 0 0 1.5px rgba(56, 189, 248, 0.7);
            }
            .audit-patient-triage-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 8px;
                margin-bottom: 14px;
                padding: 9px 13px;
                border-radius: 12px;
                background: var(--surface-secondary, rgba(15, 23, 42, 0.55));
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.2));
            }
            .audit-patient-pills {
                display: flex;
                gap: 6px;
                flex-wrap: wrap;
                align-items: center;
            }
            .audit-patient-pill {
                padding: 5px 11px;
                border-radius: 8px;
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.25));
                background: transparent;
                color: var(--text-muted, #94a3b8);
                font-size: 0.75rem;
                font-weight: 700;
                cursor: pointer;
                transition: all 0.15s ease;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .audit-patient-pill.active {
                background: var(--badge-primary-bg, rgba(2, 132, 199, 0.2));
                border-color: var(--accent-blue, #38bdf8);
                color: var(--text-main, #f8fafc);
            }
            .audit-patient-pill.is-done {
                border-color: rgba(16, 185, 129, 0.55);
            }
            .audit-clinical-metric {
                font-family: 'JetBrains Mono', monospace;
                font-size: 0.88em;
                font-weight: 600;
                color: var(--accent-cyan, #38bdf8);
                background: rgba(56, 189, 248, 0.09);
                padding: 0 4px;
                border-radius: 4px;
            }
            html[data-theme="daylight"] .audit-clinical-metric,
            html[data-theme="tropical"] .audit-clinical-metric {
                color: #0369a1;
                background: rgba(2, 132, 199, 0.11);
            }
            .audit-step-status-strip {
                display: flex;
                align-items: center;
                gap: 6px;
                flex-wrap: wrap;
                font-size: 0.72rem;
                font-weight: 700;
            }
            .audit-error-badge {
                background: rgba(239, 68, 68, 0.16);
                color: #fca5a5;
                border: 1px solid rgba(239, 68, 68, 0.35);
            }
            html[data-theme="daylight"] .audit-error-badge,
            html[data-theme="tropical"] .audit-error-badge {
                background: #fee2e2;
                color: #991b1b;
                border-color: #fca5a5;
            }
            .audit-paragraph.is-focus-sentence {
                background: rgba(245, 158, 11, 0.08);
                border-left: 3px solid #f59e0b;
                padding: 8px 12px;
                border-radius: 8px;
                transition: background 0.25s ease;
            }
            /* Multi-Finding Switcher im Feedback-Panel */
            .audit-finding-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-bottom: 10px;
                padding-bottom: 8px;
                border-bottom: 1px solid var(--card-border, rgba(148, 163, 184, 0.2));
            }
            .audit-finding-tab {
                font-size: 0.72rem;
                font-weight: 700;
                padding: 4px 9px;
                border-radius: 7px;
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.28));
                background: rgba(15, 23, 42, 0.35);
                color: var(--text-muted, #94a3b8);
                cursor: pointer;
                transition: all 0.15s ease;
            }
            html[data-theme="daylight"] .audit-finding-tab,
            html[data-theme="tropical"] .audit-finding-tab {
                background: rgba(15, 23, 42, 0.04);
                color: #475569;
            }
            .audit-finding-tab.active {
                background: var(--badge-primary-bg, rgba(2, 132, 199, 0.22));
                border-color: var(--accent-blue, #38bdf8);
                color: var(--text-main, #f8fafc);
            }
            html[data-theme="daylight"] .audit-finding-tab.active,
            html[data-theme="tropical"] .audit-finding-tab.active {
                color: #0f172a;
            }
            .audit-finding-tab.is-corrected {
                border-color: rgba(16, 185, 129, 0.55);
            }
            .audit-recall-box {
                margin-top: 10px;
                padding: 11px 13px;
                border-radius: 10px;
                background: rgba(15, 23, 42, 0.45);
                border: 1px dashed rgba(56, 189, 248, 0.35);
            }
            html[data-theme="daylight"] .audit-recall-box,
            html[data-theme="tropical"] .audit-recall-box {
                background: rgba(2, 132, 199, 0.05);
            }
            .audit-recall-input {
                width: 100%;
                margin-top: 6px;
                padding: 8px 10px;
                border-radius: 8px;
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.3));
                background: var(--surface-primary, rgba(6, 9, 19, 0.8));
                color: var(--text-main, #f8fafc);
                font-size: 0.82rem;
                font-family: inherit;
                resize: vertical;
                min-height: 54px;
            }
            .audit-errcat-row {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: 8px;
            }
            .audit-errcat-chip {
                font-size: 0.71rem;
                font-weight: 700;
                padding: 4px 9px;
                border-radius: 999px;
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.28));
                background: transparent;
                color: var(--text-muted, #94a3b8);
                cursor: pointer;
                transition: all 0.15s ease;
            }
            .audit-errcat-chip.selected {
                background: var(--badge-primary-bg, rgba(2, 132, 199, 0.2));
                border-color: var(--accent-blue, #38bdf8);
                color: var(--text-main, #f8fafc);
            }
            .audit-ai-eval-box {
                margin-top: 8px;
                padding: 9px 12px;
                border-radius: 8px;
                background: rgba(56, 189, 248, 0.1);
                border-left: 3px solid var(--accent-cyan, #38bdf8);
                font-size: 0.81rem;
                line-height: 1.5;
                color: var(--text-main, #f8fafc);
            }
            .audit-epikrise-card {
                margin-top: 20px;
                padding: 18px;
                border-radius: 14px;
                background: var(--surface-secondary, rgba(15, 23, 42, 0.75));
                border: 1px solid rgba(16, 185, 129, 0.38);
            }
            .audit-epikrise-row {
                padding: 11px 13px;
                border-radius: 10px;
                background: var(--surface-primary, rgba(6, 9, 19, 0.65));
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.18));
                margin-top: 8px;
                font-size: 0.82rem;
                line-height: 1.5;
            }
            .audit-epikrise-wrong {
                color: #fca5a5;
                margin-bottom: 4px;
            }
            .audit-epikrise-right {
                color: #6ee7b7;
            }
            html[data-theme="daylight"] .audit-epikrise-wrong,
            html[data-theme="tropical"] .audit-epikrise-wrong {
                color: #b91c1c;
            }
            html[data-theme="daylight"] .audit-epikrise-right,
            html[data-theme="tropical"] .audit-epikrise-right {
                color: #065f46;
            }
            .audit-unlocked-rad {
                animation: pulseSuccess 0.5s var(--ease-spring) both;
                border-color: #10b981 !important;
            }
        `;
        document.head.appendChild(style);
    }

    // ----------------------------------------------------------------------
    // 5. HILFSFUNKTIONEN (DOM-MAPPING, PATIENTEN-GRUPPEN & EPIKRISE)
    // ----------------------------------------------------------------------
    function getHotspotElements(stepIndex, hotspotIndex) {
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const cids = hotspotChunkIdsMap[hsKey] || [];
        const els = [];
        cids.forEach(cid => {
            const el = document.querySelector(`[data-cid="${cid}"]`);
            if (el) els.push(el);
        });
        return els;
    }

    function markActiveFindingElements(stepIndex, activeHotspotIndex) {
        const stepEl = document.getElementById(`audit-step-${stepIndex}`);
        if (!stepEl) return;
        stepEl.querySelectorAll('.is-active-finding').forEach(el => el.classList.remove('is-active-finding'));
        if (activeHotspotIndex !== null && activeHotspotIndex !== undefined) {
            getHotspotElements(stepIndex, activeHotspotIndex).forEach(el => el.classList.add('is-active-finding'));
        }
    }

    function getSafeRadLinks(caseData) {
        try {
            if (window.RadiopaediaLinkEngine && typeof window.RadiopaediaLinkEngine.getLinksForCase === 'function') {
                const res = window.RadiopaediaLinkEngine.getLinksForCase(caseData);
                if (Array.isArray(res)) return res;
            }
        } catch (radErr) {
            console.warn('[Audit] RadiopaediaLinkEngine.getLinksForCase übersprungen:', radErr);
        }
        return [];
    }

    function buildStepStatusBadgesHtml(stepIndex, caseData, auditState, radLinks = null) {
        const step = caseData?.timeline?.[stepIndex];
        if (!step) return '';

        const hotspots = Array.isArray(step.hotspots) ? step.hotspots : [];
        const clearedMap = auditState.clearedStepsMap || {};
        const resolvedHsMap = auditState.resolvedHotspotsMap || {};
        const resolvedNoiseMap = auditState.resolvedNoiseMap || {};
        const isStepCleared = !!clearedMap[stepIndex];

        let foundErrorsCount = 0;
        let unfoundErrorsCount = 0;
        hotspots.forEach((hs, hIdx) => {
            const st = resolvedHsMap[`${stepIndex}_${hIdx}`];
            if (hs && hs.is_error) {
                if (st === 'signal' || st === 'corrected') foundErrorsCount++;
                else unfoundErrorsCount++;
            }
        });

        const stepNoisePrefix = `${stepIndex}_`;
        const stepNoiseCount = Object.keys(resolvedNoiseMap).filter(k => k.startsWith(stepNoisePrefix) && resolvedNoiseMap[k]).length;

        const links = Array.isArray(radLinks) ? radLinks : getSafeRadLinks(caseData);
        const stepRadLinks = links.filter(l => l && l.stepIndex !== null && l.stepIndex !== undefined && Number(l.stepIndex) === stepIndex);
        const stepRadHtml = stepRadLinks.map(link => {
            const isJustUnlocked = lastUnlockedStudyId && String(link.id) === String(lastUnlockedStudyId);
            return `
                <a href="${escapeAuditHtml(link.url)}" target="_blank" rel="noopener noreferrer" class="mc-rad-link-pill ${isJustUnlocked ? 'audit-unlocked-rad' : ''}" title="${escapeAuditHtml(link.note || link.url)}">
                    🩻 ${escapeAuditHtml(link.modality)}: ${escapeAuditHtml(link.title)} ↗
                </a>
            `;
        }).join('');

        const focusAssistBtnHtml = (!isStepCleared && unfoundErrorsCount > 0 && stepNoiseCount >= 3)
            ? `<button type="button" class="ghost-tool-btn" style="font-size:0.7rem; padding:3px 8px; border-color:rgba(245,158,11,0.45); color:#f59e0b;"
                       onclick="window.activateOberarztFocus(${stepIndex})"
                       title="Grenzt die Passage mit einem unentdeckten Fehler ein">
                   🔍 Oberarzt-Fokus
               </button>`
            : '';

        return `
            ${stepRadHtml}
            ${focusAssistBtnHtml}
            ${foundErrorsCount > 0 ? `<span class="case-status-pill audit-error-badge">🚨 ${foundErrorsCount} Fehler enttarnt</span>` : ''}
            ${isStepCleared ? `<span class="case-status-pill status-solved">✓ Validiert</span>` : ''}
        `;
    }

    function updateStepHeaderStatus(stepIndex) {
        const strip = document.getElementById(`audit-status-strip-${stepIndex}`);
        const caseData = getActiveCase();
        if (!strip || !caseData) return;
        strip.innerHTML = buildStepStatusBadgesHtml(stepIndex, caseData, getAuditProgressState());
    }

    function applyFocusHighlightToDom(stepIndex) {
        const stepEl = document.getElementById(`audit-step-${stepIndex}`);
        if (!stepEl) return;
        const targetParaIdx = sentenceHintActiveMap[stepIndex];
        const paragraphs = stepEl.querySelectorAll('.audit-paragraph');
        paragraphs.forEach((pEl, idx) => {
            if (targetParaIdx !== undefined && targetParaIdx === idx) {
                pEl.classList.add('is-focus-sentence');
            } else {
                pEl.classList.remove('is-focus-sentence');
            }
        });
    }

    function extractStepPatientId(step) {
        if (!step || typeof step !== 'object') return null;
        if (step.patient_id) return String(step.patient_id).trim();
        const phaseStr = String(step.phase || '');
        const match = phaseStr.match(/Patient\s*\d+/i);
        return match ? match[0].toLowerCase().replace(/\s+/, '_') : null;
    }

    function detectPatientGroups(timeline, clearedMap) {
        const groups = {};
        (Array.isArray(timeline) ? timeline : []).forEach((step, idx) => {
            const rawPid = extractStepPatientId(step);
            if (!rawPid) return;
            if (!groups[rawPid]) {
                const numMatch = rawPid.match(/\d+/);
                groups[rawPid] = {
                    id: rawPid,
                    label: numMatch ? `Patient ${numMatch[0]}` : rawPid,
                    total: 0,
                    cleared: 0
                };
            }
            groups[rawPid].total += 1;
            if (clearedMap[idx]) groups[rawPid].cleared += 1;
        });
        return Object.values(groups);
    }

    function getSynthesisText(hs) {
        if (!hs || typeof hs !== 'object') return 'Keine detaillierte Synthese hinterlegt.';
        return hs.correct_pathophysiology
            || hs.synthesis
            || hs.correction
            || hs.solution
            || hs.pathophysiology
            || hs.feedback
            || 'Keine detaillierte Synthese hinterlegt.';
    }

    function buildFindingTabsHtml(stepIndex, activeHsIndex = null) {
        const step = getActiveCase()?.timeline?.[stepIndex];
        if (!step || !Array.isArray(step.hotspots)) return '';

        const resolvedHsMap = getAuditProgressState().resolvedHotspotsMap || {};
        const resolvedEntries = [];
        let errorCounter = 0;
        let distractorCounter = 0;

        step.hotspots.forEach((hs, idx) => {
            if (!hs) return;
            const status = resolvedHsMap[`${stepIndex}_${idx}`];
            if (!status) return;
            if (hs.is_error) {
                errorCounter++;
                resolvedEntries.push({
                    idx,
                    status,
                    isError: true,
                    label: `🚨 Fehler ${errorCounter}${status === 'corrected' ? ' ✓' : ''}`
                });
            } else {
                distractorCounter++;
                resolvedEntries.push({
                    idx,
                    status,
                    isError: false,
                    label: `ℹ️ Distraktor ${distractorCounter}`
                });
            }
        });

        if (resolvedEntries.length <= 1) return '';

        return `
            <div class="audit-finding-tabs" role="tablist" aria-label="Entdeckte Stellen in diesem Abschnitt">
                ${resolvedEntries.map(entry => `
                    <button type="button"
                            role="tab"
                            class="audit-finding-tab ${activeHsIndex === entry.idx ? 'active' : ''} ${entry.status === 'corrected' ? 'is-corrected' : ''}"
                            onclick="window.focusAuditFinding(${stepIndex}, ${entry.idx})">
                        ${escapeAuditHtml(entry.label)}
                    </button>
                `).join('')}
            </div>
        `;
    }

    function buildEpikriseSummaryHtml(timeline, clearedMap, resolvedHsMap, userHypothesesMap, prematureClosureCount) {
        const solvedErrors = [];
        (Array.isArray(timeline) ? timeline : []).forEach((step, stepIdx) => {
            if (!step || !Array.isArray(step.hotspots)) return;
            step.hotspots.forEach((hs, hsIdx) => {
                if (!hs || !hs.is_error) return;
                const hsKey = `${stepIdx}_${hsIdx}`;
                const status = resolvedHsMap[hsKey];
                if (status === 'signal' || status === 'corrected' || clearedMap[stepIdx]) {
                    solvedErrors.push({
                        stepIndex: stepIdx,
                        hotspotIndex: hsIdx,
                        stepNum: stepIdx + 1,
                        phase: step.phase || `Abschnitt ${stepIdx + 1}`,
                        wrongPhrase: hs.phrase || '',
                        userHypothesis: liveHypothesisDrafts[hsKey] || userHypothesesMap[hsKey] || '',
                        correction: getSynthesisText(hs)
                    });
                }
            });
        });

        if (solvedErrors.length === 0) return '';

        const totalSteps = timeline.length;
        const clearedTotal = Object.keys(clearedMap).filter(k => clearedMap[k]).length;

        return `
            <section class="audit-epikrise-card">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <div>
                        <div style="font-size:0.68rem; font-weight:800; color:var(--color-symptom, #10b981); text-transform:uppercase; letter-spacing:0.06em;">
                            📋 KLINISCHE VISITE & FEHLER-EPIKRISE
                        </div>
                        <h4 style="margin:2px 0 0 0; font-size:0.95rem; color:var(--text-main);">
                            Aufgedeckte Fallstricke & Pathophysiologische Korrekturen (${solvedErrors.length})
                        </h4>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        ${prematureClosureCount > 0 ? `
                            <span class="case-status-pill audit-error-badge" title="Voreilige Abschnittsfreigaben trotz unentdeckter Fehler">
                                ⚠️ ${prematureClosureCount}× Premature Closure
                            </span>
                        ` : ''}
                        <span class="case-status-pill ${clearedTotal === totalSteps ? 'status-solved' : 'status-progress'}">
                            ${clearedTotal}/${totalSteps} Abschnitte validiert
                        </span>
                        <button type="button" class="ghost-tool-btn" style="font-size:0.72rem; padding:4px 10px;"
                                onclick="window.saveAllAuditErrorsToDepot(this)">
                            📌 Alle ins Lern-Depot
                        </button>
                    </div>
                </div>
                ${solvedErrors.map(err => `
                    <div class="audit-epikrise-row">
                        <div style="font-size:0.72rem; font-weight:800; color:var(--text-muted); margin-bottom:3px;">
                            Abschnitt ${err.stepNum} · ${escapeAuditHtml(err.phase)}
                        </div>
                        <div class="audit-epikrise-wrong">
                            <strong>✕ Fehler im Bericht:</strong> „${escapeAuditHtml(err.wrongPhrase)}“
                        </div>
                        ${err.userHypothesis ? `
                            <div style="font-size:0.78rem; color:var(--accent-blue, #38bdf8); margin-bottom:4px;">
                                <strong>🧠 Deine Begründung:</strong> ${escapeAuditHtml(err.userHypothesis)}
                            </div>
                        ` : ''}
                        <div class="audit-epikrise-right">
                            <strong>✓ Korrektes Vorgehen:</strong> ${escapeAuditHtml(err.correction)}
                        </div>
                    </div>
                `).join('')}
            </section>
        `;
    }

    // ----------------------------------------------------------------------
    // 6. HAUPT-RENDERER FÜR DAS KLINISCHE AUDIT (MIT ERROR BOUNDARY)
    // ----------------------------------------------------------------------
    function renderTimeline() {
        injectAuditEnhancementStyles();
        const container = getAuditContainer();
        if (!container) {
            console.error('[Audit] Weder #player-container noch #mode-container-audit im DOM gefunden.');
            return;
        }

        const caseData = getActiveCase();
        if (!caseData) {
            renderAuditDiagnosticBox(
                container,
                'Kein aktiver Fall geladen',
                'window.activeCaseData ist aktuell leer. Bitte öffne einen Fall über das Dashboard oder stelle sicher, dass loadCaseById() window.activeCaseData setzt.'
            );
            return;
        }

        try {
            const currentCaseId = caseData.case_id || caseData.id || '__unknown__';
            if (lastRenderedCaseId !== currentCaseId) {
                lastRenderedCaseId = currentCaseId;
                activePatientFilter = 'ALL';
                sentenceHintActiveMap = {};
                activeFindingIndexMap = {};
                socraticRevealedMap = {};
                liveHypothesisDrafts = {};
            }

            if (!Array.isArray(caseData.timeline) || caseData.timeline.length === 0) {
                container.innerHTML = '<div class="feedback-box feedback-neutral" style="display:block;">Für diesen Fall sind keine Audit-Abschnitte hinterlegt.</div>';
                return;
            }

            // Frische Stealth-Registry pro Render
            chunkRegistry = {};
            hotspotChunkIdsMap = {};

            const auditState = getAuditProgressState();
            const clearedMap = auditState.clearedStepsMap || {};
            const resolvedHsMap = auditState.resolvedHotspotsMap || {};
            const resolvedNoiseMap = auditState.resolvedNoiseMap || {};
            const metricHighlightOn = isMetricHighlightEnabled();

            const clearedCount = Object.keys(clearedMap).filter(k => clearedMap[k]).length;
            setGlobalClearedStepsCount(clearedCount);

            const badge = document.getElementById('badge-mode-audit');
            if (badge) {
                badge.innerText = `${clearedCount}/${caseData.timeline.length}`;
            }

            const patientGroups = detectPatientGroups(caseData.timeline, clearedMap);
            if (activePatientFilter !== 'ALL' && !patientGroups.some(g => g.id === activePatientFilter)) {
                activePatientFilter = 'ALL';
            }

            const firstOpenStepIndex = caseData.timeline.findIndex((_, idx) => !clearedMap[idx]);

            const patientFilterButtonsHtml = patientGroups.length > 1
                ? `
                    <button type="button" class="audit-patient-pill ${activePatientFilter === 'ALL' ? 'active' : ''}"
                            onclick="window.setAuditPatientFilter('ALL')">
                        Alle (${clearedCount}/${caseData.timeline.length})
                    </button>
                    ${patientGroups.map(pg => `
                        <button type="button" class="audit-patient-pill ${activePatientFilter === pg.id ? 'active' : ''} ${pg.cleared === pg.total ? 'is-done' : ''}"
                                onclick="window.setAuditPatientFilter('${escapeAuditHtml(pg.id)}')">
                            ${pg.cleared === pg.total ? '✓ ' : ''}${escapeAuditHtml(pg.label)} (${pg.cleared}/${pg.total})
                        </button>
                    `).join('')}
                `
                : `
                    <span style="font-size:0.75rem; font-weight:700; color:var(--text-main);">
                        ${clearedCount}/${caseData.timeline.length} Abschnitte validiert
                    </span>
                `;

            const triageToolbarHtml = `
                <div class="audit-patient-triage-bar">
                    <div class="audit-patient-pills">
                        <span style="font-size:0.72rem; font-weight:800; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.05em; margin-right:4px;">
                            🏥 Stations-Akte:
                        </span>
                        ${patientFilterButtonsHtml}
                    </div>
                    <div class="audit-patient-pills">
                        <button type="button"
                                class="audit-patient-pill ${metricHighlightOn ? 'active' : ''}"
                                onclick="window.toggleAuditMetricHighlight()"
                                title="Stealth-Optik: Im Standard-Modus bleiben Messwerte neutral wie in einem echten Arztbrief">
                            ${metricHighlightOn ? '🔬 Messwerte: Markiert' : '🕶️ Arztbrief: Stealth'}
                        </button>
                        ${firstOpenStepIndex !== -1 ? `
                            <button type="button" class="audit-patient-pill"
                                    onclick="window.jumpToNextOpenAuditStep()"
                                    title="Direkt zum nächsten noch offenen Bericht springen">
                                ➔ Nächster offener
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;

            const radLinks = getSafeRadLinks(caseData);

            const stepsHtml = caseData.timeline.map((step, stepIndex) => {
                if (!step || typeof step !== 'object') return '';

                const stepPatientId = extractStepPatientId(step);
                if (activePatientFilter !== 'ALL' && stepPatientId !== activePatientFilter) {
                    return '';
                }

                const rawText = step.content || step.text || step.narrative || step.description || step.body || '';
                const hotspots = Array.isArray(step.hotspots) ? step.hotspots : [];
                const isStepCleared = !!clearedMap[stepIndex];

                let unfoundErrorsCount = 0;
                hotspots.forEach((hs, hIdx) => {
                    const st = resolvedHsMap[`${stepIndex}_${hIdx}`];
                    if (hs && hs.is_error && st !== 'signal' && st !== 'corrected') {
                        unfoundErrorsCount++;
                    }
                });

                const activeHintParaIdx = sentenceHintActiveMap[stepIndex];
                const paragraphs = splitStepIntoEditorialParagraphs(rawText, hotspots);

                const paragraphsHTML = paragraphs.length === 0
                    ? `<p class="audit-paragraph sm-upgraded" style="color:var(--text-muted);"><em>(Kein Berichtstext in diesem Abschnitt hinterlegt.)</em></p>`
                    : paragraphs.map((paraText, paraIdx) => {
                        const segments = parseParagraphIntoSegments(paraText, hotspots);

                        const spansHTML = segments.map((seg, segIdx) => {
                            const formattedSegHtml = formatClinicalNumbersInHtml(escapeAuditHtml(seg.text), metricHighlightOn);
                            const cid = `c_${stepIndex}_${paraIdx}_${segIdx}`;

                            if (seg.isHotspot) {
                                const hsKey = `${stepIndex}_${seg.hotspotIndex}`;
                                chunkRegistry[cid] = {
                                    type: 'hotspot',
                                    stepIndex,
                                    hotspotIndex: seg.hotspotIndex,
                                    paraIdx
                                };
                                if (!hotspotChunkIdsMap[hsKey]) hotspotChunkIdsMap[hsKey] = [];
                                hotspotChunkIdsMap[hsKey].push(cid);

                                const savedHsStatus = resolvedHsMap[hsKey];
                                // ZERO-TELL: Ungelöst exakt gleiche Klassen wie Normaltext!
                                let stateClasses = 'stealth-word audit-stealth-chunk';
                                if (savedHsStatus === 'signal') stateClasses += ' stealth-hotspot resolved-signal';
                                else if (savedHsStatus === 'corrected') stateClasses += ' stealth-hotspot resolved-signal resolved-corrected';
                                else if (savedHsStatus === 'noise') stateClasses += ' stealth-hotspot resolved-noise';

                                if (activeFindingIndexMap[stepIndex] === seg.hotspotIndex && savedHsStatus) {
                                    stateClasses += ' is-active-finding';
                                }

                                return `<span class="${stateClasses}" data-cid="${cid}" role="button" tabindex="0" onclick="window.handleAuditChunkClick(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.handleAuditChunkClick(this);}">${formattedSegHtml}</span>`;
                            } else {
                                const noiseKey = `${stepIndex}_${paraIdx}_${segIdx}`;
                                chunkRegistry[cid] = {
                                    type: 'noise',
                                    stepIndex,
                                    noiseKey,
                                    paraIdx
                                };
                                const isNoiseResolved = !!resolvedNoiseMap[noiseKey];
                                return `<span class="stealth-word audit-stealth-chunk ${isNoiseResolved ? 'resolved-noise' : ''}" data-cid="${cid}" role="button" tabindex="0" onclick="window.handleAuditChunkClick(this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.handleAuditChunkClick(this);}">${formattedSegHtml}</span>`;
                            }
                        }).join(' ');

                        const isHighlightedPara = (activeHintParaIdx === paraIdx && unfoundErrorsCount > 0 && !isStepCleared);
                        return `<p class="audit-paragraph sm-upgraded ${isHighlightedPara ? 'is-focus-sentence' : ''}">${spansHTML}</p>`;
                    }).join('');

                const statusBadgesHtml = `
                    <div class="audit-step-status-strip" id="audit-status-strip-${stepIndex}">
                        ${buildStepStatusBadgesHtml(stepIndex, caseData, auditState, radLinks)}
                    </div>
                `;

                const fbClass = isStepCleared ? 'feedback-box feedback-success' : 'feedback-box';
                const fbDisplay = isStepCleared ? 'block' : 'none';
                const fbInitialContent = isStepCleared
                    ? `${buildFindingTabsHtml(stepIndex, null)}<strong>Abschnitt validiert:</strong> Dieser klinische Abschnitt wurde erfolgreich auditiert. Klicke auf markierte Phrasen oder die Befund-Tabs, um jede pathophysiologische Synthese erneut einzusehen.`
                    : '';

                return `
                    <article class="audit-step-container is-in-view" id="audit-step-${stepIndex}">
                        <header class="audit-step-header" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                            <div>
                                <span class="audit-step-kicker">Abschnitt ${stepIndex + 1}</span>
                                <h3 class="audit-step-title">${escapeAuditHtml(step.phase || 'Klinischer Verlauf')}</h3>
                            </div>
                            ${statusBadgesHtml}
                        </header>

                        <div class="step-content audit-editorial-body">
                            ${paragraphsHTML}
                        </div>

                        <div class="${fbClass}" id="audit-fb-${stepIndex}" style="display:${fbDisplay};">
                            ${fbInitialContent}
                        </div>

                        <div class="audit-step-footer" id="audit-footer-${stepIndex}" style="display:${isStepCleared ? 'none' : 'flex'};">
                            <button type="button" class="action-btn secondary audit-clear-btn" id="clear-step-btn-${stepIndex}" onclick="window.clearStep(${stepIndex})">
                                Abschnitt als fachlich korrekt freigeben
                            </button>
                        </div>
                    </article>
                `;
            }).join('');

            let nextPatientBannerHtml = '';
            if (activePatientFilter !== 'ALL' && patientGroups.length > 1) {
                const currentPg = patientGroups.find(g => g.id === activePatientFilter);
                if (currentPg && currentPg.cleared === currentPg.total) {
                    const nextPg = patientGroups.find(g => g.cleared < g.total);
                    nextPatientBannerHtml = `
                        <div class="audit-patient-complete-card">
                            <div style="font-weight:800; font-size:1rem; color:var(--color-symptom, #10b981); margin-bottom:4px;">
                                ✅ Akte „${escapeAuditHtml(currentPg.label)}“ vollständig auditiert
                            </div>
                            <div style="font-size:0.84rem; color:var(--text-muted);">
                                ${nextPg ? `Weiter zur nächsten Patientenakte auf Station:` : `Alle Patientenakten dieses Falls wurden erfolgreich abgeschlossen!`}
                            </div>
                            <div class="complete-actions">
                                ${nextPg
                                    ? `<button type="button" class="action-btn btn-sm" onclick="window.setAuditPatientFilter('${escapeAuditHtml(nextPg.id)}')">Weiter zu ${escapeAuditHtml(nextPg.label)} ➔</button>`
                                    : `<button type="button" class="action-btn btn-sm" onclick="window.setAuditPatientFilter('ALL')">Gesamt-Epikrise anzeigen</button>`
                                }
                            </div>
                        </div>
                    `;
                }
            }

            const epikriseHtml = buildEpikriseSummaryHtml(
                caseData.timeline,
                clearedMap,
                resolvedHsMap,
                auditState.userHypothesesMap || {},
                auditState.prematureClosureCount || 0
            );

            container.innerHTML = triageToolbarHtml + stepsHtml + nextPatientBannerHtml + epikriseHtml;

            try {
                if (window.RadiopaediaLinkEngine && typeof window.RadiopaediaLinkEngine.refreshUI === 'function') {
                    window.RadiopaediaLinkEngine.refreshUI();
                }
            } catch (radUiErr) {
                console.warn('[Audit] RadiopaediaLinkEngine.refreshUI übersprungen:', radUiErr);
            }
        } catch (renderErr) {
            console.error('[Audit] Fehler in renderTimeline():', renderErr);
            renderAuditDiagnosticBox(
                container,
                'Fehler beim Rendern des Audits',
                `${renderErr?.message || renderErr}`
            );
        }
    }

    // ----------------------------------------------------------------------
    // 7. INTERAKTIONS-HANDLER (STEALTH-DISPATCH, MULTI-FINDING, FOKUS & CHECK)
    // ----------------------------------------------------------------------
    window.toggleAuditMetricHighlight = function() {
        const nextVal = !isMetricHighlightEnabled();
        setMetricHighlightEnabled(nextVal);
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
        renderTimeline();
    };

    window.setAuditPatientFilter = function(patientId) {
        activePatientFilter = patientId || 'ALL';
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
        renderTimeline();
    };

    window.jumpToNextOpenAuditStep = function() {
        const caseData = getActiveCase();
        if (!caseData || !Array.isArray(caseData.timeline)) return;
        const clearedMap = getAuditProgressState().clearedStepsMap || {};
        const nextIdx = caseData.timeline.findIndex((_, idx) => !clearedMap[idx]);
        if (nextIdx === -1) return;

        const targetStep = caseData.timeline[nextIdx];
        const targetPid = extractStepPatientId(targetStep);
        if (activePatientFilter !== 'ALL' && targetPid && activePatientFilter !== targetPid) {
            activePatientFilter = targetPid;
            renderTimeline();
        }
        setTimeout(() => {
            const el = document.getElementById(`audit-step-${nextIdx}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 40);
    };

    window.handleAuditChunkClick = function(el) {
        if (!el) return;
        const cid = el.getAttribute('data-cid');
        const entry = cid ? chunkRegistry[cid] : null;
        if (!entry) return;

        if (entry.type === 'hotspot') {
            window.evaluateAuditHotspot(entry.stepIndex, entry.hotspotIndex);
        } else {
            window.handleGenericChunkClick(el, entry.stepIndex, entry.noiseKey);
        }
    };

    window.focusAuditFinding = function(stepIndex, hotspotIndex) {
        window.evaluateAuditHotspot(stepIndex, hotspotIndex);
    };

    window.handleAuditHypothesisInput = function(stepIndex, hotspotIndex, value) {
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        liveHypothesisDrafts[hsKey] = value;

        if (draftSaveTimers[hsKey]) clearTimeout(draftSaveTimers[hsKey]);
        draftSaveTimers[hsKey] = setTimeout(() => {
            saveAuditProgressState({ userHypothesesMap: { [hsKey]: value.trim() } });
        }, 300);
    };

    window.activateOberarztFocus = function(stepIndex) {
        const step = getActiveCase()?.timeline?.[stepIndex];
        if (!step) return;

        const auditState = getAuditProgressState();
        const resolvedHsMap = auditState.resolvedHotspotsMap || {};
        const hotspots = Array.isArray(step.hotspots) ? step.hotspots : [];

        const nextUnfoundIdx = hotspots.findIndex((hs, idx) => {
            if (!hs || !hs.is_error) return false;
            const st = resolvedHsMap[`${stepIndex}_${idx}`];
            return st !== 'signal' && st !== 'corrected';
        });

        if (nextUnfoundIdx === -1) return;

        // Primär über chunkRegistry ermitteln (exakte Absatz-Zuordnung auch bei mehreren Fehlern)
        const cids = hotspotChunkIdsMap[`${stepIndex}_${nextUnfoundIdx}`] || [];
        let targetParaIdx = (cids.length > 0 && chunkRegistry[cids[0]]) ? chunkRegistry[cids[0]].paraIdx : -1;

        if (targetParaIdx === -1) {
            const rawText = step.content || step.text || step.narrative || step.description || step.body || '';
            const paragraphs = splitStepIntoEditorialParagraphs(rawText, hotspots);
            const normPhrase = normalizeForMatch(String(hotspots[nextUnfoundIdx].phrase || '').replace(/^\[|\]$/g, '').trim()).toLowerCase();
            targetParaIdx = paragraphs.findIndex(p => normalizeForMatch(p).toLowerCase().includes(normPhrase));
        }

        if (targetParaIdx !== -1) {
            sentenceHintActiveMap[stepIndex] = targetParaIdx;
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
            applyFocusHighlightToDom(stepIndex);
        }
    };

    window.handleGenericChunkClick = function(el, stepIndex, noiseKey = null) {
        if (!el) return;
        const auditState = getAuditProgressState();
        if (stepIndex !== undefined && auditState.clearedStepsMap[stepIndex]) return;

        if (el.classList.contains('resolved-noise') || el.classList.contains('resolved-generic')) return;
        el.classList.add('resolved-noise');

        const keyToSave = noiseKey || el.getAttribute('data-noise-key');
        if (keyToSave) {
            saveAuditProgressState({
                resolvedNoiseMap: { [keyToSave]: true }
            });
        }

        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
        if (typeof applyXpDelta === 'function') applyXpDelta(-20, 'Fehlalarm');

        // Live-Update des Status-Strips ohne offenes Feedback-Panel zu zerstören
        updateStepHeaderStatus(stepIndex);
    };

    window.clearStep = function(stepIndex) {
        const caseData = getActiveCase();
        if (!caseData || !caseData.timeline || !caseData.timeline[stepIndex]) return;

        const step = caseData.timeline[stepIndex];
        const hotspots = Array.isArray(step.hotspots) ? step.hotspots : [];
        const auditState = getAuditProgressState();
        const resolvedHsMap = auditState.resolvedHotspotsMap || {};

        const unfoundErrorHotspots = hotspots.filter((hs, i) => {
            if (!hs || !hs.is_error) return false;
            const els = getHotspotElements(stepIndex, i);
            const domResolved = els.length > 0 && els.some(el => el.classList.contains('resolved-signal'));
            const stateResolved = resolvedHsMap[`${stepIndex}_${i}`] === 'signal' || resolvedHsMap[`${stepIndex}_${i}`] === 'corrected';
            return !(domResolved || stateResolved);
        });

        const fb = document.getElementById(`audit-fb-${stepIndex}`);
        if (!fb) return;
        fb.style.display = 'block';

        if (unfoundErrorHotspots.length > 0) {
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([15, 40, 15]);
            if (typeof applyXpDelta === 'function') applyXpDelta(-100, 'Fahrlässige Freigabe');
            if (typeof trackSkill === 'function') trackSkill('Triage', false);

            saveAuditProgressState({
                prematureClosureCount: (auditState.prematureClosureCount || 0) + 1
            });

            const firstMissed = unfoundErrorHotspots[0];
            const domainHint = firstMissed.skill_tag
                ? `Prüfe insbesondere den Bereich <strong>${escapeAuditHtml(firstMissed.skill_tag)}</strong> (Kontraindikationen, Leitlinien-Abweichungen oder Diagnostik-Lücken).`
                : 'Prüfe Dosierungen, Stadien-Grenzwerte, Kontraindikationen und diagnostische Weichenstellungen im gesamten Abschnitt erneut.';

            const tabsHtml = buildFindingTabsHtml(stepIndex, null);
            markActiveFindingElements(stepIndex, null);

            // Bewusst OHNE Spoiler der exakten Anzahl verbleibender Fehler
            fb.className = 'feedback-box feedback-error';
            fb.innerHTML = `
                ${tabsHtml}
                <div class="audit-fb-title">⚠️ Freigabe abgelehnt – Premature Closure (-100 XP)</div>
                <p class="audit-fb-text">
                    In diesem Bericht sind noch <strong>unentdeckte klinische Fehler</strong> verborgen. Eine unkritische Übernahme würde den Patienten gefährden.<br>
                    <span style="font-size:0.84rem; opacity:0.9;">💡 <strong>Klinischer Hinweis:</strong> ${domainHint}</span>
                </p>
            `;
        } else {
            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(12);
            if (typeof applyXpDelta === 'function') applyXpDelta(100, 'Abschnitt validiert');
            if (typeof trackSkill === 'function') trackSkill('Diagnostik', true);

            delete sentenceHintActiveMap[stepIndex];

            const clearedStepsMap = { ...(auditState.clearedStepsMap || {}), [stepIndex]: true };
            const newClearedCount = Object.keys(clearedStepsMap).filter(k => clearedStepsMap[k]).length;
            setGlobalClearedStepsCount(newClearedCount);

            saveAuditProgressState({
                clearedStepsCount: newClearedCount,
                clearedStepsMap: clearedStepsMap
            });

            if (window.SpacedRepetitionEngine && caseData.case_id && typeof window.SpacedRepetitionEngine.logConceptSuccess === 'function') {
                window.SpacedRepetitionEngine.logConceptSuccess(caseData.case_id, 'Klinisches Audit');
            }

            if (typeof window.checkFinalCompletion === 'function') {
                window.checkFinalCompletion();
            }

            renderTimeline();

            const updatedFb = document.getElementById(`audit-fb-${stepIndex}`);
            if (updatedFb) {
                const totalErrs = hotspots.filter(hs => hs && hs.is_error).length;
                const tabsHtml = buildFindingTabsHtml(stepIndex, null);
                updatedFb.style.display = 'block';
                updatedFb.className = 'feedback-box feedback-success';
                updatedFb.innerHTML = totalErrs === 0
                    ? `${tabsHtml}<strong>Abschnitt freigegeben (+100 XP):</strong> Korrekt eingeschätzt (Null-Fehler-Kontrolle).`
                    : `${tabsHtml}<strong>Abschnitt freigegeben (+100 XP):</strong> Alle ${totalErrs} kritischen Fehler in diesem Abschnitt wurden vollständig identifiziert.`;
            }
        }
    };

    function renderActiveRecallEditorHtml(stepIndex, hotspotIndex, savedHypothesis, selectedCategory, socraticHintHtml = '') {
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const categories = [
            'Kontraindikation / Komorbidität',
            'Therapie- / Dosierungsfehler',
            'Diagnostik- / Triage-Lücke',
            'Pathophysiologie-Fehlannahme'
        ];
        const aiEvalText = getAuditProgressState().aiEvaluationsMap?.[hsKey] || '';

        return `
            ${socraticHintHtml}
            <div class="audit-recall-box">
                <label for="audit-hyp-${hsKey}" style="font-size:0.75rem; font-weight:800; color:var(--accent-cyan, #38bdf8); display:block;">
                    🧠 Active Recall (Bloom-Synthese): Warum ist diese Stelle fehlerhaft und wie lautet dein korrektes Vorgehen?
                </label>
                <div class="audit-errcat-row" role="group" aria-label="Fehlertyp einordnen">
                    ${categories.map(cat => `
                        <button type="button"
                                class="audit-errcat-chip ${selectedCategory === cat ? 'selected' : ''}"
                                onclick="window.selectAuditErrorCategory(${stepIndex}, ${hotspotIndex}, '${escapeAuditHtml(cat)}', this)">
                            ${escapeAuditHtml(cat)}
                        </button>
                    `).join('')}
                </div>
                <textarea id="audit-hyp-${hsKey}"
                          class="audit-recall-input"
                          oninput="window.handleAuditHypothesisInput(${stepIndex}, ${hotspotIndex}, this.value)"
                          placeholder="Formuliere deine klinische Korrektur in 1–2 Sätzen (+30 XP Bonus beim Abgleich)...">${escapeAuditHtml(savedHypothesis)}</textarea>
                <div id="audit-ai-eval-${hsKey}">
                    ${aiEvalText ? `<div class="audit-ai-eval-box"><strong>🩺 Oberarzt-Feedback:</strong> ${escapeAuditHtml(aiEvalText)}</div>` : ''}
                </div>
            </div>
            <div class="audit-fb-actions" style="margin-top:10px;">
                ${!socraticHintHtml ? `
                    <button type="button" class="action-btn secondary" onclick="window.revealHint(${stepIndex}, ${hotspotIndex})">
                        Sokratischen Impuls anzeigen (-50 XP)
                    </button>
                ` : ''}
                <button type="button" class="action-btn secondary" onclick="window.evaluateAuditHypothesisWithAI(${stepIndex}, ${hotspotIndex}, this)">
                    🩺 Oberarzt-Check (KI)
                </button>
                <button type="button" class="action-btn" onclick="window.revealSynthesis(${stepIndex}, ${hotspotIndex}, true)">
                    Synthese & Musterlösung abgleichen
                </button>
            </div>
        `;
    }

    function buildSocraticBlockHtml(hs) {
        const explanationText = hs.socratic_trap || hs.explanation || hs.feedback || 'Überlege, welche pathophysiologischen Mechanismen in dieser Konstellation greifen.';
        return `
            <div style="padding:10px 12px; border-radius:8px; background:rgba(245,158,11,0.12); border-left:3px solid #f59e0b; margin-bottom:10px;">
                <div class="audit-fb-title" style="margin-bottom:4px;">💡 Sokratischer Impuls (-50 XP)</div>
                <p class="audit-fb-text">${escapeAuditHtml(explanationText)}</p>
            </div>
        `;
    }

    window.selectAuditErrorCategory = function(stepIndex, hotspotIndex, category, btnEl) {
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        saveAuditProgressState({ errorCategoryMap: { [hsKey]: category } });
        if (btnEl && btnEl.parentElement) {
            btnEl.parentElement.querySelectorAll('.audit-errcat-chip').forEach(b => b.classList.remove('selected'));
            btnEl.classList.add('selected');
        }
        if (typeof window.triggerHaptic === 'function') window.triggerHaptic(5);
    };

    window.evaluateAuditHypothesisWithAI = async function(stepIndex, hotspotIndex, btnEl) {
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const inputEl = document.getElementById(`audit-hyp-${hsKey}`);
        const outputEl = document.getElementById(`audit-ai-eval-${hsKey}`);
        const hs = getActiveCase()?.timeline?.[stepIndex]?.hotspots?.[hotspotIndex];
        if (!inputEl || !outputEl || !hs) return;

        const hypothesis = inputEl.value.trim();
        if (hypothesis.length < 6) {
            outputEl.innerHTML = `<div class="audit-ai-eval-box">Bitte formuliere zuerst eine kurze klinische Begründung im Textfeld oben.</div>`;
            inputEl.focus();
            return;
        }

        liveHypothesisDrafts[hsKey] = hypothesis;
        saveAuditProgressState({ userHypothesesMap: { [hsKey]: hypothesis } });

        const origText = btnEl ? btnEl.innerHTML : '';
        if (btnEl) {
            btnEl.disabled = true;
            btnEl.innerHTML = '⏳ Oberarzt prüft...';
        }

        const referenceText = getSynthesisText(hs);
        const prompt = `Du bist ein klinischer Oberarzt-Tutor. Ein Medizinstudent im 5. Jahr hat in einem Patientenbericht folgenden Fehler entdeckt: "${hs.phrase}".
Musterkorrektur: "${referenceText}".
Antwort des Studenten: "${hypothesis}".
Bewerte in maximal 2–3 präzisen Sätzen auf Deutsch: Was stimmt an seiner Überlegung schon, und welches pathophysiologische/therapeutische Kerndetail fehlt ggf. noch? (Sokratisch, konstruktiv, ohne Floskeln).`;

        try {
            const res = await fetch('/api/gemini', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, mode: 'socratic_hint' })
            });
            const data = await res.json().catch(() => ({}));
            const feedbackText = (data.generatedText || data.result || '').trim();

            if (!res.ok || !feedbackText || feedbackText.startsWith('{')) {
                throw new Error('Keine KI-Antwort verfügbar');
            }

            saveAuditProgressState({ aiEvaluationsMap: { [hsKey]: feedbackText } });
            outputEl.innerHTML = `<div class="audit-ai-eval-box"><strong>🩺 Oberarzt-Feedback:</strong> ${escapeAuditHtml(feedbackText)}</div>`;
        } catch (_err) {
            outputEl.innerHTML = `<div class="audit-ai-eval-box"><strong>🩺 Hinweis:</strong> Deine Begründung wurde gespeichert. Klicke jetzt auf <em>„Synthese & Musterlösung abgleichen“</em> für den direkten Vergleich und deinen +30 XP Bonus.</div>`;
        } finally {
            if (btnEl) {
                btnEl.disabled = false;
                btnEl.innerHTML = origText;
            }
        }
    };

    window.evaluateAuditHotspot = function(stepIndex, hotspotIndex) {
        const caseData = getActiveCase();
        const step = caseData?.timeline?.[stepIndex];
        const hs = step?.hotspots?.[hotspotIndex];
        const fb = document.getElementById(`audit-fb-${stepIndex}`);
        if (!step || !hs || !fb) return;

        const spans = getHotspotElements(stepIndex, hotspotIndex);
        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const auditState = getAuditProgressState();
        const savedStatus = auditState.resolvedHotspotsMap?.[hsKey];
        const alreadyResolved = !!savedStatus || spans.some(s => s.classList.contains('resolved-noise') || s.classList.contains('resolved-signal'));

        activeFindingIndexMap[stepIndex] = hotspotIndex;
        fb.style.display = 'block';

        const savedHypothesis = (liveHypothesisDrafts[hsKey] !== undefined)
            ? liveHypothesisDrafts[hsKey]
            : (auditState.userHypothesesMap[hsKey] || '');
        const savedCategory = auditState.errorCategoryMap[hsKey] || '';

        if (alreadyResolved) {
            markActiveFindingElements(stepIndex, hotspotIndex);
            if (hs.is_error) {
                if (savedStatus === 'corrected') {
                    window.revealSynthesis(stepIndex, hotspotIndex, false);
                } else {
                    const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);
                    const socraticHtml = socraticRevealedMap[hsKey] ? buildSocraticBlockHtml(hs) : '';
                    fb.className = 'feedback-box feedback-error';
                    fb.innerHTML = `
                        ${tabsHtml}
                        <div class="audit-fb-title">🚨 Entdeckte Unstimmigkeit: „${escapeAuditHtml(hs.phrase)}“</div>
                        ${renderActiveRecallEditorHtml(stepIndex, hotspotIndex, savedHypothesis, savedCategory, socraticHtml)}
                    `;
                }
            } else {
                const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);
                fb.className = 'feedback-box feedback-neutral';
                fb.innerHTML = `
                    ${tabsHtml}
                    <div class="audit-fb-title">Fachlich korrekte Aussage (Distraktor-Check)</div>
                    <p class="audit-fb-text">
                        ${escapeAuditHtml(hs.feedback || 'Dieser Satzbaustein ist im vorliegenden klinischen Kontext medizinisch zutreffend.')}
                    </p>
                `;
            }
            return;
        }

        if (hs.is_error) {
            spans.forEach(s => s.classList.add('stealth-hotspot', 'resolved-signal'));
            saveAuditProgressState({
                resolvedHotspotsMap: { [hsKey]: 'signal' }
            });

            // Oberarzt-Fokus automatisch entfernen, wenn der fokussierte Absatz keinen offenen Fehler mehr hat
            if (sentenceHintActiveMap[stepIndex] !== undefined) {
                const focusedPara = sentenceHintActiveMap[stepIndex];
                const updatedResolvedMap = { ...(auditState.resolvedHotspotsMap || {}), [hsKey]: 'signal' };
                const stillHasUnfoundInPara = (step.hotspots || []).some((otherHs, oIdx) => {
                    if (!otherHs || !otherHs.is_error) return false;
                    const st = updatedResolvedMap[`${stepIndex}_${oIdx}`];
                    if (st === 'signal' || st === 'corrected') return false;
                    const oCids = hotspotChunkIdsMap[`${stepIndex}_${oIdx}`] || [];
                    return oCids.some(c => chunkRegistry[c]?.paraIdx === focusedPara);
                });
                if (!stillHasUnfoundInPara) {
                    delete sentenceHintActiveMap[stepIndex];
                    applyFocusHighlightToDom(stepIndex);
                }
            }

            if (typeof window.triggerHaptic === 'function') window.triggerHaptic([10, 30, 10]);
            if (typeof trackSkill === 'function') trackSkill(hs.skill_tag || 'Pathophysiologie', true);
            if (typeof applyXpDelta === 'function') applyXpDelta(100, 'Fehler identifiziert');

            markActiveFindingElements(stepIndex, hotspotIndex);
            updateStepHeaderStatus(stepIndex);

            const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);
            fb.className = 'feedback-box feedback-error';
            fb.innerHTML = `
                ${tabsHtml}
                <div class="audit-fb-title">🚨 Klinische Unstimmigkeit identifiziert (+100 XP): „${escapeAuditHtml(hs.phrase)}“</div>
                ${renderActiveRecallEditorHtml(stepIndex, hotspotIndex, savedHypothesis, savedCategory)}
            `;
        } else {
            spans.forEach(s => s.classList.add('stealth-hotspot', 'resolved-noise'));
            saveAuditProgressState({
                resolvedHotspotsMap: { [hsKey]: 'noise' }
            });

            if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
            if (typeof trackSkill === 'function') trackSkill(hs.skill_tag || 'Pathophysiologie', false);
            if (typeof applyXpDelta === 'function') applyXpDelta(-40, 'Fehlalarm');

            markActiveFindingElements(stepIndex, hotspotIndex);
            updateStepHeaderStatus(stepIndex);

            const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);
            fb.className = 'feedback-box feedback-neutral';
            fb.innerHTML = `
                ${tabsHtml}
                <div class="audit-fb-title">Fachlich korrekte Aussage (-40 XP)</div>
                <p class="audit-fb-text">
                    ${escapeAuditHtml(hs.feedback || 'Dieser Satzbaustein ist im vorliegenden klinischen Kontext medizinisch zutreffend.')}
                </p>
            `;
        }
    };

    window.revealHint = function(stepIndex, hotspotIndex) {
        const hs = getActiveCase()?.timeline?.[stepIndex]?.hotspots?.[hotspotIndex];
        const fb = document.getElementById(`audit-fb-${stepIndex}`);
        if (!hs || !fb) return;

        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const auditState = getAuditProgressState();
        const currentTyped = document.getElementById(`audit-hyp-${hsKey}`)?.value?.trim();
        const savedHypothesis = currentTyped || liveHypothesisDrafts[hsKey] || auditState.userHypothesesMap[hsKey] || '';
        const savedCategory = auditState.errorCategoryMap[hsKey] || '';

        if (currentTyped) {
            liveHypothesisDrafts[hsKey] = currentTyped;
            saveAuditProgressState({ userHypothesesMap: { [hsKey]: currentTyped } });
        }

        if (!socraticRevealedMap[hsKey]) {
            socraticRevealedMap[hsKey] = true;
            if (typeof applyXpDelta === 'function') applyXpDelta(-50, 'Tutor-Impuls angefordert');
        }

        const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);
        const socraticBlockHtml = buildSocraticBlockHtml(hs);

        fb.innerHTML = `
            ${tabsHtml}
            <div class="audit-fb-title">🚨 Entdeckte Unstimmigkeit: „${escapeAuditHtml(hs.phrase)}“</div>
            ${renderActiveRecallEditorHtml(stepIndex, hotspotIndex, savedHypothesis, savedCategory, socraticBlockHtml)}
        `;
    };

    window.revealSynthesis = function(stepIndex, hotspotIndex, rewardActiveRecall = false) {
        const hs = getActiveCase()?.timeline?.[stepIndex]?.hotspots?.[hotspotIndex];
        const fb = document.getElementById(`audit-fb-${stepIndex}`);
        if (!hs || !fb) return;

        const hsKey = `${stepIndex}_${hotspotIndex}`;
        const auditState = getAuditProgressState();
        const inputEl = document.getElementById(`audit-hyp-${hsKey}`);
        const typedHypothesis = inputEl
            ? inputEl.value.trim()
            : (liveHypothesisDrafts[hsKey] || auditState.userHypothesesMap[hsKey] || '');
        const alreadyRewarded = !!auditState.hypothesisRewardedMap[hsKey];

        let rewardedNow = false;
        if (rewardActiveRecall && typedHypothesis.length >= 8 && !alreadyRewarded) {
            rewardedNow = true;
            if (typeof applyXpDelta === 'function') applyXpDelta(30, 'Active-Recall Begründung');
        }

        const spans = getHotspotElements(stepIndex, hotspotIndex);
        spans.forEach(s => s.classList.add('stealth-hotspot', 'resolved-signal', 'resolved-corrected'));

        if (typedHypothesis) liveHypothesisDrafts[hsKey] = typedHypothesis;
        saveAuditProgressState({
            resolvedHotspotsMap: { [hsKey]: 'corrected' },
            ...(typedHypothesis ? { userHypothesesMap: { [hsKey]: typedHypothesis } } : {}),
            ...(rewardedNow ? { hypothesisRewardedMap: { [hsKey]: true } } : {})
        });

        activeFindingIndexMap[stepIndex] = hotspotIndex;
        markActiveFindingElements(stepIndex, hotspotIndex);
        updateStepHeaderStatus(stepIndex);

        const synthesisText = getSynthesisText(hs);
        const aiEvalText = auditState.aiEvaluationsMap[hsKey] || '';
        const tabsHtml = buildFindingTabsHtml(stepIndex, hotspotIndex);

        const userComparisonHtml = typedHypothesis
            ? `<div style="padding:8px 10px; border-radius:8px; background:rgba(56,189,248,0.12); border-left:3px solid #38bdf8; margin-bottom:8px; font-size:0.8rem;">
                   <strong style="color:var(--accent-blue, #38bdf8);">Deine Begründung:</strong> ${escapeAuditHtml(typedHypothesis)}
               </div>`
            : '';

        const aiEvalHtml = aiEvalText
            ? `<div class="audit-ai-eval-box" style="margin-bottom:8px;"><strong>🩺 Oberarzt-Feedback:</strong> ${escapeAuditHtml(aiEvalText)}</div>`
            : '';

        fb.style.display = 'block';
        fb.className = 'feedback-box feedback-success';
        fb.innerHTML = `
            ${tabsHtml}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
                <div class="audit-fb-title" style="margin:0;">Pathophysiologische Synthese · „${escapeAuditHtml(hs.phrase)}“</div>
                <button type="button" class="ghost-tool-btn" style="font-size:0.72rem; padding:3px 9px;"
                        onclick="window.saveAuditSynthesisToDepot(${stepIndex}, ${hotspotIndex}, this)">
                    📌 In Lern-Depot sichern
                </button>
            </div>
            ${userComparisonHtml}
            ${aiEvalHtml}
            <p class="audit-fb-text">${escapeAuditHtml(synthesisText)}</p>
        `;
    };

    window.saveAuditSynthesisToDepot = async function(stepIndex, hotspotIndex, btnEl) {
        const caseData = getActiveCase();
        const step = caseData?.timeline?.[stepIndex];
        const hs = step?.hotspots?.[hotspotIndex];
        const saveFn = window.createDepotEntry || (typeof createDepotEntry === 'function' ? createDepotEntry : null);
        if (!caseData || !hs || !saveFn) return;

        const synthesisText = getSynthesisText(hs);

        await saveFn({
            case_id: caseData.case_id,
            case_title: caseData.metadata?.title || caseData.case_id,
            category: caseData.folder_name || caseData.metadata?.medical_field || 'Klinisches Audit',
            cue_context: `Audit-Falle: „${String(hs.phrase || '').slice(0, 48)}“`,
            highlighted_text: synthesisText
        });

        if (btnEl) {
            btnEl.textContent = '✓ Im Depot gespeichert';
            btnEl.disabled = true;
        }
    };

    window.saveAllAuditErrorsToDepot = async function(btnEl) {
        const caseData = getActiveCase();
        const saveFn = window.createDepotEntry || (typeof createDepotEntry === 'function' ? createDepotEntry : null);
        if (!caseData || !Array.isArray(caseData.timeline) || !saveFn) return;

        const auditState = getAuditProgressState();
        const clearedMap = auditState.clearedStepsMap || {};
        const resolvedHsMap = auditState.resolvedHotspotsMap || {};

        if (btnEl) {
            btnEl.disabled = true;
            btnEl.textContent = '⏳ Speichere...';
        }

        let exportedCount = 0;
        for (let stepIdx = 0; stepIdx < caseData.timeline.length; stepIdx++) {
            const step = caseData.timeline[stepIdx];
            const hotspots = Array.isArray(step?.hotspots) ? step.hotspots : [];
            for (let hsIdx = 0; hsIdx < hotspots.length; hsIdx++) {
                const hs = hotspots[hsIdx];
                if (!hs || !hs.is_error) continue;
                const status = resolvedHsMap[`${stepIdx}_${hsIdx}`];
                if (status === 'signal' || status === 'corrected' || clearedMap[stepIdx]) {
                    await saveFn({
                        case_id: caseData.case_id,
                        case_title: caseData.metadata?.title || caseData.case_id,
                        category: caseData.folder_name || caseData.metadata?.medical_field || 'Klinisches Audit',
                        cue_context: `Audit-Falle: „${String(hs.phrase || '').slice(0, 48)}“`,
                        highlighted_text: getSynthesisText(hs)
                    });
                    exportedCount++;
                }
            }
        }

        if (btnEl) {
            btnEl.textContent = exportedCount > 0 ? `✓ ${exportedCount} im Depot gesichert` : 'Keine Fehler offen';
        }
    };

    // ----------------------------------------------------------------------
    // 8. SELBSTHEILENDER TAB-VISIBILITY-HOOK (LADEREIHENFOLGEN-UNABHÄNGIG)
    // ----------------------------------------------------------------------
    function bindAuditModeVisibilityHook() {
        if (typeof window.switchPlayerMode !== 'function' || window.switchPlayerMode._auditV50Wrapped) {
            return;
        }
        const origSwitch = window.switchPlayerMode;
        const wrappedSwitch = function(mode) {
            const result = origSwitch.apply(this, arguments);
            if (mode === 'audit') {
                const pane = document.getElementById('mode-container-audit');
                if (pane) {
                    pane.classList.remove('hidden');
                    pane.style.display = 'block';
                }
                const container = getAuditContainer();
                const currentCase = getActiveCase();
                const currentId = currentCase?.case_id || currentCase?.id || null;
                if (container && (container.children.length === 0 || (currentId && lastRenderedCaseId !== currentId))) {
                    renderTimeline();
                }
            }
            return result;
        };
        wrappedSwitch._auditV50Wrapped = true;
        window.switchPlayerMode = wrappedSwitch;
    }

    bindAuditModeVisibilityHook();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindAuditModeVisibilityHook);
    } else {
        setTimeout(bindAuditModeVisibilityHook, 0);
    }

    // Globale Exporte
    window.parseParagraphIntoSegments = parseParagraphIntoSegments;
    window.splitIntoNaturalClauses = splitIntoNaturalClauses;
    window.splitStepIntoEditorialParagraphs = splitStepIntoEditorialParagraphs;
    window.renderTimeline = renderTimeline;

    window.addEventListener('medcheck:imagingSolved', (e) => {
        lastUnlockedStudyId = e.detail?.studyId || null;
        renderTimeline();
        if (lastUnlockedStudyId) {
            setTimeout(() => {
                const unlockedEl = document.querySelector('.audit-unlocked-rad');
                if (unlockedEl) unlockedEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 80);
        }
    });
})();
