import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc =
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';

const OPS = pdfjsLib.OPS;
const RENDER_SCALE = 2.0;

const STROKE_OPS = new Set([
  OPS.stroke,
  OPS.closeStroke,
  OPS.fillStroke,
  OPS.eoFillStroke,
  OPS.closeFillStroke,
  OPS.closeEOFillStroke,
]);

const FILL_OPS = new Set([
  OPS.fill,
  OPS.eoFill,
  OPS.fillStroke,
  OPS.eoFillStroke,
  OPS.closeFillStroke,
  OPS.closeEOFillStroke,
]);

const CLOSE_BEFORE_DRAW_OPS = new Set([
  OPS.closeStroke,
  OPS.closeFillStroke,
  OPS.closeEOFillStroke,
]);

let tesseractModulePromise = null;

async function getTesseract() {
  if (!tesseractModulePromise) {
    tesseractModulePromise = import(
      'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js'
    ).then((m) => m.default || m);
  }
  return tesseractModulePromise;
}

function mulMatrices(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatrix(m, x, y) {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r, g, b) {
  const toHex = (v) => clampByte(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function parseColorArgs(args, mode) {
  if (!args || args.length === 0) return null;
  if (typeof args[0] === 'string') {
    const s = args[0].trim();
    return /^#[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : null;
  }
  const arr =
    args.length === 1 && args[0] && typeof args[0].length === 'number'
      ? args[0]
      : args;
  if (mode === 'rgb' && arr.length >= 3) {
    const scale = arr[0] <= 1 && arr[1] <= 1 && arr[2] <= 1 ? 255 : 1;
    return rgbToHex(arr[0] * scale, arr[1] * scale, arr[2] * scale);
  }
  if (mode === 'gray') {
    const g = arr[0] <= 1 ? arr[0] * 255 : arr[0];
    return rgbToHex(g, g, g);
  }
  if (mode === 'cmyk' && arr.length >= 4) {
    const [c, m, y, k] = arr;
    const r = 255 * (1 - c) * (1 - k);
    const g = 255 * (1 - m) * (1 - k);
    const b = 255 * (1 - y) * (1 - k);
    return rgbToHex(r, g, b);
  }
  return null;
}

function normalizeVietnameseText(raw) {
  if (!raw) return '';
  let text = String(raw).replace(/\u00A0/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '');
  text = text.normalize('NFC');
  return text;
}

function hasBrokenUnicode(str) {
  if (!str) return false;
  if (/[\uFFFD\uE000-\uF8FF]/.test(str)) return true;
  // Detect isolated combining marks that failed to compose cleanly with a Vietnamese base char
  if (/^\s*[\u0300-\u036F]/.test(str)) return true;
  return false;
}

function mapFontFamily(rawFamily, rawName) {
  const combined = `${rawFamily || ''} ${rawName || ''}`.toLowerCase();
  if (/times|tinos|serif|georgia|cambria|garamond|palatino|dejavuserif/.test(combined)) {
    return 'Times New Roman';
  }
  if (/courier|consolas|mono|menlo|dejavusansmono/.test(combined)) {
    return 'Courier New';
  }
  if (/calibri|carlito/.test(combined)) {
    return 'Calibri';
  }
  if (/arial|helvetica|sans|roboto|noto|tahoma|verdana|inter|dejavusans/.test(combined)) {
    return 'Arial';
  }
  return 'Times New Roman';
}

function isStandardWordFont(rawFamily, rawName) {
  const combined = `${rawFamily || ''} ${rawName || ''}`.toLowerCase();
  return /times|arial|calibri|courier|tahoma|verdana|cambria|georgia/.test(combined);
}

function canvasToPngBytes(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Không thể xuất ảnh PNG từ canvas.'));
        return;
      }
      const buf = await blob.arrayBuffer();
      resolve(new Uint8Array(buf));
    }, 'image/png');
  });
}

