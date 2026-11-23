// Icons redrawn on the approved design's 24 grid and stroke because the Lucide glyph for the
// same name reads as a different drawing. The geometry is the design's own; the stroke width,
// caps and joins come from the Icon component, so these match the rest of the set.
import type { LucideProps } from "lucide-react";

function RedrawnSvg({ size = 24, children, ...props }: LucideProps) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			width={size}
			height={size}
			fill="none"
			stroke="currentColor"
			aria-hidden="true"
			{...props}
		>
			{children}
		</svg>
	);
}

export function PauseRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M8 5v14" />
			<path d="M16 5v14" />
		</RedrawnSvg>
	);
}

export function PlayRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M7 4.5v15l12-7.5z" />
		</RedrawnSvg>
	);
}

export function NewspaperRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z" />
			<path d="M17 9h3v9a2 2 0 0 1-2 2" />
			<path d="M8 9h5" />
			<path d="M8 13h5" />
			<path d="M8 16h3" />
		</RedrawnSvg>
	);
}

export function ResizeRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M14 4h6v6" />
			<path d="M20 4l-7 7" />
			<path d="M10 20H4v-6" />
			<path d="M4 20l7-7" />
		</RedrawnSvg>
	);
}

export function CpuRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="6" y="6" width="12" height="12" rx="2" />
			<rect x="9.5" y="9.5" width="5" height="5" rx=".5" />
			<path d="M9.5 2.5V6" />
			<path d="M14.5 2.5V6" />
			<path d="M9.5 18v3.5" />
			<path d="M14.5 18v3.5" />
			<path d="M2.5 9.5H6" />
			<path d="M2.5 14.5H6" />
			<path d="M18 9.5h3.5" />
			<path d="M18 14.5h3.5" />
		</RedrawnSvg>
	);
}

export function KeyRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<circle cx="8" cy="15" r="4" />
			<path d="m11 12 8.5-8.5" />
			<path d="m16.5 6.5 2.5 2.5" />
			<path d="m14.2 8.8 2 2" />
		</RedrawnSvg>
	);
}

export function SparklesRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="m11 3.5 1.8 4.7 4.7 1.8-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8z" />
			<path d="m18.5 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
		</RedrawnSvg>
	);
}

export function FlagRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M5 21V4" />
			<path d="M5 4.5h11l-2 4 2 4H5" />
		</RedrawnSvg>
	);
}

export function MoonRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
		</RedrawnSvg>
	);
}

export function KeyboardRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="2.5" y="6" width="19" height="12" rx="2" />
			<path d="M6.5 10h.01" />
			<path d="M10 10h.01" />
			<path d="M14 10h.01" />
			<path d="M17.5 10h.01" />
			<path d="M6.5 14h.01" />
			<path d="M17.5 14h.01" />
			<path d="M9.5 14h5" />
		</RedrawnSvg>
	);
}

export function ServerRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="3.5" y="4" width="17" height="7" rx="2" />
			<rect x="3.5" y="13" width="17" height="7" rx="2" />
			<circle cx="7.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
			<circle cx="7.5" cy="16.5" r="1.1" fill="currentColor" stroke="none" />
		</RedrawnSvg>
	);
}

export function HomeRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M3.5 10.5 12 3.5l8.5 7" />
			<path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9" />
		</RedrawnSvg>
	);
}

export function ChartRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M4 20h16" />
			<path d="M7 16v-5" />
			<path d="M12 16V6" />
			<path d="M17 16v-8" />
		</RedrawnSvg>
	);
}

export function PinRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3z" />
			<path d="M12 14v6.5" />
		</RedrawnSvg>
	);
}

export function LockRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="5" y="10.5" width="14" height="10" rx="2" />
			<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
		</RedrawnSvg>
	);
}

export function SearchRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<circle cx="11" cy="11" r="6.5" />
			<path d="m20 20-4.2-4.2" />
		</RedrawnSvg>
	);
}

export function TagRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M3.5 4.5v6.3a1.5 1.5 0 0 0 .4 1l8.8 8.8a1.5 1.5 0 0 0 2.1 0l5.6-5.6a1.5 1.5 0 0 0 0-2.1L11.6 4.1a1.5 1.5 0 0 0-1-.4H4.3a.8.8 0 0 0-.8.8z" />
			<circle cx="7.8" cy="8" r="1.2" fill="currentColor" stroke="none" />
		</RedrawnSvg>
	);
}

