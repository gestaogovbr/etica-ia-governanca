// Anotações por questão (threads de um nível, imutáveis): tipos, limites, chamadas à API
// (/responses/:id/annotations e /projects/:id/participants) e agrupamento em threads.
// Os mesmos limites são conferidos no backend (response-annotation.service.ts).
import { fetchApi } from "@/service/api";
import { toSafeHttpsUrl } from "@/utils/safeUrl";

export const ANNOTATION_LIMITS = { text: 4000, links: 10, label: 200, url: 2048, mentions: 20 } as const;

export type AnnotationLink = { label: string | null; url: string };
export type Participant = { user_id: number; name: string };

export type AnnotationItem = {
	id: number;
	parent_id: number | null;
	question_id: number;
	question_code: string | null;
	question_version: number;
	question_text: string | null;
	session_name: string | null;
	answer_texts: string[];
	text: string;
	links: AnnotationLink[];
	mentions: Participant[];
	author: { id: number | null; name: string | null };
	date_created: string;
	resolved: { date: string; by: { id: number | null; name: string | null } } | null;
};

export type AnnotationThread = { root: AnnotationItem; replies: AnnotationItem[] };

export type AnnotationPerms = { can_add: boolean; can_resolve: boolean };

// Texto em edição (não registrado): fica em memória por questão/thread enquanto a página está aberta.
// Os links vêm do próprio texto (extractLinks), sem campo à parte.
export type AnnotationDraft = {
	text: string;
	mentions: Participant[];
};

export const emptyDraft = (): AnnotationDraft => ({ text: "", mentions: [] });

export const draftHasContent = (draft?: AnnotationDraft | null) => !!draft && draft.text.trim().length > 0;

// Chaves dos rascunhos: nova anotação da questão e resposta a cada thread.
export const newDraftKey = (questionId: number) => `q:${questionId}:new`;
export const replyDraftKey = (questionId: number, rootId: number) => `q:${questionId}:r:${rootId}`;
export const draftKeyPrefix = (questionId: number) => `q:${questionId}:`;

/** Threads de uma questão (ou de todas), em ordem cronológica, separados em abertos e resolvidos. */
export const groupThreads = (items: AnnotationItem[], questionId?: number) => {
	const scoped = typeof questionId === "number" ? items.filter((item) => item.question_id === questionId) : items;
	const byRoot = new Map<number, AnnotationThread>();
	const byTime = (a: AnnotationItem, b: AnnotationItem) =>
		new Date(a.date_created).getTime() - new Date(b.date_created).getTime() || a.id - b.id;
	scoped
		.filter((item) => !item.parent_id)
		.sort(byTime)
		.forEach((root) => byRoot.set(root.id, { root, replies: [] }));
	scoped
		.filter((item) => item.parent_id)
		.sort(byTime)
		.forEach((reply) => byRoot.get(reply.parent_id as number)?.replies.push(reply));
	const threads = Array.from(byRoot.values());
	return {
		open: threads.filter((thread) => !thread.root.resolved),
		resolved: threads.filter((thread) => !!thread.root.resolved),
	};
};

// Chave de erro do backend ("annotation.invalid_url"), inclusive quando vem prefixada pelo
// caminho do campo ("links.0.annotation.invalid_url") ou numa lista de mensagens.
export const errorKeyFrom = (data: unknown): string | null => {
	const raw = (data as { message?: unknown } | null)?.message;
	const message = Array.isArray(raw) ? raw[0] : raw;
	if (typeof message !== "string") return null;
	const match = message.match(/(annotation|project|response|question|common)\.[a-z_]+$/);
	return match ? match[0] : message;
};

type ApiResult<T> = { ok: true; data: T } | { ok: false; errorKey: string | null; status: number };

const call = async <T>(endpoint: string, method: "GET" | "POST", body?: unknown): Promise<ApiResult<T>> => {
	try {
		const res = await fetchApi(endpoint, method, body);
		const data = await res.json().catch(() => null);
		if (!res.ok) return { ok: false, errorKey: errorKeyFrom(data), status: res.status };
		return { ok: true, data: data as T };
	} catch (error) {
		console.error(error);
		return { ok: false, errorKey: null, status: 0 };
	}
};

export const fetchAnnotations = (responseId: number) =>
	call<AnnotationPerms & { items: AnnotationItem[] }>(`responses/${responseId}/annotations`, "GET");

export const fetchParticipants = (projectId: number) => call<Participant[]>(`projects/${projectId}/participants`, "GET");

export const postAnnotation = (
	responseId: number,
	body: {
		question_id: number;
		question_version: number;
		parent_id?: number | null;
		text: string;
		links: AnnotationLink[];
		mentions: number[];
	}
) => call<AnnotationItem>(`responses/${responseId}/annotations`, "POST", body);