async function cropCanvasRegionToPng(sourceCanvas, xPt, yPt, wPt, hPt, pageW, pageH) {
  const pad = 5;
  const sxPt = Math.max(0, xPt - pad);
  const syPt = Math.max(0, yPt - pad);
  const exPt = Math.min(pageW, xPt + wPt + pad);
  const eyPt = Math.min(pageH, yPt + hPt + pad);

  const sx = Math.max(0, Math.floor(sxPt * RENDER_SCALE));
  const sy = Math.max(0, Math.floor(syPt * RENDER_SCALE));
  const sw = Math.max(2, Math.ceil((exPt - sxPt) * RENDER_SCALE));
  const sh = Math.max(2, Math.ceil((eyPt - syPt) * RENDER_SCALE));

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return {
    bytes: await canvasToPngBytes(out),
    x: sxPt,
    y: syPt,
    w: exPt - sxPt,
    h: eyPt - syPt,
  };
}

async function extractPdfImageObject(page, objId, fallbackCanvas, bbox, pageW, pageH) {
  try {
    let imgData = null;
    if (page.objs && page.objs.has(objId)) {
      imgData = page.objs.get(objId);
    } else if (page.commonObjs && page.commonObjs.has(objId)) {
      imgData = page.commonObjs.get(objId);
    }

    if (imgData && imgData.bitmap) {
      const c = document.createElement('canvas');
      c.width = imgData.bitmap.width || imgData.width;
      c.height = imgData.bitmap.height || imgData.height;
      c.getContext('2d').drawImage(imgData.bitmap, 0, 0);
      return await canvasToPngBytes(c);
    }

    if (imgData && imgData.data && imgData.width && imgData.height) {
      const c = document.createElement('canvas');
      c.width = imgData.width;
      c.height = imgData.height;
      const ctx = c.getContext('2d');
      const rgba = ctx.createImageData(imgData.width, imgData.height);
      const src = imgData.data;
      const totalPixels = imgData.width * imgData.height;

      if (src.length === totalPixels * 4) {
        rgba.data.set(src);
      } else if (src.length === totalPixels * 3) {
        for (let i = 0, j = 0; i < src.length; i += 3, j += 4) {
          rgba.data[j] = src[i];
          rgba.data[j + 1] = src[i + 1];
          rgba.data[j + 2] = src[i + 2];
          rgba.data[j + 3] = 255;
        }
      } else if (src.length === totalPixels) {
        for (let i = 0, j = 0; i < src.length; i += 1, j += 4) {
          rgba.data[j] = src[i];
          rgba.data[j + 1] = src[i];
          rgba.data[j + 2] = src[i];
          rgba.data[j + 3] = 255;
        }
      } else {
        throw new Error('Unsupported image channel stride');
      }
      ctx.putImageData(rgba, 0, 0);
      return await canvasToPngBytes(c);
    }
  } catch {
    // Fallback below crops cleanly from the 2x rendered page canvas
  }

  const cropped = await cropCanvasRegionToPng(
    fallbackCanvas,
    bbox.x,
    bbox.y,
    bbox.w,
    bbox.h,
    pageW,
    pageH
  );
  return cropped.bytes;
}

function pageHasVisibleInk(canvas) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const stepX = Math.max(1, Math.floor(w / 120));
  const stepY = Math.max(1, Math.floor(h / 160));
  const data = ctx.getImageData(0, 0, w, h).data;
  let darkPixels = 0;
  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      const idx = (y * w + x) * 4;
      if (data[idx] < 235 || data[idx + 1] < 235 || data[idx + 2] < 235) {
        darkPixels += 1;
        if (darkPixels > 25) return true;
      }
    }
  }
  return false;
}

