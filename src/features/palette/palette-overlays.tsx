import type { useFocusReturn } from "#/components/ui/overlays/focus-return";
import { ShortcutsHelpDialog } from "../shortcuts-help/shortcuts-help-dialog";
import { PaletteDialog } from "./palette-dialog";

type FocusReturn = ReturnType<typeof useFocusReturn>;

/**
 * The two dialogs, in one module so the root loads them together the first time either opens.
 * Nothing here is part of a screen's first load.
 */
export default function PaletteOverlays({
	paletteFocus,
	helpFocus,
}: {
	paletteFocus: FocusReturn;
	helpFocus: FocusReturn;
}) {
	return (
		<>
			<PaletteDialog focusReturn={paletteFocus} />
			<ShortcutsHelpDialog focusReturn={helpFocus} />
		</>
	);
}
