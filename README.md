# Chuyển PDF ↔ Word

[Mở ứng dụng](https://thucnguyen1221-glitch.github.io/cong-cu-chuyen-pdf-sang-word/)

Thả một PDF hoặc DOCX (tối đa 50 MB). PDF sang DOCX mặc định giữ điểm xuống dòng và tải bản sạch. Có thể bật tô sáng để tải bản có ghi chú. Kiểm tra chữ số, dấu tiếng Việt, chữ ký, bảng và trang scan. OCR tự chạy khi không có lớp chữ. Tách nhỏ nếu trang quá lớn hoặc trình duyệt thiếu bộ nhớ.

DOCX sang PDF hỗ trợ đoạn văn, cỡ chữ, đậm/nghiêng trực tiếp, ảnh PNG/JPEG nhúng và bảng đơn giản. Dàn lại bằng phông thay thế. Đầu chân trang, số tự động, mục lục, hộp chữ, chữ ký số, bố cục phức tạp và kiểu chữ kế thừa có thể bị bỏ qua hoặc thay đổi. Khi cần bản in chính xác, dùng Export PDF trong Word.

Chọn hoặc thả tệp để xử lý và tải ngay trên máy. Có thể bỏ chọn tải tự động, hoặc dùng nút tải trong kết quả nếu trình duyệt chặn. Tệp người dùng được xử lý trong trình duyệt. Trang trực tuyến cần tải thư viện CDN.

## Cài đặt và nhúng

- Bấm **Tải ứng dụng HTML ngoại tuyến** cuối trang khi có mạng. Sau đó mở tệp HTML đã tạo bằng Chrome hoặc Edge. Không dùng riêng index.html của mã nguồn.
- Có thể cài bằng menu trình duyệt nếu hỗ trợ PWA. Để chắc chắn dùng được khi mất mạng, hãy tải bản HTML.
- Ưu tiên liên kết mở tab mới. Nếu nhúng iframe, nền tảng phải cho phép script và tải tệp.

```html
<a href="https://thucnguyen1221-glitch.github.io/cong-cu-chuyen-pdf-sang-word/" target="_blank" rel="noopener">Chuyển PDF ↔ Word</a>
<iframe src="https://thucnguyen1221-glitch.github.io/cong-cu-chuyen-pdf-sang-word/" title="Chuyển PDF ↔ Word" width="100%" height="900" loading="lazy"></iframe>
```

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
| **Chất lượng bố cục phức tạp** | Hỗ trợ văn bản hành chính, bảng kẻ khung, khối 2 cột NĐ 30 | Tốt hơn với dàn tạp chí nhiều cột chồng lớp, phông nhúng thiếu `ToUnicode`, OCR tốc độ cao |

## 4. Mức độ giữ nguyên định dạng (Trung thực & có kiểm chứng)

| Loại định dạng | Mức độ giữ | Cơ chế & lý do |
| --- | --- | --- |
| **Khổ giấy, hướng trang, lề trang, ngắt trang** | Giữ khổ và hướng, suy luận lề | Đọc kích thước PDF và chèn ngắt trang ở vị trí tương ứng. Word có thể phát sinh trang mới nếu nội dung tràn. |
| **Chữ tiếng Việt có dấu Unicode** | Giữ được hoàn toàn (với PDF chuẩn) / Một phần (nếu thiếu `ToUnicode`) | Chuẩn hóa Unicode NFC, ghép dấu tách rời; nếu gặp ký tự lỗi mã hóa (`\uFFFD`/PUA) sẽ **tô vàng và gắn chú thích** cảnh báo. |
| **Phông, cỡ chữ, đậm, nghiêng, gạch chân, màu** | Giữ được một phần | Ánh xạ về phông Word chuẩn (`Times New Roman`, `Arial`, `Calibri`, `Courier New`) khi phông gốc không cài trên máy và ghi chú danh sách phông đã thay thế. |
| **Đoạn văn, căn lề, thụt đầu dòng và xuống dòng** | Tái tạo từ lớp chữ và tọa độ PDF | Mặc định giữ các điểm xuống dòng nhận diện được và dùng độ rộng, khoảng cách dòng đo từ PDF. Bỏ chọn **Giữ xuống dòng theo PDF** để Word tự dàn dòng. Phông thay thế, trang scan và bố cục phức tạp vẫn có thể làm thay đổi cách hiển thị. |
| **Dòng ngày và hai khối ký của hợp đồng** | Tái tạo vị trí từ lớp chữ | Dòng địa danh, ngày tháng nhận diện được sẽ căn theo lề phải gốc. Hai nhãn đại diện nằm cùng hàng sẽ được đặt trong hai ô không viền, theo vị trí trong PDF. |
| **Khối 2 cột Nghị định 30 (Quốc hiệu, Số/Ngày, Nơi nhận/Chữ ký)** | Giữ được hoàn toàn | Tự động nhận diện khối đối xứng đầu và cuối trang để dựng bảng 2 cột không viền; giữ nguyên đường kẻ ngắn dưới tiêu ngữ và trích yếu. |
| **Bảng có đường kẻ khung & ô gộp (`colSpan`, `rowSpan`)** | Giữ được hoàn toàn (với đường kẻ vector chuẩn) | Phân tích giao điểm nét ngang/dọc để dựng lưới ô, `w:gridSpan` và `w:vMerge`, giữ màu nền ô và độ rộng cột. |
| **Bảng không có đường kẻ viền** | Giữ được một phần | Suy luận từ các cột chữ thẳng hàng (`>= 3` hàng) thành bảng không viền và **đánh dấu cảnh báo** để người dùng kiểm tra độ rộng cột. |
| **Hình ảnh nhúng** | Giữ được hoàn toàn (vị trí & kích thước) | Trích xuất PNG giữ nguyên kích thước; gắn nhãn cảnh báo rằng chữ nằm trong ảnh (nếu có) không sửa trực tiếp được. |
| **Chữ ký tay, con dấu đỏ (nét vector)** | Giữ được một phần (dạng ảnh PNG) | Gom cụm đường cong/nét vẽ vector chữ ký & dấu đỏ thành ảnh PNG đặt đúng ô chữ ký; **tô sáng & gắn chú thích** vì không thể sửa nét vẽ trực tiếp trong Word. |
| **Danh sách gạch đầu dòng & đánh số** | Giữ được hoàn toàn / Một phần | Gạch đầu dòng chuẩn chuyển thành `<w:numPr>` của Word; danh sách đánh số (`1.`, `a)`) giữ nguyên ký hiệu với thụt lề treo để tránh Word tự nhảy lại số sai thứ tự. |
| **Đầu trang, chân trang, số trang** | Giữ được một phần | Tách header/footer lặp lại. Dãy số trang liên tiếp ở chân trang được chuyển thành trường `PAGE` của Word, kể cả tài liệu bỏ số trên trang đầu. |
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

[Xem nguồn Chính phủ, danh sách mẫu và phạm vi kiểm thử](Kiem-thu.md)
