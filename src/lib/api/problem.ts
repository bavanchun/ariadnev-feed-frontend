/** An RFC 9457 Problem Details answer from the API, with the HTTP status. */
export class ApiProblem extends Error {
	readonly status: number;
	readonly type: string | null;
	readonly title: string | null;
	readonly detail: string | null;
	readonly instance: string | null;

	constructor(fields: {
		status: number;
		type?: string | null;
		title?: string | null;
		detail?: string | null;
		instance?: string | null;
	}) {
		super(
			fields.title ?? fields.detail ?? `The API answered ${fields.status}.`,
		);
		this.name = "ApiProblem";
		this.status = fields.status;
		this.type = fields.type ?? null;
		this.title = fields.title ?? null;
		this.detail = fields.detail ?? null;
		this.instance = fields.instance ?? null;
	}
}

/** The API did not answer at all: no connection, a timeout, or a body that is not a response. */
export class ApiUnreachable extends Error {
	constructor(options?: { cause?: unknown }) {
		super("The API could not be reached.", options);
		this.name = "ApiUnreachable";
	}
}

function text(value: unknown): string | null {
	return typeof value === "string" ? value : null;
}

/** Builds an `ApiProblem` from a response body; a body that is not Problem Details still yields the status. */
export function parseProblem(status: number, body: string): ApiProblem {
	let parsed: unknown = null;
	try {
		parsed = body ? JSON.parse(body) : null;
	} catch {
		parsed = null;
	}
	const fields =
		parsed && typeof parsed === "object"
			? (parsed as Record<string, unknown>)
			: {};
	return new ApiProblem({
		status,
		type: text(fields.type),
		title: text(fields.title),
		detail: text(fields.detail),
		instance: text(fields.instance),
	});
}

type ErrorLike = { name?: unknown; status?: unknown };

/** Error classes do not survive a trip through a server function, so the name and status decide. */
export function isApiUnreachable(error: unknown): boolean {
	return (
		error instanceof ApiUnreachable ||
		(error as ErrorLike | null)?.name === "ApiUnreachable"
	);
}

/** The HTTP status of a Problem Details error, or null for any other error. */
export function problemStatus(error: unknown): number | null {
	const { name, status } = (error ?? {}) as ErrorLike;
	return (error instanceof ApiProblem || name === "ApiProblem") &&
		typeof status === "number"
		? status
		: null;
}
