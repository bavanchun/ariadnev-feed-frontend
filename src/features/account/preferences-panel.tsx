import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { rootRoute } from "#/app/root-context";
import { useTheme } from "#/app/shell/use-theme";
import {
	getSingleKey,
	onSingleKeyChange,
	setSingleKey,
} from "#/app/shortcuts/single-key";
import { Button } from "#/components/ui/actions";
import { useToast } from "#/components/ui/feedback/toast";
import { Segmented } from "#/components/ui/inputs/segmented";
import { Switch } from "#/components/ui/inputs/switch";
import { ConfirmProvider, useConfirm } from "#/components/ui/overlays/confirm";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { switchLocale } from "#/lib/locale/switch-locale";
import { onMotionPreferenceChange, setMotionPreference } from "#/lib/motion";
import { setTheme, type Theme } from "#/lib/theme";
import { AccPanel } from "./acc-panel";
import { AccRow as Row } from "./acc-row";
import { clearHomeLayouts, restoreHomeLayouts } from "./home-layout";

const reducedQuery = "(prefers-reduced-motion: reduce)";

/** The in-app reduce-motion setting as it is on <html>; the first paint uses the cookie's value. */
function useReduceMotionSetting(initial: boolean): boolean {
	return useSyncExternalStore(
		(listener) => onMotionPreferenceChange(listener),
		() => document.documentElement.dataset.motion === "reduce",
		() => initial,
	);
}

/** Whether the operating system asks for reduced motion, known once the page is in the browser. */
function useSystemReducedMotion(): boolean {
	const [system, setSystem] = useState(false);
	useEffect(() => {
		const query = window.matchMedia(reducedQuery);
		setSystem(query.matches);
		const onChange = () => setSystem(query.matches);
		query.addEventListener("change", onChange);
		return () => query.removeEventListener("change", onChange);
	}, []);
	return system;
}

/** Single-key shortcuts as state; the server and first paint assume the default (on). */
function useSingleKeySetting(): boolean {
	return useSyncExternalStore(onSingleKeyChange, getSingleKey, () => true);
}

/**
 * The settings that belong to this device: theme, language, reduced motion, single-key
 * shortcuts and the dashboard layout. Each change applies at once and is said in a toast, which
 * is announced politely; there is no Save button because nothing is saved to an account.
 */
function DeviceCard() {
	const { theme: initialTheme, motion: initialMotion } =
		rootRoute.useRouteContext();
	const theme = useTheme(initialTheme);
	const reduceSetting = useReduceMotionSetting(initialMotion === "reduce");
	const systemReduced = useSystemReducedMotion();
	const singleKey = useSingleKeySetting();
	const themeControl = useRef<HTMLDivElement>(null);
	const toast = useToast();

	return (
		<AccPanel id="display" title={m.account_prefs_display_title()}>
			<div className="acc-rows">
				<Row
					labelId="acc-pref-language"
					label={m.account_prefs_language()}
					help={m.account_prefs_language_help()}
				>
					<Segmented
						aria-label={m.account_prefs_language()}
						value={getLocale()}
						options={[
							{ value: "vi", label: m.account_prefs_lang_vi() },
							{ value: "en", label: m.account_prefs_lang_en() },
						]}
						onValueChange={(next) => switchLocale(next === "en" ? "en" : "vi")}
					/>
				</Row>
				<Row
					labelId="acc-pref-theme"
					label={m.account_prefs_theme()}
					help={m.account_prefs_theme_help()}
				>
					<div ref={themeControl}>
						<Segmented
							aria-label={m.account_prefs_theme()}
							value={theme}
							options={[
								{
									value: "dark",
									icon: "moon",
									label: m.account_prefs_dark(),
								},
								{
									value: "light",
									icon: "sun",
									label: m.account_prefs_light(),
								},
							]}
							onValueChange={(next) =>
								setTheme(next as Theme, themeControl.current)
							}
						/>
					</div>
				</Row>
				<div className="acc-row">
					<Switch
						label={m.account_prefs_motion()}
						help={
							systemReduced
								? m.account_prefs_motion_system()
								: m.account_prefs_motion_help()
						}
						checked={reduceSetting || systemReduced}
						disabled={systemReduced}
						onCheckedChange={(on) => {
							setMotionPreference(on ? "reduce" : "auto");
							toast(
								on ? m.account_prefs_motion_on() : m.account_prefs_motion_off(),
							);
						}}
					/>
				</div>
				<div className="acc-row">
					<Switch
						label={m.account_prefs_shortcuts()}
						help={m.account_prefs_shortcuts_help()}
						checked={singleKey}
						onCheckedChange={(on) => {
							setSingleKey(on);
							toast(
								on
									? m.account_prefs_shortcuts_on()
									: m.account_prefs_shortcuts_off(),
							);
						}}
					/>
				</div>
			</div>
		</AccPanel>
	);
}

/** Puts the home dashboard's boxes back to their default order and size on this device, with Undo. */
function LayoutCard() {
	const toast = useToast();
	const confirm = useConfirm();

	const resetLayout = async () => {
		const accepted = await confirm({
			title: m.account_prefs_layout_confirm_title(),
			message: m.account_prefs_layout_confirm_text(),
			confirmLabel: m.account_prefs_layout_confirm_action(),
		});
		if (!accepted) return;
		const removed = clearHomeLayouts();
		if (removed.length === 0) {
			toast(m.account_prefs_layout_nothing());
			return;
		}
		toast(m.account_prefs_layout_done(), {
			tone: "pos",
			action: {
				label: m.account_prefs_layout_undo(),
				run: () => {
					restoreHomeLayouts(removed);
					toast(m.account_prefs_layout_undone());
				},
			},
		});
	};

	return (
		<AccPanel id="layout" title={m.account_prefs_layout_title()}>
			<div className="acc-rows">
				<Row
					labelId="acc-pref-layout"
					label={m.account_prefs_layout()}
					help={m.account_prefs_layout_help()}
				>
					<Button
						id="acc-pref-layout-button"
						variant="secondary"
						aria-describedby="acc-pref-layout"
						onClick={resetLayout}
					>
						{m.account_prefs_layout_button()}
					</Button>
				</Row>
			</div>
		</AccPanel>
	);
}

/** The device settings and the layout reset; the reset has its own confirm dialog because the app's shared providers do not carry one. */
export function PreferencesPanel() {
	return (
		<>
			<DeviceCard />
			<ConfirmProvider>
				<LayoutCard />
			</ConfirmProvider>
		</>
	);
}
