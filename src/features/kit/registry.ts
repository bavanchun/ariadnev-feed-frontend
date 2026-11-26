import type { ComponentType } from "react";

/**
 * One section of the /kit page. A section is a file in ./sections that exports a value of this
 * shape named `kitSection`; the page collects them with a glob and sorts them by `order`, so a
 * later piece of the UI adds its section by adding a file and touches nothing shared.
 */
export type KitSection = {
	id: string;
	order: number;
	titleKey: () => string;
	descKey?: () => string;
	Section: ComponentType;
};

const modules = import.meta.glob<{ kitSection: KitSection }>(
	"./sections/*.tsx",
	{ eager: true },
);

export const kitSections: KitSection[] = Object.values(modules)
	.map((module) => module.kitSection)
	.sort((a, b) => a.order - b.order);
