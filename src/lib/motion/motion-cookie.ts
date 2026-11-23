export const MOTION_COOKIE = "av-motion";

/** `auto` follows the system setting; `reduce` is the in-app choice to cut motion. */
export type MotionPreference = "auto" | "reduce";

export const defaultMotionPreference: MotionPreference = "auto";

const oneYearInSeconds = 60 * 60 * 24 * 365;

/** Reads a stored value; anything other than `reduce` means automatic. */
export function parseMotionPreference(
	value: string | null | undefined,
): MotionPreference {
	return value === "reduce" ? "reduce" : defaultMotionPreference;
}

/** Not HttpOnly: the client writes it when the visitor changes the setting. */
export function motionCookieString(preference: MotionPreference): string {
	return `${MOTION_COOKIE}=${preference}; Path=/; Max-Age=${oneYearInSeconds}; SameSite=Lax`;
}
