import { CSRF_FORM_FIELD } from "#/lib/csrf-form";

/**
 * Signs out with a real form post, so the browser follows the server's redirect through the
 * backend's end-session page and back. The session's CSRF token goes in the hidden field.
 */
export function submitSignOut(csrfToken: string): void {
	const form = document.createElement("form");
	form.method = "post";
	form.action = "/auth/sign-out";
	const field = document.createElement("input");
	field.type = "hidden";
	field.name = CSRF_FORM_FIELD;
	field.value = csrfToken;
	form.append(field);
	document.body.append(form);
	form.submit();
}
