# Kiểm thử Word, PDF và thể thức văn bản

## Nguồn đối chiếu
- [Cổng thông tin Chính phủ, Nghị định 30/2020/NĐ-CP](https://vanban.chinhphu.vn/?docid=199378&pageid=27160), [bản ký](https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf).
- [Công báo 283 + 284 ngày 17-3-2020](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2020/3/30858/30246-1-2020283-28430-2020-nd-cp.pdf#page=47). Phụ lục I quy định kỹ thuật trình bày. Phụ lục III cung cấp mẫu. Các trang tách theo số trang PDF (trang in lớn hơn một đơn vị).

| Mẫu | Trang PDF | Nội dung |
|---|---:|---|
|1.1|47|Nghị quyết cá biệt|
|1.2|48|Quyết định quy định trực tiếp|
|1.3|49|Quyết định quy định gián tiếp, chỉ trang quyết định|
|1.4|52|Văn bản có tên loại|
|1.5|53|Công văn|
|1.6|54|Công điện|
|1.7|55|Giấy mời|
|1.8|56|Giấy giới thiệu|
|1.9|57|Biên bản|
|1.10|58|Giấy nghỉ phép|

## Phạm vi và kết quả khi chạy Chrome

- 10 trang mẫu PDF → DOCX. Kiểm tra nhóm chữ và số sau khi chuẩn hóa Unicode, vị trí chỉ số chú thích đầu trang và số trang khi dựng lại bằng LibreOffice. Mỗi kết quả có một trang. So khớp số lần xuất hiện từ không chứng minh đúng thứ tự đọc hoặc vị trí từng dòng.
- 1 PDF scan tiếng Việt tự tạo để thử OCR. 3 DOCX → PDF gồm thông báo, công văn có bảng hai cột và tài liệu hai ảnh PNG/JPEG có ngắt trang.
- 7 DOCX mô phỏng để kiểm tra lỗi sửa nhầm. BC, KH, TB, TTr, CV, QĐ, GM là dữ liệu thử rút gọn, không phải mẫu do Chính phủ phát hành và không dùng để ban hành. Kiểm tra tệp không bị sửa ở các trường hợp này.
- 13 DOCX tạo lỗi từ TB. Tự sửa 12 trường hợp gồm lề trái, số ký hiệu, định dạng ngày, cỡ chữ nội dung, cỡ chữ cơ quan, căn lề đoạn, khoảng cách đoạn, thụt đầu dòng, giãn dòng, phông, màu và hiện số trang đầu khi đầu trang chỉ có PAGE. Trường hợp 31/02 phải cảnh báo và giữ nguyên.
- Cần đối chiếu tên cơ quan, đường kẻ, nơi nhận, thẩm quyền, dấu, chữ ký, phân trang và các nội dung chuyên ngành. Không dùng kết quả tự động làm chứng nhận tuân thủ. Không suy rộng kết quả của một bản scan sang ảnh mờ hoặc chữ viết tay.
