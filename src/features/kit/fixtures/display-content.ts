// Documentation fixtures for the data display sections of /kit. Every value is sample content
// that exists only to show the design; nothing in the product reads it, and only files under
// src/features/kit/ may import it.

export type SampleRepo = {
	id: string;
	language: string;
	day: number;
	week: number;
	/** Cumulative stars over the last 30 days. */
	trend: readonly number[];
};

/** The ten repositories of the sample table, fastest-growing week first. */
export const sampleRepos: readonly SampleRepo[] = [
	{
		id: "ollama/ollama",
		language: "Go",
		day: 903,
		week: 6120,
		trend: [
			115433, 116235, 116708, 118302, 119216, 119580, 121200, 122046, 122952,
			123730, 124817, 125989, 127205, 128520, 129756, 130566, 131684, 133109,
			134210, 135442, 136202, 137679, 139378, 140159, 141225, 143079, 144034,
			145404, 147190, 148320,
		],
	},
	{
		id: "zed-industries/zed",
		language: "Rust",
		day: 518,
		week: 3870,
		trend: [
			43478, 43634, 44211, 45090, 45747, 46116, 46699, 47462, 47947, 48332,
			49037, 49761, 50470, 51126, 51687, 52318, 53373, 53824, 54808, 55291,
			56168, 56975, 57751, 58482, 58937, 60090, 60836, 61332, 62388, 63150,
		],
	},
	{
		id: "astral-sh/uv",
		language: "Rust",
		day: 412,
		week: 2930,
		trend: [
			71801, 72153, 72257, 72730, 73130, 73510, 73651, 73992, 74404, 74802,
			75011, 75331, 75770, 76160, 76257, 76790, 76870, 77224, 77797, 78039,
			78183, 78453, 78869, 79391, 79695, 79823, 80260, 80678, 80882, 81240,
		],
	},
	{
		id: "oven-sh/bun",
		language: "Zig",
		day: 266,
		week: 1902,
		trend: [
			73347, 73472, 73628, 73871, 74274, 74458, 74618, 74897, 75117, 75300,
			75507, 75756, 76038, 76158, 76527, 76811, 76811, 77094, 77358, 77486,
			77818, 78170, 78181, 78594, 78848, 78985, 79237, 79406, 79533, 79880,
		],
	},
	{
		id: "tauri-apps/tauri",
		language: "Rust",
		day: 188,
		week: 1544,
		trend: [
			92029, 92077, 92275, 92510, 92790, 92870, 93185, 93292, 93500, 93689,
			93834, 94027, 94269, 94430, 94609, 94774, 95002, 95222, 95286, 95512,
			95794, 95912, 96035, 96249, 96545, 96637, 96761, 97055, 97165, 97410,
		],
	},
	{
		id: "valkey-io/valkey",
		language: "C",
		day: 210,
		week: 1380,
		trend: [
			13363, 13967, 14295, 14818, 15304, 15887, 16275, 16772, 17285, 17713,
			18214, 18499, 18858, 19203, 19587, 19838, 19992, 20319, 20481, 20606,
			20785, 20854, 21031, 21085, 21175, 21268, 21345, 21413, 21413, 21730,
		],
	},
	{
		id: "biomejs/biome",
		language: "Rust",
		day: 131,
		week: 910,
		trend: [
			17022, 17141, 17210, 17313, 17433, 17520, 17671, 17736, 17857, 17926,
			18098, 18130, 18223, 18412, 18414, 18536, 18670, 18746, 18907, 18911,
			19028, 19176, 19260, 19394, 19451, 19575, 19617, 19755, 19902, 19960,
		],
	},
	{
		id: "dotnet/aspire",
		language: "C#",
		day: 142,
		week: 820,
		trend: [
			2060, 2212, 2406, 2684, 2859, 3171, 3310, 3623, 3795, 4026, 4149, 4351,
			4525, 4647, 4819, 4964, 5046, 5196, 5221, 5287, 5383, 5439, 5540, 5540,
			5565, 5592, 5649, 5728, 5728, 5840,
		],
	},
	{
		id: "TanStack/router",
		language: "TypeScript",
		day: 96,
		week: 640,
		trend: [
			9139, 9261, 9283, 9384, 9430, 9517, 9606, 9639, 9745, 9824, 9848, 9942,
			10015, 10117, 10183, 10218, 10334, 10374, 10451, 10545, 10635, 10690,
			10757, 10838, 10865, 10938, 11063, 11120, 11150, 11240,
		],
	},
	{
		id: "opentofu/opentofu",
		language: "Go",
		day: 74,
		week: 520,
		trend: [
			23712, 23798, 23816, 23930, 23950, 24023, 24054, 24129, 24190, 24283,
			24326, 24348, 24399, 24489, 24529, 24620, 24626, 24740, 24752, 24845,
			24910, 24921, 24998, 25050, 25121, 25198, 25248, 25281, 25364, 25410,
		],
	},
];

export type SamplePerson = {
	name: string;
	email: string;
	initials: string;
	role: "member" | "admin";
};

export const samplePeople: readonly SamplePerson[] = [
	{
		name: "Nguyễn Minh Anh",
		email: "minhanh@example.vn",
		initials: "MA",
		role: "member",
	},
	{
		name: "Trần Quốc Bảo",
		email: "quocbao@example.vn",
		initials: "QB",
		role: "admin",
	},
	{
		name: "Lê Thu Hà",
		email: "thuha@example.vn",
		initials: "TH",
		role: "admin",
	},
	{
		name: "Phạm Đức Huy",
		email: "duchuy@example.vn",
		initials: "ĐH",
		role: "member",
	},
	{
		name: "Võ Ngọc Lan",
		email: "ngoclan@example.vn",
		initials: "NL",
		role: "member",
	},
	{
		name: "Đặng Quốc Hưng",
		email: "quochung@example.vn",
		initials: "QH",
		role: "member",
	},
	{
		name: "Bùi Thanh Tâm",
		email: "thanhtam@example.vn",
		initials: "TT",
		role: "member",
	},
	{
		name: "Hoàng Gia Khánh",
		email: "giakhanh@example.vn",
		initials: "GK",
		role: "member",
	},
	{
		name: "Ngô Bảo Châu Anh",
		email: "chauanh@example.vn",
		initials: "CA",
		role: "member",
	},
	{
		name: "Dương Văn Lực",
		email: "vanluc@example.vn",
		initials: "VL",
		role: "member",
	},
];

/** The figure on each sample tile: stars gained in a week by one repository. */
export const sampleTileGain = 6120;

/** The sample figures of the stat row. */
export const sampleStats = {
	repositoriesTracked: 38412,
	starsGainedToday: 4736,
	errorRatePercent: 0.21,
	outboxLagSeconds: 1.8,
} as const;
