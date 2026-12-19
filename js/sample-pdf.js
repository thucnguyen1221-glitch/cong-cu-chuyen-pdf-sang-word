import { PDFDocument, rgb } from 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
import fontkit from 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm';

export const FONT_URLS = {
  regular: [
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/tinos/Tinos-Regular.ttf',
    'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSerif.ttf',
  ],
  bold: [
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/tinos/Tinos-Bold.ttf',
    'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSerif-Bold.ttf',
  ],
  italic: [
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/tinos/Tinos-Italic.ttf',
    'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSerif-Italic.ttf',
  ],
  boldItalic: [
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/tinos/Tinos-BoldItalic.ttf',
    'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSerif-BoldItalic.ttf',
  ],
};

let cachedFonts = null;

export async function fetchFirstAvailableFont(urls) {
  let lastErr = null;
  for (const url of urls) {
    try {
      const resp = await fetch(window.embeddedFonts?.[url] || url);
      if (resp.ok) {
        return new Uint8Array(await resp.arrayBuffer());
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Không tải được phông chữ Unicode tiếng Việt từ CDN.');
}

async function loadVietnameseFonts() {
  if (cachedFonts) return cachedFonts;
  const [regular, bold, italic, boldItalic] = await Promise.all([
    fetchFirstAvailableFont(FONT_URLS.regular),
    fetchFirstAvailableFont(FONT_URLS.bold),
    fetchFirstAvailableFont(FONT_URLS.italic),
    fetchFirstAvailableFont(FONT_URLS.boldItalic),
  ]);
  cachedFonts = { regular, bold, italic, boldItalic };
  return cachedFonts;
}

function drawCentered(page, text, centerX, y, font, size, color = rgb(0, 0, 0)) {
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: centerX - w / 2, y, size, font, color });
  return w;
}

function wrapTextLines(text, font, size, maxWidth, firstIndent = 0) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  let limit = maxWidth - firstIndent;

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= limit) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      limit = maxWidth;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawJustifiedParagraph(page, text, xLeft, startY, maxWidth, lineHeight, font, size, firstIndent = 36) {
  const lines = wrapTextLines(text, font, size, maxWidth, firstIndent);
  let y = startY;
  lines.forEach((line, idx) => {
    const indent = idx === 0 ? firstIndent : 0;
    const availW = maxWidth - indent;
    const isLast = idx === lines.length - 1;
    const words = line.split(' ');

    if (isLast || words.length <= 2) {
      page.drawText(line, { x: xLeft + indent, y, size, font, color: rgb(0, 0, 0) });
    } else {
      const wordsWidth = words.reduce((s, w) => s + font.widthOfTextAtSize(w, size), 0);
      const extraSpace = Math.max(2.5, (availW - wordsWidth) / (words.length - 1));
      let curX = xLeft + indent;
      for (const w of words) {
        page.drawText(w, { x: curX, y, size, font, color: rgb(0, 0, 0) });
        curX += font.widthOfTextAtSize(w, size) + extraSpace;
      }
    }
    y -= lineHeight;
  });
  return y;
}

