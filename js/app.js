import {wordPdf} from './word-pdf.js';
import { analyzePdf } from './pdf-analyzer.js';
import { reconstructDocument } from './layout-engine.js';
import { buildDocx } from './ooxml-writer.js';
import { createSampleAdministrativePdf } from './sample-pdf.js';

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

const els = {
  dropZone: document.getElementById('drop-zone'),
  fileInput: document.getElementById('file-input'),
  btnChoose: document.getElementById('btn-choose-file'),
  btnSample: document.getElementById('btn-sample'),
  errorBanner: document.getElementById('error-banner'),
  progressPanel: document.getElementById('progress-panel'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressTrack: document.getElementById('progress-track'),
  progressBar: document.getElementById('progress-bar'),
  progressDetail: document.getElementById('progress-detail'),
  resultPanel: document.getElementById('result-panel'),
  resultFilename: document.getElementById('result-filename'),
  resultStats: document.getElementById('result-stats'),
  btnDownloadMain: document.getElementById('btn-download-main'),
  btnDownloadClean: document.getElementById('btn-download-clean'),
  toggleDocxHighlight: document.getElementById('toggle-docx-highlight'),
  keepPdfLines: document.getElementById('keep-pdf-lines'),
  togglePreviewHighlight: document.getElementById('toggle-preview-highlight'),
  warningsPanel: document.getElementById('warnings-panel'),
  warningCountBadge: document.getElementById('warning-count-badge'),
  warningsList: document.getElementById('warnings-list'),
  previewSection: document.getElementById('preview-section'),
  previewGrid: document.getElementById('preview-grid'),
  pdfPreviewPages: document.getElementById('pdf-preview-pages'),
  wordPreviewContainer: document.getElementById('word-preview-container'),
  pdfPaneInfo: document.getElementById('pdf-pane-info'),
  wordPaneInfo: document.getElementById('word-pane-info'),
  tabButtons: Array.from(document.querySelectorAll('.tab-btn')),
};

let docxPreviewModulePromise = null;
let currentState = null;
let busy = false;

async function getDocxPreview() {

  if (!docxPreviewModulePromise) {
    docxPreviewModulePromise = import(
      'https://cdn.jsdelivr.net/npm/docx-preview@0.3.3/+esm'
    ).catch(() =>
      import('https://cdn.jsdelivr.net/npm/docx-preview@0.4.1/+esm')
    );
  }
  return docxPreviewModulePromise;
}

function showError(msg) {
  els.errorBanner.textContent = msg;
  els.errorBanner.classList.remove('hidden');
}

function clearError() {
  els.errorBanner.textContent = '';
  els.errorBanner.classList.add('hidden');
}

function setBusy(isBusy) {
  busy = isBusy;
  els.btnChoose.disabled = isBusy;
  els.btnSample.disabled = isBusy;
  els.keepPdfLines.disabled = isBusy;
  els.toggleDocxHighlight.disabled = isBusy;
  els.btnDownloadMain.disabled = isBusy;
  els.btnDownloadClean.disabled = isBusy;
}

function updateProgress(percent, label, detail) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  els.progressPanel.classList.remove('hidden');
  els.progressBar.style.width = `${clamped}%`;
  els.progressTrack.setAttribute('aria-valuenow', String(clamped));
  els.progressPercent.textContent = `${clamped}%`;
  if (label) els.progressLabel.textContent = label;
  if (detail) els.progressDetail.textContent = detail;
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function renderStats(stats) {
  els.resultStats.innerHTML = '';
  const chips = [
    `${stats.pageCount} trang`,
    `${stats.totalTables} bảng / khối 2 cột`,
    `${stats.totalImages} ảnh / chữ ký`,
    stats.ocrPages > 0 ? `${stats.ocrPages} trang scan (OCR)` : 'PDF văn bản gốc',
  ];
  for (const text of chips) {
    const span = document.createElement('span');
    span.className = 'stat-chip';
    span.textContent = text;
    els.resultStats.appendChild(span);
  }
}

function severityBadgeLabel(sev) {
  if (sev === 'high') return { cls: 'badge-danger', text: 'Không sửa trực tiếp / Scan' };
  if (sev === 'warn') return { cls: 'badge-warn', text: 'Cần kiểm tra' };
  return { cls: 'badge-info', text: 'Lưu ý định dạng' };
}

function focusHighlightOnPreview(warningId) {
  if (els.previewGrid.classList.contains('view-word')) {
    setPreviewMode('both');
  }
  const box = els.pdfPreviewPages.querySelector(`[data-warning-id="${warningId}"]`);
  if (!box) return;
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  box.classList.remove('is-focused');
  void box.offsetWidth;
  box.classList.add('is-focused');
}

function renderWarnings(warnings) {
  els.warningsPanel.classList.remove('hidden');
  els.warningsList.innerHTML = '';
  els.warningCountBadge.textContent = `${warnings.length} mục cần lưu ý`;

  if (warnings.length === 0) {
    const li = document.createElement('li');
    li.className = 'warning-item severity-info';
    li.innerHTML =
      '<div class="warning-top"><span class="warning-title">Không phát hiện mục cần đánh dấu tự động.</span></div>' +
      '<p class="warning-desc">Đối chiếu bản PDF để kiểm tra vị trí, khoảng cách và cách ngắt trang.</p>';
    els.warningsList.appendChild(li);
    return;
  }

  for (const w of warnings) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `warning-item severity-${w.severity || 'warn'}`;

    const badgeInfo = severityBadgeLabel(w.severity);
    const top = document.createElement('div');
    top.className = 'warning-top';

    const b1 = document.createElement('span');
    b1.className = `badge ${badgeInfo.cls}`;
    b1.textContent = badgeInfo.text;

    const b2 = document.createElement('span');
    b2.className = 'stat-chip';
    b2.textContent = `Trang ${w.pageNumber}`;

    const title = document.createElement('span');
    title.className = 'warning-title';
    title.textContent = w.title;

    top.append(b1, b2, title);

    const desc = document.createElement('p');
    desc.className = 'warning-desc';
    desc.textContent = w.detail;

    btn.append(top, desc);
    if (w.bbox) {
      btn.addEventListener('click', () => focusHighlightOnPreview(w.id));
    } else {
      btn.style.cursor = 'default';
    }
    li.appendChild(btn);
    els.warningsList.appendChild(li);
  }
}

