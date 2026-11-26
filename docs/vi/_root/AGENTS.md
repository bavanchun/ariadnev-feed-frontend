---

source: AGENTS.md
source_sha256: 79b10d9a3b63950749f8fbb8a83e44394a6ebe4d3a796b9abfd1568dfb1a33af
---

# Frontend AriadnevFeed

Ứng dụng web của AriadnevFeed, một feed công khai song ngữ Việt/Anh dành cho dev tại `feed.ariadnev.com`. Đây là ứng dụng TanStack Start render phía server, triển khai trên Cloudflare Workers. Repo có các màn hình của ứng dụng, đăng nhập GitHub đi qua server, feed thật, hệ thống thiết kế, và ứng dụng cài đặt được kèm trang ngoại tuyến. AI agent viết code; chủ dự án review.

Repo này là một trong bốn repo (workspace, backend, frontend, infra). Bộ luật nằm ở repo workspace, thư mục `docs/rules/`; các luật lõi dùng chung được chép vào đây thành `.policy/core.md`.

## Đọc trước khi đổi bất cứ thứ gì

1. File này.
2. `.policy/core.md` (mười sáu luật lõi, đầy đủ).
3. Các luật theo chủ đề mà việc của bạn chạm tới, ở repo workspace: `frontend.md`, `api-contract.md`, `testing.md`, `security.md`, `dependencies-and-licences.md`.
4. `README.md` về cách cài đặt, lệnh và các quyết định đã chốt.

## Lệnh

Chạy bằng phiên bản Node trong `.nvmrc`; pnpm tự chuyển sang phiên bản đã ghim trong `package.json`.

| Lệnh                                | Việc làm                                                           |
| ----------------------------------- | ------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile`    | Cài các phụ thuộc đã khoá và biên dịch message                     |
| `pnpm dev`                          | Máy chủ phát triển ở cổng 3000                                     |
| `pnpm biome ci`                     | Kiểm lint và định dạng                                             |
| `pnpm tsc --noEmit`                 | Kiểm kiểu                                                          |
| `pnpm vitest run`                   | Test đơn vị                                                        |
| `pnpm build`                        | Bản build production cho Workers                                   |
| `pnpm playwright test`              | Test end-to-end, độ khớp và axe (`E2E_PORT`, `PROTOTYPE_PORT`)     |
| `pnpm api:generate`                 | Sinh lại client từ `openapi/v1.json`                               |
| `pnpm api:sync`                     | Lấy hợp đồng từ nhánh `develop` của backend rồi sinh lại           |
| `node scripts/render-app-icons.mjs` | Vẽ icon ứng dụng vào `public/icons/` (chỉ khi logo đổi)            |
| `pnpm check:packages`               | Đối chiếu tên gói và giấy phép với các danh sách policy dùng chung |

## Cấu trúc

| Đường dẫn                   | Là gì                                                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/`               | Route theo file: route gốc, trang trạng thái và `/kit`                                                                                                                       |
| `src/features/kit/`         | Các phần của `/kit`, fixture (chỉ là tài liệu) và `kit.css`                                                                                                                  |
| `src/components/`           | `icon/` (Icon, tên, dấu riêng và glyph vẽ lại) và `ui/actions/button-variants.ts`                                                                                            |
| `src/styles/`               | `tokens.css` (nơi duy nhất giữ giá trị thiết kế thô), `theme.css` (ánh xạ Tailwind), `fonts.css`, `base.css`                                                                 |
| `src/lib/`                  | `cn.ts`, `theme/`, `motion/` (provider, token, cookie) và `format/` (số, ngày)                                                                                               |
| `src/lib/api/`              | `client.ts` chỉ chạy ở server (hàm request phía sau Orval), `hal.ts`, `problem.ts`, `features.ts`, `availability.ts`                                                         |
| `src/lib/query/`            | Mặc định của `QueryClient`, server function availability và session, `useFeature`, `useSession`                                                                              |
| `src/pwa/`                  | Mã nguồn service worker, luật cache, đăng ký, hành động cài đặt và trang ngoại tuyến; `public/` giữ manifest và icon                                                         |
| `src/server/`               | Chỉ chạy ở server: env, request middleware, CSRF, security header, kho phiên và Durable Object của nó, `auth/` (bắt đầu đăng nhập, callback, làm mới, đăng xuất)             |
| `src/i18n/messages/`        | Bộ message theo mảng, `<mảng>/vi.json` và `en.json`; `src/i18n/paraglide/` do máy sinh, không commit                                                                         |
| `src/lib/api/generated/`    | Client Orval và schema Zod; do máy sinh, không sửa tay                                                                                                                       |
| `openapi/`                  | Hợp đồng `v1.json` đã commit và `SOURCE` (nguồn gốc và SHA-256)                                                                                                              |
| `prototypes/`               | Prototype thiết kế; không bao giờ import từ `src/`                                                                                                                           |
| `scripts/`                  | `api-sync.sh`, `check-packages.sh`, `serve-prototype.mjs`                                                                                                                    |
| `tests/unit/`, `tests/e2e/` | Vitest, Playwright; helper ở `tests/e2e/support/`; `journey/`, `auth-flow/`, `signed-in/` cần backend local (`signed-in/` có thể dùng tệp trạng thái); CI bỏ qua             |
| `.policy/`                  | Gói policy dùng chung do máy sinh; không sửa                                                                                                                                 |

## Những luật hay vấp nhất

