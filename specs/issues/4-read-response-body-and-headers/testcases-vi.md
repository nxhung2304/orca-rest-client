## Liên quan

- [Issue gốc](../4-read-response-body-and-headers.md)
- [Rủi ro cần test](./risks.md)
- [Log review](./comment.log)
- [Testcases (English)](./testcases.md)

# Testcases: #4 Read response body and headers (bản tiếng Việt)

## Tự động (đã pass)

Worker và hàm format body đã có test tự động (30 test). Chạy từ thư mục dự án. Kết quả mong đợi: dòng cuối là `release-check: all checks passed`.

```bash
scripts/release-check.sh
```

Các case bên dưới chỉ kiểm tra phần cần panel Orca thật.

## Trước khi bắt đầu

Cần có:

- Orca 1.4.314 đang mở.
- Terminal chạy được cả `orca` và `node`.
- Terminal 1 để chạy lệnh.
- Terminal 2 cho server test.

Server test `scripts/debug-response-server.mjs` là code debug tạm. Nó chỉ nằm trong worktree, không có trong PR. Code plugin đã commit, nên chỉ cần reload plugin từ thư mục worktree là có hiệu lực. Không cần restart server giữa các case. Đã xoá sau khi test (2026-12-27); muốn chạy lại các case này phải viết lại server.

## Setup (một lần)

