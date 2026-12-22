"use client";

import { CircleHelp } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

type HelpTooltipProps = {
	text?: string;
	className?: string;
	iconClassName?: string;
};

// Distância do ícone e margem mínima até a borda da tela.
const GAP = 8;
const EDGE = 12;

// O balão vai para um portal no <body> com position: fixed, calculado a partir do ícone e limitado
// à tela (abaixo do ícone ou, se não couber, acima): não é mais cortado pelo overflow dos cartões.
// Abre com hover e com foco; fecha ao sair, ao perder o foco e com Esc. O texto já é o nome
// acessível do ícone, então o balão é só visual.
export default function HelpTooltip({ text, className = "", iconClassName = "" }: HelpTooltipProps) {
	const anchorRef = useRef<HTMLSpanElement | null>(null);
	const bubbleRef = useRef<HTMLSpanElement | null>(null);
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const [dismissed, setDismissed] = useState(false);
	const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
	const open = Boolean(text) && (hovered || focused) && !dismissed;

	const place = useCallback(() => {
		const anchor = anchorRef.current;
		const bubble = bubbleRef.current;
		if (!anchor || !bubble) return;
		const rect = anchor.getBoundingClientRect();
		const width = bubble.offsetWidth;
		const height = bubble.offsetHeight;
		const viewportWidth = document.documentElement.clientWidth;
		const viewportHeight = window.innerHeight;
		const left = Math.min(
			Math.max(rect.left + rect.width / 2 - width / 2, EDGE),
			Math.max(EDGE, viewportWidth - width - EDGE)
		);
		const below = rect.bottom + GAP;
		const above = rect.top - GAP - height;
		const top = below + height > viewportHeight - EDGE && above >= EDGE ? above : below;
		setPosition({ top, left });
	}, []);

	useLayoutEffect(() => {
		if (!open) {
			setPosition(null);
			return;
		}
		place();
	}, [open, place, text]);

	useEffect(() => {
		if (!open) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") setDismissed(true);
		};
		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open, place]);

	if (!text) return null;

	const bubbleStyle: CSSProperties = {
		position: "fixed",
		top: position?.top ?? 0,
		left: position?.left ?? 0,
		// Mede antes de mostrar: fica invisível até ter a posição.
		visibility: position ? "visible" : "hidden",
		width: "max-content",
		maxWidth: "min(20rem, calc(100vw - 24px))",
		zIndex: 10050,
		backgroundColor: "#333333",
		border: "1px solid rgba(255,255,255,0.16)",
		boxShadow: "0 12px 30px rgba(0,0,0,0.24)",
		color: "#ffffff",
	};

	return (
		<span className={`relative ml-1 inline-flex align-middle ${className}`}>
			<span
				ref={anchorRef}
				className="relative inline-flex"
				onMouseEnter={() => {
					setHovered(true);
					setDismissed(false);
				}}
				onMouseLeave={() => setHovered(false)}
				onFocus={() => {
					setFocused(true);
					setDismissed(false);
				}}
				onBlur={() => setFocused(false)}
			>
				<CircleHelp
					aria-label={text}
					className={`h-4 w-4 cursor-help outline-none transition-colors ${iconClassName || "text-[#1451B4] hover:text-[#0C326F] focus:text-[#0C326F]"}`}
					tabIndex={0}
				/>
			</span>
			{open &&
				createPortal(
					<span
						ref={bubbleRef}
						role="tooltip"
						aria-hidden="true"
						className="pointer-events-none block whitespace-normal rounded-md px-3 py-2 text-left text-sm font-normal normal-case leading-snug tracking-normal"
						style={bubbleStyle}
					>
						{text}
					</span>,
					document.body
				)}
		</span>
	);
}
