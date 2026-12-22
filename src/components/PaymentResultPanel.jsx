// ARQUIVO: src/components/PaymentResultPanel.jsx
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import PixWaiting from './PixWaiting.jsx';
import Illustration from './illustrations/Illustration.jsx';
import { rejectionMessage, pendingMessage } from '../errors/rejectionReasons.js';
import { usePaymentPolling } from '../hooks/usePaymentPolling.js';

const STATUS_LABEL = {
  PENDING: 'Aguardando pagamento',
  IN_PROCESS: 'Processando',
  APPROVED: 'Aprovado',
  REJECTED: 'Recusado',
  CANCELLED: 'Cancelado',
  REFUNDED: 'Estornado',
  CHARGED_BACK: 'Chargeback',
};

const STATUS_DESCRIPTION = {
  PENDING: 'Assim que o pagamento cair, atualizamos aqui automaticamente.',
  IN_PROCESS: 'Estamos confirmando o pagamento com o emissor.',
  APPROVED: 'Pagamento confirmado com sucesso.',
  REJECTED: 'O pagamento não foi autorizado.',
  CANCELLED: 'Este pagamento foi cancelado.',
  REFUNDED: 'O valor foi devolvido ao pagador.',
  CHARGED_BACK: 'O pagamento sofreu contestação (chargeback).',
};

const POLLABLE = ['PENDING', 'IN_PROCESS'];

function statusColor(status) {
  if (status === 'APPROVED') return 'success';
  if (['REJECTED', 'CANCELLED', 'CHARGED_BACK'].includes(status)) return 'error';
  return 'warning';
}

export default function PaymentResultPanel({ payment, apiClient, onApproved, onRejected, onCancelled, onStatusChange, onRetry }) {
  const { current, checking, stale, checkNow, isPending } = usePaymentPolling(payment, apiClient, (data) => {
    onStatusChange?.(data);
    if (data.status === 'APPROVED') onApproved?.(data);
    if (data.status === 'REJECTED' || data.status === 'CHARGED_BACK') onRejected?.(data);
    if (data.status === 'CANCELLED') onCancelled?.(data);
  });

  if (!current) return null;

  const color = statusColor(current.status);
  const isRejected = current.status === 'REJECTED';
  const detail = current.statusDetail ?? current.status_detail;
  const description = isRejected
    ? rejectionMessage(detail)
    : pendingMessage(detail) ?? STATUS_DESCRIPTION[current.status] ?? '';
  const canRetry = onRetry && ['REJECTED', 'CANCELLED'].includes(current.status);


  const isPix = !!current.pix?.qrCode || !!current.pix?.qrCodeBase64;
  const illustration =
    current.status === 'APPROVED'
      ? { name: 'aprovado', mood: 'success' }
      : ['REJECTED', 'CANCELLED', 'CHARGED_BACK'].includes(current.status)
        ? { name: 'recusado', mood: 'shake' }
        : current.ticketUrl
          ? { name: 'boleto', mood: 'idle' }
          : { name: 'cartao-processando', mood: 'idle' };

  if (isPending && isPix) {
    return (
      <Stack spacing={2.5} className="pw-session">
        <PixWaiting pix={current.pix} checking={checking} stale={stale} onCheck={checkNow} />
      </Stack>
    );
  }

  return (
    <Stack spacing={2.5} className="pw-session">
      <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center' }} className={`pw-result pw-result--${color}`}>
        <Illustration name={illustration.name} mood={illustration.mood} label={STATUS_LABEL[current.status]} />
        <Typography className="pw-status-label" component="h3">{STATUS_LABEL[current.status] ?? current.status}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 340 }}>
          {description}
        </Typography>
      </Stack>

      {isPending && (
        <Stack direction="row" spacing={1} className="pw-check-row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="caption" color="text.secondary" aria-live="polite">
            {stale ? 'Não conseguimos confirmar sozinhos agora.' : 'Atualizamos aqui assim que o pagamento for confirmado.'}
          </Typography>
          <Button size="small" variant="text" onClick={checkNow} disabled={checking} sx={{ flexShrink: 0 }}>
            {checking ? 'Conferindo…' : 'Conferir agora'}
          </Button>
        </Stack>
      )}

      {current.ticketUrl && (
        <Button variant="contained" href={current.ticketUrl} target="_blank" rel="noreferrer">
          Abrir boleto
        </Button>
      )}

      {canRetry && (
        <Button variant="contained" onClick={onRetry} className="pw-retry">
          Tentar de novo
        </Button>
      )}

      {current.status === 'APPROVED' && (
        <Button variant="text" className="pw-soft-button" href={apiClient.getReceiptUrl(current.id)} target="_blank" rel="noreferrer">
          Baixar comprovante
        </Button>
      )}
    </Stack>
  );
}
