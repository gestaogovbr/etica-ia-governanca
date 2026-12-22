"use client";

// Painel de anotações de uma questão (ou de um grupo de questões, em "Informações gerais" do
// relatório). Mesma interface em três formatos:
// - drawer: gaveta lateral modal (>= 992px), no questionário e no relatório;
// - sheet: gaveta inferior modal (< 992px);
// - docked: não modal, dentro da tela cheia; só "Recolher" fecha.
// Cabeçalho fixo (questão e "Sua resposta"); abaixo, cada thread num cartão cinza com as respostas
// e o campo "Responder…", e por último o cartão da nova anotação. Threads de um nível, imutáveis;
// [✓] só na raiz e resolve o thread inteiro.
import {
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
	type KeyboardEvent,
	type PointerEvent as ReactPointerEvent,
	type ReactNode,
} from "react";
import SafeLink from "@/components/common/SafeLink";
import { displayHost, toSafeHttpsUrl } from "@/utils/safeUrl";
import AnnotationInput from "./AnnotationInput";
import {
	draftHasContent,
	draftKeyPrefix,
	emptyDraft,
	extractLinks,
	formatAnnotationDate,
	newDraftKey,
	replyDraftKey,
	splitAnnotationText,
	type AnnotationDraft,
	type AnnotationItem,
	type AnnotationThread,
	type Participant,
} from "./annotations";
import styles from "./AnnotationPanel.module.css";

export type AnnotationPanelVariant = "drawer" | "sheet" | "docked";

// No toque, fechar a gaveta arrastando não gera eventos de mouse: o :hover continua "grudado" em
// quem abriu o painel, que parecia selecionado. Até o próximo toque em qualquer lugar, o hover dele
// fica neutro (regras [data-suppress-hover] em style.css e ResultReport.module.css).
const suppressStickyHover = (element: HTMLElement | null) => {
	if (!element || element === document.body) return;
	element.setAttribute("data-suppress-hover", "");
	document.addEventListener("pointerdown", () => element.removeAttribute("data-suppress-hover"), {
		once: true,
		capture: true,
	});
};

export type AnnotationPanelContext = {
	questionId: number;
	questionText: string;
	questionCode?: string | null;
	sessionName?: string | null;
	// "Sua resposta: ..." (painéis do relatório e do formulário).
	answerLine?: string | null;
};

type Props = {
	variant: AnnotationPanelVariant;
	title: string;
	context: AnnotationPanelContext | null;
	showCode: boolean;
	nav?: { index: number; total: number; onPrev: () => void; onNext: () => void } | null;
	threads: { open: AnnotationThread[]; resolved: AnnotationThread[] };
	loading: boolean;
	// Contagem de tópicos abertos já conhecida (anotações carregadas antes de abrir): sem tópicos,
	// a nova anotação aparece direto no topo, sem o cartão de carregamento.
	countsKnown?: boolean;
	loadError: string | null;
	canAdd: boolean;
	canResolve: boolean;
	anonymous: boolean;
	participants: Participant[];
	drafts: Record<string, AnnotationDraft>;
	onDraftChange: (key: string, draft: AnnotationDraft | null) => void;
	onRegister: (parentId: number | null, draftKey: string) => Promise<{ ok: boolean; errorKey?: string | null }>;
	onResolve: (rootId: number) => void;
	// drawer/sheet: X, Esc ou clique fora (o pai confirma o descarte de texto não registrado).
	onRequestClose: () => void;
	highlightId?: number | null;
	expandResolved?: boolean;
	t: (key: string) => string;
};

const FOCUSABLE =
	'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Texto com citações em destaque e URLs https como link (sempre texto, nunca HTML). Links
// registrados fora do texto (anotações antigas, com título) aparecem logo abaixo.
const AnnotationContent = ({ item }: { item: AnnotationItem }) => {
	const segments = splitAnnotationText(item.text ?? "", (item.mentions ?? []).map((mention) => mention.name));
	const inText = extractLinks(item.text ?? "").safe;
	const extra = (item.links ?? []).filter((link) => !inText.includes(link.url));
	return (
		<>
			{item.text ? (
				<p className={styles.text}>
					{segments.map((segment, index) =>
						segment.kind === "mention" ? (
							<strong key={index} className={styles.mention}>
								{segment.value}
							</strong>
						) : segment.kind === "link" && segment.href ? (
							<SafeLink key={index} url={segment.href} className={styles.inlineLink}>
								{segment.value}
							</SafeLink>
						) : (
							<span key={index}>{segment.value}</span>
						)
					)}
				</p>
			) : null}
			{extra.length > 0 && (
				<ul className={styles.links}>
					{extra.map((link) => (
						<li key={link.url}>
							<SafeLink url={link.url}>{link.label || link.url}</SafeLink>
							{toSafeHttpsUrl(link.url) && <span className={styles.host}> ({displayHost(link.url)})</span>}
						</li>
					))}
				</ul>
			)}
		</>
	);
};

