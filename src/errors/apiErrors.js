// ARQUIVO: src/errors/apiErrors.js
// ==========================================================
// Erro da API do integrador ou da rede -> frase amigável. A mensagem
// técnica original continua no objeto do erro (onError), mas nunca vai
// para a tela.
// ==========================================================

const BY_CODE = {
  RATE_LIMITED: 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',
  MP_REQUEST_FAILED: 'Não conseguimos falar com o Mercado Pago agora. Tente de novo em instantes.',
  VALIDATION_ERROR: 'Alguns dados não estão certos. Confira as informações e tente de novo.',
  INVALID_JSON_RESPONSE: 'O servidor demorou para responder. Tente de novo em instantes.',
  PAYMENT_ALREADY_PROCESSED: 'Este pagamento já foi processado.',
};

/**
 * @param {Error & { statusCode?: number, code?: string, isNetworkError?: boolean }} err
 * @returns {string}
 */
export function friendlyApiError(err) {
  if (!err) return 'Algo deu errado. Tente de novo.';
  if (err.isNetworkError) return 'Sem conexão com o servidor. Confira sua internet e tente de novo.';
  if (err.code && BY_CODE[err.code]) return BY_CODE[err.code];
  if (err.statusCode === 429) return BY_CODE.RATE_LIMITED;
  if (err.statusCode >= 500) return 'Não foi possível concluir o pagamento agora. Tente de novo em instantes.';
  if (err.statusCode === 400 || err.statusCode === 422) return BY_CODE.VALIDATION_ERROR;
  return 'Não foi possível concluir o pagamento. Tente de novo.';
}

const FIELD_FROM_API = {
  payerEmail: 'email',
  payerDocument: 'document',
  payerFirstName: 'firstName',
  payerLastName: 'lastName',
  payerName: 'firstName',
};

const FIELD_MESSAGE = {
  email: 'Digite um e-mail válido.',
  document: 'Confira o CPF ou CNPJ.',
  firstName: 'Digite seu nome.',
  lastName: 'Digite seu sobrenome.',
};

/**
 * Erros de validação do backend (`errors: [{ field, message }]`) viram
 * mensagens nos campos do pagador. A mensagem técnica fica de fora.
 * @returns {Record<string, string>}
 */
export function payerFieldErrorsFromApi(err) {
  const out = {};
  (Array.isArray(err?.details) ? err.details : []).forEach((d) => {
    const key = FIELD_FROM_API[String(d?.field || '').split('.').pop()];
    if (key && !out[key]) out[key] = FIELD_MESSAGE[key];
  });
  return out;
}
