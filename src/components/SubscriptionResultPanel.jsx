// ARQUIVO: src/components/SubscriptionResultPanel.jsx
// Depois de assinar: mostra se a assinatura está ativa, de quanto em
// quanto tempo cobra e a data da próxima cobrança.
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

const STATUS = {
  AUTHORIZED: { tone: 'success', label: 'Assinatura ativa', text: 'Tudo certo. As próximas cobranças acontecem sozinhas neste cartão.' },
  PENDING: { tone: 'warning', label: 'Confirmando o cartão', text: 'O Mercado Pago está validando o cartão. Isso costuma levar poucos minutos.' },
  PAUSED: { tone: 'warning', label: 'Assinatura pausada', text: 'Nenhuma cobrança será feita enquanto estiver pausada.' },
  CANCELLED: { tone: 'error', label: 'Assinatura cancelada', text: 'Não haverá novas cobranças.' },
};

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.5 7.2 5.6 10.3 11.5 3.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SubscriptionResultPanel({ subscription, recurring, amountDisplay }) {
  const info = STATUS[subscription?.status] || STATUS.PENDING;
  const next = formatDate(subscription?.nextPaymentDate);
  const end = formatDate(subscription?.endDate);
  const card = subscription?.lastFourDigits || subscription?.cardLastFourDigits;

  const rows = [
    ['Valor', amountDisplay],
    ['Frequência', recurring?.period ? recurring.period.charAt(0).toUpperCase() + recurring.period.slice(1) : null],
    ['Próxima cobrança', next],
    ['Termina em', end],
    ['Cartão', card ? `final ${card}` : null],
  ].filter(([, v]) => v);

  return (
    <Stack spacing={2.5} className="pw-session">
      <Stack direction="row" spacing={1.5} className={`pw-status pw-status--${info.tone}`} sx={{ alignItems: "center" }}>
        <Box className="pw-status-icon"><CheckIcon /></Box>
        <Stack spacing={0.15}>
          <Typography className="pw-status-label">{info.label}</Typography>
          <Typography variant="caption" color="text.secondary">{info.text}</Typography>
        </Stack>
      </Stack>

      <Box component="dl" className="pw-summary">
        {rows.map(([label, value]) => (
          <Box key={label} className="pw-summary-row">
            <Typography component="dt" variant="body2" color="text.secondary">{label}</Typography>
            <Typography component="dd" variant="body2" sx={{ fontWeight: 650 }}>{value}</Typography>
          </Box>
        ))}
      </Box>
    </Stack>
  );
}
