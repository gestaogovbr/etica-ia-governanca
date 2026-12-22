// Regra única para todo link vindo de dados (material de apoio, anotações).
// Espelha normalizeHttpsUrl (aie-backend, src/shared/utils/safe-url.ts): só https,
// sem usuário/senha na URL e com hostname de domínio (com ponto). Texto sem esquema
// com cara de domínio ("www.gov.br/x") recebe "https://". Devolve o href normalizado
// (domínio internacional em punycode) ou null.

export const SAFE_URL_MAX_LENGTH = 2048;

// Controle C0/C1, BOM e caracteres invisíveis ou de direção de texto, usados para
// disfarçar links (ex.: "java\tscript:", RLO).
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const LOOKS_LIKE_DOMAIN = /^[^\s/?#@:\\]+\.[^\s/?#@:\\]+(?::\d+)?(?:[/?#]|$)/;

export const toSafeHttpsUrl = (raw: unknown): string | null => {
	if (typeof raw !== "string") return null;
	const cleaned = raw.replace(UNSAFE_CHARS, "").trim();
	if (!cleaned || cleaned.length > SAFE_URL_MAX_LENGTH) return null;

	let candidate = cleaned;
	if (!HAS_SCHEME.test(candidate)) {
		if (candidate.startsWith("/") || !LOOKS_LIKE_DOMAIN.test(candidate)) return null;
		candidate = `https://${candidate}`;
	}

	let url: URL;
	try {
		url = new URL(candidate);
	} catch {
		return null;
	}
	if (url.protocol !== "https:") return null;
	if (url.username || url.password) return null;
	const host = url.hostname;
	if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) return null;

	return url.href.length > SAFE_URL_MAX_LENGTH ? null : url.href;
};

// Domínio exibido ao lado do link, para a pessoa ver para onde ele leva.
export const displayHost = (url: string): string => {
	try {
		return new URL(url).hostname;
	} catch {
		return "";
	}
};
