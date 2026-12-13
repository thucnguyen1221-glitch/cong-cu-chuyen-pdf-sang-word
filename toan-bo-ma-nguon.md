# Toàn bộ mã nguồn: Chuyển PDF sang Word – giữ nguyên định dạng

## Tệp `index.html`

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chuyển PDF sang Word – giữ nguyên định dạng</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <header class="app-header">
    <div class="container header-inner">
      <div class="header-title-wrap">
        <div class="brand-badge">OOXML • Nghị định 30/2020/NĐ-CP</div>
        <h1>Chuyển PDF sang Word – giữ nguyên định dạng</h1>
        <p class="subtitle">
          Tái tạo văn bản hành chính Việt Nam thành tệp <code>.docx</code> chỉnh sửa được:
          khối quốc hiệu, bảng gộp ô, danh sách, ảnh, chữ ký và tự động tô sáng vùng cần kiểm tra.
        </p>
      </div>
      <div class="privacy-pill" title="Toàn bộ quá trình đọc PDF và tạo tệp Word diễn ra ngay trên trình duyệt của bạn">
        <span class="dot-online" aria-hidden="true"></span>
        Xử lý 100% trong trình duyệt – Không gửi tệp đi đâu
      </div>
    </div>
  </header>

  <main class="container main-content">
    <!-- Upload Card -->
    <section class="card upload-card" aria-labelledby="upload-heading">
      <h2 id="upload-heading" class="sr-only">Tải lên tệp PDF</h2>

      <div
        id="drop-zone"
        class="drop-zone"
        tabindex="0"
        role="button"
        aria-label="Kéo thả tệp PDF vào đây hoặc nhấn để chọn tệp, tối đa 50 MB"
      >
        <div class="drop-icon" aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <path d="M12 18v-6"></path>
            <path d="m9 15 3-3 3 3"></path>
          </svg>
        </div>
        <div class="drop-text">
          <strong>Kéo thả tệp PDF vào đây</strong>
          <span>Hỗ trợ văn bản PDF và bản scan tiếng Việt (tối đa 50 MB)</span>
        </div>

        <div class="upload-actions">
          <button type="button" id="btn-choose-file" class="btn btn-primary">
            Chọn tệp PDF
          </button>
          <button type="button" id="btn-sample" class="btn btn-secondary">
            Thử với tệp mẫu
          </button>
        </div>
        <input id="file-input" type="file" accept="application/pdf,.pdf" hidden />
      </div>

      <div id="error-banner" class="alert alert-error hidden" role="alert"></div>
    </section>

    <!-- Progress Card -->
    <section id="progress-panel" class="card progress-card hidden" aria-live="polite">
      <div class="progress-header">
        <span id="progress-label" class="progress-label">Đang chuẩn bị...</span>
        <span id="progress-percent" class="progress-percent">0%</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progress-track">
        <div id="progress-bar" class="progress-bar" style="width: 0%"></div>
      </div>
      <p id="progress-detail" class="progress-detail">Đang khởi tạo trình phân tích PDF...</p>
    </section>

    <!-- Result Toolbar -->
    <section id="result-panel" class="card result-card hidden">
      <div class="result-top">
        <div class="file-meta">
          <div class="file-name-row">
            <span class="badge badge-success">Hoàn tất</span>
            <h2 id="result-filename" class="result-filename">van-ban.docx</h2>
          </div>
          <div id="result-stats" class="stats-row"></div>
        </div>

        <div class="download-actions">
          <button type="button" id="btn-download-main" class="btn btn-primary">
            Tải tệp Word
          </button>
          <button type="button" id="btn-download-clean" class="btn btn-outline">
            Tải bản sạch (không tô sáng)
          </button>
        </div>
      </div>

      <div class="highlight-controls">
        <label class="checkbox-label">
          <input type="checkbox" id="toggle-docx-highlight" checked />
          <span>
            <strong>Tô sáng (highlight vàng) &amp; gắn chú thích trong tệp Word</strong>
            những chỗ không tái tạo hoặc không chỉnh sửa trực tiếp được
          </span>
        </label>
        <label class="checkbox-label">
          <input type="checkbox" id="toggle-preview-highlight" checked />
          <span>Hiện khung tô sáng cảnh báo trên bản xem trước</span>
        </label>
      </div>
    </section>

    <!-- Warnings Panel -->
    <section id="warnings-panel" class="card warnings-card hidden" aria-labelledby="warnings-heading">
      <div class="section-heading-row">
        <div>
          <h2 id="warnings-heading">Danh sách cảnh báo &amp; chỗ cần kiểm tra</h2>
          <p class="section-sub">
            Bấm vào từng mục để phóng tới vị trí tương ứng trên bản PDF gốc. Các vùng này được đánh dấu vàng và gắn chú thích trong Word để bạn dễ rà soát.
          </p>
        </div>
        <span id="warning-count-badge" class="badge badge-warn">0 cảnh báo</span>
      </div>
      <ul id="warnings-list" class="warnings-list"></ul>
    </section>

    <!-- Side-by-Side Preview -->
    <section id="preview-section" class="card preview-card hidden" aria-labelledby="preview-heading">
      <div class="preview-toolbar">
        <div>
          <h2 id="preview-heading">Xem trước đối chiếu song song</h2>
          <p class="section-sub">So sánh từng trang PDF gốc (trái) với tệp Word <code>.docx</code> đã tạo (phải).</p>
        </div>
        <div class="mobile-preview-tabs" role="tablist" aria-label="Chế độ xem trước">
          <button type="button" class="tab-btn active" data-view="both">Song song</button>
          <button type="button" class="tab-btn" data-view="pdf">PDF gốc</button>
          <button type="button" class="tab-btn" data-view="word">Bản Word</button>
        </div>
      </div>

      <div id="preview-grid" class="preview-grid view-both">
        <div class="preview-pane pane-pdf">
          <div class="pane-header">
            <span class="pane-title">PDF gốc &amp; vùng đánh dấu</span>
            <span id="pdf-pane-info" class="pane-badge"></span>
          </div>
          <div id="pdf-preview-pages" class="pane-scroll"></div>
        </div>

        <div class="preview-pane pane-word">
          <div class="pane-header">
            <span class="pane-title">Bản Word (.docx) xem trước</span>
            <span id="word-pane-info" class="pane-badge">Có thể sửa chữ</span>
          </div>
          <div id="word-preview-container" class="pane-scroll word-preview-host"></div>
        </div>
      </div>
    </section>

    <!-- Technical & Method Comparison -->
    <section class="card info-card">
      <details>
        <summary class="details-summary">
          Thông tin kỹ thuật: Vì sao chọn chạy trên trình duyệt (Phương án A) &amp; khi nào cần máy chủ (Phương án B)
        </summary>
        <div class="details-body">
          <div class="method-grid">
            <div class="method-box">
              <h3>Phương án A – Chạy 100% trong trình duyệt (Đang sử dụng)</h3>
              <ul>
                <li><strong>Ưu điểm:</strong> Bảo mật tuyệt đối (tệp không rời khỏi máy), không tốn chi phí máy chủ, chạy ngay trên GitHub Pages / Netlify.</li>
                <li><strong>Công nghệ:</strong> <code>pdf.js</code> trích xuất chữ, tọa độ, màu, đường kẻ bảng và ảnh; engine bố cục dựng lại khối 2 cột Nghị định 30, bảng gộp ô và đoạn văn chảy tự nhiên; <code>fflate</code> nén chuẩn OOXML <code>.docx</code>; <code>tesseract.js</code> nhận dạng OCR tiếng Việt khi gặp trang scan.</li>
              </ul>
            </div>
            <div class="method-box">
              <h3>Phương án B – Máy chủ xử lý (<code>pdf2docx</code> / LibreOffice)</h3>
              <ul>
                <li><strong>Cải thiện được gì:</strong> Có quyền đọc đầy đủ bảng mã phông nhúng nội bộ (khi PDF thiếu <code>ToUnicode</code>), xử lý tốt hơn các trang dàn tạp chí nhiều cột phức tạp, hình vẽ vector chồng lớp, và OCR tốc độ cao hơn trên CPU máy chủ.</li>
                <li><strong>Đánh đổi:</strong> Phải thông báo rõ và tải tài liệu lên máy chủ, cần cơ chế tự động xóa tệp ngay sau khi chuyển xong và duy trì hạ tầng Cloud Run / Render.</li>
              </ul>
            </div>
          </div>
        </div>
      </details>
    </section>
  </main>

  <footer class="app-footer container">
    <p>Công cụ chuyển PDF sang Word (.docx) hỗ trợ chuẩn thể thức văn bản hành chính Việt Nam – chạy hoàn toàn phía trình duyệt.</p>
  </footer>

  <script type="module" src="./js/app.js"></script>
