function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function clusterValues(values, tolerance = 3.5) {
  if (!values.length) return [];
  const sorted = [...values].sort((a, b) => a - b);
  const clusters = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i += 1) {
    const last = clusters[clusters.length - 1];
    if (sorted[i] - last[last.length - 1] <= tolerance) {
      last.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }
  return clusters.map((c) => c.reduce((s, n) => s + n, 0) / c.length);
}

function mergeRanges(ranges) {
  if (!ranges.length) return 0;
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [curS, curE] = sorted[0];
  for (let i = 1; i < sorted.length; i += 1) {
    const [s, e] = sorted[i];
    if (s <= curE + 1.5) {
      curE = Math.max(curE, e);
    } else {
      total += Math.max(0, curE - curS);
      curS = s;
      curE = e;
    }
  }
  total += Math.max(0, curE - curS);
  return total;
}

function hasHorizontalCoverage(hSegs, y, x1, x2, tol = 3.5, minRatio = 0.42) {
  const span = x2 - x1;
  if (span <= 1) return false;
  const matched = [];
  for (const seg of hSegs) {
    if (Math.abs(seg.y - y) <= tol) {
      const ox1 = Math.max(x1, seg.x1);
      const ox2 = Math.min(x2, seg.x2);
      if (ox2 > ox1) matched.push([ox1, ox2]);
    }
  }
  return mergeRanges(matched) / span >= minRatio;
}

function hasVerticalCoverage(vSegs, x, y1, y2, tol = 3.5, minRatio = 0.42) {
  const span = y2 - y1;
  if (span <= 1) return false;
  const matched = [];
  for (const seg of vSegs) {
    if (Math.abs(seg.x - x) <= tol) {
      const oy1 = Math.max(y1, seg.y1);
      const oy2 = Math.min(y2, seg.y2);
      if (oy2 > oy1) matched.push([oy1, oy2]);
    }
  }
  return mergeRanges(matched) / span >= minRatio;
}

function colorLuminance(hex) {
  const clean = (hex || '#000000').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return 0;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function getBorderStyleForEdge(segs, isHoriz, pos, s1, s2, tol = 3.5) {
  let best = null;
  let bestScore = -Infinity;
  for (const seg of segs) {
    const segPos = isHoriz ? seg.y : seg.x;
    const segA = isHoriz ? seg.x1 : seg.y1;
    const segB = isHoriz ? seg.x2 : seg.y2;
    if (Math.abs(segPos - pos) <= tol && Math.min(s2, segB) - Math.max(s1, segA) > 2) {
      const lum = colorLuminance(seg.color);
      const contrastBonus = lum < 200 ? 10 : 0;
      const score = contrastBonus + (seg.thickness || 0.75);
      if (score > bestScore) {
        bestScore = score;
        best = seg;
      }
    }
  }
  if (!best) return null;
  return {
    sz: Math.max(4, Math.min(24, Math.round((best.thickness || 0.75) * 8))),
    color: (best.color || '#000000').replace('#', ''),
  };
}

function groupItemsIntoLines(items) {
  if (!items.length) return [];
  const sorted = [...items].sort((a, b) => a.baselineY - b.baselineY || a.x - b.x);
  const lines = [];

  for (const item of sorted) {
    const tol = Math.max(3.5, item.fontSize * 0.45);
    let targetLine = null;
    for (let i = lines.length - 1; i >= Math.max(0, lines.length - 4); i -= 1) {
      if (Math.abs(lines[i].baselineY - item.baselineY) <= tol) {
        targetLine = lines[i];
        break;
      }
    }
    if (!targetLine) {
      lines.push({
        baselineY: item.baselineY,
        y: item.y,
        bottomY: item.y + item.h,
        items: [item],
      });
    } else {
      targetLine.items.push(item);
      targetLine.y = Math.min(targetLine.y, item.y);
      targetLine.bottomY = Math.max(targetLine.bottomY, item.y + item.h);
    }
  }

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    line.x = line.items[0].x;
    line.rightX = Math.max(...line.items.map((it) => it.x + it.w));
    line.width = line.rightX - line.x;
    line.fontSize =
      line.items.reduce((s, it) => s + it.fontSize, 0) / line.items.length;
    line.text = buildLinePlainText(line.items);
  }

  lines.sort((a, b) => a.baselineY - b.baselineY);
  return lines;
}

function buildLinePlainText(items) {
  if (!items.length) return '';
  let out = items[0].text;
  for (let i = 1; i < items.length; i += 1) {
    const prev = items[i - 1];
    const cur = items[i];
    const gap = cur.x - (prev.x + prev.w);
    const spaceThreshold = Math.min(prev.fontSize, cur.fontSize) * 0.16;
    if (gap > spaceThreshold && !out.endsWith(' ') && !cur.text.startsWith(' ')) {
      out += ' ';
    }
    out += cur.text;
  }
  return out.trim();
}

function itemsToRuns(items, addWarningRef) {
  if (!items.length) return [];
  const runs = [];

  for (let i = 0; i < items.length; i += 1) {
    const cur = items[i];
    let prefix = '';
    if (i > 0) {
      const prev = items[i - 1];
      const sameLine = Math.abs(prev.baselineY - cur.baselineY) <= Math.max(3.5, cur.fontSize * 0.45);
      if (sameLine) {
        const gap = cur.x - (prev.x + prev.w);
        const minFs = Math.min(prev.fontSize, cur.fontSize);
        if (gap > minFs * 0.16 && !prev.text.endsWith(' ') && !cur.text.startsWith(' ')) {
          prefix = ' ';
        }
      } else if (!prev.text.endsWith(' ') && !cur.text.startsWith(' ')) {
        prefix = ' ';
      }
    }

    const warningId =
      cur.encodingIssue || cur.rotatedIssue || (cur.isOcr && cur.ocrConfidence < 82)
        ? addWarningRef(cur)
        : null;

    const run = {
      text: `${prefix}${cur.text}`,
      fontFamily: cur.fontFamily,
      fontSize: cur.fontSize,
      bold: cur.bold,
      italic: cur.italic,
      underline: cur.underline,
      color: (cur.color || '#000000').replace('#', ''),
      highlightIssue: Boolean(
        cur.encodingIssue || cur.rotatedIssue || cur.isOcr
      ),
      warningId,
    };

    const last = runs[runs.length - 1];
    if (
      last &&
      last.fontFamily === run.fontFamily &&
      Math.abs(last.fontSize - run.fontSize) < 0.4 &&
      last.bold === run.bold &&
      last.italic === run.italic &&
      last.underline === run.underline &&
      last.color === run.color &&
      last.highlightIssue === run.highlightIssue &&
      last.warningId === run.warningId
    ) {
      last.text += run.text;
    } else {
      runs.push(run);
    }
  }
  return runs;
}