function clusterVectorPrimitives(primitives, pageW, pageH) {
  if (!primitives.length) return [];
  const boxes = primitives.map((p) => ({
    x1: Math.min(p.x1, p.x2),
    y1: Math.min(p.y1, p.y2),
    x2: Math.max(p.x1, p.x2),
    y2: Math.max(p.y1, p.y2),
    isCurve: p.isCurve,
    color: p.color,
    count: 1,
  }));

  const gap = 28;
  const parent = boxes.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (
        a.x1 - gap <= b.x2 &&
        a.x2 + gap >= b.x1 &&
        a.y1 - gap <= b.y2 &&
        a.y2 + gap >= b.y1
      ) {
        union(i, j);
      }
    }
  }

  const groups = new Map();
  for (let i = 0; i < boxes.length; i += 1) {
    const root = find(i);
    if (!groups.has(root)) {
      groups.set(root, { ...boxes[i], curveCount: boxes[i].isCurve ? 1 : 0, colors: new Set([boxes[i].color]) });
    } else {
      const g = groups.get(root);
      g.x1 = Math.min(g.x1, boxes[i].x1);
      g.y1 = Math.min(g.y1, boxes[i].y1);
      g.x2 = Math.max(g.x2, boxes[i].x2);
      g.y2 = Math.max(g.y2, boxes[i].y2);
      g.count += 1;
      if (boxes[i].isCurve) g.curveCount += 1;
      if (boxes[i].color) g.colors.add(boxes[i].color);
    }
  }

  const pageArea = pageW * pageH;
  const regions = [];
  for (const g of groups.values()) {
    const w = g.x2 - g.x1;
    const h = g.y2 - g.y1;
    if (w < 16 || h < 12) continue;
    if (w * h > pageArea * 0.72) continue;
    if (g.count >= 5 || g.curveCount >= 2) {
      const hasRed = Array.from(g.colors).some((c) => {
        if (!c || c.length !== 7) return false;
        const r = parseInt(c.slice(1, 3), 16);
        const gr = parseInt(c.slice(3, 5), 16);
        const b = parseInt(c.slice(5, 7), 16);
        return r > 150 && gr < 90 && b < 90;
      });
      const hasBlue = Array.from(g.colors).some((c) => {
        if (!c || c.length !== 7) return false;
        const r = parseInt(c.slice(1, 3), 16);
        const b = parseInt(c.slice(5, 7), 16);
        return b > 110 && b > r + 30;
      });
      regions.push({
        x: g.x1,
        y: g.y1,
        w,
        h,
        hasRed,
        hasBlue,
        primitiveCount: g.count,
      });
    }
  }
  return regions;
}

function sampleDominantTextColor(canvas, item) {
  if (!item.w || !item.h || item.w < 2 || item.h < 2) return null;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const sx = Math.max(0, Math.floor(item.x * RENDER_SCALE));
  const sy = Math.max(0, Math.floor(item.y * RENDER_SCALE));
  const sw = Math.min(canvas.width - sx, Math.max(2, Math.ceil(item.w * RENDER_SCALE)));
  const sh = Math.min(canvas.height - sy, Math.max(2, Math.ceil(item.h * RENDER_SCALE)));
  if (sw <= 0 || sh <= 0) return null;

  const data = ctx.getImageData(sx, sy, sw, sh).data;
  const buckets = new Map();
  let bestKey = null;
  let bestCount = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r > 225 && g > 225 && b > 225) continue;
    const qr = Math.round(r / 16) * 16;
    const qg = Math.round(g / 16) * 16;
    const qb = Math.round(b / 16) * 16;
    const key = `${clampByte(qr)},${clampByte(qg)},${clampByte(qb)}`;
    const c = (buckets.get(key) || 0) + 1;
    buckets.set(key, c);
    if (c > bestCount) {
      bestCount = c;
      bestKey = key;
    }
  }
  if (!bestKey || bestCount < 3) return null;
  const [r, g, b] = bestKey.split(',').map(Number);
  if (r < 40 && g < 40 && b < 40) return '#000000';
  return rgbToHex(r, g, b);
}