</body>
</html>
```

## Tệp `styles.css`

```css
:root {
  --bg: #f3f6fa;
  --surface: #ffffff;
  --surface-alt: #f8fafc;
  --border: #dbe2ec;
  --border-strong: #94a3b8;
  --navy: #1e3a5f;
  --navy-dark: #142843;
  --primary: #1d4ed8;
  --primary-hover: #1e40af;
  --text: #0f172a;
  --text-muted: #475569;
  --success-bg: #dcfce7;
  --success-text: #166534;
  --warn-bg: #fef3c7;
  --warn-border: #f59e0b;
  --warn-text: #92400e;
  --error-bg: #fee2e2;
  --error-border: #ef4444;
  --error-text: #991b1b;
  --radius: 12px;
  --shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  max-width: 100%;
  overflow-x: hidden;
  background-color: var(--bg);
  color: var(--text);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 15px;
  line-height: 1.5;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

.hidden {
  display: none !important;
}

.container {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 16px;
}

/* Header */
.app-header {
  background: linear-gradient(135deg, var(--navy-dark), var(--navy));
  color: #ffffff;
  padding: 20px 0;
  border-bottom: 3px solid #2563eb;
}

.header-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.header-title-wrap {
  flex: 1 1 520px;
  min-width: 0;
}

.brand-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: rgba(255, 255, 255, 0.14);
  color: #dbeafe;
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 8px;
}

