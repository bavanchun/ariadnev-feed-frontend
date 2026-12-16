---

source: README.md
source_sha256: 6033f72a33261dcf4afe7cc2e55db5c7936911d96e24a106eb8c64b952f01792
---

# Frontend AriadnevFeed

Ứng dụng web của AriadnevFeed (`feed.ariadnev.com`): TanStack Start render phía server, triển khai trên Cloudflare Workers. Ứng dụng có các màn hình dưới `src/routes/` (trang giới thiệu, đăng nhập, trang chủ, feed, tài khoản, quản trị và các màn khác) với message tiếng Việt và tiếng Anh, đăng nhập GitHub đi qua server, feed thật đọc từ backend, hệ thống thiết kế, và ứng dụng cài đặt được có trang ngoại tuyến. Tới nay feed là tính năng duy nhất có nguồn dữ liệu (`src/features/feed/sources/`).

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

| Kiểm tra          | Lệnh                                                                                                                                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint và định dạng | `pnpm biome ci`                                                                                                                                                                                                        |
| Kiểu              | `pnpm tsc --noEmit`                                                                                                                                                                                                    |
| Test đơn vị       | `pnpm vitest run`                                                                                                                                                                                                      |
| Test end-to-end   | `pnpm playwright test` (build, chạy bản build ở `E2E_PORT` (mặc định 4173) và prototype ở `PROTOTYPE_PORT` (mặc định 4174), điều khiển Chromium; cài trình duyệt một lần bằng `pnpm exec playwright install chromium`) |
| Gói               | `pnpm check:packages`                                                                                                                                                                                                  |

`pnpm install` chạy trình biên dịch Paraglide (script `prepare`) và ghi ra `src/i18n/paraglide/`. Thư mục đó do máy sinh, git bỏ qua, và được dựng lại ở mỗi lần cài và mỗi lần `vite build`.

## Hợp đồng API và client được sinh

`openapi/v1.json` là hợp đồng đã commit. `openapi/SOURCE` ghi nguồn gốc của nó (`source=seed` hoặc `source=backend`), commit của backend và SHA-256 của `v1.json`. Orval biến hợp đồng thành client `fetch` và schema Zod dưới `src/lib/api/generated/`. Không ai sửa các file đó.

- Sinh lại: `pnpm api:generate`.
- Lấy hợp đồng từ backend: `pnpm api:sync`. Lệnh fetch bản clone backend nằm cạnh repo này (`../backend`, hoặc đường dẫn trong `BACKEND_DIR`), đọc `api/openapi/v1.json` từ `origin/develop` bằng `git show` (không bao giờ đọc cây làm việc), cập nhật `openapi/SOURCE` rồi sinh lại client.
- Cho tới lần đồng bộ đầu tiên, hợp đồng là bản mầm trong gói policy dùng chung (`.policy/contracts/openapi-seed-v1.json`), chỉ mô tả `GET /v1`.
- Job CI `contract` kiểm mã băm đã ghi và sinh lại client; có bất kỳ khác biệt nào là đỏ.

