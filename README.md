# IELTS Question Lab

Công cụ tách **đề thi / đáp án** từ bộ Cambridge IELTS 10–16 (7 file PDF), phân loại câu hỏi theo dạng và đăng kết quả lên GitHub Pages.

## Dữ liệu

- `data/dataset.json`: nhóm câu hỏi, đáp án, bài Writing mẫu, thống kê.
- Cuốn 11 có text layer, các cuốn còn lại được OCR bằng Tesseract 5 (`eng`, 200 DPI grayscale).
- Dạng câu hỏi được suy luận từ câu chỉ dẫn: Multiple Choice, True/False/Not Given, Matching, Completion, Map/Diagram Labelling, v.v.
- OCR có thể sai số ở ký tự/số thứ tự; độ phủ đáp án được hiển thị trên trang tổng quan. Đối chiếu PDF gốc khi cần chính xác tuyệt đối.

## Chạy local

```bash
cd site
python -m http.server 8000
# mở http://localhost:8000
```

## Tái tạo dữ liệu (trên máy có pdftotext, pdftoppm, Tesseract)

```bash
py scripts/ocr_extract.py
py scripts/build_dataset.py
```

## GitHub Pages

Site tĩnh, không cần build. Deploy từ nhánh `main` của repo này.