.app-header h1 {
  margin: 0 0 6px;
  font-size: clamp(1.3rem, 2.5vw, 1.75rem);
  font-weight: 700;
  line-height: 1.25;
}

.subtitle {
  margin: 0;
  color: #dbeafe;
  font-size: 0.92rem;
}

.subtitle code {
  background: rgba(255, 255, 255, 0.15);
  padding: 1px 5px;
  border-radius: 4px;
  color: #ffffff;
}

.privacy-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(15, 23, 42, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.22);
  padding: 8px 14px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #ecfdf5;
  white-space: nowrap;
}

.dot-online {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 0 3px rgba(52, 211, 153, 0.25);
}

/* Main & Cards */
.main-content {
  padding-top: 20px;
  padding-bottom: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  padding: 18px;
  min-width: 0;
}

/* Upload Zone */
.drop-zone {
  border: 2px dashed #93c5fd;
  background: linear-gradient(180deg, #f8fbff 0%, #eff6ff 100%);
  border-radius: 10px;
  padding: 28px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s, transform 0.15s;
}

.drop-zone:hover,
.drop-zone:focus-visible {
  border-color: var(--primary);
  outline: none;
}

.drop-zone.is-dragover {
  border-color: var(--primary);
  background: #dbeafe;
  transform: scale(1.005);
}

.drop-icon {
  color: var(--primary);
}

.drop-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.drop-text strong {
  font-size: 1.08rem;
  color: var(--navy);
}

.drop-text span {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.upload-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 4px;
}

/* Buttons */
.btn {
  appearance: none;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 0.94rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background-color 0.15s, border-color 0.15s, box-shadow 0.15s;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-hover);
}

.btn-secondary {
  background: #ffffff;
  color: var(--navy);
  border-color: #cbd5e1;
}

.btn-secondary:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: var(--border-strong);
}

.btn-outline {
  background: #ffffff;
  color: var(--primary);
  border-color: #93c5fd;
}

.btn-outline:hover:not(:disabled) {
  background: #eff6ff;
}

/* Alerts */
.alert {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 8px;
  font-size: 0.92rem;
  border: 1px solid transparent;
}

.alert-error {
  background: var(--error-bg);
  border-color: var(--error-border);
  color: var(--error-text);
}

/* Progress */
.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.progress-label {
  font-weight: 700;
  color: var(--navy);
}

.progress-percent {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--primary);
}

.progress-track {
  height: 11px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #2563eb, #3b82f6);
  transition: width 0.2s ease;
}

.progress-detail {
  margin: 8px 0 0;
  font-size: 0.87rem;
  color: var(--text-muted);
}

/* Result Card */
.result-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border);
}

.file-meta {
  min-width: 0;
  flex: 1 1 320px;
}

.file-name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.result-filename {
  margin: 0;
  font-size: 1.08rem;
  word-break: break-word;
  color: var(--navy);
}

.stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stat-chip {
  font-size: 0.82rem;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  padding: 3px 10px;
  border-radius: 999px;
  color: var(--text-muted);
}

.download-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.highlight-controls {
  padding-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 16px 28px;
}

.checkbox-label {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 0.9rem;
  color: var(--text);
  cursor: pointer;
}

.checkbox-label input[type="checkbox"] {
  margin-top: 3px;
  width: 16px;
  height: 16px;
  accent-color: var(--primary);
  flex-shrink: 0;
}

/* Badges */
.badge {
  display: inline-flex;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
}

.badge-success {
  background: var(--success-bg);
  color: var(--success-text);
}

.badge-warn {
  background: var(--warn-bg);
  color: var(--warn-text);
  border: 1px solid #fcd34d;
}

.badge-danger {
  background: var(--error-bg);
  color: var(--error-text);
  border: 1px solid #fca5a5;
}

.badge-info {
  background: #e0f2fe;
  color: #075985;
  border: 1px solid #bae6fd;
}

/* Warnings Panel */
.section-heading-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 12px;
}

.section-heading-row h2,
.preview-toolbar h2 {
  margin: 0 0 4px;
  font-size: 1.08rem;
  color: var(--navy);
}

.section-sub {
  margin: 0;
  font-size: 0.87rem;
  color: var(--text-muted);
}

.warnings-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.warning-item {
  width: 100%;
  text-align: left;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-left: 4px solid var(--warn-border);
  border-radius: 8px;
  padding: 10px 12px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: background-color 0.15s, box-shadow 0.15s;
}

.warning-item:hover {
  background: #fef3c7;
  box-shadow: 0 1px 6px rgba(245, 158, 11, 0.2);
}

.warning-item.severity-high {
  background: #fef2f2;
  border-color: #fecaca;
  border-left-color: #ef4444;
}

.warning-item.severity-info {
  background: #f0f9ff;
  border-color: #bae6fd;
  border-left-color: #0284c7;
}

.warning-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
}

