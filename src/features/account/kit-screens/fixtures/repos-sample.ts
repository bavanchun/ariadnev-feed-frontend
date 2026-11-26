/**
 * Documentation for /kit: the sixteen repositories the approved design tracks, with the figures
 * its member screens show, reproduced so the screens can be compared with it. Product code
 * never imports this file.
 */
import type { RepoSummary } from "../../model";

const repos: RepoSummary[] = [
	{
		id: "astral-sh/uv",
		language: "Rust",
		stars: 81240,
		weekGain: 2930,
		description: "Trình quản lý gói và dự án Python cực nhanh.",
		history: [
			71221, 71801, 72153, 72257, 72730, 73130, 73510, 73651, 73992, 74404,
			74802, 75011, 75331, 75770, 76160, 76257, 76790, 76870, 77224, 77797,
			78039, 78183, 78453, 78869, 79391, 79695, 79823, 80260, 80678, 80882,
			81240,
		],
	},
	{
		id: "tauri-apps/tauri",
		language: "Rust",
		stars: 97410,
		weekGain: 1544,
		description:
			"Dựng ứng dụng desktop và di động nhỏ, nhanh, an toàn hơn với giao diện web.",
		history: [
			91686, 92029, 92077, 92275, 92510, 92790, 92870, 93185, 93292, 93500,
			93689, 93834, 94027, 94269, 94430, 94609, 94774, 95002, 95222, 95286,
			95512, 95794, 95912, 96035, 96249, 96545, 96637, 96761, 97055, 97165,
			97410,
		],
	},
	{
		id: "oven-sh/bun",
		language: "Zig",
		stars: 79880,
		weekGain: 1902,
		description:
			"Runtime JavaScript, bundler, test runner và trình quản lý gói rất nhanh.",
		history: [
			72915, 73347, 73472, 73628, 73871, 74274, 74458, 74618, 74897, 75117,
			75300, 75507, 75756, 76038, 76158, 76527, 76811, 76811, 77094, 77358,
			77486, 77818, 78170, 78181, 78594, 78848, 78985, 79237, 79406, 79533,
			79880,
		],
	},
	{
		id: "ollama/ollama",
		language: "Go",
		stars: 148320,
		weekGain: 6120,
		description: "Chạy các mô hình ngôn ngữ lớn ngay trên máy của bạn.",
		history: [
			113906, 115433, 116235, 116708, 118302, 119216, 119580, 121200, 122046,
			122952, 123730, 124817, 125989, 127205, 128520, 129756, 130566, 131684,
			133109, 134210, 135442, 136202, 137679, 139378, 140159, 141225, 143079,
			144034, 145404, 147190, 148320,
		],
	},
	{
		id: "zed-industries/zed",
		language: "Rust",
		stars: 63150,
		weekGain: 3870,
		description: "Trình soạn code hiệu năng cao, nhiều người cùng sửa.",
		history: [
			42539, 43478, 43634, 44211, 45090, 45747, 46116, 46699, 47462, 47947,
			48332, 49037, 49761, 50470, 51126, 51687, 52318, 53373, 53824, 54808,
			55291, 56168, 56975, 57751, 58482, 58937, 60090, 60836, 61332, 62388,
			63150,
		],
	},
	{
		id: "dotnet/aspire",
		language: "C#",
		stars: 5840,
		weekGain: 820,
		description:
			"Công cụ, mẫu và gói để dựng ứng dụng phân tán quan sát được, sẵn sàng production.",
		history: [
			1764, 2060, 2212, 2406, 2684, 2859, 3171, 3310, 3623, 3795, 4026, 4149,
			4351, 4525, 4647, 4819, 4964, 5046, 5196, 5221, 5287, 5383, 5439, 5540,
			5540, 5565, 5592, 5649, 5728, 5728, 5840,
		],
	},
	{
		id: "TanStack/router",
		language: "TypeScript",
		stars: 11240,
		weekGain: 640,
		description:
			"Router type-safe hoàn toàn, có sẵn tải dữ liệu, cache và state trên URL.",
		history: [
			9065, 9139, 9261, 9283, 9384, 9430, 9517, 9606, 9639, 9745, 9824, 9848,
			9942, 10015, 10117, 10183, 10218, 10334, 10374, 10451, 10545, 10635,
			10690, 10757, 10838, 10865, 10938, 11063, 11120, 11150, 11240,
		],
	},
	{
		id: "valkey-io/valkey",
		language: "C",
		stars: 21730,
		weekGain: 1380,
		description: "Kho key-value phân tán linh hoạt, tối ưu cho cache.",
		history: [
			13068, 13363, 13967, 14295, 14818, 15304, 15887, 16275, 16772, 17285,
			17713, 18214, 18499, 18858, 19203, 19587, 19838, 19992, 20319, 20481,
			20606, 20785, 20854, 21031, 21085, 21175, 21268, 21345, 21413, 21413,
			21730,
		],
	},
	{
		id: "biomejs/biome",
		language: "Rust",
		stars: 19960,
		weekGain: 910,
		description:
			"Bộ công cụ cho dự án web: format, lint và hơn thế trong tích tắc.",
		history: [
			17017, 17022, 17141, 17210, 17313, 17433, 17520, 17671, 17736, 17857,
			17926, 18098, 18130, 18223, 18412, 18414, 18536, 18670, 18746, 18907,
			18911, 19028, 19176, 19260, 19394, 19451, 19575, 19617, 19755, 19902,
			19960,
		],
	},
	{
		id: "opentofu/opentofu",
		language: "Go",
		stars: 25410,
		weekGain: 520,
		description:
			"Quản lý hạ tầng cloud theo kiểu khai báo, mã nguồn mở do cộng đồng dẫn dắt.",
		history: [
			23706, 23712, 23798, 23816, 23930, 23950, 24023, 24054, 24129, 24190,
			24283, 24326, 24348, 24399, 24489, 24529, 24620, 24626, 24740, 24752,
			24845, 24910, 24921, 24998, 25050, 25121, 25198, 25248, 25281, 25364,
			25410,
		],
	},
	{
		id: "grafana/grafana",
		language: "TypeScript",
		stars: 69820,
		weekGain: 610,
		description:
			"Nền tảng quan sát và trực quan hoá dữ liệu mở, ghép nối được.",
		history: [
			67830, 67842, 67962, 67962, 68077, 68120, 68231, 68276, 68333, 68394,
			68489, 68548, 68577, 68634, 68716, 68807, 68864, 68936, 69001, 69070,
			69136, 69208, 69282, 69331, 69437, 69488, 69586, 69599, 69657, 69752,
			69820,
		],
	},
	{
		id: "openiddict/openiddict-core",
		language: "C#",
		stars: 4920,
		weekGain: 296,
		description: "Bộ OAuth 2.0 và OpenID Connect linh hoạt cho .NET.",
		history: [
			3382, 3400, 3440, 3507, 3534, 3575, 3616, 3656, 3716, 3756, 3809, 3858,
			3892, 3969, 4016, 4064, 4123, 4173, 4229, 4275, 4310, 4367, 4454, 4485,
			4547, 4618, 4661, 4745, 4810, 4850, 4920,
		],
	},
	{
		id: "shadcn-ui/ui",
		language: "TypeScript",
		stars: 89300,
		weekGain: 2310,
		description: "Component đẹp sẵn, chép thẳng vào ứng dụng của bạn.",
		history: [
			81868, 81945, 82259, 82620, 82690, 82988, 83313, 83552, 83807, 83964,
			84214, 84503, 84641, 85108, 85250, 85641, 85758, 85956, 86247, 86636,
			86839, 87086, 87263, 87419, 87869, 88108, 88246, 88518, 88879, 88938,
			89300,
		],
	},
	{
		id: "browser-use/browser-use",
		language: "Python",
		stars: 71880,
		weekGain: 7480,
		description: "Giúp AI agent dùng được các trang web.",
		history: [
			24851, 26747, 29662, 32305, 34260, 37312, 39670, 42404, 45523, 47633,
			49874, 52357, 54167, 56746, 57946, 59656, 60996, 62905, 64277, 64649,
			65780, 66535, 67722, 68431, 68431, 69295, 69428, 70176, 70176, 70676,
			71880,
		],
	},
	{
		id: "vietnamese-nlp/underthesea",
		language: "Python",
		stars: 1720,
		weekGain: 402,
		description: "Bộ công cụ xử lý ngôn ngữ tự nhiên tiếng Việt.",
		history: [
			556, 593, 644, 741, 808, 860, 925, 1001, 1074, 1109, 1198, 1226, 1265,
			1345, 1390, 1417, 1461, 1474, 1518, 1542, 1550, 1611, 1611, 1641, 1650,
			1667, 1667, 1670, 1673, 1691, 1720,
		],
	},
	{
		id: "rabbitmq/rabbitmq-server",
		language: "Erlang",
		stars: 12870,
		weekGain: 150,
		description: "Message broker mã nguồn mở hỗ trợ nhiều giao thức.",
		history: [
			12372, 12381, 12398, 12422, 12436, 12451, 12473, 12477, 12490, 12511,
			12537, 12544, 12575, 12585, 12596, 12619, 12626, 12651, 12676, 12687,
			12705, 12719, 12740, 12757, 12765, 12795, 12809, 12812, 12833, 12854,
			12870,
		],
	},
];

/** One sample repository by its `owner/name` id. */
export function sampleRepo(id: string): RepoSummary {
	const repo = repos.find((item) => item.id === id);
	if (!repo) throw new Error(`No sample repository ${id}`);
	return repo;
}

/** Every sample repository, in the order the design lists them. */
export const allSampleRepos = (): RepoSummary[] => [...repos];
