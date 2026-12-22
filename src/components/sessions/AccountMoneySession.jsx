// ARQUIVO: src/components/sessions/AccountMoneySession.jsx
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import PayerFields from '../PayerFields.jsx';
import PaymentResultPanel from '../PaymentResultPanel.jsx';
import FormMessage from '../FormMessage.jsx';
import WalletAnimation from '../animations/WalletAnimation.jsx';

export default function AccountMoneySession({ payer, onPayerChange, payerErrors = {}, submitting, error, payment, apiClient, onApproved, onRejected, onCancelled, onStatusChange, onSubmit, onRetry }) {
  if (payment) {
    return <PaymentResultPanel payment={payment} apiClient={apiClient} onApproved={onApproved} onRejected={onRejected} onCancelled={onCancelled} onStatusChange={onStatusChange} onRetry={onRetry} />;
  }

  const hasFieldErrors = Object.values(payerErrors).some(Boolean);

  return (
    <Stack
      component="form"
      spacing={2.5}
      className="pw-session"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({});
      }}
    >
      <Stack spacing={0.25}>
        <Typography variant="subtitle1" className="pw-display pw-session-title">Pagar com saldo Mercado Pago</Typography>
        <Typography variant="caption" color="text.secondary">É preciso ter saldo disponível na conta do Mercado Pago.</Typography>
      </Stack>

      <WalletAnimation active={submitting} />

      <PayerFields payer={payer} onChange={onPayerChange} errors={payerErrors} />

      <FormMessage message={error || (hasFieldErrors ? 'Confira os campos destacados.' : null)} />

      <Button type="submit" variant="contained" size="large" disabled={submitting} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}>
        {submitting ? 'Processando…' : 'Pagar com saldo'}
      </Button>
    </Stack>
  );
}
