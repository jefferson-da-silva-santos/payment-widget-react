// ARQUIVO: src/errors/validation.js
// ==========================================================
// Validação antes de enviar: pega o erro no próprio campo, em
// português, sem precisar ir até o Mercado Pago.
// ==========================================================
import { onlyDigits, isValidDocument } from '../masks/document.js';
import { parseExpiry } from '../masks/card.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Algoritmo de Luhn: o último dígito do cartão confere os outros. */
export function isValidLuhn(value) {
  const digits = onlyDigits(value);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

/**
 * @returns {Record<string, string>} mensagens por campo (vazio = tudo certo)
 */
export function validateCardFields({ cardNumber, cardholderName, expiry, cvv, brand }) {
  const errors = {};
  const number = onlyDigits(cardNumber);

  if (!number) errors.cardNumber = 'Digite o número do cartão.';
  else if (!isValidLuhn(number)) errors.cardNumber = 'Confira o número do cartão.';

  if (!cardholderName || cardholderName.trim().length < 3) errors.cardholderName = 'Digite o nome como está impresso no cartão.';

  const exp = onlyDigits(expiry);
  if (exp.length < 4) {
    errors.expiry = 'Digite a validade (MM/AA).';
  } else {
    const { month, year } = parseExpiry(expiry);
    const m = Number(month);
    const y = Number(year);
    const now = new Date();
    if (!m || m < 1 || m > 12) errors.expiry = 'O mês de validade vai de 01 a 12.';
    else if (y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth() + 1)) errors.expiry = 'Este cartão já venceu.';
    else if (y > now.getFullYear() + 20) errors.expiry = 'Confira o ano de validade.';
  }

  const cvvLength = brand?.cvvLength || 3;
  if (onlyDigits(cvv).length !== cvvLength) errors.cvv = `O CVV tem ${cvvLength} dígitos.`;

  return errors;
}

/**
 * @param {object} payer
 * @param {{ requireDocument?: boolean }} [options]
 */
export function validatePayerFields(payer, { requireDocument = false } = {}) {
  const errors = {};
  if (!payer.email || !EMAIL.test(payer.email.trim())) errors.email = 'Digite um e-mail válido.';
  const doc = onlyDigits(payer.document);
  if (!doc) {
    if (requireDocument) errors.document = 'Digite o CPF ou CNPJ.';
  } else if (!isValidDocument(payer.document)) {
    errors.document = 'CPF ou CNPJ inválido.';
  }
  return errors;
}

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

/** Endereço para boleto. */
export function validateAddressFields(address) {
  const errors = {};
  if (onlyDigits(address.zipCode).length !== 8) errors.zipCode = 'O CEP tem 8 dígitos.';
  if (!UFS.includes(String(address.federalUnit || '').toUpperCase())) errors.federalUnit = 'UF inválida.';
  if (!address.streetName?.trim()) errors.streetName = 'Digite a rua.';
  if (!address.streetNumber?.trim()) errors.streetNumber = 'Digite o número.';
  if (!address.neighborhood?.trim()) errors.neighborhood = 'Digite o bairro.';
  if (!address.city?.trim()) errors.city = 'Digite a cidade.';
  return errors;
}
