/*
 * Sample content for /kit/screens: documentation that reproduces the approved design's own
 * sample repositories and digests value for value. It is never product data and nothing outside
 * the kit's screens imports it.
 */

type Texts = { vi: string; en: string };

export const searchFixtureRepos: {
	id: string;
	description: Texts;
	weekGain: number;
}[] = [
	{
		id: "astral-sh/uv",
		description: {
			vi: "Trình quản lý gói và dự án Python cực nhanh.",
			en: "An extremely fast Python package and project manager.",
		},
		weekGain: 2930,
	},
	{
		id: "tauri-apps/tauri",
		description: {
			vi: "Dựng ứng dụng desktop và di động nhỏ, nhanh, an toàn hơn với giao diện web.",
			en: "Build smaller, faster and more secure desktop and mobile apps with a web frontend.",
		},
		weekGain: 1544,
	},
	{
		id: "oven-sh/bun",
		description: {
			vi: "Runtime JavaScript, bundler, test runner và trình quản lý gói rất nhanh.",
			en: "Incredibly fast JavaScript runtime, bundler, test runner and package manager.",
		},
		weekGain: 1902,
	},
	{
		id: "ollama/ollama",
		description: {
			vi: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
			en: "Get up and running with large language models locally.",
		},
		weekGain: 6120,
	},
	{
		id: "zed-industries/zed",
		description: {
			vi: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
			en: "Code at the speed of thought: a high-performance multiplayer code editor.",
		},
		weekGain: 3870,
	},
	{
		id: "dotnet/aspire",
		description: {
			vi: "Công cụ, mẫu và gói để dựng ứng dụng phân tán quan sát được, sẵn sàng production.",
			en: "Tools, templates and packages for building observable, production-ready distributed apps.",
		},
		weekGain: 820,
	},
	{
		id: "TanStack/router",
		description: {
			vi: "Router type-safe hoàn toàn, có sẵn tải dữ liệu, cache và state trên URL.",
			en: "Fully type-safe router with built-in data fetching, caching and URL state.",
		},
		weekGain: 640,
	},
	{
		id: "valkey-io/valkey",
		description: {
			vi: "Kho key-value phân tán linh hoạt, tối ưu cho cache.",
			en: "A flexible distributed key-value datastore optimised for caching.",
		},
		weekGain: 1380,
	},
	{
		id: "biomejs/biome",
		description: {
			vi: "Bộ công cụ cho dự án web: format, lint và hơn thế trong tích tắc.",
			en: "A toolchain for web projects: format, lint and more in a fraction of a second.",
		},
		weekGain: 910,
	},
	{
		id: "opentofu/opentofu",
		description: {
			vi: "Quản lý hạ tầng cloud theo kiểu khai báo, mã nguồn mở do cộng đồng dẫn dắt.",
			en: "Declaratively manage your cloud infrastructure, open source and community-driven.",
		},
		weekGain: 520,
	},
	{
		id: "grafana/grafana",
		description: {
			vi: "Nền tảng quan sát và trực quan hoá dữ liệu mở, ghép nối được.",
			en: "The open and composable observability and data visualisation platform.",
		},
		weekGain: 610,
	},
	{
		id: "openiddict/openiddict-core",
		description: {
			vi: "Bộ OAuth 2.0 và OpenID Connect linh hoạt cho .NET.",
			en: "Flexible and versatile OAuth 2.0 and OpenID Connect stack for .NET.",
		},
		weekGain: 296,
	},
	{
		id: "shadcn-ui/ui",
		description: {
			vi: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
			en: "Beautifully designed components you can copy into your apps.",
		},
		weekGain: 2310,
	},
	{
		id: "browser-use/browser-use",
		description: {
			vi: "Giúp AI agent dùng được các trang web.",
			en: "Make websites accessible for AI agents.",
		},
		weekGain: 7480,
	},
	{
		id: "vietnamese-nlp/underthesea",
		description: {
			vi: "Bộ công cụ xử lý ngôn ngữ tự nhiên tiếng Việt.",
			en: "Vietnamese natural language processing toolkit.",
		},
		weekGain: 402,
	},
	{
		id: "rabbitmq/rabbitmq-server",
		description: {
			vi: "Message broker mã nguồn mở hỗ trợ nhiều giao thức.",
			en: "Open source multi-protocol messaging broker.",
		},
		weekGain: 150,
	},
];

export const searchFixtureDigests: { date: string; headline: Texts }[] = [
	{
		date: "2026-11-23",
		headline: {
			vi: "Mô hình 70B chạy trên một GPU phổ thông, uv 0.9 ra mắt",
			en: "A 70B model on one consumer GPU, and uv 0.9 ships",
		},
	},
	{
		date: "2026-11-22",
		headline: {
			vi: "Tấn công chuỗi cung ứng ẩn trong test fixture suốt tám tháng",
			en: "A supply-chain attack hid in a test fixture for eight months",
		},
	},
	{
		date: "2026-11-21",
		headline: {
			vi: "View Transitions có mặt ở mọi trình duyệt lớn",
			en: "View Transitions land in every major browser",
		},
	},
	{
		date: "2026-11-20",
		headline: {
			vi: "PostgreSQL 19 beta và UUID v7 làm khoá mặc định",
			en: "PostgreSQL 19 beta and UUID v7 as a default key",
		},
	},
	{
		date: "2026-11-19",
		headline: {
			vi: "Agent duyệt web vượt mốc 70 nghìn star",
			en: "Browser agents pass 70 thousand stars",
		},
	},
	{
		date: "2026-11-18",
		headline: {
			vi: "Bộ công cụ NLP tiếng Việt tăng tốc mạnh nhất tuần",
			en: "A Vietnamese NLP toolkit is the week's fastest riser",
		},
	},
	{
		date: "2026-11-17",
		headline: {
			vi: "OpenTofu thêm khoá state gốc cho backend S3",
			en: "OpenTofu adds native state locking for S3 backends",
		},
	},
];