- Mọi chuỗi hiển thị cho người dùng lấy từ bộ message, đủ hai ngôn ngữ. Không ghi cứng chữ trong route.
- Mọi giá trị thiết kế lấy từ token. Không có màu thô trong `src/` ngoài `src/styles/tokens.css`, và không có giá trị tuỳ ý của Tailwind như `p-[13px]`; `w-[var(--sidebar-w)]` được phép. `tests/unit/tokens.test.ts` giữ `tokens.css` bằng `tokens.css` của prototype, nên token đổi ở prototype trước. Bảng màu, bo góc và bóng đổ có sẵn của Tailwind không tồn tại ở đây.
- Khoá message viết snake_case, bắt đầu bằng tên mảng (`common_`, `ui_inputs_`, ...) và chỉ nằm trong các file của mảng đó. Hai ngôn ngữ định nghĩa cùng các khoá.
- Trình duyệt không bao giờ gọi backend và không bao giờ thấy token. Gọi API từ server function qua client được sinh, trả view model, và không bao giờ import `src/server/**` hay `src/lib/api/client.ts` từ code client (build sẽ thất bại nếu làm vậy). Tên biến môi trường, các chế độ và cookie phiên nằm ở [README](README.md#phía-server-dữ-liệu-phiên-và-các-lớp-bảo-vệ-request).
- Màn hình hỏi `useFeature(feature)` xem API có cung cấp tính năng không, và hiển thị trạng thái không khả dụng đã thiết kế khi không; tính năng mới chỉ thêm một quan hệ vào `src/lib/api/features.ts`.
- Mọi request thay đổi trạng thái cần header `X-CSRF-Token` của phiên. Phiên chỉ do đăng nhập tạo ra.
- Service worker chỉ lưu response khi server đánh dấu `X-AV-Cacheable: public`, và không bao giờ lưu response `private` hay `no-store`, có đặt cookie, hoặc thuộc `/auth`, `/account`, `/admin`, `/api`, `/_serverFn`. Các luật nằm ở `src/pwa/cache-rules.ts`; chỉ đổi cùng với test của chúng. Điều hướng tới `/sign-in`, `/auth/*` và `/_serverFn` không bao giờ đi qua worker. Trang thường không có giới hạn thời gian mạng; chỉ trang digest có. Cách thử worker ngoại tuyến có ở [README](README.md#ứng-dụng-cài-đặt-được).
- Chỉ đổi ngôn ngữ qua `switchLocale` trong `src/lib/locale/switch-locale.ts`, không tự gọi `setLocale` của Paraglide rồi tải lại. Trang giữ ngôn ngữ mà server đã render cho tới khi tải lại.
- Định dạng số và ngày bằng `src/lib/format/`, không dùng `Intl` trong component. Làm animation bằng các phần tử `m.*` từ `motion/react-m` bên trong `MotionProvider`, và đọc thời lượng, easing từ `src/lib/motion/tokens.ts`.
- Client trong `src/lib/api/generated/` được sinh lại, không sửa tay. Job CI `contract` đỏ khi có bất kỳ khác biệt nào.
- Không file nào trong `src/` import từ `prototypes/`; Biome làm hỏng build khi có.
- Chỉ ghim phiên bản chính xác, kể cả công cụ. Đọc tài liệu hiện hành trước khi thêm hoặc nâng gói, và đối chiếu với danh sách giấy phép và tên gói.
- Ngoại lệ `WITH` cần được duyệt theo đúng cặp giấy phép và ngoại lệ. Xem [phần kiểm tra gói trong README](README.md#ci).
- Không bao giờ tắt, bỏ qua hay nới một check. Không commit secret hay file dotenv. `wrangler.jsonc` không chứa giá trị secret.
- Nhánh, commit và pull request theo luật workspace (tên nhánh GitFlow, Conventional Commits bằng tiếng Anh, squash vào `develop`, không push thẳng vào `main` hay `develop`).

## Trước khi kết thúc

```bash
pnpm biome ci && pnpm tsc --noEmit && pnpm vitest run && pnpm build
pnpm playwright test                              # khi đổi trang hoặc xử lý locale
bash scripts/check-packages.sh                    # khi đổi phụ thuộc
bash .policy/check-docs-parity.sh .               # bản dịch đủ và còn mới
lefthook run pre-commit                           # quét secret trên file staged
```

Cập nhật `README.md`, `AGENTS.md` và bản dịch tiếng Việt dưới `docs/vi/_root/` khi hành vi, cách cài đặt hoặc lệnh thay đổi.

## Skill

| Việc                                      | Skill                                           |
| ----------------------------------------- | ----------------------------------------------- |
| Phiên bản thư viện hoặc công cụ hiện hành | `ak-docs-seeker` (luôn gọi trước khi ghim)      |
| TanStack Start, router, server function   | `ak-tanstack`                                   |
| Component và mẫu giao diện                | `ak-frontend-development`, `ak-frontend-design` |
| Tailwind                                  | `ak-ui-styling`                                 |
| Test                                      | `ak-web-testing`, `ak-test`                     |
| Lỗi chưa rõ nguyên nhân                   | `ak-debug` (luôn gọi trước khi sửa)             |
| Review trước khi merge                    | `ak-code-review`                                |
| Commit, push, pull request                | `ak-git`, `ak-github`                           |
| Tài liệu, `AGENTS.md`, `CLAUDE.md`        | `ak-docs`, `ak-folder-context`                  |

## Khi bị chặn

Dừng lại và báo: bạn đã thử gì, cái gì hỏng, bạn cần gì. Không lách luật, không lách điều kiện còn thiếu hay check đã đỏ. Cải tiến ngoài phạm vi việc của bạn thì báo dưới dạng đề xuất, đừng tự làm.