export async function analyzePdf(arrayBuffer, onProgress = () => {}) {
  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/',
  });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    onProgress({
      currentPage: pageNumber,
      totalPages,
      stage: `Đang đọc & phân tích trang ${pageNumber}/${totalPages}...`,
    });

    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.0 });
    const widthPt = viewport.width;
    const heightPt = viewport.height;
    const orientation = widthPt > heightPt ? 'landscape' : 'portrait';

    // Render 2x canvas for preview, image cropping, and potential OCR
    const renderViewport = page.getViewport({ scale: RENDER_SCALE });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(renderViewport.width);
    canvas.height = Math.round(renderViewport.height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

    const textContent = await page.getTextContent({ includeMarkedContent: false });
    const styles = textContent.styles || {};

    const textItems = [];
    const substitutedFonts = new Set();
    let extractableCharCount = 0;

    for (const rawItem of textContent.items) {
      if (!rawItem.str && rawItem.str !== '') continue;
      const text = normalizeVietnameseText(rawItem.str);
      if (!text.trim()) {
        if (rawItem.hasEOL && textItems.length > 0) {
          textItems[textItems.length - 1].hasEOL = true;
        }
        continue;
      }

      extractableCharCount += text.trim().length;
      const t = rawItem.transform; // [a, b, c, d, tx, ty]
      const fontSize = Math.max(5, Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]) || 11);
      const rotationDeg = Math.atan2(t[1], t[0]) * (180 / Math.PI);
      const shear = t[3] !== 0 ? t[2] / t[3] : 0;

      const fontStyle = styles[rawItem.fontName] || {};
      let resolvedName = rawItem.fontName || '';
      try {
        if (page.commonObjs && page.commonObjs.has(rawItem.fontName)) {
          const obj = page.commonObjs.get(rawItem.fontName);
          if (obj && obj.name) resolvedName = obj.name;
        }
      } catch {
        // Ignore font obj lookup misses
      }

      const combinedFontMeta = `${fontStyle.fontFamily || ''} ${resolvedName}`;
      const bold = /bold|bd|heavy|black|semibold|-b\b/i.test(combinedFontMeta);
      const italic =
        /italic|oblique|it\b|-i\b/i.test(combinedFontMeta) || Math.abs(shear) > 0.12;
      const wordFont = mapFontFamily(fontStyle.fontFamily, resolvedName);
      if (!isStandardWordFont(fontStyle.fontFamily, resolvedName) && resolvedName) {
        substitutedFonts.add(resolvedName.replace(/^[A-Z]{6}\+/, ''));
      }

      const x = t[4];
      const baselineY = heightPt - t[5];
      const y = baselineY - fontSize * 0.82;
      const w = Math.max(1, rawItem.width || text.length * fontSize * 0.45);
      const h = Math.max(fontSize * 1.15, rawItem.height || fontSize * 1.15);

      textItems.push({
        text,
        x,
        y,
        baselineY,
        w,
        h,
        fontSize: Number(fontSize.toFixed(2)),
        fontFamily: wordFont,
        originalFont: resolvedName,
        bold,
        italic,
        underline: false,
        color: '#000000',
        rotationDeg,
        rotatedIssue: Math.abs(rotationDeg) > 5,
        encodingIssue: hasBrokenUnicode(text),
        isOcr: false,
        ocrConfidence: 100,
        hasEOL: Boolean(rawItem.hasEOL),
      });
    }

    // Parse operator list for vector rules, tables, graphics, colors, and raster images
    const opList = await page.getOperatorList();
    const fnArray = opList.fnArray || [];
    const argsArray = opList.argsArray || [];

    const stateStack = [];
    let state = {
      ctm: [1, 0, 0, 1, 0, 0],
      strokeColor: '#000000',
      fillColor: '#000000',
      lineWidth: 1,
    };

    let textMatrix = [1, 0, 0, 1, 0, 0];
    let textLineMatrix = [1, 0, 0, 1, 0, 0];
    let textLeading = 0;
    const textFillSpots = [];

    const hSegments = [];
    const vSegments = [];
    const filledRects = [];
    const nonGridVectors = [];
    const rawImages = [];

    for (let i = 0; i < fnArray.length; i += 1) {
      const fn = fnArray[i];
      const args = argsArray[i];

      if (fn === OPS.save) {
        stateStack.push({
          ctm: [...state.ctm],
          strokeColor: state.strokeColor,
          fillColor: state.fillColor,
          lineWidth: state.lineWidth,
        });
      } else if (fn === OPS.restore) {
        if (stateStack.length > 0) state = stateStack.pop();
      } else if (fn === OPS.paintFormXObjectBegin) {
        stateStack.push({
          ctm: [...state.ctm],
          strokeColor: state.strokeColor,
          fillColor: state.fillColor,
          lineWidth: state.lineWidth,
        });
        if (args && args[0] && args[0].length === 6) {
          state.ctm = mulMatrices(state.ctm, args[0]);
        }
      } else if (fn === OPS.paintFormXObjectEnd) {
        if (stateStack.length > 0) state = stateStack.pop();
      } else if (fn === OPS.transform && args) {
        state.ctm = mulMatrices(state.ctm, args);
      } else if (fn === OPS.setLineWidth && args) {
        state.lineWidth = args[0] || 1;
      } else if (fn === OPS.setStrokeRGBColor) {
        const c = parseColorArgs(args, 'rgb');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.setFillRGBColor) {
        const c = parseColorArgs(args, 'rgb');
        if (c) state.fillColor = c;
      } else if (fn === OPS.setStrokeGray) {
        const c = parseColorArgs(args, 'gray');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.setFillGray) {
        const c = parseColorArgs(args, 'gray');
        if (c) state.fillColor = c;
      } else if (fn === OPS.setStrokeCMYKColor) {
        const c = parseColorArgs(args, 'cmyk');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.setFillCMYKColor) {
        const c = parseColorArgs(args, 'cmyk');
        if (c) state.fillColor = c;
      } else if (fn === OPS.beginText) {
        textMatrix = [1, 0, 0, 1, 0, 0];
        textLineMatrix = [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.setTextMatrix && args) {
        textMatrix = [...args];
        textLineMatrix = [...args];
      } else if (fn === OPS.moveText && args) {
        textLineMatrix = mulMatrices(textLineMatrix, [1, 0, 0, 1, args[0], args[1]]);
        textMatrix = [...textLineMatrix];
      } else if (fn === OPS.setLeading && args) {
        textLeading = args[0] || 0;
      } else if (fn === OPS.nextLine) {
        textLineMatrix = mulMatrices(textLineMatrix, [1, 0, 0, 1, 0, -textLeading]);
        textMatrix = [...textLineMatrix];
      } else if (
        fn === OPS.showText ||
        fn === OPS.showSpacedText ||
        fn === OPS.nextLineShowText
      ) {
        const fullM = mulMatrices(state.ctm, textMatrix);
        textFillSpots.push({
          x: fullM[4],
          baselineY: heightPt - fullM[5],
          color: state.fillColor,
        });
      } else if (fn === OPS.constructPath && args) {
        const subOps = args[0] || [];
        const coords = args[1] || [];
        let nextDrawFn = null;
        for (let k = i + 1; k < Math.min(fnArray.length, i + 5); k += 1) {
          const cand = fnArray[k];
          if (STROKE_OPS.has(cand) || FILL_OPS.has(cand) || cand === OPS.endPath) {
            nextDrawFn = cand;
            break;
          }
          if (
            cand === OPS.constructPath ||
            cand === OPS.save ||
            cand === OPS.restore ||
            cand === OPS.beginText
          ) {
            break;
          }
        }
        const isStroked = STROKE_OPS.has(nextDrawFn);
        const isFilled = FILL_OPS.has(nextDrawFn);
        const shouldClose = CLOSE_BEFORE_DRAW_OPS.has(nextDrawFn);

        if (!isStroked && !isFilled) continue;

        let ci = 0;
        let curX = 0;
        let curY = 0;
        let startX = 0;
        let startY = 0;
        const segmentsInPath = [];
        const rectsInPath = [];

        const pushPointSeg = (px1, py1, px2, py2, isCurve = false) => {
          const [ax1, ay1Raw] = applyMatrix(state.ctm, px1, py1);
          const [ax2, ay2Raw] = applyMatrix(state.ctm, px2, py2);
          segmentsInPath.push({
            x1: ax1,
            y1: heightPt - ay1Raw,
            x2: ax2,
            y2: heightPt - ay2Raw,
            isCurve,
          });
        };

        for (const subOp of subOps) {
          if (subOp === OPS.moveTo) {
            curX = coords[ci++];
            curY = coords[ci++];
            startX = curX;
            startY = curY;
          } else if (subOp === OPS.lineTo) {
            const nx = coords[ci++];
            const ny = coords[ci++];
            pushPointSeg(curX, curY, nx, ny, false);
            curX = nx;
            curY = ny;
          } else if (subOp === OPS.curveTo) {
            const cx1 = coords[ci++];
            const cy1 = coords[ci++];
            const cx2 = coords[ci++];
            const cy2 = coords[ci++];
            const nx = coords[ci++];
            const ny = coords[ci++];
            pushPointSeg(curX, curY, cx1, cy1, true);
            pushPointSeg(cx1, cy1, cx2, cy2, true);
            pushPointSeg(cx2, cy2, nx, ny, true);
            curX = nx;
            curY = ny;
          } else if (subOp === OPS.curveTo2 || subOp === OPS.curveTo3) {
            const cx = coords[ci++];
            const cy = coords[ci++];
            const nx = coords[ci++];
            const ny = coords[ci++];
            pushPointSeg(curX, curY, cx, cy, true);
            pushPointSeg(cx, cy, nx, ny, true);
            curX = nx;
            curY = ny;
          } else if (subOp === OPS.closePath) {
            if (Math.hypot(curX - startX, curY - startY) > 0.5) {
              pushPointSeg(curX, curY, startX, startY, false);
            }
            curX = startX;
            curY = startY;
          } else if (subOp === OPS.rectangle) {
            const rx = coords[ci++];
            const ry = coords[ci++];
            const rw = coords[ci++];
            const rh = coords[ci++];
            const p1 = applyMatrix(state.ctm, rx, ry);
            const p2 = applyMatrix(state.ctm, rx + rw, ry + rh);
            const minX = Math.min(p1[0], p2[0]);
            const maxX = Math.max(p1[0], p2[0]);
            const minY = Math.min(heightPt - p1[1], heightPt - p2[1]);
            const maxY = Math.max(heightPt - p1[1], heightPt - p2[1]);
            rectsInPath.push({
              x: minX,
              y: minY,
              w: maxX - minX,
              h: maxY - minY,
            });
          }
        }

        if (shouldClose && Math.hypot(curX - startX, curY - startY) > 0.5) {
          pushPointSeg(curX, curY, startX, startY, false);
        }

        const scaleFactor = Math.max(0.5, Math.hypot(state.ctm[0], state.ctm[1]));
        const strokeWidth = Math.max(0.5, state.lineWidth * scaleFactor);

        for (const r of rectsInPath) {
          if (isFilled && r.h <= 3.5 && r.w >= 8) {
            hSegments.push({
              x1: r.x,
              x2: r.x + r.w,
              y: r.y + r.h / 2,
              thickness: Math.max(0.75, r.h),
              color: state.fillColor,
            });
          } else if (isFilled && r.w <= 3.5 && r.h >= 8) {
            vSegments.push({
              x: r.x + r.w / 2,
              y1: r.y,
              y2: r.y + r.h,
              thickness: Math.max(0.75, r.w),
              color: state.fillColor,
            });
          } else {
            if (isFilled && r.w >= 8 && r.h >= 6 && state.fillColor !== '#FFFFFF') {
              filledRects.push({
                x: r.x,
                y: r.y,
                w: r.w,
                h: r.h,
                color: state.fillColor,
              });
            }
            if (isStroked && r.w >= 6 && r.h >= 6) {
              hSegments.push({
                x1: r.x,
                x2: r.x + r.w,
                y: r.y,
                thickness: strokeWidth,
                color: state.strokeColor,
              });
              hSegments.push({
                x1: r.x,
                x2: r.x + r.w,
                y: r.y + r.h,
                thickness: strokeWidth,
                color: state.strokeColor,
              });
              vSegments.push({
                x: r.x,
                y1: r.y,
                y2: r.y + r.h,
                thickness: strokeWidth,
                color: state.strokeColor,
              });
              vSegments.push({
                x: r.x + r.w,
                y1: r.y,
                y2: r.y + r.h,
                thickness: strokeWidth,
                color: state.strokeColor,
              });
            }
          }
        }

        const hasCurves = segmentsInPath.some((s) => s.isCurve);
        for (const s of segmentsInPath) {
          const dx = Math.abs(s.x2 - s.x1);
          const dy = Math.abs(s.y2 - s.y1);
          const len = Math.hypot(dx, dy);
          if (len < 1) continue;

          if (!hasCurves && !s.isCurve && dy <= 1.5 && len >= 6) {
            hSegments.push({
              x1: Math.min(s.x1, s.x2),
              x2: Math.max(s.x1, s.x2),
              y: (s.y1 + s.y2) / 2,
              thickness: strokeWidth,
              color: isStroked ? state.strokeColor : state.fillColor,
            });
          } else if (!hasCurves && !s.isCurve && dx <= 1.5 && len >= 6) {
            vSegments.push({
              x: (s.x1 + s.x2) / 2,
              y1: Math.min(s.y1, s.y2),
              y2: Math.max(s.y1, s.y2),
              thickness: strokeWidth,
              color: isStroked ? state.strokeColor : state.fillColor,
            });
          } else {
            nonGridVectors.push({
              ...s,
              color: isStroked ? state.strokeColor : state.fillColor,
            });
          }
        }
      } else if (
        fn === OPS.paintImageXObject ||
        fn === OPS.paintJpegXObject ||
        fn === OPS.paintImageMaskXObject ||
        fn === OPS.paintInlineImageXObject
      ) {
        const p0 = applyMatrix(state.ctm, 0, 0);
        const p1 = applyMatrix(state.ctm, 1, 0);
        const p2 = applyMatrix(state.ctm, 0, 1);
        const p3 = applyMatrix(state.ctm, 1, 1);
        const xs = [p0[0], p1[0], p2[0], p3[0]];
        const ys = [
          heightPt - p0[1],
          heightPt - p1[1],
          heightPt - p2[1],
          heightPt - p3[1],
        ];
        const minX = Math.max(0, Math.min(...xs));
        const maxX = Math.min(widthPt, Math.max(...xs));
        const minY = Math.max(0, Math.min(...ys));
        const maxY = Math.min(heightPt, Math.max(...ys));
        const w = maxX - minX;
        const h = maxY - minY;
        if (w >= 8 && h >= 8) {
          rawImages.push({
            objId: args && typeof args[0] === 'string' ? args[0] : null,
            x: minX,
            y: minY,
            w,
            h,
          });
        }
      }
    }

    // Associate operator text colors + fallback canvas ink color sampling
    for (const item of textItems) {
      let matchedColor = null;
      let minDist = 12;
      for (const spot of textFillSpots) {
        const dist = Math.hypot(spot.x - item.x, spot.baselineY - item.baselineY);
        if (dist < minDist) {
          minDist = dist;
          matchedColor = spot.color;
        }
      }
      if (matchedColor && matchedColor !== '#FFFFFF') {
        item.color = matchedColor;
      } else {
        const sampled = sampleDominantTextColor(canvas, item);
        if (sampled && sampled !== '#FFFFFF') {
          item.color = sampled;
        }
      }
    }

    // Extract raster images
    const images = [];
    for (const imgInfo of rawImages) {
      const bytes = await extractPdfImageObject(
        page,
        imgInfo.objId,
        canvas,
        imgInfo,
        widthPt,
        heightPt
      );
      images.push({
        x: imgInfo.x,
        y: imgInfo.y,
        w: imgInfo.w,
        h: imgInfo.h,
        bytes,
        kind: 'raster',
        isSignatureOrSeal: false,
      });
    }

    // Cluster non-grid vector regions (signatures, red seals, vector drawings) and snapshot them as PNG
    const vectorRegions = clusterVectorPrimitives(nonGridVectors, widthPt, heightPt);
    for (const region of vectorRegions) {
      // Avoid double-capturing if already covered by an extracted raster image
      const alreadyCovered = images.some(
        (im) =>
          Math.max(0, Math.min(im.x + im.w, region.x + region.w) - Math.max(im.x, region.x)) *
            Math.max(0, Math.min(im.y + im.h, region.y + region.h) - Math.max(im.y, region.y)) >
          region.w * region.h * 0.6
      );
      if (alreadyCovered) continue;

      const cropped = await cropCanvasRegionToPng(
        canvas,
        region.x,
        region.y,
        region.w,
        region.h,
        widthPt,
        heightPt
      );
      images.push({
        x: cropped.x,
        y: cropped.y,
        w: cropped.w,
        h: cropped.h,
        bytes: cropped.bytes,
        kind: 'vector-graphic',
        isSignatureOrSeal: Boolean(region.hasRed || region.hasBlue || region.y > heightPt * 0.5),
        hasRedSeal: region.hasRed,
        hasBlueInk: region.hasBlue,
      });
    }

    // Scanned page detection & Vietnamese OCR fallback
    let isScannedPage = false;
    const hasBigImage = images.some((im) => im.w * im.h > widthPt * heightPt * 0.3);
    if (extractableCharCount < 20 && (hasBigImage || pageHasVisibleInk(canvas))) {
      isScannedPage = true;
      onProgress({
        currentPage: pageNumber,
        totalPages,
        stage: `Trang ${pageNumber}/${totalPages} là ảnh scan – Đang nhận dạng chữ tiếng Việt (OCR)...`,
      });
      try {
        const Tesseract = await getTesseract();
        const worker = await Tesseract.createWorker('vie');
        const ocrRes = await worker.recognize(canvas);
        await worker.terminate();

        const ocrLines = ocrRes?.data?.lines || [];
        for (const line of ocrLines) {
          const cleanLine = normalizeVietnameseText(line.text || '').trim();
          if (!cleanLine) continue;
          const bx = line.bbox || {};
          const lx = (bx.x0 || 0) / RENDER_SCALE;
          const ly = (bx.y0 || 0) / RENDER_SCALE;
          const lw = Math.max(10, ((bx.x1 || 0) - (bx.x0 || 0)) / RENDER_SCALE);
          const lh = Math.max(10, ((bx.y1 || 0) - (bx.y0 || 0)) / RENDER_SCALE);
          const estFont = Math.max(9, Math.min(22, lh * 0.78));
          textItems.push({
            text: cleanLine,
            x: lx,
            y: ly,
            baselineY: ly + estFont * 0.82,
            w: lw,
            h: lh,
            fontSize: Number(estFont.toFixed(1)),
            fontFamily: 'Times New Roman',
            originalFont: 'OCR-Tesseract-vie',
            bold: false,
            italic: false,
            underline: false,
            color: '#000000',
            rotationDeg: 0,
            rotatedIssue: false,
            encodingIssue: false,
            isOcr: true,
            ocrConfidence: Math.round(line.confidence || 0),
            hasEOL: true,
          });
        }
        // Remove full-page background scan image so OCR text isn't buried under a full-page picture
        for (let idx = images.length - 1; idx >= 0; idx -= 1) {
          if (images[idx].w * images[idx].h > widthPt * heightPt * 0.45) {
            images.splice(idx, 1);
          }
        }
      } catch (ocrErr) {
        console.warn('Lỗi OCR trên trang scan:', ocrErr);
      }
    }

    pages.push({
      pageNumber,
      widthPt,
      heightPt,
      orientation,
      previewCanvas: canvas,
      textItems,
      hSegments,
      vSegments,
      filledRects,
      images,
      isScannedPage,
      substitutedFonts: Array.from(substitutedFonts),
    });
  }

  return { totalPages, pages };
}
