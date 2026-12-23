"use client";

// Caixa de texto das anotações: citação por "@" (padrão ARIA de combobox, só nomes completos de
// quem pode ser citado), links interpretados do próprio texto (https seguro vira link; http://
// fica como texto, com aviso) e citações/links destacados dentro da caixa. Fica numa linha, sem
// ícones, até receber foco; com foco aparece o X (limpa e recolhe) e, com texto, o enviar
// (Ctrl/⌘+Enter, com a dica na linha de baixo enquanto ela está livre). O destaque é uma camada
// atrás do textarea, com o mesmo texto.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { displayHost } from "@/utils/safeUrl";
import { ANNOTATION_LIMITS, extractLinks, foldText, splitAnnotationText, type Participant } from "./annotations";
import styles from "./AnnotationPanel.module.css";

type Props = {
	value: string;
	onChange: (value: string) => void;
	mentionNames: string[];
	// Texto já com "@Nome " inserido e a pessoa citada, numa única atualização.
	onMention: (participant: Participant, nextValue: string) => void;
	participants: Participant[];
	mentionsEnabled: boolean;
	placeholder: string;
	ariaLabel: string;
	onSubmit: () => void;
	onCancel: () => void;
	submitting: boolean;
	autoFocus?: boolean;
	t: (key: string) => string;
};

type MentionQuery = { start: number; query: string };

const MAX_HEIGHT = 220;

// "@consulta" imediatamente antes do cursor, no início do texto ou depois de espaço/quebra.
const findQuery = (text: string, caret: number): MentionQuery | null => {
	const before = text.slice(0, caret);
	const at = before.lastIndexOf("@");
	if (at < 0) return null;
	if (at > 0 && !/\s/.test(before[at - 1])) return null;
	const query = before.slice(at + 1);
	if (query.length > 40 || /[\n@]/.test(query)) return null;
	return { start: at, query };
};