export const resolveAnnotation = (responseId: number, id: number) =>
	call<AnnotationItem>(`responses/${responseId}/annotations/${id}/resolve`, "POST");

// URLs digitadas no texto: https://…, http://… e www.… (sem a pontuação que fecha a frase).
const URL_CANDIDATE = /(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;

const trimUrlCandidate = (raw: string) => {
	let url = raw.replace(/[.,;:!?]+$/, "");
	const count = (value: string, char: string) => value.split(char).length - 1;
	while (url.endsWith(")") && count(url, "(") < count(url, ")")) url = url.slice(0, -1).replace(/[.,;:!?]+$/, "");
	return url;
};

export type UrlCandidate = { start: number; end: number; raw: string; href: string | null };

/** URLs candidatas no texto, com o href seguro (https) ou null quando não pode virar link. */
export const findUrlCandidates = (text: string): UrlCandidate[] => {
	const found: UrlCandidate[] = [];
	const pattern = new RegExp(URL_CANDIDATE.source, "gi");
	let match: RegExpExecArray | null = pattern.exec(text);
	while (match) {
		const raw = trimUrlCandidate(match[0]);
		if (raw) found.push({ start: match.index, end: match.index + raw.length, raw, href: toSafeHttpsUrl(raw) });
		match = pattern.exec(text);
	}
	return found;
};

/** Links do texto: `safe` (href https normalizado, sem repetição) e `unsafe` (ex.: http://). */
export const extractLinks = (text: string) => {
	const safe: string[] = [];
	const unsafe: string[] = [];
	findUrlCandidates(text).forEach((candidate) => {
		if (candidate.href) {
			if (!safe.includes(candidate.href)) safe.push(candidate.href);
		} else if (!unsafe.includes(candidate.raw)) {
			unsafe.push(candidate.raw);
		}
	});
	return { safe, unsafe };
};

export type TextSegment = { kind: "text" | "mention" | "link"; value: string; href?: string | null };

/** Texto em trechos: citações "@Nome" conhecidas e URLs (href null = não vira link). */
export const splitAnnotationText = (text: string, mentionNames: string[]): TextSegment[] => {
	const marks: Array<{ start: number; end: number; kind: "mention" | "link"; href?: string | null }> = [];
	mentionNames
		.filter(Boolean)
		.slice()
		.sort((a, b) => b.length - a.length)
		.forEach((name) => {
			const token = `@${name}`;
			let index = text.indexOf(token);
			while (index !== -1) {
				marks.push({ start: index, end: index + token.length, kind: "mention" });
				index = text.indexOf(token, index + token.length);
			}
		});
	findUrlCandidates(text).forEach((candidate) =>
		marks.push({ start: candidate.start, end: candidate.end, kind: "link", href: candidate.href })
	);
	marks.sort((a, b) => a.start - b.start || b.end - a.end);
	const segments: TextSegment[] = [];
	let position = 0;
	marks.forEach((mark) => {
		if (mark.start < position) return;
		if (mark.start > position) segments.push({ kind: "text", value: text.slice(position, mark.start) });
		segments.push({ kind: mark.kind, value: text.slice(mark.start, mark.end), href: mark.href });
		position = mark.end;
	});
	if (position < text.length) segments.push({ kind: "text", value: text.slice(position) });
	return segments;
};

/**
 * Converte o rascunho no corpo do registro: os links são os URLs https seguros escritos no
 * próprio texto (normalizados, até 10); citações só as que continuam como "@Nome" no texto.
 */
export const draftToPayload = (
	draft: AnnotationDraft
): { ok: true; text: string; links: AnnotationLink[]; mentions: Participant[] } | { ok: false; errorKey: string } => {
	const text = draft.text.replace(/\r\n?/g, "\n").trim();
	if (!text) return { ok: false, errorKey: "annotation.empty" };
	if (text.length > ANNOTATION_LIMITS.text) return { ok: false, errorKey: "annotation.text_too_long" };
	const { safe } = extractLinks(text);
	if (safe.length > ANNOTATION_LIMITS.links) return { ok: false, errorKey: "annotation.too_many_links" };
	const links: AnnotationLink[] = safe.map((url) => ({ label: null, url }));
	const mentions = draft.mentions.filter(
		(mention, index, list) =>
			text.includes(`@${mention.name}`) && list.findIndex((item) => item.user_id === mention.user_id) === index
	);
	return { ok: true, text, links, mentions: mentions.slice(0, ANNOTATION_LIMITS.mentions) };
};

const pad = (value: number) => String(value).padStart(2, "0");

/** "27/09/2026 14:32" (dia/mês/ano, como no relatório). */
export const formatAnnotationDate = (iso: string) => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Normaliza nomes para a busca do "@": sem acento e sem caixa. */
export const foldText = (value: string) =>
	value
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase();
