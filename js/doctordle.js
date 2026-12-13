/**
 * js/doctordle.js - Controller für die Fall-Deduktionsrätsel (Doctordle)
 * Mit automatisch wachsender Diagnosebibliothek, fallübergreifender Synonym-Erkennung
 * und durchgehend zentrierter Kästchen-Darstellung.
 */

class DoctordleController {
    constructor() {
        this.puzzles = [];
        this.currentCaseId = null;
        this.currentPuzzleIndex = 0;
        this.currentAttempt = 0; // 0 bis 5
        this.maxAttempts = 6;
        this.xpTiers = [600, 500, 400, 300, 200, 100];
        this.revealPenalty = 200;
        this.solvedPuzzles = 0;
        this.isFinishedCurrent = false;
        this.lastMatchedInput = null;
        this.activeAutocompleteIndex = -1;

        // Persistente, wachsende Diagnosebibliothek + Synonym-Gruppen
        this.storageKey = 'medcheck_doctordle_library_v1';
        this.diagnosisEntries = new Map(); // normDisplayKey -> Anzeigename
        this.synonymGroups = [];           // Array<{ target: string, terms: string[] }>

        this.loadPersistedLibrary();
        this.bootstrapLibraryFromGlobals();
        this.initDOM();
        this.bindGlobalCaseEvents();
    }

    initDOM() {
        this.container = document.getElementById('doctordle-hints-container');
        this.input = document.getElementById('doctordle-input');
        this.submitBtn = document.getElementById('doctordle-submit-btn');
        this.revealBtn = document.getElementById('doctordle-reveal-btn');
        this.nextBtn = document.getElementById('doctordle-next-btn');
        this.autocompleteList = document.getElementById('doctordle-autocomplete-list');
        this.resultBox = document.getElementById('doctordle-result-box');
        this.headline = document.getElementById('doctordle-headline');
        this.tracker = document.getElementById('doctordle-puzzle-tracker');
        this.xpBadge = document.getElementById('doctordle-potential-xp');

        if (this.submitBtn) {
            this.submitBtn.onclick = () => this.handleGuess();
        }
        if (this.input) {
            this.input.onkeydown = (e) => {
                const isDropdownOpen = this.autocompleteList &&
                    !this.autocompleteList.classList.contains('hidden') &&
                    this.autocompleteList.style.display !== 'none';

                if (isDropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                    e.preventDefault();
                    this.moveAutocompleteSelection(e.key === 'ArrowDown' ? 1 : -1);
                    return;
                }
                if (e.key === 'Escape' && isDropdownOpen) {
                    e.preventDefault();
                    this.hideAutocomplete();
                    return;
                }
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (isDropdownOpen && this.activeAutocompleteIndex >= 0) {
                        const items = this.autocompleteList.querySelectorAll('li');
                        const selected = items[this.activeAutocompleteIndex];
                        if (selected) {
                            this.input.value = selected.dataset.value || selected.innerText;
                            this.hideAutocomplete();
                            this.input.focus();
                            return;
                        }
                    }
                    if (this.isFinishedCurrent) {
                        this.handleNextAction();
                    } else {
                        this.handleGuess();
                    }
                }
            };
            this.input.oninput = (e) => this.handleAutocomplete(e.target.value);
        }
        if (this.revealBtn) {
            this.revealBtn.onclick = () => this.handleReveal();
        }
        if (this.nextBtn) {
            this.nextBtn.onclick = (e) => {
                e.preventDefault();
                this.handleNextAction();
            };
        }

