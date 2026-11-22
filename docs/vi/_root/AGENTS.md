---

source: AGENTS.md
source_sha256: 32acac39741260f41fe9ee4b9079118312ffc5055b38dc5d7bc9160a089bf185
---

# Frontend AriadnevFeed

Ứng dụng web của AriadnevFeed, một feed công khai song ngữ Việt/Anh dành cho dev tại `feed.ariadnev.com`. Đây là ứng dụng TanStack Start render phía server, triển khai trên Cloudflare Workers. Ở giai đoạn này repo chỉ có chuỗi công cụ, client API sinh từ hợp đồng và một trang trạng thái; thiết kế và tính năng đến sau. AI agent viết code; chủ dự án review.

Repo này là một trong bốn repo (workspace, backend, frontend, infra). Bộ luật nằm ở repo workspace, thư mục `docs/rules/`; các luật lõi dùng chung được chép vào đây thành `.policy/core.md`.

## Đọc trước khi đổi bất cứ thứ gì

1. File này.
2. `.policy/core.md` (mười sáu luật lõi, đầy đủ).
3. Các luật theo chủ đề mà việc của bạn chạm tới, ở repo workspace: `frontend.md`, `api-contract.md`, `testing.md`, `security.md`, `dependencies-and-licences.md`.
4. `README.md` về cách cài đặt, lệnh và các quyết định đã chốt.

## Lệnh

Chạy bằng phiên bản Node trong `.nvmrc`; pnpm tự chuyển sang phiên bản đã ghim trong `package.json`.

| Lệnh                             | Việc làm                                                           |
| -------------------------------- | ------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile` | Cài các phụ thuộc đã khoá và biên dịch message                     |
| `pnpm dev`                       | Máy chủ phát triển ở cổng 3000                                     |
| `pnpm biome ci`                  | Kiểm lint và định dạng                                             |
| `pnpm tsc --noEmit`              | Kiểm kiểu                                                          |
| `pnpm vitest run`                | Test đơn vị                                                        |
| `pnpm build`                     | Bản build production cho Workers                                   |
| `pnpm playwright test`           | Test end-to-end trên bản build production                          |
| `pnpm api:generate`              | Sinh lại client từ `openapi/v1.json`                               |
| `pnpm api:sync`                  | Lấy hợp đồng từ nhánh `develop` của backend rồi sinh lại           |
| `pnpm check:packages`            | Đối chiếu tên gói và giấy phép với các danh sách policy dùng chung |

## Cấu trúc

| Đường dẫn                   | Là gì                                                                              |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `src/routes/`               | Route theo file: route gốc và trang trạng thái                                     |
| `src/i18n/messages/`        | Bộ message `vi.json` và `en.json`; `src/i18n/paraglide/` do máy sinh, không commit |
| `src/lib/api/generated/`    | Client Orval và schema Zod; do máy sinh, không sửa tay                             |
| `openapi/`                  | Hợp đồng `v1.json` đã commit và `SOURCE` (nguồn gốc và SHA-256)                    |
| `prototypes/`               | Prototype thiết kế; không bao giờ import từ `src/`                                 |
| `scripts/`                  | `api-sync.sh`, `check-packages.sh`                                                 |
| `tests/unit/`, `tests/e2e/` | Vitest và Playwright                                                               |
| `.policy/`                  | Gói policy dùng chung do máy sinh; không sửa                                       |

## Những luật hay vấp nhất

- Mọi chuỗi hiển thị cho người dùng lấy từ bộ message, đủ hai ngôn ngữ. Không ghi cứng chữ trong route.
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
