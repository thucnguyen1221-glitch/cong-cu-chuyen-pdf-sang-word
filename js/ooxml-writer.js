import * as fflate from 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';

const PT_TO_TWIP = 20;
const PT_TO_EMU = 12700;
const MAX_WORD_PAGE_PT = 1584; // Word 22-inch maximum page dimension

function ptToTwips(pt) {
  return Math.max(0, Math.min(31680, Math.round((pt || 0) * PT_TO_TWIP)));
}

function ptToEmu(pt) {
  const clamped = Math.max(1, Math.min(1400, pt || 10));
  return Math.round(clamped * PT_TO_EMU);
}

function escapeXml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeHexColor(hex, fallback = '000000') {
  const clean = String(hex || fallback).replace('#', '').trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

function buildRunXml(run, highlightIssues, keepPdfLines) {
  if (run.type === 'lineBreak') {
    if (keepPdfLines) return '<w:r><w:br/></w:r>';
    return run.space ? '<w:r><w:t xml:space="preserve"> </w:t></w:r>' : '';
  }
  if (run.type === 'tab') {
    return '<w:r><w:tab/></w:r>';
  }
  const font = escapeXml(run.fontFamily || 'Times New Roman');
  const szHalfPt = Math.max(10, Math.round((run.fontSize || 13) * 2));
  const color = normalizeHexColor(run.color, '000000');

  let rPr = `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/>`;
  if (run.bold) rPr += '<w:b/>';
  if (run.italic) rPr += '<w:i/>';
  if (color !== '000000') rPr += `<w:color w:val="${color}"/>`;
  rPr += `<w:sz w:val="${szHalfPt}"/><w:szCs w:val="${szHalfPt}"/>`;
  if (highlightIssues && run.highlightIssue) {
    rPr += '<w:highlight w:val="yellow"/>';
  }
  if (run.underline) rPr += '<w:u w:val="single"/>';
  rPr += '<w:lang w:val="vi-VN"/>';

  const text = escapeXml(run.text || '');
  return `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${text}</w:t></w:r>`;
}

function buildCommentAnchorPair(commentId, innerXml) {
  if (!commentId) return innerXml;
  return (
    `<w:commentRangeStart w:id="${commentId}"/>` +
    innerXml +
    `<w:commentRangeEnd w:id="${commentId}"/>` +
    `<w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:commentReference w:id="${commentId}"/></w:r>`
  );
}

function buildImageDrawingXml(rId, docPrId, img) {
  const cx = ptToEmu(img.w);
  const cy = ptToEmu(img.h);
  const name = escapeXml(`Image_${docPrId}`);
  return (
    `<w:r><w:drawing>` +
    `<wp:inline distT="0" distB="0" distL="0" distR="0">` +
    `<wp:extent cx="${cx}" cy="${cy}"/>` +
    `<wp:effectExtent l="0" t="0" r="0" b="0"/>` +
    `<wp:docPr id="${docPrId}" name="${name}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
    `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic>` +
    `</a:graphicData></a:graphic>` +
    `</wp:inline></w:drawing></w:r>`
  );
}

function buildShortRuleXml(rule) {
  const colWidth = Math.max(40, (rule.colRight || 500) - (rule.colLeft || 0));
  const ruleWidth = Math.max(20, (rule.x2 || 0) - (rule.x1 || 0));
  let leftInd = Math.max(0, (rule.x1 || 0) - (rule.colLeft || 0));
  let rightInd = Math.max(0, (rule.colRight || 0) - (rule.x2 || 0));
  if (rule.alignment === 'center') {
    const pad = Math.max(0, (colWidth - ruleWidth) / 2);
    leftInd = pad;
    rightInd = pad;
  }
  const sz = Math.max(4, Math.min(24, Math.round((rule.thickness || 0.75) * 8)));
  const color = normalizeHexColor(rule.color, '000000');

  return (
    `<w:p><w:pPr>` +
    `<w:pBdr><w:bottom w:val="single" w:sz="${sz}" w:space="1" w:color="${color}"/></w:pBdr>` +
    `<w:spacing w:before="20" w:after="40" w:line="40" w:lineRule="exact"/>` +
    `<w:ind w:left="${ptToTwips(leftInd)}" w:right="${ptToTwips(rightInd)}"/>` +
    `</w:pPr></w:p>`
  );
}

export function buildDocx(docModel, { highlightIssues = true, keepPdfLines = true } = {}) {
  const warningsById = new Map();
  for (const w of docModel.warnings || []) {
    warningsById.set(w.id, w);
  }

  // Always allocate a unique comment ID per anchor (Word Desktop rejects duplicate commentRangeStart IDs)
  const usedComments = [];
  const allocateCommentId = (warningId) => {
    if (!highlightIssues || !warningId) return null;
    const w = warningsById.get(warningId);
    if (!w) return null;
    const cid = usedComments.length + 1;
    usedComments.push({
      id: cid,
      text: `[Trang ${w.pageNumber}] ${w.title}: ${w.detail}`,
    });
    return cid;
  };

  const mediaFiles = [];
  let docPrCounter = 1;
  const registerImage = (bytes) => {
    const idx = mediaFiles.length + 1;
    const fileName = `image${idx}.png`;
    const rId = `rIdImg${idx}`;
    mediaFiles.push({ fileName, rId, bytes });
    return { rId, docPrId: docPrCounter++ };
  };

  const renderBlock = (block) => {
    if (block.type === 'short-rule') {
      return buildShortRuleXml(block);
    }

    if (block.type === 'image') {
      const { rId, docPrId } = registerImage(block.image.bytes);
      const jc = block.alignment === 'right' ? 'right' : block.alignment === 'left' ? 'left' : 'center';
      const commentId = allocateCommentId(block.warningId);
      let inner = buildImageDrawingXml(rId, docPrId, block.image);
      if (commentId) {
        inner = buildCommentAnchorPair(commentId, inner);
      }
      return (
        `<w:p><w:pPr><w:spacing w:before="20" w:after="40"/><w:jc w:val="${jc}"/></w:pPr>` +
        `${inner}</w:p>`
      );
    }

    if (block.type === 'paragraph') {
      let pPr = '';
      if (block.listKind === 'bullet') {
        pPr += '<w:pStyle w:val="ListParagraph"/>';
        pPr += '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>';
      }
      if (block.tabStopsPt && block.tabStopsPt.length > 0) {
        pPr += `<w:tabs>${block.tabStopsPt
          .map((pos) => `<w:tab w:val="left" w:pos="${ptToTwips(pos)}"/>`)
          .join('')}</w:tabs>`;
      }
      const lineVal = Math.max(240, Math.round((block.lineSpacingMultiple || 1.15) * 240));
      pPr += `<w:spacing w:before="${ptToTwips(block.spaceBeforePt)}" w:after="${ptToTwips(block.spaceAfterPt)}" w:line="${lineVal}" w:lineRule="auto"/>`;

      const leftTw = ptToTwips(block.leftIndentPt);
      const firstTw = ptToTwips(block.firstLineIndentPt);
      const hangTw = ptToTwips(block.hangingPt);
      if (leftTw > 0 || firstTw > 0 || hangTw > 0) {
        let indAttrs = `w:left="${leftTw}"`;
        if (hangTw > 0) {
          indAttrs += ` w:hanging="${hangTw}"`;
        } else if (firstTw > 0) {
          indAttrs += ` w:firstLine="${firstTw}"`;
        }
        pPr += `<w:ind ${indAttrs}/>`;
      }

      const jc = block.alignment || 'left';
      pPr += `<w:jc w:val="${jc}"/>`;

      let runsXml = (block.runs || [])
        .map((r) => buildRunXml(r, highlightIssues, keepPdfLines))
        .join('');
      const commentId = allocateCommentId(block.warningId);
      if (commentId && runsXml) {
        runsXml = buildCommentAnchorPair(commentId, runsXml);
      }

      return `<w:p><w:pPr>${pPr}</w:pPr>${runsXml}</w:p>`;
    }

    if (block.type === 'table') {
      const colWidths = block.colWidthsPt || [];
      const numCols = colWidths.length || 1;
      const totalWidthTw = ptToTwips(block.widthPt);
      const gridColsXml = colWidths
        .map((w) => `<w:gridCol w:w="${ptToTwips(w)}"/>`)
        .join('');

      let tblBordersXml = '';
      if (!block.hasBorders) {
        tblBordersXml =
          `<w:tblBorders>` +
          `<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `</w:tblBorders>`;
      } else {
        tblBordersXml =
          `<w:tblBorders>` +
          `<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>` +
          `</w:tblBorders>`;
      }

      const minColW = colWidths.length ? Math.min(...colWidths) : 80;
      const cellPadLR = minColW < 55 ? '40' : block.isDecree30Block ? '50' : '70';
      const tblPr =
        `<w:tblPr>` +
        `<w:tblW w:w="${totalWidthTw}" w:type="dxa"/>` +
        `<w:jc w:val="center"/>` +
        tblBordersXml +
        `<w:tblLayout w:type="fixed"/>` +
        `<w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="${cellPadLR}" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="${cellPadLR}" w:type="dxa"/></w:tblCellMar>` +
        `</w:tblPr>`;

      const tableCommentId = allocateCommentId(block.warningId);
      let tableCommentAttached = false;

      const rowsXml = (block.rows || [])
        .map((row) => {
          // Enforce strict sum(gridSpan) === numCols invariant for Word Desktop compatibility
          let spanSum = 0;
          const safeCells = [];
          for (const cell of row) {
            const cSpan = Math.max(1, cell.colSpan || 1);
            if (spanSum + cSpan <= numCols) {
              safeCells.push(cell);
              spanSum += cSpan;
            }
          }
          while (spanSum < numCols) {
            safeCells.push({
              colIndex: spanSum,
              colSpan: 1,
              rowSpan: 1,
              vMerge: null,
              borders: null,
              fill: null,
              blocks: [],
            });
            spanSum += 1;
          }

          const cellsXml = safeCells
            .map((cell) => {
              let spanWidthPt = 0;
              for (let k = 0; k < (cell.colSpan || 1); k += 1) {
                spanWidthPt += colWidths[cell.colIndex + k] || 80;
              }
              let tcPr = `<w:tcW w:w="${ptToTwips(spanWidthPt)}" w:type="dxa"/>`;
              if ((cell.colSpan || 1) > 1) {
                tcPr += `<w:gridSpan w:val="${cell.colSpan}"/>`;
              }
              if (cell.vMerge === 'restart') {
                tcPr += '<w:vMerge w:val="restart"/>';
              } else if (cell.vMerge === 'continue') {
                tcPr += '<w:vMerge/>';
              }
              if (block.hasBorders && cell.borders) {
                const edge = (name, b) =>
                  b
                    ? `<w:${name} w:val="single" w:sz="${b.sz}" w:space="0" w:color="${normalizeHexColor(b.color, '000000')}"/>`
                    : `<w:${name} w:val="none" w:sz="0" w:space="0" w:color="auto"/>`;
                tcPr +=
                  `<w:tcBorders>` +
                  edge('top', cell.borders.top) +
                  edge('left', cell.borders.left) +
                  edge('bottom', cell.borders.bottom) +
                  edge('right', cell.borders.right) +
                  `</w:tcBorders>`;
              }
              if (cell.fill) {
                tcPr += `<w:shd w:val="clear" w:color="auto" w:fill="${normalizeHexColor(cell.fill, 'F1F5F9')}"/>`;
              }
              if (block.isDecree30Block) {
                tcPr += '<w:vAlign w:val="top"/>';
              } else if (block.hasBorders) {
                tcPr += '<w:vAlign w:val="center"/>';
              }

              let innerBlocksXml = (cell.blocks || []).map(renderBlock).join('');
              if (!innerBlocksXml) {
                innerBlocksXml = '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>';
              }
              if (tableCommentId && !tableCommentAttached) {
                tableCommentAttached = true;
                innerBlocksXml = innerBlocksXml.replace(
                  /<\/w:p>$/,
                  `<w:commentRangeStart w:id="${tableCommentId}"/><w:commentRangeEnd w:id="${tableCommentId}"/><w:r><w:rPr><w:rStyle w:val="CommentReference"/></w:rPr><w:commentReference w:id="${tableCommentId}"/></w:r></w:p>`
                );
              }
              return `<w:tc><w:tcPr>${tcPr}</w:tcPr>${innerBlocksXml}</w:tc>`;
            })
            .join('');
          return `<w:tr>${cellsXml}</w:tr>`;
        })
        .join('');

      return `<w:tbl>${tblPr}<w:tblGrid>${gridColsXml}</w:tblGrid>${rowsXml}</w:tbl>`;
    }

    return '';
  };

  const hasHeader = Boolean(docModel.header && docModel.header.text);
  const hasFooter = Boolean(docModel.footer);

  const bodyChunks = [];
  const pages = docModel.pages || [];

  const buildSectPr = (page, includeHeaderFooterRefs, isLastSection) => {
    const orientAttr = page.orientation === 'landscape' ? ' w:orient="landscape"' : '';
    const m = page.margins || { top: 57, bottom: 57, left: 85, right: 43 };
    const maxDim = Math.max(page.widthPt || 595, page.heightPt || 842);
    const scale = maxDim > MAX_WORD_PAGE_PT ? MAX_WORD_PAGE_PT / maxDim : 1;

    let xml = '<w:sectPr>';
    if (includeHeaderFooterRefs) {
      if (hasHeader) xml += '<w:headerReference w:type="default" r:id="rIdHdr1"/>';
      if (hasFooter) xml += '<w:footerReference w:type="default" r:id="rIdFtr1"/>';
    }
    if (!isLastSection) {
      xml += '<w:type w:val="nextPage"/>';
    }
    xml += `<w:pgSz w:w="${ptToTwips(page.widthPt * scale)}" w:h="${ptToTwips(page.heightPt * scale)}"${orientAttr}/>`;
    xml += `<w:pgMar w:top="${ptToTwips(m.top * scale)}" w:right="${ptToTwips(m.right * scale)}" w:bottom="${ptToTwips(m.bottom * scale)}" w:left="${ptToTwips(m.left * scale)}" w:header="450" w:footer="450" w:gutter="0"/>`;
    xml += '</w:sectPr>';
    return xml;
  };

  for (let pi = 0; pi < pages.length; pi += 1) {
    const page = pages[pi];
    const pageXml = (page.blocks || []).map(renderBlock).join('');
    bodyChunks.push(pageXml);

    if (pi < pages.length - 1) {
      const nextPage = pages[pi + 1];
      const sameGeometry =
        Math.abs(page.widthPt - nextPage.widthPt) < 4 &&
        Math.abs(page.heightPt - nextPage.heightPt) < 4 &&
        page.orientation === nextPage.orientation;
      if (sameGeometry) {
        bodyChunks.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      } else {
        bodyChunks.push(
          `<w:p><w:pPr>${buildSectPr(page, pi === 0, false)}</w:pPr></w:p>`
        );
      }
    }
  }

  const lastPage = pages[pages.length - 1] || {
    widthPt: 595.28,
    heightPt: 841.89,
    orientation: 'portrait',
    margins: { top: 57, bottom: 57, left: 85, right: 43 },
  };
  const finalSectPr = buildSectPr(lastPage, true, true);

  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ` +
    `xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ` +
    `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ` +
    `xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
    `<w:body>${bodyChunks.join('')}${finalSectPr}</w:body></w:document>`;

  const docRels = [
    {
      id: 'rIdStyles',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
      target: 'styles.xml',
    },
    {
      id: 'rIdNumbering',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering',
      target: 'numbering.xml',
    },
    {
      id: 'rIdSettings',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings',
      target: 'settings.xml',
    },
    {
      id: 'rIdFontTable',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable',
      target: 'fontTable.xml',
    },
  ];
  if (hasHeader) {
    docRels.push({
      id: 'rIdHdr1',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header',
      target: 'header1.xml',
    });
  }
  if (hasFooter) {
    docRels.push({
      id: 'rIdFtr1',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer',
      target: 'footer1.xml',
    });
  }
  if (usedComments.length > 0) {
    docRels.push({
      id: 'rIdComments',
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments',
      target: 'comments.xml',
    });
  }
  for (const m of mediaFiles) {
    docRels.push({
      id: m.rId,
      type: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
      target: `media/${m.fileName}`,
    });
  }

  const documentRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    docRels
      .map(
        (r) =>
          `<Relationship Id="${r.id}" Type="${r.type}" Target="${r.target}"/>`
      )
      .join('') +
    `</Relationships>`;

  const contentOverrides = [
    { part: '/word/document.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml' },
    { part: '/word/styles.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml' },
    { part: '/word/numbering.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml' },
    { part: '/word/settings.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml' },
    { part: '/word/fontTable.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml' },
    { part: '/docProps/core.xml', type: 'application/vnd.openxmlformats-package.core-properties+xml' },
    { part: '/docProps/app.xml', type: 'application/vnd.openxmlformats-officedocument.extended-properties+xml' },
  ];
  if (hasHeader) {
    contentOverrides.push({
      part: '/word/header1.xml',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml',
    });
  }
  if (hasFooter) {
    contentOverrides.push({
      part: '/word/footer1.xml',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml',
    });
  }
  if (usedComments.length > 0) {
    contentOverrides.push({
      part: '/word/comments.xml',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml',
    });
  }

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Default Extension="png" ContentType="image/png"/>` +
    contentOverrides
      .map((o) => `<Override PartName="${o.part}" ContentType="${o.type}"/>`)
      .join('') +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
    `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>` +
    `</Relationships>`;

  const nowIso = new Date().toISOString();
  const coreXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ` +
    `xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ` +
    `xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    `<dc:title>Chuyển PDF sang Word</dc:title>` +
    `<dc:creator>PDF sang Word (Trình duyệt)</dc:creator>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>` +
    `</cp:coreProperties>`;

  const appXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">` +
    `<Application>PDF sang Word v2.0 OOXML</Application>` +
    `</Properties>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:docDefaults><w:rPrDefault><w:rPr>` +
    `<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>` +
    `<w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/>` +
    `</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>` +
    `<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="720"/></w:pPr></w:style>` +
    `<w:style w:type="paragraph" w:styleId="CommentText"><w:name w:val="annotation text"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>` +
    `<w:style w:type="character" w:styleId="CommentReference"><w:name w:val="annotation reference"/><w:rPr><w:sz w:val="16"/><w:szCs w:val="16"/></w:rPr></w:style>` +
    `</w:styles>`;

  const numberingXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:abstractNum w:abstractNumId="0">` +
    `<w:multiLevelType w:val="singleLevel"/>` +
    `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="-"/><w:lvlJc w:val="left"/>` +
    `<w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/></w:rPr></w:lvl>` +
    `</w:abstractNum>` +
    `<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>` +
    `</w:numbering>`;

  const settingsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:compat>${keepPdfLines ? '<w:doNotExpandShiftReturn/>' : ''}<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word/2013/wordml" w:val="15"/></w:compat>` +
    `</w:settings>`;

  const fontTableXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:font w:name="Times New Roman"><w:charset w:val="A3"/><w:family w:val="roman"/></w:font>` +
    `<w:font w:name="Arial"><w:charset w:val="A3"/><w:family w:val="swiss"/></w:font>` +
    `<w:font w:name="Calibri"><w:charset w:val="A3"/><w:family w:val="swiss"/></w:font>` +
    `<w:font w:name="Courier New"><w:charset w:val="A3"/><w:family w:val="modern"/></w:font>` +
    `</w:fonts>`;

  const enc = new TextEncoder();
  const files = {
    '[Content_Types].xml': enc.encode(contentTypesXml),
    '_rels/.rels': enc.encode(rootRelsXml),
    'docProps/core.xml': enc.encode(coreXml),
    'docProps/app.xml': enc.encode(appXml),
    'word/document.xml': enc.encode(documentXml),
    'word/_rels/document.xml.rels': enc.encode(documentRelsXml),
    'word/styles.xml': enc.encode(stylesXml),
    'word/numbering.xml': enc.encode(numberingXml),
    'word/settings.xml': enc.encode(settingsXml),
    'word/fontTable.xml': enc.encode(fontTableXml),
  };

  if (hasHeader) {
    const h = docModel.header;
    const sz = Math.max(16, Math.round((h.fontSize || 10) * 2));
    const hdrXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      `<w:p><w:pPr><w:jc w:val="${h.alignment || 'right'}"/></w:pPr>` +
      `<w:r><w:rPr>${h.italic ? '<w:i/>' : ''}<w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>` +
      `<w:t xml:space="preserve">${escapeXml(h.text)}</w:t></w:r></w:p></w:hdr>`;
    files['word/header1.xml'] = enc.encode(hdrXml);
  }

  if (hasFooter) {
    const f = docModel.footer;
    const sz = Math.max(16, Math.round((f.fontSize || 10) * 2));
    let ftrContent = '';
    if (f.isPageNumber) {
      const prefix = f.hasTrangWord ? 'Trang ' : '';
      ftrContent =
        (prefix
          ? `<w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${prefix}</w:t></w:r>`
          : '') +
        `<w:fldSimple w:instr=" PAGE "><w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>` +
        (f.includeTotalPages
          ? `<w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">/</w:t></w:r>` +
            `<w:fldSimple w:instr=" NUMPAGES "><w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`
          : '');
    } else {
      ftrContent = `<w:r><w:rPr><w:color w:val="475569"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(f.rawText)}</w:t></w:r>`;
    }
    const ftrXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      `<w:p><w:pPr><w:jc w:val="${f.alignment || 'center'}"/></w:pPr>${ftrContent}</w:p></w:ftr>`;
    files['word/footer1.xml'] = enc.encode(ftrXml);
  }

  if (usedComments.length > 0) {
    const commentsXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
      `<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
      usedComments
        .map(
          (c) =>
            `<w:comment w:id="${c.id}" w:author="Chuyển PDF sang Word" w:date="${nowIso}" w:initials="PDF">` +
            `<w:p><w:pPr><w:pStyle w:val="CommentText"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(c.text)}</w:t></w:r></w:p></w:comment>`
        )
        .join('') +
      `</w:comments>`;
    files['word/comments.xml'] = enc.encode(commentsXml);
  }

  for (const m of mediaFiles) {
    files[`word/media/${m.fileName}`] = m.bytes;
  }

  const zipped = fflate.zipSync(files, { level: 6 });
  return {
    bytes: zipped,
    blob: new Blob([zipped], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }),
  };
}