function inferLineAlignment(line, boxLeft, boxRight) {
  const boxWidth = Math.max(40, boxRight - boxLeft);
  const leftGap = line.x - boxLeft;
  const rightGap = boxRight - line.rightX;
  const centerDiff = Math.abs(line.x + line.width / 2 - (boxLeft + boxWidth / 2));

  if (line.width < boxWidth * 0.84) {
    if (centerDiff <= Math.max(10, boxWidth * 0.045) && leftGap > 12 && rightGap > 12) {
      return 'center';
    }
    if (rightGap <= 18 && leftGap > boxWidth * 0.25) {
      return 'right';
    }
  }
  return 'left';
}

function detectListStarter(text) {
  const trimmed = text.trimStart();
  const bulletMatch = trimmed.match(/^([•▪●○■□\-–+])\s+(.+)$/);
  if (bulletMatch) {
    return { kind: 'bullet', marker: bulletMatch[1], restIndex: trimmed.indexOf(bulletMatch[2]) };
  }
  const numMatch = trimmed.match(/^(\d{1,2}[.)]|[a-zđ][.)]|[IVX]{1,4}\.)\s+(.+)$/);
  if (numMatch) {
    return { kind: 'number', marker: numMatch[1], restIndex: trimmed.indexOf(numMatch[2]) };
  }
  return null;
}

function buildParagraphsFromLines(
  lines,
  boxLeft,
  boxRight,
  addWarningRef,
  options = {}
) {
  if (!lines.length) return [];
  const { forceCenter = false, defaultSpaceAfterPt = 4 } = options;
  const boxWidth = Math.max(40, boxRight - boxLeft);

  // Estimate baseline-to-baseline line pitch
  const pitches = [];
  for (let i = 1; i < lines.length; i += 1) {
    const dy = lines[i].baselineY - lines[i - 1].baselineY;
    if (dy > 5 && dy < lines[i].fontSize * 2.2) pitches.push(dy);
  }
  pitches.sort((a, b) => a - b);
  const medianPitch = pitches.length
    ? pitches[Math.floor(pitches.length / 2)]
    : lines[0].fontSize * 1.25;

  const groups = [[lines[0]]];
  for (let i = 1; i < lines.length; i += 1) {
    const prev = lines[i - 1];
    const cur = lines[i];
    const dy = cur.baselineY - prev.baselineY;
    const prevAlign = forceCenter ? 'center' : inferLineAlignment(prev, boxLeft, boxRight);
    const curAlign = forceCenter ? 'center' : inferLineAlignment(cur, boxLeft, boxRight);
    const curList = detectListStarter(cur.text);
    const indentJump = cur.x - prev.x;
    const prevLooksShort = prev.rightX < boxRight - Math.max(36, prev.fontSize * 3.5);
    const prevEndsSentence = /[.!?:;)]$/.test(prev.text);

    const shouldBreak =
      dy > medianPitch * 1.45 ||
      curAlign !== prevAlign ||
      Boolean(curList) ||
      indentJump > 10 ||
      Math.abs(cur.fontSize - prev.fontSize) >= 1.5 ||
      (prevLooksShort && (prevEndsSentence || prevAlign !== 'left' || cur.x > boxLeft + 14));

    if (shouldBreak) {
      groups.push([cur]);
    } else {
      groups[groups.length - 1].push(cur);
    }
  }

  const paragraphs = [];
  for (let gi = 0; gi < groups.length; gi += 1) {
    const gLines = groups[gi];
    const firstLine = gLines[0];
    const alignDetected = forceCenter
      ? 'center'
      : inferLineAlignment(firstLine, boxLeft, boxRight);

    // Detect justified body paragraph when multi-line left-aligned reaches near right edge
    let alignment = alignDetected;
    if (
      !forceCenter &&
      gLines.length >= 2 &&
      alignment === 'left' &&
      gLines.slice(0, -1).every((ln) => boxRight - ln.rightX <= 22)
    ) {
      alignment = 'both';
    }

    const listInfo = detectListStarter(firstLine.text);
    let leftIndentPt = 0;
    let firstLineIndentPt = 0;
    let hangingPt = 0;

    if (alignment === 'left' || alignment === 'both') {
      const bodyLeft =
        gLines.length >= 2
          ? Math.min(...gLines.slice(1).map((l) => l.x))
          : firstLine.x;
      leftIndentPt = Math.max(0, bodyLeft - boxLeft);
      if (gLines.length >= 2) {
        firstLineIndentPt = Math.max(0, firstLine.x - bodyLeft);
      } else if (firstLine.x - boxLeft >= 14 && !listInfo) {
        firstLineIndentPt = firstLine.x - boxLeft;
        leftIndentPt = 0;
      }
      if (listInfo) {
        leftIndentPt = Math.max(18, firstLine.x - boxLeft + 16);
        hangingPt = 16;
        firstLineIndentPt = 0;
      }
    }

    let lineSpacingMultiple = 1.15;
    if (gLines.length >= 2) {
      const avgDy =
        (gLines[gLines.length - 1].baselineY - gLines[0].baselineY) /
        (gLines.length - 1);
      lineSpacingMultiple = clamp(avgDy / Math.max(8, firstLine.fontSize * 1.15), 1.0, 2.0);
    }

    let spaceBeforePt = 0;
    if (gi > 0) {
      const prevGroup = groups[gi - 1];
      const gap = firstLine.y - prevGroup[prevGroup.length - 1].bottomY;
      spaceBeforePt = clamp(Math.round(gap * 0.45), 0, 24);
    }

    // Flatten lines into runs; strip bullet marker only if mapped to native OOXML bullet list
    const mergedItems = [];
    for (let li = 0; li < gLines.length; li += 1) {
      const line = gLines[li];
      let lineItems = line.items;
      if (li === 0 && listInfo && listInfo.kind === 'bullet') {
        const cloned = lineItems.map((it) => ({ ...it }));
        if (cloned.length > 0) {
          cloned[0].text = cloned[0].text.replace(/^\s*[•▪●○■□\-–+]\s*/, '');
          if (!cloned[0].text && cloned.length > 1) cloned.shift();
        }
        lineItems = cloned;
      }
      if (li > 0 && lineItems.length > 0) {
        const firstCopy = { ...lineItems[0], text: ` ${lineItems[0].text.trimStart()}` };
        mergedItems.push(firstCopy, ...lineItems.slice(1));
      } else {
        mergedItems.push(...lineItems);
      }
    }

    const runs = itemsToRuns(mergedItems, addWarningRef);
    const hasHighlight = runs.some((r) => r.highlightIssue);
    const warningId = runs.find((r) => r.warningId)?.warningId || null;

    paragraphs.push({
      type: 'paragraph',
      y: firstLine.y,
      bottomY: gLines[gLines.length - 1].bottomY,
      alignment,
      leftIndentPt: Number(leftIndentPt.toFixed(1)),
      firstLineIndentPt: Number(firstLineIndentPt.toFixed(1)),
      hangingPt,
      lineSpacingMultiple: Number(lineSpacingMultiple.toFixed(2)),
      spaceBeforePt,
      spaceAfterPt: defaultSpaceAfterPt,
      listKind: listInfo && listInfo.kind === 'bullet' ? 'bullet' : null,
      runs,
      warningId: hasHighlight ? warningId : null,
    });
  }

  return paragraphs;
}

