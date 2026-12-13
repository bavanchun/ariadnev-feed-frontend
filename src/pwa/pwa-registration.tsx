import {
	lazy,
	Suspense,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { type ShowToast, useToast } from "#/components/ui/feedback/toast";
import { m } from "#/i18n/paraglide/messages.js";
import { installInstructionsOpen, subscribeInstall } from "./install-store";

// Loaded the first time the visitor asks how to install, so the dialog's code is not part of
// every page's first load.
const IosInstallDialog = lazy(() =>
	import("./ios-install-dialog").then((module) => ({
		default: module.IosInstallDialog,
	})),
);

/** How long after the load event the worker waits before it looks for an idle moment. */
const QUIET_PAUSE_MS = 3000;
/** How much longer an idle moment is waited for before the worker is registered anyway. */
const IDLE_DEADLINE_MS = 2000;

/** Asks the waiting worker to take over, then loads the page again once it controls it. */
function applyUpdate(waiting: ServiceWorker) {
	navigator.serviceWorker.addEventListener(
		"controllerchange",
		() => window.location.reload(),
		{ once: true },
	);
	waiting.postMessage({ type: "SKIP_WAITING" });
}

function announceWaiting(
	registration: ServiceWorkerRegistration,
	show: ShowToast,
) {
	const waiting = registration.waiting;
	// Without a controller this is the first install, not an update: nothing to announce.
	if (!waiting || !navigator.serviceWorker.controller) return;
	show(m.pwa_update_ready(), {
		tone: "info",
		duration: 0,
		action: { label: m.pwa_update_reload(), run: () => applyUpdate(waiting) },
	});
}

function watchForUpdates(
	registration: ServiceWorkerRegistration,
	show: ShowToast,
) {
	announceWaiting(registration, show);
	registration.addEventListener("updatefound", () => {
		const incoming = registration.installing;
		incoming?.addEventListener("statechange", () => {
			if (incoming.state === "installed") announceWaiting(registration, show);
		});
	});
}

/**
 * Registers the service worker after the page has loaded, in production builds only, and tells
 * the reader about two things: a new version waiting (with Reload) and the connection going away
 * (once per loss; coming back says nothing). Nothing else is shown unprompted.
 */
export function PwaRegistration() {
	const show = useToast();
	const showRef = useRef(show);
	showRef.current = show;

	useEffect(() => {
		if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
		const register = () => {
			navigator.serviceWorker
				.register("/sw.js", { scope: "/" })
				.then((registration) =>
					watchForUpdates(registration, (...args) => showRef.current(...args)),
				)
				.catch(() => undefined);
		};
		// Installing the worker fetches every cached asset at once, which slows the page down while
		// the reader is first using it. So it waits for a quiet moment: a short pause after the load
		// event, then an idle browser, and at the latest a few seconds more.
		let pause: number | undefined;
		let idle: number | undefined;
		const schedule = () => {
			pause = window.setTimeout(() => {
				idle = window.requestIdleCallback
					? window.requestIdleCallback(register, { timeout: IDLE_DEADLINE_MS })
					: window.setTimeout(register, IDLE_DEADLINE_MS);
			}, QUIET_PAUSE_MS);
		};
		if (document.readyState === "complete") schedule();
		else window.addEventListener("load", schedule, { once: true });
		return () => {
			window.removeEventListener("load", schedule);
			window.clearTimeout(pause);
			if (idle === undefined) return;
			if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
			else window.clearTimeout(idle);
		};
	}, []);

	useEffect(() => {
		const onOffline = () =>
			showRef.current(m.pwa_offline_toast(), { tone: "info" });
		window.addEventListener("offline", onOffline);
		return () => window.removeEventListener("offline", onOffline);
	}, []);

	const asked = useSyncExternalStore(
		subscribeInstall,
		installInstructionsOpen,
		() => false,
	);
	// Stays mounted once asked for, so closing it still plays the dialog's exit.
	const [wanted, setWanted] = useState(false);
	if (asked && !wanted) setWanted(true);
	return wanted ? (
		<Suspense fallback={null}>
			<IosInstallDialog />
		</Suspense>
	) : null;
}
