import { type FormatOptions, intlLocale, timeZone } from "./locale";

export type DateStyle =
	| "short"
	| "medium"
	| "long"
	| "day"
	| "month"
	| "time"
	| "datetime"
	| "weekday"
	| "monthName";

const dateStyles: Record<DateStyle, Intl.DateTimeFormatOptions> = {
	short: { day: "2-digit", month: "2-digit", year: "numeric" },
	medium: { day: "numeric", month: "short", year: "numeric" },
	long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
	day: { day: "numeric", month: "short" },
	month: { month: "short", year: "numeric" },
	time: { hour: "2-digit", minute: "2-digit", hour12: false },
	datetime: {
		day: "numeric",
		month: "short",
		hour: "2-digit",
		minute: "2-digit",
		hour12: false,
	},
	weekday: { weekday: "short" },
	monthName: { month: "short" },
};

export type DateLike = Date | number | string;

const toDate = (value: DateLike): Date =>
	value instanceof Date ? value : new Date(value);

/** A date or time in Vietnam's time zone, in the chosen style (default `medium`). */
export function date(
	value: DateLike,
	style: DateStyle = "medium",
	options?: FormatOptions,
): string {
	return new Intl.DateTimeFormat(intlLocale(options), {
		timeZone,
		...dateStyles[style],
	}).format(toDate(value));
}

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

/**
 * How far `value` is from `now`, in words ("5 phút trước", "in 2 hours", "yesterday").
 * `now` defaults to the real clock; screens that pin the clock pass their own.
 */
export function relative(
	value: DateLike,
	options?: FormatOptions & { now?: DateLike },
): string {
	const distance =
		toDate(value).getTime() - toDate(options?.now ?? Date.now()).getTime();
	const abs = Math.abs(distance);
	const rtf = new Intl.RelativeTimeFormat(intlLocale(options), {
		numeric: "auto",
	});
	if (abs < 45 * second) return rtf.format(0, "second");
	if (abs < hour) return rtf.format(Math.round(distance / minute), "minute");
	if (abs < day) return rtf.format(Math.round(distance / hour), "hour");
	if (abs < 7 * day) return rtf.format(Math.round(distance / day), "day");
	if (abs < 30 * day)
		return rtf.format(Math.round(distance / (7 * day)), "week");
	if (abs < 365 * day)
		return rtf.format(Math.round(distance / (30 * day)), "month");
	return rtf.format(Math.round(distance / (365 * day)), "year");
}
