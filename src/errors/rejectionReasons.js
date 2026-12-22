// ARQUIVO: src/errors/rejectionReasons.js
// ==========================================================
// Motivo de recusa do pagamento (status_detail do Mercado Pago) em
// português, com o que o cliente pode fazer. Se o backend não mandar o
// motivo, cai numa mensagem geral - nunca mostra o código cru.
// ==========================================================

const REASONS = {
  cc_rejected_bad_filled_card_number: 'O número do cartão parece estar errado. Confira e tente de novo.',
  cc_rejected_bad_filled_date: 'A validade do cartão parece estar errada. Confira e tente de novo.',
  cc_rejected_bad_filled_security_code: 'O código de segurança (CVV) está errado. Confira e tente de novo.',
  cc_rejected_bad_filled_other: 'Algum dado do cartão está errado. Confira e tente de novo.',
  cc_rejected_insufficient_amount: 'O cartão não tem limite suficiente. Tente outro cartão ou pague com Pix.',
  cc_rejected_call_for_authorize: 'O banco pediu para você autorizar essa compra. Ligue para o banco do cartão e tente de novo.',
  cc_rejected_card_disabled: 'Este cartão está bloqueado ou desativado. Fale com o banco ou use outro cartão.',
  cc_rejected_duplicated_payment: 'Você já fez um pagamento com esse valor agora há pouco. Se precisar pagar de novo, use outro cartão.',
  cc_rejected_high_risk: 'O pagamento foi recusado por segurança. Tente outro cartão ou pague com Pix.',
  cc_rejected_blacklist: 'O pagamento não pôde ser feito com este cartão. Tente outro cartão ou pague com Pix.',
  cc_rejected_max_attempts: 'Você atingiu o limite de tentativas com este cartão. Use outro cartão ou pague com Pix.',
  cc_rejected_invalid_installments: 'O cartão não aceita esse número de parcelas. Escolha outra quantidade.',
  cc_rejected_card_error: 'O cartão não conseguiu processar o pagamento. Tente de novo ou use outro cartão.',
  cc_rejected_other_reason: 'O banco recusou o pagamento. Tente outro cartão ou pague com Pix.',
  cc_rejected_3ds_challenge: 'O banco pediu uma confirmação extra. Tente outro cartão ou pague com Pix.',
  cc_amount_rate_limit_exceeded: 'O cartão chegou ao limite de compras. Tente outro cartão ou pague com Pix.',
  rejected_by_bank: 'O banco recusou o pagamento. Tente outro cartão ou pague com Pix.',
  rejected_insufficient_data: 'Faltaram dados para concluir o pagamento. Confira seus dados e tente de novo.',
  rejected_by_regulations: 'O pagamento não pôde ser concluído. Tente outra forma de pagamento.',
  rejected_high_risk: 'O pagamento foi recusado por segurança. Tente outra forma de pagamento.',
  bank_error: 'O banco teve um problema ao processar. Tente de novo em instantes.',
  pending_contingency: 'Estamos confirmando o pagamento. Avisamos aqui assim que terminar.',
  pending_review_manual: 'O pagamento está em análise. Avisamos aqui assim que terminar.',
};

const FALLBACK = 'O pagamento não foi autorizado. Tente outro cartão ou outra forma de pagamento.';

/** @param {string|null|undefined} statusDetail */
export function rejectionMessage(statusDetail) {
  return (statusDetail && REASONS[String(statusDetail).toLowerCase()]) || FALLBACK;
}

const PENDING = {
  pending_contingency: REASONS.pending_contingency,
  pending_review_manual: REASONS.pending_review_manual,
};

/** Frase específica para pagamentos em análise; null quando não há. */
export function pendingMessage(statusDetail) {
  return (statusDetail && PENDING[String(statusDetail).toLowerCase()]) || null;
}
