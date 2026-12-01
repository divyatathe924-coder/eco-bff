(() => {
  'use strict';

  // --- SECURITY & SANITIZATION HELPERS ---
  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const safeImg = (url) => {
    const u = String(url || '').trim();
    if (
      u.startsWith('/src/assets/') ||
      u.startsWith('/static/') ||
      u.startsWith('/media/') ||
      u.startsWith('data:image/')
    ) {
      return esc(u);
    }
    return '/src/assets/images/product_bamboo_bottle_1795621218143.jpg';
  };

  const FREE_SHIPPING_INR = 4999;
  const STANDARD_SHIPPING_INR = 199;
  const MAX_PRICE_INR = 15000;

  function fmtInr(v) {
    const n = Number(v || 0);
    if (!Number.isFinite(n)) return '₹0';
    const hasDec = Math.abs(n - Math.round(n)) >= 0.005;
    const absStr = Math.abs(n).toLocaleString('en-IN', {
      minimumFractionDigits: hasDec ? 2 : 0,
      maximumFractionDigits: hasDec ? 2 : 0,
    });
    return `${n < 0 ? '-' : ''}₹${absStr}`;
  }

  // --- SELECTIVE OBJECT-ONLY RECOLOR & LINEUP CROP ENGINE (1:1 PARITY WITH REACT) ---
  const MULTI_COLOR_CROPS = [
    ['colorful_ceramic_mugs_1795626659210', { mode: 'crop', cropsByName: { 'cobalt ocean': [0.02, 0.22, 0.36, 0.88], 'terracotta coral': [0.25, 0.32, 0.56, 0.88], 'marigold sun': [0.47, 0.34, 0.76, 0.88], 'botanical sage': [0.67, 0.32, 0.98, 0.88] }, cropsByIndex: [[0.02, 0.22, 0.36, 0.88], [0.25, 0.32, 0.56, 0.88], [0.47, 0.34, 0.76, 0.88], [0.67, 0.32, 0.98, 0.88]] }],
    ['colorful_lip_cheek_balms_1795626660076', { mode: 'crop', cropsByName: { 'coral pop': [0.11, 0.42, 0.48, 0.82], 'berry plum': [0.24, 0.28, 0.60, 0.68], 'rose petal': [0.42, 0.36, 0.78, 0.78], 'peach nectar': [0.50, 0.21, 0.86, 0.62] }, cropsByIndex: [[0.11, 0.42, 0.48, 0.82], [0.24, 0.28, 0.60, 0.68], [0.42, 0.36, 0.78, 0.78], [0.50, 0.21, 0.86, 0.62]] }],
    ['colorful_cotton_totes_1795626661448', { mode: 'crop', cropsByName: { 'saffron yellow': [0.03, 0.08, 0.34, 0.90], 'saffron gold': [0.03, 0.08, 0.34, 0.90], 'ocean teal': [0.26, 0.14, 0.56, 0.90], 'peacock teal': [0.26, 0.14, 0.56, 0.90], 'terracotta coral': [0.48, 0.14, 0.77, 0.90], 'madder coral': [0.48, 0.14, 0.77, 0.90], 'indigo cobalt': [0.68, 0.08, 0.98, 0.90], 'deep indigo': [0.68, 0.08, 0.98, 0.90] }, cropsByIndex: [[0.03, 0.08, 0.34, 0.90], [0.26, 0.14, 0.56, 0.90], [0.48, 0.14, 0.77, 0.90], [0.68, 0.08, 0.98, 0.90]] }],
    ['colorful_tinted_glass_bottles_1795626662095', { mode: 'crop', cropsByName: { 'emerald green': [0.03, 0.14, 0.32, 0.87], 'cobalt sapphire': [0.23, 0.13, 0.51, 0.87], 'sunset amber': [0.41, 0.14, 0.68, 0.87], 'rose quartz': [0.56, 0.14, 0.83, 0.87] }, cropsByIndex: [[0.03, 0.14, 0.32, 0.87], [0.23, 0.13, 0.51, 0.87], [0.41, 0.14, 0.68, 0.87], [0.56, 0.14, 0.83, 0.87]] }],
    ['colorful_woven_throws_1795626662381', { mode: 'crop', cropsByName: { 'marigold mustard': [0.02, 0.18, 0.35, 0.90], 'seafoam teal': [0.25, 0.18, 0.57, 0.90], 'terracotta clay': [0.46, 0.18, 0.77, 0.90], 'lavender mist': [0.66, 0.18, 0.98, 0.90] }, cropsByIndex: [[0.02, 0.18, 0.35, 0.90], [0.25, 0.18, 0.57, 0.90], [0.46, 0.18, 0.77, 0.90], [0.66, 0.18, 0.98, 0.90]] }],
    ['colorful_botanical_tea_tins_1795626662666', { mode: 'crop', cropsByName: { 'ceremonial matcha': [0.02, 0.17, 0.33, 0.89], 'matcha lime': [0.02, 0.17, 0.33, 0.89], 'crimson hibiscus': [0.24, 0.17, 0.55, 0.89], 'berry crimson': [0.24, 0.17, 0.55, 0.89], 'golden turmeric': [0.46, 0.17, 0.77, 0.89], 'ochre gold': [0.46, 0.17, 0.77, 0.89], 'butterfly pea blue': [0.67, 0.17, 0.98, 0.89], 'cobalt navy': [0.67, 0.17, 0.98, 0.89] }, cropsByIndex: [[0.02, 0.17, 0.33, 0.89], [0.24, 0.17, 0.55, 0.89], [0.46, 0.17, 0.77, 0.89], [0.67, 0.17, 0.98, 0.89]] }],
    ['colorful_facial_guasha_set_1795626663389', { mode: 'crop', cropsByName: { 'amethyst violet': [0.05, 0.21, 0.38, 0.87], 'rose quartz': [0.27, 0.21, 0.59, 0.87], 'emerald jade': [0.48, 0.21, 0.78, 0.87], 'golden citrine': [0.66, 0.21, 0.97, 0.87] }, cropsByIndex: [[0.05, 0.21, 0.38, 0.87], [0.27, 0.21, 0.59, 0.87], [0.48, 0.21, 0.78, 0.87], [0.66, 0.21, 0.97, 0.87]] }],
    ['colorful_soy_candle_trio_1795626664200', { mode: 'crop', cropsByName: { 'eucalyptus teal': [0.02, 0.16, 0.33, 0.89], 'lavender violet': [0.24, 0.16, 0.55, 0.89], 'sunset terracotta': [0.46, 0.16, 0.77, 0.89], 'citrus saffron': [0.67, 0.16, 0.98, 0.89] }, cropsByIndex: [[0.02, 0.16, 0.33, 0.89], [0.24, 0.16, 0.55, 0.89], [0.46, 0.16, 0.77, 0.89], [0.67, 0.16, 0.98, 0.89]] }],
  ];

  const SINGLE_PRODUCT_MASKS = [
    ['product_bamboo_bottle_1795621218143', { mode: 'mask', rois: [[0.50, 0.19, 0.77, 0.89]], excludeRois: [[0.51, 0.10, 0.76, 0.215]], hueRanges: [[68, 166]], minSat: 0.08, minLum: 0.14, maxLum: 0.86, lumStrength: 0.42 }],
    ['prod_copper_tumbler_1795624832907', { mode: 'mask', rois: [[0.49, 0.37, 0.74, 0.80]], excludeRois: [[0.49, 0.32, 0.74, 0.415]], hueRanges: [[345, 34]], minSat: 0.26, minLum: 0.16, maxLum: 0.82, lumStrength: 0.38 }],
    ['prod_linen_dress_1795624833524', { mode: 'mask', rois: [[0.05, 0.30, 0.70, 0.90]], excludeRois: [[0.61, 0.52, 0.96, 0.92]], hueRanges: [[342, 24]], minSat: 0.25, minLum: 0.18, maxLum: 0.82, lumStrength: 0.36 }],
    ['product_bento_lunchbox_1795624293327', { mode: 'mask', rois: [[0.14, 0.47, 0.86, 0.81]], excludeRois: [[0.16, 0.30, 0.84, 0.495]], hueRanges: [[68, 165]], minSat: 0.06, minLum: 0.14, maxLum: 0.84, lumStrength: 0.4 }],
    ['prod_cork_backpack_1795624835784', { mode: 'mask', rois: [[0.32, 0.15, 0.74, 0.83]], hueRanges: [[68, 165]], minSat: 0.08, minLum: 0.14, maxLum: 0.84, lumStrength: 0.38 }],
    ['prod_ceramic_diffuser_1795624837081', { mode: 'mask', rois: [[0.27, 0.40, 0.55, 0.63]], hueRanges: [[68, 165]], minSat: 0.07, minLum: 0.2, maxLum: 0.86, lumStrength: 0.38 }],
    ['beauty_jade_guasha_roller_1795623066968', { mode: 'mask', rois: [[0.20, 0.32, 0.92, 0.81]], hueRanges: [[66, 168]], minSat: 0.13, minLum: 0.14, maxLum: 0.85, lumStrength: 0.38 }],
    ['prod_rose_quartz_kit_1795624836229', { mode: 'mask', rois: [[0.10, 0.25, 0.85, 0.78]], excludeRois: [[0.0, 0.0, 1.0, 0.235]], hueRanges: [[315, 25]], minSat: 0.08, minLum: 0.38, maxLum: 0.9, lumStrength: 0.35 }],
    ['prod_facial_ice_globes_1795624836900', { mode: 'mask', rois: [[0.15, 0.41, 0.66, 0.75]], hueRanges: [[85, 172]], minSat: 0.16, minLum: 0.12, maxLum: 0.86, lumStrength: 0.36 }],
    ['product_hemp_overshirt_1795621219973', { mode: 'mask', rois: [[0.20, 0.21, 0.79, 0.77]], excludeRois: [[0.76, 0.30, 1.0, 0.90]], hueRanges: [[78, 165]], minSat: 0.11, minLum: 0.1, maxLum: 0.78, lumStrength: 0.38 }],
    ['category_bamboo_throw_1795623069011', { mode: 'mask', rois: [[0.38, 0.30, 0.89, 0.52]], hueRanges: [[68, 165]], minSat: 0.1, minLum: 0.16, maxLum: 0.82, lumStrength: 0.38 }],
    ['prod_waffle_towels_1795624837808', { mode: 'mask', rois: [[0.22, 0.30, 0.65, 0.77]], hueRanges: [[65, 165], [345, 32]], minSat: 0.11, minLum: 0.22, maxLum: 0.84, lumStrength: 0.36 }],
    ['prod_linen_sheets_1795624839215', { mode: 'mask', rois: [[0.0, 0.24, 0.99, 0.98]], excludeRois: [[0.42, 0.0, 0.65, 0.27], [0.69, 0.49, 0.84, 0.84]], hueRanges: [[68, 162]], minSat: 0.07, minLum: 0.22, maxLum: 0.86, lumStrength: 0.35 }],
    ['category_soy_candle_1795623067567', { mode: 'mask', rois: [[0.28, 0.45, 0.75, 0.82]], hueRanges: [[65, 165], [348, 30]], minSat: 0.13, minLum: 0.2, maxLum: 0.8, lumStrength: 0.38 }],
    ['beauty_mineral_lipstick_1795623065845', { mode: 'mask', rois: [[0.24, 0.20, 0.35, 0.39], [0.39, 0.20, 0.49, 0.46]], hueRanges: [[330, 26]], minSat: 0.18, minLum: 0.18, maxLum: 0.84, lumStrength: 0.36 }],
    ['product_clean_mascara_compact_1795624298256', { mode: 'mask', rois: [[0.53, 0.34, 0.92, 0.86]], hueRanges: [[332, 26]], minSat: 0.2, minLum: 0.16, maxLum: 0.84, lumStrength: 0.36 }],
    ['prod_bamboo_eyeshadow_1795624867333', { mode: 'mask', rois: [[0.15, 0.42, 0.53, 0.74]], hueRanges: [[308, 25]], minSat: 0.22, minLum: 0.16, maxLum: 0.84, lumStrength: 0.36 }],
    ['product_cork_yoga_set_1795624295288', { mode: 'mask', rois: [[0.45, 0.41, 0.91, 0.78]], hueRanges: [[64, 162]], minSat: 0.08, minLum: 0.18, maxLum: 0.84, lumStrength: 0.38 }],
    ['product_rose_clay_mask_1795624292983', { mode: 'mask', rois: [[0.25, 0.33, 0.58, 0.75], [0.70, 0.52, 0.94, 0.71]], hueRanges: [[316, 22]], minSat: 0.11, minLum: 0.34, maxLum: 0.88, lumStrength: 0.34 }],
    ['product_matcha_tea_1795621221141', { mode: 'mask', rois: [[0.15, 0.26, 0.41, 0.75]], excludeRois: [[0.17, 0.16, 0.40, 0.29]], hueRanges: [[64, 160]], minSat: 0.06, minLum: 0.16, maxLum: 0.85, lumStrength: 0.38 }],
    ['product_ceramic_planter_1795621220808', { mode: 'mask', rois: [[0.37, 0.56, 0.66, 0.87]], excludeRois: [[0.36, 0.42, 0.67, 0.575]], maxSat: 0.24, minLum: 0.44, maxLum: 0.92, lumStrength: 0.44, targetSatScale: 0.78 }],
    ['product_jute_tote_1795621219582', { mode: 'mask', rois: [[0.31, 0.36, 0.73, 0.77]], maxSat: 0.22, minLum: 0.56, maxLum: 0.94, lumStrength: 0.42, targetSatScale: 0.75 }],
    ['product_bamboo_cutlery_1795622643062', { mode: 'mask', rois: [[0.13, 0.32, 0.88, 0.88]], excludeRois: [[0.78, 0.0, 1.0, 0.62]], maxSat: 0.22, minLum: 0.64, maxLum: 0.92, lumStrength: 0.42, targetSatScale: 0.76 }],
  ];

  const recolorCache = new Map();
  const inFlightCache = new Map();

  function isMultiColorLineup(src) {
    return Boolean(src) && MULTI_COLOR_CROPS.some(([k]) => src.includes(k));
  }

  function findColorRule(src) {
    for (const [k, r] of MULTI_COLOR_CROPS) if (src.includes(k)) return r;
    for (const [k, r] of SINGLE_PRODUCT_MASKS) if (src.includes(k)) return r;
    return null;
  }

  function isOriginalColor(color) {
    if (!color) return true;
    return Math.abs(Number(color.hueRotate || 0)) < 0.01 && Math.abs((color.saturate ?? 1) - 1) < 0.02 && Math.abs((color.brightness ?? 1) - 1) < 0.02;
  }

  function hexToRgbJs(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return [45, 106, 79];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  function rgbToHslJs(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
      h /= 6;
    }
    return [h * 360, s, l];
  }

  function hslToRgbJs(hDeg, s, l) {
    const h = (((hDeg % 360) + 360) % 360) / 360;
    if (s <= 0.0001) {
      const v = Math.round(Math.max(0, Math.min(1, l)) * 255);
      return [v, v, v];
    }
    const hue2 = (p, q, t) => {
      let tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [Math.round(hue2(p, q, h + 1 / 3) * 255), Math.round(hue2(p, q, h) * 255), Math.round(hue2(p, q, h - 1 / 3) * 255)];
  }

  function smoothstepJs(e0, e1, x) {
    if (e1 <= e0) return x >= e1 ? 1 : 0;
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function boxWeightJs(nx, ny, box, feather) {
    const [x1, y1, x2, y2] = box;
    return Math.min(
      Math.min(smoothstepJs(x1 - feather, x1 + feather, nx), 1 - smoothstepJs(x2 - feather, x2 + feather, nx)),
      Math.min(smoothstepJs(y1 - feather, y1 + feather, ny), 1 - smoothstepJs(y2 - feather, y2 + feather, ny))
    );
  }

  function hueInRangesJs(hDeg, ranges, feather) {
    let best = 0;
    for (const [hMin, hMax] of ranges) {
      let dist = 0;
      if (hMin <= hMax) {
        if (hDeg < hMin) dist = hMin - hDeg;
        else if (hDeg > hMax) dist = hDeg - hMax;
      } else if (hDeg < hMin && hDeg > hMax) {
        dist = Math.min(hMin - hDeg, hDeg - hMax);
      }
      const w = dist === 0 ? 1 : Math.max(0, 1 - dist / feather);
      if (w > best) best = w;
    }
    return best;
  }

  function getRecoloredImageSrc(src, color, colorIndex = 0, highRes = false) {
    if (!src || !color) return Promise.resolve(src);
    const rule = findColorRule(src);
    if (!rule) return Promise.resolve(src);
    if (rule.mode === 'mask' && isOriginalColor(color)) return Promise.resolve(src);

    const cacheKey = `${src}::${color.name}::${color.hex}::${highRes ? 'hd' : 'sd'}`;
    if (recolorCache.has(cacheKey)) return Promise.resolve(recolorCache.get(cacheKey));
    if (inFlightCache.has(cacheKey)) return inFlightCache.get(cacheKey);

    const promise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          if (rule.mode === 'crop') {
            const box = rule.cropsByName[String(color.name || '').toLowerCase()] || rule.cropsByIndex[colorIndex % rule.cropsByIndex.length] || [0, 0, 1, 1];
            const [x1, y1, x2, y2] = box;
            let cw = (x2 - x1) * iw, ch = (y2 - y1) * ih;
            const cx = ((x1 + x2) / 2) * iw, cy = ((y1 + y2) / 2) * ih;
            if (cw / ch > 4 / 3) ch = cw / (4 / 3); else cw = ch * (4 / 3);
            cw = Math.min(iw, cw); ch = Math.min(ih, ch);
            const sx = Math.max(0, Math.min(iw - cw, cx - cw / 2));
            const sy = Math.max(0, Math.min(ih - ch, cy - ch / 2));
            const cv = document.createElement('canvas');
            cv.width = 720; cv.height = 540;
            const cctx = cv.getContext('2d');
            cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = 'high';
            cctx.drawImage(img, sx, sy, cw, ch, 0, 0, 720, 540);
            const out = cv.toDataURL('image/jpeg', 0.91);
            recolorCache.set(cacheKey, out);
            resolve(out);
            return;
          }
          const scale = Math.min(1, (highRes ? 960 : 600) / iw);
          const w = Math.max(1, Math.round(iw * scale));
          const h = Math.max(1, Math.round(ih * scale));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          const data = imgData.data;
          const [tr, tg, tb] = hexToRgbJs(color.hex);
          const [tH, tS, tL] = rgbToHslJs(tr, tg, tb);
          const lumStrength = rule.lumStrength ?? 0.36;
          const satScale = rule.targetSatScale ?? 1;
          const isNeutral = tS < 0.28;
          for (let y = 0; y < h; y++) {
            const ny = y / h;
            for (let x = 0; x < w; x++) {
              const nx = x / w;
              let sw = 0;
              for (const roi of rule.rois) sw = Math.max(sw, boxWeightJs(nx, ny, roi, 0.025));
              if (sw <= 0.01) continue;
              if (rule.excludeRois) {
                for (const ex of rule.excludeRois) {
                  sw *= 1 - boxWeightJs(nx, ny, ex, 0.02);
                  if (sw <= 0.01) break;
                }
                if (sw <= 0.01) continue;
              }
              const idx = (y * w + x) * 4;
              const r = data[idx], g = data[idx + 1], b = data[idx + 2];
              const [hDeg, s, l] = rgbToHslJs(r, g, b);
              let cw = 1;
              if (rule.hueRanges) cw *= hueInRangesJs(hDeg, rule.hueRanges, 20);
              if (cw <= 0.01) continue;
              if (rule.minSat !== undefined) cw *= smoothstepJs(rule.minSat - 0.04, rule.minSat + 0.04, s);
              if (cw <= 0.01) continue;
              if (rule.maxSat !== undefined) cw *= 1 - smoothstepJs(rule.maxSat - 0.05, rule.maxSat + 0.05, s);
              if (cw <= 0.01) continue;
              if (rule.minLum !== undefined) cw *= smoothstepJs(rule.minLum - 0.06, rule.minLum + 0.06, l);
              if (cw <= 0.01) continue;
              if (rule.maxLum !== undefined) cw *= 1 - smoothstepJs(rule.maxLum - 0.06, rule.maxLum + 0.06, l);
              const alpha = sw * cw;
              if (alpha <= 0.01) continue;
              const hiDamp = 1 - smoothstepJs(0.68, 0.94, l) * 0.7;
              const newS = isNeutral ? tS * hiDamp : Math.max(0.05, Math.min(0.95, tS * satScale * (0.76 + 0.24 * Math.min(1, s * 2.2)) * hiDamp));
              const newL = Math.max(0.05, Math.min(0.95, l + (tL - 0.48) * lumStrength * Math.max(0.1, 1 - Math.abs(l - 0.5) * 1.45)));
              const [nr, ng, nb] = hslToRgbJs(tH, newS, newL);
              data[idx] = Math.round(r + (nr - r) * alpha);
              data[idx + 1] = Math.round(g + (ng - g) * alpha);
              data[idx + 2] = Math.round(b + (nb - b) * alpha);
            }
          }
          ctx.putImageData(imgData, 0, 0);
          const out = cv.toDataURL('image/jpeg', highRes ? 0.92 : 0.89);
          recolorCache.set(cacheKey, out);
          resolve(out);
        } catch {
          resolve(src);
        } finally {
          inFlightCache.delete(cacheKey);
        }
      };
      img.onerror = () => {
        inFlightCache.delete(cacheKey);
        resolve(src);
      };
      img.src = src;
    });
    inFlightCache.set(cacheKey, promise);
    return promise;
  }

  function applySelectiveColorToImg(imgEl, baseSrc, color, colorIndex = 0, highRes = false) {
    if (!imgEl || !baseSrc) return;
    if (!color || (findColorRule(baseSrc)?.mode === 'mask' && isOriginalColor(color))) {
      imgEl.src = baseSrc;
      return;
    }
    const token = `${baseSrc}::${color.name}::${color.hex}`;
    imgEl.dataset.colorToken = token;
    getRecoloredImageSrc(baseSrc, color, colorIndex, highRes).then((out) => {
      if (imgEl.dataset.colorToken === token) {
        imgEl.src = out;
      }
    });
  }

  // --- IN-MEMORY JWT AUTH (never stored in localStorage) ---
  let accessToken = null;

  async function apiFetch(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const res = await fetch(`/api${path}`, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.detail || `Request failed (${res.status})`);
    }
    return data;
  }

  // --- MULTI-LANGUAGE DICTIONARY (EN, HI, ES, FR, MR) ---
  const I18N = {
    en: {
      deliveryBanner: 'Free carbon-neutral delivery over ₹4,999 · 100% Plastic-Free',
      ecoStandards: 'Eco Standards',
      sustainabilityGuide: 'Sustainability Guide',
      storeAdmin: 'Store Admin',
      topOffers: 'Top Offers',
      login: 'Login',
      wishlist: 'Wishlist',
      cart: 'Cart',
      shopSustainably: 'Shop Sustainably →',
      shopByValues: 'Shop By Eco Values',
      flashDealsTitle: 'Today’s Super-Saver Eco Deals',
      endsIn: 'Ends in',
      featuredBrands: 'Featured Maker Studios',
      filters: 'Filters',
      clearAll: 'CLEAR ALL',
      curatedCatalog: 'Complete Sustainable Marketplace',
      sortBy: 'Sort By',
      trackOrders: 'Track Orders',
      compare: 'Compare',
      searchPlaceholder: 'Search clean beauty, jade rollers, copper tumblers, linen bedding...',
      nav: {
        all: 'Shop All',
        new: 'New Arrivals',
        'womens-clean-beauty': 'Clean Beauty',
        'facial-tools-rituals': 'Facial Tools',
        'organic-skincare': 'Skincare',
        'aromatherapy-wellness': 'Wellness',
        'home-living': 'Home & Living',
        'sustainable-fashion': 'Fashion',
        'organic-food': 'Food & Drink',
        brands: 'Brands',
      },
    },
    hi: {
      deliveryBanner: '₹4,999 से अधिक पर मुफ्त कार्बन-न्यूट्रल डिलीवरी · 100% प्लास्टिक-मुक्त',
      ecoStandards: 'इको मानक',
      sustainabilityGuide: 'सस्टेनेबिलिटी गाइड',
      storeAdmin: 'स्टोर एडमिन',
      topOffers: 'शीर्ष ऑफ़र',
      login: 'लॉगिन',
      wishlist: 'पसंदीदा',
      cart: 'कार्ट',
      shopSustainably: 'सस्टेनेबल खरीदारी करें →',
      shopByValues: 'इको मूल्यों से चुनें',
      flashDealsTitle: 'आज की सुपर-सेवर इको डील्स',
      endsIn: 'समाप्त होने में',
      featuredBrands: 'विशेष मेकर स्टूडियो',
      filters: 'फ़िल्टर',
      clearAll: 'सभी साफ़ करें',
      curatedCatalog: 'संपूर्ण सस्टेनेबल मार्केटप्लेस',
      sortBy: 'क्रमबद्ध करें',
      trackOrders: 'ऑर्डर ट्रैक करें',
      compare: 'तुलना करें',
      searchPlaceholder: 'क्लीन ब्यूटी, जेड रोलर, कॉपर टम्बलर, लिनन खोजें...',
      nav: {
        all: 'सभी उत्पाद',
        new: 'नया कलेक्शन',
        'womens-clean-beauty': 'क्लीन ब्यूटी',
        'facial-tools-rituals': 'फेशियल टूल्स',
        'organic-skincare': 'स्किनकेयर',
        'aromatherapy-wellness': 'वेलनेस',
        'home-living': 'होम और लिविंग',
        'sustainable-fashion': 'फ़ैशन',
        'organic-food': 'फूड और ड्रिंक',
        brands: 'ब्रांड्स',
      },
    },
    es: {
      deliveryBanner: 'Envío neutro en carbono gratis desde ₹4,999 · 100% Sin Plástico',
      ecoStandards: 'Estándares Eco',
      sustainabilityGuide: 'Guía de Sostenibilidad',
      storeAdmin: 'Admin Tienda',
      topOffers: 'Mejores Ofertas',
      login: 'Entrar',
      wishlist: 'Favoritos',
      cart: 'Carrito',
      shopSustainably: 'Comprar Sostenible →',
      shopByValues: 'Comprar por Valores Eco',
      flashDealsTitle: 'Ofertas Relámpago Eco de Hoy',
      endsIn: 'Termina en',
      featuredBrands: 'Estudios Artesanales Destacados',
      filters: 'Filtros',
      clearAll: 'LIMPIAR TODO',
      curatedCatalog: 'Mercado Sostenible Completo',
      sortBy: 'Ordenar por',
      trackOrders: 'Rastrear Pedidos',
      compare: 'Comparar',
      searchPlaceholder: 'Buscar belleza limpia, rodillos de jade, termos de cobre...',
      nav: {
        all: 'Todo',
        new: 'Novedades',
        'womens-clean-beauty': 'Belleza Limpia',
        'facial-tools-rituals': 'Herramientas Faciales',
        'organic-skincare': 'Cuidado Facial',
        'aromatherapy-wellness': 'Bienestar',
        'home-living': 'Hogar',
        'sustainable-fashion': 'Moda',
        'organic-food': 'Alimentos',
        brands: 'Marcas',
      },
    },
    fr: {
      deliveryBanner: 'Livraison neutre en carbone offerte dès ₹4,999 · 100% Sans Plastique',
      ecoStandards: 'Normes Éco',
      sustainabilityGuide: 'Guide Durabilité',
      storeAdmin: 'Admin Boutique',
      topOffers: 'Meilleures Offres',
      login: 'Connexion',
      wishlist: 'Favoris',
      cart: 'Panier',
      shopSustainably: 'Acheter Durable →',
      shopByValues: 'Choisir par Valeurs Éco',
      flashDealsTitle: 'Ventes Flash Éco du Jour',
      endsIn: 'Termine dans',
      featuredBrands: 'Ateliers Créateurs Vedettes',
      filters: 'Filtres',
      clearAll: 'TOUT EFFACER',
      curatedCatalog: 'Marché Durable Complet',
      sortBy: 'Trier par',
      trackOrders: 'Suivre Commandes',
      compare: 'Comparer',
      searchPlaceholder: 'Rechercher beauté naturelle, rouleau de jade, gourde en cuivre...',
      nav: {
        all: 'Tout Voir',
        new: 'Nouveautés',
        'womens-clean-beauty': 'Beauté Naturelle',
        'facial-tools-rituals': 'Soins Visage',
        'organic-skincare': 'Peau Bio',
        'aromatherapy-wellness': 'Bien-être',
        'home-living': 'Maison',
        'sustainable-fashion': 'Mode Éthique',
        'organic-food': 'Alimentation',
        brands: 'Marques',
      },
    },
    mr: {
      deliveryBanner: '₹4,999 पेक्षा जास्त ऑर्डरवर मोफत कार्बन-न्यूट्रल डिलिव्हरी · 100% प्लास्टिक-मुक्त',
      ecoStandards: 'इको मानके',
      sustainabilityGuide: 'शाश्वतता मार्गदर्शक',
      storeAdmin: 'स्टोअर अ‍ॅडमिन',
      topOffers: 'सर्वोत्तम ऑफर्स',
      login: 'लॉगिन',
      wishlist: 'आवडते',
      cart: 'कार्ट',
      shopSustainably: 'इको खरेदी करा →',
      shopByValues: 'इको मूल्यांनुसार निवडा',
      flashDealsTitle: 'आजच्या सुपर-सेव्हर इको डील्स',
      endsIn: 'संपण्यास वेळ',
      featuredBrands: 'सहकारी मेकर स्टुडिओ',
      filters: 'फिल्टर्स',
      clearAll: 'सर्व काढा',
      curatedCatalog: 'संपूर्ण सस्टेनेबल मार्केटप्लेस',
      sortBy: 'क्रमवारी लावा',
      trackOrders: 'ऑर्डर ट्रॅक करा',
      compare: 'तुलना करा',
      searchPlaceholder: 'क्लीन ब्युटी, जेड रोलर, तांब्याचे टम्बलर शोधा...',
      nav: {
        all: 'सर्व उत्पादने',
        new: 'नवीन आगमन',
        'womens-clean-beauty': 'क्लीन ब्युटी',
        'facial-tools-rituals': 'फेशियल टूल्स',
        'organic-skincare': 'स्किनकेअर',
        'aromatherapy-wellness': 'आरोग्य व वेलनेस',
        'home-living': 'घर व जीवनशैली',
        'sustainable-fashion': 'फॅशन',
        'organic-food': 'अन्न व पेये',
        brands: 'ब्रँड्स',
      },
    },
  };

  const HERO_SLIDES = [
    {
      eyebrow: 'EARTHLY SUPER-SAVER FEST · MIN. 20% OFF',
      title: 'Choose Better. Live Lighter.',
      subtitle:
        'Shop 50 HD-verified sustainable essentials across clean beauty, zero-waste hydration, facial rituals, and organic bedding.',
      category: 'all',
      cls: '',
      slugs: [
        'sage-insulated-bamboo-bottle',
        'rosehip-jojoba-facial-serum',
        'bamboo-mineral-eyeshadow-quad',
        'organic-washed-linen-sheet-set',
      ],
    },
    {
      eyebrow: 'WOMEN’S CLEAN BEAUTY CARNIVAL',
      title: 'Botanical Glow, Zero Synthetics.',
      subtitle:
        'Refillable bamboo compacts, mineral lip & cheek tints, rose quartz gua sha rituals, and cryo facial globes.',
      category: 'womens-clean-beauty',
      cls: 'slide-beauty',
      slugs: [
        'velvet-mineral-lip-cheek-tint',
        'bamboo-mineral-eyeshadow-quad',
        'rose-quartz-gua-sha-sculpting-set',
        'cryo-bamboo-facial-ice-globes',
      ],
    },
    {
      eyebrow: 'ZERO-WASTE HOME & BEDDING UPGRADE',
      title: 'Bright Living. Plastic-Free Home.',
      subtitle:
        'Handcrafted copper tumblers, ceramic essential oil diffusers, GOTS organic waffle towels, and cork backpacks.',
      category: 'sustainable-bedding-bath',
      cls: 'slide-home',
      slugs: [
        'hammered-copper-insulated-tumbler',
        'ultrasonic-stoneware-ceramic-diffuser',
        'organic-cotton-waffle-bath-towel-set',
        'mediterranean-cork-commuter-backpack',
      ],
    },
  ];

  const SPOTLIGHT_SLUGS = [
    { slug: 'sage-insulated-bamboo-bottle', shortLabel: 'Bamboo Flask' },
    { slug: 'terracotta-copper-insulated-travel-tumbler', shortLabel: 'Copper Tumbler' },
    { slug: 'speckled-reclaimed-clay-planter', shortLabel: 'Clay Planter' },
  ];

  const ROUTINE_PRESETS = [
    {
      id: 'beauty',
      label: 'Clean Beauty Ritual',
      headline: 'Botanical Glow Without Single-Use Compacts',
      description:
        'Replace disposable plastic tubes and synthetic pigments with refillable mineral makeup and cold-pressed botanicals.',
      slugs: [
        'rosehip-jojoba-facial-serum',
        'velvet-mineral-lip-cheek-tint',
        'bamboo-mineral-eyeshadow-quad',
        'rose-quartz-gua-sha-sculpting-set',
      ],
      themeCls: '',
    },
    {
      id: 'kitchen',
      label: 'Zero-Waste Kitchen',
      headline: 'Eliminate Kitchen Cling Film & Plastic Bottles',
      description:
        'Swap daily disposable cups, wraps, and storage bags for food-grade copper, bamboo, and beeswax essentials.',
      slugs: [
        'sage-insulated-bamboo-bottle',
        'hammered-copper-insulated-tumbler',
        'organic-cotton-beeswax-wraps-set',
        'reusable-platinum-silicone-food-bags',
      ],
      themeCls: 'theme-kitchen',
    },
    {
      id: 'sanctuary',
      label: 'Spa & Sleep Sanctuary',
      headline: 'Restorative Evenings in Breathable Organic Linen',
      description:
        'Craft a serene low-tox bedroom with stoneware mist diffusion, cryo facial care, and GOTS-certified Belgian linen.',
      slugs: [
        'ultrasonic-stoneware-ceramic-diffuser',
        'cryo-bamboo-facial-ice-globes',
        'organic-washed-linen-sheet-set',
        'organic-cotton-waffle-bath-towel-set',
      ],
      themeCls: 'theme-sanctuary',
    },
    {
      id: 'commute',
      label: 'Plastic-Free Commute',
      headline: 'Travel Light With Cork, Hemp & Bamboo Gear',
      description:
        'Built for daily work and weekend transit using regenerative cork leather, organic hemp textiles, and portable cutlery.',
      slugs: [
        'mediterranean-cork-commuter-backpack',
        'organic-cotton-canvas-market-tote',
        'hemp-organic-cotton-crew-tee',
        'bamboo-travel-cutlery-pouch',
      ],
      themeCls: 'theme-commute',
    },
  ];

  const ECO_VALUES = [
    { name: 'Plastic Free', icon: '🛡️', caption: 'Zero single-use polymers' },
    { name: 'Zero Waste', icon: '♻️', caption: 'Circular & refillable' },
    { name: 'Organic', icon: '🌱', caption: 'Pesticide-free harvests' },
    { name: 'Vegan', icon: '🌿', caption: '100% plant-derived' },
    { name: 'Cruelty Free', icon: '💚', caption: 'Leaping Bunny standards' },
    { name: 'Fair Trade', icon: '🏆', caption: 'Ethical artisan wages' },
    { name: 'Recycled', icon: '🔄', caption: 'Upcycled metals & clay' },
    { name: 'Renewable', icon: '💨', caption: 'Fast-regrowing bamboo' },
  ];

  // --- GLOBAL APP STATE ---
  const state = {
    lang: localStorage.getItem('earthly_lang') || 'en',
    dark: localStorage.getItem('earthly_dark_mode') === 'true',
    user: null,
    categories: [],
    brands: [],
    allProducts: [],
    filteredProducts: [],
    cart: [],
    wishlist: [],
    compare: [],
    recentlyViewed: [],
    selectedColorIdx: {},
    selectedVariantIdx: {},
    impact: {
      treesPlanted: 14820,
      plasticBottlesSaved: 342600,
      co2ReducedKg: 89450,
      cleanWaterProjects: 64,
    },
    heroSlide: 0,
    spotlightIdx: 0,
    spotlightHovered: false,
    spotlightColorIdx: {},
    reelFilter: 'all',
    reelPaused: false,
    reelFast: false,
    routineId: 'beauty',
    filters: {
      q: '',
      category: 'all',
      brand: 'all',
      value: '',
      maxPrice: MAX_PRICE_INR,
      minRating: 0,
      sort: 'popularity',
      onlyNew: false,
    },
    appliedCoupon: null,
    redeemPoints: false,
    secondsLeft: 4 * 3600 + 42 * 60 + 18,
  };

  // --- TOAST ---
  function toast(msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // --- LANGUAGE & THEME ---
  function applyLanguage() {
    const bundle = I18N[state.lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (bundle[key]) node.textContent = bundle[key];
    });
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.placeholder = bundle.searchPlaceholder;
    const langSel = document.getElementById('lang-select');
    if (langSel) langSel.value = state.lang;
    const gateLangSel = document.getElementById('gate-lang-select');
    if (gateLangSel) gateLangSel.value = state.lang;
    renderSubNav();
    renderCategoryStrip();
    updateAuthHeader();
  }

  function applyTheme() {
    document.documentElement.classList.toggle('dark', state.dark);
    const iconEl = document.getElementById('theme-icon');
    if (iconEl) iconEl.textContent = state.dark ? '☀️' : '🌙';
    const gateThemeBtn = document.getElementById('gate-theme-toggle');
    if (gateThemeBtn) gateThemeBtn.textContent = state.dark ? '☀️' : '🌙';
    try {
      localStorage.setItem('earthly_dark_mode', String(state.dark));
    } catch {}
  }

  function updateAuthHeader() {
    const bundle = I18N[state.lang] || I18N.en;

    const lbl = document.getElementById('auth-btn-label');
    if (lbl) {
      lbl.textContent = state.user
        ? `${state.user.name.split(' ')[0]} · ${state.user.green_points} pts`
        : bundle.login;
    }
    const cartTotalQty = state.cart.reduce((s, i) => s + i.quantity, 0);
    const cartBadge = document.getElementById('cart-count');
    if (cartBadge) {
      cartBadge.textContent = String(cartTotalQty);
      cartBadge.classList.toggle('hidden', cartTotalQty === 0);
    }
    const drawerBadge = document.getElementById('drawer-cart-count');
    if (drawerBadge) drawerBadge.textContent = String(cartTotalQty);

    const wishBadge = document.getElementById('wishlist-count');
    if (wishBadge) {
      wishBadge.textContent = String(state.wishlist.length);
      wishBadge.classList.toggle('hidden', state.wishlist.length === 0);
    }
  }

  // --- SUB-NAV & CATEGORY STRIP ---
  function renderSubNav() {
    const bundle = (I18N[state.lang] || I18N.en).nav;
    const items = [
      ['all', 'all'],
      ['new', 'new'],
      ['womens-clean-beauty', 'womens-clean-beauty'],
      ['facial-tools-rituals', 'facial-tools-rituals'],
      ['organic-skincare', 'organic-skincare'],
      ['aromatherapy-wellness', 'aromatherapy-wellness'],
      ['home-living', 'home-living'],
      ['sustainable-fashion', 'sustainable-fashion'],
      ['organic-food', 'organic-food'],
      ['brands', 'brands'],
    ];
    const container = document.getElementById('sub-nav');
    if (!container) return;
    container.innerHTML = items
      .map(([cat, key]) => {
        const isActive =
          (key === 'new' && state.filters.onlyNew) ||
          (key !== 'new' && !state.filters.onlyNew && state.filters.category === cat);
        return `<button type="button" class="${isActive ? 'active' : ''}" data-nav-cat="${esc(cat)}">${esc(bundle[key] || key)}</button>`;
      })
      .join('');
    container.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-nav-cat');
        if (cat === 'brands') {
          document.getElementById('featured-brands')?.scrollIntoView({ behavior: 'smooth' });
          return;
        }
        state.filters.onlyNew = cat === 'new';
        state.filters.category = cat === 'new' ? 'all' : cat;
        state.filters.brand = 'all';
        state.filters.value = '';
        renderSubNav();
        renderCategoryStrip();
        renderSidebarDepartments();
        fetchFilteredProducts();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function renderCategoryStrip() {
    const el = document.getElementById('category-strip');
    if (!el) return;
    const topOffersLabel = (I18N[state.lang] || I18N.en).topOffers || 'Top Offers';
    const allBtn = `<button type="button" class="cat-pill ${state.filters.category === 'all' && !state.filters.onlyNew ? 'active' : ''}" data-cat="all">
      <div class="cat-top-offers-icon">✨</div>
      <span>${esc(topOffersLabel)}</span>
    </button>`;
    el.innerHTML =
      allBtn +
      state.categories
        .map(
          (c) => `<button type="button" class="cat-pill ${state.filters.category === c.slug ? 'active' : ''}" data-cat="${esc(c.slug)}">
        <img src="${safeImg(c.image_url)}" alt="${esc(c.name)}" loading="lazy" />
        <span>${esc(c.name)}</span>
      </button>`
        )
        .join('');
    el.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.category = btn.getAttribute('data-cat');
        state.filters.onlyNew = false;
        renderCategoryStrip();
        renderSubNav();
        renderSidebarDepartments();
        fetchFilteredProducts();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  // --- HERO BANNER (7 COLS) ---
  function renderHero() {
    const slide = HERO_SLIDES[state.heroSlide];
    const banner = document.getElementById('hero-banner');
    if (!banner) return;
    banner.className = `hero-banner ${slide.cls}`;
    document.getElementById('hero-eyebrow').textContent = slide.eyebrow;
    document.getElementById('hero-title').textContent = slide.title;
    document.getElementById('hero-subtitle').textContent = slide.subtitle;
    document.getElementById('hero-count-stat').textContent = `${state.allProducts.length || 50} Unique Items`;

    const picked = slide.slugs.map((s) => state.allProducts.find((p) => p.slug === s)).filter(Boolean);
    const tiles = (picked.length >= 2 ? picked : state.allProducts.slice(0, 4)).slice(0, 4);
    const tilesBox = document.getElementById('hero-tiles');
    tilesBox.innerHTML = tiles
      .map(
        (p) => `<button type="button" class="hero-tile" data-open-slug="${esc(p.slug)}">
        <img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" />
        <p>${esc(p.name)}</p>
        <strong>${fmtInr(p.price)}</strong>
      </button>`
      )
      .join('');
    tilesBox.querySelectorAll('[data-open-slug]').forEach((b) =>
      b.addEventListener('click', () => openProductModal(b.getAttribute('data-open-slug')))
    );

    const dotsBox = document.getElementById('hero-dots');
    dotsBox.innerHTML = HERO_SLIDES.map(
      (_, i) =>
        `<button type="button" class="${i === state.heroSlide ? 'active' : ''}" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`
    ).join('');
    dotsBox.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        state.heroSlide = Number(b.getAttribute('data-slide'));
        renderHero();
      })
    );
  }

  // --- STUDIO SPOTLIGHT (5 COLS, 1:1 DARK SCRIM + SEGMENTED TABS) ---
  function renderStudioSpotlight() {
    const box = document.getElementById('studio-spotlight');
    if (!box) return;

    const resolved = SPOTLIGHT_SLUGS.map((entry) => {
      const found = state.allProducts.find((p) => p.slug === entry.slug);
      return found ? { product: found, shortLabel: entry.shortLabel } : null;
    }).filter(Boolean);

    const list = resolved.length
      ? resolved
      : state.allProducts.slice(0, 3).map((p) => ({
          product: p,
          shortLabel: p.name.split(' ').slice(0, 2).join(' '),
        }));
    if (!list.length) return;

    const currentEntry = list[state.spotlightIdx % list.length];
    const p = currentEntry.product;
    const colors = Array.isArray(p.color_options) ? p.color_options : [];
    const cIdx = state.spotlightColorIdx[p.id] || 0;
    const activeColor = colors[cIdx] || colors[0] || null;
    const discountPct =
      p.original_price > p.price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
    const firstVar = (p.variants || ['Standard'])[0];
    const chosenVariant = activeColor
      ? firstVar && firstVar !== 'Standard'
        ? `${activeColor.name} · ${firstVar}`
        : activeColor.name
      : firstVar;

    box.innerHTML = `
      <div class="spotlight-top">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="font-weight:800;color:#15803D;">Studio Spotlight</span>
          <span aria-hidden="true">·</span>
          <span class="muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.brand_name)}</span>
        </div>
        ${
          colors.length
            ? `<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;" aria-label="Preview color finish">
                ${colors
                  .slice(0, 4)
                  .map(
                    (c, ci) => `<button type="button" class="swatch-dot ${ci === (cIdx % colors.length) ? 'active' : ''}" style="background:${esc(c.hex)};" data-spot-color="${ci}" title="Preview ${esc(c.name)}" aria-label="Select ${esc(c.name)} finish"></button>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>

      <div class="spotlight-stage">
        <img id="spotlight-main-img" src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" />
        <div class="spotlight-scrim" aria-hidden="true"></div>
        <button type="button" class="spotlight-inspect" id="spot-inspect-btn">👁️ Inspect</button>
        <div class="spotlight-overlay">
          <div style="display:flex;align-items:center;gap:7px;font-size:11px;font-weight:600;color:rgba(255,255,255,0.88);">
            <span>${esc(p.category_name)}</span>
            <span>·</span>
            <span style="color:#FFE500;font-weight:800;">★ ${Number(p.rating).toFixed(1)}</span>
            <span>·</span>
            <span>Saves ${Number(p.bottles_saved_per_unit)} bottles</span>
          </div>
          <h3 id="spot-title-open">${esc(p.name)}</h3>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
            <div style="display:flex;align-items:baseline;gap:7px;">
              <strong style="font-size:1.3rem;color:#fff;">${fmtInr(p.price)}</strong>
              ${p.original_price > p.price ? `<span style="font-size:12px;color:rgba(255,255,255,0.72);text-decoration:line-through;">${fmtInr(p.original_price)}</span>` : ''}
              ${discountPct > 0 ? `<span style="font-size:12px;font-weight:800;color:#FFE500;">${discountPct}% off</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:7px;">
              <button type="button" class="btn-amber" id="spot-add-btn">🛍️ Quick Add</button>
              <button type="button" class="btn-glass" style="padding:7px 10px;border-radius:8px;font-size:12px;" id="spot-view-btn">Details ↗</button>
            </div>
          </div>
        </div>
      </div>

      <div class="spotlight-tabs">
        ${list
          .map(
            (entry, idx) =>
              `<button type="button" class="${idx === (state.spotlightIdx % list.length) ? 'active' : ''}" data-spot-tab="${idx}">${esc(entry.shortLabel)}</button>`
          )
          .join('')}
      </div>
    `;

    applySelectiveColorToImg(
      document.getElementById('spotlight-main-img'),
      (p.images || [])[0] || '',
      activeColor,
      cIdx,
      true
    );

    box.querySelectorAll('[data-spot-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        state.spotlightIdx = Number(b.getAttribute('data-spot-tab'));
        renderStudioSpotlight();
      })
    );
    box.querySelectorAll('[data-spot-color]').forEach((b) =>
      b.addEventListener('click', () => {
        state.spotlightColorIdx[p.id] = Number(b.getAttribute('data-spot-color'));
        renderStudioSpotlight();
      })
    );
    document.getElementById('spot-inspect-btn')?.addEventListener('click', () => openProductModal(p.slug, activeColor?.name));
    document.getElementById('spot-title-open')?.addEventListener('click', () => openProductModal(p.slug, activeColor?.name));
    document.getElementById('spot-view-btn')?.addEventListener('click', () => openProductModal(p.slug, activeColor?.name));
    document.getElementById('spot-add-btn')?.addEventListener('click', () => addToCart(p, 1, chosenVariant));
  }

  // --- 4-COLUMN BEST OF DEPARTMENTS QUADRANTS ---
  function renderQuadrants() {
    const groups = [
      {
        title: "Women's Clean Beauty",
        subtitle: 'Refillable & Plant-Pigmented',
        cat: 'womens-clean-beauty',
        cats: ['womens-clean-beauty', 'organic-skincare'],
        color: '#E11D48',
      },
      {
        title: 'Hydration & Kitchen',
        subtitle: 'Copper, Steel & Bamboo',
        cat: 'reusable-bottles',
        cats: ['reusable-bottles', 'zero-waste-kitchen', 'bamboo-products'],
        color: '#15803D',
      },
      {
        title: 'Spa Rituals & Wellness',
        subtitle: 'Rose Quartz & Essential Oils',
        cat: 'facial-tools-rituals',
        cats: ['facial-tools-rituals', 'aromatherapy-wellness'],
        color: '#D97706',
      },
      {
        title: 'Bedding, Fashion & Gear',
        subtitle: 'GOTS Linen, Cork & Hemp',
        cat: 'sustainable-bedding-bath',
        cats: ['sustainable-bedding-bath', 'sustainable-fashion', 'eco-accessories'],
        color: '#0284C7',
      },
    ];
    const grid = document.getElementById('quadrant-grid');
    if (!grid) return;
    grid.innerHTML = groups
      .map((g) => {
        const items = state.allProducts.filter((p) => g.cats.includes(p.category_slug)).slice(0, 4);
        if (!items.length) return '';
        return `<div class="quad-card" style="border-top-color:${g.color};">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div>
              <h3 style="font-size:1.05rem;">${esc(g.title)}</h3>
              <p class="muted" style="font-size:0.75rem;margin:2px 0 0;">${esc(g.subtitle)}</p>
            </div>
            <button type="button" class="btn-green-sm" data-quad-cat="${esc(g.cat)}">→</button>
          </div>
          <div class="quad-grid-2x2">
            ${items
              .map((it) => {
                const pct =
                  it.original_price > it.price
                    ? Math.round(((it.original_price - it.price) / it.original_price) * 100)
                    : 0;
                return `<button type="button" class="quad-item" data-open-slug="${esc(it.slug)}">
                  <img src="${safeImg((it.images || [])[0])}" alt="${esc(it.name)}" />
                  <p>${esc(it.name)}</p>
                  <small>${pct > 0 ? `Min. ${pct}% Off` : fmtInr(it.price)}</small>
                </button>`;
              })
              .join('')}
          </div>
        </div>`;
      })
      .join('');
    grid.querySelectorAll('[data-open-slug]').forEach((b) =>
      b.addEventListener('click', () => openProductModal(b.getAttribute('data-open-slug')))
    );
    grid.querySelectorAll('[data-quad-cat]').forEach((b) =>
      b.addEventListener('click', () => {
        state.filters.category = b.getAttribute('data-quad-cat');
        state.filters.onlyNew = false;
        renderCategoryStrip();
        renderSubNav();
        renderSidebarDepartments();
        fetchFilteredProducts();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      })
    );
  }

  // --- PRODUCT CARD (1:1 MATCH TO ProductCard.tsx) ---
  function getCardSelections(p) {
    const colors = Array.isArray(p.color_options) ? p.color_options : [];
    const baseImg = (p.images || [])[0] || '';
    const isLineup = isMultiColorLineup(baseImg);
    const storedIdx = state.selectedColorIdx[p.id];
    const colorIdx = storedIdx !== undefined ? storedIdx : isLineup ? -1 : 0;
    const activeColor = colorIdx >= 0 ? colors[colorIdx] || colors[0] || null : null;
    const effectiveColor = activeColor || (isLineup ? colors[0] || null : null);
    const variants = Array.isArray(p.variants) && p.variants.length ? p.variants : ['Standard'];
    const varIdx = state.selectedVariantIdx[p.id] || 0;
    const activeVariant = variants[varIdx] || variants[0] || 'Standard';
    const effectiveVariant = effectiveColor
      ? activeVariant === 'Standard'
        ? effectiveColor.name
        : `${effectiveColor.name} · ${activeVariant}`
      : activeVariant;
    return { colors, colorIdx, activeColor, isLineup, variants, varIdx, activeVariant, effectiveVariant };
  }

  function productCardHtml(p, extraClass = '') {
    const wishSet = new Set(state.wishlist.map((w) => w.id));
    const cmpSet = new Set(state.compare.map((c) => c.id));
    const isWishlisted = wishSet.has(p.id);
    const isCompared = cmpSet.has(p.id);
    const pct =
      p.original_price > p.price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
    const { colors, colorIdx, activeColor, isLineup, variants, varIdx } = getCardSelections(p);
    const baseSrc = (p.images || [])[0] || '';

    return `<article class="product-card ${isCompared ? 'is-compared' : ''} ${extraClass}" data-product-id="${p.id}">
      <div class="card-img-wrap" data-open-slug="${esc(p.slug)}">
        <img class="primary-img ${state.reelPaused && extraClass ? '' : 'hd-kenburns-img'}" data-base-src="${safeImg(baseSrc)}" src="${safeImg(baseSrc)}" alt="${esc(p.name)}" loading="lazy" />
        <div class="card-top-badges">
          ${pct >= 15 ? `<span class="card-discount-tag">${pct}% OFF</span>` : ''}
          ${
            activeColor
              ? `<span class="card-shade-pill"><span class="card-shade-dot-sm" style="background:${esc(activeColor.hex)};"></span><span class="card-shade-pill-name">${esc(activeColor.name)}</span></span>`
              : isLineup && colors.length > 1
                ? `<span class="card-shade-pill"><span class="card-shade-pill-name">${colors.length} Real Shades</span></span>`
                : ''
          }
        </div>
        <button type="button" class="card-wish-btn ${isWishlisted ? 'active' : ''}" data-wish-id="${p.id}" title="${isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}">${isWishlisted ? '♥' : '♡'}</button>
        <div class="card-bottom-overlay">
          <button type="button" class="card-overlay-pill" data-open-slug="${esc(p.slug)}">👁️ Quick View</button>
          <button type="button" class="card-overlay-pill ${isCompared ? 'active' : ''}" data-cmp-id="${p.id}">${isCompared ? '✓' : '⚖️'} Compare</button>
        </div>
      </div>

      <div class="card-body">
        <div>
          <div class="card-meta-row">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">${esc(p.brand_name)} · ${esc(p.category_name)}</span>
            ${p.is_trending ? '<span class="assured-eco">Assured Eco</span>' : ''}
          </div>
          <h3 class="card-title" data-open-slug="${esc(p.slug)}">${esc(p.name)}</h3>
          <p class="card-summary">${esc(p.short_summary || '')}</p>
          ${
            colors.length
              ? `<div class="swatch-row">
                  ${colors
                    .map(
                      (c, idx) => `<button type="button" class="swatch-dot ${idx === colorIdx ? 'active' : ''}" style="background:${esc(c.hex)}" data-swatch-idx="${idx}" title="Switch to ${esc(c.name)}"></button>`
                    )
                    .join('')}
                  <span class="muted card-swatch-label" style="font-size:11px;font-weight:600;">${esc(activeColor ? activeColor.name : 'All Shades')}</span>
                </div>`
              : ''
          }
          ${
            variants.length > 1
              ? `<div class="variant-row">
                  ${variants
                    .slice(0, 3)
                    .map(
                      (v, vi) => `<button type="button" class="variant-chip ${vi === varIdx ? 'active' : ''}" data-var-idx="${vi}">${esc(v)}</button>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="card-footer">
          <div class="card-rating-stock">
            <div>
              <span class="card-rating">★ ${Number(p.rating).toFixed(1)}</span>
              <span class="muted" style="font-size:11px;">(${Number(p.review_count)})</span>
            </div>
            <span style="font-weight:700;font-size:11px;color:${p.stock > 5 ? '#15803D' : p.stock > 0 ? '#FB641B' : '#DC2626'};">
              ${p.stock > 5 ? 'In Stock' : p.stock > 0 ? `Only ${p.stock} left` : 'Out of Stock'}
            </span>
          </div>

          <div class="card-price-row">
            <span class="card-price">${fmtInr(p.price)}</span>
            ${p.original_price > p.price ? `<span class="card-mrp">${fmtInr(p.original_price)}</span>` : ''}
            ${pct > 0 ? `<span class="card-off-pct">${pct}% off</span>` : ''}
          </div>
          <p class="card-eco-note">
            ${Number(p.price) >= FREE_SHIPPING_INR ? 'Free carbon-neutral delivery' : `Saves ${Number(p.bottles_saved_per_unit)} plastic bottles`}
          </p>
          <div class="card-actions">
            <button type="button" class="btn-amber" data-add-id="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>🛍️ Add to Cart</button>
            <button type="button" class="btn-orange" data-buy-id="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>⚡ Buy Now</button>
          </div>
        </div>
      </div>
    </article>`;
  }

  function bindProductGridEvents(container) {
    if (!container) return;
    container.querySelectorAll('[data-open-slug]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-wish-id],[data-cmp-id]')) return;
        const card = el.closest('[data-product-id]');
        const pid = Number(card?.getAttribute('data-product-id'));
        const p = state.allProducts.find((x) => x.id === pid);
        const sel = p ? getCardSelections(p) : null;
        openProductModal(el.getAttribute('data-open-slug'), sel?.activeColor?.name);
      })
    );
    container.querySelectorAll('[data-wish-id]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleWishlist(Number(btn.getAttribute('data-wish-id')));
      })
    );
    container.querySelectorAll('[data-cmp-id]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCompare(Number(btn.getAttribute('data-cmp-id')));
      })
    );
    container.querySelectorAll('.product-card').forEach((card) => {
      const pid = Number(card.getAttribute('data-product-id'));
      const p = state.allProducts.find((x) => x.id === pid);
      if (!p) return;
      const { activeColor, colorIdx } = getCardSelections(p);
      const img = card.querySelector('img.primary-img');
      if (img && activeColor) {
        applySelectiveColorToImg(img, (p.images || [])[0] || '', activeColor, colorIdx, false);
      }
    });
    container.querySelectorAll('[data-swatch-idx]').forEach((dot) =>
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = dot.closest('.product-card');
        const pid = Number(card?.getAttribute('data-product-id'));
        const p = state.allProducts.find((x) => x.id === pid);
        if (!p) return;
        const baseSrc = (p.images || [])[0] || '';
        const isLineup = isMultiColorLineup(baseSrc);
        const clickedIdx = Number(dot.getAttribute('data-swatch-idx'));
        const prevIdx = state.selectedColorIdx[pid];
        const nextIdx = isLineup && prevIdx === clickedIdx ? -1 : clickedIdx;
        state.selectedColorIdx[pid] = nextIdx;
        const col = nextIdx >= 0 ? (p.color_options || [])[nextIdx] : null;
        card.querySelectorAll('.swatch-dot').forEach((d, di) => d.classList.toggle('active', di === nextIdx));
        const img = card.querySelector('img.primary-img');
        if (img) applySelectiveColorToImg(img, baseSrc, col, Math.max(0, nextIdx), false);
        const lbl = card.querySelector('.card-swatch-label');
        if (lbl) lbl.textContent = col ? col.name : 'All Shades';
        const pillName = card.querySelector('.card-shade-pill-name');
        const pillDot = card.querySelector('.card-shade-dot-sm');
        if (pillName) pillName.textContent = col ? col.name : `${(p.color_options || []).length} Real Shades`;
        if (pillDot && col) pillDot.style.background = col.hex;
      })
    );
    container.querySelectorAll('[data-var-idx]').forEach((chip) =>
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = chip.closest('.product-card');
        const pid = Number(card?.getAttribute('data-product-id'));
        state.selectedVariantIdx[pid] = Number(chip.getAttribute('data-var-idx'));
        card.querySelectorAll('.variant-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      })
    );
    container.querySelectorAll('[data-add-id]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = state.allProducts.find((x) => x.id === Number(btn.getAttribute('data-add-id')));
        if (!p) return;
        const { effectiveVariant } = getCardSelections(p);
        addToCart(p, 1, effectiveVariant);
      })
    );
    container.querySelectorAll('[data-buy-id]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = state.allProducts.find((x) => x.id === Number(btn.getAttribute('data-buy-id')));
        if (!p) return;
        const { effectiveVariant } = getCardSelections(p);
        openCheckoutModal({ product: p, quantity: 1, variant: effectiveVariant });
      })
    );
  }

  // --- MOVING PRODUCTS IN FULL HD MARQUEE REEL ---
  function getReelProducts() {
    const products = state.allProducts;
    if (!products.length) return [];
    if (state.reelFilter === 'all') return products;
    if (state.reelFilter === 'beauty') {
      const list = products.filter(
        (p) =>
          p.category_slug === 'womens-clean-beauty' ||
          p.category_slug === 'organic-skincare' ||
          p.category_slug === 'facial-tools-rituals'
      );
      return list.length >= 4 ? list : products.slice(0, 10);
    }
    if (state.reelFilter === 'new') {
      const list = products.filter((p) => p.is_new_arrival);
      return list.length >= 4 ? list : products.slice(0, 10);
    }
    const trending = products.filter((p) => p.is_trending);
    return (trending.length >= 6 ? trending : products).slice(0, 12);
  }

  function renderMovingReel() {
    const section = document.getElementById('moving-reel-section');
    if (!section) return;
    const reelProducts = getReelProducts();
    if (!reelProducts.length) {
      section.innerHTML = '';
      return;
    }
    const durationSec = Math.max(20, reelProducts.length * (state.reelFast ? 2.1 : 3.6));
    const cardsHtml = reelProducts.map((p) => productCardHtml(p, 'reel-card')).join('');

    section.innerHTML = `
      <div class="reel-box">
        <div class="reel-header">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#FFE500;">✨ Live HD Showcase</div>
            <h2 style="font-size:1.45rem;color:#fff;margin-top:2px;">Moving Essentials in Full HD</h2>
          </div>
          <div class="reel-controls">
            <div class="reel-tabs">
              <button type="button" class="${state.reelFilter === 'all' ? 'active' : ''}" data-reel-tab="all">All ${state.allProducts.length} HD</button>
              <button type="button" class="${state.reelFilter === 'trending' ? 'active' : ''}" data-reel-tab="trending">Trending Now</button>
              <button type="button" class="${state.reelFilter === 'beauty' ? 'active' : ''}" data-reel-tab="beauty">Clean Beauty</button>
              <button type="button" class="${state.reelFilter === 'new' ? 'active' : ''}" data-reel-tab="new">New Drops</button>
            </div>
            <button type="button" id="reel-speed-btn" class="btn-cart-white" style="border-radius:10px;">Speed: ${state.reelFast ? 'Brisk' : 'Smooth'}</button>
            <button type="button" id="reel-pause-btn" class="btn-amber" style="border-radius:10px;padding:7px 14px;">${state.reelPaused ? '▶ Resume' : '⏸ Pause'}</button>
          </div>
        </div>
        <div class="hd-marquee-wrapper">
          <div class="hd-marquee-track ${state.reelPaused ? 'is-paused' : ''}" style="animation-duration:${durationSec}s;">
            ${cardsHtml}
            ${cardsHtml}
          </div>
        </div>
      </div>
    `;

    section.querySelectorAll('[data-reel-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        state.reelFilter = b.getAttribute('data-reel-tab');
        renderMovingReel();
      })
    );
    document.getElementById('reel-speed-btn')?.addEventListener('click', () => {
      state.reelFast = !state.reelFast;
      renderMovingReel();
    });
    document.getElementById('reel-pause-btn')?.addEventListener('click', () => {
      state.reelPaused = !state.reelPaused;
      renderMovingReel();
    });
    bindProductGridEvents(section);
  }

  // --- 2026 CONSCIOUS SWAP ROUTINE STUDIO (SPLIT LAYOUT) ---
  function renderRoutineStudio() {
    const box = document.getElementById('routine-studio');
    if (!box) return;
    const preset = ROUTINE_PRESETS.find((r) => r.id === state.routineId) || ROUTINE_PRESETS[0];
    const picked = preset.slugs.map((s) => state.allProducts.find((p) => p.slug === s)).filter(Boolean);
    const items = picked.length >= 2 ? picked : state.allProducts.slice(0, 4);
    if (!items.length) return;

    const total = items.reduce((s, p) => s + Number(p.price), 0);
    const originalTotal = items.reduce((s, p) => s + Math.max(Number(p.original_price || p.price), Number(p.price)), 0);
    const savings = Math.max(0, originalTotal - total);
    const annualBottles = items.reduce((s, p) => s + Number(p.bottles_saved_per_unit || 8) * 4, 0);
    const annualCo2 = items.reduce((s, p) => s + Number(p.co2_saved_kg_per_unit || 1.5) * 4, 0);

    box.innerHTML = `
      <div class="routine-box">
        <div class="routine-top">
          <div>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#15803D;">✨ 2026 Conscious Swap Studio</div>
            <h2 style="font-size:1.45rem;margin-top:2px;">Build Your Plastic-Free Routine</h2>
          </div>
          <div class="routine-tabs">
            ${ROUTINE_PRESETS.map((r) => `<button type="button" class="${r.id === preset.id ? 'active' : ''}" data-routine="${r.id}">${esc(r.label)}</button>`).join('')}
          </div>
        </div>

        <div class="routine-split">
          <div class="routine-impact-card ${preset.themeCls}">
            <div>
              <span style="display:inline-block;background:rgba(255,255,255,0.2);border-radius:6px;padding:4px 9px;font-size:11px;font-weight:700;">${esc(preset.label)} · ${items.length} Essentials</span>
              <h3 style="margin-top:12px;font-size:1.45rem;line-height:1.2;color:#fff;">${esc(preset.headline)}</h3>
              <p style="margin:8px 0 0;font-size:12.5px;color:rgba(255,255,255,0.92);">${esc(preset.description)}</p>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:rgba(0,0,0,0.18);border-radius:12px;padding:12px;margin-top:16px;">
                <div>
                  <span style="font-size:11px;color:rgba(255,255,255,0.82);">♻️ Yearly Plastic Offset</span>
                  <strong style="display:block;font-family:'Fraunces',serif;font-size:1.25rem;margin-top:3px;">${annualBottles}+ bottles</strong>
                </div>
                <div>
                  <span style="font-size:11px;color:rgba(255,255,255,0.82);">💨 Yearly Carbon Avoided</span>
                  <strong style="display:block;font-family:'Fraunces',serif;font-size:1.25rem;margin-top:3px;">${annualCo2.toFixed(1)} kg</strong>
                </div>
              </div>
            </div>

            <div style="border-top:1px solid rgba(255,255,255,0.22);padding-top:14px;margin-top:18px;">
              <div style="display:flex;justify-content:space-between;align-items:baseline;">
                <div>
                  <span style="font-size:11px;color:rgba(255,255,255,0.82);">Complete Kit Total</span>
                  <div style="display:flex;align-items:baseline;gap:8px;">
                    <strong style="font-family:'Fraunces',serif;font-size:1.55rem;">${fmtInr(total)}</strong>
                    ${savings > 0 ? `<span style="font-size:12px;font-weight:800;color:#FFE500;">Save ${fmtInr(savings)}</span>` : ''}
                  </div>
                </div>
                <span style="font-size:11px;font-weight:700;color:#D1FAE5;">✓ Free EV Shipping</span>
              </div>
              <button type="button" class="btn-yellow" id="add-routine-bundle" style="width:100%;margin-top:12px;">🛍️ Add Entire ${items.length}-Piece Kit to Cart →</button>
            </div>
          </div>

          <div class="routine-items-grid">
            ${items
              .map(
                (p, idx) => `<div class="routine-mini-card" data-open-slug="${esc(p.slug)}">
                  <div style="position:relative;flex-shrink:0;">
                    <img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" />
                    <span class="mono" style="position:absolute;top:5px;left:5px;background:rgba(23,35,55,0.88);color:#fff;font-size:10px;font-weight:800;padding:1px 5px;border-radius:4px;">0${idx + 1}</span>
                  </div>
                  <div style="min-width:0;flex:1;">
                    <div class="muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.brand_name)} · ${esc(p.category_name)}</div>
                    <h4 style="font-family:'Plus Jakarta Sans',sans-serif;font-size:0.9rem;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</h4>
                    <p class="card-summary">${esc(p.short_summary || '')}</p>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                      <div>
                        <strong style="font-size:0.9rem;">${fmtInr(p.price)}</strong>
                        <span style="font-size:10px;font-weight:700;color:#15803D;margin-left:5px;">🌿 ${Number(p.bottles_saved_per_unit)} bottles</span>
                      </div>
                      <button type="button" class="btn-outline" style="padding:4px 9px;font-size:11px;" data-open-slug="${esc(p.slug)}">👁️ Quick View</button>
                    </div>
                  </div>
                </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    box.querySelectorAll('[data-routine]').forEach((b) =>
      b.addEventListener('click', () => {
        state.routineId = b.getAttribute('data-routine');
        renderRoutineStudio();
      })
    );
    box.querySelectorAll('[data-open-slug]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        openProductModal(b.getAttribute('data-open-slug'));
      })
    );
    document.getElementById('add-routine-bundle')?.addEventListener('click', async () => {
      for (const p of items) await addToCart(p, 1);
      toast(`Added ${items.length}-piece kit to your cart!`);
    });
  }

  // --- ECO VALUES GRID ---
  function renderValuesGrid() {
    const grid = document.getElementById('values-grid');
    if (!grid) return;
    grid.innerHTML = ECO_VALUES.map(
      (v) => `<button type="button" class="value-tile ${state.filters.value === v.name ? 'active' : ''}" data-val="${esc(v.name)}">
      <div class="value-icon-circle">${v.icon}</div>
      <strong>${esc(v.name)}</strong>
      <small>${esc(v.caption)}</small>
    </button>`
    ).join('');
    document.getElementById('clear-value-btn')?.classList.toggle('hidden', !state.filters.value);
    grid.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        const val = b.getAttribute('data-val');
        state.filters.value = state.filters.value === val ? '' : val;
        renderValuesGrid();
        fetchFilteredProducts();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      })
    );
  }

  function renderFlashDeals() {
    const grid = document.getElementById('flash-deals-grid');
    if (!grid) return;
    const deals = state.allProducts.filter((p) => p.is_flash_deal).slice(0, 5);
    grid.innerHTML = deals.map((p) => productCardHtml(p)).join('');
    bindProductGridEvents(grid);
  }

  function renderBrandsRow() {
    const row = document.getElementById('brands-row');
    if (!row) return;
    row.innerHTML = state.brands
      .map(
        (b) => `<div class="brand-card">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="brand-mono">${esc(b.monogram)}</span>
            <small class="muted">${esc(b.origin)}</small>
          </div>
          <h3 style="margin-top:10px;font-size:1.05rem;">${esc(b.name)}</h3>
          <p class="text-green" style="font-size:0.75rem;font-weight:700;margin:3px 0;">${esc(b.tagline)}</p>
          <p class="muted" style="font-size:0.76rem;margin:0;">${esc(b.description)}</p>
        </div>
        <button type="button" class="btn-outline" style="margin-top:12px;" data-brand-slug="${esc(b.slug)}">Explore ${esc(b.name)} →</button>
      </div>`
      )
      .join('');
    row.querySelectorAll('[data-brand-slug]').forEach((b) =>
      b.addEventListener('click', () => {
        state.filters.brand = b.getAttribute('data-brand-slug');
        state.filters.category = 'all';
        state.filters.onlyNew = false;
        document.getElementById('sidebar-brand-select').value = state.filters.brand;
        renderCategoryStrip();
        renderSubNav();
        renderSidebarDepartments();
        fetchFilteredProducts();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      })
    );
  }

  function renderSidebarDepartments() {
    const box = document.getElementById('sidebar-dept-list');
    if (!box) return;
    box.innerHTML =
      `<button type="button" class="${state.filters.category === 'all' && !state.filters.onlyNew ? 'active' : ''}" data-s-cat="all">All Departments</button>` +
      state.categories
        .map(
          (c) =>
            `<button type="button" class="${state.filters.category === c.slug ? 'active' : ''}" data-s-cat="${esc(c.slug)}">${esc(c.name)}</button>`
        )
        .join('');
    box.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        state.filters.category = b.getAttribute('data-s-cat');
        state.filters.onlyNew = false;
        renderSidebarDepartments();
        renderCategoryStrip();
        renderSubNav();
        fetchFilteredProducts();
      })
    );

    const bSelect = document.getElementById('sidebar-brand-select');
    if (bSelect) {
      bSelect.innerHTML =
        `<option value="all">All Vetted Brands</option>` +
        state.brands
          .map(
            (b) =>
              `<option value="${esc(b.slug)}" ${state.filters.brand === b.slug ? 'selected' : ''}>${esc(b.name)}</option>`
          )
          .join('');
    }
  }

  function renderCatalogGrid() {
    const grid = document.getElementById('catalog-grid');
    if (!grid) return;
    const items =
      state.filters.minRating > 0
        ? state.filteredProducts.filter((p) => p.rating >= state.filters.minRating)
        : state.filteredProducts;

    document.getElementById('catalog-count-label').textContent = `Showing ${items.length} HD-verified essentials`;
    if (!items.length) {
      grid.innerHTML = `<div class="card-panel" style="grid-column:1/-1;text-align:center;padding:36px;">
        <h3>No eco-friendly products match your current filters</h3>
        <button type="button" class="btn-green-sm" id="empty-reset-btn" style="margin-top:12px;">Reset All Filters</button>
      </div>`;
      document.getElementById('empty-reset-btn')?.addEventListener('click', resetAllFilters);
      return;
    }
    grid.innerHTML = items.map((p) => productCardHtml(p)).join('');
    bindProductGridEvents(grid);
  }

  function renderImpact() {
    const box = document.getElementById('impact-cards');
    if (!box) return;
    const cards = [
      ['🌳', state.impact.treesPlanted.toLocaleString(), 'Trees Planted Across 9 Watersheds'],
      ['♻️', state.impact.plasticBottlesSaved.toLocaleString(), 'Single-Use Plastic Bottles Saved'],
      ['💨', `${state.impact.co2ReducedKg.toLocaleString()} kg`, 'CO₂ Emissions Reduced'],
      ['💧', state.impact.cleanWaterProjects.toLocaleString(), 'Clean Water Projects Supported'],
    ];
    box.innerHTML = cards
      .map(
        ([icon, val, label]) => `<div class="impact-stat-card">
        <span style="font-size:1.5rem;">${icon}</span>
        <strong>${esc(val)}</strong>
        <span style="font-size:0.8rem;opacity:0.9;">${esc(label)}</span>
      </div>`
      )
      .join('');
  }

  function renderRecommendedSection() {
    const section = document.getElementById('recommended-section');
    if (!section) return;
    const recommended = [...state.allProducts]
      .sort((a, b) => Number(b.rating) - Number(a.rating))
      .slice(0, 5);
    if (!recommended.length) {
      section.innerHTML = '';
      return;
    }

    const recentHtml = state.recentlyViewed.length
      ? `<div class="card-panel" style="margin-bottom:18px;">
          <div class="section-head" style="margin-bottom:10px;">
            <div>
              <h2>Recently Viewed</h2>
              <p class="muted">Jump back into items you inspected.</p>
            </div>
          </div>
          <div style="display:flex;gap:12px;overflow-x:auto;padding-bottom:6px;">
            ${state.recentlyViewed
              .map(
                (p) => `<button type="button" class="quad-item" style="min-width:190px;max-width:200px;flex-shrink:0;" data-open-slug="${esc(p.slug)}">
                <img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" />
                <p>${esc(p.name)}</p>
                <small>${fmtInr(p.price)}</small>
              </button>`
              )
              .join('')}
          </div>
        </div>`
      : '';

    section.innerHTML = `
      ${recentHtml}
      <div class="card-panel" style="padding:0;overflow:hidden;">
        <div class="section-head" style="padding:20px 22px 0;margin-bottom:0;">
          <div>
            <h2>Recommended For You</h2>
            <p class="muted">Top-rated sustainable swaps chosen by the EARTHLY community.</p>
          </div>
        </div>
        <div class="product-row-5" id="rec-grid">
          ${recommended.map((p) => productCardHtml(p)).join('')}
        </div>
      </div>
    `;

    section.querySelectorAll('[data-open-slug]').forEach((b) =>
      b.addEventListener('click', () => openProductModal(b.getAttribute('data-open-slug')))
    );
    bindProductGridEvents(document.getElementById('rec-grid'));
  }

  function renderCompareTray() {
    const tray = document.getElementById('compare-tray');
    const footBtn = document.getElementById('footer-compare-btn');
    tray?.classList.toggle('hidden', state.compare.length === 0);
    footBtn?.classList.toggle('hidden', state.compare.length === 0);
    document.getElementById('compare-count').textContent = String(state.compare.length);
    document.getElementById('footer-compare-count').textContent = String(state.compare.length);
    document.getElementById('compare-tray-thumbs').innerHTML = state.compare
      .map((p) => `<img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" title="${esc(p.name)}" />`)
      .join('');
  }

  function refreshAllProductGrids() {
    renderFlashDeals();
    renderCatalogGrid();
    renderMovingReel();
    renderRecommendedSection();
  }

  // --- DATA FETCHING ---
  async function loadMetaAndCatalog() {
    const [catRes, brandRes, prodRes, impRes] = await Promise.all([
      apiFetch('/categories'),
      apiFetch('/brands'),
      apiFetch('/products'),
      apiFetch('/impact'),
    ]);
    state.categories = catRes.categories || [];
    state.brands = brandRes.brands || [];
    state.allProducts = prodRes.products || [];
    state.filteredProducts = state.allProducts;
    state.impact = impRes;
    const gb = document.getElementById('gate-stat-bottles');
    const gt = document.getElementById('gate-stat-trees');
    if (gb) gb.textContent = Number(impRes.plasticBottlesSaved || 342600).toLocaleString('en-IN');
    if (gt) gt.textContent = Number(impRes.treesPlanted || 14820).toLocaleString('en-IN');

    renderCategoryStrip();
    renderHero();
    renderStudioSpotlight();
    renderQuadrants();
    renderMovingReel();
    renderRoutineStudio();
    renderValuesGrid();
    renderFlashDeals();
    renderBrandsRow();
    renderSidebarDepartments();
    renderCatalogGrid();
    renderImpact();
    renderRecommendedSection();
  }

  async function fetchFilteredProducts() {
    const params = new URLSearchParams();
    if (state.filters.q.trim()) params.set('q', state.filters.q.trim());
    if (state.filters.category !== 'all') params.set('category', state.filters.category);
    if (state.filters.brand !== 'all') params.set('brand', state.filters.brand);
    if (state.filters.value) params.set('value', state.filters.value);
    if (state.filters.maxPrice < MAX_PRICE_INR) params.set('maxPrice', String(state.filters.maxPrice));
    if (state.filters.onlyNew) params.set('new_arrival', 'true');
    params.set('sort', state.filters.sort);

    const res = await apiFetch(`/products?${params.toString()}`);
    state.filteredProducts = res.products || [];
    renderCatalogGrid();
  }

  function resetAllFilters() {
    state.filters = {
      q: '',
      category: 'all',
      brand: 'all',
      value: '',
      maxPrice: MAX_PRICE_INR,
      minRating: 0,
      sort: 'popularity',
      onlyNew: false,
    };
    const sInput = document.getElementById('search-input');
    if (sInput) sInput.value = '';
    const pRange = document.getElementById('price-range');
    if (pRange) pRange.value = String(MAX_PRICE_INR);
    const pLabel = document.getElementById('price-cap-label');
    if (pLabel) pLabel.textContent = `Up to ${fmtInr(MAX_PRICE_INR)}`;
    document.querySelectorAll('#price-cap-chips button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-cap') === String(MAX_PRICE_INR));
    });
    document.querySelectorAll('#rating-filter-list button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-rating') === '0');
    });
    document.querySelectorAll('#sort-tabs button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-sort') === 'popularity');
    });
    renderCategoryStrip();
    renderSubNav();
    renderValuesGrid();
    renderSidebarDepartments();
    fetchFilteredProducts();
  }

  // --- CART & WISHLIST ---
  async function syncAuthedData() {
    if (!accessToken) return;
    if (state.cart.length > 0) {
      for (const item of state.cart) {
        await apiFetch('/cart/items', {
          method: 'POST',
          body: JSON.stringify({
            productId: item.product_id,
            quantity: item.quantity,
            variantLabel: item.variant_label,
          }),
        });
      }
    }
    const [cRes, wRes] = await Promise.all([apiFetch('/cart'), apiFetch('/wishlist')]);
    state.cart = cRes.items || [];
    state.wishlist = wRes.items || [];
    updateAuthHeader();
    refreshAllProductGrids();
  }

  async function addToCart(product, quantity = 1, variant) {
    const vLabel = variant || (product.variants || ['Standard'])[0];
    if (state.user && accessToken) {
      const res = await apiFetch('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity, variantLabel: vLabel }),
      });
      state.cart = res.items || [];
    } else {
      const existing = state.cart.find((i) => i.product_id === product.id && i.variant_label === vLabel);
      if (existing) {
        existing.quantity = Math.min(product.stock, existing.quantity + quantity);
      } else {
        const unitPrice = vLabel.includes('Auto-Refill')
          ? Number((product.price * 0.9).toFixed(2))
          : Number(product.price);
        state.cart.unshift({
          id: Date.now() + Math.random(),
          product_id: product.id,
          name: product.name,
          slug: product.slug,
          price: unitPrice,
          original_price: product.original_price,
          stock: product.stock,
          quantity,
          variant_label: vLabel,
          image: (product.images || [])[0] || '',
          bottles_saved_per_unit: product.bottles_saved_per_unit,
          co2_saved_kg_per_unit: product.co2_saved_kg_per_unit,
        });
      }
    }
    updateAuthHeader();
    toast(`Added "${product.name}" to your cart.`);
  }

  async function toggleWishlist(productId) {
    if (state.user && accessToken) {
      const res = await apiFetch('/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      state.wishlist = res.items || [];
      toast(res.added ? 'Saved to wishlist.' : 'Removed from wishlist.');
    } else {
      const prod = state.allProducts.find((p) => p.id === productId);
      if (!prod) return;
      const exists = state.wishlist.some((p) => p.id === productId);
      state.wishlist = exists ? state.wishlist.filter((p) => p.id !== productId) : [prod, ...state.wishlist];
      toast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
    }
    updateAuthHeader();
    refreshAllProductGrids();
  }

  function toggleCompare(productId) {
    const prod = state.allProducts.find((p) => p.id === productId);
    if (!prod) return;
    if (state.compare.some((p) => p.id === productId)) {
      state.compare = state.compare.filter((p) => p.id !== productId);
    } else if (state.compare.length >= 3) {
      toast('Compare supports up to 3 products side by side.');
      return;
    } else {
      state.compare.push(prod);
    }
    renderCompareTray();
    refreshAllProductGrids();
  }

  // --- CART DRAWER ---
  function openCartDrawer() {
    document.getElementById('cart-drawer-backdrop').classList.remove('hidden');
    renderCartDrawer();
  }

  function renderCartDrawer() {
    const body = document.getElementById('cart-drawer-body');
    if (!state.cart.length) {
      body.innerHTML = `<div style="text-align:center;padding:40px 10px;">
        <p style="font-size:2rem;margin:0;">🛍️</p>
        <h3>Your eco-cart is empty</h3>
        <p class="muted">Explore plastic-free essentials to start saving CO₂ and bottles.</p>
      </div>`;
      return;
    }
    const subtotal = state.cart.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
    const shipping = subtotal >= FREE_SHIPPING_INR ? 0 : STANDARD_SHIPPING_INR;
    const couponDisc = state.appliedCoupon ? state.appliedCoupon.discount : 0;
    const ptsDisc =
      state.redeemPoints && state.user && state.user.green_points >= 100
        ? Math.min(Math.floor(state.user.green_points / 100) * 250, Math.max(0, subtotal - couponDisc), 2000)
        : 0;
    const total = Math.max(0, subtotal - couponDisc - ptsDisc + shipping);
    const bottles = state.cart.reduce((s, i) => s + Number(i.bottles_saved_per_unit || 8) * i.quantity, 0);

    body.innerHTML = `
      <div>
        ${state.cart
          .map(
            (it) => `<div class="cart-item-row">
            <img src="${safeImg(it.image)}" alt="${esc(it.name)}" />
            <div style="flex:1;min-width:0;">
              <strong style="font-size:0.84rem;display:block;">${esc(it.name)}</strong>
              <small class="muted">${esc(it.variant_label)}</small>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                <div class="qty-stepper">
                  <button type="button" data-qty-dec="${it.id}">−</button>
                  <span>${it.quantity}</span>
                  <button type="button" data-qty-inc="${it.id}">+</button>
                </div>
                <strong class="text-green">${fmtInr(Number(it.price) * it.quantity)}</strong>
              </div>
              <button type="button" class="link-muted" style="margin-top:5px;font-size:0.72rem;" data-rm-item="${it.id}">Remove</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <div class="summary-box">
        <p style="margin:0 0 8px;font-size:0.78rem;font-weight:700;color:var(--green);">♻️ Order saves ${bottles} plastic bottles · Free shipping over ${fmtInr(FREE_SHIPPING_INR)}</p>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input type="text" id="coupon-input" class="text-input" placeholder="Coupon (EARTH15, GREEN10)" value="${esc(state.appliedCoupon?.code || '')}" />
          <button type="button" id="apply-coupon-btn" class="btn-green-sm">Apply</button>
        </div>
        ${
          state.user && state.user.green_points >= 100
            ? `<label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;margin-bottom:8px;">
                <input type="checkbox" id="redeem-pts-chk" ${state.redeemPoints ? 'checked' : ''} />
                Redeem Green Points (${state.user.green_points} pts · 100 pts = ₹250)
              </label>`
            : ''
        }
        <div class="summary-line"><span>Subtotal</span><span>${fmtInr(subtotal)}</span></div>
        ${couponDisc > 0 ? `<div class="summary-line text-green"><span>Coupon (${esc(state.appliedCoupon.code)})</span><span>-${fmtInr(couponDisc)}</span></div>` : ''}
        ${ptsDisc > 0 ? `<div class="summary-line text-green"><span>Green Points</span><span>-${fmtInr(ptsDisc)}</span></div>` : ''}
        <div class="summary-line"><span>Carbon-Neutral Shipping</span><span>${shipping === 0 ? 'FREE' : fmtInr(shipping)}</span></div>
        <div class="summary-line" style="font-size:1rem;font-weight:800;border-top:1px solid var(--border);padding-top:6px;">
          <span>Total</span><span>${fmtInr(total)}</span>
        </div>
        <button type="button" id="proceed-checkout-btn" class="btn-orange" style="width:100%;margin-top:10px;padding:11px;">Proceed to Checkout →</button>
      </div>`;

    body.querySelectorAll('[data-qty-dec]').forEach((b) =>
      b.addEventListener('click', () => updateCartQty(Number(b.getAttribute('data-qty-dec')), -1))
    );
    body.querySelectorAll('[data-qty-inc]').forEach((b) =>
      b.addEventListener('click', () => updateCartQty(Number(b.getAttribute('data-qty-inc')), 1))
    );
    body.querySelectorAll('[data-rm-item]').forEach((b) =>
      b.addEventListener('click', () => updateCartQty(Number(b.getAttribute('data-rm-item')), -999))
    );
    document.getElementById('apply-coupon-btn')?.addEventListener('click', async () => {
      const code = document.getElementById('coupon-input').value.trim().toUpperCase();
      if (!code) return;
      try {
        const res = await apiFetch('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) });
        state.appliedCoupon = { code: res.coupon.code, discount: res.discount };
        toast(`Applied ${res.coupon.code} (-${fmtInr(res.discount)})!`);
        renderCartDrawer();
      } catch (err) {
        toast(err.message);
      }
    });
    document.getElementById('redeem-pts-chk')?.addEventListener('change', (e) => {
      state.redeemPoints = e.target.checked;
      renderCartDrawer();
    });
    document.getElementById('proceed-checkout-btn')?.addEventListener('click', () => {
      document.getElementById('cart-drawer-backdrop').classList.add('hidden');
      openCheckoutModal(null);
    });
  }

  async function updateCartQty(itemId, delta) {
    const target = state.cart.find((i) => i.id === itemId);
    if (!target) return;
    const nextQty = target.quantity + delta;
    if (state.user && accessToken) {
      const res =
        nextQty <= 0
          ? await apiFetch(`/cart/items/${itemId}`, { method: 'DELETE' })
          : await apiFetch(`/cart/items/${itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity: nextQty }) });
      state.cart = res.items || [];
    } else {
      state.cart =
        nextQty <= 0
          ? state.cart.filter((i) => i.id !== itemId)
          : state.cart.map((i) =>
              i.id === itemId ? Object.assign({}, i, { quantity: Math.min(i.stock, nextQty) }) : i
            );
    }
    updateAuthHeader();
    renderCartDrawer();
  }

  // --- MODAL SHELL HELPERS ---
  function showModal(html) {
    const backdrop = document.getElementById('modal-backdrop');
    const shell = document.getElementById('modal-shell');
    shell.innerHTML = html;
    backdrop.classList.remove('hidden');
    shell.querySelectorAll('[data-close-modal]').forEach((el) => el.addEventListener('click', closeModal));
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  // --- PRODUCT DETAIL MODAL ---
  async function openProductModal(slug, initialColorName) {
    try {
      const data = await apiFetch(`/products/${encodeURIComponent(slug)}`);
      const p = data.product;
      state.recentlyViewed = [p, ...state.recentlyViewed.filter((x) => x.id !== p.id)].slice(0, 5);
      renderRecommendedSection();

      const imgs = p.images || [];
      const colors = p.color_options || [];
      const isLineup = isMultiColorLineup(imgs[0] || '');
      const initialColorIdx = initialColorName
        ? Math.max(0, colors.findIndex((c) => c.name === initialColorName))
        : isLineup
          ? -1
          : 0;
      let activeDetailColor = initialColorIdx >= 0 ? colors[initialColorIdx] || null : null;
      const variants = [
        ...(p.variants || ['Standard']),
        'Auto-Refill 30d (Save 10%)',
        'Auto-Refill 60d (Save 10%)',
      ];

      showModal(`
        <div class="modal-header">
          <div>
            <span style="font-size:11px;font-weight:800;text-transform:uppercase;color:#15803D;">${esc(p.brand_name)} · ${esc(p.category_name)}</span>
            <h3 style="font-size:1.25rem;margin-top:2px;">${esc(p.name)}</h3>
          </div>
          <button type="button" class="close-x" data-close-modal>✕</button>
        </div>
        <div class="modal-body">
          <div class="detail-grid">
            <div>
              <img id="detail-hero-img" class="detail-main-img" src="${safeImg(imgs[0])}" alt="${esc(p.name)}" />
              <div class="detail-thumbs">
                ${imgs.map((src, i) => `<img src="${safeImg(src)}" class="${i === 0 ? 'active' : ''}" data-thumb-src="${safeImg(src)}" alt="Preview ${i + 1}" />`).join('')}
              </div>
              <div class="summary-box">
                <strong>♻️ 1-Year Plastic &amp; Savings Impact</strong>
                <p class="muted" style="margin:4px 0 0;">Switching prevents ~<strong>${Number(p.bottles_saved_per_unit) * 12}</strong> single-use bottles/yr &amp; offsets <strong>${(Number(p.co2_saved_kg_per_unit) * 12).toFixed(1)} kg CO₂</strong>.</p>
              </div>
            </div>
            <div>
              <span class="card-rating">★ ${Number(p.rating).toFixed(1)} · ${Number(p.review_count)} Reviews</span>
              <div class="card-price-row" style="margin-top:8px;">
                <span style="font-size:1.6rem;font-weight:800;color:var(--green);" id="detail-live-price">${fmtInr(p.price)}</span>
                <span class="card-mrp">${fmtInr(p.original_price)}</span>
              </div>
              <p class="muted" style="margin-top:8px;">${esc(p.description)}</p>
              <p style="font-size:0.8rem;"><strong>Materials:</strong> ${esc(p.materials)}</p>
              ${
                colors.length
                  ? `<div style="margin:10px 0;">
                      <span class="filter-title">Finish / Shade: <strong id="detail-shade-name" class="text-green">${esc(activeDetailColor ? activeDetailColor.name : 'All Shades')}</strong></span>
                      <div class="swatch-row">
                        ${colors.map((c, idx) => `<button type="button" class="swatch-dot ${idx === initialColorIdx ? 'active' : ''}" style="background:${esc(c.hex)};width:22px;height:22px;" data-d-col="${idx}" title="${esc(c.name)}"></button>`).join('')}
                      </div>
                    </div>`
                  : ''
              }
              <div style="margin:10px 0;">
                <label class="filter-title">Variant / Auto-Refill Option:</label>
                <select id="detail-variant-select" class="select-input">
                  ${variants.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('')}
                </select>
              </div>
              <div style="display:flex;gap:8px;margin-top:12px;">
                <button type="button" id="detail-add-btn" class="btn-amber" style="flex:1;padding:11px;">🛍️ Add to Cart</button>
                <button type="button" id="detail-buy-btn" class="btn-orange" style="flex:1;padding:11px;">⚡ Buy Now</button>
              </div>
              <div style="margin-top:12px;display:flex;gap:6px;">
                <input type="text" id="pincode-input" class="text-input" placeholder="Check delivery PIN code (e.g. 400001)" />
                <button type="button" id="pincode-check-btn" class="btn-outline">Check</button>
              </div>
              <p id="pincode-result" class="text-green" style="font-size:0.78rem;font-weight:700;margin:6px 0 0;"></p>
            </div>
          </div>

          <hr style="border:none;border-top:1px solid var(--border);margin:20px 0;" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;">
            <div>
              <h4>Customer Reviews (${(p.reviews || []).length})</h4>
              <div id="detail-reviews-list" style="margin-top:8px;">
                ${
                  (p.reviews || [])
                    .slice(0, 4)
                    .map(
                      (r) => `<div class="order-card">
                  <strong>★ ${r.rating} · ${esc(r.title)}</strong>
                  <p style="margin:4px 0;font-size:0.8rem;">${esc(r.comment)}</p>
                  <small class="muted">${esc(r.author_name)} · <button type="button" class="link-muted" data-helpful-id="${r.id}">👍 Helpful (${r.helpful_count || 0})</button></small>
                </div>`
                    )
                    .join('') || '<p class="muted">Be the first to review!</p>'
                }
              </div>
              <form id="review-form" class="form-stack" style="margin-top:8px;">
                <select id="rev-rating" class="select-input"><option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option></select>
                <input id="rev-title" class="text-input" placeholder="Review headline" required />
                <textarea id="rev-comment" class="text-input" rows="2" placeholder="Share your plastic-free experience..." required></textarea>
                <button type="submit" class="btn-green-sm">Submit Verified Review</button>
              </form>
            </div>
            <div>
              <h4>Product Q&amp;A (${(p.questions || []).length})</h4>
              <div id="detail-qa-list" style="margin-top:8px;">
                ${
                  (p.questions || [])
                    .slice(0, 4)
                    .map(
                      (q) => `<div class="order-card">
                  <strong style="font-size:0.8rem;">Q: ${esc(q.question)}</strong>
                  <p style="margin:4px 0;font-size:0.78rem;color:var(--green);">A: ${esc(q.answer)}</p>
                </div>`
                    )
                    .join('') || '<p class="muted">Ask a question about materials or packaging.</p>'
                }
              </div>
              <form id="qa-form" class="form-stack" style="margin-top:8px;">
                <input id="qa-input" class="text-input" placeholder="Ask about materials or shipping..." required />
                <button type="submit" class="btn-outline">Ask Product Specialist</button>
              </form>
            </div>
          </div>
        </div>`);

      let currentDetailSrc = imgs[0] || '';
      applySelectiveColorToImg(document.getElementById('detail-hero-img'), currentDetailSrc, activeDetailColor, Math.max(0, initialColorIdx), true);

      document.querySelectorAll('[data-thumb-src]').forEach((t) =>
        t.addEventListener('click', () => {
          currentDetailSrc = t.getAttribute('data-thumb-src');
          applySelectiveColorToImg(document.getElementById('detail-hero-img'), currentDetailSrc, activeDetailColor, 0, true);
          document.querySelectorAll('[data-thumb-src]').forEach((x) => x.classList.remove('active'));
          t.classList.add('active');
        })
      );
      document.querySelectorAll('[data-d-col]').forEach((dot) =>
        dot.addEventListener('click', () => {
          const ci = Number(dot.getAttribute('data-d-col'));
          const togglingOff = isLineup && activeDetailColor?.name === colors[ci]?.name;
          activeDetailColor = togglingOff ? null : colors[ci];
          currentDetailSrc = imgs[0] || currentDetailSrc;
          document.querySelectorAll('[data-d-col]').forEach((x, xi) => x.classList.toggle('active', !togglingOff && xi === ci));
          applySelectiveColorToImg(document.getElementById('detail-hero-img'), currentDetailSrc, activeDetailColor, ci, true);
          const nm = document.getElementById('detail-shade-name');
          if (nm) nm.textContent = activeDetailColor ? activeDetailColor.name : 'All Shades';
        })
      );
      document.getElementById('detail-variant-select')?.addEventListener('change', (e) => {
        const isRefill = e.target.value.includes('Auto-Refill');
        document.getElementById('detail-live-price').textContent = fmtInr(isRefill ? p.price * 0.9 : p.price);
      });
      const chosenDetailVariant = () => {
        const v = document.getElementById('detail-variant-select').value;
        const effectiveCol = activeDetailColor || (isLineup ? colors[0] || null : null);
        return effectiveCol ? (v === 'Standard' ? effectiveCol.name : `${effectiveCol.name} · ${v}`) : v;
      };
      document.getElementById('detail-add-btn')?.addEventListener('click', async () => {
        await addToCart(p, 1, chosenDetailVariant());
      });
      document.getElementById('detail-buy-btn')?.addEventListener('click', () => {
        openCheckoutModal({ product: p, quantity: 1, variant: chosenDetailVariant() });
      });
      document.getElementById('pincode-check-btn')?.addEventListener('click', async () => {
        const pin = document.getElementById('pincode-input').value.trim();
        try {
          const res = await apiFetch(`/delivery/check?pincode=${encodeURIComponent(pin)}`);
          document.getElementById('pincode-result').textContent = `✓ Arrives by ${res.etaDate} via ${res.courier} (${res.pincode})`;
        } catch (err) {
          document.getElementById('pincode-result').textContent = err.message;
        }
      });
      document.querySelectorAll('[data-helpful-id]').forEach((btn) =>
        btn.addEventListener('click', async () => {
          const res = await apiFetch(`/reviews/${btn.getAttribute('data-helpful-id')}/helpful`, { method: 'POST' });
          btn.textContent = `👍 Helpful (${res.helpful_count})`;
        })
      );
      document.getElementById('review-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!accessToken) {
          openAuthModal();
          return;
        }
        await apiFetch(`/products/${p.id}/reviews`, {
          method: 'POST',
          body: JSON.stringify({
            rating: Number(document.getElementById('rev-rating').value),
            title: document.getElementById('rev-title').value,
            comment: document.getElementById('rev-comment').value,
          }),
        });
        toast('Review published!');
        openProductModal(p.slug, activeDetailColor?.name);
      });
      document.getElementById('qa-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!accessToken) {
          openAuthModal();
          return;
        }
        await apiFetch(`/products/${p.id}/questions`, {
          method: 'POST',
          body: JSON.stringify({ question: document.getElementById('qa-input').value }),
        });
        toast('Specialist answered your question!');
        openProductModal(p.slug, activeDetailColor?.name);
      });
    } catch (err) {
      toast(err.message);
    }
  }

  // --- AUTH MODAL ---
  function openAuthModal(afterLoginCallback) {
    let mode = 'login';
    const render = () => {
      showModal(`
        <div class="modal-header">
          <h3>${mode === 'quick' ? 'Sign In with Phone' : mode === 'login' ? 'Sign In to EARTHLY' : mode === 'register' ? 'Create Eco Account (+₹1,000 Wallet Bonus)' : 'Reset Password'}</h3>
          <button type="button" class="close-x" data-close-modal>✕</button>
        </div>
        <div class="modal-body" style="max-width:460px;margin:0 auto;width:100%;">
          <div class="tab-bar">
            <button type="button" class="${mode === 'login' ? 'active' : ''}" data-auth-mode="login">Sign In</button>
            <button type="button" class="${mode === 'quick' ? 'active' : ''}" data-auth-mode="quick">Phone</button>
            <button type="button" class="${mode === 'register' ? 'active' : ''}" data-auth-mode="register">Create Account</button>
            <button type="button" class="${mode === 'reset' ? 'active' : ''}" data-auth-mode="reset">Forgot</button>
          </div>
          <form id="auth-form" class="form-stack">
            ${mode === 'quick' ? `<input id="auth-phone" type="tel" class="text-input" value="" placeholder="10-digit Mobile (e.g. 9876543210)" required /><input id="auth-quick-name" class="text-input" placeholder="Full Name (optional)" />` : ''}
            ${mode === 'register' ? '<input id="auth-name" class="text-input" placeholder="Full Name" required />' : ''}
            ${mode === 'login' || mode === 'register' || mode === 'reset' ? '<input id="auth-email" type="email" class="text-input" placeholder="Email Address" required />' : ''}
            ${mode === 'login' || mode === 'register' ? '<input id="auth-password" type="password" class="text-input" minlength="8" placeholder="Password (8+ characters)" required />' : ''}
            ${mode === 'reset' ? '<input id="auth-reset-code" class="text-input" placeholder="Reset Code (leave blank to generate)" /><input id="auth-new-pass" type="password" class="text-input" placeholder="New Password (after receiving code)" />' : ''}
            <button type="submit" class="btn-green-sm" style="padding:11px;">${mode === 'quick' ? 'Continue &amp; Sign In' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Submit'}</button>
          </form>
        </div>`);

      document.querySelectorAll('[data-auth-mode]').forEach((b) =>
        b.addEventListener('click', () => {
          mode = b.getAttribute('data-auth-mode');
          render();
        })
      );
      document.getElementById('auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          if (mode === 'quick') {
            const res = await apiFetch('/auth/quick-login', {
              method: 'POST',
              body: JSON.stringify({
                channel: 'mobile',
                identifier: document.getElementById('auth-phone').value.trim(),
                name: document.getElementById('auth-quick-name').value.trim(),
              }),
            });
            accessToken = res.token;
            state.user = res.user;
            closeModal();
            await syncAuthedData();
            toast(`Welcome, ${res.user.name}!`);
            if (typeof afterLoginCallback === 'function') afterLoginCallback();
            return;
          }
          const email = document.getElementById('auth-email').value.trim();
          if (mode === 'reset') {
            const code = document.getElementById('auth-reset-code').value.trim();
            const np = document.getElementById('auth-new-pass').value;
            if (!code) {
              const res = await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
              toast(res.previewResetCode ? `Reset Code: ${res.previewResetCode}` : res.message);
            } else {
              const res = await apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, code, newPassword: np }) });
              toast(res.message);
              mode = 'login';
              render();
            }
            return;
          }
          const password = document.getElementById('auth-password').value;
          const payload =
            mode === 'register'
              ? { name: document.getElementById('auth-name').value.trim(), email, password, phone: '' }
              : { email, password };
          const res = await apiFetch(mode === 'register' ? '/auth/register' : '/auth/login', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          accessToken = res.token;
          state.user = res.user;
          closeModal();
          await syncAuthedData();
          toast(`Welcome, ${res.user.name}!`);
          if (typeof afterLoginCallback === 'function') afterLoginCallback();
        } catch (err) {
          toast(err.message);
        }
      });
    };
    render();
  }

  // --- CHECKOUT & CELEBRATION ---
  function openCheckoutModal(directItem) {
    if (!state.user || !accessToken) {
      toast('Please sign in to complete your order.');
      openAuthModal(() => openCheckoutModal(directItem));
      return;
    }
    const items = directItem
      ? [
          {
            name: directItem.product.name,
            price: directItem.variant.includes('Auto-Refill')
              ? Number((directItem.product.price * 0.9).toFixed(2))
              : Number(directItem.product.price),
            quantity: directItem.quantity,
            variant_label: directItem.variant,
          },
        ]
      : state.cart;
    if (!items.length) {
      toast('Your cart is empty.');
      return;
    }

    const subtotal = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
    const shipping = subtotal >= FREE_SHIPPING_INR ? 0 : STANDARD_SHIPPING_INR;

    showModal(`
      <div class="modal-header">
        <h3>🌿 Plastic-Free Checkout</h3>
        <button type="button" class="close-x" data-close-modal>✕</button>
      </div>
      <div class="modal-body">
        <form id="checkout-form" class="form-stack">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <input id="ck-name" class="text-input" value="${esc(state.user.name)}" placeholder="Full Name" required />
            <input id="ck-phone" class="text-input" value="${esc(state.user.phone || '+91 98450 12345')}" placeholder="Phone" required />
          </div>
          <input id="ck-street" class="text-input" placeholder="Street Address" required />
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
            <input id="ck-city" class="text-input" placeholder="City" required />
            <input id="ck-state" class="text-input" placeholder="State" required />
            <input id="ck-zip" class="text-input" placeholder="PIN Code" required />
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;">
            <input type="checkbox" id="ck-wallet" ${Number(state.user.wallet_balance || 0) > 0 ? 'checked' : ''} />
            Apply Eco-Wallet Credit (${fmtInr(state.user.wallet_balance || 0)} available)
          </label>
          <select id="ck-method" class="select-input">
            <option value="card_test">Credit / Debit Card (Test Gateway · •••• 4242)</option>
            <option value="upi_test">UPI / Instant Pay (Test Gateway)</option>
            <option value="cod">Cash on Delivery</option>
          </select>
          <div class="summary-box">
            <div class="summary-line"><span>Items Subtotal</span><span>${fmtInr(subtotal)}</span></div>
            <div class="summary-line"><span>Carbon-Neutral Shipping</span><span>${shipping === 0 ? 'FREE' : fmtInr(shipping)}</span></div>
          </div>
          <button type="submit" class="btn-orange" style="padding:12px;font-size:0.92rem;">Place Carbon-Neutral Order →</button>
        </form>
      </div>`);

    document.getElementById('checkout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/orders', {
          method: 'POST',
          body: JSON.stringify({
            address: {
              full_name: document.getElementById('ck-name').value.trim(),
              phone: document.getElementById('ck-phone').value.trim(),
              street: document.getElementById('ck-street').value.trim(),
              city: document.getElementById('ck-city').value.trim(),
              state: document.getElementById('ck-state').value.trim(),
              postal_code: document.getElementById('ck-zip').value.trim(),
            },
            couponCode: state.appliedCoupon?.code || null,
            redeemPoints: state.redeemPoints,
            useWallet: document.getElementById('ck-wallet').checked,
            paymentMethod: document.getElementById('ck-method').value,
            last4: '4242',
            directItems: directItem
              ? [{ productId: directItem.product.id, quantity: directItem.quantity, variantLabel: directItem.variant }]
              : null,
          }),
        });
        state.user = res.user;
        if (!directItem) {
          state.cart = [];
          state.appliedCoupon = null;
          state.redeemPoints = false;
        }
        updateAuthHeader();
        loadMetaAndCatalog();
        showOrderCelebration(res.order);
      } catch (err) {
        toast(err.message);
      }
    });
  }

  function showOrderCelebration(order) {
    showModal(`
      <div class="modal-header" style="background:linear-gradient(90deg,#14532d,#15803d);color:#fff;">
        <h3>🎉 Order Confirmed — ${esc(order.order_number)}</h3>
        <button type="button" class="close-x" data-close-modal>✕</button>
      </div>
      <div class="modal-body" style="text-align:center;">
        <p style="font-size:2.4rem;margin:6px 0;">🌿📦</p>
        <h3>Packed 100% Plastic-Free!</h3>
        <p class="muted">You earned <strong class="text-green">+${order.points_earned} Green Points</strong>. Total Paid: <strong>${fmtInr(order.total_amount)}</strong></p>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:16px;">
          <button type="button" id="cel-track-btn" class="btn-green-sm">Track Order &amp; Invoice</button>
          <button type="button" class="btn-outline" data-close-modal>Continue Shopping</button>
        </div>
      </div>`);
    document.getElementById('cel-track-btn')?.addEventListener('click', () => openAccountModal('orders'));
  }

  // --- ACCOUNT MODAL (Orders, Tier, Invoice, Wallet, Subscriptions, Wishlist, Profile) ---
  async function openAccountModal(initialTab = 'orders') {
    if (!state.user || !accessToken) {
      openAuthModal(() => openAccountModal(initialTab));
      return;
    }
    let tab = initialTab;
    let trackedOrder = null;
    const [ordRes, walRes, subRes, addrRes, quotesRes] = await Promise.all([
      apiFetch('/orders'),
      apiFetch('/wallet'),
      apiFetch('/subscriptions'),
      apiFetch('/addresses'),
      apiFetch('/quotes').catch(() => ({ quotes: [] })),
    ]);

    const downloadPrintableHtmlInvoice = (ord) => {
      const taxableValue = (Number(ord.total_amount || 0) / 1.18);
      const halfGst = ((Number(ord.total_amount || 0) - taxableValue) / 2);
      const rows = (ord.items || [])
        .map(
          (it) =>
            `<tr><td style="padding:8px;border-bottom:1px solid #e2e8f0;">${esc(it.product_name)} (${esc(it.variant_label)})<br/><small style="color:#64748b;">HSN 9619 / 7323 · 18% GST Incl.</small></td><td style="text-align:center;">${Number(it.quantity)}</td><td style="text-align:right;">${fmtInr(it.unit_price)}</td><td style="text-align:right;">${fmtInr(Number(it.unit_price) * Number(it.quantity))}</td></tr>`
        )
        .join('');
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(ord.order_number)} GST Tax Invoice</title></head><body style="font-family:sans-serif;padding:28px;max-width:740px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #15803d;padding-bottom:12px;">
          <div><h1 style="color:#15803d;margin:0;">EARTHLY — GST Tax &amp; Eco-Impact Invoice</h1><p style="margin:4px 0 0;font-size:12px;color:#475569;">Earthly Sustainable Living Pvt. Ltd. · Bengaluru · GSTIN: 27AABCE4921M1Z8</p></div>
          <div style="text-align:right;font-size:12px;"><strong>${esc(ord.order_number)}</strong><br/>Status: ${esc(ord.status)}</div>
        </div>
        <p style="font-size:13px;"><strong>Customer:</strong> ${esc(state.user.name)} (${esc(state.user.email)})</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;"><thead><tr style="background:#f1f5f9;"><th style="text-align:left;padding:8px;">Item &amp; HSN</th><th>Qty</th><th style="text-align:right;">Unit</th><th style="text-align:right;">Total</th></tr></thead><tbody>${rows}</tbody></table>
        <div style="margin-left:auto;max-width:300px;font-size:13px;">
          <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Taxable Value</span><span>${fmtInr(taxableValue)}</span></div>
          <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>CGST (9%)</span><span>${fmtInr(halfGst)}</span></div>
          <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>SGST (9%)</span><span>${fmtInr(halfGst)}</span></div>
          <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-size:1.05rem;font-weight:800;color:#15803d;"><span>Grand Total (Incl. GST)</span><span>${fmtInr(ord.total_amount)}</span></div>
        </div>
        <button onclick="window.print()" style="padding:9px 16px;background:#15803d;color:#fff;border:none;border-radius:8px;font-weight:700;margin-top:14px;">Print / Save PDF</button>
      </body></html>`;
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${ord.order_number}-gst-invoice.html`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`Downloaded GST Tax Invoice for ${ord.order_number}.`);
    };

    const render = () => {
      const pts = Number(state.user.green_points || 0);
      const tier =
        pts >= 500
          ? { name: 'Earth Champion', next: 1000, pct: 100 }
          : pts >= 250
            ? { name: 'Canopy Guardian', next: 500, pct: Math.round((pts / 500) * 100) }
            : pts >= 120
              ? { name: 'Sprout Member', next: 250, pct: Math.round((pts / 250) * 100) }
              : { name: 'Eco Seedling', next: 120, pct: Math.round((pts / 120) * 100) };

      const getOrderVisual = (status) => {
        const s = String(status || '').toLowerCase();
        if (s.includes('cancel')) return { key: 'cancelled', icon: '✕', label: status || 'Cancelled', short: 'Cancelled', stage: -1, pct: 100 };
        if (s.includes('return')) return { key: 'returned', icon: '↺', label: status || 'Return Requested', short: 'Return Requested', stage: -1, pct: 100 };
        if (s === 'delivered') return { key: 'delivered', icon: '✓', label: 'Delivered', short: 'Delivered', stage: 3, pct: 100 };
        if (s.includes('transit') || s.includes('ship') || s.includes('delivery')) {
          return { key: 'transit', icon: '🚚', label: status === 'Carbon-Neutral Transit' ? 'In Transit · Carbon-Neutral' : (status || 'In Transit'), short: 'In Transit', stage: 2, pct: 72 };
        }
        if (s.includes('pack') || s.includes('process')) {
          return { key: 'processing', icon: '📦', label: status === 'Packed Plastic-Free' ? 'Processing · Packed Plastic-Free' : (status || 'Processing'), short: 'Processing', stage: 1, pct: 40 };
        }
        return { key: 'placed', icon: '🕒', label: status || 'Order Placed', short: 'Order Placed', stage: 0, pct: 12 };
      };

      let tabBody = '';
      if (tab === 'orders') {
        const displayOrders = trackedOrder ? [trackedOrder] : (ordRes.orders || []);
        const stageLabels = ['Order Placed', 'Processing', 'In Transit', 'Delivered'];
        tabBody = `
          <form id="order-lookup-form" style="display:flex;gap:8px;margin-bottom:12px;">
            <input id="order-lookup-input" class="text-input" value="${esc(trackedOrder?.order_number || '')}" placeholder="Track Order ID (e.g. ETH-2026-4912)" />
            <button type="submit" class="btn-green-sm">Track</button>
            ${trackedOrder ? '<button type="button" id="order-lookup-reset" class="btn-outline">Show All</button>' : ''}
          </form>
          <div class="tier-box">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>🏆 Eco-Member Tier: ${tier.name}</strong>
              <span class="text-green" style="font-weight:800;">${pts} / ${tier.next} pts</span>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, tier.pct)}%"></div></div>
          </div>
          ${displayOrders
            .map((o) => {
              const vis = getOrderVisual(o.status);
              const progressHtml =
                vis.stage >= 0
                  ? `<div class="order-stepper-wrap">
                      <div class="order-stepper-head">
                        <span class="order-status-inline order-status--${vis.key}">${vis.icon} Stage ${vis.stage + 1} of 4 · ${esc(vis.short)}</span>
                        <span class="muted">${vis.pct}%</span>
                      </div>
                      <div class="order-stepper-track">
                        <div class="order-stepper-fill order-stepper-fill--${vis.key}" style="width:${vis.pct}%"></div>
                      </div>
                      <div class="order-stepper-stages">
                        ${stageLabels.map((lbl, idx) => `<span class="${idx <= vis.stage ? 'done' : ''}">${lbl}</span>`).join('')}
                      </div>
                    </div>`
                  : `<div class="order-stepper-wrap">
                      <div class="order-stepper-head">
                        <span class="order-status-inline order-status--${vis.key}">${vis.icon} ${esc(vis.label)}</span>
                      </div>
                      <div class="order-stepper-track">
                        <div class="order-stepper-fill order-stepper-fill--${vis.key}" style="width:100%"></div>
                      </div>
                    </div>`;
              return `<div class="order-card">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;">
              <div><strong class="mono">${esc(o.order_number)}</strong> · <small class="muted">${esc((o.created_at || '').slice(0, 10))}</small></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <span class="order-status-inline order-status--${vis.key}">${vis.icon} ${esc(vis.label)}</span>
                <strong>${fmtInr(o.total_amount)}</strong>
                <button type="button" class="btn-amber" data-reorder="${o.id}">Buy Again</button>
                <button type="button" class="btn-outline" data-invoice="${o.id}">🖨️ GST Invoice</button>
                ${o.status === 'Order Placed' ? `<button type="button" class="btn-outline" data-cancel-ord="${o.id}">Cancel</button>` : ''}
                ${o.status !== 'Cancelled' && o.status !== 'Return Requested' ? `<button type="button" class="btn-outline" data-return-ord="${o.id}">Return</button>` : ''}
              </div>
            </div>
            ${progressHtml}
          </div>`;
            })
            .join('') || '<p class="muted">No orders placed yet.</p>'}`;
      } else if (tab === 'quotes') {
        const list = quotesRes.quotes || [];
        tabBody = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span class="muted">Corporate Bulk Procurement &amp; GST Quotes</span>
            <button type="button" id="open-rfq-from-acc" class="btn-green-sm">+ New Bulk RFQ</button>
          </div>
          ${list
            .map(
              (q) => `<div class="order-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <strong class="mono">${esc(q.quote_number)}</strong> · <strong>${esc(q.company_name)}</strong>
                  <p class="muted" style="margin:2px 0;">${esc(q.product_name)} × ${q.quantity} units (${q.discount_percent}% B2B Tier) · ${esc(q.delivery_city)}</p>
                </div>
                <div style="text-align:right;">
                  <strong class="text-green">${fmtInr(q.quoted_total)}</strong><br/>
                  <small class="muted">${esc(q.status)}</small>
                </div>
              </div>`
            )
            .join('') || '<p class="muted">No bulk procurement RFQs submitted yet.</p>'}`;
      } else if (tab === 'wallet') {
        tabBody = `
          <div class="impact-banner" style="padding:20px;margin-bottom:14px;">
            <span class="impact-eyebrow">EARTHLY ECO-WALLET</span>
            <h2 style="margin:6px 0;">${fmtInr(walRes.wallet_balance || 0)}</h2>
            <p style="margin:0;font-size:0.8rem;">Instant credit from cancellations, returns &amp; gift cards.</p>
          </div>
          <form id="redeem-gc-form" style="display:flex;gap:8px;margin-bottom:14px;">
            <input id="gc-code-input" class="text-input" placeholder="Try EARTHGIFT25, ECOGIFT50, or PLANET15" required />
            <button type="submit" class="btn-green-sm">Redeem Gift Card</button>
          </form>
          ${(walRes.transactions || [])
            .map(
              (t) => `<div class="summary-line" style="border-bottom:1px solid var(--border);padding:6px 0;">
            <span>${esc(t.description)}</span>
            <strong style="color:${t.type === 'credit' ? 'var(--green)' : 'var(--rose)'};">${t.type === 'credit' ? '+' : '-'}${fmtInr(t.amount)}</strong>
          </div>`
            )
            .join('') || '<p class="muted">No wallet transactions yet.</p>'}`;
      } else if (tab === 'subscriptions') {
        tabBody =
          (subRes.subscriptions || [])
            .map(
              (s) => `<div class="order-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <strong>${esc(s.product_name)}</strong>
            <p class="muted" style="margin:2px 0;">${esc(s.variant_label)} · ${fmtInr(s.unit_price)} · <strong>${esc(s.status)}</strong> · Next: ${esc(s.next_delivery_date)}</p>
          </div>
          ${
            s.status !== 'Cancelled'
              ? `<div style="display:flex;gap:5px;">
            <button type="button" class="btn-outline" data-sub-act="${s.id}:${s.status === 'Active' ? 'pause' : 'resume'}">${s.status === 'Active' ? 'Pause' : 'Resume'}</button>
            <button type="button" class="btn-outline" data-sub-act="${s.id}:skip">Skip</button>
            <button type="button" class="btn-outline" data-sub-act="${s.id}:cancel">Cancel</button>
          </div>`
              : ''
          }
        </div>`
            )
            .join('') || '<p class="muted">No active Auto-Refill subscriptions yet.</p>';
      } else if (tab === 'wishlist') {
        tabBody =
          state.wishlist
            .map(
              (p) => `<div class="order-card" style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${esc(p.name)} (${fmtInr(p.price)})</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn-green-sm" data-move-wish="${p.id}">Move to Cart</button>
            <button type="button" class="btn-outline" data-rm-wish="${p.id}">Remove</button>
          </div>
        </div>`
            )
            .join('') || '<p class="muted">Your wishlist is empty.</p>';
      } else if (tab === 'addresses') {
        tabBody =
          (addrRes.addresses || [])
            .map(
              (a) => `<div class="order-card" style="display:flex;justify-content:space-between;">
          <div><strong>${esc(a.full_name)} · ${esc(a.label)}</strong><p class="muted">${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} ${esc(a.postal_code)}</p></div>
          <button type="button" class="btn-outline" data-del-addr="${a.id}">Delete</button>
        </div>`
            )
            .join('') || '<p class="muted">No saved addresses yet.</p>';
      } else {
        tabBody = `<form id="profile-form" class="form-stack" style="max-width:420px;">
          <input id="prof-name" class="text-input" value="${esc(state.user.name)}" required />
          <input id="prof-phone" class="text-input" value="${esc(state.user.phone || '')}" placeholder="Phone" />
          <button type="submit" class="btn-green-sm">Save Profile</button>
        </form>`;
      }

      showModal(`
        <div class="modal-header">
          <div>
            <h3>${esc(state.user.name)}</h3>
            <small class="muted">${esc(state.user.email)} · ${pts} Green Points · Wallet ${fmtInr(walRes.wallet_balance || 0)}</small>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="acc-logout-btn" class="btn-outline">Sign Out</button>
            <button type="button" class="close-x" data-close-modal>✕</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="tab-bar">
            <button type="button" class="${tab === 'orders' ? 'active' : ''}" data-acc-tab="orders">Orders (${(ordRes.orders || []).length})</button>
            <button type="button" class="${tab === 'quotes' ? 'active' : ''}" data-acc-tab="quotes">Bulk RFQs (${(quotesRes.quotes || []).length})</button>
            <button type="button" class="${tab === 'subscriptions' ? 'active' : ''}" data-acc-tab="subscriptions">Refills (${(subRes.subscriptions || []).length})</button>
            <button type="button" class="${tab === 'wallet' ? 'active' : ''}" data-acc-tab="wallet">Eco-Wallet</button>
            <button type="button" class="${tab === 'wishlist' ? 'active' : ''}" data-acc-tab="wishlist">Wishlist (${state.wishlist.length})</button>
            <button type="button" class="${tab === 'addresses' ? 'active' : ''}" data-acc-tab="addresses">Addresses</button>
            <button type="button" class="${tab === 'profile' ? 'active' : ''}" data-acc-tab="profile">Profile</button>
          </div>
          ${tabBody}
        </div>`);

      document.querySelectorAll('[data-acc-tab]').forEach((b) =>
        b.addEventListener('click', () => {
          tab = b.getAttribute('data-acc-tab');
          render();
        })
      );
      document.getElementById('open-rfq-from-acc')?.addEventListener('click', () => openBulkQuoteModal());
      document.getElementById('order-lookup-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('order-lookup-input').value.trim();
        if (!code) {
          trackedOrder = null;
          render();
          return;
        }
        try {
          const res = await apiFetch(`/orders/track?orderNumber=${encodeURIComponent(code)}`);
          trackedOrder = res.order;
          toast(`Located ${res.order.order_number}`);
          render();
        } catch (err) {
          toast(err.message);
        }
      });
      document.getElementById('order-lookup-reset')?.addEventListener('click', () => {
        trackedOrder = null;
        render();
      });
      document.getElementById('acc-logout-btn')?.addEventListener('click', () => {
        accessToken = null;
        state.user = null;
        state.cart = [];
        state.wishlist = [];
        updateAuthHeader();
        refreshAllProductGrids();
        closeModal();
        toast('Signed out.');
      });
      document.querySelectorAll('[data-invoice]').forEach((b) =>
        b.addEventListener('click', () => {
          const ord = ordRes.orders.find((x) => x.id === Number(b.getAttribute('data-invoice')));
          if (ord) downloadPrintableHtmlInvoice(ord);
        })
      );
      document.querySelectorAll('[data-reorder]').forEach((b) =>
        b.addEventListener('click', async () => {
          const res = await apiFetch(`/orders/${b.getAttribute('data-reorder')}/reorder`, { method: 'POST' });
          state.cart = res.items || [];
          updateAuthHeader();
          closeModal();
          openCartDrawer();
        })
      );
      document.querySelectorAll('[data-cancel-ord]').forEach((b) =>
        b.addEventListener('click', async () => {
          const res = await apiFetch(`/orders/${b.getAttribute('data-cancel-ord')}/cancel`, { method: 'POST' });
          state.user = res.user;
          toast('Order cancelled & refunded to Eco-Wallet!');
          openAccountModal('orders');
        })
      );
      document.querySelectorAll('[data-return-ord]').forEach((b) =>
        b.addEventListener('click', async () => {
          const res = await apiFetch(`/orders/${b.getAttribute('data-return-ord')}/return`, {
            method: 'POST',
            body: JSON.stringify({ reason: 'Circular Return' }),
          });
          state.user = res.user;
          toast('Return scheduled & credited to Eco-Wallet!');
          openAccountModal('orders');
        })
      );
      document.getElementById('redeem-gc-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiFetch('/wallet/gift-card/redeem', {
            method: 'POST',
            body: JSON.stringify({ code: document.getElementById('gc-code-input').value.trim() }),
          });
          state.user = res.user;
          toast(`Redeemed ${fmtInr(res.amount)} into Eco-Wallet!`);
          openAccountModal('wallet');
        } catch (err) {
          toast(err.message);
        }
      });
      document.querySelectorAll('[data-sub-act]').forEach((b) =>
        b.addEventListener('click', async () => {
          const [id, action] = b.getAttribute('data-sub-act').split(':');
          await apiFetch(`/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) });
          toast(`Subscription ${action}d.`);
          openAccountModal('subscriptions');
        })
      );
      document.querySelectorAll('[data-move-wish]').forEach((b) =>
        b.addEventListener('click', async () => {
          const p = state.wishlist.find((x) => x.id === Number(b.getAttribute('data-move-wish')));
          if (p) {
            await addToCart(p, 1);
            await toggleWishlist(p.id);
            openAccountModal('wishlist');
          }
        })
      );
      document.querySelectorAll('[data-rm-wish]').forEach((b) =>
        b.addEventListener('click', async () => {
          await toggleWishlist(Number(b.getAttribute('data-rm-wish')));
          openAccountModal('wishlist');
        })
      );
      document.querySelectorAll('[data-del-addr]').forEach((b) =>
        b.addEventListener('click', async () => {
          await apiFetch(`/addresses/${b.getAttribute('data-del-addr')}`, { method: 'DELETE' });
          openAccountModal('addresses');
        })
      );
      document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await apiFetch('/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify({
            name: document.getElementById('prof-name').value.trim(),
            phone: document.getElementById('prof-phone').value.trim(),
          }),
        });
        state.user = res.user;
        updateAuthHeader();
        toast('Profile updated.');
      });
    };
    render();
  }

  // --- COMPARE, GUIDE & ADMIN MODALS ---
  function openCompareModal() {
    if (!state.compare.length) return;
    showModal(`
      <div class="modal-header">
        <h3>⚖️ Side-by-Side Eco Comparison</h3>
        <button type="button" class="close-x" data-close-modal>✕</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:repeat(${state.compare.length},1fr);gap:14px;">
          ${state.compare
            .map(
              (p) => `<div class="order-card">
            <img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;" />
            <h4 style="margin-top:8px;">${esc(p.name)}</h4>
            <p class="text-green" style="font-weight:800;">${fmtInr(p.price)}</p>
            <p style="font-size:0.78rem;">★ ${Number(p.rating).toFixed(1)} · Stock: ${p.stock}</p>
            <p style="font-size:0.78rem;">♻️ Saves ${p.bottles_saved_per_unit} bottles · ${p.co2_saved_kg_per_unit} kg CO₂</p>
            <p style="font-size:0.75rem;" class="muted">${esc(p.materials)}</p>
          </div>`
            )
            .join('')}
        </div>
      </div>`);
  }

  function openGuideModal() {
    showModal(`
      <div class="modal-header">
        <h3>🌱 EARTHLY Verification &amp; Eco Standards</h3>
        <button type="button" class="close-x" data-close-modal>✕</button>
      </div>
      <div class="modal-body">
        <p>Every maker partner on EARTHLY passes a 5-point sustainability audit before listing:</p>
        <ul>
          <li><strong>100% Plastic-Free Fulfillment:</strong> FSC honeycomb paper wrap, water-activated paper tape, zero poly mailers.</li>
          <li><strong>Material Purity:</strong> GOTS organic textiles, 90% post-consumer recycled 18/8 stainless steel, and botanical minerals.</li>
          <li><strong>Carbon-Neutral EV Delivery:</strong> Verified offset contributions on every shipment.</li>
          <li><strong>Circular 30-Day Returns:</strong> Instant Eco-Wallet credit or zero-waste EV pickup.</li>
        </ul>
      </div>`);
  }

  async function openAdminModal() {
    if (!state.user || !accessToken) {
      openAuthModal(() => openAdminModal());
      return;
    }
    try {
      if (state.user.role !== 'admin') {
        const st = await apiFetch('/auth/admin-status');
        showModal(`
          <div class="modal-header">
            <h3>🛡️ Store Admin Access</h3>
            <button type="button" class="close-x" data-close-modal>✕</button>
          </div>
          <div class="modal-body">
            <p>${st.hasAdmin ? 'Enter your administrator passcode to unlock Store Admin.' : 'No admin exists yet. Claim Store Admin permissions for your account.'}</p>
            <form id="claim-admin-form" class="form-stack" style="max-width:360px;">
              ${st.envPasscodeConfigured ? '<input id="admin-passcode" type="password" class="text-input" placeholder="Admin Passcode" required />' : ''}
              <button type="submit" class="btn-green-sm">Unlock Store Admin</button>
            </form>
          </div>`);
        document.getElementById('claim-admin-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const passcode = document.getElementById('admin-passcode')?.value || '';
            const res = await apiFetch('/auth/claim-admin', { method: 'POST', body: JSON.stringify({ passcode }) });
            accessToken = res.token;
            state.user = res.user;
            openAdminModal();
          } catch (err) {
            toast(err.message);
          }
        });
        return;
      }

      const ov = await apiFetch('/admin/overview');
      showModal(`
        <div class="modal-header">
          <h3>🛡️ Store Admin · Python Django + MySQL</h3>
          <button type="button" class="close-x" data-close-modal>✕</button>
        </div>
        <div class="modal-body">
          <div class="impact-cards" style="margin-top:0;margin-bottom:16px;">
            <div class="order-card"><strong>${fmtInr(ov.stats.totalRevenue)}</strong><br/><small class="muted">Revenue</small></div>
            <div class="order-card"><strong>${ov.stats.totalOrders}</strong><br/><small class="muted">Orders</small></div>
            <div class="order-card"><strong>${ov.stats.customerCount}</strong><br/><small class="muted">Customers</small></div>
            <div class="order-card"><strong>${ov.stats.productCount}</strong><br/><small class="muted">Products</small></div>
          </div>
          <h4>Fulfillment Orders</h4>
          ${(ov.orders || [])
            .slice(0, 8)
            .map(
              (o) => `<div class="order-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
            <div><strong>${esc(o.order_number)}</strong> · ${esc(o.customer_name)} (${fmtInr(o.total_amount)})</div>
            <select class="select-input" style="max-width:210px;" data-admin-ord-status="${o.id}">
              ${['Order Placed', 'Packed Plastic-Free', 'Carbon-Neutral Transit', 'Delivered'].map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>`
            )
            .join('') || '<p class="muted">No orders yet.</p>'}
        </div>`);

      document.querySelectorAll('[data-admin-ord-status]').forEach((sel) =>
        sel.addEventListener('change', async () => {
          await apiFetch(`/admin/orders/${sel.getAttribute('data-admin-ord-status')}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value }),
          });
          toast('Order status updated!');
        })
      );
    } catch (err) {
      toast(err.message);
    }
  }

  function openBulkQuoteModal() {
    if (!state.allProducts.length) return;
    const renderQuote = (savedQuote) => {
      const optionsHtml = state.allProducts
        .map((p) => `<option value="${p.id}">${esc(p.name)} (${fmtInr(p.price)} / unit)</option>`)
        .join('');
      showModal(`
        <div class="modal-header" style="background:#172337;color:#fff;">
          <div>
            <h3>🏢 B2B Corporate &amp; Bulk Procurement RFQ</h3>
            <small style="color:#CBD5E1;">Tiered volume discounts (12% / 18% / 25%) + 18% GST Tax Invoicing</small>
          </div>
          <button type="button" class="close-x" data-close-modal>✕</button>
        </div>
        <div class="modal-body">
          ${savedQuote ? `<div class="tier-box"><strong>✅ RFQ Submitted — ${esc(savedQuote.quote_number)}</strong><p class="muted" style="margin:4px 0 0;">${esc(savedQuote.company_name)} · ${savedQuote.quantity} × ${esc(savedQuote.product_name)} · Net Quoted: <strong>${fmtInr(savedQuote.quoted_total)}</strong> (${savedQuote.discount_percent}% B2B off)</p></div>` : ''}
          <form id="bulk-quote-form" class="form-stack">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <input id="bq-company" class="text-input" placeholder="Company / Organization Name" required />
              <input id="bq-gstin" class="text-input" placeholder="GSTIN (Optional, 15 chars)" maxlength="15" />
            </div>
            <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px;">
              <select id="bq-product" class="select-input">${optionsHtml}</select>
              <input id="bq-qty" type="number" class="text-input" min="10" max="10000" value="50" required />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
              <input id="bq-contact" class="text-input" value="${esc(state.user?.name || '')}" placeholder="Contact Person" required />
              <input id="bq-phone" class="text-input" value="${esc(state.user?.phone || '')}" placeholder="Phone" />
              <input id="bq-city" class="text-input" value="Bengaluru" placeholder="Delivery City" required />
            </div>
            <input id="bq-note" class="text-input" placeholder="Custom logo engraving or gift-box instructions (optional)" />
            <div class="summary-box">
              <div class="summary-line"><span>Volume Tier Pricing</span><strong id="bq-preview-pct" class="text-green">18% Corporate Off</strong></div>
              <div class="summary-line"><span>Estimated Net Quoted Total</span><strong id="bq-preview-total" class="text-green">₹0</strong></div>
            </div>
            <button type="submit" class="btn-green-sm" style="padding:12px;">Submit Formal Corporate RFQ →</button>
          </form>
        </div>`);

      const recalc = () => {
        const pid = Number(document.getElementById('bq-product').value);
        const qty = Math.max(10, Number(document.getElementById('bq-qty').value || 10));
        const prod = state.allProducts.find((p) => p.id === pid) || state.allProducts[0];
        const pct = qty >= 200 ? 25 : qty >= 50 ? 18 : 12;
        const net = prod.price * qty * (1 - pct / 100);
        document.getElementById('bq-preview-pct').textContent = `${pct}% B2B Volume Off`;
        document.getElementById('bq-preview-total').textContent = fmtInr(net);
      };
      document.getElementById('bq-product')?.addEventListener('change', recalc);
      document.getElementById('bq-qty')?.addEventListener('input', recalc);
      recalc();

      document.getElementById('bulk-quote-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await apiFetch('/quotes', {
            method: 'POST',
            body: JSON.stringify({
              companyName: document.getElementById('bq-company').value.trim(),
              gstin: document.getElementById('bq-gstin').value.trim().toUpperCase(),
              productId: Number(document.getElementById('bq-product').value),
              quantity: Number(document.getElementById('bq-qty').value),
              contactName: document.getElementById('bq-contact').value.trim(),
              contactPhone: document.getElementById('bq-phone').value.trim(),
              deliveryCity: document.getElementById('bq-city').value.trim(),
              brandingNote: document.getElementById('bq-note').value.trim(),
            }),
          });
          toast(`Quote ${res.quote.quote_number} submitted!`);
          renderQuote(res.quote);
        } catch (err) {
          toast(err.message);
        }
      });
    };
    renderQuote(null);
  }

  function openEcoFinderModal() {
    let focus = 'beauty';
    let maxCap = 50000;
    const drawFinder = (showResults) => {
      const catGroups = {
        beauty: ['womens-clean-beauty', 'organic-skincare', 'facial-tools-rituals'],
        kitchen: ['reusable-bottles', 'zero-waste-kitchen', 'bamboo-products', 'organic-food'],
        home: ['sustainable-bedding-bath', 'aromatherapy-wellness', 'home-living'],
        travel: ['sustainable-fashion', 'eco-accessories'],
      };
      const matches = state.allProducts
        .filter((p) => (catGroups[focus] || []).includes(p.category_slug) && p.price <= maxCap)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 3);
      const picks = matches.length ? matches : state.allProducts.slice(0, 3);

      showModal(`
        <div class="modal-header" style="background:linear-gradient(90deg,#14532d,#0d9488);color:#fff;">
          <div>
            <h3>🧭 Guided Eco Finder Concierge</h3>
            <small style="color:#D1FAE5;">Curated plastic-free kit matched to your routine &amp; budget</small>
          </div>
          <button type="button" class="close-x" data-close-modal>✕</button>
        </div>
        <div class="modal-body">
          ${!showResults ? `
            <div class="form-stack">
              <label class="filter-title">1. Choose Your Focus Area</label>
              <select id="ef-focus" class="select-input">
                <option value="beauty" ${focus === 'beauty' ? 'selected' : ''}>Clean Beauty &amp; Facial Rituals</option>
                <option value="kitchen" ${focus === 'kitchen' ? 'selected' : ''}>Zero-Waste Kitchen &amp; Hydration</option>
                <option value="home" ${focus === 'home' ? 'selected' : ''}>Mindful Home, Bath &amp; Bedding</option>
                <option value="travel" ${focus === 'travel' ? 'selected' : ''}>Sustainable Fashion &amp; Travel Carry</option>
              </select>
              <label class="filter-title">2. Preferred Per-Item Budget</label>
              <select id="ef-budget" class="select-input">
                <option value="2200" ${maxCap === 2200 ? 'selected' : ''}>Under ₹2,200 / item</option>
                <option value="4200" ${maxCap === 4200 ? 'selected' : ''}>Under ₹4,200 / item</option>
                <option value="50000" ${maxCap === 50000 ? 'selected' : ''}>All Studio &amp; Gift Tiers</option>
              </select>
              <button type="button" id="ef-run-btn" class="btn-green-sm" style="padding:12px;margin-top:8px;">Reveal My Eco Match →</button>
            </div>
          ` : `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <strong>Top ${picks.length} Matched Essentials</strong>
              <button type="button" id="ef-add-bundle" class="btn-orange">Add All ${picks.length} to Cart (${fmtInr(picks.reduce((s, p) => s + Number(p.price), 0))})</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
              ${picks
                .map(
                  (p) => `<div class="order-card">
                <img src="${safeImg((p.images || [])[0])}" alt="${esc(p.name)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;" />
                <h4 style="margin-top:8px;font-size:0.9rem;">${esc(p.name)}</h4>
                <strong class="text-green">${fmtInr(p.price)}</strong>
                <button type="button" class="btn-outline" style="width:100%;margin-top:8px;" data-ef-open="${esc(p.slug)}">Inspect</button>
              </div>`
                )
                .join('')}
            </div>
            <button type="button" id="ef-retake" class="btn-outline" style="margin-top:10px;">Retake Finder</button>
          `}
        </div>`);

      document.getElementById('ef-run-btn')?.addEventListener('click', () => {
        focus = document.getElementById('ef-focus').value;
        maxCap = Number(document.getElementById('ef-budget').value);
        drawFinder(true);
      });
      document.getElementById('ef-retake')?.addEventListener('click', () => drawFinder(false));
      document.getElementById('ef-add-bundle')?.addEventListener('click', async () => {
        for (const p of picks) await addToCart(p, 1);
        closeModal();
        toast(`Added ${picks.length}-piece Eco Finder kit to cart!`);
      });
      document.querySelectorAll('[data-ef-open]').forEach((b) =>
        b.addEventListener('click', () => openProductModal(b.getAttribute('data-ef-open')))
      );
    };
    drawFinder(false);
  }

  // --- EVENT WIRING & INIT ---
  function init() {
    applyTheme();
    applyLanguage();

    document.getElementById('lang-select')?.addEventListener('change', (e) => {
      state.lang = e.target.value;
      try {
        localStorage.setItem('earthly_lang', state.lang);
      } catch {}
      applyLanguage();
    });
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
      state.dark = !state.dark;
      applyTheme();
    });
    document.getElementById('logo-reset')?.addEventListener('click', (e) => {
      e.preventDefault();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.querySelectorAll('[data-promo]').forEach((b) =>
      b.addEventListener('click', () => {
        navigator.clipboard?.writeText(b.getAttribute('data-promo')).catch(() => {});
        toast(`Copied promo code ${b.getAttribute('data-promo')}!`);
      })
    );
    document.getElementById('topbar-deals-btn')?.addEventListener('click', () => {
      document.getElementById('flash-deals')?.scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('topbar-orders-btn')?.addEventListener('click', () => openAccountModal('orders'));

    document.getElementById('hero-prev')?.addEventListener('click', () => {
      state.heroSlide = (state.heroSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
      renderHero();
    });
    document.getElementById('hero-next')?.addEventListener('click', () => {
      state.heroSlide = (state.heroSlide + 1) % HERO_SLIDES.length;
      renderHero();
    });
    document.getElementById('hero-cta-btn')?.addEventListener('click', () => {
      const slide = HERO_SLIDES[state.heroSlide];
      if (slide.category !== 'all') {
        state.filters.category = slide.category;
        renderCategoryStrip();
        renderSubNav();
        renderSidebarDepartments();
        fetchFilteredProducts();
      }
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    });
    document.getElementById('hero-standards-btn')?.addEventListener('click', openGuideModal);
    document.getElementById('hero-finder-btn')?.addEventListener('click', openEcoFinderModal);
    document.getElementById('toolbar-finder-btn')?.addEventListener('click', openEcoFinderModal);
    document.getElementById('toolbar-quote-btn')?.addEventListener('click', openBulkQuoteModal);
    document.getElementById('footer-finder-btn')?.addEventListener('click', openEcoFinderModal);
    document.getElementById('footer-quote-btn')?.addEventListener('click', openBulkQuoteModal);
    document.getElementById('nav-guide-btn')?.addEventListener('click', openGuideModal);
    document.getElementById('footer-guide-btn')?.addEventListener('click', openGuideModal);
    document.getElementById('nav-admin-btn')?.addEventListener('click', openAdminModal);
    document.getElementById('footer-admin-btn')?.addEventListener('click', openAdminModal);
    document.getElementById('footer-orders-btn')?.addEventListener('click', () => openAccountModal('orders'));
    document.getElementById('cart-open-btn')?.addEventListener('click', openCartDrawer);
    document.getElementById('close-cart-btn')?.addEventListener('click', () => {
      document.getElementById('cart-drawer-backdrop')?.classList.add('hidden');
    });
    document.getElementById('cart-drawer-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'cart-drawer-backdrop') e.target.classList.add('hidden');
    });
    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.getElementById('auth-account-btn')?.addEventListener('click', () =>
      state.user ? openAccountModal('orders') : openAuthModal()
    );
    document.getElementById('wishlist-open-btn')?.addEventListener('click', () =>
      state.user ? openAccountModal('wishlist') : openAuthModal()
    );
    document.getElementById('open-compare-modal')?.addEventListener('click', openCompareModal);
    document.getElementById('footer-compare-btn')?.addEventListener('click', openCompareModal);
    document.getElementById('clear-compare-btn')?.addEventListener('click', () => {
      state.compare = [];
      renderCompareTray();
      refreshAllProductGrids();
    });
    document.getElementById('clear-all-filters')?.addEventListener('click', resetAllFilters);
    document.getElementById('clear-value-btn')?.addEventListener('click', () => {
      state.filters.value = '';
      renderValuesGrid();
      fetchFilteredProducts();
    });

    const spotEl = document.getElementById('studio-spotlight');
    spotEl?.addEventListener('mouseenter', () => {
      state.spotlightHovered = true;
    });
    spotEl?.addEventListener('mouseleave', () => {
      state.spotlightHovered = false;
    });
    setInterval(() => {
      if (!state.spotlightHovered && state.allProducts.length) {
        state.spotlightIdx = (state.spotlightIdx + 1) % SPOTLIGHT_SLUGS.length;
        renderStudioSpotlight();
      }
    }, 5200);

    // Search + Suggestions + Voice
    let searchTimer = null;
    const searchInput = document.getElementById('search-input');
    const suggestBox = document.getElementById('suggest-dropdown');
    searchInput?.addEventListener('input', () => {
      state.filters.q = searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(async () => {
        fetchFilteredProducts();
        if (searchInput.value.trim().length < 2) {
          suggestBox.classList.add('hidden');
          return;
        }
        const res = await apiFetch(`/products/suggest?q=${encodeURIComponent(searchInput.value.trim())}`);
        if (!res.suggestions?.length) {
          suggestBox.classList.add('hidden');
          return;
        }
        suggestBox.innerHTML = res.suggestions
          .map(
            (s) =>
              `<button type="button" class="suggest-item" data-sug-slug="${esc(s.slug)}"><img src="${safeImg(s.image)}" alt="" /><div><strong>${esc(s.name)}</strong><br/><small class="muted">${esc(s.brand_name)} · ${fmtInr(s.price)}</small></div></button>`
          )
          .join('');
        suggestBox.classList.remove('hidden');
        suggestBox.querySelectorAll('[data-sug-slug]').forEach((b) =>
          b.addEventListener('click', () => {
            suggestBox.classList.add('hidden');
            openProductModal(b.getAttribute('data-sug-slug'));
          })
        );
      }, 180);
    });
    document.addEventListener('click', (e) => {
      const sw = document.getElementById('search-wrap');
      if (sw && !sw.contains(e.target)) suggestBox?.classList.add('hidden');
    });

    document.getElementById('voice-search-btn')?.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast('Voice search works in Chrome/Edge.');
        return;
      }
      const rec = new SR();
      rec.onresult = (ev) => {
        const txt = ev.results?.[0]?.[0]?.transcript || '';
        searchInput.value = txt;
        state.filters.q = txt;
        fetchFilteredProducts();
      };
      rec.start();
    });

    // Price, Rating, Brand & Sort Filters
    document.getElementById('price-range')?.addEventListener('input', (e) => {
      state.filters.maxPrice = Number(e.target.value);
      document.getElementById('price-cap-label').textContent = `Up to ${fmtInr(state.filters.maxPrice)}`;
      fetchFilteredProducts();
    });
    document.querySelectorAll('#price-cap-chips button').forEach((b) =>
      b.addEventListener('click', () => {
        document.querySelectorAll('#price-cap-chips button').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        state.filters.maxPrice = Number(b.getAttribute('data-cap'));
        document.getElementById('price-range').value = String(state.filters.maxPrice);
        document.getElementById('price-cap-label').textContent = `Up to ${fmtInr(state.filters.maxPrice)}`;
        fetchFilteredProducts();
      })
    );
    document.querySelectorAll('#rating-filter-list button').forEach((b) =>
      b.addEventListener('click', () => {
        document.querySelectorAll('#rating-filter-list button').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        state.filters.minRating = Number(b.getAttribute('data-rating'));
        renderCatalogGrid();
      })
    );
    document.getElementById('sidebar-brand-select')?.addEventListener('change', (e) => {
      state.filters.brand = e.target.value;
      fetchFilteredProducts();
    });
    document.querySelectorAll('#sort-tabs button').forEach((b) =>
      b.addEventListener('click', () => {
        document.querySelectorAll('#sort-tabs button').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        state.filters.sort = b.getAttribute('data-sort');
        fetchFilteredProducts();
      })
    );

    // Newsletter
    document.getElementById('newsletter-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/newsletter', {
          method: 'POST',
          body: JSON.stringify({ email: document.getElementById('newsletter-email').value.trim() }),
        });
        toast('Subscribed to EARTHLY Journal!');
        document.getElementById('newsletter-email').value = '';
      } catch (err) {
        toast(err.message);
      }
    });

    // Countdown & Hero Auto Rotate
    setInterval(() => {
      state.secondsLeft = state.secondsLeft > 0 ? state.secondsLeft - 1 : 4 * 3600 + 42 * 60;
      const h = String(Math.floor(state.secondsLeft / 3600)).padStart(2, '0');
      const m = String(Math.floor((state.secondsLeft % 3600) / 60)).padStart(2, '0');
      const s = String(state.secondsLeft % 60).padStart(2, '0');
      const clock = document.getElementById('countdown-clock');
      if (clock) clock.textContent = `${h}h : ${m}m : ${s}s`;
    }, 1000);

    loadMetaAndCatalog().catch(() => toast('Start Django server & seed MySQL database to view catalog.'));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
