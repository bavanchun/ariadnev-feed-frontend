import { useEffect, useRef, useState } from "react";
import { Button } from "#/components/ui/actions/button";
import { Badge } from "#/components/ui/display/badge";
import { BrandMark } from "#/components/ui/display/brand-mark";
import { useToast } from "#/components/ui/feedback/toast";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import "./auth.css";

/** How long to wait between two sends, and how many resends one request allows. */
export const resendCooldownSeconds = 30;
export const maxResends = 3;

/** The email the flow sends, drawn as a message; its button stands in for the link inside it. */
export function MailPreview({
	subject,
	text,
	cta,
	onOpen,
}: {
	subject: string;
	text: string;
	cta: string;
	onOpen: () => void;
}) {
	return (
		<figure className="au-mail" aria-labelledby="au-mail-cap">
			<figcaption className="au-mail__cap" id="au-mail-cap">
				<Badge tone="warn">{m.landing_proto_title()}</Badge>
				<span>{m.auth_mail_preview_note()}</span>
			</figcaption>
			<div className="au-mail__msg">
				<div className="au-mail__from">
					<BrandMark size={22} className="brand__mark" />
					<span className="au-mail__sender">
						<strong>AriadnevFeed</strong>
						<span className="au-mail__addr">no-reply@feed.ariadnev.com</span>
					</span>
				</div>
				<p className="au-mail__subject">{subject}</p>
				<p className="au-mail__text">{text}</p>
				<Button variant="primary" iconEnd="arrow-right" onClick={onOpen}>
					{cta}
				</Button>
			</div>
		</figure>
	);
}

const clock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;

/**
 * The resend button with its wait. After a send the button counts down from 30 seconds; after
 * three resends it stays off and says so. The wait runs from the moment of the click, so
 * nothing on the first paint depends on the time.
 */
export function ResendControl({
	email,
	onResend,
}: {
	email: string;
	onResend: () => Promise<void> | void;
}) {
	const toast = useToast();
	const [sentAt, setSentAt] = useState<number | null>(null);
	const [resends, setResends] = useState(0);
	const [busy, setBusy] = useState(false);
	const [now, setNow] = useState(0);
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	useEffect(() => {
		if (sentAt === null) return;
		setNow(Date.now());
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [sentAt]);

	const left =
		sentAt === null
			? 0
			: Math.max(0, resendCooldownSeconds - Math.floor((now - sentAt) / 1000));
	const exhausted = resends >= maxResends;
	const label =
		!exhausted && left > 0
			? m.auth_resend_wait({ s: clock(left) })
			: m.auth_resend_label();
	const note = exhausted
		? m.auth_resend_max({ n: number(maxResends) })
		: resends
			? m.auth_resend_count({ n: number(resends), max: number(maxResends) })
			: "";

	const resend = async () => {
		if (busy || exhausted || left > 0) return;
		setBusy(true);
		try {
			await onResend();
		} finally {
			if (mounted.current) {
				setBusy(false);
				setSentAt(Date.now());
				setNow(Date.now());
				setResends((count) => count + 1);
				toast(m.auth_resend_done({ email }), { tone: "pos" });
			}
		}
	};

	return (
		<div className="au-resend">
			<Button
				variant="secondary"
				iconStart="refresh"
				disabled={exhausted || left > 0}
				loading={busy}
				onClick={resend}
			>
				{label}
			</Button>
			<p className="au-resend__note">{note}</p>
		</div>
	);
}
