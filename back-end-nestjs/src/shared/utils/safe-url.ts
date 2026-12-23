/**
 * Regra unica para todo link gravado pelo sistema (material de apoio de secoes e
 * alternativas, links de anotacoes). Espelhada em src/utils/safeUrl.ts do front.
 *
 * Aceita so https, sem usuario/senha na URL e com hostname de dominio (com ponto).
 * Texto sem esquema com cara de dominio ("www.gov.br/x") recebe "https://".
 * Devolve o href normalizado (dominio internacional em punycode) ou null.
 */

export const SAFE_URL_MAX_LENGTH = 2048;

// Controle C0/C1, BOM e caracteres invisiveis ou de direcao de texto, usados para
// disfarcar links (ex.: "java\tscript:", RLO).
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const LOOKS_LIKE_DOMAIN = /^[^\s/?#@:\\]+\.[^\s/?#@:\\]+(?::\d+)?(?:[/?#]|$)/;

export function normalizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(UNSAFE_CHARS, '').trim();
  if (!cleaned || cleaned.length > SAFE_URL_MAX_LENGTH) return null;

  let candidate = cleaned;
  if (!HAS_SCHEME.test(candidate)) {
    if (candidate.startsWith('/') || !LOOKS_LIKE_DOMAIN.test(candidate)) return null;
    candidate = `https://${candidate}`;
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  const host = url.hostname;
  if (!host.includes('.') || host.startsWith('.') || host.endsWith('.')) return null;

  return url.href.length > SAFE_URL_MAX_LENGTH ? null : url.href;
}

/** true quando o valor esta ausente (null, undefined ou texto vazio). */
export const isBlankUrl = (value: unknown) =>
  value === null || value === undefined || String(value).trim() === '';
