import { useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { maxCompared } from "../compare-model";
import { CompareScreen } from "../compare-screen";
import {
	compareFixtureTopThree,
	compareFixtureView,
} from "./fixtures/compare-fixtures";

function CompareKitScreen() {
	const [ids, setIds] = useState([
		"astral-sh/uv",
		"ollama/ollama",
		"oven-sh/bun",
	]);
	return (
		<CompareScreen
			view={compareFixtureView(ids)}
			onAdd={(id) =>
				setIds((current) =>
					current.length < maxCompared ? [...current, id] : current,
				)
			}
			onRemove={(id) => setIds((current) => current.filter((x) => x !== id))}
			onUseTopThree={() => setIds(compareFixtureTopThree())}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "compare",
	area: "repos",
	order: 20,
	titleKey: m.common_route_compare,
	prototypeHash: "compare?ids=astral-sh--uv,ollama--ollama,oven-sh--bun",
	prototypeRole: "guest",
	layout: "app",
	dataStage: m.core_stage_2,
	Screen: CompareKitScreen,
};
