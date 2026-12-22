// ARQUIVO: src/components/SubscriptionResultPanel.jsx
// Depois de assinar: mostra se a assinatura está ativa, de quanto em
// quanto tempo cobra e a data da próxima cobrança.
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Illustration from './illustrations/Illustration.jsx';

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
      <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center' }} className={`pw-result pw-result--${info.tone}`}>
        <Illustration name="assinatura-ativa" mood={subscription?.status === 'AUTHORIZED' ? 'success' : 'idle'} label={info.label} />
        <Typography className="pw-status-label" component="h3">{info.label}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 340 }}>{info.text}</Typography>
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