Trình duyệt không bao giờ gọi backend. Server function gọi nó qua lớp bọc mô tả ở [Phía server](#phía-server-dữ-liệu-phiên-và-các-lớp-bảo-vệ-request).

## Phía server: dữ liệu, phiên và các lớp bảo vệ request

Trình duyệt chỉ nói chuyện với server function. Server function gọi backend, và không token nào tới được trình duyệt.

### Cấu hình

Mọi tên dưới đây được đọc từ môi trường của Worker. Không giá trị nào được commit: `wrangler.jsonc` chỉ giữ binding và migration của nó. Ở máy local, chép `.dev.vars.example` thành `.dev.vars` (git bỏ qua file này) rồi điền; trên production, biến và secret được đặt trên Worker.

| Tên                  | Loại                   | Là gì                                                                                                              |
| -------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `API_BASE_URL`       | biến                   | URL gốc của API backend. Không đặt nghĩa là app chạy ở chế độ "API chưa cấu hình".                                 |
| `PUBLIC_ORIGIN`      | biến                   | Origin mà app được phục vụ. Bước kiểm tra request so `Origin` với nó; không đặt thì dùng origin của chính request. |
| `OIDC_ISSUER`        | biến                   | Issuer của nơi đăng nhập (chính là API), đúng như API công bố, kèm dấu gạch chéo cuối; không bao giờ bị sửa.       |
| `OIDC_CLIENT_ID`     | biến                   | Client id của web app tại issuer.                                                                                  |
| `OIDC_CLIENT_SECRET` | secret                 | Client secret. Giá trị nằm ở mục vault `ARIADNEV_WEB_CLIENT_SECRET`; không bao giờ in ra hay commit.               |
| `SESSION`            | binding Durable Object | Kho phiên (class `SessionObject`, lưu trữ SQLite), khai báo trong `wrangler.jsonc`.                                |

Để chạy với backend local (`aspire run` ở repo backend), đặt trong `.dev.vars`: `API_BASE_URL=http://localhost:18081`, `PUBLIC_ORIGIN=http://localhost:3000`, `OIDC_ISSUER=http://localhost:18081/v1/` và `OIDC_CLIENT_ID=ariadnev-feed-web`, rồi lấy secret từ vault. Không có `API_BASE_URL` app vẫn chạy: mọi tính năng báo `unavailable`, không request nào rời khỏi app, và không ai đăng nhập.

### Client API

`orval.config.ts` đưa mọi request được sinh qua `apiFetch` trong `src/lib/api/client.ts`. Hàm này thêm tiền tố `API_BASE_URL`, xin `application/prs.hal-forms+json`, áp timeout 8 giây, giữ nguyên header `Authorization` và `If-None-Match` mà người gọi đặt (`withAccessToken(token)` dựng header đầu), không bao giờ đi theo redirect (câu trả lời 3xx thành `ApiProblem`, nên token không thể rời API), trả về `304`, biến mọi câu trả lời non-2xx khác thành `ApiProblem` (các trường Problem Details cùng `status`) và mọi lỗi mạng thành `ApiUnreachable`. Module import `@tanstack/react-start/server-only`, nên import nó từ code client làm `pnpm build` thất bại. `src/lib/api/hal.ts` đọc link, resource nhúng, template và `cursor` mờ nằm trong href `next` và `prev`.

### Tính năng có sẵn

Một tính năng bật khi resource gốc (`GET /v1`) có quan hệ link của nó; `src/lib/api/features.ts` liệt kê các tính năng và quan hệ, và đánh dấu những tên mới chỉ là dự kiến. Đăng nhập còn cần `OIDC_ISSUER`, `OIDC_CLIENT_ID` và một tài liệu discovery trả lời được, đọc tại link của resource gốc chỉ khi link đó nằm trong origin của issuer; lần dò thất bại được nhớ 5 giây chứ không phải 60. Server function `getAvailability` trả `available`, `unavailable` hoặc `unreachable` cho từng tính năng; màn hình gọi `useFeature(feature)` (React Query key `["root"]`, thời gian cũ 60 giây). Server giữ tài liệu gốc và câu trả lời discovery trong bộ nhớ 60 giây, nên một lượt xem trang không tốn thêm lệnh gọi nào tới backend; request mang token không bao giờ dùng bộ nhớ đó. Router tạo một `QueryClient` cho mỗi request, bắt đầu việc đọc availability và session trong lúc trang render, rồi stream kết quả tới trình duyệt cùng trang (`@tanstack/react-router-ssr-query`). Mặc định: thời gian cũ 30 giây, không refetch khi cửa sổ lấy lại focus, thử lại một lần với API không tới được hoặc lỗi server, không thử lại với 4xx.

### Phiên, cookie và các lớp bảo vệ request

- **Kho lưu.** Mỗi session id một Durable Object (`src/server/session/`). Nó giữ token, tóm tắt người dùng và một CSRF token. `refreshTokens(id, expectedRefreshToken, redeem)` chạy refresh bên trong object: mỗi lần xoay token chỉ đổi một lần dù bao nhiêu request cùng hỏi, các request còn lại dùng chung kết quả hoặc nhận token đã lưu, và access, refresh cùng ID token mới nhất được thay cùng lúc. `redeem` chạy trong request gọi; chỉ `invalid_grant` mới kết thúc phiên, mọi lỗi khác để token nguyên như cũ. Các bảng được tạo ở lần ghi đầu tiên, nên đọc một id chưa ai đăng nhập không lưu gì, và mọi lời gọi khiến object trống đều xóa sạch lưu trữ của nó. Phiên hết hạn sau 14 ngày không dùng hoặc tối đa 30 ngày, do alarm thực thi và kiểm tra lại ở mỗi lần đọc. `SessionStore` trong `src/server/session/types.ts` là interface; `durable-session-store.ts` là bản triển khai duy nhất. Cùng interface đó giữ giao dịch đăng nhập (`putAuthTransaction`, `takeAuthTransaction`): đọc một lần là mất, và hết hạn sau 10 phút.
- **Cookie.** `__Host-av-session`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, không có `Domain`; giá trị là 256 bit ngẫu nhiên dạng base64url. Chỉ callback đăng nhập mới tạo nó. Chromium chấp nhận cookie `Secure` trên `http://localhost`; Safari thì không, nên đăng nhập local và các bài test dùng Chromium.
- **Request middleware** (`src/server/middleware.ts`, chạy từ `src/server.ts` bên trong middleware Paraglide): nạp phiên được cookie nêu tên, xoá cookie của phiên không còn, và thêm `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy: frame-ancestors 'none'` và `X-Frame-Options: DENY` vào mọi response. Response cho người đã đăng nhập còn có `Cache-Control: private, no-store`, nên không cache dùng chung và không service worker nào được giữ nó. Chính sách script đầy đủ với nonce không thuộc giai đoạn này.
- **CSRF.** Mọi request có method khác `GET`, `HEAD`, `OPTIONS` phải đến từ `PUBLIC_ORIGIN` (`Origin`, hoặc `Sec-Fetch-Site: same-origin` khi không có `Origin`) và mang token của phiên trong `X-CSRF-Token`, hoặc trong trường ẩn `_csrf` của một form post. Nếu không, câu trả lời là `403` Problem Details. Khách không có phiên thì không có token, nên không có gì làm thay đổi trạng thái được chấp nhận từ họ, trừ một ngoại lệ: `POST /auth/github` (bước bắt đầu đăng nhập) không cần token vì chưa có token nào; kiểm tra nguồn gốc vẫn áp dụng. Token đến trang qua `getCsrfToken()`; nó chỉ có tác dụng cùng với cookie phiên.
- **Các route đăng nhập** (`src/server/auth/`, được trả lời trong `src/server.ts` trước router). `/auth/github` (POST từ form đăng nhập, GET từ liên kết) tạo state, nonce và PKCE verifier trên server, giữ chúng thành một giao dịch đăng nhập và chỉ đưa cho trình duyệt id ngẫu nhiên của nó trong `__Host-av-auth` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 10 phút) trước khi chuyển nó tới endpoint authorize của backend; `return` không phải đường dẫn trên site này sẽ thành `/home`. `/auth/callback` lấy giao dịch đúng một lần (lần thăm thứ hai rơi vào `/sign-in?error=expired`), kiểm tra `state` và `iss`, đổi code ở token endpoint bằng verifier và client secret, xác thực ID token, tạo phiên, và trả `Cache-Control: no-store`. Lỗi đi tới `/sign-in?error=` với `access_denied`, `expired`, `invalid` hoặc `unavailable`, không bao giờ kèm chữ của nhà cung cấp. `POST /auth/sign-out` thu hồi refresh token, huỷ phiên và xoá cookie kể cả khi thu hồi thất bại (access token backend đã cấp còn sống tối đa 15 phút nữa), rồi chuyển hướng qua endpoint end-session của backend. Access token được làm mới khi `getSessionSummary()` thấy nó sắp hết, mỗi lần xoay token một lần, bên trong `waitUntil`, và tóm tắt người dùng được đọc lại từ `GET /v1/me` khi đăng nhập và mỗi lần làm mới.
- **Feed.** `getFeedPage` và `getFeedItem` ánh xạ item của API sang view model của màn hình. Giá trị tiếp nối mà một trang mang là liên kết `next` của API; trước khi dùng, server kiểm tra nó là tham chiếu tương đối tới collection feed chỉ với khoá `cursor` và `limit`, rồi tự dựng request. Bài có địa chỉ gốc không phải `http` hay `https` bị bỏ khỏi danh sách kèm một cảnh báo ở server (id và lý do, không bao giờ kèm địa chỉ). `src/server/public-cache.ts` giữ tối đa 200 câu trả lời công khai mỗi isolate cùng ETag và kiểm tra lại bằng `If-None-Match`.
- **Mục không tồn tại.** Các route chi tiết (bài `/feed/<id>`, digest theo ngày `/digest/<date>`, repository `/repos/<owner>/<name>` và trang so sánh `/compare?ids=`) tải mục của mình trước khi render, vào đúng mục cache mà màn hình đọc (`src/app/reject-unknown-item.ts`). Khi API trả 404, app trả HTTP 404 kèm màn hình không tìm thấy; mọi lỗi API khác vẫn là trạng thái lỗi chung của màn hình. Khi API không cung cấp tính năng, hoặc không có source nào trong `src/features/*/sources/` hiển thị được nó, app không hỏi API và màn hình hiện trạng thái không khả dụng; hiện chỉ feed có source.
- **Chỉ view model.** Server function trả thứ màn hình hiển thị, không bao giờ trả access, refresh hay ID token. `getSessionSummary()` trả `null` hoặc `{ displayName, githubLogin, avatarUrl, roles }`; `roles` chứa tên các vai trò mà `GET /v1/me` trả về và để trống khi câu trả lời không có vai trò nào.

