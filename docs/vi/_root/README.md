---

source: README.md
source_sha256: 3a68eb91e325c261004d99b8cb86e7c121dc3f4f9e2c353aa909e8894d5a9f94
---

# Frontend AriadnevFeed

Ứng dụng web của AriadnevFeed (`feed.ariadnev.com`): TanStack Start render phía server, triển khai trên Cloudflare Workers. Giai đoạn này có chuỗi công cụ, client sinh từ hợp đồng API, message tiếng Việt và tiếng Anh, và một trang trạng thái hiển thị tên ứng dụng, phiên bản build và ngôn ngữ hiện tại, kèm nút đổi ngôn ngữ. Thiết kế, component và tính năng đến ở các giai đoạn sau.

Luật của repo này nằm ở `AGENTS.md` và `.policy/core.md`. Repo workspace giữ bộ luật đầy đủ.

## Yêu cầu

- Node.js 24.22.3 (xem `.nvmrc`; `package.json` cho phép 24.22.3 trở lên trong dòng 24)
- pnpm 12.21.0. `package.json` ghim nó trong `packageManager`, và pnpm 12 tự chuyển sang đúng phiên bản đó.
- Không cần Docker.

## Cài đặt và lệnh

```bash
pnpm install --frozen-lockfile   # cài phụ thuộc đã khoá và biên dịch message
pnpm dev                         # máy chủ phát triển tại http://localhost:3000
pnpm build                       # bản build production cho Workers
pnpm preview                     # chạy bản build trong runtime Workers ở cổng 4173
```

| Kiểm tra          | Lệnh                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint và định dạng | `pnpm biome ci`                                                                                                                                       |
| Kiểu              | `pnpm tsc --noEmit`                                                                                                                                   |
| Test đơn vị       | `pnpm vitest run`                                                                                                                                     |
| Test end-to-end   | `pnpm playwright test` (build, chạy bản build ở cổng 4173, điều khiển Chromium; cài trình duyệt một lần bằng `pnpm exec playwright install chromium`) |
| Gói               | `pnpm check:packages`                                                                                                                                 |

`pnpm install` chạy trình biên dịch Paraglide (script `prepare`) và ghi ra `src/i18n/paraglide/`. Thư mục đó do máy sinh, git bỏ qua, và được dựng lại ở mỗi lần cài và mỗi lần `vite build`.

## Hợp đồng API và client được sinh

`openapi/v1.json` là hợp đồng đã commit. `openapi/SOURCE` ghi nguồn gốc của nó (`source=seed` hoặc `source=backend`), commit của backend và SHA-256 của `v1.json`. Orval biến hợp đồng thành client `fetch` và schema Zod dưới `src/lib/api/generated/`. Không ai sửa các file đó.

- Sinh lại: `pnpm api:generate`.
- Lấy hợp đồng từ backend: `pnpm api:sync`. Lệnh fetch bản clone backend nằm cạnh repo này (`../backend`, hoặc đường dẫn trong `BACKEND_DIR`), đọc `api/openapi/v1.json` từ `origin/develop` bằng `git show` (không bao giờ đọc cây làm việc), cập nhật `openapi/SOURCE` rồi sinh lại client.
- Cho tới lần đồng bộ đầu tiên, hợp đồng là bản mầm trong gói policy dùng chung (`.policy/contracts/openapi-seed-v1.json`), chỉ mô tả `GET /v1`.
- Job CI `contract` kiểm mã băm đã ghi và sinh lại client; có bất kỳ khác biệt nào là đỏ.

Trình duyệt không bao giờ gọi backend. Server function và lớp bọc mỏng quanh client được thêm khi một trang lần đầu cần dữ liệu.

## Ngôn ngữ

Message nằm ở `src/i18n/messages/vi.json` và `en.json`, được Paraglide biên dịch thành hàm có kiểu (`m.status_running()`); thiếu khoá là lỗi kiểu. Tiếng Việt là locale gốc. Máy chủ chọn locale từ cookie `PARAGLIDE_LOCALE`, rồi từ header `Accept-Language`, rồi mới về tiếng Việt. URL không có tiền tố locale. Trang trạng thái đổi ngôn ngữ bằng cách đặt cookie rồi tải lại.

