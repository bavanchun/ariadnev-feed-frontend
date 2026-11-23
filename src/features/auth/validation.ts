// Checks for the sign-in forms. They run in the browser as the person types, to say what is
// wrong early; the server checks again, so nothing here is a security boundary.

const emailPattern = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

export type EmailProblem = "empty" | "format";

export function emailProblem(value: string): EmailProblem | null {
	const trimmed = value.trim();
	if (!trimmed) return "empty";
	return emailPattern.test(trimmed) ? null : "format";
}

const commonPasswords = [
	"password",
	"matkhau",
	"123456",
	"12345678",
	"qwerty",
	"abc123",
	"111111",
	"iloveyou",
	"admin",
	"ariadnev",
	"letmein",
	"welcome",
	"abcdef",
];

export type StrengthRules = {
	length: boolean;
	email: boolean;
	common: boolean;
};
export type Strength = {
	/** 0 nothing entered, 1 weak, 2 fair, 3 good, 4 strong. */
	level: 0 | 1 | 2 | 3 | 4;
	rules: StrengthRules;
	ok: boolean;
};

/** How strong a new password is, and which of the three rules it meets. */
export function strengthOf(password: string, email: string): Strength {
	const local = email.split("@")[0]?.toLowerCase() ?? "";
	const lower = password.toLowerCase();
	const length = Array.from(password).length;
	const rules: StrengthRules = {
		length: length >= 10,
		email: !(local.length >= 3 && lower.includes(local)),
		common:
			password !== "" &&
			!commonPasswords.some((word) => lower.includes(word)) &&
			!/^(.)\1+$/.test(password),
	};
	if (!password) return { level: 0, rules, ok: false };
	const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) =>
		pattern.test(password),
	).length;
	let level: Strength["level"] = 1;
	if (length >= 10 && classes >= 2) level = 2;
	if ((length >= 12 && classes >= 3) || length >= 16) level = 3;
	if ((length >= 14 && classes >= 3) || length >= 20) level = 4;
	if (!rules.email || !rules.common) level = 1;
	return {
		level,
		rules,
		ok: rules.length && rules.email && rules.common && level >= 2,
	};
}

export type PasswordProblem = "empty" | "length" | "email" | "common" | "weak";

/** The first thing wrong with a new password, or null when it is good enough. */
export function passwordProblem(strength: Strength): PasswordProblem | null {
	if (strength.level === 0) return "empty";
	if (!strength.rules.length) return "length";
	if (!strength.rules.email) return "email";
	if (!strength.rules.common) return "common";
	if (strength.level < 2) return "weak";
	return null;
}