type ComposerProps = {
	draftKey: string;
	parentId: number | null;
	draft: AnnotationDraft;
	onDraftChange: Props["onDraftChange"];
	onRegister: Props["onRegister"];
	participants: Participant[];
	mentionsEnabled: boolean;
	label: string;
	placeholder: string;
	t: Props["t"];
};

// Campo de registro (nova anotação ou resposta): envia pelo ícone ou Ctrl/⌘+Enter; X descarta.
const Composer = ({
	draftKey,
	parentId,
	draft,
	onDraftChange,
	onRegister,
	participants,
	mentionsEnabled,
	label,
	placeholder,
	t,
}: ComposerProps) => {
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const update = (patch: Partial<AnnotationDraft>) => {
		setError(null);
		onDraftChange(draftKey, { ...draft, ...patch });
	};

	const submit = async () => {
		if (saving || !draft.text.trim()) return;
		setSaving(true);
		setError(null);
		const result = await onRegister(parentId, draftKey);
		setSaving(false);
		if (!result.ok) setError(t(result.errorKey || "responses.annotations.save_error"));
	};

	return (
		<div className={styles.composer}>
			<AnnotationInput
				value={draft.text}
				onChange={(text) => update({ text })}
				mentionNames={draft.mentions.map((mention) => mention.name)}
				onMention={(participant, text) =>
					update({
						text,
						mentions: draft.mentions.some((item) => item.user_id === participant.user_id)
							? draft.mentions
							: [...draft.mentions, participant],
					})
				}
				participants={participants}
				mentionsEnabled={mentionsEnabled}
				placeholder={placeholder}
				ariaLabel={label}
				onSubmit={() => void submit()}
				onCancel={() => {
					setError(null);
					onDraftChange(draftKey, null);
				}}
				submitting={saving}
				t={t}
			/>
			{error && (
				<p className={styles.fieldError} role="alert">
					{error}
				</p>
			)}
		</div>
	);
};

const Meta = ({ item, anonymous, t, action }: { item: AnnotationItem; anonymous: boolean; t: Props["t"]; action?: ReactNode }) => (
	<div className={styles.meta}>
		<span className={styles.metaText}>
			<strong>
				{item.author?.name ||
					(anonymous ? t("responses.annotations.anonymous_author") : t("responses.annotations.unknown_author"))}
			</strong>
			<span className={styles.date}> — {formatAnnotationDate(item.date_created)}</span>
		</span>
		{action}
	</div>
);

