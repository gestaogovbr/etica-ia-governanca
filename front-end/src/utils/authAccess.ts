"use client";

// Guarda client-side apenas para experiencia de uso (evitar telas que o usuario nao pode
// usar). O token e decodificado sem verificar assinatura; o controle de acesso real e
// feito pelos guards do backend em cada endpoint (JwtAuthGuard/AdminGuard e escopo por
// dono/compartilhamento nos servicos).

export type AuthPayload = {
	id?: number | string;
	email?: string;
	name?: string;
	social_number?: string;
	admin?: boolean;
	exp?: number;
	menu?: Array<{ path?: string }>;
};

const GOVBR_ALLOWED_PATHS = new Set(["/", "/projects", "/responses"]);

const normalizePath = (pathname?: string | null) => {
	if (!pathname) return "/";
	const normalized = pathname.split("?")[0].replace(/\/+$/, "");
	return normalized || "/";
};

const decodeBase64Url = (value: string) => {
	const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = normalized.padEnd(
		normalized.length + (4 - (normalized.length % 4)) % 4,
		"="
	);
	return atob(padded);
};

export const getAuthPayload = (): AuthPayload | null => {
	if (typeof window === "undefined") return null;
	const token = localStorage.getItem("token");
	if (!token) return null;

	try {
		const payloadB64 = token.split(".")[1];
		if (!payloadB64) return null;
		return JSON.parse(decodeBase64Url(payloadB64)) as AuthPayload;
	} catch {
		return null;
	}
};

export const isPublicPath = (pathname?: string | null) => {
	const path = normalizePath(pathname);
	return (
		path === "/auth/signin" ||
		path === "/auth/callback" ||
		path === "/anon-responses" ||
		path.startsWith("/legal")
	);
};

export const isAdminUser = (payload?: AuthPayload | null) =>
	payload?.admin === true;

export const canAccessPath = (
	pathname: string | null | undefined,
	payload?: AuthPayload | null
) => {
	const path = normalizePath(pathname);

	if (isPublicPath(path)) return true;
	if (!payload) return false;
	if (isAdminUser(payload)) return true;

	return GOVBR_ALLOWED_PATHS.has(path);
};
