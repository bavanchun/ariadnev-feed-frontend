import { m } from "#/i18n/paraglide/messages.js";
import type { KitScreenEntry } from "../../kit-screens/types";
import { ForbiddenScreen } from "../forbidden-screen";

export const kitScreen: KitScreenEntry = {
	id: "forbidden",
	area: "shell",
	order: 20,
	titleKey: m.common_sx_fb_title,
	prototypeHash: "admin",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => <ForbiddenScreen path="/admin" />,
};
