## Related
- [Testcases (EN)](./testcases.md)
- [Risks to test](./risks.md)

# Testcases: #1 (bản tiếng Việt, tóm tắt)

Trạng thái: case 3 đạt. Case 2 đạt, ảnh chưa đính vào PR. Case 1 đạt một phần, chưa bấm 3 tab còn lại.

- Đã pass tự động: `orca plugin check .`, `orca plugin validate .`, `tsc --noEmit` (typings 1.4.314).
- Cần làm thủ công vì cần Orca thật và chủ repo duyệt plugin (trusted). Không có debug trigger phù hợp.
- Case 1: nạp plugin vào Orca hiện tại (1.4.314), thấy 4 tab (Request, Collections, History, Env), mỗi tab là màn trống.
- Case 2: chụp ảnh 360 px, 4 tab và màn trống hiện đủ, không bị cắt. Đính ảnh vào PR trước khi bỏ draft.
- Case 3: nạp trên Orca 1.4.248. Chủ repo tự thoát hết cửa sổ Orca, chạy `scripts/orca-legacy.sh backup && scripts/orca-legacy.sh open`, rồi `restore` sau khi xong.
  - Kết quả 2026-12-19, commit 66dacec: đạt. CLI 1.4.248 nạp được plugin, panel mở ra, log trống, ảnh 360 px thấy 4 tab và "No request yet". Chủ repo đã bấm 3 tab còn lại, thấy đủ màn trống. Ảnh bị hộp thoại Orca che nên không dùng cho PR, ảnh sạch lấy từ case 2. Dùng CLI `.orca-legacy/Orca-1.4.248/Orca.app/Contents/Resources/bin/orca`.
- Lệnh và kết quả mong đợi: xem bản tiếng Anh.