function detectVectorTables(page, consumedTextSet, consumedImageSet, consumedHSegs, addWarning) {
  const { hSegments, vSegments, filledRects, textItems, images } = page;
  if (hSegments.length < 2 || vSegments.length < 2) return [];

  // Build adjacency graph between H-segments and V-segments that touch/intersect
  const tol = 4.0;
  const hAdj = hSegments.map(() => []);
  const vAdj = vSegments.map(() => []);

  for (let hi = 0; hi < hSegments.length; hi += 1) {
    const h = hSegments[hi];
    for (let vi = 0; vi < vSegments.length; vi += 1) {
      const v = vSegments[vi];
      if (
        v.x >= h.x1 - tol &&
        v.x <= h.x2 + tol &&
        h.y >= v.y1 - tol &&
        h.y <= v.y2 + tol
      ) {
        hAdj[hi].push(vi);
        vAdj[vi].push(hi);
      }
    }
  }

  const visitedH = new Set();
  const visitedV = new Set();
  const tables = [];

  for (let hi = 0; hi < hSegments.length; hi += 1) {
    if (visitedH.has(hi) || hAdj[hi].length === 0) continue;
    const compH = [];
    const compV = [];
    const q = [['h', hi]];
    visitedH.add(hi);

    while (q.length > 0) {
      const [kind, idx] = q.shift();
      if (kind === 'h') {
        compH.push(idx);
        for (const vi of hAdj[idx]) {
          if (!visitedV.has(vi)) {
            visitedV.add(vi);
            q.push(['v', vi]);
          }
        }
      } else {
        compV.push(idx);
        for (const nhi of vAdj[idx]) {
          if (!visitedH.has(nhi)) {
            visitedH.add(nhi);
            q.push(['h', nhi]);
          }
        }
      }
    }

    if (compH.length < 2 || compV.length < 2) continue;

    const subH = compH.map((idx) => hSegments[idx]);
    const subV = compV.map((idx) => vSegments[idx]);

    const colXs = clusterValues(subV.map((s) => s.x), 3.5);
    const rowYs = clusterValues(subH.map((s) => s.y), 3.5);
    if (colXs.length < 2 || rowYs.length < 2) continue;

    const tblX1 = colXs[0];
    const tblX2 = colXs[colXs.length - 1];
    const tblY1 = rowYs[0];
    const tblY2 = rowYs[rowYs.length - 1];
    if (tblX2 - tblX1 < 30 || tblY2 - tblY1 < 14) continue;

    compH.forEach((idx) => consumedHSegs.add(idx));

    const numRows = rowYs.length - 1;
    const numCols = colXs.length - 1;
    const visitedGrid = Array.from({ length: numRows }, () =>
      Array(numCols).fill(false)
    );

    const colWidthsPt = [];
    for (let c = 0; c < numCols; c += 1) {
      colWidthsPt.push(Number((colXs[c + 1] - colXs[c]).toFixed(1)));
    }

    const rows = Array.from({ length: numRows }, () => []);
    let irregularWarningNeeded = false;

    for (let r = 0; r < numRows; r += 1) {
      for (let c = 0; c < numCols; c += 1) {
        if (visitedGrid[r][c]) continue;

        let colSpan = 1;
        while (
          c + colSpan < numCols &&
          !hasVerticalCoverage(subV, colXs[c + colSpan], rowYs[r], rowYs[r + 1])
        ) {
          colSpan += 1;
        }

        let rowSpan = 1;
        while (
          r + rowSpan < numRows &&
          !hasHorizontalCoverage(
            subH,
            rowYs[r + rowSpan],
            colXs[c],
            colXs[c + colSpan]
          )
        ) {
          // Ensure no conflicting vertical split inside the candidate downward extension
          let conflict = false;
          for (let cc = c + 1; cc < c + colSpan; cc += 1) {
            if (hasVerticalCoverage(subV, colXs[cc], rowYs[r + rowSpan], rowYs[r + rowSpan + 1])) {
              conflict = true;
              break;
            }
          }
          if (conflict) break;
          rowSpan += 1;
        }

        for (let rr = r; rr < r + rowSpan; rr += 1) {
          for (let cc = c; cc < c + colSpan; cc += 1) {
            if (visitedGrid[rr][cc]) irregularWarningNeeded = true;
            visitedGrid[rr][cc] = true;
          }
        }

        const cx1 = colXs[c];
        const cx2 = colXs[c + colSpan];
        const cy1 = rowYs[r];
        const cy2 = rowYs[r + rowSpan];

        const cellTextItems = [];
        textItems.forEach((it, tidx) => {
          if (consumedTextSet.has(tidx)) return;
          const mx = it.x + Math.min(it.w / 2, 10);
          const my = it.y + it.h / 2;
          if (mx >= cx1 - 3 && mx <= cx2 + 3 && my >= cy1 - 3 && my <= cy2 + 3) {
            consumedTextSet.add(tidx);
            cellTextItems.push(it);
          }
        });

        const cellImages = [];
        images.forEach((im, iidx) => {
          if (consumedImageSet.has(iidx)) return;
          const mx = im.x + im.w / 2;
          const my = im.y + im.h / 2;
          if (mx >= cx1 - 4 && mx <= cx2 + 4 && my >= cy1 - 4 && my <= cy2 + 4) {
            consumedImageSet.add(iidx);
            cellImages.push(im);
          }
        });

        const fillRect = filledRects.find(
          (fr) =>
            cx1 + (cx2 - cx1) / 2 >= fr.x &&
            cx1 + (cx2 - cx1) / 2 <= fr.x + fr.w &&
            cy1 + (cy2 - cy1) / 2 >= fr.y &&
            cy1 + (cy2 - cy1) / 2 <= fr.y + fr.h
        );

        const cellLines = groupItemsIntoLines(cellTextItems);
        const cellBlocks = buildParagraphsFromLines(
          cellLines,
          cx1 + 3,
          cx2 - 3,
          () => null,
          { defaultSpaceAfterPt: 2 }
        );
        for (const im of cellImages) {
          cellBlocks.push({
            type: 'image',
            y: im.y,
            image: im,
            alignment: 'center',
          });
        }
        cellBlocks.sort((a, b) => a.y - b.y);

        const borders = {
          top: getBorderStyleForEdge(subH, true, cy1, cx1, cx2),
          bottom: getBorderStyleForEdge(subH, true, cy2, cx1, cx2),
          left: getBorderStyleForEdge(subV, false, cx1, cy1, cy2),
          right: getBorderStyleForEdge(subV, false, cx2, cy1, cy2),
        };

        // Emit cell (with vMerge restart) and continuation cells on spanned rows
        rows[r].push({
          colIndex: c,
          colSpan,
          rowSpan,
          vMerge: rowSpan > 1 ? 'restart' : null,
          borders,
          fill: fillRect ? fillRect.color.replace('#', '') : null,
          blocks: cellBlocks,
        });

        for (let rr = r + 1; rr < r + rowSpan; rr += 1) {
          rows[rr].push({
            colIndex: c,
            colSpan,
            rowSpan: 1,
            vMerge: 'continue',
            borders: {
              top: null,
              bottom: rr === r + rowSpan - 1 ? borders.bottom : null,
              left: borders.left,
              right: borders.right,
            },
            fill: fillRect ? fillRect.color.replace('#', '') : null,
            blocks: [],
          });
        }
      }
    }

    for (const row of rows) {
      row.sort((a, b) => a.colIndex - b.colIndex);
    }

    let warningId = null;
    if (irregularWarningNeeded) {
      warningId = addWarning({
        pageNumber: page.pageNumber,
        severity: 'warn',
        kind: 'complex-table',
        title: 'Bảng có cấu trúc ô gộp/đường kẻ phức tạp',
        detail:
          'Một số đường chia ô không khép kín hoàn toàn nên đã được suy luận thành ô gộp; cần kiểm tra lại ranh giới ô trong Word.',
        bbox: { x: tblX1, y: tblY1, w: tblX2 - tblX1, h: tblY2 - tblY1 },
      });
    }

    tables.push({
      type: 'table',
      y: tblY1,
      bottomY: tblY2,
      x: tblX1,
      widthPt: tblX2 - tblX1,
      colWidthsPt,
      hasBorders: true,
      rows,
      warningId,
    });
  }

  return tables;
}

