import * as pdfjsLib from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';

const PDFJS_WORKER_URL =
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';

function configurePdfWorker() {
  try {
    const workerCode = window.pdfWorkerSource || `import '${PDFJS_WORKER_URL}';`;
    const blob = new Blob([workerCode], { type: 'text/javascript' });
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
  } catch {
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
  }
}
configurePdfWorker();

const OPS = pdfjsLib.OPS;
const RENDER_SCALE = 2.0;
const MAX_VECTOR_PRIMITIVES = 25000;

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

function minVal(arr) {
  let m = arr[0];
  for (let i = 1; i < arr.length; i += 1) {
    if (arr[i] < m) m = arr[i];
  }
  return m;
}

function maxVal(arr) {
  let m = arr[0];
  for (let i = 1; i < arr.length; i += 1) {
    if (arr[i] > m) m = arr[i];
  }
  return m;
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
  if (mode === 'gray' && arr.length >= 1) {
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

// Legacy TCVN3 (.VnTime / .VnArial) -> Unicode mapping for older Vietnamese PDFs
const TCVN3_MAP = {
  '\u00B5': 'à', '\u00B8': 'á', '\u00B6': 'ả', '\u00B7': 'ã', '\u00B9': 'ạ',
  '\u00A8': 'ă', '\u00BB': 'ằ', '\u00BE': 'ắ', '\u00BC': 'ẳ', '\u00BD': 'ẵ', '\u00C6': 'ặ',
  '\u00A9': 'â', '\u00C7': 'ầ', '\u00CA': 'ấ', '\u00C8': 'ẩ', '\u00C9': 'ẫ', '\u00CB': 'ậ',
  '\u00AE': 'đ', '\u00A7': 'Đ',
  '\u00CC': 'è', '\u00D0': 'é', '\u00CE': 'ẻ', '\u00CF': 'ẽ', '\u00D1': 'ẹ',
  '\u00AA': 'ê', '\u00D2': 'ề', '\u00D5': 'ế', '\u00D3': 'ể', '\u00D4': 'ễ', '\u00D6': 'ệ',
  '\u00D7': 'ì', '\u00DD': 'í', '\u00D8': 'ỉ', '\u00DC': 'ĩ', '\u00DE': 'ị',
  '\u00DF': 'ò', '\u00E3': 'ó', '\u00E1': 'ỏ', '\u00E2': 'õ', '\u00E4': 'ọ',
  '\u00AB': 'ô', '\u00E5': 'ồ', '\u00E8': 'ố', '\u00E6': 'ổ', '\u00E7': 'ỗ', '\u00E9': 'ộ',
  '\u00AC': 'ơ', '\u00EA': 'ờ', '\u00ED': 'ớ', '\u00EB': 'ở', '\u00EC': 'ỡ', '\u00EE': 'ợ',
  '\u00EF': 'ù', '\u00F3': 'ú', '\u00F1': 'ủ', '\u00F2': 'ũ', '\u00F4': 'ụ',
  '\u00AD': 'ư', '\u00F5': 'ừ', '\u00F8': 'ứ', '\u00F6': 'ử', '\u00F7': 'ữ', '\u00F9': 'ự',
  '\u00FA': 'ỳ', '\u00FD': 'ý', '\u00FB': 'ỷ', '\u00FC': 'ỹ', '\u00FE': 'ỵ',
  '\u00A1': 'Ă', '\u00A2': 'Â', '\u00A3': 'Ê', '\u00A4': 'Ô', '\u00A5': 'Ơ', '\u00A6': 'Ư',
};

const VNI_COMBINING = {
  '\u00F9': '\u0300', '\u00F8': '\u0301', '\u00FB': '\u0309', '\u00F5': '\u0303', '\u00EF': '\u0323',
  '\u00D9': '\u0300', '\u00D8': '\u0301', '\u00DB': '\u0309', '\u00D5': '\u0303', '\u00CF': '\u0323',
};

function convertLegacyVietnameseEncoding(str, fontMeta) {
  if (!str) return str;
  const meta = (fontMeta || '').toLowerCase();
  if (/\.vn|tcvn/.test(meta)) {
    let out = '';
    for (const ch of str) {
      out += TCVN3_MAP[ch] || ch;
    }
    return out;
  }
  if (/vni-/.test(meta)) {
    let out = str
      .replace(/a\u00EA/g, 'ê').replace(/A\u00CA/g, 'Ê')
      .replace(/o\u00E2/g, 'ô').replace(/O\u00C2/g, 'Ô')
      .replace(/a\u00EE/g, 'ă').replace(/A\u00CE/g, 'Ă')
      .replace(/o\u00F4/g, 'ơ').replace(/O\u00D4/g, 'Ơ')
      .replace(/u\u00F6/g, 'ư').replace(/U\u00D6/g, 'Ư')
      .replace(/\u00F1/g, 'đ').replace(/\u00D1/g, 'Đ');
    let composed = '';
    for (const ch of out) {
      composed += VNI_COMBINING[ch] || ch;
    }
    return composed.normalize('NFC');
  }
  return str;
}

function normalizeVietnameseText(raw, fontMeta = '') {
  if (!raw) return '';
  let text = String(raw)
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');
  text = convertLegacyVietnameseEncoding(text, fontMeta);
  text = text.normalize('NFC');
  return text;
}

function hasBrokenUnicode(str) {
  if (!str) return false;
  if (/[\uFFFD\uE000-\uF8FF]/.test(str)) return true;
  if (/^\s*[\u0300-\u036F]/.test(str)) return true;
  return false;
}

function mapFontFamily(rawFamily, rawName) {
  const combined = `${rawFamily || ''} ${rawName || ''}`.toLowerCase();
  if (/times|tinos|serif|georgia|cambria|garamond|palatino|dejavuserif|caladea|\.vntime/.test(combined)) {
    return 'Times New Roman';
  }
  if (/courier|consolas|mono|menlo|dejavusansmono/.test(combined)) {
    return 'Courier New';
  }
  if (/calibri|carlito/.test(combined)) {
    return 'Calibri';
  }
  if (/arial|helvetica|sans|roboto|noto|tahoma|verdana|inter|dejavusans|liberation|\.vnarial/.test(combined)) {
    return 'Arial';
  }
  return 'Times New Roman';
}

function isStandardWordFont(rawFamily, rawName) {
  const combined = `${rawFamily || ''} ${rawName || ''}`.toLowerCase();
  return /times|tinos|arial|helvetica|calibri|carlito|caladea|liberation|courier|tahoma|verdana|cambria|georgia|noto|roboto|dejavu/.test(
    combined
  );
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
  const sxPt = Math.max(0, Math.min(pageW - 2, xPt - pad));
  const syPt = Math.max(0, Math.min(pageH - 2, yPt - pad));
  const exPt = Math.max(sxPt + 2, Math.min(pageW, xPt + wPt + pad));
  const eyPt = Math.max(syPt + 2, Math.min(pageH, yPt + hPt + pad));

  const sx = Math.max(0, Math.min(sourceCanvas.width - 2, Math.floor(sxPt * RENDER_SCALE)));
  const sy = Math.max(0, Math.min(sourceCanvas.height - 2, Math.floor(syPt * RENDER_SCALE)));
  const sw = Math.max(2, Math.min(sourceCanvas.width - sx, Math.ceil((exPt - sxPt) * RENDER_SCALE)));
  const sh = Math.max(2, Math.min(sourceCanvas.height - sy, Math.ceil((eyPt - syPt) * RENDER_SCALE)));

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

async function imageObjToPngBytes(imgData) {
  if (!imgData) return null;
  if (imgData.bitmap) {
    const c = document.createElement('canvas');
    c.width = imgData.bitmap.width || imgData.width;
    c.height = imgData.bitmap.height || imgData.height;
    if (c.width > 0 && c.height > 0) {
      c.getContext('2d').drawImage(imgData.bitmap, 0, 0);
      return await canvasToPngBytes(c);
    }
  }

  if (imgData.data && imgData.width > 0 && imgData.height > 0) {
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
      return null;
    }
    ctx.putImageData(rgba, 0, 0);
    return await canvasToPngBytes(c);
  }
  return null;
}

async function extractPdfImageObject(page, imgInfo, fallbackCanvas, pageW, pageH) {
  try {
    if (imgInfo.inlineObj) {
      const png = await imageObjToPngBytes(imgInfo.inlineObj);
      if (png) return png;
    }
    if (imgInfo.objId) {
      let imgData = null;
      if (page.objs && page.objs.has(imgInfo.objId)) {
        imgData = page.objs.get(imgInfo.objId);
      } else if (page.commonObjs && page.commonObjs.has(imgInfo.objId)) {
        imgData = page.commonObjs.get(imgInfo.objId);
      }
      const png = await imageObjToPngBytes(imgData);
      if (png) return png;
    }
  } catch {
    // Fallback below crops cleanly from the 2x rendered page canvas
  }

  const cropped = await cropCanvasRegionToPng(
    fallbackCanvas,
    imgInfo.x,
    imgInfo.y,
    imgInfo.w,
    imgInfo.h,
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

// O(N) spatial-grid clustering with iterative path-compressed Union-Find (crash-proof on dense vector PDFs)
function clusterVectorPrimitives(primitives, pageW, pageH, textItems) {
  if (!primitives.length) return [];
  const list =
    primitives.length > MAX_VECTOR_PRIMITIVES
      ? primitives.slice(0, MAX_VECTOR_PRIMITIVES)
      : primitives;

  const boxes = list.map((p) => ({
    x1: Math.min(p.x1, p.x2),
    y1: Math.min(p.y1, p.y2),
    x2: Math.max(p.x1, p.x2),
    y2: Math.max(p.y1, p.y2),
    isCurve: p.isCurve,
    color: p.color,
  }));

  const cellSize = 30;
  const n = boxes.length;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i += 1) parent[i] = i;

  const find = (x) => {
    let root = x;
    while (parent[root] !== root) root = parent[root];
    let curr = x;
    while (curr !== root) {
      const nxt = parent[curr];
      parent[curr] = root;
      curr = nxt;
    }
    return root;
  };

  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const grid = new Map();
  for (let i = 0; i < n; i += 1) {
    const b = boxes[i];
    const cx1 = Math.floor((b.x1 - 14) / cellSize);
    const cy1 = Math.floor((b.y1 - 14) / cellSize);
    const cx2 = Math.floor((b.x2 + 14) / cellSize);
    const cy2 = Math.floor((b.y2 + 14) / cellSize);
    // Guard against huge lines spanning dozens of cells
    if ((cx2 - cx1 + 1) * (cy2 - cy1 + 1) > 64) continue;
    for (let gx = cx1; gx <= cx2; gx += 1) {
      for (let gy = cy1; gy <= cy2; gy += 1) {
        const key = `${gx},${gy}`;
        let cell = grid.get(key);
        if (!cell) {
          cell = [];
          grid.set(key, cell);
        }
        cell.push(i);
      }
    }
  }

  const gap = 26;
  for (const cell of grid.values()) {
    if (cell.length < 2) continue;
    // Cap per-cell pairwise checks for extreme glyph-outline clusters
    const limit = Math.min(cell.length, 40);
    const first = cell[0];
    for (let k = 1; k < limit; k += 1) {
      const a = boxes[first];
      const b = boxes[cell[k]];
      if (
        a.x1 - gap <= b.x2 &&
        a.x2 + gap >= b.x1 &&
        a.y1 - gap <= b.y2 &&
        a.y2 + gap >= b.y1
      ) {
        union(first, cell[k]);
      }
    }
    for (let p = 0; p < limit; p += 1) {
      for (let q = p + 1; q < limit; q += 1) {
        const a = boxes[cell[p]];
        const b = boxes[cell[q]];
        if (
          a.x1 - gap <= b.x2 &&
          a.x2 + gap >= b.x1 &&
          a.y1 - gap <= b.y2 &&
          a.y2 + gap >= b.y1
        ) {
          union(cell[p], cell[q]);
        }
      }
    }
  }

  const groups = new Map();
  for (let i = 0; i < n; i += 1) {
    const root = find(i);
    const b = boxes[i];
    if (!groups.has(root)) {
      groups.set(root, {
        x1: b.x1,
        y1: b.y1,
        x2: b.x2,
        y2: b.y2,
        count: 1,
        curveCount: b.isCurve ? 1 : 0,
        colors: new Set([b.color]),
      });
    } else {
      const g = groups.get(root);
      if (b.x1 < g.x1) g.x1 = b.x1;
      if (b.y1 < g.y1) g.y1 = b.y1;
      if (b.x2 > g.x2) g.x2 = b.x2;
      if (b.y2 > g.y2) g.y2 = b.y2;
      g.count += 1;
      if (b.isCurve) g.curveCount += 1;
      if (b.color) g.colors.add(b.color);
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
        return r > 145 && gr < 95 && b < 95;
      });
      const hasBlue = Array.from(g.colors).some((c) => {
        if (!c || c.length !== 7) return false;
        const r = parseInt(c.slice(1, 3), 16);
        const b = parseInt(c.slice(5, 7), 16);
        return b > 105 && b > r + 25;
      });

      // Avoid cropping decorative watermarks/underlays directly behind dense body text unless red/blue stamp/signature
      let overlappingText = 0;
      for (const ti of textItems) {
        const cx = ti.x + ti.w / 2;
        const cy = ti.y + ti.h / 2;
        if (cx >= g.x1 && cx <= g.x2 && cy >= g.y1 && cy <= g.y2) {
          overlappingText += 1;
        }
      }
      if (overlappingText >= 6 && !hasRed && !hasBlue) continue;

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
  const sx = Math.max(0, Math.min(canvas.width - 2, Math.floor(item.x * RENDER_SCALE)));
  const sy = Math.max(0, Math.min(canvas.height - 2, Math.floor(item.y * RENDER_SCALE)));
  const sw = Math.max(2, Math.min(canvas.width - sx, Math.ceil(item.w * RENDER_SCALE)));
  const sh = Math.max(2, Math.min(canvas.height - sy, Math.ceil(item.h * RENDER_SCALE)));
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
  if (r < 42 && g < 42 && b < 42) return '#000000';
  return rgbToHex(r, g, b);
}

// Deduplicate double-drawn faux-bold runs emitted by older PDF generators
function deduplicateFauxBoldItems(items) {
  if (items.length < 2) return items;
  const kept = [];
  const skip = new Uint8Array(items.length);

  for (let i = 0; i < items.length; i += 1) {
    if (skip[i]) continue;
    const a = items[i];
    const aText = a.text.trim();
    if (!aText) continue;

    for (let j = i + 1; j < Math.min(items.length, i + 15); j += 1) {
      if (skip[j]) continue;
      const b = items[j];
      if (b.text.trim() !== aText) continue;
      const dx = Math.abs(b.x - a.x);
      const dy = Math.abs(b.baselineY - a.baselineY);
      if (dx <= Math.max(2.0, a.fontSize * 0.18) && dy <= 1.8) {
        a.bold = true;
        a.w = Math.max(a.w, b.w);
        skip[j] = 1;
      }
    }
    kept.push(a);
  }
  return kept;
}

// Parse PDF.js constructPath sub-commands supporting both legacy [subOps, coords] and v4 packed buffers
function decodeConstructPath(args, state, heightPt, pushPointSeg, rectsInPath) {
  if (!args || args.length === 0) return;

  const isLegacyPair =
    args.length >= 2 &&
    Array.isArray(args[0]) &&
    (Array.isArray(args[1]) || ArrayBuffer.isView(args[1]));

  const runSubOps = (subOps, coords) => {
    let ci = 0;
    let curX = 0;
    let curY = 0;
    let startX = 0;
    let startY = 0;

    for (let si = 0; si < subOps.length; si += 1) {
      const subOp = subOps[si];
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
    return { curX, curY, startX, startY };
  };

  if (isLegacyPair) {
    return runSubOps(args[0], args[1]);
  }

  // Packed v4 Float32Array interleaved format: [drawOp, [Float32Array], minMax]
  const dataBuf = Array.isArray(args[1]) ? args[1][0] : args[1];
  if (!dataBuf || typeof dataBuf.length !== 'number') {
    return { curX: 0, curY: 0, startX: 0, startY: 0 };
  }
  let idx = 0;
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  while (idx < dataBuf.length) {
    const op = dataBuf[idx++];
    if (op === OPS.moveTo) {
      curX = dataBuf[idx++];
      curY = dataBuf[idx++];
      startX = curX;
      startY = curY;
    } else if (op === OPS.lineTo) {
      const nx = dataBuf[idx++];
      const ny = dataBuf[idx++];
      pushPointSeg(curX, curY, nx, ny, false);
      curX = nx;
      curY = ny;
    } else if (op === OPS.curveTo) {
      const cx1 = dataBuf[idx++];
      const cy1 = dataBuf[idx++];
      const cx2 = dataBuf[idx++];
      const cy2 = dataBuf[idx++];
      const nx = dataBuf[idx++];
      const ny = dataBuf[idx++];
      pushPointSeg(curX, curY, cx1, cy1, true);
      pushPointSeg(cx1, cy1, cx2, cy2, true);
      pushPointSeg(cx2, cy2, nx, ny, true);
      curX = nx;
      curY = ny;
    } else if (op === OPS.curveTo2 || op === OPS.curveTo3) {
      const cx = dataBuf[idx++];
      const cy = dataBuf[idx++];
      const nx = dataBuf[idx++];
      const ny = dataBuf[idx++];
      pushPointSeg(curX, curY, cx, cy, true);
      pushPointSeg(cx, cy, nx, ny, true);
      curX = nx;
      curY = ny;
    } else if (op === OPS.closePath) {
      if (Math.hypot(curX - startX, curY - startY) > 0.5) {
        pushPointSeg(curX, curY, startX, startY, false);
      }
      curX = startX;
      curY = startY;
    } else if (op === OPS.rectangle) {
      const rx = dataBuf[idx++];
      const ry = dataBuf[idx++];
      const rw = dataBuf[idx++];
      const rh = dataBuf[idx++];
      const p1 = applyMatrix(state.ctm, rx, ry);
      const p2 = applyMatrix(state.ctm, rx + rw, ry + rh);
      rectsInPath.push({
        x: Math.min(p1[0], p2[0]),
        y: Math.min(heightPt - p1[1], heightPt - p2[1]),
        w: Math.abs(p2[0] - p1[0]),
        h: Math.abs(p2[1] - p1[1]),
      });
    } else {
      break;
    }
  }
  return { curX, curY, startX, startY };
}

export async function analyzePdf(arrayBuffer, onProgress = () => {}) {
  let pdfDoc;
  try {
    const safeBytes = new Uint8Array(arrayBuffer.slice(0));
    const loadingTask = pdfjsLib.getDocument({
      data: safeBytes,
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/',
    });
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    if (err?.name === 'PasswordException') {
      throw new Error('Tệp PDF được đặt mật khẩu bảo vệ. Vui lòng mở khóa trước khi chuyển đổi.');
    }
    throw new Error(`Không thể đọc cấu trúc tệp PDF (${err?.message || 'lỗi định dạng'}).`);
  }

  try {
  let pixels=0;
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

    const renderViewport = page.getViewport({ scale: RENDER_SCALE });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round(renderViewport.width));
    canvas.height = Math.max(2, Math.round(renderViewport.height));
    pixels+=canvas.width*canvas.height;
    if(pixels>100000000 || canvas.width*canvas.height>16000000) throw Error('Tài liệu quá lớn cho bộ nhớ trình duyệt. Hãy chia nhỏ PDF.');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

    const textContent = await page.getTextContent({ includeMarkedContent: false });
    const styles = textContent.styles || {};

    let textItems = [];
    const substitutedFonts = new Set();
    let extractableCharCount = 0;

    for (const rawItem of textContent.items) {
      if (!rawItem.str && rawItem.str !== '') continue;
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
      const text = normalizeVietnameseText(rawItem.str, combinedFontMeta);
      if (!text.trim()) {
        if (rawItem.hasEOL && textItems.length > 0) {
          textItems[textItems.length - 1].hasEOL = true;
        }
        continue;
      }

      extractableCharCount += text.trim().length;
      const t = rawItem.transform;
      const rawFontSize = Math.max(5, Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]) || 11);
      const fontSize = Math.round(rawFontSize * 2) / 2;
      const rotationDeg = Math.atan2(t[1], t[0]) * (180 / Math.PI);
      const shear = t[3] !== 0 ? t[2] / t[3] : 0;

      const bold = /bold|bd|heavy|black|semibold|demi|-b\b/i.test(combinedFontMeta);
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
        fontSize,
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

    textItems = deduplicateFauxBoldItems(textItems);

    const hSegments = [];
    const vSegments = [];
    const filledRects = [];
    const nonGridVectors = [];
    const rawImages = [];
    const textFillSpots = [];

    try {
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
          let nextDrawFn = null;
          if (typeof args[0] === 'number') {
            nextDrawFn = args[0];
          } else {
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
          }

          const isStroked = STROKE_OPS.has(nextDrawFn);
          const isFilled = FILL_OPS.has(nextDrawFn);
          const shouldClose = CLOSE_BEFORE_DRAW_OPS.has(nextDrawFn);
          if (!isStroked && !isFilled) continue;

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

          const endPos = decodeConstructPath(args, state, heightPt, pushPointSeg, rectsInPath);
          if (
            shouldClose &&
            endPos &&
            Math.hypot(endPos.curX - endPos.startX, endPos.curY - endPos.startY) > 0.5
          ) {
            pushPointSeg(endPos.curX, endPos.curY, endPos.startX, endPos.startY, false);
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
                hSegments.push(
                  { x1: r.x, x2: r.x + r.w, y: r.y, thickness: strokeWidth, color: state.strokeColor },
                  { x1: r.x, x2: r.x + r.w, y: r.y + r.h, thickness: strokeWidth, color: state.strokeColor }
                );
                vSegments.push(
                  { x: r.x, y1: r.y, y2: r.y + r.h, thickness: strokeWidth, color: state.strokeColor },
                  { x: r.x + r.w, y1: r.y, y2: r.y + r.h, thickness: strokeWidth, color: state.strokeColor }
                );
              }
            }
          }

          const hasCurves = segmentsInPath.some((s) => s.isCurve);
          for (const s of segmentsInPath) {
            const dx = Math.abs(s.x2 - s.x1);
            const dy = Math.abs(s.y2 - s.y1);
            const len = Math.hypot(dx, dy);
            if (len < 0.02) continue;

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
            } else if (nonGridVectors.length < MAX_VECTOR_PRIMITIVES) {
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
          const minX = Math.max(0, minVal(xs));
          const maxX = Math.min(widthPt, maxVal(xs));
          const minY = Math.max(0, minVal(ys));
          const maxY = Math.min(heightPt, maxVal(ys));
          const w = maxX - minX;
          const h = maxY - minY;
          if (w >= 8 && h >= 8) {
            rawImages.push({
              objId: args && typeof args[0] === 'string' ? args[0] : null,
              inlineObj:
                fn === OPS.paintInlineImageXObject && args && typeof args[0] === 'object'
                  ? args[0]
                  : null,
              x: minX,
              y: minY,
              w,
              h,
            });
          }
        }
      }
    } catch (opErr) {
      console.warn(`Cảnh báo đọc đồ họa trang ${pageNumber}:`, opErr);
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

    const images = [];
    for (const imgInfo of rawImages) {
      try {
        const bytes = await extractPdfImageObject(
          page,
          imgInfo,
          canvas,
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
      } catch {
        // Ignore single broken image object without aborting the page
      }
    }

    const vectorRegions = clusterVectorPrimitives(nonGridVectors, widthPt, heightPt, textItems);
    for (const region of vectorRegions) {
      const alreadyCovered = images.some(
        (im) =>
          Math.max(0, Math.min(im.x + im.w, region.x + region.w) - Math.max(im.x, region.x)) *
            Math.max(0, Math.min(im.y + im.h, region.y + region.h) - Math.max(im.y, region.y)) >
          region.w * region.h * 0.6
      );
      if (alreadyCovered) continue;

      try {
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
      } catch {
        // Ignore crop failure
      }
    }

    let isScannedPage = false;
    const hasBigImage = images.some((im) => im.w * im.h > widthPt * heightPt * 0.3);
    if (extractableCharCount === 0 && (hasBigImage || pageHasVisibleInk(canvas))) {
      isScannedPage = true;
      onProgress({
        currentPage: pageNumber,
        totalPages,
        stage: `Trang ${pageNumber}/${totalPages} là ảnh scan – Đang nhận dạng chữ tiếng Việt (OCR)...`,
      });
      try {
        const Tesseract = await getTesseract();
        const local=window.localOCR;
        const init = local ? await Tesseract.createWorker('vie',1,
          {workerPath:local.path,workerBlobURL:false,cacheMethod:'none'}) :
          await Tesseract.createWorker('vie', 1, { workerBlobURL: true });
        let timer,worker;
        try{
          worker=await Promise.race([init,new Promise((_,reject)=>{
            timer=setTimeout(()=>reject(Error('Hết thời gian nạp OCR.')),45000);
          })]);
        }catch(e){init.then(w=>w.terminate()).catch(()=>{});throw e}
        finally{clearTimeout(timer)}
        const ocrRes = await worker.recognize(canvas).finally(()=>worker.terminate());

        const ocrLines = ocrRes?.data?.lines || [];
        for (const line of ocrLines) {
          const cleanLine = normalizeVietnameseText(line.text || '').trim();
          if (!cleanLine) continue;
          const bx = line.bbox || {};
          const lx = (bx.x0 || 0) / RENDER_SCALE;
          const ly = (bx.y0 || 0) / RENDER_SCALE;
          const lw = Math.max(10, ((bx.x1 || 0) - (bx.x0 || 0)) / RENDER_SCALE);
          const lh = Math.max(10, ((bx.y1 || 0) - (bx.y0 || 0)) / RENDER_SCALE);
          const estFont = Math.max(9, Math.min(22, Math.round(lh * 0.78 * 2) / 2));
          textItems.push({
            text: cleanLine,
            x: lx,
            y: ly,
            baselineY: ly + estFont * 0.82,
            w: lw,
            h: lh,
            fontSize: estFont,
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
        if (!textItems.some(item=>item.isOcr)) throw Error('Không nhận diện được chữ.');
        for (let idx = images.length - 1; idx >= 0; idx -= 1) {
          if (images[idx].w * images[idx].h > widthPt * heightPt * 0.45) {
            images.splice(idx, 1);
          }
        }
      } catch (ocrErr) {
        throw Error('Không đọc được trang scan '+pageNumber+'. Kiểm tra mạng và độ rõ của ảnh. '+ocrErr.message);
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
  } finally { await pdfDoc.destroy(); }
}
