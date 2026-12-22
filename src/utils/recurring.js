// ARQUIVO: src/utils/recurring.js
// ==========================================================
// Normaliza a prop `recurring` e monta os textos da recorrência.
//   recurring={true}                      -> todo mês
//   recurring={{ frequency: 3 }}          -> a cada 3 meses
//   recurring={{ frequency: 7, frequencyType: 'DAYS' }}
//   recurring={{ defaultChecked: true }}  -> já vem marcado
// O formato segue o módulo de assinaturas do payment-system-mp
// (frequency + frequencyType DAYS|MONTHS, startDate/endDate opcionais).
// ==========================================================

/** @returns {null | { frequency:number, frequencyType:'DAYS'|'MONTHS', startDate?:string, endDate?:string, defaultChecked:boolean, label:string, period:string }} */
export function normalizeRecurring(recurring) {
  if (!recurring) return null;
  const cfg = recurring === true ? {} : recurring;
  const frequency = Math.max(1, Number(cfg.frequency) || 1);
  const frequencyType = String(cfg.frequencyType || 'MONTHS').toUpperCase() === 'DAYS' ? 'DAYS' : 'MONTHS';
  const period = periodText(frequency, frequencyType);
  return {
    frequency,
    frequencyType,
    startDate: cfg.startDate || undefined,
    endDate: cfg.endDate || undefined,
    defaultChecked: !!cfg.defaultChecked,
    label: cfg.label || `Cobrar automaticamente ${period}`,
    period,
  };
}

/** "todo mês", "a cada 3 meses", "toda semana", "a cada 15 dias" */
export function periodText(frequency, frequencyType) {
  if (frequencyType === 'DAYS') {
    if (frequency === 1) return 'todo dia';
    if (frequency === 7) return 'toda semana';
    return `a cada ${frequency} dias`;
  }
  if (frequency === 1) return 'todo mês';
  if (frequency === 12) return 'todo ano';
  return `a cada ${frequency} meses`;
}

/** "por mês", "a cada 3 meses"... para ficar ao lado do valor */
export function perPeriodText(frequency, frequencyType) {
  if (frequencyType === 'DAYS') return frequency === 7 ? 'por semana' : frequency === 1 ? 'por dia' : `a cada ${frequency} dias`;
  if (frequency === 1) return 'por mês';
  if (frequency === 12) return 'por ano';
  return `a cada ${frequency} meses`;
}