export async function createSampleAdministrativePdf() {
  const fontBytes = await loadVietnameseFonts();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontReg = await pdfDoc.embedFont(fontBytes.regular);
  const fontBold = await pdfDoc.embedFont(fontBytes.bold);
  const fontItalic = await pdfDoc.embedFont(fontBytes.italic);
  const fontBoldItalic = await pdfDoc.embedFont(fontBytes.boldItalic);

  const A4_W = 595.28;
  const A4_H = 841.89;
  const MARGIN_L = 85; // ~3 cm
  const MARGIN_R = 43; // ~1.5 cm
  const CONTENT_W = A4_W - MARGIN_L - MARGIN_R;

  // ===================== PAGE 1 =====================
  const p1 = pdfDoc.addPage([A4_W, A4_H]);
  const leftCenter = MARGIN_L + CONTENT_W * 0.21;
  const rightCenter = MARGIN_L + CONTENT_W * 0.70;

  let y1 = A4_H - 64;
  drawCentered(p1, 'ỦY BAN NHÂN DÂN', leftCenter, y1, fontReg, 12);
  drawCentered(p1, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', rightCenter, y1, fontBold, 12);

  y1 -= 16;
  drawCentered(p1, 'THÀNH PHỐ HÀ NỘI', leftCenter, y1, fontBold, 12);
  const mottoW = drawCentered(p1, 'Độc lập - Tự do - Hạnh phúc', rightCenter, y1, fontBold, 13);

  // Short rules under agency name and motto (Nghị định 30)
  p1.drawLine({
    start: { x: leftCenter - 38, y: y1 - 5 },
    end: { x: leftCenter + 38, y: y1 - 5 },
    thickness: 0.9,
    color: rgb(0, 0, 0),
  });
  p1.drawLine({
    start: { x: rightCenter - mottoW / 2, y: y1 - 5 },
    end: { x: rightCenter + mottoW / 2, y: y1 - 5 },
    thickness: 0.9,
    color: rgb(0, 0, 0),
  });

  y1 -= 24;
  drawCentered(p1, 'Số: 145/TB-UBND', leftCenter, y1, fontReg, 12);
  drawCentered(p1, 'Hà Nội, ngày 15 tháng 12 năm 2026', rightCenter, y1, fontItalic, 12);

  // Title & Trích yếu
  y1 -= 38;
  const midPageX = MARGIN_L + CONTENT_W / 2;
  drawCentered(p1, 'THÔNG BÁO', midPageX, y1, fontBold, 14);
  y1 -= 20;
  drawCentered(
    p1,
    'Về lịch nghỉ Tết Dương lịch và phân công trực cơ quan năm 2027',
    midPageX,
    y1,
    fontBold,
    13
  );
  p1.drawLine({
    start: { x: midPageX - 82, y: y1 - 6 },
    end: { x: midPageX + 82, y: y1 - 6 },
    thickness: 0.9,
    color: rgb(0, 0, 0),
  });

  // Justified body paragraphs
  y1 -= 32;
  y1 = drawJustifiedParagraph(
    p1,
    'Căn cứ Bộ luật Lao động năm 2019 và Kế hoạch công tác quý I/2027 của Văn phòng Ủy ban nhân dân Thành phố, Chủ tịch Ủy ban nhân dân Thành phố thông báo lịch nghỉ lễ và trực bảo vệ cơ quan như sau:',
    MARGIN_L,
    y1,
    CONTENT_W,
    18,
    fontReg,
    13,
    36
  );

  y1 -= 6;
  p1.drawText('1. Thời gian nghỉ lễ:', { x: MARGIN_L + 36, y: y1, size: 13, font: fontBold });
  y1 -= 20;
  y1 = drawJustifiedParagraph(
    p1,
    'Cán bộ, công chức, viên chức và người lao động được nghỉ liên tục 03 ngày (từ thứ Sáu ngày 01/01/2027 đến hết Chủ nhật ngày 03/01/2027). Các đơn vị chủ động sắp xếp lịch trực xử lý công việc đột xuất.',
    MARGIN_L,
    y1,
    CONTENT_W,
    18,
    fontReg,
    13,
    36
  );

  y1 -= 6;
  p1.drawText('2. Danh sách phân công trực (Bảng tổng hợp):', {
    x: MARGIN_L + 36,
    y: y1,
    size: 13,
    font: fontBold,
  });

  // Bordered Table with Merged Header (colSpan=2 and rowSpan=2)
  y1 -= 16;
  const colW = [42, 175, 125, 125];
  const rowH = [24, 24, 26, 26, 26];
  const tX0 = MARGIN_L;
  const tX = [tX0, tX0 + colW[0], tX0 + colW[0] + colW[1], tX0 + colW[0] + colW[1] + colW[2], tX0 + colW[0] + colW[1] + colW[2] + colW[3]];
  const tY = [y1];
  for (const h of rowH) tY.push(tY[tY.length - 1] - h);

  // Shaded header fill
  p1.drawRectangle({
    x: tX[0],
    y: tY[2],
    width: tX[4] - tX[0],
    height: tY[0] - tY[2],
    color: rgb(0.91, 0.94, 0.98),
    borderWidth: 0,
  });

  // Outer borders + internal horizontal/vertical lines supporting merged header
  // Horizontal lines
  p1.drawLine({ start: { x: tX[0], y: tY[0] }, end: { x: tX[4], y: tY[0] }, thickness: 0.9 });
  p1.drawLine({ start: { x: tX[2], y: tY[1] }, end: { x: tX[4], y: tY[1] }, thickness: 0.75 });
  for (let r = 2; r <= 5; r += 1) {
    p1.drawLine({ start: { x: tX[0], y: tY[r] }, end: { x: tX[4], y: tY[r] }, thickness: 0.75 });
  }
  // Vertical lines
  p1.drawLine({ start: { x: tX[0], y: tY[0] }, end: { x: tX[0], y: tY[5] }, thickness: 0.9 });
  p1.drawLine({ start: { x: tX[1], y: tY[0] }, end: { x: tX[1], y: tY[5] }, thickness: 0.75 });
  p1.drawLine({ start: { x: tX[2], y: tY[0] }, end: { x: tX[2], y: tY[5] }, thickness: 0.75 });
  p1.drawLine({ start: { x: tX[3], y: tY[1] }, end: { x: tX[3], y: tY[5] }, thickness: 0.75 });
  p1.drawLine({ start: { x: tX[4], y: tY[0] }, end: { x: tX[4], y: tY[5] }, thickness: 0.9 });

  // Table header text
  drawCentered(p1, 'STT', (tX[0] + tX[1]) / 2, tY[0] - 28, fontBold, 11);
  drawCentered(p1, 'Đơn vị phụ trách', (tX[1] + tX[2]) / 2, tY[0] - 28, fontBold, 11);
  drawCentered(p1, 'Thông tin trực lễ (Ô gộp)', (tX[2] + tX[4]) / 2, tY[0] - 16, fontBold, 11);
  drawCentered(p1, 'Lãnh đạo trực', (tX[2] + tX[3]) / 2, tY[1] - 16, fontBold, 11);
  drawCentered(p1, 'Điện thoại', (tX[3] + tX[4]) / 2, tY[1] - 16, fontBold, 11);

  const tableRowsData = [
    ['1', 'Văn phòng UBND Thành phố', 'Nguyễn Hoàng Anh', '0912.345.678'],
    ['2', 'Phòng Hành chính - Quản trị', 'Trần Thị Thu Hà', '0988.221.456'],
    ['3', 'Trung tâm Phục vụ Hành chính công', 'Lê Minh Quang', '0904.778.990'],
  ];
  tableRowsData.forEach((rowVals, idx) => {
    const ry = tY[idx + 2] - 17;
    drawCentered(p1, rowVals[0], (tX[0] + tX[1]) / 2, ry, fontReg, 11);
    p1.drawText(rowVals[1], { x: tX[1] + 6, y: ry, size: 11, font: fontReg });
    p1.drawText(rowVals[2], { x: tX[2] + 6, y: ry, size: 11, font: fontReg });
    drawCentered(p1, rowVals[3], (tX[3] + tX[4]) / 2, ry, fontReg, 11);
  });

  // Footer page 1
  drawCentered(p1, 'Trang 1/2', A4_W / 2, 30, fontItalic, 10, rgb(0.35, 0.35, 0.35));

  // ===================== PAGE 2 =====================
  const p2 = pdfDoc.addPage([A4_W, A4_H]);
  p2.drawText('Thông báo số 145/TB-UBND - Ngày 15/12/2026', {
    x: MARGIN_L,
    y: A4_H - 34,
    size: 9.5,
    font: fontItalic,
    color: rgb(0.4, 0.4, 0.4),
  });

  let y2 = A4_H - 72;
  p2.drawText('3. Yêu cầu thực hiện:', { x: MARGIN_L + 36, y: y2, size: 13, font: fontBold });
  y2 -= 22;

  const bullets = [
    '• Kiểm tra hệ thống điện, phòng cháy chữa cháy và niêm phong phòng làm việc trước 17 giờ 00 ngày 31/12/2026.',
    '• Bộ phận một cửa bảo đảm trực tiếp nhận phản ánh khẩn cấp qua đường dây nóng của cơ quan.',
    '• Báo cáo tình hình an ninh trật tự về Văn phòng trước 08 giờ 30 sáng thứ Hai ngày 04/01/2027.',
  ];
  for (const b of bullets) {
    y2 = drawJustifiedParagraph(p2, b, MARGIN_L + 18, y2, CONTENT_W - 18, 18, fontReg, 13, 0);
    y2 -= 4;
  }

  y2 -= 6;
  p2.drawText('Lưu ý quan trọng:', {
    x: MARGIN_L + 36,
    y: y2,
    size: 13,
    font: fontBold,
    color: rgb(0.72, 0.11, 0.11),
  });
  y2 -= 20;
  y2 = drawJustifiedParagraph(
    p2,
    'Văn bản này có chữ ký viết tay và dấu đỏ mô phỏng bằng nét vector ở khối cuối trang để kiểm chứng tính năng chụp ảnh và tô sáng cảnh báo đối với phần không chỉnh sửa trực tiếp được trong Word.',
    MARGIN_L,
    y2,
    CONTENT_W,
    18,
    fontItalic,
    12.5,
    36
  );

  // Two-column bottom Nơi nhận & Chữ ký
  y2 -= 28;
  const leftColX = MARGIN_L;
  const sigCenterX = MARGIN_L + CONTENT_W * 0.72;

  p2.drawText('Nơi nhận:', { x: leftColX, y: y2, size: 12, font: fontBoldItalic });
  drawCentered(p2, 'TM. ỦY BAN NHÂN DÂN', sigCenterX, y2, fontBold, 12.5);

  const recipients = [
    '- Như mục 3;',
    '- Thường trực Thành ủy;',
    '- Chủ tịch, các PCT UBND TP;',
    '- Lưu: VT, VP.',
  ];
  recipients.forEach((rec, idx) => {
    p2.drawText(rec, { x: leftColX, y: y2 - 18 - idx * 15, size: 11, font: fontReg });
  });

  drawCentered(p2, 'KT. CHỦ TỊCH', sigCenterX, y2 - 17, fontBold, 12.5);
  drawCentered(p2, 'PHÓ CHỦ TỊCH', sigCenterX, y2 - 34, fontBold, 12.5);

  // Vector red circular stamp + blue handwritten signature (non-editable graphic demo!)
  const stampX = sigCenterX - 36;
  const stampY = y2 - 80;
  p2.drawCircle({
    x: stampX,
    y: stampY,
    size: 27,
    borderColor: rgb(0.82, 0.12, 0.12),
    borderWidth: 1.6,
  });
  p2.drawCircle({
    x: stampX,
    y: stampY,
    size: 21,
    borderColor: rgb(0.82, 0.12, 0.12),
    borderWidth: 0.7,
  });

  // Blue ink handwritten signature strokes using SVG path
  p2.drawSvgPath('M 0 0 C 12 18 22 -14 34 6 C 42 18 54 -8 68 4 C 76 10 88 2 98 10', {
    x: sigCenterX - 38,
    y: y2 - 74,
    borderColor: rgb(0.08, 0.25, 0.68),
    borderWidth: 2.0,
  });
  p2.drawSvgPath('M 14 -12 C 30 -6 56 -10 82 -6', {
    x: sigCenterX - 34,
    y: y2 - 74,
    borderColor: rgb(0.08, 0.25, 0.68),
    borderWidth: 1.4,
  });

  drawCentered(p2, 'Nguyễn Văn Minh', sigCenterX, y2 - 122, fontBold, 13);

  // Footer page 2
  drawCentered(p2, 'Trang 2/2', A4_W / 2, 30, fontItalic, 10, rgb(0.35, 0.35, 0.35));

  const bytes = await pdfDoc.save();
  return new Uint8Array(bytes);
}
