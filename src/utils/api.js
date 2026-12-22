// ARQUIVO: src/utils/api.js
// ==========================================================
// Fala SÓ com o backend do integrador (apiBaseUrl) - nunca direto
// com o payment-system-mp. O componente não guarda nem vê token de
// API nenhum; quem tem o token é o backend do seu projeto.
//
// CONTRATO ESPERADO DO SEU BACKEND (mesmo formato do mp-test-client,
// que já construímos antes - reaproveite aquele server.js quase igual):
//
//   GET  {apiBaseUrl}/config              -> { publicKey }
//   POST {apiBaseUrl}/payments            -> cria pagamento
//   GET  {apiBaseUrl}/payments/:id        -> consulta (?syncWithMp=true opcional)
//   POST {apiBaseUrl}/payments/:id/refund
//   POST {apiBaseUrl}/payments/:id/cancel
//   GET  {apiBaseUrl}/payments/:id/receipt -> PDF do comprovante (só para APROVADOS)
//   POST {apiBaseUrl}/subscriptions       -> cria assinatura no cartão (recorrência, opcional)
//   GET  {apiBaseUrl}/subscriptions/:id   -> consulta a assinatura (opcional)
//
// Todas as respostas JSON devem seguir o mesmo envelope do payment-system-mp:
//   { success, message, data, meta, timestamp }
// A rota de comprovante é a única exceção - devolve o PDF binário direto.
// ==========================================================

async function request(apiBaseUrl, path, options = {}) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (cause) {
    // Sem internet, CORS ou servidor fora do ar: o fetch nem chega a
    // ter resposta. Marcamos para a tela mostrar uma frase amigável.
    const error = new Error('Falha de rede ao falar com o backend.');
    error.isNetworkError = true;
    error.cause = cause;
    throw error;
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(body?.message || `A API respondeu ${response.status}.`);
    error.statusCode = response.status;
    error.code = body?.code ?? null;
    error.details = body?.errors ?? null;
    throw error;
  }

  // Resposta veio com status de sucesso, mas o corpo não é um JSON
  // válido (vazio ou cortado no meio - típico de timeout/instabilidade
  // de rede, ou de um servidor "acordando" de um cold start). Sem essa
  // checagem, o `null` seguia adiante e quebrava mais na frente com um
  // erro de destructuring cru ("Cannot destructure property 'data' of
  // ... as it is null"), sem explicação nenhuma pro usuário. Lança um
  // erro claro em vez disso, pra cair no fluxo normal de erro (mensagem
  // na tela + botão pra tentar de novo).
  if (body === null) {
    const error = new Error('Resposta inválida do servidor. Tente novamente em instantes.');
    error.statusCode = response.status;
    error.code = 'INVALID_JSON_RESPONSE';
    throw error;
  }

  return body;
}

/**
 * @param {string} apiBaseUrl
 */
export function createApiClient(apiBaseUrl) {
  return {
    getConfig: () => request(apiBaseUrl, '/config'),
    createPayment: (payload) => request(apiBaseUrl, '/payments', { method: 'POST', body: payload }),
    getPayment: (id, { syncWithMp = false } = {}) =>
      request(apiBaseUrl, `/payments/${id}${syncWithMp ? '?syncWithMp=true' : ''}`),
    refundPayment: (id, amount) =>
      request(apiBaseUrl, `/payments/${id}/refund`, { method: 'POST', body: amount ? { amount } : {} }),
    cancelPayment: (id) => request(apiBaseUrl, `/payments/${id}/cancel`, { method: 'POST' }),
    // Não usa o helper `request` de propósito - o navegador abre/baixa
    // esse PDF direto (nova aba ou download), sem precisar de fetch +
    // parse de JSON. Navegação de <a href> não é bloqueada por CORS
    // (diferente de fetch/XHR lendo o corpo da resposta).
    getReceiptUrl: (id) => `${apiBaseUrl}/payments/${id}/receipt`,
    createSubscription: (payload) => request(apiBaseUrl, '/subscriptions', { method: 'POST', body: payload }),
    getSubscription: (id) => request(apiBaseUrl, `/subscriptions/${id}`),
  };
}