// ==========================================================================
// js/profile-avatar.js – Profilbild & Avatar Engine (Upload, Crop & Cloud-Sync)
// Features:
// - Interaktiver runder Bildausschnitt (Zoom + Verschieben per Maus & Touch)
// - Datei-Upload, Drag & Drop, Zwischenablage (Cmd/Strg+V) & Emoji-Presets
// - Optimierter 400x400 WebP/JPEG Export (~25–45 KB)
// - Cloud-Sync via Supabase Storage ('avatars') + user_profiles.avatar_url + Auth-Metadata
// - Zero-Flicker LocalStorage-Cache & Gastmodus-Support
// - Automatisches Live-Update in Sidebar-Topbar, Statistik-Ring & Einstellungen
// ==========================================================================

(function initProfileAvatarEngine() {
    'use strict';

    const AVATAR_BUCKET = 'avatars';
    const STORAGE_KEY = 'medcheck_user_avatar_v1';
    const EMOJI_PRESETS = ['👨‍⚕️', '👩‍⚕️', '🧑‍⚕️', '🩺', '🧠', '🫀', '🧬', '🔬', '🚑', '🦊', '🦉', '⚡'];

    const state = {
        userId: null,
        avatarUrl: '',       // https://... oder data:image/...
        avatarEmoji: '',     // Optionales gewähltes Emoji
        storagePath: '',     // Pfad im Supabase-Bucket zum sauberen Aufräumen
        emailAvatarCache: new Map(), // { [emailLower]: avatarUrl }
        modal: null,
        crop: {
            img: null,
            objectUrl: null,
            zoom: 1,
            offsetX: 0,
            offsetY: 0,
            dragging: false,
            startX: 0,
            startY: 0,
            baseScale: 1
        },
        pasteHandler: null,
        keyHandler: null,
        isSaving: false,
        authBound: false
    };

    // ----------------------------------------------------------------------
    // 1. HELPER & STORAGE
    // ----------------------------------------------------------------------
    function getSupabase() {
        return window.supabaseClient || window.supabase || window.sb || (window.Auth && window.Auth.supabase) || null;
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>'"]/g, tag => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[tag] || tag));
    }

    function isValidAvatarSrc(val) {
        if (!val || typeof val !== 'string') return false;
        const s = val.trim();
        return /^https?:\/\//i.test(s) || /^data:image\/(webp|jpeg|jpg|png|gif);base64,/i.test(s);
    }

    function getCacheKey(uid = state.userId) {
        return uid ? `${STORAGE_KEY}_${uid}` : `${STORAGE_KEY}_guest`;
    }

    function readLocalAvatar(uid = state.userId) {
        try {
            const raw = localStorage.getItem(getCacheKey(uid)) || (!uid ? localStorage.getItem(STORAGE_KEY) : null);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return (parsed && typeof parsed === 'object') ? parsed : null;
        } catch (_e) {
            return null;
        }
    }

    function writeLocalAvatar(data, uid = state.userId) {
        try {
            const payload = JSON.stringify({
                avatarUrl: data.avatarUrl || '',
                avatarEmoji: data.avatarEmoji || '',
                storagePath: data.storagePath || '',
                updatedAt: Date.now()
            });
            localStorage.setItem(getCacheKey(uid), payload);
            localStorage.setItem(STORAGE_KEY, payload);
        } catch (err) {
            console.warn('[ProfileAvatar] LocalStorage-Cache konnte nicht geschrieben werden:', err);
        }
    }

    function clearLocalAvatar(uid = state.userId) {
        try {
            localStorage.removeItem(getCacheKey(uid));
            localStorage.removeItem(STORAGE_KEY);
        } catch (_e) {}
    }

    function showToast(message, tone = 'positive') {
        if (typeof window.showScorePopup === 'function') {
            window.showScorePopup(message, tone);
        }
    }

    // ----------------------------------------------------------------------
    // 2. STYLESHEET (DARK & BRIGHT MODE KOMPATIBEL)
    // ----------------------------------------------------------------------
    function injectStyles() {
        if (document.getElementById('mc-profile-avatar-css')) return;
        const style = document.createElement('style');
        style.id = 'mc-profile-avatar-css';
        style.textContent = `
            /* Bild-Darstellung in den bestehenden MedCheck Avatar-Kreisen */
            #bento-top-avatar.has-avatar-img {
                padding: 0 !important;
                overflow: hidden !important;
                background: var(--surface-subtle, #0f172a) !important;
                border: 1.5px solid var(--primary-400, #38bdf8) !important;
            }
            #bento-top-avatar img.mc-avatar-img,
            .bento-avatar-center img.mc-avatar-img,
            .mc-settings-avatar-circle img.mc-avatar-img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
                border-radius: 50%;
            }

            /* Klickbarer grosser Statistik-Avatar mit Kamera-Overlay */
            .bento-avatar-center.mc-avatar-editable {
                cursor: pointer;
                overflow: hidden;
                position: absolute;
                border: 2px solid rgba(56, 189, 248, 0.35);
                transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
            }
            .bento-avatar-center.mc-avatar-editable:hover {
                transform: scale(1.04);
                border-color: var(--primary-400, #38bdf8);
                box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.22);
            }
            .mc-avatar-edit-overlay {
                position: absolute;
                inset: 0;
                border-radius: 50%;
                background: rgba(6, 9, 19, 0.62);
                color: #ffffff;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                font-size: 0.62rem;
                font-weight: 800;
                letter-spacing: 0.02em;
                opacity: 0;
                transition: opacity 0.16s ease;
                pointer-events: none;
            }
            .bento-avatar-center.mc-avatar-editable:hover .mc-avatar-edit-overlay,
            .bento-avatar-center.mc-avatar-editable:focus-visible .mc-avatar-edit-overlay {
                opacity: 1;
            }

            /* Settings-Sektion: Profilbild & Avatar */
            .mc-settings-avatar-card {
                display: flex;
                align-items: center;
                gap: 18px;
                flex-wrap: wrap;
                padding: 16px 18px;
                border-radius: 14px;
                background: var(--surface-subtle, rgba(15, 23, 42, 0.55));
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.22));
            }
            .mc-settings-avatar-circle {
                width: 80px;
                height: 80px;
                border-radius: 50%;
                background: linear-gradient(135deg, var(--primary-600, #0284c7), var(--primary-400, #38bdf8));
                border: 2.5px solid var(--primary-400, #38bdf8);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 2.2rem;
                color: #ffffff;
                overflow: hidden;
                flex-shrink: 0;
                cursor: pointer;
                position: relative;
                box-shadow: 0 6px 18px rgba(2, 132, 199, 0.25);
                transition: transform 0.16s ease;
            }
            .mc-settings-avatar-circle:hover {
                transform: scale(1.04);
            }
            .mc-settings-avatar-info {
                flex: 1;
                min-width: 210px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .mc-settings-avatar-title {
                font-size: 0.94rem;
                font-weight: 800;
                color: var(--text-main, #f8fafc);
            }
            .mc-settings-avatar-sub {
                font-size: 0.78rem;
                color: var(--text-muted, #94a3b8);
                line-height: 1.45;
            }
            .mc-settings-avatar-actions {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                margin-top: 4px;
            }

            /* Modal: Upload, Interaktiver Zuschnitt & Emoji-Presets */
            .mc-avatar-modal-card {
                max-width: 470px !important;
                width: 100%;
            }
            .mc-avatar-dropzone {
                border: 1.5px dashed rgba(56, 189, 248, 0.48);
                border-radius: 14px;
                background: var(--surface-secondary, rgba(6, 9, 19, 0.55));
                padding: 18px 14px;
                text-align: center;
                cursor: pointer;
                margin-bottom: 14px;
                transition: border-color 0.16s ease, background 0.16s ease;
            }
            .mc-avatar-dropzone:hover,
            .mc-avatar-dropzone.is-dragover {
                border-color: var(--accent-blue, #38bdf8);
                background: rgba(56, 189, 248, 0.1);
            }
            .mc-avatar-drop-title {
                font-size: 0.84rem;
                font-weight: 700;
                color: var(--text-main, #f8fafc);
            }
            .mc-avatar-drop-hint {
                font-size: 0.73rem;
                color: var(--text-muted, #94a3b8);
                margin-top: 3px;
            }

            /* Runder Interaktiver Crop-Editor */
            .mc-avatar-crop-panel {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 12px;
                margin-bottom: 14px;
            }
            .mc-avatar-crop-canvas-wrap {
                position: relative;
                width: 228px;
                height: 228px;
                border-radius: 50%;
                overflow: hidden;
                background: #0b1120;
                border: 3px solid var(--accent-blue, #38bdf8);
                box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
                cursor: grab;
                touch-action: none;
                user-select: none;
            }
            .mc-avatar-crop-canvas-wrap:active {
                cursor: grabbing;
            }
            .mc-avatar-crop-canvas {
                width: 100%;
                height: 100%;
                display: block;
            }
            .mc-avatar-crop-controls {
                width: 100%;
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 8px 12px;
                border-radius: 10px;
                background: var(--surface-secondary, rgba(15, 23, 42, 0.55));
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.2));
                font-size: 0.76rem;
                font-weight: 700;
                color: var(--text-muted, #94a3b8);
            }
            .mc-avatar-crop-controls input[type="range"] {
                flex: 1;
                accent-color: var(--accent-blue, #38bdf8);
                cursor: pointer;
            }
            .mc-avatar-crop-hint {
                font-size: 0.72rem;
                color: var(--text-muted, #94a3b8);
            }

            /* Emoji-Preset-Leiste */
            .mc-avatar-emoji-section {
                margin-top: 4px;
                padding-top: 12px;
                border-top: 1px solid var(--divider-color, rgba(148, 163, 184, 0.16));
            }
            .mc-avatar-emoji-label {
                font-size: 0.72rem;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                color: var(--text-muted, #94a3b8);
                margin-bottom: 8px;
            }
            .mc-avatar-emoji-grid {
                display: grid;
                grid-template-columns: repeat(6, 1fr);
                gap: 6px;
            }
            .mc-avatar-emoji-btn {
                height: 38px;
                border-radius: 10px;
                border: 1px solid var(--card-border, rgba(148, 163, 184, 0.22));
                background: var(--surface-secondary, rgba(15, 23, 42, 0.5));
                font-size: 1.2rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
            }
            .mc-avatar-emoji-btn:hover {
                transform: translateY(-1px);
                border-color: var(--accent-blue, #38bdf8);
                background: rgba(56, 189, 248, 0.14);
            }
            .mc-avatar-emoji-btn.is-selected {
                border: 2px solid var(--accent-blue, #38bdf8);
                background: rgba(56, 189, 248, 0.2);
            }

            .mc-avatar-feedback {
                margin-top: 10px;
                padding: 8px 11px;
                border-radius: 8px;
                font-size: 0.77rem;
                font-weight: 600;
                line-height: 1.4;
            }
            .mc-avatar-feedback.is-info {
                background: rgba(56, 189, 248, 0.14);
                border: 1px solid rgba(56, 189, 248, 0.35);
                color: var(--accent-cyan, #38bdf8);
            }
            .mc-avatar-feedback.is-error {
                background: rgba(239, 68, 68, 0.15);
                border: 1px solid rgba(239, 68, 68, 0.4);
                color: #fca5a5;
            }
            html[data-theme="daylight"] .mc-avatar-feedback.is-error,
            html[data-theme="tropical"] .mc-avatar-feedback.is-error {
                color: #991b1b;
            }
        `;
        document.head.appendChild(style);
    }

    // ----------------------------------------------------------------------
    // 3. UI-RENDERING (SIDEBAR, STATISTIK-RING & EINSTELLUNGEN)
    // ----------------------------------------------------------------------
    function applyAvatarToUI() {
        const hasImg = isValidAvatarSrc(state.avatarUrl);
        const emojiFallback = state.avatarEmoji || '👨‍⚕️';

        // 1. Kleiner Avatar in der rechten Topbar (#bento-top-avatar)
        const topAvatarEl = document.getElementById('bento-top-avatar');
        if (topAvatarEl) {
            if (hasImg) {
                topAvatarEl.classList.add('has-avatar-img');
                topAvatarEl.innerHTML = `<img src="${escapeHtml(state.avatarUrl)}" alt="Profilbild" class="mc-avatar-img" decoding="async" />`;
            } else {
                topAvatarEl.classList.remove('has-avatar-img');
                if (state.avatarEmoji) {
                    topAvatarEl.textContent = state.avatarEmoji;
                }
                // Wenn kein Bild & kein Custom-Emoji gesetzt sind, bleiben die Initialen aus app.js stehen
            }
        }

        // 2. Grosser Avatar im Statistik-Ring (.bento-avatar-center)
        const mainAvatarEl = document.getElementById('bento-main-avatar') || document.querySelector('.bento-avatar-center');
        if (mainAvatarEl) {
            mainAvatarEl.classList.add('mc-avatar-editable');
            mainAvatarEl.setAttribute('role', 'button');
            mainAvatarEl.setAttribute('tabindex', '0');
            mainAvatarEl.setAttribute('title', 'Profilbild hinzufügen oder ändern');
            mainAvatarEl.setAttribute('aria-label', 'Profilbild ändern');

            if (mainAvatarEl.dataset.avatarClickBound !== 'true') {
                mainAvatarEl.dataset.avatarClickBound = 'true';
                mainAvatarEl.addEventListener('click', () => openModal());
                mainAvatarEl.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openModal();
                    }
                });
            }

            if (hasImg) {
                mainAvatarEl.innerHTML = `
                    <img src="${escapeHtml(state.avatarUrl)}" alt="Profilbild" class="mc-avatar-img" decoding="async" />
                    <span class="mc-avatar-edit-overlay">📷<br>Ändern</span>
                `;
            } else {
                mainAvatarEl.innerHTML = `
                    <span class="bento-avatar-emoji">${escapeHtml(emojiFallback)}</span>
                    <span class="mc-avatar-edit-overlay">📷<br>Foto</span>
                `;
            }
        }

        // 3. Settings-Vorschau (#settings-avatar-preview)
        const settingsPreviewEl = document.getElementById('settings-avatar-preview');
        if (settingsPreviewEl) {
            if (hasImg) {
                settingsPreviewEl.innerHTML = `<img src="${escapeHtml(state.avatarUrl)}" alt="Dein Profilbild" class="mc-avatar-img" />`;
            } else {
                settingsPreviewEl.innerHTML = `<span>${escapeHtml(emojiFallback)}</span>`;
            }
        }

        const removeBtn = document.getElementById('settings-avatar-remove-btn');
        if (removeBtn) {
            removeBtn.style.display = (hasImg || state.avatarEmoji) ? 'inline-flex' : 'none';
        }

        const statusLabel = document.getElementById('settings-avatar-status');
        if (statusLabel) {
            if (hasImg && /^https?:\/\//i.test(state.avatarUrl)) {
                statusLabel.textContent = '☁️ In deinem Cloud-Profil gespeichert – sichtbar auf allen Geräten.';
            } else if (hasImg) {
                statusLabel.textContent = '💾 Lokal im Browser gespeichert (melde dich an für Cloud-Sync).';
            } else if (state.avatarEmoji) {
                statusLabel.textContent = `Aktiv: Emoji-Avatar (${state.avatarEmoji}) – jederzeit durch ein Foto ersetzbar.`;
            } else {
                statusLabel.textContent = 'Lade ein eigenes Foto hoch oder wähle ein medizinisches Emoji als Profilbild.';
            }
        }

        // Globaler Event-Dispatch für andere Module (z. B. Klinik-Duell / Community)
        window.dispatchEvent(new CustomEvent('medcheck:avatarUpdated', {
            detail: {
                userId: state.userId,
                avatarUrl: state.avatarUrl,
                avatarEmoji: state.avatarEmoji
            }
        }));
    }

    // ----------------------------------------------------------------------
    // 4. CLOUD-SYNC (SUPABASE STORAGE + USER_PROFILES + AUTH METADATA)
    // ----------------------------------------------------------------------
    async function loadAvatarForCurrentUser() {
        const sb = getSupabase();
        let user = window.currentSessionUser || null;

        if (!user && sb && sb.auth) {
            try {
                const { data } = await sb.auth.getSession();
                user = data?.session?.user || null;
            } catch (_e) {}
        }

        state.userId = user?.id || null;

        // 1. Sofort aus localStorage laden (Zero-Flicker)
        const cached = readLocalAvatar(state.userId);
        if (cached) {
            state.avatarUrl = isValidAvatarSrc(cached.avatarUrl) ? cached.avatarUrl : '';
            state.avatarEmoji = cached.avatarEmoji || '';
            state.storagePath = cached.storagePath || '';
            applyAvatarToUI();
        } else {
            state.avatarUrl = '';
            state.avatarEmoji = '';
            state.storagePath = '';
            applyAvatarToUI();
        }

        if (!user || !sb) return;

        // 2. Cloud-Wahrheit aus user_profiles.avatar_url und Auth-Metadaten holen
        let cloudAvatarUrl = '';
        let cloudEmoji = user.user_metadata?.avatar_emoji || '';
        let cloudPath = user.user_metadata?.avatar_storage_path || '';

        try {
            const { data: prof, error } = await sb
                .from('user_profiles')
                .select('avatar_url')
                .eq('id', user.id)
                .maybeSingle();

            if (!error && prof && typeof prof.avatar_url === 'string' && isValidAvatarSrc(prof.avatar_url)) {
                cloudAvatarUrl = prof.avatar_url;
            }
        } catch (_err) {}

        if (!cloudAvatarUrl && isValidAvatarSrc(user.user_metadata?.avatar_url)) {
            cloudAvatarUrl = user.user_metadata.avatar_url;
        }

        if (cloudAvatarUrl) {
            state.avatarUrl = cloudAvatarUrl;
            state.avatarEmoji = cloudEmoji;
            state.storagePath = cloudPath;
            if (user.email) {
                state.emailAvatarCache.set(user.email.toLowerCase().trim(), cloudAvatarUrl);
            }
            writeLocalAvatar(state, user.id);
            applyAvatarToUI();
        } else if (cloudEmoji && !state.avatarUrl) {
            state.avatarEmoji = cloudEmoji;
            writeLocalAvatar(state, user.id);
            applyAvatarToUI();
        }
    }

    async function persistAvatarRecord({ avatarUrl = '', avatarEmoji = '', storagePath = '' }) {
        const sb = getSupabase();
        let user = window.currentSessionUser || null;
        if (!user && sb && sb.auth) {
            const { data } = await sb.auth.getSession();
            user = data?.session?.user || null;
        }

        state.userId = user?.id || null;
        state.avatarUrl = avatarUrl;
        state.avatarEmoji = avatarEmoji;
        state.storagePath = storagePath;

        if (avatarUrl || avatarEmoji) {
            writeLocalAvatar(state, state.userId);
        } else {
            clearLocalAvatar(state.userId);
        }

        if (user?.email) {
            if (avatarUrl) state.emailAvatarCache.set(user.email.toLowerCase().trim(), avatarUrl);
            else state.emailAvatarCache.delete(user.email.toLowerCase().trim());
        }

        let cloudSynced = false;
        let cloudError = null;

        if (user && sb) {
            // 1. In user_profiles speichern (damit auch andere Nutzer das Bild sehen können)
            try {
                const { error: profErr } = await sb.from('user_profiles').upsert({
                    id: user.id,
                    user_id: user.id,
                    email: user.email?.toLowerCase(),
                    avatar_url: avatarUrl || null,
                    updated_at: new Date().toISOString()
                }, { onConflict: 'id' });

                if (!profErr) {
                    cloudSynced = true;
                } else {
                    cloudError = profErr.message;
                }
            } catch (err) {
                cloudError = err?.message || String(err);
            }

            // 2. Zusätzlich in Auth-Metadaten sichern (funktioniert selbst ohne Spalte avatar_url)
            try {
                const metaAvatar = /^https?:\/\//i.test(avatarUrl) ? avatarUrl : '';
                const { error: metaErr } = await sb.auth.updateUser({
                    data: {
                        avatar_url: metaAvatar,
                        avatar_emoji: avatarEmoji || '',
                        avatar_storage_path: storagePath || ''
                    }
                });
                if (!metaErr) cloudSynced = true;
            } catch (_e) {}
        }

        applyAvatarToUI();
        return { cloudSynced, cloudError };
    }

    async function uploadCroppedAvatarBlob(blob, contentType, ext) {
        const sb = getSupabase();
        let user = window.currentSessionUser || null;
        if (!user && sb && sb.auth) {
            const { data } = await sb.auth.getSession();
            user = data?.session?.user || null;
        }

        const oldPath = state.storagePath;

        // Eingeloggter Nutzer -> Supabase Storage Bucket 'avatars'
        if (user && sb && sb.storage) {
            const filePath = `${user.id}/avatar_${Date.now()}.${ext}`;
            const { error: uploadErr } = await sb.storage
                .from(AVATAR_BUCKET)
                .upload(filePath, blob, {
                    contentType,
                    cacheControl: '31536000',
                    upsert: true
                });

            if (!uploadErr) {
                const { data: pubData } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);
                const publicUrl = pubData?.publicUrl ? `${pubData.publicUrl}?v=${Date.now()}` : '';

                if (publicUrl) {
                    const res = await persistAvatarRecord({
                        avatarUrl: publicUrl,
                        avatarEmoji: '',
                        storagePath: filePath
                    });

                    // Altes Bild im Bucket aufräumen (Best-Effort)
                    if (oldPath && oldPath !== filePath) {
                        sb.storage.from(AVATAR_BUCKET).remove([oldPath]).catch(() => {});
                    }

                    return { mode: 'cloud', ...res };
                }
            } else {
                console.warn('[ProfileAvatar] Storage-Upload fehlgeschlagen, nutze lokalen Fallback:', uploadErr.message);
            }
        }

        // Offline-/Gast-Fallback (kompakte 240x240 Data-URL im localStorage)
        const dataUrl = await blobToDataUrl(blob);
        await persistAvatarRecord({
            avatarUrl: dataUrl,
            avatarEmoji: '',
            storagePath: ''
        });
        return { mode: 'local', cloudSynced: false, cloudError: null };
    }

    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
            reader.readAsDataURL(blob);
        });
    }

    async function removeAvatar() {
        const sb = getSupabase();
        const oldPath = state.storagePath;

        if (oldPath && sb && sb.storage) {
            sb.storage.from(AVATAR_BUCKET).remove([oldPath]).catch(() => {});
        }

        await persistAvatarRecord({ avatarUrl: '', avatarEmoji: '', storagePath: '' });

        // Initialen durch app.js wiederherstellen lassen
        if (typeof window.updateBentoDashboardWidgets === 'function') {
            window.updateBentoDashboardWidgets();
        }
        showToast('Profilbild entfernt', 'positive');
    }

    // ----------------------------------------------------------------------
    // 5. INTERAKTIVER RUNDER CROP-EDITOR (ZOOM + DRAG/TOUCH)
    // ----------------------------------------------------------------------
    function drawCropPreview() {
        const canvas = document.getElementById('mc-avatar-crop-canvas');
        const img = state.crop.img;
        if (!canvas || !img) return;

        const size = canvas.width; // 400
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const scale = state.crop.baseScale * state.crop.zoom;
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;

        // Verschiebung begrenzen, sodass niemals schwarze Ränder im Kreis entstehen
        const maxOffX = Math.max(0, (drawW - size) / 2);
        const maxOffY = Math.max(0, (drawH - size) / 2);
        state.crop.offsetX = Math.max(-maxOffX, Math.min(maxOffX, state.crop.offsetX));
        state.crop.offsetY = Math.max(-maxOffY, Math.min(maxOffY, state.crop.offsetY));

        const x = (size - drawW) / 2 + state.crop.offsetX;
        const y = (size - drawH) / 2 + state.crop.offsetY;

        ctx.clearRect(0, 0, size, size);
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(0, 0, size, size);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, x, y, drawW, drawH);
    }

    function loadFileIntoCropper(file) {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            setModalFeedback('Bitte wähle eine gültige Bilddatei (JPG, PNG oder WebP).', true);
            return;
        }
        if (file.size > 15 * 1024 * 1024) {
            setModalFeedback('Die Datei ist größer als 15 MB. Bitte wähle ein kleineres Foto.', true);
            return;
        }

        if (state.crop.objectUrl) {
            URL.revokeObjectURL(state.crop.objectUrl);
            state.crop.objectUrl = null;
        }

        const objUrl = URL.createObjectURL(file);
        state.crop.objectUrl = objUrl;

        const img = new Image();
        img.onload = () => {
            const canvasSize = 400;
            const minSide = Math.min(img.naturalWidth || 1, img.naturalHeight || 1);
            state.crop.img = img;
            state.crop.baseScale = canvasSize / minSide;
            state.crop.zoom = 1;
            state.crop.offsetX = 0;
            state.crop.offsetY = 0;

            const dropzone = document.getElementById('mc-avatar-dropzone');
            const cropPanel = document.getElementById('mc-avatar-crop-panel');
            const zoomSlider = document.getElementById('mc-avatar-zoom-slider');
            const saveBtn = document.getElementById('mc-avatar-save-btn');

            if (dropzone) dropzone.style.display = 'none';
            if (cropPanel) cropPanel.style.display = 'flex';
            if (zoomSlider) zoomSlider.value = '1';
            if (saveBtn) saveBtn.disabled = false;

            setModalFeedback('', false);
            drawCropPreview();
        };
        img.onerror = () => {
            setModalFeedback('Das Bild konnte im Browser nicht geöffnet werden.', true);
        };
        img.src = objUrl;
    }

    async function exportCroppedBlob() {
        const canvas = document.getElementById('mc-avatar-crop-canvas');
        if (!canvas || !state.crop.img) {
            throw new Error('Kein Bild ausgewählt.');
        }

        const toBlob = (mime, quality) => new Promise(resolve => {
            canvas.toBlob(b => resolve(b), mime, quality);
        });

        let blob = await toBlob('image/webp', 0.86);
        let contentType = 'image/webp';
        let ext = 'webp';

        if (!blob || blob.type !== 'image/webp') {
            blob = await toBlob('image/jpeg', 0.88);
            contentType = 'image/jpeg';
            ext = 'jpg';
        }

        if (!blob) throw new Error('Bild-Export fehlgeschlagen.');
        return { blob, contentType, ext };
    }

    // ----------------------------------------------------------------------
    // 6. UPLOAD- & BEARBEITUNGS-MODAL
    // ----------------------------------------------------------------------
    function setModalFeedback(msg, isError = false) {
        const el = document.getElementById('mc-avatar-feedback');
        if (!el) return;
        if (!msg) {
            el.style.display = 'none';
            el.textContent = '';
            return;
        }
        el.style.display = 'block';
        el.className = `mc-avatar-feedback ${isError ? 'is-error' : 'is-info'}`;
        el.textContent = msg;
    }

    function cleanupModal() {
        if (state.crop.objectUrl) {
            URL.revokeObjectURL(state.crop.objectUrl);
            state.crop.objectUrl = null;
        }
        state.crop.img = null;
        state.crop.dragging = false;

        if (state.pasteHandler) {
            document.removeEventListener('paste', state.pasteHandler);
            state.pasteHandler = null;
        }
        if (state.keyHandler) {
            document.removeEventListener('keydown', state.keyHandler);
            state.keyHandler = null;
        }
        if (state.modal) {
            state.modal.remove();
            state.modal = null;
        }
    }

    function closeModal() {
        cleanupModal();
    }

    function openModal() {
        injectStyles();
        cleanupModal();

        const hasExisting = isValidAvatarSrc(state.avatarUrl) || Boolean(state.avatarEmoji);

        const backdrop = document.createElement('div');
        backdrop.id = 'mc-profile-avatar-modal';
        backdrop.className = 'mc-dialog-backdrop';
        backdrop.innerHTML = `
            <div class="mc-dialog-card mc-avatar-modal-card" role="dialog" aria-modal="true" aria-labelledby="mc-avatar-modal-title">
                <div class="mc-dialog-kicker">Profil & Identität</div>
                <div class="mc-dialog-title" id="mc-avatar-modal-title">Profilbild festlegen</div>

                <input type="file" id="mc-avatar-file-input" accept="image/jpeg,image/png,image/webp" style="display:none;" />

                <div class="mc-avatar-dropzone" id="mc-avatar-dropzone" tabindex="0">
                    <div style="font-size:1.8rem; margin-bottom:4px;">📷</div>
                    <div class="mc-avatar-drop-title">Foto auswählen, hierher ziehen oder mit <kbd>Cmd/Strg+V</kbd> einfügen</div>
                    <div class="mc-avatar-drop-hint">JPG, PNG oder WebP · automatischer runder 400×400 Zuschnitt</div>
                </div>

                <div class="mc-avatar-crop-panel" id="mc-avatar-crop-panel" style="display:none;">
                    <div class="mc-avatar-crop-canvas-wrap" id="mc-avatar-crop-wrap" data-preserve-dark>
                        <canvas id="mc-avatar-crop-canvas" class="mc-avatar-crop-canvas" width="400" height="400"></canvas>
                    </div>
                    <div class="mc-avatar-crop-hint">Bild mit Maus oder Finger verschieben, um den Ausschnitt auszurichten</div>
                    <div class="mc-avatar-crop-controls">
                        <span>🔍 Zoom</span>
                        <input type="range" id="mc-avatar-zoom-slider" min="1" max="3" step="0.02" value="1" />
                        <button type="button" class="ghost-tool-btn" id="mc-avatar-change-file-btn" style="padding:4px 8px; font-size:0.72rem;">Anderes Foto</button>
                    </div>
                </div>

                <div class="mc-avatar-emoji-section">
                    <div class="mc-avatar-emoji-label">Oder schnellen Klinik-Avatar wählen</div>
                    <div class="mc-avatar-emoji-grid">
                        ${EMOJI_PRESETS.map(em => `
                            <button type="button"
                                    class="mc-avatar-emoji-btn ${!state.avatarUrl && state.avatarEmoji === em ? 'is-selected' : ''}"
                                    data-preset-emoji="${escapeHtml(em)}"
                                    title="Avatar ${escapeHtml(em)} wählen">${em}</button>
                        `).join('')}
                    </div>
                </div>

                <div id="mc-avatar-feedback" class="mc-avatar-feedback" style="display:none;"></div>

                <div class="mc-dialog-actions" style="justify-content:space-between;">
                    <div>
                        ${hasExisting ? `
                            <button type="button" class="action-btn secondary btn-sm" id="mc-avatar-delete-btn" style="color:var(--error, #ef4444);">
                                🗑️ Entfernen
                            </button>
                        ` : ''}
                    </div>
                    <div style="display:flex; gap:8px;">
                        <button type="button" class="action-btn secondary btn-sm" id="mc-avatar-cancel-btn">Abbrechen</button>
                        <button type="button" class="action-btn btn-sm" id="mc-avatar-save-btn" disabled>☁️ Speichern</button>
                    </div>
                </div>
            </div>
        `;

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeModal();
        });

        document.body.appendChild(backdrop);
        state.modal = backdrop;

        const fileInput = document.getElementById('mc-avatar-file-input');
        const dropzone = document.getElementById('mc-avatar-dropzone');
        const changeBtn = document.getElementById('mc-avatar-change-file-btn');
        const zoomSlider = document.getElementById('mc-avatar-zoom-slider');
        const cropWrap = document.getElementById('mc-avatar-crop-wrap');
        const saveBtn = document.getElementById('mc-avatar-save-btn');
        const cancelBtn = document.getElementById('mc-avatar-cancel-btn');
        const deleteBtn = document.getElementById('mc-avatar-delete-btn');

        dropzone?.addEventListener('click', () => fileInput?.click());
        dropzone?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInput?.click();
            }
        });
        changeBtn?.addEventListener('click', () => fileInput?.click());

        fileInput?.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                loadFileIntoCropper(e.target.files[0]);
                fileInput.value = '';
            }
        });

        ['dragenter', 'dragover'].forEach(evt => {
            dropzone?.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('is-dragover');
            });
        });
        ['dragleave', 'drop'].forEach(evt => {
            dropzone?.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('is-dragover');
            });
        });
        dropzone?.addEventListener('drop', (e) => {
            const f = e.dataTransfer?.files?.[0];
            if (f) loadFileIntoCropper(f);
        });

        // Zoom & Drag/Touch auf dem runden Crop-Canvas
        zoomSlider?.addEventListener('input', (e) => {
            state.crop.zoom = Number(e.target.value) || 1;
            drawCropPreview();
        });

        if (cropWrap) {
            const ratioFactor = () => 400 / Math.max(1, cropWrap.clientWidth || 228);

            cropWrap.addEventListener('pointerdown', (e) => {
                if (!state.crop.img) return;
                state.crop.dragging = true;
                state.crop.startX = e.clientX;
                state.crop.startY = e.clientY;
                cropWrap.setPointerCapture?.(e.pointerId);
            });

            cropWrap.addEventListener('pointermove', (e) => {
                if (!state.crop.dragging || !state.crop.img) return;
                const factor = ratioFactor();
                state.crop.offsetX += (e.clientX - state.crop.startX) * factor;
                state.crop.offsetY += (e.clientY - state.crop.startY) * factor;
                state.crop.startX = e.clientX;
                state.crop.startY = e.clientY;
                drawCropPreview();
            });

            const stopDrag = () => { state.crop.dragging = false; };
            cropWrap.addEventListener('pointerup', stopDrag);
            cropWrap.addEventListener('pointercancel', stopDrag);

            cropWrap.addEventListener('wheel', (e) => {
                if (!state.crop.img) return;
                e.preventDefault();
                const nextZoom = Math.max(1, Math.min(3, state.crop.zoom + (e.deltaY < 0 ? 0.12 : -0.12)));
                state.crop.zoom = Number(nextZoom.toFixed(2));
                if (zoomSlider) zoomSlider.value = String(state.crop.zoom);
                drawCropPreview();
            }, { passive: false });
        }

        // Emoji-Preset direkt anwenden
        backdrop.querySelectorAll('.mc-avatar-emoji-btn[data-preset-emoji]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (state.isSaving) return;
                const chosenEmoji = btn.getAttribute('data-preset-emoji');
                if (!chosenEmoji) return;

                state.isSaving = true;
                try {
                    const oldPath = state.storagePath;
                    const sb = getSupabase();
                    if (oldPath && sb && sb.storage) {
                        sb.storage.from(AVATAR_BUCKET).remove([oldPath]).catch(() => {});
                    }
                    await persistAvatarRecord({ avatarUrl: '', avatarEmoji: chosenEmoji, storagePath: '' });
                    if (typeof window.triggerHaptic === 'function') window.triggerHaptic(8);
                    showToast(`${chosenEmoji} Avatar gespeichert!`, 'positive');
                    closeModal();
                } finally {
                    state.isSaving = false;
                }
            });
        });

        // Foto speichern
        saveBtn?.addEventListener('click', async () => {
            if (state.isSaving || !state.crop.img) return;
            state.isSaving = true;
            saveBtn.disabled = true;
            saveBtn.textContent = '⏳ Speichere...';
            setModalFeedback('Profilbild wird optimiert und gespeichert...', false);

            try {
                const { blob, contentType, ext } = await exportCroppedBlob();
                const res = await uploadCroppedAvatarBlob(blob, contentType, ext);
                if (typeof window.triggerHaptic === 'function') window.triggerHaptic(10);
                showToast(
                    res.mode === 'cloud'
                        ? '☁️ Profilbild in der Cloud gespeichert!'
                        : '📷 Profilbild lokal gespeichert!',
                    'positive'
                );
                closeModal();
            } catch (err) {
                console.error('[ProfileAvatar] Speicherfehler:', err);
                setModalFeedback(err?.message || 'Profilbild konnte nicht gespeichert werden.', true);
                saveBtn.disabled = false;
                saveBtn.textContent = '☁️ Speichern';
            } finally {
                state.isSaving = false;
            }
        });

        cancelBtn?.addEventListener('click', closeModal);

        deleteBtn?.addEventListener('click', async () => {
            if (state.isSaving) return;
            state.isSaving = true;
            try {
                await removeAvatar();
                closeModal();
            } finally {
                state.isSaving = false;
            }
        });

        // Cmd/Strg+V Paste-Support
        state.pasteHandler = (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of Array.from(items)) {
                if (item.type && item.type.startsWith('image/')) {
                    const blob = item.getAsFile();
                    if (blob) {
                        e.preventDefault();
                        loadFileIntoCropper(blob);
                        break;
                    }
                }
            }
        };
        document.addEventListener('paste', state.pasteHandler);

        state.keyHandler = (e) => {
            if (e.key === 'Escape') closeModal();
        };
        document.addEventListener('keydown', state.keyHandler);
    }

    // ----------------------------------------------------------------------
    // 7. PUBLIC HELPER FÜR ANDERE MODULE (Z. B. KLINIK-DUELL / FRIENDS)
    // ----------------------------------------------------------------------
    async function prefetchAvatarsForEmails(emails = []) {
        const sb = getSupabase();
        const cleanList = Array.from(new Set(
            (Array.isArray(emails) ? emails : [])
                .map(e => String(e || '').toLowerCase().trim())
                .filter(e => e.includes('@') && !state.emailAvatarCache.has(e))
        ));
        if (!sb || cleanList.length === 0) return state.emailAvatarCache;

        try {
            const { data, error } = await sb
                .from('user_profiles')
                .select('email, avatar_url')
                .in('email', cleanList);

            if (!error && Array.isArray(data)) {
                data.forEach(row => {
                    if (row?.email && isValidAvatarSrc(row.avatar_url)) {
                        state.emailAvatarCache.set(row.email.toLowerCase().trim(), row.avatar_url);
                    }
                });
            }
        } catch (_e) {}

        return state.emailAvatarCache;
    }

    function getAvatarForEmail(email) {
        const clean = String(email || '').toLowerCase().trim();
        if (!clean) return null;
        if (window.currentSessionUser?.email?.toLowerCase().trim() === clean && isValidAvatarSrc(state.avatarUrl)) {
            return state.avatarUrl;
        }
        return state.emailAvatarCache.get(clean) || null;
    }

    // ----------------------------------------------------------------------
    // 8. LIFECYCLE-HOOKS & BOOTSTRAP
    // ----------------------------------------------------------------------
    function bindBentoHook() {
        if (typeof window.updateBentoDashboardWidgets === 'function' && !window.updateBentoDashboardWidgets._avatarWrapped) {
            const orig = window.updateBentoDashboardWidgets;
            const wrapped = function() {
                const res = orig.apply(this, arguments);
                applyAvatarToUI();
                return res;
            };
            wrapped._avatarWrapped = true;
            window.updateBentoDashboardWidgets = wrapped;
        }
    }

    async function waitAndBindAuth() {
        let attempts = 0;
        const poll = setInterval(async () => {
            attempts++;
            const sb = getSupabase();
            if (sb && sb.auth) {
                clearInterval(poll);
                await loadAvatarForCurrentUser();
                if (!state.authBound) {
                    state.authBound = true;
                    sb.auth.onAuthStateChange(async (event) => {
                        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
                            await loadAvatarForCurrentUser();
                        }
                    });
                }
            } else if (attempts >= 40) {
                clearInterval(poll);
            }
        }, 200);
    }

    function init() {
        injectStyles();
        bindBentoHook();

        // Sofortigen lokalen Cache anzeigen (Zero-Flicker)
        const initialCached = readLocalAvatar(null);
        if (initialCached) {
            state.avatarUrl = isValidAvatarSrc(initialCached.avatarUrl) ? initialCached.avatarUrl : '';
            state.avatarEmoji = initialCached.avatarEmoji || '';
            state.storagePath = initialCached.storagePath || '';
        }
        applyAvatarToUI();
        waitAndBindAuth();
    }

    async function confirmRemoveAvatar() {
        let confirmed = false;
        if (window.MedUI && typeof window.MedUI.openDialog === 'function') {
            confirmed = !!(await window.MedUI.openDialog({
                kicker: 'Profilbild',
                title: 'Profilbild entfernen?',
                message: 'Dein aktuelles Profilbild wird entfernt und durch deine Initialen bzw. den Standard-Avatar ersetzt.',
                confirmText: 'Entfernen',
                cancelText: 'Abbrechen',
                danger: true
            }));
        } else {
            confirmed = window.confirm('Möchtest du dein Profilbild wirklich entfernen?');
        }
        if (!confirmed) return;
        await removeAvatar();
    }

    window.ProfileAvatarManager = {
        init,
        openModal,
        closeModal,
        removeAvatar,
        confirmRemoveAvatar,
        applyAvatarToUI,
        loadAvatarForCurrentUser,
        getMyAvatar: () => ({ avatarUrl: state.avatarUrl, avatarEmoji: state.avatarEmoji }),
        getAvatarForEmail,
        prefetchAvatarsForEmails
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
