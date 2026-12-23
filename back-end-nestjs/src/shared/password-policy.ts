// Politica de senha (deve casar com o frontend, src/service/password.ts): minimo 8 caracteres,
// com ao menos uma letra maiuscula, uma minuscula, um numero e um caractere especial.
export const PASSWORD_POLICY_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
