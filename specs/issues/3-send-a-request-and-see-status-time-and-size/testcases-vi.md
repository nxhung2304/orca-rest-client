## Related
- [Original issue](../3-send-a-request-and-see-status-time-and-size.md)
- [Risks to test](./risks.md)
- [Testcases (English)](./testcases.md)

# Testcases: #3 Send a request and see status, time and size (bản tiếng Việt)

## Automated

Chạy trong thư mục dự án:

```bash
scripts/release-check.sh
```

Kỳ vọng: exit code 0. Bao phủ 200, 404, 500, timeout, unknown host và màu status.

## Vì sao các case này phải làm tay

- Cancel, host timeout, tắt Wi-Fi và khung 360 px cần panel và worker thật trong Orca. Test của worker không abort được request từ host.
- Debug trigger chỉ nằm trong working tree, gắn tag `[DEBUG-send]`, không commit:
  - Worker log `[DEBUG-send] aborted` khi abort signal của nó bắn.
  - Worker log `[DEBUG-send] AbortSignal.any` kèm kiểu của nó khi khởi động.

## Setup (một lần)

1. Mở terminal trong thư mục dự án.
2. [Load the plugin](./testcases.md#load-the-plugin).
   Kỳ vọng: plugin `nxhung2304.rest-client` đã load.
3. [Open the panel](./testcases.md#open-the-panel).
   Kỳ vọng: "Rest Client" hiện ở sidebar phải, tab Request.
4. Sau mỗi lần sửa code, chạy [Reload the plugin](./testcases.md#reload-the-plugin) để worker và panel nạp lại code.

## Cases

### 1. Cancel tới được worker và server

Trigger: log debug `[DEBUG-send] aborted` và log của slow server.

1. Chạy [Start a slow server](./testcases.md#start-a-slow-server) ở terminal thứ hai.
2. Trong panel, nhập URL `http://127.0.0.1:8787` rồi bấm Send.
   Kỳ vọng: hiện "Sending ..." và nút Cancel.
   Kỳ vọng: server in `request`.
3. Sau 1 giây, bấm Cancel.
   Kỳ vọng: panel hiện "Request cancelled".
4. Chạy [Read the logs](./testcases.md#read-the-logs).
   Pass: có dòng `[DEBUG-send] aborted`, và server in `closed` ngay sau khi Cancel.
   Fail: không có dòng đó, `closed` chỉ in sau khoảng 30 giây. Ghi lại "Cancel chỉ dừng chờ ở panel".

### 2. Kết quả đến muộn không đè "Request cancelled"

Trigger: fast server trễ 300 ms.

1. Chạy [Start a fast server](./testcases.md#start-a-fast-server) ở terminal thứ hai.
2. Nhập URL `http://127.0.0.1:8788`, bấm Send rồi bấm Cancel ở khoảng 290 ms. Lặp 10 lần.
   Kỳ vọng: panel luôn dừng ở "Request cancelled", không bao giờ hiện status badge.

### 3. Host timeout so với timeout 30 giây

Trigger: slow server (trả lời sau 35 giây).

1. Chạy [Start a slow server](./testcases.md#start-a-slow-server).
2. Nhập URL `http://127.0.0.1:8787`, bấm Send, chờ 35 giây.
   Kỳ vọng: panel hiện "Request timed out", không phải "Request failed".

### 4. Node version và `AbortSignal.any` trên Orca bản cũ

Trigger: log debug `[DEBUG-send] AbortSignal.any`.

1. Thoát hết cửa sổ Orca, chạy `scripts/orca-legacy.sh` như README, rồi load plugin.
2. Chạy [Read the logs](./testcases.md#read-the-logs).
   Pass: `worker Node version: v20.3.0` trở lên và `[DEBUG-send] AbortSignal.any function`.
3. Bấm Send tới `http://127.0.0.1:8788` khi fast server đang chạy.
   Kỳ vọng: hiện status badge.
4. Ghi Node version vào `specs/techstack.md`.

## Các case vẫn phải làm tay hoàn toàn

- Tắt Wi-Fi: cần mạng thật. Tắt Wi-Fi, gửi tới `https://example.com` và `https://nonexistent.invalid`, chạy [Read the logs](./testcases.md#read-the-logs). Kỳ vọng: "Host not found" cho URL thứ hai; ghi lại error code đã log của cả hai. Chỉ thêm `EAI_AGAIN` vào mapping nếu log cho thấy nó.
- Ảnh 360 px: cần panel render thật. Chạy `orca plugin shot nxhung2304.rest-client --width 360 --out /tmp/rest-client-360.png`, rồi mở PNG. Kỳ vọng: hàng URL vừa khung, Send cao bằng các ô input.
