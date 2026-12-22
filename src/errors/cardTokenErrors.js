// ARQUIVO: src/errors/cardTokenErrors.js
// ==========================================================
// Traduz os erros do SDK do Mercado Pago ao gerar o token do cartão
// (mp.createCardToken) para mensagens em português, ligadas ao campo
// que o cliente precisa corrigir. O SDK devolve formatos variados:
// um array de { code, message }, um Error com `cause` ou só uma
// string em inglês ("invalid expiration year"). Tratamos todos.
// Referência dos códigos: documentação do Card Token do Mercado Pago.
// ==========================================================

// field: cardNumber | cardholderName | expiry | cvv | document
const BY_CODE = {
  205: { field: 'cardNumber', message: 'Digite o número do cartão.' },
  E301: { field: 'cardNumber', message: 'Confira o número do cartão.' },
  208: { field: 'expiry', message: 'Confira o mês de validade.' },
  325: { field: 'expiry', message: 'Confira o mês de validade.' },
  209: { field: 'expiry', message: 'Confira o ano de validade.' },
  326: { field: 'expiry', message: 'Confira o ano de validade.' },
  212: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  213: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  214: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  322: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  323: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  324: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  220: { field: 'document', message: 'Confira o CPF ou CNPJ.' },
  221: { field: 'cardholderName', message: 'Digite o nome como está impresso no cartão.' },
  316: { field: 'cardholderName', message: 'Digite o nome como está impresso no cartão.' },
  224: { field: 'cvv', message: 'Digite o código de segurança (CVV).' },
  E302: { field: 'cvv', message: 'Confira o código de segurança (CVV).' },
  E203: { field: 'cvv', message: 'Confira o código de segurança (CVV).' },
};

// Quando só vem texto (em inglês), procuramos palavras-chave.
const BY_TEXT = [
  { test: /expiration[_ ]?year|year/i, field: 'expiry', message: 'Confira o ano de validade.' },
  { test: /expiration[_ ]?month|month/i, field: 'expiry', message: 'Confira o mês de validade.' },
  { test: /expir/i, field: 'expiry', message: 'Confira a validade do cartão.' },
  { test: /security[_ ]?code|cvv|cvc/i, field: 'cvv', message: 'Confira o código de segurança (CVV).' },
  { test: /card[_ ]?number|bin|luhn/i, field: 'cardNumber', message: 'Confira o número do cartão.' },
  { test: /cardholder|holder|name/i, field: 'cardholderName', message: 'Digite o nome como está impresso no cartão.' },
  { test: /identification|document|doc[_ ]?number|cpf|cnpj/i, field: 'document', message: 'Confira o CPF ou CNPJ.' },
];

const FALLBACK = 'Não conseguimos validar o cartão. Confira os dados e tente de novo.';

function collectCauses(err) {
  if (!err) return [];
  if (Array.isArray(err)) return err;
  if (Array.isArray(err.cause)) return err.cause;
  if (err.cause && typeof err.cause === 'object') return [err.cause];
  return [err];
}

/**
 * @returns {{ fieldErrors: Record<string, string>, message: string|null }}
 *   fieldErrors: mensagens por campo; message: aviso geral quando nenhum campo se aplica.
 */
export function translateCardTokenError(err) {
  const fieldErrors = {};
  let general = null;

  collectCauses(err).forEach((cause) => {
    const code = String(cause?.code ?? cause?.error ?? '').trim();
    const text = String(cause?.message ?? cause?.description ?? (typeof cause === 'string' ? cause : '') ?? '');
    const hit = BY_CODE[code] || BY_TEXT.find((rule) => rule.test.test(`${code} ${text}`));
    if (hit && !fieldErrors[hit.field]) fieldErrors[hit.field] = hit.message;
    else if (!hit) general = FALLBACK;
  });

  if (Object.keys(fieldErrors).length === 0 && !general) general = FALLBACK;
  return { fieldErrors, message: Object.keys(fieldErrors).length ? null : general };
}
