// ARQUIVO: src/components/sessions/CardSession.jsx
// ==========================================================
// Cartão de crédito/débito. Os dados são conferidos aqui antes de ir
// ao Mercado Pago (número, nome, validade, CVV, CPF/CNPJ). Se mesmo
// assim o Mercado Pago recusar o cartão ao gerar o token, o erro é
// traduzido e aparece no campo certo - nunca o texto cru em inglês.
// Com `recurring`, aparece a opção de cobrar automaticamente.
// ==========================================================
import { useState } from 'react';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import PayerFields from '../PayerFields.jsx';
import PaymentResultPanel from '../PaymentResultPanel.jsx';
import SavedCardsPicker from '../SavedCardsPicker.jsx';
import SessionTabs from '../SessionTabs.jsx';
import FormMessage from '../FormMessage.jsx';
import CardPreview from '../animations/CardPreview.jsx';
import Illustration from '../illustrations/Illustration.jsx';
import { useMercadoPagoSdk } from '../../hooks/useMercadoPagoSdk.js';
import { maskCardNumber, maskExpiry, maskCvv, parseExpiry, detectCardBrand } from '../../masks/card.js';
import { documentType, onlyDigits } from '../../masks/document.js';
import { validateCardFields } from '../../errors/validation.js';
import { translateCardTokenError } from '../../errors/cardTokenErrors.js';

const INSTALLMENT_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

const BRAND_LABEL = { visa: 'Visa', mastercard: 'Master', amex: 'Amex', elo: 'Elo', hipercard: 'Hiper', diners: 'Diners' };