### Đăng nhập local, hành trình và dự án visual đã đăng nhập

Backend chỉ đăng ký `http://localhost:3000/auth/callback` ở local, nên các lần chạy này dùng cổng 3000 và không gì khác được giữ nó (`lsof -i :3000`). Chạy backend với đăng nhập phát triển (`aspire run --apphost src/AriadnevFeed.AppHost/AriadnevFeed.AppHost.csproj -- <options>`, với `ARIADNEV_WEB_CLIENT_SECRET` được export âm thầm như README của nó nói). Hai lần chạy bên dưới cần khởi động backend riêng. Lần chạy journey và auth-flow dùng `--github-stand-in --seed-feed` và không có `--dev-admin`: journey của feed cần feed mẫu 30 mục để có trang thứ hai, còn `--dev-admin` khiến stand-in hỏi tài khoản nào đăng nhập. Lần chạy visual đã đăng nhập dùng `--github-stand-in --dev-admin`. Đặt secret vào `.dev.vars` thành `OIDC_CLIENT_SECRET` qua vault (không bao giờ in ra), và dùng Chromium. Worker của bản preview chỉ đọc cấu hình từ `.dev.vars`; biến export trong shell không tới được nó, và khi đó đăng nhập bị tắt. Vì vậy `.dev.vars` cũng chứa `API_BASE_URL=http://localhost:18081`, `PUBLIC_ORIGIN=http://localhost:3000`, `OIDC_ISSUER=http://localhost:18081/v1/` và `OIDC_CLIENT_ID=ariadnev-feed-web`, mỗi dòng một biến.

