import { Field } from "@base-ui/react/field";
import type { ComponentPropsWithRef } from "react";
import { cn } from "#/lib/cn";
import "./inputs.css";

export type TextareaProps = ComponentPropsWithRef<"textarea">;

export function Textarea({ className, ...props }: TextareaProps) {
	return (
		<Field.Control
			render={<textarea />}
			{...(props as object)}
			className={cn("av-textarea", className)}
		/>
	);
}