export default function AnnotationPanel({
	variant,
	title,
	context,
	showCode,
	nav,
	threads,
	loading,
	countsKnown,
	loadError,
	canAdd,
	canResolve,
	anonymous,
	participants,
	drafts,
	onDraftChange,
	onRegister,
	onResolve,
	onRequestClose,
	highlightId,
	expandResolved,
	t,
}: Props) {
	const titleId = useId();
	const containerRef = useRef<HTMLDivElement | null>(null);
	const closeRef = useRef<HTMLButtonElement | null>(null);
	const [showResolved, setShowResolved] = useState(!!expandResolved);
	const isModal = variant !== "docked";
	const questionId = context?.questionId ?? null;

	useEffect(() => setShowResolved(!!expandResolved), [expandResolved, questionId]);

	// Modal: trava a rolagem da página, foca o painel e devolve o foco a quem abriu, também ao
	// fechar arrastando, como no X (sem isso, o foco ia para o body e o próximo toque em quem abriu
	// não reabria o painel).
	const triggerRef = useRef<HTMLElement | null>(null);
	useEffect(() => {
		if (!isModal) return;
		const trigger = document.activeElement as HTMLElement | null;
		triggerRef.current = trigger;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeRef.current?.focus({ preventScroll: true });
		return () => {
			document.body.style.overflow = previousOverflow;
			trigger?.focus?.({ preventScroll: true });
		};
	}, [isModal]);

	// Thread destacado (link de notificação): rola até ele.
	useEffect(() => {
		if (!highlightId || loading) return;
		const el = containerRef.current?.querySelector<HTMLElement>(`[data-annotation-id="${highlightId}"]`);
		el?.scrollIntoView({ block: "center" });
	}, [highlightId, loading, showResolved]);

	// Gaveta inferior (celular): arrastar pela barrinha ou pelo cabeçalho; o fundo clareia na mesma
	// proporção. Solta além do limiar (30% da altura, no máximo 160px) ou num gesto rápido para
	// baixo, a gaveta desce até sair da tela, com o fundo sumindo junto, e então fecha; antes do
	// limiar, volta à altura original. Com texto não registrado, volta e o pai pede confirmação.
	const SHEET_TRANSITION_MS = 200;
	const dragRef = useRef<{ startY: number; startTime: number; height: number } | null>(null);
	const [dragY, setDragY] = useState(0);
	const [dragging, setDragging] = useState(false);
	const [closing, setClosing] = useState(false);
	const [sheetHeight, setSheetHeight] = useState(400);
	const closeTimerRef = useRef<number | null>(null);
	const finishEarlyRef = useRef<(() => void) | null>(null);
	useEffect(
		() => () => {
			if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
			if (finishEarlyRef.current) document.removeEventListener("pointerdown", finishEarlyRef.current, true);
		},
		[]
	);
	const onDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (variant !== "sheet" || closing) return;
		if (event.pointerType === "mouse" && event.button !== 0) return;
		if ((event.target as HTMLElement).closest("button, a, input, textarea, select")) return;
		const height = containerRef.current?.offsetHeight || 400;
		dragRef.current = { startY: event.clientY, startTime: event.timeStamp, height };
		setSheetHeight(height);
		event.currentTarget.setPointerCapture(event.pointerId);
		setDragging(true);
	};
	const onDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (!dragRef.current) return;
		setDragY(Math.max(0, event.clientY - dragRef.current.startY));
	};
	const hasPendingText = () =>
		questionId !== null &&
		Object.entries(drafts).some(([key, draft]) => key.startsWith(draftKeyPrefix(questionId)) && draftHasContent(draft));
	const onDragEnd = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
		const start = dragRef.current;
		if (!start) return;
		dragRef.current = null;
		setDragging(false);
		const distance = Math.max(0, event.clientY - start.startY);
		const speed = distance / Math.max(1, event.timeStamp - start.startTime);
		const shouldClose = !cancelled && (distance > Math.min(160, start.height * 0.3) || (distance > 40 && speed > 0.6));
		if (!shouldClose || hasPendingText()) {
			setDragY(0);
			if (shouldClose) onRequestClose();
			return;
		}
		// Desce até sair da tela na mesma transição da volta e só então fecha. Durante a descida a
		// camada não recebe toques (pointer-events: none) e um toque em qualquer lugar conclui o
		// fechamento na hora, antes do click: o toque logo em seguida em "SUA RESPOSTA",
		// "Informações gerais" ou [Anotar] caía na camada ainda montada (invisível) e se perdia.
		setClosing(true);
		const finish = (byTouch: boolean) => {
			if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
			closeTimerRef.current = null;
			if (finishEarlyRef.current) document.removeEventListener("pointerdown", finishEarlyRef.current, true);
			finishEarlyRef.current = null;
			// Tocando agora, o hover já muda sozinho; sem toque, o de quem abriu fica "grudado".
			if (!byTouch) suppressStickyHover(triggerRef.current);
			onRequestClose();
		};
		finishEarlyRef.current = () => finish(true);
		document.addEventListener("pointerdown", finishEarlyRef.current, true);
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		closeTimerRef.current = window.setTimeout(() => finish(false), reduceMotion ? 0 : SHEET_TRANSITION_MS);
	};
	const sheetStyle = closing
		? { transform: "translateY(100%)" }
		: dragY > 0
			? { transform: `translateY(${dragY}px)` }
			: undefined;
	const scrimStyle = closing ? { opacity: 0 } : dragY > 0 ? { opacity: Math.max(0, 1 - dragY / sheetHeight) } : undefined;
	const dragHandlers =
		variant === "sheet"
			? {
				onPointerDown: onDragStart,
				onPointerMove: onDragMove,
				onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => onDragEnd(event),
				onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => onDragEnd(event, true),
			}
			: {};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!isModal) return;
		if (event.key === "Escape") {
			if (event.defaultPrevented) return;
			event.preventDefault();
			onRequestClose();
			return;
		}
		if (event.key !== "Tab" || !containerRef.current) return;
		const focusables = Array.from(containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
			(el) => el.offsetParent !== null || el === document.activeElement
		);
		if (!focusables.length) return;
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	};

	const mentionsEnabled = !anonymous && participants.length > 0;
	const draftFor = (key: string) => drafts[key] ?? emptyDraft();

	const containsHighlight = (thread: AnnotationThread) =>
		!!highlightId && (thread.root.id === highlightId || thread.replies.some((reply) => reply.id === highlightId));

	const renderThread = (thread: AnnotationThread, readonly: boolean) => {
		const rootId = thread.root.id;
		const replyKey = questionId !== null ? replyDraftKey(questionId, rootId) : `r:${rootId}`;
		return (
			<li
				key={rootId}
				className={`${styles.card} ${styles.cardEnter} ${readonly ? styles.cardResolved : ""} ${containsHighlight(thread) ? styles.highlight : ""}`}
				data-annotation-id={rootId}
			>
				{readonly && thread.root.resolved && (
					<p className={`${styles.resolvedHeader} aie-icon-text`}>
						<i className="fas fa-check" aria-hidden="true"></i>
						{t("responses.annotations.resolved_by")
							.replace(
								"{name}",
								thread.root.resolved.by?.name ||
									t(anonymous ? "responses.annotations.anonymous_author" : "responses.annotations.unknown_author")
							)
							.replace("{date}", formatAnnotationDate(thread.root.resolved.date))}
					</p>
				)}
				<div className={styles.entry}>
					<Meta
						item={thread.root}
						anonymous={anonymous}
						t={t}
						action={
							!readonly && canResolve ? (
								<button
									type="button"
									className="br-button secondary circle small aie-icon-btn"
									aria-label={t("responses.annotations.resolve_title")}
									title={t("responses.annotations.resolve_title")}
									onClick={() => onResolve(rootId)}
								>
									<i className="fas fa-check" aria-hidden="true"></i>
								</button>
							) : null
						}
					/>
					<AnnotationContent item={thread.root} />
				</div>
				{thread.replies.map((reply) => (
					<div
						key={reply.id}
						data-annotation-id={reply.id}
						className={`${styles.entry} ${styles.reply} ${reply.id === highlightId ? styles.highlight : ""}`}
					>
						<Meta item={reply} anonymous={anonymous} t={t} />
						<AnnotationContent item={reply} />
					</div>
				))}
				{!readonly && canAdd && (
					<div className={styles.replyComposer}>
						<Composer
							draftKey={replyKey}
							parentId={rootId}
							draft={draftFor(replyKey)}
							onDraftChange={onDraftChange}
							onRegister={onRegister}
							participants={participants}
							mentionsEnabled={mentionsEnabled}
							label={t("responses.annotations.reply")}
							placeholder={t("responses.annotations.reply_placeholder")}
							t={t}
						/>
					</div>
				)}
			</li>
		);
	};

	const newKey = questionId !== null ? newDraftKey(questionId) : "new";
	const body = (
		<>
			<div className={`${styles.header} ${variant === "sheet" ? styles.dragZone : ""}`} {...dragHandlers}>
				<div className={styles.headerTop}>
					<h2 id={titleId} className={styles.title}>
						{title}
					</h2>
					{isModal ? (
						<button
							ref={closeRef}
							type="button"
							className="br-button circle small aie-icon-btn"
							aria-label={t("responses.annotations.close")}
							title={t("responses.annotations.close")}
							onClick={onRequestClose}
						>
							<i className="fas fa-times" aria-hidden="true"></i>
						</button>
					) : (
						<button type="button" className="br-button secondary small aie-icon-text" onClick={onRequestClose}>
							{t("responses.annotations.collapse")}
						</button>
					)}
				</div>
				{nav && nav.total > 0 && (
					<div className={styles.nav}>
						<button type="button" className="br-button secondary small aie-icon-text" onClick={nav.onPrev} disabled={nav.index <= 0}>
							{t("responses.annotations.nav_prev")}
						</button>
						<span aria-live="polite">
							{t("responses.annotations.nav_position").replace("{i}", String(nav.index + 1)).replace("{n}", String(nav.total))}
						</span>
						<button
							type="button"
							className="br-button secondary small aie-icon-text"
							onClick={nav.onNext}
							disabled={nav.index >= nav.total - 1}
						>
							{t("responses.annotations.nav_next")}
						</button>
					</div>
				)}
				{/* Na tela cheia a questão já está ao lado: o espaço de anotações não a repete. */}
				{context && variant !== "docked" && (
					<div className={styles.context}>
						{context.sessionName && <p className={styles.session}>{context.sessionName}</p>}
						<p className={styles.question}>
							{showCode && context.questionCode ? <span className={styles.code}>[{context.questionCode}] </span> : null}
							{context.questionText}
						</p>
						{context.answerLine && <p className={styles.answerLine}>{context.answerLine}</p>}
					</div>
				)}
			</div>

			<div className={styles.body}>
				{anonymous && <p className={styles.info}>{t("responses.annotations.anonymous_notice")}</p>}
				{!anonymous && !canAdd && !loading && <p className={styles.info}>{t("responses.annotations.readonly_notice")}</p>}
				{/* Carregando: só para leitores de tela; na tela, o cartão de carregamento na lista. */}
				<p className="sr-only" aria-live="polite">
					{loading ? t("responses.annotations.loading") : ""}
				</p>
				{loadError && (
					<p className={styles.fieldError} role="alert">
						{loadError}
					</p>
				)}
				{!loading && !threads.open.length && !canAdd && <p className={styles.muted}>{t("responses.annotations.empty")}</p>}
				<ul className={styles.threads}>
					{/* Contagem ainda desconhecida: um cartão com a forma de um tópico, no lugar onde o
					    primeiro vai aparecer. Conhecida, os tópicos (ou a nova anotação, se não houver
					    nenhum) aparecem direto, sem nada acima deles. */}
					{loading && !threads.open.length && !countsKnown && (
						<li className={`${styles.card} ${styles.skeleton}`} aria-hidden="true">
							<span className={styles.skeletonLine} style={{ width: "45%" }} />
							<span className={styles.skeletonLine} style={{ width: "90%" }} />
							<span className={styles.skeletonLine} style={{ width: "65%" }} />
							<span className={styles.skeletonBox} />
						</li>
					)}
					{threads.open.map((thread) => renderThread(thread, false))}
					{/* Nova anotação: no fim da lista, no mesmo nível dos threads. */}
					{canAdd && context && (
						<li className={`${styles.card} ${styles.newCard}`}>
							<p className={styles.newTitle}>{t("responses.annotations.new")}</p>
							<Composer
								draftKey={newKey}
								parentId={null}
								draft={draftFor(newKey)}
								onDraftChange={onDraftChange}
								onRegister={onRegister}
								participants={participants}
								mentionsEnabled={mentionsEnabled}
								label={t("responses.annotations.new")}
								placeholder={t(mentionsEnabled ? "responses.annotations.placeholder_mentions" : "responses.annotations.placeholder")}
								t={t}
							/>
							{/* Ao focar a caixa, o painel rola até este aviso ficar visível. */}
							<p className={styles.notice} data-annotation-reveal>
								{t("responses.annotations.immutable_notice")}
							</p>
						</li>
					)}
				</ul>
				{threads.resolved.length > 0 && (
					<div className={styles.resolved}>
						<button
							type="button"
							className={`${styles.resolvedToggle} aie-icon-text`}
							aria-expanded={showResolved}
							onClick={() => setShowResolved((value) => !value)}
						>
							<i className={`fas fa-chevron-${showResolved ? "down" : "right"}`} aria-hidden="true"></i>
							{t("responses.annotations.resolved_toggle").replace("{n}", String(threads.resolved.length))}
						</button>
						{showResolved && (
							<ul className={styles.threads}>{threads.resolved.map((thread) => renderThread(thread, true))}</ul>
						)}
					</div>
				)}
			</div>
		</>
	);

	const hasContent = useMemo(() => !!context, [context]);

	if (!isModal) {
		return (
			<section ref={containerRef} className={`${styles.panel} ${styles.docked}`} aria-labelledby={titleId}>
				{hasContent ? body : null}
			</section>
		);
	}

	return (
		<div className={styles.overlay} style={closing ? { pointerEvents: "none" } : undefined}>
			<div
				className={`${styles.scrim} ${dragging ? styles.scrimDragging : ""}`}
				aria-hidden="true"
				onClick={closing ? undefined : onRequestClose}
				style={scrimStyle}
			/>
			<div
				ref={containerRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				className={`${styles.panel} ${variant === "sheet" ? styles.sheet : styles.drawer} ${dragging ? styles.sheetDragging : ""}`}
				style={sheetStyle}
				onKeyDown={handleKeyDown}
			>
				{variant === "sheet" && (
					<div className={`${styles.handleZone} ${styles.dragZone}`} aria-hidden="true" {...dragHandlers}>
						<div className={styles.handle} />
					</div>
				)}
				{body}
			</div>
		</div>
	);
}
