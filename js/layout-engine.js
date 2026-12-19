function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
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

function mergeCollinearSegments(segments, isHoriz) {
  if (!segments.length) return [];
  const sorted = [...segments].sort((a, b) => {
    const pa = isHoriz ? a.y : a.x;
    const pb = isHoriz ? b.y : b.x;
    if (Math.abs(pa - pb) > 2.0) return pa - pb;
    return (isHoriz ? a.x1 : a.y1) - (isHoriz ? b.x1 : b.y1);
  });

  const merged = [];
  for (const seg of sorted) {
    const pos = isHoriz ? seg.y : seg.x;
    const s1 = isHoriz ? seg.x1 : seg.y1;
    const s2 = isHoriz ? seg.x2 : seg.y2;

    let attached = false;
    for (let i = merged.length - 1; i >= Math.max(0, merged.length - 8); i -= 1) {
      const m = merged[i];
      const mPos = isHoriz ? m.y : m.x;
      const ms1 = isHoriz ? m.x1 : m.y1;
      const ms2 = isHoriz ? m.x2 : m.y2;
      if (
        Math.abs(mPos - pos) <= 2.0 &&
        s1 <= ms2 + 3.0 &&
        s2 >= ms1 - 3.0 &&
        colorLuminance(m.color) < 200 === colorLuminance(seg.color) < 200
      ) {
        if (isHoriz) {
          m.x1 = Math.min(ms1, s1);
          m.x2 = Math.max(ms2, s2);
          m.y = (mPos + pos) / 2;
        } else {
          m.y1 = Math.min(ms1, s1);
          m.y2 = Math.max(ms2, s2);
          m.x = (mPos + pos) / 2;
        }
        m.thickness = Math.max(m.thickness || 0.75, seg.thickness || 0.75);
        attached = true;
        break;
      }
    }
    if (!attached) {
      merged.push({ ...seg });
    }
  }
  return merged;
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

// Giữ số chú thích nhỏ cùng dòng chữ ngay bên cạnh thay vì tạo một dòng riêng.
function attachRaisedNotes(items) {
  const byY=[...items].sort((a,b)=>a.baselineY-b.baselineY);
  for(let i=0;i<byY.length;i++){
    const n=byY[i];
    if(!/^\d{1,3}$/.test(n.text.trim()) || n.fontSize>11) continue;
    for(let j=i+1;j<byY.length && byY[j].baselineY-n.baselineY<=10;j++){
      const r=byY[j], dy=r.baselineY-n.baselineY;
      if(r.fontSize<n.fontSize*1.15 || dy<r.fontSize*.22 || dy>r.fontSize*.72)continue;
      if(Math.min(Math.abs(r.x+r.w-n.x),Math.abs(n.x+n.w-r.x))>3)continue;
      n.raise=dy;
      n.baselineY=r.baselineY;
      n.y=r.y;
      break;
    }
  }
}
function groupItemsIntoLines(items) {
  if (!items.length) return [];
  const sorted = [...items].sort((a, b) => a.baselineY - b.baselineY || a.x - b.x);
  const lines = [];

  for (const item of sorted) {
    const tol = Math.max(3.5, item.fontSize * 0.45);
    let targetLine = null;
    for (let i = lines.length - 1; i >= Math.max(0, lines.length - 5); i -= 1) {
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
    line.rightX = maxVal(line.items.map((it) => it.x + it.w));
    line.width = line.rightX - line.x;
    line.fontSize =
      line.items.reduce((s, it) => s + it.fontSize, 0) / line.items.length;
    line.text = buildLinePlainText(line.items);
  }

  lines.sort((a, b) => a.baselineY - b.baselineY);
  return lines;
}

function splitLineClusters(line, minGapPt = 18) {
  const clusters = [];
  let cur = [line.items[0]];
  for (let i = 1; i < line.items.length; i += 1) {
    const prev = line.items[i - 1];
    const item = line.items[i];
    if (item.x - (prev.x + prev.w) >= minGapPt) {
      clusters.push(cur);
      cur = [item];
    } else {
      cur.push(item);
    }
  }
  clusters.push(cur);
  return clusters.map((c) => {
    const x1 = c[0].x;
    const x2 = maxVal(c.map((it) => it.x + it.w));
    return {
      items: c,
      x1,
      x2,
      center: (x1 + x2) / 2,
      text: buildLinePlainText(c),
    };
  });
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

function itemsToRuns(items, addWarningRef, tabGapSet = null, preserveGaps = false) {
  if (!items.length) return [];
  const runs = [];

  for (let i = 0; i < items.length; i += 1) {
    const cur = items[i];
    let prefix = '';
    let gapWidthPt = 0;
    if (i > 0) {
      const prev = items[i - 1];
      if (cur.startsPdfLine) {
        runs.push({ type: 'lineBreak', space: /\s$/.test(prev.text) ? '' : ' ' });
      } else if (tabGapSet && tabGapSet.has(i)) {
        runs.push({ type: 'tab' });
      } else {
        const sameLine =
          Math.abs(prev.baselineY - cur.baselineY) <= Math.max(3.5, cur.fontSize * 0.45);
        if (sameLine) {
          const gap = cur.x - (prev.x + prev.w);
          const minFs = Math.min(prev.fontSize, cur.fontSize);
          if (gap > minFs * 0.16 && !prev.text.endsWith(' ') && !cur.text.startsWith(' ')) {
            prefix = ' ';
            gapWidthPt = gap;
          }
        } else if (!prev.text.endsWith(' ') && !cur.text.startsWith(' ')) {
          prefix = ' ';
        }
      }
    }

    const warningId =
      cur.encodingIssue || cur.rotatedIssue || (cur.isOcr && cur.ocrConfidence < 82)
        ? addWarningRef(cur)
        : null;

    const run = {
      type: 'text',
      text: `${prefix}${cur.text}`,
      fontFamily: cur.fontFamily,
      fontSize: cur.fontSize,
      raise: cur.raise,
      bold: cur.bold,
      italic: cur.italic,
      underline: cur.underline,
      color: (cur.color || '#000000').replace('#', ''),
      highlightIssue: Boolean(
        cur.encodingIssue || cur.rotatedIssue || (cur.isOcr && cur.ocrConfidence < 82)
      ),
      warningId,
    };

    const last = runs[runs.length - 1];
    if (preserveGaps) {
      if (gapWidthPt > 0) {
        const spaces = Math.max(1, Math.round(gapWidthPt / (cur.fontSize * 0.25)));
        runs.push({ ...run, text: '\u00a0'.repeat(spaces), sourceWidthPt: gapWidthPt });
      }
      runs.push({ ...run, text: gapWidthPt > 0 ? cur.text : run.text, sourceWidthPt: cur.w });
    } else if (
      last &&
      last.type === 'text' &&
      last.fontFamily === run.fontFamily &&
      Math.abs(last.fontSize - run.fontSize) < 0.4 &&
      last.raise === run.raise && last.bold === run.bold &&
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

  if (line.width < boxWidth * 0.85) {
    if (centerDiff <= Math.max(10, boxWidth * 0.05) && leftGap > 10 && rightGap > 10) {
      return 'center';
    }
    if (rightGap <= 16 && leftGap > boxWidth * 0.25) {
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

function isRightAlignedDate(line, boxLeft, boxRight) {
  return line.x > boxLeft + (boxRight - boxLeft) * 0.33 &&
    line.rightX > boxRight - 40 &&
    /^[^,]{2,75},\s*ngày\s+.*tháng\s+.*năm\s+\d{4}\s*[.]?$/iu.test(line.text);
}

function buildParagraphsFromLines(
  lines,
  boxLeft,
  boxRight,
  addWarningRef,
  options = {}
) {
  if (!lines.length) return [];
  const { forceCenter = false, defaultSpaceAfterPt = 0, insideCell = false } = options;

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

    const prevHasWideTabs = splitLineClusters(prev, Math.max(20, prev.fontSize * 2.1)).length >= 2;
    const curHasWideTabs = splitLineClusters(cur, Math.max(20, cur.fontSize * 2.1)).length >= 2;

    const shouldBreak =
      isRightAlignedDate(cur, boxLeft, boxRight) ||
      isRightAlignedDate(prev, boxLeft, boxRight) ||
      dy > medianPitch * 1.45 ||
      curAlign !== prevAlign ||
      Boolean(curList) ||
      prevHasWideTabs ||
      curHasWideTabs ||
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

    // Check for single-line intra-line tab stops (e.g. "Họ và tên: ...    Ngày sinh: ...")
    let tabStopsPt = null;
    let tabGapSet = null;
    if (gLines.length === 1 && !forceCenter) {
      const gapThresh = Math.max(20, firstLine.fontSize * 2.1);
      const clusters = splitLineClusters(firstLine, gapThresh);
      if (clusters.length >= 2) {
        tabStopsPt = [];
        tabGapSet = new Set();
        let itemIdx = 0;
        for (let ci = 0; ci < clusters.length; ci += 1) {
          if (ci > 0) {
            tabGapSet.add(itemIdx);
            tabStopsPt.push(Number(Math.max(12, clusters[ci].x1 - boxLeft).toFixed(1)));
          }
          itemIdx += clusters[ci].items.length;
        }
      }
    }

    const positionedDate = gLines.length === 1 && !forceCenter && !insideCell &&
      isRightAlignedDate(firstLine, boxLeft, boxRight);
    const alignDetected = positionedDate
      ? 'right'
      : tabStopsPt
      ? 'left'
      : forceCenter
      ? 'center'
      : inferLineAlignment(firstLine, boxLeft, boxRight);

    let alignment = alignDetected;
    if (
      !forceCenter &&
      !tabStopsPt &&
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
          ? minVal(gLines.slice(1).map((l) => l.x))
          : firstLine.x;
      leftIndentPt = Math.max(0, bodyLeft - boxLeft);
      if (gLines.length >= 2) {
        firstLineIndentPt = Math.max(0, firstLine.x - bodyLeft);
      } else if (firstLine.x - boxLeft >= 14 && !listInfo && !tabStopsPt) {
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
    let sourcePitch = medianPitch;
    if (gLines.length >= 2) {
      const avgDy =
        (gLines[gLines.length - 1].baselineY - gLines[0].baselineY) /
        (gLines.length - 1);
      sourcePitch = avgDy;
      lineSpacingMultiple = clamp(avgDy / Math.max(8, firstLine.fontSize * 1.15), 1.0, 1.85);
    }

    let spaceBeforePt = 0;
    if (gi > 0) {
      const prevGroup = groups[gi - 1];
      const gap = firstLine.y - prevGroup[prevGroup.length - 1].bottomY;
      spaceBeforePt = clamp(Math.round(gap * (insideCell ? 0.45 : 0.7)), 0, 32);
    }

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
        const firstCopy = { ...lineItems[0], text: lineItems[0].text.trimStart(), startsPdfLine: true };
        mergedItems.push(firstCopy, ...lineItems.slice(1));
      } else {
        mergedItems.push(...lineItems);
      }
    }

    const lastLine = gLines[gLines.length - 1];
    const runs = itemsToRuns(mergedItems, addWarningRef, positionedDate ? null : tabGapSet, positionedDate);
    const hasHighlight = runs.some((r) => r.highlightIssue);
    const warningId = runs.find((r) => r.warningId)?.warningId || null;

    paragraphs.push({
      type: 'paragraph',
      y: firstLine.y,
      bottomY: lastLine.bottomY,
      firstBaselineY: firstLine.baselineY,
      lastBaselineY: lastLine.baselineY,
      sourceLineHeightPt: clamp(sourcePitch, firstLine.fontSize * 1.06, firstLine.fontSize * 1.85),
      sourceLineWidthsPt: tabStopsPt || insideCell ? null : gLines.map((line, index) => {
        const indent = alignment === 'left' || alignment === 'both'
          ? leftIndentPt + (index === 0 ? firstLineIndentPt - hangingPt : 0)
          : 0;
        const available = boxRight - boxLeft - indent;
        // Keep a small tolerance on full lines for substituted fonts and Word's shaping.
        return positionedDate ? line.width : Math.max(1, Math.min(line.width, available * 0.948));
      }),
      rightIndentPt: positionedDate ? Math.max(0, boxRight - firstLine.rightX) : 0,
      alignment,
      leftIndentPt: Number(leftIndentPt.toFixed(1)),
      firstLineIndentPt: Number(firstLineIndentPt.toFixed(1)),
      hangingPt,
      tabStopsPt: positionedDate ? null : tabStopsPt,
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

function detectVectorTables(
  page,
  hSegments,
  vSegments,
  margins,
  consumedTextSet,
  consumedImageSet,
  consumedHSegs,
  addWarning
) {
  const { filledRects, textItems, images, widthPt, heightPt } = page;
  if (hSegments.length < 2 || vSegments.length < 2) return [];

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
    const tblW = tblX2 - tblX1;
    const tblH = tblY2 - tblY1;
    if (tblW < 30 || tblH < 14) continue;

    const numRows = rowYs.length - 1;
    const numCols = colXs.length - 1;

    // Ignore decorative full-page border frames that would swallow the entire page into 1 cell
    if (tblW > widthPt * 0.86 && tblH > heightPt * 0.78 && numRows <= 2 && numCols <= 2) {
      compH.forEach((idx) => consumedHSegs.add(idx));
      continue;
    }

    compH.forEach((idx) => consumedHSegs.add(idx));

    const visitedGrid = Array.from({ length: numRows }, () =>
      Array(numCols).fill(false)
    );

    const rawWidths = [];
    for (let c = 0; c < numCols; c += 1) {
      rawWidths.push(Math.max(16, colXs[c + 1] - colXs[c]));
    }
    const rawSum = rawWidths.reduce((s, w) => s + w, 0);
    const maxAllowedW = Math.max(margins.contentWidth, widthPt - 48);
    const widthScale = rawSum > maxAllowedW ? maxAllowedW / rawSum : 1;
    const colWidthsPt = rawWidths.map((w) => Number((w * widthScale).toFixed(1)));
    const scaledTblW = Number(colWidthsPt.reduce((s, w) => s + w, 0).toFixed(1));

    const rows = Array.from({ length: numRows }, () => []);
    let irregularWarningNeeded = false;

    for (let r = 0; r < numRows; r += 1) {
      for (let c = 0; c < numCols; c += 1) {
        if (visitedGrid[r][c]) continue;

        let colSpan = 1;
        while (
          c + colSpan < numCols &&
          !visitedGrid[r][c + colSpan] &&
          !hasVerticalCoverage(subV, colXs[c + colSpan], rowYs[r], rowYs[r + 1])
        ) {
          colSpan += 1;
        }

        let rowSpan = 1;
        while (
          r + rowSpan < numRows &&
          !hasHorizontalCoverage(subH, rowYs[r + rowSpan], colXs[c], colXs[c + colSpan])
        ) {
          let blocked = false;
          for (let cc = c; cc < c + colSpan; cc += 1) {
            if (visitedGrid[r + rowSpan][cc]) {
              blocked = true;
              break;
            }
          }
          if (!blocked) {
            for (let cc = c + 1; cc < c + colSpan; cc += 1) {
              if (hasVerticalCoverage(subV, colXs[cc], rowYs[r + rowSpan], rowYs[r + rowSpan + 1])) {
                blocked = true;
                break;
              }
            }
          }
          if (blocked) break;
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
          cx1 + 2,
          cx2 - 2,
          () => null,
          { defaultSpaceAfterPt: 1, insideCell: true }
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
        bbox: { x: tblX1, y: tblY1, w: tblW, h: tblH },
      });
    }

    tables.push({
      type: 'table',
      y: tblY1,
      bottomY: tblY2,
      x: tblX1,
      widthPt: scaledTblW,
      colWidthsPt,
      hasBorders: true,
      rows,
      warningId,
    });
  }

  return tables;
}

// Modern borderless-vertical tables (invoices, financial reports, academic 3-line tables)
function detectHorizontalRuleTables(
  page,
  hSegments,
  margins,
  consumedTextSet,
  consumedImageSet,
  consumedHSegs,
  addWarning
) {
  const { textItems } = page;
  const availH = [];
  hSegments.forEach((seg, idx) => {
    if (consumedHSegs.has(idx)) return;
    if (seg.x2 - seg.x1 >= margins.contentWidth * 0.52) {
      availH.push({ seg, idx });
    }
  });
  if (availH.length < 3) return [];

  availH.sort((a, b) => a.seg.y - b.seg.y);
  const tables = [];

  let start = 0;
  while (start < availH.length) {
    const group = [availH[start]];
    let end = start + 1;
    while (end < availH.length) {
      const prev = availH[end - 1].seg;
      const cur = availH[end].seg;
      if (
        cur.y - prev.y <= 220 &&
        Math.abs(cur.x1 - prev.x1) <= 24 &&
        Math.abs(cur.x2 - prev.x2) <= 24
      ) {
        group.push(availH[end]);
        end += 1;
      } else {
        break;
      }
    }

    if (group.length >= 3) {
      const tblX1 = minVal(group.map((g) => g.seg.x1));
      const tblX2 = maxVal(group.map((g) => g.seg.x2));
      const tblY1 = group[0].seg.y;
      const tblY2 = group[group.length - 1].seg.y;

      const candidateIndices = [];
      textItems.forEach((it, tidx) => {
        if (consumedTextSet.has(tidx)) return;
        const my = it.y + it.h / 2;
        if (my >= tblY1 - 2 && my <= tblY2 + 2 && it.x >= tblX1 - 8 && it.x + it.w <= tblX2 + 8) {
          candidateIndices.push(tidx);
        }
      });

      const lines = groupItemsIntoLines(candidateIndices.map((idx) => textItems[idx]));
      const multiColLines = lines.filter((ln) => splitLineClusters(ln, 16).length >= 2);
      if (lines.length >= 2 && multiColLines.length >= 2) {
        // Infer column boundaries from clustered X-starts across multi-column rows
        const starts = [];
        for (const ln of multiColLines) {
          for (const c of splitLineClusters(ln, 16)) {
            starts.push(c.x1);
          }
        }
        const colStarts = clusterValues(starts, 18);
        if (colStarts.length >= 2 && colStarts.length <= 8) {
          group.forEach((g) => consumedHSegs.add(g.idx));
          candidateIndices.forEach((tidx) => consumedTextSet.add(tidx));

          const numCols = colStarts.length;
          const colBounds = [...colStarts];
          const colWidthsPt = [];
          for (let c = 0; c < numCols; c += 1) {
            const left = c === 0 ? tblX1 : colBounds[c];
            const right = c === numCols - 1 ? tblX2 : colBounds[c + 1];
            colWidthsPt.push(Number(Math.max(28, right - left).toFixed(1)));
          }
          const sumW = colWidthsPt.reduce((s, w) => s + w, 0);
          const scale = sumW > 0 ? (tblX2 - tblX1) / sumW : 1;
          const finalWidths = colWidthsPt.map((w) => Number((w * scale).toFixed(1)));

          // Build rows separated by horizontal lines or visual lines
          const rowBands = [];
          for (let gi = 0; gi < group.length - 1; gi += 1) {
            const yTop = group[gi].seg.y;
            const yBot = group[gi + 1].seg.y;
            const bandLines = lines.filter((ln) => ln.baselineY >= yTop && ln.baselineY <= yBot);
            if (gi === 0 && bandLines.length === 1) {
              rowBands.push({ yTop, yBot, lines: bandLines, topRule: group[gi].seg, botRule: group[gi + 1].seg });
            } else {
              bandLines.forEach((bl, bi) => {
                rowBands.push({
                  yTop: bl.y,
                  yBot: bl.bottomY,
                  lines: [bl],
                  topRule: bi === 0 ? group[gi].seg : null,
                  botRule: bi === bandLines.length - 1 ? group[gi + 1].seg : null,
                });
              });
            }
          }

          if (rowBands.length >= 2) {
            const warningId = addWarning({
              pageNumber: page.pageNumber,
              severity: 'info',
              kind: 'inferred-table',
              title: 'Bảng không đường kẻ dọc được suy luận từ đường ngang',
              detail:
                'PDF gốc chỉ có đường kẻ ngang phân tách hàng; đã dựng thành bảng giữ nguyên độ rộng cột và đường kẻ ngang.',
              bbox: { x: tblX1, y: tblY1, w: tblX2 - tblX1, h: tblY2 - tblY1 },
            });

            const rows = rowBands.map((rb) => {
              const cells = Array.from({ length: numCols }, (_, ci) => ({
                colIndex: ci,
                colSpan: 1,
                rowSpan: 1,
                vMerge: null,
                borders: {
                  top: rb.topRule
                    ? { sz: Math.max(4, Math.round((rb.topRule.thickness || 0.75) * 8)), color: (rb.topRule.color || '#000000').replace('#', '') }
                    : null,
                  bottom: rb.botRule
                    ? { sz: Math.max(4, Math.round((rb.botRule.thickness || 0.75) * 8)), color: (rb.botRule.color || '#000000').replace('#', '') }
                    : null,
                  left: null,
                  right: null,
                },
                fill: null,
                items: [],
              }));

              for (const ln of rb.lines) {
                for (const it of ln.items) {
                  let bestCol = 0;
                  let bestDist = Infinity;
                  for (let c = 0; c < numCols; c += 1) {
                    const d = Math.abs(it.x - colBounds[c]);
                    if (it.x >= colBounds[c] - 12 && d < bestDist) {
                      bestDist = d;
                      bestCol = c;
                    }
                  }
                  cells[bestCol].items.push(it);
                }
              }

              return cells.map((cell) => {
                const cLeft = cell.colIndex === 0 ? tblX1 : colBounds[cell.colIndex];
                const cRight = cell.colIndex === numCols - 1 ? tblX2 : colBounds[cell.colIndex + 1];
                const cLines = groupItemsIntoLines(cell.items);
                return {
                  colIndex: cell.colIndex,
                  colSpan: 1,
                  rowSpan: 1,
                  vMerge: null,
                  borders: cell.borders,
                  fill: null,
                  blocks: buildParagraphsFromLines(cLines, cLeft, cRight, () => null, {
                    defaultSpaceAfterPt: 1,
                    insideCell: true,
                  }),
                };
              });
            });

            tables.push({
              type: 'table',
              y: tblY1,
              bottomY: tblY2,
              x: tblX1,
              widthPt: Number(finalWidths.reduce((s, w) => s + w, 0).toFixed(1)),
              colWidthsPt: finalWidths,
              hasBorders: true,
              rows,
              warningId,
            });
          }
        }
      }
    }
    start = end;
  }

  return tables;
}

function createColumnCellBlocks(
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
    { forceCenter: forceCenterText, defaultSpaceAfterPt: 1, insideCell: true }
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

function detectDecree30HeaderBlock(
  page,
  remainingTextIndices,
  standaloneRules,
  margins,
  addWarningRef
) {
  const { textItems, widthPt, heightPt, pageNumber } = page;
  if (pageNumber !== 1) return null;

  const midX = margins.left + (widthPt - margins.left - margins.right) * 0.45;
  const contentWidth = widthPt - margins.left - margins.right;
  const pageMidX = margins.left + contentWidth / 2;

  const topZoneLimit = heightPt * 0.36;
  const topIndices = remainingTextIndices.filter(
    (idx) => textItems[idx].y < topZoneLimit
  );
  const topLines = groupItemsIntoLines(topIndices.map((idx) => textItems[idx]));

  const leftTopItems = [];
  const rightTopItems = [];
  let bandTop = Infinity;
  let bandBottom = -Infinity;

  for (const ln of topLines) {
    const clusters = splitLineClusters(ln, 18);
    if (clusters.length >= 2) {
      const cLeftX = clusters[0].x1;
      const cRightX = clusters[clusters.length - 1].x1;
      if (cLeftX < pageMidX && cRightX >= midX - 20) {
        const splitThreshold = (clusters[0].x2 + clusters[1].x1) / 2;
        for (const it of ln.items) {
          if (it.x + it.w / 2 < splitThreshold) leftTopItems.push(it);
          else rightTopItems.push(it);
        }
        bandTop = Math.min(bandTop, ln.y);
        bandBottom = Math.max(bandBottom, ln.bottomY);
        continue;
      }
    }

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

    if (lineMid < midX + 10) leftTopItems.push(...ln.items);
    else rightTopItems.push(...ln.items);
    bandTop = Math.min(bandTop, ln.y);
    bandBottom = Math.max(bandBottom, ln.bottomY);
  }

  const hasQuocHieu = rightTopItems.some((it) =>
    /CỘNG\s*HÒA|ĐỘC\s*LẬP|Độc\s*lập/i.test(it.text)
  );
  if (
    !leftTopItems.length ||
    !rightTopItems.length ||
    (!hasQuocHieu && bandBottom - bandTop > 130)
  ) {
    return null;
  }

  const soItem = leftTopItems.find((it) => /^Số\s*:/i.test(it.text.trim()));
  const splitY = soItem ? soItem.y - 6 : bandBottom + 10;

  const row1Left = leftTopItems.filter((it) => it.y < splitY);
  const row1Right = rightTopItems.filter((it) => it.y < splitY);
  const row2Left = leftTopItems.filter((it) => it.y >= splitY);
  const row2Right = rightTopItems.filter((it) => it.y >= splitY);

  const usedRules = new Set();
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
        blocks: createColumnCellBlocks(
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
        blocks: createColumnCellBlocks(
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
        blocks: createColumnCellBlocks(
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
        blocks: createColumnCellBlocks(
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

  const usedText = new Set();
  const selectedSet = new Set([...leftTopItems, ...rightTopItems]);
  remainingTextIndices.forEach((idx) => {
    if (selectedSet.has(textItems[idx])) usedText.add(idx);
  });

  return {
    block: {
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
    },
    usedText,
    usedRules,
  };
}

function isSignerHeading(text) {
  const key = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[Đđ]/g, 'D').toUpperCase().trim();
  return /^(?:THANH VIEN (?:THU (?:NHAT|HAI|BA|TU)|[1-9]|[IVX]{1,4})|(?:DAI DIEN )?BEN [A-D])[.:]?$/u.test(key);
}

// Adobe / XY-Cut Multi-Column Partitioning for general 2-to-4 column bands (CVs, multi-signer blocks, sidebars, bilingual blocks)
function detectMultiColumnBands(
  page,
  remainingTextIndices,
  remainingImageIndices,
  standaloneRules,
  usedRules,
  margins,
  addWarningRef
) {
  const { textItems, images } = page;
  const contentWidth = margins.contentWidth;
  const availItems = remainingTextIndices.map((idx) => textItems[idx]);
  const lines = groupItemsIntoLines(availItems);
  if (!lines.length) {
    return { blocks: [], usedText: new Set(), usedImages: new Set() };
  }

  // Classify each line by its horizontal clusters (gutter >= 22pt)
  const lineInfos = lines.map((ln) => {
    const clusters = splitLineClusters(ln, 22);
    return { line: ln, clusters };
  });

  const blocks = [];
  const usedText = new Set();
  const usedImages = new Set();
  const itemToIdx = new Map();
  remainingTextIndices.forEach((idx) => itemToIdx.set(textItems[idx], idx));

  // Partition into contiguous multi-column bands vs single-column lines
  let i = 0;
  while (i < lineInfos.length) {
    const info = lineInfos[i];
    if (info.clusters.length < 2) {
      i += 1;
      continue;
    }

    // Check whether this starts a genuine multi-column band (not just a single form line with a tab stop)
    let j = i + 1;
    let maxK = info.clusters.length;
    const bandClusters = [...info.clusters];

    while (j < lineInfos.length) {
      const nxt = lineInfos[j];
      const dy = nxt.line.y - lineInfos[j - 1].line.bottomY;
      if (dy > 95) break;

      if (nxt.clusters.length >= 2) {
        maxK = Math.max(maxK, nxt.clusters.length);
        bandClusters.push(...nxt.clusters);
        j += 1;
        continue;
      }

      // Single-cluster line inside a multi-column band (e.g. shorter column wrapping down, or signer name below signing title)
      const single = nxt.clusters[0];
      const spansAcross = single.x2 - single.x1 > contentWidth * 0.62;
      if (spansAcross) break;
      bandClusters.push(single);
      j += 1;
    }

    const bandLineCount = j - i;
    const yStart = lineInfos[i].line.y - 4;
    const yEnd = lineInfos[j - 1].line.bottomY + 4;

    // Collect images inside or immediately below this band (e.g. signature / red stamp inside signer column)
    const bandImages = [];
    for (const iidx of remainingImageIndices) {
      if (usedImages.has(iidx)) continue;
      const im = images[iidx];
      if (im.y + im.h >= yStart - 6 && im.y <= yEnd + 45) {
        bandImages.push({ iidx, im });
      }
    }

    const bandPlainText = lineInfos
      .slice(i, j)
      .map((x) => x.line.text)
      .join(' ');
    const positionedSigners = bandLineCount === 1 && info.clusters.length === 2 &&
      info.clusters.every((cluster) => isSignerHeading(cluster.text));
    const isSigningOrDecreeBand =
      positionedSigners || /Nơi nhận|TM\.|KT\.|TL\.|TUQ\.|CHỦ TỊCH|GIÁM ĐỐC|HIỆU TRƯỞNG|NGƯỜI LẬP|KẾ TOÁN/i.test(
        bandPlainText
      ) || bandImages.length > 0;

    // Require >= 2 rows (or signing/image band) AND clean vertical gutters splitting the band into 2..4 columns
    if ((bandLineCount >= 2 || isSigningOrDecreeBand) && maxK <= 4) {
      // Find vertical X-gutters (>= 14pt empty space) across all band items + bandImages
      const bandItems = [];
      for (let k = i; k < j; k += 1) {
        bandItems.push(...lineInfos[k].line.items);
      }

      const intervals = [
        ...bandItems.map((it) => [it.x, it.x + it.w]),
        ...bandImages.map(({ im }) => [im.x, im.x + im.w]),
      ].sort((a, b) => a[0] - b[0]);

      const mergedX = [];
      for (const iv of intervals) {
        if (!mergedX.length || iv[0] > mergedX[mergedX.length - 1][1] + 14) {
          mergedX.push([...iv]);
        } else {
          mergedX[mergedX.length - 1][1] = Math.max(mergedX[mergedX.length - 1][1], iv[1]);
        }
      }

      if (mergedX.length >= 2 && mergedX.length <= 4) {
        const numCols = mergedX.length;
        const boundaries = [margins.left];
        for (let c = 0; c < numCols - 1; c += 1) {
          boundaries.push((mergedX[c][1] + mergedX[c + 1][0]) / 2);
        }
        boundaries.push(margins.left + contentWidth);

        const colWidthsPt = [];
        for (let c = 0; c < numCols; c += 1) {
          colWidthsPt.push(Number(Math.max(36, boundaries[c + 1] - boundaries[c]).toFixed(1)));
        }
        const sumW = colWidthsPt.reduce((s, w) => s + w, 0);
        const scale = sumW > 0 ? contentWidth / sumW : 1;
        const finalColWidths = colWidthsPt.map((w) => Number((w * scale).toFixed(1)));

        const colTextBuckets = Array.from({ length: numCols }, () => []);
        const colImageBuckets = Array.from({ length: numCols }, () => []);
        const colRuleBuckets = Array.from({ length: numCols }, () => []);

        for (const it of bandItems) {
          const cx = it.x + it.w / 2;
          let colIdx = numCols - 1;
          for (let c = 0; c < numCols; c += 1) {
            if (cx <= boundaries[c + 1]) {
              colIdx = c;
              break;
            }
          }
          colTextBuckets[colIdx].push(it);
          const origIdx = itemToIdx.get(it);
          if (origIdx !== undefined) usedText.add(origIdx);
        }

        let maxY = yEnd;
        for (const { iidx, im } of bandImages) {
          const cx = im.x + im.w / 2;
          let colIdx = numCols - 1;
          for (let c = 0; c < numCols; c += 1) {
            if (cx <= boundaries[c + 1]) {
              colIdx = c;
              break;
            }
          }
          colImageBuckets[colIdx].push(im);
          usedImages.add(iidx);
          maxY = Math.max(maxY, im.y + im.h);
        }

        standaloneRules.forEach((r, ridx) => {
          if (usedRules.has(ridx)) return;
          if (r.y >= yStart && r.y <= maxY + 8) {
            const cx = (r.x1 + r.x2) / 2;
            let colIdx = numCols - 1;
            for (let c = 0; c < numCols; c += 1) {
              if (cx <= boundaries[c + 1]) {
                colIdx = c;
                break;
              }
            }
            colRuleBuckets[colIdx].push(r);
            usedRules.add(ridx);
          }
        });

        const rowCells = colTextBuckets.map((itemsInCol, ci) => {
          const colTxt = itemsInCol.map((x) => x.text).join(' ');
          const looksCenteredSig = !positionedSigners && (
            (isSigningOrDecreeBand && !/Nơi nhận|^-/i.test(colTxt.trim()) && ci > 0) ||
            (numCols >= 3 && isSigningOrDecreeBand)
          );
          return {
            colIndex: ci,
            colSpan: 1,
            rowSpan: 1,
            vMerge: null,
            borders: null,
            fill: null,
            blocks: createColumnCellBlocks(
              itemsInCol,
              colImageBuckets[ci],
              colRuleBuckets[ci],
              boundaries[ci],
              boundaries[ci + 1],
              addWarningRef,
              looksCenteredSig
            ),
          };
        });

        blocks.push({
          type: 'table',
          y: yStart,
          bottomY: maxY,
          x: margins.left,
          widthPt: contentWidth,
          colWidthsPt: finalColWidths,
          hasBorders: false,
          isDecree30Block: true,
          positionedSigners,
          firstBaselineY: info.line.baselineY,
          rows: [rowCells],
          warningId: null,
        });

        i = j;
        continue;
      }
    }

    i += 1;
  }

  return { blocks, usedText, usedImages };
}

function detectPrintedPageNumbers(pages) {
  if (pages.length < 2) return null;
  const candidates = pages.map((page) => {
    if (page.isScannedPage) return [];
    const lowItems = page.textItems.filter((item) => item.baselineY > page.heightPt * 0.90);
    return groupItemsIntoLines(lowItems).flatMap((line) => {
      const match = /^(Trang\s+)?(\d{1,4})(\s*\/\s*\d{1,4})?$/iu.exec(line.text);
      if (!match || line.width > 90) return [];
      const mid = line.x + line.width / 2;
      const alignment = mid > page.widthPt * 0.60 ? 'right' : mid < page.widthPt * 0.40 ? 'left' : 'center';
      return [{
        line, index: Number(match[2]), alignment, prefix: Boolean(match[1]), hasTotal: Boolean(match[3]),
        distance: page.heightPt - line.baselineY, x: line.x, right: page.widthPt - line.rightX,
        anchor: alignment === 'right' ? page.widthPt - line.rightX : alignment === 'left' ? line.x : mid - page.widthPt / 2,
      }];
    });
  });

  for (const [firstIndex, firstOptions] of candidates.slice(0, 2).entries()) {
    if (firstIndex === 1 && (candidates[0].length || pages.length < 3)) break;
    for (const first of firstOptions) {
      const startNumber = first.index - firstIndex;
      if (startNumber < 0) continue;
      const matches = candidates.slice(firstIndex).map((options, offset) =>
        options.find((candidate) => candidate.index === first.index + offset &&
          candidate.alignment === first.alignment && candidate.prefix === first.prefix &&
          candidate.hasTotal === first.hasTotal && Math.abs(candidate.distance - first.distance) < 5 &&
          Math.abs(candidate.anchor - first.anchor) < 14)
      );
      if (matches.length < 2 || matches.some((match) => !match)) continue;
      return {
        startNumber, firstPageBlank: firstIndex === 1, lineByPage: new Map(matches.map((match, offset) =>
          [pages[firstIndex + offset].pageNumber, match.line]
        )), position: {
          left: first.x, right: first.right,
          distance: Math.max(12, first.distance - first.line.fontSize * 0.72),
        }, footer: {
          isPageNumber: true, hasTrangWord: first.prefix, includeTotalPages: first.hasTotal,
          alignment: first.alignment, fontSize: first.line.fontSize,
          fontFamily: first.line.items[0].fontFamily, rawText: first.line.text,
        },
      };
    }
  }

  return null;
}

export function reconstructDocument(analyzed) {
  const warnings = [];
  let nextWarningId = 1;

  const addWarning = (w) => {
    const id = nextWarningId++;
    warnings.push({ id, ...w });
    return id;
  };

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

  const pagination = detectPrintedPageNumbers(analyzed.pages);
  let docHeader = null;
  let docFooter = pagination?.footer || null;

  const docPages = [];
  let totalTables = 0;
  let totalImages = 0;
  let ocrPages = 0;

  for (const page of analyzed.pages) {
    const { pageNumber, widthPt, heightPt, orientation } = page;
    const hSegments = mergeCollinearSegments(page.hSegments, true);
    const vSegments = mergeCollinearSegments(page.vSegments, false);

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
        title: `Phông chữ gốc đặc thù (${page.substitutedFonts.slice(0, 3).join(', ')})`,
        detail:
          'PDF dùng phông chữ riêng không cài sẵn trong hệ điều hành; đã ánh xạ sang phông Word chuẩn (Times New Roman / Arial) để giữ đúng dấu tiếng Việt.',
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

    attachRaisedNotes(page.textItems);
    const consumedTextSet = new Set();
    const consumedImageSet = new Set();
    const consumedHSegs = new Set();

    const pageHeaderItems = [];
    const pageFooterItems = [];
    const printedNumberItems = new Set(pagination?.lineByPage.get(pageNumber)?.items || []);
    page.textItems.forEach((it, idx) => {
      const trimmed = it.text.trim();
      if (printedNumberItems.has(it)) {
        consumedTextSet.add(idx);
        return;
      }
      if (it.y < 44 && pageCount >= 2) {
        const lineKey = page.textItems
          .filter((x) => Math.abs(x.y - it.y) < 5)
          .map((x) => x.text.trim())
          .join(' ');
        if (
          (headerTexts.get(lineKey) || 0) === pageCount
        ) {
          consumedTextSet.add(idx);
          pageHeaderItems.push(it);
          return;
        }
      }
      if (!pagination && it.y > heightPt - 46) {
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
        alignment:
          pageHeaderItems[0].x > widthPt * 0.55
            ? 'right'
            : pageHeaderItems[0].x > widthPt * 0.3
            ? 'center'
            : 'left',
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

    for (const im of page.images) {
      totalImages += 1;
      if (im.kind === 'vector-graphic' || im.isSignatureOrSeal) {
        im.warningId = addWarning({
          pageNumber,
          severity: 'warn',
          kind: 'vector-graphic',
          title:
            im.hasRedSeal || im.hasBlueInk
              ? 'Chữ ký tay / Con dấu đỏ (đồ họa vector)'
              : 'Hình vẽ vector / Biểu tượng không phải chữ',
          detail:
            'Thành phần này được vẽ bằng nét vector trong PDF (chữ ký, con dấu hoặc biểu tượng), không phải văn bản để sửa chữ. Đã chụp thành ảnh PNG giữ nguyên vị trí trong Word.',
          bbox: { x: im.x, y: im.y, w: im.w, h: im.h },
        });
      }
    }

    const bodyTextForMargin = page.textItems.filter((_, idx) => !consumedTextSet.has(idx));
    const minContentX = bodyTextForMargin.length
      ? minVal(bodyTextForMargin.map((i) => i.x))
      : 85;
    const maxContentRight = bodyTextForMargin.length
      ? maxVal(bodyTextForMargin.map((i) => i.x + i.w))
      : widthPt - 43;
    const minContentY = bodyTextForMargin.length
      ? minVal(bodyTextForMargin.map((i) => i.y))
      : 57;
    const maxContentBottom = bodyTextForMargin.length
      ? maxVal(bodyTextForMargin.map((i) => i.y + i.h))
      : heightPt - 57;

    const margins = {
      pageNumber,
      left: Number(clamp(minContentX, 24, 102).toFixed(1)),
      right: Number(clamp(widthPt - maxContentRight, 24, 96).toFixed(1)),
      top: Number(clamp(minContentY, 28, 86).toFixed(1)),
      bottom: Number(clamp(heightPt - maxContentBottom, 28, 86).toFixed(1)),
    };
    margins.contentWidth = Number((widthPt - margins.left - margins.right).toFixed(1));

    // 1. Vector grid tables (with merged cells)
    const vectorTables = detectVectorTables(
      page,
      hSegments,
      vSegments,
      margins,
      consumedTextSet,
      consumedImageSet,
      consumedHSegs,
      addWarning
    );
    totalTables += vectorTables.length;

    // 2. Horizontal-rule-only tables
    const hRuleTables = detectHorizontalRuleTables(
      page,
      hSegments,
      margins,
      consumedTextSet,
      consumedImageSet,
      consumedHSegs,
      addWarning
    );
    totalTables += hRuleTables.length;

    // 3. Classify remaining horizontal segments as inline underline vs decorative short rules
    const standaloneRules = [];
    hSegments.forEach((seg, sIdx) => {
      if (consumedHSegs.has(sIdx)) return;
      const len = seg.x2 - seg.x1;
      if (len < 20 || len > margins.contentWidth + 24) return;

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
          bottomY: seg.y + 2,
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

    // 4. Decree 30 two-column header on page 1
    const usedRules = new Set();
    const remAfterTables = [];
    page.textItems.forEach((_, idx) => {
      if (!consumedTextSet.has(idx)) remAfterTables.push(idx);
    });
    const d30Header = detectDecree30HeaderBlock(
      page,
      remAfterTables,
      standaloneRules,
      margins,
      addWarningRef
    );
    const headerBlocks = [];
    if (d30Header) {
      d30Header.usedText.forEach((idx) => consumedTextSet.add(idx));
      d30Header.usedRules.forEach((ridx) => usedRules.add(ridx));
      headerBlocks.push(d30Header.block);
      totalTables += 1;
    }

    // 5. General XY-Cut multi-column band detection (handles 2-4 col signatures, CVs, bilingual blocks)
    const remainingTextIndices = [];
    page.textItems.forEach((_, idx) => {
      if (!consumedTextSet.has(idx)) remainingTextIndices.push(idx);
    });
    const remainingImageIndices = [];
    page.images.forEach((_, idx) => {
      if (!consumedImageSet.has(idx)) remainingImageIndices.push(idx);
    });

    const multiCol = detectMultiColumnBands(
      page,
      remainingTextIndices,
      remainingImageIndices,
      standaloneRules,
      usedRules,
      margins,
      addWarningRef
    );
    multiCol.usedText.forEach((idx) => consumedTextSet.add(idx));
    multiCol.usedImages.forEach((idx) => consumedImageSet.add(idx));
    totalTables += multiCol.blocks.length;

    const bodyRules = standaloneRules.filter((_, ridx) => !usedRules.has(ridx));

    // 6. Remaining body text -> lines -> flowing paragraphs & tab-stop lines
    const bodyTextItems = page.textItems.filter((_, idx) => !consumedTextSet.has(idx));
    const bodyLines = groupItemsIntoLines(bodyTextItems);
    const paragraphBlocks = buildParagraphsFromLines(
      bodyLines,
      margins.left,
      margins.left + margins.contentWidth,
      addWarningRef,
      { defaultSpaceAfterPt: 0 }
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
        bottomY: im.y + im.h,
        image: im,
        alignment,
        warningId: im.warningId || null,
      });
    });

    const pageBlocks = [
      ...headerBlocks,
      ...vectorTables,
      ...hRuleTables,
      ...multiCol.blocks,
      ...paragraphBlocks,
      ...bodyRules,
      ...imageBlocks,
    ].sort((a, b) => a.y - b.y);

    // Compute accurate PDF-measured vertical gap between consecutive top-level blocks
    for (let bi = 1; bi < pageBlocks.length; bi += 1) {
      const prevB = pageBlocks[bi - 1];
      const curB = pageBlocks[bi];
      if (prevB.type === 'paragraph' && (curB.type === 'paragraph' || curB.positionedSigners)) {
        curB.sourceSpaceBeforePt = clamp(
          curB.firstBaselineY - prevB.lastBaselineY - prevB.sourceLineHeightPt, 0, 100
        );
      }
      if (curB.type === 'paragraph') {
        const prevBottom = prevB.bottomY || prevB.y;
        const gap = curB.y - prevBottom;
        curB.spaceBeforePt = clamp(Math.round(gap * 0.7), 0, 36);
      }
    }

    // Một số PDF có số in sát mép dưới. Đừng đẩy riêng số này sang trang tiếp.
    const tail=pageBlocks.at(-1);
    if (tail?.type==='paragraph' && tail.y>heightPt*.9 &&
        /^(?:Trang\s*)?\d{1,5}$/i.test(tail.runs.map(r=>r.text||'').join('').trim())) {
      tail.sourceSpaceBeforePt=Math.min(4,tail.sourceSpaceBeforePt ?? tail.spaceBeforePt ?? 0);
    }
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
    pagination: pagination ? {
      startNumber: pagination.startNumber,
      firstPageBlank: pagination.firstPageBlank,
      position: pagination.position,
    } : null,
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