function renderPdfPreview(analyzed, warnings) {
  els.pdfPreviewPages.innerHTML = '';
  els.pdfPaneInfo.textContent = `${analyzed.totalPages} trang`;

  const warningsByPage = new Map();
  for (const w of warnings) {
    if (!w.bbox) continue;
    if (!warningsByPage.has(w.pageNumber)) warningsByPage.set(w.pageNumber, []);
    warningsByPage.get(w.pageNumber).push(w);
  }

  for (const page of analyzed.pages) {
    const wrapper = document.createElement('div');
    wrapper.className = 'pdf-page-wrapper';
    wrapper.dataset.page = String(page.pageNumber);

    const tag = document.createElement('span');
    tag.className = 'pdf-page-tag';
    tag.textContent = `Trang ${page.pageNumber}/${analyzed.totalPages}`;

    // Clone canvas image so preview stays independent
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = page.previewCanvas.width;
    displayCanvas.height = page.previewCanvas.height;
    displayCanvas.getContext('2d').drawImage(page.previewCanvas, 0, 0);

    const overlay = document.createElement('div');
    overlay.className = 'pdf-highlight-layer';

    const pageWarnings = warningsByPage.get(page.pageNumber) || [];
    for (const w of pageWarnings) {
      const box = document.createElement('div');
      box.className = `pdf-highlight-box severity-${w.severity || 'warn'}`;
      box.dataset.warningId = String(w.id);
      box.title = `${w.title}: ${w.detail}`;

      const leftPct = Math.max(0, (w.bbox.x / page.widthPt) * 100);
      const topPct = Math.max(0, (w.bbox.y / page.heightPt) * 100);
      const widthPct = Math.min(100 - leftPct, Math.max(2, (w.bbox.w / page.widthPt) * 100));
      const heightPct = Math.min(100 - topPct, Math.max(1.8, (w.bbox.h / page.heightPt) * 100));

      box.style.left = `${leftPct.toFixed(2)}%`;
      box.style.top = `${topPct.toFixed(2)}%`;
      box.style.width = `${widthPct.toFixed(2)}%`;
      box.style.height = `${heightPct.toFixed(2)}%`;

      const labelTag = document.createElement('span');
      labelTag.className = 'pdf-highlight-tag';
      labelTag.textContent = w.title;
      box.appendChild(labelTag);

      box.addEventListener('click', () => {
        box.classList.remove('is-focused');
        void box.offsetWidth;
        box.classList.add('is-focused');
      });

      overlay.appendChild(box);
    }

    wrapper.append(displayCanvas, overlay, tag);
    els.pdfPreviewPages.appendChild(wrapper);
  }
}

