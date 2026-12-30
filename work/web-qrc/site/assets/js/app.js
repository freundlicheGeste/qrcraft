(function () {
  'use strict';

  const STORAGE_KEY = 'qrc-state-v1';
  const LEGACY_STORAGE_KEY = 'qrg-state-v1';
  const MAX_LOGO_BYTES = 2 * 1024 * 1024;
  const EXPORT_SIZES = [256, 512, 1024, 2048];
  const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];

  const PRESETS = [
    {
      id: 'standard',
      name: 'Standard',
      swatch: ['#111827', '#ffffff'],
      design: { fgMode: 'single', fgColor: '#111827', eyeCustom: true, eyeColor: '#0f766e', bgColor: '#ffffff', bodyShape: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded' }
    },
    {
      id: 'classic',
      name: 'Klassisch',
      swatch: ['#111827', '#ffffff'],
      design: { fgMode: 'single', fgColor: '#111827', eyeCustom: false, bgColor: '#ffffff', bodyShape: 'square', eyeFrame: 'square', eyeBall: 'square' }
    },
    {
      id: 'modern',
      name: 'Modern',
      swatch: ['#0f766e', '#134e4a'],
      design: { fgMode: 'single', fgColor: '#0f766e', eyeCustom: true, eyeColor: '#134e4a', bgColor: '#ffffff', bodyShape: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded' }
    },
    {
      id: 'round',
      name: 'Rund',
      swatch: ['#1d4ed8', '#eef2ff'],
      design: { fgMode: 'single', fgColor: '#1d4ed8', eyeCustom: false, bgColor: '#eef2ff', bodyShape: 'dots', eyeFrame: 'circle', eyeBall: 'circle' }
    },
    {
      id: 'gradient',
      name: 'Verlauf',
      swatch: ['#2563eb', '#7e22ce'],
      design: { fgMode: 'gradient', gradFrom: '#2563eb', gradTo: '#7e22ce', gradType: 'linear', gradAngle: 45, eyeCustom: false, bgColor: '#ffffff', bodyShape: 'rounded', eyeFrame: 'rounded', eyeBall: 'circle' }
    },
    {
      id: 'nature',
      name: 'Natur',
      swatch: ['#166534', '#f0fdf4'],
      design: { fgMode: 'single', fgColor: '#166534', eyeCustom: true, eyeColor: '#14532d', bgColor: '#f0fdf4', bodyShape: 'rounded', eyeFrame: 'rounded', eyeBall: 'rounded' }
    },
    {
      id: 'vivid',
      name: 'Kräftig',
      swatch: ['#be185d', '#6d28d9'],
      design: { fgMode: 'gradient', gradFrom: '#be185d', gradTo: '#6d28d9', gradType: 'linear', gradAngle: 30, eyeCustom: false, bgColor: '#ffffff', bodyShape: 'dots', eyeFrame: 'circle', eyeBall: 'circle' }
    },
    {
      id: 'edel',
      name: 'Edel',
      swatch: ['#1c1917', '#faf7ef'],
      design: { fgMode: 'single', fgColor: '#1c1917', eyeCustom: true, eyeColor: '#78350f', bgColor: '#faf7ef', bodyShape: 'rounded', eyeFrame: 'rounded', eyeBall: 'diamond' }
    }
  ];

  const $ = function (id) { return document.getElementById(id); };

  function makeDefaultState() {
    return {
      type: 'url',
      values: window.QRPayload.defaultValues(),
      design: Object.assign({}, window.QRRender.DEFAULT_DESIGN),
      logo: Object.assign({}, window.QRRender.DEFAULT_LOGO),
      exportSize: 512
    };
  }

  function loadState() {
    const base = makeDefaultState();
    let parsed = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (error) {
      parsed = null;
    }
    if (!parsed || typeof parsed !== 'object') return base;

    window.QRPayload.TYPES.forEach(function (type) {
      const savedBag = parsed.values && parsed.values[type.id];
      if (!savedBag || typeof savedBag !== 'object') return;
      type.fields.forEach(function (f) {
        const value = savedBag[f.name];
        if (f.type === 'checkbox') {
          if (typeof value === 'boolean') base.values[type.id][f.name] = value;
        } else if (typeof value === 'string') {
          base.values[type.id][f.name] = value;
        }
      });
    });

    if (parsed.type && window.QRPayload.TYPES.some(function (t) { return t.id === parsed.type; })) {
      base.type = parsed.type;
    }

    if (parsed.design && typeof parsed.design === 'object') {
      Object.keys(base.design).forEach(function (key) {
        const value = parsed.design[key];
        if (typeof value === typeof base.design[key]) base.design[key] = value;
      });
    }

    if (parsed.logo && typeof parsed.logo === 'object') {
      if (typeof parsed.logo.dataUrl === 'string' && /^data:image\//.test(parsed.logo.dataUrl) && parsed.logo.dataUrl.length <= 4 * 1024 * 1024) {
        base.logo.dataUrl = parsed.logo.dataUrl;
        base.logo.name = typeof parsed.logo.name === 'string' ? parsed.logo.name : 'Logo';
      }
      if (isFinite(Number(parsed.logo.size))) base.logo.size = Number(parsed.logo.size);
      if (typeof parsed.logo.backing === 'boolean') base.logo.backing = parsed.logo.backing;
    }

    if (EXPORT_SIZES.indexOf(Number(parsed.exportSize)) !== -1) base.exportSize = Number(parsed.exportSize);
    return base;
  }

  let state = loadState();
  let saveTimer = null;
  let toastTimer = null;
  let currentPayload = null;

  const els = {
    typeChips: $('type-chips'),
    form: $('dynamic-form'),
    presets: $('presets'),
    fgModeButtons: Array.prototype.slice.call(document.querySelectorAll('[data-fg-mode]')),
    fgColor: $('fg-color'),
    fgColorRow: $('fg-single'),
    gradOpts: $('fg-gradient'),
    gradFrom: $('grad-from'),
    gradTo: $('grad-to'),
    gradType: $('grad-type'),
    gradAngle: $('grad-angle'),
    gradAngleVal: $('grad-angle-val'),
    gradAngleWrap: $('grad-angle-wrap'),
    eyeCustom: $('eye-custom'),
    eyeColor: $('eye-color'),
    eyeColorWrap: $('eye-color-wrap'),
    bgColor: $('bg-color'),
    bodyShape: $('body-shape'),
    eyeFrame: $('eye-frame'),
    eyeBall: $('eye-ball'),
    ecc: $('ecc'),
    logoDrop: $('logo-drop'),
    logoFile: $('logo-file'),
    logoCurrent: $('logo-current'),
    logoThumb: $('logo-thumb'),
    logoName: $('logo-name'),
    logoRemove: $('logo-remove'),
    logoOpts: $('logo-opts'),
    logoSize: $('logo-size'),
    logoSizeVal: $('logo-size-val'),
    logoBacking: $('logo-backing'),
    logoError: $('logo-error'),
    eccLogoHint: $('ecc-logo-hint'),
    preview: $('qr-preview'),
    previewEmpty: $('preview-empty'),
    previewEmptyText: $('preview-empty-text'),
    qrMeta: $('qr-meta'),
    contrastBox: $('contrast-box'),
    contrastText: $('contrast-text'),
    contrastNote: $('contrast-note'),
    exportSize: $('export-size'),
    downloadPng: $('download-png'),
    downloadSvg: $('download-svg'),
    downloadPdf: $('download-pdf'),
    resetBtn: $('reset-btn'),
    toast: $('toast')
  };

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove('show');
    }, 2800);
  }

  function scheduleSave() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveState, 250);
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      try {
        const copy = Object.assign({}, state, { logo: Object.assign({}, state.logo, { dataUrl: '', name: '' }) });
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
      } catch (innerError) {
        /* storage is optional */
      }
    }
  }

  function renderTypeChips() {
    if (!els.typeChips) return;
    els.typeChips.innerHTML = '';
    window.QRPayload.TYPES.forEach(function (type) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'type-chip' + (state.type === type.id ? ' active' : '');
      button.textContent = type.label;
      button.setAttribute('aria-pressed', state.type === type.id ? 'true' : 'false');
      button.addEventListener('click', function () {
        if (state.type === type.id) return;
        state.type = type.id;
        if (!state.values[type.id]) state.values[type.id] = {};
        renderTypeChips();
        renderForm();
        renderPreview();
        scheduleSave();
      });
      els.typeChips.appendChild(button);
    });
  }

  function renderForm() {
    if (!els.form) return;
    const type = window.QRPayload.getType(state.type);
    if (!state.values[type.id]) state.values[type.id] = {};
    const values = state.values[type.id];
    els.form.innerHTML = '';

    type.fields.forEach(function (f) {
      const fieldEl = document.createElement('label');
      fieldEl.className = 'field' + (f.wide ? ' wide' : '');
      if (f.type === 'checkbox') fieldEl.classList.add('check-row');

      const controlId = 'field-' + type.id + '-' + f.name;
      let control;

      if (f.type === 'checkbox') {
        control = document.createElement('input');
        control.type = 'checkbox';
        control.id = controlId;
        control.checked = values[f.name] !== undefined ? Boolean(values[f.name]) : Boolean(f.defaultValue);
        control.addEventListener('change', function () {
          values[f.name] = control.checked;
          renderPreview();
          scheduleSave();
        });
        const text = document.createElement('span');
        text.textContent = f.label;
        fieldEl.appendChild(control);
        fieldEl.appendChild(text);
        els.form.appendChild(fieldEl);
        return;
      }

      const label = document.createElement('span');
      label.className = 'field-label';
      label.textContent = f.label;
      fieldEl.appendChild(label);

      if (f.type === 'select') {
        control = document.createElement('select');
        control.id = controlId;
        (f.options || []).forEach(function (opt) {
          const option = document.createElement('option');
          option.value = opt.value;
          option.textContent = opt.label;
          control.appendChild(option);
        });
        const current = values[f.name] !== undefined ? values[f.name] : f.defaultValue;
        control.value = (f.options || []).some(function (o) { return o.value === current; }) ? current : (f.options && f.options[0] ? f.options[0].value : '');
        values[f.name] = control.value;
        control.addEventListener('change', function () {
          values[f.name] = control.value;
          renderPreview();
          scheduleSave();
        });
      } else if (f.type === 'textarea') {
        control = document.createElement('textarea');
        control.id = controlId;
        control.rows = 3;
        control.placeholder = f.placeholder || '';
        control.value = values[f.name] !== undefined ? values[f.name] : '';
        control.addEventListener('input', function () {
          values[f.name] = control.value;
          renderPreview();
          scheduleSave();
        });
      } else {
        control = document.createElement('input');
        control.type = f.type || 'text';
        control.id = controlId;
        control.placeholder = f.placeholder || '';
        control.value = values[f.name] !== undefined ? values[f.name] : '';
        if (['url', 'email', 'tel', 'text'].indexOf(control.type) !== -1) {
          control.autocomplete = 'off';
          control.spellcheck = false;
        }
        control.addEventListener('input', function () {
          values[f.name] = control.value;
          renderPreview();
          scheduleSave();
        });
      }
      control.name = f.name;
      fieldEl.appendChild(control);
      els.form.appendChild(fieldEl);
    });
  }

  function presetMatches(preset) {
    return Object.keys(preset.design).every(function (key) {
      return state.design[key] === preset.design[key];
    });
  }

  function renderPresets() {
    if (!els.presets) return;
    els.presets.innerHTML = '';
    PRESETS.forEach(function (preset) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'preset' + (presetMatches(preset) ? ' active' : '');
      button.title = 'Vorlage ' + preset.name + ' anwenden';
      const swatch = document.createElement('span');
      swatch.className = 'preset-swatch';
      swatch.style.background = 'linear-gradient(135deg, ' + preset.swatch[0] + ' 0 50%, ' + preset.swatch[1] + ' 50% 100%)';
      const name = document.createElement('span');
      name.textContent = preset.name;
      button.appendChild(swatch);
      button.appendChild(name);
      button.addEventListener('click', function () {
        const ecc = state.design.ecc;
        state.design = Object.assign({}, window.QRRender.DEFAULT_DESIGN, preset.design, { ecc: ecc });
        syncDesignControls();
        renderPreview();
        scheduleSave();
      });
      els.presets.appendChild(button);
    });
  }

  function syncDesignControls() {
    const d = state.design;
    els.fgModeButtons.forEach(function (button) {
      const active = button.dataset.fgMode === d.fgMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    els.fgColorRow.hidden = d.fgMode !== 'single';
    els.gradOpts.hidden = d.fgMode !== 'gradient';
    els.fgColor.value = d.fgColor;
    els.gradFrom.value = d.gradFrom;
    els.gradTo.value = d.gradTo;
    els.gradType.value = d.gradType;
    els.gradAngle.value = d.gradAngle;
    els.gradAngleVal.textContent = d.gradAngle + '°';
    els.gradAngleWrap.hidden = d.gradType === 'radial';
    els.eyeCustom.checked = Boolean(d.eyeCustom);
    els.eyeColor.value = d.eyeColor;
    els.eyeColorWrap.hidden = !d.eyeCustom;
    els.bgColor.value = d.bgColor;
    els.bodyShape.value = d.bodyShape;
    els.eyeFrame.value = d.eyeFrame;
    els.eyeBall.value = d.eyeBall;
    els.ecc.value = d.ecc;
    Array.prototype.slice.call(els.presets.querySelectorAll('.preset')).forEach(function (button, index) {
      button.classList.toggle('active', presetMatches(PRESETS[index]));
    });
  }

  function syncLogoControls() {
    const hasLogo = Boolean(state.logo.dataUrl);
    els.logoCurrent.hidden = !hasLogo;
    els.logoOpts.hidden = !hasLogo;
    if (hasLogo) {
      els.logoThumb.src = state.logo.dataUrl;
      els.logoName.textContent = state.logo.name || 'Logo';
    } else {
      els.logoThumb.removeAttribute('src');
      els.logoName.textContent = '';
      els.logoFile.value = '';
    }
    els.logoSize.value = state.logo.size;
    els.logoSizeVal.textContent = state.logo.size + ' %';
    els.logoBacking.checked = state.logo.backing;
    els.eccLogoHint.hidden = !hasLogo || ['L', 'M'].indexOf(state.design.ecc) === -1;
  }

  function updateContrast() {
    const info = window.QRRender.analyzeContrast(state.design);
    const ratioText = info.ratio.toFixed(1).replace('.', ',') + ':1';
    const labels = { good: 'Kontrast gut', medium: 'Kontrast mittel', low: 'Kontrast zu gering' };
    els.contrastBox.dataset.level = info.level;
    els.contrastText.textContent = labels[info.level] + ' (' + ratioText + ')';
    let note = '';
    if (info.level === 'low') {
      note = 'Der Code könnte von Scannern schlecht erkannt werden. Bitte Vordergrund und Hintergrund stärker unterscheiden.';
    } else if (info.inverted) {
      note = 'Heller Code auf dunklem Hintergrund: Manche Scanner lesen das schlechter. Dunkel auf hell ist sicherer.';
    } else if (info.level === 'medium') {
      note = 'Für gedruckte Codes ist ein höherer Kontrast empfehlenswert.';
    }
    els.contrastNote.textContent = note;
    els.contrastNote.hidden = !note;
  }

  function setDownloadsEnabled(enabled) {
    [els.downloadPng, els.downloadSvg, els.downloadPdf].forEach(function (button) {
      button.disabled = !enabled;
    });
  }

  function showPreviewError(message) {
    currentPayload = null;
    els.preview.innerHTML = '';
    els.preview.hidden = true;
    els.previewEmpty.hidden = false;
    els.previewEmptyText.textContent = message;
    els.qrMeta.textContent = 'Kein QR-Code';
    setDownloadsEnabled(false);
    updateContrast();
  }

  function renderPreview() {
    const payload = window.QRPayload.build(state.type, state.values[state.type] || {});
    if (!payload.ok) {
      showPreviewError(payload.error || 'Bitte die Eingaben prüfen.');
      return;
    }
    let rendered;
    try {
      rendered = window.QRRender.renderSVG(payload.data, { design: state.design, logo: state.logo }, 0);
    } catch (error) {
      const tooLong = error && /overflow/i.test(String(error.message || error));
      showPreviewError(tooLong ? 'Der Inhalt ist für einen QR-Code zu lang. Bitte kürze die Eingabe.' : 'Der QR-Code konnte nicht erstellt werden.');
      return;
    }
    currentPayload = payload;
    els.preview.innerHTML = rendered.svg;
    els.preview.hidden = false;
    els.previewEmpty.hidden = true;
    const bytes = new TextEncoder().encode(payload.data).length;
    els.qrMeta.textContent = 'Version ' + rendered.version + ' · ' + rendered.count + ' × ' + rendered.count + ' Module · ' + bytes + ' Byte';
    setDownloadsEnabled(true);
    updateContrast();
    els.eccLogoHint.hidden = !state.logo.dataUrl || ['L', 'M'].indexOf(state.design.ecc) === -1;
  }

  function bindDesignControls() {
    els.fgModeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        state.design.fgMode = button.dataset.fgMode;
        syncDesignControls();
        renderPreview();
        scheduleSave();
      });
    });
    els.fgColor.addEventListener('input', function () {
      state.design.fgColor = els.fgColor.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.gradFrom.addEventListener('input', function () {
      state.design.gradFrom = els.gradFrom.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.gradTo.addEventListener('input', function () {
      state.design.gradTo = els.gradTo.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.gradType.addEventListener('change', function () {
      state.design.gradType = els.gradType.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.gradAngle.addEventListener('input', function () {
      state.design.gradAngle = Number(els.gradAngle.value);
      els.gradAngleVal.textContent = state.design.gradAngle + '°';
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.eyeCustom.addEventListener('change', function () {
      state.design.eyeCustom = els.eyeCustom.checked;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.eyeColor.addEventListener('input', function () {
      state.design.eyeColor = els.eyeColor.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.bgColor.addEventListener('input', function () {
      state.design.bgColor = els.bgColor.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.bodyShape.addEventListener('change', function () {
      state.design.bodyShape = els.bodyShape.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.eyeFrame.addEventListener('change', function () {
      state.design.eyeFrame = els.eyeFrame.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.eyeBall.addEventListener('change', function () {
      state.design.eyeBall = els.eyeBall.value;
      syncDesignControls();
      renderPreview();
      scheduleSave();
    });
    els.ecc.addEventListener('change', function () {
      state.design.ecc = els.ecc.value;
      syncLogoControls();
      renderPreview();
      scheduleSave();
    });
    els.exportSize.addEventListener('change', function () {
      state.exportSize = Number(els.exportSize.value) || 512;
      scheduleSave();
    });
  }

  function setLogoError(message) {
    els.logoError.textContent = message || '';
    els.logoError.hidden = !message;
  }

  function looksLikeAllowedLogo(file) {
    if (ALLOWED_LOGO_TYPES.indexOf(file.type) !== -1) return true;
    return /\.(png|jpe?g|gif|svg)$/i.test(file.name || '');
  }

  function handleLogoFile(file) {
    if (!file) return;
    if (!looksLikeAllowedLogo(file)) {
      setLogoError('Bitte eine Datei im Format PNG, JPG, GIF oder SVG wählen.');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError('Die Datei ist zu groß. Maximal 2 MB erlaubt.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      state.logo.dataUrl = String(reader.result || '');
      state.logo.name = file.name || 'Logo';
      let raised = false;
      if (['L', 'M'].indexOf(state.design.ecc) !== -1) {
        state.design.ecc = 'H';
        raised = true;
      }
      setLogoError('');
      syncDesignControls();
      syncLogoControls();
      renderPreview();
      scheduleSave();
      showToast(raised ? 'Logo hinzugefügt – Fehlerkorrektur auf H erhöht.' : 'Logo hinzugefügt.');
    };
    reader.onerror = function () {
      setLogoError('Die Datei konnte nicht gelesen werden.');
    };
    reader.readAsDataURL(file);
  }

  function bindLogoControls() {
    els.logoFile.addEventListener('change', function () {
      handleLogoFile(els.logoFile.files && els.logoFile.files[0]);
    });
    ['dragenter', 'dragover'].forEach(function (name) {
      els.logoDrop.addEventListener(name, function (event) {
        event.preventDefault();
        els.logoDrop.classList.add('dragover');
      });
    });
    ['dragleave', 'dragend', 'drop'].forEach(function (name) {
      els.logoDrop.addEventListener(name, function (event) {
        event.preventDefault();
        els.logoDrop.classList.remove('dragover');
      });
    });
    els.logoDrop.addEventListener('drop', function (event) {
      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) handleLogoFile(files[0]);
    });
    els.logoRemove.addEventListener('click', function () {
      state.logo.dataUrl = '';
      state.logo.name = '';
      setLogoError('');
      syncLogoControls();
      renderPreview();
      scheduleSave();
      showToast('Logo entfernt.');
    });
    els.logoSize.addEventListener('input', function () {
      state.logo.size = Number(els.logoSize.value);
      els.logoSizeVal.textContent = state.logo.size + ' %';
      renderPreview();
      scheduleSave();
    });
    els.logoBacking.addEventListener('change', function () {
      state.logo.backing = els.logoBacking.checked;
      renderPreview();
      scheduleSave();
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function handleDownload(format) {
    if (!currentPayload) return;
    const size = EXPORT_SIZES.indexOf(Number(state.exportSize)) !== -1 ? Number(state.exportSize) : 512;
    const options = { design: state.design, logo: state.logo };
    let blob;
    try {
      if (format === 'png') {
        blob = window.QRRender.exportPng(currentPayload.data, options, size);
      } else if (format === 'svg') {
        blob = window.QRRender.exportSvg(currentPayload.data, options, size);
      } else {
        blob = window.QRRender.exportPdf(currentPayload.data, options, size);
      }
    } catch (error) {
      showToast('Der Export ist fehlgeschlagen.');
      return;
    }
    Promise.resolve(blob).then(function (result) {
      downloadBlob(result, 'qr-' + state.type + '-' + size + '.' + format);
      showToast(format.toUpperCase() + '-Datei erstellt (' + size + ' px).');
    }).catch(function (error) {
      showToast(error && error.message ? error.message : 'Der Export ist fehlgeschlagen.');
    });
  }

  function bindExportControls() {
    els.exportSize.innerHTML = '';
    EXPORT_SIZES.forEach(function (size) {
      const option = document.createElement('option');
      option.value = String(size);
      option.textContent = size + ' × ' + size + ' px';
      els.exportSize.appendChild(option);
    });
    els.exportSize.value = String(state.exportSize);
    els.downloadPng.addEventListener('click', function () { handleDownload('png'); });
    els.downloadSvg.addEventListener('click', function () { handleDownload('svg'); });
    els.downloadPdf.addEventListener('click', function () { handleDownload('pdf'); });
  }

  function resetAll() {
    state = makeDefaultState();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch (error) { /* ignore */ }
    renderTypeChips();
    renderForm();
    renderPresets();
    syncDesignControls();
    syncLogoControls();
    els.exportSize.value = String(state.exportSize);
    setLogoError('');
    renderPreview();
    showToast('Einstellungen zurückgesetzt.');
  }

  function init() {
    renderTypeChips();
    renderForm();
    renderPresets();
    syncDesignControls();
    syncLogoControls();
    bindDesignControls();
    bindLogoControls();
    bindExportControls();
    els.resetBtn.addEventListener('click', resetAll);
    renderPreview();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
