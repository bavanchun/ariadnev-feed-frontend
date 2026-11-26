/**
 * Headers every response carries. A full script policy with nonces is not part of this stage;
 * these cover framing, content sniffing and referrers. A response rendered for a signed-in
 * visitor is never stored by a shared cache or by the service worker.
 */
export function withSecurityHeaders(
	response: Response,
	hasSession: boolean,
): Response {
	const headers = new Headers(response.headers);
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	headers.set("X-Frame-Options", "DENY");
	headers.set("Content-Security-Policy", "frame-ancestors 'none'");
	if (hasSession) headers.set("Cache-Control", "private, no-store");
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
}
