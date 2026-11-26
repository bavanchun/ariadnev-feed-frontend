import { m } from "#/i18n/paraglide/messages.js";
import type { KitScreenEntry } from "../../kit-screens/types";
import { NotFoundScreen } from "../not-found-screen";

export const kitScreen: KitScreenEntry = {
	id: "not-found",
	area: "shell",
	order: 10,
	titleKey: m.common_sx_nf_title,
	prototypeHash: "nope-rankng",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => <NotFoundScreen pathname="#nope-rankng" />,
};
