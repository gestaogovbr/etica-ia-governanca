/**
 * Identificadores usados no compartilhamento de projetos (project_shared_users.social_number):
 * CPF ou e-mail do convidado. Forma canonica: CPF como 000.000.000-00 (formato gravado
 * pelo login gov.br) e e-mail em minusculas.
 *
 * Contas de administrador gravam o CPF so com digitos (ver normalizeAdminSocialNumber),
 * o que garante que a conta admin e a conta gov.br de uma mesma pessoa nunca colidem na
 * coluna unica social_number.
 */

export const GOVBR_POSITION = 'gov.br';

export const onlyDigits = (value: unknown) =>
  String(value ?? '').replace(/\D/g, '');

export const formatCpf = (digits: string) =>
  digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');

const looksLikeCpf = (value: string) =>
  /^[\d.\-\s]+$/.test(value) && onlyDigits(value).length === 11;

/** Forma canonica de um identificador de compartilhamento (CPF formatado ou e-mail). */
export function normalizeShareIdentifier(value?: string | null): string {
  const trimmed = String(value ?? '')
    .trim()
    .toLowerCase();
  if (!trimmed) return '';
  return looksLikeCpf(trimmed) ? formatCpf(onlyDigits(trimmed)) : trimmed;
}

/**
 * Identificadores pelos quais um usuario pode aparecer em um compartilhamento: o CPF,
 * apenas quando ja esta na forma canonica 000.000.000-00 (contas gov.br), e o e-mail.
 * O CPF de administrador e gravado so com digitos e por isso nunca casa: o servidor
 * recebe compartilhamentos no seu acesso gov.br, nao na conta de administrador.
 */
export function userShareIdentifiers(user?: {
  social_number?: string | null;
  email?: string | null;
}): string[] {
  const values = new Set<string>();

  const rawCpf = String(user?.social_number ?? '')
    .trim()
    .toLowerCase();
  if (rawCpf && rawCpf === normalizeShareIdentifier(rawCpf)) {
    values.add(rawCpf);
  }

  const email = String(user?.email ?? '')
    .trim()
    .toLowerCase();
  if (email) values.add(email);

  return Array.from(values);
}

/** CPF de administrador: so digitos quando for um CPF; outros valores sao mantidos. */
export function normalizeAdminSocialNumber(value: string): string {
  const trimmed = String(value ?? '').trim();
  return looksLikeCpf(trimmed) ? onlyDigits(trimmed) : trimmed;
}
