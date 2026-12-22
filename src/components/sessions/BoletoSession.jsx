// ARQUIVO: src/components/sessions/BoletoSession.jsx
import { useState } from 'react';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import PayerFields from '../PayerFields.jsx';
import AddressFields from '../AddressFields.jsx';
import PaymentResultPanel from '../PaymentResultPanel.jsx';
import FormMessage from '../FormMessage.jsx';
import { useRecentAddresses } from '../../hooks/useRecentAddresses.js';
import { onlyDigits } from '../../masks/document.js';
import { validateAddressFields } from '../../errors/validation.js';

export default function BoletoSession({
  payer,
  onPayerChange,
  payerErrors = {},
  validatePayer,
  address,
  onAddressChange,
  submitting,
  error,
  payment,
  apiClient,
  onApproved,
  onRejected,
  onCancelled,
  onStatusChange,
  onSubmit,
  onRetry,
  addressStorageKey,
}) {
  const { recentAddresses, saveAddress } = useRecentAddresses(addressStorageKey);
  const [addressErrors, setAddressErrors] = useState({});

  if (payment) {
    return <PaymentResultPanel payment={payment} apiClient={apiClient} onApproved={onApproved} onRejected={onRejected} onCancelled={onCancelled} onStatusChange={onStatusChange} onRetry={onRetry} />;
  }

  const changeAddress = (next) => {
    onAddressChange(next);
    setAddressErrors((prev) => {
      const copy = { ...prev };
      Object.keys(copy).forEach((k) => {
        if (next[k] !== address[k]) delete copy[k];
      });
      return copy;
    });
  };

  const hasFieldErrors = [...Object.values(payerErrors), ...Object.values(addressErrors)].some(Boolean);

  return (
    <Stack
      component="form"
      spacing={2.5}
      className="pw-session"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const aErrs = validateAddressFields(address);
        const pOk = validatePayer({ requireDocument: true });
        setAddressErrors(aErrs);
        if (!pOk || Object.keys(aErrs).length) return;
        saveAddress(address);
        onSubmit({ payerAddress: { ...address, zipCode: onlyDigits(address.zipCode) } }, { skipValidation: true });
      }}
    >
      <Stack spacing={0.25}>
        <Typography variant="subtitle1" className="pw-display pw-session-title">Pagar com boleto</Typography>
        <Typography variant="caption" color="text.secondary">Compensação em até 2 dias úteis após o pagamento.</Typography>
      </Stack>

      <PayerFields payer={payer} onChange={onPayerChange} errors={payerErrors} />
      <AddressFields address={address} onChange={changeAddress} recentAddresses={recentAddresses} errors={addressErrors} />

      <FormMessage message={error || (hasFieldErrors ? 'Confira os campos destacados.' : null)} />

      <Button type="submit" variant="contained" size="large" disabled={submitting} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}>
        {submitting ? 'Gerando boleto…' : 'Gerar boleto'}
      </Button>
    </Stack>
  );
}
