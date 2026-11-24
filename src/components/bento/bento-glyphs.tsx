// The three marks on a tile's edit controls, on the prototype's own geometry.

export function MoveGlyph() {
	return (
		<svg
			viewBox="0 0 16 16"
			width="14"
			height="14"
			aria-hidden="true"
			focusable="false"
		>
			<g fill="currentColor">
				<circle cx="5" cy="4" r="1.3" />
				<circle cx="11" cy="4" r="1.3" />
				<circle cx="5" cy="8" r="1.3" />
				<circle cx="11" cy="8" r="1.3" />
				<circle cx="5" cy="12" r="1.3" />
				<circle cx="11" cy="12" r="1.3" />
			</g>
		</svg>
	);
}

export function RemoveGlyph() {
	return (
		<svg
			viewBox="0 0 16 16"
			width="12"
			height="12"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M4 4l8 8M12 4l-8 8"
				stroke="currentColor"
				strokeWidth="1.6"
				strokeLinecap="round"
			/>
		</svg>
	);
}

export function ResizeGlyph() {
	return (
		<svg
			viewBox="0 0 16 16"
			width="12"
			height="12"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M14 6v8H6M14 14L8 8"
				stroke="currentColor"
				strokeWidth="1.6"
				fill="none"
				strokeLinecap="round"
			/>
		</svg>
	);
}