```bash
OIDC_ISSUER=http://localhost:18081/v1/ E2E_PORT=3000 PROTOTYPE_PORT=4139 pnpm playwright test tests/e2e/journey tests/e2e/auth-flow   # feed, đăng nhập, đăng xuất và các kiểm tra bảo mật
E2E_PORT=3000 PROTOTYPE_PORT=4139 pnpm playwright test --project=signed-in-visual              # đăng nhập trước, rồi chạy các kiểm tra trong tests/e2e/signed-in
```

CI không có backend. Các dự án mặc định của nó (`chromium` và `reduced-motion`) bỏ ra ngoài `tests/e2e/journey/`, `tests/e2e/auth-flow/` và `tests/e2e/signed-in/`. Dự án `journey` (hai thư mục đầu) chỉ có khi được gọi theo đường dẫn hoặc với `E2E_BACKEND=1`. Các dự án đã đăng nhập chỉ có với `--project=signed-in-visual` hoặc `E2E_SIGNED_IN=1`. Bộ mặc định kiểm tra các route đăng nhập khi không có backend (`tests/e2e/bff/auth-routes.spec.ts`).

`signed-in-visual` chạy mọi thứ trong `tests/e2e/signed-in/`: so các màn hình trang chủ, tài khoản và quản trị, kiểm tra mọi địa chỉ quản trị trả 403 cho thành viên, tên của nút menu tài khoản (chữ viết tắt đang hiển thị, rồi đến nhãn của nút) kèm axe, và chiều cao trang chủ qua hydration. Nó phụ thuộc `signed-in-setup` (`tests/e2e/support/sign-in.setup.ts`), dự án này đăng nhập qua đăng nhập phát triển hai lần, chọn thành viên phát triển rồi quản trị viên phát triển trên trang chọn tài khoản của máy chủ giả lập, và ghi `.auth/member.json` và `.auth/admin.json` (git bỏ qua; đường dẫn ở `tests/e2e/support/session-states.ts`). Bước setup quản trị báo lỗi kèm thông điệp khi backend chạy không có `--dev-admin`. Dự án chạy với vai trò thành viên; `admin.visual.spec.ts` dùng phiên quản trị. Đặt `E2E_MEMBER_STATE` hoặc `E2E_ADMIN_STATE` tới một tệp trạng thái có sẵn thì dùng phiên đó và bỏ bước setup tương ứng. `home-stable-first-paint.spec.ts` mở ngữ cảnh trình duyệt riêng cho từng khung nhìn và giao diện, và trao cho nó phiên của dự án, nên nó đăng nhập giống các kiểm tra đã đăng nhập khác.

