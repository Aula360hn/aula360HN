// --- 3. UI KERNEL ---
const UI = {
    getAiSparkleIconSvg(size = 18, onDark = false) {
        const gid = 'a360AiGrad_' + (onDark ? 'w' : 'c');
        const strokeVal = onDark ? '#ffffff' : `url(#${gid})`;
        const fillVal = onDark ? '#ffffff' : `url(#${gid})`;
        const defs = onDark ? '' : `<defs><linearGradient id="${gid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#06b6d4"/><stop offset="50%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>`;
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle;flex-shrink:0;">${defs}<path d="M11.5 4.5H7.2C5.43 4.5 4 5.93 4 7.7V16.8C4 18.57 5.43 20 7.2 20H16.3C18.07 20 19.5 18.57 19.5 16.8V13" stroke="${strokeVal}" stroke-width="2" stroke-linecap="round"/><path d="M11.5 7.8C11.8 10.6 13.4 12.2 16.2 12.5C13.4 12.8 11.8 14.4 11.5 17.2C11.2 14.4 9.6 12.8 6.8 12.5C9.6 12.2 11.2 10.6 11.5 7.8Z" fill="${fillVal}"/><path d="M19.2 5.8C19.38 7.35 20.15 8.12 21.7 8.3C20.15 8.48 19.38 9.25 19.2 10.8C19.02 9.25 18.25 8.48 16.7 8.3C18.25 8.12 19.02 7.35 19.2 5.8Z" fill="${fillVal}"/><path d="M16.5 2C16.62 3.05 17.15 3.58 18.2 3.7C17.15 3.82 16.62 4.35 16.5 5.4C16.38 4.35 15.85 3.82 14.8 3.7C15.85 3.58 16.38 3.05 16.5 2Z" fill="${fillVal}"/></svg>`;
    },

    getCheckIconSvg(size = 20, color = '#f97316') {
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0;" aria-hidden="true"><path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/></svg>`;
    },

    playSound(type = 'success') {
        if (typeof document !== 'undefined' && document.hidden) return;
        if (!Store.data.configPreferencias || !Store.data.configPreferencias.sonidosHabilitados) return;
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            
            if (type === 'success') {
                // Arpegio brillante (Alegre)
                [1046.50, 1318.51, 1567.98].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    const startTime = ctx.currentTime + (i * 0.08);
                    gain.gain.setValueAtTime(0, startTime);
                    gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);
                    osc.start(startTime);
                    osc.stop(startTime + 0.2);
                });
            } else if (type === 'error') {
                // Dos zumbidos graves (Error)
                [150, 140].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.value = freq;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    const startTime = ctx.currentTime + (i * 0.15);
                    gain.gain.setValueAtTime(0, startTime);
                    gain.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);
                    osc.start(startTime);
                    osc.stop(startTime + 0.15);
                });
            } else if (type === 'warning') {
                // Tono vibrante de alerta
                [440, 523.25, 659.25].forEach((freq) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.value = freq;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    gain.gain.setValueAtTime(0, ctx.currentTime);
                    gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.05);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                });
            } else if (type === 'info') {
                // Campana suave
                [800, 1600].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    gain.gain.setValueAtTime(0, ctx.currentTime);
                    gain.gain.linearRampToValueAtTime(i === 0 ? 0.2 : 0.05, ctx.currentTime + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.5);
                });
            } else if (type === 'pop') {
                // Burbuja
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.05);
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.setValueAtTime(0, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.05);
            } else {
                // Click neutral corto
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'square';
                osc.frequency.value = 800;
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.setValueAtTime(0, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.02);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.02);
            }
            // Liberar hardware de audio inmediatamente después del tono para evitar WakeLock de batería en tablets/móviles
            setTimeout(() => {
                try {
                    if (ctx && ctx.state !== 'closed' && typeof ctx.close === 'function') {
                        ctx.close();
                    }
                } catch (e) {}
            }, 650);
        } catch(e) { /* Audio not supported or blocked */ }
    },
    async copyText(text, successMessage = 'Copiado al portapapeles') {
        try {
            if (window.Capacitor && window.Capacitor.Plugins.Clipboard) {
                await window.Capacitor.Plugins.Clipboard.write({ string: text });
                this.toast(successMessage, 'success');
            } else if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                this.toast(successMessage, 'success');
            } else {
                const textArea = document.createElement("textarea");
                textArea.value = text;
                document.body.appendChild(textArea);
                textArea.select();
                try {
                    document.execCommand('copy');
                    this.toast(successMessage, 'success');
                } catch (err) {
                    this.toast('Error al copiar al portapapeles', 'error');
                }
                document.body.removeChild(textArea);
            }
        } catch (e) {
            console.error('Copy Error:', e);
            this.toast('Error al copiar al portapapeles', 'error');
        }
    },
    isMobileDevice() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
               (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
    },
    _currentShareData: null,
    async shareData(options) {
        options = options || {};

        // En dispositivos móviles (Android / iOS / Capacitor), usar la hoja nativa del celular
        const isMobile = this.isMobileDevice();
        if (isMobile && !options.forceModal) {
            try {
                if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share) {
                    const canShare = await window.Capacitor.Plugins.Share.canShare();
                    if (canShare.value) {
                        if (options.blob && options.fileName && window.Capacitor.Plugins.Filesystem) {
                            try {
                                const reader = new FileReader();
                                const base64Data = await new Promise((resolve) => {
                                    reader.onloadend = () => resolve(reader.result.split(',')[1]);
                                    reader.readAsDataURL(options.blob);
                                });
                                
                                const result = await window.Capacitor.Plugins.Filesystem.writeFile({
                                    path: options.fileName,
                                    data: base64Data,
                                    directory: 'CACHE'
                                });
                                
                                await window.Capacitor.Plugins.Share.share({
                                    title: options.title || 'Compartir',
                                    text: options.text || '',
                                    url: result.uri,
                                    dialogTitle: 'Compartir'
                                });
                                return true;
                            } catch (e) { console.error('Share blob error:', e); }
                        } else {
                            await window.Capacitor.Plugins.Share.share(options);
                            return true;
                        }
                    }
                }
                
                // En navegador móvil web
                if (navigator.share && navigator.canShare) {
                    let shareOpts = { title: options.title, text: options.text, url: options.url };
                    if (options.blob && options.fileName) {
                        const file = new File([options.blob], options.fileName, { type: options.blob.type || 'application/pdf', lastModified: Date.now() });
                        if (navigator.canShare({ files: [file] })) {
                            shareOpts.files = [file];
                        }
                    }
                    await navigator.share(shareOpts);
                    return true;
                }
            } catch (e) {
                console.error('Mobile Share Error:', e);
                if (e.name === 'AbortError' || e.message === 'Share canceled') {
                    return false;
                }
                // Si falla en móvil, abrir modal de la app
                return this.showShareModal(options);
            }
        }

        // En PC / Escritorio (Windows / Mac / Web desktop):
        // Mostrar el modal elegante, moderno y propio de la aplicación en lugar del diálogo tosco del sistema
        return this.showShareModal(options);
    },
    showShareModal(options) {
        options = options || {};
        this._currentShareData = options;

        const title = options.title || 'Compartir';
        const fileName = options.fileName || (options.blob ? 'documento.pdf' : '');
        const isPdf = Boolean(fileName.toLowerCase().endsWith('.pdf') || (options.blob && options.blob.type && options.blob.type.includes('pdf')));

        let sizeText = '';
        if (options.blob && options.blob.size) {
            const bytes = options.blob.size;
            if (bytes < 1024) sizeText = bytes + ' B';
            else if (bytes < 1048576) sizeText = (bytes / 1024).toFixed(1) + ' KB';
            else sizeText = (bytes / 1048576).toFixed(1) + ' MB';
        }

        const hasBlob = Boolean(options.blob);
        const hasText = Boolean(options.text || options.url);
        const canNativeShare = Boolean(navigator.share);

        const modalHtml = `
            <div class="modern-share-modal" style="display:flex; flex-direction:column; gap:14px; font-family:inherit;">
                <!-- Tarjeta del archivo / elemento -->
                ${fileName ? `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px 14px; display:flex; align-items:center; gap:12px; box-shadow:0 1px 3px rgba(0,0,0,0.03);">
                    <div style="width:42px; height:42px; border-radius:12px; background:${isPdf ? '#fee2e2' : '#e0f2fe'}; color:${isPdf ? '#ef4444' : '#0284c7'}; display:grid; place-items:center; flex-shrink:0;">
                        <i data-lucide="${isPdf ? 'file-text' : 'file'}" style="width:22px; height:22px;"></i>
                    </div>
                    <div style="flex:1; min-width:0;">
                        <div style="font-size:13px; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${fileName}">
                            ${fileName}
                        </div>
                        <div style="font-size:11.5px; color:#64748b; font-weight:600; display:flex; align-items:center; gap:6px; margin-top:2px;">
                            ${sizeText ? `<span>${sizeText}</span><span>&bull;</span>` : ''}
                            <span style="color:#16a34a; font-weight:700;">Documento listo</span>
                        </div>
                    </div>
                </div>
                ` : `
                <div style="font-size:12.5px; color:#64748b; line-height:1.4;">
                    Selecciona cómo deseas compartir o exportar este contenido:
                </div>
                `}

                <!-- Acciones Principales -->
                <div style="display:flex; flex-direction:column; gap:10px;">
                    ${hasBlob && canNativeShare ? `
                    <!-- Opción 1: Enviar el archivo PDF REAL directo a WhatsApp usando la integración de Windows -->
                    <button type="button" onclick="UI.triggerNativeShare()" style="background:linear-gradient(135deg, #15803d, #22c55e); color:#ffffff; border:none; border-radius:12px; padding:12px 16px; display:flex; align-items:center; gap:14px; cursor:pointer; text-align:left; box-shadow:0 3px 10px rgba(34,197,94,0.3); transition:all 0.15s;" onmouseover="this.style.boxShadow='0 6px 16px rgba(34,197,94,0.45)'" onmouseout="this.style.boxShadow='0 3px 10px rgba(34,197,94,0.3)'">
                        <div style="width:36px; height:36px; border-radius:10px; background:rgba(255,255,255,0.22); display:grid; place-items:center; flex-shrink:0;">
                            <svg style="width:20px; height:20px; fill:currentColor;" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.044c.101-.116.433-.506.549-.68.116-.174.232-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.394-10.416c-5.521 0-10 4.478-10 10 0 1.772.463 3.437 1.271 4.886l-1.35 4.93 5.048-1.324c1.405.768 3.011 1.208 4.717 1.208 5.522 0 10-4.478 10-10 0-5.521-4.478-10-9.686-10z"/></svg>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:13.5px; font-weight:800; line-height:1.2; display:flex; align-items:center; gap:6px;">
                                <span>Enviar Archivo PDF a WhatsApp (Directo)</span>
                                <span style="font-size:10px; font-weight:700; background:rgba(255,255,255,0.25); padding:1px 6px; border-radius:6px;">Adjunto Real</span>
                            </div>
                            <div style="font-size:11px; opacity:0.92; font-weight:500; margin-top:2px;">Transfiere el archivo PDF real y completo directamente a WhatsApp</div>
                        </div>
                    </button>
                    ` : ''}

                    ${hasBlob ? `
                    <!-- Opción 2: Descargar archivo localmente -->
                    <button type="button" onclick="UI.downloadSharedFile()" style="background:#0b4fa3; color:#ffffff; border:none; border-radius:12px; padding:12px 16px; display:flex; align-items:center; gap:14px; cursor:pointer; text-align:left; box-shadow:0 3px 10px rgba(37,99,235,0.25); transition:all 0.15s;" onmouseover="this.style.boxShadow='0 6px 16px rgba(37,99,235,0.35)'" onmouseout="this.style.boxShadow='0 3px 10px rgba(37,99,235,0.25)'">
                        <div style="width:36px; height:36px; border-radius:10px; background:rgba(255,255,255,0.2); display:grid; place-items:center; flex-shrink:0;">
                            <i data-lucide="download" style="width:20px; height:20px;"></i>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:13.5px; font-weight:800; line-height:1.2;">Guardar PDF en dispositivo</div>
                            <div style="font-size:11px; opacity:0.9; font-weight:500; margin-top:2px;">Guarda el archivo en Descargas para compartirlo o imprimirlo</div>
                        </div>
                    </button>
                    ` : ''}

                    <!-- Opción 3: Abrir app de WhatsApp para enviar texto -->
                    <button type="button" onclick="UI.shareViaWhatsApp('app')" style="background:#f8fafc; border:1.5px solid #cbd5e1; color:#0f172a; border-radius:12px; padding:10px 16px; display:flex; align-items:center; gap:14px; cursor:pointer; text-align:left; transition:all 0.15s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                        <div style="width:36px; height:36px; border-radius:10px; background:#dcfce7; color:#16a34a; display:grid; place-items:center; flex-shrink:0;">
                            <svg style="width:19px; height:19px; fill:currentColor;" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.275.072.376-.044c.101-.116.433-.506.549-.68.116-.174.232-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824zm-3.394-10.416c-5.521 0-10 4.478-10 10 0 1.772.463 3.437 1.271 4.886l-1.35 4.93 5.048-1.324c1.405.768 3.011 1.208 4.717 1.208 5.522 0 10-4.478 10-10 0-5.521-4.478-10-9.686-10z"/></svg>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:13px; font-weight:800; line-height:1.2;">Abrir Chat de WhatsApp (con texto)</div>
                            <div style="font-size:11px; color:#64748b; font-weight:500; margin-top:2px;">Guarda el PDF y abre WhatsApp para adjuntarlo al chat</div>
                        </div>
                    </button>

                    ${hasBlob && isPdf ? `
                    <!-- Opción 4: Abrir en pestaña / Vista Previa -->
                    <button type="button" onclick="UI.openSharedBlobTab()" style="background:#f8fafc; border:1.5px solid #cbd5e1; color:#0f172a; border-radius:12px; padding:10px 16px; display:flex; align-items:center; gap:14px; cursor:pointer; text-align:left; transition:all 0.15s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                        <div style="width:36px; height:36px; border-radius:10px; background:#eff6ff; color:#2563eb; display:grid; place-items:center; flex-shrink:0;">
                            <i data-lucide="external-link" style="width:19px; height:19px;"></i>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:13px; font-weight:800; line-height:1.2;">Abrir Vista Previa en Pestaña</div>
                            <div style="font-size:11px; color:#64748b; font-weight:500; margin-top:2px;">Visualiza o imprime directamente en el visor de tu navegador</div>
                        </div>
                    </button>
                    ` : ''}

                    ${hasText ? `
                    <!-- Opción 5: Copiar información al portapapeles -->
                    <button type="button" onclick="UI.copySharedText()" style="background:#f8fafc; border:1.5px solid #cbd5e1; color:#0f172a; border-radius:12px; padding:10px 16px; display:flex; align-items:center; gap:14px; cursor:pointer; text-align:left; transition:all 0.15s;" onmouseover="this.style.background='#f1f5f9'" onmouseout="this.style.background='#f8fafc'">
                        <div style="width:36px; height:36px; border-radius:10px; background:#f1f5f9; color:#475569; display:grid; place-items:center; flex-shrink:0;">
                            <i data-lucide="copy" style="width:19px; height:19px;"></i>
                        </div>
                        <div style="flex:1; min-width:0;">
                            <div style="font-size:13px; font-weight:800; line-height:1.2;">Copiar Información</div>
                            <div style="font-size:11px; color:#64748b; font-weight:500; margin-top:2px;">Copia el texto al portapapeles para pegarlo donde gustes</div>
                        </div>
                    </button>
                    ` : ''}
                </div>

                ${canNativeShare ? `
                <!-- Fallback discreto a la ventana nativa del sistema si el usuario lo prefiere -->
                <div style="text-align:center; padding-top:6px; border-top:1px dashed #e2e8f0; margin-top:2px;">
                    <button type="button" onclick="UI.triggerNativeShare()" style="background:none; border:none; color:#64748b; font-size:11.5px; font-weight:600; text-decoration:underline; cursor:pointer; display:inline-flex; align-items:center; gap:5px; padding:4px 8px;" title="Abrir la ventana de compartir nativa de Windows">
                        <span>O usar la ventana del sistema operativo Windows</span>
                        <i data-lucide="share" style="width:11px; height:11px;"></i>
                    </button>
                </div>
                ` : ''}
            </div>
        `;

        const footerHtml = `
            <button type="button" class="btn btn-secondary" onclick="UI.closeModal()" style="border-radius:10px; font-weight:700; font-size:13px; padding:8px 20px; width:100%;">
                Cerrar
            </button>
        `;

        this.modal(title, modalHtml, footerHtml, { dialog: true });
        return 'modal_opened';
    },

    downloadSharedFile() {
        if (!this._currentShareData || !this._currentShareData.blob) {
            this.toast('No hay archivo disponible para descargar', 'warning');
            return;
        }
        const { blob, fileName } = this._currentShareData;
        const name = fileName || 'documento.pdf';
        const safeBlob = (blob instanceof Blob && blob.type)
            ? blob
            : new Blob([blob], { type: name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream' });

        try {
            const url = URL.createObjectURL(safeBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            a.rel = 'noopener';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                if (a.parentNode) document.body.removeChild(a);
            }, 1500);
            setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 60000);
            this.toast('Archivo descargado correctamente ✅', 'success');
        } catch (e) {
            console.error('Error al descargar:', e);
            this.toast('Error al descargar archivo', 'error');
        }
    },

    shareViaWhatsApp(target = 'app') {
        if (!this._currentShareData) return;
        const { blob, fileName, text, url } = this._currentShareData;

        let shareMsg = (text || '').trim();
        if (fileName && !shareMsg.includes(fileName)) {
            shareMsg = shareMsg ? `${shareMsg}\n(Documento oficial: ${fileName})` : `(Documento oficial: ${fileName})`;
        }
        if (url && !shareMsg.includes(url)) {
            shareMsg = shareMsg ? `${shareMsg}\n${url}` : url;
        }

        if (blob) {
            // Descarga el archivo para que el usuario lo tenga en Descargas listo para adjuntar
            this.downloadSharedFile();
        }

        if (target === 'app') {
            // Disparar la aplicación de escritorio de WhatsApp instalada en Windows (con leve pausa para no cancelar la descarga del PDF)
            const waAppUri = shareMsg 
                ? `whatsapp://send?text=${encodeURIComponent(shareMsg)}` 
                : 'whatsapp://';

            this.toast(blob ? 'PDF descargado en Descargas. En WhatsApp, adjúntalo con el clip 📎 o arrástralo' : 'Abriendo app de WhatsApp...', 'info');

            setTimeout(() => {
                const a = document.createElement('a');
                a.href = waAppUri;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                setTimeout(() => {
                    if (a.parentNode) a.parentNode.removeChild(a);
                }, 600);
            }, blob ? 500 : 50);
        } else {
            // Abrir WhatsApp Web en el navegador
            const waWebUrl = shareMsg 
                ? `https://web.whatsapp.com/send?text=${encodeURIComponent(shareMsg)}` 
                : 'https://web.whatsapp.com';

            this.toast(blob ? 'PDF descargado. En WhatsApp Web, adjúntalo con el clip 📎' : 'Abriendo WhatsApp Web...', 'info');
            setTimeout(() => {
                window.open(waWebUrl, '_blank');
            }, 400);
        }
    },

    openSharedBlobTab() {
        if (!this._currentShareData || !this._currentShareData.blob) {
            this.toast('No hay vista previa disponible', 'warning');
            return;
        }
        try {
            const url = URL.createObjectURL(this._currentShareData.blob);
            window.open(url, '_blank');
        } catch (e) {
            console.error('Error abriendo vista previa:', e);
            this.toast('No se pudo abrir la vista previa', 'error');
        }
    },

    copySharedText() {
        if (!this._currentShareData) return;
        const { text, url, fileName } = this._currentShareData;
        const content = [text, url, fileName].filter(Boolean).join('\n');
        if (content) {
            this.copyText(content, 'Información copiada al portapapeles ✅');
        }
    },

    async triggerNativeShare() {
        if (!this._currentShareData || !navigator.share) return;
        const options = this._currentShareData;
        this.closeModal();

        try {
            let shareOpts = { title: options.title, text: options.text, url: options.url };
            if (options.blob && options.fileName) {
                const file = new File([options.blob], options.fileName, { type: options.blob.type || 'application/pdf', lastModified: Date.now() });
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    shareOpts.files = [file];
                }
            }
            await navigator.share(shareOpts);
            this.toast('Compartido exitosamente', 'success');
        } catch (e) {
            if (e.name !== 'AbortError' && e.message !== 'Share canceled') {
                console.error('Native share error:', e);
            }
        }
    },
    toast(msg, type = 'success') {
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `<span>${msg}</span>`;
        document.getElementById('toast-container').appendChild(el);
        setTimeout(() => el.remove(), 3000);
        this.playSound(type);
        if (type === 'success' && typeof Tutor360 !== 'undefined' && typeof Tutor360.react === 'function') {
            Tutor360.react('success', 3000);
        }
    },
    showSpinner() {
        // Avoid double-loader flash while the initial startup splash is still covering the screen
        const splash = document.getElementById('gdhn-splash');
        if (splash && splash.style.display !== 'none' && !splash.classList.contains('splash-hide')) {
            return;
        }
        if (typeof Tutor360 !== 'undefined' && typeof Tutor360.setState === 'function') {
            Tutor360.setState('thinking');
        }
        const sp = document.getElementById('gdhn-route-spinner');
        if (!sp) return;
        sp.style.display = 'flex';
        // Force reflow so the CSS transition fires
        void sp.offsetWidth;
        sp.classList.add('visible');
    },
    hideSpinner() {
        if (typeof Tutor360 !== 'undefined' && typeof Tutor360.setState === 'function' && Tutor360.getState() === 'thinking') {
            Tutor360.setState('idle');
        }
        const sp = document.getElementById('gdhn-route-spinner');
        if (!sp) return;
        sp.classList.remove('visible');
        setTimeout(() => { sp.style.display = 'none'; }, 200);
    },
    modal(title, contentHtml, footerHtml = '', options = {}) {
        // Hide virtual keyboard on mobile devices when opening a modal
        if (document.activeElement && document.activeElement.blur) {
            document.activeElement.blur();
        }
        
        // Auto-colapsar menú lateral al abrir cualquier modal para dar máxima amplitud a la pantalla
        const sb = document.getElementById('sidebar');
        if (sb) {
            if (window.innerWidth > 1024) {
                if (!sb.classList.contains('collapsed')) {
                    this._sidebarWasExpandedBeforeModal = true;
                    sb.classList.add('collapsed');
                }
            } else {
                sb.classList.remove('open');
            }
        }

        const overlay = document.getElementById('modal-overlay');
        
        // REQUERIMIENTO: TODOS los modales cubren toda la pantalla (100% Pantalla Completa)
        // para visualizar todos los elementos cómodamente sin cajas recortadas ni barras de scroll internas estrechas.
        // Solo diálogos pequeños de confirmación específicos (UI.confirm) usan dialog: true.
        const isDialog = Boolean(
            (options && options.dialog) ||
            (options && options.fullscreen === false) ||
            (typeof footerHtml === 'object' && footerHtml && footerHtml.dialog) ||
            (typeof contentHtml === 'string' && contentHtml.includes('modal-dialog-confirm'))
        );
        const isFullscreen = !isDialog;

        const actualFooter = (typeof footerHtml === 'string') ? footerHtml : (options.footer || '');
        const hasHeader = Boolean(title && String(title).trim() && String(title).trim() !== 'null' && String(title).trim() !== 'undefined');

        if (isFullscreen) {
            overlay.classList.add('modal-overlay-fullscreen');
            overlay.classList.remove('modal-overlay-dialog');
            overlay.style.cssText = 'position:fixed !important; inset:0 !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100% !important; height:100% !important; height:100dvh !important; padding:0 !important; margin:0 !important; background:#f8fafc !important; z-index:100020 !important; display:flex !important; flex-direction:column !important; align-items:stretch !important; justify-content:stretch !important; overflow:hidden !important; overflow-x:hidden !important;';
            
            const isFullBleedContent = typeof contentHtml === 'string' && (contentHtml.includes('data-fullscreen="true"') || contentHtml.includes('-fullscreen'));
            const isMobileScreen = window.innerWidth <= 768;
            const bodyPadding = isFullBleedContent ? '0 !important' : (isMobileScreen ? '10px 8px 30px 8px !important' : '20px 24px 80px 24px !important');

            overlay.innerHTML = `
                <div class="modal modal-fullscreen" style="position:fixed !important; inset:0 !important; top:0 !important; left:0 !important; width:100% !important; max-width:100% !important; min-width:100% !important; height:100% !important; height:100dvh !important; max-height:100% !important; max-height:100dvh !important; min-height:0 !important; margin:0 !important; padding:0 !important; border-radius:0 !important; border:none !important; box-shadow:none !important; background:#f8fafc !important; z-index:10002 !important; display:flex !important; flex-direction:column !important; overflow-x:hidden !important;">
                    ${hasHeader ? `
                    <div class="modal-header" style="padding:${isMobileScreen ? '12px 16px' : '14px 24px'} !important; background:#ffffff !important; border-bottom:1px solid #eef2f6 !important; display:flex !important; align-items:center !important; justify-content:space-between !important; gap:10px !important; flex-shrink:0 !important; width:100% !important; box-sizing:border-box !important; overflow-x:hidden !important;">
                        <div class="text-xl font-bold" style="font-size:var(--a360-fs-modal, 16px) !important; font-weight:700 !important; color:#0f172a !important; letter-spacing:-0.015em !important; display:block !important; flex:1 1 auto !important; min-width:0 !important; padding-right:4px !important; overflow:hidden !important; text-overflow:ellipsis !important; white-space:nowrap !important;">${title}</div>
                        <button class="modal-close" onclick="UI.closeModal()" title="Cerrar (Esc)" style="flex-shrink:0;width:30px;height:30px;border-radius:50%;border:none;background:#f1f5f9;color:#64748b;font-size:14px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">✕</button>
                    </div>
                    ` : ''}
                    <div class="modal-body modal-body-fullscreen" style="flex:1 1 auto !important; min-height:0 !important; height:auto !important; max-height:100% !important; width:100% !important; max-width:100% !important; padding:${bodyPadding}; margin:0 auto !important; overflow-y:auto !important; overflow-x:hidden !important; -webkit-overflow-scrolling:touch !important; box-sizing:border-box !important; background:#f8fafc !important;">
                        <div style="max-width:1280px; margin:0 auto; width:100%; box-sizing:border-box; overflow-x:hidden !important;">
                            ${contentHtml}
                        </div>
                    </div>
                    ${actualFooter ? `
                    <div class="modal-footer" style="padding:${isMobileScreen ? '10px 14px' : '12px 28px'} !important; background:#ffffff !important; border-top:1.5px solid #e2e8f0 !important; display:flex !important; align-items:center !important; justify-content:flex-end !important; gap:10px !important; flex-shrink:0 !important; box-shadow:0 -2px 8px rgba(0,0,0,0.03) !important; width:100% !important; box-sizing:border-box !important; flex-wrap:wrap !important; overflow-x:hidden !important;">
                        <div style="max-width:1280px; margin:0 auto; width:100%; display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap; box-sizing:border-box; overflow-x:hidden !important;">
                            ${actualFooter}
                        </div>
                    </div>
                    ` : ''}
                </div>
            `;
        } else {
            const isPhoneDialog = window.innerWidth <= 640;
            overlay.classList.remove('modal-overlay-fullscreen');
            overlay.classList.add('modal-overlay-dialog');
            overlay.style.cssText = `position:fixed !important; inset:0 !important; background:rgba(15,23,42,0.65) !important; backdrop-filter:blur(5px) !important; -webkit-backdrop-filter:blur(5px) !important; display:flex !important; align-items:center !important; justify-content:center !important; padding:${isPhoneDialog ? '12px' : '16px'} !important; z-index:100020 !important; box-sizing:border-box !important;`;
            
            const dialogMaxWidth = (options && options.maxWidth) || '460px';
            const dialogBodyPadding = (options && options.bodyPadding !== undefined) ? options.bodyPadding : (isPhoneDialog ? '18px 18px' : '20px 22px');
            const isBleedBody = dialogBodyPadding === '0' || dialogBodyPadding === '0px' || dialogBodyPadding === 0;
            const showTopBar = !(options && options.noTopBar);
            const dialogBoxStyle = isPhoneDialog
                ? `background:#ffffff; width:100%; max-width:${dialogMaxWidth}; max-height:88dvh; border-radius:22px; border:1px solid rgba(15,23,42,0.08); box-shadow:0 24px 60px rgba(15,23,42,0.18), 0 4px 14px rgba(15,23,42,0.06); display:flex; flex-direction:column; overflow:hidden; position:relative;`
                : `background:#ffffff; width:95%; max-width:${dialogMaxWidth}; max-height:90dvh; border-radius:22px; border:1px solid rgba(15,23,42,0.08); box-shadow:0 24px 60px rgba(15,23,42,0.18), 0 4px 14px rgba(15,23,42,0.06); display:flex; flex-direction:column; overflow:hidden; position:relative;`;

            overlay.innerHTML = `
                <div class="modal modal-dialog" style="${dialogBoxStyle}">
                    ${hasHeader ? `
                    <div class="modal-header" style="padding:16px 20px 13px; border-bottom:1px solid #f1f5f9; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-shrink:0; background:#ffffff;">
                        <div class="text-xl font-bold" style="font-size:var(--a360-fs-modal, 16px); font-weight:700; color:#0f172a; letter-spacing:-0.015em; flex:1 1 auto; min-width:0; padding-right:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${title}</div>
                        <button class="modal-close" onclick="UI.closeModal()" title="Cerrar modal (Esc)" style="flex-shrink:0;width:30px;height:30px;border-radius:50%;border:none;background:#f1f5f9;color:#64748b;font-size:13px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;">✕</button>
                    </div>
                    ` : ''}
                    <div class="modal-body${isBleedBody ? ' modal-body-bleed' : ''}" style="flex:1 1 auto; min-height:0; padding:${dialogBodyPadding}; color:#475569; overflow-y:auto; overflow-x:hidden !important; -webkit-overflow-scrolling:touch; box-sizing:border-box !important;">
                        ${contentHtml}
                    </div>
                    ${actualFooter ? `<div class="modal-footer" style="flex-shrink:0; padding:14px 20px 16px; border-top:1px solid #f1f5f9; display:flex; justify-content:flex-end; gap:10px; background:#ffffff;">${actualFooter}</div>` : ''}
                </div>
            `;
        }
        overlay.classList.add('open');
        if (window.lucide && typeof lucide.createIcons === 'function') {
            try { lucide.createIcons(); } catch(e){}
        }

        // Esc listener
        if (!window._modalEscListenerAdded) {
            window._modalEscListenerAdded = true;
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && UI.isModalOpen()) {
                    UI.closeModal();
                }
            });
        }
    },
    closeModal() {
        const overlay = document.getElementById('modal-overlay');
        if (overlay) {
            overlay.classList.remove('open');
            overlay.classList.remove('modal-overlay-fullscreen');
            overlay.style.cssText = '';
        }

        // Restaurar estado del menú lateral si fue auto-colapsado por el modal (y no estamos en cuadro)
        if (this._sidebarWasExpandedBeforeModal) {
            this._sidebarWasExpandedBeforeModal = false;
            const isCuadro = (window.Router && Router.current === 'cuadro');
            const savedState = localStorage.getItem('gdhn_sidebarState');
            if (!isCuadro && savedState !== 'collapsed') {
                const sb = document.getElementById('sidebar');
                if (sb && window.innerWidth > 1024) {
                    sb.classList.remove('collapsed');
                }
            }
        }
    },
    isModalOpen() {
        const overlay = document.getElementById('modal-overlay');
        return overlay ? overlay.classList.contains('open') : false;
    },
    toggleFloatingNavMenu(e) {
        if (e) e.stopPropagation();
        const fab = document.getElementById('fab-quick-nav');
        if (!fab) return;
        const rect = fab.getBoundingClientRect();
        fab.classList.toggle('open-right', rect.left < window.innerWidth / 2);
        fab.classList.toggle('open');

        if (!window._fabOutsideClickBound) {
            window._fabOutsideClickBound = true;
            document.addEventListener('click', (evt) => {
                const currentFab = document.getElementById('fab-quick-nav');
                if (currentFab && currentFab.classList.contains('open') && !currentFab.contains(evt.target)) {
                    currentFab.classList.remove('open');
                }
            });
        }
    },
    
    openFloatingReportsMenu(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        this.closeFloatingRadialMenu();
        Router.navigate('reportes');
    },

    closeFloatingRadialMenu() {
        const fab = document.getElementById('fab-quick-nav');
        if (fab) fab.classList.remove('open');
        const el = document.getElementById('gdhn-fab-radial-overlay');
        if (el) el.remove();
    },
    makeDraggable(el, handle) {
        if (!el || !handle) return;
        let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
        if (el._dragX === undefined) {
            el._dragX = 0;
            el._dragY = 0;
        }
        handle.style.cursor = 'move';
        handle.style.touchAction = 'none';
        handle.onmousedown = dragMouseDown;
        handle.ontouchstart = dragMouseDown;

        function dragMouseDown(e) {
            if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
            const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
            const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
            pos3 = clientX;
            pos4 = clientY;
            
            document.onmouseup = closeDragElement;
            document.ontouchend = closeDragElement;
            document.onmousemove = elementDrag;
            document.ontouchmove = elementDrag;
        }
        function elementDrag(e) {
            const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
            const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
            pos1 = pos3 - clientX;
            pos2 = pos4 - clientY;
            pos3 = clientX;
            pos4 = clientY;
            
            el._dragX -= pos1;
            el._dragY -= pos2;
            
            el.style.transform = `translate(${el._dragX}px, ${el._dragY}px)`;
        }
        function closeDragElement() {
            document.onmouseup = null;
            document.onmousemove = null;
            document.ontouchend = null;
            document.ontouchmove = null;
        }
    },
    confirm(msg, subtitleOrOnConfirm, maybeOnConfirm) {
        let messageHtml = '';
        let onConfirm = null;
        if (typeof subtitleOrOnConfirm === 'function') {
            messageHtml = `<p style="font-size: 16px; margin: 10px 0; color: #1e293b;">${msg}</p>`;
            onConfirm = subtitleOrOnConfirm;
        } else if (typeof maybeOnConfirm === 'function') {
            messageHtml = `
                <div style="font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 6px;">${msg}</div>
                <p style="font-size: 13.5px; color: #64748b; margin: 0 0 10px 0; line-height: 1.45;">${subtitleOrOnConfirm}</p>
            `;
            onConfirm = maybeOnConfirm;
        } else {
            messageHtml = `<p style="font-size: 16px; margin: 10px 0; color: #1e293b;">${msg}</p>`;
            onConfirm = () => {};
        }

        this.modal('Confirmar', messageHtml, `
            <div style="display: flex; gap: 10px; width: 100%;">
                <button class="btn btn-secondary" onclick="UI.closeModal()" style="flex: 1; border-radius: 12px; height: 42px; font-weight: 700;">Cancelar</button>
                <button class="btn btn-primary" id="confirm-yes" style="flex: 1.25; border-radius: 12px; height: 42px; font-weight: 700;">Confirmar</button>
            </div>
        `, { dialog: true, maxWidth: '420px' });
        setTimeout(() => {
            const btn = document.getElementById('confirm-yes');
            if (btn && onConfirm) {
                btn.onclick = () => { onConfirm(); UI.closeModal(); };
            }
        }, 10);
    },

    // ─── ALERTA DE ACCIÓN DESTRUCTIVA ─────────────────────────────────────────
    // Úsalo para cualquier operación que borre datos irrecuperables.
    // impacts: array de strings describiendo qué se perderá (ej: ['300 estudiantes', 'Asistencias'])
    // requireTyped: si true, el usuario debe escribir "ELIMINAR" para confirmar
    danger(msg, impacts, onConfirm, requireTyped = false) {
        const impactHtml = impacts && impacts.length > 0
            ? `<div style="margin:10px 0; background:#fff1f2; border:1px solid #ffe4e6; border-radius:10px; padding:8px 11px; display:flex; flex-direction:column; gap:4px;">
                ${impacts.map(i => `<div style="display:flex;align-items:flex-start;gap:7px;font-size:12px;color:#9f1239;font-weight:600;line-height:1.35;">
                    <span style="width:5px;height:5px;border-radius:50%;background:#e11d48;flex-shrink:0;margin-top:6px;"></span>
                    <span>${i}</span>
                </div>`).join('')}
               </div>`
            : '';

        const typedHtml = requireTyped
            ? `<div style="margin-top:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                    <label for="danger-typed" style="font-size:11.5px;font-weight:700;color:#334155;">Contraseña de seguridad</label>
                    <span style="font-size:10.5px;color:#94a3b8;">Configurada en Ajustes</span>
                </div>
                <div style="position:relative;">
                    <input id="danger-typed" type="password" autocomplete="off" placeholder="Ingresa tu contraseña"
                        style="width:100%;height:38px;padding:0 38px 0 12px;border:1.5px solid #fda4af;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;background:#ffffff;outline:none;box-sizing:border-box;"
                        oninput="(function(el){const b=document.getElementById('danger-confirm-btn');const pwd=Store.data.securityPassword||'Aula360';if(b)b.disabled=el.value!==pwd;})(this)">
                    <button type="button" onclick="(function(btn){const inp=document.getElementById('danger-typed');const show=inp.type==='password';inp.type=show?'text':'password';btn.style.color=show?'#0b4fa3':'#64748b';})(this)"
                        aria-label="Mostrar u ocultar contraseña"
                        style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:#64748b;display:inline-flex;align-items:center;justify-content:center;padding:4px;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                </div>
               </div>`
            : '';

        const overlayHtml = `
            <div id="danger-modal-wrap" style="font-family:'Inter',system-ui,sans-serif;">
                <style>
                    @keyframes dangerIn { from{opacity:0;transform:scale(0.95) translateY(8px)} to{opacity:1;transform:scale(1) translateY(0)} }
                    #danger-modal-wrap .danger-box { animation: dangerIn 0.2s cubic-bezier(0.16,1,0.3,1); }
                    #danger-confirm-btn:not(:disabled):hover { filter:brightness(1.06); }
                    #danger-confirm-btn:disabled { opacity:0.42; cursor:not-allowed; }
                    #danger-typed:focus { border-color:#e11d48 !important; box-shadow:0 0 0 3px rgba(225,29,72,0.12); }
                </style>
                <div class="danger-box" style="background:#ffffff; border-radius:16px; overflow:hidden; border:1px solid #fecdd3; box-shadow:0 20px 44px -12px rgba(15,23,42,0.28); width:100%; margin:0 auto; box-sizing:border-box;">
                    <!-- Compact Header -->
                    <div style="padding:13px 16px 10px; display:flex; align-items:flex-start; gap:11px; border-bottom:1px solid #f1f5f9;">
                        <div style="width:36px;height:36px;background:#fee2e2;color:#dc2626;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                            </svg>
                        </div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:11px;font-weight:700;color:#dc2626;line-height:1.1;margin-bottom:2px;">Acción irreversible</div>
                            <div style="font-size:15px;font-weight:800;color:#0f172a;line-height:1.25;">${msg}</div>
                        </div>
                        <button type="button" onclick="UI.closeModal()" aria-label="Cerrar" style="width:28px;height:28px;border-radius:8px;border:none;background:#f8fafc;color:#64748b;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;">✕</button>
                    </div>
                    <!-- Compact Body -->
                    <div style="padding:11px 16px 14px;">
                        ${impactHtml}
                        ${typedHtml}
                        <div style="display:flex;gap:8px;margin-top:12px;">
                            <button type="button" onclick="UI.closeModal()" style="flex:1;height:38px;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:#475569;font-size:12.5px;font-weight:700;cursor:pointer;">
                                Cancelar
                            </button>
                            <button type="button" id="danger-confirm-btn" ${requireTyped ? 'disabled' : ''}
                                style="flex:1;height:38px;border-radius:10px;border:none;background:linear-gradient(135deg,#dc2626,#b91c1c);color:#ffffff;font-size:12.5px;font-weight:800;cursor:pointer;box-shadow:0 3px 10px rgba(220,38,38,0.24);">
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;

        this.modal('', overlayHtml, '', { dialog: true, maxWidth: '580px', bodyPadding: '0', noTopBar: true });
        // Hide default modal chrome & enforce wide single-card layout without vertical scroll
        setTimeout(() => {
            const overlay = document.getElementById('modal-overlay');
            if (overlay) {
                const header = overlay.querySelector('.modal-header');
                if (header) header.style.display = 'none';
                const body = overlay.querySelector('.modal-body');
                if (body) {
                    body.style.setProperty('padding', '0', 'important');
                    body.style.setProperty('overflow', 'visible', 'important');
                }
                const modal = overlay.querySelector('.modal');
                if (modal) {
                    modal.style.setProperty('background', 'transparent', 'important');
                    modal.style.setProperty('box-shadow', 'none', 'important');
                    modal.style.setProperty('border', 'none', 'important');
                    modal.style.setProperty('width', '96%', 'important');
                    modal.style.setProperty('max-width', '580px', 'important');
                    modal.style.setProperty('max-height', 'none', 'important');
                    modal.style.setProperty('overflow', 'visible', 'important');
                }
                overlay.style.background = 'rgba(15,23,42,0.55)';
                overlay.style.backdropFilter = 'blur(5px)';
            }
            const btn = document.getElementById('danger-confirm-btn');
            if (btn) {
                btn.onclick = () => { onConfirm(); UI.closeModal(); };
            }
        }, 30);
    },

    toggleSubmenu(btn, e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        const wrapper = btn ? btn.closest('.sidebar-submenu-wrapper') : null;
        if (!wrapper) return;
        const items = wrapper.querySelector('.sidebar-submenu-items');
        const chevron = btn.querySelector('.submenu-chevron') || btn.querySelector('svg');
        const isCurrentlyOpen = items && (items.classList.contains('open') || items.style.display === 'flex');

        // Cerrar todos los demás submenús abiertos para visualizar la nueva opción sin necesidad de escrolear
        if (typeof Store === 'undefined' || Store.data?.configPreferencias?.acordeonMenuLateral !== false) {
            document.querySelectorAll('.sidebar-submenu-wrapper').forEach(w => {
                if (w !== wrapper) {
                    const otherItems = w.querySelector('.sidebar-submenu-items');
                    const otherChevron = w.querySelector('.submenu-chevron') || w.querySelector('svg');
                    const otherBtn = w.querySelector('.submenu-parent-btn');
                    if (otherItems) {
                        otherItems.classList.remove('open');
                        otherItems.style.setProperty('display', 'none', 'important');
                    }
                    if (otherChevron) otherChevron.style.transform = 'rotate(0deg)';
                    if (otherBtn) {
                        otherBtn.classList.remove('open');
                        otherBtn.setAttribute('aria-expanded', 'false');
                    }
                }
            });
        }

        // Alternar este submenú directamente
        if (items) {
            if (isCurrentlyOpen) {
                items.classList.remove('open');
                items.style.setProperty('display', 'none', 'important');
                btn.classList.remove('open');
                btn.setAttribute('aria-expanded', 'false');
                if (chevron) chevron.style.transform = 'rotate(0deg)';
            } else {
                items.classList.add('open');
                items.style.setProperty('display', 'flex', 'important');
                btn.classList.add('open');
                btn.setAttribute('aria-expanded', 'true');
                if (chevron) chevron.style.transform = 'rotate(180deg)';
            }
        }
    },

    getStarGavelSvg(active = false) {
        const starStroke = active ? '#ffffff' : '#10b981';
        const gavelStroke = active ? '#ffffff' : '#f59e0b';
        return `<span class="custom-gavel-icon-wrap" style="display:inline-flex; align-items:center; justify-content:center; gap:2px; vertical-align:middle; line-height:1; flex-shrink:0;">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" style="width:14px !important; height:14px !important; min-width:14px !important; flex-shrink:0;">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="none" stroke="${starStroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <svg viewBox="8 5 104 75" width="20" height="20" fill="none" style="width:20px !important; height:20px !important; min-width:20px !important; flex-shrink:0; overflow:visible;">
                <path d="M 16 75 L 68 75 C 68 67, 63 63, 56 63 L 28 63 C 21 63, 16 67, 16 75 Z" fill="none" stroke="${gavelStroke}" stroke-width="5.5" stroke-linejoin="round"/>
                <rect x="23" y="57.5" width="38" height="5.5" rx="2" fill="none" stroke="${gavelStroke}" stroke-width="5"/>
                <g transform="translate(46, 36) rotate(24)" stroke="${gavelStroke}">
                    <path d="M 12 -4 L 68 -5.5 C 73 -5.5, 76 -3, 76 0 C 76 3, 73 5.5, 68 5.5 L 12 4" fill="none" stroke-width="5.5" stroke-linejoin="round"/>
                    <rect x="-12" y="-17" width="24" height="34" rx="2" fill="none" stroke-width="5.5"/>
                    <rect x="-15.5" y="-23" width="31" height="6" rx="3" fill="none" stroke-width="5.5"/>
                    <rect x="-15.5" y="17" width="31" height="6" rx="3" fill="none" stroke-width="5.5"/>
                </g>
            </svg>
        </span>`;
    },
    getSaceIconSvg(type, size = 44) {
        const s = size;
        // Paleta viva de alto contraste (definición sólida + recortes blancos nítidos)
        const blue = '#008ca8';
        const deepBlue = '#0b4fa3';
        const indigo = '#4338ca';
        const green = '#16a34a';
        const teal = '#0d9488';
        const cyan = '#0284c7';
        const violet = '#7c3aed';
        const orange = '#ea580c';
        const amber = '#d97706';
        const coral = '#dc2626';
        switch (type) {
            case 'notas':
            case 'cuadro':
            case 'cuadro1':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="8" y="6" width="30" height="36" rx="5.5" fill="${deepBlue}"/>
                    <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#ffffff"/>
                    <line x1="22.5" y1="16" x2="32.5" y2="16" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                    <rect x="13" y="23" width="6" height="6" rx="1.5" fill="#93c5fd"/>
                    <line x1="22.5" y1="26" x2="31" y2="26" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="13" y1="34.5" x2="26" y2="34.5" stroke="#93c5fd" stroke-width="2.8" stroke-linecap="round"/>
                    <circle cx="36" cy="35" r="7.5" fill="${green}" stroke="#dbeafe" stroke-width="2.2"/>
                    <path d="M32.8 35 L35 37.3 L39.2 32.8" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'estadisticas':
            case 'evaluacion':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="8" y="26" width="7.5" height="14" rx="2.5" fill="#60a5fa"/>
                    <rect x="20" y="19" width="7.5" height="21" rx="2.5" fill="${blue}"/>
                    <rect x="32" y="11" width="7.5" height="29" rx="2.5" fill="${deepBlue}"/>
                    <path d="M9 19 L20 12 L27 15 L38 6.5" stroke="${amber}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M32.5 6.5 H38 V12" stroke="${amber}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'perfil':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <circle cx="24" cy="4" r="0" fill="none"/>
                    <!-- Silueta de estudiante en capas (Imagen 2) -->
                    <path d="M9 39 C9 30.5, 16 26.5, 21 26.5 L21 39 Z" fill="#93c5fd"/>
                    <path d="M39 39 C39 30.5, 32 26.5, 27 26.5 L27 39 Z" fill="#60a5fa"/>
                    <circle cx="24" cy="16.5" r="6.5" fill="#0b4fa3"/>
                    <path d="M14 40 C14 30, 34 30, 34 40 Z" fill="#0b4fa3"/>
                </svg>`;

            case 'conducta':
                return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0; overflow:visible;">
                    <!-- Silueta lineal de persona con corbata centrada al fondo -->
                    <circle cx="32" cy="17" r="7.5" fill="#ffffff" stroke="#1e293b" stroke-width="3"/>
                    <path d="M18 45 C18 33, 24 27.5, 32 27.5 C40 27.5, 46 33, 46 45 Z" fill="#ffffff" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="30,28 34,28 35,38 32,42 29,38" fill="#1e3a8a" stroke="#1e293b" stroke-width="1.5" stroke-linejoin="round"/>
                    <!-- Estrella verde protagonista al frente izquierda (conducta positiva) -->
                    <g transform="translate(1, 25) scale(1.22)">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="#10b981" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M9.2 12.6 L11.1 14.5 L15.2 10.2" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
                    </g>
                    <!-- Martillo y base equilibrados al frente derecha -->
                    <polygon points="39,47 55,47 58,54 36,54" fill="#1e3a8a" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/>
                    <g transform="translate(47, 33) rotate(-30)">
                        <rect x="-18" y="-3" width="18" height="6" rx="3" fill="#d97706" stroke="#1e293b" stroke-width="2.2"/>
                        <rect x="0" y="-10" width="11.5" height="20" rx="2" fill="#f59e0b" stroke="#1e293b" stroke-width="2.2"/>
                        <rect x="-2" y="-13" width="15.5" height="3.6" rx="1.8" fill="#ffffff" stroke="#1e293b" stroke-width="1.9"/>
                        <rect x="-2" y="9.4" width="15.5" height="3.6" rx="1.8" fill="#ffffff" stroke="#1e293b" stroke-width="1.9"/>
                    </g>
                </svg>`;

            case 'puestos':
            case 'cursos':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Español (pluma / letra) -->
                    <circle cx="11.5" cy="20" r="6" fill="#ec4899"/>
                    <path d="M9.5 22 L11.5 16.5 L13.5 22 M10.2 20.3 H12.8" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                    <!-- Matemáticas (+ / ×) -->
                    <circle cx="19.5" cy="10" r="6" fill="#0284c7"/>
                    <path d="M17.2 10 H21.8 M19.5 7.7 V12.3" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
                    <!-- Estudios Sociales (globo terráqueo) -->
                    <circle cx="29" cy="10" r="6" fill="#f59e0b"/>
                    <circle cx="29" cy="10" r="3.4" stroke="#ffffff" stroke-width="1.3"/>
                    <path d="M25.8 10 H32.2 M29 6.6 C27.6 8 27.6 12 29 13.4 M29 6.6 C30.4 8 30.4 12 29 13.4" stroke="#ffffff" stroke-width="1.1"/>
                    <!-- Ciencias Naturales (hoja) -->
                    <circle cx="36.5" cy="20" r="6" fill="#10b981"/>
                    <path d="M34 22.2 C34 19 36.2 17 39 17.2 C39.2 20 37.2 22.2 34 22.2 Z M34 22.2 L36.8 19.4" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    <!-- Libro abierto -->
                    <path d="M8 38.5 L24 41.5 L40 38.5 L42 35.5 L24 38 L6 35.5 Z" fill="#0b4fa3"/>
                    <path d="M10 34.5 C15 32.5 20 33.5 24 36.5 C28 33.5 33 32.5 38 34.5 L36.5 38.5 C32 37 27.5 37.5 24 39.5 C20.5 37.5 16 37 11.5 38.5 Z" fill="#ffffff" stroke="#0b4fa3" stroke-width="1.4" stroke-linejoin="round"/>
                </svg>`;

            case 'equipos-trabajo':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <circle cx="18" cy="16" r="6" fill="${indigo}"/>
                    <path d="M8 38 C8 30.5 28 30.5 28 38 Z" fill="${indigo}"/>
                    <circle cx="33" cy="18" r="4.8" fill="${orange}"/>
                    <path d="M26 38 C26 32.5 40 32.5 40 38 Z" fill="${orange}"/>
                </svg>`;

            case 'sace_macro':
            case 'sace':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Hojas laterales estilizadas (cuaderno SACE) -->
                    <path d="M41.5 18.5 L46 40 C46.2 41.4 45.2 42.8 43.8 42.8 H40.5 Z" fill="#cbd5e1"/>
                    <path d="M40 18.5 L43.6 40.4 C43.8 41.6 42.9 42.8 41.7 42.8 H39 Z" fill="#94a3b8"/>
                    <!-- Casa escolar amplia en azul marino oscuro (reconstrucción vectorial Aula 360) -->
                    <path d="M23.5 3.5 L1.5 17.5 H5.5 V40.5 C5.5 42.5 7 44 9 44 H38 C40 44 41.5 42.5 41.5 40.5 V17.5 H45.5 L23.5 3.5 Z" fill="#0f2942"/>
                    <!-- Gráfica circular tricolor en el techo -->
                    <circle cx="23.5" cy="17.2" r="6.4" fill="#0ea5e9" stroke="#ffffff" stroke-width="1.2"/>
                    <path d="M23.5 17.2 L23.5 10.8 A6.4 6.4 0 0 0 17.7 20 Z" fill="#84cc16"/>
                    <path d="M23.5 17.2 L23.5 10.8 A6.4 6.4 0 0 1 29.7 19 Z" fill="#f59e0b"/>
                    <!-- Siglas SACE centradas con margen amplio dentro de la casa -->
                    <text x="23.5" y="36.8" text-anchor="middle" textLength="28.5" lengthAdjust="spacingAndGlyphs" font-family="'Outfit', 'Segoe UI', Arial, sans-serif" font-size="10.8" font-weight="900">
                        <tspan fill="#a3e635">S</tspan><tspan fill="#fb923c">A</tspan><tspan fill="#a3e635">C</tspan><tspan fill="#38bdf8">E</tspan>
                    </text>
                </svg>`;

            case 'descargas':
            case 'reportes':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <path d="M11 6 H28 L37 15 V39 C37 41.2 35.2 43 33 43 H11 C8.8 43 7 41.2 7 39 V10 C7 7.8 8.8 6 11 6 Z" fill="${cyan}"/>
                    <path d="M28 6 V15 H37" fill="#7dd3fc"/>
                    <line x1="13" y1="21" x2="29" y2="21" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="13" y1="27.5" x2="27" y2="27.5" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="13" y1="34" x2="22" y2="34" stroke="#bae6fd" stroke-width="2.8" stroke-linecap="round"/>
                    <circle cx="35.5" cy="35.5" r="8" fill="${deepBlue}" stroke="#cffafe" stroke-width="2.2"/>
                    <path d="M35.5 31.5 V38.5 M32.3 35.8 L35.5 39 L38.7 35.8" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'alumno':
            case 'estudiantes':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Birrete académico azul arriba -->
                    <polygon points="24,4.5 42,11 24,17.5 6,11" stroke="#008ca8" stroke-width="2.4" stroke-linejoin="round" fill="#eff6ff"/>
                    <path d="M13.5 13.8 V19.6 C13.5 21.8 18.2 23.2 24 23.2 C29.8 23.2 34.5 21.8 34.5 19.6 V13.8" stroke="#008ca8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
                    <!-- Persona izquierda atrás -->
                    <circle cx="11.5" cy="28" r="4.3" stroke="#1e293b" stroke-width="2.3" fill="#ffffff"/>
                    <path d="M4.5 41 V37.5 C4.5 34.4 7.6 32.3 11.5 32.3 C14.4 32.3 16.9 33.5 18 35.3" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="#ffffff"/>
                    <line x1="4.5" y1="41" x2="16.5" y2="41" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>
                    <!-- Persona derecha atrás -->
                    <circle cx="36.5" cy="28" r="4.3" stroke="#1e293b" stroke-width="2.3" fill="#ffffff"/>
                    <path d="M43.5 41 V37.5 C43.5 34.4 40.4 32.3 36.5 32.3 C33.6 32.3 31.1 33.5 30 35.3" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="#ffffff"/>
                    <line x1="31.5" y1="41" x2="43.5" y2="41" stroke="#1e293b" stroke-width="2.3" stroke-linecap="round"/>
                    <!-- Persona central al frente -->
                    <circle cx="24" cy="30.5" r="4.8" stroke="#1e293b" stroke-width="2.4" fill="#ffffff"/>
                    <path d="M16 44 V40.5 C16 37.2 19.5 35.3 24 35.3 C28.5 35.3 32 37.2 32 40.5 V44 Z" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round" fill="#ffffff"/>
                </svg>`;

            case 'pruebas-formativas':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="9" y="9" width="30" height="34" rx="5.5" fill="${green}"/>
                    <rect x="16" y="4.5" width="16" height="8" rx="3" fill="#15803d"/>
                    <circle cx="24" cy="8.5" r="1.6" fill="#ffffff"/>
                    <path d="M17 26.5 L22 31.5 L31.5 21.5" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'voucher':
            case 'asistencia':
                return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Fusión Imagen 1 (Portapapeles turquesa + clip ámbar) + Imagen 2 (Estudiante en capas azules) -->
                    <rect x="9" y="10" width="38" height="46" rx="5" fill="#0891b2"/>
                    <rect x="13" y="15" width="30" height="37" rx="0.5" fill="#f1f5f9"/>
                    <rect x="20" y="6" width="16" height="9" rx="2.5" fill="#f59e0b"/>
                    <rect x="24" y="4" width="8" height="4" rx="1.5" fill="#d97706"/>
                    <circle cx="23" cy="10.5" r="1.3" fill="#0f172a"/>
                    <circle cx="33" cy="10.5" r="1.3" fill="#0f172a"/>
                    <!-- Silueta estudiante en capas (Imagen 2) dentro del portapapeles -->
                    <path d="M17.5 37 C17.5 31.5, 22 29, 25 29 L25 37 Z" fill="#93c5fd"/>
                    <path d="M38.5 37 C38.5 31.5, 34 29, 31 29 L31 37 Z" fill="#60a5fa"/>
                    <circle cx="28" cy="23.5" r="4.2" fill="#0b4fa3"/>
                    <path d="M21.5 37 C21.5 30.8, 34.5 30.8, 34.5 37 Z" fill="#0b4fa3"/>
                    <!-- Líneas de lista -->
                    <line x1="20" y1="42" x2="36" y2="42" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="20" y1="47" x2="33" y2="47" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
                    <!-- Sello circular ámbar con check turquesa/blanco -->
                    <circle cx="46" cy="46" r="12" fill="#f59e0b" stroke="#ffffff" stroke-width="2.2"/>
                    <path d="M40.8 46.2 L44.3 49.7 L51.4 42.4" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'polimedias':
            case 'horario':
            case 'agenda':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="7" y="10" width="34" height="31" rx="5.5" fill="${violet}"/>
                    <line x1="16" y1="6" x2="16" y2="13" stroke="${violet}" stroke-width="3.4" stroke-linecap="round"/>
                    <line x1="32" y1="6" x2="32" y2="13" stroke="${violet}" stroke-width="3.4" stroke-linecap="round"/>
                    <rect x="11" y="19" width="26" height="18" rx="0.5" fill="#ffffff"/>
                    <circle cx="24" cy="28" r="6" fill="#ede9fe" stroke="${violet}" stroke-width="2.3"/>
                    <path d="M24 25 V28 L26.5 29.8" stroke="${violet}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'sace_macro':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Hoja oficial Macro SACE sólida -->
                    <rect x="7" y="6" width="29" height="36" rx="5.5" fill="${deepBlue}"/>
                    <rect x="11" y="16" width="21" height="21" rx="0.5" fill="#ffffff"/>
                    <line x1="21.5" y1="16" x2="21.5" y2="37" stroke="#bfdbfe" stroke-width="2"/>
                    <line x1="11" y1="23" x2="32" y2="23" stroke="#bfdbfe" stroke-width="2"/>
                    <line x1="11" y1="30" x2="32" y2="30" stroke="#bfdbfe" stroke-width="2"/>
                    <rect x="13" y="18" width="6.5" height="3" rx="1" fill="${blue}"/>
                    <rect x="23.5" y="18" width="6.5" height="3" rx="1" fill="#60a5fa"/>
                    <rect x="13" y="25" width="6.5" height="3" rx="1" fill="${amber}"/>
                    <rect x="13" y="32" width="6.5" height="3" rx="1" fill="${green}"/>
                    <line x1="12" y1="11" x2="26" y2="11" stroke="#93c5fd" stroke-width="2.6" stroke-linecap="round"/>
                    <!-- Insignia de Macro / Automatización -->
                    <circle cx="35.5" cy="35" r="8" fill="${green}" stroke="#dbeafe" stroke-width="2.2"/>
                    <path d="M36.5 30.2 L32 35.5 H35.5 L34.4 40 L39.2 34.4 H35.6 L36.5 30.2 Z" fill="#ffffff"/>
                </svg>`;

            case 'sart': {
                const uid = 'sart_' + ((this._svgUid = (this._svgUid || 0) + 1));
                return `<svg class="sart-svg-icon" width="${s}" height="${s}" viewBox="1 1 46 46" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <defs>
                        <linearGradient id="${uid}_top" x1="8%" y1="15%" x2="92%" y2="70%">
                            <stop offset="0%" stop-color="#15803d"/>
                            <stop offset="55%" stop-color="#22c55e"/>
                            <stop offset="100%" stop-color="#dc2626"/>
                        </linearGradient>
                        <linearGradient id="${uid}_bot" x1="92%" y1="80%" x2="8%" y2="30%">
                            <stop offset="0%" stop-color="#facc15"/>
                            <stop offset="55%" stop-color="#84cc16"/>
                            <stop offset="100%" stop-color="#15803d"/>
                        </linearGradient>
                    </defs>
                    <circle cx="24" cy="24" r="18" fill="#ffffff"/>
                    <!-- Aro tricolor con flechas direccionales -->
                    <path d="M5.5 19.0 A19.1 19.1 0 0 1 42.6 20.0" stroke="url(#${uid}_top)" stroke-width="4.9" stroke-linecap="butt" fill="none"/>
                    <polygon points="37.4,19.1 47.0,19.1 42.2,26.6" fill="#dc2626"/>
                    <path d="M42.5 29.0 A19.1 19.1 0 0 1 5.4 28.0" stroke="url(#${uid}_bot)" stroke-width="4.9" stroke-linecap="butt" fill="none"/>
                    <polygon points="1.0,28.9 10.6,28.9 5.8,21.4" fill="#15803d"/>
                    <!-- 3 educandos estilo Control de Matrícula -->
                    <circle cx="16.8" cy="14.7" r="2.6" stroke="#1e293b" stroke-width="1.75" fill="#ffffff"/>
                    <path d="M12.6 22.8 V20.7 C12.6 18.8 14.4 17.5 16.8 17.5 C18.6 17.5 20.1 18.2 20.8 19.3" stroke="#1e293b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="#ffffff"/>
                    <line x1="12.6" y1="22.8" x2="19.6" y2="22.8" stroke="#1e293b" stroke-width="1.75" stroke-linecap="round"/>
                    <circle cx="31.2" cy="14.7" r="2.6" stroke="#1e293b" stroke-width="1.75" fill="#ffffff"/>
                    <path d="M35.4 22.8 V20.7 C35.4 18.8 33.6 17.5 31.2 17.5 C29.4 17.5 27.9 18.2 27.2 19.3" stroke="#1e293b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="#ffffff"/>
                    <line x1="28.4" y1="22.8" x2="35.4" y2="22.8" stroke="#1e293b" stroke-width="1.75" stroke-linecap="round"/>
                    <circle cx="24" cy="16.1" r="2.9" stroke="#1e293b" stroke-width="1.85" fill="#ffffff"/>
                    <path d="M19.0 24.6 V22.4 C19.0 20.4 21.2 19.2 24 19.2 C26.8 19.2 29.0 20.4 29.0 22.4 V24.6 Z" stroke="#1e293b" stroke-width="1.85" stroke-linejoin="round" fill="#ffffff"/>
                    <!-- Siglas SART centradas en alto contraste -->
                    <text x="24" y="34.2" text-anchor="middle" textLength="22.8" lengthAdjust="spacingAndGlyphs" font-family="'Outfit', 'Segoe UI', Arial, sans-serif" font-size="9.8" font-weight="900" fill="#1e3a8a">SART</text>
                </svg>`;
            }

            case 'equipos':
            case 'plano':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Pizarra frontal sólida -->
                    <rect x="10" y="6" width="28" height="7" rx="3" fill="${orange}"/>
                    <line x1="16" y1="9.5" x2="32" y2="9.5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
                    <!-- Fila 1 de pupitres vivos -->
                    <rect x="6" y="18" width="10" height="7.5" rx="2.5" fill="${orange}"/>
                    <path d="M8.5 28 H13.5" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
                    <rect x="19" y="18" width="10" height="7.5" rx="2.5" fill="${deepBlue}"/>
                    <path d="M21.5 28 H26.5" stroke="#60a5fa" stroke-width="2.4" stroke-linecap="round"/>
                    <rect x="32" y="18" width="10" height="7.5" rx="2.5" fill="${orange}"/>
                    <path d="M34.5 28 H39.5" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
                    <!-- Fila 2 de pupitres vivos -->
                    <rect x="6" y="32" width="10" height="7.5" rx="2.5" fill="${deepBlue}"/>
                    <path d="M8.5 42 H13.5" stroke="#60a5fa" stroke-width="2.4" stroke-linecap="round"/>
                    <rect x="19" y="32" width="10" height="7.5" rx="2.5" fill="${orange}"/>
                    <path d="M21.5 42 H26.5" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
                    <rect x="32" y="32" width="10" height="7.5" rx="2.5" fill="${deepBlue}"/>
                    <path d="M34.5 42 H39.5" stroke="#60a5fa" stroke-width="2.4" stroke-linecap="round"/>
                </svg>`;

            case 'formativas':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="8" y="6" width="28" height="36" rx="5.5" fill="${violet}"/>
                    <rect x="13" y="12" width="18" height="5" rx="2" fill="#ddd6fe"/>
                    <circle cx="15.5" cy="23.5" r="2.2" fill="#ffffff"/>
                    <line x1="20.5" y1="23.5" x2="31" y2="23.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
                    <circle cx="15.5" cy="31" r="2.2" fill="#ffffff"/>
                    <line x1="20.5" y1="31" x2="29" y2="31" stroke="#ddd6fe" stroke-width="2.6" stroke-linecap="round"/>
                    <path d="M30.5 36.5 L39 28 L42.5 31.5 L34 40 L29.5 41 Z" fill="${amber}" stroke="#ede9fe" stroke-width="1.8" stroke-linejoin="round"/>
                </svg>`;

            case 'rubricas':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="6" y="9" width="36" height="30" rx="5.5" fill="${teal}"/>
                    <rect x="10" y="18" width="28" height="17" rx="2.5" fill="#ffffff"/>
                    <line x1="19" y1="18" x2="19" y2="35" stroke="#99f6e4" stroke-width="2"/>
                    <line x1="10" y1="26.5" x2="38" y2="26.5" stroke="#99f6e4" stroke-width="2"/>
                    <line x1="12" y1="13.5" x2="26" y2="13.5" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
                    <rect x="21.5" y="20.2" width="6.5" height="4" rx="1.2" fill="${teal}"/>
                    <rect x="30" y="28.8" width="6" height="4" rx="1.2" fill="${amber}"/>
                    <line x1="12.5" y1="22.2" x2="16.5" y2="22.2" stroke="${teal}" stroke-width="2.4" stroke-linecap="round"/>
                    <line x1="12.5" y1="30.8" x2="16.5" y2="30.8" stroke="${teal}" stroke-width="2.4" stroke-linecap="round"/>
                </svg>`;

            case 'horarios':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="6" y="10" width="32" height="30" rx="5.5" fill="${violet}"/>
                    <line x1="15" y1="6" x2="15" y2="13" stroke="${violet}" stroke-width="3.4" stroke-linecap="round"/>
                    <line x1="29" y1="6" x2="29" y2="13" stroke="${violet}" stroke-width="3.4" stroke-linecap="round"/>
                    <rect x="10" y="19" width="24" height="17" rx="2.5" fill="#ffffff"/>
                    <rect x="13" y="22" width="5" height="4.5" rx="1.2" fill="${violet}"/>
                    <rect x="20" y="22" width="5" height="4.5" rx="1.2" fill="#c4b5fd"/>
                    <rect x="13" y="29" width="5" height="4.5" rx="1.2" fill="#c4b5fd"/>
                    <circle cx="35.5" cy="34.5" r="8.5" fill="${amber}" stroke="#ede9fe" stroke-width="2.2"/>
                    <path d="M35.5 30.5 V34.5 L38.5 36.3" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            case 'centros':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <line x1="24" y1="4.5" x2="24" y2="11" stroke="${deepBlue}" stroke-width="2.6" stroke-linecap="round"/>
                    <polygon points="24,4.5 33.5,7.5 24,10.5" fill="${coral}"/>
                    <polygon points="24,10 6,20 42,20" fill="${deepBlue}"/>
                    <rect x="10" y="20" width="28" height="21" rx="2" fill="${cyan}"/>
                    <rect x="20" y="29" width="8" height="12" rx="1.5" fill="#ffffff"/>
                    <rect x="13.5" y="23.5" width="4.5" height="4.5" rx="1" fill="#ffffff"/>
                    <rect x="30" y="23.5" width="4.5" height="4.5" rx="1" fill="#ffffff"/>
                    <line x1="6" y1="41" x2="42" y2="41" stroke="${deepBlue}" stroke-width="3" stroke-linecap="round"/>
                </svg>`;

            case 'pizarra':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Caballete / trípode Aula 360 -->
                    <path d="M21 8.5 C21 6.8 22.3 5.5 24 5.5 C25.7 5.5 27 6.8 27 8.5 V10 H21 V8.5 Z" fill="${deepBlue}"/>
                    <path d="M16.5 34.5 L12.5 43.5 M31.5 34.5 L35.5 43.5 M24 34.5 V42.5" stroke="${deepBlue}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                    <line x1="15" y1="39.5" x2="33" y2="39.5" stroke="${cyan}" stroke-width="2.4" stroke-linecap="round"/>
                    <!-- Marco y lienzo de pizarra -->
                    <rect x="6" y="10" width="36" height="23" rx="4" fill="#ffffff" stroke="${deepBlue}" stroke-width="2.8"/>
                    <!-- Bandeja inferior + borrador -->
                    <rect x="4.5" y="31" width="39" height="4.6" rx="2.3" fill="${teal}" stroke="${deepBlue}" stroke-width="1.8"/>
                    <rect x="11" y="29.4" width="6.5" height="2.6" rx="1.1" fill="${amber}"/>
                    <!-- Contenido original: gráfico educativo + líneas + marcador -->
                    <rect x="10.5" y="14.2" width="11.5" height="12" rx="2.2" fill="#fff7ed" stroke="${orange}" stroke-width="2.2"/>
                    <path d="M13.2 23.2 V20.2 M16.2 23.2 V17.8 M19.2 23.2 V19.2" stroke="${teal}" stroke-width="2.2" stroke-linecap="round"/>
                    <line x1="25.5" y1="15.8" x2="36.5" y2="15.8" stroke="${cyan}" stroke-width="2.5" stroke-linecap="round"/>
                    <line x1="25.5" y1="20.2" x2="34" y2="20.2" stroke="${cyan}" stroke-width="2.5" stroke-linecap="round"/>
                    <line x1="25.5" y1="24.6" x2="30.5" y2="24.6" stroke="${teal}" stroke-width="2.5" stroke-linecap="round"/>
                    <!-- Marcador diagonal -->
                    <path d="M31.5 29.2 L38 22.7" stroke="${coral}" stroke-width="3.2" stroke-linecap="round"/>
                    <circle cx="31.2" cy="29.5" r="1.4" fill="${coral}"/>
                </svg>`;

            case 'jornalizacion-hn':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <!-- Flecha circular azul-turquesa alrededor del reloj -->
                    <path d="M37.5 27.5 A16 16 0 1 1 22 11.5" stroke="#22b8cf" stroke-width="4.2" stroke-linecap="round"/>
                    <path d="M37.5 27.5 A16 16 0 1 1 22 11.5" stroke="#1e40af" stroke-width="1.3" stroke-linecap="round" opacity="0.45"/>
                    <path d="M19.8 8.3 L25.8 11.5 L19.8 14.8 Z" fill="#38bdf8" stroke="#1e40af" stroke-width="1.3" stroke-linejoin="round"/>
                    <!-- Esfera del reloj -->
                    <circle cx="22.5" cy="27.5" r="11.2" fill="#fde2e4" stroke="#2563eb" stroke-width="1.8"/>
                    <line x1="22.5" y1="18.6" x2="22.5" y2="20.2" stroke="#64748b" stroke-width="1.4" stroke-linecap="round"/>
                    <line x1="22.5" y1="34.8" x2="22.5" y2="36.4" stroke="#64748b" stroke-width="1.4" stroke-linecap="round"/>
                    <line x1="13.6" y1="27.5" x2="15.2" y2="27.5" stroke="#64748b" stroke-width="1.4" stroke-linecap="round"/>
                    <line x1="29.8" y1="27.5" x2="31.4" y2="27.5" stroke="#64748b" stroke-width="1.4" stroke-linecap="round"/>
                    <!-- Manecillas del reloj -->
                    <line x1="22.5" y1="27.5" x2="22.5" y2="21.2" stroke="#1d4ed8" stroke-width="2.6" stroke-linecap="round"/>
                    <line x1="22.5" y1="27.5" x2="17.2" y2="27.5" stroke="#1d4ed8" stroke-width="2.6" stroke-linecap="round"/>
                    <circle cx="22.5" cy="27.5" r="2.2" fill="#fca5a5" stroke="#1d4ed8" stroke-width="1.5"/>
                    <!-- Mini calendario superior derecho -->
                    <rect x="27.5" y="8.5" width="16.5" height="14.5" rx="3" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="1.5"/>
                    <path d="M27.5 11.5 C27.5 9.8 28.8 8.5 30.5 8.5 H41 C42.7 8.5 44 9.8 44 11.5 V13.2 H27.5 V11.5 Z" fill="#fca5a5" stroke="#1d4ed8" stroke-width="1.4"/>
                    <!-- Argollas superiores -->
                    <rect x="30.2" y="6.2" width="2.2" height="4.2" rx="1.1" fill="#e0f2fe" stroke="#1d4ed8" stroke-width="1.2"/>
                    <rect x="34.7" y="6.2" width="2.2" height="4.2" rx="1.1" fill="#e0f2fe" stroke="#1d4ed8" stroke-width="1.2"/>
                    <rect x="39.2" y="6.2" width="2.2" height="4.2" rx="1.1" fill="#e0f2fe" stroke="#1d4ed8" stroke-width="1.2"/>
                    <!-- Cuadrícula de fechas (con un día resaltado en coral) -->
                    <rect x="30.2" y="15.2" width="2.6" height="2.4" rx="0.6" fill="#ffffff" stroke="#2563eb" stroke-width="1"/>
                    <rect x="34.5" y="15.2" width="2.6" height="2.4" rx="0.6" fill="#ffffff" stroke="#2563eb" stroke-width="1"/>
                    <rect x="38.8" y="15.2" width="2.6" height="2.4" rx="0.6" fill="#fca5a5" stroke="#2563eb" stroke-width="1"/>
                    <rect x="30.2" y="19" width="2.6" height="2.4" rx="0.6" fill="#ffffff" stroke="#2563eb" stroke-width="1"/>
                    <rect x="34.5" y="19" width="2.6" height="2.4" rx="0.6" fill="#ffffff" stroke="#2563eb" stroke-width="1"/>
                    <rect x="38.8" y="19" width="2.6" height="2.4" rx="0.6" fill="#ffffff" stroke="#2563eb" stroke-width="1"/>
                </svg>`;

            case 'planificacion-hn':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="8" y="7" width="28" height="34" rx="5.5" fill="${deepBlue}"/>
                    <rect x="13" y="13" width="18" height="3.2" rx="1.6" fill="#ffffff"/>
                    <rect x="13" y="20" width="14" height="3" rx="1.5" fill="#93c5fd"/>
                    <rect x="13" y="26.5" width="11" height="3" rx="1.5" fill="#5eead4"/>
                    <circle cx="35" cy="34" r="8.5" fill="${teal}" stroke="#dbeafe" stroke-width="2.2"/>
                    <path d="M35 29.2 L36.3 32.7 L39.8 34 L36.3 35.3 L35 38.8 L33.7 35.3 L30.2 34 L33.7 32.7 Z" fill="#fef08a"/>
                </svg>`;

            case 'enlace-familiar':
                return `<svg width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" style="flex-shrink:0;">
                    <rect x="6" y="8" width="32" height="24" rx="6" fill="${teal}"/>
                    <path d="M12 32 L9 39 L19 32 Z" fill="${teal}"/>
                    <line x1="13" y1="16" x2="31" y2="16" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="13" y1="22.5" x2="25" y2="22.5" stroke="#ccfbf1" stroke-width="2.8" stroke-linecap="round"/>
                    <circle cx="35.5" cy="34.5" r="8.5" fill="${green}" stroke="#dcfce7" stroke-width="2.2"/>
                    <path d="M31.8 34.8 L34.4 37.3 L39.2 32.2" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>`;

            default:
                return this.getSaceIconSvg('notas', s);
        }
    },
    getSidebarSaceGlyph(routeId, active = false, size = 18) {
        const s = size + 2; // 20px para padres, 18px para hijos: permite que los 12 iconos de tarjetas luzcan idénticos y nítidos
        // Paleta institucional SACE calibrada para fondo oscuro (#1A1D27)
        const c1 = active ? '#34D399' : '#38BDF8'; // Turquesa SACE
        const c2 = active ? '#FCD34D' : '#F59E0B'; // Ámbar SACE
        const c3 = active ? '#FCA5A5' : '#F87171'; // Coral SACE
        const c4 = active ? '#E2E8F0' : '#94A3B8'; // Pizarra soporte
        const bg = '#1A1D27';

        const wrap24 = (inner) => `<svg class="icon sace-nav-glyph" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" style="width:${s}px !important;height:${s}px !important;flex-shrink:0;">${inner}</svg>`;
        const wrap64 = (inner) => `<svg class="icon sace-nav-glyph" width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" style="width:${s}px !important;height:${s}px !important;flex-shrink:0;">${inner}</svg>`;

        switch (routeId) {
            // ── CUENTA Y NÚCLEO OPERATIVO ──
            case 'plan-pro':
                return wrap24(`
                    <path d="M3.5 18.5H20.5M4.5 15.5L3 7.5L8.5 11.5L12 5.5L15.5 11.5L21 7.5L19.5 15.5H4.5Z" stroke="${c2}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="12" cy="12.5" r="1.4" fill="${c1}"/>
                `);

            case 'panel':
                // Centro de Control: Cuadrícula Bento de 4 módulos (Inicio)
                return wrap24(`
                    <rect x="3" y="3" width="7.5" height="7.5" rx="2" stroke="${c1}" stroke-width="2"/>
                    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" stroke="${c2}" stroke-width="2"/>
                    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" stroke="${c2}" stroke-width="2"/>
                    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="${c1}" stroke-width="2"/>
                `);

            // ══════════════════════════════════════════════════════════════════
            // LOS 12 MÓDULOS DE TARJETAS: MISMA FUNCIÓN = MISMO ICONO (1:1)
            // ══════════════════════════════════════════════════════════════════

            // 1. ASISTENCIA (1:1 con tarjeta Asistencia: portapapeles turquesa + estudiante en capas + check ámbar)
            case 'asistencia':
            case 'rpt-asistencia_mensual':
                return this.getSaceIconSvg('asistencia', size);

            // 2. CONDUCTA (1:1 con tarjeta Conducta y encabezado del módulo)
            case 'conducta':
            case 'reporte-conducta':
                return this.getSaceIconSvg('conducta', size);

            // 3. CUADRO CONTROLADOR (1:1 con tarjeta Cuadro Controlador 'notas': casillas tricolor + líneas)
            case 'cuadro':
            case 'rpt-cuadro_controlador':
                return wrap64(`
                    <rect x="9" y="8" width="13" height="13" rx="2" stroke="${c1}" stroke-width="3.8" fill="none"/>
                    <line x1="28" y1="12" x2="55" y2="12" stroke="${c4}" stroke-width="4" stroke-linecap="round"/>
                    <line x1="28" y1="18" x2="46" y2="18" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                    <rect x="9" y="25.5" width="13" height="13" rx="2" stroke="${c2}" stroke-width="3.8" fill="none"/>
                    <line x1="28" y1="29.5" x2="55" y2="29.5" stroke="${c4}" stroke-width="4" stroke-linecap="round"/>
                    <line x1="28" y1="35.5" x2="43" y2="35.5" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                    <rect x="9" y="43" width="13" height="13" rx="2" stroke="${c3}" stroke-width="3.8" fill="none"/>
                    <line x1="28" y1="47" x2="55" y2="47" stroke="${c4}" stroke-width="4" stroke-linecap="round"/>
                    <line x1="28" y1="53" x2="49" y2="53" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                `);

            // 4. DIMENSIONES (1:1 con tarjeta Dimensiones 'rubricas': matriz con divisor izquierdo y 3 bloques tricolor escalonados)
            case 'evaluacion':
                return wrap64(`
                    <rect x="7" y="9" width="50" height="46" rx="4" stroke="${c4}" stroke-width="3.6" fill="${bg}"/>
                    <line x1="7" y1="20" x2="57" y2="20" stroke="${c4}" stroke-width="3"/>
                    <line x1="21" y1="9" x2="21" y2="55" stroke="${c4}" stroke-width="3"/>
                    <rect x="25" y="24" width="9" height="7" rx="1.5" fill="${c1}"/>
                    <rect x="36" y="34" width="9" height="7" rx="1.5" fill="${c2}"/>
                    <rect x="46" y="44" width="7" height="7" rx="1.5" fill="${c3}"/>
                    <line x1="11" y1="27.5" x2="17" y2="27.5" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                    <line x1="11" y1="37.5" x2="17" y2="37.5" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                    <line x1="11" y1="47.5" x2="17" y2="47.5" stroke="${c4}" stroke-width="3.2" stroke-linecap="round"/>
                `);

            // 5. MÓDULO SACE (reconstrucción vectorial propia de casita SACE con gráfica tricolor)
            case 'sace':
                return this.getSaceIconSvg('sace_macro', size);

            // 6. PRUEBAS FORMATIVAS (1:1 con tarjeta Pruebas 'formativas': cuadernillo con barra ámbar, 3 puntos tricolor y lápiz diagonal)
            case 'pruebas-formativas':
            case 'rpt-tabulacion_formativas':
                return wrap64(`
                    <rect x="11" y="7" width="36" height="49" rx="3.5" stroke="${c1}" stroke-width="3.8" fill="${bg}"/>
                    <rect x="17" y="13" width="24" height="7" rx="2" fill="${c2}"/>
                    <circle cx="20" cy="28" r="3" fill="${c1}"/>
                    <line x1="27" y1="28" x2="41" y2="28" stroke="${c4}" stroke-width="3.4" stroke-linecap="round"/>
                    <circle cx="20" cy="36.5" r="3" fill="${c3}"/>
                    <line x1="27" y1="36.5" x2="41" y2="36.5" stroke="${c4}" stroke-width="3.4" stroke-linecap="round"/>
                    <circle cx="20" cy="45" r="3" fill="${c2}"/>
                    <line x1="27" y1="45" x2="36" y2="45" stroke="${c4}" stroke-width="3.4" stroke-linecap="round"/>
                    <path d="M43 45 L54 34 L58 38 L47 49 L42 50 Z" fill="${c1}"/>
                `);

            // 7. PLANO DE CLASE / EQUIPOS DE TRABAJO (1:1 con tarjeta Plano de Clase 'equipos': pizarra ámbar + cuadrícula 3x2 de pupitres)
            case 'equipos-trabajo':
                return wrap64(`
                    <rect x="15" y="7" width="34" height="7.5" rx="2" fill="${c2}"/>
                    <rect x="8" y="20" width="13" height="13" rx="2.5" stroke="${c1}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="14.5" cy="26.5" r="3" fill="${c1}"/>
                    <rect x="25.5" y="20" width="13" height="13" rx="2.5" stroke="${c2}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="32" cy="26.5" r="3" fill="${c2}"/>
                    <rect x="43" y="20" width="13" height="13" rx="2.5" stroke="${c1}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="49.5" cy="26.5" r="3" fill="${c1}"/>
                    <rect x="8" y="38" width="13" height="13" rx="2.5" stroke="${c4}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="14.5" cy="44.5" r="3" fill="${c4}"/>
                    <rect x="25.5" y="38" width="13" height="13" rx="2.5" stroke="${c1}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="32" cy="44.5" r="3" fill="${c1}"/>
                    <rect x="43" y="38" width="13" height="13" rx="2.5" stroke="${c3}" stroke-width="3.4" fill="${bg}"/>
                    <circle cx="49.5" cy="44.5" r="3" fill="${c3}"/>
                `);

            // 8. MIS CURSOS / CENTROS EDUCATIVOS (1:1 con tarjeta Centros Educativos 'centros': edificio escolar con bandera coral)
            // 8. MIS CURSOS (libro abierto con 4 áreas: Español, Matemáticas, Sociales, Naturales)
            case 'cursos':
                return wrap64(`
                    <circle cx="14" cy="26" r="8.5" fill="${c3}"/>
                    <path d="M11.5 29 L14 22 L16.5 29 M12.2 27 H15.8" stroke="${bg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="25.5" cy="13" r="8.5" fill="${c1}"/>
                    <path d="M22.5 13 H28.5 M25.5 10 V16" stroke="${bg}" stroke-width="2.2" stroke-linecap="round"/>
                    <circle cx="39" cy="13" r="8.5" fill="${c2}"/>
                    <circle cx="39" cy="13" r="4.6" stroke="${bg}" stroke-width="1.8"/>
                    <circle cx="50" cy="26" r="8.5" fill="#10b981"/>
                    <path d="M46.5 29 C46.5 24.5 49.5 22 53.2 22.2 C53.4 26 50.8 29 46.5 29 Z" stroke="${bg}" stroke-width="1.8" stroke-linejoin="round"/>
                    <path d="M10 49 L32 54 L54 49 L57 44 L32 48.5 L7 44 Z" fill="${c1}"/>
                    <path d="M13 42 C20 39 27 40.5 32 45 C37 40.5 44 39 51 42 L48.5 49 C42 46.5 36.5 47.5 32 51 C27.5 47.5 22 46.5 15.5 49 Z" fill="${bg}" stroke="${c4}" stroke-width="2.4" stroke-linejoin="round"/>
                `);

            // 9. MATRÍCULA / CONTROL DE MATRÍCULA (1:1 con tarjeta Matrícula 'alumno': dos graduados con birrete ámbar y turquesa)
            case 'estudiantes':
            case 'rpt-ficha_estudiante':
                return wrap64(`
                    <polygon points="44,11 58,16.5 44,22 30,16.5" fill="${c1}"/>
                    <circle cx="44" cy="27" r="6" fill="${c1}"/>
                    <path d="M34 43 C34 35.5, 54 35.5, 54 43 Z" fill="${c1}"/>
                    <polygon points="22,20 37,26 22,32 7,26" fill="${c2}"/>
                    <circle cx="22" cy="37" r="6.5" fill="${c2}"/>
                    <path d="M11 54 C11 45, 33 45, 33 54 Z" fill="${c2}"/>
                `);

            // 10. HORARIOS / HORARIO (1:1 con tarjeta Horarios 'horarios': calendario con bloques y reloj superpuesto)
            case 'horario':
                return wrap64(`
                    <rect x="8" y="13" width="42" height="39" rx="3.5" stroke="${c1}" stroke-width="3.6" fill="${bg}"/>
                    <rect x="8" y="13" width="42" height="10" rx="2" fill="${c1}"/>
                    <line x1="19" y1="8" x2="19" y2="16" stroke="${c2}" stroke-width="4" stroke-linecap="round"/>
                    <line x1="39" y1="8" x2="39" y2="16" stroke="${c2}" stroke-width="4" stroke-linecap="round"/>
                    <rect x="15" y="28" width="8" height="6.5" rx="1.2" fill="${c2}"/>
                    <rect x="26" y="28" width="8" height="6.5" rx="1.2" fill="${c1}"/>
                    <rect x="15" y="38" width="8" height="6.5" rx="1.2" fill="${c1}"/>
                    <circle cx="47" cy="45" r="11" fill="${bg}" stroke="${c2}" stroke-width="3.6"/>
                    <path d="M47 39.5 V45 L51 47.5" stroke="${c1}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            // 11. REPORTES (1:1 con tarjeta Reportes 'descargas': globo terráqueo + laptop + flecha ámbar de descarga)
            case 'reportes':
            case 'reportes-menu':
                return wrap64(`
                    <circle cx="23" cy="26" r="14" fill="${c1}"/>
                    <path d="M14 19 C18 21, 22 17, 27 20 C30 22, 32 27, 28 32 C24 35, 17 34, 13 30 Z" fill="${bg}" opacity="0.65"/>
                    <rect x="25" y="29" width="27" height="17" rx="2.2" fill="${bg}" stroke="${c4}" stroke-width="3.4"/>
                    <path d="M20 46 H57 L54 51 H23 Z" fill="${c4}"/>
                    <line x1="30" y1="37" x2="47" y2="37" stroke="${c4}" stroke-width="2.8" stroke-linecap="round"/>
                    <line x1="30" y1="41.5" x2="43" y2="41.5" stroke="${c4}" stroke-width="2.8" stroke-linecap="round"/>
                    <path d="M41 14 V28 M41 28 L35.5 22.5 M41 28 L46.5 22.5" stroke="${c2}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            // 12. ESTADÍSTICAS (1:1 con tarjeta Estadísticas 'estadisticas': 4 paneles analíticos)
            case 'estadistica-condensado':
                return wrap64(`
                    <rect x="6" y="7" width="23" height="22" rx="2.5" stroke="${c4}" stroke-width="3.2" fill="${bg}"/>
                    <circle cx="17.5" cy="18" r="5.5" stroke="${c1}" stroke-width="3.2" fill="none"/>
                    <rect x="35" y="7" width="23" height="22" rx="2.5" stroke="${c4}" stroke-width="3.2" fill="${bg}"/>
                    <circle cx="46.5" cy="18" r="5" stroke="${c3}" stroke-width="3.2" stroke-dasharray="3 2" fill="none"/>
                    <rect x="6" y="35" width="23" height="22" rx="2.5" stroke="${c4}" stroke-width="3.2" fill="${bg}"/>
                    <line x1="11" y1="43" x2="24" y2="43" stroke="${c2}" stroke-width="3.6" stroke-linecap="round"/>
                    <line x1="11" y1="49" x2="20" y2="49" stroke="${c2}" stroke-width="3.6" stroke-linecap="round"/>
                    <rect x="35" y="35" width="23" height="22" rx="2.5" stroke="${c4}" stroke-width="3.2" fill="${bg}"/>
                    <path d="M40 50 A6.5 6.5 0 0 1 53 50" stroke="${c1}" stroke-width="3.2" fill="none"/>
                `);

            // ══════════════════════════════════════════════════════════════════
            // CATEGORÍAS PADRES Y SUB-MÓDULOS COMPLEMENTARIOS (SIN DUPLICADOS)
            // ══════════════════════════════════════════════════════════════════

            case 'personalidad-menu':
                // Categoría Padre Personalidad: Corazón socioemocional con check
                return wrap24(`
                    <path d="M12 20.2C12 20.2 3.5 14.8 3.5 8.6C3.5 5.8 5.7 3.8 8.3 3.8C10 3.8 11.3 4.7 12 5.9C12.7 4.7 14 3.8 15.7 3.8C18.3 3.8 20.5 5.8 20.5 8.6C20.5 14.8 12 20.2 12 20.2Z" stroke="${c2}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M8.5 11.5L11 14L15.8 9.2" stroke="${c1}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            case 'evaluacion-menu':
                // Categoría Padre Evaluación: Escudo de verificación académica
                return wrap24(`
                    <path d="M12 2.8L19.5 6V11.8C19.5 16.6 16.3 20.3 12 21.5C7.7 20.3 4.5 16.6 4.5 11.8V6L12 2.8Z" stroke="${c1}" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M8.8 12.2L11.1 14.5L15.6 9.8" stroke="${c2}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            case 'cuadro1':
            case 'rpt-tabulacion_mensual':
                // Sub-módulo Cuadro #1: Tabla oficial con barra superior ámbar
                return wrap24(`
                    <rect x="3" y="3.5" width="18" height="17" rx="2" stroke="${c1}" stroke-width="2"/>
                    <path d="M3 8.5H21" stroke="${c2}" stroke-width="2.2"/>
                    <line x1="9.5" y1="8.5" x2="9.5" y2="20.5" stroke="${c1}" stroke-width="1.8"/>
                    <line x1="15.5" y1="8.5" x2="15.5" y2="20.5" stroke="${c1}" stroke-width="1.8"/>
                    <line x1="3" y1="14.5" x2="21" y2="14.5" stroke="${c1}" stroke-width="1.8"/>
                `);

            case 'pruebas-diagnosticas':
                // Sub-módulo Diagnósticas: Lupa con pulso diagnóstico
                return wrap24(`
                    <circle cx="10.5" cy="10.5" r="7" stroke="${c1}" stroke-width="2"/>
                    <path d="M6.5 10.5H8.5L9.8 7.5L11.5 13.5L12.8 10.5H14.5" stroke="${c2}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
                    <line x1="15.8" y1="15.8" x2="21" y2="21" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/>
                `);

            case 'clase-menu':
                // Categoría Padre Gestión de Clase: Pizarrón docente sobre caballete
                return wrap24(`
                    <rect x="3" y="3.5" width="18" height="12" rx="2" stroke="${c1}" stroke-width="2"/>
                    <line x1="7" y1="8" x2="13" y2="8" stroke="${c2}" stroke-width="2" stroke-linecap="round"/>
                    <line x1="7" y1="11.5" x2="17" y2="11.5" stroke="${c4}" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M8.5 15.5L6 21M15.5 15.5L18 21M12 15.5V20" stroke="${c2}" stroke-width="2" stroke-linecap="round"/>
                `);

            case 'agenda':
            case 'parte-mensual':
                // Sub-módulo Agenda Escolar: Libreta con separador ámbar (distinta de Horario)
                return wrap24(`
                    <rect x="5" y="3" width="15" height="18" rx="2" stroke="${c1}" stroke-width="2"/>
                    <line x1="3" y1="7" x2="6" y2="7" stroke="${c2}" stroke-width="2.2" stroke-linecap="round"/>
                    <line x1="3" y1="12" x2="6" y2="12" stroke="${c2}" stroke-width="2.2" stroke-linecap="round"/>
                    <line x1="3" y1="17" x2="6" y2="17" stroke="${c2}" stroke-width="2.2" stroke-linecap="round"/>
                    <path d="M14 3V9.5L16 8L18 9.5V3" fill="${c2}"/>
                    <line x1="9" y1="14" x2="16" y2="14" stroke="${c4}" stroke-width="1.9" stroke-linecap="round"/>
                `);

            case 'horario-aseo':
                // Sub-módulo Rol de Aseo: Gota de limpieza con check
                return wrap24(`
                    <path d="M12 3C12 3 5.5 10.2 5.5 14.8C5.5 18.4 8.4 21.2 12 21.2C15.6 21.2 18.5 18.4 18.5 14.8C18.5 10.2 12 3 12 3Z" stroke="${c1}" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M9.2 15L11.2 17L15.2 12.8" stroke="${c2}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            case 'organizacion-grado':
                // Sub-módulo Organización de Grado: Organigrama de directiva
                return wrap24(`
                    <rect x="8.5" y="2.5" width="7" height="5" rx="1.3" fill="${c2}"/>
                    <path d="M12 7.5V12M6 12H18M6 12V15M18 12V15" stroke="${c4}" stroke-width="1.9" stroke-linecap="round"/>
                    <rect x="2.5" y="15" width="7" height="5.5" rx="1.3" stroke="${c1}" stroke-width="2"/>
                    <rect x="14.5" y="15" width="7" height="5.5" rx="1.3" stroke="${c1}" stroke-width="2"/>
                `);

            case 'libreria-todas':
            case 'bitacora':
                // Sub-módulo Librería Digital: Libro abierto bicolor
                return wrap24(`
                    <path d="M12 5.5C10.2 4.2 7.2 3.8 3.5 4.5V18.5C7.2 17.8 10.2 18.2 12 19.5M12 5.5C13.8 4.2 16.8 3.8 20.5 4.5V18.5C16.8 17.8 13.8 18.2 12 19.5M12 5.5V19.5" stroke="${c1}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M16 4.3V10.5L17.8 9.2L19.5 10.5V4.5" fill="${c2}"/>
                `);

            case 'pizarra':
                // Sub-módulo Pizarra Digital: Caballete con lienzo y trazo
                return wrap24(`
                    <rect x="3" y="4.5" width="18" height="12" rx="2" stroke="${c1}" stroke-width="2"/>
                    <line x1="2" y1="16.5" x2="22" y2="16.5" stroke="${c2}" stroke-width="2.1" stroke-linecap="round"/>
                    <path d="M8.5 16.5L6.5 21M15.5 16.5L17.5 21M12 16.5V20.5" stroke="${c4}" stroke-width="1.9" stroke-linecap="round"/>
                    <rect x="5.8" y="7.5" width="5" height="5.5" rx="1" stroke="${c2}" stroke-width="1.7"/>
                    <path d="M13.5 8.5H18M13.5 11.5H17" stroke="${c1}" stroke-width="1.8" stroke-linecap="round"/>
                `);

            case 'cursos-menu':
                // Categoría Padre Cursos y Matrícula: Portafolio académico con birrete (no duplica ni Mis Cursos ni Control de Matrícula)
                return wrap24(`
                    <rect x="3" y="7" width="18" height="13" rx="2" stroke="${c1}" stroke-width="2"/>
                    <path d="M8.5 7V5C8.5 4.2 9.2 3.5 10 3.5H14C14.8 3.5 15.5 4.2 15.5 5V7" stroke="${c2}" stroke-width="2"/>
                    <line x1="3" y1="12.5" x2="21" y2="12.5" stroke="${c4}" stroke-width="1.8"/>
                    <rect x="10.5" y="11" width="3" height="3" rx="0.6" fill="${c2}"/>
                `);

            case 'rpt-acta_final':
            case 'rpt-reporte_parcial_detallado':
                return wrap24(`
                    <path d="M5 3.5H16.5L19.5 6.5V20.5H5V3.5Z" stroke="${c1}" stroke-width="2" stroke-linejoin="round"/>
                    <circle cx="12.2" cy="11.5" r="3" stroke="${c2}" stroke-width="2"/>
                    <path d="M10.8 14.2L10 18.2L12.2 17L14.4 18.2L13.6 14.2" stroke="${c2}" stroke-width="1.7" stroke-linejoin="round"/>
                `);

            case 'sart':
            case 'rpt-informe_sart':
                return this.getSaceIconSvg('sart', size);

            case 'rpt-estudiantes_riesgo':
                return wrap24(`
                    <path d="M12 3.5L21 19.5H3L12 3.5Z" stroke="${c2}" stroke-width="2" stroke-linejoin="round"/>
                    <line x1="12" y1="9.5" x2="12" y2="14" stroke="${c3}" stroke-width="2.2" stroke-linecap="round"/>
                    <circle cx="12" cy="17" r="1.2" fill="${c3}"/>
                `);

            case 'onboarding':
                return wrap24(`
                    <circle cx="12" cy="12" r="9" stroke="${c1}" stroke-width="2"/>
                    <polygon points="16,8 13.5,13.5 8,16 10.5,10.5" fill="${c2}"/>
                `);

            case 'banco-rubricas':
                return wrap24(`
                    <path d="M3 6.5C3 5.4 3.9 4.5 5 4.5H9.5L11.5 7H19C20.1 7 21 7.9 21 9V18.5C21 19.6 20.1 20.5 19 20.5H5C3.9 20.5 3 19.6 3 18.5V6.5Z" stroke="${c1}" stroke-width="2" stroke-linejoin="round"/>
                    <path d="M9.2 13.8L11.2 15.8L15.2 11.5" stroke="${c2}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            case 'respaldo':
                return wrap24(`
                    <path d="M7 18.5H17.5C19.7 18.5 21.5 16.8 21.5 14.6C21.5 12.6 19.9 10.9 18 10.7C17.4 7.2 14.4 4.5 10.8 4.5C6.8 4.5 3.5 7.8 3.5 11.8C3.5 12.2 3.5 12.6 3.6 13" stroke="${c1}" stroke-width="2" stroke-linecap="round"/>
                    <path d="M12 11.5V19.5M12 11.5L9.2 14.3M12 11.5L14.8 14.3" stroke="${c2}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
                `);

            case 'redes-sociales':
                return wrap24(`
                    <circle cx="6" cy="12" r="2.8" stroke="${c1}" stroke-width="2"/>
                    <circle cx="17.5" cy="6" r="2.8" stroke="${c2}" stroke-width="2"/>
                    <circle cx="17.5" cy="18" r="2.8" stroke="${c1}" stroke-width="2"/>
                    <line x1="8.6" y1="10.7" x2="14.9" y2="7.3" stroke="${c4}" stroke-width="1.9"/>
                    <line x1="8.6" y1="13.3" x2="14.9" y2="16.7" stroke="${c4}" stroke-width="1.9"/>
                `);

            case 'config':
                return wrap24(`
                    <line x1="4" y1="7" x2="20" y2="7" stroke="${c1}" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="9" cy="7" r="2.5" fill="${bg}" stroke="${c2}" stroke-width="2"/>
                    <line x1="4" y1="12.5" x2="20" y2="12.5" stroke="${c1}" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="15.5" cy="12.5" r="2.5" fill="${bg}" stroke="${c2}" stroke-width="2"/>
                    <line x1="4" y1="18" x2="20" y2="18" stroke="${c1}" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="10.5" cy="18" r="2.5" fill="${bg}" stroke="${c2}" stroke-width="2"/>
                `);

            default:
                return '';
        }
    },
    getModuleIconHtml(routeId, active = false, size = 15) {
        const saceGlyph = this.getSidebarSaceGlyph(routeId, active, size);
        if (saceGlyph) return saceGlyph;
        const map = {
            panel: { icon: 'layout-dashboard', color: '#38bdf8' },
            asistencia: { icon: 'user-check', color: '#38bdf8' },
            cuadro: { icon: 'sheet', color: '#38bdf8' },
            agenda: { icon: 'calendar', color: '#f59e0b' },
            evaluacion: { icon: 'pie-chart', color: '#38bdf8' },
            cuadro1: { icon: 'table', color: '#38bdf8' },
            sace: { icon: 'server', color: '#38bdf8' },
            'pruebas-formativas': { icon: 'file-text', color: '#f59e0b' },
            'equipos-trabajo': { icon: 'users', color: '#38bdf8' },
            cursos: { icon: 'book-open', color: '#38bdf8' },
            estudiantes: { icon: 'users', color: '#f59e0b' },
            reportes: { icon: 'file-bar-chart', color: '#f59e0b' },
            'banco-rubricas': { icon: 'folder-check', color: '#38bdf8' }
        };
        const m = map[routeId];
        if (!m) return '';
        return `<i data-lucide="${m.icon}" style="width:${size}px;height:${size}px;color:${active ? '#ffffff' : m.color};" class="icon"></i>`;
    },
    renderSidebar() {
        const menu = document.getElementById('side-menu');
        const course = Store.getActiveCourse();
        const configValid = Logic.isConfigValid();

        const licNow = (typeof window !== 'undefined' && window.AuthService) ? window.AuthService.getLicenseStatus() : { isPro: false, crownColor: '#64748b' };
        const isProUser = Boolean(licNow && licNow.isPro);
        const proCrownColor = (licNow && licNow.crownColor) || (isProUser ? '#d97706' : '#64748b');
        const groups = [
            {
                label: '',
                items: [
                    { id: 'panel', icon: 'home', label: 'Inicio', color: '#0b4fa3', locked: !course },
                    { id: 'plan-pro', icon: 'crown', label: isProUser ? (licNow.label || 'Plan Pro Activo') : 'Hazte Pro', color: proCrownColor, locked: false },
                    { id: 'personalidad-menu', icon: 'heart-handshake', label: 'Personalidad', color: '#0b4fa3', locked: !course,
                        subItems: [
                            { id: 'asistencia', label: 'Asistencia', icon: 'clipboard-check', color: '#0b4fa3' },
                            { id: 'conducta', label: 'Conducta', icon: 'heart-handshake', color: '#d97706' }
                        ]
                    },
                    { id: 'evaluacion-menu', icon: 'shield-check', label: 'Evaluación', color: '#0b4fa3', locked: !course,
                        subItems: [
                            { id: 'evaluacion', label: 'Actividades de Evaluación', icon: 'sliders-horizontal', color: '#0b4fa3' },
                            { id: 'evaluacion-hn', label: 'Instrumentos de Evaluación', icon: 'file-check-2', color: '#0f766e' },
                            { id: 'banco-rubricas', label: 'Banco de Rúbricas', icon: 'list-checks', color: '#0284c7' },
                            { id: 'cuadro', label: 'Cuadro Controlador', icon: 'table-2', color: '#0b4fa3' },
                            { id: 'pruebas-diagnosticas', label: 'Pruebas Diagnósticas', icon: 'compass', color: '#d97706' },
                            { id: 'pruebas-formativas', label: 'Pruebas Formativas', icon: 'trending-up', color: '#7c3aed' },
                            { id: 'cuadro1', label: 'Cuadro #1', icon: 'file-spreadsheet', color: '#0284c7' },
                            { id: 'sace', label: 'Módulo SACE', icon: 'shield-alert', color: '#0b4fa3' }
                        ]
                    },
                    { id: 'clase-menu', icon: 'presentation', label: 'Gestión de Clase', color: '#0b4fa3', locked: false,
                        subItems: [
                            { id: 'jornalizacion-hn', label: 'Jornalización HN', icon: 'calendar-range', color: '#0284c7' },
                            { id: 'planificacion-hn', label: 'Planificación HN', icon: 'notebook-pen', color: '#0b4fa3' },
                            { id: 'pizarra', label: 'Pizarra Digital', icon: 'presentation', color: '#0f766e' },
                            { id: 'agenda', label: 'Agenda Escolar', icon: 'calendar-clock', color: '#0b4fa3' },
                            { id: 'libreria-todas', label: 'Librería Digital', icon: 'folder-open', color: '#4f46e5' },
                            { id: 'enlace-familiar', label: 'Comunicados', icon: 'mail-open', color: '#059669' }
                        ]
                    }
                ]
            },
            {
                label: 'GESTIÓN ACADÉMICA',
                items: [
                    { id: 'cursos-menu', icon: 'book-open', label: 'Cursos y Matrícula', color: '#0b4fa3', locked: false,
                        subItems: [
                            { id: 'cursos', label: 'Mis Cursos', icon: 'book-open', color: '#0b4fa3' },
                            { id: 'estudiantes', label: 'Control de Matrícula', icon: 'user-check', color: '#4338ca' },
                            { id: 'horario', label: 'Horario', icon: 'clock', color: '#7c3aed' },
                            { id: 'equipos-trabajo', label: 'Equipos de Trabajo', icon: 'users', color: '#ea580c' },
                            { id: 'horario-aseo', label: 'Rol de Aseo', icon: 'list-todo', color: '#0284c7' },
                            { id: 'organizacion-grado', label: 'Organización de Grado', icon: 'network', color: '#d97706' }
                        ]
                    },
                    { id: 'reportes', icon: 'file-text', label: 'Reportes y Estadísticas', color: '#0284c7', locked: !course },
                    { id: 'sart', icon: 'shield-alert', label: 'SART', color: '#0b4fa3', locked: !course },
                    { id: 'bitacora', icon: 'book-text', label: 'Bitácora', color: '#059669', locked: !course }
                ]
            },
            {
                label: 'SISTEMA Y HERRAMIENTAS',
                items: [
                    { id: 'onboarding', icon: 'compass', label: 'Asistente de Inicio', color: '#059669', locked: false },
                    { id: 'periodos-academicos', icon: 'calendar-days', label: 'Períodos y Parciales', color: '#d97706', locked: false },
                    { id: 'banco-rubricas', icon: 'list-checks', label: 'Banco de Rúbricas', color: '#0284c7', locked: false },
                    { id: 'respaldo', icon: 'cloud-upload', label: 'Respaldo de Datos', color: '#7c3aed', locked: false },
                    { id: 'config', icon: 'settings', label: 'Ajustes Generales', color: '#475569', locked: false },
                    { id: 'redes-sociales', icon: 'share-2', label: 'Canales Oficiales', color: '#0b4fa3', locked: false }
                ]
            }
        ];

        // Filtrado no destructivo de módulos opcionales según Preferencias del Usuario
        const modVis = (typeof Store !== 'undefined' && Store.data?.configPreferencias?.modulosVisibles) || {};
        const hiddenRoutes = new Set();
        if (modVis.conducta === false) { hiddenRoutes.add('conducta'); hiddenRoutes.add('reporte-conducta'); }
        if (modVis.sace === false) { hiddenRoutes.add('cuadro1'); hiddenRoutes.add('sace'); hiddenRoutes.add('estadistica-condensado'); hiddenRoutes.add('parte-mensual'); }
        if (modVis.pruebas === false) { hiddenRoutes.add('pruebas-formativas'); hiddenRoutes.add('pruebas-diagnosticas'); }
        if (modVis.sartBitacora === false) { hiddenRoutes.add('sart'); hiddenRoutes.add('bitacora'); }
        if (modVis.maestroGuia === false) { hiddenRoutes.add('equipos-trabajo'); hiddenRoutes.add('horario-aseo'); hiddenRoutes.add('organizacion-grado'); }
        if (modVis.complementarios === false) { hiddenRoutes.add('agenda'); hiddenRoutes.add('libreria-todas'); hiddenRoutes.add('notas-rapidas'); hiddenRoutes.add('banco-rubricas'); }

        if (hiddenRoutes.size > 0) {
            groups.forEach(g => {
                g.items = g.items.filter(item => {
                    if (hiddenRoutes.has(item.id)) return false;
                    if (item.subItems) {
                        item.subItems = item.subItems.filter(sub => !hiddenRoutes.has(sub.id));
                        return item.subItems.length > 0;
                    }
                    return true;
                });
            });
        }

        let html = '';
        // En móvil (<= 640px) estas 4 áreas ya viven en la barra inferior; se ocultan en el cajón lateral para no duplicar puertas
        const mobileBottomNavIds = new Set(['personalidad-menu', 'evaluacion-menu', 'clase-menu', 'cursos-menu']);

        groups.forEach((g, gIndex) => {
            if (g.label) html += `<div class="nav-group-label">${g.label}</div>`;

            g.items.forEach(i => {
                const isMobileBottomManaged = mobileBottomNavIds.has(i.id);
                const isLibreriaRoute = Router.current.startsWith('libreria-') && i.id === 'libreria-todas';
                const isSubActive = i.subItems ? i.subItems.some(sub => {
                    if (sub.reportId) {
                        return (Router.current === 'reportes' || Router.current === sub.id) && typeof Views !== 'undefined' && Views.Reportes && Views.Reportes._state.selectedReport === sub.reportId;
                    }
                    return Router.current === sub.id;
                }) || Router.current === i.id || (i.id === 'reportes-menu' && Router.current === 'reportes') : false;
                const isActive = Router.current === i.id || isLibreriaRoute || isSubActive;

                const accent = i.color || '#0b4fa3';
                const rawIconHtml = i.imgIcon
                    ? `<img src="${i.imgIcon}" class="icon" style="width:18px;height:18px;border-radius:4px;object-fit:cover; filter: ${isActive ? 'none' : 'grayscale(100%) opacity(0.85)'};">`
                    : `<i data-lucide="${i.icon}" class="icon" style="width:18px;height:18px;color: ${isActive ? '#ffffff' : accent}"></i>`;
                const iconHtml = `<span class="sb-icon-chip${isActive ? ' is-active' : ''}">${rawIconHtml}</span>`;

                if (i.subItems) {
                    const curRoute = Router.current || 'panel';
                    const isDefaultPanel = curRoute === 'panel' || curRoute === '';
                    const isPersonalidadRoute = ['asistencia', 'conducta'].includes(curRoute);
                    const isEvaluacionRoute = ['cuadro', 'evaluacion', 'cuadro1', 'sace', 'pruebas-formativas', 'pruebas-diagnosticas'].includes(curRoute);

                    // Por defecto Personalidad y Evaluación están desplegados en el Centro de Control o en sus propias opciones.
                    // Al cambiar a otra opción de menú (Gestión de Clase, Cursos, Reportes, Ajustes, etc.), estos se contraen automáticamente para ver la nueva opción sin escrolear.
                    let isOpen = false;
                    if (isDefaultPanel || isPersonalidadRoute || isEvaluacionRoute) {
                        isOpen = (i.id === 'personalidad-menu' || i.id === 'evaluacion-menu');
                    } else {
                        isOpen = isSubActive;
                    }

                    html += `
                            <div class="sidebar-submenu-wrapper w-full relative${isMobileBottomManaged ? ' sb-mobile-hide' : ''}" data-group-id="${i.id}">
                                <button onclick="UI.toggleSubmenu(this, event)" 
                                    data-tooltip="${i.label}"
                                    data-label="${i.label}"
                                    title="${i.label}"
                                    aria-expanded="${isOpen ? 'true' : 'false'}"
                                    style="--sb-accent: ${accent};"
                                    class="gdhn-nav-item submenu-parent-btn ${isActive ? 'active' : ''} ${isSubActive ? 'active-route' : ''} ${isOpen ? 'open' : ''} ${i.locked ? 'disabled' : ''} flex justify-between items-center w-full">
                                    <div class="flex items-center gap-[10px] submenu-parent-icon-wrap">
                                        ${iconHtml}
                                        <span class="label">${i.label}</span>
                                    </div>
                                    <i data-lucide="chevron-down" class="w-4 h-4 opacity-70 submenu-chevron" style="margin-left:auto; transition:transform 0.25s cubic-bezier(0.22, 1, 0.36, 1); ${isOpen ? 'transform:rotate(180deg);' : ''}"></i>
                                </button>
                                <div class="sidebar-submenu-items ${isOpen ? 'open' : ''}" style="${isOpen ? 'display:flex !important;' : 'display:none !important;'}">
                                     ${i.subItems.map(sub => {
                        const subActive = sub.reportId
                            ? ((Router.current === 'reportes' || Router.current === sub.id) && typeof Views !== 'undefined' && Views.Reportes && Views.Reportes._state.selectedReport === sub.reportId)
                            : (Router.current === sub.id);
                        const subColor = sub.color || '#38bdf8';
                        const saceSubGlyph = this.getSidebarSaceGlyph(sub.id, subActive, 16);
                        const rawSubIconHtml = saceSubGlyph
                            ? saceSubGlyph
                            : (sub.icon 
                                ? `<i data-lucide="${sub.icon}" style="width:15px;height:15px;color:${subActive ? '#ffffff' : subColor};" class="icon"></i>`
                                : `<div style="width:6px;height:6px;border-radius:50%;background:${subActive ? '#ffffff' : subColor};margin:0 auto;"></div>`);
                        const subIconHtml = `<span class="sb-icon-chip is-sub${subActive ? ' is-active' : ''}">${rawSubIconHtml}</span>`;
                        const clickAction = sub.reportId
                            ? `window.autoCloseSidebar(); Views.Reportes.selectReport('${sub.reportId}')`
                            : `window.autoCloseSidebar(); Router.navigate('${sub.id}')`;
                        return `
                                        <button onclick="${clickAction}" 
                                             data-tooltip="${sub.label}"
                                             data-label="${sub.label}"
                                             title="${sub.label}"
                                             style="--sb-accent: ${subColor};"
                                             class="gdhn-nav-item submenu-child-btn ${subActive ? 'active' : ''}">
                                             ${subIconHtml}
                                             <span class="label" style="font-size:12.5px;">${sub.label}</span>
                                         </button>`;
                    }).join('')}
                                </div>
                            </div>
                            `;
                } else {
                    html += `
                            <button onclick="window.autoCloseSidebar(); Router.navigate('${i.id}')" 
                                data-route="${i.id}"
                                data-tooltip="${i.label}"
                                data-label="${i.label}"
                                style="--sb-accent: ${accent};"
                                class="gdhn-nav-item ${isActive ? 'active' : ''} ${i.locked ? 'disabled' : ''}">
                                ${iconHtml}
                                <span class="label">${i.label}</span>
                            </button>
                            `;
                }
            });
        });

        menu.innerHTML = html;
        if (window.lucide) window.lucide.createIcons();
        this.updateTeacherProfile();
        this.applyPreferences();
        this.initRetractableSidebar();
        if (window.lucide) window.lucide.createIcons();

        // Initialize sidebar global state safely
        setTimeout(() => {
            const sb = document.getElementById('sidebar');
            if (!sb) return;
            this.syncSidebarViewportState(sb);
        }, 10);
    },
    isDrawerSidebarMode() {
        if (window.innerWidth <= 1024) return true;
        try {
            const isCoarseTouch = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
            const isNativeMobile = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
            const isMobileUA = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
            if (isCoarseTouch || isNativeMobile || isMobileUA) return true;
        } catch (_) {}
        return false;
    },
    syncSidebarViewportState(sb) {
        sb = sb || document.getElementById('sidebar');
        if (!sb) return;
        const st = localStorage.getItem('gdhn_sidebarState');
        const backdrop = document.getElementById('sidebar-backdrop');
        const isDrawer = this.isDrawerSidebarMode();
        document.body.classList.toggle('a360-drawer-mode', isDrawer);
        if (isDrawer) {
            // En móvil y tablet (vertical u horizontal), usar cajón retráctil oculto por defecto
            sb.classList.remove('collapsed', 'hover-expanded');
            if (!sb.classList.contains('open') && backdrop) {
                backdrop.classList.remove('active');
            }
        } else {
            sb.classList.remove('open');
            if (backdrop) backdrop.classList.remove('active');
            const autoCollapse = (typeof Store === 'undefined' || Store.data?.configPreferencias?.autoColapsarMenu !== false);
            if (!autoCollapse && st === 'open') {
                sb.classList.remove('collapsed');
            } else if (UI._sidebarManuallyExpandedInCuadro) {
                sb.classList.remove('collapsed');
            } else if (st === 'open' && window.Router && Router.current !== 'cuadro') {
                sb.classList.remove('collapsed');
            } else if (autoCollapse) {
                sb.classList.add('collapsed');
            }
        }
        const toggleBtn = document.querySelector('.sidebar-toggle-btn');
        if (toggleBtn) {
            const expanded = isDrawer ? sb.classList.contains('open') : !sb.classList.contains('collapsed');
            toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        }
    },
    updateTeacherProfile() {
        const sData = (typeof Store !== 'undefined' && Store.data) ? Store.data : {};
        const c = (typeof Store !== 'undefined' && Store.getActiveCourse) ? Store.getActiveCourse() : null;
        
        // Prioridad 1: Perfil del Docente ingresado en Ajustes (Imagen 2)
        // Prioridad 2: Docente asignado al curso activo
        // Prioridad 3: Configuración de Centro / Académica
        let docenteRaw = (sData.perfilDocente && sData.perfilDocente.nombre && sData.perfilDocente.nombre.trim())
            || (c && c.docente && c.docente.trim())
            || (sData.configCentro && sData.configCentro.docente && sData.configCentro.docente.trim())
            || (sData.configAcademica && sData.configAcademica.docente && sData.configAcademica.docente.trim())
            || 'Docente';

        // Formatear en Tipo Título (minúsculas con solo mayúsculas al inicio)
        const formatTitleCase = (str) => {
            if (!str) return 'Docente';
            const trimmed = str.trim();
            if (!trimmed) return 'Docente';
            return trimmed.split(/\s+/).map(word => {
                if (!word) return '';
                const lower = word.toLowerCase();
                return lower.charAt(0).toUpperCase() + lower.slice(1);
            }).join(' ');
        };

        const docenteFormatted = formatTitleCase(docenteRaw);
        
        const nameEl = document.getElementById('sidebar-user-name');
        const roleEl = document.getElementById('sidebar-user-role');
        const avatarEl = document.getElementById('sidebar-user-avatar');
        const cardEl = document.getElementById('sidebar-user-card');
        
        if (nameEl) {
            nameEl.textContent = docenteFormatted;
            nameEl.title = docenteFormatted;
        }
        if (roleEl) roleEl.textContent = 'DOCENTE';
        if (cardEl) {
            const email = sData.perfilDocente?.correo || '';
            const phone = sData.perfilDocente?.telefono || '';
            let tip = `${docenteFormatted} (Docente)`;
            if (email) tip += `\nCorreo: ${email}`;
            if (phone) tip += `\nTeléfono: ${phone}`;
            tip += '\nClic para configurar perfil';
            cardEl.title = tip;
        }
        
        const foto = sData.perfilDocente?.foto || '';
        if (avatarEl) {
            if (foto) {
                avatarEl.innerHTML = `<img src="${foto}" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
            } else {
                avatarEl.innerHTML = `<i data-lucide="user" style="width:24px;height:24px;color:#64748b;"></i>`;
                if (window.lucide) lucide.createIcons();
            }
        }
        this.updateShellHero();
    },
    updateShellHero() {
        const greetEl = document.getElementById('a360-shell-greeting');
        const dateEl = document.getElementById('a360-shell-date');
        const avatarBtn = document.getElementById('a360-shell-avatar');
        if (!greetEl && !dateEl && !avatarBtn) return;

        const sData = (typeof Store !== 'undefined' && Store.data) ? Store.data : {};
        const c = (typeof Store !== 'undefined' && Store.getActiveCourse) ? Store.getActiveCourse() : null;
        const rawName = (sData.perfilDocente && sData.perfilDocente.nombre && sData.perfilDocente.nombre.trim())
            || (c && c.docente && c.docente.trim())
            || '';

        const gData = (typeof AppGreeting !== 'undefined' && typeof AppGreeting.getGreetingData === 'function')
            ? AppGreeting.getGreetingData()
            : null;
        const now = new Date();
        const hr = now.getHours();
        const saludoBase = (gData && gData.saludo) || (hr < 12 ? '¡Buenos días!' : (hr < 18 ? '¡Buenas tardes!' : '¡Buenas noches!'));
        const shortName = rawName
            ? rawName.trim().replace(/^(Lic|Prof|Ing|Dr|Msc)\.(?=\S)/i, '$1. ').split(/\s+/).slice(0, 3).join(' ')
            : '';

        if (greetEl) {
            greetEl.innerHTML = shortName
                ? `${saludoBase.replace(/!$/, '')}, <span class="a360-shell-name">${shortName}</span>`
                : saludoBase;
        }
        if (dateEl) {
            const fechaLarga = now.toLocaleDateString('es-HN', { weekday: 'long', day: 'numeric', month: 'long' });
            dateEl.textContent = fechaLarga.charAt(0).toUpperCase() + fechaLarga.slice(1);
        }
        if (avatarBtn) {
            const foto = sData.perfilDocente?.foto || '';
            if (foto) {
                avatarBtn.innerHTML = `<img src="${foto}" alt="Docente" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
            } else {
                const words = rawName
                    .replace(/\b(lic|prof|profa|ing|dr|dra|msc|docente)\.?\b/gi, '')
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean);
                const initials = words.length >= 2
                    ? (words[0].charAt(0) + words[1].charAt(0)).toUpperCase()
                    : (words.length === 1 ? words[0].slice(0, 2).toUpperCase() : 'A3');
                avatarBtn.textContent = initials;
            }
        }
    },
    initRetractableSidebar() {
        const sb = document.getElementById('sidebar');
        if (sb && !sb._hasHoverListeners) {
            sb._hasHoverListeners = true;
            let hoverTimer = null;
            const isFineMouse = () => {
                try { return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (_) { return false; }
            };

            sb.addEventListener('mouseenter', () => {
                if (isFineMouse() && !this.isDrawerSidebarMode() && sb.classList.contains('collapsed')) {
                    clearTimeout(hoverTimer);
                    sb.classList.add('hover-expanded');
                }
            });

            sb.addEventListener('mouseleave', () => {
                clearTimeout(hoverTimer);
                hoverTimer = setTimeout(() => {
                    sb.classList.remove('hover-expanded');
                }, 80);
            });
        }

        if (sb && !sb._hasResizeSync) {
            sb._hasResizeSync = true;
            let wasDrawer = this.isDrawerSidebarMode();
            const handleViewportChange = () => {
                const isDrawer = this.isDrawerSidebarMode();
                if (isDrawer !== wasDrawer) {
                    wasDrawer = isDrawer;
                    this.syncSidebarViewportState(sb);
                } else if (isDrawer) {
                    document.body.classList.add('a360-drawer-mode');
                }
            };
            window.addEventListener('resize', handleViewportChange);
            window.addEventListener('orientationchange', () => {
                setTimeout(() => {
                    this.syncSidebarViewportState(sb);
                    if (this.isDrawerSidebarMode() && sb.classList.contains('open')) {
                        window.autoCloseSidebar();
                    }
                }, 120);
            });
            document.addEventListener('keydown', (ev) => {
                if (ev.key === 'Escape' && this.isDrawerSidebarMode() && sb.classList.contains('open')) {
                    window.autoCloseSidebar();
                }
            });
        }

        // Permitir que al pinchar el logo el menú se despliegue o contraiga
        const brand = document.querySelector('.gdhn-brand');
        if (brand && !brand._hasToggleListener) {
            brand._hasToggleListener = true;
            brand.style.cursor = 'pointer';
            brand.title = 'Mostrar / Ocultar Menú Lateral';
            brand.onclick = (e) => {
                if (e.target && e.target.closest && e.target.closest('.sidebar-close-btn')) return;
                e.stopPropagation();
                window.toggleSidebar(e);
            };
        }
    },
    applyPreferences() {
        const prefs = (typeof Store !== 'undefined' && Store.data?.configPreferencias) || {};
        const showTutor = prefs.mostrarTutorHeader !== false;
        const tutorNav = document.getElementById('navbar-tutor360-container');
        if (tutorNav) tutorNav.style.display = showTutor ? '' : 'none';
        const aiBtn = document.getElementById('ai-assistant-btn');
        if (aiBtn) aiBtn.style.display = showTutor ? '' : 'none';

        // Botón flotante radial deshabilitado globalmente para evitar obstrucciones en pantalla
        const fab = document.getElementById('fab-quick-nav');
        if (fab) fab.remove();
        const fabOverlay = document.getElementById('gdhn-fab-radial-overlay');
        if (fabOverlay) fabOverlay.remove();
        if (prefs.pildoraVolver === false) {
            const pill = document.getElementById('nav-back-pill');
            if (pill) pill.remove();
        }

        // Asegurar y sincronizar el botón de engranaje de Ajustes Generales en la esquina superior izquierda
        let gearBtn = document.getElementById('header-settings-btn');
        if (!gearBtn) {
            const toggleBtn = document.querySelector('.gdhn-header .sidebar-toggle-btn');
            if (toggleBtn) {
                if (window.innerWidth > 640) toggleBtn.style.setProperty('margin-right', '-6px', 'important');
                gearBtn = document.createElement('button');
                gearBtn.id = 'header-settings-btn';
                gearBtn.className = 'sidebar-toggle-btn';
                gearBtn.title = 'Ajustes Generales y Configuración';
                gearBtn.setAttribute('aria-label', 'Ajustes Generales');
                if (window.innerWidth > 640) gearBtn.style.setProperty('margin-right', '4px', 'important');
                gearBtn.onclick = () => Router.navigate('config');
                gearBtn.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block; flex-shrink:0; transition:transform 0.35s cubic-bezier(0.34,1.56,0.64,1);" onmouseover="this.style.transform='rotate(45deg)'; this.style.stroke='#059669';" onmouseout="this.style.transform='none'; this.style.stroke=(window.Router&&Router.current==='config')?'#059669':(window.innerWidth<=640?'#e2e8f0':'#1e293b');"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
                toggleBtn.insertAdjacentElement('afterend', gearBtn);
            }
        }
        if (gearBtn) {
            const isConfigActive = (typeof Router !== 'undefined' && Router.current === 'config');
            const isPhoneHdr = window.innerWidth <= 640;
            gearBtn.style.setProperty('background', isPhoneHdr ? (isConfigActive ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.08)') : (isConfigActive ? '#ecfdf5' : '#ffffff'), 'important');
            gearBtn.style.setProperty('border-color', isPhoneHdr ? (isConfigActive ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.14)') : (isConfigActive ? '#a7f3d0' : '#d9e2ec'), 'important');
            const svg = gearBtn.querySelector('svg');
            if (svg) svg.style.setProperty('stroke', isPhoneHdr ? (isConfigActive ? '#10b981' : '#e2e8f0') : (isConfigActive ? '#059669' : '#1e293b'), 'important');
        }
    },
    updateHeader() {
        this.updateTeacherProfile();
        this.applyPreferences();
        const c = Store.getActiveCourse();
        const btn = document.getElementById('active-course-btn');
        if (btn && c) {
            const safeAsig = String(c.asignatura || 'Curso').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const safeGrado = String(c.grado || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const safeSec = c.seccion ? ` "${String(c.seccion).replace(/</g, '&lt;').replace(/>/g, '&gt;')}"` : '';
            const safeCentro = c.centroEducativo ? String(c.centroEducativo).replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
            btn.innerHTML = `
                <span class="acb-text" style="display:flex; flex-direction:column; align-items:flex-start; justify-content:center; min-width:0; flex:1; line-height:1.12; text-align:left; overflow:hidden;">
                    <span class="acb-main" style="font-size:11.5px; font-weight:900; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; display:block;">${safeAsig} · ${safeGrado}${safeSec}</span>
                    ${safeCentro ? `<span class="acb-sub" style="font-size:9.5px; font-weight:700; color:#008ca8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; display:block; margin-top:1px;">${safeCentro}</span>` : ''}
                </span>
                <svg class="acb-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F39C12" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m6 9 6 6 6-6"/></svg>
            `;
            btn.title = `${c.asignatura} (${c.grado} ${c.seccion}º) - ${c.centroEducativo || 'Sin Centro'}`;
            btn.style.borderColor = '#008ca8';
            btn.style.background = '#eff6ff';
            btn.style.color = '#0f172a';
            btn.style.display = 'inline-flex';
            btn.style.alignItems = 'center';
            btn.style.justifyContent = 'space-between';
            btn.style.gap = '6px';
            btn.style.maxWidth = '260px';
            btn.style.overflow = 'hidden';
        } else if (btn) {
            btn.innerHTML = `<span style="font-size:11.5px; font-weight:800; color:#1e293b;">Seleccionar Curso</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F39C12" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m6 9 6 6 6-6"/></svg>`;
            btn.title = 'Seleccionar Curso Activo';
            btn.style.borderColor = '#cbd5e1';
            btn.style.background = '#f8fafc';
            btn.style.color = '#1e293b';
            btn.style.display = 'inline-flex';
            btn.style.alignItems = 'center';
            btn.style.gap = '6px';
            btn.style.maxWidth = 'none';
        }
    }
};

// Global functions for inline handlers
window.UI = UI;
window.closeModal = UI.closeModal;
window.openAssistant = function(mod, tab) {
    if (window.Views && window.Views.Assistant && typeof window.Views.Assistant.open === 'function') {
        window.Views.Assistant.open(mod, tab);
    } else if (typeof AppGreeting !== 'undefined' && typeof AppGreeting.showGreetingModal === 'function') {
        AppGreeting.showGreetingModal(true);
    }
};

window.autoCloseSidebar = () => {
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    const isDrawer = (window.UI && typeof UI.isDrawerSidebarMode === 'function')
        ? UI.isDrawerSidebarMode()
        : (window.innerWidth <= 1024);

    if (isDrawer) {
        document.body.classList.add('a360-drawer-mode');
        sb.classList.remove('open', 'collapsed', 'hover-expanded');
        const backdrop = document.getElementById('sidebar-backdrop');
        if (backdrop) backdrop.classList.remove('active');
    } else {
        // En escritorio (> 1024px con mouse), contraer menú lateral al elegir cualquier opción (si está habilitado en preferencias)
        if (typeof Store === 'undefined' || Store.data?.configPreferencias?.autoColapsarMenu !== false) {
            sb.classList.add('collapsed');
            localStorage.setItem('gdhn_sidebarState', 'collapsed');
        }
        sb.classList.remove('hover-expanded');
    }

    const toggleBtn = document.querySelector('.sidebar-toggle-btn');
    if (toggleBtn) {
        const expanded = isDrawer ? sb.classList.contains('open') : !sb.classList.contains('collapsed');
        toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }

    if (window.UI) {
        UI._sidebarManuallyExpandedInCuadro = false;
        UI._sidebarWasExpandedBeforeModal = false;
    }
};

window.toggleSidebar = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    sb.classList.remove('hover-expanded');
    const isDrawer = (window.UI && typeof UI.isDrawerSidebarMode === 'function')
        ? UI.isDrawerSidebarMode()
        : (window.innerWidth <= 1024);

    if (isDrawer) {
        document.body.classList.add('a360-drawer-mode');
        // Asegurar que en móvil/tablet (vertical u horizontal) siempre se abra como cajón completo y se cierre por completo
        sb.classList.remove('collapsed');
        sb.classList.toggle('open');
        let backdrop = document.getElementById('sidebar-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'sidebar-backdrop';
            backdrop.className = 'sidebar-backdrop';
            backdrop.onclick = () => window.autoCloseSidebar();
            document.body.appendChild(backdrop);
        }
        if (sb.classList.contains('open')) {
            backdrop.classList.add('active');
        } else {
            backdrop.classList.remove('active');
        }
    } else {
        const willBeCollapsed = !sb.classList.contains('collapsed');
        sb.classList.toggle('collapsed');

        localStorage.setItem('gdhn_sidebarState', willBeCollapsed ? 'collapsed' : 'open');
        if (window.UI) {
            UI._sidebarManuallyExpandedInCuadro = !willBeCollapsed;
            UI._sidebarWasExpandedBeforeModal = false;
        }
    }

    const toggleBtn = document.querySelector('.sidebar-toggle-btn');
    if (toggleBtn) {
        const expanded = isDrawer ? sb.classList.contains('open') : !sb.classList.contains('collapsed');
        toggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
};

// Cerrar menu al hacer clic fuera (en movil y en tablet vertical/horizontal) y ocultar menu flotante de navegación
document.addEventListener('click', (e) => {
    const sb = document.getElementById('sidebar');
    const toggle = document.querySelector('.sidebar-toggle-btn') || document.querySelector('.mobile-toggle');
    if (sb && !sb.contains(e.target) && (!toggle || !toggle.contains(e.target))) {
        const isDrawer = (window.UI && typeof UI.isDrawerSidebarMode === 'function')
            ? UI.isDrawerSidebarMode()
            : (window.innerWidth <= 1024);
        if (isDrawer) {
            if (sb.classList.contains('open')) {
                window.autoCloseSidebar();
            }
        } else {
            const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
            if (sb.classList.contains('hover-expanded')) {
                sb.classList.remove('hover-expanded');
            }
            if (isTouchDevice && !sb.classList.contains('collapsed')) {
                sb.classList.add('collapsed');
                localStorage.setItem('gdhn_sidebarState', 'collapsed');
                const toggleBtn = document.querySelector('.sidebar-toggle-btn');
                if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
            }
        }
    }
    const fabMenu = document.getElementById('fab-nav-menu');
    const fabTrigger = document.getElementById('fab-nav-trigger');
    if (fabMenu && fabMenu.classList.contains('show') && !fabMenu.contains(e.target) && (!fabTrigger || !fabTrigger.contains(e.target))) {
        fabMenu.classList.remove('show');
    }
});

window.openCourseSelector = (route = null) => Views.Cursos.showSelector(route || Router.current || 'panel');

// --- 4a. MATRICULA SECURITY & VALIDATION LAYER ---
const MatriculaSecurity = {
    normalizarNombre(nombre) {
        if (!nombre) return '';
        return nombre.trim()
            .replace(/\s+/g, ' ')
            .toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Remove accents/diacritics
    },

    isSameStudent(s1, s2) {
        if (!s1 || !s2) return false;
        
        // Priority identifiers
        const keys = ['codigo_estudiante', 'codigo_sace', 'dni', 'identidad'];
        for (const key of keys) {
            const val1 = (s1[key] || '').toString().replace(/[^0-9a-zA-Z]/g, '').trim();
            const val2 = (s2[key] || '').toString().replace(/[^0-9a-zA-Z]/g, '').trim();
            if (val1 && val2 && val1 === val2) {
                return true;
            }
        }
        
        // Fallback: compare normalized full name
        const n1 = this.normalizarNombre(s1.nombreCompleto);
        const n2 = this.normalizarNombre(s2.nombreCompleto);
        return n1 && n2 && n1 === n2;
    },

    // Check if student is already matriculated in any course of the same academic group
    getGroupEnrollment(student, courseId) {
        const course = Store.get('cursos').find(c => c.id === courseId);
        if (!course) return null;

        const parallelIds = [courseId, ...Logic.getParallelCourses(courseId)];
        const matriculas = Store.get('matriculas');
        const estudiantes = Store.get('estudiantes');

        for (const m of matriculas) {
            if (parallelIds.includes(m.cursoId)) {
                const ext = estudiantes.find(e => e.id === m.estudianteId);
                if (ext && this.isSameStudent(student, ext)) {
                    return { student: ext, enrollment: m };
                }
            }
        }
        return null;
    },

    // Global Interactive Duplicate Repair Engine
    repararDuplicadosMatricula(dryRun = false) {
        const estudiantes = Store.get('estudiantes');
        if (estudiantes.length === 0) return { totalReviewed: 0, groupsFound: 0, mergedCount: 0, details: [] };

        // Group students
        const groups = {};
        (estudiantes || []).forEach(s => {
            let groupKey = '';
            const keys = ['codigo_estudiante', 'codigo_sace', 'dni', 'identidad'];
            for (const key of keys) {
                const val = (s[key] || '').toString().replace(/[^0-9a-zA-Z]/g, '').trim().toLowerCase();
                if (val) {
                    groupKey = `id_${key}_${val}`;
                    break;
                }
            }
            if (!groupKey) {
                groupKey = `name_${this.normalizarNombre(s.nombreCompleto)}`;
            }

            if (!groups[groupKey]) groups[groupKey] = [];
            groups[groupKey].push(s);
        });

        let totalReviewed = estudiantes.length;
        let groupsFound = 0;
        let mergedCount = 0;
        const details = [];

        for (const key in groups) {
            const list = groups[key];
            if (list.length <= 1) continue;

            groupsFound++;
            
            let principal = list[0];
            let maxScore = -1;

            list.forEach(st => {
                let score = 0;
                if (st.identidad) score += 10;
                if (st.telefono) score += 5;
                if (st.domicilio) score += 5;
                if (st.datosPadre) score += 5;
                if (st.fechaNacimiento) score += 5;
                if (st.fotoDataUrl) score += 10;

                const nMats = Store.get('matriculas').filter(m => m.estudianteId === st.id).length;
                const nAsis = Store.get('asistencia').filter(a => a.estudianteId === st.id).length;
                const nCal = Store.get('calificaciones').filter(c => c.estudianteId === st.id).length;
                score += (nMats * 2) + nAsis + nCal;

                if (score > maxScore) {
                    maxScore = score;
                    principal = st;
                }
            });

            const duplicates = list.filter(st => st.id !== principal.id);
            const duplicateNames = duplicates.map(st => st.nombreCompleto).join(', ');

            details.push({
                principalName: principal.nombreCompleto,
                principalId: principal.id,
                duplicateCount: duplicates.length,
                duplicateNames: duplicateNames
            });

            if (!dryRun) {
                duplicates.forEach(secondary => {
                    mergedCount++;

                    // 1. Merge Matriculas: keep one per courseId.
                    const principalMats = Store.get('matriculas').filter(m => m.estudianteId === principal.id);
                    const secondaryMats = Store.get('matriculas').filter(m => m.estudianteId === secondary.id);

                    secondaryMats.forEach(secMat => {
                        const existsInPrincipal = principalMats.some(priMat => priMat.cursoId === secMat.cursoId);
                        if (!existsInPrincipal) {
                            Store.update('matriculas', secMat.id, { estudianteId: principal.id });
                        } else {
                            Store.delete('matriculas', secMat.id);
                        }
                    });

                    // 2. Merge Asistencias: keep one per courseId + fecha. If collision, keep active 'P' or 'T' over 'A' or 'F' (Falta).
                    const principalAsis = Store.get('asistencia').filter(a => a.estudianteId === principal.id);
                    const secondaryAsis = Store.get('asistencia').filter(a => a.estudianteId === secondary.id);

                    secondaryAsis.forEach(secAsis => {
                        const collision = principalAsis.find(priAsis => 
                            priAsis.cursoId === secAsis.cursoId && priAsis.fecha === secAsis.fecha
                        );
                        if (!collision) {
                            Store.update('asistencia', secAsis.id, { estudianteId: principal.id });
                        } else {
                            const priority = { 'P': 4, 'T': 3, 'J': 2, 'A': 1 };
                            const scoreSec = priority[secAsis.estado] || 0;
                            const scorePri = priority[collision.estado] || 0;

                            if (scoreSec > scorePri) {
                                Store.update('asistencia', collision.id, { 
                                    estado: secAsis.estado,
                                    tardanza: secAsis.tardanza
                                });
                            }
                            Store.delete('asistencia', secAsis.id);
                        }
                    });

                    // 3. Merge Calificaciones: keep one per cursoId + actividadId. Keep highest score in case of collision.
                    const principalCal = Store.get('calificaciones').filter(c => c.estudianteId === principal.id);
                    const secondaryCal = Store.get('calificaciones').filter(c => c.estudianteId === secondary.id);

                    secondaryCal.forEach(secCal => {
                        const collision = principalCal.find(priCal => 
                            priCal.cursoId === secCal.cursoId && priCal.actividadId === secCal.actividadId
                        );
                        if (!collision) {
                            Store.update('calificaciones', secCal.id, { estudianteId: principal.id });
                        } else {
                            const pScore = Number(collision.puntajeObtenido || 0);
                            const sScore = Number(secCal.puntajeObtenido || 0);
                            if (sScore > pScore) {
                                Store.update('calificaciones', collision.id, {
                                    puntajeObtenido: secCal.puntajeObtenido,
                                    porcentajeObtenido: secCal.porcentajeObtenido
                                });
                            }
                            Store.delete('calificaciones', secCal.id);
                        }
                    });

                    // 4. Merge other relational collections
                    const collectionsToUpdate = ['bitacora', 'sartAlertas', 'sart', 'notasRapidas'];
                    collectionsToUpdate.forEach(coll => {
                        const items = Store.get(coll);
                        if (Array.isArray(items)) {
                            items.forEach(item => {
                                if (item.estudianteId === secondary.id) {
                                    Store.update(coll, item.id, { estudianteId: principal.id });
                                }
                            });
                        }
                    });

                    // 5. Delete duplicate student record
                    Store.delete('estudiantes', secondary.id);
                });
            } else {
                mergedCount += duplicates.length;
            }
        }

        if (!dryRun && mergedCount > 0) {
            Store.save();
        }

        return { totalReviewed, groupsFound, mergedCount, details };
    }
};

// --- 4. LOGIC ENGINE ---
const Logic = {
    isConfigValid() {
        if (!Store.data.configAcademica) return false;
        const total = Store.data.configAcademica.dimensions.reduce((s, d) => s + Number(d.porcentaje), 0);
        return total === 100;
    },
    fixConfig(nivel = null) {
        const lvl = nivel || Store.data.configAcademica?.nivelEducativo || 'basica_3_ciclo';
        const norm = (window.NormativasSACE && window.NormativasSACE[lvl]) || (window.NormativasSACE && window.NormativasSACE['basica_3_ciclo']);
        if (norm && norm.dimensions) {
            Store.data.configAcademica.dimensions = JSON.parse(JSON.stringify(norm.dimensions));
            Store.data.configAcademica.nivelEducativo = lvl;
        } else {
            Store.data.configAcademica.dimensions = JSON.parse(JSON.stringify(CONFIG.dimensions));
        }
        Store.save();
        UI.toast('Configuración restaurada a valores estándar oficiales (' + (norm?.nombre || 'SACE') + ')', 'success');
        Router.navigate('config');
    },
    calculateGrade(studentId, courseId) {
        // Calculate final grade based on dimensions
        const acts = (Store.data.actividades || []).filter(a => a.cursoId === courseId);
        const scores = (Store.data.calificaciones || []).filter(c => c.estudianteId === studentId && c.cursoId === courseId);

        let finalScore = 0;

        const dims = Store.data.configAcademica?.dimensions || CONFIG.dimensions;
        dims.forEach(dim => {
            const dimActs = acts.filter(a => a.dimensionKey === dim.key);
            if (dimActs.length === 0) return;

            // Simple average of percentages or Sum of points?
            // User said: "Subtotal por dimensión (promedio o suma ponderada según porcentaje)".
            // Strategy: Sum points obtained in dimension / Sum max points in dimension * Dimension Percentage

            let totalObtained = 0;
            let totalMax = 0;

            dimActs.forEach(act => {
                const score = scores.find(s => s.actividadId === act.id);
                totalMax += Number(act.puntajeMax);
                if (score) totalObtained += Number(score.puntajeObtenido);
            });

            if (totalMax > 0) {
                const dimScore = (totalObtained / totalMax) * dim.porcentaje;
                finalScore += dimScore;
            }
        });

        return Math.round(finalScore);
    },
    getPerformance(score) {
        if (score >= 91) return { label: 'Excelente', color: 'success' };
        if (score >= 81) return { label: 'Avanzado', color: 'primary' };
        if (score >= 70) return { label: 'Básico', color: 'warning' };
        return { label: 'Inicial', color: 'danger' };
    },
    getParallelCourses(courseId) {
        const source = Store.get('cursos').find(c => c.id === courseId);
        if (!source) return [];

        const normalize = s => (s || '').trim().toLowerCase();
        const sourceCentro = normalize(source.centroEducativo || source.institucion || source.colegio || source.escuela || source.centro);
        const sourceJornada = normalize(source.jornada || source.jornadaP);

        return Store.get('cursos').filter(c => {
            if (c.id === courseId) return false;
            // Mismo grado
            if (normalize(c.grado) !== normalize(source.grado)) return false;
            // Misma sección
            if (normalize(c.seccion) !== normalize(source.seccion)) return false;
            
            // Comparar jornada si existe
            const cJornada = normalize(c.jornada || c.jornadaP);
            if (sourceJornada && cJornada && cJornada !== sourceJornada) return false;

            // Comparar centro educativo si existe
            const cCentro = normalize(c.centroEducativo || c.institucion || c.colegio || c.escuela || c.centro);
            if (sourceCentro && cCentro && cCentro !== sourceCentro) return false;

            // Mismo año lectivo si existe
            if (source.anio && c.anio && String(source.anio) !== String(c.anio)) return false;

            return true;
        }).map(c => c.id);
    },
    syncAttendance(studentId, date, newState, sourceCourseId, tardanzaData = null, skipSave = false) {
        if (typeof Views !== 'undefined' && Views.Cuadro1 && typeof Views.Cuadro1.invalidateCache === 'function') Views.Cuadro1.invalidateCache();
        if (typeof Store !== 'undefined' && Store.data?.configPreferencias?.sincronizarCursosParalelos === false) return;
        const parallelIds = this.getParallelCourses(sourceCourseId);
        parallelIds.forEach(targetCourseId => {
            const collection = Store.get('asistencia');
            const existing = collection.find(a => a.cursoId === targetCourseId && a.fecha === date && a.estudianteId === studentId);
            
            if (existing) {
                if (!newState) {
                    Store.delete('asistencia', existing.id, skipSave);
                } else {
                    existing.estado = newState;
                    if (newState === 'T' && tardanzaData) existing.tardanza = tardanzaData;
                    else delete existing.tardanza;
                    if (!skipSave) Store.save();
                }
            } else if (newState) {
                // Sincronizar si el alumno está matriculado en el curso paralelo o está en la lista del curso
                const isEnrolled = Store.get('matriculas').some(m => m.cursoId === targetCourseId && m.estudianteId === studentId) ||
                                   Store.getStudentsByCourse(targetCourseId).some(s => s.id === studentId);
                if (isEnrolled) {
                    Store.add('asistencia', {
                        cursoId: targetCourseId,
                        estudianteId: studentId,
                        fecha: date,
                        estado: newState,
                        tardanza: tardanzaData
                    }, skipSave);
                }
            }
        });
    },
    syncEnrollment(studentId, sourceCourseId, action = 'enroll') {
        const parallelIds = this.getParallelCourses(sourceCourseId);
        parallelIds.forEach(targetCourseId => {
            const collection = Store.get('matriculas');
            const existing = collection.find(m => m.cursoId === targetCourseId && m.estudianteId === studentId);
            
            if (action === 'enroll' && !existing) {
                Store.add('matriculas', { cursoId: targetCourseId, estudianteId: studentId });
            } else if (action === 'unenroll' && existing) {
                Store.delete('matriculas', existing.id);
            }
        });
    },
    calculateAge(birthDate) {
        if (!birthDate) return null;
        let birth = null;
        if (typeof birthDate === 'number') {
            birth = new Date(Math.round((birthDate - 25569) * 86400 * 1000));
        } else if (typeof birthDate === 'string') {
            const s = birthDate.trim();
            const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
            if (ymd) {
                birth = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
            } else {
                const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
                if (dmy) {
                    birth = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
                } else {
                    birth = new Date(s);
                }
            }
        } else {
            birth = new Date(birthDate);
        }
        if (!birth || isNaN(birth.getTime())) return null;
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return (age >= 0 && age < 120) ? age : null;
    },
    calcAge(birthDate) {
        return this.calculateAge(birthDate);
    },
    formatDate(iso) {
        if (typeof Utils !== 'undefined' && Utils.formatDate) {
            return Utils.formatDate(iso);
        }
        return iso || '';
    },
    getEnrollmentSummary(courseId) {
        const students = Store.getStudentsByCourse(courseId);
        const manual = (Store.data.resumenMatriculaManual && Store.data.resumenMatriculaManual[courseId]) || {};
        const summary = {};
        
        if (!Store.data.configEdades) Store.data.configEdades = { min: 6, max: 16 };
        const minAge = parseInt(Store.data.configEdades.min) || 6;
        const maxAge = parseInt(Store.data.configEdades.max) || 16;
        
        const ages = [];
        for (let i = minAge; i <= maxAge; i++) {
            ages.push(i === maxAge ? i + '+' : i);
        }
        
        ages.forEach(ageKey => {
            summary[ageKey] = { F: 0, M: 0, T: 0 };
            
            if (manual[ageKey]) {
                summary[ageKey].F = manual[ageKey].F !== undefined ? Number(manual[ageKey].F) : 0;
                summary[ageKey].M = manual[ageKey].M !== undefined ? Number(manual[ageKey].M) : 0;
            } else {
                students.forEach(s => {
                    if (s.estadoMatricula === 'Desertor' || s.estadoMatricula === 'Traslado') return;
                    let sAge = this.calculateAge(s.fechaNacimiento);
                    if (sAge === null) return;
                    
                    const gender = s.genero === 'F' ? 'F' : 'M';
                    
                    if (ageKey === String(maxAge) + '+') {
                        if (sAge >= maxAge) summary[ageKey][gender]++;
                    } else if (sAge === Number(ageKey)) {
                        summary[ageKey][gender]++;
                    } else if (ageKey === minAge && sAge < minAge) {
                        summary[ageKey][gender]++;
                    }
                });
            }
            summary[ageKey].T = summary[ageKey].F + summary[ageKey].M;
        });
        
        return summary;
    }
};

// --- 4.5. TEACHER INTELLIGENCE LAYER ---
const Aula360Intelligence = {
    analyzeCourse(courseId) {
        if (!courseId) return null;
        
        const suggestions = [];
        const priorities = [];
        let score = 100;
        
        const students = Store.getStudentsByCourse(courseId);
        
        if (students.length === 0) {
            suggestions.push({ type: 'warning', text: 'No hay estudiantes matriculados en este curso.', icon: 'users' });
            priorities.push('Matricular estudiantes');
            return { suggestions, priorities, healthScore: 0 };
        }

        // 1. Asistencia
        const records = Store.get('asistencia') || [];
        const courseRecords = records.filter(a => a.cursoId === courseId);
        const dateObj = new Date();
        const todayStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
        
        const todayRecords = courseRecords.filter(r => r.fecha === todayStr);
        if (todayRecords.length === 0) {
            suggestions.push({ type: 'info', text: 'No has tomado la asistencia de hoy.', icon: 'clipboard-list' });
            priorities.push('Registrar asistencia del día');
            score -= 10;
        } else {
            const absentToday = todayRecords.filter(r => r.estado === 'A').length;
            if (absentToday > 2) {
                suggestions.push({ type: 'warning', text: `Tienes ${absentToday} alumnos con inasistencia registrada hoy.`, icon: 'user-minus' });
                score -= (absentToday * 2);
            }
        }
        
        // 2. Evaluación
        const evals = Store.get('evaluaciones') || [];
        const courseEvals = evals.filter(e => e.cursoId === courseId);
        if (courseEvals.length === 0) {
            suggestions.push({ type: 'info', text: 'Aún no has configurado evaluaciones para este bloque.', icon: 'clipboard-check' });
            if (priorities.length < 2) priorities.push('Crear perfil de evaluación');
        }
        
        // 3. SART Alertas
        const sart = Store.get('sart') || [];
        const activeAlerts = sart.filter(s => s.cursoId === courseId && s.estado !== 'Resuelta');
        if (activeAlerts.length > 0) {
            suggestions.push({ type: 'alert', text: `Existen ${activeAlerts.length} alertas preventivas (SART) abiertas.`, icon: 'triangle-alert' });
            priorities.unshift('Revisar módulo SART');
            score -= (activeAlerts.length * 5);
        }
        
        return {
            suggestions: suggestions.slice(0, 3) || [],
            priorities: priorities.slice(0, 2) || [],
            healthScore: Math.max(0, score)
        };
    },
    
    renderBanner(courseId) {
        const intel = this.analyzeCourse(courseId);
        if (!intel || intel.suggestions.length === 0) return '';
        
        return `
            <div style="margin-bottom: 24px; padding: 12px 16px; border-radius: var(--radius-sm); border-left: 3px solid var(--primary); background: linear-gradient(to right, rgba(16, 185, 129, 0.04), transparent); border-top: 1px solid var(--border-soft); border-right: 1px solid var(--border-soft); border-bottom: 1px solid var(--border-soft); display: flex; align-items: start; gap: 12px;">
                <div style="color: var(--primary); flex-shrink: 0; padding-top: 2px;">
                    <i data-lucide="compass" style="width: 18px; height: 18px;"></i>
                </div>
                <div style="flex: 1; display:flex; flex-direction:column; gap:4px; min-width:0;">
                    <div style="font-size: 13px; font-weight: 700; color: var(--text-main);">Recomendaciones Automáticas</div>
                    <div style="display: flex; flex-direction: column; gap: 4px;">
                        ${intel.suggestions.map(s => {
                            let color = '#6B7280';
                            if (s.type === 'alert') color = '#EF4444';
                            if (s.type === 'warning') color = '#F59E0B';
                            if (s.type === 'info') color = '#3B82F6';
                            return `
                                <div style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-soft);">
                                    <i data-lucide="${s.icon || 'arrow-right'}" style="width: 12px; height: 12px; color: ${color};"></i>
                                    <span>${s.text}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
                ${intel.priorities.length > 0 ? `
                <div style="padding-left: 12px; border-left: 1px solid var(--border-soft); min-width: 130px; flex-shrink:0;">
                    <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: 800; margin-bottom: 4px;">Prioridad</div>
                    <div style="display: flex; flex-direction: column; gap: 2px; font-size: 11px; color: var(--text-main); font-weight: 600;">
                        ${intel.priorities.map(p => `<div><i data-lucide="chevron-right" style="width:10px; height:10px; color:var(--text-muted)"></i> ${p}</div>`).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    },

    // ─── CALENDARIO Y SELECTOR DE FECHAS MODERNO AULA 360 ──────────────────
    formatDateEs(dateStr) {
        if (!dateStr) return 'Seleccionar fecha...';
        const d = new Date(dateStr.length === 10 ? dateStr + 'T12:00:00' : dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const dNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const mNames = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        return `${dNames[d.getDay()]}, ${d.getDate()} de ${mNames[d.getMonth()]} de ${d.getFullYear()}`;
    },

    openDatePicker(targetInput, options = {}) {
        if (typeof targetInput === 'string') {
            targetInput = document.getElementById(targetInput);
        }
        if (!targetInput) return;

        // Eliminar selector previo si estuviera abierto
        const existing = document.getElementById('a360-datepicker-overlay');
        if (existing) existing.remove();

        const initialVal = targetInput.value || options.value || new Date().toISOString().split('T')[0];
        let selectedDate = new Date(initialVal.length === 10 ? initialVal + 'T12:00:00' : initialVal);
        if (isNaN(selectedDate.getTime())) selectedDate = new Date();

        let viewYear = selectedDate.getFullYear();
        let viewMonth = selectedDate.getMonth(); // 0 a 11

        const monthsEs = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const daysEsShort = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];

        const overlay = document.createElement('div');
        overlay.id = 'a360-datepicker-overlay';
        overlay.className = 'a360-dp-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(15, 23, 42, 0.55);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 999999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 16px;
            opacity: 0;
            transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        `;

        const self = this;

        function renderCalendar() {
            const today = new Date();
            const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
            const selectedStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`;

            const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0 es Domingo
            const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
            const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

            let daysHtml = '';

            // Días de relleno del mes anterior
            for (let i = firstDayOfMonth - 1; i >= 0; i--) {
                const dayNum = daysInPrevMonth - i;
                const pMonth = viewMonth === 0 ? 11 : viewMonth - 1;
                const pYear = viewMonth === 0 ? viewYear - 1 : viewYear;
                const dateStr = `${pYear}-${String(pMonth+1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
                daysHtml += `
                    <button type="button" class="a360-dp-day out-month" data-date="${dateStr}" style="height: 38px; border: none; background: transparent; color: #94a3b8; font-size: 13px; font-weight: 500; border-radius: 10px; cursor: pointer; transition: 0.15s; display: flex; align-items: center; justify-content: center;">
                        ${dayNum}
                    </button>
                `;
            }

            // Días del mes actual
            for (let d = 1; d <= daysInMonth; d++) {
                const dateStr = `${viewYear}-${String(viewMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedStr;
                const dayOfWeek = (firstDayOfMonth + d - 1) % 7;
                const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

                let bgStyle = 'background: transparent;';
                let textStyle = `color: ${isWeekend ? '#e11d48' : '#1e293b'}; font-weight: 600;`;
                let shadowStyle = '';
                let borderStyle = 'border: 1.5px solid transparent;';

                if (isSelected) {
                    bgStyle = 'background: linear-gradient(135deg, #10B981 0%, #34D399 100%);';
                    textStyle = 'color: #ffffff; font-weight: 800;';
                    shadowStyle = 'box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35); transform: scale(1.05);';
                } else if (isToday) {
                    borderStyle = 'border: 1.5px solid #10B981;';
                    bgStyle = 'background: rgba(16, 185, 129, 0.08);';
                    textStyle = 'color: #10B981; font-weight: 800;';
                }

                daysHtml += `
                    <button type="button" class="a360-dp-day current-month ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}" data-date="${dateStr}" style="height: 38px; ${borderStyle} ${bgStyle} ${textStyle} font-size: 13px; border-radius: 10px; cursor: pointer; transition: all 0.15s ease; display: flex; flex-direction: column; align-items: center; justify-content: center; ${shadowStyle}">
                        <span>${d}</span>
                        ${isToday && !isSelected ? '<span style="width: 4px; height: 4px; background: #10B981; border-radius: 50%; margin-top: -2px;"></span>' : ''}
                    </button>
                `;
            }

            // Días de relleno del mes siguiente (completar cuadrícula de 35 o 42 celdas)
            const totalRendered = firstDayOfMonth + daysInMonth;
            const nextMonthDays = totalRendered <= 35 ? (35 - totalRendered) : (42 - totalRendered);
            for (let d = 1; d <= nextMonthDays; d++) {
                const nMonth = viewMonth === 11 ? 0 : viewMonth + 1;
                const nYear = viewMonth === 11 ? viewYear + 1 : viewYear;
                const dateStr = `${nYear}-${String(nMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                daysHtml += `
                    <button type="button" class="a360-dp-day out-month" data-date="${dateStr}" style="height: 38px; border: none; background: transparent; color: #94a3b8; font-size: 13px; font-weight: 500; border-radius: 10px; cursor: pointer; transition: 0.15s; display: flex; align-items: center; justify-content: center;">
                        ${d}
                    </button>
                `;
            }

            const yearsRange = [];
            const curY = new Date().getFullYear();
            for (let y = curY - 3; y <= curY + 3; y++) yearsRange.push(y);

            overlay.innerHTML = `
                <div class="a360-dp-card" style="background: #ffffff; width: 100%; max-width: 360px; border-radius: 20px; box-shadow: 0 20px 45px -10px rgba(15, 23, 42, 0.25), 0 0 0 1px rgba(15, 23, 42, 0.08); overflow: hidden; display: flex; flex-direction: column; transform: translateY(0); transition: transform 0.2s ease;">
                    
                    <!-- HEADER CON GRADIENTE ELEGANTE -->
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 18px 20px; color: #ffffff; display: flex; flex-direction: column; gap: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #34D399; display: flex; align-items: center; gap: 6px;">
                                <i data-lucide="calendar" style="width: 14px; height: 14px;"></i> Calendario Aula 360
                            </span>
                            <button type="button" id="a360-dp-btn-close" class="modal-close" title="Cerrar" aria-label="Cerrar">✕</button>
                        </div>
                        <div style="font-size: 17px; font-weight: 800; color: #f8fafc; line-height: 1.2;">
                            ${self.formatDateEs(selectedStr)}
                        </div>
                    </div>

                    <!-- SELECTOR DE MES Y AÑO -->
                    <div style="padding: 12px 18px 8px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9;">
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <select id="a360-dp-sel-month" style="font-size: 13.5px; font-weight: 800; color: #0f172a; border: 1px solid #e2e8f0; background: #f8fafc; padding: 6px 10px; border-radius: 8px; cursor: pointer; outline: none;">
                                ${monthsEs.map((m, idx) => `<option value="${idx}" ${idx === viewMonth ? 'selected' : ''}>${m}</option>`).join('')}
                            </select>
                            <select id="a360-dp-sel-year" style="font-size: 13.5px; font-weight: 800; color: #0f172a; border: 1px solid #e2e8f0; background: #f8fafc; padding: 6px 10px; border-radius: 8px; cursor: pointer; outline: none;">
                                ${yearsRange.map(y => `<option value="${y}" ${y === viewYear ? 'selected' : ''}>${y}</option>`).join('')}
                            </select>
                        </div>
                        <div style="display: flex; gap: 4px;">
                            <button type="button" id="a360-dp-prev-month" title="Mes Anterior" style="background: #f8fafc; border: 1px solid #e2e8f0; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #334155; transition: 0.15s;">
                                <i data-lucide="chevron-left" style="width: 16px; height: 16px;"></i>
                            </button>
                            <button type="button" id="a360-dp-next-month" title="Mes Siguiente" style="background: #f8fafc; border: 1px solid #e2e8f0; width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #334155; transition: 0.15s;">
                                <i data-lucide="chevron-right" style="width: 16px; height: 16px;"></i>
                            </button>
                        </div>
                    </div>

                    <!-- BOTONES DE ACCIÓN RÁPIDA (PRESETS) -->
                    <div style="padding: 8px 18px 4px; display: flex; gap: 6px; overflow-x: auto; -webkit-overflow-scrolling: touch;">
                        <button type="button" class="a360-dp-preset" data-offset="0" style="white-space: nowrap; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; background: rgba(16, 185, 129, 0.12); color: #047857; border: 1px solid rgba(16, 185, 129, 0.3); cursor: pointer;">
                            Hoy
                        </button>
                        <button type="button" class="a360-dp-preset" data-offset="1" style="white-space: nowrap; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; background: #f8fafc; color: #334155; border: 1px solid #e2e8f0; cursor: pointer;">
                            Mañana
                        </button>
                        <button type="button" class="a360-dp-preset" data-offset="7" style="white-space: nowrap; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; background: #f8fafc; color: #334155; border: 1px solid #e2e8f0; cursor: pointer;">
                            +7 Días
                        </button>
                        <button type="button" class="a360-dp-preset" data-offset="-1" style="white-space: nowrap; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; background: #f8fafc; color: #334155; border: 1px solid #e2e8f0; cursor: pointer;">
                            Ayer
                        </button>
                    </div>

                    <!-- MATRIZ DE DÍAS -->
                    <div style="padding: 10px 18px 14px;">
                        <!-- Cabecera de días de la semana -->
                        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 6px; text-align: center;">
                            ${daysEsShort.map((d, i) => `
                                <div style="font-size: 11px; font-weight: 800; color: ${i === 0 || i === 6 ? '#e11d48' : '#64748b'}; text-transform: uppercase;">
                                    ${d}
                                </div>
                            `).join('')}
                        </div>

                        <!-- Cuadrícula de números -->
                        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px;">
                            ${daysHtml}
                        </div>
                    </div>

                    <!-- FOOTER -->
                    <div style="padding: 12px 18px 16px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;">
                        <button type="button" id="a360-dp-btn-clear" style="font-size: 12px; font-weight: 700; color: #64748b; background: transparent; border: none; cursor: pointer; padding: 6px 10px; border-radius: 8px;">
                            Borrar
                        </button>
                        <div style="display: flex; gap: 8px;">
                            <button type="button" id="a360-dp-btn-cancel" style="font-size: 12px; font-weight: 700; color: #334155; background: #ffffff; border: 1px solid #cbd5e1; padding: 6px 14px; border-radius: 8px; cursor: pointer;">
                                Cancelar
                            </button>
                            <button type="button" id="a360-dp-btn-confirm" style="font-size: 12px; font-weight: 800; color: #ffffff; background: linear-gradient(135deg, #10B981 0%, #34D399 100%); border: none; padding: 6px 18px; border-radius: 8px; cursor: pointer; box-shadow: 0 2px 8px rgba(16, 185, 129, 0.3);">
                                Aplicar
                            </button>
                        </div>
                    </div>
                </div>
            `;

            if (window.lucide) window.lucide.createIcons();

            // Eventos
            overlay.querySelector('#a360-dp-btn-close').onclick = () => closePicker();
            overlay.querySelector('#a360-dp-btn-cancel').onclick = () => closePicker();
            
            overlay.querySelector('#a360-dp-prev-month').onclick = () => {
                if (viewMonth === 0) { viewMonth = 11; viewYear--; }
                else { viewMonth--; }
                renderCalendar();
            };

            overlay.querySelector('#a360-dp-next-month').onclick = () => {
                if (viewMonth === 11) { viewMonth = 0; viewYear++; }
                else { viewMonth++; }
                renderCalendar();
            };

            overlay.querySelector('#a360-dp-sel-month').onchange = (e) => {
                viewMonth = parseInt(e.target.value);
                renderCalendar();
            };

            overlay.querySelector('#a360-dp-sel-year').onchange = (e) => {
                viewYear = parseInt(e.target.value);
                renderCalendar();
            };

            // Presets
            overlay.querySelectorAll('.a360-dp-preset').forEach(btn => {
                btn.onclick = () => {
                    const offset = parseInt(btn.getAttribute('data-offset') || '0');
                    const t = new Date();
                    t.setDate(t.getDate() + offset);
                    selectedDate = t;
                    viewYear = t.getFullYear();
                    viewMonth = t.getMonth();
                    renderCalendar();
                };
            });

            // Clicks en días
            overlay.querySelectorAll('.a360-dp-day').forEach(btn => {
                btn.onclick = () => {
                    const dStr = btn.getAttribute('data-date');
                    if (dStr) {
                        selectedDate = new Date(dStr + 'T12:00:00');
                        viewYear = selectedDate.getFullYear();
                        viewMonth = selectedDate.getMonth();
                        renderCalendar();
                    }
                };
                btn.ondblclick = () => {
                    const dStr = btn.getAttribute('data-date');
                    if (dStr) {
                        confirmSelection(dStr);
                    }
                };
            });

            // Limpiar fecha
            overlay.querySelector('#a360-dp-btn-clear').onclick = () => {
                targetInput.value = '';
                targetInput.dispatchEvent(new Event('change'));
                targetInput.dispatchEvent(new Event('input'));
                const lbl = document.getElementById('lbl-fecha-act') || document.querySelector(`[data-dp-label="${targetInput.id}"]`);
                if (lbl) lbl.textContent = 'Seleccionar fecha...';
                if (options.onSelect) options.onSelect('');
                closePicker();
            };

            // Confirmar selección
            overlay.querySelector('#a360-dp-btn-confirm').onclick = () => {
                const finalStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`;
                confirmSelection(finalStr);
            };
        }

        function confirmSelection(dStr) {
            targetInput.value = dStr;
            targetInput.dispatchEvent(new Event('change'));
            targetInput.dispatchEvent(new Event('input'));
            
            const lbl = document.getElementById('lbl-fecha-act') || document.querySelector(`[data-dp-label="${targetInput.id}"]`);
            if (lbl) {
                lbl.textContent = self.formatDateEs(dStr);
            }
            if (options.onSelect) options.onSelect(dStr);
            closePicker();
        }

        function closePicker() {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 200);
        }

        overlay.onclick = (e) => {
            if (e.target === overlay) closePicker();
        };

        document.body.appendChild(overlay);
        renderCalendar();
        setTimeout(() => { overlay.style.opacity = '1'; }, 10);
    }
};

// Exponer el selector de fechas en UI (el modal de actividades usa UI.formatDateEs / UI.openDatePicker)
UI.formatDateEs = Aula360Intelligence.formatDateEs;
UI.openDatePicker = Aula360Intelligence.openDatePicker;

// Desactivar autocompletado e historial emergente del navegador en todos los formularios e inputs del sistema
document.addEventListener('focusin', function(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'FORM')) {
        e.target.setAttribute('autocomplete', 'off');
        e.target.setAttribute('autocorrect', 'off');
        e.target.setAttribute('autocapitalize', 'off');
        e.target.setAttribute('spellcheck', 'false');
    }
}, true);

// ============================================================
// COPILOTO 360: ANIMACIÓN DE OJOS (REPOSO Y SEGUIMIENTO) + GIRO 180°
// ============================================================
(function() {
    function initCopilotAvatar() {
        var idleCheckTimer = null;

        function updateEyesGaze(clientX, clientY) {
            var triggers = document.querySelectorAll('.copilot-avatar-trigger');
            if (!triggers.length) return;

            triggers.forEach(function(trigger) {
                var container = trigger.querySelector('.copilot-eyes-container');
                if (!container) return;

                var rect = trigger.getBoundingClientRect();
                if (rect.width === 0 || rect.height === 0) return;

                var centerX = rect.left + rect.width / 2;
                var centerY = rect.top + rect.height / 2;

                var dx = clientX - centerX;
                var dy = clientY - centerY;
                var dist = Math.hypot(dx, dy) || 1;

                // Rango de movimiento sutil y natural dentro del visor (máximo ~3.2px)
                var maxDistance = Math.max(window.innerWidth || 800, window.innerHeight || 600) * 0.65;
                var factor = Math.min(dist / maxDistance, 1);
                var maxOffset = rect.width > 50 ? 5.2 : 3.2;

                var eyeX = (dx / dist) * maxOffset * factor;
                var eyeY = (dy / dist) * (maxOffset * 0.72) * factor;

                container.classList.remove('is-idle-gaze');
                container.style.transform = 'translate(' + eyeX.toFixed(2) + 'px, ' + eyeY.toFixed(2) + 'px)';
            });
        }

        // Seguimiento suave del mouse por toda la pantalla (solo cuando la pantalla está activa)
        window.addEventListener('mousemove', function(e) {
            if (document.hidden) return;
            updateEyesGaze(e.clientX, e.clientY);

            clearTimeout(idleCheckTimer);
            idleCheckTimer = setTimeout(function() {
                if (document.hidden) return;
                // Activa la animación autónoma en reposo tras 2 segundos sin mover el cursor
                document.querySelectorAll('.copilot-eyes-container').forEach(function(c) {
                    c.classList.add('is-idle-gaze');
                    c.style.transform = '';
                });
            }, 2000);
        }, { passive: true });

        // Pausar todas las animaciones CSS e hilos visuales cuando la pantalla de la tablet se apaga o pasa a segundo plano
        if (!document.getElementById('a360-battery-saver-style')) {
            var bsStyle = document.createElement('style');
            bsStyle.id = 'a360-battery-saver-style';
            bsStyle.textContent = 'body.a360-bg-sleep *, body.a360-bg-sleep *::before, body.a360-bg-sleep *::after { animation-play-state: paused !important; transition: none !important; }';
            document.head.appendChild(bsStyle);
        }
        document.addEventListener('visibilitychange', function() {
            if (document.body) {
                document.body.classList.toggle('a360-bg-sleep', document.hidden);
            }
            if (document.hidden && idleCheckTimer) {
                clearTimeout(idleCheckTimer);
                idleCheckTimer = null;
            }
        });

        // Activar animación en reposo al inicio
        document.querySelectorAll('.copilot-eyes-container').forEach(function(c) {
            c.classList.add('is-idle-gaze');
        });

        // Soporte Touch en dispositivos móviles y tablets: Giro 180° horizontal
        document.addEventListener('touchstart', function(e) {
            var trigger = e.target.closest && e.target.closest('.copilot-avatar-trigger');
            if (trigger) {
                trigger.classList.add('is-flipped');
            }
        }, { passive: true });

        document.addEventListener('touchend', function(e) {
            var trigger = e.target.closest && e.target.closest('.copilot-avatar-trigger');
            if (trigger) {
                setTimeout(function() {
                    trigger.classList.remove('is-flipped');
                }, 750);
            }
        }, { passive: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCopilotAvatar);
    } else {
        initCopilotAvatar();
    }
})();

// Controles universales de Lupa (+) (-) y Gestos Táctiles (Pinch-to-Zoom + Pan 2D) para vistas de Reportes
UI._reportZoomMap = UI._reportZoomMap || {};
UI._reportDefaultZoomMap = UI._reportDefaultZoomMap || {};
UI._reportLabelMap = UI._reportLabelMap || {};

UI.renderReportZoomControls = function(targetId, labelId, initialZoom) {
    if (initialZoom) UI._reportDefaultZoomMap[targetId] = initialZoom;
    if (labelId) UI._reportLabelMap[targetId] = labelId;
    var z = (UI._reportZoomMap && UI._reportZoomMap[targetId]) || initialZoom || 100;
    setTimeout(function() {
        if (typeof UI.attachReportTouchZoom === 'function') {
            UI.attachReportTouchZoom(targetId, labelId, initialZoom);
        }
    }, 60);
    return '<div class="report-zoom-controls no-print" style="display:inline-flex; align-items:center; gap:2px; background:#ffffff; border:1px solid #cbd5e1; border-radius:8px; padding:2px 4px; height:28px; box-sizing:border-box; flex-shrink:0;">' +
        '<i data-lucide="search" style="width:12px; height:12px; color:#059669; margin:0 2px;"></i>' +
        '<button type="button" onclick="UI.adjustReportZoom(\'' + targetId + '\', \'' + labelId + '\', -10)" title="Alejar vista (-)" style="width:21px; height:21px; border:1px solid #e2e8f0; background:#f8fafc; border-radius:5px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; color:#334155; font-weight:900; font-size:13px; line-height:1; padding:0; transition:all 0.15s;" onmouseover="this.style.background=\'#ecfdf5\'; this.style.color=\'#047857\'; this.style.borderColor=\'#a7f3d0\';" onmouseout="this.style.background=\'#f8fafc\'; this.style.color=\'#334155\'; this.style.borderColor=\'#e2e8f0\';">&minus;</button>' +
        '<button type="button" id="' + labelId + '" onclick="UI.adjustReportZoom(\'' + targetId + '\', \'' + labelId + '\', 0)" title="Toque para alternar ajuste de pantalla / 100%" style="min-width:36px; height:21px; border:none; background:transparent; cursor:pointer; font-size:11px; font-weight:800; color:#0f172a; padding:0 2px; text-align:center;">' + z + '%</button>' +
        '<button type="button" onclick="UI.adjustReportZoom(\'' + targetId + '\', \'' + labelId + '\', 10)" title="Acercar vista (+)" style="width:21px; height:21px; border:1px solid #e2e8f0; background:#f8fafc; border-radius:5px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; color:#334155; font-weight:900; font-size:13px; line-height:1; padding:0; transition:all 0.15s;" onmouseover="this.style.background=\'#ecfdf5\'; this.style.color=\'#047857\'; this.style.borderColor=\'#a7f3d0\';" onmouseout="this.style.background=\'#f8fafc\'; this.style.color=\'#334155\'; this.style.borderColor=\'#e2e8f0\';">+</button>' +
    '</div>';
};

UI.setReportZoom = function(targetId, labelId, exactPct) {
    UI._reportZoomMap = UI._reportZoomMap || {};
    var next = Math.max(25, Math.min(250, Math.round(exactPct)));
    UI._reportZoomMap[targetId] = next;
    var el = document.getElementById(targetId);
    if (el) {
        if (targetId === 'word-document-sheet' && window.Views && Views.ReporteParcial) {
            Views.ReporteParcial.state.zoom = next;
            el.style.transform = next === 100 ? 'none' : 'scale(' + (next / 100) + ')';
            el.style.transformOrigin = 'top left';
        } else {
            el.style.zoom = (next / 100);
        }
    }
    var resolvedLabelId = labelId || (UI._reportLabelMap && UI._reportLabelMap[targetId]);
    var lbl = resolvedLabelId ? document.getElementById(resolvedLabelId) : null;
    if (lbl) {
        lbl.textContent = next + '%';
    }
    return next;
};

UI.adjustReportZoom = function(targetId, labelId, delta) {
    UI._reportZoomMap = UI._reportZoomMap || {};
    var el = document.getElementById(targetId);
    var domZoom = el && el.style.zoom ? Math.round(parseFloat(el.style.zoom) * 100) : 100;
    var current = UI._reportZoomMap[targetId] || domZoom || 100;
    var defaultZ = (UI._reportDefaultZoomMap && UI._reportDefaultZoomMap[targetId]) || 100;
    var next;
    if (delta === 0) {
        // Alterna entre el zoom ajustado a la pantalla móvil y 100%
        next = (current !== defaultZ) ? defaultZ : (defaultZ < 85 ? 100 : defaultZ);
    } else {
        next = Math.max(25, Math.min(250, current + delta));
    }
    UI.setReportZoom(targetId, labelId, next);
};

UI.attachReportTouchZoom = function(targetId, labelId, initialZoom) {
    var el = document.getElementById(targetId);
    if (!el) return;
    if (initialZoom && !UI._reportDefaultZoomMap[targetId]) {
        UI._reportDefaultZoomMap[targetId] = initialZoom;
    }
    if (labelId) {
        UI._reportLabelMap[targetId] = labelId;
    }
    if (el.dataset.touchZoomBound === '1') return;
    el.dataset.touchZoomBound = '1';

    // Encontrar o habilitar el contenedor desplazable para pan libre en 2D
    var scroller = el.parentElement || el;
    if (el.classList.contains('c1-scroll-outer') || el.id === 'sace-personality-sheet-printable') {
        scroller = el;
    }
    scroller.classList.add('report-touch-pan-surface');
    el.classList.add('report-touch-zoom-target');

    var isPinching = false;
    var startDist = 0;
    var startZoom = 100;
    var pinchMidX = 0;
    var pinchMidY = 0;
    var startScrollLeft = 0;
    var startScrollTop = 0;

    // Variables para arrastre con 1 dedo (pan 2D fluido en móvil y mouse drag opcional)
    var isOneFingerPan = false;
    var panStartX = 0;
    var panStartY = 0;
    var panScrollLeft = 0;
    var panScrollTop = 0;
    var lastTapTime = 0;

    function getTouchDist(t1, t2) {
        var dx = t1.clientX - t2.clientX;
        var dy = t1.clientY - t2.clientY;
        return Math.hypot ? Math.hypot(dx, dy) : Math.sqrt(dx * dx + dy * dy);
    }

    function getCurrentZoom() {
        var domZoom = el.style.zoom ? Math.round(parseFloat(el.style.zoom) * 100) : 100;
        return (UI._reportZoomMap && UI._reportZoomMap[targetId]) || domZoom || 100;
    }

    scroller.addEventListener('touchstart', function(e) {
        if (e.touches.length === 2) {
            isPinching = true;
            isOneFingerPan = false;
            startDist = getTouchDist(e.touches[0], e.touches[1]);
            startZoom = getCurrentZoom();
            var rect = scroller.getBoundingClientRect();
            pinchMidX = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - rect.left;
            pinchMidY = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - rect.top;
            startScrollLeft = scroller.scrollLeft;
            startScrollTop = scroller.scrollTop;
        } else if (e.touches.length === 1) {
            isPinching = false;
            var tag = e.target && e.target.tagName;
            if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'TEXTAREA' || tag === 'A') {
                return;
            }
            // Doble toque rápido para acercar / restablecer zoom
            var now = Date.now();
            if (now - lastTapTime < 280) {
                var cur = getCurrentZoom();
                var defZ = (UI._reportDefaultZoomMap && UI._reportDefaultZoomMap[targetId]) || 100;
                var targetZ = (Math.abs(cur - defZ) <= 5) ? Math.min(180, Math.max(90, defZ * 2)) : defZ;
                UI.setReportZoom(targetId, labelId, targetZ);
                lastTapTime = 0;
                return;
            }
            lastTapTime = now;

            // Si el contenido es más ancho que el contenedor, habilitar pan horizontal/diagonal con 1 dedo
            if (scroller.scrollWidth > scroller.clientWidth + 4) {
                isOneFingerPan = true;
                panStartX = e.touches[0].clientX;
                panStartY = e.touches[0].clientY;
                panScrollLeft = scroller.scrollLeft;
                panScrollTop = scroller.scrollTop;
            }
        }
    }, { passive: true });

    scroller.addEventListener('touchmove', function(e) {
        if (isPinching && e.touches.length === 2 && startDist > 12) {
            if (e.cancelable) e.preventDefault();
            var newDist = getTouchDist(e.touches[0], e.touches[1]);
            var scaleRatio = newDist / startDist;
            var nextZoom = Math.max(25, Math.min(250, Math.round(startZoom * scaleRatio)));
            var appliedZoom = UI.setReportZoom(targetId, labelId, nextZoom);
            var effectiveRatio = appliedZoom / (startZoom || 100);

            // Mantener el punto central entre los dos dedos enfocado mientras se expande/contrae
            scroller.scrollLeft = Math.max(0, (startScrollLeft + pinchMidX) * effectiveRatio - pinchMidX);
            if (scroller.scrollHeight > scroller.clientHeight) {
                scroller.scrollTop = Math.max(0, (startScrollTop + pinchMidY) * effectiveRatio - pinchMidY);
            }
        } else if (isOneFingerPan && e.touches.length === 1) {
            var dx = panStartX - e.touches[0].clientX;
            var dy = panStartY - e.touches[0].clientY;
            scroller.scrollLeft = panScrollLeft + dx;
            if (scroller.scrollHeight > scroller.clientHeight + 4) {
                scroller.scrollTop = panScrollTop + dy;
            }
        }
    }, { passive: false });

    scroller.addEventListener('touchend', function(e) {
        if (e.touches.length < 2) {
            isPinching = false;
        }
        if (e.touches.length === 0) {
            isOneFingerPan = false;
        }
    }, { passive: true });

    // Soporte de arrastre con mouse (grab-to-pan) y Ctrl+Rueda para el visor de escritorio / navegador integrado
    var isMouseDown = false;
    var mouseStartX = 0;
    var mouseStartY = 0;
    var mouseScrollLeft = 0;
    var mouseScrollTop = 0;

    scroller.addEventListener('mousedown', function(e) {
        if (e.button !== 0) return;
        var tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'TEXTAREA' || tag === 'A') return;
        isMouseDown = true;
        mouseStartX = e.clientX;
        mouseStartY = e.clientY;
        mouseScrollLeft = scroller.scrollLeft;
        mouseScrollTop = scroller.scrollTop;
        scroller.style.cursor = 'grabbing';
        scroller.style.userSelect = 'none';
    });

    window.addEventListener('mousemove', function(e) {
        if (!isMouseDown) return;
        var dx = mouseStartX - e.clientX;
        var dy = mouseStartY - e.clientY;
        scroller.scrollLeft = mouseScrollLeft + dx;
        scroller.scrollTop = mouseScrollTop + dy;
    });

    window.addEventListener('mouseup', function() {
        if (!isMouseDown) return;
        isMouseDown = false;
        scroller.style.cursor = '';
        scroller.style.userSelect = '';
    });

    scroller.addEventListener('wheel', function(e) {
        if (e.ctrlKey) {
            e.preventDefault();
            var cur = getCurrentZoom();
            var delta = e.deltaY < 0 ? 10 : -10;
            UI.setReportZoom(targetId, labelId, cur + delta);
        }
    }, { passive: false });
};

// Auto-vincular gestos táctiles a cualquier contenedor de reporte que aparezca en el DOM
(function() {
    var KNOWN_REPORT_TARGETS = [
        { id: 'rpt-doc-content', label: 'rpt-zoom-label' },
        { id: 'c1-zoom-target', label: 'c1-zoom-label' },
        { id: 'c1-printable-sheet', label: 'c1-print-zoom-label' },
        { id: 'parte-mensual-doc-sheet', label: 'pm-zoom-label' },
        { id: 'sace-personality-sheet-printable', label: 'sace-pers-zoom-label' },
        { id: 'bita-entries-list', label: 'bita-zoom-label' },
        { id: 'word-document-sheet', label: 'word-zoom-val' }
    ];
    function scanAndBindReportTouch() {
        if (typeof UI === 'undefined' || typeof UI.attachReportTouchZoom !== 'function') return;
        for (var i = 0; i < KNOWN_REPORT_TARGETS.length; i++) {
            var item = KNOWN_REPORT_TARGETS[i];
            var el = document.getElementById(item.id);
            if (el && el.dataset.touchZoomBound !== '1') {
                UI.attachReportTouchZoom(item.id, item.label);
            }
        }
    }
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        var obs = new MutationObserver(function() {
            scanAndBindReportTouch();
        });
        if (document.body) {
            obs.observe(document.body, { childList: true, subtree: true });
        } else {
            document.addEventListener('DOMContentLoaded', function() {
                obs.observe(document.body, { childList: true, subtree: true });
                scanAndBindReportTouch();
            });
        }
    }

    // Global .a360-icon-btn now displays visible captions directly below every icon (1-tap direct action)
})();


// =========================================================================
// BOTÓN FLOTANTE INTELIGENTE CHEVRONS-DOWN (Auto-visible cuando hay scroll)
// =========================================================================
(function() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || window._a360ScrollDownFabBound) return;
    window._a360ScrollDownFabBound = true;

    var fab = null;
    var currentTarget = null;
    var rafPending = false;
    var mutTimer = null;

    function ensureFab() {
        if (fab && document.body && document.body.contains(fab)) return fab;
        if (!document.body) return null;
        fab = document.getElementById('a360-scroll-down-fab');
        if (!fab) {
            fab = document.createElement('button');
            fab.id = 'a360-scroll-down-fab';
            fab.type = 'button';
            fab.setAttribute('aria-label', 'Desplazar hacia abajo');
            fab.setAttribute('title', 'Ver más abajo');
            fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 6 5 5 5-5"></path><path d="m7 13 5 5 5-5"></path></svg>';
            fab.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                if (!currentTarget) return;
                var step = Math.max(220, Math.round(currentTarget.clientHeight * 0.78));
                var remaining = currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight;
                var targetTop = remaining <= step + 40
                    ? currentTarget.scrollHeight
                    : currentTarget.scrollTop + step;
                try {
                    currentTarget.scrollTo({ top: targetTop, behavior: 'smooth' });
                } catch (_) {
                    currentTarget.scrollTop = targetTop;
                }
                setTimeout(scheduleUpdate, 320);
            });
            document.body.appendChild(fab);
        }
        return fab;
    }

    function isVisibleEl(el) {
        if (!el || !el.getBoundingClientRect) return false;
        var st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
        var r = el.getBoundingClientRect();
        return r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < window.innerHeight;
    }

    function isScrollableY(el, minOverflow, minHeight) {
        if (!el || !isVisibleEl(el)) return false;
        if (el.clientHeight < (minHeight || 100)) return false;
        if (el.scrollHeight - el.clientHeight <= (minOverflow || 32)) return false;
        var oy = window.getComputedStyle(el).overflowY;
        return oy === 'auto' || oy === 'scroll' || oy === 'overlay';
    }

    function findBestScrollableIn(root, minOverflow, minHeight) {
        if (!root) return null;
        var best = null;
        var bestArea = 0;

        if (isScrollableY(root, minOverflow, minHeight)) {
            var rr = root.getBoundingClientRect();
            best = root;
            bestArea = rr.width * rr.height;
        }

        var nodes = root.querySelectorAll('*');
        for (var i = 0; i < nodes.length; i++) {
            var n = nodes[i];
            if (n.id === 'a360-scroll-down-fab') continue;
            if (n.tagName === 'TEXTAREA' || n.tagName === 'SELECT') continue;
            if (!isScrollableY(n, minOverflow, minHeight)) continue;
            var r = n.getBoundingClientRect();
            var area = r.width * r.height;
            if (area > bestArea) {
                bestArea = area;
                best = n;
            }
        }
        return best;
    }

    function findActiveScrollable() {
        // 1. Verificar si hay un modal/overlay visible encima
        var overlays = document.querySelectorAll('.a360-ext-overlay, .modal-overlay, .modal-overlay-dialog, .modal-overlay-fullscreen, .swal2-container, [id^="modal-"]');
        var topOverlay = null;
        var topZ = -1;
        for (var i = 0; i < overlays.length; i++) {
            var ov = overlays[i];
            if (!isVisibleEl(ov)) continue;
            var st = window.getComputedStyle(ov);
            if (st.position !== 'fixed' && !ov.classList.contains('modal-overlay') && !ov.classList.contains('a360-ext-overlay')) continue;
            var z = parseInt(st.zIndex, 10) || 0;
            if (z >= topZ) {
                topZ = z;
                topOverlay = ov;
            }
        }
        if (topOverlay) {
            return findBestScrollableIn(topOverlay, 28, 100);
        }

        // 2. Pantalla principal activa
        var mainContent = document.querySelector('.gdhn-content');
        if (mainContent && isScrollableY(mainContent, 36, 150)) {
            return mainContent;
        }
        if (mainContent) {
            var sub = findBestScrollableIn(mainContent, 36, 160);
            if (sub) return sub;
        }
        return null;
    }

    function updateFab() {
        rafPending = false;
        var el = ensureFab();
        if (!el) return;

        var target = findActiveScrollable();
        currentTarget = target;

        if (!target) {
            el.classList.remove('is-visible');
            return;
        }

        var remaining = target.scrollHeight - target.scrollTop - target.clientHeight;
        if (remaining <= 60) {
            el.classList.remove('is-visible');
            return;
        }

        var rect = target.getBoundingClientRect();
        var maxBottomY = window.innerHeight - 48;
        var inModal = !!(target.closest && target.closest('.modal-overlay, .modal-overlay-fullscreen, .modal-overlay-dialog'));
        if (!inModal) {
            var bNav = document.getElementById('a360-mobile-bottom-nav');
            if (bNav) {
                var bNavRect = bNav.getBoundingClientRect();
                if (bNavRect.height > 0 && bNavRect.top < window.innerHeight) {
                    maxBottomY = Math.min(maxBottomY, bNavRect.top - 44);
                }
            }
        }
        var topPos = Math.min(maxBottomY, rect.bottom - 44);
        var leftPos = Math.max(14, Math.min(window.innerWidth - 46, rect.right - 46));

        if (topPos < 56) {
            el.classList.remove('is-visible');
            return;
        }

        el.style.bottom = 'auto';
        el.style.top = Math.round(topPos) + 'px';
        el.style.left = Math.round(leftPos) + 'px';
        el.classList.add('is-visible');
    }

    function scheduleUpdate() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(updateFab);
    }

    function initScrollFab() {
        ensureFab();
        document.addEventListener('scroll', scheduleUpdate, true);
        window.addEventListener('resize', scheduleUpdate);
        if (typeof MutationObserver !== 'undefined' && document.body) {
            var obs = new MutationObserver(function(mutations) {
                for (var i = 0; i < mutations.length; i++) {
                    if (mutations[i].target && mutations[i].target.id === 'a360-scroll-down-fab') continue;
                    clearTimeout(mutTimer);
                    mutTimer = setTimeout(scheduleUpdate, 120);
                    return;
                }
            });
            obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
        }
        setTimeout(scheduleUpdate, 400);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initScrollFab);
    } else {
        initScrollFab();
    }
})();

// =========================================================================
// MENÚ TRES PUNTOS EN BARRA SUPERIOR (SISTEMA Y HERRAMIENTAS)
// =========================================================================
(function() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || window._a360HeaderToolsBound) return;
    window._a360HeaderToolsBound = true;

    window.closeHeaderToolsMenu = function() {
        var menu = document.getElementById('header-tools-dropdown');
        var btn = document.getElementById('header-tools-menu-btn');
        if (menu) menu.classList.remove('is-open');
        if (btn) {
            btn.classList.remove('is-open');
            btn.setAttribute('aria-expanded', 'false');
        }
    };

    window.toggleHeaderToolsMenu = function(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        var menu = document.getElementById('header-tools-dropdown');
        var btn = document.getElementById('header-tools-menu-btn');
        if (!menu || !btn) return;
        var willOpen = !menu.classList.contains('is-open');
        if (willOpen) {
            if (menu.parentNode !== document.body && document.body) {
                document.body.appendChild(menu);
            }
            var rect = btn.getBoundingClientRect();
            menu.style.top = Math.round(rect.bottom + 8) + 'px';
            menu.style.right = Math.max(8, Math.round(window.innerWidth - rect.right)) + 'px';
            var curRoute = (window.Router && window.Router.current) ? window.Router.current : '';
            menu.querySelectorAll('.a360-tools-item').forEach(function(item) {
                item.classList.toggle('is-active', item.getAttribute('data-tool-route') === curRoute);
            });
            menu.classList.add('is-open');
            btn.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
        } else {
            window.closeHeaderToolsMenu();
        }
    };

    window.navigateHeaderTool = function(routeId) {
        window.closeHeaderToolsMenu();
        if (typeof Router !== 'undefined' && typeof Router.navigate === 'function') {
            Router.navigate(routeId);
        }
    };

    document.addEventListener('click', function(e) {
        var wrap = document.getElementById('header-tools-wrap');
        var menu = document.getElementById('header-tools-dropdown');
        if ((wrap && wrap.contains(e.target)) || (menu && menu.contains(e.target))) return;
        window.closeHeaderToolsMenu();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            window.closeHeaderToolsMenu();
        }
    });
})();

// =========================================================================
// SELECTOR FLOTANTE MODERNO CON FONDO CLARO PARA <select> NATIVOS
// =========================================================================
(function() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || window._a360SelectPickerBound) return;
    window._a360SelectPickerBound = true;

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getSelectLabel(sel) {
        var aria = sel.getAttribute('aria-label') || sel.getAttribute('title');
        if (aria && aria.trim()) return aria.trim();
        if (sel.id) {
            var lbl = document.querySelector('label[for="' + sel.id + '"]');
            if (lbl && lbl.textContent.trim()) return lbl.textContent.trim();
        }
        var parent = sel.closest('div');
        if (parent) {
            var prevLbl = parent.querySelector('label, .form-label');
            if (prevLbl && prevLbl.textContent.trim()) return prevLbl.textContent.trim();
        }
        return 'Seleccionar opción';
    }

    function openFloatingSelect(sel) {
        if (!sel || sel.disabled || sel.multiple || !sel.options || sel.options.length === 0) return;
        var existing = document.getElementById('a360-select-overlay');
        if (existing) existing.remove();

        var overlay = document.createElement('div');
        overlay.id = 'a360-select-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:100030; background:rgba(15,23,42,0.48); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:14px; box-sizing:border-box;';

        var title = getSelectLabel(sel);
        var curIdx = sel.selectedIndex;
        var visibleCount = 0;
        var optsHtml = '';
        for (var i = 0; i < sel.options.length; i++) {
            var opt = sel.options[i];
            if (opt.hidden) continue;
            visibleCount++;
            var isSel = (i === curIdx);
            var isDis = opt.disabled;
            var labelTxt = opt.textContent.trim();
            optsHtml += '<button type="button" data-opt-idx="' + i + '" data-opt-search="' + esc(labelTxt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')) + '" ' + (isDis ? 'disabled' : '') + ' style="width:100%; text-align:left; padding:11px 13px; border-radius:12px; border:1.5px solid ' + (isSel ? '#0b4fa3' : '#e2e8f0') + '; background:' + (isSel ? '#eff6ff' : (isDis ? '#f8fafc' : '#ffffff')) + '; color:' + (isSel ? '#0b4fa3' : (isDis ? '#94a3b8' : '#0f172a')) + '; font-size:13.5px; font-weight:' + (isSel ? '800' : '600') + '; display:flex; align-items:center; justify-content:space-between; gap:10px; cursor:' + (isDis ? 'not-allowed' : 'pointer') + '; transition:background 0.14s ease, border-color 0.14s ease; box-sizing:border-box;">' +
                '<span style="min-width:0; flex:1; line-height:1.3;">' + esc(labelTxt) + '</span>' +
                (isSel ? UI.getCheckIconSvg(20, '#0b4fa3') : '') +
            '</button>';
        }

        // Ley de Hick: mostrar buscador automático únicamente cuando hay más de 7 opciones
        var showSearch = visibleCount > 7;
        var searchHtml = showSearch
            ? '<div style="padding:8px 12px; background:#ffffff; border-bottom:1px solid #f1f5f9; flex-shrink:0;">' +
                  '<input id="a360-select-search" type="search" inputmode="search" placeholder="Buscar entre ' + visibleCount + ' opciones..." style="width:100%; height:36px; border-radius:10px; border:1.5px solid #cbd5e1; padding:0 11px; font-size:13px; box-sizing:border-box;">' +
              '</div>'
            : '';

        overlay.innerHTML =
            '<div class="a360-select-card" style="background:#ffffff; width:100%; max-width:420px; max-height:78dvh; border-radius:18px; box-shadow:0 14px 30px -8px rgba(15,23,42,0.14), 0 4px 10px -2px rgba(15,23,42,0.06); border:1px solid #e2e8f0; display:flex; flex-direction:column; overflow:hidden; font-family:\'Outfit\', -apple-system, BlinkMacSystemFont, sans-serif;">' +
                '<div style="padding:13px 16px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-shrink:0;">' +
                    '<div style="font-size:14px; font-weight:800; color:#0f172a; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + esc(title) + '</div>' +
                    '<button type="button" id="a360-select-close" aria-label="Cerrar" style="width:30px; height:30px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; cursor:pointer; flex-shrink:0;">✕</button>' +
                '</div>' +
                searchHtml +
                '<div id="a360-select-list" style="padding:10px 12px; overflow-y:auto; display:flex; flex-direction:column; gap:7px; background:#ffffff; -webkit-overflow-scrolling:touch;">' +
                    optsHtml +
                    '<div id="a360-select-empty" style="display:none; text-align:center; padding:18px 8px; font-size:12.5px; color:#64748b; font-weight:600;">No se encontraron coincidencias.</div>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlay);
        function closeOverlay() { overlay.remove(); }
        overlay.querySelector('#a360-select-close').onclick = closeOverlay;
        overlay.onclick = function(ev) { if (ev.target === overlay) closeOverlay(); };

        var searchInp = overlay.querySelector('#a360-select-search');
        if (searchInp) {
            searchInp.addEventListener('input', function() {
                var q = (searchInp.value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                var shown = 0;
                overlay.querySelectorAll('[data-opt-idx]').forEach(function(b) {
                    var hay = b.getAttribute('data-opt-search') || '';
                    var match = !q || hay.indexOf(q) !== -1;
                    b.style.display = match ? 'flex' : 'none';
                    if (match) shown++;
                });
                var emp = overlay.querySelector('#a360-select-empty');
                if (emp) emp.style.display = shown === 0 ? 'block' : 'none';
            });
        }

        overlay.querySelectorAll('[data-opt-idx]').forEach(function(btn) {
            btn.onclick = function() {
                var idx = parseInt(btn.getAttribute('data-opt-idx'), 10);
                if (!isNaN(idx) && idx >= 0 && idx < sel.options.length && !sel.options[idx].disabled) {
                    var changed = sel.selectedIndex !== idx;
                    sel.selectedIndex = idx;
                    closeOverlay();
                    if (changed) {
                        sel.dispatchEvent(new Event('input', { bubbles: true }));
                        sel.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                } else {
                    closeOverlay();
                }
            };
        });
    }

    function openFloatingDate(inp) {
        if (!inp || inp.disabled || inp.readOnly) return;
        var existing = document.getElementById('a360-select-overlay');
        if (existing) existing.remove();

        var title = getSelectLabel(inp) || 'Seleccionar fecha';
        if (title === 'Seleccionar opción') title = 'Seleccionar fecha';

        var metaHint = (title + ' ' + (inp.id || '') + ' ' + (inp.name || '')).toLowerCase();
        var isBirthDate = /nacim|birth|cumple|f_nac|fecha_nac/.test(metaHint);
        var showFullCal = !isBirthDate;

        var today = new Date();
        var selParts = (inp.value || '').split('-').map(Number);
        var curYear = (selParts.length === 3 && selParts[0]) ? selParts[0] : today.getFullYear();
        var curMonth = (selParts.length === 3 && selParts[1]) ? (selParts[1] - 1) : today.getMonth();
        var curDay = (selParts.length === 3 && selParts[2]) ? selParts[2] : '';
        var viewYear = curYear;
        var viewMonth = curMonth;
        var draftD = curDay ? pad2(curDay) : '';
        var draftM = (selParts.length === 3 && selParts[1]) ? pad2(selParts[1]) : '';
        var draftY = (selParts.length === 3 && selParts[0]) ? String(selParts[0]) : '';

        var monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        var dayHeaders = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

        var overlay = document.createElement('div');
        overlay.id = 'a360-select-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:100030; background:rgba(15,23,42,0.48); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; padding:14px; box-sizing:border-box;';

        function pad2(n) { return n < 10 ? '0' + n : '' + n; }
        function formatISO(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }
        function commitIso(iso) {
            var changed = inp.value !== iso;
            inp.value = iso;
            overlay.remove();
            if (changed) {
                inp.dispatchEvent(new Event('input', { bubbles: true }));
                inp.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }

        function renderCalendar() {
            var firstDow = new Date(viewYear, viewMonth, 1).getDay();
            var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
            var todayIso = formatISO(today.getFullYear(), today.getMonth(), today.getDate());
            var selIso = inp.value || '';

            var cells = '';
            for (var b = 0; b < firstDow; b++) {
                cells += '<div></div>';
            }
            for (var d = 1; d <= daysInMonth; d++) {
                var iso = formatISO(viewYear, viewMonth, d);
                var isSel = iso === selIso;
                var isToday = iso === todayIso;
                cells += '<button type="button" data-date-iso="' + iso + '" style="height:34px; border-radius:9px; border:1.5px solid ' + (isSel ? '#0b4fa3' : (isToday ? '#67e8f9' : 'transparent')) + '; background:' + (isSel ? '#0b4fa3' : (isToday ? '#ecfeff' : '#ffffff')) + '; color:' + (isSel ? '#ffffff' : (isToday ? '#0e7490' : '#0f172a')) + '; font-size:12.5px; font-weight:' + (isSel || isToday ? '800' : '600') + '; cursor:pointer; display:grid; place-items:center;">' + d + '</button>';
            }

            var calBlock = showFullCal
                ? '<div style="padding:8px 14px 4px; display:flex; align-items:center; justify-content:space-between; border-top:1px solid #f1f5f9;">' +
                      '<button type="button" id="a360-cal-prev" style="width:30px; height:30px; border-radius:9px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-weight:900; cursor:pointer;">‹</button>' +
                      '<div style="font-size:13.5px; font-weight:800; color:#0f172a;">' + monthNames[viewMonth] + ' ' + viewYear + '</div>' +
                      '<button type="button" id="a360-cal-next" style="width:30px; height:30px; border-radius:9px; border:1px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-weight:900; cursor:pointer;">›</button>' +
                  '</div>' +
                  '<div style="padding:4px 12px 10px;">' +
                      '<div style="display:grid; grid-template-columns:repeat(7,1fr); gap:3px; margin-bottom:4px; text-align:center; font-size:10px; font-weight:800; color:#64748b;">' +
                          dayHeaders.map(function(dh) { return '<div>' + dh + '</div>'; }).join('') +
                      '</div>' +
                      '<div style="display:grid; grid-template-columns:repeat(7,1fr); gap:3px;">' + cells + '</div>' +
                  '</div>'
                : '';

            overlay.innerHTML =
                '<div class="a360-select-card" style="background:#ffffff; width:100%; max-width:360px; border-radius:18px; box-shadow:0 14px 30px -8px rgba(15,23,42,0.14), 0 4px 10px -2px rgba(15,23,42,0.06); border:1px solid #e2e8f0; display:flex; flex-direction:column; overflow:hidden; font-family:\'Outfit\', -apple-system, BlinkMacSystemFont, sans-serif;">' +
                    '<div style="padding:12px 14px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; gap:8px;">' +
                        '<div style="font-size:13.5px; font-weight:800; color:#0f172a;">' + esc(title) + '</div>' +
                        '<button type="button" id="a360-select-close" aria-label="Cerrar" style="width:28px; height:28px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; cursor:pointer;">✕</button>' +
                    '</div>' +
                    '<div style="padding:10px 14px 8px; background:#ffffff;">' +
                        '<div style="font-size:11px; font-weight:700; color:#64748b; margin-bottom:6px;">Entrada rápida (Día / Mes / Año)</div>' +
                        '<div style="display:grid; grid-template-columns:1fr 1fr 1.35fr auto; gap:6px; align-items:center;">' +
                            '<input id="a360-dt-d" type="text" inputmode="numeric" maxlength="2" placeholder="DD" value="' + esc(draftD) + '" style="width:100%; height:36px; text-align:center; border-radius:9px; border:1.5px solid #cbd5e1; font-size:13.5px; font-weight:700; box-sizing:border-box;">' +
                            '<input id="a360-dt-m" type="text" inputmode="numeric" maxlength="2" placeholder="MM" value="' + esc(draftM) + '" style="width:100%; height:36px; text-align:center; border-radius:9px; border:1.5px solid #cbd5e1; font-size:13.5px; font-weight:700; box-sizing:border-box;">' +
                            '<input id="a360-dt-y" type="text" inputmode="numeric" maxlength="4" placeholder="AAAA" value="' + esc(draftY) + '" style="width:100%; height:36px; text-align:center; border-radius:9px; border:1.5px solid #cbd5e1; font-size:13.5px; font-weight:700; box-sizing:border-box;">' +
                            '<button type="button" id="a360-dt-apply" style="height:36px; padding:0 12px; border-radius:9px; border:none; background:#0b4fa3; color:#ffffff; font-size:12px; font-weight:800; cursor:pointer;">Aplicar</button>' +
                        '</div>' +
                        '<div id="a360-dt-err" style="display:none; font-size:11px; font-weight:700; color:#dc2626; margin-top:4px;"></div>' +
                        '<button type="button" id="a360-cal-toggle" style="margin-top:8px; width:100%; height:32px; border-radius:9px; border:1px solid #e2e8f0; background:#f8fafc; color:#0b4fa3; font-size:11.5px; font-weight:700; cursor:pointer;">' +
                            (showFullCal ? '▲ Ocultar calendario completo' : '📅 Desplegar calendario completo') +
                        '</button>' +
                    '</div>' +
                    calBlock +
                    '<div style="padding:10px 14px; border-top:1px solid #e2e8f0; background:#f8fafc; display:flex; justify-content:space-between; gap:8px;">' +
                        '<button type="button" id="a360-cal-cancel" style="padding:7px 14px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:12px; font-weight:700; cursor:pointer;">Cerrar</button>' +
                        '<button type="button" id="a360-cal-today" style="padding:7px 14px; border-radius:9px; border:1px solid #bae6fd; background:#eff6ff; color:#0b4fa3; font-size:12px; font-weight:800; cursor:pointer;">Hoy</button>' +
                    '</div>' +
                '</div>';

            overlay.querySelector('#a360-select-close').onclick = function() { overlay.remove(); };
            overlay.querySelector('#a360-cal-cancel').onclick = function() { overlay.remove(); };
            overlay.querySelector('#a360-cal-toggle').onclick = function() {
                draftD = (overlay.querySelector('#a360-dt-d')?.value || '').trim();
                draftM = (overlay.querySelector('#a360-dt-m')?.value || '').trim();
                draftY = (overlay.querySelector('#a360-dt-y')?.value || '').trim();
                showFullCal = !showFullCal;
                renderCalendar();
            };

            var dInp = overlay.querySelector('#a360-dt-d');
            var mInp = overlay.querySelector('#a360-dt-m');
            var yInp = overlay.querySelector('#a360-dt-y');
            var errEl = overlay.querySelector('#a360-dt-err');
            if (dInp && mInp && yInp) {
                dInp.addEventListener('input', function() {
                    dInp.value = dInp.value.replace(/\D/g, '').slice(0, 2);
                    if (dInp.value.length === 2) mInp.focus();
                });
                mInp.addEventListener('input', function() {
                    mInp.value = mInp.value.replace(/\D/g, '').slice(0, 2);
                    if (mInp.value.length === 2) yInp.focus();
                });
                yInp.addEventListener('input', function() {
                    yInp.value = yInp.value.replace(/\D/g, '').slice(0, 4);
                });
                var applyTyped = function() {
                    var dd = parseInt(dInp.value, 10), mm = parseInt(mInp.value, 10), yy = parseInt(yInp.value, 10);
                    if (!dd || !mm || !yy || yy < 1920 || yy > 2100 || mm < 1 || mm > 12) {
                        if (errEl) { errEl.textContent = 'Ingresa una fecha válida en formato DD / MM / AAAA.'; errEl.style.display = 'block'; }
                        return;
                    }
                    var maxD = new Date(yy, mm, 0).getDate();
                    if (dd < 1 || dd > maxD) {
                        if (errEl) { errEl.textContent = 'Ese mes solo tiene ' + maxD + ' días.'; errEl.style.display = 'block'; }
                        return;
                    }
                    commitIso(formatISO(yy, mm - 1, dd));
                };
                overlay.querySelector('#a360-dt-apply').onclick = applyTyped;
                [dInp, mInp, yInp].forEach(function(el) {
                    el.addEventListener('keydown', function(ev) { if (ev.key === 'Enter') { ev.preventDefault(); applyTyped(); } });
                });
                if (isBirthDate && !showFullCal) setTimeout(function() { dInp.focus(); }, 30);
            }

            var prevBtn = overlay.querySelector('#a360-cal-prev');
            var nextBtn = overlay.querySelector('#a360-cal-next');
            if (prevBtn) prevBtn.onclick = function() {
                viewMonth--;
                if (viewMonth < 0) { viewMonth = 11; viewYear--; }
                renderCalendar();
            };
            if (nextBtn) nextBtn.onclick = function() {
                viewMonth++;
                if (viewMonth > 11) { viewMonth = 0; viewYear++; }
                renderCalendar();
            };
            overlay.querySelector('#a360-cal-today').onclick = function() {
                commitIso(formatISO(today.getFullYear(), today.getMonth(), today.getDate()));
            };
            overlay.querySelectorAll('[data-date-iso]').forEach(function(btn) {
                btn.onclick = function() {
                    commitIso(btn.getAttribute('data-date-iso'));
                };
            });
        }

        document.body.appendChild(overlay);
        overlay.onclick = function(ev) { if (ev.target === overlay) overlay.remove(); };
        renderCalendar();
    }

    function openFloatingTime(inp) {
        if (!inp || inp.disabled || inp.readOnly) return;
        var existing = document.getElementById('a360-select-overlay');
        if (existing) existing.remove();

        var title = getSelectLabel(inp);
        if (title === 'Seleccionar opción') title = 'Seleccionar hora';

        var parts = (inp.value || '08:00').split(':');
        var initH24 = parseInt(parts[0], 10); if (isNaN(initH24) || initH24 < 0 || initH24 > 23) initH24 = 8;
        var selM = parseInt(parts[1], 10); if (isNaN(selM) || selM < 0 || selM > 59) selM = 0;
        var isPM = initH24 >= 12;
        var selH12 = initH24 % 12; if (selH12 === 0) selH12 = 12;
        var mode = 'hour'; // 'hour' | 'minute'
        var autoSwitchTimer = null;
        function pad2(n) { return n < 10 ? '0' + n : '' + n; }
        function getH24() { return isPM ? (selH12 === 12 ? 12 : selH12 + 12) : (selH12 === 12 ? 0 : selH12); }

        var overlay = document.createElement('div');
        overlay.id = 'a360-select-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:100030; background:rgba(15,23,42,0.56); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:14px; box-sizing:border-box;';

        var SIZE = 248;
        var CX = SIZE / 2;
        var CY = SIZE / 2;
        var R_NUM = 86;
        var R_HOUR_IDLE = 54;
        var R_MIN_IDLE = 80;

        function buildClockSvg() {
            var hourDeg = ((selH12 % 12) * 30) + (selM * 0.5);
            var hourSnapDeg = (selH12 % 12) * 30;
            var minDeg = selM * 6;
            var hRad = ((mode === 'hour' ? hourSnapDeg : hourDeg) - 90) * Math.PI / 180;
            var mRad = (minDeg - 90) * Math.PI / 180;

            var hx = CX + Math.cos(hRad) * (mode === 'hour' ? R_NUM : R_HOUR_IDLE);
            var hy = CY + Math.sin(hRad) * (mode === 'hour' ? R_NUM : R_HOUR_IDLE);
            var mx = CX + Math.cos(mRad) * (mode === 'minute' ? R_NUM : R_MIN_IDLE);
            var my = CY + Math.sin(mRad) * (mode === 'minute' ? R_NUM : R_MIN_IDLE);

            // Counterweight tail opposite active hand (classic horological touch)
            var activeRad = (mode === 'hour') ? hRad : mRad;
            var tailX = CX - Math.cos(activeRad) * 14;
            var tailY = CY - Math.sin(activeRad) * 14;

            // Precision 60-tick chapter ring with cardinal turquoise accents
            var ticks = '';
            for (var i = 0; i < 60; i++) {
                var a = (i * 6 - 90) * Math.PI / 180;
                var isCard = (i % 15 === 0);
                var isFive = (i % 5 === 0);
                var r1 = isCard ? 105 : (isFive ? 107 : 110);
                var r2 = 113;
                var strokeCol = isCard ? '#008ca8' : (isFive ? '#94a3b8' : '#cbd5e1');
                var strokeW = isCard ? '2.4' : (isFive ? '1.6' : '1');
                ticks += '<line x1="' + (CX + Math.cos(a) * r1).toFixed(1) + '" y1="' + (CY + Math.sin(a) * r1).toFixed(1) + '" x2="' + (CX + Math.cos(a) * r2).toFixed(1) + '" y2="' + (CY + Math.sin(a) * r2).toFixed(1) + '" stroke="' + strokeCol + '" stroke-width="' + strokeW + '" stroke-linecap="round"/>';
            }

            // Dual hands: BOTH hour and minute hands always rendered cleanly
            var inactiveHand, activeHand;
            if (mode === 'hour') {
                // Background minute hand (sleek emerald-turquoise)
                inactiveHand =
                    '<line x1="' + CX + '" y1="' + CY + '" x2="' + mx.toFixed(1) + '" y2="' + my.toFixed(1) + '" stroke="#00b49c" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>' +
                    '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="4.5" fill="#00b49c" opacity="0.72"/>';
                // Active hour hand + glowing selection orb
                activeHand =
                    '<line x1="' + tailX.toFixed(1) + '" y1="' + tailY.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="url(#a360ClkGrad)" stroke-width="3.6" stroke-linecap="round"/>' +
                    '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="22" fill="#008ca8" opacity="0.14"/>' +
                    '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="17" fill="url(#a360ClkGrad)" filter="url(#a360ClkShadow)"/>';
            } else {
                // Background hour hand (bold short cobalt baton)
                inactiveHand =
                    '<line x1="' + CX + '" y1="' + CY + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '" stroke="#0b4fa3" stroke-width="4" stroke-linecap="round" opacity="0.45"/>' +
                    '<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="4.5" fill="#0b4fa3" opacity="0.58"/>';
                // Active minute hand + luminous selection orb
                var isExactFive = (selM % 5 === 0);
                activeHand =
                    '<line x1="' + tailX.toFixed(1) + '" y1="' + tailY.toFixed(1) + '" x2="' + mx.toFixed(1) + '" y2="' + my.toFixed(1) + '" stroke="url(#a360ClkGrad)" stroke-width="2.8" stroke-linecap="round"/>' +
                    '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="' + (isExactFive ? '22' : '17') + '" fill="#00b49c" opacity="0.16"/>' +
                    '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="' + (isExactFive ? '16.5' : '12.5') + '" fill="url(#a360ClkGrad)" filter="url(#a360ClkShadow)"/>' +
                    (!isExactFive ? '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="3.2" fill="#ffffff"/>' : '');
            }

            // Dial numbers (1..12 for hour mode, 00..55 for minute mode)
            var labels = '';
            for (var k = 0; k < 12; k++) {
                var ang = (k * 30 - 90) * Math.PI / 180;
                var lx = CX + Math.cos(ang) * R_NUM;
                var ly = CY + Math.sin(ang) * R_NUM;
                var txt, isSel;
                if (mode === 'hour') {
                    var hVal = k === 0 ? 12 : k;
                    txt = '' + hVal;
                    isSel = (hVal === selH12);
                } else {
                    var mVal = k * 5;
                    txt = pad2(mVal);
                    isSel = (mVal === selM);
                }
                var isCardNum = (k % 3 === 0);
                labels += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4.8).toFixed(1) + '" text-anchor="middle" font-family="Outfit, Inter, sans-serif" font-size="' + (mode === 'hour' ? (isCardNum ? '15' : '13.5') : '12.5') + '" font-weight="' + (isSel ? '800' : (isCardNum ? '800' : '600')) + '" fill="' + (isSel ? '#ffffff' : (isCardNum ? '#0f172a' : '#475569')) + '" style="pointer-events:none; user-select:none;">' + txt + '</text>';
            }

            return '<svg id="a360-clock-svg" width="' + SIZE + '" height="' + SIZE + '" viewBox="0 0 ' + SIZE + ' ' + SIZE + '" style="display:block; margin:0 auto; pointer-events:none; user-select:none;">' +
                '<defs>' +
                    '<linearGradient id="a360ClkGrad" x1="0%" y1="0%" x2="100%" y2="100%">' +
                        '<stop offset="0%" stop-color="#0b4fa3"/>' +
                        '<stop offset="58%" stop-color="#008ca8"/>' +
                        '<stop offset="100%" stop-color="#00b49c"/>' +
                    '</linearGradient>' +
                    '<radialGradient id="a360DialFace" cx="50%" cy="38%" r="65%">' +
                        '<stop offset="0%" stop-color="#ffffff"/>' +
                        '<stop offset="78%" stop-color="#f8fafc"/>' +
                        '<stop offset="100%" stop-color="#eef2f6"/>' +
                    '</radialGradient>' +
                    '<filter id="a360ClkShadow" x="-35%" y="-35%" width="170%" height="170%">' +
                        '<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#008ca8" flood-opacity="0.38"/>' +
                    '</filter>' +
                    '<filter id="a360BezelShadow" x="-15%" y="-15%" width="130%" height="130%">' +
                        '<feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0f172a" flood-opacity="0.09"/>' +
                    '</filter>' +
                '</defs>' +
                // Outer luxury bezel + inner recessed watch face
                '<circle cx="' + CX + '" cy="' + CY + '" r="119" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#a360BezelShadow)"/>' +
                '<circle cx="' + CX + '" cy="' + CY + '" r="115" fill="url(#a360DialFace)" stroke="#f1f5f9" stroke-width="1"/>' +
                '<circle cx="' + CX + '" cy="' + CY + '" r="62" fill="none" stroke="#e2e8f0" stroke-width="0.9" stroke-dasharray="2 3.5" opacity="0.75"/>' +
                ticks +
                inactiveHand +
                activeHand +
                // Multi-ring jewel center hub
                '<circle cx="' + CX + '" cy="' + CY + '" r="7" fill="#ffffff" stroke="url(#a360ClkGrad)" stroke-width="2.6"/>' +
                '<circle cx="' + CX + '" cy="' + CY + '" r="2.5" fill="#FF7A00"/>' +
                labels +
            '</svg>';
        }

        function refreshVisuals() {
            var wrap = overlay.querySelector('#a360-clock-wrap');
            if (wrap) wrap.innerHTML = buildClockSvg();
            var btnH = overlay.querySelector('#a360-clk-h');
            var btnM = overlay.querySelector('#a360-clk-m');
            var btnAM = overlay.querySelector('#a360-clk-am');
            var btnPM = overlay.querySelector('#a360-clk-pm');
            var pillH = overlay.querySelector('#a360-step-h');
            var pillM = overlay.querySelector('#a360-step-m');

            if (btnH) {
                btnH.textContent = pad2(selH12);
                btnH.style.background = mode === 'hour' ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.08)';
                btnH.style.borderColor = mode === 'hour' ? 'rgba(255,255,255,0.45)' : 'transparent';
                btnH.style.opacity = mode === 'hour' ? '1' : '0.68';
            }
            if (btnM) {
                btnM.textContent = pad2(selM);
                btnM.style.background = mode === 'minute' ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.08)';
                btnM.style.borderColor = mode === 'minute' ? 'rgba(255,255,255,0.45)' : 'transparent';
                btnM.style.opacity = mode === 'minute' ? '1' : '0.68';
            }
            if (btnAM) {
                btnAM.style.background = !isPM ? '#ffffff' : 'transparent';
                btnAM.style.color = !isPM ? '#0e7490' : 'rgba(255,255,255,0.78)';
                btnAM.style.boxShadow = !isPM ? '0 2px 6px rgba(15,23,42,0.16)' : 'none';
            }
            if (btnPM) {
                btnPM.style.background = isPM ? '#ffffff' : 'transparent';
                btnPM.style.color = isPM ? '#0e7490' : 'rgba(255,255,255,0.78)';
                btnPM.style.boxShadow = isPM ? '0 2px 6px rgba(15,23,42,0.16)' : 'none';
            }
            if (pillH) {
                pillH.style.background = mode === 'hour' ? '#ecfeff' : 'transparent';
                pillH.style.color = mode === 'hour' ? '#0e7490' : '#64748b';
                pillH.style.borderColor = mode === 'hour' ? '#a5f3fc' : 'transparent';
            }
            if (pillM) {
                pillM.style.background = mode === 'minute' ? '#ecfeff' : 'transparent';
                pillM.style.color = mode === 'minute' ? '#0e7490' : '#64748b';
                pillM.style.borderColor = mode === 'minute' ? '#a5f3fc' : 'transparent';
            }
        }

        overlay.innerHTML =
            '<div class="a360-select-card" style="background:#ffffff; width:100%; max-width:326px; border-radius:24px; box-shadow:0 24px 60px rgba(15,23,42,0.34); border:1px solid rgba(255,255,255,0.3); display:flex; flex-direction:column; overflow:hidden; font-family:\'Outfit\', -apple-system, BlinkMacSystemFont, sans-serif;">' +
                // Branded Aula 360 HN curved hero header
                '<div style="position:relative; overflow:hidden; padding:12px 16px 14px; background:#0b4fa3; color:#ffffff;">' +
                    '<svg aria-hidden="true" viewBox="0 0 180 120" style="position:absolute; right:-18px; top:-16px; width:150px; height:110px; pointer-events:none; opacity:0.18;">' +
                        '<circle cx="130" cy="40" r="68" fill="none" stroke="#ffffff" stroke-width="14"/>' +
                        '<circle cx="130" cy="40" r="42" fill="none" stroke="#ffffff" stroke-width="9"/>' +
                    '</svg>' +
                    '<div style="position:relative; z-index:1; display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">' +
                        '<span style="font-size:10.5px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:rgba(255,255,255,0.88);">' + esc(title) + '</span>' +
                        '<button type="button" id="a360-select-close" aria-label="Cerrar" style="width:28px; height:28px; border-radius:50%; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.16); color:#ffffff; font-size:13px; font-weight:800; cursor:pointer; display:grid; place-items:center;">✕</button>' +
                    '</div>' +
                    '<div style="position:relative; z-index:1; display:flex; align-items:center; justify-content:center; gap:6px;">' +
                        '<button type="button" id="a360-clk-h" style="min-width:64px; height:50px; border-radius:14px; border:1.5px solid transparent; color:#ffffff; font-size:32px; font-weight:800; line-height:1; font-variant-numeric:tabular-nums; cursor:pointer; transition:all 0.16s ease;">' + pad2(selH12) + '</button>' +
                        '<span style="font-size:28px; font-weight:800; color:rgba(255,255,255,0.75); line-height:1; margin-top:-3px;">:</span>' +
                        '<button type="button" id="a360-clk-m" style="min-width:64px; height:50px; border-radius:14px; border:1.5px solid transparent; color:#ffffff; font-size:32px; font-weight:800; line-height:1; font-variant-numeric:tabular-nums; cursor:pointer; transition:all 0.16s ease;">' + pad2(selM) + '</button>' +
                        '<div style="display:flex; flex-direction:column; gap:3px; margin-left:8px; background:rgba(15,23,42,0.18); padding:3px; border-radius:11px; border:1px solid rgba(255,255,255,0.18);">' +
                            '<button type="button" id="a360-clk-am" style="padding:4px 10px; border-radius:8px; border:none; font-size:10.5px; font-weight:800; cursor:pointer; transition:all 0.15s ease;">AM</button>' +
                            '<button type="button" id="a360-clk-pm" style="padding:4px 10px; border-radius:8px; border:none; font-size:10.5px; font-weight:800; cursor:pointer; transition:all 0.15s ease;">PM</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                // Mode indicator pills (Paso 1: Hora -> Paso 2: Minutos)
                '<div style="padding:10px 16px 2px; display:flex; align-items:center; justify-content:center; gap:6px; background:#ffffff;">' +
                    '<button type="button" id="a360-step-h" style="padding:4px 12px; border-radius:999px; border:1px solid transparent; font-size:11px; font-weight:800; cursor:pointer; transition:all 0.15s ease;">1. Hora</button>' +
                    '<span style="font-size:11px; color:#cbd5e1; font-weight:700;">›</span>' +
                    '<button type="button" id="a360-step-m" style="padding:4px 12px; border-radius:999px; border:1px solid transparent; font-size:11px; font-weight:800; cursor:pointer; transition:all 0.15s ease;">2. Minutos</button>' +
                '</div>' +
                // Persistent interactive dial container (owns pointer events so SVG redraws never drop pointerup)
                '<div id="a360-clock-wrap" style="padding:6px 14px 10px; display:flex; align-items:center; justify-content:center; touch-action:none; cursor:pointer; user-select:none; -webkit-user-select:none;"></div>' +
                // Clean footer
                '<div style="padding:10px 14px; border-top:1px solid #f1f5f9; background:#ffffff; display:flex; align-items:center; justify-content:space-between; gap:8px;">' +
                    '<button type="button" id="a360-time-now" style="height:35px; padding:0 12px; border-radius:10px; border:1px solid #a5f3fc; background:#ecfeff; color:#0e7490; font-size:11.5px; font-weight:800; cursor:pointer;">Ahora</button>' +
                    '<div style="display:flex; align-items:center; gap:7px;">' +
                        '<button type="button" id="a360-time-cancel" style="height:35px; padding:0 13px; border-radius:10px; border:none; background:#f1f5f9; color:#475569; font-size:12px; font-weight:700; cursor:pointer;">Cancelar</button>' +
                        '<button type="button" id="a360-time-apply" style="height:35px; padding:0 16px; border-radius:10px; border:none; background:#0b4fa3; color:#ffffff; font-size:12px; font-weight:800; cursor:pointer; box-shadow:0 4px 12px rgba(0,140,168,0.26);">Aplicar</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlay);

        var wrapEl = overlay.querySelector('#a360-clock-wrap');
        var dragging = false;

        function updateFromPointer(clientX, clientY) {
            var svgEl = wrapEl.querySelector('#a360-clock-svg') || wrapEl;
            var rect = svgEl.getBoundingClientRect();
            var x = clientX - (rect.left + rect.width / 2);
            var y = clientY - (rect.top + rect.height / 2);
            var deg = Math.atan2(y, x) * 180 / Math.PI + 90;
            if (deg < 0) deg += 360;
            if (mode === 'hour') {
                var h = Math.round(deg / 30) % 12;
                selH12 = h === 0 ? 12 : h;
            } else {
                var m = Math.round(deg / 6) % 60;
                selM = m;
            }
            refreshVisuals();
        }

        wrapEl.onpointerdown = function(ev) {
            ev.preventDefault();
            if (autoSwitchTimer) { clearTimeout(autoSwitchTimer); autoSwitchTimer = null; }
            dragging = true;
            try { wrapEl.setPointerCapture(ev.pointerId); } catch (_) {}
            updateFromPointer(ev.clientX, ev.clientY);
        };
        wrapEl.onpointermove = function(ev) {
            if (!dragging) return;
            ev.preventDefault();
            updateFromPointer(ev.clientX, ev.clientY);
        };
        wrapEl.onpointerup = function(ev) {
            if (!dragging) return;
            dragging = false;
            try { wrapEl.releasePointerCapture(ev.pointerId); } catch (_) {}
            if (mode === 'hour') {
                autoSwitchTimer = setTimeout(function() {
                    autoSwitchTimer = null;
                    mode = 'minute';
                    refreshVisuals();
                }, 90);
            }
        };
        wrapEl.onpointercancel = function() { dragging = false; };

        overlay.onclick = function(ev) { if (ev.target === overlay) overlay.remove(); };
        overlay.querySelector('#a360-select-close').onclick = function() { overlay.remove(); };
        overlay.querySelector('#a360-time-cancel').onclick = function() { overlay.remove(); };
        overlay.querySelector('#a360-clk-h').onclick = function() { mode = 'hour'; refreshVisuals(); };
        overlay.querySelector('#a360-clk-m').onclick = function() { mode = 'minute'; refreshVisuals(); };
        overlay.querySelector('#a360-step-h').onclick = function() { mode = 'hour'; refreshVisuals(); };
        overlay.querySelector('#a360-step-m').onclick = function() { mode = 'minute'; refreshVisuals(); };
        overlay.querySelector('#a360-clk-am').onclick = function() { isPM = false; refreshVisuals(); };
        overlay.querySelector('#a360-clk-pm').onclick = function() { isPM = true; refreshVisuals(); };
        overlay.querySelector('#a360-time-now').onclick = function() {
            var now = new Date();
            var h24 = now.getHours();
            isPM = h24 >= 12;
            selH12 = h24 % 12 || 12;
            selM = now.getMinutes();
            refreshVisuals();
        };
        overlay.querySelector('#a360-time-apply').onclick = function() {
            var val = pad2(getH24()) + ':' + pad2(selM);
            var changed = inp.value !== val;
            inp.value = val;
            overlay.remove();
            if (changed) {
                inp.dispatchEvent(new Event('input', { bubbles: true }));
                inp.dispatchEvent(new Event('change', { bubbles: true }));
            }
        };

        refreshVisuals();
    }

    document.addEventListener('mousedown', function(e) {
        var target = e.target;
        if (!target || !target.closest) return;
        var sel = target.closest('select');
        if (sel && !sel.multiple && !sel.disabled && sel.dataset.nativeSelect !== 'true') {
            e.preventDefault();
            openFloatingSelect(sel);
            return;
        }
        var dateInp = target.closest('input[type="date"]');
        if (dateInp && !dateInp.disabled && !dateInp.readOnly && dateInp.dataset.nativePicker !== 'true') {
            e.preventDefault();
            openFloatingDate(dateInp);
            return;
        }
        var timeInp = target.closest('input[type="time"]');
        if (timeInp && !timeInp.disabled && !timeInp.readOnly && timeInp.dataset.nativePicker !== 'true') {
            e.preventDefault();
            openFloatingTime(timeInp);
            return;
        }
    }, true);

    document.addEventListener('click', function(e) {
        var target = e.target;
        if (!target || !target.closest) return;
        var timeInp = target.closest('input[type="time"]');
        if (timeInp && !timeInp.disabled && !timeInp.readOnly && timeInp.dataset.nativePicker !== 'true') {
            e.preventDefault();
            if (!document.getElementById('a360-select-overlay')) {
                openFloatingTime(timeInp);
            }
        }
    }, true);

    document.addEventListener('keydown', function(e) {
        var sel = document.activeElement;
        if (!sel || sel.tagName !== 'SELECT' || sel.multiple || sel.disabled || sel.dataset.nativeSelect === 'true') return;
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openFloatingSelect(sel);
        }
    }, true);

    // --- POPOVERS DE AYUDA CONTEXTUAL REUTILIZABLES (UI.showPopover + [data-a360-popover]) ---
    function closeA360Popover() {
        var old = document.getElementById('a360-active-popover');
        if (old) old.remove();
    }
    function showA360Popover(anchor, title, text) {
        var existing = document.getElementById('a360-active-popover');
        if (existing && existing._anchor === anchor) {
            existing.remove();
            return;
        }
        closeA360Popover();
        var pop = document.createElement('div');
        pop.id = 'a360-active-popover';
        pop.className = 'a360-popover';
        pop.setAttribute('role', 'dialog');
        pop._anchor = anchor;
        var esc = function(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
        pop.innerHTML =
            '<div class="a360-popover-head">' +
                '<span class="a360-popover-title">' + esc(title || 'Información') + '</span>' +
                '<button type="button" class="a360-popover-close" aria-label="Cerrar">×</button>' +
            '</div>' +
            '<div>' + esc(text || '') + '</div>';
        document.body.appendChild(pop);
        pop.querySelector('.a360-popover-close').addEventListener('click', closeA360Popover);

        var rect = anchor ? anchor.getBoundingClientRect() : { left: window.innerWidth / 2, bottom: window.innerHeight / 2, top: window.innerHeight / 2, width: 0 };
        var pw = pop.offsetWidth || 270;
        var ph = pop.offsetHeight || 110;
        var left = Math.max(12, Math.min(window.innerWidth - pw - 12, rect.left + (rect.width / 2) - (pw / 2)));
        var top = rect.bottom + 8;
        if (top + ph > window.innerHeight - 12) {
            top = Math.max(12, rect.top - ph - 8);
        }
        pop.style.left = left + 'px';
        pop.style.top = top + 'px';
    }
    if (window.UI) {
        window.UI.showPopover = showA360Popover;
        window.UI.closePopover = closeA360Popover;
    }
    document.addEventListener('click', function(e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-a360-popover]') : null;
        if (btn) {
            e.preventDefault();
            e.stopPropagation();
            showA360Popover(btn, btn.getAttribute('data-pop-title') || 'Ayuda rápida', btn.getAttribute('data-a360-popover') || '');
            return;
        }
        var pop = document.getElementById('a360-active-popover');
        if (pop && !pop.contains(e.target)) {
            closeA360Popover();
        }
    });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeA360Popover();
        if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
            e.preventDefault();
            if (typeof window.openGlobalSearchModal === 'function') window.openGlobalSearchModal();
        }
    });

    // --- BUSCADOR GLOBAL DESPLEGABLE (LUPA EN HEADER + CTRL+K) ---
    window.openGlobalSearchModal = function () {
        var existing = document.getElementById('a360-global-search-overlay');
        if (existing) { existing.remove(); return; }
        var overlay = document.createElement('div');
        overlay.id = 'a360-global-search-overlay';
        overlay.style.cssText = 'position:fixed; inset:0; z-index:100040; background:rgba(15,23,42,0.48); backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px); display:flex; align-items:flex-start; justify-content:center; padding:12vh 14px 14px; box-sizing:border-box;';

        var modules = [
            { label: 'Panel Principal (Inicio)', route: 'panel', cat: 'Módulo' },
            { label: 'Control de Matrícula (Estudiantes)', route: 'estudiantes', cat: 'Módulo' },
            { label: 'Mis Cursos y Secciones', route: 'cursos', cat: 'Módulo' },
            { label: 'Asistencia Diaria y Excusas', route: 'asistencia', cat: 'Módulo' },
            { label: 'Cuadro Controlador (Evaluación)', route: 'evaluacion', cat: 'Módulo' },
            { label: 'Jornalización Oficial SEDUC', route: 'jornalizacion-hn', cat: 'Módulo' },
            { label: 'Planificación Didáctica', route: 'planificacion-hn', cat: 'Módulo' },
            { label: 'Conducta y Alertas Disciplinarias', route: 'conducta', cat: 'Módulo' },
            { label: 'Cuadro #1 SACE', route: 'cuadro1', cat: 'Módulo' },
            { label: 'Agenda Escolar y Horario', route: 'agenda', cat: 'Módulo' },
            { label: 'Reportes y Estadísticas', route: 'reportes', cat: 'Módulo' },
            { label: 'Ajustes Generales', route: 'config', cat: 'Sistema' }
        ];

        var sd = (window.Store && Store.data) ? Store.data : {};
        var cursos = Array.isArray(sd.cursos) ? sd.cursos : [];
        var alumnos = Array.isArray(sd.estudiantes) ? sd.estudiantes : [];

        overlay.innerHTML =
            '<div style="background:#ffffff; width:100%; max-width:460px; max-height:74dvh; border-radius:18px; box-shadow:0 14px 30px -8px rgba(15,23,42,0.16), 0 4px 10px -2px rgba(15,23,42,0.08); border:1px solid #e2e8f0; display:flex; flex-direction:column; overflow:hidden; font-family:\'Outfit\', sans-serif;">' +
                '<div style="padding:10px 12px; background:#f8fafc; border-bottom:1px solid #e2e8f0; display:flex; align-items:center; gap:8px;">' +
                    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#0b4fa3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="11" cy="11" r="7.5"></circle><line x1="20" y1="20" x2="16.4" y2="16.4"></line></svg>' +
                    '<input id="a360-gsearch-inp" type="search" inputmode="search" placeholder="Buscar estudiante, módulo o curso..." style="flex:1; height:36px; border:none; background:transparent; font-size:14px; font-weight:600; color:#0f172a; outline:none;">' +
                    '<button type="button" id="a360-gsearch-close" aria-label="Cerrar" style="width:28px; height:28px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; cursor:pointer;">✕</button>' +
                '</div>' +
                '<div id="a360-gsearch-res" style="padding:8px 10px; overflow-y:auto; display:flex; flex-direction:column; gap:5px;"></div>' +
            '</div>';

        document.body.appendChild(overlay);
        var close = function () { overlay.remove(); };
        overlay.querySelector('#a360-gsearch-close').onclick = close;
        overlay.onclick = function (ev) { if (ev.target === overlay) close(); };

        var inp = overlay.querySelector('#a360-gsearch-inp');
        var resBox = overlay.querySelector('#a360-gsearch-res');
        var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
        var escH = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

        function renderResults(q) {
            var nq = norm(q).trim();
            var items = [];
            if (!nq) {
                modules.slice(0, 7).forEach(function (m) {
                    items.push({ title: m.label, sub: m.cat, action: function () { close(); if (window.Router) Router.navigate(m.route); } });
                });
            } else {
                alumnos.forEach(function (st) {
                    var full = st.nombreCompleto || ((st.nombres || '') + ' ' + (st.apellidos || '')).trim();
                    if (norm(full).indexOf(nq) !== -1) {
                        var cr = cursos.find(function (c) { return String(c.id) === String(st.cursoId); });
                        items.push({
                            title: full,
                            sub: 'Estudiante' + (cr ? (' · ' + (cr.grado || '') + ' ' + (cr.asignatura || '')) : ''),
                            action: function () {
                                close();
                                if (cr && window.Store && typeof Store.setActiveCourse === 'function') Store.setActiveCourse(cr.id);
                                if (window.Router) Router.navigate('estudiantes');
                            }
                        });
                    }
                });
                cursos.forEach(function (cr) {
                    var lbl = ((cr.grado || '') + ' ' + (cr.seccion ? ('Sec. ' + cr.seccion) : '') + ' · ' + (cr.asignatura || '')).trim();
                    if (norm(lbl).indexOf(nq) !== -1) {
                        items.push({
                            title: lbl,
                            sub: 'Curso activo',
                            action: function () {
                                close();
                                if (window.Store && typeof Store.setActiveCourse === 'function') Store.setActiveCourse(cr.id);
                                if (window.Router) Router.navigate('panel');
                            }
                        });
                    }
                });
                modules.forEach(function (m) {
                    if (norm(m.label).indexOf(nq) !== -1) {
                        items.push({ title: m.label, sub: m.cat, action: function () { close(); if (window.Router) Router.navigate(m.route); } });
                    }
                });
            }
            items = items.slice(0, 12);
            if (!items.length) {
                resBox.innerHTML = '<div style="text-align:center; padding:18px 8px; font-size:12.5px; color:#64748b; font-weight:600;">Sin resultados para "' + escH(q) + '".</div>';
                return;
            }
            resBox.innerHTML = items.map(function (it, i) {
                return '<button type="button" data-gs-idx="' + i + '" style="width:100%; text-align:left; padding:9px 11px; border-radius:11px; border:1px solid #f1f5f9; background:#ffffff; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px;">' +
                    '<span style="font-size:13px; font-weight:700; color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + escH(it.title) + '</span>' +
                    '<span style="font-size:10.5px; font-weight:700; color:#0b4fa3; background:#eff6ff; padding:3px 8px; border-radius:999px; flex-shrink:0;">' + escH(it.sub) + '</span>' +
                '</button>';
            }).join('');
            resBox.querySelectorAll('[data-gs-idx]').forEach(function (b) {
                b.onclick = function () {
                    var idx = parseInt(b.getAttribute('data-gs-idx'), 10);
                    if (items[idx] && items[idx].action) items[idx].action();
                };
            });
        }

        renderResults('');
        inp.addEventListener('input', function () { renderResults(inp.value); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });
        setTimeout(function () { inp.focus(); }, 30);
    };
})();
