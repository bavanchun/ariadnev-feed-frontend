/**
 * The state of "install the app": the browser's install prompt once it has offered one, and, on
 * Safari for iPhone and iPad (which has no prompt), the instructions dialog. A small store
 * outside React so the palette, which runs commands outside any component, shares it with the menu.
 */

type InstallPromptEvent = Event & {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Listener = () => void;

let promptEvent: InstallPromptEvent | null = null;
let instructionsOpen = false;
const listeners = new Set<Listener>();

function emit() {
	for (const listener of listeners) listener();
}

function isStandalone(): boolean {
	return (
		window.matchMedia("(display-mode: standalone)").matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true
	);
}

/** Safari on iOS and iPadOS: the only browsers there that can add a page to the home screen by hand. */
function isIosSafari(): boolean {
	const agent = navigator.userAgent;
	const ios =
		/iPad|iPhone|iPod/.test(agent) ||
		(agent.includes("Macintosh") && navigator.maxTouchPoints > 1);
	return ios && /Safari/.test(agent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(agent);
}

if (typeof window !== "undefined") {
	// Registered when the module loads, not after hydration, so an early prompt is not missed.
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		promptEvent = event as InstallPromptEvent;
		emit();
	});
	window.addEventListener("appinstalled", () => {
		promptEvent = null;
		instructionsOpen = false;
		emit();
	});
}

export function subscribeInstall(listener: Listener): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

/** Whether there is something to offer: the browser's prompt, or the iOS instructions. */
export function canInstall(): boolean {
	if (typeof window === "undefined" || isStandalone()) return false;
	return promptEvent !== null || isIosSafari();
}

export function installInstructionsOpen(): boolean {
	return instructionsOpen;
}

export function closeInstallInstructions() {
	instructionsOpen = false;
	emit();
}

/** Shows the browser's install prompt, or the instructions where the browser has none. */
export async function runInstall(): Promise<void> {
	if (promptEvent) {
		const event = promptEvent;
		// A prompt can be shown once; a new one arrives if the visitor dismisses it.
		promptEvent = null;
		emit();
		await event.prompt();
		await event.userChoice;
		return;
	}
	if (canInstall()) {
		instructionsOpen = true;
		emit();
	}
}
