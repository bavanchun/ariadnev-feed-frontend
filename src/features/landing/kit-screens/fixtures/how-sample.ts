/**
 * Documentation for /kit: the worked example of "how ranking works" as the approved design
 * shows it, reproduced value for value so the section can be compared with it. Product code
 * never imports this file.
 */
import type { HowExample } from "../../model";

export const howSample: HowExample = {
	repo: "astral-sh/uv",
	/** Stars at today's snapshot, and the net gain since yesterday's. */
	stars: 81240,
	netGain: 412,
	/** Unstars on the day: today's new stars are the net gain plus these. */
	unstarsToday: 20,
	snapshotAt: "2026-11-23T06:00:00+07:00",
	/** The first day of the 30-day chart. */
	firstDay: "2026-10-25T08:30:00+07:00",
	/** New stars and unstars of each of the 30 days, oldest first. */
	days: [
		[495, 26],
		[303, 18],
		[94, 10],
		[406, 23],
		[344, 20],
		[328, 20],
		[125, 11],
		[294, 18],
		[354, 21],
		[342, 20],
		[183, 14],
		[277, 18],
		[378, 22],
		[335, 20],
		[89, 10],
		[457, 26],
		[75, 10],
		[306, 19],
		[490, 27],
		[212, 16],
		[129, 12],
		[235, 17],
		[359, 22],
		[679, 26],
		[398, 18],
		[172, 12],
		[570, 23],
		[545, 22],
		[270, 15],
		[432, 20],
	],
	jobs: {
		daily: {
			at: "2026-11-23T06:00:00+07:00",
			durationSec: 2710,
			processed: 38390,
		},
		hourly: { at: "2026-11-23T08:00:00+07:00", processed: 612 },
		tracked: 38412,
	},
	/** How many repositories the board ranks among. */
	sampleSize: 16,
};