function renderFallbackHtmlPreview(docModel, highlightIssues, keepPdfLines) {
  const host = document.createElement('div');
  host.className = 'word-preview-fallback';
  for (const page of docModel.pages) {
    const pageHeading = document.createElement('div');
    pageHeading.style.cssText = 'font-size:11px;color:#64748b;margin:8px 0;border-bottom:1px dashed #cbd5e1;';
    pageHeading.textContent = `Trang ${page.pageNumber} (Xem trước dự phòng)`;
    host.appendChild(pageHeading);

    for (const b of page.blocks) {
      if (b.type === 'paragraph') {
        const p = document.createElement('p');
        p.style.textAlign = b.alignment === 'both' ? 'justify' : b.alignment || 'left';
        for (const r of b.runs || []) {
          if (r.type === 'lineBreak') {
            p.append(keepPdfLines ? document.createElement('br') : r.space || '');
            continue;
          }
          if (r.type === 'tab') {
            const tabSp = document.createElement('span');
            tabSp.innerHTML = '&emsp;&emsp;';
            p.appendChild(tabSp);
            continue;
          }
          const sp = document.createElement('span');
          sp.textContent = r.text;
          if (r.bold) sp.style.fontWeight = '700';
          if (r.italic) sp.style.fontStyle = 'italic';
          if (r.underline) sp.style.textDecoration = 'underline';
          if (r.color && r.color !== '000000') sp.style.color = `#${r.color}`;
          if (highlightIssues && r.highlightIssue) sp.style.backgroundColor = '#fef08a';
          p.appendChild(sp);
        }
        host.appendChild(p);
      } else if (b.type === 'short-rule') {
        const hr = document.createElement('hr');
        hr.style.cssText = 'width:40%;margin:4px auto;border:0;border-top:1px solid #000;';
        host.appendChild(hr);
      }
    }
  }
  els.wordPreviewContainer.innerHTML = '';
  els.wordPreviewContainer.appendChild(host);
}

function fitWordPages() {
  const wrapper = els.wordPreviewContainer.querySelector('.docx-wrapper');
  const width = Math.min(640, wrapper?.clientWidth || 0);
  if (!width) return;
  for (const page of wrapper.querySelectorAll(':scope > section.docx')) {
    // Scale the whole rendered page. Setting max-width changes its usable text width.
    const originalWidth = page.offsetWidth;
    if (originalWidth) page.style.zoom = String(Math.min(1, width / originalWidth));
  }
}

const wordPaneResize = new ResizeObserver(fitWordPages);
wordPaneResize.observe(els.wordPreviewContainer);

