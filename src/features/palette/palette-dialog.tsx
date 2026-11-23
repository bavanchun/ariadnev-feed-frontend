import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { useLocation, useRouter } from "@tanstack/react-router";
import { Fragment, useCallback, useMemo, useRef, useState } from "react";
import { paletteControl, useOpenState } from "#/app/palette-control";
import { routeTitle } from "#/app/route-titles";
import { useSingleKey } from "#/app/shortcuts/single-key";
import { Icon } from "#/components/icon/icon";
import { KbdCombo } from "#/components/ui/display/kbd";
import { useToast } from "#/components/ui/feedback/toast";
import type { useFocusReturn } from "#/components/ui/overlays/focus-return";
import { useModalRef } from "#/components/ui/overlays/layer-host";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { collectCommands } from "./collect-commands";
import type { CommandContext } from "./command";
import {
	buildPaletteGroups,
	type PaletteGroup,
	type PaletteGroupName,
	type PaletteItem,
} from "./palette-items";
import { readRecent, rememberRecent } from "./recent";
import { splitByHits } from "./search";
import "./palette.css";

const groupLabels: Record<PaletteGroupName, () => string> = {
	recent: m.palette_recent,
	pages: m.palette_pages,
	commands: m.palette_commands,
	kit: m.palette_kit,
};

const allCommands = collectCommands();

function Label({ item }: { item: PaletteItem }) {
	let offset = 0;
	return splitByHits(item.label, item.hits).map((run) => {
		const key = offset;
		offset += run.text.length;
		return run.hit ? (
			<mark key={key}>{run.text}</mark>
		) : (
			<Fragment key={key}>{run.text}</Fragment>
		);
	});
}

/** The list and the search field. It mounts when the palette opens, so each opening starts fresh. */
function PaletteBody({ onChoose }: { onChoose: (item: PaletteItem) => void }) {
	const [query, setQuery] = useState(() => paletteControl.query());
	const [recent] = useState(readRecent);
	const viewer = useSession();
	const singleKey = useSingleKey();
	const { pathname } = useLocation();
	const groups = useMemo(
		() =>
			buildPaletteGroups({
				query,
				viewer,
				pathname,
				commands: allCommands,
				recent,
				singleKey,
				pageTitle: routeTitle,
			}),
		[query, viewer, pathname, recent, singleKey],
	);

	return (
		<Autocomplete.Root
			inline
			open
			mode="none"
			items={groups}
			value={query}
			onValueChange={setQuery}
			autoHighlight="always"
			itemToStringValue={(item: PaletteItem) => item.label}
		>
			<div className="palette__search">
				<Icon name="search" size={18} />
				<Autocomplete.Input
					className="palette__input"
					aria-label={m.palette_label()}
					placeholder={m.palette_placeholder()}
					autoComplete="off"
					spellCheck={false}
				/>
				<KbdCombo keys={["Esc"]} />
			</div>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: a press on the list must not take focus from the search field; the items are operated from the field. */}
			<div
				className="palette__results"
				onMouseDown={(event) => event.preventDefault()}
			>
				<Autocomplete.List aria-label={m.palette_label()}>
					{(group: PaletteGroup) => (
						<Autocomplete.Group
							key={group.value}
							items={group.items}
							className="palette__group"
						>
							<Autocomplete.GroupLabel className="palette__group-label">
								{groupLabels[group.value]()}
							</Autocomplete.GroupLabel>
							<Autocomplete.Collection>
								{(item: PaletteItem) => (
									<Autocomplete.Item
										key={item.value}
										value={item}
										className="palette__item"
										onClick={() => onChoose(item)}
									>
										<Icon name={item.icon} size={18} />
										<span className="palette__item-main">
											<span className="palette__item-label">
												<Label item={item} />
											</span>
											{item.sub ? (
												<span className="palette__item-sub">{item.sub}</span>
											) : null}
										</span>
										{item.shortcut ? (
											<KbdCombo keys={[...item.shortcut]} />
										) : null}
									</Autocomplete.Item>
								)}
							</Autocomplete.Collection>
						</Autocomplete.Group>
					)}
				</Autocomplete.List>
				<Autocomplete.Empty className="palette__empty">
					<strong>{m.palette_empty({ q: query.trim() })}</strong>
					<span className="palette__empty-hint">{m.palette_empty_hint()}</span>
				</Autocomplete.Empty>
			</div>
			<div className="palette__footer" aria-hidden="true">
				<span className="kbd-combo">
					<KbdCombo keys={["up", "down"]} />
					{m.palette_hint_navigate()}
				</span>
				<span className="kbd-combo">
					<KbdCombo keys={["enter"]} />
					{m.palette_hint_open()}
				</span>
				<span className="kbd-combo">
					<KbdCombo keys={["Esc"]} />
					{m.palette_hint_close()}
				</span>
			</div>
		</Autocomplete.Root>
	);
}

/**
 * The command palette: a modal dialog with an always-open list inside it. Cmd/Ctrl+K and `/` open
 * it (the shortcut core calls `paletteControl.open`), Escape or a second Cmd/Ctrl+K closes it, and
 * focus goes back to what opened it, or to the screen heading when that is gone.
 */
export function PaletteDialog({
	focusReturn,
}: {
	/** Remembers what had focus when the palette opened; the root captures it before this mounts. */
	focusReturn: ReturnType<typeof useFocusReturn>;
}) {
	const open = useOpenState(paletteControl);
	const router = useRouter();
	const { pathname, searchStr } = useLocation();
	const notify = useToast();
	const { finalFocus } = focusReturn;
	const modalRef = useModalRef();
	const popupElement = useRef<HTMLElement | null>(null);
	const popupRef = useCallback(
		(element: HTMLElement | null) => {
			popupElement.current = element;
			const unregister = modalRef(element);
			return () => {
				popupElement.current = null;
				unregister?.();
			};
		},
		[modalRef],
	);

	const choose = (item: PaletteItem) => {
		if (item.kind === "command")
			rememberRecent({ type: "command", id: item.id });
		paletteControl.close();
		const context: CommandContext = {
			navigate: (href) => void router.navigate({ href }),
			location: `${pathname}${searchStr}`,
			notify: (message) => notify(message),
		};
		// After the dialog has begun to close, so a theme reveal or a route change starts on the page.
		window.setTimeout(() => item.run(context), 0);
	};

	return (
		<Dialog.Root
			open={open}
			onOpenChange={(next) => {
				if (!next) paletteControl.close();
			}}
		>
			<Dialog.Portal>
				<Dialog.Backdrop className="palette-backdrop" />
				<Dialog.Popup
					ref={popupRef}
					className="palette-popup"
					aria-label={m.palette_label()}
					finalFocus={finalFocus}
					onKeyDown={(event) => {
						// Cmd/Ctrl+K opens the palette from anywhere and closes it from inside.
						if (
							(event.metaKey || event.ctrlKey) &&
							!event.altKey &&
							event.key.toLowerCase() === "k"
						) {
							event.preventDefault();
							paletteControl.close();
						}
					}}
				>
					<div className="palette" data-palette-dialog="">
						<PaletteBody onChoose={choose} />
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