1. Ở terminal 1, chạy [Reload the plugin](#reload-the-plugin).
   - Mong đợi: output có `"ok": true` và `"approval": "already-approved"`.
   - Nếu báo thư mục chưa được load, chạy [Load the plugin](#load-the-plugin), rồi reload lại.
2. Chạy [Open the panel](#open-the-panel).
   - Mong đợi: "Rest Client" mở ở sidebar phải, tab Request.
3. Ở terminal 2, chạy [Start the test server](#start-the-test-server).
   - Mong đợi: `[DEBUG-response] ready on http://127.0.0.1:8787`.
   - Nếu lỗi `EADDRINUSE`, chạy [Free port 8787](#free-port-8787) ở terminal 1, rồi start server lại.

## Lệnh dùng chung

### Load the plugin

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers --json
```

### Reload the plugin

```bash
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers --json
```

### Open the panel

```bash
orca plugin open nxhung2304.rest-client
```

### Read the logs

```bash
orca plugin logs nxhung2304.rest-client | tail -10
```

### Start the test server

```bash
node ~/Dev/personal/orca-http-client.feature-hung--4-read-response-body-and-headers/scripts/debug-response-server.mjs
```

### Free port 8787

```bash
lsof -nP -iTCP:8787 -sTCP:LISTEN -t | xargs kill
```

## Route

Base URL: `http://127.0.0.1:8787`. Mỗi case dùng một route.


| Route          | Trả về                                          |
| -------------- | ----------------------------------------------- |
| `/json`        | JSON có object lồng nhau, object rỗng và `1.50` |
| `/text`        | Text thường                                     |
| `/bad-json`    | Gắn nhãn JSON nhưng không hợp lệ                |
| `/empty`       | 204, không có body                              |
| `/cookies`     | Hai header `Set-Cookie`                         |
| `/latin1`      | Text Latin-1 `café`                             |
| `/big-id`      | JSON có id 20 chữ số, `1.0` và key lặp          |
| `/long-header` | Một header dài 1.500 ký tự                      |
| `/big-70k`     | Body text 70 KB                                 |
| `/big-2mb`     | Body text 2 MB                                  |


## Các case

### 1. JSON được pretty-print

- [x] Result:

1. Chọn method GET, nhập URL `http://127.0.0.1:8787/json`, bấm Send.
   - Hiện badge `200` xanh, có hai tab Response và Headers. Tab Response đang được chọn.
2. Nhìn tab Response.
   - JSON xuống nhiều dòng, thụt 2 dấu cách.
   - Key, string và số có màu khác nhau.
   - Có số dòng bên trái.
   - `1.50` vẫn hiển thị là `1.50`.
   - `{}` và `[]` nằm trên một dòng.
3. Thu hẹp panel bằng cách kéo mép sidebar.
   - Dòng dài tự xuống dòng, không cần thanh cuộn ngang.

### 2. Body text giữ nguyên

- [x] Result:

1. Đặt URL `http://127.0.0.1:8787/text` và bấm Send.
   - Tab Response hiện `hello`, xuống dòng, rồi   `plain   text, not changed` giữ nguyên dấu cách.
   - Không có màu JSON.

### 3. Nhãn JSON nhưng body sai

- [x] Result:

1. Đặt URL `http://127.0.0.1:8787/bad-json` và bấm Send.
   - Tab Response hiện `{"broken": [1, 2,` đúng như server gửi.
   - Không có thông báo lỗi.

### 4. Body rỗng

- [x] Result:

1. Đặt URL `http://127.0.0.1:8787/empty` và bấm Send.
   - Hiện badge `204` và tab Response hiện "No body".
2. Chọn method HEAD, URL `http://127.0.0.1:8787/json`, bấm Send.
   - Hiện badge `200` và tab Response hiện "No body".
   - Tab Headers vẫn liệt kê header.

### 5. Tab Headers và hai cookie

- [x] Result:

1. Chọn GET, URL `http://127.0.0.1:8787/cookies`, bấm Send.
2. Bấm tab Headers.
   - Có `content-type`, giá trị hiển thị dạng code.
   - Có hai dòng `set-cookie`: `a=1; Path=/` và `b=2; Path=/`, mỗi cookie một lần.

### 6. Body Latin-1

- [x] Result:

1. Đặt URL `http://127.0.0.1:8787/latin1` và bấm Send.
   - Tab Response hiện `café` với `é` đúng, không phải ký tự thay thế.
   - Kích thước hiện `4 bytes`.

### 7. Id JSON lớn được giữ nguyên

- [x] Result:

1. Đặt URL `http://127.0.0.1:8787/big-id` và bấm Send.
   - Tab Response hiện `"id": 12345678901234567890`, `"x": 1.0`, và cả `"d": 1` lẫn `"d": 2`.

### 8. Tab được chọn sau lần Send thứ hai

- [x] Result:

1. Send tới `http://127.0.0.1:8787/json` rồi bấm tab Headers.
2. Bấm Send lần nữa và đợi kết quả.
   - Ghi lại tab nào đang được chọn: Response hay Headers -&gt; ra Response
   - Cả hai đều chấp nhận được; chỉ để ghi nhận hành vi.

### 9. Giá trị header dài hơn 1.024 ký tự

- [x] Result: pass sau khi sửa (real Orca 1.4.314, 2026-12-20, code commit b0a29b3): header được liệt kê, value dài bị cắt còn 1.024 ký tự, kết thúc bằng `…`.
- Kết quả trước: fail đúng như rủi ro dự đoán: Orca hiện placeholder thay cho danh sách header, log không có cảnh báo (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Đặt URL `http://127.0.0.1:8787/long-header`, bấm Send, rồi mở tab Headers.
   - Pass: header được liệt kê, gồm `x-long`, value kết thúc bằng `…`.
   - Fail: Orca hiện placeholder thay cho danh sách. Ghi lại -&gt; ORca ghi "KeyValue is not available in this version of Orca",
2. Chạy [Read the logs](#read-the-logs).
   - Ghi lại mọi cảnh báo về danh sách header.
   - Logs: 2026-12-20T08:27:32.653Z info worker Node version: v24.23.0

### 10. Body 70 KB

- [x] Result: fail đúng như rủi ro dự đoán: placeholder thay cho body, size `71680 bytes` đúng. Chữ ghi lại là KeyValue, nhưng với body thì đáng ra là CodeView, cần xác nhận lại (real Orca 1.4.314, 2026-12-20, code commit a505ddc).

1. Đặt URL `http://127.0.0.1:8787/big-70k` và bấm Send.
   - Ghi lại tab Response hiện gì: text, hay placeholder của Orca. -&gt; ORca ghi "KeyValue is not available in this version of Orca",
   - Kích thước hiện `71680 bytes`:ok

### 11. Body 2 MB

- [x] Result: fail đúng như rủi ro dự đoán: hiện "Request failed". Log không có dòng nào giải thích lỗi, chỉ có các dòng "worker Node version: v24.23.0" (bước 2). Bước 3 pass: Send lại sau lỗi vẫn chạy (real Orca 1.4.314, 2026-12-27, code commit b0a29b3). Lỗi ở bước 1-2 là dự kiến cho tới khi #5 thêm giới hạn kích thước (2026-12-20, code commit a505ddc).

1. Đặt URL `http://127.0.0.1:8787/big-2mb` và bấm Send.
   - Ghi lại panel hiện gì: kết quả, "Request failed", hay spinner quay mãi. -&gt; Request failed
2. Chạy [Read the logs](#read-the-logs).
   - Ghi lại có dòng log nào giải thích lỗi không.
3. Send lại tới `http://127.0.0.1:8787/json`.
   - Hiện badge `200` xanh: panel vẫn dùng được sau lỗi.

## Sau khi test

1. Dừng server test bằng Ctrl-C ở terminal 2.
2. Gửi kết quả từng case (pass hay fail, kèm điều đã ghi lại) về chat.