function showPreviewPageNumbers(docModel) {
  const { pagination, footer } = docModel;
  if (!pagination || !footer) return;
  const pages = els.wordPreviewContainer.querySelectorAll('.docx-wrapper > section.docx');
  if (pages.length !== docModel.pages.length) return;
  pages.forEach((page, index) => {
    if (index === 0 && pagination.firstPageBlank) return;
    const existingFooter = page.querySelector('footer');
    if (existingFooter) existingFooter.hidden = true;
    const label = document.createElement('span');
    label.className = 'preview-page-number';
    label.textContent = `${footer.hasTrangWord ? 'Trang ' : ''}${pagination.startNumber + index}` +
      (footer.includeTotalPages ? `/${pages.length}` : '');
    label.style.fontFamily = footer.fontFamily || 'Times New Roman';
    label.style.fontSize = `${footer.fontSize}pt`;
    label.style.bottom = `${pagination.position.distance}pt`;
    if (footer.alignment === 'right') label.style.right = `${pagination.position.right}pt`;
    else if (footer.alignment === 'left') label.style.left = `${pagination.position.left}pt`;
    else {
      label.style.left = '50%';
      label.style.transform = 'translateX(-50%)';
    }
    page.appendChild(label);
  });
}

function applyPreviewSpacing(previewSpacing) {
  const used = new Map();
  for (const paragraph of els.wordPreviewContainer.querySelectorAll('section.docx article p')) {
    const spans = [...paragraph.children].filter((child) => child.tagName === 'SPAN' && child.textContent);
    const key = spans.map((span) => span.textContent).join('');
    const index = used.get(key) || 0;
    const spacing = previewSpacing.get(key)?.[index];
    if (!spacing || spacing.length !== spans.length) continue;
    used.set(key, index + 1);
    spans.forEach((span, i) => { span.style.letterSpacing = `${spacing[i] / 20}pt`; });
  }
}

async function renderWordPreview(output, docModel, highlightIssues, keepPdfLines) {
  els.wordPreviewContainer.innerHTML =
    '<p style="color:#475569;padding:16px;">Đang dựng bản xem trước Word (.docx)...</p>';
  try {
    if(window.pdfWorkerSource){
      renderFallbackHtmlPreview(docModel,highlightIssues,keepPdfLines);
      return;
    }
    const docxPreview = await getDocxPreview();
    els.wordPreviewContainer.innerHTML = '';
    await docxPreview.renderAsync(output.blob, els.wordPreviewContainer, null, {
      className: 'docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      breakPages: true,
      useBase64URL: true,
    });
    applyPreviewSpacing(output.previewSpacing);
    showPreviewPageNumbers(docModel);
    fitWordPages();
    els.wordPaneInfo.textContent = highlightIssues
      ? 'Đang bật tô sáng vùng cần kiểm tra'
      : 'Bản sạch (không tô sáng)';
  } catch (err) {
    console.warn('Không tải được docx-preview từ CDN, dùng bản xem trước HTML dự phòng:', err);
    renderFallbackHtmlPreview(docModel, highlightIssues, keepPdfLines);
  }
}

function setPreviewMode(mode) {
  els.previewGrid.classList.remove('view-both', 'view-pdf', 'view-word');
  els.previewGrid.classList.add(`view-${mode}`);
  for (const btn of els.tabButtons) {
    btn.classList.toggle('active', btn.dataset.view === mode);
  }
}

function prepareOutputs(state, keepPdfLines) {
  const { docModel } = state;
  const highlightedOut = buildDocx(docModel, { highlightIssues: true, keepPdfLines });
  const cleanOut = buildDocx(docModel, { highlightIssues: false, keepPdfLines });
  window.__lastConversion = {
    docModel,
    highlightedBytes: highlightedOut.bytes,
    cleanBytes: cleanOut.bytes,
    highlightedBlob: highlightedOut.blob,
    cleanBlob: cleanOut.blob,
    warnings: docModel.warnings,
  };
  return { ...state, highlightedOut, cleanOut, keepPdfLines };
}

