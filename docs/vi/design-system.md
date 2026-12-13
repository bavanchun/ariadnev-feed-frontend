---

source: docs/design-system.md
source_sha256: 549f8f0e3808948b2123ae0696b2764d82cca04c0a0eaf652a7f1a5aa791b4d8
---

# Hệ thống thiết kế

Thiết kế đã duyệt (prototype trong `prototypes/depth-v2/`) trở thành mã sản phẩm như thế nào, và sản phẩm được giữ bằng thiết kế ra sao. Lệnh và cách cài đặt nằm trong [README](_root/README.md).

## Giá trị thiết kế nằm ở đâu

- Mọi giá trị thiết kế là một token trong `src/styles/tokens.css`. `tests/unit/tokens.test.ts` giữ file đó bằng `tokens.css` của prototype, nên mọi thay đổi token bắt đầu từ prototype.
- `src/styles/theme.css` ánh xạ token vào Tailwind (`@theme inline`) và khai báo các utility nhỏ dùng chung trên token (`shadow-inset-highlight`, `t-ui`, `t-sm`, `t-label`, `t-repo`). Bảng màu, bo góc và bóng đổ có sẵn của Tailwind không tồn tại trong bản build này.
- Một độ dài mà CSS của prototype tự ghi cứng, không lấy từ token, chỉ được xuất hiện trong một file CSS thuần cạnh component hoặc phần kit dùng nó (`src/features/kit/kit.css` cho kit), chép nguyên như prototype, kèm chú thích nêu file và selector của prototype. Màu, bóng đổ, bo góc, thời lượng và đường cong luôn lấy từ token. Chuỗi class không bao giờ dùng giá trị tuỳ ý ngoài tham chiếu token.
- `color-mix()` được phép trong `src/` khi mọi đối số màu là `var(--token)` hoặc `transparent` (có thể kèm phần trăm và từ khoá `in <không gian>`), vì pha trộn các token không thêm màu nào. Màu thô, trong hay ngoài phép pha, vẫn làm `tests/unit/no-raw-colours.test.ts` đỏ.

## Lớp component

- Component là của dự án: Base UI làm nền, chỉ tạo kiểu bằng token. Không có thư viện component dựng sẵn và không có theme sinh tự động nào được đưa vào repo.
- `src/components/ui/actions/button-variants.ts` là công thức kiểu duy nhất cho nút (`primary`, `secondary`, `ghost`, `danger`; cỡ `sm`, `md`, `lg`). `Button` và các nút trong hộp thoại và menu đều dùng nó.
- `src/components/icon/` chứa `<Icon name size title>`. Tên là tên của prototype (union `IconName`), mỗi biểu tượng vẽ với nét 1,75, đầu nét và nối nét tròn, gắn `data-icon="<tên>"`. Phần lớn tên ánh xạ tới glyph Lucide. `brand-marks.tsx` giữ dấu GitHub, Google và chấm, còn `owned/redrawn-icons.tsx` giữ các glyph mà nét vẽ Lucide đọc khác prototype, được vẽ lại trên chính đường path của prototype. `tests/unit/icon-names.test.ts` đỏ khi tên lệch khỏi danh sách của prototype.

## Quy cách chuyển động

Chuyển động chỉ cho thấy trạng thái, không trang trí. Dịch chuyển dùng `transform` và `opacity`; màu, viền và bóng có thể chuyển mờ dần. CSS transition lo hover, nhấn và trạng thái đơn giản; Motion lo layout, xuất hiện/biến mất và cử chỉ; View Transitions API lo đổi route và hiệu ứng đổi theme. Thời lượng và đường cong chỉ lấy từ token (`--dur-1` 120 ms, `--dur-2` 200 ms, `--dur-3` 320 ms, `--dur-4` 520 ms; `--ease-out`, `--ease-in`, `--ease-in-out`, `--ease-spring`); mã đọc chúng qua `src/lib/motion/tokens.ts`.