export function AtSignRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<circle cx="12" cy="12" r="3.5" />
			<path d="M15.5 8.5v4.8a2.2 2.2 0 0 0 4.5 0V12a8 8 0 1 0-3.2 6.4" />
		</RedrawnSvg>
	);
}

export function CopyRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="8" y="8" width="12" height="12" rx="2" />
			<path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
		</RedrawnSvg>
	);
}

export function SmartphoneRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
			<path d="M11 18.5h2" />
		</RedrawnSvg>
	);
}

export function FolderRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
		</RedrawnSvg>
	);
}

export function GridRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
			<rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
			<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
			<rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
		</RedrawnSvg>
	);
}

export function CodeRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M8.5 7 3.5 12l5 5" />
			<path d="m15.5 7 5 5-5 5" />
		</RedrawnSvg>
	);
}

export function BellRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
			<path d="M10 21a2.2 2.2 0 0 0 4 0" />
		</RedrawnSvg>
	);
}

export function SlidersRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M4 6h9" />
			<path d="M17 6h3" />
			<path d="M4 12h3" />
			<path d="M11 12h9" />
			<path d="M4 18h11" />
			<path d="M19 18h1" />
			<circle cx="15" cy="6" r="2" />
			<circle cx="9" cy="12" r="2" />
			<circle cx="17" cy="18" r="2" />
		</RedrawnSvg>
	);
}

export function BookmarkRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M6.5 4.5h11a.5.5 0 0 1 .5.5v15.5l-6-4-6 4V5a.5.5 0 0 1 .5-.5z" />
		</RedrawnSvg>
	);
}

export function ShareRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M12 3.5v12" />
			<path d="M7.5 8 12 3.5 16.5 8" />
			<path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" />
		</RedrawnSvg>
	);
}

export function TrashRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M4 7h16" />
			<path d="M10 11v6" />
			<path d="M14 11v6" />
			<path d="m6 7 1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
			<path d="M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7" />
		</RedrawnSvg>
	);
}

export function StarRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
		</RedrawnSvg>
	);
}

export function FilterRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z" />
		</RedrawnSvg>
	);
}

export function BookOpenRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M3 5.5c3-1 6-1 9 1v13c-3-2-6-2-9-1z" />
			<path d="M21 5.5c-3-1-6-1-9 1v13c3-2 6-2 9-1z" />
		</RedrawnSvg>
	);
}

export function RefreshRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M20 11a8 8 0 0 0-14.8-3.5L4 9" />
			<path d="M4 4v5h5" />
			<path d="M4 13a8 8 0 0 0 14.8 3.5L20 15" />
			<path d="M20 20v-5h-5" />
		</RedrawnSvg>
	);
}

export function DatabaseRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />
			<path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13" />
			<path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" />
		</RedrawnSvg>
	);
}

export function GitBranchRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<circle cx="6" cy="6" r="2" />
			<circle cx="6" cy="18" r="2" />
			<circle cx="18" cy="6" r="2" />
			<path d="M6 8v8" />
			<path d="M18 8v1a5 5 0 0 1-5 5H9a3 3 0 0 0-3 3" />
		</RedrawnSvg>
	);
}

export function MailRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="3" y="5" width="18" height="14" rx="2" />
			<path d="m3.5 7 8.5 6 8.5-6" />
		</RedrawnSvg>
	);
}

export function ZapRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12z" />
		</RedrawnSvg>
	);
}

export function ListRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="M9 6h11" />
			<path d="M9 12h11" />
			<path d="M9 18h11" />
			<circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
			<circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
			<circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
		</RedrawnSvg>
	);
}

export function TerminalRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<rect x="3" y="4.5" width="18" height="15" rx="2" />
			<path d="m7 9.5 3 2.5-3 2.5" />
			<path d="M12.5 15H17" />
		</RedrawnSvg>
	);
}

export function PackageRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
			<path d="m4 7.5 8 4.5 8-4.5" />
			<path d="M12 12v9" />
		</RedrawnSvg>
	);
}

export function GitForkRedrawn(props: LucideProps) {
	return (
		<RedrawnSvg {...props}>
			<circle cx="6" cy="5" r="2" />
			<circle cx="18" cy="5" r="2" />
			<circle cx="12" cy="19" r="2" />
			<path d="M6 7v1a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V7" />
			<path d="M12 11v6" />
		</RedrawnSvg>
	);
}
