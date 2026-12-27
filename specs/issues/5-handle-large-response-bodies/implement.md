## Related
- [Original issue](../5-handle-large-response-bodies.md)
- [Wireframe](./wireframe.html) (đã duyệt)
- [Risks to test](./risks.md)
- [Testcases](./testcases.md)
- [Testcases (Vietnamese)](./testcases-vi.md)
- [Review log](./comment.log)

# Plan: #5 Handle large response bodies

## Overview
**Body lớn tới 5 MB được giữ đủ, xem 65.536 ký tự đầu, lưu ra file đủ từng byte qua nhiều lượt nhỏ.**

```mermaid
flowchart TD
  S[(HTTP server)] -->|body stream| W[Worker gửi request]:::changed
  W -->|giữ ≤ 5 MB| B[Kho body theo panel]:::new
  W -->|kết quả + phần xem| P[Giao thức send]:::changed
  P --> V[Khung Response body]:::changed
  V -->|xin từng phần| H[Worker trả từng phần]:::new
  H -->|đọc| B
  V -->|bấm Save| F[Nút Save to file]:::new
  F -->|lệnh lưu| D[Hộp thoại lưu Orca]
  P -.- Q1{Q1: đã chọn A}
  V -.- Q2{Q2: đã chọn A}
  click Q1 href "#q1"
  click Q2 href "#q2"
  classDef new fill:#d3f9d8,stroke:#2b8a3e,color:#000
  classDef changed fill:#fff3bf,stroke:#e67700,color:#000
```