| Gì                                            | Chuyển động                                                                                           | Thời lượng và đường cong                              |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Hover trên mọi bề mặt tương tác               | màu nền, viền hoặc chữ                                                                                | `--dur-1` ease-out                                    |
| Nhấn nút, nút biểu tượng, chip, mục segmented | scale 0,97 khi đang nhấn                                                                              | `--dur-1` ease-out                                    |
| Nhấn thẻ, hàng danh sách, ô bento             | scale 0,985 và `--overlay-press`                                                                      | `--dur-1` ease-out                                    |
| Núm công tắc                                  | translateX                                                                                            | `--dur-2` ease-spring                                 |
| Chỉ báo segmented và tab                      | trượt layout chung (`layoutId`)                                                                       | `--dur-2` ease-out                                    |
| Mở menu, popover, tooltip                     | opacity và nhích 4 px từ phía neo                                                                     | vào `--dur-2` ease-out, ra `--dur-1` ease-in          |
| Hộp thoại                                     | opacity nền mờ; opacity và scale 0,98 đến 1 của khung                                                 | vào `--dur-3` ease-out, ra `--dur-2` ease-in          |
| Sheet và drawer                               | translateY từ mép; theo ngón tay khi vuốt                                                             | `--dur-3` ease-out                                    |
| Toast                                         | vào: nhích 8 px và hiện dần; xếp lại chồng; vuốt để đóng                                              | vào `--dur-3`, xếp lại `--dur-2`, ra `--dur-2`        |
| Thao tác sao chép                             | biểu tượng đổi thành dấu tick với lò xo nhỏ; trở lại sau 1,6 s                                        | `--dur-2` ease-spring                                 |
| Đổi route                                     | view cũ mờ đi và nhấc 4 px, view mới hiện từ 8 px bên dưới (`av-main`)                                | ra `--dur-2` ease-in, vào `--dur-3` ease-out          |
| Danh sách sang chi tiết (mục tin, thẻ repo)   | biến hình phần tử dùng chung của tiêu đề và thẻ qua `view-transition-name`                            | `--dur-3` ease-out                                    |
| Đổi theme                                     | mở vòng tròn clip-path từ nút đổi                                                                     | `--dur-4` ease-in-out                                 |
| Thu sidebar thành rail                        | đổi độ rộng bằng transform của cột nhãn và opacity                                                    | `--dur-3` ease-out                                    |
| Mục nối thêm bởi "tải thêm"                   | hiện dần và nhích 8 px, lệch 30 ms, tối đa 6 mục lệch                                                 | `--dur-3` ease-out                                    |
| Giá trị thống kê đổi trực tiếp                | đếm lên                                                                                               | `--dur-4` ease-out                                    |
| Biểu đồ vào (lần đầu trong tầm nhìn)          | đường vẽ bằng stroke offset, cột lớn lên từ đường nền, vòng donut quét                                | `--dur-4` ease-out                                    |
| Đường dóng biểu đồ                            | theo con trỏ hoặc phím mũi tên                                                                        | không                                                 |
| Chế độ sửa bento                              | tay nắm và nút xoá hiện dần                                                                           | `--dur-2` ease-out                                    |
| Kéo bento                                     | ô được nhấc scale 1,02 với `--shadow-3`; ô bên cạnh xếp lại bằng layout animation; thả xuống ổn định  | nhấc `--dur-1`, xếp lại và ổn định `--dur-3` ease-out |
| Đổi cỡ và xoá bento                           | đổi span qua layout animation; ô bị xoá mờ đi và scale 0,96                                           | `--dur-3`, `--dur-2`                                  |
| Nhịp chỉ báo trực tiếp                        | một gợn sóng                                                                                          | `--dur-4` ease-out                                    |
| Chờ                                           | skeleton shimmer 1,4 s, spinner 700 ms, thanh bất định 1,3 s                                          | vòng lặp, chỉ khi đang chờ                            |
| Skeleton sang nội dung                        | nội dung hiện dần đúng chỗ skeleton; skeleton có kích thước cuối của nội dung nên không có gì xê dịch | `--dur-2` ease-out                                    |
| Thanh trên cùng trên nội dung đã cuộn         | đường kẻ mảnh (`--glass-line`) và bóng hiện dần khi nội dung nằm dưới thanh                           | `--dur-2` ease-out                                    |