export default function CardSession({
  method = 'CREDIT_CARD',
  payer,
  onPayerChange,
  payerErrors = {},
  attempt = 0,
  validatePayer,
  submitting,
  error,
  setError,
  payment,
  apiClient,
  onApproved,
  onRejected,
  onCancelled,
  onStatusChange,
  onSubmit,
  onRetry,
  publicKey,
  isActive,
  savedCards,
  onSaveCardRequested,
  allowSaveCard = true,
  recurring = null,
  recurringOn = false,
  onRecurringChange,
  onSubscribe,
}) {
  const { mp, status: sdkStatus, isReady } = useMercadoPagoSdk(publicKey, isActive);

  const [selectedSavedCard, setSelectedSavedCard] = useState(savedCards?.length ? savedCards[0].id : 'new');
  const [cardNumber, setCardNumber] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [installments, setInstallments] = useState(1);
  const [saveCard, setSaveCard] = useState(false);
  const [cardErrors, setCardErrors] = useState({});
  const [localError, setLocalError] = useState(null);
  const [focusedField, setFocusedField] = useState(null);
  const [tokenizing, setTokenizing] = useState(false);
  const [localAttempt, setLocalAttempt] = useState(0);

  if (payment) {
    return (
      <PaymentResultPanel
        payment={payment}
        apiClient={apiClient}
        onApproved={onApproved}
        onRejected={onRejected}
        onCancelled={onCancelled}
        onStatusChange={onStatusChange}
        onRetry={onRetry}
      />
    );
  }

  const subscribing = !!recurring && recurringOn;
  const usingSavedCard = !subscribing && selectedSavedCard && selectedSavedCard !== 'new';
  const brand = detectCardBrand(cardNumber);
  const busy = submitting || tokenizing;

  // Mexeu no campo, o erro dele some.
  const edit = (field, setter) => (value) => {
    setter(value);
    if (cardErrors[field]) setCardErrors((prev) => ({ ...prev, [field]: undefined }));
    if (localError) setLocalError(null);
  };

  const payerHasErrors = Object.values(payerErrors).some(Boolean);
  const cardHasErrors = Object.values(cardErrors).some(Boolean);
  const errorTab = cardHasErrors ? 'payment' : payerHasErrors ? 'data' : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError(null);
    setError?.(null);

    if (usingSavedCard) {
      onSubmit({ savedCardId: selectedSavedCard, installments });
      return;
    }

    // 1) Confere tudo antes de falar com o Mercado Pago.
    const cErrs = validateCardFields({ cardNumber, cardholderName, expiry, cvv, brand });
    const pOk = validatePayer({ requireDocument: true });
    setCardErrors(cErrs);
    setLocalAttempt((n) => n + 1);
    if (Object.keys(cErrs).length || !pOk) return;

    if (!mp || !isReady) {
      setLocalError(
        sdkStatus === 'error'
          ? 'Não conseguimos carregar o pagamento com cartão. Recarregue a página ou use outra forma de pagamento.'
          : 'Ainda estamos preparando o pagamento com cartão. Tente de novo em alguns segundos.',
      );
      return;
    }

    // 2) Gera o token do cartão.
    let token;
    setTokenizing(true);
    try {
      const { month, year } = parseExpiry(expiry);
      const documentDigits = onlyDigits(payer.document);
      token = await mp.createCardToken({
        cardNumber: onlyDigits(cardNumber),
        cardholderName: cardholderName.trim(),
        cardExpirationMonth: month,
        cardExpirationYear: year,
        securityCode: cvv,
        identificationType: documentType(documentDigits),
        identificationNumber: documentDigits,
      });
    } catch (err) {
      const { fieldErrors, message } = translateCardTokenError(err);
      const { document: docError, ...cardOnly } = fieldErrors;
      setCardErrors(cardOnly);
      if (docError) validatePayer({ requireDocument: true, forced: { document: docError } });
      setLocalAttempt((n) => n + 1);
      setLocalError(message || (Object.keys(cardOnly).length ? null : docError ? null : 'Confira os dados do cartão.'));
      return;
    } finally {
      setTokenizing(false);
    }

    if (saveCard && !subscribing) {
      onSaveCardRequested?.({ cardToken: token.id, brand: brand.id, lastFourDigits: onlyDigits(cardNumber).slice(-4) });
    }

    // 3) Envia: assinatura ou pagamento avulso.
    if (subscribing) {
      onSubscribe?.({ cardToken: token.id, paymentMethodId: brand.payment_method_id });
    } else {
      onSubmit(
        { cardToken: token.id, paymentMethodId: brand.payment_method_id, installments: method === 'DEBIT_CARD' ? 1 : installments },
        { skipValidation: true },
      );
    }
  }

  const showErrorTab = localAttempt + attempt;

  return (
    <Stack component="form" spacing={2.5} className="pw-session" onSubmit={handleSubmit} noValidate>
      <Stack spacing={0.25}>
        <Typography variant="subtitle1" className="pw-display pw-session-title">
          {method === 'DEBIT_CARD' ? 'Pagar com cartão de débito' : 'Pagar com cartão'}
        </Typography>
        {isActive && !isReady && sdkStatus !== 'error' && (
          <Typography variant="caption" color="text.secondary">Preparando o pagamento seguro…</Typography>
        )}
      </Stack>

      <SessionTabs
        paymentLabel="Cartão"
        errorTab={errorTab}
        errorKey={showErrorTab}
        paymentPane={
          <>
            {busy && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Illustration name="cartao-processando" mood="receive" label="Processando o cartão" />
              </Box>
            )}

            {!usingSavedCard && !busy && (
              <CardPreview
                cardNumber={cardNumber}
                cardholderName={cardholderName}
                expiry={expiry}
                cvv={cvv}
                brand={brand}
                flipped={focusedField === 'cvv'}
              />
            )}

            {!subscribing && <SavedCardsPicker savedCards={savedCards} selected={selectedSavedCard} onSelect={setSelectedSavedCard} />}

            {!usingSavedCard && (
              <>
                <TextField
                  label="Número do cartão"
                  value={cardNumber}
                  onChange={(e) => edit('cardNumber', setCardNumber)(maskCardNumber(e.target.value))}
                  placeholder="0000 0000 0000 0000"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  error={!!cardErrors.cardNumber}
                  helperText={cardErrors.cardNumber}
                  InputProps={{
                    disableUnderline: true,
                    endAdornment: brand.id !== 'unknown' && (
                      <InputAdornment position="end">
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                          {BRAND_LABEL[brand.id]}
                        </Typography>
                      </InputAdornment>
                    ),
                  }}
                />

                <TextField
                  label="Nome impresso no cartão"
                  value={cardholderName}
                  onChange={(e) => edit('cardholderName', setCardholderName)(e.target.value.toUpperCase())}
                  placeholder="COMO ESTÁ NO CARTÃO"
                  autoComplete="cc-name"
                  error={!!cardErrors.cardholderName}
                  helperText={cardErrors.cardholderName}
                />

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                  <TextField
                    label="Validade"
                    value={expiry}
                    onChange={(e) => edit('expiry', setExpiry)(maskExpiry(e.target.value))}
                    placeholder="MM/AA"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    error={!!cardErrors.expiry}
                    helperText={cardErrors.expiry}
                  />
                  <TextField
                    label="CVV"
                    value={cvv}
                    onChange={(e) => edit('cvv', setCvv)(maskCvv(e.target.value, cardNumber))}
                    onFocus={() => setFocusedField('cvv')}
                    onBlur={() => setFocusedField(null)}
                    placeholder={brand.cvvLength === 4 ? '0000' : '000'}
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    error={!!cardErrors.cvv}
                    helperText={cardErrors.cvv}
                  />
                </Box>

                {allowSaveCard && !subscribing && (
                  <FormControlLabel
                    control={<Checkbox size="small" checked={saveCard} onChange={(e) => setSaveCard(e.target.checked)} />}
                    label={<Typography variant="body2">Salvar este cartão para próximas compras</Typography>}
                  />
                )}
              </>
            )}

            {recurring && (
              <Box className={`pw-recurring${subscribing ? ' is-on' : ''}`}>
                <FormControlLabel
                  sx={{ m: 0, alignItems: 'flex-start', width: '100%' }}
                  labelPlacement="start"
                  control={<Switch checked={subscribing} onChange={(e) => onRecurringChange?.(e.target.checked)} sx={{ mt: -0.5 }} />}
                  label={
                    <Stack spacing={0.25} sx={{ flex: 1, pr: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 650 }}>{recurring.label}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {subscribing
                          ? `O valor é cobrado neste cartão ${recurring.period}. Dá para cancelar quando quiser.`
                          : 'Pagamento único, sem cobranças futuras.'}
                      </Typography>
                    </Stack>
                  }
                />
              </Box>
            )}

            {method === 'CREDIT_CARD' && !subscribing && (
              <FormControl fullWidth size="small" variant="filled">
                <InputLabel id="pw-installments-label">Parcelas</InputLabel>
                <Select
                  disableUnderline
                  labelId="pw-installments-label"
                  label="Parcelas"
                  value={installments}
                  onChange={(e) => setInstallments(Number(e.target.value))}
                >
                  {INSTALLMENT_OPTIONS.map((n) => (
                    <MenuItem key={n} value={n}>{n === 1 ? 'À vista' : `${n}x`}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </>
        }
        dataPane={<PayerFields payer={payer} onChange={onPayerChange} errors={payerErrors} />}
      />

      <FormMessage message={error || localError || (cardHasErrors || payerHasErrors ? 'Confira os campos destacados.' : null)} />

      <Button
        type="submit"
        variant="contained"
        size="large"
        disabled={busy || (!usingSavedCard && isActive && sdkStatus === 'loading')}
        startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}
      >
        {busy ? (subscribing ? 'Ativando assinatura…' : 'Processando…') : subscribing ? 'Assinar' : 'Pagar'}
      </Button>
    </Stack>
  );
}