### Flow 1: xem body dài
[Wireframe màn 2 và 3](./wireframe.html#s2)

```mermaid
flowchart LR
  A[Bấm Send] -->|1 câu trả lời| B[Phần đầu + Callout]
  B -->|panel tự xin phần| C[Nút: Preparing file]
  C -->|đủ phần| E[Nút: Save to file]
  click B href "./wireframe.html#s2"
  click E href "./wireframe.html#s3"
```

### Flow 2: lưu ra file
[Wireframe màn 3, 5 và 6](./wireframe.html#s3)

```mermaid
flowchart LR
  A[Bấm Save to file] -->|Orca nhận| B[Hộp thoại lưu]
  B -->|Save| C[File đủ byte]
  B -->|Cancel| D[Không đổi gì]
  A -.->|Orca từ chối| G[Nhắc bấm lại]
  A -.->|mất body| E[Callout: Send lại]
  click A href "./wireframe.html#s3"
  click G href "./wireframe.html#s6"
  click E href "./wireframe.html#s5"
```

### Flow 3: body quá 5 MB
[Wireframe màn 4](./wireframe.html#s4)

```mermaid
flowchart LR
  A[Server gửi > 5 MB] -->|dừng đọc ở 5 MB| B[Cờ cut]
  B --> C[Callout warning + Save]
  click C href "./wireframe.html#s4"
```

Tự quyết (không hỏi):
- 5 MB = 5.242.880 byte. Khung xem cắt ở 65.536 **đơn vị chữ của chuỗi JS** (đúng cách Orca đếm giới hạn khung code, đã kiểm), không cắt đôi một cặp surrogate (emoji, chữ hiếm) ở mép.
- Kết quả send báo **số byte đã giữ** và cờ cut; độ dài thật của body khi bị cắt ở 5 MB không biết được (server có thể không gửi độ dài), nên không hiện.
- File lưu là byte gốc server gửi (đúng AC "every byte", kể cả Latin-1 hay nhị phân), không phải chữ đã giải mã.
- Tên gợi ý: `response.json` khi Content-Type là JSON, `response.txt` khi `text/*`, còn lại `response`.
- Worker giữ một body cho **mỗi panel** (theo mã panel Orca gửi kèm request); Send mới của panel đó thay body cũ. Request đã bị huỷ hoặc quá giờ không được ghi vào kho.
- Nút Save đặt trong Callout, biểu tượng download của Orca; một Callout cho cả hai kiểu cắt (tone neutral khi chỉ cắt khung xem, warning khi cắt ở 5 MB).
- Body ngắn hơn khung xem: giữ nguyên như #4, không Callout, không nút.
- Lượt xin phần lỗi và lần lưu bị Orca từ chối ghi một dòng log thật có mã lỗi của Orca (không có nội dung body).

## Questions

### Q1
**5 MB không qua được một câu trả lời. Làm sao đưa body đủ sang panel để lưu?**

**Đã chốt: A** — người dùng chọn theo đề xuất: giữ đúng 5 MB như PRD/spec, và dữ liệu có sẵn lúc bấm nên lệnh lưu chạy trong 1 giây của cú bấm.

Đã kiểm: một câu trả lời của worker tối đa 1 MiB (tài liệu Orca plugin, mục worker: "JSON answers can be up to 1 MiB"; test thật #4 case 11: body 2 MB → "Request failed"). Lệnh lưu file của Orca nhận tới 64 MiB, chỉ chạy từ panel và chỉ trong 1 giây sau một cú bấm, mỗi cú bấm dùng được một lần (types Orca và mã panel Orca 1.4.320).

#### A. Chia nhiều phần, panel tự xin ngay sau khi có kết quả (đề xuất, đã chọn)
```mermaid
flowchart LR
  W[Worker] -->|kết quả + phần xem| P[Panel]
  P -->|xin phần i| W
  W -->|≤ 512 KiB base64| P
  P -->|đủ phần| S[Save bật]
```
- **Được:** giữ đúng 5 MB như PRD và spec; lúc bấm Save dữ liệu đã có sẵn nên lệnh lưu chạy ngay trong 1 giây của cú bấm.
- **Mất:** thêm một lượt request và trạng thái "Preparing file"; mỗi body dài đều kéo đủ (tối đa 10 lượt) dù người dùng không lưu; panel giữ thêm một bản tới 5 MB.

```
worker: đọc stream tới 5 MB, cất byte vào kho của panel kèm mã body, trả kết quả + phần xem
panel: nếu cần body đủ (xem Q2): xin phần 0..n theo mã body, ghép thành byte
bấm Save: gọi lệnh lưu với byte đã ghép
mã body không còn khớp: báo "Send lại"
```

- **B. Hạ mức giữ xuống dưới 1 MiB, một câu trả lời** — bỏ: phải hạ tiêu chí 5 MB của PRD/spec xuống ~700 KB, file lớn bị cắt sớm.
- **C. Chia phần nhưng chỉ xin khi bấm Save** — bỏ: kéo tới 10 phần lâu hơn 1 giây của cú bấm nên Orca từ chối lệnh lưu, phải bấm hai lần.

[↑ Toàn cảnh](#overview)

### Q2
**JSON ngắn hơn khung xem nhưng khi in đẹp lại dài hơn (in đẹp làm dài gấp ~3 lần, #4 risks) thì hiện thế nào?**

**Đã chốt: A** — người dùng chọn theo đề xuất: chỉ in đẹp body ≤ 65.536 ký tự, panel quyết định xin phần theo lần cắt cuối; JSON vẫn đọc được và cùng một kiểu Callout.

#### A. In đẹp, rồi cắt ở khung xem, có Callout và Save (đề xuất, đã chọn)
```mermaid
flowchart LR
  J[JSON vừa khung] -->|in đẹp| T[Chữ đẹp]
  T -->|dài hơn khung| V[Cắt + Callout]
  V -->|panel xin phần| S[Save]
```
- **Được:** vẫn đọc được JSON có thụt dòng; cùng một kiểu Callout như body dài.
- **Mất:** phần cuối JSON chỉ xem được qua Save; phần đã cắt hiện dạng chữ thường, không tô màu JSON (đúng Key Decision "cut view is raw text").

```
chỉ in đẹp khi worker không cắt khung xem (body ≤ 65.536 ký tự) và là JSON hợp lệ
nếu chữ đẹp dài hơn khung: cắt, hiện chữ thường + Callout
panel quyết định xin phần theo lần cắt cuối: worker đã cắt khung xem hoặc chữ đẹp bị cắt
```

- **B. Hiện JSON gốc không in đẹp khi bản đẹp quá dài** — bỏ: JSON 22–64 KB hiện thành một dòng dài khó đọc, hành vi khác nhau tuỳ cỡ.

[↑ Toàn cảnh](#overview)

## Risks
**Bốn rủi ro, ba đã có cách xử lý, một chấp nhận.**

```mermaid
flowchart TD
  W[Worker gửi request] -->|giữ ≤ 5 MB| B[Kho body theo panel]
  B --> H[Worker trả từng phần]
  H --> V[Khung Response body]
  V --> F[Nút Save to file]
  F -.- R1[R1: Orca từ chối lần lưu]:::risk
  R1 --> H1[Nhắc bấm lại]:::handled
  H -.- R2[R2: Mất body hoặc phần lỗi]:::risk
  R2 --> H2[Thử lại, rồi Send lại]:::handled
  V -.- R3[R3: Panel đơ với 5 MB]:::risk
  R3 --> H3[Giới hạn in đẹp, đo log]:::handled
  B -.- R4[R4: Giữ hai bản 5 MB]:::risk
  R4 --> H4[Chấp nhận]:::accepted
  click R1 href "#r1"
  click R2 href "#r2"
  click R3 href "#r3"
  click R4 href "#r4"
  classDef risk fill:#ffe3e3,stroke:#c92a2a,color:#000
  classDef handled fill:#d3f9d8,stroke:#2b8a3e,color:#000
  classDef accepted fill:#fff3bf,stroke:#e67700,color:#000
```

Khác (nhẹ hơn): khi chính lượt Send bị Orca từ chối (quá 1 MiB, quá tải, worker không chạy) panel vẫn hiện "Request failed" không có log như #4 — có từ trước, ngoài phạm vi spec này, người dùng đã chấp nhận (R5); dòng log của panel có hiện trong log plugin hay không là giả định (tài liệu Orca nói lỗi và cảnh báo console của panel hiện ở đó), kiểm ở bước tay; panel giải mã base64 là giả định, kiểm bằng test panel; lưu dữ liệu nhị phân 3 MB từ panel chưa ai chạy, bước tay so mã băm file với server; giới hạn 1 giây / 0,5 giây và khung code đọc từ Orca 1.4.320, Orca 1.4.248 chưa thử.

### R1
**Orca từ chối lần lưu khi nút vừa đổi từ "Preparing file" sang "Save to file".**
- **Khi nào:** Orca chỉ tính cú bấm trên nút đã đứng yên ít nhất 0,5 giây (đã kiểm trong mã panel Orca 1.4.320); bấm ngay khi nút vừa bật thì lệnh lưu bị từ chối. Test panel giả lập không bắt được luật 0,5 giây.
- **Xử lý:** bắt lời từ chối, giữ nguyên nút (không đổi chữ, để lần bấm sau được tính) và hiện dòng cảnh báo dưới nút "Orca did not open the save dialog. Press Save to file again." ([màn 6](./wireframe.html#s6)); ghi log mã lỗi. Test panel ép lệnh lưu bị từ chối để kiểm nhánh này; debug tạm cho bước tay: bật nút Save rồi bấm ngay, log `[DEBUG-large]` kết quả lệnh lưu.

[↑ Rủi ro](#risks)

### R2
**Worker khởi động lại hoặc một lượt xin phần lỗi làm thiếu body.**
- **Khi nào:** worker dừng khi rảnh hoặc khởi động lại khi dev, giữa lúc nhận kết quả và lúc xin xong; lỗi tạm thời của một lượt xin phần.
- **Xử lý:** mỗi body có mã. Worker báo "body không còn" bằng mã lỗi riêng → panel báo ngay. Lỗi khác → thử lại lượt đó tối đa 2 lần, để không bắt Send lại (Send lại gọi server lần nữa, có hại với POST/PUT/DELETE). Vẫn lỗi → Callout danger "Could not prepare the file. Press Send again, then save." ([màn 5](./wireframe.html#s5)). Khung xem giữ phần đầu. Debug tạm: ép lượt xin phần lỗi 1 lần và 3 lần.

[↑ Rủi ro](#risks)

### R3
**Ghép 5 MB hay in đẹp JSON làm panel khựng (AC: tab chuyển được, Send chạy).**
- **Khi nào:** body gần 5 MB, máy chậm; hoặc in đẹp một JSON lớn trong lúc vẽ.
- **Xử lý:** chỉ in đẹp body ≤ 65.536 ký tự (Q2 A), nên JSON 3–5 MB không bao giờ được in đẹp. Dữ liệu đủ để trong biến của module, không đưa vào trạng thái vẽ; chỉ một lần vẽ lại khi xong. Send mới huỷ việc xin phần đang chạy. Log tạm `[DEBUG-large]` ghi số phần và thời gian để đo trên Orca thật.

[↑ Rủi ro](#risks)

### R4
**Bộ nhớ giữ tới hai bản 5 MB (worker và panel).**
- **Khi nào:** sau mỗi body dài; Send mới của cùng panel thay bản cũ. Panel đã đóng vẫn để bản của nó trong worker tới khi worker dừng.
- **Chấp nhận (người dùng đã duyệt):** khoảng 10 MB cho mỗi panel đang mở; panel đã đóng để bản của nó trong worker tới khi worker dừng; không dọn thêm lần này.

[↑ Rủi ro](#risks)

## Steps
Theo [Implementation Checklist](../5-handle-large-response-bodies.md#implementation-checklist), với Q1 A và Q2 A:
1. Giao thức: thêm cờ cut, số byte đã giữ, mã body, cờ "worker đã cắt khung xem" vào kết quả send; thêm request xin một phần (mã body, số thứ tự) trả base64 tối đa 512 KiB byte gốc; mã lỗi riêng cho "body không còn".
2. Worker: đọc stream tới 5 MB rồi dừng tải, cất byte vào kho theo panel (chỉ khi request chưa bị huỷ), cắt phần xem ở 65.536 không tách surrogate; trả từng phần, mã sai thì báo "body không còn".
3. Test worker: route 6 MB → cut, giữ đúng 5.242.880 byte; ghép các phần ra đúng từng byte; mã cũ bị từ chối; hai panel không đè body của nhau; request bị huỷ không ghi kho; cắt không tách emoji ở mép.
4. Panel: cắt khung xem, in đẹp chỉ khi vừa khung, quyết định xin phần theo lần cắt cuối, Callout, nút Preparing/Save, lưu trong cú bấm, thử lại lượt xin phần, nhắc bấm lại khi bị từ chối, Callout lỗi, log mã lỗi. Test panel: JSON ~30 KB in đẹp dài hơn khung vẫn xin phần và lưu đủ; lượt xin phần lỗi 1 lần thì thử lại thành công; mã body sai thì báo Send lại; lệnh lưu bị từ chối thì hiện dòng nhắc.
5. Kiểm bằng `orca plugin check` và `orca plugin shot` ở 360 px.
6. Debug tạm (không commit): server tạm có route 3 MB, 6 MB, đúng 65.536 / 65.537 ký tự, JSON ~30 KB, Latin-1 / nhị phân 3 MB; công tắc ép lượt xin phần lỗi (1 lần, 3 lần); log `[DEBUG-large]` ở panel (số phần, thời gian, kết quả lệnh lưu). Người dùng chạy trên Orca thật, bấm Save ngay khi nút vừa bật, so mã băm file lưu với server, và dán log.
7. Ghi kết quả thật vào techstack: thay dòng "5 MB through `plugin.request` ... guess" bằng giới hạn 1 MiB đã xác minh và cách chia phần; ghi giới hạn khung code 65.536 và luật cú bấm 0,5 giây / 1 giây.

## Report
**Code và test tự động đã xong; còn kiểm tay 5 MB trên Orca thật.**

```mermaid
flowchart TD
  W[✓ Worker gửi request]:::match -->|giữ ≤ 5 MB| B[✓ Kho body theo panel]:::match
  W -->|kết quả + phần xem| P[✓ Giao thức send]:::match
  P --> V[! Khung Response body]:::attention
  V -->|xin từng phần| H[✓ Worker trả từng phần]:::match
  H -->|đọc| B
  V -->|bấm Save| F[! Nút Save to file]:::attention
  F -->|lệnh lưu| D[Hộp thoại lưu Orca]
  N1[N1: Câu chữ khi in đẹp]:::attention -.- V
  N2[N2: Chưa kiểm trên Orca]:::attention -.- F
  N3[N3: Debug nằm ngoài commit]:::differs -.- F
  N4[N4: Cancel có thể không tới worker]:::attention -.- B
  N5[N5: Lỗi vẫn giữ cảnh báo cắt]:::differs -.- V
  click W href "../../../src/worker.ts#L132"
  click B href "../../../src/worker.ts#L23"
  click P href "../../../src/protocol.ts#L38"
  click V href "../../../src/panel.tsx#L254"
  click H href "../../../src/worker.ts#L118"
  click F href "../../../src/panel.tsx#L148"
  click N1 href "#n1"
  click N2 href "#n2"
  click N3 href "#n3"
  click N4 href "#n4"
  click N5 href "#n5"
  classDef match fill:#d3f9d8,stroke:#2b8a3e,color:#000
  classDef attention fill:#fff3bf,stroke:#e67700,color:#000
  classDef differs fill:#e5dbff,stroke:#5f3dc4,color:#000
```

### N1
**JSON ngắn nhưng in đẹp dài hơn khung** hiện câu "first 65536 characters of 28003 bytes" (đúng chữ trong wireframe, đọc hơi lạ).
[↑ Báo cáo](#report)

### N2
**Chưa kiểm trên Orca thật:** lưu 5 MB và so mã băm, luật bấm 0,5 giây, lưu hai lần liên tiếp, ảnh chụp 360 px (`orca plugin shot` cần plugin đã được nạp).
[↑ Báo cáo](#report)

### N3
**Debug tạm (server thử, công tắc lỗi, log) không nằm trong commit**, chỉ có trong worktree; cách dùng ở [testcases](./testcases.md).
[↑ Báo cáo](#report)

### N4
**Plan nói request đã huỷ không ghi vào kho; chưa chắc đúng trên Orca** vì Cancel ở panel có thể không dừng worker (giả định từ review, case 11).
[↑ Báo cáo](#report)

### N5
**Body vừa cắt ở 5 MB vừa lỗi chuẩn bị file** hiện cả cảnh báo cắt lẫn Callout lỗi; câu lỗi đổi thành "Could not fetch the full body. Press Send again, then save."
[↑ Báo cáo](#report)
