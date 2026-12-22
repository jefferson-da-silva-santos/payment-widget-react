// ARQUIVO: src/hooks/usePaymentPolling.js
// ==========================================================
// Acompanha um pagamento pendente até ele mudar de status.
// - Consulta rápido no começo (3s) e vai espaçando (6s, depois 15s),
//   para um Pix aberto por muito tempo não estourar limites do backend.
// - Consulta na hora quando a pessoa volta para a aba/janela (o caso
//   clássico: paga no app do banco e volta para o site).
// - Se o backend responder 429 ou falhar várias vezes seguidas, espera
//   mais e avisa a tela (stale) para mostrar o botão "conferir agora".
// - Para sozinho depois de 30 min; o botão continua funcionando.
// ==========================================================
import { useCallback, useEffect, useRef, useState } from 'react';

const POLLABLE = ['PENDING', 'IN_PROCESS'];
const MAX_DURATION_MS = 30 * 60 * 1000;

function nextDelay(elapsed) {
  if (elapsed < 2 * 60 * 1000) return 3000;
  if (elapsed < 10 * 60 * 1000) return 6000;
  return 15000;
}

/**
 * @param {object} payment - pagamento inicial (precisa de id e status)
 * @param {object} apiClient
 * @param {(data: object) => void} onUpdate - chamado a cada resposta nova
 */
export function usePaymentPolling(payment, apiClient, onUpdate) {
  const [current, setCurrent] = useState(payment);
  const [checking, setChecking] = useState(false);
  const [stale, setStale] = useState(false);
  const timer = useRef(null);
  const startedAt = useRef(Date.now());
  const failures = useRef(0);
  const statusRef = useRef(payment?.status);
  const inFlight = useRef(false);
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const check = useCallback(
    async ({ manual = false } = {}) => {
      if (!payment?.id || inFlight.current) return;
      if (!POLLABLE.includes(statusRef.current)) return;
      inFlight.current = true;
      if (manual) setChecking(true);
      let retryIn = null;
      try {
        const { data } = await apiClient.getPayment(payment.id, { syncWithMp: true });
        failures.current = 0;
        setStale(false);
        const changed = data.status !== statusRef.current;
        statusRef.current = data.status;
        setCurrent(data);
        if (changed) onUpdateRef.current?.(data);
      } catch (err) {
        failures.current += 1;
        if (failures.current >= 3 || manual || err?.statusCode === 429) setStale(true);
        if (err?.statusCode === 429) retryIn = 15000;
      } finally {
        inFlight.current = false;
        if (manual) setChecking(false);
      }

      clear();
      const elapsed = Date.now() - startedAt.current;
      if (POLLABLE.includes(statusRef.current) && elapsed < MAX_DURATION_MS) {
        const backoff = failures.current ? Math.min(30000, 3000 * 2 ** failures.current) : 0;
        timer.current = setTimeout(() => check(), retryIn ?? Math.max(nextDelay(elapsed), backoff));
      } else if (POLLABLE.includes(statusRef.current)) {
        setStale(true);
      }
    },
    [payment?.id, apiClient],
  );

  // Recomeça quando chega um pagamento novo.
  useEffect(() => {
    setCurrent(payment);
    statusRef.current = payment?.status;
    startedAt.current = Date.now();
    failures.current = 0;
    setStale(false);
    clear();
    if (payment && POLLABLE.includes(payment.status)) {
      timer.current = setTimeout(() => check(), 3000);
    }
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment]);

  // Voltou para a aba: confere na hora.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [check]);

  return { current, checking, stale, checkNow: () => check({ manual: true }), isPending: POLLABLE.includes(current?.status) };
}
