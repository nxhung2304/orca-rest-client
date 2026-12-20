## Related
- [Original issue](../3-send-a-request-and-see-status-time-and-size.md)
- [Risks to test](./risks.md)
- [Review log](./comment.log)
- [Testcases (English)](./testcases.md)

# Testcases: #3 Send a request and see status, time and size (bản tiếng Việt)

## Tự động (đã pass)

Test tự động đã phủ phía worker:
- 200 / 404 / 500 trả về như response bình thường.
- Size đếm theo byte sau khi giải nén, HEAD có size 0.
- Đã có test cho timeout, unknown host và connection refused.
- Đã có test cho màu status.

Chạy trong thư mục dự án. Kỳ vọng: dòng cuối là `release-check: all checks passed`.

```bash
scripts/release-check.sh
```

Các case dưới đây chỉ kiểm phần cần panel và worker thật trong Orca.

## Trước khi bắt đầu

Cần có:
- Orca đang mở. Các bước đã được kiểm trên Orca 1.4.314.
- Một terminal gõ được cả `orca` và `node`.
- Terminal 1 để chạy lệnh.
- Terminal 2 để chạy test server.

Hai dòng log `[DEBUG-send]` chỉ có trong working tree của worktree, không có trong PR. Vì vậy plugin phải được load từ thư mục worktree.

## Setup (làm một lần)