.warning-title {
  font-weight: 700;
  color: var(--text);
}

.warning-desc {
  margin: 0;
  font-size: 0.88rem;
  color: #334155;
}

/* Preview Section */
.preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.mobile-preview-tabs {
  display: inline-flex;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 3px;
  gap: 4px;
}

.tab-btn {
  appearance: none;
  border: none;
  background: transparent;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
}

.tab-btn.active {
  background: var(--primary);
  color: #ffffff;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;
}

.preview-grid.view-pdf {
  grid-template-columns: minmax(0, 1fr);
}

.preview-grid.view-pdf .pane-word {
  display: none;
}

.preview-grid.view-word {
  grid-template-columns: minmax(0, 1fr);
}

.preview-grid.view-word .pane-pdf {
  display: none;
}

.preview-pane {
  border: 1px solid var(--border);
  border-radius: 10px;
  background: #e2e8f0;
  overflow: hidden;
  min-width: 0;
}

.pane-header {
  background: var(--surface-alt);
  border-bottom: 1px solid var(--border);
  padding: 10px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.pane-title {
  font-weight: 700;
  font-size: 0.92rem;
  color: var(--navy);
}

.pane-badge {
  font-size: 0.78rem;
  color: var(--text-muted);
  background: #ffffff;
  border: 1px solid var(--border);
  padding: 2px 8px;
  border-radius: 999px;
}

.pane-scroll {
  max-height: 76vh;
  overflow-y: auto;
  overflow-x: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

/* PDF Page Canvas + Overlay */
.pdf-page-wrapper {
  position: relative;
  flex-shrink: 0;
  width: 100%;
  max-width: 640px;
  background: #ffffff;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.14);
  border-radius: 2px;
  overflow: hidden;
}

.pdf-page-wrapper canvas {
  display: block;
  width: 100%;
  height: auto;
}

.pdf-page-tag {
  position: absolute;
  top: 6px;
  right: 6px;
  background: rgba(15, 23, 42, 0.72);
  color: #ffffff;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 4px;
  pointer-events: none;
  z-index: 3;
}

.pdf-highlight-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}

.hide-highlights .pdf-highlight-layer {
  display: none;
}

.pdf-highlight-box {
  position: absolute;
  background: rgba(250, 204, 21, 0.28);
  border: 2px solid #d97706;
  border-radius: 3px;
  pointer-events: auto;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.pdf-highlight-box.severity-high {
  background: rgba(248, 113, 113, 0.24);
  border-color: #dc2626;
}

.pdf-highlight-box.severity-info {
  background: rgba(56, 189, 248, 0.2);
  border-color: #0284c7;
}

.pdf-highlight-tag {
  position: absolute;
  top: -19px;
  left: -2px;
  background: #b45309;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.3;
  padding: 1px 6px;
  border-radius: 3px;
  white-space: nowrap;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pdf-highlight-box.severity-high .pdf-highlight-tag {
  background: #b91c1c;
}

.pdf-highlight-box.severity-info .pdf-highlight-tag {
  background: #0369a1;
}

.pdf-highlight-box.is-focused {
  animation: pulseFocus 1.4s ease-in-out 2;
  box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.45);
  z-index: 5;
}

@keyframes pulseFocus {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.025);
  }
}

/* Word preview host */
.word-preview-host {
  align-items: stretch;
}

.word-preview-host .docx-wrapper {
  background: transparent !important;
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.word-preview-host .docx-wrapper > section.docx {
  max-width: 100% !important;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.14) !important;
  margin: 0 !important;
}

.preview-grid.view-both .word-preview-host .docx-wrapper > section.docx {
  zoom: 0.78;
}

.word-preview-fallback {
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  background: #ffffff;
  padding: 24px;
  border-radius: 4px;
  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.14);
}

/* Info card */
.details-summary {
  cursor: pointer;
  font-weight: 700;
  color: var(--navy);
  font-size: 0.96rem;
}

.details-body {
  margin-top: 14px;
}

.method-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.method-box {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px 14px;
}

.method-box h3 {
  margin: 0 0 8px;
  font-size: 0.95rem;
  color: var(--navy);
}

.method-box ul {
  margin: 0;
  padding-left: 18px;
  font-size: 0.88rem;
  color: #334155;
}

.method-box li + li {
  margin-top: 6px;
}

.app-footer {
  padding-bottom: 28px;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.84rem;
}

@media (max-width: 680px) {
  .preview-grid.view-both {
    grid-template-columns: minmax(0, 1fr);
  }
  .method-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .container {
    padding: 0 10px;
  }
  .card {
    padding: 14px;
  }
  .privacy-pill {
    white-space: normal;
  }
  .download-actions {
    width: 100%;
  }
  .download-actions .btn {
    flex: 1 1 auto;
  }
  .pane-scroll {
    padding: 8px;
    max-height: 68vh;
  }
}
```

## Tệp `js/app.js`

```javascript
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
  els.btnChoose.disabled = isBusy;
  els.btnSample.disabled = isBusy;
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
      '<div class="warning-top"><span class="warning-title">Không phát hiện vùng lỗi hoặc phần tử bị khóa.</span></div>' +
      '<p class="warning-desc">Toàn bộ văn bản và bảng biểu đã được dựng lại dưới dạng có thể chỉnh sửa trong Word.</p>';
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

