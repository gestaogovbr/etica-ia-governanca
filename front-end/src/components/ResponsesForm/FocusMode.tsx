"use client";

// Modo tela cheia: uma questão por vez, sobre a página (position: fixed), com navegação livre
// na seção pela faixa de progresso. O espaço de anotações (formato "docked") fica ao lado
// (>= 992px) ou numa faixa inferior (< 992px) e só fecha em "Recolher".
// Teclado (Esc em camadas, ← →) e foco preso ficam a cargo do ResponsesForm.
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import styles from "./FocusMode.module.css";

export type FocusQuestion = { code: string; text: string; answered: boolean; critical?: boolean };

type Props = {
	sessionName: string;
	sessionPosition: { index: number; total: number };
	questions: FocusQuestion[];
	currentIndex: number;
	onGoTo: (index: number) => void;
	onPrev: () => void;
	onNext: () => void;
	prevLabel: string;
	nextLabel: string;
	prevDisabled: boolean;
	nextDisabled: boolean;
	onExit: () => void;
	showCode: boolean;
	field: ReactNode;
	annotationButton: ReactNode | null;
	panel: ReactNode | null;
	fullscreenButton: ReactNode | null;
	liveMessage: string;
	containerRef: RefObject<HTMLDivElement>;
	t: (key: string) => string;
};

export default function FocusMode({
	sessionName,
	sessionPosition,
	questions,
	currentIndex,
	onGoTo,
	onPrev,
	onNext,
	prevLabel,
	nextLabel,
	prevDisabled,
	nextDisabled,
	onExit,
	showCode,
	field,
	annotationButton,
	panel,
	fullscreenButton,
	liveMessage,
	containerRef,
	t,
}: Props) {
	const titleId = useId();
	const stripRef = useRef<HTMLDivElement | null>(null);
	const questionRef = useRef<HTMLDivElement | null>(null);
	const current = questions[currentIndex] ?? null;
	const total = questions.length;
	const position = total ? currentIndex + 1 : 0;

	// A questão atual fica visível na faixa (rolagem horizontal quando há muitas).
	useEffect(() => {
		const marker = stripRef.current?.querySelector<HTMLElement>(`[data-index="${currentIndex}"]`);
		marker?.scrollIntoView({ block: "nearest", inline: "center" });
		if (questionRef.current) questionRef.current.scrollTop = 0;
	}, [currentIndex, current?.code]);

	const stateLabel = (question: FocusQuestion, index: number) =>
		index === currentIndex
			? t("responses.focus.state_current")
			: question.answered
				? t("responses.focus.state_answered")
				: t("responses.focus.state_pending");

	return (
		<div ref={containerRef} className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby={titleId}>
			<div className={styles.topBar}>
				<div className={styles.topInfo}>
					<p id={titleId} className={styles.sessionLine}>
						{sessionName}
						<span className={styles.sessionPos}>
							{" "}
							— {t("responses.focus.session_position")
								.replace("{i}", String(sessionPosition.index))
								.replace("{n}", String(sessionPosition.total))}
						</span>
					</p>
					<p className={styles.questionLine} aria-live="polite">
						{t("responses.focus.question_position").replace("{i}", String(position)).replace("{n}", String(total))}
					</p>
					<div className={styles.positionBar} aria-hidden="true">
						<span style={{ width: total ? `${(position / total) * 100}%` : "0%" }} />
					</div>
				</div>
				<div className={styles.topActions}>
					{annotationButton}
					{fullscreenButton ? <span className={styles.desktopOnly}>{fullscreenButton}</span> : null}
					<button type="button" className="br-button secondary small aie-icon-text" onClick={onExit}>
						{t("responses.focus.exit")}
					</button>
				</div>
			</div>

			<div className={`${styles.body} ${panel ? styles.withPanel : ""}`}>
				<div ref={questionRef} className={styles.questionArea}>
					{current ? (
						<div className={styles.questionInner}>
							<p className={styles.questionText}>
								{showCode ? <span className={styles.code}>[{current.code}] </span> : null}
								{current.text}
								{current.critical ? <span className={styles.critical}> *</span> : null}
							</p>
							<div className={styles.field}>{field}</div>
						</div>
					) : (
						<p className={styles.empty}>{t("responses.focus.no_questions")}</p>
					)}
				</div>
				{panel ? <div className={styles.panelArea}>{panel}</div> : null}
			</div>

			<div className={styles.bottomBar}>
				<button type="button" className="br-button secondary aie-icon-text" onClick={onPrev} disabled={prevDisabled}>
					{prevLabel}
				</button>
				<div ref={stripRef} className={styles.strip} role="group" aria-label={t("responses.focus.strip_label")}>
					{questions.map((question, index) => {
						const state = index === currentIndex ? styles.current : question.answered ? styles.answered : styles.pending;
						return (
							<button
								key={question.code}
								type="button"
								data-index={index}
								className={`${styles.marker} ${state}`}
								aria-label={t("responses.focus.marker_label")
									.replace("{i}", String(index + 1))
									.replace("{n}", String(total))
									.replace("{state}", stateLabel(question, index))}
								aria-current={index === currentIndex ? "step" : undefined}
								onClick={() => onGoTo(index)}
							>
								<span aria-hidden="true" />
							</button>
						);
					})}
				</div>
				<button type="button" className="br-button primary aie-icon-text" onClick={onNext} disabled={nextDisabled}>
					{nextLabel}
				</button>
				<p className={styles.hint} aria-hidden="true">
					{t("responses.focus.keys_hint")}
				</p>
			</div>
			<p className="sr-only" aria-live="polite">
				{liveMessage}
			</p>
		</div>
	);
}