`src/server.ts` bọc handler của TanStack Start trong middleware Paraglide, và `wrangler.jsonc` trỏ `main` vào nó. Nếu trỏ `main` vào server entry riêng của framework thì middleware bị bỏ qua và mọi request đều render bằng locale gốc.

## Các quyết định đã chốt khi dựng khung

- **`nodejs_compat` tắt.** Middleware Paraglide cần `AsyncLocalStorage`. Trên runtime Workers (`vite preview`, ngày tương thích 2026-11-19) khi tắt cờ, cookie thắng header, `Accept-Language: en` cho ra tiếng Anh, ngôn ngữ không hỗ trợ cho ra tiếng Việt, và 60 request đồng thời xen kẽ không bao giờ thấy locale của nhau. Chỉ bật cờ khi một phụ thuộc về sau buộc phải có, và ghi lý do vào đây.
- **TypeScript 7.0.2 chạy được cả chuỗi công cụ.** Sinh route, trình biên dịch Paraglide, Orval, Vitest, Playwright, Biome, `vite build` và `tsc` đều chạy không cần alias `@typescript/typescript6`, nên không cài alias nào.
- **Ranh giới prototype là một luật Biome.** `noRestrictedImports` với mẫu `**/prototypes` và `**/prototypes/**` làm hỏng khi `src/` import `prototypes/` theo kiểu tĩnh, kiểu chỉ có hiệu ứng phụ hoặc kiểu động.
- **`pnpm-workspace.yaml` chỉ cho phép script build của `esbuild` và `workerd`.** Nếu pnpm báo một gói khác đòi chạy script build, hãy dừng và báo; đừng thêm vào.
- **Hai phiên bản ghim khác kế hoạch.** `@tanstack/react-router` là 1.170.46 vì `@tanstack/react-start` 1.169.7 phụ thuộc đúng phiên bản đó và router không có bản 1.169.7. `orval` là 8.48.0 vì 8.49.0 chưa đủ một ngày tuổi và tuổi phát hành tối thiểu của pnpm từ chối nó; nâng bằng một dòng khi nó qua cổng.
- **Plugin định dạng message của Paraglide là phụ thuộc đã ghim.** Mẫu dự án mặc định tải nó từ CDN lúc biên dịch. `@inlang/plugin-message-format` 4.5.0 được cài từ npm và tham chiếu bằng đường dẫn trong `project.inlang/settings.json`, nên biên dịch không cần mạng và chỉ chạy code đã khoá.

## CI

`.github/workflows/ci.yml` chạy khi có pull request và khi push vào `develop` và `main`:

| Job        | Việc làm                                                                           |
| ---------- | ---------------------------------------------------------------------------------- |
| `policy`   | Workflow dùng chung từ repo workspace tại một commit đã ghim                       |
| `verify`   | Cài với lockfile đóng băng, `biome ci`, `tsc --noEmit`, `vitest run`, `vite build` |
| `contract` | Mã băm trong `openapi/SOURCE` khớp `v1.json`; sinh lại client không đổi gì         |
| `e2e`      | Playwright trên Chromium với bản build production                                  |
| `licences` | `scripts/check-packages.sh`                                                        |
| `required` | Đỏ trừ khi mọi job ở trên thành công; ruleset của nhánh yêu cầu job này            |

[`scripts/check-packages.sh`](../../../scripts/check-packages.sh) kiểm tra tên và giấy phép của các gói đã resolve. Gói truy cập được từ `dependencies` dùng tầng thư viện. Công cụ phát triển và build dùng tầng độc lập. Biểu thức SPDX `OR` hợp lệ cần ít nhất một vế được phép, còn `AND` cần tất cả các vế được phép. Dấu ngoặc xác định cách nhóm các vế. Biểu thức `WITH` cần cả giấy phép gốc và mục chứa đúng cặp `X WITH exception` trong tầng tương ứng. Danh sách cấm có hiệu lực ưu tiên nếu cùng một điều khoản đã được cho phép. Mã định danh chưa biết và biểu thức sai cú pháp đều bị từ chối.

## Hook và changelog

Chạy `lefthook install` một lần cho mỗi bản clone. Các hook kiểm commit message, quét secret, kiểm tên nhánh và chặn nhánh được bảo vệ đến từ `.policy/lefthook-base.yml`; `lefthook.yml` thêm `biome check` trên file staged. Changelog được sinh lúc phát hành bằng `git-cliff` từ `cliff.toml`, không sửa tay.