function renderFallbackHtmlPreview(docModel, highlightIssues) {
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

async function renderWordPreview(blob, docModel, highlightIssues) {
  els.wordPreviewContainer.innerHTML =
    '<p style="color:#475569;padding:16px;">Đang dựng bản xem trước Word (.docx)...</p>';
  try {
    const docxPreview = await getDocxPreview();
    els.wordPreviewContainer.innerHTML = '';
    await docxPreview.renderAsync(blob, els.wordPreviewContainer, null, {
      className: 'docx',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      breakPages: true,
      useBase64URL: true,
    });
    els.wordPaneInfo.textContent = highlightIssues
      ? 'Đang bật tô sáng vùng cần kiểm tra'
      : 'Bản sạch (không tô sáng)';
  } catch (err) {
    console.warn('Không tải được docx-preview từ CDN, dùng bản xem trước HTML dự phòng:', err);
    renderFallbackHtmlPreview(docModel, highlightIssues);
  }
}

function setPreviewMode(mode) {
  els.previewGrid.classList.remove('view-both', 'view-pdf', 'view-word');
  els.previewGrid.classList.add(`view-${mode}`);
  for (const btn of els.tabButtons) {
    btn.classList.toggle('active', btn.dataset.view === mode);
  }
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
    const docModel = reconstructDocument(analyzed);

    updateProgress(86, 'Đang tạo tệp Word (.docx)...', 'Đóng gói XML chuẩn OOXML và gắn vùng tô sáng cảnh báo...');
    const highlightedOut = buildDocx(docModel, { highlightIssues: true });
    const cleanOut = buildDocx(docModel, { highlightIssues: false });

    const useHighlight = els.toggleDocxHighlight.checked;
    currentState = {
      outputFileName,
      cleanFileName,
      docModel,
      analyzed,
      highlightedOut,
      cleanOut,
    };

    window.__lastConversion = {
      docModel,
      highlightedBytes: highlightedOut.bytes,
      cleanBytes: cleanOut.bytes,
      highlightedBlob: highlightedOut.blob,
      cleanBlob: cleanOut.blob,
      warnings: docModel.warnings,
    };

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
    const activeOut = useHighlight ? highlightedOut : cleanOut;
    await renderWordPreview(activeOut.blob, docModel, useHighlight);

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
  if (!file) return;
  clearError();
  const isPdf =
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (!isPdf) {
    showError('Vui lòng chọn đúng tệp định dạng PDF (.pdf).');
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    showError(
      `Tệp vượt quá giới hạn 50 MB (kích thước hiện tại: ${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
    return;
  }
  const buf = await file.arrayBuffer();
  await processPdfBytes(buf, file.name);
}

// Event Wiring
els.btnChoose.addEventListener('click', (e) => {
  e.stopPropagation();
  els.fileInput.click();
});

els.dropZone.addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  els.fileInput.click();
});

els.dropZone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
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
  const file = e.dataTransfer?.files?.[0];
  if (file) handleSelectedFile(file);
});

els.btnSample.addEventListener('click', async (e) => {
  e.stopPropagation();
  clearError();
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
  if (!currentState) return;
  const out = els.toggleDocxHighlight.checked
    ? currentState.highlightedOut
    : currentState.cleanOut;
  triggerBlobDownload(out.blob, currentState.outputFileName);
});

els.btnDownloadClean.addEventListener('click', () => {
  if (!currentState) return;
  triggerBlobDownload(currentState.cleanOut.blob, currentState.cleanFileName);
});

els.toggleDocxHighlight.addEventListener('change', async () => {
  if (!currentState) return;
  const useHighlight = els.toggleDocxHighlight.checked;
  const out = useHighlight ? currentState.highlightedOut : currentState.cleanOut;
  await renderWordPreview(out.blob, currentState.docModel, useHighlight);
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
```

## Tệp `js/pdf-analyzer.js`

```javascript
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
```

## Tệp `js/layout-engine.js`

```javascript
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
```

## Tệp `js/ooxml-writer.js`

```javascript
import * as fflate from 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';

const PT_TO_TWIP = 20;
const PT_TO_EMU = 12700;

function ptToTwips(pt) {
  return Math.max(0, Math.round((pt || 0) * PT_TO_TWIP));
}

function ptToEmu(pt) {
  return Math.max(12700, Math.round((pt || 10) * PT_TO_EMU));
}

function escapeXml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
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

function buildRunXml(run, highlightIssues) {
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

function buildDiagnosticBadgeRunXml(labelText) {
  const safe = escapeXml(` [${labelText}]`);
  return (
    `<w:r><w:rPr>` +
    `<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>` +
    `<w:b/>` +
    `<w:color w:val="92400E"/>` +
    `<w:sz w:val="18"/><w:szCs w:val="18"/>` +
    `<w:highlight w:val="yellow"/>` +
    `<w:lang w:val="vi-VN"/>` +
    `</w:rPr><w:t xml:space="preserve">${safe}</w:t></w:r>`
  );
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
    `<w:spacing w:before="20" w:after="60" w:line="40" w:lineRule="exact"/>` +
    `<w:ind w:left="${ptToTwips(leftInd)}" w:right="${ptToTwips(rightInd)}"/>` +
    `</w:pPr></w:p>`
  );
}

export function buildDocx(docModel, { highlightIssues = true } = {}) {
  const warningsById = new Map();
  for (const w of docModel.warnings || []) {
    warningsById.set(w.id, w);
  }

  const usedComments = [];
  const warningToCommentId = new Map();
  const ensureCommentId = (warningId) => {
    if (!highlightIssues || !warningId) return null;
    if (warningToCommentId.has(warningId)) {
      return warningToCommentId.get(warningId);
    }
    const w = warningsById.get(warningId);
    if (!w) return null;
    const cid = usedComments.length + 1;
    warningToCommentId.set(warningId, cid);
    usedComments.push({
      id: cid,
      text: `[Trang ${w.pageNumber}] ${w.title}: ${w.detail}`,
    });
    return cid;
  };

  const mediaFiles = []; // { fileName, rId, bytes }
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
      const commentId = ensureCommentId(block.warningId);
      let inner = buildImageDrawingXml(rId, docPrId, block.image);
      if (highlightIssues && block.warningId) {
        const w = warningsById.get(block.warningId);
        const badgeText = w?.kind === 'vector-graphic'
          ? 'Cần kiểm tra: Chữ ký/con dấu dạng ảnh (không sửa nét vẽ)'
          : 'Cần kiểm tra: Hình ảnh nhúng';
        inner += buildDiagnosticBadgeRunXml(badgeText);
      }
      if (commentId) {
        inner = buildCommentAnchorPair(commentId, inner);
      }
      return (
        `<w:p><w:pPr><w:spacing w:before="40" w:after="60"/><w:jc w:val="${jc}"/></w:pPr>` +
        `${inner}</w:p>`
      );
    }

    if (block.type === 'paragraph') {
      let pPr = '';
      if (block.listKind === 'bullet') {
        pPr += '<w:pStyle w:val="ListParagraph"/>';
        pPr += '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>';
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
        .map((r) => buildRunXml(r, highlightIssues))
        .join('');
      const commentId = ensureCommentId(block.warningId);
      if (commentId) {
        runsXml = buildCommentAnchorPair(commentId, runsXml);
      }

      return `<w:p><w:pPr>${pPr}</w:pPr>${runsXml}</w:p>`;
    }

    if (block.type === 'table') {
      const totalWidthTw = ptToTwips(block.widthPt);
      const gridColsXml = (block.colWidthsPt || [])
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
          `<w:top w:val="single" w:sz="6" w:space="0" w:color="334155"/>` +
          `<w:left w:val="single" w:sz="6" w:space="0" w:color="334155"/>` +
          `<w:bottom w:val="single" w:sz="6" w:space="0" w:color="334155"/>` +
          `<w:right w:val="single" w:sz="6" w:space="0" w:color="334155"/>` +
          `<w:insideH w:val="single" w:sz="4" w:space="0" w:color="475569"/>` +
          `<w:insideV w:val="single" w:sz="4" w:space="0" w:color="475569"/>` +
          `</w:tblBorders>`;
      }

      const cellPad = block.isDecree30Block ? '60' : '80';
      const tblPr =
        `<w:tblPr>` +
        `<w:tblW w:w="${totalWidthTw}" w:type="dxa"/>` +
        `<w:jc w:val="center"/>` +
        tblBordersXml +
        `<w:tblLayout w:type="fixed"/>` +
        `<w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="${cellPad}" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="${cellPad}" w:type="dxa"/></w:tblCellMar>` +
        `</w:tblPr>`;

      const rowsXml = (block.rows || [])
        .map((row) => {
          const cellsXml = row
            .map((cell) => {
              let spanWidthPt = 0;
              for (let k = 0; k < (cell.colSpan || 1); k += 1) {
                spanWidthPt += (block.colWidthsPt || [])[cell.colIndex + k] || 80;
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

              const innerBlocksXml = (cell.blocks || []).map(renderBlock).join('');
              const safeContent = innerBlocksXml || '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>';
              return `<w:tc><w:tcPr>${tcPr}</w:tcPr>${safeContent}</w:tc>`;
            })
            .join('');
          return `<w:tr>${cellsXml}</w:tr>`;
        })
        .join('');

      let out = `<w:tbl>${tblPr}<w:tblGrid>${gridColsXml}</w:tblGrid>${rowsXml}</w:tbl>`;
      if (highlightIssues && block.warningId) {
        const cid = ensureCommentId(block.warningId);
        const w = warningsById.get(block.warningId);
        const label = w?.title || 'Bảng cần kiểm tra lại cấu trúc';
        let notePara = buildDiagnosticBadgeRunXml(label);
        if (cid) notePara = buildCommentAnchorPair(cid, notePara);
        out += `<w:p><w:pPr><w:spacing w:before="20" w:after="60"/></w:pPr>${notePara}</w:p>`;
      }
      return out;
    }

    return '';
  };

  // Build header & footer parts if present
  const hasHeader = Boolean(docModel.header && docModel.header.text);
  const hasFooter = Boolean(docModel.footer);

  // Build document body across pages
  const bodyChunks = [];
  const pages = docModel.pages || [];

  const buildSectPr = (page, includeHeaderFooterRefs, isLastSection) => {
    const orientAttr = page.orientation === 'landscape' ? ' w:orient="landscape"' : '';
    const m = page.margins || { top: 57, bottom: 57, left: 85, right: 43 };
    let xml = '<w:sectPr>';
    if (includeHeaderFooterRefs) {
      if (hasHeader) xml += '<w:headerReference w:type="default" r:id="rIdHdr1"/>';
      if (hasFooter) xml += '<w:footerReference w:type="default" r:id="rIdFtr1"/>';
    }
    if (!isLastSection) {
      xml += '<w:type w:val="nextPage"/>';
    }
    xml += `<w:pgSz w:w="${ptToTwips(page.widthPt)}" w:h="${ptToTwips(page.heightPt)}"${orientAttr}/>`;
    xml += `<w:pgMar w:top="${ptToTwips(m.top)}" w:right="${ptToTwips(m.right)}" w:bottom="${ptToTwips(m.bottom)}" w:left="${ptToTwips(m.left)}" w:header="450" w:footer="450" w:gutter="0"/>`;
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

  // Relationships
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
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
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
    `<Application>PDF sang Word Client OOXML</Application>` +
    `</Properties>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:docDefaults><w:rPrDefault><w:rPr>` +
    `<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>` +
    `<w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/>` +
    `</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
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
    `<w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word/2013/wordml" w:val="15"/></w:compat>` +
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
```

## Tệp `js/sample-pdf.js`

```javascript
import { PDFDocument, rgb } from 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
import fontkit from 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm';

const FONT_URLS = {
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

async function fetchFirstAvailableFont(urls) {
  let lastErr = null;
  for (const url of urls) {
    try {
      const resp = await fetch(url);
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
```

## Tệp `README.md`

````markdown
# Chuyển PDF sang Word – giữ nguyên định dạng

- **Kho lưu trữ GitHub công khai:** <https://github.com/thucnguyen1221-glitch/cong-cu-chuyen-pdf-sang-word>
- **Bản chạy trực tuyến (GitHub Pages):** <https://thucnguyen1221-glitch.github.io/cong-cu-chuyen-pdf-sang-word/>

Ứng dụng web tiếng Việt chạy hoàn toàn trên trình duyệt (HTML, CSS, JavaScript ES Modules qua CDN jsDelivr, không cần bước build) để chuyển tệp `.pdf` sang `.docx` chuẩn OOXML, hỗ trợ thể thức văn bản hành chính Việt Nam theo **Nghị định 30/2020/NĐ-CP**, đồng thời **tô sáng (highlight) và gắn chú thích rõ ràng** những vùng không thể tái tạo hoặc chỉnh sửa trực tiếp (chữ ký tay/con dấu vector, trang scan OCR, lỗi bảng mã phông, bảng không viền suy luận...).

## 1. Cách chạy trên máy cá nhân

Mở Terminal tại thư mục dự án và chạy:

```bash
python3 -m http.server 8123
```

Sau đó truy cập: <http://localhost:8123>

> Lưu ý: Không mở trực tiếp `index.html` bằng `file://` vì trình duyệt chặn ES Modules (`<script type="module">`) do chính sách CORS.

## 2. Đưa lên GitHub Pages hoặc Netlify

- **GitHub Pages:** Đẩy toàn bộ thư mục lên nhánh `main` -> vào **Settings → Pages** -> chọn **Deploy from a branch (`main` / `/root`)**. Không cần build.
- **Netlify:** Kéo thả toàn bộ thư mục vào **Netlify Drop** hoặc kết nối repo Git (để trống Build command, Publish directory là `.`).

## 3. So sánh Phương án A (đã cài đặt) và Phương án B

| Tiêu chí | Phương án A (100% trình duyệt – đang dùng) | Phương án B (Máy chủ `pdf2docx` / LibreOffice) |
| --- | --- | --- |
| **Bảo mật dữ liệu** | Tệp PDF không rời khỏi máy người dùng | Phải gửi tệp lên máy chủ, cần thông báo và xóa ngay sau khi xong |
| **Chi phí vận hành** | 0 đồng (GitHub Pages / Netlify) | Cần Cloud Run / Render / VPS |
| **Chất lượng bố cục phức tạp** | Rất tốt với văn bản hành chính, bảng kẻ khung, khối 2 cột NĐ 30 | Tốt hơn với dàn tạp chí nhiều cột chồng lớp, phông nhúng thiếu `ToUnicode`, OCR tốc độ cao |

## 4. Mức độ giữ nguyên định dạng (Trung thực & có kiểm chứng)

| Loại định dạng | Mức độ giữ | Cơ chế & lý do |
| --- | --- | --- |
| **Khổ giấy, hướng trang, lề trang, ngắt trang** | Giữ được hoàn toàn | Đọc kích thước trang PDF (pt -> twips), tự suy luận lề trang và chèn ngắt trang / `sectPr` khi đổi khổ hoặc hướng. |
| **Chữ tiếng Việt có dấu Unicode** | Giữ được hoàn toàn (với PDF chuẩn) / Một phần (nếu thiếu `ToUnicode`) | Chuẩn hóa Unicode NFC, ghép dấu tách rời; nếu gặp ký tự lỗi mã hóa (`\uFFFD`/PUA) sẽ **tô vàng và gắn chú thích** cảnh báo. |
| **Phông, cỡ chữ, đậm, nghiêng, gạch chân, màu** | Giữ được một phần – rất cao | Ánh xạ về phông Word chuẩn (`Times New Roman`, `Arial`, `Calibri`, `Courier New`) khi phông gốc không cài trên máy và ghi chú danh sách phông đã thay thế. |
| **Đoạn văn chảy tự nhiên, căn lề, thụt đầu dòng, giãn dòng** | Giữ được hoàn toàn (văn bản thường) | Không bọc từng dòng vào Text Box; gom dòng theo khoảng cách và mép phải để suy luận căn trái/giữa/phải/đều hai bên. |
| **Khối 2 cột Nghị định 30 (Quốc hiệu, Số/Ngày, Nơi nhận/Chữ ký)** | Giữ được hoàn toàn | Tự động nhận diện khối đối xứng đầu và cuối trang để dựng bảng 2 cột không viền; giữ nguyên đường kẻ ngắn dưới tiêu ngữ và trích yếu. |
| **Bảng có đường kẻ khung & ô gộp (`colSpan`, `rowSpan`)** | Giữ được hoàn toàn (với đường kẻ vector chuẩn) | Phân tích giao điểm nét ngang/dọc để dựng lưới ô, `w:gridSpan` và `w:vMerge`, giữ màu nền ô và độ rộng cột. |
| **Bảng không có đường kẻ viền** | Giữ được một phần | Suy luận từ các cột chữ thẳng hàng (`>= 3` hàng) thành bảng không viền và **đánh dấu cảnh báo** để người dùng kiểm tra độ rộng cột. |
| **Hình ảnh nhúng** | Giữ được hoàn toàn (vị trí & kích thước) | Trích xuất PNG giữ nguyên kích thước; gắn nhãn cảnh báo rằng chữ nằm trong ảnh (nếu có) không sửa trực tiếp được. |
| **Chữ ký tay, con dấu đỏ (nét vector)** | Giữ được một phần (dạng ảnh PNG) | Gom cụm đường cong/nét vẽ vector chữ ký & dấu đỏ thành ảnh PNG đặt đúng ô chữ ký; **tô sáng & gắn chú thích** vì không thể sửa nét vẽ trực tiếp trong Word. |
| **Danh sách gạch đầu dòng & đánh số** | Giữ được hoàn toàn / Một phần | Gạch đầu dòng chuẩn chuyển thành `<w:numPr>` của Word; danh sách đánh số (`1.`, `a)`) giữ nguyên ký hiệu với thụt lề treo để tránh Word tự nhảy lại số sai thứ tự. |
| **Đầu trang, chân trang, số trang** | Giữ được một phần – cao | Tách header/footer lặp lại và chuyển số trang dạng `Trang 1/2` thành trường động `PAGE` / `NUMPAGES` của Word. |
| **PDF dạng ảnh scan** | Giữ được một phần (OCR) | Tự động gọi `tesseract.js` (`vie`) khi trang không có lớp chữ; **tô sáng toàn trang và cảnh báo** vì OCR có thể nhận nhầm dấu và không giữ đúng phông gốc. |

## 5. Cách tự kiểm tra

1. Bấm **"Thử với tệp mẫu"** trên trang web -> chờ xử lý xong 2/2 trang -> đối chiếu trực tiếp khung **PDF gốc** (trái) và **Bản Word** (phải).
2. Tải về cả bản có tô sáng (`Thong-bao-mau-ND30.docx`) và bản sạch (`Thong-bao-mau-ND30-ban-sach.docx`), mở bằng Microsoft Word / LibreOffice Writer để kiểm tra khối Quốc hiệu, bảng gộp ô, ô chữ ký có ảnh con dấu/chữ ký và khung Comment bên lề.
3. Kiểm tra XML bên trong `.docx` hợp lệ:
   ```bash
   unzip -q Thong-bao-mau-ND30.docx -d /tmp/docx_check
   find /tmp/docx_check -name "*.xml" -o -name "*.rels" | xargs xmllint --noout
   ```
4. Mở **DevTools → Console** kiểm tra trang không phát sinh lỗi JavaScript.
````