function createTwoColumnCellBlocks(
  textItems,
  images,
  rules,
  colLeft,
  colRight,
  addWarningRef,
  forceCenterText = false
) {
  const lines = groupItemsIntoLines(textItems);
  const paragraphs = buildParagraphsFromLines(
    lines,
    colLeft,
    colRight,
    addWarningRef,
    { forceCenter: forceCenterText, defaultSpaceAfterPt: 2 }
  );

  const combined = [...paragraphs];

  for (const r of rules) {
    combined.push({
      type: 'short-rule',
      y: r.y,
      x1: r.x1,
      x2: r.x2,
      colLeft,
      colRight,
      thickness: r.thickness || 0.75,
      color: (r.color || '#000000').replace('#', ''),
      alignment: forceCenterText ? 'center' : 'left',
    });
  }

  for (const im of images) {
    combined.push({
      type: 'image',
      y: im.y,
      image: im,
      alignment: 'center',
      warningId: im.warningId || null,
    });
  }

  combined.sort((a, b) => a.y - b.y);
  return combined;
}

function detectDecree30Blocks(
  page,
  remainingTextIndices,
  remainingImageIndices,
  standaloneRules,
  margins,
  addWarningRef
) {
  const { textItems, images, widthPt, heightPt, pageNumber } = page;
  const blocks = [];
  const usedText = new Set();
  const usedImages = new Set();
  const usedRules = new Set();

  const midX = margins.left + (widthPt - margins.left - margins.right) * 0.45;
  const contentWidth = widthPt - margins.left - margins.right;

  // 1. Header Two-Column Block on Page 1 (Cơ quan ban hành | Quốc hiệu, Số | Ngày tháng)
  if (pageNumber === 1) {
    const topZoneLimit = heightPt * 0.36;
    const topIndices = remainingTextIndices.filter(
      (idx) => textItems[idx].y < topZoneLimit
    );
    const topLines = groupItemsIntoLines(topIndices.map((idx) => textItems[idx]));

    // Find split-column band where lines stay strictly in left/right clusters
    const leftTopItems = [];
    const rightTopItems = [];
    let bandTop = Infinity;
    let bandBottom = -Infinity;
    const pageMidX = margins.left + contentWidth / 2;

    for (const ln of topLines) {
      // Split line into horizontal clusters separated by gaps >= 18pt
      const clusters = [];
      let curCluster = [ln.items[0]];
      for (let ci = 1; ci < ln.items.length; ci += 1) {
        const prev = ln.items[ci - 1];
        const cur = ln.items[ci];
        if (cur.x - (prev.x + prev.w) >= 18) {
          clusters.push(curCluster);
          curCluster = [cur];
        } else {
          curCluster.push(cur);
        }
      }
      clusters.push(curCluster);

      if (clusters.length >= 2) {
        const cLeftX = clusters[0][0].x;
        const cRightX = clusters[clusters.length - 1][0].x;
        if (cLeftX < pageMidX && cRightX >= midX - 20) {
          const splitThreshold = (clusters[0][clusters[0].length - 1].x + clusters[0][clusters[0].length - 1].w + clusters[1][0].x) / 2;
          for (const it of ln.items) {
            if (it.x + it.w / 2 < splitThreshold) {
              leftTopItems.push(it);
            } else {
              rightTopItems.push(it);
            }
          }
          bandTop = Math.min(bandTop, ln.y);
          bandBottom = Math.max(bandBottom, ln.bottomY);
          continue;
        }
      }

      // Single-cluster line: stop if it's a centered document title below the header block
      const lineMid = (ln.x + ln.rightX) / 2;
      const isCenteredHeading =
        leftTopItems.length > 0 &&
        rightTopItems.length > 0 &&
        (ln.y - bandBottom > 18 || Math.abs(lineMid - pageMidX) < 35) &&
        ln.x < midX &&
        ln.rightX > midX - 20;
      if (isCenteredHeading || (ln.x < midX - 25 && ln.rightX > midX + 35 && clusters.length === 1)) {
        break;
      }

      if (lineMid < midX + 10) {
        leftTopItems.push(...ln.items);
      } else {
        rightTopItems.push(...ln.items);
      }
      bandTop = Math.min(bandTop, ln.y);
      bandBottom = Math.max(bandBottom, ln.bottomY);
    }

    const hasQuocHieu = rightTopItems.some((it) =>
      /CỘNG\s*HÒA|ĐỘC\s*LẬP|Độc\s*lập/i.test(it.text)
    );
    if (
      leftTopItems.length > 0 &&
      rightTopItems.length > 0 &&
      (hasQuocHieu || bandBottom - bandTop <= 130)
    ) {
      // Split into upper row (Cơ quan | Quốc hiệu) and lower row (Số hiệu | Ngày tháng) if "Số:" exists
      const soItem = leftTopItems.find((it) => /^Số\s*:/i.test(it.text.trim()));
      const splitY = soItem ? soItem.y - 6 : bandBottom + 10;

      const row1Left = leftTopItems.filter((it) => it.y < splitY);
      const row1Right = rightTopItems.filter((it) => it.y < splitY);
      const row2Left = leftTopItems.filter((it) => it.y >= splitY);
      const row2Right = rightTopItems.filter((it) => it.y >= splitY);

      const headerRules = [];
      standaloneRules.forEach((r, ridx) => {
        if (r.y >= bandTop - 4 && r.y <= bandBottom + 14) {
          usedRules.add(ridx);
          headerRules.push(r);
        }
      });

      const leftColW = Number((contentWidth * 0.39).toFixed(1));
      const rightColW = Number((contentWidth - leftColW).toFixed(1));

      const leftCellRules = headerRules.filter(
        (r) => (r.x1 + r.x2) / 2 < midX && r.y < splitY
      );
      const rightCellRules = headerRules.filter(
        (r) => (r.x1 + r.x2) / 2 >= midX && r.y < splitY
      );

      const tableRows = [
        [
          {
            colIndex: 0,
            colSpan: 1,
            rowSpan: 1,
            vMerge: null,
            borders: null,
            fill: null,
            blocks: createTwoColumnCellBlocks(
              row1Left,
              [],
              leftCellRules,
              margins.left,
              margins.left + leftColW,
              addWarningRef,
              true
            ),
          },
          {
            colIndex: 1,
            colSpan: 1,
            rowSpan: 1,
            vMerge: null,
            borders: null,
            fill: null,
            blocks: createTwoColumnCellBlocks(
              row1Right,
              [],
              rightCellRules,
              margins.left + leftColW,
              margins.left + contentWidth,
              addWarningRef,
              true
            ),
          },
        ],
      ];

      if (row2Left.length > 0 || row2Right.length > 0) {
        tableRows.push([
          {
            colIndex: 0,
            colSpan: 1,
            rowSpan: 1,
            vMerge: null,
            borders: null,
            fill: null,
            blocks: createTwoColumnCellBlocks(
              row2Left,
              [],
              [],
              margins.left,
              margins.left + leftColW,
              addWarningRef,
              true
            ),
          },
          {
            colIndex: 1,
            colSpan: 1,
            rowSpan: 1,
            vMerge: null,
            borders: null,
            fill: null,
            blocks: createTwoColumnCellBlocks(
              row2Right,
              [],
              [],
              margins.left + leftColW,
              margins.left + contentWidth,
              addWarningRef,
              true
            ),
          },
        ]);
      }

      const selectedSet = new Set([...leftTopItems, ...rightTopItems]);
      remainingTextIndices.forEach((idx) => {
        if (selectedSet.has(textItems[idx])) usedText.add(idx);
      });

      blocks.push({
        type: 'table',
        y: bandTop,
        bottomY: bandBottom,
        x: margins.left,
        widthPt: contentWidth,
        colWidthsPt: [leftColW, rightColW],
        hasBorders: false,
        isDecree30Block: true,
        rows: tableRows,
        warningId: null,
      });
    }
  }

  // 2. Footer Two-Column Nơi nhận & Chữ ký Block
  const availIndices = remainingTextIndices.filter((idx) => !usedText.has(idx));
  const availLines = groupItemsIntoLines(availIndices.map((idx) => textItems[idx]));
  let sigStartY = null;

  for (const ln of availLines) {
    if (ln.y < heightPt * 0.35) continue;
    const hasNoiNhan = ln.items.some(
      (it) => it.x < midX && /Nơi nhận/i.test(it.text)
    );
    const hasSigningTitle = ln.items.some(
      (it) =>
        it.x >= midX - 25 &&
        /\b(TM\.|KT\.|TL\.|TUQ\.|CHỦ TỊCH|PHÓ CHỦ TỊCH|GIÁM ĐỐC|THỦ TRƯỞNG|HIỆU TRƯỞNG|BÍ THƯ)\b/.test(
          it.text
        )
    );
    if (hasNoiNhan || hasSigningTitle) {
      sigStartY = ln.y - 4;
      break;
    }
  }

  if (sigStartY !== null) {
    const leftSigItems = [];
    const rightSigItems = [];
    let maxSigY = sigStartY;

    for (const idx of availIndices) {
      const it = textItems[idx];
      if (it.y < sigStartY) continue;
      if (it.x + it.w / 2 < midX - 8) {
        leftSigItems.push(it);
      } else {
        rightSigItems.push(it);
      }
      maxSigY = Math.max(maxSigY, it.y + it.h);
      usedText.add(idx);
    }

    const sigImages = [];
    for (const iidx of remainingImageIndices) {
      const im = images[iidx];
      if (im.y + im.h >= sigStartY - 8 && im.y <= maxSigY + 40 && im.x + im.w / 2 >= midX - 30) {
        usedImages.add(iidx);
        sigImages.push(im);
      }
    }

    if (leftSigItems.length > 0 || rightSigItems.length > 0) {
      const leftColW = Number((contentWidth * 0.45).toFixed(1));
      const rightColW = Number((contentWidth - leftColW).toFixed(1));

      blocks.push({
        type: 'table',
        y: sigStartY,
        bottomY: maxSigY,
        x: margins.left,
        widthPt: contentWidth,
        colWidthsPt: [leftColW, rightColW],
        hasBorders: false,
        isDecree30Block: true,
        rows: [
          [
            {
              colIndex: 0,
              colSpan: 1,
              rowSpan: 1,
              vMerge: null,
              borders: null,
              fill: null,
              blocks: createTwoColumnCellBlocks(
                leftSigItems,
                [],
                [],
                margins.left,
                margins.left + leftColW,
                addWarningRef,
                false
              ),
            },
            {
              colIndex: 1,
              colSpan: 1,
              rowSpan: 1,
              vMerge: null,
              borders: null,
              fill: null,
              blocks: createTwoColumnCellBlocks(
                rightSigItems,
                sigImages,
                [],
                margins.left + leftColW,
                margins.left + contentWidth,
                addWarningRef,
                true
              ),
            },
          ],
        ],
        warningId: null,
      });
    }
  }

  return { blocks, usedText, usedImages, usedRules };
}

