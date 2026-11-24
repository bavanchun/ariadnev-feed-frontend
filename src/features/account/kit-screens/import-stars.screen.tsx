import { useEffect, useState } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { ImportStarsPage } from "../import-stars-view";
import type { ImportJob } from "../model";
import {
	sampleDoneJob,
	sampleImportView,
	sampleReviewJob,
	sampleRunningJob,
} from "./fixtures/import-stars-sample";

/** Steps through the sample import so the flow can be tried; nothing is read or saved. */
function SampleImport() {
	const [job, setJob] = useState<ImportJob>({ phase: "connect" });
	useEffect(() => {
		if (job.phase !== "running") return;
		const timer = setTimeout(() => setJob(sampleReviewJob), 600);
		return () => clearTimeout(timer);
	}, [job.phase]);
	return (
		<ImportStarsPage
			view={sampleImportView}
			job={job}
			onStart={() => setJob(sampleRunningJob)}
			onCancel={() => setJob({ phase: "connect" })}
			onRetry={() => setJob(sampleRunningJob)}
			onRestart={() => setJob({ phase: "connect" })}
			onSave={() => setJob(sampleDoneJob)}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "import-stars",
	area: "account",
	order: 40,
	titleKey: m.common_route_import_stars,
	prototypeHash: "import-stars",
	prototypeRole: "member",
	layout: "app",
	Screen: SampleImport,
};