        if (this._outsideClickBound) return;
        this._outsideClickBound = true;
        document.addEventListener('click', (e) => {
            if (this.input && this.autocompleteList && !this.input.contains(e.target) && !this.autocompleteList.contains(e.target)) {
                this.hideAutocomplete();
            }
        });
    }

    bindGlobalCaseEvents() {
        if (this._caseEventsBound) return;
        this._caseEventsBound = true;

        window.addEventListener('medcheck:case-added', (e) => {
            if (e?.detail) this.registerCase(e.detail);
        });
        window.addEventListener('medcheck:cases-loaded', (e) => {
            if (Array.isArray(e?.detail)) this.registerCases(e.detail);
        });
    }

    // ====================================================
    // Wachsende Diagnosebibliothek (Persistenz & Indexing)
    // ====================================================

    loadPersistedLibrary() {
        try {
            const raw = window.localStorage.getItem(this.storageKey);
            if (!raw) return;
            const parsed = JSON.parse(raw);

            if (parsed && parsed.entries && typeof parsed.entries === 'object') {
                Object.entries(parsed.entries).forEach(([key, label]) => {
                    if (typeof label === 'string' && label.trim()) {
                        this.diagnosisEntries.set(key, label.trim());
                    }
                });
            }
            if (parsed && Array.isArray(parsed.synonymGroups)) {
                this.synonymGroups = parsed.synonymGroups
                    .filter(g => g && typeof g.target === 'string' && Array.isArray(g.terms))
                    .map(g => ({
                        target: g.target,
                        terms: Array.from(new Set(g.terms.filter(t => typeof t === 'string' && t.trim())))
                    }));
            }
        } catch (err) {
            console.warn('[Doctordle] Konnte gespeicherte Diagnosebibliothek nicht laden:', err);
        }
    }

    savePersistedLibrary() {
        try {
            const payload = {
                entries: Object.fromEntries(this.diagnosisEntries),
                synonymGroups: this.synonymGroups
            };
            window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
        } catch (err) {
            console.warn('[Doctordle] Konnte Diagnosebibliothek nicht speichern:', err);
        }
    }

    bootstrapLibraryFromGlobals() {
        let changed = false;

        // Globales DD-Set einlesen
        if (window.MedCheckDDLibrary) {
            Array.from(window.MedCheckDDLibrary).forEach(term => {
                if (this.addLibraryEntry(term, false)) changed = true;
            });
        }

        // MedicalDictionary einlesen (falls vorhanden)
        if (window.MedicalDictionary && typeof window.MedicalDictionary.getAllDiagnoses === 'function') {
            try {
                const dictList = window.MedicalDictionary.getAllDiagnoses();
                if (Array.isArray(dictList)) {
                    dictList.forEach(term => {
                        if (this.addLibraryEntry(term, false)) changed = true;
                    });
                }
            } catch (err) {
                console.warn('[Doctordle] MedicalDictionary-Import übersprungen:', err);
            }
        }

        // Bereits geladene globale Fall-Arrays indexieren (falls vorhanden)
        const globalCaseSources = [
            window.allCases,
            window.loadedCases,
            window.cases,
            window.CaseStore?.cases
        ];
        globalCaseSources.forEach(source => {
            if (Array.isArray(source) && source.length > 0) {
                source.forEach(c => {
                    if (this.registerCase(c, false)) changed = true;
                });
            }
        });

        if (changed) {
            this.savePersistedLibrary();
            this.syncToGlobalDDLibrary();
        }
    }

    normalizeDisplayKey(str) {
        if (!str || typeof str !== 'string') return '';
        return str.trim().replace(/\s+/g, ' ').toLowerCase();
    }

    addLibraryEntry(term, persist = true) {
        if (typeof term !== 'string') return false;
        const clean = term.trim().replace(/\s+/g, ' ');
        if (clean.length < 2) return false;

        const key = this.normalizeDisplayKey(clean);
        if (this.diagnosisEntries.has(key)) return false;

        this.diagnosisEntries.set(key, clean);

        if (persist) {
            this.savePersistedLibrary();
            this.syncToGlobalDDLibrary();
        }
        return true;
    }

    addSynonymGroup(targetDiagnosis, synonyms = [], persist = true) {
        if (typeof targetDiagnosis !== 'string' || !targetDiagnosis.trim()) return false;

        const rawTerms = [targetDiagnosis, ...(Array.isArray(synonyms) ? synonyms : [])]
            .filter(t => typeof t === 'string' && t.trim().length > 0);

        const expandedTerms = [];
        rawTerms.forEach(term => {
            this.addLibraryEntry(term, false);
            this.extractVariants(term).forEach(v => expandedTerms.push(v));
        });

        const uniqueTerms = [];
        const seenNorm = new Set();
        expandedTerms.forEach(t => {
            const norm = this.normalizeMedical(t);
            if (norm && !seenNorm.has(norm)) {
                seenNorm.add(norm);
                uniqueTerms.push(t);
            }
        });

        if (uniqueTerms.length === 0) return false;

        const targetNorm = this.normalizeMedical(targetDiagnosis);
        let merged = false;

        // Nur zusammenführen, wenn dieselbe Primärdiagnose bereits eine Gruppe hat
        // (verhindert Fehl-Merges wie STEMI <-> NSTEMI über ein gemeinsames Oberbegriff-Synonym)
        for (const group of this.synonymGroups) {
            if (this.normalizeMedical(group.target) === targetNorm) {
                const existingNorms = new Set(group.terms.map(t => this.normalizeMedical(t)));
                uniqueTerms.forEach(term => {
                    const tn = this.normalizeMedical(term);
                    if (!existingNorms.has(tn)) {
                        group.terms.push(term);
                        existingNorms.add(tn);
                    }
                });
                merged = true;
                break;
            }
        }

        if (!merged) {
            this.synonymGroups.push({
                target: targetDiagnosis.trim(),
                terms: uniqueTerms
            });
        }

        if (persist) {
            this.savePersistedLibrary();
            this.syncToGlobalDDLibrary();
        }
        return true;
    }

    registerCase(caseData, persist = true) {
        if (!caseData || typeof caseData !== 'object') return false;
        let changed = false;

        // 1. Doctordle-Rätsel (target_diagnosis + synonyms)
        const rawDoctordle = caseData.extra_tasks?.doctordle;
        if (rawDoctordle) {
            const puzzleList = Array.isArray(rawDoctordle) ? rawDoctordle : [rawDoctordle];
            puzzleList.forEach(p => {
                if (!p || typeof p !== 'object') return;
                if (p.target_diagnosis) {
                    if (this.addSynonymGroup(p.target_diagnosis, p.synonyms || [], false)) {
                        changed = true;
                    }
                }
            });
        }

        // 2. Explizite Bibliothekseinträge im Fall
        const libEntries = caseData.extra_tasks?.library_entries;
        if (Array.isArray(libEntries)) {
            libEntries.forEach(entry => {
                if (this.addLibraryEntry(entry, false)) changed = true;
            });
        }

        // 3. Allgemeine Diagnose- & DD-Felder aus dem Fall-JSON (defensiv)
        const singleFields = [
            caseData.diagnosis,
            caseData.correct_diagnosis,
            caseData.main_diagnosis,
            caseData.metadata?.diagnosis,
            caseData.solution?.diagnosis
        ];
        singleFields.forEach(val => {
            if (typeof val === 'string' && this.addLibraryEntry(val, false)) {
                changed = true;
            }
        });

        const ddLists = [
            caseData.differential_diagnoses,
            caseData.differentials,
            caseData.extra_tasks?.differential_diagnoses
        ];
        ddLists.forEach(list => {
            if (!Array.isArray(list)) return;
            list.forEach(item => {
                const label = typeof item === 'string'
                    ? item
                    : (item?.name || item?.diagnosis || item?.label || item?.title);
                if (typeof label === 'string' && this.addLibraryEntry(label, false)) {
                    changed = true;
                }
            });
        });

        if (changed && persist) {
            this.savePersistedLibrary();
            this.syncToGlobalDDLibrary();
        }
        return changed;
    }

    registerCases(caseList) {
        if (!Array.isArray(caseList) || caseList.length === 0) return 0;
        let updatedCount = 0;
        caseList.forEach(c => {
            if (this.registerCase(c, false)) updatedCount++;
        });
        if (updatedCount > 0) {
            this.savePersistedLibrary();
            this.syncToGlobalDDLibrary();
        }
        return updatedCount;
    }

    syncToGlobalDDLibrary() {
        try {
            if (!window.MedCheckDDLibrary) {
                window.MedCheckDDLibrary = new Set();
            }
            if (window.MedCheckDDLibrary instanceof Set) {
                this.diagnosisEntries.forEach(label => window.MedCheckDDLibrary.add(label));
            } else if (Array.isArray(window.MedCheckDDLibrary)) {
                const existing = new Set(window.MedCheckDDLibrary.map(s => this.normalizeDisplayKey(s)));
                this.diagnosisEntries.forEach((label, key) => {
                    if (!existing.has(key)) {
                        window.MedCheckDDLibrary.push(label);
                        existing.add(key);
                    }
                });
            }
        } catch (err) {
            console.warn('[Doctordle] Sync mit MedCheckDDLibrary fehlgeschlagen:', err);
        }
    }

    getDiagnosisPool() {
        const poolMap = new Map(this.diagnosisEntries);

        // Live-Quellen ergänzen
        if (window.MedicalDictionary && typeof window.MedicalDictionary.getAllDiagnoses === 'function') {
            try {
                const dictEntries = window.MedicalDictionary.getAllDiagnoses();
                if (Array.isArray(dictEntries)) {
                    dictEntries.forEach(item => {
                        if (typeof item === 'string' && item.trim()) {
                            const key = this.normalizeDisplayKey(item);
                            if (!poolMap.has(key)) poolMap.set(key, item.trim());
                        }
                    });
                }
            } catch (_) { /* ignore */ }
        }

        const activeEntries = window.activeCaseData?.extra_tasks?.library_entries || [];
        activeEntries.forEach(item => {
            if (typeof item === 'string' && item.trim()) {
                const key = this.normalizeDisplayKey(item);
                if (!poolMap.has(key)) poolMap.set(key, item.trim());
            }
        });

        if (window.MedCheckDDLibrary) {
            Array.from(window.MedCheckDDLibrary).forEach(item => {
                if (typeof item === 'string' && item.trim()) {
                    const key = this.normalizeDisplayKey(item);
                    if (!poolMap.has(key)) poolMap.set(key, item.trim());
                }
            });
        }

        return Array.from(poolMap.values());
    }

    // ====================================================
    // UI-Helfer (Autocomplete, Escaping, Zentrierung)
    // ====================================================

    escapeHtml(str) {
        if (typeof str !== 'string') return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    applyCenteredCardStyle(el) {
        if (!el) return;
        el.style.display = 'flex';
        el.style.flexDirection = 'column';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.textAlign = 'center';
    }

    hideAutocomplete() {
        this.activeAutocompleteIndex = -1;
        if (this.autocompleteList) {
            this.autocompleteList.classList.add('hidden');
            this.autocompleteList.style.display = 'none';
        }
    }

    showAutocomplete() {
        if (this.autocompleteList) {
            this.autocompleteList.classList.remove('hidden');
            this.autocompleteList.style.display = 'block';
        }
    }

    moveAutocompleteSelection(delta) {
        if (!this.autocompleteList) return;
        const items = Array.from(this.autocompleteList.querySelectorAll('li'));
        if (items.length === 0) return;

        this.activeAutocompleteIndex = (this.activeAutocompleteIndex + delta + items.length) % items.length;
        items.forEach((li, idx) => {
            li.style.background = idx === this.activeAutocompleteIndex
                ? 'rgba(56, 189, 248, 0.2)'
                : 'transparent';
        });
    }

    // ====================================================
    // Spiellogik
    // ====================================================

    initCase(caseData, forceReset = false) {
        if (!this.container) this.initDOM();

        // Jeden geöffneten Fall automatisch in die wachsende Bibliothek aufnehmen
        if (caseData) {
            this.registerCase(caseData, true);
        }

        if (!caseData || !caseData.extra_tasks || !caseData.extra_tasks.doctordle) {
            if (this.container) {
                this.container.innerHTML = '<div style="color:var(--text-dim); text-align:center; padding:20px; display:flex; align-items:center; justify-content:center;">Keine Doctordle-Rätsel für diesen Fall hinterlegt.</div>';
            }
            return;
        }

        if (this.currentCaseId === caseData.case_id && !forceReset) {
            return;
        }

        this.currentCaseId = caseData.case_id;
        const raw = caseData.extra_tasks.doctordle;
        this.puzzles = Array.isArray(raw) ? raw : [raw];

        const saved = window.ProgressManager ? window.ProgressManager.getCaseProgress(caseData.case_id)?.doctordle : null;
        this.solvedPuzzles = saved?.solvedCount || 0;

        this.currentPuzzleIndex = Math.min(this.solvedPuzzles, Math.max(0, this.puzzles.length - 1));
        this.loadPuzzle(this.currentPuzzleIndex);
    }

    loadPuzzle(index) {
        this.currentPuzzleIndex = index;
        this.currentAttempt = 0;
        this.isFinishedCurrent = false;
        this.lastMatchedInput = null;

        const p = this.puzzles[this.currentPuzzleIndex];
        if (!p) return;

        if (this.headline) this.headline.innerText = window.isSpecialtyBlindMode ? `Deduktionsrätsel ${index + 1}` : p.title || `Deduktionsrätsel ${index + 1}`;
        if (this.tracker) this.tracker.innerText = `Rätsel ${index + 1}/${this.puzzles.length}`;

        if (this.resultBox) {
            this.resultBox.className = 'doctordle-result hidden';
            this.resultBox.style.display = 'none';
            this.resultBox.innerHTML = '';
        }
        if (this.nextBtn) {
            this.nextBtn.classList.add('hidden');
            this.nextBtn.style.display = 'none';
        }
        if (this.input) {
            this.input.disabled = false;
            this.input.value = '';
            setTimeout(() => this.input.focus(), 60);
        }
        if (this.submitBtn) this.submitBtn.disabled = false;
        if (this.revealBtn) this.revealBtn.disabled = false;

        this.updateXPBadge();
        this.renderHints();
    }

    updateXPBadge() {
        if (!this.xpBadge) return;
        const currentXP = this.xpTiers[this.currentAttempt] || 0;
        this.xpBadge.innerText = `Mögliche XP: +${currentXP}`;
    }

    renderHints() {
        if (!this.container) return;
        this.container.innerHTML = '';

        const p = this.puzzles[this.currentPuzzleIndex];
        const hints = p.hints || [];

        for (let i = 0; i < this.maxAttempts; i++) {
            const card = document.createElement('div');
            card.className = 'hint-card';
            card.style.padding = '12px 16px';
            card.style.minHeight = '48px';
            card.style.borderRadius = '8px';
            card.style.marginBottom = '8px';
            card.style.fontSize = '0.92rem';
            card.style.lineHeight = '1.4';
            card.style.transition = 'all 0.3s ease';
            this.applyCenteredCardStyle(card);

            if (i <= this.currentAttempt && hints[i]) {
                const cleanHint = this.escapeHtml(hints[i].replace(/^Stufe \d+[^:]*:\s*/i, ''));
                card.style.background = 'rgba(14, 165, 233, 0.1)';
                card.style.border = '1px solid rgba(14, 165, 233, 0.4)';
                card.style.color = '#e0f2fe';
                card.innerHTML = `<span style="display:inline-block; max-width:100%;"><strong>Stufe ${i + 1}:</strong> ${cleanHint}</span>`;
            } else {
                card.style.background = 'rgba(255, 255, 255, 0.03)';
                card.style.border = '1px dashed rgba(255, 255, 255, 0.15)';
                card.style.color = 'var(--text-dim, #64748b)';
                card.innerHTML = `<span style="display:inline-block; max-width:100%;">🔒 Hinweis ${i + 1} (Gesperrt)</span>`;
            }
            this.container.appendChild(card);
        }
    }

    handleAutocomplete(query) {
        if (!this.autocompleteList) return;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            this.hideAutocomplete();
            return;
        }

        const normQueryStrict = this.normalize(trimmed);
        const normQueryMed = this.normalizeMedical(trimmed);
        const lowerQuery = trimmed.toLowerCase();

        const list = this.getDiagnosisPool();
        const scored = [];

        list.forEach(item => {
            const lowerItem = item.toLowerCase();
            const normItemStrict = this.normalize(item);
            const normItemMed = this.normalizeMedical(item);

            let score = 0;
            if (lowerItem.startsWith(lowerQuery) || (normQueryStrict && normItemStrict.startsWith(normQueryStrict))) {
                score = 3;
            } else if (lowerItem.includes(lowerQuery) || (normQueryStrict && normItemStrict.includes(normQueryStrict))) {
                score = 2;
            } else if (normQueryMed.length >= 3 && normItemMed.includes(normQueryMed)) {
                score = 1;
            }

            if (score > 0) {
                scored.push({ item, score });
            }
        });

        scored.sort((a, b) => b.score - a.score || a.item.localeCompare(b.item, 'de'));
        const matches = scored.slice(0, 8).map(entry => entry.item);

        this.autocompleteList.innerHTML = '';
        this.activeAutocompleteIndex = -1;

        if (matches.length > 0) {
            this.showAutocomplete();
            matches.forEach(m => {
                const li = document.createElement('li');
                li.innerText = m;
                li.dataset.value = m;
                li.style.padding = '10px 14px';
                li.style.cursor = 'pointer';
                li.style.borderBottom = '1px solid rgba(255,255,255,0.05)';
                li.style.color = 'var(--text-main, #f1f5f9)';
                li.style.textAlign = 'center';
                li.onmousedown = (e) => {
                    e.preventDefault();
                    this.input.value = m;
                    this.hideAutocomplete();
                    this.input.focus();
                };
                this.autocompleteList.appendChild(li);
            });
        } else {
            this.hideAutocomplete();
        }
    }

    // ====================================================
    // Normalisierung & Synonym-Matching
    // ====================================================

    normalize(str) {
        if (!str || typeof str !== 'string') return '';
        return str.toLowerCase()
            .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '').trim();
    }

    normalizeMedical(str) {
        if (!str || typeof str !== 'string') return '';
        let s = str.toLowerCase().trim();

        // Führendes "V.a." / "Verdacht auf" ignorieren
        s = s.replace(/^(v\.\s*a\.|va|verdacht\s+auf)\s+/i, '');
        // Häufige medizinische Präfix-/Suffix-Abkürzungen vereinheitlichen
        s = s.replace(/^m\.?\s+/i, 'morbus ');
        s = s.replace(/\bsyndr\.?\b/g, 'syndrom');
        // Römische Stadien/Typ-Zahlen vereinheitlichen (Typ II -> Typ 2)
        s = this.replaceRomanNumerals(s);
        // Umlaute vor NFD auflösen, dann Akzente entfernen
        s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
        s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        const plain = s.replace(/[^a-z0-9]/g, '');
        // Kurze Akronyme (<= 4 Zeichen, z. B. AMI, ALL, AML, ASS, MS, PE) exakt halten
        if (plain.length <= 4) return plain;

        // Deutsch <-> Latein/Englisch Schreibweisen angleichen
        s = s
            .replace(/ph/g, 'f')
            .replace(/th/g, 't')
            .replace(/rh/g, 'r')
            .replace(/c(?=[eiy]|ae|oe)/g, 'z')
            .replace(/c(?!h)/g, 'k')
            .replace(/ck/g, 'k')
            .replace(/ae/g, 'e')
            .replace(/oe/g, 'e');

        return s.replace(/[^a-z0-9]/g, '');
    }

    replaceRomanNumerals(str) {
        const romanMap = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6' };
        return str.replace(/\b(vi|iv|iii|ii|i|v)\b/gi, (match) => romanMap[match.toLowerCase()] || match);
    }

    normalizeTokens(str) {
        if (!str || typeof str !== 'string') return '';
        let s = str.toLowerCase().trim();
        s = s.replace(/^(v\.\s*a\.|va|verdacht\s+auf)\s+/i, '');
        s = s.replace(/^m\.?\s+/i, 'morbus ');
        s = s.replace(/\bsyndr\.?\b/g, 'syndrom');
        s = this.replaceRomanNumerals(s);
        s = s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
        s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        const stopWords = new Set(['der', 'die', 'das', 'des', 'dem', 'den', 'ein', 'eine', 'einer', 'und', 'mit', 'bei', 'im', 'in', 'am', 'an', 'von', 'vom']);
        const rawWords = s.split(/[^a-z0-9]+/).filter(Boolean);

        const normalizedWords = rawWords
            .filter(w => !stopWords.has(w))
            .map(w => {
                let mw = this.normalizeMedical(w);
                // Deutsche & lateinische Verlaufs-Adjektive vereinheitlichen
                mw = mw
                    .replace(/^akut(e|er|es|em|en|a|us|um)?$/, 'akut')
                    .replace(/^subakut(e|er|es|em|en|a|us|um)?$/, 'subakut')
                    .replace(/^chroni(sch(e|er|es|em|en)?|k(a|us|um)?)$/, 'chronisch')
                    .replace(/^primaer(e|er|es|em|en)?$/, 'primaer')
                    .replace(/^sekundaer(e|er|es|em|en)?$/, 'sekundaer');
                return mw;
            })
            .filter(Boolean);

        normalizedWords.sort();
        return normalizedWords.join(' ');
    }

    extractVariants(str) {
        if (!str || typeof str !== 'string') return [];
        const variants = new Set();
        const cleaned = str.trim();
        if (!cleaned) return [];

        variants.add(cleaned);

        // Trennung bei " / " oder ";" (z. B. "Herzinfarkt / Myokardinfarkt")
        const slashParts = cleaned.split(/\s+\/\s+|;\s*/).map(p => p.trim()).filter(Boolean);
        slashParts.forEach(part => {
            variants.add(part);

            // Klammerzusätze behandeln: z. B. "Myokardinfarkt (AMI)"
            const withoutParens = part.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
            if (withoutParens.length >= 2) {
                variants.add(withoutParens);
            }

            const parenMatches = part.match(/\(([^)]+)\)/g);
            if (parenMatches) {
                const qualifierBlocklist = /^(akut|chronisch|links|rechts|primär|sekundär|typ\b|grad\b|stadium\b|klasse\b)/i;
                parenMatches.forEach(m => {
                    const inner = m.slice(1, -1).trim();
                    const isAcronym = /^[A-ZÄÖÜ0-9-]{2,8}$/.test(inner);
                    if (inner.length >= 2 && (isAcronym || !qualifierBlocklist.test(inner))) {
                        variants.add(inner);
                    }
                });
            }
        });

        return Array.from(variants);
    }

    extractNumericSignature(str) {
        const withArabic = this.replaceRomanNumerals(str.toLowerCase());
        const nums = withArabic.match(/\d+/g);
        return nums ? nums.join(',') : '';
    }

    hasClinicalConflict(rawA, rawB) {
        // 1. Zahlen / Typen / Stadien müssen exakt übereinstimmen (z. B. Typ 1 != Typ 2)
        if (this.extractNumericSignature(rawA) !== this.extractNumericSignature(rawB)) {
            return true;
        }

        const a = this.normalize(rawA);
        const b = this.normalize(rawB);

        // 2. STEMI vs. NSTEMI strikt trennen
        if (a.includes('nstemi') !== b.includes('nstemi')) {
            return true;
        }

        // 3. Antagonistische medizinische Präfixe dürfen niemals per Fuzzy-Match matchen
        const antagonisticPairs = [
            ['hyper', 'hypo'],
            ['tachy', 'brady'],
            ['makro', 'mikro'],
            ['intra', 'extra'],
            ['links', 'rechts'],
            ['akut', 'chronisch'],
            ['arteri', 'veno'],
            ['endo', 'peri'],
            ['endo', 'myo'],
            ['peri', 'myo'],
            ['epi', 'endo']
        ];

        for (const [p1, p2] of antagonisticPairs) {
            const aOnlyP1 = a.includes(p1) && !a.includes(p2);
            const bOnlyP2 = b.includes(p2) && !b.includes(p1);
            const aOnlyP2 = a.includes(p2) && !a.includes(p1);
            const bOnlyP1 = b.includes(p1) && !b.includes(p2);
            if ((aOnlyP1 && bOnlyP2) || (aOnlyP2 && bOnlyP1)) {
                return true;
            }
        }

        return false;
    }

    levenshteinDistance(a, b) {
        const m = a.length;
        const n = b.length;
        if (m === 0) return n;
        if (n === 0) return m;

        let prev = new Array(n + 1);
        let curr = new Array(n + 1);
        for (let j = 0; j <= n; j++) prev[j] = j;

        for (let i = 1; i <= m; i++) {
            curr[0] = i;
            for (let j = 1; j <= n; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                curr[j] = Math.min(
                    prev[j] + 1,
                    curr[j - 1] + 1,
                    prev[j - 1] + cost
                );
            }
            [prev, curr] = [curr, prev];
        }
        return prev[n];
    }

    isDiagnosisMatch(inputStr, candidateStr) {
        if (!inputStr || !candidateStr) return false;

        // Stufe 1: Exakte Normalisierung (Umlaute, Akzente, Sonderzeichen)
        const strictIn = this.normalize(inputStr);
        const strictCand = this.normalize(candidateStr);
        if (!strictIn || !strictCand) return false;
        if (strictIn === strictCand) return true;

        // Stufe 2: Medizinische Schreibweisen (c/k/z, ph/f, th/t, rh/r, M. -> Morbus, Typ II -> Typ 2)
        const medIn = this.normalizeMedical(inputStr);
        const medCand = this.normalizeMedical(candidateStr);
        if (medIn && medIn === medCand) return true;

        // Stufe 3: Wortstellung & Verlaufs-Adjektive ("Akute Appendizitis" == "Appendicitis acuta")
        const tokIn = this.normalizeTokens(inputStr);
        const tokCand = this.normalizeTokens(candidateStr);
        if (tokIn && tokIn === tokCand) return true;

        // Stufe 4: Klinisch abgesichertes Fuzzy-Matching für echte Tippfehler bei längeren Begriffen
        const minLen = Math.min(medIn.length, medCand.length);
        if (minLen >= 7 && !this.hasClinicalConflict(inputStr, candidateStr)) {
            const maxAllowedDist = minLen >= 13 ? 2 : 1;
            if (Math.abs(medIn.length - medCand.length) <= maxAllowedDist) {
                if (this.levenshteinDistance(medIn, medCand) <= maxAllowedDist) {
                    return true;
                }
            }
        }

        return false;
    }

    getAcceptedDiagnosesForPuzzle(puzzle) {
        const accepted = new Set();
        const seedTerms = [puzzle.target_diagnosis, ...(Array.isArray(puzzle.synonyms) ? puzzle.synonyms : [])]
            .filter(t => typeof t === 'string' && t.trim());

        seedTerms.forEach(term => {
            this.extractVariants(term).forEach(v => accepted.add(v));
        });

        const targetMedNorm = this.normalizeMedical(puzzle.target_diagnosis);
        const seedMedNorms = new Set(Array.from(accepted).map(t => this.normalizeMedical(t)));

        // Fallübergreifende Synonyme aus der wachsenden Bibliothek einbeziehen
        this.synonymGroups.forEach(group => {
            const groupTargetNorm = this.normalizeMedical(group.target);
            const groupTermNorms = group.terms.map(t => this.normalizeMedical(t));

            const targetMatchesGroup = targetMedNorm && groupTermNorms.includes(targetMedNorm);
            const groupTargetMatchesSeed = groupTargetNorm && seedMedNorms.has(groupTargetNorm);

            if (targetMatchesGroup || groupTargetMatchesSeed) {
                group.terms.forEach(t => {
                    this.extractVariants(t).forEach(v => accepted.add(v));
                });
            }
        });

        // Optionaler Hook für window.MedicalDictionary (falls Synonym-API vorhanden)
        if (window.MedicalDictionary) {
            if (typeof window.MedicalDictionary.getSynonyms === 'function') {
                try {
                    const dictSyns = window.MedicalDictionary.getSynonyms(puzzle.target_diagnosis);
                    if (Array.isArray(dictSyns)) {
                        dictSyns.forEach(s => {
                            if (typeof s === 'string' && s.trim()) {
                                this.extractVariants(s).forEach(v => accepted.add(v));
                            }
                        });
                    }
                } catch (_) { /* ignore */ }
            }
        }

        return Array.from(accepted);
    }

    handleGuess() {
        if (this.isFinishedCurrent) return;
        const val = this.input.value.trim();
        if (!val) return;

        this.hideAutocomplete();

        const p = this.puzzles[this.currentPuzzleIndex];
        const acceptedList = this.getAcceptedDiagnosesForPuzzle(p);

        let isHit = acceptedList.some(candidate => this.isDiagnosisMatch(val, candidate));

        // Zusätzlicher Check über MedicalDictionary.areSynonyms (falls vorhanden)
        if (!isHit && window.MedicalDictionary && typeof window.MedicalDictionary.areSynonyms === 'function') {
            try {
                isHit = Boolean(window.MedicalDictionary.areSynonyms(val, p.target_diagnosis));
            } catch (_) { /* ignore */ }
        }

        if (isHit) {
            this.lastMatchedInput = val;
            this.finishCurrentPuzzle(true);
        } else {
            this.currentAttempt++;
            this.input.value = '';
            if (this.currentAttempt >= this.maxAttempts) {
                this.finishCurrentPuzzle(false, false);
            } else {
                this.updateXPBadge();
                this.renderHints();
            }
        }
    }

    handleReveal() {
        if (this.isFinishedCurrent) return;
        if (!window.confirm('Diagnose wirklich aufdecken? Dafür werden 200 XP abgezogen.')) return;
        this.finishCurrentPuzzle(false, true);
    }

    finishCurrentPuzzle(won, byReveal = false) {
        this.isFinishedCurrent = true;
        if (this.input) this.input.disabled = true;
        if (this.submitBtn) this.submitBtn.disabled = true;
        if (this.revealBtn) this.revealBtn.disabled = true;

        const p = this.puzzles[this.currentPuzzleIndex];
        const hints = p.hints || [];

        const cards = this.container.querySelectorAll('.hint-card');
        cards.forEach((c, idx) => {
            const cleanHint = hints[idx] ? this.escapeHtml(hints[idx].replace(/^Stufe \d+[^:]*:\s*/i, '')) : '';
            c.style.background = won ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)';
            c.style.border = won ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)';
            c.style.color = '#fff';
            this.applyCenteredCardStyle(c);
            c.innerHTML = `<span style="display:inline-block; max-width:100%;"><strong>Stufe ${idx + 1}:</strong> ${cleanHint}</span>`;
        });

        let finalEarnedXP = 0;

        if (this.resultBox) {
            this.resultBox.classList.remove('hidden');
            this.applyCenteredCardStyle(this.resultBox);

            const safeTarget = this.escapeHtml(p.target_diagnosis || '');
            const safePearl = p.learning_pearl ? this.escapeHtml(p.learning_pearl) : '';

            if (won) {
                this.solvedPuzzles = Math.max(this.solvedPuzzles, this.currentPuzzleIndex + 1);
                const isFirstTryCrit = (this.currentAttempt === 0);
                let baseXP = this.xpTiers[this.currentAttempt] || 100;

                // Critical Hit bei Stufe 1
                if (isFirstTryCrit) {
                    baseXP = Math.round(baseXP * 1.4);
                    if (window.Gamification && typeof window.Gamification.triggerCriticalHit === 'function') {
                        window.Gamification.triggerCriticalHit('Doctordle auf Stufe 1 geknackt (++ XP)');
                    }
                }

                if (window.Gamification && typeof window.Gamification.recordActivity === 'function') {
                    window.Gamification.recordActivity('doctordle_solved');
                }

                finalEarnedXP = baseXP;
                this.resultBox.style.background = isFirstTryCrit ? 'rgba(234, 179, 8, 0.16)' : 'rgba(34, 197, 94, 0.15)';
                this.resultBox.style.border = isFirstTryCrit ? '1px solid #facc15' : '1px solid #22c55e';
                this.resultBox.style.color = isFirstTryCrit ? '#fef08a' : '#86efac';

                const matchedViaSynonym = this.lastMatchedInput &&
                    this.normalize(this.lastMatchedInput) !== this.normalize(p.target_diagnosis);
                const synonymNote = matchedViaSynonym
                    ? `<div style="margin-top:4px; font-size:0.84rem; opacity:0.9;">(Eingabe „${this.escapeHtml(this.lastMatchedInput)}“ als Synonym/Variante anerkannt)</div>`
                    : '';

                this.resultBox.innerHTML = `
                    <div>
                        <strong>${isFirstTryCrit ? '⚡ CRITICAL HIT – BLITZ-DIAGNOSE AUF STUFE 1!' : 'Exzellent diagnostiziert!'}</strong><br>
                        Diagnose: <em>${safeTarget}</em> im ${this.currentAttempt + 1}. Versuch erkannt.
                        ${synonymNote}
                        <div style="margin-top:4px;"><strong>+${finalEarnedXP} XP erhalten ${isFirstTryCrit ? '(inkl. Critical-Hit-Bonus!)' : ''}.</strong></div>
                        ${safePearl ? `<div style="margin-top:8px; font-size:0.85rem; color:#f1f5f9;">💡 ${safePearl}</div>` : ''}
                        <div style="margin-top:12px;">
                            <button type="button" id="doctordle-share-btn" style="background:rgba(56,189,248,0.18); border:1px solid #38bdf8; color:#e0f2fe; padding:7px 14px; border-radius:8px; font-size:0.82rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                                📤 Ergebnis als Emoji-Grid teilen (ohne Spoiler)
                            </button>
                        </div>
                    </div>
                `;
                if (typeof window.applyXpDelta === 'function') {
                    window.applyXpDelta(finalEarnedXP, `Doctordle Rätsel ${this.currentPuzzleIndex + 1}`);
                }
            } else if (byReveal) {
                finalEarnedXP = -this.revealPenalty;
                this.resultBox.style.background = 'rgba(239, 68, 68, 0.15)';
                this.resultBox.style.border = '1px solid #ef4444';
                this.resultBox.style.color = '#fca5a5';
                this.resultBox.innerHTML = `
                    <div>
                        <strong>Lösung aufgedeckt:</strong><br>
                        Gesuchte Entität: <em>${safeTarget}</em><br>
                        <strong>-200 XP abgezogen.</strong>
                    </div>
                `;
                if (typeof window.applyXpDelta === 'function') {
                    window.applyXpDelta(-this.revealPenalty, 'Doctordle Aufdecken');
                }
            } else {
                this.resultBox.style.background = 'rgba(239, 68, 68, 0.15)';
                this.resultBox.style.border = '1px solid #ef4444';
                this.resultBox.style.color = '#fca5a5';
                this.resultBox.innerHTML = `
                    <div>
                        <strong>6 Fehlversuche erreicht!</strong><br>
                        Die richtige Diagnose war: <em>${safeTarget}</em>
                    </div>
                `;
            }

            // Share-Button Listener binden
            const shareBtn = document.getElementById('doctordle-share-btn');
            if (shareBtn && window.Gamification) {
                const shareStr = window.Gamification.generateDoctordleShareString({
                    caseId: this.currentCaseId,
                    puzzleIndex: this.currentPuzzleIndex,
                    totalPuzzles: this.puzzles.length,
                    attempts: this.currentAttempt + 1,
                    won: won,
                    byReveal: byReveal,
                    earnedXP: finalEarnedXP
                });
                shareBtn.onclick = () => window.Gamification.copyShareText(shareStr, shareBtn);
            }
        }

        // ====================================================
        // Spaced Repetition Engine SM-2 Hook (Defensiv & Entkoppelt)
        // ====================================================
        if (window.SpacedRepetitionEngine && this.currentCaseId) {
            try {
                let quality = 3;
                if (typeof window.SpacedRepetitionEngine.deriveQualityFromMetrics === 'function') {
                    quality = window.SpacedRepetitionEngine.deriveQualityFromMetrics('doctordle', {
                        won: won,
                        attempts: this.currentAttempt + 1,
                        byReveal: byReveal
                    });
                } else {
                    if (byReveal || !won) {
                        quality = 1;
                    } else if (this.currentAttempt <= 1) {
                        quality = 5;
                    } else if (this.currentAttempt <= 3) {
                        quality = 4;
                    } else {
                        quality = 3;
                    }
                }

                const itemId = `${this.currentCaseId}_doctordle_${this.currentPuzzleIndex}`;

                if (typeof window.SpacedRepetitionEngine.recordReview === 'function') {
                    const reviewPromise = window.SpacedRepetitionEngine.recordReview({
                        itemId: itemId,
                        moduleType: 'doctordle',
                        quality: quality,
                        medicalField: window.activeCaseData?.metadata?.medical_field || window.activeCaseData?.folder_name
                    });

                    if (reviewPromise && typeof reviewPromise.catch === 'function') {
                        reviewPromise.catch(err => console.warn('[Doctordle] SM-2 Record Warning:', err));
                    }
                }
            } catch (srsErr) {
                console.warn('[Doctordle] SRS Engine Soft-Fail:', srsErr);
            }
        }

        if (typeof window.onDoctordlePuzzleSolved === 'function') {
            window.onDoctordlePuzzleSolved(this.solvedPuzzles, this.puzzles.length);
        }

        if (!this.nextBtn) this.nextBtn = document.getElementById('doctordle-next-btn');
        if (this.nextBtn) {
            this.nextBtn.classList.remove('hidden');
            this.nextBtn.style.display = 'block';

            if (this.currentPuzzleIndex < this.puzzles.length - 1) {
                this.nextBtn.innerText = `Nächstes Rätsel (${this.currentPuzzleIndex + 2}/${this.puzzles.length}) →`;
            } else if (window.isSpecialtyBlindMode) {
                this.nextBtn.innerText = 'Nächstes Krankheitsbild ➔';
            } else {
                this.nextBtn.innerText = 'Fall abschließen & XP sichern ✓';
            }
        }
    }

    handleNextAction() {
        if (this.currentPuzzleIndex < this.puzzles.length - 1) {
            this.loadPuzzle(this.currentPuzzleIndex + 1);
        } else if (window.isSpecialtyBlindMode) {
            if (typeof window.nextSpecialtyCase === 'function') {
                window.nextSpecialtyCase();
            }
        } else {
            if (typeof window.finishCase === 'function') {
                window.finishCase();
            } else {
                window.switchTab('dashboard', document.querySelectorAll('.nav-item')[0]);
            }
        }
    }

    goToNextPuzzle() {
        this.handleNextAction();
    }

    resetGame() {
        this.currentCaseId = null;
        this.solvedPuzzles = 0;
        this.currentPuzzleIndex = 0;
        if (window.activeCaseData) {
            this.initCase(window.activeCaseData, true);
        }
    }
}

// Singleton-Instanziierung
window.doctordleGame = new DoctordleController();

window.initDoctordle = function(caseData) {
    if (window.doctordleGame) {
        window.doctordleGame.initCase(caseData);
    }
};

// Öffentliche Hooks für Fall-Loader & JSON-Importer
window.registerDoctordleCase = function(caseData) {
    if (window.doctordleGame) {
        return window.doctordleGame.registerCase(caseData, true);
    }
    return false;
};

window.registerDoctordleCases = function(caseList) {
    if (window.doctordleGame) {
        return window.doctordleGame.registerCases(caseList);
    }
    return 0;
};
