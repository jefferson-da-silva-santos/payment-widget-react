// ARQUIVO: src/PaymentWidget.jsx
import { useState, useMemo, useCallback, useRef } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import Box from '@mui/material/Box';
import { createWidgetTheme, resolveAppearance, appearanceToCssVars } from './theme.js';
import MethodSelector from './components/MethodSelector.jsx';
import PixSession from './components/sessions/PixSession.jsx';
import CardSession from './components/sessions/CardSession.jsx';
import BoletoSession from './components/sessions/BoletoSession.jsx';
import AccountMoneySession from './components/sessions/AccountMoneySession.jsx';
import SubscriptionResultPanel from './components/SubscriptionResultPanel.jsx';
import { createApiClient } from './utils/api.js';
import { useDraft } from './hooks/useDraft.js';
import { useCurrencyInput } from './hooks/useCurrencyInput.js';
import { useColorMode } from './hooks/useColorMode.js';
import AmountHeader from './components/AmountHeader.jsx';
import { friendlyApiError, payerFieldErrorsFromApi } from './errors/apiErrors.js';
import { validatePayerFields } from './errors/validation.js';
import { normalizeRecurring, perPeriodText } from './utils/recurring.js';
import './styles/payment-widget.css';

const ALL_METHODS = ['PIX', 'CREDIT_CARD', 'DEBIT_CARD', 'BOLETO', 'ACCOUNT_MONEY'];

const DEFAULT_PAYER = { email: '', firstName: '', lastName: '', document: '' };
const DEFAULT_ADDRESS = { zipCode: '', streetName: '', streetNumber: '', neighborhood: '', city: '', federalUnit: '' };

/**
 * @param {object} props
 * @param {string} props.apiBaseUrl - backend do SEU projeto (nunca o payment-system-mp direto)
 * @param {string} props.publicKey - public key do Mercado Pago
 * @param {number} props.amount
 * @param {string} [props.description]
 * @param {string} [props.externalReference]
 * @param {string[]} [props.methods] - default: todos
 * @param {object} [props.payer]
 * @param {object[]} [props.savedCards]
 * @param {boolean} [props.allowSaveCard=true]
 * @param {(card: object) => void} [props.onSaveCardRequested]
 * @param {boolean} [props.persistDraft=true]
 * @param {string} [props.draftKey='pw-draft']
 * @param {(payment: object) => void} [props.onPaymentCreated]
 * @param {(payment: object) => void} [props.onPaymentApproved]
 * @param {(payment: object) => void} [props.onPaymentRejected] - status REJECTED ou CHARGED_BACK
 * @param {(payment: object) => void} [props.onPaymentCancelled] - status CANCELLED
 * @param {(payment: object) => void} [props.onStatusChange]
 * @param {(error: Error) => void} [props.onError] - recebe o erro técnico original (a tela mostra só a frase amigável)
 * @param {boolean|object} [props.recurring] - liga a opção "Cobrar automaticamente" no cartão de crédito
 * @param {(subscription: object) => void} [props.onSubscriptionCreated]
 * @param {string} [props.accentColor] - atalho para appearance.primary
 * @param {'dark'|'light'|'auto'} [props.theme='auto']
 * @param {object} [props.appearance] - { primary, background, surface, text, mutedText, border, danger, success, warning, radius, fontFamily }
 * @param {'embedded'|'card'} [props.variant='embedded'] - embedded: sem borda/sombra, ocupa o container; card: caixa própria
 * @param {string} [props.className]
 * @param {object} [props.sx]
 * @param {boolean} [props.showAmount=true]
 * @param {boolean} [props.allowAmountEdit=false]
 */