function detectBorderlessColumnTables(lines, margins, addWarning, addWarningRef) {
  // Detect >=3 consecutive lines with >=2 horizontally separated columns aligned vertically
  const splitRows = lines.map((ln) => {
    const chunks = [];
    let cur = [ln.items[0]];
    for (let i = 1; i < ln.items.length; i += 1) {
      const prev = ln.items[i - 1];
      const item = ln.items[i];
      const gap = item.x - (prev.x + prev.w);
      if (gap >= 22) {
        chunks.push(cur);
        cur = [item];
      } else {
        cur.push(item);
      }
    }
    chunks.push(cur);
    return { line: ln, chunks };
  });

  const blocks = [];
  const usedLineSet = new Set();

  let i = 0;
  while (i < splitRows.length) {
    if (splitRows[i].chunks.length < 2) {
      i += 1;
      continue;
    }
    let j = i + 1;
    const baseStarts = splitRows[i].chunks.map((c) => c[0].x);
    while (
      j < splitRows.length &&
      splitRows[j].chunks.length === splitRows[i].chunks.length &&
      splitRows[j].chunks.every(
        (c, ci) => Math.abs(c[0].x - baseStarts[ci]) <= 14
      )
    ) {
      j += 1;
    }

    if (j - i >= 3) {
      const group = splitRows.slice(i, j);
      const numCols = baseStarts.length;
      const contentWidth = margins.contentWidth;
      const colStarts = [];
      for (let c = 0; c < numCols; c += 1) {
        colStarts.push(
          Math.min(...group.map((g) => g.chunks[c][0].x))
        );
      }
      const colWidthsPt = [];
      for (let c = 0; c < numCols; c += 1) {
        const nextX =
          c < numCols - 1 ? colStarts[c + 1] : margins.left + contentWidth;
        colWidthsPt.push(
          Number(Math.max(40, nextX - (c === 0 ? margins.left : colStarts[c])).toFixed(1))
        );
      }
      const sumW = colWidthsPt.reduce((s, w) => s + w, 0);
      if (sumW > 0) {
        const scale = contentWidth / sumW;
        for (let c = 0; c < numCols; c += 1) {
          colWidthsPt[c] = Number((colWidthsPt[c] * scale).toFixed(1));
        }
      }

      const tblY1 = group[0].line.y;
      const tblY2 = group[group.length - 1].line.bottomY;
      const warningId = addWarning({
        pageNumber: margins.pageNumber,
        severity: 'info',
        kind: 'inferred-table',
        title: 'Bảng không đường viền được suy luận từ cột chữ',
        detail:
          'PDF gốc không có đường kẻ khung bảng; công cụ đã suy luận thành bảng không viền dựa trên các cột chữ thẳng hàng. Hãy kiểm tra lại độ rộng cột.',
        bbox: { x: margins.left, y: tblY1, w: contentWidth, h: tblY2 - tblY1 },
      });

      const rows = group.map((g) =>
        g.chunks.map((chunkItems, ci) => ({
          colIndex: ci,
          colSpan: 1,
          rowSpan: 1,
          vMerge: null,
          borders: null,
          fill: null,
          blocks: [
            {
              type: 'paragraph',
              y: g.line.y,
              alignment: 'left',
              leftIndentPt: 0,
              firstLineIndentPt: 0,
              hangingPt: 0,
              lineSpacingMultiple: 1.15,
              spaceBeforePt: 0,
              spaceAfterPt: 2,
              listKind: null,
              runs: itemsToRuns(chunkItems, addWarningRef),
              warningId: null,
            },
          ],
        }))
      );

      for (let k = i; k < j; k += 1) usedLineSet.add(k);
      blocks.push({
        type: 'table',
        y: tblY1,
        bottomY: tblY2,
        x: margins.left,
        widthPt: contentWidth,
        colWidthsPt,
        hasBorders: false,
        rows,
        warningId,
      });
      i = j;
    } else {
      i += 1;
    }
  }

  return { tableBlocks: blocks, usedLineSet, splitRows };
}