export default function AnnotationInput({
	value,
	onChange,
	mentionNames,
	onMention,
	participants,
	mentionsEnabled,
	placeholder,
	ariaLabel,
	onSubmit,
	onCancel,
	submitting,
	autoFocus,
	t,
}: Props) {
	const listId = useId();
	const hintId = useId();
	const boxRef = useRef<HTMLDivElement | null>(null);
	const footerRef = useRef<HTMLDivElement | null>(null);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const backdropRef = useRef<HTMLDivElement | null>(null);
	const [mention, setMention] = useState<MentionQuery | null>(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [focused, setFocused] = useState(false);
	// Tecla da dica de envio: ⌘ nos sistemas da Apple (definida no cliente, depois da montagem).
	const [submitKey, setSubmitKey] = useState("Ctrl");
	const expanded = focused || value.length > 0;
	const hasText = value.trim().length > 0;

	useEffect(() => {
		if (/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)) setSubmitKey("⌘");
	}, []);

	// Ao focar, o rodapé aparece: rola o painel o bastante para mostrá-lo e, no cartão de nova
	// anotação, também o aviso abaixo dele ([data-annotation-reveal]).
	useEffect(() => {
		if (!focused) return;
		const frame = window.requestAnimationFrame(() => {
			const card = boxRef.current?.closest("li");
			const target = card?.querySelector<HTMLElement>("[data-annotation-reveal]") ?? footerRef.current;
			const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			target?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
		});
		return () => window.cancelAnimationFrame(frame);
	}, [focused]);

	const matches = useMemo(() => {
		if (!mention || !mentionsEnabled) return [];
		const query = foldText(mention.query.trim());
		return participants.filter((participant) => !query || foldText(participant.name).includes(query)).slice(0, 8);
	}, [mention, mentionsEnabled, participants]);
	const listOpen = matches.length > 0;

	const segments = useMemo(() => splitAnnotationText(value, mentionNames), [value, mentionNames]);
	const links = useMemo(() => extractLinks(value), [value]);
	const length = value.replace(/\r\n?/g, "\n").trim().length;
	const nearLimit = length > ANNOTATION_LIMITS.text * 0.9;
	const tooLong = length > ANNOTATION_LIMITS.text;
	// A dica ocupa a linha só enquanto não há links, avisos ou contador a mostrar.
	const infoEmpty = links.safe.length === 0 && links.unsafe.length === 0 && !nearLimit;

	// Cresce com o texto até MAX_HEIGHT; depois rola (a camada de destaque acompanha).
	useLayoutEffect(() => {
		const textarea = textareaRef.current;
		if (!textarea) return;
		textarea.style.height = "auto";
		textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_HEIGHT)}px`;
		textarea.style.overflowY = textarea.scrollHeight > MAX_HEIGHT ? "auto" : "hidden";
		if (backdropRef.current) backdropRef.current.scrollTop = textarea.scrollTop;
	}, [value, expanded]);

	const refreshQuery = (text: string, caret: number | null) => {
		if (!mentionsEnabled || caret === null) {
			setMention(null);
			return;
		}
		setMention(findQuery(text, caret));
		setActiveIndex(0);
	};

	const insert = (participant: Participant) => {
		if (!mention) return;
		const caret = textareaRef.current?.selectionStart ?? value.length;
		const inserted = `@${participant.name} `;
		const next = value.slice(0, mention.start) + inserted + value.slice(caret);
		onMention(participant, next);
		setMention(null);
		const position = mention.start + inserted.length;
		window.setTimeout(() => {
			textareaRef.current?.focus();
			textareaRef.current?.setSelectionRange(position, position);
		}, 0);
	};

	const canSubmit = !submitting && !tooLong && hasText;

	// X: limpa o texto, tira o foco e recolhe o campo.
	const cancel = () => {
		onCancel();
		setMention(null);
		textareaRef.current?.blur();
		setFocused(false);
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if (listOpen) {
			if (event.key === "ArrowDown") {
				event.preventDefault();
				setActiveIndex((index) => (index + 1) % matches.length);
				return;
			}
			if (event.key === "ArrowUp") {
				event.preventDefault();
				setActiveIndex((index) => (index - 1 + matches.length) % matches.length);
				return;
			}
			if (event.key === "Enter" || event.key === "Tab") {
				event.preventDefault();
				insert(matches[Math.min(activeIndex, matches.length - 1)]);
				return;
			}
			if (event.key === "Escape") {
				// Fecha só a lista: o painel não deve tratar este Esc.
				event.preventDefault();
				event.stopPropagation();
				setMention(null);
				return;
			}
		}
		if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
			event.preventDefault();
			if (canSubmit) onSubmit();
		}
	};

	return (
		<div ref={boxRef} className={styles.inputBox}>
			<div className={styles.inputField}>
				<div ref={backdropRef} className={styles.inputBackdrop} aria-hidden="true">
					{segments.map((segment, index) =>
						segment.kind === "text" ? (
							<span key={index}>{segment.value}</span>
						) : (
							<mark
								key={index}
								className={
									segment.kind === "mention" ? styles.markMention : segment.href ? styles.markLink : styles.markLinkUnsafe
								}
							>
								{segment.value}
							</mark>
						)
					)}
					{/* Mantém a altura da última linha quando o texto termina em quebra. */}
					{"​"}
				</div>
				<textarea
					ref={textareaRef}
					className={styles.inputTextarea}
					value={value}
					rows={1}
					placeholder={placeholder}
					autoFocus={autoFocus}
					aria-label={ariaLabel}
					aria-describedby={hintId}
					role={mentionsEnabled ? "combobox" : undefined}
					aria-autocomplete={mentionsEnabled ? "list" : undefined}
					aria-expanded={mentionsEnabled ? listOpen : undefined}
					aria-controls={mentionsEnabled ? listId : undefined}
					aria-activedescendant={listOpen ? `${listId}-${Math.min(activeIndex, matches.length - 1)}` : undefined}
					onChange={(event) => {
						onChange(event.target.value);
						refreshQuery(event.target.value, event.target.selectionStart);
					}}
					onKeyDown={handleKeyDown}
					onClick={(event) => refreshQuery(event.currentTarget.value, event.currentTarget.selectionStart)}
					onScroll={(event) => {
						if (backdropRef.current) backdropRef.current.scrollTop = event.currentTarget.scrollTop;
					}}
					onFocus={() => setFocused(true)}
					onBlur={() => {
						setFocused(false);
						window.setTimeout(() => setMention(null), 150);
					}}
				/>
				{mentionsEnabled && (
					<ul id={listId} role="listbox" aria-label={t("responses.annotations.mention_list")} className={styles.mentionList} hidden={!listOpen}>
						{matches.map((participant, index) => (
							<li
								key={participant.user_id}
								id={`${listId}-${index}`}
								role="option"
								aria-selected={index === activeIndex}
								className={index === activeIndex ? styles.mentionActive : undefined}
								// mousedown (e não click): o textarea não perde o foco antes da inserção.
								onMouseDown={(event) => {
									event.preventDefault();
									insert(participant);
								}}
							>
								{participant.name}
							</li>
						))}
					</ul>
				)}
			</div>

			{expanded && (
				<div ref={footerRef} className={styles.inputFooter}>
					<div id={hintId} className={styles.inputInfo} aria-live="polite">
						{infoEmpty && (
							<span className={styles.submitHint}>{t("responses.annotations.submit_hint").replace("Ctrl", submitKey)}</span>
						)}
						{links.safe.map((href) => (
							<span key={href} className={styles.linkChip} title={href}>
								<i className="fas fa-link" aria-hidden="true"></i>
								{displayHost(href)}
							</span>
						))}
						{links.unsafe.length > 0 && <span className={styles.linkWarning}>{t("responses.annotations.http_warning")}</span>}
						{links.safe.length > ANNOTATION_LIMITS.links && (
							<span className={styles.linkWarning}>{t("annotation.too_many_links")}</span>
						)}
						{nearLimit && (
							<span className={`${styles.counter} ${tooLong ? styles.counterOver : ""}`}>
								{length} / {ANNOTATION_LIMITS.text}
							</span>
						)}
					</div>
					<div className={styles.inputActions}>
						<button
							type="button"
							className="br-button circle small aie-icon-btn"
							aria-label={t("responses.annotations.cancel_reply")}
							title={t("responses.annotations.cancel_reply")}
							onMouseDown={(event) => event.preventDefault()}
							onClick={cancel}
							disabled={submitting}
						>
							<i className="fas fa-times" aria-hidden="true"></i>
						</button>
						{/* Enviar só existe com texto (sem o ícone cinza desabilitado). */}
						{hasText && (
							<button
								type="button"
								className="br-button primary circle small aie-icon-btn"
								aria-label={t("responses.annotations.send")}
								title={t("responses.annotations.send")}
								onMouseDown={(event) => event.preventDefault()}
								onClick={onSubmit}
								disabled={!canSubmit}
							>
								<i className={`fas ${submitting ? "fa-spinner fa-spin" : "fa-paper-plane"}`} aria-hidden="true"></i>
							</button>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