const auto=document.querySelector('#auto');
const save=document.querySelector('#savePDF');
function resetOutput(){
  save.hidden=true; save.onclick=null; currentState=null;
  delete window.__lastConversion;
  for(const panel of [els.resultPanel,els.previewSection,els.progressPanel]) panel.classList.add('hidden');
  els.pdfPreviewPages.replaceChildren();
  els.wordPreviewContainer.replaceChildren();
}
async function processPdfBytes(arrayBuffer, originalFileName) {
  clearError();
  setBusy(true);

  const baseName = (originalFileName || 'tai-lieu.pdf').replace(/\.pdf$/i, '') || 'tai-lieu';
  const outputFileName = `${baseName}.docx`;
  const cleanFileName = `${baseName}-ban-sach.docx`;

  try {
    updateProgress(8, 'Đang mở tệp PDF...', `Tệp: ${originalFileName}`);

    const analyzed = await analyzePdf(arrayBuffer, ({ currentPage, totalPages, stage }) => {
      const pct = 10 + (currentPage / Math.max(1, totalPages)) * 55;
      updateProgress(pct, `Đang xử lý trang ${currentPage}/${totalPages}`, stage);
    });

    updateProgress(72, 'Đang tái tạo cấu trúc văn bản & bảng biểu...', 'Phân tích khối Nghị định 30, ô gộp và đoạn văn...');
    if(!analyzed.pages.some(p=>p.textItems.length || p.images.length)) throw Error('Không có nội dung để chuyển.');
    const docModel = reconstructDocument(analyzed);

    updateProgress(86, 'Đang tạo tệp Word (.docx)...', 'Đóng gói XML chuẩn OOXML và gắn vùng tô sáng cảnh báo...');
    currentState = prepareOutputs({ outputFileName, cleanFileName, docModel, analyzed }, els.keepPdfLines.checked);
    const useHighlight = els.toggleDocxHighlight.checked;

    els.resultFilename.textContent = outputFileName;
    renderStats(docModel.stats);
    renderWarnings(docModel.warnings);
    renderPdfPreview(analyzed, docModel.warnings);
    els.pdfPreviewPages.classList.toggle(
      'hide-highlights',
      !els.togglePreviewHighlight.checked
    );

    els.resultPanel.classList.remove('hidden');
    els.previewSection.classList.remove('hidden');

    updateProgress(95, 'Đang hiển thị xem trước song song...', 'So sánh PDF gốc và tệp Word (.docx)...');
    const activeOut = useHighlight ? currentState.highlightedOut : currentState.cleanOut;
    if(auto.checked) triggerBlobDownload(activeOut.blob,outputFileName);
    await renderWordPreview(activeOut, docModel, useHighlight, currentState.keepPdfLines);

    updateProgress(100, 'Chuyển đổi hoàn tất!', `Đã tạo ${outputFileName} (${docModel.stats.pageCount} trang).`);
  } catch (err) {
    console.error('Lỗi chuyển đổi PDF sang Word:', err);
    showError(`Không thể chuyển đổi tệp PDF: ${err.message || err}`);
    els.progressPanel.classList.add('hidden');
  } finally {
    setBusy(false);
  }
}