export function reconstructDocument(analyzed) {
  const warnings = [];
  let nextWarningId = 1;

  const addWarning = (w) => {
    const id = nextWarningId++;
    warnings.push({ id, ...w });
    return id;
  };

  // Detect repeated headers/footers across pages
  const pageCount = analyzed.pages.length;
  const headerTexts = new Map();
  const footerTexts = new Map();
  if (pageCount >= 2) {
    for (const p of analyzed.pages) {
      const topLine = p.textItems
        .filter((it) => it.y < 46)
        .map((it) => it.text.trim())
        .join(' ');
      if (topLine) headerTexts.set(topLine, (headerTexts.get(topLine) || 0) + 1);

      const botLine = p.textItems
        .filter((it) => it.y > p.heightPt - 48)
        .map((it) => it.text.trim())
        .join(' ');
      if (botLine) footerTexts.set(botLine, (footerTexts.get(botLine) || 0) + 1);
    }
  }

  let docHeader = null;
  let docFooter = null;

  const docPages = [];
  let totalTables = 0;
  let totalImages = 0;
  let ocrPages = 0;

  for (const page of analyzed.pages) {
    const { pageNumber, widthPt, heightPt, orientation } = page;

    if (page.isScannedPage) {
      ocrPages += 1;
      addWarning({
        pageNumber,
        severity: 'high',
        kind: 'ocr-page',
        title: `Trang ${pageNumber} là ảnh scan – Nhận dạng OCR tiếng Việt`,
        detail:
          'Trang PDF này không có lớp văn bản gốc, công cụ đã dùng Tesseract OCR (vie). Chữ có thể sai dấu/chính tả và không giữ được phông chữ gốc.',
        bbox: { x: 18, y: 18, w: widthPt - 36, h: heightPt - 36 },
      });
    }

    if (page.substitutedFonts.length > 0) {
      addWarning({
        pageNumber,
        severity: 'info',
        kind: 'font-substitution',
        title: `Phông chữ gốc không có trên hệ thống (${page.substitutedFonts.slice(0, 3).join(', ')})`,
        detail:
          'PDF dùng phông nhúng riêng; đã ánh xạ sang phông chuẩn (Times New Roman / Arial) để tránh vỡ dấu tiếng Việt khi mở bằng Word.',
        bbox: null,
      });
    }

    const addWarningRef = (item) => {
      if (item.encodingIssue) {
        return addWarning({
          pageNumber,
          severity: 'high',
          kind: 'encoding',
          title: 'Lỗi bảng mã phông PDF (thiếu ToUnicode CMap)',
          detail: `Đoạn "${item.text.slice(0, 40)}" chứa ký tự lỗi mã hóa từ PDF gốc và không thể phục hồi chính xác dấu/chữ.`,
          bbox: { x: item.x, y: item.y, w: item.w, h: item.h },
        });
      }
      if (item.rotatedIssue) {
        return addWarning({
          pageNumber,
          severity: 'warn',
          kind: 'rotated-text',
          title: 'Văn bản xoay góc đặc biệt',
          detail: `Chữ "${item.text.slice(0, 35)}" bị xoay ${Math.round(item.rotationDeg)}° trong PDF; đã đưa về dòng ngang để sửa được trong Word.`,
          bbox: { x: item.x, y: item.y, w: item.w, h: item.h },
        });
      }
      if (item.isOcr && item.ocrConfidence < 82) {
        return addWarning({
          pageNumber,
          severity: 'warn',
          kind: 'ocr-low-confidence',
          title: `OCR độ tin cậy thấp (${item.ocrConfidence}%)`,
          detail: `Dòng "${item.text.slice(0, 45)}" nhận dạng từ ảnh scan có độ tin cậy thấp, cần đối chiếu bản gốc.`,
          bbox: { x: item.x, y: item.y, w: item.w, h: item.h },
        });
      }
      return null;
    };

    const consumedTextSet = new Set();
    const consumedImageSet = new Set();
    const consumedHSegs = new Set();

    // Separate header and footer items
    const pageHeaderItems = [];
    const pageFooterItems = [];
    page.textItems.forEach((it, idx) => {
      const trimmed = it.text.trim();
      if (it.y < 44 && pageCount >= 2) {
        const lineKey = page.textItems
          .filter((x) => Math.abs(x.y - it.y) < 5)
          .map((x) => x.text.trim())
          .join(' ');
        if (
          (headerTexts.get(lineKey) || 0) >= 2 ||
          /^(Trang\s*)?\d+/i.test(trimmed) ||
          (pageNumber >= 2 && it.y < 40 && it.fontSize <= 10.5)
        ) {
          consumedTextSet.add(idx);
          pageHeaderItems.push(it);
          return;
        }
      }
      if (it.y > heightPt - 46) {
        const isPageNumPattern =
          /^(Trang\s*)?\d+(\s*\/\s*\d+)?$/i.test(trimmed) ||
          /^-\s*\d+\s*-$/.test(trimmed);
        const lineKey = page.textItems
          .filter((x) => Math.abs(x.y - it.y) < 5)
          .map((x) => x.text.trim())
          .join(' ');
        if (isPageNumPattern || (pageCount >= 2 && (footerTexts.get(lineKey) || 0) >= 2)) {
          consumedTextSet.add(idx);
          pageFooterItems.push(it);
        }
      }
    });

    if (!docHeader && pageHeaderItems.length > 0) {
      docHeader = {
        text: pageHeaderItems.map((i) => i.text).join(' ').trim(),
        alignment: pageHeaderItems[0].x > widthPt * 0.55 ? 'right' : pageHeaderItems[0].x > widthPt * 0.3 ? 'center' : 'left',
        fontSize: pageHeaderItems[0].fontSize,
        italic: pageHeaderItems[0].italic,
      };
    }
    if (!docFooter && pageFooterItems.length > 0) {
      const rawFooter = pageFooterItems.map((i) => i.text).join(' ').trim();
      const hasTotal = /\d+\s*\/\s*\d+/.test(rawFooter);
      const hasTrangWord = /Trang/i.test(rawFooter);
      docFooter = {
        isPageNumber: /\d+/.test(rawFooter),
        hasTrangWord,
        includeTotalPages: hasTotal,
        rawText: rawFooter,
        alignment:
          pageFooterItems[0].x > widthPt * 0.58
            ? 'right'
            : pageFooterItems[0].x > widthPt * 0.3
            ? 'center'
            : 'left',
        fontSize: pageFooterItems[0].fontSize,
      };
    }

    // Annotate non-editable images / vector signatures / red seals
    for (const im of page.images) {
      totalImages += 1;
      if (im.kind === 'vector-graphic' || im.isSignatureOrSeal) {
        im.warningId = addWarning({
          pageNumber,
          severity: 'warn',
          kind: 'vector-graphic',
          title: im.hasRedSeal || im.hasBlueInk
            ? 'Chữ ký tay / Con dấu đỏ (đồ họa vector)'
            : 'Hình vẽ vector / Biểu tượng không phải chữ',
          detail:
            'Thành phần này được vẽ bằng nét vector trong PDF (chữ ký, con dấu hoặc hình vẽ), không phải văn bản để sửa chữ. Đã chụp thành ảnh PNG giữ nguyên vị trí trong Word.',
          bbox: { x: im.x, y: im.y, w: im.w, h: im.h },
        });
      } else {
        im.warningId = addWarning({
          pageNumber,
          severity: 'info',
          kind: 'raster-image',
          title: 'Hình ảnh nhúng trong PDF',
          detail:
            'Hình ảnh được giữ nguyên vị trí và kích thước trong Word; phần chữ nằm bên trong ảnh (nếu có) không sửa trực tiếp được.',
          bbox: { x: im.x, y: im.y, w: im.w, h: im.h },
        });
      }
    }

    // Infer margins from body content
    const bodyTextForMargin = page.textItems.filter((_, idx) => !consumedTextSet.has(idx));
    const minContentX = bodyTextForMargin.length
      ? Math.min(...bodyTextForMargin.map((i) => i.x))
      : 85;
    const maxContentRight = bodyTextForMargin.length
      ? Math.max(...bodyTextForMargin.map((i) => i.x + i.w))
      : widthPt - 43;
    const minContentY = bodyTextForMargin.length
      ? Math.min(...bodyTextForMargin.map((i) => i.y))
      : 57;
    const maxContentBottom = bodyTextForMargin.length
      ? Math.max(...bodyTextForMargin.map((i) => i.y + i.h))
      : heightPt - 57;

    const margins = {
      pageNumber,
      left: Number(clamp(minContentX, 28, 102).toFixed(1)),
      right: Number(clamp(widthPt - maxContentRight, 28, 96).toFixed(1)),
      top: Number(clamp(minContentY, 32, 86).toFixed(1)),
      bottom: Number(clamp(heightPt - maxContentBottom, 34, 86).toFixed(1)),
    };
    margins.contentWidth = Number((widthPt - margins.left - margins.right).toFixed(1));

    // 1. Detect Vector Grid Tables
    const vectorTables = detectVectorTables(
      page,
      consumedTextSet,
      consumedImageSet,
      consumedHSegs,
      addWarning
    );
    totalTables += vectorTables.length;

    // 2. Classify remaining horizontal lines as inline underline vs decorative short rules
    const standaloneRules = [];
    page.hSegments.forEach((seg, sIdx) => {
      if (consumedHSegs.has(sIdx)) return;
      const len = seg.x2 - seg.x1;
      if (len < 22 || len > margins.contentWidth + 20) return;

      // Check if it sits right beneath a body line that is NOT inside the Decree 30 top header or centered title
      const midSegX = (seg.x1 + seg.x2) / 2;
      const inDecreeHeaderZone = pageNumber === 1 && seg.y < heightPt * 0.34;
      const isCenteredRule =
        Math.abs(midSegX - (margins.left + margins.contentWidth / 2)) < 28 &&
        len < margins.contentWidth * 0.65;

      let matchedInlineUnderline = false;
      if (!inDecreeHeaderZone && !isCenteredRule) {
        for (let tidx = 0; tidx < page.textItems.length; tidx += 1) {
          if (consumedTextSet.has(tidx)) continue;
          const it = page.textItems[tidx];
          if (
            seg.y >= it.baselineY &&
            seg.y <= it.baselineY + 6 &&
            seg.x1 <= it.x + 4 &&
            seg.x2 >= it.x + it.w - 4 &&
            len <= it.w * 1.35
          ) {
            it.underline = true;
            matchedInlineUnderline = true;
            break;
          }
        }
      }

      if (!matchedInlineUnderline) {
        standaloneRules.push({
          type: 'short-rule',
          y: seg.y,
          x1: seg.x1,
          x2: seg.x2,
          colLeft: margins.left,
          colRight: margins.left + margins.contentWidth,
          thickness: seg.thickness,
          color: (seg.color || '#000000').replace('#', ''),
          alignment: isCenteredRule ? 'center' : 'left',
        });
      }
    });

    // 3. Detect Nghị định 30 two-column header & signature/Nơi nhận blocks
    const remainingTextIndices = [];
    page.textItems.forEach((_, idx) => {
      if (!consumedTextSet.has(idx)) remainingTextIndices.push(idx);
    });
    const remainingImageIndices = [];
    page.images.forEach((_, idx) => {
      if (!consumedImageSet.has(idx)) remainingImageIndices.push(idx);
    });

    const d30 = detectDecree30Blocks(
      page,
      remainingTextIndices,
      remainingImageIndices,
      standaloneRules,
      margins,
      addWarningRef
    );
    d30.usedText.forEach((idx) => consumedTextSet.add(idx));
    d30.usedImages.forEach((idx) => consumedImageSet.add(idx));
    totalTables += d30.blocks.length;

    const bodyRules = standaloneRules.filter((_, ridx) => !d30.usedRules.has(ridx));

    // 4. Remaining body text -> lines -> borderless tables -> flowing paragraphs
    const bodyTextItems = page.textItems.filter((_, idx) => !consumedTextSet.has(idx));
    const bodyLines = groupItemsIntoLines(bodyTextItems);
    const colTableResult = detectBorderlessColumnTables(
      bodyLines,
      margins,
      addWarning,
      addWarningRef
    );
    totalTables += colTableResult.tableBlocks.length;

    const paraLines = bodyLines.filter((_, lidx) => !colTableResult.usedLineSet.has(lidx));
    const paragraphBlocks = buildParagraphsFromLines(
      paraLines,
      margins.left,
      margins.left + margins.contentWidth,
      addWarningRef,
      { defaultSpaceAfterPt: 4 }
    );

    const imageBlocks = [];
    page.images.forEach((im, idx) => {
      if (consumedImageSet.has(idx)) return;
      const centerX = im.x + im.w / 2;
      const pageMid = margins.left + margins.contentWidth / 2;
      const alignment =
        Math.abs(centerX - pageMid) < 25
          ? 'center'
          : im.x > pageMid
          ? 'right'
          : 'left';
      imageBlocks.push({
        type: 'image',
        y: im.y,
        image: im,
        alignment,
        warningId: im.warningId || null,
      });
    });

    const pageBlocks = [
      ...d30.blocks,
      ...vectorTables,
      ...colTableResult.tableBlocks,
      ...paragraphBlocks,
      ...bodyRules,
      ...imageBlocks,
    ].sort((a, b) => a.y - b.y);

    docPages.push({
      pageNumber,
      widthPt,
      heightPt,
      orientation,
      margins,
      blocks: pageBlocks,
    });
  }

  return {
    pages: docPages,
    header: docHeader,
    footer: docFooter,
    warnings,
    stats: {
      pageCount,
      totalTables,
      totalImages,
      ocrPages,
      warningCount: warnings.length,
    },
  };
}