export default function PaymentWidget({
  apiBaseUrl,
  publicKey,
  amount,
  description,
  externalReference,
  methods = ALL_METHODS,
  payer: payerOverride,
  savedCards,
  allowSaveCard = true,
  onSaveCardRequested,
  persistDraft = true,
  draftKey = 'pw-draft',
  onPaymentCreated,
  onPaymentApproved,
  onPaymentRejected,
  onPaymentCancelled,
  onStatusChange,
  onError,
  recurring,
  onSubscriptionCreated,
  accentColor,
  theme = 'auto',
  appearance,
  variant = 'embedded',
  className,
  sx,
  showAmount = true,
  allowAmountEdit = false,
}) {
  const rootRef = useRef(null);
  const mode = useColorMode(rootRef, theme);
  const apiClient = useMemo(() => createApiClient(apiBaseUrl), [apiBaseUrl]);
  const resolved = useMemo(() => resolveAppearance(mode, appearance, accentColor), [mode, appearance, accentColor]);
  const muiTheme = useMemo(() => createWidgetTheme(mode, accentColor, appearance), [mode, accentColor, appearance]);
  const recurringConfig = useMemo(() => normalizeRecurring(recurring), [recurring]);
  const currency = useCurrencyInput({ initialAmount: amount });
  const effectiveAmount = allowAmountEdit ? currency.amount : amount;

  const [activeMethod, setActiveMethod] = useState(methods[0]);
  const [payer, setPayerRaw] = useDraft(`${draftKey}:payer`, { ...DEFAULT_PAYER, ...payerOverride }, persistDraft);
  const [address, setAddress] = useDraft(`${draftKey}:address`, DEFAULT_ADDRESS, persistDraft);

  const [paymentsByMethod, setPaymentsByMethod] = useState({});
  const [subscription, setSubscription] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [payerErrors, setPayerErrors] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [recurringOn, setRecurringOn] = useState(() => !!normalizeRecurring(recurring)?.defaultChecked);

  // Ao editar um campo, o erro dele some na hora.
  const setPayer = useCallback(
    (next) => {
      setPayerRaw(next);
      setPayerErrors((prev) => {
        const changed = Object.keys(prev).filter((k) => prev[k] && next[k] !== payer[k]);
        if (!changed.length) return prev;
        const copy = { ...prev };
        changed.forEach((k) => delete copy[k]);
        return copy;
      });
    },
    [payer, setPayerRaw],
  );

  const changeMethod = useCallback((method) => {
    setActiveMethod(method);
    setError(null);
  }, []);

  /** Confere os dados do pagador antes de qualquer envio. */
  const validatePayer = useCallback(
    ({ requireDocument = false, forced = null } = {}) => {
      const errs = { ...validatePayerFields(payer, { requireDocument }), ...(forced || {}) };
      setPayerErrors(errs);
      setAttempt((n) => n + 1);
      if (Object.keys(errs).length) {
        setError(null);
        return false;
      }
      return true;
    },
    [payer],
  );

  const handleFailure = useCallback(
    (err) => {
      const fieldErrs = payerFieldErrorsFromApi(err);
      if (Object.keys(fieldErrs).length) {
        setPayerErrors(fieldErrs);
        setAttempt((n) => n + 1);
        setError('Confira os campos destacados.');
      } else {
        setError(friendlyApiError(err));
      }
      onError?.(err);
    },
    [onError],
  );

  const payerPayload = useCallback(
    () => ({
      payerEmail: payer.email.trim(),
      payerFirstName: payer.firstName,
      payerLastName: payer.lastName,
      payerDocument: payer.document?.replace(/\D/g, '') || undefined,
    }),
    [payer],
  );

  const submitPayment = useCallback(
    async (extraFields, { requireDocument = false, skipValidation = false } = {}) => {
      if (!skipValidation && !validatePayer({ requireDocument })) return;
      setSubmitting(true);
      setError(null);

      try {
        const body = {
          method: activeMethod,
          amount: effectiveAmount,
          description,
          externalReference,
          ...payerPayload(),
          ...extraFields,
        };

        const { data } = await apiClient.createPayment(body);
        setPaymentsByMethod((prev) => ({ ...prev, [activeMethod]: data }));
        onPaymentCreated?.(data);
        onStatusChange?.(data);
        if (data.status === 'APPROVED') onPaymentApproved?.(data);
        if (data.status === 'REJECTED' || data.status === 'CHARGED_BACK') onPaymentRejected?.(data);
        if (data.status === 'CANCELLED') onPaymentCancelled?.(data);
      } catch (err) {
        handleFailure(err);
      } finally {
        setSubmitting(false);
      }
    },
    [
      activeMethod,
      effectiveAmount,
      description,
      externalReference,
      payerPayload,
      validatePayer,
      apiClient,
      onPaymentCreated,
      onPaymentApproved,
      onPaymentRejected,
      onPaymentCancelled,
      onStatusChange,
      handleFailure,
    ],
  );

  const submitSubscription = useCallback(
    async ({ cardToken, paymentMethodId }) => {
      setSubmitting(true);
      setError(null);
      try {
        const p = payerPayload();
        const body = {
          amount: effectiveAmount,
          description: description || 'Assinatura',
          externalReference,
          payerEmail: p.payerEmail,
          payerName: [payer.firstName, payer.lastName].filter(Boolean).join(' ') || undefined,
          payerDocument: p.payerDocument,
          cardToken,
          paymentMethodId,
          frequency: recurringConfig.frequency,
          frequencyType: recurringConfig.frequencyType,
          startDate: recurringConfig.startDate,
          endDate: recurringConfig.endDate,
        };
        const { data } = await apiClient.createSubscription(body);
        setSubscription(data);
        onSubscriptionCreated?.(data);
      } catch (err) {
        handleFailure(err);
      } finally {
        setSubmitting(false);
      }
    },
    [payerPayload, payer, effectiveAmount, description, externalReference, recurringConfig, apiClient, onSubscriptionCreated, handleFailure],
  );

  const retry = useCallback(() => {
    setPaymentsByMethod((prev) => {
      const copy = { ...prev };
      delete copy[activeMethod];
      return copy;
    });
    setError(null);
  }, [activeMethod]);

  const sharedProps = {
    payer,
    onPayerChange: setPayer,
    payerErrors,
    attempt,
    validatePayer,
    submitting,
    error,
    setError,
    payment: paymentsByMethod[activeMethod] ?? null,
    apiClient,
    onApproved: onPaymentApproved,
    onRejected: onPaymentRejected,
    onCancelled: onPaymentCancelled,
    onStatusChange,
    onSubmit: submitPayment,
    onRetry: retry,
  };

  const isCard = activeMethod === 'CREDIT_CARD' || activeMethod === 'DEBIT_CARD';
  const showSubscription = subscription && activeMethod === 'CREDIT_CARD';
  const chargingRecurring = recurringConfig && activeMethod === 'CREDIT_CARD' && (recurringOn || showSubscription);

  return (
    <ThemeProvider theme={muiTheme}>
      <Box
        ref={rootRef}
        className={['pw-root', `pw-root--${variant}`, className].filter(Boolean).join(' ')}
        data-pw-theme={mode}
        sx={{
          ...appearanceToCssVars(resolved),
          width: '100%',
          color: 'var(--pw-text)',
          ...(variant === 'card' && {
            maxWidth: { xs: 420, sm: 460 },
            bgcolor: resolved.background === 'transparent' ? (mode === 'light' ? '#ffffff' : '#151822') : resolved.background,
            borderRadius: `calc(var(--pw-radius) + 8px)`,
            overflow: 'hidden',
          }),
          ...(variant !== 'card' && { bgcolor: resolved.background }),
          ...sx,
        }}
      >
        {showAmount && (
          <AmountHeader
            display={currency.display}
            description={description}
            editable={allowAmountEdit}
            inputProps={currency.inputProps}
            label={chargingRecurring ? 'Valor da assinatura' : 'Valor a pagar'}
            suffix={chargingRecurring ? perPeriodText(recurringConfig.frequency, recurringConfig.frequencyType) : null}
          />
        )}

        <MethodSelector methods={methods} active={activeMethod} onChange={changeMethod} />

        {activeMethod === 'PIX' && <PixSession {...sharedProps} />}

        {isCard && showSubscription && (
          <SubscriptionResultPanel subscription={subscription} recurring={recurringConfig} amountDisplay={currency.display} />
        )}

        {isCard && !showSubscription && (
          <CardSession
            {...sharedProps}
            key={activeMethod}
            method={activeMethod}
            publicKey={publicKey}
            isActive={isCard}
            savedCards={savedCards}
            allowSaveCard={allowSaveCard}
            onSaveCardRequested={onSaveCardRequested}
            recurring={activeMethod === 'CREDIT_CARD' ? recurringConfig : null}
            recurringOn={recurringOn}
            onRecurringChange={setRecurringOn}
            onSubscribe={submitSubscription}
          />
        )}

        {activeMethod === 'BOLETO' && (
          <BoletoSession
            {...sharedProps}
            address={address}
            onAddressChange={setAddress}
            addressStorageKey={`${draftKey}:recent-addresses`}
          />
        )}

        {activeMethod === 'ACCOUNT_MONEY' && <AccountMoneySession {...sharedProps} />}
      </Box>
    </ThemeProvider>
  );
}
