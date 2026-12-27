## Liên quan
- [Issue gốc](../5-handle-large-response-bodies.md)
- [Plan](./implement.md)
- [Rủi ro cần test](./risks.md)
- [Testcases (English)](./testcases.md)
- [Log review](./comment.log)

# Testcases: #5 Handle large response bodies (bản tiếng Việt)

## Test tự động được

Đã có và đang pass. Chạy từ thư mục dự án.

```bash
scripts/release-check.sh
```

## Test cần Orca thật

### Setup

Cần code debug tạm trong worktree (server thử, `?debugFail=` và `?debugDelay=` trong URL, log `[DEBUG-large]`). Code này không commit, không có trong PR. README chưa mô tả cách nạp plugin; các lệnh dưới đây là lệnh đã dùng cho #4.

1. Nạp plugin từ worktree này, reload (cả sau mỗi lần đổi code), rồi mở panel.

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies --json
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies --json
orca plugin open nxhung2304.rest-client
```

   - "Rest Client" mở ở sidebar bên phải.
2. Ở terminal thứ hai, chạy server thử (đang chạy sẵn thì restart).

```bash
node ~/Dev/personal/orca-http-client.feature-hung--5-handle-large-response-bodies/scripts/debug-large-server.mjs
```

   - Mỗi route một dòng ghi số byte và sha256 của file lưu mong đợi.

Đọc log (dòng của worker, và của panel nếu Orca hiện ở đây):

```bash
orca plugin logs nxhung2304.rest-client | tail -20
```

So file đã lưu với dòng của route đó:

```bash
shasum -a 256 <file đã lưu>
```

Mọi URL bắt đầu bằng `http://127.0.0.1:8787`. Method là GET. Công tắc trong URL được đọc lại mỗi lần Send nên không cần reset giữa các case.

### Các case

- [ ] **1. Lưu 5 MB: `/5mb`**
  - Send, chờ "Save to file", lưu.
  - Đạt: số byte và sha256 khớp dòng của server; dòng trạng thái không có "cut".
- [ ] **2. Lưu 3 MB: `/3mb`**
  - Send, lưu.
  - Đạt: số byte và sha256 khớp.
- [ ] **3. Trên 5 MB: `/6mb`**
  - Send, lưu.
  - Đạt: trạng thái hiện "5242880 bytes (cut)", có cảnh báo đã cắt, file 5242880 byte và khớp.
- [ ] **4. Giới hạn khung xem: `/view-exact`, rồi `/view-over`**
  - Đạt: `/view-exact` (65536 ký tự) không có thông báo, không có nút.
  - Đạt: `/view-over` (65537) có thông báo và nút; file lưu 65537 byte.
- [ ] **5. JSON in đẹp dài quá khung: `/json30k`**
  - Send, lưu.
  - Đạt: chữ đã thụt dòng bị cắt kèm thông báo; file lưu là bản gốc 28003 byte và khớp.
- [ ] **6. Latin-1: `/latin1`**
  - Send, lưu.
  - Đạt: khung xem hiện đúng `café`; sha256 khớp (byte gốc, không chuyển mã).
- [ ] **7. Nhị phân: `/binary`**
  - Send, lưu.
  - Đạt: panel không vỡ; số byte và sha256 khớp.
- [ ] **8. Bấm đúng lúc nút vừa bật: `/3mb?debugDelay=3000`**
  - Để sẵn chuột trên "Preparing file ..." và bấm ngay khi nó đổi thành "Save to file".
  - Đạt: hộp thoại mở, hoặc hiện dòng "Orca did not open the save dialog" và bấm lần hai thì mở.
  - Ghi lại trường hợp nào xảy ra và mã trong log `save to file refused`.
- [ ] **9. Một lượt xin phần lỗi: `/3mb?debugFail=1`**
  - Đạt: nút vẫn bật và file lưu khớp; log có một lần lỗi ép.
- [ ] **10. Ba lượt xin phần lỗi: `/6mb?debugFail=3`**
  - Đạt: cảnh báo đã cắt vẫn còn, "Could not prepare the file" hiện bên dưới, không có nút Save.
  - Send `/3mb` tiếp theo vẫn chạy.
- [ ] **11. Cancel rồi Send body lớn: `/slow`, rồi `/3mb`**
  - Send `/slow`, bấm Cancel ngay, Send `/3mb`, chờ 15 giây, đọc log.
  - Đạt: không có dòng `stored 4 bytes` (đó là lượt đã huỷ).
  - Có dòng đó nghĩa là Cancel không dừng worker (rủi ro đúng).
- [ ] **12. Panel vẫn phản hồi: `/6mb`**
  - Khi đang hiện "Preparing file ...", chuyển tab; rồi bấm Send lại.
  - Đạt: không đơ. Ghi lại dòng log `parts ... ms`.
- [ ] **13. Lưu hai lần: `/3mb`**
  - Lưu, rồi bấm Save to file lần nữa với tên khác; thử Cancel hộp thoại một lần.
  - Đạt: cả hai file khớp; Cancel không đổi gì.
- [ ] **14. Hai cửa sổ**
  - Mở panel ở hai cửa sổ Orca. Cửa sổ 1 Send `/3mb`, cửa sổ 2 Send `/latin1`, rồi lưu ở cả hai.
  - Đạt: mỗi file khớp route của nó; hai dòng log `stored` có mã panel khác nhau.
