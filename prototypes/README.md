# Prototypes

This folder holds design prototypes: plain HTML, CSS and scripts used to try out a look or a flow before it becomes product code.

- Each prototype gets its own subfolder with a kebab-case name, for example `prototypes/feed-card/`.
- A prototype is self-contained and opens straight from the file system or a static server.
- Nothing in `src/` imports from `prototypes/`, and the lint step (Biome) fails the build when it does. Take the idea, never the file: rewrite it as product code under `src/`.
- Prototypes are not part of the build or the unit tests. Biome does not lint or format this folder, so a prototype stays byte-identical to what the owner chose.
- `depth-v2/` is the selected design direction and a fidelity reference. Playwright may serve it as static files to compare product screens with it. It is never imported, built, formatted or edited, and the sample data in it never ships.

## Tiếng Việt

Thư mục này chứa các prototype thiết kế: HTML, CSS và script thuần dùng để thử một giao diện hoặc luồng trước khi thành code sản phẩm.

- Mỗi prototype nằm trong thư mục con riêng, tên kebab-case, ví dụ `prototypes/feed-card/`.
- Prototype tự đủ, mở thẳng từ hệ thống file hoặc một máy chủ tĩnh.
- Không file nào trong `src/` được import từ `prototypes/`; bước lint (Biome) làm hỏng build nếu có. Lấy ý tưởng, không lấy file: viết lại thành code sản phẩm trong `src/`.
- Prototype không thuộc build hay test đơn vị. Biome không lint hay định dạng thư mục này, nên prototype giữ nguyên từng byte như chủ dự án đã chọn.
- `depth-v2/` là hướng thiết kế đã được chọn và là bản tham chiếu độ khớp giao diện. Playwright có thể phục vụ nó như file tĩnh để so sánh các màn hình sản phẩm. Không bao giờ import, build, định dạng hay sửa nó, và dữ liệu mẫu trong đó không bao giờ được đưa vào sản phẩm.