async function handleSelectedFile(file) {
  if (busy || !file) return;
  clearError();
  resetOutput();
  const isWord=/\.docx$/i.test(file.name);
  const isPdf =
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (!isPdf && !isWord) {
    showError('Vui lòng chọn đúng tệp PDF hoặc Word (.docx).');
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    showError(
      `Tệp vượt quá giới hạn 50 MB (kích thước hiện tại: ${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
    return;
  }
  setBusy(true);
  try{
    const buf=await file.arrayBuffer();
    if(!isWord) return await processPdfBytes(buf,file.name);
    updateProgress(25,'Đang tạo PDF từ chữ trong Word…',file.name);
    const blob=await wordPdf(buf);
    const name=file.name.replace(/\.docx$/i,'.pdf');
    save.onclick=()=>triggerBlobDownload(blob,name);
    save.hidden=false;
    save.textContent='Tải PDF';
    updateProgress(100,'Đã tạo '+name,'Bản chữ A4. Kiểm tra lại trước khi sử dụng.');
    if(auto.checked) save.click();
  }catch(e){
    els.progressPanel.classList.add('hidden');
    showError('Không xuất được tệp. '+e.message);
  }finally{setBusy(false)}
}

// Event Wiring
els.btnChoose.addEventListener('click', (e) => {
  e.stopPropagation();
  els.fileInput.click();
});

els.dropZone.addEventListener('click', (e) => {
  if (busy || e.target.closest('button')) return;
  els.fileInput.click();
});

els.dropZone.addEventListener('keydown', (e) => {
  if (!busy && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    els.fileInput.click();
  }
});

els.fileInput.addEventListener('change', () => {
  const file = els.fileInput.files?.[0];
  if (file) handleSelectedFile(file);
  els.fileInput.value = '';
});

els.dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  els.dropZone.classList.add('is-dragover');
});

els.dropZone.addEventListener('dragleave', () => {
  els.dropZone.classList.remove('is-dragover');
});

els.dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  els.dropZone.classList.remove('is-dragover');
  if(e.dataTransfer.files.length!==1) return showError('Hãy thả một tệp mỗi lần.');
  const file = e.dataTransfer?.files?.[0];
  if (file) handleSelectedFile(file);
});

els.btnSample.addEventListener('click', async (e) => {
  e.stopPropagation();
  resetOutput(); clearError();
  setBusy(true);
  try {
    updateProgress(4, 'Đang tạo tệp PDF mẫu Nghị định 30...', 'Khởi tạo thông báo hành chính 2 trang kèm bảng gộp ô và chữ ký/dấu đỏ...');
    const sampleBytes = await createSampleAdministrativePdf();
    await processPdfBytes(sampleBytes.buffer, 'Thong-bao-mau-ND30.pdf');
  } catch (err) {
    console.error('Lỗi tạo tệp mẫu:', err);
    showError(`Không tạo được tệp mẫu: ${err.message || err}`);
    setBusy(false);
  }
});

els.btnDownloadMain.addEventListener('click', () => {
  if (!currentState || busy) return;
  const out = els.toggleDocxHighlight.checked
    ? currentState.highlightedOut
    : currentState.cleanOut;
  triggerBlobDownload(out.blob, currentState.outputFileName);
});

els.btnDownloadClean.addEventListener('click', () => {
  if (!currentState || busy) return;
  triggerBlobDownload(currentState.cleanOut.blob, currentState.cleanFileName);
});

els.toggleDocxHighlight.addEventListener('change', async () => {
  if (!currentState || busy) return;
  const useHighlight = els.toggleDocxHighlight.checked;
  const out = useHighlight ? currentState.highlightedOut : currentState.cleanOut;
  setBusy(true);
  try {
    await renderWordPreview(out, currentState.docModel, useHighlight, currentState.keepPdfLines);
  } finally {
    setBusy(false);
  }
});

els.keepPdfLines.addEventListener('change', async () => {
  if (!currentState || busy) return;
  const previous = currentState;
  clearError();
  setBusy(true);
  try {
    currentState = prepareOutputs(previous, els.keepPdfLines.checked);
    const useHighlight = els.toggleDocxHighlight.checked;
    const out = useHighlight ? currentState.highlightedOut : currentState.cleanOut;
    await renderWordPreview(out, currentState.docModel, useHighlight, currentState.keepPdfLines);
  } catch (error) {
    els.keepPdfLines.checked = previous.keepPdfLines;
    currentState = previous;
    showError('Chưa tạo được bản Word theo cách xuống dòng đã chọn. ' + error.message);
  } finally {
    setBusy(false);
  }
});

els.togglePreviewHighlight.addEventListener('change', () => {
  els.pdfPreviewPages.classList.toggle(
    'hide-highlights',
    !els.togglePreviewHighlight.checked
  );
});

for (const btn of els.tabButtons) {
  btn.addEventListener('click', () => setPreviewMode(btn.dataset.view));
}

document.querySelector('main').removeAttribute('inert');
document.querySelector('#startup')?.remove();