1. Ở terminal 1, chạy [Reload the plugin](#reload-the-plugin).
   - Kỳ vọng: output có `"ok": true` và `"approval": "already-approved"`.
   - Nếu báo thư mục chưa được load: chạy [Load the plugin](#load-the-plugin), rồi reload lại.
2. Chạy [Open the panel](#open-the-panel).
   - Kỳ vọng: "Rest Client" mở ở sidebar bên phải, đang ở tab Request.
3. Ở terminal 2, chạy [Start the test server](#start-the-test-server).
   - Kỳ vọng: `test server ready on http://127.0.0.1:8787`.
   - Nếu lỗi `EADDRINUSE`: chạy [Free port 8787](#free-port-8787) ở terminal 1, rồi chạy lại server.
4. Ở terminal 1, chạy [Read the logs](#read-the-logs).
   - Kỳ vọng: có dòng `[DEBUG-send] AbortSignal.any function` và dòng `worker Node version: v...`.
   - Nếu chưa có hai dòng này: bấm Send một lần trong panel rồi đọc log lại. Worker chỉ khởi động ở request đầu tiên.

Giữa các case, cứ để test server chạy. Case nào cũng bắt đầu bằng một lần Send mới.

## Shared commands

### Load the plugin

```bash
orca plugin dev load ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size --json
```

### Reload the plugin

```bash
orca plugin dev reload ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size --json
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

Các đường dẫn:
- `/status/<code>` trả về đúng mã đó ngay lập tức.
- `/delay/<ms>` trả về 200 sau số mili giây đó.
- Các đường dẫn khác trả về 200 ngay.

Server in `request` khi có request tới và in `closed` khi kết nối đóng. Dừng server bằng Ctrl-C.

```bash
node -e "require('http').createServer((q,s)=>{const p=q.url.split('/');console.log(new Date().toISOString(),'request',q.method,q.url);q.on('close',()=>console.log(new Date().toISOString(),'closed',q.url));const ms=p[1]==='delay'?Number(p[2]):0;const code=p[1]==='status'?Number(p[2]):200;setTimeout(()=>{s.writeHead(code);s.end('hello')},ms)}).listen(8787,'127.0.0.1',()=>console.log('test server ready on http://127.0.0.1:8787'))"
```

### Free port 8787

```bash
lsof -nP -iTCP:8787 -sTCP:LISTEN -t | xargs kill
```

## Cases

### 1. Các trạng thái panel và màu status

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Nhìn panel trước khi gửi gì.
   - Vùng response hiện "No response yet".
   - Send bị khóa vì URL đang trống.
2. Gõ `http://127.0.0.1:8787/` vào ô URL.
   - Send mở khóa.
3. Để method là GET, bấm Send.
   - Hiện badge `200` màu xanh lá.
   - Thời gian hiện dạng `<số> ms`, size hiện `5 bytes`.
4. Đổi URL thành `http://127.0.0.1:8787/status/404`, bấm Send.
   - Hiện badge `404` màu vàng (warning).
5. Đổi URL thành `http://127.0.0.1:8787/status/500`, bấm Send.
   - Hiện badge `500` màu đỏ (danger).
6. Đổi URL thành `http://127.0.0.1:8787/status/301`, bấm Send.
   - Hiện badge `301` màu xanh dương (accent).
7. Đổi URL thành `http://127.0.0.1:8787/delay/5000`, bấm Send. Nhìn panel trong vòng 5 giây.
   - Panel hiện spinner "Sending ..." và nút Cancel.
   - Send bị khóa.
   - Khoảng 5 giây sau, hiện badge `200` màu xanh lá.

### 2. Cancel dừng được request trong worker

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Đổi URL thành `http://127.0.0.1:8787/delay/35000`, bấm Send.
   - Terminal 2 in `request GET /delay/35000`.
2. Đợi khoảng 2 giây, bấm Cancel.
   - Panel hiện "Request cancelled".
3. Xem terminal 2.
   - Pass: `closed /delay/35000` được in trong vòng 1 giây sau khi bấm Cancel.
   - Fail: khoảng 30 giây sau mới in `closed`. Nghĩa là Cancel chỉ làm panel thôi chờ. Ghi lại kết quả đó.
4. Chạy [Read the logs](#read-the-logs).
   - Pass: có dòng `[DEBUG-send] aborted`, thời điểm trùng lúc bấm Cancel.
   - Fail: không có dòng `[DEBUG-send] aborted`. Cancel từ panel không tới được worker.

### 3. Kết quả về muộn không đè lên "Request cancelled"

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Đổi URL thành `http://127.0.0.1:8787/delay/3000`, bấm Send.
2. Bấm Cancel trong vòng 1 giây.
   - Panel hiện "Request cancelled".
3. Đợi 5 giây, không động vào panel.
   - Pass: panel vẫn hiện "Request cancelled", không có badge `200`.

### 4. Timeout

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Đổi URL thành `http://127.0.0.1:8787/delay/35000`, bấm Send, đợi 35 giây.
   - Pass: hiện callout đỏ "Request timed out".
   - Fail: hiện "Request failed" hoặc "Request cancelled". Ghi lại cái nào hiện ra.
2. Chạy [Read the logs](#read-the-logs).
   - Kỳ vọng: có dòng `send failed GET TimeoutError`, hoặc không có dòng nào từ worker nếu host hết giờ trước. Ghi lại trường hợp nào xảy ra.

### 5. Thông báo lỗi và lần Send tiếp theo

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

1. Đổi URL thành `http://nonexistent.invalid`, bấm Send.
   - Hiện callout đỏ "Host not found".
2. Đổi URL thành `http://127.0.0.1:9`, bấm Send.
   - Hiện callout đỏ "Request failed".
3. Đổi URL thành `http://127.0.0.1:8787/`, bấm Send.
   - Hiện badge `200` màu xanh lá. Panel vẫn dùng được sau các lỗi.
4. Chạy [Read the logs](#read-the-logs).
   - Kỳ vọng: có `send failed GET TypeError ENOTFOUND` và `send failed GET TypeError ECONNREFUSED`.
   - Kỳ vọng: không dòng nào chứa URL.

### 6. Tắt Wi-Fi

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

Case này cần mạng thật nên không giả lập được.
1. Tắt Wi-Fi. Nếu có cắm dây mạng thì rút ra.
2. Đổi URL thành `https://example.com`, bấm Send.
   - Ghi lại tiêu đề callout.
3. Đổi URL thành `https://nonexistent.invalid`, bấm Send.
   - Kỳ vọng: "Host not found".
4. Chạy [Read the logs](#read-the-logs).
   - Ghi lại mã lỗi trên hai dòng `send failed` cuối, ví dụ `ENOTFOUND` hoặc `EAI_AGAIN`.
5. Bật lại Wi-Fi.

Nếu bước 2 hiện "Host not found", hoặc mã lỗi khác `ENOTFOUND`, thì báo lại. Khi đó cần xem lại cách map lỗi unknown host.

### 7. Orca cũ 1.4.248

- [x] Kết quả: passed (owner ran it on 2026-12-20 against commit 1ccb2c4 plus uncommitted panel row fix and [DEBUG-send] lines).

Làm case này cuối cùng. Nó sẽ thoát Orca, nên phiên chat Claude đang chạy trong Orca cũng bị tắt theo. Script tự backup dữ liệu Orca trước và khôi phục ở cuối. Lần chạy đầu sẽ tải Orca 1.4.248 từ GitHub bằng `gh`.
1. Thoát Orca bằng Cmd+Q. Sau đó chạy lệnh này trong một terminal thường, không phải trong Orca:

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh backup
   ```

   - Kỳ vọng: `backup saved: ...`.
2. Mở Orca cũ:

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh open
   ```

   - Kỳ vọng: in `Orca 1.4.248 started` và cửa sổ Orca cũ mở ra.
3. Chạy [Load the plugin](#load-the-plugin), rồi [Open the panel](#open-the-panel).
   - Chưa kiểm chứng: lệnh `orca` có điều khiển được app cũ không. Nếu lỗi thì ghi lại lỗi và chuyển sang bước 6.
4. Đổi URL thành `https://example.com`, bấm Send, rồi chạy [Read the logs](#read-the-logs).
   - Pass: panel hiện badge `200`.
   - Pass: log có `worker Node version: v20.3.0` hoặc mới hơn.
   - Pass: log có `[DEBUG-send] AbortSignal.any function`.
5. Ghi lại phiên bản Node.
6. Thoát Orca cũ bằng Cmd+Q, rồi khôi phục dữ liệu:

   ```bash
   ~/Dev/personal/orca-http-client.feature-hung--3-send-a-request-and-see-status-time-and-size/scripts/orca-legacy.sh restore
   ```

   - Kỳ vọng: `restored ... from ...`.
7. Mở lại Orca bình thường.

## Sau khi test xong

1. Dừng test server bằng Ctrl-C ở terminal 2.
2. Gửi kết quả từng case (pass hay fail, kèm những gì đã ghi lại) vào chat. Hai dòng `[DEBUG-send]` sẽ được xóa trước lần commit tới.
