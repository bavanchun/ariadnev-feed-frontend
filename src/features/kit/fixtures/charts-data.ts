// Documentation fixtures for the /kit charts section. They are the values the prototype's
// kit feeds its charts, copied value for value so the drawn charts can be compared pixel for
// pixel. Nothing in the product reads them, and only files under src/features/kit/ may import
// them.

/** The prototype's clock for sample content: 2026-11-23 08:30 in Asia/Ho_Chi_Minh. */
export const chartsAnchor = Date.parse("2026-11-23T08:30:00+07:00");

/** The three repositories that gained the most stars this week, with 90 days of cumulative stars. */
export const chartsRepos = [
	{
		id: "browser-use/browser-use",
		stars: 71880,
		weekDelta: 7480,
		history: [
			2993, 3055, 3127, 3381, 3381, 3381, 3381, 3381, 3381, 3381, 3381, 3381,
			3381, 3381, 3381, 3381, 3381, 3381, 3390, 3390, 3466, 3466, 3466, 3466,
			3466, 3466, 3466, 3466, 3466, 3466, 3466, 3561, 3561, 4022, 4037, 4171,
			4171, 4171, 4171, 4504, 4647, 5143, 5143, 5143, 6051, 6596, 7174, 7579,
			8090, 9117, 10273, 11036, 12099, 13689, 14400, 16112, 17842, 20466, 22005,
			24851, 26747, 29662, 32305, 34260, 37312, 39670, 42404, 45523, 47633,
			49874, 52357, 54167, 56746, 57946, 59656, 60996, 62905, 64277, 64649,
			65780, 66535, 67722, 68431, 68431, 69295, 69428, 70176, 70176, 70676,
			71880,
		],
	},
	{
		id: "ollama/ollama",
		stars: 148320,
		weekDelta: 6120,
		history: [
			89274, 89334, 89334, 89392, 89392, 89501, 89606, 89606, 89725, 89791,
			89794, 89963, 90169, 90169, 90901, 90901, 90901, 91505, 91505, 91609,
			92099, 92516, 92516, 92814, 93381, 93493, 94190, 94190, 94586, 95297,
			95297, 95894, 96460, 96460, 97413, 98029, 98069, 98667, 99535, 99642,
			100401, 100671, 101644, 102200, 102834, 103188, 104381, 104938, 105233,
			106567, 106887, 107464, 108815, 109349, 109922, 111038, 112017, 112859,
			113465, 113906, 115433, 116235, 116708, 118302, 119216, 119580, 121200,
			122046, 122952, 123730, 124817, 125989, 127205, 128520, 129756, 130566,
			131684, 133109, 134210, 135442, 136202, 137679, 139378, 140159, 141225,
			143079, 144034, 145404, 147190, 148320,
		],
	},
	{
		id: "zed-industries/zed",
		stars: 63150,
		weekDelta: 3870,
		history: [
			27792, 27792, 27905, 27922, 28022, 28022, 28145, 28145, 28145, 28145,
			28145, 28300, 28447, 28539, 28795, 28795, 28965, 28965, 29115, 29401,
			29401, 29485, 29628, 30005, 30088, 30179, 30545, 30590, 31014, 31014,
			31400, 31667, 32030, 32415, 32415, 32856, 33298, 33625, 33866, 34235,
			34322, 34867, 35348, 35640, 35785, 36108, 36529, 37168, 37448, 38134,
			38318, 38969, 39298, 39911, 40406, 40709, 41372, 41692, 42041, 42539,
			43478, 43634, 44211, 45090, 45747, 46116, 46699, 47462, 47947, 48332,
			49037, 49761, 50470, 51126, 51687, 52318, 53373, 53824, 54808, 55291,
			56168, 56975, 57751, 58482, 58937, 60090, 60836, 61332, 62388, 63150,
		],
	},
] as const;

/** Hourly outbox lag in seconds over the last 24 hours, ending at the anchor's hour. */
export const chartsLag = {
	hours: [
		"2026-11-22T09:00:00+07:00",
		"2026-11-22T10:00:00+07:00",
		"2026-11-22T11:00:00+07:00",
		"2026-11-22T12:00:00+07:00",
		"2026-11-22T13:00:00+07:00",
		"2026-11-22T14:00:00+07:00",
		"2026-11-22T15:00:00+07:00",
		"2026-11-22T16:00:00+07:00",
		"2026-11-22T17:00:00+07:00",
		"2026-11-22T18:00:00+07:00",
		"2026-11-22T19:00:00+07:00",
		"2026-11-22T20:00:00+07:00",
		"2026-11-22T21:00:00+07:00",
		"2026-11-22T22:00:00+07:00",
		"2026-11-22T23:00:00+07:00",
		"2026-11-23T00:00:00+07:00",
		"2026-11-23T01:00:00+07:00",
		"2026-11-23T02:00:00+07:00",
		"2026-11-23T03:00:00+07:00",
		"2026-11-23T04:00:00+07:00",
		"2026-11-23T05:00:00+07:00",
		"2026-11-23T06:00:00+07:00",
		"2026-11-23T07:00:00+07:00",
		"2026-11-23T08:00:00+07:00",
	],
	seconds: [
		2.42, 2.27, 2.92, 3.46, 3.58, 3.19, 2.53, 2.3, 1.77, 1.29, 1.42, 2.06, 1.67,
		2.18, 2.07, 38.5, 21.2, 1.42, 1.39, 1.55, 0.95, 0.88, 0.49, 1.2,
	],
} as const;

/** Stars gained this week by language, largest first. */
export const chartsLanguages = [
	{ label: "Rust", value: 9254 },
	{ label: "Python", value: 7882 },
	{ label: "Go", value: 6640 },
	{ label: "TypeScript", value: 3560 },
	{ label: "Zig", value: 1902 },
	{ label: "C", value: 1380 },
	{ label: "C#", value: 1116 },
	{ label: "Erlang", value: 150 },
] as const;

/** Stories in the last seven digests, oldest first. */
export const chartsDigests = [
	{ date: "2026-11-17", stories: 11 },
	{ date: "2026-11-18", stories: 8 },
	{ date: "2026-11-19", stories: 12 },
	{ date: "2026-11-20", stories: 9 },
	{ date: "2026-11-21", stories: 11 },
	{ date: "2026-11-22", stories: 10 },
	{ date: "2026-11-23", stories: 12 },
] as const;

/** Today's stories by source, in the order the sources first appear. */
export const chartsSources = [
	{ source: "hn", stories: 4 },
	{ source: "rss", stories: 3 },
	{ source: "release", stories: 3 },
	{ source: "devto", stories: 2 },
] as const;

/** The active API keys' use over the last 24 hours against their daily limit. */
export const chartsQuota = [
	{ name: "Raycast extension", used: 1284, limit: 5000 },
	{ name: "Morning digest script", used: 37, limit: 1000 },
	{ name: "Homelab dashboard", used: 4620, limit: 5000 },
	{ name: "VS Code panel", used: 3890, limit: 5000 },
] as const;
