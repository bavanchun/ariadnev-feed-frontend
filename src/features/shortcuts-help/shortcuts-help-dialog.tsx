import { Fragment, type ReactNode, useRef } from "react";
import { helpControl, useOpenState } from "#/app/palette-control";
import { type ShortcutEntry, useShortcutList } from "#/app/shortcuts/registry";
import { setSingleKey, useSingleKey } from "#/app/shortcuts/single-key";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { KbdCombo } from "#/components/ui/display/kbd";
import { Switch } from "#/components/ui/inputs/switch";
import { Dialog, DialogClose } from "#/components/ui/overlays/dialog";
import type { useFocusReturn } from "#/components/ui/overlays/focus-return";
import { m } from "#/i18n/paraglide/messages.js";
import "./shortcuts-help.css";

/** A two-key sequence such as `g` then `f`; `mod` combos and single keys are not sequences. */
const isSequence = (entry: ShortcutEntry) =>
	entry.keys.length > 1 && !entry.keys.includes("mod");

/** Letters are shown as capitals, as on a key cap. */
const cap = (key: string) => (key.length === 1 ? key.toUpperCase() : key);

function Row({ entry, label }: { entry: ShortcutEntry; label?: string }) {
	return (
		<div className="shortcuts-help__row">
			<span className="shortcuts-help__label">
				{label ?? entry.description()}
			</span>
			{isSequence(entry) ? (
				<span className="kbd-combo">
					{entry.keys.map((key, index) => (
						<Fragment key={key}>
							{index > 0 ? m.palette_help_then() : null}
							<kbd className="kbd">{cap(key)}</kbd>
						</Fragment>
					))}
				</span>
			) : (
				<KbdCombo keys={entry.keys.map(cap)} />
			)}
		</div>
	);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section>
			<h3 className="shortcuts-help__heading">{title}</h3>
			{children}
		</section>
	);
}

/**
 * The `?` dialog: the shortcuts that exist right now, read from the registry, with the switch
 * for single-key shortcuts. While those are off, their rows are not listed.
 */
export function ShortcutsHelpDialog({
	focusReturn,
}: {
	/** Remembers what had focus when the help opened; the root captures it before this mounts. */
	focusReturn: ReturnType<typeof useFocusReturn>;
}) {
	const open = useOpenState(helpControl);
	const entries = useShortcutList();
	const singleKey = useSingleKey();
	const closeRef = useRef<HTMLButtonElement | null>(null);

	const visible = entries.filter((entry) => singleKey || !entry.single);
	const navigation = visible.filter(
		(entry) => entry.scope === "global" && isSequence(entry),
	);
	const general = visible.filter(
		(entry) => entry.scope === "global" && !isSequence(entry),
	);
	const screen = visible.filter((entry) => entry.scope === "screen");

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) helpControl.close();
			}}
			title={m.palette_help_title()}
			focusReturn={focusReturn}
			initialFocus={closeRef}
			actions={
				<DialogClose
					ref={closeRef}
					className={buttonVariants({ variant: "secondary" })}
				>
					{m.palette_help_close()}
				</DialogClose>
			}
		>
			<div className="shortcuts-help">
				<Switch
					label={m.palette_help_single_key()}
					help={m.palette_help_single_key_help()}
					checked={singleKey}
					onCheckedChange={setSingleKey}
				/>
				<Section title={m.palette_help_general()}>
					{general.map((entry) => (
						<Row key={entry.id} entry={entry} />
					))}
					<div className="shortcuts-help__row">
						<span className="shortcuts-help__label">
							{m.palette_help_close_layer()}
						</span>
						<KbdCombo keys={["Esc"]} />
					</div>
				</Section>
				{navigation.length > 0 ? (
					<Section title={m.palette_help_navigation()}>
						{navigation.map((entry) => (
							<Row
								key={entry.id}
								entry={entry}
								label={m.palette_help_go_to({ page: entry.description() })}
							/>
						))}
					</Section>
				) : null}
				{screen.length > 0 ? (
					<Section title={m.palette_help_screen()}>
						{screen.map((entry) => (
							<Row key={entry.id} entry={entry} />
						))}
					</Section>
				) : null}
			</div>
		</Dialog>
	);
}