Không bao giờ chuyển động: mọi thứ ở lần vẽ đầu từ server; vòng focus; thông báo lỗi và xác thực; trực tiếp width, height, top hoặc left; vị trí cuộn trang; parallax, hiệu ứng bám con trỏ, đổi gradient, vòng lặp trang trí, và chuyển động hover của bề mặt lớn hơn một thẻ.

Khi giảm chuyển động (`prefers-reduced-motion: reduce` hoặc `data-motion="reduce"`), mọi token thời lượng thu về 0,01 ms, view transition bị bỏ qua, vòng lặp dừng và hiện trạng thái tĩnh. Project Playwright `reduced-motion` kiểm điều này. `expectSpecMotion(locator, action)` trong `tests/e2e/support/motion.ts` kiểm quy cách khi chuyển động bật: nó đọc `getAnimations()` trong lúc thao tác chạy và đỏ khi một thuộc tính ngoài `transform`, `opacity`, `clip-path`, màu, `box-shadow` và `border-color` chuyển động, hoặc thời lượng không phải một trong bốn token (vòng lặp chờ được truyền vào làm ngoại lệ).

## Quy trình độ khớp

Mỗi phép so mở cùng một vùng của prototype và của sản phẩm trong một lượt Playwright, cùng viewport, theme và locale, rồi so ảnh chụp bằng `pixelmatch`. Không có baseline nào được commit. Phông của prototype được trả lời từ chính các file Fontsource mà sản phẩm phục vụ, thanh điều khiển và phần vỏ cố định của nó bị ẩn, và animation bị tắt.

Một phép so (`compareWithPrototype` trong `tests/e2e/support/compare.ts`) đỏ ở một trong ba kiểm tra:

1. tỉ lệ lệch tổng vượt dung sai của mục tiêu trong `tests/e2e/visual/tolerances.ts`;
2. một ô 32 px của vùng lệch quá 25 % (một control nhỏ sai hầu như không làm đổi tỉ lệ, nhưng nó làm đầy một ô);
3. một cặp phần tử trong danh sách khác nhau: selector của prototype và của sản phẩm trong mỗi cặp phải có hộp lệch không quá 1 px so với vùng, và `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `color`, `background-color`, `border-radius`, `padding` và `gap` tính toán phải bằng nhau.

Để thêm một phép so, thêm màn hình sản phẩm hoặc phần kit, rồi một spec gọi `compareWithPrototype` với selector vùng (có ở cả hai phía), tên mục tiêu và các cặp hình học cho mỗi control, hàng, thẻ và khung riêng biệt trong đó. Hộp biểu tượng bị che ở cả hai phía (`[data-icon]` ở sản phẩm, `svg.icon` ở prototype) vì nét vẽ Lucide khác prototype; chỉ mục tiêu `kit-icons` tắt lớp che này. Mọi lớp che khác cần một chuỗi lý do trong spec; lớp che có `hide: true` gỡ khỏi cả hai trang phần chữ khác nhau giữa hai phía (như tên hàm riêng của mỗi bên).

Dung sai bắt đầu ở 0,5 % cho mọi mục tiêu và 1,5 % cho lưới biểu tượng. Nâng một giá trị cần trưởng dự án duyệt trong pull request. Một phần không được nâng giá trị để che khác biệt biểu tượng. `axe` chạy trên toàn bộ kit ở cả hai theme với thẻ WCAG 2.2 A và AA và không tắt quy tắc nào.

Các route tài khoản thật (`tests/e2e/signed-in/account.visual.spec.ts`) chỉ được kiểm tra bằng hình học, không chụp ảnh màn hình. Trên route thật, phần đầu trang chứa dữ liệu: prototype hiển thị thành viên mẫu của nó (tên và mô tả bộ sưu tập, số kho đã lưu, thông báo chưa đọc), còn sản phẩm hiển thị người đang đăng nhập hoặc trạng thái chưa khả dụng đã thiết kế của màn hình mà API chưa có. Vì vậy chiều cao phần đầu trang, chiều rộng tiêu đề và đoạn dẫn, các hành động ở phần đầu trang và chiều rộng các tab của dải tài khoản khác nhau có chủ ý, và ảnh chụp phần đầu trang lệch 20 đến 50 % ngay cả khi khung đúng; không dung sai nào tách được bố cục khỏi dữ liệu ở đó. Thay vào đó, kiểm tra so những gì dữ liệu không thay đổi được: cột nội dung (chiều rộng, lề, padding), vị trí dải tài khoản và chiều cao các tab của nó, và điểm bắt đầu của phần đầu trang, cột chữ của nó, breadcrumb, tiêu đề và đoạn dẫn, với cùng kiểu chữ, màu, padding và khoảng cách đã tính. Một cặp hình học có thể chỉ nêu các cạnh hộp mà bố cục của nó cố định (`box` trong `tests/e2e/support/geometry.ts`). Mỗi route nêu rõ thiết kế có cho nó dải tài khoản và breadcrumb hay không; nơi thiết kế không có, cặp đó là một kiểm tra vắng mặt (`absent`), và không bên nào được hiển thị phần tử đó. Các màn hình tài khoản có dữ liệu, tính cả từng pixel, vẫn được so trong bộ mặc định (`tests/e2e/account/account-screens.visual.spec.ts`).

## Nguyên tắc thiết kế

- Không có ý tưởng thị giác mới: không màu, gradient, bóng, bo góc, cỡ chữ, giá trị spacing, biểu tượng hay hình minh hoạ nào mà prototype không có. Cần một thứ như vậy thì báo trưởng dự án, không tự nghĩ ra.
- Giá trị lấy từ token. Không có màu thô ngoài `tokens.css` (test màu thô) và không có giá trị tuỳ ý của Tailwind trừ khi nó đọc một token, như `w-[var(--sidebar-w)]` (test giá trị tuỳ ý).
- Nội dung chữ lấy từ catalogue của prototype ở cả hai ngôn ngữ. Chữ mới chỉ cần cho trạng thái chưa có, lỗi và ngoại tuyến; nó rõ ràng, riêng cho tính năng, không hứa ngày, và tiếng Việt được viết như tiếng Việt, không dịch từng chữ. Không chữ độn, không emoji, không dấu chấm than mà prototype không dùng.
- Chuyển động theo quy cách chuyển động ở trên. Thứ gì không có trong bảng thì không chuyển động.
- Component là của dự án và dựng trên Base UI; không có thư viện component dựng sẵn và không có theme shadcn sinh tự động nào vào repo.

## Thêm một phần vào kit

Thêm một file vào `src/features/kit/sections/` xuất `kitSection` với `id`, `order`, `titleKey`, `descKey` tuỳ chọn và component `Section`. Route gom các file bằng glob và sắp theo `order`, nên không còn gì khác phải đổi. Chuỗi nằm trong `src/i18n/messages/kit/` ở cả hai ngôn ngữ. Dữ liệu mẫu nằm trong `src/features/kit/fixtures/` và chỉ là tài liệu. Phần được dựng thành `<section id="kit-<id>" aria-labelledby="kit-h-<id>">`, đúng phần tử mà kit của prototype có, để phép so cắt cùng một vùng ở cả hai phía.
