(function (global) {
  'use strict';

  const MARGIN = 4;
  const qrFactory = global.qrcode;
  if (qrFactory && qrFactory.stringToBytesFuncs && qrFactory.stringToBytesFuncs['UTF-8']) {
    qrFactory.stringToBytes = qrFactory.stringToBytesFuncs['UTF-8'];
  }

  const DEFAULT_DESIGN = {
    fgMode: 'single',
    fgColor: '#111827',
    gradFrom: '#2563eb',
    gradTo: '#7e22ce',
    gradType: 'linear',
    gradAngle: 45,
    eyeCustom: true,
    eyeColor: '#0f766e',
    bgColor: '#ffffff',
    bodyShape: 'rounded',
    eyeFrame: 'rounded',
    eyeBall: 'rounded',
    ecc: 'M'
  };

  const DEFAULT_LOGO = {
    dataUrl: '',
    name: '',
    size: 22,
    backing: true
  };

  function fmt(value) {
    const rounded = Math.round(value * 1000) / 1000;
    return String(rounded);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function escapeAttr(value) {
    return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function hexToRgb(hex) {
    let value = String(hex || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(value)) {
      value = '#' + value[1] + value[1] + value[2] + value[2] + value[3] + value[3];
    }
    const match = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(value);
    if (!match) return null;
    return [parseInt(match[1], 16), parseInt(match[2], 16), parseInt(match[3], 16)];
  }

  function colorOrFallback(value, fallback) {
    return hexToRgb(value) ? value : fallback;
  }

  function relativeLuminance(rgb) {
    const channels = rgb.map(function (channel) {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  }

  function contrastRatio(hexA, hexB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    if (!a || !b) return 0;
    const la = relativeLuminance(a);
    const lb = relativeLuminance(b);
    const lighter = Math.max(la, lb);
    const darker = Math.min(la, lb);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function analyzeContrast(design) {
    const d = Object.assign({}, DEFAULT_DESIGN, design || {});
    const bg = colorOrFallback(d.bgColor, '#ffffff');
    let colors = d.fgMode === 'gradient'
      ? [colorOrFallback(d.gradFrom, '#2563eb'), colorOrFallback(d.gradTo, '#7e22ce')]
      : [colorOrFallback(d.fgColor, '#111827')];
    if (d.eyeCustom) colors.push(colorOrFallback(d.eyeColor, '#0f766e'));
    const ratios = colors.map(function (color) { return contrastRatio(color, bg); });
    const ratio = Math.min.apply(null, ratios);
    const bgLum = relativeLuminance(hexToRgb(bg));
    const inverted = colors.every(function (color) { return relativeLuminance(hexToRgb(color)) > bgLum; });
    const level = ratio >= 4.5 ? 'good' : ratio >= 3 ? 'medium' : 'low';
    return { ratio: ratio, level: level, inverted: inverted };
  }

  function buildMatrix(text, ecc) {
    if (!qrFactory) throw new Error('Die QR-Bibliothek wurde nicht geladen.');
    const level = /^[LMQH]$/.test(ecc) ? ecc : 'M';
    const qr = qrFactory(0, level);
    qr.addData(text, 'Byte');
    qr.make();
    const count = qr.getModuleCount();
    return {
      count: count,
      total: count + MARGIN * 2,
      version: Math.floor((count - 17) / 4),
      isDark: function (row, col) { return qr.isDark(row, col); }
    };
  }

  function normalizeOptions(options) {
    const opts = options || {};
    const design = Object.assign({}, DEFAULT_DESIGN, opts.design || {});
    const logo = Object.assign({}, DEFAULT_LOGO, opts.logo || {});
    design.bgColor = colorOrFallback(design.bgColor, '#ffffff');
    design.fgColor = colorOrFallback(design.fgColor, '#111827');
    design.gradFrom = colorOrFallback(design.gradFrom, '#2563eb');
    design.gradTo = colorOrFallback(design.gradTo, '#7e22ce');
    design.eyeColor = colorOrFallback(design.eyeColor, '#0f766e');
    if (!/^[LMQH]$/.test(design.ecc)) design.ecc = 'M';
    if (!/^(single|gradient)$/.test(design.fgMode)) design.fgMode = 'single';
    if (!/^(linear|radial)$/.test(design.gradType)) design.gradType = 'linear';
    if (!/^(square|rounded|dots|diamond)$/.test(design.bodyShape)) design.bodyShape = 'square';
    if (!/^(square|rounded|circle)$/.test(design.eyeFrame)) design.eyeFrame = 'square';
    if (!/^(square|rounded|circle|diamond)$/.test(design.eyeBall)) design.eyeBall = 'square';
    design.gradAngle = Number(design.gradAngle);
    if (!isFinite(design.gradAngle)) design.gradAngle = 45;
    logo.size = clamp(Number(logo.size) || 22, 10, 34);
    logo.backing = logo.backing !== false;
    if (!logo.dataUrl || typeof logo.dataUrl !== 'string') {
      logo.dataUrl = '';
      logo.name = '';
    }
    return { design: design, logo: logo };
  }

  function gradientPoints(design, total) {
    const cx = total / 2;
    const cy = total / 2;
    if (design.gradType === 'radial') {
      return { type: 'radial', cx: cx, cy: cy, r: total * 0.62 };
    }
    const rad = design.gradAngle * Math.PI / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const half = total / 2;
    return {
      type: 'linear',
      x1: cx - dx * half,
      y1: cy - dy * half,
      x2: cx + dx * half,
      y2: cy + dy * half
    };
  }

  function logoGeometry(matrix, logo) {
    if (!logo.dataUrl) return null;
    const total = matrix.total;
    const size = matrix.count * (logo.size / 100);
    const pad = Math.max(0.45, size * 0.08);
    const boxX = (total - size) / 2;
    const boxY = (total - size) / 2;
    const clearSize = size + pad * 2;
    return {
      size: size,
      pad: pad,
      boxX: boxX,
      boxY: boxY,
      clearX: boxX - pad,
      clearY: boxY - pad,
      clearSize: clearSize,
      radius: Math.max(0.35, pad * 0.75)
    };
  }

  function insideFinder(row, col, count) {
    return (row < 7 && col < 7) || (row < 7 && col >= count - 7) || (row >= count - 7 && col < 7);
  }

  function insideClearArea(row, col, matrix, geom) {
    if (!geom) return false;
    const center = matrix.total / 2;
    const pc = MARGIN + col + 0.5;
    const pr = MARGIN + row + 0.5;
    const half = geom.clearSize / 2;
    return Math.abs(pc - center) < half && Math.abs(pr - center) < half;
  }

  function roundedRectPath(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    return 'M ' + fmt(x + radius) + ' ' + fmt(y) +
      ' H ' + fmt(x + w - radius) +
      ' Q ' + fmt(x + w) + ' ' + fmt(y) + ' ' + fmt(x + w) + ' ' + fmt(y + radius) +
      ' V ' + fmt(y + h - radius) +
      ' Q ' + fmt(x + w) + ' ' + fmt(y + h) + ' ' + fmt(x + w - radius) + ' ' + fmt(y + h) +
      ' H ' + fmt(x + radius) +
      ' Q ' + fmt(x) + ' ' + fmt(y + h) + ' ' + fmt(x) + ' ' + fmt(y + h - radius) +
      ' V ' + fmt(y + radius) +
      ' Q ' + fmt(x) + ' ' + fmt(y) + ' ' + fmt(x + radius) + ' ' + fmt(y) + ' Z';
  }

  function circleSubPath(cx, cy, r) {
    return 'M ' + fmt(cx - r) + ' ' + fmt(cy) +
      ' a ' + fmt(r) + ' ' + fmt(r) + ' 0 1 0 ' + fmt(2 * r) + ' 0' +
      ' a ' + fmt(r) + ' ' + fmt(r) + ' 0 1 0 ' + fmt(-2 * r) + ' 0 Z';
  }

  function eyeFramePath(shape, x, y) {
    if (shape === 'circle') {
      return circleSubPath(x + 3.5, y + 3.5, 3.5) + ' ' + circleSubPath(x + 3.5, y + 3.5, 2.5);
    }
    if (shape === 'rounded') {
      return roundedRectPath(x, y, 7, 7, 1.55) + ' ' + roundedRectPath(x + 1, y + 1, 5, 5, 0.8);
    }
    return 'M ' + fmt(x) + ' ' + fmt(y) + ' h 7 v 7 h -7 Z M ' + fmt(x + 1) + ' ' + fmt(y + 1) + ' v 5 h 5 v -5 Z';
  }

  function eyeBallSvg(shape, x, y) {
    const bx = x + 2;
    const by = y + 2;
    if (shape === 'circle') {
      return '<circle cx="' + fmt(x + 3.5) + '" cy="' + fmt(y + 3.5) + '" r="1.5"/>';
    }
    if (shape === 'diamond') {
      return '<path d="M ' + fmt(x + 3.5) + ' ' + fmt(y + 1.8) +
        ' L ' + fmt(x + 5.2) + ' ' + fmt(y + 3.5) +
        ' L ' + fmt(x + 3.5) + ' ' + fmt(y + 5.2) +
        ' L ' + fmt(x + 1.8) + ' ' + fmt(y + 3.5) + ' Z"/>';
    }
    if (shape === 'rounded') {
      return '<rect x="' + fmt(bx) + '" y="' + fmt(by) + '" width="3" height="3" rx="0.9"/>';
    }
    return '<rect x="' + fmt(bx) + '" y="' + fmt(by) + '" width="3" height="3"/>';
  }

  function bodySvg(shape, x, y) {
    if (shape === 'dots') {
      return '<circle cx="' + fmt(x + 0.5) + '" cy="' + fmt(y + 0.5) + '" r="0.46"/>';
    }
    if (shape === 'rounded') {
      return '<rect x="' + fmt(x + 0.05) + '" y="' + fmt(y + 0.05) + '" width="0.9" height="0.9" rx="0.28"/>';
    }
    if (shape === 'diamond') {
      return '<path d="M ' + fmt(x + 0.5) + ' ' + fmt(y + 0.02) +
        ' L ' + fmt(x + 0.98) + ' ' + fmt(y + 0.5) +
        ' L ' + fmt(x + 0.5) + ' ' + fmt(y + 0.98) +
        ' L ' + fmt(x + 0.02) + ' ' + fmt(y + 0.5) + ' Z"/>';
    }
    return '<rect x="' + fmt(x - 0.01) + '" y="' + fmt(y - 0.01) + '" width="1.02" height="1.02"/>';
  }

  function renderSVG(text, options, size) {
    const norm = normalizeOptions(options);
    const design = norm.design;
    const logo = norm.logo;
    const matrix = buildMatrix(text, design.ecc);
    const count = matrix.count;
    const total = matrix.total;
    const geom = logoGeometry(matrix, logo);
    const useGradient = design.fgMode === 'gradient';
    const fgFill = useGradient ? 'url(#qrc-fg)' : design.fgColor;
    const eyeFill = design.eyeCustom ? design.eyeColor : fgFill;

    let defs = '';
    if (useGradient) {
      const gp = gradientPoints(design, total);
      if (gp.type === 'radial') {
        defs = '<radialGradient id="qrc-fg" gradientUnits="userSpaceOnUse" cx="' + fmt(gp.cx) + '" cy="' + fmt(gp.cy) + '" r="' + fmt(gp.r) + '">' +
          '<stop offset="0" stop-color="' + design.gradFrom + '"/>' +
          '<stop offset="1" stop-color="' + design.gradTo + '"/></radialGradient>';
      } else {
        defs = '<linearGradient id="qrc-fg" gradientUnits="userSpaceOnUse" x1="' + fmt(gp.x1) + '" y1="' + fmt(gp.y1) + '" x2="' + fmt(gp.x2) + '" y2="' + fmt(gp.y2) + '">' +
          '<stop offset="0" stop-color="' + design.gradFrom + '"/>' +
          '<stop offset="1" stop-color="' + design.gradTo + '"/></linearGradient>';
      }
    }

    const parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '"' +
      (size ? ' width="' + Math.round(size) + '" height="' + Math.round(size) + '"' : ' width="100%" height="100%"') +
      ' role="img" aria-label="QR-Code">');
    if (defs) parts.push('<defs>' + defs + '</defs>');
    parts.push('<rect width="' + total + '" height="' + total + '" fill="' + design.bgColor + '"/>');

    const body = [];
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (!matrix.isDark(row, col)) continue;
        if (insideFinder(row, col, count)) continue;
        if (logo.dataUrl && logo.backing && insideClearArea(row, col, matrix, geom)) continue;
        body.push(bodySvg(design.bodyShape, MARGIN + col, MARGIN + row));
      }
    }
    parts.push('<g fill="' + fgFill + '">' + body.join('') + '</g>');

    const eyes = [];
    const origins = [[0, 0], [count - 7, 0], [0, count - 7]];
    origins.forEach(function (origin) {
      const x = MARGIN + origin[0];
      const y = MARGIN + origin[1];
      eyes.push('<path fill-rule="evenodd" d="' + eyeFramePath(design.eyeFrame, x, y) + '"/>');
      eyes.push(eyeBallSvg(design.eyeBall, x, y));
    });
    parts.push('<g fill="' + eyeFill + '">' + eyes.join('') + '</g>');

    if (geom) {
      if (logo.backing) {
        parts.push('<rect x="' + fmt(geom.clearX) + '" y="' + fmt(geom.clearY) + '" width="' + fmt(geom.clearSize) +
          '" height="' + fmt(geom.clearSize) + '" rx="' + fmt(geom.radius) + '" fill="' + design.bgColor + '"/>');
      }
      parts.push('<image href="' + escapeAttr(logo.dataUrl) + '" x="' + fmt(geom.boxX) + '" y="' + fmt(geom.boxY) +
        '" width="' + fmt(geom.size) + '" height="' + fmt(geom.size) + '" preserveAspectRatio="xMidYMid meet"/>');
    }
    parts.push('</svg>');
    return { svg: parts.join(''), count: count, total: total, version: matrix.version };
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Das Logo konnte nicht geladen werden.')); };
      img.src = src;
    });
  }

  function roundRectCanvas(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function circleSubPathCanvas(ctx, cx, cy, r) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, false);
    ctx.closePath();
  }

  function makeCanvasFill(ctx, design, total, k) {
    if (design.fgMode !== 'gradient') return design.fgColor;
    const gp = gradientPoints(design, total);
    if (gp.type === 'radial') {
      const grad = ctx.createRadialGradient(gp.cx * k, gp.cy * k, 0, gp.cx * k, gp.cy * k, gp.r * k);
      grad.addColorStop(0, design.gradFrom);
      grad.addColorStop(1, design.gradTo);
      return grad;
    }
    const grad = ctx.createLinearGradient(gp.x1 * k, gp.y1 * k, gp.x2 * k, gp.y2 * k);
    grad.addColorStop(0, design.gradFrom);
    grad.addColorStop(1, design.gradTo);
    return grad;
  }

  async function drawCanvas(canvas, text, options, size) {
    const norm = normalizeOptions(options);
    const design = norm.design;
    const logo = norm.logo;
    const matrix = buildMatrix(text, design.ecc);
    const count = matrix.count;
    const total = matrix.total;
    const geom = logoGeometry(matrix, logo);
    const pixel = Math.max(64, Math.round(size));
    canvas.width = pixel;
    canvas.height = pixel;
    const ctx = canvas.getContext('2d');
    const k = pixel / total;
    const px = function (value) { return value * k; };

    ctx.fillStyle = design.bgColor;
    ctx.fillRect(0, 0, pixel, pixel);

    const fgFill = makeCanvasFill(ctx, design, total, k);
    const eyeFill = design.eyeCustom ? design.eyeColor : fgFill;

    ctx.fillStyle = fgFill;
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (!matrix.isDark(row, col)) continue;
        if (insideFinder(row, col, count)) continue;
        if (logo.dataUrl && logo.backing && insideClearArea(row, col, matrix, geom)) continue;
        const x = MARGIN + col;
        const y = MARGIN + row;
        if (design.bodyShape === 'dots') {
          ctx.beginPath();
          ctx.arc(px(x + 0.5), px(y + 0.5), px(0.46), 0, Math.PI * 2);
          ctx.fill();
        } else if (design.bodyShape === 'rounded') {
          ctx.beginPath();
          roundRectCanvas(ctx, px(x + 0.05), px(y + 0.05), px(0.9), px(0.9), px(0.28));
          ctx.fill();
        } else if (design.bodyShape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(px(x + 0.5), px(y + 0.02));
          ctx.lineTo(px(x + 0.98), px(y + 0.5));
          ctx.lineTo(px(x + 0.5), px(y + 0.98));
          ctx.lineTo(px(x + 0.02), px(y + 0.5));
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(px(x - 0.01), px(y - 0.01), px(1.02), px(1.02));
        }
      }
    }

    ctx.fillStyle = eyeFill;
    const origins = [[0, 0], [count - 7, 0], [0, count - 7]];
    origins.forEach(function (origin) {
      const x = MARGIN + origin[0];
      const y = MARGIN + origin[1];
      ctx.beginPath();
      if (design.eyeFrame === 'circle') {
        circleSubPathCanvas(ctx, px(x + 3.5), px(y + 3.5), px(3.5));
        circleSubPathCanvas(ctx, px(x + 3.5), px(y + 3.5), px(2.5));
      } else if (design.eyeFrame === 'rounded') {
        roundRectCanvas(ctx, px(x), px(y), px(7), px(7), px(1.55));
        roundRectCanvas(ctx, px(x + 1), px(y + 1), px(5), px(5), px(0.8));
      } else {
        ctx.rect(px(x), px(y), px(7), px(7));
        ctx.rect(px(x + 1), px(y + 1), px(5), px(5));
      }
      ctx.fill('evenodd');

      if (design.eyeBall === 'circle') {
        ctx.beginPath();
        ctx.arc(px(x + 3.5), px(y + 3.5), px(1.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (design.eyeBall === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(px(x + 3.5), px(y + 1.8));
        ctx.lineTo(px(x + 5.2), px(y + 3.5));
        ctx.lineTo(px(x + 3.5), px(y + 5.2));
        ctx.lineTo(px(x + 1.8), px(y + 3.5));
        ctx.closePath();
        ctx.fill();
      } else if (design.eyeBall === 'rounded') {
        ctx.beginPath();
        roundRectCanvas(ctx, px(x + 2), px(y + 2), px(3), px(3), px(0.9));
        ctx.fill();
      } else {
        ctx.fillRect(px(x + 2), px(y + 2), px(3), px(3));
      }
    });

    if (geom) {
      if (logo.backing) {
        ctx.fillStyle = design.bgColor;
        ctx.beginPath();
        roundRectCanvas(ctx, px(geom.clearX), px(geom.clearY), px(geom.clearSize), px(geom.clearSize), px(geom.radius));
        ctx.fill();
      }
      const img = await loadImage(logo.dataUrl);
      const box = px(geom.size);
      const naturalW = img.naturalWidth || img.width || box;
      const naturalH = img.naturalHeight || img.height || box;
      const factor = Math.min(box / naturalW, box / naturalH);
      const drawW = naturalW * factor;
      const drawH = naturalH * factor;
      const drawX = px(geom.boxX) + (box - drawW) / 2;
      const drawY = px(geom.boxY) + (box - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }
    return { count: count, total: total, version: matrix.version };
  }

  async function exportPng(text, options, size) {
    const canvas = document.createElement('canvas');
    await drawCanvas(canvas, text, options, size);
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('Das PNG-Bild konnte nicht erstellt werden.'));
        }, 'image/png');
      } catch (error) {
        reject(new Error('Das PNG-Bild konnte nicht erstellt werden.'));
      }
    });
  }

  function exportSvg(text, options, size) {
    const result = renderSVG(text, options, size);
    return new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  function pdfColor(hex) {
    const rgb = hexToRgb(hex) || [0, 0, 0];
    return rgb.map(function (channel) { return (channel / 255).toFixed(3); }).join(' ');
  }

  function exportPdf(text, options, size) {
    const norm = normalizeOptions(options);
    const design = norm.design;
    const matrix = buildMatrix(text, design.ecc);
    const count = matrix.count;
    const total = matrix.total;
    const fg = design.fgMode === 'gradient' ? design.gradFrom : design.fgColor;
    const page = Math.max(72, Math.round((Number(size) || 512) * 72 / 96));
    const unit = page / total;
    const lines = ['q'];
    lines.push(pdfColor(design.bgColor) + ' rg');
    lines.push('0 0 ' + fmt(page) + ' ' + fmt(page) + ' re f');
    lines.push(pdfColor(fg) + ' rg');
    const rects = [];
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (!matrix.isDark(row, col)) continue;
        const x = (MARGIN + col) * unit;
        const y = page - (MARGIN + row + 1) * unit;
        rects.push(fmt(x) + ' ' + fmt(y) + ' ' + fmt(unit) + ' ' + fmt(unit) + ' re');
      }
    }
    lines.push(rects.join('\n'));
    lines.push('f');
    lines.push('Q');
    const content = lines.join('\n');

    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + fmt(page) + ' ' + fmt(page) + '] /Contents 4 0 R /Resources << >> >>',
      '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objects.forEach(function (body, index) {
      offsets.push(pdf.length);
      pdf += (index + 1) + ' 0 obj\n' + body + '\nendobj\n';
    });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objects.length + 1) + '\n';
    pdf += '0000000000 65535 f \n';
    offsets.forEach(function (offset) {
      pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
    });
    pdf += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    return new Blob([pdf], { type: 'application/pdf' });
  }

  global.QRRender = {
    MARGIN: MARGIN,
    DEFAULT_DESIGN: DEFAULT_DESIGN,
    DEFAULT_LOGO: DEFAULT_LOGO,
    normalizeOptions: normalizeOptions,
    analyzeContrast: analyzeContrast,
    contrastRatio: contrastRatio,
    buildMatrix: buildMatrix,
    renderSVG: renderSVG,
    drawCanvas: drawCanvas,
    exportPng: exportPng,
    exportSvg: exportSvg,
    exportPdf: exportPdf
  };
})(window);