Bộ visual đã đăng nhập chưa đạt trọn bộ: 32 khung quản trị của `admin.visual.spec.ts` (tám route quản trị ở cả hai theme, trên máy tính và điện thoại) còn thất bại cho tới khi có API quản trị, vì đến lúc đó sản phẩm hiển thị trạng thái quản trị chưa dùng được. Việc này được theo dõi ở [#83](https://github.com/bavanchun/ariadnev-feed-frontend/issues/83), theo quyết định của chủ dự án ngày 2026-12-13. `admin.visual.spec.ts` cần phiên của tài khoản quản trị: quản trị viên phát triển (backend `--dev-admin`, cần `roles` trong `GET /v1/me` của backend) hoặc tệp mà `E2E_ADMIN_STATE` chỉ tới.

Dữ liệu xếp hạng còn cần một backend local có lịch sử kho lưu trữ. Khởi động backend bằng `aspire run --apphost src/AriadnevFeed.AppHost/AriadnevFeed.AppHost.csproj -- --github-stand-in --seed-repositories`, và export `ARIADNEV_WEB_CLIENT_SECRET` một cách âm thầm trước đó, như README của backend hướng dẫn. Tùy chọn này theo dõi các kho lưu trữ của máy chủ giả lập và ghi cho chúng 40 ngày số sao giả, nên các trang xếp hạng và kho lưu trữ có số liệu để hiển thị. Tùy chọn chỉ hoạt động trong môi trường Development, và chỉ trong bản build Debug của backend. Khi đang chạy, `POST /development/repositories/next-day` trên listener health của Ingestion thêm một ngày số sao và công bố xếp hạng của ngày đó. Listener là `http://localhost:18082` và chỉ bind loopback, nên hãy chạy `curl --fail -X POST http://localhost:18082/development/repositories/next-day` từ cùng máy. Phản hồi chứa ngày `asOf` mới. Trang xếp hạng đang mở sẽ tự làm mới, vì luồng live gửi thông báo `rankings-published` cho mỗi lần công bố và trang tải lại các xếp hạng đang hiển thị.

## Ngôn ngữ

Message nằm trong một thư mục cho mỗi mảng, `src/i18n/messages/<mảng>/vi.json` và `en.json`, và được Paraglide biên dịch thành hàm có kiểu (`m.common_status_running()`); thiếu khoá là lỗi kiểu. Các mảng là `common`, `kit`, `ui-inputs`, `ui-overlays`, `ui-display`, `charts`, `palette`, `landing`, `auth`, `core`, `home`, `account`, `admin` và `pwa`, và mọi file đều được liệt kê trong `project.inlang/settings.json`. Khoá viết snake_case và bắt đầu bằng tên mảng (`common_`, `ui_inputs_`, ...). Một khoá chỉ được định nghĩa trong một file, và hai ngôn ngữ phải định nghĩa cùng các khoá; `tests/unit/messages.test.ts` kiểm cả hai điều. Tiếng Việt là locale gốc. Server chọn locale từ cookie `PARAGLIDE_LOCALE`, rồi tới header `Accept-Language`, rồi lùi về tiếng Việt. URL không có tiền tố locale. Nút đổi ngôn ngữ (thanh trên cùng, các màn hình hệ thống, trang giới thiệu, tuỳ chọn tài khoản, bảng lệnh và trang trạng thái) đi qua `switchLocale` trong `src/lib/locale/switch-locale.ts`: hàm này ghi cookie rồi tải lại, để server render ngôn ngữ mới. Ở trình duyệt có Cookie Store API, việc tải lại chờ một lần đọc qua API đó; đây không phải bảo đảm, và trình duyệt không có API này có thể quay lại ở ngôn ngữ cũ. Trong trình duyệt, ngôn ngữ được đọc từ `<html lang>` mà server đã render, suốt vòng đời của trang (`src/lib/locale/rendered-locale.ts`), nên chữ và `lang` luôn khớp nhau.

Số, phần trăm, số có dấu, thời gian tương đối và ngày đi qua `src/lib/format/`, dùng locale hiện tại, múi giờ `Asia/Ho_Chi_Minh` và dấu trừ thật (U+2212). Đừng gọi `Intl` trực tiếp trong component.

`src/server.ts` bọc handler của TanStack Start trong middleware Paraglide, và `wrangler.jsonc` trỏ `main` vào nó. Nếu trỏ `main` vào server entry riêng của framework thì middleware bị bỏ qua và mọi request đều render bằng locale gốc.

## Nền tảng thiết kế

Thiết kế đã duyệt là prototype trong `prototypes/depth-v2/`. Giá trị của nó đến sản phẩm qua các lớp sau, và không nơi nào khác được giữ giá trị thiết kế thô.

- **Token.** `src/styles/tokens.css` khai báo mọi custom property của `tokens.css` trong prototype với cùng tên, giá trị và phạm vi selector (tối trên `:root`, sáng dưới `data-theme="light"`, giảm chuyển động dưới `prefers-reduced-motion` và `data-motion="reduce"`). `tests/unit/tokens.test.ts` so hai file và đỏ khi có bất kỳ khác biệt nào, nên mọi thay đổi token bắt đầu từ prototype.
- **Tailwind.** `src/styles/theme.css` bỏ theme mặc định của Tailwind và ánh xạ token vào các namespace của nó bằng `@theme inline`; không có bảng màu, bo góc hay bóng đổ có sẵn. Utility có tên trùng tên token (`font-sans`, `shadow-1`, `ease-out`, `blur-md`, `tracking-num`) được khai báo bằng `@utility`, vì đăng ký nó làm khoá theme sẽ sinh ra biến tự tham chiếu chính nó. Các bước spacing theo token: `p-4` là 16px và `p-8` là 40px. Breakpoint được đặt tên cho mọi độ rộng mà prototype đổi bố cục: `phone-s` 420, `phone` 480, `phone-l` 560, `sm` 640, `tablet-s` 720, `md` 768, `tablet` 900, `laptop-s` 1000, `lg` 1024, `laptop` 1100 và `xl` 1200 px. `min-tablet:` áp dụng từ 900px trở lên và `max-tablet:` dưới 900px (tức `max-width: 899px` của prototype); `tests/unit/breakpoints.test.ts` đỏ khi prototype truy vấn một độ rộng chưa có breakpoint.
- **Không giá trị thô.** `tests/unit/no-raw-colours.test.ts` đỏ khi có màu hex hoặc hàm màu ở bất cứ đâu trong `src/` ngoài `tokens.css` và `fonts.css`. `tests/unit/no-arbitrary-values.test.ts` đỏ khi có giá trị tuỳ ý của Tailwind như `p-[13px]`; chỉ cho phép tham chiếu token (`w-[var(--sidebar-w)]`) hoặc `calc()` trên các tham chiếu token.
- **Class.** `cn()` trong `src/lib/cn.ts` nối tên class và giải quyết xung đột cho các thang riêng. `src/styles/base.css` giữ trang, vòng focus, thanh cuộn, các utility vai trò chữ (`t-display`, `t-h1` đến `t-h4`, `t-lead`, `t-body`, `t-secondary`, `t-caption`, `t-mono`, `t-num`) và utility `hero-light`; `theme.css` thêm `t-ui`, `t-sm`, `t-label`, `t-repo` và `shadow-inset-highlight`.
- **Font.** Plus Jakarta Sans, JetBrains Mono và Big Shoulders được tự host từ các gói Fontsource variable với tập con latin, latin-ext và vietnamese (`src/styles/fonts.css`). Trang preload file latin và vietnamese của Plus Jakarta Sans. Không có request nào tới Google Fonts hay host khác; test end-to-end kiểm điều này.
- **Thiết lập giao diện và chuyển động.** Hai cookie, client đều đọc được: `av-theme` (`dark` hoặc `light`, mặc định `dark`) và `av-motion` (`auto` hoặc `reduce`, mặc định `auto`); cả hai sống một năm. Route gốc đọc chúng trên server và render `<html data-theme>` và, khi giảm chuyển động, `data-motion="reduce"`, nên lần vẽ đầu đã đúng theme. `setTheme(next, origin)` trong `src/lib/theme/` đổi thuộc tính và cookie, rồi mở theme mới thành một vòng tròn từ `origin` bằng View Transitions API; bỏ qua hiệu ứng này khi giảm chuyển động hoặc không có API. `setMotionPreference` trong `src/lib/motion/` làm tương tự cho chuyển động.
- **Chuyển động.** `MotionProvider` bọc ứng dụng bằng `LazyMotion` (strict) và `MotionConfig` của Motion, giảm mọi animation khi `av-motion=reduce` và theo thiết lập hệ thống ở các trường hợp còn lại. Bộ tính năng là `domMax`, nạp sau lần vẽ đầu, vì animation bố cục và kéo thả không có trong `domAnimation`. Component dùng các phần tử `m.*`. `src/lib/motion/tokens.ts` giữ thời lượng và easing cho code; `tests/unit/motion-tokens.test.ts` giữ chúng bằng token CSS.

### Kit giao diện và kiểm tra độ khớp

`/kit` là kit sống: các phần nền tảng (themes, colour, type, space, motion, icons) dưới biểu ngữ "Nội dung mẫu", `noindex`, có trong mọi bản build. Mỗi phần là một file trong `src/features/kit/sections/`; fixture nằm trong `src/features/kit/fixtures/` và chỉ là tài liệu, không phải dữ liệu sản phẩm. Quy trình đầy đủ ở [docs/design-system.md](../design-system.md).

```bash
pnpm playwright test                                          # tất cả, hai máy chủ được khởi động giúp bạn
pnpm playwright test "\.(visual|a11y)\.spec"                 # chỉ phép so độ khớp và axe
pnpm playwright test --project=reduced-motion                 # các spec giảm chuyển động (gắn thẻ @motion)
E2E_PORT=4110 PROTOTYPE_PORT=4111 pnpm playwright test        # cổng khác, khi 4173 hoặc 4174 đã bận
```

Các spec end-to-end nằm trong thư mục của khu vực tương ứng (`account/`, `admin/`, `components/` cho bộ kit, `core/`, `home/`, `landing/`, `palette/`, `pwa/`, `shell/`): file hành vi, `*.a11y.spec.ts` và `*.visual.spec.ts` của một màn hình nằm cạnh nhau; chỉ các dung sai nằm lại trong `tests/e2e/visual/`. CI chia job end-to-end thành năm shard. Playwright cắt danh sách file theo thứ tự bảng chữ cái thành các khối có số test bằng nhau và không xét thời gian chạy, nên mỗi màn hình giữ một spec visual (hoặc nhỏ hơn), mỗi file tối đa khoảng 80 test, và khi thêm hoặc chuyển file thì liệt kê các shard (`pnpm playwright test --list --shard=N/5`) để chắc chắn các spec visual chậm được rải đều thay vì dồn vào một khối.

Mỗi phép so ghi ảnh prototype, sản phẩm và ảnh khác biệt vào báo cáo HTML (`playwright-report/`) và, để xem nhanh, vào `test-results/fidelity/`. Cả hai thư mục đều bị git bỏ qua.

Trạng thái mà bản thiết kế không có màn hình (bảng xếp hạng đang thu thập lịch sử, repo không có số lượt bỏ star, repo có lịch sử ngắn) được so với ảnh của chính sản phẩm, đặt trong `tests/e2e/core/core-screens.visual.spec.ts-snapshots/`. Khi ảnh thay đổi thì ghi lại bằng Chromium do `pnpm exec playwright install chromium` cài, và xem ảnh trước khi commit:

```sh
pnpm playwright test tests/e2e/core/core-screens.visual.spec.ts -g "looks as recorded" --update-snapshots=changed
```

Ảnh phải khớp với CI. Khi CI vẽ khác, lấy `*-actual.png` trong báo cáo của shard bị lỗi.

### Kích thước lần tải đầu

`scripts/measure-first-load.mjs` đo các script mà một route yêu cầu trước lần vẽ nội dung đầu tiên (first contentful paint) và đến hết lần tải đầu, trên một bản build production đang chạy. Mỗi lượt dùng một browser context mới, không cache và không service worker, màn hình cỡ điện thoại, mạng và CPU bị làm chậm như cấu hình mobile của Lighthouse. Kích thước của mỗi script là kích thước gzip (mức 9) của file đúng như máy chủ gửi. Script cũng báo first contentful paint và độ dịch chuyển bố cục (layout shift) của mỗi lượt.

```bash
pnpm build && pnpm exec vite preview --port 4152 --strictPort   # ở một terminal
node scripts/measure-first-load.mjs --base http://localhost:4152 --runs 3 / /feed /home
```

Giới hạn của giai đoạn cho các script mà `/` cần trước lần vẽ đầu tiên là 200 kB gzip.

## Ứng dụng cài đặt được

Ứng dụng là một PWA: web manifest, icon, service worker và trang ngoại tuyến. Mọi thứ nằm trong `src/pwa/`, trừ các file mà trình duyệt cần ở địa chỉ cố định (`public/manifest.webmanifest`, `public/icons/`).

- **Build.** `@serwist/vite` 9.5.15 build `src/pwa/sw.ts` thành `dist/client/sw.js` và điền danh sách precache bằng các script, style và font đã băm tên trong `dist/client`. Plugin bỏ qua bước của chính nó khi build cấp cao nhất là build server, đúng như khi dùng plugin Cloudflare, nên `vite.config.ts` tự gọi bộ sinh của plugin sau khi môi trường client được ghi. Đường dẫn truyền vào phải là đường dẫn tuyệt đối. `/sw.js` được phục vụ từ gốc site nên phạm vi của nó là `/`.
- **Worker xử lý gì.** Chỉ các file build đã precache và các lần điều hướng trang. Lời gọi server function hay API không bao giờ đi qua nó, nên không thể vào cache. Ngoại lệ là điều hướng tới `/sign-in`, `/auth/*` và `/_serverFn`: worker không xử lý chúng, nên chỉ server trả lời. Các điều hướng khác đi ra mạng. Trang thường không có giới hạn thời gian, và trình duyệt chỉ được chuyển đến `/offline?to=<trang>` khi request mạng thất bại; worker phục vụ trang đó từ cache của mình. Chỉ trang digest (`/digest/<tên>`) có giới hạn 3 giây, sau đó bản đã lưu, nếu có, được hiển thị. Trang ngoại tuyến được lưu lúc cài đặt từ một request không có cookie.
- **Được lưu gì.** Chỉ trang digest công khai, trong cache `digest-pages` (tối đa 14 mục, 14 ngày), và chỉ khi response mang `X-AV-Cacheable: public`. Response có `Cache-Control: private` hoặc `no-store`, có `Set-Cookie`, là chuyển hướng, hoặc thuộc đường dẫn dưới `/auth`, `/account`, `/admin`, `/api`, `/_serverFn` đều bị từ chối, bất kể còn mang gì khác. Các luật là hàm thuần trong `src/pwa/cache-rules.ts`, có unit test. Chưa route nào đặt header này; các route digest sẽ đặt nó cho request không có phiên.
- **Cập nhật.** Worker không bao giờ tự bỏ qua trạng thái chờ. Khi có phiên bản mới đang chờ, một toast báo kèm nút Tải lại; Tải lại kích hoạt nó và nạp lại trang. Việc đăng ký chờ 3 giây sau sự kiện load rồi chờ một lúc trình duyệt rảnh, tối đa thêm 2 giây (dùng timer 2 giây khi không có `requestIdleCallback`). Nó chỉ diễn ra ở bản build production, nên `pnpm dev` không có worker.
- **Cài đặt.** Lời nhắc cài đặt của trình duyệt được giữ lại khi nó phát ra và đưa ra dưới tên "Cài đặt ứng dụng" trong menu tài khoản và bảng lệnh; trên Safari của iPhone và iPad, vốn không có lời nhắc này, cùng hành động đó mở hộp thoại với ba bước. Không có gì hiện lên khi người dùng chưa yêu cầu. Mất mạng hiện một toast lịch sự; có mạng lại thì không hiện gì.
- **Icon.** `node scripts/render-app-icons.mjs` vẽ logo thương hiệu bằng Playwright vào `public/icons/` (192, 512, maskable 512 và icon màn hình chính 180 px), dùng màu của theme tối trong `tokens.css`. Các PNG được commit; chỉ chạy script khi logo đổi.
- **Màu.** `public/manifest.webmanifest` giữ màu nền tối dưới dạng giá trị thô vì JSON không đọc được token; `tests/unit/pwa-manifest.test.ts` đỏ khi nó khác `tokens.css`. Các thẻ meta `theme-color` được đọc từ `tokens.css` lúc build.

Để thử ngoại tuyến: `pnpm build && pnpm preview`, mở ứng dụng trong Chromium, chờ worker active (panel Application, Service Workers), rồi chuyển mạng sang Offline trong panel Network và mở một trang khác. Các test end-to-end trong `tests/e2e/pwa/` làm đúng như vậy bằng Playwright.

## Các quyết định đã chốt khi dựng khung

- **`nodejs_compat` tắt.** Middleware Paraglide cần `AsyncLocalStorage`. Trên runtime Workers (`vite preview`, ngày tương thích 2026-11-19) khi tắt cờ, cookie thắng header, `Accept-Language: en` cho ra tiếng Anh, ngôn ngữ không hỗ trợ cho ra tiếng Việt, và 60 request đồng thời xen kẽ không bao giờ thấy locale của nhau. Chỉ bật cờ khi một phụ thuộc về sau buộc phải có, và ghi lý do vào đây.
- **TypeScript 7.0.2 chạy được cả chuỗi công cụ.** Sinh route, trình biên dịch Paraglide, Orval, Vitest, Playwright, Biome, `vite build` và `tsc` đều chạy không cần alias `@typescript/typescript6`, nên không cài alias nào.
- **Ranh giới prototype là một luật Biome.** `noRestrictedImports` với mẫu `**/prototypes` và `**/prototypes/**` làm hỏng khi `src/` import `prototypes/` theo kiểu tĩnh, kiểu chỉ có hiệu ứng phụ hoặc kiểu động.
- **Durable Object chạy được dưới `vite preview`.** Một `SessionObject` lưu trữ SQLite, export từ `src/server.ts`, đã được tạo, ghi, đọc và hết hạn bằng alarm trong bản build production chạy bằng `vite preview` với `@cloudflare/vite-plugin` 1.70.1, nên không cần phương án dự phòng D1. `nodejs_compat` vẫn tắt.
- **Type của runtime Workers là một khai báo viết tay nhỏ.** `src/server/cloudflare-workers.d.ts` chỉ khai báo phần của `cloudflare:workers` mà app dùng (class cơ sở Durable Object, lưu trữ SQL của nó và `env`); file type sinh tự động sẽ kéo cả runtime vào mỗi lần kiểm tra type.
- **`pnpm-workspace.yaml` chỉ cho phép script build của `esbuild` và `workerd`.** Nếu pnpm báo một gói khác đòi chạy script build, hãy dừng và báo; đừng thêm vào.
- **Hai phiên bản ghim khác kế hoạch.** `@tanstack/react-router` là 1.170.46 vì `@tanstack/react-start` 1.169.7 phụ thuộc đúng phiên bản đó và router không có bản 1.169.7. `orval` là 8.48.0 vì 8.49.0 chưa đủ một ngày tuổi và tuổi phát hành tối thiểu của pnpm từ chối nó; nâng bằng một dòng khi nó qua cổng.
- **Biome phân tích được at-rule của Tailwind.** `biome.json` đặt `css.parser.tailwindDirectives`; thiếu nó, `@theme` và `@utility` là lỗi cú pháp. Không luật nào bị nới.
- **`tslib` (0BSD) đi kèm `motion`.** Giấy phép này chưa nằm ở tầng library của danh sách cho phép dùng chung, nên `pnpm check:packages` báo nó cho đến khi policy duyệt.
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

Trên pull request, `e2e` bỏ qua các bài so sánh của design kit (các file `kit-*.visual.spec.ts` trong `tests/e2e/`) khi [`scripts/kit-comparison-inputs.mjs`](../../../scripts/kit-comparison-inputs.mjs) không thấy file thay đổi nào có thể ảnh hưởng tới `/kit` hoặc bản prototype của nó. Script đi theo các import của route kit và khung app, kể cả `import.meta.glob`, và coi các file lạ nằm ngoài `src/` là đầu vào; khi không lần theo được một import, nó chạy các bài so sánh. Push vào `develop` và `main` luôn chạy đủ bộ test, nên một đầu vào bị sót vẫn lộ ra sau khi merge.

[`scripts/check-packages.sh`](../../../scripts/check-packages.sh) kiểm tra tên và giấy phép của các gói đã resolve. Gói truy cập được từ `dependencies` dùng tầng thư viện. Công cụ phát triển và build dùng tầng độc lập. Biểu thức SPDX `OR` hợp lệ cần ít nhất một vế được phép, còn `AND` cần tất cả các vế được phép. Dấu ngoặc xác định cách nhóm các vế. Biểu thức `WITH` cần cả giấy phép gốc và mục chứa đúng cặp `X WITH exception` trong tầng tương ứng. Danh sách cấm có hiệu lực ưu tiên nếu cùng một điều khoản đã được cho phép. Mã định danh chưa biết và biểu thức sai cú pháp đều bị từ chối.

## Hook và changelog

Chạy `lefthook install` một lần cho mỗi bản clone. Các hook kiểm commit message, quét secret, kiểm tên nhánh và chặn nhánh được bảo vệ đến từ `.policy/lefthook-base.yml`; `lefthook.yml` thêm `biome check` trên file staged. Changelog được sinh lúc phát hành bằng `git-cliff` từ `cliff.toml`, không sửa tay.
