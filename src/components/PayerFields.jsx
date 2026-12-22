// ARQUIVO: src/components/PayerFields.jsx
// Campos do pagador. O erro aparece no próprio campo: os vindos do
// envio (errors) e, para o documento, a checagem local depois que a
// pessoa sai do campo - nunca enquanto ainda está digitando.
import { useState } from 'react';
import Stack from '@mui/material/Stack';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import { maskDocument, isValidDocument, onlyDigits } from '../masks/document.js';

export default function PayerFields({ payer, onChange, errors = {} }) {
  const [touched, setTouched] = useState({});
  const update = (field) => (e) => onChange({ ...payer, [field]: e.target.value });
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const docDigits = onlyDigits(payer.document);
  const localDocError = touched.document && docDigits && !isValidDocument(payer.document) ? 'CPF ou CNPJ inválido.' : '';
  const documentError = errors.document || localDocError;

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        <TextField label="Nome" value={payer.firstName} onChange={update('firstName')} autoComplete="given-name" error={!!errors.firstName} helperText={errors.firstName} />
        <TextField label="Sobrenome" value={payer.lastName} onChange={update('lastName')} autoComplete="family-name" error={!!errors.lastName} helperText={errors.lastName} />
      </Box>

      <TextField
        label="E-mail"
        type="email"
        value={payer.email}
        onChange={update('email')}
        autoComplete="email"
        placeholder="voce@exemplo.com"
        error={!!errors.email}
        helperText={errors.email}
      />

      <TextField
        label="CPF ou CNPJ"
        value={payer.document}
        onChange={(e) => onChange({ ...payer, document: maskDocument(e.target.value) })}
        onBlur={blur('document')}
        placeholder="000.000.000-00"
        inputMode="numeric"
        error={!!documentError}
        helperText={documentError}
      />
    </Stack>
  );
}
